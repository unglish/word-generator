/** The audited American roots, spelled and pronounced the British way. */
import { fitIdentity, type MappedRootRow } from "./fit-tables.js";
import { dictionaryForm, isVowelSound, learnSounds, lineUp } from "./british-sounds.js";
import type { SpokenSound } from "./british-sources.js";
import { foldOf } from "./real-word-score.js";
import { CMU_ROOT_SYLLABIFICATION_V1, inferSyllables, onsetInventories, type SyllableIndices } from "./syllabified-reference.js";
import type { MappedPhone } from "./variety-adapter.js";
import type { StressLevel } from "./writer-alignment.js";
import type { AlignedRoot, RootSounds } from "./writer-alignment-corpus.js";

export interface BritishRoot {
  /** The British spelling. */
  spelling: string;
  /** Whether Britfone has the word, or the sounds were learned from words it has. */
  from: "britfone" | "learned";
  /** The American row with British sounds. Its spellings stay American, since they say which forms the root takes. */
  row: MappedRootRow;
}

export interface BritishSources {
  britfone: ReadonlyMap<string, readonly (readonly SpokenSound[])[]>;
  /** British spellings by American spelling. */
  spellings: ReadonlyMap<string, string>;
}

/** A Britfone entry farther than this from the American one is another word, and teaches nothing. */
const FARTHEST_EXAMPLE = 3;

/** The letters behind each phone of an aligned root. Phones that share letters are numbered. */
const lettersOf = ({ pairs }: AlignedRoot): string[] =>
  pairs.flatMap(({ letters, sounds }) => sounds.map((_, k) => sounds.length > 1 ? `${letters}.${k}` : letters));

/** The only vowel of a word is stressed, unless it is the "uh" of *the*. */
function stressMonosyllable(sounds: SpokenSound[]): SpokenSound[] {
  if (sounds.filter(({ sound }) => isVowelSound(sound)).length !== 1) return sounds;
  return sounds.map(({ sound }) => ({ sound, stress: isVowelSound(sound) && sound !== "ə" ? 1 : 0 }));
}

const mappedPhones = (sounds: readonly SpokenSound[]): MappedPhone[] => sounds.map(({ sound, stress }, index) => {
  const vowel = isVowelSound(sound);
  return {
    index, raw: vowel ? `${sound}${stress}` : sound, kind: vowel ? "vowel" : "consonant",
    stress: vowel ? stress : "not-applicable", rawStress: vowel ? String(stress) : null,
    fit: { status: "permitted", sound, identityId: `british:${sound}`, basis: "identity" },
    comparison: sound, sourceIdentityId: null, notationAlias: false,
  };
});

/** Read every root in British sounds and split it into syllables. Also returns the examples that taught the sounds. */
export function toBritishRoots(american: readonly MappedRootRow[], aligned: readonly AlignedRoot[], { britfone, spellings }: BritishSources) {
  const letters = new Map(aligned.map(root => [root.spelling, lettersOf(root)]));
  const read = american.map(row => {
    const { spelling } = row.source;
    const phones = row.phones.map(({ raw }) => raw);
    const closestEntry = (word: string) => britfone.get(word)?.map(sounds => lineUp(phones, sounds))
      .reduce((best, next) => next.cost < best.cost ? next : best);
    const british = spellings.get(spelling) ?? spelling;
    const own = closestEntry(spelling);
    return {
      row, spelling: british, own, entry: closestEntry(british) ?? own,
      root: { phones, letters: letters.get(spelling) ?? phones.map(() => "?") },
    };
  });
  // Aluminium has a vowel more than aluminum, so only the entry with the American spelling teaches.
  const examples = read.flatMap(({ row, root, own }) =>
    own && own.cost <= FARTHEST_EXAMPLE ? [{ root, counterparts: own.counterparts, fold: foldOf(row.source.spelling) }] : []);
  const soundsOf = learnSounds(examples);
  const unsplit = read.map(({ row, root, spelling, entry }) => {
    const sounds = stressMonosyllable(dictionaryForm((entry?.counterparts ?? soundsOf(root)).flat()));
    return { spelling, from: entry ? "britfone" as const : "learned" as const, row: { ...row, phones: mappedPhones(sounds) } };
  });
  const onsets = onsetInventories([], unsplit.map(({ row }) => row.phones), () => false);
  const { policy } = CMU_ROOT_SYLLABIFICATION_V1;
  const roots: BritishRoot[] = unsplit.map(root =>
    ({ ...root, row: { ...root.row, splits: { [policy]: inferSyllables(root.row.phones, policy, onsets) } } }));
  return { roots, examples };
}

/** The syllables of a split root, or undefined when it has no legal split. */
export function splitOf({ splits }: MappedRootRow): readonly SyllableIndices[] | undefined {
  const split = splits?.[CMU_ROOT_SYLLABIFICATION_V1.policy];
  return split && split.status !== "unavailable" ? split.syllables : undefined;
}

const stressLevel = (stress: MappedPhone["stress"]): StressLevel => stress === 1 ? "primary" : stress === 2 ? "secondary" : "unstressed";

/** The aligner's input for a split root and one spelling of it. */
export function spelledSounds(letters: string, row: MappedRootRow): RootSounds[] {
  const syllables = splitOf(row);
  if (!syllables) return [];
  const sounds = syllables.flatMap((indices, syllable) => {
    const stress = syllables.length === 1 ? "primary" : stressLevel(row.phones[indices.nucleus[0]].stress);
    return (["onset", "nucleus", "coda"] as const).flatMap(slot => indices[slot].map(index => {
      const sound = fitIdentity(row.phones[index]);
      if (sound === null) throw new Error(`Unmapped sound in ${letters}.`);
      return { sound, token: row.phones[index].raw, syllable, slot, stress };
    }));
  });
  return [{ letters, sounds, syllableCount: syllables.length }];
}
