import { describe, expect, it } from "vitest";
import { composeSolemnDedication, dedicationSpeechCacheKey, suggestMessage } from "./dedication.ts";
import {
  DEFAULT_YULE_PARAMS,
  MAX_MESSAGE_LENGTH,
  SCENES,
  parseYuleParams,
  serializeYuleParams,
  shuffleAllYuleParams,
  sanitizeMessage,
  type Lock,
  type YuleParams,
} from "./state.ts";

const draft: YuleParams = {
  ...DEFAULT_YULE_PARAMS,
  scene: "Snow fight",
  message: "Meet me by the tree.\nBring the cat! ♥",
  to: "Morgan",
  from: "Ryan",
  audience: "custom",
  year: "hard",
  wish: "together",
};

describe("broadcast dedications", () => {
  it("keeps old links intact and round trips all five scenes", () => {
    expect(parseYuleParams("?carol=deck")).toEqual(DEFAULT_YULE_PARAMS);
    expect(parseYuleParams("?scene=nope").scene).toBeUndefined();
    for (const scene of SCENES) {
      const params = { ...draft, scene };
      expect(parseYuleParams(serializeYuleParams(params))).toEqual(params);
    }
  });
  it("keeps newlines but strips control characters and avoids incomplete emoji", () => {
    expect(sanitizeMessage("  A\r\nB\0C  ")).toBe("A\nBC");
    const prefix = "w".repeat(MAX_MESSAGE_LENGTH - 1);
    expect(sanitizeMessage(prefix + "🎁")).toBe(prefix);
  });
  it("preserves the letter and changes each unlocked choice for every combination of locks", () => {
    const fields: Lock[] = ["scene", "carol", "hat", "voice", "seed"];
    for (let mask = 0; mask < 32; mask++) {
      const locks = new Set(fields.filter((_, i) => mask & (1 << i)));
      const next = shuffleAllYuleParams(draft, () => 0.65, locks);
      for (const key of fields) expect(next[key] === draft[key]).toBe(locks.has(key));
      expect({ ...next, ...Object.fromEntries(fields.map((key) => [key, draft[key]])) }).toEqual(draft);
    }
  });
  it("uses the personal message verbatim and invalidates speech when only the message changes", () => {
    expect(composeSolemnDedication(draft).body).toBe(draft.message);
    expect(dedicationSpeechCacheKey(draft, "baritone")).not.toBe(
      dedicationSpeechCacheKey({ ...draft, message: "A new note" }, "baritone"),
    );
    expect(suggestMessage({ ...draft, to: "M".repeat(40) }).length).toBeLessThan(MAX_MESSAGE_LENGTH);
  });
});

describe("compact receiving links", () => {
  it("preserves the full mix, without putting the message or names in the query", () => {
    expect(serializeYuleParams(DEFAULT_YULE_PARAMS, true)).toBe("#c=0");
    for (const scene of SCENES) {
      for (const message of [draft.message, "🎄雪が降る！".repeat(20), "a+b&c=#?\nLove, M."]) {
        const card: YuleParams = {
          ...draft,
          scene,
          message,
          seed: 999999999,
          carol: "rudolph",
          voice: "feral",
          hat: "none",
          morph: false,
          backing: false,
          snow: false,
        };
        const link = serializeYuleParams(card, true);
        expect(link.startsWith("#c=")).toBe(true);
        expect(link.length).toBeLessThan(serializeYuleParams(card).length);
        expect(parseYuleParams("?seed=1" + link)).toEqual(card);
      }
    }
  });
  it("never includes an unsent draft in a ready-made greeting", () => {
    const link = serializeYuleParams({ ...draft, preset: true }, true);
    expect(link.length).toBeLessThan(30);
    expect(parseYuleParams(link)).toEqual({ ...draft, message: undefined, preset: true });
  });
  it("reads legacy cards, and ignores invalid encoded data", () => {
    expect(parseYuleParams("?to=Robin#card=1&message=Hi+Robin").message).toBe("Hi Robin");
    expect(parseYuleParams("#c=bad!&u=!")).toEqual(DEFAULT_YULE_PARAMS);
  });
});
