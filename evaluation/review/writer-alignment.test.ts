import { describe, expect, it } from "vitest";
import { formatAlignmentReport } from "../corpus/align-report.js";
import { alignRoots, formatAlignedCorpus, spelledSounds, type AlignedRoot } from "../corpus/aligned-corpus.js";
import { foldOf } from "../corpus/folds.js";
import { soundKey } from "../corpus/roots.js";
import { swapMayStart } from "../corpus/writer-alignment.js";
import { corpusRoots } from "./corpus-fixtures.js";

// Plain one-letter spellings are common and each doubled consonant follows several vowels,
// so the data says the extra letter belongs to the consonant. `al` spells /ɔ/ in talk, but `a` and
// `l` are two groups in pal, gal, salt and halt, and `ll` and `tt` are one group in bell and mitt.
const FIXTURE: Record<string, string> = {
  it: "IH1 T", sit: "S IH1 T", bit: "B IH1 T", fit: "F IH1 T", tin: "T IH1 N", bin: "B IH1 N", kin: "K IH1 N", kit: "K IH1 T",
  sat: "S AE1 T", bat: "B AE1 T", fat: "F AE1 T", cat: "K AE1 T", tab: "T AE1 B", cab: "K AE1 B", can: "K AE1 N",
  bet: "B EH1 T", set: "S EH1 T", ten: "T EH1 N", net: "N EH1 T", let: "L EH1 T",
  not: "N AA1 T", cot: "K AA1 T", dot: "D AA1 T", lot: "L AA1 T", top: "T AA1 P", on: "AA1 N", bob: "B AA1 B",
  tick: "T IH1 K", kick: "K IH1 K", sick: "S IH1 K", tack: "T AE1 K", back: "B AE1 K", sock: "S AA1 K", deck: "D EH1 K",
  tell: "T EH1 L", bell: "B EH1 L", fill: "F IH1 L", till: "T IH1 L", doll: "D AA1 L",
  box: "B AA1 K S", fox: "F AA1 K S", ox: "AA1 K S", taxi: "T AE1 K S IY0",
  taken: "T EY1 K AH0 N", token: "T OW1 K AH0 N", kitten: "K IH1 T AH0 N", cotton: "K AA1 T AH0 N", bottom: "B AA1 T AH0 M",
  bottle: "B AA1 T AH0 L", little: "L IH1 T AH0 L", battle: "B AE1 T AH0 L", settle: "S EH1 T AH0 L",
  pal: "P AE1 L", gal: "G AE1 L", salt: "S AO1 L T", halt: "HH AO1 L T", mitt: "M IH1 T",
  all: "AO1 L", ball: "B AO1 L", call: "K AO1 L", tall: "T AO1 L", talk: "T AO1 K",
  x: "EH1 K S",
};
const roots = corpusRoots(FIXTURE);
const inputs = roots.map(spelledSounds);
const alignment = alignRoots(roots);
const { aligner, aligned, unaligned } = alignment;
const recordOf = (spelling: string) => aligned.find(root => root.spelling === spelling)!;
const short = (root: AlignedRoot) => root.pairs.map(pair => `${pair.letters}=${soundKey(pair.sounds)}`).join(" ");

describe("writer alignment", () => {
  it("attaches silent letters to a group, lets one letter spell two sounds and reads -le as /ə l/", () => {
    expect(short(recordOf("tack"))).toBe("t=t a=æ ck=k");
    expect(short(recordOf("box"))).toBe("b=b o=ɑ x=k s");
    expect(short(recordOf("bottle"))).toBe("b=b o=ɑ tt=t le=ə l");
    expect(short(recordOf("little"))).toBe("l=l i=ɪ tt=t le=ə l");
    expect(short(recordOf("taken"))).toBe("t=t a=eɪ k=k e=ə n=n");
    expect(short(recordOf("bell"))).toBe("b=b e=ɛ ll=l");
  });

  it("keeps a doubled consonant in one group where other roots split it from the vowel before", () => {
    expect(short(recordOf("talk"))).toBe("t=t al=ɔ k=k");
    expect(short(recordOf("all"))).toBe("a=ɔ ll=l");
    expect(short(recordOf("ball"))).toBe("b=b a=ɔ ll=l");
    expect(short(recordOf("call"))).toBe("c=k a=ɔ ll=l");
    expect(short(recordOf("cotton"))).toBe("c=k o=ɑ tt=t o=ə n=n");
    expect(aligner.letterBoundary("ll")).toBeLessThan(0.01);
  });

  it("learns which adjacent sounds one letter spells together", () => {
    // /k s/ is `x` in box, fox, ox and taxi; /ɑ t/ never shares a letter, so `o` and `t` stay apart.
    expect(aligner.sharedLetter("k s")).toBeGreaterThan(0.99);
    expect(aligner.sharedLetter("ɑ t")).toBeLessThan(1e-6);
  });

  it("covers every letter and every sound, in order, each sound with its own place in the root", () => {
    for (const root of aligned) {
      const input = inputs.find(row => row.letters === root.spelling)!;
      expect(root.pairs.map(pair => pair.letters).join("")).toBe(root.spelling);
      expect(root.pairs.flatMap(pair => pair.sounds)).toEqual(input.sounds);
      expect(root.pairs.every(pair => pair.letters.length > 0 && pair.sounds.length > 0)).toBe(true);
    }
  });

  it("lists a root it cannot align", () => {
    // One letter for three sounds is beyond the limits.
    expect(unaligned).toEqual(["x"]);
    expect(aligned).toHaveLength(inputs.length - 1);
  });

  it("gives byte-identical output on a second fit", () => {
    const again = alignRoots(roots);
    expect(again.aligner.trace).toEqual(aligner.trace);
    expect(formatAlignedCorpus(again.aligned)).toBe(formatAlignedCorpus(aligned));
  });

  it("records what a fit can condition on", () => {
    const bottle = recordOf("bottle");
    expect(bottle.fold).toBe(foldOf("bottle"));
    expect(bottle.pairs.at(-1)).toEqual({
      letters: "le",
      sounds: [
        { sound: "ə", token: "AH0", syllable: 1, slot: "nucleus", stress: "unstressed", edge: "final" },
        { sound: "l", token: "L", syllable: 1, slot: "coda", stress: "unstressed", edge: "final" },
      ],
    });
    expect(bottle.pairs[0].sounds).toEqual([{ sound: "b", token: "B", syllable: 0, slot: "onset", stress: "primary", edge: "initial" }]);
  });

  it("records each sound's own syllable when a pair's sounds sit in two syllables", () => {
    expect(short(recordOf("taxi"))).toBe("t=t a=æ x=k s i=i:");
    expect(recordOf("taxi").pairs[2]).toEqual({
      letters: "x",
      sounds: [
        { sound: "k", token: "K", syllable: 0, slot: "coda", stress: "primary", edge: "initial" },
        { sound: "s", token: "S", syllable: 1, slot: "onset", stress: "unstressed", edge: "final" },
      ],
    });
    expect(recordOf("box").pairs[2].sounds.map(({ syllable, edge }) => [syllable, edge])).toEqual([[0, "only"], [0, "only"]]);
  });
});

it("allows a swap only from an unstressed nucleus into a coda of its syllable", () => {
  const { sounds } = inputs.find(input => input.letters === "bottle")!;
  expect(soundKey(sounds)).toBe("b ɑ t ə l");
  expect([0, 1, 2, 3, 4].map(j => swapMayStart(sounds, j))).toEqual([false, false, false, true, false]);
});

it("cannot spell a sound with letters the fit never saw for it", () => {
  const [that, tax] = corpusRoots({ that: "DH AE1 T", tax: "T AE1 K S" }).map(spelledSounds);
  expect(aligner.align(that)).toBeNull();
  expect(aligner.align(tax)?.map(({ letters }) => letters)).toEqual(["t", "a", "x"]);
});

it("reports coverage and the checks", () => {
  const report = formatAlignmentReport(alignment, ["- preamble"]);
  expect(report.match(/^### .+$/gm)).toEqual([
    "### The 30 most frequent letter groups for 10 sounds",
    "### Every 500th aligned root",
    "### The 30 rarest pairs that occur at least twice",
    "### Pairs that cover two sounds",
  ]);
  expect(report).toContain(`${aligned.length} of ${roots.length} roots aligned. 1 did not: \`x\`.`);
  expect(report).toContain("| `le`=/ə l/ | swap | 4 | 4 | bottle, little, battle |");
  expect(report).toContain("/k s/ 1.000, /g z/ –");
  expect(report).toContain("0. `it`: i=ɪ · t=t");
});
