/** pnpm check:plan — print the fixture plan day by day and run every engine invariant. */
import { checkInvariants } from "../src/engine/invariants";
import { generatePlan } from "../src/engine/generate";
import { fixtureInput } from "../src/lib/fixture";

const verbose = process.argv.includes("--verbose");
const cases = [
  { name: "UoM B23S5 / IT student (8h / 10h)", input: fixtureInput({ normalMaxHours: 8, crunchMaxHours: 10 }) },
  { name: "Tight: 4h / 5h a day", input: fixtureInput({ normalMaxHours: 4, crunchMaxHours: 5 }) },
  { name: "Over capacity: starts 5 Jan, 4h / 4h", input: fixtureInput({ planStart: "2027-01-02", normalMaxHours: 4, crunchMaxHours: 4 }) },
];
let failed = 0;
for (const c of cases) {
  const t0 = performance.now();
  const plan = generatePlan(c.input);
  const ms = performance.now() - t0;
  const v = checkInvariants(c.input, plan, { minDays: 3 });
  console.log(`\n=== ${c.name} — ${plan.health.status}, ${ms.toFixed(0)} ms, ${v.length} violation(s)`);
  console.log(`need ${plan.health.totalNeedHours} h / capacity ${plan.health.totalCapacityHours} h; triage: ${plan.triage.length}`);
  for (const w of plan.warnings) console.log("  ⚠", w.message);
  if (verbose) for (const d of plan.days) {
    const h = d.blocks.reduce((a, b) => a + (new Date(b.end).getTime() - new Date(b.start).getTime()) / 3600000, 0);
    console.log(d.date, d.kind.padEnd(14), `${h.toFixed(1)}h`.padStart(6), d.blocks.map((b) => `${b.start.slice(11, 16)} ${b.moduleId ?? "flex"}:${b.type}`).join(" | "));
  }
  for (const x of v.slice(0, 15)) console.log("  ✗", `rule ${x.rule}`, x.date ?? "", x.message);
  if (v.length || ms > 300) failed++;
}
if (failed) { console.error(`\n${failed} case(s) failed`); process.exit(1); }
console.log("\nAll invariants hold.");
