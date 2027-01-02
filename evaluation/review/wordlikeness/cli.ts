import { mkdir, readFile, realpath } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadJson, runCommand, saveJson, saveNew } from "../cli-helpers.js";
import type { ReviewExport, Snapshot } from "../model.js";
import { digest } from "../snapshot-data.js";
import { buildReference, CMU_REVISION, CMU_SHA256, SCORING_VERSION, sha256, type ReferenceModel } from "./model.js";
import { buildOrdinaryReference } from "./ordinary.js";
import { scoreSnapshots, type MachineArtifact } from "./artifact.js";
import { evaluate, evaluationMarkdown } from "./evaluate.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const ORDINARY_SHA256 = "9b61f2af444a2177d3cac89464d81e39970ef65a0fab54b3a18465a5dc6c5f3b";
/** The code that decides a score, as recorded in every model and score file. */
const SCORING_SOURCES = [
  ...["model.ts", "score.ts", "artifact.ts"].map(name => `evaluation/review/wordlikeness/${name}`), "evaluation/corpus/cmu.ts",
];
const COMPARATOR_SOURCES = ["score.ts", "arpabet-bigrams.ts", "ipa-to-arpabet.ts"].map(name => `src/phonotactic/${name}`);

interface ModelArtifact { version: string; digest: string; implementation_digest: string; model: ReferenceModel }

const sourceDigest = async (paths: string[]) =>
  digest(await Promise.all(paths.map(async path => ({ path, sha256: sha256(await readFile(join(root, path), "utf8")) }))));

async function readPinned(path: string, expected: string): Promise<string> {
  const text = await readFile(resolve(path), "utf8");
  if (sha256(text) !== expected) throw new Error(`${path} differs from the pinned reference.`);
  return text;
}

async function saveArtifact(path: string, artifact: unknown): Promise<void> {
  await mkdir(dirname(resolve(path)), { recursive: true });
  await saveJson(path, artifact);
}

await runCommand({
  async build({ one, flag }) {
    const cmu = await readPinned(one("corpus"), CMU_SHA256);
    const model = flag("historical-full-cmu")
      ? buildReference(cmu, CMU_REVISION)
      : buildOrdinaryReference(cmu, CMU_REVISION, await readPinned(join(root, "data/cmu/ordinary/spellings.txt"), ORDINARY_SHA256));
    await saveArtifact(one("out"), {
      version: SCORING_VERSION, digest: digest(model), implementation_digest: await sourceDigest(SCORING_SOURCES), model,
    });
    return `Built reference model from ${model.corpus.accepted} pronunciations.`;
  },
  async score({ one, all }) {
    const { version, digest: hash, implementation_digest, model } = await loadJson<ModelArtifact>(one("model"));
    if (version !== SCORING_VERSION || hash !== digest(model) || implementation_digest !== await sourceDigest(SCORING_SOURCES))
      throw new Error("Reference model provenance mismatch; rebuild with this scoring version.");
    const snapshots = await Promise.all(all("snapshot").map(path => loadJson<Snapshot>(path)));
    await saveArtifact(one("out"), scoreSnapshots(snapshots, model, implementation_digest, await sourceDigest(COMPARATOR_SOURCES)));
    return `Scored ${snapshots.length} frozen studies; no words regenerated.`;
  },
  async evaluate({ one, all }) {
    const run = one("run");
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(run)) throw new Error("Use a lowercase alphanumeric/hyphen run name.");
    const exports = await Promise.all(all("input").map(path => loadJson<ReviewExport>(path)));
    const report = evaluate(exports, await loadJson<MachineArtifact>(one("scores")));
    const parent = join(root, "review-exports/wordlikeness");
    await mkdir(parent, { recursive: true, mode: 0o700 });
    if (await realpath(parent) !== parent) throw new Error("Private output directory must not traverse symlinks.");
    const out = join(parent, run);
    await mkdir(out, { mode: 0o700 });
    await saveJson(join(out, "report.json"), report);
    await saveNew(join(out, "report.md"), evaluationMarkdown(report));
    return `Private report written to ${out}.`;
  },
}, ["corpus", "model", "scores", "snapshot", "input", "out", "run"], ["historical-full-cmu"]);
