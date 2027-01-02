/** `npm run quality:capture`, `:compare`, `:verify`, `:rescore` and `:pr`. See docs/quality-baselines.md for their arguments. */
import { mkdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, type ParseArgsConfig } from "node:util";
import { captureRun, rescoreRun } from "./capture.js";
import { compareRuns } from "./compare.js";
import type { ArchivedProtocol, Cohort, RunSummary } from "./model.js";
import { compareWithMergeBase, writeComparison } from "./regenerate.js";
import { readRun } from "./run-files.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const [command, ...args] = process.argv.slice(2);
const parse = <T extends NonNullable<ParseArgsConfig["options"]>>(options: T) => parseArgs({ args, options }).values;
const text = { type: "string" } as const;
const schedule = {
  cohort: { type: "string", default: "development" },
  protocol: { type: "string", default: join(root, "evaluation/quality/protocol.json") },
} as const;
const progress = console.log;

function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`--${name} is required.`);
  return value;
}
const path = (value: string | undefined, name: string): string => resolve(required(value, name));

async function readSchedule(values: { cohort: string; protocol: string }): Promise<{ cohort: Cohort; protocol: ArchivedProtocol }> {
  const { cohort } = values;
  if (cohort !== "development" && cohort !== "validation") throw new Error("--cohort must be development or validation.");
  return { cohort, protocol: JSON.parse(await readFile(resolve(values.protocol), "utf8")) };
}
const words = ({ profiles }: RunSummary): string =>
  profiles.reduce((total, profile) => total + profile.words, 0).toLocaleString();

async function run(): Promise<string> {
  switch (command) {
  case "capture": {
    const values = parse({ id: text, out: text, ...schedule, "generator-root": text, "root-engine": text });
    const out = path(values.out, "out");
    const generatorRoot = values["generator-root"] && resolve(values["generator-root"]);
    const summary = await captureRun({
      root, generatorRoot, out, id: required(values.id, "id"), ...await readSchedule(values),
      rootEngine: values["root-engine"], progress,
    });
    return `Captured ${words(summary)} traced outputs: ${out}`;
  }
  case "rescore": {
    const values = parse({ run: text, id: text, out: text });
    const out = path(values.out, "out");
    const summary = await rescoreRun({ root, input: path(values.run, "run"), out, id: required(values.id, "id"), progress });
    return `Rescored ${words(summary)} archived outputs without generation: ${out}`;
  }
  case "verify": {
    const { manifest } = await readRun(path(parse({ run: text }).run, "run"), true);
    return `Verified every archived artifact for ${manifest.id}.`;
  }
  case "compare": {
    const values = parse({
      baseline: text, candidate: text, previous: text, out: text,
      probe: { type: "string", multiple: true, default: [] }, "strict-environment": { type: "boolean" },
    });
    const out = path(values.out, "out");
    const probes = await Promise.all(values.probe.map(async probe => (await readRun(resolve(probe))).manifest));
    const report = compareRuns({
      baseline: await readRun(path(values.baseline, "baseline")), candidate: await readRun(path(values.candidate, "candidate")),
      previous: values.previous ? await readRun(resolve(values.previous)) : undefined,
    }, { probes, strictEnvironment: values["strict-environment"] });
    await mkdir(dirname(out), { recursive: true });
    await mkdir(out);
    await writeComparison(out, report);
    return `Compared verified summaries: ${out}`;
  }
  case "pr": {
    const values = parse({ base: { type: "string", default: "origin/main" }, out: text, ...schedule });
    const out = resolve(values.out ?? join(root, "memory/quality-pr", new Date().toISOString().replace(/[:.]/g, "-")));
    await compareWithMergeBase({ root, base: values.base, out, ...await readSchedule(values), progress });
    return `Compared the merge base with ${values.base} against the current checkout: ${join(out, "comparison.md")}`;
  }
  default: throw new Error("Use capture, rescore, verify, compare, or pr. See docs/quality-baselines.md for arguments.");
  }
}

try {
  console.log(await run());
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
