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
import type { WrittenFormGenerator } from "../write.js";
import { LEGACY_WRITER_ID } from "./legacy.js";

/**
 * Spells a lexical root. `write` reads `context.word.syllables`, sets
 * `context.word.written`, records to `context.trace` and returns the root's
 * base spelling, which the pipeline's later spelling stages edit.
 */
export interface Writer {
  /** Writer id, recorded in traces. */
  readonly id: string;
  write: WrittenFormGenerator;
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

/** Build the writer a language config selects. */
export function createWriterFromLanguage(config: LanguageConfig): Writer {
  const id = optionalSetting(config, "writer") ?? DEFAULT_WRITER_ID;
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
export const DEFAULT_WRITER_ID = LEGACY_WRITER_ID;
