import { describe, expect, it } from "vitest";
import { buildPhrases, hymnMeter, parseMelody, type ScoreLine } from "./carolScore.ts";

const C_MAJOR = { key: { tonic: 0, mode: "major" as const }, beatsPerBar: 4 as const, breath: 0.5 };

describe("parseMelody", () => {
  it("carries a note length and a chord on to the notes after them", () => {
    const notes = parseMelody("[C] C4:1.5 D4:.5 E4 | [G7] D4:2 B3");
    expect(notes.map((note) => [note.midi, note.beats])).toEqual([
      [60, 1.5],
      [62, 0.5],
      [64, 0.5],
      [62, 2],
      [59, 2],
    ]);
    expect(notes[2].chord.pcs).toEqual([0, 4, 7]);
    expect(notes[4].chord.pcs).toEqual([7, 11, 2, 5]);
  });

  it("refuses a note before any chord", () => {
    expect(() => parseMelody("C4:1 [C] E4")).toThrow(/chord/);
  });
});

describe("buildPhrases", () => {
  it("rests to the bar line, less the next line's pickup", () => {
    const [first, second] = buildPhrases(
      [
        [
          { melody: "[C] E4:1 D4 C4", section: "verse" },
          { melody: "[G] B3:.5 D4 | [C] C4:4", section: "verse", pickup: 1 },
        ],
      ],
      C_MAJOR,
    );
    // Three beats sung, then the next line's one-beat pickup completes the bar,
    // so the breath comes out of the last note.
    expect(first.restAfterBeats).toBe(0.5);
    expect(first.notes.at(-1)).toEqual([60, 0.5]);
    expect(second.pickupBeats).toBe(1);
    // A held last note gives up a breath before the end of its bar.
    expect(second.notes.at(-1)).toEqual([60, 3.5]);
    expect(second.restAfterBeats).toBe(0.5);
  });

  it("does not shorten a last note under a beat, which runs on into the next line", () => {
    const [line] = buildPhrases([[{ melody: "[C] C4:1 D4 E4 F4:.5 G4", section: "verse" }]], C_MAJOR);
    expect(line.notes.at(-1)).toEqual([67, 0.5]);
    expect(line.restAfterBeats).toBe(0);
  });

  it("checks named bar lengths, such as a four-beat bar then a three-beat bar", () => {
    const [line] = buildPhrases(
      [[{ melody: "[C] C5:2 D5:1 B4 | C5:3", section: "chorus", bars: [4, 3] }]],
      C_MAJOR,
    );
    expect(line.bars).toEqual([4, 3]);
    expect(line.restAfterBeats).toBe(0.5);
    expect(() =>
      buildPhrases([[{ melody: "[C] C5:4 D5:4", section: "verse", bars: [4, 3] }]], C_MAJOR),
    ).toThrow(/longer than its bars/);
  });

  it("points a repeated section and a line with the same words at the line that first had them", () => {
    const chorus: readonly ScoreLine[] = [
      { melody: "[C] E4:2 E4", section: "chorus", label: "hook" },
      { melody: "[C] E4:2 E4", section: "chorus", sameWordsAs: "hook" },
    ];
    const verse: readonly ScoreLine[] = [{ melody: "[C] C4:4", section: "verse" }];
    const phrases = buildPhrases([verse, chorus, verse, { again: chorus }], C_MAJOR);
    expect(phrases.map((phrase) => phrase.repeatsLine)).toEqual([undefined, undefined, 1, undefined, 1, 1]);
    expect(() => buildPhrases([{ again: chorus }], C_MAJOR)).toThrow(/before it is sung once/);
  });

  it("harmonizes a line from its chords without crossing or clashing voices", () => {
    const [line] = buildPhrases([[{ melody: "[C] E4:1 F4 [G7] D4 B3", section: "verse" }]], C_MAJOR);
    line.notes.forEach(([lead], i) => {
      const upper = line.upper[i][0];
      const bass = line.bass[i][0] - 12;
      expect(bass).toBeLessThanOrEqual(lead);
      expect(upper).toBeGreaterThanOrEqual(lead);
      for (const [low, high] of [[bass, lead], [lead, upper], [bass, upper]]) {
        expect([1, 11]).not.toContain((((high - low) % 12) + 12) % 12);
      }
    });
    // The bass sits on the chord root when the melody allows it.
    expect(line.bass[0][0] % 12).toBe(0);
    expect(line.bass[2][0] % 12).toBe(7);
  });
});

describe("hymnMeter", () => {
  it("counts the notes of each line", () => {
    expect(
      hymnMeter([
        { melody: "[C] C4 D4 E4", section: "verse" },
        { melody: "[C] C4:2 C4", section: "verse" },
      ]),
    ).toBe("3.2");
  });
});
