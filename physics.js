const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  rad = Math.PI / 180;
const presets = {
  "Moist orchard loam": [22, 40, 40, 20, 1.35, 6, 980, 6, 19],
  "Dry sand": [4, 90, 5, 5, 1.5, 6, 980, 6, 19],
  "Saturated clay": [50, 15, 15, 70, 1.325, 6, 980, 6, 19],
  "Compacted orchard": [19, 45, 35, 20, 1.76, 4, 980, 6, 19],
  "Just irrigated": [40, 35, 40, 25, 1.38, 7, 1250, 6, 19],
  "Steep ground": [25, 35, 35, 30, 1.35, 28, 1300, 5, 24],
  "Favorable footing": [14, 40, 40, 20, 1.55, 1, 650, 7, 14],
  "Extreme slip": [47, 10, 20, 70, 1.3, 23, 1980, 4, 36],
};
let P = Object.values(presets)[0].slice();
function physics([w, S, I, C, r, d, m, k, p]) {
  let t = clamp(w / (100 * (1 - r / 2.65))),
    c = C / 100,
    h = S / 100,
    a = d * rad,
    N = m * 9.81 * Math.cos(a),
    B =
      (((700000 *
        (r / 1.35) ** 2 *
        (1 - 0.62 * h * (1 - t)) *
        (1 - (0.83 + 0.15 * c) * t * t) *
        0.22 *
        0.76 *
        4) /
        N) *
        (1 + 5 * (0.32 - 0.005 * p))) /
      (1 + (3 * 0.22) / 0.76),
    demand = 0.09 + Math.tan(a),
    G = (s) =>
      0.88 * (1 - Math.exp(-0.1 * B)) * (1 - Math.exp(-7.5 * s)) + 0.04,
    R = (s) => 0.04 + 1 / B + (0.5 * s) / Math.sqrt(B),
    fail = (s) => G(s) - R(s) < demand,
    l = 0,
    u = 0.4;
  for (let i = 0; i < 24; i++) {
    let z = (u + l) / 2;
    if (fail(z)) l = z;
    else u = z;
  }
  let s = !k ? 0 : fail(0.4) ? 1 : u,
    v = k * (1 - s),
    kw = 0.12 + (G(s) * N * k) / 3.6 / 850,
    z = [
      1,
      t,
      t * t,
      t ** 4,
      c * t * t,
      h * (1 - t),
      Math.log(r),
      Math.log(m / 1000),
      d / 30,
      p / 40,
    ].reduce((b, x, i) => b + x * stats.beta[i], 0);
  return {
    s,
    v,
    kw,
    t,
    B,
    risk: 1 / (1 + Math.exp(-z)),
    sink: Math.min(0.23, 0.58 / B ** 0.83),
    res: k ? R(s) * N : 0,
    te: k && s < 1 ? (demand * (1 - s)) / G(s) : 0,
    ac: (v * 2) / 4.04686,
    eff: k ? 0.85 * 0.9 * (1 - s) : 0,
  };
}
const n = 31,
  point = (i) => [(i % n) - 15, Math.floor(i / n) - 15];
function plan() {
  const cells = Array.from({ length: n * n }, (_, i) => {
    let [x, y] = point(i),
      q = P.slice(),
      wet = Math.exp(-((x - 1) ** 2 / 14 + (y * y) / 56)),
      hill = Math.exp(-((x + 4) ** 2 / 14 + (y + 7) ** 2 / 24));
    q[0] = clamp(
      P[0] * 0.66 + wet * 34 + hill * 14 + 3 * Math.cos(y * 0.47 + x * 0.4),
      0,
      100 * (1 - P[4] / 2.65),
    );
    q[5] = clamp(
      P[5] * 0.52 + hill * 15 + 4 + 4 * Math.sin(x * 0.27 + y * 0.35),
      0,
      30,
    );
    q[6] = P[6];
    return {
      ...physics(q),
      x,
      y,
      height: hill * 2 + 0.32 * Math.sin(x * 0.27 + y * 0.35),
      w: q[0],
    };
  });
  function shortest(mode) {
    let start = 15 * n + 1,
      end = 15 * n + 29,
      dist = Array(n * n).fill(Infinity),
      prev = [],
      open = new Set([start]);
    dist[start] = 0;
    while (open.size) {
      let i;
      for (let j of open) if (i == null || dist[j] < dist[i]) i = j;
      open.delete(i);
      if (i === end) break;
      let { x, y } = cells[i];
      for (let dx of [-1, 0, 1])
        for (let dy of [-1, 0, 1]) {
          if (Math.abs(x + dx) > 15 || Math.abs(y + dy) > 15) continue;
          let j = i + dy * n + dx,
            b = cells[j];
          if (!b.v) continue;
          let cost =
            Math.hypot(dx, dy) * [1, b.kw / b.v, 0.00001 + b.risk][mode];
          if (dist[i] + cost < dist[j]) {
            dist[j] = dist[i] + cost;
            prev[j] = i;
            open.add(j);
          }
        }
    }
    if (!cells[start].v || !isFinite(dist[end])) return null;
    let path = [],
      len = 0,
      time = 0,
      wh = 0,
      risk = 0;
    for (let i = end; i != null; i = prev[i]) path.unshift(cells[i]);
    path.forEach((b, i) => {
      let a = path[i - 1] || b,
        L = Math.hypot(b.x - a.x, b.y - a.y),
        dt = (L * 3.6) / b.v;
      len += L;
      time += dt;
      wh += (b.kw * dt) / 3.6;
      risk += L * b.risk;
    });
    return { path, len, time, wh, risk: risk / len };
  }
  return { cells, routes: [0, 1, 2].map(shortest) };
}
