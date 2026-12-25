import type { EnglishLexicon } from "../../src/config/english-variety.js";
import { fitIdentity, type MappedRootRow } from "./fit-tables.js";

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

function shapeOf({ source, phones, surfaces }: MappedRootRow): Shape {
  const vowels = phones.flatMap(({ kind }, at) => kind === "vowel" ? [at] : []);
  const first = vowels[0], last = vowels[vowels.length - 1];
  const coda = phones.slice(last + 1).map((phone) => {
    const sound = fitIdentity(phone);
    if (sound === null) throw new Error(`Unmapped sound in ${source.spelling}.`);
    return sound;
  });
  return {
    votes: surfaces.length, sounds: phones.length, syllables: vowels.length,
    onsetLength: first, coda: coda.join(","), codaLength: coda.length,
    medialConsonants: last - first - vowels.length + 1,
    vowelPairs: vowels.flatMap((at, n) => n && vowels[n - 1] + 1 === at ? [n] : []).join(","),
  };
}

const votes = (shapes: readonly Shape[]): number => shapes.reduce((sum, shape) => sum + shape.votes, 0);

/** Group shapes by one property, in key order, and count each group. */
function by<Count>(shapes: readonly Shape[], property: keyof Shape, count: (group: Shape[]) => Count): Record<string, Count> {
  const groups = new Map<string, Shape[]>();
  for (const shape of shapes) {
    const key = String(shape[property]);
    const group = groups.get(key);
    if (group) group.push(shape); else groups.set(key, [shape]);
  }
  return Object.fromEntries([...groups].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, group]) => [key, count(group)]));
}

/** `[[length, votes], …]` for one kind of length. */
const lengths = (property: "onsetLength" | "codaLength") => (shapes: readonly Shape[]): [number, number][] =>
  Object.entries(by(shapes, property, votes)).map(([length, count]) => [Number(length), count]);

/**
 * Count the shapes of a variety's roots: how many sounds and syllables they
 * have, how they begin and end, and where two vowels meet. `stage-reference.py`
 * counts American roots the same way.
 *
 * Finished words match the dictionary's lengths only if roots of each syllable
 * count have the right share. `solved` lends the shares solved for American
 * English, because the same words have the same number of syllables nearly
 * everywhere. Only the sounds per syllable count are measured here.
 */
export function countRootShapes(
  roots: readonly MappedRootRow[], solved: Pick<EnglishLexicon, "rootLengths">,
): Pick<EnglishLexicon, "rootLengths" | "finalCodaCounts" | "finalCodaLengths" | "initialOnsetLengths" | "vowelPairs"> {
  const shapes = roots.map(shapeOf);
  const longer = shapes.filter(({ syllables }) => syllables > 1);
  const bySyllables = by(shapes, "syllables", votes);
  const shareOf = (syllables: number): number => {
    const share = Object.values(solved.rootLengths).reduce((sum, row) => sum + (row[syllables] ?? 0), 0);
    if (!share) throw new Error(`No solved share for roots of ${syllables} syllables.`);
    return share;
  };
  return {
    rootLengths: by(shapes, "sounds", (row) => by(row, "syllables", (group) => {
      const { syllables } = group[0];
      return Number((shareOf(syllables) * votes(group) / bySyllables[syllables]).toFixed(10));
    })),
    finalCodaCounts: by(shapes.filter(({ codaLength }) => codaLength), "coda", votes),
    finalCodaLengths: by(shapes, "syllables", (row) => by(row, "sounds", lengths("codaLength"))),
    initialOnsetLengths: by(longer, "syllables", (row) => by(row, "sounds", (group) => by(group, "codaLength", lengths("onsetLength")))),
    vowelPairs: by(longer, "syllables", (row) => by(row, "medialConsonants", (group) => by(group, "vowelPairs", votes))),
  };
}
