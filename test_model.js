const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  vm = require("node:vm");
const cx = vm.createContext({});
for (const name of ["results.js", "physics.js"])
  vm.runInContext(fs.readFileSync(name, "utf8"), cx);
const { physics, plan, presets, P } = vm.runInContext(
  "({physics,plan,presets,P})",
  cx,
);
for (const p of Object.values(presets)) {
  const f = physics(p);
  assert.equal(p[1] + p[2] + p[3], 100);
  assert(f.s >= 0 && f.s <= 1 && f.risk >= 0 && f.risk <= 1);
  assert(Math.abs(f.v - p[7] * (1 - f.s)) < 1e-6);
}
assert.equal(physics(presets["Saturated clay"]).s, 1);
assert.equal(physics([...P.slice(0, 7), 0, 12]).v, 0);
const [short, eco, safe] = plan().routes;
assert.equal(short.len, 28);
assert(eco.wh < short.wh);
assert(safe.risk * safe.len < short.risk * short.len);
assert(Math.abs(short.wh - 29.71529) < 0.0001);
console.log("Preset and routing checks passed.");
