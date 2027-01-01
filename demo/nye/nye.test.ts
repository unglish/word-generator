import { describe, expect, it } from "vitest";
import { checkGrammar } from "../grammar/index.js";
import { CAROL_BY_ID } from "../yule/carols.ts";
import { timeLeft } from "./countdown.ts";
import { NEW_YEAR, YULETIDE, yearRungIn } from "../yule/edition.ts";
import { FUNCTION_WORD_PHONETICS, getYuleLexicon } from "../yule/grammar.ts";
import { buildYuleBroadsheet, formatLineText, formatShareText } from "../yule/lyrics.ts";
import {
  defaultParams,
  parseYuleParams,
  serializeYuleParams,
  shuffleAllYuleParams,
  type YuleParams,
} from "../yule/state.ts";
import { AULD_LANG_SYNE, AULD_LANG_SYNE_GRAMMAR, FAMILY_NAMES } from "./auldLangSyne.ts";
import { castFamilies } from "./families.ts";

const SEEDS = Array.from({ length: 20 }, (_, i) => i * 97 + 1);
const card = (seed: number): YuleParams => ({ ...defaultParams(NEW_YEAR), seed });
const RULES = AULD_LANG_SYNE_GRAMMAR as Readonly<Record<string, string | readonly string[]>>;

/** Every text the song can have, with its slots still in it. */
function expand(text: string): string[] {
  return text.split(/(#\w+#)/).reduce<string[]>((texts, part) => {
    const rule = /^#(\w+)#$/.exec(part);
    const choices = rule ? [RULES[rule[1]]].flat().flatMap(expand) : [part];
    return texts.flatMap((t) => choices.map((choice) => t + choice));
  }, [""]);
}

describe("Auld Lang Syne grammar", () => {
  it("is sound, uses every rule and asks for no real content words", () => {
    const report = checkGrammar(AULD_LANG_SYNE_GRAMMAR, { start: ["auld"], names: FAMILY_NAMES });
    expect(report.problems).toEqual([]);
    expect(report.borrowed).toEqual([]);
    expect(report.unused).toEqual([]);
  });

  it("gives every line one syllable for each note", () => {
    const notes = AULD_LANG_SYNE.phrases.filter((p) => !p.refrain && p.repeatsLine === undefined).map((p) => p.notes.length);
    const syllables = (line: string) => {
      const slots = [...line.matchAll(/\{[^{}]* (\d)\}/g)].reduce((sum, [, n]) => sum + Number(n), 0);
      const words = line.replace(/\{[^{}]*\}/g, " ").match(/[a-z]+/gi) ?? [];
      return words.reduce((sum, word) => sum + (FUNCTION_WORD_PHONETICS[word.toLowerCase()]?.syllables.length ?? NaN), slots);
    };
    const songs = expand("#auld#");
    expect(songs).toHaveLength(3);
    for (const song of songs) expect(song.split("\n").map(syllables)).toEqual(notes);
  });

  it("uses every inflection English has, and three suffixes", () => {
    const text = expand("#auld#").join("\n");
    for (const form of ["plural", "past", "participle", "gerund", "comparative", "superlative"]) {
      expect(text, form).toMatch(new RegExp(`\\{[^{}]*\\b${form}\\b`));
    }
    for (const name of ["kindness", "roamer", "trustful"]) expect(text, name).toMatch(new RegExp(`\\{${name}\\b`));
  });
});

describe("Auld Lang Syne word families", () => {
  it("makes each suffixed word from another word of the song", () => {
    for (const seed of SEEDS) {
      const { lexicon, names, roots } = castFamilies(getYuleLexicon(seed, true), seed);
      const entries = new Map([...lexicon.entries()].map((entry: { id: string }) => [entry.id, entry])) as Map<string, any>;
      for (const [root, made, suffix] of [["kind", "kindness", "ness"], ["roam", "roamer", "er"], ["trust", "trustful", "ful"]] as const) {
        const word = entries.get(names[made]);
        expect(roots.get(names[made])?.id).toBe(names[root]);
        expect(word.suffix).toBe(suffix);
        expect(word.forms.base.text).toMatch(new RegExp(`${suffix}$`));
        // A silent "e" or a "y" may change where they join, but the start is the root's.
        const base = entries.get(names[root]).forms.base.text;
        expect(word.forms.base.text.startsWith(base.slice(0, -1)), `${base} ${word.forms.base.text}`).toBe(true);
      }
    }
  });

  it("fits the tune and repeats the same words for the same seed", () => {
    const notes = AULD_LANG_SYNE.phrases.reduce((sum, phrase) => sum + phrase.notes.length, 0);
    for (const seed of SEEDS) {
      const sheet = buildYuleBroadsheet(card(seed));
      expect(sheet.notes, String(seed)).toHaveLength(notes);
      for (const line of sheet.lines) {
        for (const word of line.words) expect(word.syllables.map((s) => s.text).join("")).toBe(word.written);
      }
    }
    const words = () => buildYuleBroadsheet(card(7)).lines.map(formatLineText);
    expect(words()).toEqual(words());
  });

  it("names the New Year card in copied lyrics", () => {
    const text = formatShareText(buildYuleBroadsheet(card(7)), "https://example.com/nye.html");
    expect(text).toContain(NEW_YEAR.title);
    expect(text).not.toMatch(/yule|carol|christmas/i);
  });
});

describe("New Year card links", () => {
  it("keeps every scene and hat", () => {
    for (const scene of NEW_YEAR.scenes) {
      for (const hat of NEW_YEAR.hats) {
        const params: YuleParams = { ...card(77), scene, hat };
        expect(parseYuleParams(serializeYuleParams(params, false, NEW_YEAR), NEW_YEAR)).toEqual(params);
      }
    }
  });

  it("falls back to its own song and scenes when given a Christmas link", () => {
    const parsed = parseYuleParams("?seed=9&carol=deck&hat=antlers&scene=Maestro", NEW_YEAR);
    expect(parsed).toMatchObject({ seed: 9, carol: "auld", hat: defaultParams(NEW_YEAR).hat });
    expect(parsed.scene).not.toBe("Maestro");
  });

  it("shuffles only between its own choices", () => {
    let step = 0.13;
    const rng = () => (step = (step + 0.37) % 1);
    let params = card(1);
    for (let i = 0; i < 40; i++) {
      params = shuffleAllYuleParams(params, rng, undefined, NEW_YEAR);
      expect(params.carol).toBe("auld");
      expect(NEW_YEAR.hats).toContain(params.hat);
      if (params.scene) expect(NEW_YEAR.scenes).toContain(params.scene);
      expect(params.morph).toBe(true);
    }
  });

  it("keeps the two cards' choices apart", () => {
    expect(YULETIDE.songs).not.toContain("auld");
    expect(CAROL_BY_ID.auld).toBe(AULD_LANG_SYNE);
  });

  it("rings in next January's year until the summer", () => {
    expect(yearRungIn(new Date(2026, 11, 31))).toBe(2027);
    expect(yearRungIn(new Date(2027, 0, 2))).toBe(2027);
  });

  it("counts down to midnight on the device's own clock", () => {
    expect(timeLeft(new Date(2026, 11, 31, 15, 34, 4))).toEqual({ days: 0, hours: 8, minutes: 25, seconds: 56 });
    expect(timeLeft(new Date(2026, 11, 30, 23, 59, 59))).toEqual({ days: 1, hours: 0, minutes: 0, seconds: 1 });
    expect(timeLeft(new Date(2026, 11, 31, 23, 59, 59, 999))).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 1 });
    expect(timeLeft(new Date(2027, 0, 1))).toBeNull();
    expect(timeLeft(new Date(2027, 0, 20))).toBeNull();
    // An hour before midnight in British Columbia, where clocks no longer change.
    const eleven = new Date("2027-01-01T06:00:00Z");
    expect(timeLeft(eleven, "America/Vancouver")).toEqual({ days: 0, hours: 1, minutes: 0, seconds: 0 });
  });
});
