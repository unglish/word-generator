import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkGrammar, functionWord } from "../grammar/index.js";
import { chimeraModule, initChimera } from "../vocal/chimera/wasm/chimera.ts";
import { writeGestures } from "../vocal/chimera/wasm/wire.ts";
import {
  CAROLS,
  CAROL_BY_ID,
  CHOIR_PART_DEFS,
  HEADPIECE_BY_ID,
  VOICES,
  VOICE_BY_ID,
  resolvePartBody,
  resolvePartF0,
  resolvePartSource,
  type CarolId,
  type VoicePartId,
} from "./carols.ts";
import {
  FUNCTION_WORD_PHONETICS,
  YULE_FOLKLORE_GRAMMAR,
  YULE_GRAMMAR,
} from "./grammar.ts";
import {
  buildYuleBroadsheet,
  formatLineText,
  formatShareText,
  planChoirPart,
  withSheetParams,
  withSheetRecipient,
} from "./lyrics.ts";
import {
  DEFAULT_YULE_PARAMS,
  MAX_RECIPIENT_LENGTH,
  parseYuleParams,
  serializeYuleParams,
  shuffleAllYuleParams,
  type YuleParams,
} from "./state.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "chimera.wasm");
const ALL_PARTS: readonly VoicePartId[] = ["treble", "lead", "bass"];

describe("Yuletide @unglish/grammar validation", () => {
  it("reports zero problems, zero borrowed words, and zero unused rules across all 8 carols", () => {
    const report = checkGrammar(YULE_GRAMMAR, {
      start: ["deck", "jingle", "bells", "faithful", "silent", "twelve", "frosty", "rudolph"],
    });
    expect(report.problems).toEqual([]);
    expect(report.borrowed).toEqual([]);
    expect(report.unused).toEqual([]);
  });

  it("gives every lyric line as many syllables as its phrase has notes, whichever rules the seed picks", () => {
    const syllables = (line: string) =>
      line
        .replace(/\{([^{}]*)\}/g, (_, slot: string) => ` ${"~".repeat(Number(slot.trim().split(/\s+/).at(-1)))} `)
        .split(/[^A-Za-z~]+/)
        .filter(Boolean)
        .reduce(
          (sum, word) =>
            sum + (/^~+$/.test(word) ? word.length : (FUNCTION_WORD_PHONETICS[word.toLowerCase()]?.syllables.length ?? NaN)),
          0,
        );
    const expand = (text: string): string[] =>
      text.split(/(#[\w.-]+#)/).reduce<string[]>((texts, part) => {
        const ref = /^#([\w.-]+)#$/.exec(part);
        if (!ref) return texts.map((t) => t + part);
        const rule = YULE_GRAMMAR[ref[1]];
        const choices = typeof rule === "string" ? [rule] : rule;
        return texts.flatMap((t) => choices.flatMap((choice) => expand(choice).map((c) => t + c)));
      }, [""]);

    for (const carol of CAROLS) {
      const fresh = carol.phrases.filter((phrase) => !phrase.refrain && phrase.repeatsLine === undefined);
      const rule = YULE_GRAMMAR[carol.id];
      for (const text of (typeof rule === "string" ? [rule] : rule).flatMap(expand)) {
        expect(text.split("\n").map(syllables), carol.id).toEqual(fresh.map((phrase) => phrase.notes.length));
      }
    }
  });

  it("validates folklore grammar rules with zero structural problems", () => {
    const report = checkGrammar(YULE_FOLKLORE_GRAMMAR, {
      start: ["feast", "honorific", "dish", "dishNote", "decreeOpener", "decreeCloser"],
      names: { emblem: "noun" },
    });
    expect(report.problems).toEqual([]);
  });

  it("maps every function word used in YULE_GRAMMAR to valid phonetic syllables", () => {
    const foundWords = new Set<string>();
    for (const rule of Object.values(YULE_GRAMMAR)) {
      const variants = typeof rule === "string" ? [rule] : rule;
      for (const text of variants) {
        const stripped = text.replace(/\{[^{}]*\}|#[\w.-]+#/g, " ");
        for (const match of stripped.matchAll(/[A-Za-z]+/g)) {
          foundWords.add(match[0].toLowerCase());
        }
      }
    }

    expect(foundWords.size).toBeGreaterThan(10);

    for (const word of foundWords) {
      const known = functionWord(word);
      expect(known, `missing functionWord entry for "${word}"`).toBeTruthy();

      const phon = FUNCTION_WORD_PHONETICS[word];
      expect(phon, `missing FUNCTION_WORD_PHONETICS entry for "${word}"`).toBeTruthy();
      expect(phon.ipa.trim().length).toBeGreaterThan(0);
      expect(phon.syllables.length).toBe(known!.stress.length);
      for (const syl of phon.syllables) {
        expect(syl.text.trim().length).toBeGreaterThan(0);
        expect(syl.nucleus.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("Yuletide hymnal state serialization", () => {
  it("round-trips default and customized query parameters losslessly with always-trio normalization", () => {
    const cases: YuleParams[] = [
      DEFAULT_YULE_PARAMS,
      {
        seed: 20261225,
        carol: "bells",
        choir: "trio",
        voice: "feral",
        hat: "antlers",
        audience: "custom",
        to: "Uncle Barnaby",
        year: "hard",
        wish: "together",
        from: "Ryan",
        morph: false,
        snow: false,
        backing: false,
      },
      {
        seed: 42,
        carol: "silent",
        choir: "trio",
        voice: "ghost",
        hat: "crown",
        audience: "followers",
        to: "",
        year: "strange",
        wish: "courage",
        from: "",
        morph: true,
        snow: true,
        backing: true,
      },
    ];

    for (const params of cases) {
      const serialized = serializeYuleParams(params);
      expect(serialized).not.toContain("choir=");
      expect(parseYuleParams(serialized)).toEqual(params);
    }

    expect(parseYuleParams("?seed=42&carol=silent&choir=solo").choir).toBe("trio");
    expect(parseYuleParams("?seed=42&carol=bells&choir=duet").choir).toBe("trio");
    expect(
      serializeYuleParams({ ...DEFAULT_YULE_PARAMS, choir: "solo" }),
    ).not.toContain("choir=");
    expect(
      serializeYuleParams({ ...DEFAULT_YULE_PARAMS, backing: false }),
    ).toContain("backing=0");
    expect(parseYuleParams("?backing=false").backing).toBe(false);
    expect(parseYuleParams("?backing=0").backing).toBe(false);
    expect(parseYuleParams("?backing=1").backing).toBe(true);
  });

  it("omits default optional params from serialized query strings", () => {
    expect(serializeYuleParams(DEFAULT_YULE_PARAMS)).toBe("?seed=2512&carol=deck");
  });

  it("shuffles seed, carol, voice, and headpiece while preserving recipient and toggles", () => {
    const start: YuleParams = {
      seed: 2512,
      carol: "deck",
      choir: "trio",
      voice: "baritone",
      hat: "choir",
      audience: "custom",
      to: "Inspector Puddle",
      year: "hard",
      wish: "together",
      from: "Ryan",
      morph: false,
      snow: false,
      backing: false,
    };

    let step = 0.13;
    const rng = () => {
      step = (step + 0.37) % 1;
      return step;
    };

    for (const carol of CAROLS) {
      const current: YuleParams = { ...start, carol: carol.id };
      const shuffled = shuffleAllYuleParams(current, rng);
      expect(shuffled.carol).not.toBe(current.carol);
      expect(CAROL_BY_ID[shuffled.carol]).toBeTruthy();
      expect(shuffled.seed).not.toBe(current.seed);
      expect(VOICE_BY_ID[shuffled.voice]).toBeTruthy();
      expect(HEADPIECE_BY_ID[shuffled.hat]).toBeTruthy();
      expect(shuffled.choir).toBe("trio");
      expect(shuffled.to).toBe(current.to);
      expect(shuffled.audience).toBe(current.audience);
      expect(shuffled.year).toBe(current.year);
      expect(shuffled.wish).toBe(current.wish);
      expect(shuffled.from).toBe(current.from);
      expect(shuffled.morph).toBe(current.morph);
      expect(shuffled.snow).toBe(current.snow);
      expect(shuffled.backing).toBe(current.backing);
    }
  });

  it("falls back cleanly on invalid query values and sanitizes recipient text", () => {
    const parsed = parseYuleParams(
      "?seed=-17&carol=unknown&choir=octet&voice=martian&hat=fez&morph=0&snow=0&backing=0&to=A%00B%0AC%1BD%7FE",
    );
    expect(parsed.seed).toBe(DEFAULT_YULE_PARAMS.seed);
    expect(parsed.carol).toBe(DEFAULT_YULE_PARAMS.carol);
    expect(parsed.choir).toBe("trio");
    expect(parsed.voice).toBe(DEFAULT_YULE_PARAMS.voice);
    expect(parsed.hat).toBe(DEFAULT_YULE_PARAMS.hat);
    expect(parsed.morph).toBe(false);
    expect(parsed.snow).toBe(false);
    expect(parsed.backing).toBe(false);
    expect(parsed.to).toBe("ABCDE");

    const overlong = "X".repeat(MAX_RECIPIENT_LENGTH + 25);
    const truncated = parseYuleParams(`?to=${overlong}`);
    expect(truncated.to.length).toBe(MAX_RECIPIENT_LENGTH);
  });
});

describe("Yuletide deterministic broadsheet and 3-part harmony generation", () => {
  it("keeps lead, upper, and bass phrase note lengths and beat durations locked for every carol", () => {
    for (const carol of CAROLS) {
      for (const phrase of carol.phrases) {
        expect(phrase.upper.length).toBe(phrase.notes.length);
        expect(phrase.bass.length).toBe(phrase.notes.length);
        for (let i = 0; i < phrase.notes.length; i += 1) {
          expect(phrase.upper[i][1]).toBe(phrase.notes[i][1]);
          expect(phrase.bass[i][1]).toBe(phrase.notes[i][1]);
        }
      }
    }
  });

  it("expands all 8 carols to full multi-section lengths with valid backing metadata", () => {
    const expectedLineCounts: Readonly<Record<CarolId, number>> = {
      deck: 24,
      jingle: 32,
      bells: 34,
      faithful: 18,
      silent: 24,
      twelve: 39,
      frosty: 8,
      rudolph: 8,
    };

    for (const carol of CAROLS) {
      expect(carol.phrases.length).toBe(expectedLineCounts[carol.id]);
      expect(carol.backing.vampChords.length).toBeGreaterThanOrEqual(3);
      expect([3, 4]).toContain(carol.backing.beatsPerBar);
      for (const chord of carol.backing.vampChords) {
        expect(chord.length).toBeGreaterThanOrEqual(3);
        expect(chord.length).toBeLessThanOrEqual(4);
      }

      const sheet = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, carol: carol.id });
      expect(sheet.lines.length).toBe(expectedLineCounts[carol.id]);
      for (const line of sheet.lines) {
        expect(line.section).toBeTruthy();
      }
    }

    // Silent Night sings three verses of the 24-bar (72-beat) Stille Nacht tune:
    // 8 phrases (4.4.3.3.9.9.7.7), climbing to the E5 [76] climax in Phrase 6 and resolving on C4 [60].
    const silent = CAROL_BY_ID.silent;
    expect(silent.meter).toBe("4.4.3.3.9.9.7.7");
    expect(silent.backing.beatsPerBar).toBe(3);
    for (let verse = 0; verse < 3; verse += 1) {
      const phrases = silent.phrases.slice(verse * 8, verse * 8 + 8);
      expect(phrases.map((p) => p.notes.length)).toEqual([4, 4, 3, 3, 9, 9, 7, 7]);
      const verseBeats = phrases.reduce(
        (sum, phrase) =>
          sum + phrase.notes.reduce((pSum, [, beats]) => pSum + beats, 0) + (phrase.restAfterBeats ?? 0),
        0,
      );
      expect(verseBeats).toBeCloseTo(72, 9);
      expect(phrases[6].notes.at(-1)?.[0]).toBe(76);
      expect(phrases[7].notes.at(-1)?.[0]).toBe(60);
    }
  });

  it("sings every chorus at least twice, with the same words each time", () => {
    for (const id of ["jingle", "faithful"] as const) {
      const carol = CAROL_BY_ID[id];
      const sheet = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, seed: 2512, carol: id });
      const chorusStarts = carol.phrases.flatMap((phrase, i) =>
        phrase.section === "chorus" && carol.phrases[i - 1]?.section !== "chorus" ? [i] : [],
      );
      expect(chorusStarts.length, id).toBeGreaterThanOrEqual(2);
      const [first, second] = chorusStarts;
      const length = carol.phrases.slice(first).findIndex((phrase) => phrase.section !== "chorus");
      expect(length).toBeGreaterThan(0);
      const words = (start: number) => sheet.lines.slice(start, start + length).map(formatLineText);
      expect(words(second), id).toEqual(words(first));
    }
  });

  it("starts lines on their own pickup notes, before the bar line, as the tunes are written", () => {
    // "O come, all ye faithful": the "O" is the last beat of the bar before.
    const faithful = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, carol: "faithful" });
    const beatSec = 60 / faithful.bpm;
    expect(faithful.carol.phrases[0].pickupBeats).toBe(1);
    expect(faithful.lines[0].startSec).toBeCloseTo(3 * beatSec, 9);
    expect(faithful.notes[1].startSec).toBeCloseTo(faithful.bars[1].startSec, 9);

    // "in a one-horse open sleigh": "in a" are eighth notes ending the first bar of the line before.
    const jingle = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, carol: "jingle" });
    const secondLine = jingle.lines[1];
    const jingleBeat = 60 / jingle.bpm;
    expect(secondLine.startSec).toBeCloseTo(7 * jingleBeat, 9);
    expect(jingle.lines[0].startSec).toBe(0);
  });

  it("lays out bars end to end, including the three-beat gift bars of the Twelve Days", () => {
    for (const carol of CAROLS) {
      const sheet = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, carol: carol.id });
      const beatSec = 60 / sheet.bpm;
      sheet.bars.forEach((bar, i) => {
        const next = sheet.bars[i + 1]?.startSec ?? sheet.durationSec;
        expect(next - bar.startSec, `${carol.id} bar ${i}`).toBeCloseTo(bar.beats * beatSec, 6);
      });
    }
    const twelve = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, carol: "twelve" });
    expect(new Set(twelve.bars.map((bar) => bar.beats))).toEqual(new Set([3, 4]));
  });

  it("enforces strict bar alignment and real breath rests across every phrase of all 5 carols", () => {
    for (const carol of CAROLS) {
      const beatsPerBar = carol.backing.beatsPerBar;
      carol.phrases.forEach((phrase, i) => {
        const sungBeats = phrase.notes.reduce((sum, [, beats]) => sum + beats, 0);
        const totalPhraseBeats =
          sungBeats -
          (phrase.pickupBeats ?? 0) +
          (phrase.restAfterBeats ?? 0) +
          (carol.phrases[i + 1]?.pickupBeats ?? 0);
        const barBeats = phrase.bars?.reduce((sum, beats) => sum + beats, 0);
        if (barBeats !== undefined) {
          expect(totalPhraseBeats, `${carol.id} phrase ${i}`).toBeCloseTo(barBeats, 9);
          return;
        }
        const bars = totalPhraseBeats / beatsPerBar;
        expect(
          Math.abs(bars - Math.round(bars)),
          `${carol.id} phrase beats=${totalPhraseBeats} not aligned to ${beatsPerBar}-beat bar`,
        ).toBeLessThan(1e-9);
      });

      const sheet = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, carol: carol.id });
      const barSec = (60 / sheet.bpm) * beatsPerBar;
      const breathingLines = sheet.lines.filter((line) => line.restAfterSec > 0);
      expect(breathingLines.length).toBeGreaterThan(0);

      const barStarts = sheet.bars.map((bar) => bar.startSec);
      for (let i = 0; i < sheet.lines.length; i += 1) {
        const line = sheet.lines[i];
        const downbeat = line.startSec + (carol.phrases[i].pickupBeats ?? 0) * (60 / sheet.bpm);
        expect(
          barStarts.some((start) => Math.abs(start - downbeat) < 1e-6),
          `${carol.id} line ${i} does not reach a bar line after its pickup`,
        ).toBe(true);
        const nextStart =
          i + 1 < sheet.lines.length ? sheet.lines[i + 1].startSec : sheet.durationSec;
        expect(nextStart - line.endSec).toBeCloseTo(line.restAfterSec, 9);
      }

      const lastBar = sheet.bars[sheet.bars.length - 1];
      expect(lastBar.startSec + lastBar.beats * (barSec / beatsPerBar)).toBeCloseTo(sheet.durationSec, 6);
    }
  });

  it("recovers a sparse lyric vocabulary without changing the seed or another carol", () => {
    const draft = { ...DEFAULT_YULE_PARAMS, seed: 1001, message: "Save me a seat." };
    const original = buildYuleBroadsheet(draft);
    const twelve = { ...draft, carol: "twelve" as const };
    const card = buildYuleBroadsheet(twelve);
    expect(card.params).toEqual(twelve);
    expect(card.lines).toHaveLength(CAROL_BY_ID.twelve.phrases.length);
    expect(buildYuleBroadsheet(draft).lines).toEqual(original.lines);
    expect(buildYuleBroadsheet(twelve).lines).toEqual(card.lines);
  });

  it("generates all carols cleanly across distinct seeds with morph on and off", () => {
    for (const seed of [1013, 2500, 2507, 2512, 2517, 2519]) {
      for (const morph of [true, false]) {
        for (const carol of CAROLS) {
          const sheet = buildYuleBroadsheet({
            ...DEFAULT_YULE_PARAMS,
            seed,
            carol: carol.id,
            morph,
          });
          const expectedNotes = carol.phrases.reduce(
            (sum, phrase) => sum + phrase.notes.length,
            0,
          );
          expect(sheet.lines.length).toBe(carol.phrases.length);
          expect(sheet.notes.length).toBe(expectedNotes);
        }
      }
    }
  });

  it("produces byte-identical broadsheets for identical parameters", () => {
    const params: YuleParams = {
      seed: 1225,
      carol: "deck",
      choir: "trio",
      voice: "baritone",
      hat: "choir",
      audience: "custom",
      to: "Aunt Mabel",
      year: "hard",
      wish: "peace",
      from: "",
      morph: true,
      snow: true,
      backing: true,
    };
    const first = buildYuleBroadsheet(params);
    const second = buildYuleBroadsheet(params);
    expect(first).toEqual(second);
    expect(first.folklore.decree).toContain("Aunt Mabel");
  });

  it("produces distinct lyrics and folklore for distinct seeds", () => {
    const a = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, seed: 1225 });
    const b = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, seed: 1226 });
    const aLines = a.lines.map(formatLineText);
    const bLines = b.lines.map(formatLineText);
    expect(aLines).not.toEqual(bLines);
    expect(a.folklore.feastName).not.toBe(b.folklore.feastName);
  });

  it("aligns treble, lead, and bass parts with valid syllables and monotonic timestamps across all carols", () => {
    for (const morph of [true, false]) {
      for (const carol of CAROLS) {
        const sheet = buildYuleBroadsheet({
          ...DEFAULT_YULE_PARAMS,
          seed: 2512,
          carol: carol.id,
          morph,
        });
        const expectedNotes = carol.phrases.reduce((sum, phrase) => sum + phrase.notes.length, 0);
        expect(sheet.notes.length).toBe(expectedNotes);

        const lineSyllableCount = sheet.lines.reduce(
          (sum, line) => sum + line.words.reduce((wSum, word) => wSum + word.syllables.length, 0),
          0,
        );
        expect(lineSyllableCount).toBe(expectedNotes);

        for (const part of ALL_PARTS) {
          const partNotes = sheet.partNotes[part];
          expect(partNotes.length).toBe(expectedNotes);
          for (let i = 0; i < partNotes.length; i += 1) {
            const entry = partNotes[i];
            expect(entry.note.syl.nucleus.ipa.trim().length).toBeGreaterThan(0);
            expect(entry.startSec).toBeLessThan(entry.endSec);
            expect(entry.startSec).toBeGreaterThanOrEqual(
              i === 0 ? 0 : partNotes[i - 1].endSec - 1e-9,
            );
            expect(entry.startSec).toBeCloseTo(sheet.notes[i].startSec, 9);
            expect(entry.endSec).toBeCloseTo(sheet.notes[i].endSec, 9);
          }
        }

        const lastLine = sheet.lines[sheet.lines.length - 1];
        expect(sheet.durationSec).toBeCloseTo(lastLine.endSec + lastLine.restAfterSec, 6);
      }
    }
  });

  it("weaves real English function words alongside invented Unglish content words", () => {
    const functionSet = new Set(["the", "of", "with", "in", "all", "and", "now", "our", "by", "to", "for", "this", "so", "is", "are", "we"]);

    for (const carol of CAROLS) {
      const sheet = buildYuleBroadsheet({
        ...DEFAULT_YULE_PARAMS,
        seed: 2512,
        carol: carol.id,
      });
      const words = sheet.lines
        .filter((line) => !line.refrain)
        .flatMap((line) =>
          line.words.map((word) => word.written.replace(/[^A-Za-z]/g, "").toLowerCase()),
        );
      const functionHits = words.filter((w) => functionSet.has(w));
      const inventedHits = words.filter((w) => !functionWord(w));

      expect(functionHits.length).toBeGreaterThan(0);
      expect(inventedHits.length).toBeGreaterThan(0);
      expect(sheet.lexiconStats.uniqueInvented).toBeGreaterThan(0);
      expect(sheet.lexiconStats.inventedCount).toBeGreaterThanOrEqual(
        sheet.lexiconStats.uniqueInvented,
      );
    }
  });

  it("repeats a single Unglish refrain word cleanly across all 12 refrains of the three Deck the Halls verses", () => {
    const sheet = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, seed: 2512, carol: "deck" });
    const refrainLines = sheet.lines.filter((line) => line.refrain);
    expect(refrainLines.length).toBe(12);

    const bases = refrainLines.flatMap((line) =>
      line.words.flatMap((word) =>
        word.syllables.map((syl) => syl.text.replace(/[-,]/g, "").toLowerCase()),
      ),
    );
    expect(bases.length).toBe(108);
    expect(new Set(bases).size).toBe(1);

    const firstRefrainText = formatLineText(refrainLines[0]);
    expect(firstRefrainText).toContain(", ");
    expect(firstRefrainText.split(", ")).toHaveLength(2);
    expect(firstRefrainText.split(", ")[0].split("-")).toHaveLength(5);
    expect(firstRefrainText.split(", ")[1].split("-")).toHaveLength(4);
  });

  it("formats clean plain-text share summaries", () => {
    const sheet = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 1225,
      audience: "custom",
      to: "Inspector Puddle",
    });
    const url = "https://unglish.github.io/word-generator/yule.html?seed=1225&carol=deck";
    const summary = formatShareText(sheet, url);
    expect(summary).toContain("Deck the Halls");
    expect(summary).toContain("Inspector Puddle");
    expect(summary).not.toContain(sheet.folklore.decree);
    expect(summary).not.toContain("Ritual dish:");
    expect(summary).toContain(url);
  });

  it("includes the selected ready-made greeting when copying lyrics", () => {
    const sheet = buildYuleBroadsheet({ ...DEFAULT_YULE_PARAMS, preset: true, year: "hard", wish: "together" });
    const text = formatShareText(sheet, "https://example.org/yule/");
    expect(text).toContain("heavy days");
    expect(text).toContain("more time together.");
  });

  it("includes preset audience and signature in formatShareText while ignoring stale custom to", () => {
    const sheet = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 1225,
      audience: "friends",
      to: "Aunt Mabel",
      from: "Ryan",
    });
    const url = "https://unglish.github.io/word-generator/yule.html?seed=1225&carol=deck";
    const summary = formatShareText(sheet, url);
    expect(summary).toContain("Dedicated to Friends.");
    expect(summary).toContain("With warmth, Ryan.");
    expect(summary).not.toContain("Aunt Mabel");
  });

  it("updates recipient via withSheetRecipient without rebuilding lyrics or notes", () => {
    const base = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 1225,
      carol: "deck",
      audience: "custom",
      to: "",
    });

    for (const nextTo of ["Aunt Mabel", "the is hereby proclaimed for x", ""]) {
      const updated = withSheetRecipient(base, nextTo);
      const rebuilt = buildYuleBroadsheet({ ...base.params, to: nextTo });
      expect(updated).toEqual(rebuilt);
      expect(updated.lines).toBe(base.lines);
      expect(updated.notes).toBe(base.notes);
      expect(updated.partNotes).toBe(base.partNotes);
      expect(updated.lexiconStats).toBe(base.lexiconStats);
    }
  });

  it("updates dedication fields via withSheetParams without rebuilding lyrics or notes", () => {
    const base = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 1225,
      carol: "deck",
      audience: "custom",
      to: "Aunt Mabel",
      year: "great",
      wish: "peace",
      from: "",
    });
    expect(base.folklore.decree).toContain("Aunt Mabel");

    const updated = withSheetParams(base, {
      ...base.params,
      audience: "friends",
      year: "hard",
      wish: "together",
      from: "Ryan",
    });

    expect(updated.params.audience).toBe("friends");
    expect(updated.params.year).toBe("hard");
    expect(updated.params.wish).toBe("together");
    expect(updated.params.from).toBe("Ryan");
    expect(updated.params.to).toBe("Aunt Mabel");
    expect(updated.lines).toBe(base.lines);
    expect(updated.notes).toBe(base.notes);
    expect(updated.partNotes).toBe(base.partNotes);
    expect(updated.lexiconStats).toBe(base.lexiconStats);
    expect(updated.folklore.decree).toContain("every household observing");
    expect(updated.folklore.decree).not.toContain("Aunt Mabel");

    const backToCustom = withSheetParams(updated, {
      ...updated.params,
      audience: "custom",
      to: "Uncle Barnaby",
    });
    expect(backToCustom.lines).toBe(base.lines);
    expect(backToCustom.folklore.decree).toContain("Uncle Barnaby");
  });
});

describe("Chimera WASM 3-part choir planSong integration", () => {
  it("plans playable gesture timelines for treble, lead, and bass across all 5 carols", async () => {
    const wasmBytes = await readFile(WASM_PATH);
    await initChimera(new Uint8Array(wasmBytes));
    const { planSong } = await import("../vocal/chimera/wasm/engine.ts");

    for (const carol of CAROLS) {
      const sheet = buildYuleBroadsheet({
        ...DEFAULT_YULE_PARAMS,
        seed: 2512,
        carol: carol.id,
      });

      for (const part of ALL_PARTS) {
        const body = resolvePartBody(part, sheet.voice);
        expect(CHOIR_PART_DEFS[part].id).toBe(part);
        const plan = planChoirPart(planSong, sheet.partNotes[part], {
          body,
          bpm: sheet.bpm,
          vibrato: sheet.vibrato,
        });
        expect(plan.gestures.length).toBeGreaterThan(0);
        expect(plan.gestures.length).toBeLessThanOrEqual(4000);
        expect(plan.segments.length).toBeGreaterThan(0);
        expect(plan.end).toBeGreaterThan(0);
      }
    }
  });

  it("renders Deck the Halls at 32 kHz with zero NaNs and audible RMS across treble, lead, and bass", async () => {
    const wasmBytes = await readFile(WASM_PATH);
    await initChimera(new Uint8Array(wasmBytes));
    const { planSong } = await import("../vocal/chimera/wasm/engine.ts");

    type Fn = (...args: number[]) => number;
    type Exports = { memory: WebAssembly.Memory } & Record<string, Fn>;
    const SOURCE_KEYS = [
      "f0",
      "glide",
      "pressure",
      "breathiness",
      "tension",
      "fry",
      "roughness",
      "vibratoDepth",
      "vibratoRate",
      "drift",
      "voiced",
      "brightness",
    ];
    const SAMPLE_RATE = 32000;
    const QUANTUM = 128;

    const sheet = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 2512,
      carol: "deck",
      choir: "trio",
    });

    const instance = new WebAssembly.Instance(chimeraModule(), {});
    const x = instance.exports as unknown as Exports;
    const h = x.engine_new(SAMPLE_RATE);

    for (const part of ALL_PARTS) {
      const body = resolvePartBody(part, sheet.voice);
      const source = {
        f0: resolvePartF0(part, sheet.voice),
        ...resolvePartSource(part, sheet.voice),
      };
      const excerptNotes = sheet.partNotes[part].filter((entry) => entry.lineIndex < 2);
      const plan = planChoirPart(planSong, excerptNotes, {
        body,
        bpm: sheet.bpm,
        vibrato: sheet.vibrato,
      });

      x.engine_stop_speech(h);
      x.engine_set_body(h, body.female, body.child);
      const values = new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN);
      for (const [key, val] of Object.entries(source)) {
        const idx = SOURCE_KEYS.indexOf(key);
        if (idx >= 0 && val !== undefined) {
          values[idx] = typeof val === "boolean" ? (val ? 1 : 0) : val;
        }
      }
      x.engine_set_source(h);

      const written = writeGestures(x.memory.buffer, x.engine_records(h), plan.gestures, 4000);
      x.engine_schedule(h, written, 0.03, 1);

      const totalSamples = Math.ceil((plan.end + 0.25) * SAMPLE_RATE);
      const totalQuanta = Math.ceil(totalSamples / QUANTUM);
      let nonFinite = 0;
      let sumSq = 0;
      let count = 0;

      for (let q = 0; q < totalQuanta; q += 1) {
        const ptr = x.engine_render(h, QUANTUM);
        const block = new Float32Array(x.memory.buffer, ptr, QUANTUM);
        for (let i = 0; i < QUANTUM && count < totalSamples; i += 1, count += 1) {
          const s = block[i];
          if (!Number.isFinite(s)) {
            nonFinite += 1;
          } else {
            sumSq += s * s;
          }
        }
      }

      const rms = Math.sqrt(sumSq / Math.max(1, count));
      expect(nonFinite, `${part} produced non-finite samples at 32 kHz`).toBe(0);
      expect(rms, `${part} RMS too quiet at 32 kHz`).toBeGreaterThan(0.01);
    }
  }, 180_000);

  it("drops vocal RMS to near-silence during inter-phrase breath rests in Silent Night", async () => {
    const wasmBytes = await readFile(WASM_PATH);
    await initChimera(new Uint8Array(wasmBytes));
    const { planSong } = await import("../vocal/chimera/wasm/engine.ts");

    type Fn = (...args: number[]) => number;
    type Exports = { memory: WebAssembly.Memory } & Record<string, Fn>;
    const SOURCE_KEYS = [
      "f0",
      "glide",
      "pressure",
      "breathiness",
      "tension",
      "fry",
      "roughness",
      "vibratoDepth",
      "vibratoRate",
      "drift",
      "voiced",
      "brightness",
    ];
    const SAMPLE_RATE = 32000;
    const QUANTUM = 128;

    const sheet = buildYuleBroadsheet({
      ...DEFAULT_YULE_PARAMS,
      seed: 2512,
      carol: "silent",
      choir: "trio",
    });

    const firstLine = sheet.lines[0];
    const secondLine = sheet.lines[1];
    expect(secondLine.startSec - firstLine.endSec).toBeGreaterThan(0.4);

    const body = resolvePartBody("lead", sheet.voice);
    const source = {
      f0: resolvePartF0("lead", sheet.voice),
      ...resolvePartSource("lead", sheet.voice),
    };
    const plan = planChoirPart(planSong, sheet.partNotes.lead, {
      body,
      bpm: sheet.bpm,
      vibrato: sheet.vibrato,
    });

    const instance = new WebAssembly.Instance(chimeraModule(), {});
    const x = instance.exports as unknown as Exports;
    const h = x.engine_new(SAMPLE_RATE);

    x.engine_stop_speech(h);
    x.engine_set_body(h, body.female, body.child);
    const values = new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN);
    for (const [key, val] of Object.entries(source)) {
      const idx = SOURCE_KEYS.indexOf(key);
      if (idx >= 0 && val !== undefined) {
        values[idx] = typeof val === "boolean" ? (val ? 1 : 0) : val;
      }
    }
    x.engine_set_source(h);

    const written = writeGestures(x.memory.buffer, x.engine_records(h), plan.gestures, 4000);
    const LEAD_IN = 0.03;
    x.engine_schedule(h, written, LEAD_IN, 1);

    // Measure singing RMS in the middle of Phrase 0 vs rest RMS inside the Phrase 0->1 breath gap
    // (after Phrase 0's release tail and before Phrase 1's early consonant onset).
    const singStartSample = Math.floor((LEAD_IN + firstLine.startSec + 0.5) * SAMPLE_RATE);
    const singEndSample = Math.floor((LEAD_IN + firstLine.endSec - 0.5) * SAMPLE_RATE);
    const restStartSample = Math.floor((LEAD_IN + firstLine.endSec + 0.14) * SAMPLE_RATE);
    const restEndSample = Math.floor((LEAD_IN + secondLine.startSec - 0.18) * SAMPLE_RATE);

    const totalSamples = Math.ceil((LEAD_IN + secondLine.startSec + 0.25) * SAMPLE_RATE);
    const totalQuanta = Math.ceil(totalSamples / QUANTUM);

    let singSumSq = 0;
    let singCount = 0;
    let restSumSq = 0;
    let restCount = 0;
    let sampleIdx = 0;

    for (let q = 0; q < totalQuanta; q += 1) {
      const ptr = x.engine_render(h, QUANTUM);
      const block = new Float32Array(x.memory.buffer, ptr, QUANTUM);
      for (let i = 0; i < QUANTUM && sampleIdx < totalSamples; i += 1, sampleIdx += 1) {
        const s = block[i];
        if (sampleIdx >= singStartSample && sampleIdx < singEndSample) {
          singSumSq += s * s;
          singCount += 1;
        }
        if (sampleIdx >= restStartSample && sampleIdx < restEndSample) {
          restSumSq += s * s;
          restCount += 1;
        }
      }
    }

    const singRms = Math.sqrt(singSumSq / Math.max(1, singCount));
    const restRms = Math.sqrt(restSumSq / Math.max(1, restCount));
    expect(singCount).toBeGreaterThan(1000);
    expect(restCount).toBeGreaterThan(1000);
    expect(singRms).toBeGreaterThan(0.05);
    expect(restRms).toBeLessThan(singRms * 0.01);
    expect(restRms).toBeLessThan(0.001);
  });

  it("keeps all 5 carol 3-part harmonies free of voice crossings, minor-2nd/major-7th clashes, and bass tritones", () => {
    const violations: string[] = [];
    for (const carol of CAROLS) {
      carol.phrases.forEach((phrase, pIdx) => {
        for (let i = 0; i < phrase.notes.length; i += 1) {
          const lead = phrase.notes[i][0];
          const upper = phrase.upper[i][0];
          const bass = phrase.bass[i][0] - 12;
          if (bass > lead || lead > upper) {
            violations.push(`${carol.id}[${pIdx}:${i}] crossing ${bass}/${lead}/${upper}`);
          }
          const pairs: [string, number, number][] = [
            ["bass-lead", bass, lead],
            ["lead-upper", lead, upper],
            ["bass-upper", bass, upper],
          ];
          for (const [label, lo, hi] of pairs) {
            const ic = ((hi - lo) % 12 + 12) % 12;
            if (ic === 1 || ic === 11) {
              violations.push(`${carol.id}[${pIdx}:${i}] ${label} clash ic=${ic} (${lo}/${hi})`);
            }
          }
          const bassLeadIc = ((lead - bass) % 12 + 12) % 12;
          const bassUpperIc = ((upper - bass) % 12 + 12) % 12;
          if (bassLeadIc === 6 || bassUpperIc === 6) {
            violations.push(`${carol.id}[${pIdx}:${i}] bass tritone (${bass}/${lead}/${upper})`);
          }
        }
      });
    }
    expect(violations).toEqual([]);
  });

  it("holds concert-pitch intonation within 15 cents across treble, bass, and all lead voice presets", async () => {
    const wasmBytes = await readFile(WASM_PATH);
    await initChimera(new Uint8Array(wasmBytes));
    const { planSong } = await import("../vocal/chimera/wasm/engine.ts");

    type Fn = (...args: number[]) => number;
    type Exports = { memory: WebAssembly.Memory } & Record<string, Fn>;
    const SOURCE_KEYS = [
      "f0",
      "glide",
      "pressure",
      "breathiness",
      "tension",
      "fry",
      "roughness",
      "vibratoDepth",
      "vibratoRate",
      "drift",
      "voiced",
      "brightness",
    ];
    const SAMPLE_RATE = 32000;
    const midiToHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    const centsDiff = (actual: number, target: number) => 1200 * Math.log2(actual / target);

    const instance = new WebAssembly.Instance(chimeraModule(), {});
    const x = instance.exports as unknown as Exports;
    const h = x.engine_new(SAMPLE_RATE);

    const targets = [
      { label: "treble", midi: 67, body: CHOIR_PART_DEFS.treble.body, source: CHOIR_PART_DEFS.treble.source },
      { label: "bass", midi: 48, body: CHOIR_PART_DEFS.bass.body, source: CHOIR_PART_DEFS.bass.source },
      ...VOICES.map((voice) => ({
        label: `lead:${voice.id}`,
        midi: voice.octaveShift < 0 ? 52 : 64,
        body: voice.body,
        source: voice.source,
      })),
    ];

    const outOfTune: string[] = [];
    for (const t of targets) {
      x.engine_stop_speech(h);
      x.engine_set_body(h, t.body.female, t.body.child);
      const values = new Float64Array(x.memory.buffer, x.engine_values(h), 32).fill(NaN);
      for (const [key, val] of Object.entries(t.source)) {
        const idx = SOURCE_KEYS.indexOf(key);
        if (idx >= 0 && val !== undefined) {
          values[idx] = typeof val === "boolean" ? (val ? 1 : 0) : val;
        }
      }
      x.engine_set_source(h);

      const plan = planSong(
        [
          {
            midi: t.midi,
            beats: 4,
            syl: {
              text: "la",
              onset: [{ ipa: "l" }],
              nucleus: { ipa: "ɑ" },
              coda: [],
              wordEnd: true,
              phraseEnd: true,
            },
          },
        ],
        { body: t.body, bpm: 120, t0: 0, vibrato: 0 },
      );
      const written = writeGestures(x.memory.buffer, x.engine_records(h), plan.gestures, 4000);
      x.engine_schedule(h, written, 0.03, 1);

      const samples: number[] = [];
      for (let q = 0; q < 360; q += 1) {
        x.engine_render(h, 128);
        if (q >= 90 && q <= 300 && q % 10 === 0) {
          const hdr = new Float64Array(x.memory.buffer, x.engine_telemetry(h), 16);
          if (hdr[4] > 0.25 && hdr[3] > 20) samples.push(hdr[3]);
        }
      }
      const avgHz = samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length);
      const errCents = centsDiff(avgHz, midiToHz(t.midi));
      if (!Number.isFinite(errCents) || Math.abs(errCents) > 15) {
        outOfTune.push(`${t.label}: ${errCents.toFixed(1)}c (samples=${samples.length})`);
      }
    }

    expect(outOfTune).toEqual([]);
  });
});
