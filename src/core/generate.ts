/** Makes words: plans one, finds a root of the planned size, joins its affixes, spells it and says it. */
import type { LanguageConfig, StressedRootOpening } from "../config/language.js";
import type { LexicalForm, Phoneme, Syllable, Word, WordGenerationOptions } from "../types.js";
import { renderPronunciation } from "../utils/pronunciation.js";
import { createDefaultRng, createSeededRng, type RNG } from "../utils/random.js";
import { createAffixer, type AffixedWord } from "./affixed-word.js";
import { createJointRimeOnsetEngine } from "./engines/joint-rime-onset.js";
import { createPhonotacticsEngine } from "./engines/phonotactics.js";
import { planAffixes, type AffixPlan } from "./morphology/plan.js";
import { allowedRootVowel, UnrepairableStress } from "./nucleus-repair.js";
import { buildPhonology } from "./phonology.js";
import { pronounce } from "./pronounce.js";
import type { RootPlan } from "./root-engine.js";
import { createRootLengths } from "./root-lengths.js";
import {
  createAttemptStreams, createWordStreams, drawStreamKey, formatStreamKey, STAGE_STREAM_SCHEME, type AttemptStreams, type StreamKey,
} from "./stage-streams.js";
import { recordRepair, traceStage, type RootSize, type WordTrace } from "./trace.js";
import { EVERY_WORD, screenWords, type WordScreen } from "./word-search.js";
import { createWriter } from "./writers/create-writer.js";
import { joinLetters, type WriterInput } from "./writers/writer.js";

/** Roots to draw before keeping the one whose size is nearest to the plan. */
const MAX_ATTEMPTS = 20;
/** Times to look for another root when no vowel can carry an affix's stress. Enough even if one root in a thousand works. */
const MAX_REDRAWS = 10_000;
/** The most syllables `options.syllableCount` may ask a root to have. */
const MAX_SYLLABLES = 7;
const MAX_BATCH = 1_000_000;

/** Options that change a word apart from its random key. */
export type KeyedOptions = Omit<WordGenerationOptions, "seed" | "rand">;

interface DrawnRoot {
  readonly syllables: readonly Syllable[];
  readonly streams: AttemptStreams;
  readonly trace: WordTrace | undefined;
  /** Whether it has as many sounds as planned. */
  readonly onTarget: boolean;
  readonly attempt: number;
}

/** A lexical form whose phonemes are still the inventory's. */
type SharedForm = { readonly [Part in keyof LexicalForm]: Readonly<LexicalForm[Part]> };

const sizeOf = (syllables: readonly Syllable[]): RootSize => ({
  syllables: syllables.length,
  phonemes: syllables.reduce((sum, { onset, nucleus, coda }) => sum + onset.length + nucleus.length + coda.length, 0),
});

/** A syllable with its own phonemes, so that whoever gets the word can change it. */
const detachSyllable = ({ onset, nucleus, coda, stress }: Syllable): Syllable => {
  const copy = (phonemes: readonly Phoneme[]) => phonemes.map(({ ...phoneme }) => {
    if (phoneme.nucleusWordPosition) phoneme.nucleusWordPosition = { ...phoneme.nucleusWordPosition };
    return phoneme;
  });
  return { onset: copy(onset), nucleus: copy(nucleus), coda: copy(coda), stress };
};

const startsWith = (root: readonly Syllable[], { source, following }: StressedRootOpening): boolean => root.length === 2
  && root[0].stress === "ˈ" && !root[0].onset.length && root[0].nucleus[0].sound === source
  && (root[0].coda.at(0) ?? root[1].onset.at(0))?.sound === following;

function requireCount(name: string, value: number, least: number, most: number): number {
  if (!Number.isInteger(value) || value < least || value > most) throw new RangeError(`${name} must be a whole number from ${least} to ${most}.`);
  return value;
}

/** Zero leaves the length open, as leaving the option out does. */
const syllableCountOf = ({ syllableCount }: KeyedOptions): number | undefined =>
  syllableCount === undefined || syllableCount === 0 ? undefined : requireCount("options.syllableCount", syllableCount, 1, MAX_SYLLABLES);

const rngOf = ({ rand, seed }: WordGenerationOptions): RNG =>
  rand ?? (seed === undefined ? createDefaultRng() : createSeededRng(seed));

export interface LanguageRuntime {
  /** The word with this key. */
  readonly makeWord: (key: StreamKey, options?: KeyedOptions) => Word;
  /** The same, unless the screen rules it out before it is finished. */
  readonly tryWord: (key: StreamKey, options: KeyedOptions, screen: WordScreen) => Word | undefined;
  readonly screen: (words: readonly string[]) => WordScreen;
}

export function createRuntime(config: LanguageConfig): LanguageRuntime {
  const { root: rootConfig, morphology, pronunciation = {} } = config;
  const phonology = buildPhonology(config);
  const engine = rootConfig.engine === "phonotactics" ? createPhonotacticsEngine(rootConfig, phonology) : createJointRimeOnsetEngine(rootConfig, phonology);
  const drawSize = createRootLengths(config.rootLengths, phonology.limits);
  const writer = createWriter(config);
  const affixer = morphology && createAffixer(morphology, phonology);

  const startTrace = (key: StreamKey, size: RootSize): WordTrace => ({
    random: { scheme: STAGE_STREAM_SCHEME, key: formatStreamKey(key) }, engine: rootConfig.engine, writer: config.spelling?.writer,
    syllableCount: size.syllables, targetPhonemeCount: size.phonemes, syllablePlans: [],
    structural: [], stages: [], graphemeSelections: [], repairs: [],
  });

  /** Draw roots until one has the planned number of sounds. `round` gives each search its own roots. */
  function findRoot(plan: RootPlan, key: StreamKey, traced: boolean, round: number): DrawnRoot {
    const sizes: RootSize[] = [];
    let best: { root: DrawnRoot; distance: number } | undefined;
    for (let attempt = round * MAX_ATTEMPTS; attempt < (round + 1) * MAX_ATTEMPTS && best?.distance !== 0; attempt++) {
      const streams = createAttemptStreams(key, attempt);
      const trace = traced ? startTrace(key, plan) : undefined;
      const syllables = engine.buildRoot(plan, streams, trace);
      const size = sizeOf(syllables);
      const distance = Math.abs(size.phonemes - plan.phonemes);
      if (trace) sizes.push(size);
      if (!best || distance < best.distance) best = { root: { syllables, streams, trace, onTarget: distance === 0, attempt }, distance };
    }
    if (!best) throw new Error("No root was drawn.");
    const { root } = best;
    if (root.trace) root.trace.selection = { accepted: root.onTarget, selectedAttempt: root.attempt, sizes };
    return root;
  }

  /** Spell a word of two syllables such as "ekker" with the vowel that its first letter reads as. */
  function rereadOpening(root: readonly Syllable[], letters: readonly string[], input: Omit<WriterInput, "syllables" | "rand">, replay: () => RNG): readonly Syllable[] {
    const opening = pronunciation.stressedRootOpening;
    if (!opening || letters[0] !== opening.letter || !startsWith(root, opening) || config.phonology.stressBans?.primaryBan?.includes(opening.target)) return root;
    const target = allowedRootVowel(phonology, root, 0, opening.target);
    if (!target || !writer) return root;
    const reread = root.with(0, { ...root[0], nucleus: [target] });
    const same = writer.write({ ...input, syllables: reread, rand: replay(), trace: undefined }).every((group, i) => group === letters[i]);
    if (same && input.trace) {
      input.trace.graphemeSelections[0].phoneme = target.sound;
      recordRepair(input.trace, "readStressedOpening", opening.source, opening.target, opening.letter);
    }
    return same ? reread : root;
  }

  function finish(made: SharedForm, written: Word["written"], { streams, trace }: DrawnRoot): Word {
    const lexical = { ...made, root: made.root.map(detachSyllable), syllables: made.syllables.map(detachSyllable) };
    const draft = { syllables: lexical.syllables.map(detachSyllable) };
    traceStage(trace, "generatePronunciation", draft, () =>
      pronounce(draft.syllables, lexical, pronunciation, phonology, { rand: streams("render_pronunciation"), trace }));
    return {
      syllables: draft.syllables, pronunciation: renderPronunciation(draft.syllables), written, lexical, ...(trace && { trace }),
    };
  }

  function finishBare(drawn: DrawnRoot, key: StreamKey): Word {
    const { syllables, streams, trace, onTarget, attempt } = drawn;
    const replay = () => createAttemptStreams(key, attempt)("spell");
    const input = { trace, prefixed: false, suffixed: false, onTarget };
    const letters = writer?.write({ ...input, syllables, rand: streams("spell") }) ?? [];
    const root = onTarget ? rereadOpening(syllables, letters, input, replay) : syllables;
    const lexical = { root, syllables: root, rootSyllableStart: 0 };
    return finish(lexical, writer ? joinLetters(root, letters) : { clean: "", hyphenated: "" }, drawn);
  }

  function finishAffixed(word: AffixedWord, drawn: DrawnRoot): Word {
    const { root, syllables, rootSyllableStart } = word;
    const { streams, trace, onTarget } = drawn;
    const whole = writer?.scope === "word";
    const spelled = whole ? syllables : root;
    const letters = writer?.write({ syllables: spelled, rand: streams("spell"), trace, prefixed: word.prefix !== undefined, suffixed: word.suffix !== undefined, onTarget });
    const lexical = { root, syllables, rootSyllableStart };
    if (!letters) return finish(lexical, { clean: "", hyphenated: "" }, drawn);
    const base = joinLetters(spelled, letters);
    if (whole || !affixer) return finish(lexical, base, drawn);
    const { parts, ...written } = affixer.write(word, base.clean);
    if (trace?.morphology) trace.morphology.parts = [...parts];
    return finish(lexical, written, drawn);
  }

  /** Everything about a word that holds for each of its roots. */
  function planWord(key: StreamKey, options: KeyedOptions): { plan: RootPlan; affixes: AffixPlan | undefined } {
    const streams = createWordStreams(key);
    const constraints = streams("set_constraints");
    const size = drawSize(constraints, syllableCountOf(options));
    const affixes = morphology && (options.morphology ?? true) ? planAffixes(morphology, size.syllables, streams) : undefined;
    const effect = affixes?.suffix?.stressEffect.kind;
    const suffixed = effect === undefined ? "no" : effect === "none" || effect === "pull-distant" ? "neutral" : "other";
    return { plan: { ...size, edges: engine.drawEdges(size, constraints), suffixed }, affixes };
  }

  /** Join the affixes to a root, unless no vowel can carry the stress they put on it. */
  function affixRoot({ syllables, streams, trace }: DrawnRoot, affixes: AffixPlan): AffixedWord | undefined {
    try {
      return affixer?.affix(affixes, syllables, { rand: streams("preview_morphology"), trace }, trace?.morphology);
    } catch (error) {
      if (error instanceof UnrepairableStress) return undefined;
      throw error;
    }
  }

  function tryWord(key: StreamKey, options: KeyedOptions, screen: WordScreen): Word | undefined {
    const { plan, affixes } = planWord(key, options);
    if (!screen.allowsTemplate(affixes?.template ?? "bare")) return undefined;
    for (let round = 0; round <= MAX_REDRAWS; round++) {
      const drawn = findRoot(plan, key, options.trace ?? false, round);
      if (drawn.trace && affixes) drawn.trace.morphology = { template: affixes.template, ...(round > 0 && { stressRedraws: round }) };
      if (!affixes || affixes.template === "bare") {
        return screen.allowsRoot(drawn.syllables, undefined, undefined) ? finishBare(drawn, key) : undefined;
      }
      const word = affixRoot(drawn, affixes);
      if (word) return screen.allowsRoot(word.root, word.prefix?.affix, word.suffix?.affix) ? finishAffixed(word, drawn) : undefined;
    }
    throw new Error(`None of ${MAX_REDRAWS + 1} roots had a vowel that can carry the stress of its affixes.`);
  }

  return {
    tryWord,
    makeWord(key, options = {}) {
      const word = tryWord(key, options, EVERY_WORD);
      if (!word) throw new Error("A word was ruled out without a search.");
      return word;
    },
    screen: (words) => screenWords(words, writer, morphology ?? { prefixes: [], suffixes: [] }),
  };
}

export interface WordGenerator {
  readonly generateWord: (options?: WordGenerationOptions) => Word;
  /** Every word draws from one stream, so a seed gives the same batch each time. */
  readonly generateWords: (count: number, options?: WordGenerationOptions) => Word[];
}

export function createGenerator(config: LanguageConfig): WordGenerator {
  const { makeWord } = createRuntime(config);
  return {
    generateWord: (options = {}) => makeWord(drawStreamKey(rngOf(options)), options),
    generateWords: (count, options = {}) => drawBatchKeys(count, options).map((key) => makeWord(key, options)),
  };
}

/** The keys of a batch, in order. Words made from them anywhere are the batch's words. */
export function drawBatchKeys(count: number, options: WordGenerationOptions = {}): StreamKey[] {
  requireCount("count", count, 0, MAX_BATCH);
  syllableCountOf(options);
  const rand = rngOf(options);
  return Array.from({ length: count }, () => drawStreamKey(rand));
}

/**
 * Make the same draws as `generateWord`, but give up on each word as soon as it
 * cannot be one of `words`. Each call of the result makes one draw, and returns
 * the word if it is one of them. To narrow the search, create another with the same `rand`.
 */
export function createWordSearch({ tryWord, screen }: LanguageRuntime, words: Iterable<string>, options: WordGenerationOptions = {}): () => string | undefined {
  const rand = rngOf(options);
  const wanted = new Set(words);
  const wordScreen = screen([...wanted]);
  return () => {
    const clean = tryWord(drawStreamKey(rand), options, wordScreen)?.written.clean;
    return clean !== undefined && wanted.has(clean) ? clean : undefined;
  };
}
