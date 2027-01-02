import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadJson, runCommand, saveNew } from "./cli-helpers.js";
import { freezeStudy } from "./snapshot.js";
import { OwnerApi } from "./owner-api.js";
import { buildReport, reportMarkdown, responseCsv } from "./report.js";
import type { ReviewExport, Snapshot } from "./model.js";

const studies = fileURLToPath(new URL("./studies/", import.meta.url));
const owner = () => new OwnerApi(process.env.SUPABASE_URL ?? "", process.env.SUPABASE_SECRET_KEY ?? "");

async function saveFiles(directory: string, files: Record<string, string>): Promise<void> {
  await mkdir(directory, { recursive: true });
  for (const [name, text] of Object.entries(files)) await saveNew(join(directory, name), text, 0o666);
}

await runCommand({
  async freeze({ one, maybe }) {
    const id = one("study");
    const snapshot = await freezeStudy(id, Number(maybe("seed") ?? 20260904), Number(maybe("count") ?? 200));
    await saveFiles(studies, { [`${id}.json`]: `${JSON.stringify(snapshot)}\n` });
    return `Frozen ${snapshot.samples.length} draws: ${join(studies, `${id}.json`)}\nDigest: ${snapshot.digest}`;
  },
  async import({ one }) {
    const snapshot = await loadJson<Snapshot>(one("file"));
    await owner().importStudy(snapshot);
    return `Verified and opened study ${snapshot.manifest.study_id}.`;
  },
  async export({ one }) {
    const data = await owner().exportStudy(one("study"));
    const out = resolve(one("out"));
    await saveFiles(out, { "export.json": `${JSON.stringify(data)}\n`, "responses.csv": responseCsv(data) });
    return `Exported ${data.responses.length} responses to ${out}.`;
  },
  async report({ one }) {
    const report = buildReport(await loadJson<ReviewExport>(one("input")));
    const out = resolve(one("out"));
    await saveFiles(out, { "report.json": `${JSON.stringify(report, null, 2)}\n`, "report.md": reportMarkdown(report) });
    return `Wrote report to ${out}.`;
  },
}, ["study", "seed", "count", "file", "input", "out"]);
