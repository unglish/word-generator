/**
 * Reads American dictionary roots in British sounds.
 *
 * Britfone writes what a British speaker says, so its "letter" ends in "uh".
 * The generator keeps the "r" in a word's dictionary form and drops it from the
 * spoken one. {@link lineUp} finds the "r" by matching each Britfone entry to
 * the American one, which still has it. The matched pairs then teach
 * {@link learnSounds} to read the roots that Britfone lacks.
 */
import type { SpokenSound } from "./british-sources.js";
import { FOLD_COUNT } from "./real-word-score.js";

/** An American root: its CMU phones, such as `AA1`, and the letters that spell each one. */
export interface AmericanRoot {
  phones: readonly string[];
  letters: readonly string[];
}

/** The British sounds for each phone of an American root. British English may drop a phone or split it. */
export type Counterparts = readonly (readonly SpokenSound[])[];

const CONSONANTS: Readonly<Record<string, string>> = {
  B: "b", CH: "tʃ", D: "d", DH: "ð", F: "f", G: "g", HH: "h", JH: "dʒ", K: "k", L: "l", M: "m", N: "n", NG: "ŋ", P: "p",
  R: "r", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
};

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
export const isVowelSound = (sound: string): boolean => VOWEL_SOUNDS.has(sound);
const isR = (sound: SpokenSound | undefined): boolean => sound?.sound === "r";
const isVowelPhone = (phone: string): boolean => /\d$/.test(phone);
const baseOf = (phone: string): string => phone.replace(/\d$/, "");

function replaceCost(phone: string, { sound }: SpokenSound): number {
  if (isVowelPhone(phone) !== isVowelSound(sound)) return 3;
  // A stressed American vowel is not the weak "uh" that Britfone also gives for *just* and *does*.
  if (sound === "ə" && phone.endsWith("1")) return 0.6;
  if (isVowelPhone(phone)) return VOWELS[baseOf(phone)].includes(sound) ? 0 : 0.5;
  const same = CONSONANTS[phone];
  return same === sound ? 0 : CLOSE_CONSONANTS.has(`${same} ${sound}`) ? 0.6 : 2;
}

/** Cheap for sounds British English often lacks: the "r" of *car*, the second "a" of *secretary*. */
const dropCost = (phone: string): number => phone === "R" ? 0.4 : /^(HH|Y|AH0|IH0|ER0|EH0|EH2|AO0|AO2)$/.test(phone) ? 0.8 : 1.5;
/** Cheap for sounds American English often lacks: the "y" of *new*. */
const addCost = ({ sound }: SpokenSound): number => ({ r: 0.4, j: 0.5, "ə": 0.7 })[sound] ?? 1.5;

interface Step {
  cost: number;
  phones: 0 | 1 | 2;
  sounds: 0 | 1;
}

/** Match a British pronunciation to an American one as cheaply as possible, and give the "r" back. */
export function lineUp(phones: readonly string[], sounds: readonly SpokenSound[]): { counterparts: SpokenSound[][]; cost: number } {
  const best: Step[][] = Array.from({ length: phones.length + 1 }, () => []);
  for (let i = 0; i <= phones.length; i++) {
    for (let j = 0; j <= sounds.length; j++) {
      let step: Step = { cost: i || j ? Infinity : 0, phones: 0, sounds: 0 };
      const consider = (usedPhones: Step["phones"], usedSounds: Step["sounds"], added: number) => {
        const cost = best[i - usedPhones][j - usedSounds].cost + added;
        if (cost < step.cost - 1e-9) step = { cost, phones: usedPhones, sounds: usedSounds };
      };
      const phone = phones[i - 1], sound = sounds[j - 1];
      if (i && j) consider(1, 1, replaceCost(phone, sound));
      // One gliding vowel for two American ones: medium, actual.
      if (i > 1 && j && /^[ɪʊ]ə$/.test(sound.sound) && isVowelPhone(phone) && isVowelPhone(phones[i - 2])) consider(2, 1, 0.1);
      if (i) consider(1, 0, dropCost(phone));
      if (j) consider(0, 1, addCost(sound));
      best[i][j] = step;
    }
  }

  const steps: Step[] = [];
  for (let i = phones.length, j = sounds.length; i || j;) {
    const step = best[i][j];
    steps.unshift(step);
    i -= step.phones;
    j -= step.sounds;
  }
  const counterparts: SpokenSound[][] = phones.map(() => []);
  /** Added sounds that belong to the phone after them: the "y" of *new*, and anything before the first phone. */
  let early: SpokenSound[] = [];
  let i = 0, j = 0;
  for (const step of steps) {
    const sound = sounds[j];
    if (step.phones === 2) {
      counterparts[i].push(...early, { sound: sound.sound === "ɪə" ? "i:" : "u", stress: sound.stress });
      counterparts[i + 1].push({ sound: "ə", stress: 0 });
      early = [];
    } else if (step.phones && step.sounds) {
      counterparts[i].push(...early, sound);
      early = [];
    } else if (step.sounds) {
      if (sound.sound === "j" || !i) early.push(sound);
      else counterparts[i - 1].push(sound);
    } else if (phones[i] === "R") {
      counterparts[i].push({ sound: "r", stress: 0 });
    }
    i += step.phones;
    j += step.sounds;
  }
  counterparts[phones.length - 1].push(...early);
  phones.forEach((phone, at) => {
    if (baseOf(phone) !== "ER") return;
    const own = counterparts[at];
    let before = at - 1;
    while (counterparts[before]?.length === 0) before--;
    // Britfone says the "r" of *leprechaun* before the vowel, so it was added to the "p".
    if (isR(counterparts[before]?.at(-1)) && !/^E?R/.test(phones[before])) own.unshift(counterparts[before].pop()!);
    if (!own.some(({ sound }) => isVowelSound(sound))) own.unshift({ sound: "ə", stress: 0 });
    if (!own.some(isR) && !isR(counterparts[at + 1]?.[0])) own.push({ sound: "r", stress: 0 });
  });
  return { counterparts, cost: best[phones.length][sounds.length].cost };
}

/** Whether English lets no "y" follow these sounds: *rude*, *chew*, *blue*. */
function takesNoY(before: readonly string[]): boolean {
  const last = before[before.length - 1], previous = before[before.length - 2];
  return ["r", "ʃ", "ʒ", "tʃ", "dʒ", "j"].includes(last) || (last === "l" && previous !== undefined && !isVowelSound(previous));
}

/** The dictionary form of a British pronunciation, which the generator's rules expect. */
export function dictionaryForm(sounds: readonly SpokenSound[]): SpokenSound[] {
  const form: SpokenSound[] = [];
  sounds.forEach(({ sound, stress }, at) => {
    const next = sounds[at + 1]?.sound;
    const add = (added: readonly string[]) => form.push(...added.map((name, k) => ({ sound: name, stress: k ? 0 : stress }) as SpokenSound));
    const silentR = next === "r" && !isVowelSound(sounds[at + 2]?.sound);
    if (sound === "j" && takesNoY(form.map((before) => before.sound)) && ["u", "ʊ", "ʊə", "ə"].includes(next!)) {
      // Before "oo" the "y" goes. The one in American *posterior* is an "ee" in Britain.
      if (next === "ə") add(["i:"]);
    } else if (next !== "r" && WITHOUT_R[sound]) {
      add(WITHOUT_R[sound]);
    } else if (silentR && BEFORE_SILENT_R[sound]) {
      add(BEFORE_SILENT_R[sound]);
    } else if ((next === undefined || isVowelSound(next)) && BEFORE_NO_CONSONANT[sound]) {
      add(BEFORE_NO_CONSONANT[sound]);
    } else {
      add([sound]);
    }
  });
  return form;
}

/** The place in {@link contextsOf} of the context that ignores a vowel's stress, so that walk teaches sidewalk. */
const ANY_STRESS = 5;

/** What helps to read a phone, from most to least telling: its letters and the phones around it. */
function contextsOf({ phones, letters }: AmericanRoot, at: number): string[] {
  const spelled = `${phones[at]}|${letters[at]}`;
  const base = (k: number) => phones[k] === undefined ? "#" : baseOf(phones[k]);
  const kind = (k: number) => phones[k] !== undefined && isVowelPhone(phones[k]) ? "V" : base(k);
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

const soundsKey = (sounds: readonly SpokenSound[]): string => sounds.map(({ sound }) => sound).join(" ");

/**
 * Learn how American phones correspond to British sounds, and return a reader
 * for other roots. A root keeps its American stress, except a secondary one on
 * a vowel that Britain weakens: the "o" of *acrimony*.
 */
export function learnSounds(examples: Iterable<{ root: AmericanRoot; counterparts: Counterparts }>): (root: AmericanRoot) => SpokenSound[][] {
  const counts = new Map<string, Map<string, number>>();
  for (const { root, counterparts } of examples) {
    counterparts.forEach((sounds, at) => {
      // The stress has moved, as in *brochure*, so this says nothing about a root that keeps its own.
      if (root.phones[at].endsWith("1") && sounds.find(({ sound }) => isVowelSound(sound))?.sound === "ə") return;
      for (const context of contextsOf(root, at)) {
        const row = counts.get(context) ?? new Map<string, number>();
        counts.set(context, row.set(soundsKey(sounds), (row.get(soundsKey(sounds)) ?? 0) + 1));
      }
    });
  }
  const mostLikely = (root: AmericanRoot, at: number): string => {
    let shares = new Map<string, number>();
    const contexts = contextsOf(root, at);
    // Weak vowels have sounds, such as "uh", that a vowel with the main stress cannot have.
    if (root.phones[at].endsWith("1")) contexts.splice(ANY_STRESS, 1);
    for (const context of contexts.reverse()) {
      const row = counts.get(context);
      if (!row) continue;
      const total = [...row.values()].reduce((sum, count) => sum + count, 0) + BROADER_VOTES;
      shares = new Map([...new Set([...shares.keys(), ...row.keys()])]
        .map(sounds => [sounds, ((row.get(sounds) ?? 0) + BROADER_VOTES * (shares.get(sounds) ?? 0)) / total]));
    }
    if (!shares.size) throw new Error(`No example has the phone ${root.phones[at]}.`);
    return [...shares].reduce((best, next) => next[1] > best[1] ? next : best)[0];
  };
  return root => root.phones.map((phone, at) => {
    const sounds = mostLikely(root, at).split(" ").filter(Boolean);
    const vowel = sounds.findIndex(isVowelSound);
    return sounds.map((sound, k) => ({ sound, stress: k === vowel && sound !== "ə" ? Number(phone.slice(-1)) : 0 }) as SpokenSound);
  });
}

/** Read each example from the others outside its fold: the shares of phones and of whole roots read as Britfone has them. */
export function scoreSounds(examples: readonly { root: AmericanRoot; counterparts: Counterparts; fold: number }[]) {
  let phones = 0, phonesRight = 0, rootsRight = 0;
  for (let fold = 0; fold < FOLD_COUNT; fold++) {
    const read = learnSounds(examples.filter(example => example.fold !== fold));
    for (const { root, counterparts } of examples.filter(example => example.fold === fold)) {
      const right = read(root).filter((sounds, at) => soundsKey(sounds) === soundsKey(counterparts[at])).length;
      phones += counterparts.length;
      phonesRight += right;
      if (right === counterparts.length) rootsRight++;
    }
  }
  return { phones: phonesRight / phones, roots: rootsRight / examples.length };
}
