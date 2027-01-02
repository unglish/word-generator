/**
 * Count the shapes of a variety's roots: how many sounds and syllables they
 * have, how they begin and end, and where two vowels meet. `stage-reference.py`
 * counts American roots the same way.
 */
import type { EnglishLexicon } from "../../src/config/english-variety.js";
import type { CorpusRoot } from "./roots.js";
import { compare, ensure, sum } from "./tallies.js";

interface Shape {
  /** One vote per word form of the root. */
  votes: number;
  sounds: number;
  syllables: number;
  onsetLength: number;
  coda: string;
  codaLength: number;
  /** Consonants between the first and last vowels. */
  medialConsonants: number;
  /** Vowels straight after another, by index: "2" when only the third one is. */
  vowelPairs: string;
}

function shapeOf({ surfaces, syllables }: CorpusRoot): Shape {
  const lengths = syllables.map(({ onset, coda }) => onset.length + 1 + coda.length);
  const sounds = sum(lengths);
  const onsetLength = syllables[0].onset.length, { coda } = syllables[syllables.length - 1];
  return {
    votes: surfaces.length, sounds, syllables: syllables.length, onsetLength,
    coda: coda.map(({ sound }) => sound).join(","), codaLength: coda.length,
    medialConsonants: sounds - syllables.length - onsetLength - coda.length,
    vowelPairs: syllables.flatMap(({ onset }, n) => n && !onset.length && !syllables[n - 1].coda.length ? [n] : []).join(","),
  };
}

const votes = (shapes: readonly Shape[]): number => sum(shapes.map(shape => shape.votes));

/** Group shapes by one property, in key order, and count each group. */
function by<Count>(shapes: readonly Shape[], property: keyof Shape, count: (group: Shape[]) => Count): Record<string, Count> {
  const groups = new Map<string, Shape[]>();
  for (const shape of shapes) ensure(groups, String(shape[property]), () => []).push(shape);
  return Object.fromEntries([...groups].sort(([a], [b]) => compare(a, b)).map(([key, group]) => [key, count(group)]));
}

/** `[[length, votes], …]` for one kind of length. */
const lengths = (property: "onsetLength" | "codaLength") => (shapes: readonly Shape[]): [number, number][] =>
  Object.entries(by(shapes, property, votes)).map(([length, count]) => [Number(length), count]);

/**
 * Finished words match the dictionary's lengths only if roots of each syllable
 * count have the right share. `solved` lends the shares solved for American
 * English, because the same words have the same number of syllables nearly
 * everywhere. Only the sounds per syllable count are measured here.
 */
export function countRootShapes(
  roots: readonly CorpusRoot[], solved: Pick<EnglishLexicon, "rootLengths">,
): Pick<EnglishLexicon, "rootLengths" | "finalCodaCounts" | "finalCodaLengths" | "initialOnsetLengths" | "vowelPairs"> {
  const shapes = roots.map(shapeOf);
  const longer = shapes.filter(({ syllables }) => syllables > 1);
  const bySyllables = by(shapes, "syllables", votes);
  const shareOf = (syllables: number): number => {
    const share = sum(Object.values(solved.rootLengths).map(row => row[syllables] ?? 0));
    if (!share) throw new Error(`No solved share for roots of ${syllables} syllables.`);
    return share;
  };
  return {
    rootLengths: by(shapes, "sounds", row => by(row, "syllables", group => {
      const [{ syllables }] = group;
      return Number((shareOf(syllables) * votes(group) / bySyllables[syllables]).toFixed(10));
    })),
    finalCodaCounts: by(shapes.filter(({ codaLength }) => codaLength), "coda", votes),
    finalCodaLengths: by(shapes, "syllables", row => by(row, "sounds", lengths("codaLength"))),
    initialOnsetLengths: by(longer, "syllables", row => by(row, "sounds", group => by(group, "codaLength", lengths("onsetLength")))),
    vowelPairs: by(longer, "syllables", row => by(row, "medialConsonants", group => by(group, "vowelPairs", votes))),
  };
}
