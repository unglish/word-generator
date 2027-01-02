/** The audited dictionary roots that every fitted table is counted from. */
import { execFileSync } from "node:child_process";
import { gunzipSync } from "node:zlib";
import { sha256 } from "../review/wordlikeness/model.js";
import { parseCmuPhone } from "./cmu.js";
import { bump, type Tally } from "./tallies.js";

/** 1 is primary, 2 is secondary and 0 is unstressed, as in CMUdict. */
export type Stress = 0 | 1 | 2;

/** A sound the generator has, and the dictionary token it was read from. */
export interface RootSound {
  sound: string;
  token: string;
}
export type Phone = RootSound & ({ kind: "consonant" } | { kind: "vowel"; stress: Stress });

export interface RootSyllable {
  stress: Stress;
  onset: RootSound[];
  nucleus: RootSound;
  coda: RootSound[];
}

export interface CorpusRoot {
  spelling: string;
  /** The word forms built on the root, which may include the root itself. */
  surfaces: readonly string[];
  syllables: readonly RootSyllable[];
}
export type UnsplitRoot = Omit<CorpusRoot, "syllables"> & { phones: readonly Phone[] };

const MAPPED_ROOTS = "archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz";
const MAPPED_ROOTS_DIGEST = "11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308";

/** The inputs the archived roots were built from, which every table fitted from them records. */
export const ROOT_PINS = {
  cmu: "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22",
  phaseOne: "2eacf788dd396e5207908c613d6689390e462d0488fa6e847606e08c124ce467",
  codaAudit: "e8076811e7dd4a7a1a47daec6fd60284ee7bdd984e5765fb93cadd4c4ff08dbd",
} as const;

export const CONSONANT_SOUNDS: Readonly<Record<string, string>> = {
  B: "b", CH: "tʃ", D: "d", DH: "ð", F: "f", G: "g", HH: "h", JH: "dʒ", K: "k", L: "l", M: "m", N: "n", NG: "ŋ", P: "p",
  R: "r", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
};
/** `AH` is the "uh" of *about* when unstressed, and the vowel of *cut* otherwise. */
const VOWEL_SOUNDS: Readonly<Record<string, string>> = {
  AA: "ɑ", AE: "æ", AH: "ʌ", AH0: "ə", AO: "ɔ", AW: "aʊ", AY: "aɪ", EH: "ɛ", ER: "ɚ", EY: "eɪ", IH: "ɪ", IY: "i:",
  OW: "əʊ", OY: "ɔɪ", UH: "ʊ", UW: "u",
};

export function readPhone(token: string): Phone {
  const phone = parseCmuPhone(token);
  if (!phone) throw new Error(`Unsupported CMU phone: ${token}`);
  if (phone.kind === "consonant") return { kind: "consonant", token, sound: CONSONANT_SOUNDS[token] };
  return { kind: "vowel", token, sound: VOWEL_SOUNDS[token] ?? VOWEL_SOUNDS[phone.base], stress: phone.stress };
}

/** Names a run of sounds. */
export const soundKey = (sounds: readonly Pick<RootSound, "sound">[]): string => sounds.map(({ sound }) => sound).join(" ");

/** How many roots a cluster must start before a syllable inside a root may start with it. */
const ONSET_SUPPORT = 3;

/** The clusters that start enough roots to start a syllable, and the empty one, which always can. */
export function onsetInventory(initialOnsets: Iterable<string>, minimum = ONSET_SUPPORT): ReadonlySet<string> {
  const counts: Tally = new Map();
  for (const onset of initialOnsets) bump(counts, onset);
  return new Set(["", ...[...counts].filter(([, count]) => count >= minimum).map(([onset]) => onset)]);
}

/** Where to cut the consonants between two vowels, so the next syllable starts with the longest cluster it can. */
export function codaSize(run: readonly string[], onsets: ReadonlySet<string>): number {
  let size = 0;
  while (!onsets.has(run.slice(size).join(" "))) size++;
  return size;
}

function splitSyllables(phones: readonly Phone[], onsets: ReadonlySet<string>): RootSyllable[] {
  const syllables: RootSyllable[] = [];
  let run: RootSound[] = [];
  for (const phone of phones) {
    const { sound, token } = phone;
    if (phone.kind === "consonant") {
      run.push({ sound, token });
      continue;
    }
    const before = syllables.at(-1);
    const size = before ? codaSize(run.map(consonant => consonant.sound), onsets) : 0;
    before?.coda.push(...run.slice(0, size));
    syllables.push({ stress: phone.stress, onset: run.slice(size), nucleus: { sound, token }, coda: [] });
    run = [];
  }
  const last = syllables.at(-1);
  if (!last) throw new Error(`No vowel in ${phones.map(({ token }) => token).join(" ")}.`);
  last.coda.push(...run);
  return syllables;
}

/** Split every root into syllables, by the clusters that start at least three of them. */
export function syllabify(roots: readonly UnsplitRoot[]): CorpusRoot[] {
  const onsets = onsetInventory(roots.map(({ phones }) =>
    soundKey(phones.slice(0, phones.findIndex(({ kind }) => kind === "vowel")))));
  return roots.map(({ spelling, surfaces, phones }) => ({ spelling, surfaces, syllables: splitSyllables(phones, onsets) }));
}

/** The 20,851 American roots, one line of JSON each in the evidence of pull request 568. */
export function readAmericanRoots() {
  const text = gunzipSync(execFileSync("git", ["show", MAPPED_ROOTS], { maxBuffer: 8 * 1024 * 1024 })).toString("utf8");
  if (sha256(text) !== MAPPED_ROOTS_DIGEST) throw new Error(`Unexpected mapped roots at ${MAPPED_ROOTS}`);
  const unsplit = text.trimEnd().split("\n").map((line): UnsplitRoot => {
    const row: { source: { spelling: string }; surfaces: { spelling: string }[]; phones: { raw: string }[] } = JSON.parse(line);
    return {
      spelling: row.source.spelling, surfaces: row.surfaces.map(({ spelling }) => spelling),
      phones: row.phones.map(({ raw }) => readPhone(raw)),
    };
  });
  return { source: MAPPED_ROOTS, digest: MAPPED_ROOTS_DIGEST, unsplit, roots: syllabify(unsplit) };
}

/** A root's tokens in order. */
export const tokensOf = ({ syllables }: CorpusRoot): string[] =>
  syllables.flatMap(({ onset, nucleus, coda }) => [...onset, nucleus, ...coda]).map(({ token }) => token);
