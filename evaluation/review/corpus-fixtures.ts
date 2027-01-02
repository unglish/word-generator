import { readPhone, syllabify, type CorpusRoot, type UnsplitRoot } from "../corpus/roots.js";

/** An American root from its CMU phones, with the word forms built on it. */
export const unsplitRoot = (spelling: string, tokens: string, ...forms: string[]): UnsplitRoot =>
  ({ spelling, surfaces: [spelling, ...forms], phones: tokens.split(" ").map(readPhone) });

/** Roots by spelling, split by the clusters that start at least three of them. */
export const corpusRoots = (tokens: Readonly<Record<string, string>>): CorpusRoot[] =>
  syllabify(Object.entries(tokens).map(([spelling, phones]) => unsplitRoot(spelling, phones)));
