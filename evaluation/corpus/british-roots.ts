/** The audited American roots, spelled and pronounced the British way. */
import type { AlignedRoot } from "./aligned-corpus.js";
import { dictionaryForm, isVowelSound, learnSounds, lineUp, type SpokenSound } from "./british-sounds.js";
import { foldOf } from "./folds.js";
import { syllabify, type CorpusRoot, type Phone, type UnsplitRoot } from "./roots.js";

export interface BritishRoot {
  /** The British spelling. */
  spelling: string;
  /** Whether Britfone has the word, or the sounds were learned from words it has. */
  from: "britfone" | "learned";
  /** The root in British sounds. Its spellings stay American, since they say which forms the root takes. */
  root: CorpusRoot;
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

/** The sounds as a root's phones. The only vowel of a word is stressed, unless it is the "uh" of *the*. */
function toPhones(sounds: readonly SpokenSound[]): Phone[] {
  const isMonosyllable = sounds.filter(({ sound }) => isVowelSound(sound)).length === 1;
  return sounds.map(({ sound, stress: spoken }) => {
    if (!isVowelSound(sound)) return { kind: "consonant", sound, token: sound };
    const stress = !isMonosyllable ? spoken : sound === "ə" ? 0 : 1;
    return { kind: "vowel", sound, token: `${sound}${stress}`, stress };
  });
}

/** Read every root in British sounds and split it into syllables. Also returns the examples that taught the sounds. */
export function toBritishRoots(american: readonly UnsplitRoot[], aligned: readonly AlignedRoot[], { britfone, spellings }: BritishSources) {
  const letters = new Map(aligned.map(root => [root.spelling, lettersOf(root)]));
  const read = american.map(root => {
    const phones = root.phones.map(({ token }) => token);
    const closestEntry = (word: string) => britfone.get(word)?.map(sounds => lineUp(phones, sounds))
      .reduce((best, next) => next.cost < best.cost ? next : best);
    const spelling = spellings.get(root.spelling) ?? root.spelling;
    const own = closestEntry(root.spelling);
    const spelled = { phones, letters: letters.get(root.spelling) ?? phones.map(() => "?") };
    return { root, spelling, spelled, own, entry: closestEntry(spelling) ?? own };
  });
  // Aluminium has a vowel more than aluminum, so only the entry with the American spelling teaches.
  const examples = read.flatMap(({ root, spelled, own }) =>
    own && own.cost <= FARTHEST_EXAMPLE ? [{ root: spelled, counterparts: own.counterparts, fold: foldOf(root.spelling) }] : []);
  const soundsOf = learnSounds(examples);
  const split = syllabify(read.map(({ root, spelled, entry }) =>
    ({ ...root, phones: toPhones(dictionaryForm((entry?.counterparts ?? soundsOf(spelled)).flat())) })));
  const roots = read.map(({ spelling, entry }, i): BritishRoot => ({ spelling, from: entry ? "britfone" : "learned", root: split[i] }));
  return { roots, examples };
}
