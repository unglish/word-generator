import type { Word } from "../../../src/types.js";
import { ipaToArpabet } from "../../../src/phonotactic/ipa-to-arpabet.js";
import { scoreArpabetWords } from "../../../src/phonotactic/score.js";
import { CONSONANTS, VOWELS, contextKey, contexts, keyOf, normalizeSpelling } from "./model.js";
import type { Context, Counts, ReferenceModel, SoundSyllable } from "./model.js";

export interface Component {
  index: number; context: string; token: string; count: number; total: number;
  probability: number | null; log_probability: number | null; diagnostic: string | null;
}
export interface SoundComponent extends Component { prosody: Context }
export interface SoundScore { total: number | null; typicality: number | null; components: SoundComponent[]; diagnostics: string[] }
export interface SpellingScore { total: number | null; normalized: number | null; components: Component[]; diagnostics: string[] }

/** How often the model saw a token in its context. */
function observed(table: Record<string, Counts>, context: string, token: string) {
  const bucket = table[context];
  return bucket ? { count: bucket.counts[token] ?? 0, total: bucket.total } : { count: 0, total: 0 };
}

function unsupportedParts(syllables: SoundSyllable[]): string[] {
  if (!syllables.length) return ["No saved syllables."];
  return syllables.flatMap(({ onset, nucleus, coda }, index) => [
    nucleus.length === 1 && VOWELS.has(nucleus[0]) ? [] : `Syllable ${index}: expected one supported vowel nucleus.`,
    [...onset, ...coda].every(token => CONSONANTS.has(token)) ? [] : `Syllable ${index}: unsupported onset/coda token.`,
  ].flat());
}

/** Multiplies the probabilities of each onset and rime. One unseen part leaves the word without a score. */
export function scoreSound(syllables: SoundSyllable[], model: ReferenceModel, problems: string[] = []): SoundScore {
  const unsupported = [...problems, ...unsupportedParts(syllables)];
  if (unsupported.length) return { total: null, typicality: null, components: [], diagnostics: unsupported };
  const components = syllables.flatMap((syllable, index) => contexts(index, syllables.length, syllable.stressed).map(prosody => {
    const token = keyOf(prosody.constituent === "onset" ? syllable.onset : [...syllable.nucleus, ...syllable.coda]);
    const context = contextKey(prosody);
    const { count, total } = observed(model.constituents, context, token);
    const seen = { index, prosody, context, token, count, total };
    if (!total) return { ...seen, probability: null, log_probability: null, diagnostic: "unobserved-context" };
    if (!count) return { ...seen, probability: 0, log_probability: null, diagnostic: "unseen-constituent-zero-probability" };
    return { ...seen, probability: count / total, log_probability: Math.log(count / total), diagnostic: null };
  }));
  const logs = components.flatMap(component => component.log_probability ?? []);
  const total = logs.length === components.length ? logs.reduce((sum, log) => sum + log, 0) : null;
  const unseen = components.filter(component => component.diagnostic);
  return {
    total,
    typicality: total === null ? null : total / (2 * syllables.length),
    components,
    diagnostics: unseen.map(({ index, context, token, diagnostic }) => `${index} ${context} ${token || "∅"}: ${diagnostic}`),
  };
}

/** Multiplies the smoothed probabilities of each letter after the two before it, and of the end of the word. */
export function scoreSpelling(spelling: string, model: ReferenceModel): SpellingScore {
  const normalized = normalizeSpelling(spelling);
  if (!normalized) return {
    total: null, normalized: null, components: [],
    diagnostics: ["Expected nonempty ASCII letters; input was not stripped or transliterated."],
  };
  const { spelling_alpha: alpha, spelling_vocabulary: vocabulary } = model.method;
  const padded = `^^${normalized}$`;
  const components = [...`${normalized}$`].map((token, index) => {
    const context = padded.slice(index, index + 2);
    const { count, total } = observed(model.characters, context, token);
    const probability = (count + alpha) / (total + alpha * vocabulary);
    const unseen = total ? "unseen-trigram-smoothed" : "unseen-context-uniform";
    return { index, context, token, count, total, probability, log_probability: Math.log(probability), diagnostic: count ? null : unseen };
  });
  const total = components.reduce((sum, component) => sum + component.log_probability, 0);
  return { total, normalized: total / components.length, components, diagnostics: [] };
}

function savedSound(word: Word): { syllables: SoundSyllable[]; diagnostics: string[] } {
  const diagnostics: string[] = [];
  const syllables = word.syllables.map((syllable, index) => {
    const tokens = (part: "onset" | "nucleus" | "coda") => syllable[part].map(({ sound }, position) => {
      const token = ipaToArpabet(sound);
      if (!token) diagnostics.push(`Syllable ${index} ${part}[${position}]: unsupported IPA ${sound}.`);
      return token ?? `<unsupported:${sound}>`;
    });
    return { onset: tokens("onset"), nucleus: tokens("nucleus"), coda: tokens("coda"), stressed: syllable.stress !== undefined };
  });
  return { syllables, diagnostics };
}

export function scoreWord(word: Word, spelling: string, model: ReferenceModel) {
  const { syllables, diagnostics } = savedSound(word);
  const sound = scoreSound(syllables, model, diagnostics);
  const supported = sound.components.length > 0;
  const arpabet = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]).join(" ");
  const bigram = supported ? scoreArpabetWords([arpabet]).words[0] : null;
  const orthographic = scoreSpelling(spelling, model);
  return {
    metrics: {
      paper: sound.total,
      typicality: sound.typicality,
      spelling: orthographic.normalized,
      spelling_total: orthographic.total,
      bigram: bigram?.score ?? null,
      per_bigram: bigram?.perBigram ?? null,
      written_length: normalizeSpelling(spelling)?.length ?? null,
      syllable_count: word.syllables.length || null,
    },
    sound,
    orthographic,
    bigram: { ...bigram, diagnostics: supported ? [] : sound.diagnostics, log_base: 2 },
    saved_syllables: syllables,
  };
}
export type WordScores = ReturnType<typeof scoreWord>;
export type Metrics = WordScores["metrics"];
export type Metric = keyof Metrics;
export const METRICS: Metric[] = ["paper", "typicality", "spelling", "spelling_total", "bigram", "per_bigram", "written_length", "syllable_count"];
