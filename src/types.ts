import type { RNG } from "./utils/random.js";
import type { TraceCollector, WordTrace } from "./core/trace.js";
import type { RootRepetitionPolicy } from "./config/language.js";

export type MorphologyTemplate = "bare" | "suffixed" | "prefixed" | "both";

/** Literal segment positions within a generated base word, before affix assembly. */
export interface NucleusWordPositionWeights {
  initial: number;
  medial: number;
  final: number;
}

/**
 * A single phoneme (minimal sound unit) in the generator's inventory.
 *
 * Each phoneme carries articulatory metadata and positional weightings that
 * control how likely it is to appear in onsets, codas, nuclei, and at word
 * boundaries.
 */
export interface Phoneme {
  /** IPA symbol or ASCII representation of the sound (e.g. `"p"`, `"ʃ"`). */
  sound: string;

  /**
   * Whether the vocal cords vibrate when producing this sound.
   *
   * @example `true` for /z/ ("buzz"), `false` for /s/ ("hiss").
   */
  voiced: boolean;

  /**
   * Whether the phoneme is aspirated — produced with a small burst of air
   * (e.g. /pʰ/ in "pat").
   */
  aspirated?: boolean;

  /**
   * How the airflow is manipulated to produce the sound.
   *
   * Examples:
   * - `"stop"` — airflow completely blocked then released (e.g. /p/, /t/).
   * - `"nasal"` — air flows through the nose (e.g. /m/, /n/).
   * - `"fricative"` — air forced through a narrow space (e.g. /f/, /s/).
   *
   * Future language support (not used in English):
   * tap/flap, trill, ejective/implosive stops, clicks,
   * lateral fricatives/affricates, pharyngeal/uvular/epiglottal fricatives/stops.
   */
  mannerOfArticulation:
    | "highVowel"           // Vowels: high (close)
    | "midVowel"            // Vowels: mid
    | "lowVowel"            // Vowels: low (open)
    | "glide"               // Approximants, semivowels (e.g. /j/, /w/)
    | "liquid"              // Lateral approximants and rhotics (e.g. /l/, /r/)
    | "nasal"               // Nasal stops (e.g. /m/, /n/, /ŋ/)
    | "fricative"           // Voiced or voiceless (e.g. /f/, /v/, /θ/)
    | "affricate"           // e.g. /tʃ/, /dʒ/
    | "stop"                // Plosives (e.g. /p/, /t/, /k/)
    | "sibilant"            // High-pitched fricatives (e.g. /s/, /ʃ/)
    | "lateralApproximant"; // Laterals without complete closure (e.g. /l/)

  /**
   * Where in the vocal tract the sound is produced.
   *
   * Examples:
   * - `"bilabial"` — both lips (e.g. /p/, /b/).
   * - `"alveolar"` — tongue against the alveolar ridge (e.g. /t/, /d/).
   * - `"velar"` — back of tongue against the soft palate (e.g. /k/, /g/).
   *
   * Future language support (not used in English):
   * retroflex, labial-palatal, pharyngeal,
   * epiglottal, uvular, alveolo-palatal.
   */
  placeOfArticulation:
    | "front"             // Vowel: front
    | "central"           // Vowel: central
    | "back"              // Vowel: back
    | "bilabial"          // Both lips (e.g. /p/, /b/)
    | "labiodental"       // Lip and teeth (e.g. /f/, /v/)
    | "dental"            // Tongue against teeth (e.g. /θ/, /ð/)
    | "alveolar"          // Tongue against alveolar ridge (e.g. /t/, /d/)
    | "postalveolar"      // Behind alveolar ridge (e.g. /ʃ/, /ʒ/)
    | "palatal"           // Tongue against hard palate (e.g. /j/)
    | "velar"             // Tongue against soft palate (e.g. /k/, /g/)
    | "glottal"           // Using the glottis (e.g. /h/)
    | "labial-velar";     // Simultaneous bilabial + velar (e.g. /w/)

  /** Weighting for appearing in a syllable nucleus (vowel position). */
  nucleus?: number;
  /** Weighting for appearing in a syllable onset (initial consonant cluster). */
  onset?: number;
  /** Weighting for appearing in a syllable coda (final consonant cluster). */
  coda?: number;
  /** Positive multiplier for coda sampling in non-final root syllables. */
  medialCodaMultiplier?: number;
  /** Legacy tense classification used by existing sonority, reduction and spelling rules; not quantity or duration. */
  tense?: boolean;

  /** Whether this vowel was reduced (e.g. schwa substitution in unstressed syllables). */
  reduced?: boolean;

  /** Legacy first-syllable weighting for onset/nucleus selection. */
  startWord: number;
  /** Legacy weighting when the applicable first/last-syllable flag is absent. */
  midWord: number;
  /** Legacy last-syllable weighting for coda/nucleus selection. */
  endWord: number;

  /**
   * Explicit segment-position weights for this phoneme when used as a nucleus.
   * Overrides startWord/midWord/endWord during nucleus selection.
   * An isolated segment must pass both edge restrictions.
   */
  nucleusWordPosition?: NucleusWordPositionWeights;
}

/** Type-safe accessor for a phoneme's positional weight (onset / nucleus / coda). */
export function getPhonemePositionWeight(p: Phoneme, position: "onset" | "nucleus" | "coda"): number | undefined {
  switch (position) {
  case "onset": return p.onset;
  case "nucleus": return p.nucleus;
  case "coda": return p.coda;
  }
}

/**
 * The spelled (orthographic) representation of a generated word.
 */
export interface WrittenForm {
  /** The plain written form (e.g. `"brintle"`). */
  clean: string;
  /** The hyphenated form showing syllable breaks (e.g. `"brin-tle"`). */
  hyphenated: string;
}

/**
 * A fully generated word, including its phonological structure, pronunciation,
 * and written form.
 *
 * @example
 * ```ts
 * const word: Word = generateWord();
 * console.log(word.written.clean);  // "strandel"
 * console.log(word.pronunciation);  // IPA string
 * console.log(word.syllables.length); // 2
 * ```
 */
export interface Word {
  /** Lexical segments and stress before surface aspiration and vowel reduction. */
  lexical?: LexicalForm;
  /** Ordered array of syllables that make up the word. */
  syllables: Syllable[];
  /** IPA pronunciation string for the full word. */
  pronunciation: string;
  /** Written (spelled) forms of the word. */
  written: WrittenForm;
  /** Generation trace (only present when `trace: true` was passed). */
  trace?: WordTrace;
}

export interface LexicalForm {
  /**
   * Base-root syllables used for spelling, with the root's lexical stress. A
   * syllable whose vowel final stress repair replaced carries its final-word
   * stress instead, because that stress forced the repaired vowel.
   */
  root: Syllable[];
  /** Full derived word after morphology and final stress resolution. */
  syllables: Syllable[];
  /** Position of the first root syllable in the full lexical form. */
  rootSyllableStart: number;
}

/**
 * A single syllable, decomposed into onset, nucleus, and coda.
 *
 * @example
 * ```ts
 * // The syllable "stran" has:
 * //   onset:   [s, t, r]
 * //   nucleus: [a]
 * //   coda:    [n]
 * ```
 */
export interface Syllable {
  /** Initial consonant cluster (may be empty). */
  onset: Phoneme[];
  /** Vowel core of the syllable (typically one phoneme). */
  nucleus: Phoneme[];
  /** Final consonant cluster (may be empty). */
  coda: Phoneme[];
  /** Stress level: primary (`'ˈ'`), secondary (`'ˌ'`), or unstressed (`undefined`). */
  stress?: "ˈ" | "ˌ" | undefined;
}

/**
 * Options accepted by {@link generateWord}.
 */
export interface WordGenerationOptions {
  /** An existing partial word to continue building on. */
  word?: Word;
  /** Integer seed for deterministic generation. Same seed → same word. */
  seed?: number;
  /** Force the root to have exactly this many syllables (1–7). Affixes may add more. */
  syllableCount?: number;
  /**
   * Custom random-number generator. Takes priority over {@link seed} — when
   * both are provided the seed is silently ignored.
   *
   * Any `() => number` function returning values in [0, 1) is accepted; other
   * values throw a `RangeError`. Each word takes exactly two values from it as
   * the word's key, and every generation stage then draws from its own stream
   * derived from that key (see `docs/stage-random-streams.md`). It picks the
   * word; it does not make individual choices. Each value is read to 32 bits,
   * so a coarser source limits how many words it can give: a `rand` with 100
   * distinct values gives at most 10,000.
   */
  rand?: RNG;
  /**
   * Whether to apply morphological affixation (prefixes/suffixes) to the
   * generated root word. Requires `morphology.enabled` in the language config.
   * Defaults to `true` when the active config enables morphology.
   */
  morphology?: boolean;
  /**
   * When `true`, attaches a detailed generation trace to `word.trace`.
   * Purely observational — does not affect generation behavior.
   */
  trace?: boolean;
}

/**
 * Internal context threaded through the generation pipeline.
 * @internal
 */
export interface WordGenerationContext {
  /**
   * The running stage's random stream. Generation points it at each stage's
   * own stream in turn (see `src/core/stage-streams.ts`).
   */
  rand: RNG;
  /** The word being built. */
  word: Word;
  /** Target number of syllables. */
  syllableCount: number;
  /** Index of the syllable currently being generated. */
  currSyllableIndex: number;
  rootRepetition?: RootRepetitionPolicy;
  /** Target total phoneme count for top-down generation. */
  targetPhonemeCount?: number;
  /** Per-syllable onset/coda length targets for top-down generation. */
  syllablePlans?: SyllableShapePlan[];
  /** Trace collector (only present when tracing is enabled). */
  trace?: TraceCollector;
}

/**
 * Planned shape for a generated syllable in top-down mode.
 *
 * Values represent consonant counts; each syllable always receives one nucleus
 * phoneme separately.
 */
export interface SyllableShapePlan {
  onsetLength: number;
  codaLength: number;
}

/**
 * Internal context for building a consonant/vowel cluster.
 * @internal
 */
export interface ClusterContext {
  /** Per-cluster RNG instance (inherited from the word context). */
  rand: RNG;
  /** Syllable position this cluster occupies. */
  position: "onset" | "coda" | "nucleus";
  /** Phonemes accumulated so far in this cluster. */
  cluster: Phoneme[];
  /** Cached sound strings parallel to cluster[] — avoids repeated .map(ph => ph.sound). */
  clusterSounds: string[];
  /** Phoneme sounds to exclude from candidate selection (Set for O(1) lookup). */
  ignoreSet: ReadonlySet<string>;
  /** Legacy first-syllable flag, set for onsets and nuclei. */
  isStartOfWord: boolean;
  /** Legacy last-syllable flag, set for codas and nuclei. */
  isEndOfWord: boolean;
  /** Provisional literal base-word edges for the nucleus segment being selected. */
  nucleusWordEdges?: { initial: boolean; final: boolean };
  /** When set with an open final edge, checked vowels are ineligible. */
  forbidOpenCheckedFinal?: boolean;
  /** Maximum phonemes allowed in this cluster. */
  maxLength: number;
  /** Total syllable count of the word being generated. */
  syllableCount: number;
  /**
   * Nucleus phonemes of the syllable being built (for nucleus-aware coda filtering).
   * Only populated when position === "coda".
   */
  nucleus?: Phoneme[];
  /** A sound whose selection completes a root repetition pattern. */
  repetitionPenalty?: { sound: string; multiplier: number };
}
