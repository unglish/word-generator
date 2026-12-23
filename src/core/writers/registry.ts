/**
 * Writer registry. Maps a `LanguageConfig.writer` id to a writer definition
 * translated once from the language config.
 */
import type { LanguageConfig } from "../../config/language.js";
import { optionalSetting } from "../../config/optional-setting.js";
import type { Syllable, WrittenForm } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import type { BaseSpelling } from "../base-spelling.js";
import type { TraceCollector } from "../trace.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "./fitted-pair-trigram.js";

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
  write(input: WriterInput): WrittenRoot;
}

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

export interface WriterDefinition<Config = unknown> {
  readonly id: string;
  configFromLanguage(config: LanguageConfig): Config;
  create(config: Config): Writer;
}

type WriterBuilder = (config: LanguageConfig) => Writer;

const builders = new Map<string, WriterBuilder>();

export function registerWriter<Config>(definition: WriterDefinition<Config>): void {
  if (!definition.id.trim()) throw new Error("Writer id must be nonempty.");
  builders.set(definition.id, (config) =>
    definition.create(definition.configFromLanguage(config)));
}

export function createWriterFromLanguage(config: LanguageConfig): Writer {
  const id = optionalSetting(config, "writer") ?? DEFAULT_WRITER_ID;
  const build = builders.get(id);
  if (!build) {
    const known = listWriters().join(", ") || "(none)";
    throw new Error(`Unknown writer "${id}". Registered: ${known}.`);
  }
  return build(config);
}

export function listWriters(): string[] {
  return [...builders.keys()].sort();
}

export const DEFAULT_WRITER_ID = FITTED_PAIR_TRIGRAM_WRITER_ID;
