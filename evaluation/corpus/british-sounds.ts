/**
 * Reads American dictionary roots in British sounds.
 *
 * Britfone writes what a British speaker says, so its "letter" ends in "uh".
 * The generator keeps the "r" in a word's dictionary form and drops it from the
 * spoken one. {@link lineUp} finds the "r" by matching each Britfone entry to
 * the American one, which still has it. The matched pairs then teach
 * {@link learnSounds} to read the roots that Britfone lacks.
 */
import { FOLD_COUNT } from "./folds.js";
import { CONSONANT_SOUNDS, soundKey, type Stress } from "./roots.js";
import { bumpIn, sum, type Tallies } from "./tallies.js";

/** A sound of a pronunciation. Only a vowel has stress. */
export interface SpokenSound {
  sound: string;
  stress: Stress;
}

/** An American root: its CMU phones, such as `AA1`, and the letters that spell each one. */
export interface AmericanRoot {
  phones: readonly string[];
  letters: readonly string[];
}

/** The British sounds for each phone of an American root. British English may drop a phone or split it. */
export type Counterparts = readonly (readonly SpokenSound[])[];

/** The usual British vowels for each American one. */
const VOWELS: Readonly<Record<string, readonly string[]>> = {
  AA: ["ɒ", "ɑ"], AE: ["æ", "ɑ"], AH: ["ə", "ʌ", "ɪ"], AO: ["ɔ", "ɒ"], AW: ["aʊ"], AY: ["aɪ"], EH: ["ɛ", "ɛə"], ER: ["ə", "ɜ"],
  EY: ["eɪ"], IH: ["ɪ", "ɪə"], IY: ["i:", "ɪə"], OW: ["əʊ"], OY: ["ɔɪ"], UH: ["ʊ", "ʊə"], UW: ["u"],
};

/** Consonants that the two dictionaries often write for one another. */
const CLOSE_CONSONANTS = new Set([
  "s z", "ʃ ʒ", "ʃ tʃ", "ʒ dʒ", "t d", "t tʃ", "d dʒ", "k g", "n ŋ", "θ ð", "s ʃ", "z ʒ", "f v", "b p", "n m",
].flatMap(pair => [pair, pair.split(" ").reverse().join(" ")]));

type VowelTable = Readonly<Record<string, readonly string[] | undefined>>;
/** What a vowel becomes before an "r" that no vowel follows: "ih" is short in *mirror* and long in *mere*. */
const BEFORE_SILENT_R: VowelTable = {
  "ɪ": ["ɪə"], "i:": ["ɪə"], "ɛ": ["ɛə"], "eɪ": ["ɛə"], "ʊ": ["ʊə"], u: ["ʊə"], "æ": ["ɑ"], "ɒ": ["ɔ"], "əʊ": ["ɔ"], "ʌ": ["ɜ"],
  "aɪ": ["aɪ", "ə"], "aʊ": ["aʊ", "ə"], "ɔɪ": ["ɔɪ", "ə"],
};
/** What "ear", "oor" and "air" become where there is no "r": *idea*, *manual*, *mayonnaise*. */
const WITHOUT_R: VowelTable = { "ɪə": ["i:", "ə"], "ʊə": ["u", "ə"], "ɛə": ["eɪ"] };
/** What a short vowel becomes at the end of a word or before another vowel: *happy*, *radiate*. */
const BEFORE_NO_CONSONANT: VowelTable = { "ɪ": ["i:"], "ʊ": ["u"], "ɛ": ["eɪ"] };

const VOWEL_SOUNDS = new Set([...Object.values(VOWELS).flat(), "ʊə"]);
export const isVowelSound = (sound: string | undefined): boolean => sound !== undefined && VOWEL_SOUNDS.has(sound);
const isR = (sound: SpokenSound | undefined): boolean => sound?.sound === "r";
const isVowelPhone = (phone: string | undefined): boolean => phone !== undefined && /\d$/.test(phone);
const baseOf = (phone: string): string => phone.replace(/\d$/, "");

function replaceCost(phone: string, { sound }: SpokenSound): number {
  if (isVowelPhone(phone) !== isVowelSound(sound)) return 3;
  // A stressed American vowel is not the weak "uh" that Britfone also gives for *just* and *does*.
  if (sound === "ə" && phone.endsWith("1")) return 0.6;
  if (isVowelPhone(phone)) return VOWELS[baseOf(phone)].includes(sound) ? 0 : 0.5;
  const same = CONSONANT_SOUNDS[phone];
  return same === sound ? 0 : CLOSE_CONSONANTS.has(`${same} ${sound}`) ? 0.6 : 2;
}

/** Cheap for sounds British English often lacks: the "r" of *car*, the second "a" of *secretary*. */
const dropCost = (phone: string): number => phone === "R" ? 0.4 : /^(HH|Y|AH0|IH0|ER0|EH0|EH2|AO0|AO2)$/.test(phone) ? 0.8 : 1.5;
/** Cheap for sounds American English often lacks: the "y" of *new*. */
const addCost = ({ sound }: SpokenSound): number => ({ r: 0.4, j: 0.5, "ə": 0.7 })[sound] ?? 1.5;

/** `glide` is one gliding vowel for two American ones: *medium*, *actual*. */
type Move = "start" | "match" | "glide" | "drop" | "add";
const PHONES_USED: Record<Move, number> = { start: 0, match: 1, glide: 2, drop: 1, add: 0 };
const SOUNDS_USED: Record<Move, number> = { start: 0, match: 1, glide: 1, drop: 0, add: 1 };

/** The cheapest moves that turn the American phones into the British sounds. */
function cheapestMoves(phones: readonly string[], sounds: readonly SpokenSound[]): { moves: Move[]; cost: number } {
  const best: { cost: number; move: Move }[][] = phones.map(() => []);
  best.push([]);
  for (let i = 0; i <= phones.length; i++) {
    for (let j = 0; j <= sounds.length; j++) {
      let step = { cost: i || j ? Infinity : 0, move: "start" as Move };
      const consider = (move: Move, added: number) => {
        const cost = best[i - PHONES_USED[move]][j - SOUNDS_USED[move]].cost + added;
        if (cost < step.cost - 1e-9) step = { cost, move };
      };
      const phone = phones[i - 1], sound = sounds[j - 1];
      if (i && j) consider("match", replaceCost(phone, sound));
      if (i > 1 && j && /^[ɪʊ]ə$/.test(sound.sound) && isVowelPhone(phone) && isVowelPhone(phones[i - 2])) consider("glide", 0.1);
      if (i) consider("drop", dropCost(phone));
      if (j) consider("add", addCost(sound));
      best[i][j] = step;
    }
  }
  const moves: Move[] = [];
  for (let i = phones.length, j = sounds.length; i || j;) {
    const { move } = best[i][j];
    moves.unshift(move);
    i -= PHONES_USED[move];
    j -= SOUNDS_USED[move];
  }
  return { moves, cost: best[phones.length][sounds.length].cost };
}

/** Give each "er" of the American word its vowel and its "r". */
function restoreEr(phones: readonly string[], counterparts: SpokenSound[][]): void {
  for (const [at, phone] of phones.entries()) {
    if (baseOf(phone) !== "ER") continue;
    const own = counterparts[at];
    let before = at - 1;
    while (counterparts[before]?.length === 0) before--;
    // Britfone says the "r" of *leprechaun* before the vowel, so it was added to the "p".
    if (isR(counterparts[before]?.at(-1)) && !/^E?R/.test(phones[before])) own.unshift(...counterparts[before].splice(-1));
    if (!own.some(({ sound }) => isVowelSound(sound))) own.unshift({ sound: "ə", stress: 0 });
    if (!own.some(isR) && !isR(counterparts[at + 1]?.[0])) own.push({ sound: "r", stress: 0 });
  }
}

/** Match a British pronunciation to an American one as cheaply as possible, and give the "r" back. */
export function lineUp(phones: readonly string[], sounds: readonly SpokenSound[]): { counterparts: SpokenSound[][]; cost: number } {
  const { moves, cost } = cheapestMoves(phones, sounds);
  const counterparts: SpokenSound[][] = phones.map(() => []);
  /** Added sounds that belong to the phone after them: the "y" of *new*, and anything before the first phone. */
  let early: SpokenSound[] = [];
  let i = 0, j = 0;
  for (const move of moves) {
    const sound = sounds[j];
    if (move === "glide") {
      counterparts[i].push(...early, { sound: sound.sound === "ɪə" ? "i:" : "u", stress: sound.stress });
      counterparts[i + 1].push({ sound: "ə", stress: 0 });
      early = [];
    } else if (move === "match") {
      counterparts[i].push(...early, sound);
      early = [];
    } else if (move === "add") {
      (sound.sound === "j" || !i ? early : counterparts[i - 1]).push(sound);
    } else if (phones[i] === "R") {
      counterparts[i].push({ sound: "r", stress: 0 });
    }
    i += PHONES_USED[move];
    j += SOUNDS_USED[move];
  }
  counterparts[phones.length - 1].push(...early);
  restoreEr(phones, counterparts);
  return { counterparts, cost };
}

/** Whether English lets no "y" follow these sounds: *rude*, *chew*, *blue*. */
function takesNoY(before: readonly SpokenSound[]): boolean {
  const [previous, last] = [before.at(-2)?.sound, before.at(-1)?.sound ?? ""];
  return ["r", "ʃ", "ʒ", "tʃ", "dʒ", "j"].includes(last) || (last === "l" && previous !== undefined && !isVowelSound(previous));
}

/** What a sound becomes in the dictionary form, given the sounds before and after it. */
function dictionarySounds(
  sound: string, before: readonly SpokenSound[], next: string | undefined, afterNext: string | undefined,
): readonly string[] {
  if (sound === "j" && takesNoY(before) && ["u", "ʊ", "ʊə", "ə"].includes(next ?? "")) {
    // Before "oo" the "y" goes. The one in American *posterior* is an "ee" in Britain.
    return next === "ə" ? ["i:"] : [];
  }
  const isSilentR = next === "r" && !isVowelSound(afterNext);
  return (next !== "r" && WITHOUT_R[sound])
    || (isSilentR && BEFORE_SILENT_R[sound])
    || ((next === undefined || isVowelSound(next)) && BEFORE_NO_CONSONANT[sound])
    || [sound];
}

/** The dictionary form of a British pronunciation, which the generator's rules expect. */
export function dictionaryForm(sounds: readonly SpokenSound[]): SpokenSound[] {
  const form: SpokenSound[] = [];
  for (const [at, { sound, stress }] of sounds.entries()) {
    form.push(...dictionarySounds(sound, form, sounds[at + 1]?.sound, sounds[at + 2]?.sound)
      .map((name, k): SpokenSound => ({ sound: name, stress: k ? 0 : stress })));
  }
  return form;
}

/** The place in {@link contextsOf} of the context that ignores a vowel's stress, so that walk teaches sidewalk. */
const ANY_STRESS = 5;

/** What helps to read a phone, from most to least telling: its letters and the phones around it. */
function contextsOf({ phones, letters }: AmericanRoot, at: number): string[] {
  const spelled = `${phones[at]}|${letters[at]}`;
  const base = (k: number) => phones[k] === undefined ? "#" : baseOf(phones[k]);
  const kind = (k: number) => isVowelPhone(phones[k]) ? "V" : base(k);
  // The neighbours that best tell British vowels apart: the "w" of wad, the "d" of dew and the "r" of for.
  const tellingStart = (/^U/.test(phones[at]) ? /^[TDN]$/ : /^W$/).test(base(at - 1));
  const beforeR = base(at + 1) === "R";
  return [
    `${spelled}|${base(at - 1)}|${base(at + 1)}|${base(at + 2)}`,
    // With the next sound's letters, which tell missile from pencil.
    `${spelled}|${base(at + 1)}|${letters[at + 1]}|${kind(at + 2)}`,
    `${spelled}|${base(at - 1)}|${kind(at + 1)}`,
    `${spelled}|${tellingStart}|${kind(at + 1)}`,
    `${spelled}|${tellingStart}|${beforeR}`,
    `${baseOf(phones[at])}|${letters[at]}|${tellingStart}|${beforeR}`,
    `${phones[at]}|${base(at + 1)}`,
    phones[at],
  ].map((context, level) => `${level}|${context}`);
}

/** Each context's shares are mixed with this many votes for the shares of the next broader one. */
const BROADER_VOTES = 2;
const STRESS_DIGITS: Readonly<Record<string, Stress>> = { "1": 1, "2": 2 };

/**
 * Learn how American phones correspond to British sounds, and return a reader
 * for other roots. A root keeps its American stress, except a secondary one on
 * a vowel that Britain weakens: the "o" of *acrimony*.
 */
export function learnSounds(
  examples: Iterable<{ root: AmericanRoot; counterparts: Counterparts }>,
): (root: AmericanRoot) => SpokenSound[][] {
  const counts: Tallies = new Map();
  for (const { root, counterparts } of examples) {
    for (const [at, sounds] of counterparts.entries()) {
      // The stress has moved, as in *brochure*, so this says nothing about a root that keeps its own.
      if (root.phones[at].endsWith("1") && sounds.find(({ sound }) => isVowelSound(sound))?.sound === "ə") continue;
      for (const context of contextsOf(root, at)) bumpIn(counts, context, soundKey(sounds));
    }
  }
  const mostLikely = (root: AmericanRoot, at: number): string => {
    let shares = new Map<string, number>();
    const contexts = contextsOf(root, at);
    // Weak vowels have sounds, such as "uh", that a vowel with the main stress cannot have.
    if (root.phones[at].endsWith("1")) contexts.splice(ANY_STRESS, 1);
    for (const context of contexts.reverse()) {
      const row = counts.get(context);
      if (!row) continue;
      const total = sum(row.values()) + BROADER_VOTES;
      shares = new Map([...new Set([...shares.keys(), ...row.keys()])]
        .map(sounds => [sounds, ((row.get(sounds) ?? 0) + BROADER_VOTES * (shares.get(sounds) ?? 0)) / total]));
    }
    if (!shares.size) throw new Error(`No example has the phone ${root.phones[at]}.`);
    return [...shares].reduce((best, next) => next[1] > best[1] ? next : best)[0];
  };
  return root => root.phones.map((phone, at) => {
    const sounds = mostLikely(root, at).split(" ").filter(Boolean);
    const vowel = sounds.findIndex(isVowelSound);
    return sounds.map((sound, k): SpokenSound =>
      ({ sound, stress: k === vowel && sound !== "ə" ? STRESS_DIGITS[phone.slice(-1)] ?? 0 : 0 }));
  });
}

/** Read each example from the others outside its fold: the shares of phones and of whole roots read as Britfone has them. */
export function scoreSounds(examples: readonly { root: AmericanRoot; counterparts: Counterparts; fold: number }[]) {
  let phones = 0, phonesRight = 0, rootsRight = 0;
  for (let fold = 0; fold < FOLD_COUNT; fold++) {
    const read = learnSounds(examples.filter(example => example.fold !== fold));
    for (const { root, counterparts } of examples.filter(example => example.fold === fold)) {
      const right = read(root).filter((sounds, at) => soundKey(sounds) === soundKey(counterparts[at])).length;
      phones += counterparts.length;
      phonesRight += right;
      if (right === counterparts.length) rootsRight++;
    }
  }
  return { phones: phonesRight / phones, roots: rootsRight / examples.length };
}
