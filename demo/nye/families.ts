// Makes new words from the lexicon's own words, as English makes "kindness" from
// "kind" and "roamer" from "roam". The generator attaches the suffix, so its rules
// for spelling and sound apply. A lexicon alone gives a word its endings, such as
// "-ed", but picks suffixed words apart from the roots they could come from.
import * as generator from "../../dist/index.js";
import { GrammarError, isRealWord, isRude, Lexicon, wordGeneratorSource } from "../grammar/index.js";
import type { FAMILY_NAMES } from "./auldLangSyne.ts";

interface Form {
  readonly text: string;
  readonly ipa: string;
  readonly stress: string;
  readonly sounds: readonly (readonly [readonly string[], readonly string[]])[];
}

export interface Entry {
  readonly id: string;
  readonly class: string;
  readonly suffix: string | null;
  readonly seed: number;
  readonly countable?: boolean;
  readonly forms: Readonly<Record<string, Form | undefined>>;
}

/** The word a derived entry was made from, by the derived entry's id. */
export type Roots = ReadonlyMap<string, Entry>;

export interface WordFamilies {
  readonly lexicon: Lexicon;
  readonly names: Readonly<Record<keyof typeof FAMILY_NAMES, string>>;
  readonly roots: Roots;
}

const DERIVED = {
  ness: { class: "noun", countable: false },
  er: { class: "noun", countable: true },
  ful: { class: "adjective" },
} as const;

/** "roamers" from "roamer": the plural of a word that already has a suffix. */
function pluralAfterEr(base: Form): Form {
  const last = base.sounds.length - 1;
  return {
    text: `${base.text}s`,
    ipa: `${base.ipa}z`,
    stress: base.stress,
    sounds: base.sounds.map(([onset, rime], i) => [onset, i === last ? [...rime, "z"] : rime]),
  };
}

/** The word a suffix makes from a one-syllable root, or undefined when it does not sit cleanly on it. */
export function derive(root: Entry, suffix: keyof typeof DERIVED): Entry | undefined {
  const family = wordGeneratorSource(generator).family({
    seed: root.seed,
    suffix: null,
    endings: [suffix],
    syllables: root.forms.base!.stress.length,
  });
  const base = family?.endings[suffix] as Form | undefined;
  if (!base || family!.base.text !== root.forms.base!.text) return undefined;
  if (base.stress.length !== root.forms.base!.stress.length + 1) return undefined;
  const forms: Record<string, Form> = suffix === "er" ? { base, plural: pluralAfterEr(base) } : { base };
  if (Object.values(forms).some((form) => isRealWord(form.text) || isRude(form))) return undefined;
  return { id: `${root.id}-${suffix}`, suffix, seed: root.seed, forms, ...DERIVED[suffix] };
}

const syllables = (entry: Entry, form = "base") => entry.forms[form]?.stress.length;

/** Picks the words of the song that belong together, and adds the ones made from them to the lexicon. */
export function castFamilies(lexicon: Lexicon, seed: number): WordFamilies {
  const rng = generator.createSeededRng(seed);
  const cast = new Set<string>();
  const roots = new Map<string, Entry>();
  const added: Entry[] = [];

  const pick = (wordClass: string, test: (entry: Entry) => boolean): Entry => {
    const entry = lexicon.pick({ class: wordClass, exclude: cast, test }, rng) as Entry | undefined;
    // The same words as a verse that runs out, so the caller tries a larger lexicon.
    if (!entry) throw new GrammarError(`The lexicon has no unused ${wordClass} for a word family`);
    cast.add(entry.id);
    return entry;
  };
  const family = (wordClass: string, suffix: keyof typeof DERIVED, test: (entry: Entry) => boolean) => {
    const root = pick(wordClass, (entry) =>
      !entry.suffix && syllables(entry) === 1 && test(entry) && derive(entry, suffix) !== undefined);
    const made = derive(root, suffix)!;
    added.push(made);
    roots.set(made.id, root);
    return [root, made] as const;
  };

  const [kind, kindness] = family("adjective", "ness", (e) => syllables(e, "superlative") === 2);
  const [roam, roamer] = family("verb", "er", (e) =>
    (e as Entry & { frame?: string }).frame !== "transitive" && syllables(e, "participle") === 1);
  const [trust, trustful] = family("noun", "ful", () => true);
  // "Friends" and "flowers" fall on a strong note then a weak one, and "forgotten" the other way round.
  const friend = pick("noun", (e) => e.countable !== false && syllables(e, "plural") === 2 && e.forms.plural!.stress[0] === "1");
  const flower = pick("noun", (e) => e.countable !== false && syllables(e, "plural") === 2 && e.forms.plural!.stress[0] === "1");
  const forget = pick("verb", (e) => syllables(e, "participle") === 2 && e.forms.participle!.stress[1] === "1");

  return {
    lexicon: Lexicon.fromJSON({ ...lexicon.toJSON(), entries: [...lexicon.entries(), ...added] }),
    names: {
      friend: friend.id,
      forget: forget.id,
      flower: flower.id,
      kind: kind.id,
      kindness: kindness.id,
      roam: roam.id,
      roamer: roamer.id,
      trust: trust.id,
      trustful: trustful.id,
    },
    roots,
  };
}
