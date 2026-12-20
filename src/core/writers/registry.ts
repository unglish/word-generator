/**
 * Writer registry (#604 W1).
 *
 * Maps a `LanguageConfig.writer` id to a writer definition. There is no
 * plugin loading. A definition translates the language config into the
 * writer's own config once, when a generator is created. The seam and what
 * stays in the pipeline are described in `docs/writer-seam.md`.
 */
import type { LanguageConfig } from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import type { Syllable, WrittenForm } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import type { BaseSpelling } from "../base-spelling.js";
import type { OrthographySource, TraceCollector } from "../trace.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "./fitted-pair-trigram.js";

/** How the planned affixes treat the written root, for checks of what follows a letter. */
export interface RootAttachment {
  /** The written root as attached: morphophonemic respellings, then boundary transforms. */
  attach: (written: string) => { written: string; suffixOverride?: string };
  /**
   * Root phones (grapheme-decision indices) whose sound an affix rule changes,
   * such as the /k/ that `-ity` makes /s/. Their spelling is the rule's.
   */
  resounded: ReadonlySet<number>;
}

/** What a writer receives to spell one lexical root. */
export interface WriterInput {
  /** The root's syllables. A writer reads them and must not change them. */
  readonly syllables: Syllable[];
  /** The attempt's `spell` stream, the writer's only source of randomness. */
  readonly rand: RNG;
  /** Present when tracing. The writer records its own choices and repairs here. */
  readonly trace?: TraceCollector;
  /** Where the root sits in the assembled word, for the orthography trace. */
  readonly source?: OrthographySource;
  /** The planned suffix's spelling, which will directly follow the root. */
  readonly following?: string;
  /** How the planned affixes will treat the written root. */
  readonly attachment?: RootAttachment;
  /** True if this root length qualifies on the current attempt, without fallback. */
  readonly acceptsLength?: (letters: number) => boolean;
}

/** A writer's answer: the root's letters and the base spelling that owns them. */
export interface WrittenRoot {
  /**
   * The root's letters, with syllable parts joined by `&shy;` in
   * `hyphenated`. The pipeline takes this object over and edits it.
   */
  readonly written: WrittenForm;
  /**
   * One phone per sound, in syllable order and onset, nucleus, coda order,
   * with `id` equal to its index. Its surface must equal `written.clean`.
   */
  readonly spelling: BaseSpelling;
}

/** Spells a lexical root without changing anything it was handed. */
export interface Writer {
  /** Writer id, recorded in traces. */
  readonly id: string;
  write(input: WriterInput): WrittenRoot;
}

/**
 * Run a writer at the seam: check that its base spelling spells the letters
 * it returned, and record the base-spelling snapshot when tracing.
 */
export function writeRoot(writer: Writer, input: WriterInput): WrittenRoot {
  const result = writer.write(input);
  const surface = result.spelling.surface();
  if (surface !== result.written.clean) {
    throw new Error(
      `Writer "${writer.id}" returned "${result.written.clean}", but its base spelling spells "${surface}".`,
    );
  }
  if (input.trace) input.trace.baseSpelling = result.spelling.snapshot();
  return result;
}

/** How `createGenerator` builds a writer that a language config selects by id. */
export interface WriterDefinition<Config = unknown> {
  readonly id: string;
  /** Translate a language config that selects this writer into the writer's own config. */
  configFromLanguage(config: LanguageConfig): Config;
  /** Build the writer from its own config. */
  create(config: Config): Writer;
}

type WriterBuilder = (config: LanguageConfig) => Writer;

const builders = new Map<string, WriterBuilder>();

/** Register or replace a writer definition under its id. */
export function registerWriter<Config>(definition: WriterDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Writer id must be nonempty.");
  builders.set(definition.id, (config) =>
    definition.create(definition.configFromLanguage(config)));
}

/** The writer id a language config selects: its `writer`, or the default. */
export function selectedWriterId(config: LanguageConfig): string {
  return optionalSetting(config, "writer") ?? DEFAULT_WRITER_ID;
}

/** Build the writer a language config selects. */
export function createWriterFromLanguage(config: LanguageConfig): Writer {
  const id = selectedWriterId(config);
  const build = builders.get(id);
  if (!build) {
    const known = listWriters().join(", ") || "(none)";
    throw new Error(`Unknown writer "${id}". Registered: ${known}.`);
  }
  return build(config);
}

/** Registered writer ids, sorted. */
export function listWriters(): string[] {
  return [...builders.keys()].sort();
}

/** Writer for a language config that omits `writer`. */
export const DEFAULT_WRITER_ID = FITTED_PAIR_TRIGRAM_WRITER_ID;
