import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { loadJson, runCommand, saveNew } from "../cli-helpers.js";
import type { Snapshot } from "../model.js";
import { allocateComparison, packetFor, validatePlan } from "./comparison-allocation.js";
import { freezeComparison } from "./comparison-freeze.js";
import { inferWrittenComparison } from "./comparison-inference.js";
import { buildComparisonReport } from "./comparison-report.js";
import type {
  ComparisonExport, ComparisonPlan, ComparisonRegistration, EnrollmentRoster, WrittenComparison,
} from "./comparison-model.js";

const save = (path: string, content: unknown) => saveNew(path, `${JSON.stringify(content, null, 2)}\n`);

await runCommand({
  async prepare({ one }) {
    const comparison = freezeComparison(await loadJson<ComparisonRegistration>(one("registration")), {
      baseline: await loadJson<Snapshot>(one("baseline")), candidate: await loadJson<Snapshot>(one("candidate")),
    });
    const plan = allocateComparison(comparison);
    await mkdir(one("out"), { mode: 0o700 });
    await save(join(one("out"), "comparison.json"), comparison);
    await save(join(one("out"), "plan.json"), plan);
    return `Prepared owner-only comparison ${comparison.digest}; ${plan.sessions.length} planned sessions. No observations collected.`;
  },
  async packet({ one }) {
    const comparison = await loadJson<WrittenComparison>(one("input")), plan = await loadJson<ComparisonPlan>(one("plan"));
    validatePlan(comparison, plan);
    await save(one("out"), packetFor(comparison, plan, one("session")));
    return "Exported one blinded packet containing only the rubric, opaque IDs and spellings.";
  },
  async report({ one }) {
    await save(one("out"), buildComparisonReport(await loadJson<ComparisonExport>(one("input"))));
    return "Wrote descriptive condition/stratum/slot report; no population inference or identity verification.";
  },
  async infer({ one, maybe }) {
    const roster = maybe("roster");
    const data = await loadJson<ComparisonExport>(one("input"));
    await save(one("out"), inferWrittenComparison(data, roster ? await loadJson<EnrollmentRoster>(roster) : undefined));
    return "Wrote approximate preregistered crossed-factor inference; no automatic quality or population-generalization verdict.";
  },
}, ["registration", "baseline", "candidate", "roster", "input", "plan", "session", "out"]);
