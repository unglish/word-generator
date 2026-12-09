// Shared setup for the W5 root-end study. Inputs by environment: REPO (a checkout at the commit under study),
// ALIGNED (the writer alignment's aligned.jsonl, writer-alignment-v2, SHA-256 0ce2…6090).
import { readFileSync } from "node:fs";
import { Counts, readAligned, type Root } from "./model.ts";
const R = process.env.REPO;
if (!R) throw new Error("Set REPO to a checkout of unglish/word-generator.");
export const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
export const { createWriterFromLanguage, writeRoot, registerWriter } = await import(`${R}/src/core/writers/registry.ts`);
export const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
export const { createWordStreams } = await import(`${R}/src/core/stage-streams.ts`);
export const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
export const { isLeftOutOfFit } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
export const fallback: Record<string, string> = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
export const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
export const shippedTrigram = createWriterFromLanguage(configFor("fitted-pair-trigram"));
export const aligned: Root[] = process.env.ALIGNED ? readAligned(process.env.ALIGNED) : [];
export const fitted = (roots: Root[]) => roots.filter((r) => !isLeftOutOfFit(r as any));
export const fullCounts = () => new Counts(fitted(aligned));

/** One fixed root: the seed, the selected attempt, and its syllables as sounds. */
export interface FixedSyllable { stress: string | null; onset: string[]; nucleus: string[]; coda: string[] }
export interface FixedRoot { seed: number; k: number; syl: FixedSyllable[]; shipped: string; following: string | null }
export const readFixed = (path: string): FixedRoot[] => readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l));
/** The spell stream the fixed root's writer drew from. */
export const spellStream = (r: FixedRoot) => createWordStreams(createSeededRng(r.seed)).attempt(r.k)("spell");

/** One sound of a root, in onset, nucleus, coda order, with its syllable, slot and stress. */
export interface RootSound { s: string; syl: number; slot: "onset" | "nucleus" | "coda"; stress: string }
export function soundsOfSyllables(syl: FixedSyllable[]): RootSound[] {
  const out: RootSound[] = [];
  syl.forEach((x, i) => {
    const stress = x.stress === "ˈ" ? "primary" : x.stress === "ˌ" ? "secondary" : "unstressed";
    for (const slot of ["onset", "nucleus", "coda"] as const) for (const s of x[slot]) out.push({ s, syl: i, slot, stress });
  });
  return out;
}
/** Sounds of an aligned dictionary root, in the aligner's order (a swap such as `le` keeps /ə l/). */
export function soundsOfAligned(r: Root): RootSound[] {
  return r.pairs.flatMap((p) => p.sounds.map((s) => ({ s: s.sound, syl: s.syllable, slot: s.slot as RootSound["slot"], stress: s.stress })));
}
export const show = (sounds: RootSound[]) => {
  const parts: string[] = []; let syl = -1;
  for (const x of sounds) {
    if (x.syl !== syl) { parts.push((x.stress === "primary" ? "ˈ" : x.stress === "secondary" ? "ˌ" : "")); syl = x.syl; }
    parts[parts.length - 1] += x.s;
  }
  return "/" + parts.join(".") + "/";
};
