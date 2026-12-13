const chapters = [...document.querySelectorAll("section")],
  titles = [
    "Orchard",
    "Soil cutaway",
    "Traction race",
    "Slip surface",
    "Monte Carlo",
    "Route planner",
    "Field lab",
    "Implications",
    "Methods",
  ];
const fields = [
  ["Water", "%", 0, 60, 0.1],
  ["Sand", "%", 0, 100, 1],
  ["Silt", "%", 0, 100, 1],
  ["Clay", "%", 0, 100, 1],
  ["Bulk density", "g/cm³", 0.93, 1.8, 0.001],
  ["Slope", "°", 0, 30, 1],
  ["Vehicle mass", "kg", 100, 2000, 10],
  ["Drive speed", "km/h", 0, 15, 0.5],
  ["Tire pressure", "psi", 5, 40, 1],
  ["Porosity", "%", 32.1, 64.9, 0.1],
];
const num = (x, d = 1) => x.toFixed(d),
  pct = (x) => num(100 * x) + "%",
  table = (heads, rows) =>
    "<table><thead><tr>" +
    heads.map((x) => "<th>" + x + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (a) => "<tr>" + a.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table>";
let historyData = [],
  lastLog = -1;
const por = () => 100 * (1 - P[4] / 2.65);
function range(i, name) {
  let [label, u, min, max, step] = fields[i];
  return (
    "<label>" +
    (name || label) +
    '<output></output><input type=range data-p="' +
    i +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '"></label>'
  );
}
$("#controls").innerHTML = [0, 1, 2, 3, 9, 4, 5, 6, 7, 8]
  .map((i) => range(i))
  .join("");
// surface controls share the live lab parameters
$("#surfcontrol").innerHTML = range(0) + range(3) + range(5);
$("#soilcontrol").innerHTML = range(0) + range(4) + range(6);
$("#rain").innerHTML = range(0, "Rainfall effect · water") + range(5);
$("#routecontrol").innerHTML = range(0, "Background water") + range(6);
$("#preset").innerHTML =
  Object.keys(presets)
    .map((x) => "<option>" + x + "</option>")
    .join("") + "<option disabled>Custom</option>";
$("#preset").onchange = (e) => {
  P = presets[e.target.value].slice();
  refresh();
};
document.querySelectorAll("[data-p]").forEach(
  (el) =>
    (el.oninput = () => {
      let i = +el.dataset.p,
        x = +el.value;
      if (i === 9) P[4] = clamp(2.65 * (1 - x / 100), 0.93, 1.8);
      else P[i] = x;
      if (i >= 1 && i <= 3) {
        let [a, b] = [1, 2, 3].filter((j) => j !== i);
        P[a] = Math.round(
          (100 - x) * (P[a] + P[b] ? P[a] / (P[a] + P[b]) : 0.5),
        );
        P[b] = 100 - x - P[a];
      }
      $("#preset").value = "Custom";
      refresh();
    }),
);
function raceData() {
  return [
    [90, 5, 5],
    [40, 40, 20],
    [20, 15, 65],
  ].map((t) => physics([P[0], ...t, ...P.slice(4)]));
}
function refresh() {
  P[0] = Math.min(P[0], por(), 60);
  document.querySelectorAll("[data-p]").forEach((el) => {
    let i = +el.dataset.p,
      y = i === 9 ? por() : P[i];
    if (i === 0) el.max = Math.min(60, por());
    el.value = y;
    el.previousElementSibling.textContent =
      num(y, i === 4 ? 3 : [0, 7, 9].includes(i) ? 1 : 0) + " " + fields[i][1];
  });
  let f = physics(P);
  if (view === 1) {
    sectionData(f);
    $("#soiltext").textContent =
      num(por()) +
      "% pore volume · " +
      pct(f.t) +
      " filled with water · " +
      num(f.sink * 100) +
      " cm illustrative sinkage";
  }
  if (view === 3) {
    drawSurface();
    $("#probe").textContent =
      "Current slip　" + pct(f.s) + "　 /　 Stall risk　" + pct(f.risk);
  }
  if (view === 5) {
    drawMap();
    $("#paths").innerHTML = routes
      .map(
        (r, i) =>
          '<button data-r="' +
          i +
          '" class="' +
          (i === routeNo ? "active" : "") +
          '">' +
          ["Shortest", "Energy", "Low risk"][i] +
          "<span>" +
          (r
            ? num(r.len, 0) +
              " m · " +
              num(r.time, 0) +
              " s · " +
              num(r.wh, 1) +
              " Wh · " +
              num(100 * r.risk, r.risk < 0.0001 ? 5 : 2) +
              "%"
            : "Blocked") +
          "</span></button>",
      )
      .join("");
    document.querySelectorAll("[data-r]").forEach(
      (a) =>
        (a.onclick = () => {
          routeNo = +a.dataset.r;
          refresh();
        }),
    );
  }
  lastTick = -1;
}
function update(f) {
  let values = [
    ["Wheel slip", num(f.s * 100), "%"],
    ["Ground speed", num(f.v, 2), "km/h"],
    ["Stall risk", f.risk < 0.0001 ? "<0.01" : num(f.risk * 100, 2), "%"],
    ["Energy", num(energy), "Wh"],
    ["Distance", num(dist), "m"],
    ["Coverage", num(f.ac, 2), "ac/h"],
    ["Drive speed", P[7], "km/h"],
    ["Traction", num(f.te * 100), "%"],
    ["Sinkage", num(f.sink * 100), "cm"],
    ["Resistance", num(f.res, 0), "N"],
    ["Field efficiency", num(f.eff * 100), "%"],
  ];
  if (view === 2)
    $("#scores").innerHTML = table(
      ["Lane", "Slip", "Travel", "Wh"],
      raceData().map((b, i) => [
        ["Sand", "Loam", "Clay"][i],
        pct(b.s),
        num(runs[i]) + " m",
        num(cons[i]),
      ]),
    );
  $("footer").innerHTML = values
    .slice(0, view === 6 ? 11 : 5)
    .map(
      ([l, v, u]) =>
        "<div><span>" + l + "</span><b>" + v + "</b> <em>" + u + "</em></div>",
    )
    .join("");
  if (seconds - lastLog >= 1) {
    historyData.push([
      seconds,
      ...P,
      por(),
      f.s * 100,
      f.v,
      f.risk,
      energy,
      dist,
      f.ac,
      f.te,
      f.sink,
      f.res,
      f.eff,
    ]);
    lastLog = seconds;
  }
}
function restart() {
  runs.fill(0);
  cons.fill(0);
}
$("#restart").onclick = restart;
$("#reset").onclick = () => {
  P = presets["Moist orchard loam"].slice();
  $("#preset").selectedIndex = 0;
  restart();
  historyData = [];
  passPhase = -Math.PI / 2;
  passSpin = 0;
  seconds = spin = energy = dist = angle = cameraMode = 0;
  zoom = 1;
  lastLog = -1;
  refresh();
  cameraButtons();
};
$("#csv").onclick = () => {
  lastLog = -1;
  update(physics(P));
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "sim_s,water_pct,sand_pct,silt_pct,clay_pct,density,slope_deg,mass_kg,command_kmh,psi,porosity_pct,slip_pct,ground_kmh,stall_risk,Wh,distance_m,ac_hr,traction_fraction,sink_m,resistance_N,field_efficiency\n" +
          historyData
            .map((r) => r.map((x) => +x.toFixed(6)).join(","))
            .join("\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "breaking-new-ground-simulation.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
};
function play() {
  $("#play").textContent = paused ? "▶　Play" : "Ⅱ　Pause";
}
$("#play").onclick = () => {
  paused = !paused;
  play();
};
play();
let pop = $("#pop");
$("#menu").onclick = () => {
  pop.hidden = !pop.hidden && pop.dataset.type === "menu";
  pop.dataset.type = "menu";
  pop.innerHTML = chapters
    .map(
      (c, i) =>
        '<a href="#' + c.id + '">0' + (i + 1) + "　" + titles[i] + "</a>",
    )
    .join("");
};
$("#gear").onclick = () => {
  pop.hidden = !pop.hidden && pop.dataset.type === "settings";
  pop.dataset.type = "settings";
  pop.innerHTML =
    "<label>Graphics<select id=q><option>Low</option><option>Balanced</option><option>High</option></select></label><label><input type=checkbox id=motion> Reduce motion</label><p class=note>Drag to orbit · + / − to zoom<br>Telemetry tracks the lab rover.</p>";
  $("#q").selectedIndex = quality;
  $("#q").onchange = (e) => {
    quality = e.target.selectedIndex;
    resize();
  };
  $("#motion").checked = reduce;
  $("#motion").onchange = (e) => {
    reduce = e.target.checked;
    document.documentElement.style.scrollBehavior = reduce ? "auto" : "smooth";
    if (reduce) paused = true;
    scrollView();
    play();
  };
};
document.addEventListener("click", (e) => {
  if (!e.target.closest("nav,#pop") || e.target.closest("a")) pop.hidden = true;
});
function cameraButtons() {
  let modes = [0, 6].includes(view) ? ["Orbit", "Tires", "Aerial", "Rear"] : [];
  $("#cam").innerHTML =
    modes
      .map(
        (v, i) =>
          '<button class="' +
          (i === cameraMode ? "active" : "") +
          '">' +
          v +
          "</button>",
      )
      .join("") +
    '<button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button>';
  $("#cam").hidden = view === 4;
  $("#cam").style.display = view === 4 ? "none" : "flex";
  [...$("#cam").children].forEach(
    (a, i) =>
      (a.onclick = () => {
        if (i < modes.length) {
          cameraMode = i;
          angle = 0;
          zoom = 1;
          cameraButtons();
        } else zoom = clamp(zoom * (i === modes.length ? 0.84 : 1.19), 0.48, 2);
      }),
  );
}
let canvas = renderer.domElement;
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (view !== 1 && canvas.hasPointerCapture(e.pointerId)) angle += e.movementX * 0.009;
};
// Depth follows the viewport, independently of playback and simulation time.
function scrollView() {
  const H = innerHeight,
    compact = innerWidth <= 850;
  const boxes = chapters.map((c) => c.getBoundingClientRect());
  let k = 0;
  const distances = boxes.map(({ top, bottom }, i) => {
    if (top <= H * 0.5) k = i;
    // Keep the camera steady while a long control panel passes through the viewport.
    return reduce
      ? 0
      : clamp((top > 0 ? top : Math.min(0, bottom - H)) / H, -1, 1);
  });
  scrollDelta = distances[k];
  const depth = scrollDelta * 2;
  const fade = clamp((Math.abs(depth) - 0.62) / 0.38);
  const progress = clamp(
    scrollY / Math.max(1, document.documentElement.scrollHeight - H),
  );
  $("#progress").style.width = 100 * progress + "%";
  chapters.forEach((c, i) => {
    const d = distances[i],
      card = c.firstElementChild;
    card.style.transform =
      "translate3d(0," + -d * H * (compact ? 0.09 : 0.25) + "px,0)";
    card.style.opacity = 1 - clamp((Math.abs(d) - 0.29) * 2.1);
    card.style.pointerEvents = Math.abs(d) > 0.54 ? "none" : "auto";
    const heading = card.querySelector("h1,h2");
    heading.style.transform =
      "translate3d(" +
      -d * (compact ? 12 : 45) +
      "px," +
      -d * (i ? 12 : 39) +
      "px,0)";
    card.querySelector("small").style.transform =
      "translateX(" + -d * 76 + "px)";
  });
  $("#stage").style.opacity = 1 - .82 * fade * fade;
  $("#chart").style.transform = "translateY(" + depth * H * 0.16 + "px)";
  $("#chart").style.opacity = 1 - fade;
  $("#caption").style.transform = "translateY(" + depth * 36 + "px)";
  $("#caption").style.opacity = 1 - fade;
  $("footer").style.opacity = 1 - clamp(Math.abs(depth) * 1.6);
  if (k === view && document.body.dataset.i != null) return;
  view = k;
  document.body.dataset.i = view;
  zoom = 1;
  angle = cameraMode = 0;
  if (view === 2) restart();
  $("#menu").textContent = "0" + (view + 1) + " / 09　 Chapters ⌄";

  $("#chart").hidden = view !== 4;
  $("#caption").textContent = [
    "BNG–04　 /　Simulated almond orchard",
    "Slow motion　 /　Front tire",
    "Sand　　 ·　　 Loam　　 ·　　 Clay",
    "Vertical　 /　Slip 0–100%",
    "Seed 141　 /　Synthetic draws",
    "A → B　 /　Relative exposure",
    "Live model　 /　2 m swath",
    "Aerial survey　 /　Simulated",
    "BNG–04　 /　Independent study",
  ][view];
  cameraButtons();
  refresh();
}
window.addEventListener("scroll", scrollView, { passive: true });
window.addEventListener("resize", scrollView);
scrollView();
$("#mcstory").textContent =
  "The rover stalled in " +
  pct(stats.rate) +
  " of simulated scenarios. This fraction describes the chosen range of test conditions. It does not estimate how often a real rover gets stuck.";
$("#chart").innerHTML =
  "<small>Slip distribution · simulated counts</small><div class=bars>" +
  stats.hist
    .map(
      (x, i) =>
        '<button aria-label="Slip bin ' +
        i * 5 +
        '" style="height:' +
        (100 * x) / Math.max(...stats.hist) +
        '%"></button>',
    )
    .join("") +
  '</div><div class=tag>0%　　　　　Wheel slip <span style="float:right">100%</span></div><p id=bin>Amber · 1,052 full stalls</p>';
document
  .querySelectorAll(".bars button")
  .forEach(
    (b, i) =>
      (b.onfocus =
        b.onmouseenter =
        b.onclick =
          () =>
            ($("#bin").textContent =
              i === 19
                ? "100% slip · 1,052 stalls"
                : i * 5 +
                  " to <" +
                  (i + 1) * 5 +
                  "% slip · " +
                  stats.hist[i] +
                  " draws")),
  );
$("#obs").innerHTML = table(
  ["Water · dry basis", "10 cm", "15 cm", "20 cm"],
  [
    ["16–18%", "8.50%", "18.41%", "24.70%"],
    ["19–22%", "11.94%", "20.75%", "28.81%"],
    ["23–25%", "15.28%", "25.70%", "34.90%"],
  ],
);
const dialog = $("dialog");
function show(title, body) {
  $("#report").innerHTML = "<h2>" + title + "</h2>" + body;
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
$("#details").onclick = () =>
  show(
    "Can the model generalize?",
    "<p>Five shuffled folds, 8,948 moving simulations. Errors in slip percentage points. Each prediction comes from a model fitted on other draws.</p>" +
      table(
        ["Estimator", "RMSE", "MAE", "R²"],
        ["ols", "forest"].map((m, i) => [
          i ? "Random forest" : "Linear",
          ...stats[m].map((x) => num(x, 3)),
        ]),
      ) +
      "<p>Linear adjusted R² " +
      num(stats.adj, 3) +
      ". At the mean feature vector the fitted slip is 10.43%. Classical 95% mean interval 10.37–10.50%, individual interval 4.10–16.77%. Residual skew " +
      num(stats.skew, 2) +
      " and an association between fitted values and absolute error (Spearman ρ = " +
      num(stats.corr, 2) +
      ") make these intervals approximate.</p><p>Separate logistic classifier, all 10,000 draws. Cross-validated AUC " +
      num(stats.auc, 3) +
      " and Brier score " +
      num(stats.brier, 3) +
      ". This classifier supplies the displayed risk. The force equation supplies motion.</p><h3>Forest impurity importance</h3>" +
      table(
        ["Feature", "Share"],
        Object.entries(stats.importance)
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => [k, pct(v)]),
      ) +
      "<p>Correlated predictors share importance. This ranking describes the simulator only.</p>",
  );
$("#factors").onclick = () =>
  show(
    "Two factors, nine cells",
    "<p>Simulated stall frequency by texture and fraction of pore space filled. Each cell reuses the same 10,000 draws of other inputs, including strength noise.</p>" +
      table(
        ["Texture", "20%", "55%", "90%"],
        stats.grid.map((r, i) => [
          ["Sand", "Loam", "Clay"][i],
          ...r.map((y) => num(y, 2) + "%"),
        ]),
      ) +
      "<p>Two-way ANOVA decomposition across cell means, in squared percentage points.</p>" +
      table(
        ["Source", "df", "SS"],
        stats.ss.map((x, i) => [
          ["Texture", "Saturation", "Interaction"][i],
          [2, 2, 4][i],
          num(x, 2),
        ]),
      ) +
      "<p>No residual degrees of freedom remain in this saturated table. No synthetic p-values are reported. A real field experiment needs replicated independent blocks.</p>",
  );
$("#methods").onclick = () =>
  show(
    "Evidence & assumptions",
    `<p><a href="https://scispace.com/pdf/performance-evaluation-of-a-light-tractor-during-plowing-at-2x2f4r3q69.pdf">Inchebron et al. (2012), Tables 1–4</a>. Three randomized blocks. Reconstructing the reported moisture × depth interaction from rounded mean squares gives F(4,16) = 3.1 / 0.138 = 22.46. The trial used dry-basis water and a plow. No rover calibration was attempted.</p>
<p><a href="https://www.nrcs.usda.gov/sites/default/files/2022-10/Soil%20Bulk%20Density%20Moisture%20Aeration.pdf">USDA NRCS</a>. Porosity = 1 − bulk density / 2.65. Volumetric water cannot exceed pore volume.</p>
<p><a href="https://elibrary.asabe.org/data/pdf/6/ttp2003/Lecture27.pdf">Zoz & Grisso, equations 14–16</a>. The Brixius mobility number B relates cone resistance, wheel load and tire dimensions. Compute net traction as 0.88(1 − exp(−0.1B))(1 − exp(−7.5s)) − 1/B − 0.5s/√B. Solve for a demand of 0.09 + tan(grade). Below capacity at s = 0.4 implies a modeled stall.</p>
<p>The strength relationship, pressure response, sinkage illustration, load and efficiency settings are assumptions. The model represents steady driven motion without braking or rollover dynamics. Controls explore hypothetical conditions and do not establish equipment limits.</p>
<p>Inspired by the modular <a href="https://bonsairobotics.ai/news/amiga-flex/">Amiga</a>, <a href="https://bonsairobotics.ai/intelligence/">Bonsai Intelligence</a> and <a href="https://bonsairobotics.ai/news/bonsai-robotics-unveils-bonsai-world-to-accelerate-physical-ai-across-rugged-environments/">Bonsai World</a>. Navigation here uses a known grid without camera perception.</p>`,
  );
requestAnimationFrame(frame);
let pressX;
canvas.addEventListener("pointerdown", (e) => (pressX = e.clientX));
canvas.addEventListener("pointerup", (e) => {
  if (view !== 3 || Math.abs(e.clientX - pressX) > 4) return;
  let ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    ),
    camera,
  );
  let hit = ray.intersectObject(surface)[0];
  if (!hit) return;
  P[0] = Math.min(60, por()) * clamp(hit.point.x / 5 + 0.5);
  let input = $('#surfcontrol [data-p="3"]');
  input.value = 100 * clamp(hit.point.z / 5 + 0.5);
  input.dispatchEvent(new Event("input"));
});
