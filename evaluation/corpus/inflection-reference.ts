import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { lexiconReference } from "../../src/config/data/american/lexicon-reference.js";
import { inflectionContexts, smoothedTargetProbability } from "../../src/core/morphology/inflection-model.js";
import { targetProbability } from "../../src/core/morphology/inflections.js";
import { fitIdentity, parseMappedRootsJsonl, stressedPronunciationKey, type MappedRootRow } from "./fit-tables.js";
import { sOnlyOddsLimit } from "./inflection-fit.js";

type Ending = "ed" | "ing" | "s";
export interface Observation {
  ending: Ending;
  fold: number;
  contexts: string[];
}

// The mapped corpus already links each surface to its audited terminal stem.
// Ignore bare and prefix-only forms (including "sing" and "resing"). Only
// count -s if the base explains the spelling, excluding -ness, -less, -ous.
const prefixes = ["", "un", "re", "dis", "pre", "over", "out", "mis", "in", "im"];

export function hasSuffix(stem: string, surface: string): boolean {
  return !prefixes.some(prefix => prefix + stem === surface);
}

export function inflectionOf(stem: string, surface: string): Ending | undefined {
  if (!hasSuffix(stem, surface)) return;
  if (surface.endsWith("ed")) return "ed";
  if (surface.endsWith("ing")) return "ing";
  if (!surface.endsWith("s")) return;
  const forms = [stem + "s", stem + "es"];
  if (stem.endsWith("y")) forms.push(stem.slice(0, -1) + "ies");
  if (forms.some(form => prefixes.some(prefix => prefix + form === surface))) return "s";
}

/** The context keys of a root's length, final stress and last syllable, and its held-out fold. */
export function rootContexts({ source, phones, splits }: MappedRootRow) {
  const split = splits?.["audited-min3"];
  if (!split || split.status === "unavailable") throw new Error(`Missing audited split for ${source.spelling}`);
  const last = split.syllables.at(-1)!;
  const sounds = (indices: number[]) => indices.map(index => {
    const sound = fitIdentity(phones[index]);
    if (!sound) throw new Error(`Unmapped sound for ${source.spelling}`);
    return sound;
  });
  const stress = phones[last.nucleus[0]].stress;
  if (typeof stress !== "number") throw new Error(`Missing stress for ${source.spelling}`);
  const length = split.syllables.length;
  const contexts = inflectionContexts(length, stress === 1 ? "ˈ" : stress === 2 ? "ˌ" : undefined,
    sounds(last.onset), sounds(last.nucleus), sounds(last.coda), true);
  const fold = createHash("sha256").update(stressedPronunciationKey(phones)).digest().readUInt32BE() % 5;
  return { length, contexts, fold };
}

/** Keep the full suffix denominator separate from the three competing inflections. */
export function collectInflections(roots: readonly MappedRootRow[]) {
  const rimes = new Map<string, { final: string; total: number; syllables: Map<string, number> }>();
  const observations: Observation[] = roots.flatMap(root => {
    const { source, surfaces } = root;
    const { contexts, fold } = rootContexts(root);
    const final = contexts.find(key => key.startsWith("final "))!;
    const rime = contexts.find(key => key.startsWith("rime "))!;
    const syllable = contexts.find(key => key.startsWith("syllable "))!;
    const counts = rimes.get(rime) ?? { final, total: 0, syllables: new Map<string, number>() };
    const total = surfaces.filter(({ spelling }) => hasSuffix(source.spelling, spelling)).length;
    counts.total += total;
    counts.syllables.set(syllable, (counts.syllables.get(syllable) ?? 0) + total);
    rimes.set(rime, counts);
    return surfaces.flatMap(({ spelling }) => {
      const ending = inflectionOf(source.spelling, spelling);
      return ending ? [{ ending, fold, contexts }] : [];
    });
  });
  return { observations, rimes };
}

export function fitInflections(rows: readonly Observation[]) {
  const counts = new Map<string, [number, number]>();
  for (const { ending, contexts } of rows) {
    for (const key of contexts) {
      const pair = counts.get(key) ?? [0, 0];
      pair[ending === "s" ? 1 : 0]++;
      counts.set(key, pair);
    }
  }
  // Back off rare contexts, especially whole syllables, to the preceding level.
  const supported = [...counts].filter(([, [x, y]]) => x + y >= 3);
  return { targets: ["ed", "ing"], alternative: "s", separateStress: true, oddsByFinal: {},
    counts: Object.fromEntries(supported.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) };
}

/** Select the affected rimes from the training fold alone, including any exceptions in the test fold. */
function scoreSOnlyRimes(model: ReturnType<typeof fitInflections>, prior: number, test: readonly Observation[]) {
  const oddsByRime: Record<string, number> = {};
  for (const [key, counts] of Object.entries(model.counts)) {
    if (!key.startsWith("rime ")) continue;
    const limit = sOnlyOddsLimit(counts);
    if (limit !== undefined) oddsByRime[key] = limit;
  }
  const limited = { ...model, oddsByRime };
  const rows = test.filter(row => row.contexts.some(key => Object.hasOwn(oddsByRime, key)));
  const loss = (fit: typeof model) => rows.length ? rows.reduce((sum, { ending, contexts }) => {
    const p = targetProbability(fit, prior, contexts);
    return sum - Math.log2(ending === "s" ? 1 - p : p);
  }, 0) / rows.length : null;
  return { sOnlyN: rows.length, sOnlyBase: loss(model), sOnlyLimited: loss(limited) };
}

/** Five folds by stressed pronunciation. Report binary log loss in bits per inflected surface. */
export function scoreInflections(rows: readonly Observation[]) {
  return Array.from({ length: 5 }, (_, fold) => {
    const train = rows.filter(row => row.fold !== fold);
    const test = rows.filter(row => row.fold === fold);
    const prior = train.filter(row => row.ending !== "s").length / train.length;
    const model = fitInflections(train);
    const loss = (depth: number) => test.reduce((sum, { ending, contexts }) => {
      const p = smoothedTargetProbability(model.counts, prior, contexts.slice(0, depth));
      return sum - Math.log2(ending === "s" ? 1 - p : p);
    }, 0) / test.length;
    return { fold, n: test.length, global: loss(0), length: loss(1), stress: loss(2), rime: loss(4), syllable: loss(5),
      ...scoreSOnlyRimes(model, prior, test) };
  });
}

/** Read the pinned, audited split. */
export function readMappedRoots() {
  const source = "archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz";
  const roots = gunzipSync(execFileSync("git", ["show", source], { maxBuffer: 8 * 1024 * 1024 }));
  const digest = createHash("sha256").update(roots).digest("hex");
  if (digest !== "11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308") {
    throw new Error(`Unexpected mapped roots at ${source}`);
  }
  return { source, digest, roots: parseMappedRootsJsonl(roots.toString("utf8")) };
}

/** Verify the audited totals against the generator's reference. */
export function readInflectionReference() {
  const { source, digest, roots } = readMappedRoots();
  const { observations, rimes } = collectInflections(roots);
  for (const ending of ["ed", "ing", "s"] as const) {
    const count = observations.filter(row => row.ending === ending).length;
    if (count !== lexiconReference.affixFrequencies[ending]) throw new Error(`Unexpected -${ending} count: ${count}`);
  }
  const suffixed = [...rimes.values()].reduce((sum, row) => sum + row.total, 0);
  const expected = Object.values(lexiconReference.templates).reduce((sum, row) => sum + row.suffixed + row.both, 0);
  if (suffixed !== expected) throw new Error(`Unexpected suffixed count: ${suffixed}`);
  return { source, digest, observations, rimes, suffixed };
}
