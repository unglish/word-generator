import { createHash } from "node:crypto";

export const FOLD_COUNT = 10;
export const FOLD_KEY = "writer-real-word-fold-v1";

/** The first four bytes of the text's SHA-256, as an unsigned number. */
export const hash32 = (text: string): number => createHash("sha256").update(text).digest().readUInt32BE(0);

/** The part of the data a spelling is held out with. It depends on the spelling alone, never on its place in a list. */
export const foldOf = (spelling: string): number => hash32(`${FOLD_KEY}:${spelling}`) % FOLD_COUNT;
