import { describe, expect, it } from "vitest";
import type { AlignedPair, AlignedRoot, AlignedSound } from "../corpus/writer-alignment-corpus.js";
import { fitWriterTable } from "../corpus/writer-fit.js";

/** `pairs` as `letters=sound`, one pair per space, with `+` joining the two sounds of a pair. */
function root(spelling: string, pairs: string): AlignedRoot {
  return {
    spelling, fold: 0,
    pairs: pairs.split(" ").map((text): AlignedPair => {
      const [letters, sounds] = text.split("=");
      return {
        letters,
        sounds: sounds.split("+").map((sound): AlignedSound =>
          ({ sound, token: "", syllable: 0, slot: "onset", stress: "primary", edge: "only" })),
      };
    }),
  };
}

describe("fitted writer table (#604 W4)", () => {
  const counts = fitWriterTable([
    root("box", "b=b o=ɑ x=k+s"),
    root("socks", "s=s o=ɑ ck=k s=s"),
    root("ox", "o=ɑ x=k+s"),
    root("tax", "t=t a=æ x=k+s"),
    root("kit", "k=k i=ɪ t=t"),
  ]);

  it("counts one-sound letter groups by sound, most frequent first", () => {
    expect(counts.sounds).toEqual({
      b: { b: 1 }, k: { ck: 1, k: 1 }, s: { s: 2 }, t: { t: 2 }, æ: { a: 1 }, ɑ: { o: 3 }, ɪ: { i: 1 },
    });
  });

  it("counts a two-sound sequence as one pair against a one-sound pair and its follower", () => {
    // Three roots spell /k s/ with `x`; `socks` spells /k/ with `ck` and then /s/.
    expect(counts.sequences).toEqual({ "k s": { split: 1, joint: { x: 3 } } });
  });
});
