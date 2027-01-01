/**
 * Writer registry. Maps a writer id to a definition that builds the writer
 * from the config's spelling section.
 */
import type { Syllable, WrittenForm } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import type { BaseSpelling } from "../base-spelling.js";
import type { SpellingSection } from "../config-sections.js";
import { shareBySettings } from "../share-by-settings.js";
import type { TraceCollector } from "../trace.js";

export interface WriterInput {
  readonly syllables: Syllable[];
  readonly rand: RNG;
  readonly trace?: TraceCollector;
  readonly following?: string;
  readonly affixed?: boolean;
  /** A prefix stands before the root, so the root does not start the word. */
  readonly prefixed?: boolean;
  readonly acceptsLength?: (letters: number) => boolean;
}

export interface WrittenRoot {
  readonly written: WrittenForm;
  readonly spelling: BaseSpelling;
}

export interface Writer {
  readonly id: string;
  /** Root writers leave affix spellings to morphology. Word writers see all lexical sounds. */
  readonly scope?: "root" | "word" | "none";
  write(input: WriterInput): WrittenRoot;
  /** Whether the writer could spell this root as one of `words`. It may say yes by mistake, but never no. */
  couldWrite?(root: readonly Syllable[], words: readonly string[]): boolean;
}

export function writeChecked(writer: Writer, input: WriterInput): WrittenRoot {
  const result = writer.write(input);
  const surface = result.spelling.surface();
  if (surface !== result.written.clean) {
    throw new Error(
      `Writer "${writer.id}" returned "${result.written.clean}", but its base spelling spells "${surface}".`,
    );
  }
  return result;
}

export function writeRoot(writer: Writer, input: WriterInput): WrittenRoot {
  // A word writer records its choices once, on the assembled word.
  const deferChoices = input.affixed && writer.scope === "word";
  const result = writeChecked(writer, deferChoices ? { ...input, trace: undefined } : input);
  if (input.trace && writer.scope !== "none") input.trace.baseSpelling = result.spelling.snapshot();
  return result;
}

export interface WriterDefinition<Config = unknown> {
  readonly id: string;
  /** Let generators with equal settings use one writer. It must keep nothing that changes a later word. */
  readonly shared?: boolean;
  configFromSpelling(spelling: SpellingSection): Config;
  create(config: Config): Writer;
}

type WriterBuilder = (spelling: SpellingSection) => Writer;

const builders = new Map<string, WriterBuilder>();

export function registerWriter<Config>(definition: WriterDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Writer id must be nonempty.");
  const build: WriterBuilder = (spelling) => definition.create(definition.configFromSpelling(spelling));
  builders.set(definition.id, definition.shared ? shareBySettings(build) : build);
}

export function createWriter(spelling: SpellingSection): Writer {
  const id = spelling.writer;
  const build = builders.get(id);
  if (!build) {
    const known = listWriters().join(", ") || "(none)";
    throw new Error(`Unknown writer "${id}". Registered: ${known}.`);
  }
  return build(spelling);
}

export function listWriters(): string[] {
  return [...builders.keys()].sort();
}
