const $ = (s) => document.querySelector(s),
  T = THREE,
  V = T.Vector3,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(43, 1, 0.04, 180),
  renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
$("#stage").append(renderer.domElement);
let seed = 47,
  random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  pi = Math.PI;
function add(parent, item, x = 0, y = 0, z = 0) {
  parent.add(item);
  item.position.set(x, y, z);
  return item;
}
const group = (p, ...a) => add(p, new T.Group(), ...a),
  basic = (c) => new T.MeshBasicMaterial({ color: c }),
  mat = (color, metalness = 0.1, roughness = 0.65) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
function mesh(p, g, m, ...args) {
  let a = add(p, new T.Mesh(g, m), ...args);
  a.castShadow = true;
  a.receiveShadow = true;
  return a;
}
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(1, 1, 1, 24);
function box(p, m, x, y, z, w, h, d) {
  let a = mesh(p, cube, m, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function cyl(p, m, x, y, z, r, h) {
  let a = mesh(p, tube, m, x, y, z);
  a.scale.set(r, h, r);
  return a;
}
function rod(p, m, a, b, r) {
  let d = b.clone().sub(a),
    v = a.clone().lerp(b, 0.5),
    c = cyl(p, m, ...v.toArray(), r, d.length);
  c.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
  return c;
}
function texture(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d", { willReadFrequently: true }), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function sign(p, text, x, y, z, w, h, color = "#f6f4d8") {
  let map = texture(512, 96, (c) => {
    c.font = "bold 68px Arial";
    c.fillStyle = color;
    c.textAlign = "center";
    c.fillText(text, 256, 72, 500);
  });
  return mesh(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    x,
    y,
    z,
  );
}
const land = group(scene),
  grove = group(land),
  racing = group(scene),
  plot = group(scene),
  field = group(scene),
  cut = group(scene);
const ivory = mat(0xf4ede0, 0.25),
  orange = mat(0xf87522, 0.28),
  dark = mat(0x202932, 0.54),
  rubber = mat(0x171a1b, 0, 0.93),
  chrome = mat(0x97a2a4, 0.72, 0.28),
  black = mat(0x090d0f),
  light = basic(0xbafffa),
  amber = basic(0xffad4c);
function rover(parent) {
  let root = group(parent),
    b = group(root),
    wheels = [];
  box(b, dark, 0, 0.54, 0, 1.03, 0.24, 1.79);
  for (let i of [-1, 1]) {
    box(b, orange, i * 0.515, 0.74, 0, 0.105, 0.31, 1.63);
    box(b, ivory, i * 0.55, 0.88, 0, 0.09, 0.12, 1.7);
    box(b, black, i * 0.575, 0.745, -0.48, 0.03, 0.19, 0.53);
    for (let j = 0; j < 7; j++)
      box(
        b,
        dark,
        i * 0.6,
        0.75,
        -0.68 + j * 0.065,
        0.035,
        0.165,
        0.021,
      ).rotation.x = -0.25;
    sign(
      b,
      "BNG   /   04",
      i * 0.573,
      0.745,
      0.33,
      0.54,
      0.14,
      "#171e21",
    ).rotation.y = (i * pi) / 2;
    box(b, chrome, i * 0.47, 1.02, 0, 0.044, 0.05, 1.62);
    for (let j of [-1, 1]) {
      let hub = group(root, i * 0.765, 0.38, j * 0.635),
        wheel = group(hub);
      wheels.push({ hub, wheel, i, j });
      let tire = cyl(wheel, rubber, 0, 0, 0, 0.351, 0.218);
      tire.rotation.z = pi / 2;
      mesh(
        wheel,
        new T.TorusGeometry(0.277, 0.077, 10, 40),
        rubber,
        i * 0.055,
        0,
        0,
      ).rotation.y = pi / 2;
      for (let [r, h, x, m] of [
        [0.213, 0.04, 0.128, black],
        [0.189, 0.038, 0.15, chrome],
        [0.16, 0.04, 0.16, dark],
        [0.095, 0.05, 0.18, orange],
        [0.057, 0.045, 0.205, dark],
      ])
        cyl(wheel, m, i * x, 0, 0, r, h).rotation.z = pi / 2;
      let treads = add(wheel, new T.InstancedMesh(cube, rubber, 48)),
        temp = new T.Object3D();
      treads.castShadow = true;
      for (let n = 0; n < 48; n++) {
        let q = (n % 2) * 2 - 1,
          a = (pi * n) / 24;
        temp.position.set(q * 0.055, 0.356 * Math.cos(a), 0.356 * Math.sin(a));
        temp.scale.set(0.142, 0.046, 0.061);
        temp.rotation.set(a, q * 0.41, 0);
        temp.updateMatrix();
        treads.setMatrixAt(n, temp.matrix);
      }
      for (let n = 0; n < 6; n++)
        cyl(
          wheel,
          chrome,
          i * 0.19,
          0.12 * Math.sin((n * pi) / 3),
          0.12 * Math.cos((n * pi) / 3),
          0.014,
          0.027,
        ).rotation.z = pi / 2;
      rod(
        b,
        chrome,
        new V(i * 0.48, 0.65, j * 0.51),
        new V(i * 0.735, 0.37, j * 0.635),
        0.036,
      );
      box(b, dark, i * 0.77, 0.818, j * 0.64, 0.35, 0.05, 0.58);
      for (let f of [-1, 1])
        box(
          b,
          dark,
          i * 0.77,
          0.77,
          j * 0.64 + f * 0.355,
          0.35,
          0.05,
          0.19,
        ).rotation.x = f * 0.64;
    }
  }
  box(b, ivory, 0, 0.818, 0, 1.1, 0.32, 1.78);
  box(b, orange, 0, 0.68, 0.874, 1.115, 0.075, 0.07);
  box(b, black, 0, 0.845, 0.898, 1.02, 0.177, 0.04);
  for (let i of [-1, 1]) {
    box(b, light, i * 0.377, 0.85, 0.922, 0.21, 0.05, 0.02);
    box(b, black, i * 0.17, 0.855, 0.928, 0.048, 0.09, 0.03);
    box(b, orange, i * 0.51, 0.48, 0.985, 0.096, 0.105, 0.138);
    cyl(b, dark, i * 0.364, 1.121, -0.42, 0.03, 0.36);
    cyl(b, chrome, i * 0.364, 1.15, -0.42, 0.017, 0.4);
  }
  box(b, dark, 0, 0.51, 0.95, 1.24, 0.11, 0.12);
  box(b, dark, 0, 0.993, 0.22, 0.76, 0.035, 0.76);
  for (let i = 0; i < 9; i++)
    box(b, black, 0, 1.015, -0.08 + i * 0.072, 0.67, 0.014, 0.034);
  box(b, ivory, 0, 1.33, -0.42, 0.94, 0.105, 0.205);
  box(b, black, 0, 1.33, -0.312, 0.88, 0.089, 0.014);
  for (let i of [-1, 1])
    cyl(b, light, i * 0.32, 1.33, -0.296, 0.026, 0.022).rotation.x = pi / 2;
  cyl(b, dark, 0, 1.462, -0.42, 0.125, 0.16);
  cyl(b, light, 0, 1.46, -0.42, 0.127, 0.023);
  cyl(b, ivory, 0, 1.56, -0.42, 0.124, 0.04);
  cyl(b, dark, -0.42, 1.55, -0.43, 0.009, 0.42);
  cyl(b, amber, -0.42, 1.77, -0.43, 0.026, 0.045);
  let shadow = mesh(
    root,
    new T.PlaneGeometry(2.6, 3.4),
    new T.MeshBasicMaterial({
      map: texture(128, 128, (c) => {
        let g = c.createRadialGradient(64, 64, 1, 64, 64, 64);
        g.addColorStop(0, "#080500ed");
        g.addColorStop(1, "#08050000");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.014,
    0,
  );
  shadow.rotation.x = -pi / 2;
  shadow.castShadow = false;
  return { root, b, wheels, shadow };
}
let car = rover(land),
  fleet = [-1, 0, 1].map((i) => {
    let r = rover(racing);
    r.root.position.x = i * 3;
    return r;
  });
scene.add(new T.HemisphereLight(0xfff4df, 0xc4a792, 1.87));
let sun = add(scene, new T.DirectionalLight(0xffda99, 3.15), -5, 6, -7);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -9,
  right: 9,
  top: 9,
  bottom: -9,
  near: 0.1,
  far: 32,
});
sun.shadow.mapSize.set(768, 768);
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.018;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
scene.fog = new T.FogExp2(0xf8cca0, 0.052);
let sky = mesh(
  land,
  new T.SphereGeometry(100, 48, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader:
      "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 dir;void main(){vec3 d=normalize(dir);float a=distance(d,normalize(vec3(-.39,.16,-1.)));vec3 c=mix(vec3(1.,.74,.49),vec3(.21,.47,.62),smoothstep(.01,.58,d.y));c+=vec3(1.,.72,.38)*(.42*exp(-a*5.)+1.-smoothstep(.042,.046,a));gl_FragColor=vec4(c,1.);}`,
  }),
);
sky.castShadow = false;
const soilTex = texture(1024, 1024, (c, w) => {
  c.fillStyle = "#ad8761";
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 66000; i++) {
    let r = random() ** 6 * 6 + 1;
    c.fillStyle = random() < 0.53 ? "#462b195e" : "#f1cd9240";
    c.fillRect(random() * w, random() * w, r, r * 0.67);
  }
  for (let x of [320, 704]) {
    c.fillStyle = "#39251655";
    c.fillRect(x - 33, 0, 66, w);
    for (let i = 0; i < w; i += 23) {
      c.fillStyle = "#27170e66";
      c.fillRect(x - 28, i, 56, 6);
    }
  }
});
soilTex.wrapT = soilTex.wrapS = T.RepeatWrapping;
soilTex.repeat.set(10, 16);
soilTex.anisotropy = 4;
let groundMat = new T.MeshStandardMaterial({
  map: soilTex,
  bumpMap: soilTex,
  bumpScale: 0.026,
  roughness: 1,
});
let ground = mesh(land, new T.PlaneGeometry(41, 65.6, 100, 140), groundMat);
ground.rotation.x = -pi / 2;
ground.castShadow = false;
let attr = ground.geometry.attributes.position;
for (let i = 0; i < attr.count; i++) {
  let x = attr.getX(i),
    z = attr.getY(i);
  attr.setZ(
    i,
    Math.min(1, Math.abs(x) * 0.34) *
      (0.12 * Math.sin(3 * x) * Math.cos(z) + random() * 0.1) -
      0.028,
  );
}
ground.geometry.computeVertexNormals();
let leaves = texture(512, 512, (c) => {
  for (let j = 0; j < 145; j++) {
    let a = random() * pi * 2,
      r = Math.sqrt(random()) * 198,
      x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r;
    c.strokeStyle = "#423820";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(256, 295);
    c.lineTo(x, y);
    c.stroke();
    for (let k = 0; k < 68; k++) {
      let u = x + random() * 78 - 39,
        v = y + random() * 73 - 36;
      c.fillStyle =
        "hsl(" +
        (66 + random() * 25) +
        ",38%," +
        (15 + random() * 33 + (256 - v) * 0.047) +
        "%)";
      c.beginPath();
      c.ellipse(u, v, 12, 4, random() * pi, 0, pi * 2);
      c.fill();
    }
  }
});
const foliage = new T.MeshLambertMaterial({
    map: leaves,
    side: T.DoubleSide,
    alphaTest: 0.46,
  }),
  wood = mat(0x503524);
function instances(parent, g, m, poses) {
  let inst = add(parent, new T.InstancedMesh(g, m, poses.length)),
    a = new T.Object3D();
  poses.forEach(([x, y, z, w, h, d, rx, ry, rz], i) => {
    a.position.set(x, y, z);
    a.rotation.set(rx, ry, rz);
    a.scale.set(w, h, d);
    a.updateMatrix();
    inst.setMatrixAt(i, a.matrix);
  });
  inst.castShadow = true;
  inst.receiveShadow = true;
  return inst;
}
let crowns = [],
  branches = [],
  grass = [];
for (let i of [-2, -1, 1, 2])
  for (let j = -5; j <= 4; j++) {
    let x = Math.sign(i) * (3.25 + 5 * (Math.abs(i) - 1)),
      z = j * 4.8 + 0.4;
    branches.push([x, 0.65, z, 0.18, 1.7, 0.17, 0, 0, 0.09]);
    for (let k = 0; k < 6; k++) {
      let a = k * 1.047 + random() * 0.3,
        u = Math.cos(a),
        v = Math.sin(a),
        h = 2.47 + random() * 0.95;
      branches.push([
        x + 0.41 * u,
        1.77,
        z + 0.41 * v,
        0.061,
        1.53,
        0.067,
        v * 0.62,
        0,
        -u * 0.62,
      ]);
      for (let l = 0; l < 2; l++)
        crowns.push([
          x + u * 1.03,
          h,
          z + v * 1.04,
          2.64,
          2.45,
          1,
          random() - 0.5,
          l * 1.047 + a,
          random() - 0.5,
        ]);
    }
  }
for (let j = 0; j < 3400; j++) {
  let x = (random() - 0.5) * 20;
  if (Math.abs(x) > 1.47)
    grass.push([
      x,
      0.05,
      random() * 48 - 32,
      0.023,
      0.1 + random() * 0.39,
      0.022,
      random() - 0.5,
      0,
      random() * 1.4 - 0.7,
    ]);
}
instances(grove, new T.CylinderGeometry(0.46, 1, 1, 7), wood, branches);
instances(grove, new T.PlaneGeometry(), foliage, crowns);
instances(grove, new T.ConeGeometry(1, 1, 3), mat(0x807d37), grass).castShadow =
  false;
let specks = add(
    land,
    new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat(0xb98451), 135),
  ),
  dummy = new T.Object3D();
let tracks = add(land, new T.InstancedMesh(cube, mat(0x462e1d), 120));
let laneTex = [0xe9b56e, 0x95613d, 0x98452c].map((color, i) => {
  let m = new T.MeshStandardMaterial({ color, map: soilTex }),
    a = box(racing, m, (i - 1) * 3, -0.12, 0, 2.97, 0.22, 110);
  return a;
});
let grains = [],
  pores = [],
  stress = [],
  liquid = mat(0x1688ac),
  balls = new T.SphereGeometry(1, 7, 5);
for (let i = 0; i < 66; i++)
  for (let j = 0; j < 22; j++)
    grains.push([
      (i - 33) * 0.044 + random() * 0.019,
      -0.021 - j * 0.044,
      0.024 + random() * 0.02,
      0.016 + random() * 0.011,
      random(),
    ]);
let grainsMesh = add(
    cut,
    new T.InstancedMesh(balls, mat(0x996541), grains.length),
  ),
  waterMesh = add(cut, new T.InstancedMesh(balls, liquid, grains.length));
box(cut, mat(0x321f16), 0, -0.51, 0, 3.1, 1, 0.01);
let cutWheel = car.wheels[3].wheel.clone();
// Keep the axle normal to the cutaway. Only the tire turns in this frame.
const cutAxle = group(cut);
cutAxle.rotation.y = -pi / 2;
cutAxle.add(cutWheel);
box(cutWheel, ivory, 0.136, 0.276, 0, 0.009, 0.072, 0.018);
for (let j = 0; j < 4; j++) {
  let m = basic(0xffb048);
  m.transparent = true;
  m.opacity = 0.82 - j * 0.14;
  stress.push(
    mesh(cut, new T.TorusGeometry(1, 0.008, 4, 60, pi), m, 0, 0, 0.1),
  );
}
// Slow-motion shuttle. Rim travel differs from ground travel by the slip fraction.
const sweepRadius = 0.58;
let passPhase = -Math.PI / 2, passSpin = 0;
function rollCutaway(f, dt) {
  const rimTravel = P[7] / 3.6 * dt * 0.32;
  const step = rimTravel * (1 - f.s) / sweepRadius;
  // Integrate through the turn for matched spin and travel, including at full slip.
  const half = step / 2;
  passSpin += rimTravel / 0.38 * (f.s === 1 ? (Math.cos(passPhase) < 0 ? -1 : 1) : Math.cos(passPhase + half)) *
    (half ? Math.sin(half) / half : 1);
  passPhase = (passPhase + step) % (2 * pi);
  cutWheel.rotation.x = -passSpin;
  if (step) sectionData(f);
}
function sectionData(f) {
  const axleX = sweepRadius * Math.sin(passPhase);
  grains.forEach(([x, y, z, r, v], i) => {
    let h = Math.exp(-9 * (x - axleX) ** 2),
      Y = y - f.sink * h * Math.exp(2.2 * y);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, Y, z);
    dummy.scale.setScalar(r * (P[4] / 1.35) ** 0.5);
    dummy.scale.y *= 1 - 0.3 * h * (y + 1);
    dummy.updateMatrix();
    grainsMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x + 0.021, Y - 0.016, z - 0.014);
    dummy.scale.setScalar(v < f.t ? 0.024 : 0);
    dummy.updateMatrix();
    waterMesh.setMatrixAt(i, dummy.matrix);
  });
  for (let a of [waterMesh, grainsMesh]) a.instanceMatrix.needsUpdate = true;
  stress.forEach((a, j) => {
    a.rotation.z = pi;
    a.position.set(axleX, -f.sink, 0.1);
    a.scale.set(0.19 + j * 0.115, 0.12 + 0.09 * j + P[6] / 7500, 1);
  });
  cutAxle.position.set(axleX, 0.38 - f.sink, 0.03);
}
let mint = 0x74ffe2;
function wipe(parent) {
  for (let o of [...parent.children]) {
    if (o.geometry !== cube && o.geometry !== tube) o.geometry?.dispose();
    o.material?.map?.dispose();
    o.material?.dispose();
    parent.remove(o);
  }
}
function line(parent, pts, c) {
  return add(
    parent,
    new T.Line(
      new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({ color: c }),
    ),
  );
}
let surface, marker;
function drawSurface() {
  wipe(plot);
  let g = new T.PlaneGeometry(5, 5, 54, 54);
  g.rotateX(-pi / 2);
  let pos = g.attributes.position,
    colors = [],
    wet = Math.min(60, 100 * (1 - P[4] / 2.65)),
    ratio = P[1] / (P[1] + P[2]) || 0;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      z = pos.getZ(i),
      q = P.slice();
    q[0] = wet * (x / 5 + 0.5);
    q[3] = (z / 5 + 0.5) * 100;
    q[1] = (100 - q[3]) * ratio;
    q[2] = 100 - q[3] - q[1];
    let s = physics(q).s;
    pos.setY(i, s * 2.6);
    colors.push(
      ...new T.Color(0x096f77)
        .lerp(new T.Color(0x79ffcf), Math.min(1, s * 3))
        .lerp(new T.Color(0xff7245), s)
        .toArray(),
    );
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  surface = mesh(
    plot,
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  let wire = new T.MeshBasicMaterial({
    wireframe: true,
    transparent: true,
    opacity: 0.19,
    color: 0x09282c,
  });
  mesh(plot, g, wire);
  for (let i = 0; i <= 4; i++) {
    let y = i * 0.65;
    line(
      plot,
      [new V(-2.5, y, 2.5), new V(-2.5, y, -2.5), new V(2.5, y, -2.5)],
      0x446060,
    );
    sign(plot, i * 25 + "%", -2.87, y, 2.55, 0.58, 0.19);
  }
  sign(plot, "WATER   0 – " + wet.toFixed(0) + "%", 0, -0.15, 2.9, 2.4, 0.29);
  sign(plot, "CLAY   0 – 100%", 2.94, -0.14, 0, 2.28, 0.29).rotation.y =
    -pi / 2;
  let f = physics(P);
  marker = mesh(
    plot,
    new T.SphereGeometry(0.099, 20, 16),
    basic(0xffffff),
    (5 * P[0]) / wet - 2.5,
    2.6 * f.s + 0.07,
    (5 * P[3]) / 100 - 2.5,
  );
  line(
    plot,
    [marker.position, new V(marker.position.x, 3, marker.position.z)],
    0xffde95,
  );
  mesh(
    plot,
    new T.SphereGeometry(0.175),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.25,
      color: 0xffae43,
    }),
    ...marker.position.toArray(),
  );
}
let routes,
  routeNo = 0,
  elapsed = 0,
  bot,
  routeColors = [0xfffcda, 0xffbb44, 0x61fffa];
function drawMap() {
  wipe(field);
  let planData = plan();
  routes = planData.routes;
  let grid = add(field, new T.InstancedMesh(cube, mat(0xffffff), n * n));
  planData.cells.forEach((b, i) => {
    dummy.position.set(b.x, b.height / 2 - 1, b.y);
    dummy.scale.set(0.98, 2 + b.height, 0.98);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    grid.setMatrixAt(i, dummy.matrix);
    grid.setColorAt(
      i,
      b.v
        ? new T.Color(0x17604f).lerp(new T.Color(0xdc3733), b.risk ** 0.36)
        : new T.Color(0x251c21),
    );
  });
  routes.forEach((r, j) => {
    if (!r) return;
    let pts = r.path.map(
      (a) => new V(a.x, a.height + 0.39 + j * 0.12, a.y + (j - 1) * 0.23),
    );
    mesh(
      field,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts),
        150,
        j === routeNo ? 0.156 : 0.069,
        6,
        false,
      ),
      basic(routeColors[j]),
    );
  });
  for (let i of [-1, 1]) cyl(field, basic(mint), i * 14, 1, 0, 0.24, 3);
  elapsed = 0;
}
bot = rover(scene);
let view = 0,
  angle = 0,
  zoom = 1,
  dist = 0,
  spin = 0,
  energy = 0,
  seconds = 0,
  runs = [0, 0, 0],
  cons = [0, 0, 0],
  cameraMode = 0,
  paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
  reduce = paused,
  quality = 1;
function resize() {
  let w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, [0.7, 1.25, 1.8][quality]));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = quality > 0;
  renderer.shadowMap.needsUpdate = true;
}
let gl = renderer.getContext(),
  debug = gl.getExtension("WEBGL_debug_renderer_info");
if (
  debug &&
  /SwiftShader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
)
  quality = 0;
onresize = resize;
resize();
function pose(r, f, motion) {
  r.wheels.forEach(({ hub, wheel, i, j }) => {
    hub.position.y = 0.38 - f.sink + 0.019 * Math.sin(4 * motion + i + j * 2.5);
    wheel.rotation.x = spin + 0.006 * Math.sin(4 * motion + i + j);
  });
  r.b.position.y = -f.sink + 0.012 * Math.sin(motion * 4);
  r.b.rotation.z = 0.019 * Math.sin(motion * 3);
  r.b.rotation.x = 0.012 * Math.cos(motion * 4);
}
let lastFrame = "",
  prev = 0,
  lastTick = -1,
  scrollDelta = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = paused ? 0 : Math.min(0.08, (now - prev) / 1000);
  prev = now;
  let key = [
    view,
    ...P,
    angle,
    zoom,
    cameraMode,
    quality,
    innerWidth,
    innerHeight,
    routeNo,
    reduce,
    scrollDelta,
    elapsed,
    runs[0],
    spin,
  ].join();
  if (paused && lastFrame === key && lastTick >= 0) return;
  lastFrame = key;
  let f = physics(P),
    mobile = innerWidth <= 850;
  if (dt) {
    spin += (P[7] / 3.6 / 0.38) * dt;
    seconds += dt;
    dist += (f.v / 3.6) * dt;
    energy += (f.kw * dt) / 3.6;
    elapsed += dt;
  }
  land.visible = ![1, 2, 3, 5].includes(view);
  cut.visible = view === 1;
  racing.visible = view === 2;
  plot.visible = view === 3;
  field.visible = bot.root.visible = view === 5;
  scene.background = new T.Color(0x102523);
  scene.fog.density = land.visible ? 0.049 : 0;
  let target = new V(),
    eye = new V(),
    shift = [2, 3, 5].includes(view) ? 0.203 : 0.18,
    orbit = angle;
  if (land.visible) {
    pose(car, f, dist);
    land.rotation.x = -P[5] * rad * 0.56;
    grove.position.z = (dist % 4.8) - 2.4;
    soilTex.offset.y = dist / 4.1;
    groundMat.color.setScalar(1.05 - 0.68 * f.t);
    groundMat.roughness = 1 - 0.54 * f.t;
    sun.position.x = -5 + Math.sin(seconds * 0.18) * 1.6;
    for (let i = 0; i < 135; i++) {
      let a = (spin * 0.17 + i * 0.173) % 1,
        b = Math.sin(i * 497),
        size = (0.012 + 0.019 * Math.abs(b)) * (1 - a) * Math.min(1, P[7] / 3);
      dummy.position.set(
        (i % 2 ? 1 : -1) * (0.79 + b * a * 0.49),
        0.08 + Math.sin(pi * a) * (0.1 + (0.8 - f.t * 0.66) * Math.abs(b)),
        -0.9 - a * (0.7 + 2 * (1 - f.t)),
      );
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      specks.setMatrixAt(i, dummy.matrix);
    }
    specks.material.color.set(f.t > 0.6 ? 0x53321a : 0xe7c397);
    specks.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 120; i++) {
      dummy.position.set(
        (i % 2 ? 1 : -1) * 0.765,
        0.004,
        -0.68 - Math.floor(i / 2) * 0.14 + (dist % 0.14),
      );
      dummy.scale.set(0.22, 0.012 + 0.024 * f.t, 0.069);
      dummy.updateMatrix();
      tracks.setMatrixAt(i, dummy.matrix);
    }
    tracks.instanceMatrix.needsUpdate = true;
    let mode = view === 7 ? 2 : view === 8 ? 1 : cameraMode;
    eye.set(
      ...[
        [2.56, 1.45, 3.67],
        [1.99, 0.55, 1.66],
        [0.31, 7, 1.05],
        [-2, 1.9, -3.7],
      ][mode],
    );
    target.set(0, mode === 1 ? 0.49 : 0.77, mode === 1 ? 0.39 : 0);
    orbit += reduce ? 0 : 0.08 * Math.sin(seconds * 0.17);
    if (view === 4) shift = 0.05;
  } else if (view === 1) {
    eye.set(0, -0.054, 3.22);
    rollCutaway(f, dt);
    target.y = -0.054;
  } else if (view === 2) {
    let fs = raceData();
    fs.forEach((a, i) => {
      runs[i] += (dt * a.v) / 3.6;
      cons[i] += (dt * a.kw) / 3.6;
    });
    let lead = Math.max(...runs);
    fleet.forEach((r, i) => {
      pose(r, fs[i], runs[i]);
      r.root.position.z = runs[i] - lead;
      laneTex[i].material.roughness = 1 - 0.68 * fs[i].t;
    });
    soilTex.offset.y = lead / 6.875;
    let gap = lead - Math.min(...runs);
    if (gap > 29) restart();
    eye.set(0.1, 9 + gap * 0.78, 9 + gap * 0.3);
    target.z = -gap * 0.5;
  } else if (view === 3) {
    eye.set(5.9, 6.6, 9.7);
    target.y = 0.82;
  } else if (view === 5) {
    eye.set(0, 43, 33);
    let route = routes[routeNo];
    bot.root.visible = !!route;
    if (route) {
      let t = elapsed % route.time;
      for (let j = 1; j < route.path.length; j++) {
        let a = route.path[j - 1],
          b = route.path[j],
          dx = b.x - a.x,
          dy = b.y - a.y,
          duration = (3.6 * Math.hypot(dx, dy)) / b.v;
        if (t <= duration) {
          let h = t / duration;
          bot.root.position.set(
            a.x + dx * h,
            a.height + (b.height - a.height) * h + 0.84,
            a.y + dy * h,
          );
          bot.root.rotation.y = Math.atan2(dx, dy);
          pose(bot, b, elapsed);
          break;
        }
        t -= duration;
      }
    }
  }
  // Dolly and orbit create real parallax between the tire, canopy and horizon.
  const travel = 2 * scrollDelta;
  const arc = [0.56, 0.18, -0.27, 0.83, 0.46, -0.34, 0.46, 0.68, -0.36][view];
  orbit += travel * arc;
  if (view === 0 && cameraMode === 0) {
    target.y += 0.32 * travel;
    eye.y += 0.79 * travel;
    target.z -= 0.42 * travel;
  } else if (view === 1) {
    target.y += travel * 0.24;
    eye.y = target.y;
    orbit = 0;
  } else if (view === 5 || view === 2) {
    eye.y *= 1 + 0.21 * travel;
  } else if (view === 3) {
    eye.y += 2.4 * travel;
  }
  eye
    .sub(target)
    .multiplyScalar(
      zoom *
        (1 + travel * (view === 0 ? 0.36 : 0.12)) *
        (mobile
          ? Math.max(1.3, 1.08 / camera.aspect)
          : Math.max(1, 1.52 / camera.aspect)),
    )
    .applyAxisAngle(new V(0, 1, 0), orbit)
    .add(target);
  camera.position.lerp(eye, view === 1 || paused || reduce || lastTick < 0 ? 1 : 0.16);
  camera.lookAt(target);
  if (view === 3)
    plot.children
      .filter((a) => a.material?.map)
      .forEach((a) => a.quaternion.copy(camera.quaternion));
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    mobile ? 0 : -innerWidth * shift,
    innerHeight * ((mobile ? 0.23 : 0) - travel * 0.052),
    innerWidth,
    innerHeight,
  );
  renderer.render(scene, camera);
  if (now - lastTick > 165 || lastTick < 0) {
    update(f);
    lastTick = now;
  }
}
