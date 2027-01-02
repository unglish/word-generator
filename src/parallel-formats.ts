/** What a word pool and its workers send each other. */
import type { KeyedOptions } from "./core/generate.js";
import type { StreamKey } from "./core/stage-streams.js";
import type { Word, WrittenForm } from "./types.js";

export interface CompactWord extends WrittenForm {
  pronunciation: string;
}

/** What a pool can give for each word. */
export const FORMATS = {
  word: (word: Word): Word => word,
  compact: ({ written, pronunciation }: Word): CompactWord => ({ ...written, pronunciation }),
  string: ({ written }: Word): string => written.clean,
};
export type Format = keyof typeof FORMATS;

export interface PartRequest {
  readonly format: Format;
  readonly keys: readonly StreamKey[];
  readonly options: KeyedOptions;
}

export type PartReply = { readonly kind: "made"; readonly words: readonly unknown[] } | { readonly kind: "failed"; readonly message: string };
