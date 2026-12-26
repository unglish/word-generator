import { describe, expect, it } from "vitest";
import {
  AUTOPLAY_UNLOCK_PROMPT,
  buildDecreeCacheKey,
  buildSkipCountInSchedule,
  canShowSkipPrelude,
  formatIdleCarolStatus,
  parseSeedInput,
} from "./playback.ts";

describe("Yuletide playback pure helpers", () => {
  it("exports the autoplay unlock prompt constant", () => {
    expect(AUTOPLAY_UNLOCK_PROMPT).toBe("Select anywhere on stage to start with sound.");
  });

  describe("buildDecreeCacheKey", () => {
    it("differs when only carol changes (deck vs jingle) and across seed, voice, and morph", () => {
      const base = {
        seed: 2512,
        carol: "deck",
        voice: "baritone",
        morph: true,
      };
      const baseKey = buildDecreeCacheKey(base);
      expect(baseKey).toBe("decree:2512:deck:baritone:1");

      const otherCarol = buildDecreeCacheKey({ ...base, carol: "jingle" });
      expect(otherCarol).not.toBe(baseKey);
      expect(otherCarol).toBe("decree:2512:jingle:baritone:1");

      expect(buildDecreeCacheKey({ ...base, seed: 2513 })).not.toBe(baseKey);
      expect(buildDecreeCacheKey({ ...base, voice: "alto" })).not.toBe(baseKey);
      expect(buildDecreeCacheKey({ ...base, morph: false })).not.toBe(baseKey);
      expect(buildDecreeCacheKey({ ...base, morph: false })).toBe("decree:2512:deck:baritone:0");
    });
  });

  describe("formatIdleCarolStatus", () => {
    it("formats hymn number and title for a carol and returns empty string for nullish input", () => {
      expect(formatIdleCarolStatus({ hymnNo: "No. 1", title: "Deck the Halls" })).toBe(
        "No. 1 · Deck the Halls",
      );
      expect(formatIdleCarolStatus(null)).toBe("");
      expect(formatIdleCarolStatus(undefined)).toBe("");
    });
  });

  describe("parseSeedInput", () => {
    const min = 1;
    const max = 999_999_999;

    it("accepts whole integer strings within bounds and trims/normalizes leading zeros", () => {
      expect(parseSeedInput("1", min, max)).toBe(1);
      expect(parseSeedInput("2512", min, max)).toBe(2512);
      expect(parseSeedInput("02512", min, max)).toBe(2512);
      expect(parseSeedInput(" 02512 ", min, max)).toBe(2512);
      expect(parseSeedInput("999999999", min, max)).toBe(999_999_999);
    });

    it("rejects empty, non-integer, negative, zero, non-numeric, and out-of-range inputs", () => {
      expect(parseSeedInput("", min, max)).toBeNull();
      expect(parseSeedInput("   ", min, max)).toBeNull();
      expect(parseSeedInput("0", min, max)).toBeNull();
      expect(parseSeedInput("-5", min, max)).toBeNull();
      expect(parseSeedInput("1.5", min, max)).toBeNull();
      expect(parseSeedInput("abc", min, max)).toBeNull();
      expect(parseSeedInput("1000000000", min, max)).toBeNull();
    });
  });

  describe("buildSkipCountInSchedule", () => {
    it("computes countInStartAt, beatSec, and carolStartAt for 3/4 and 4/4 time", () => {
      const now = 10;
      const waltz = buildSkipCountInSchedule(now, 120, 3);
      expect(waltz.countInStartAt).toBeCloseTo(10.08, 10);
      expect(waltz.beatSec).toBeCloseTo(0.5, 10);
      expect(waltz.countInBeats).toBe(3);
      expect(waltz.carolStartAt).toBeCloseTo(10.08 + 0.5 * 3, 10);

      const common = buildSkipCountInSchedule(now, 120, 4);
      expect(common.countInStartAt).toBeCloseTo(10.08, 10);
      expect(common.beatSec).toBeCloseTo(0.5, 10);
      expect(common.countInBeats).toBe(4);
      expect(common.carolStartAt).toBeCloseTo(10.08 + 0.5 * 4, 10);
    });
  });

  describe("canShowSkipPrelude", () => {
    it("hides skip-prelude during synthesizing+carol when preludeActive is false and shows when true", () => {
      expect(
        canShowSkipPrelude({
          state: { kind: "synthesizing", mode: "carol" },
          preludeActive: false,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 5,
          countInStartAt: null,
        }),
      ).toBe(false);

      expect(
        canShowSkipPrelude({
          state: { kind: "synthesizing", mode: "carol" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 5,
          countInStartAt: null,
        }),
      ).toBe(true);
    });

    it("hides skip-prelude when preludeSkipped or autoplayPending is true", () => {
      expect(
        canShowSkipPrelude({
          state: { kind: "synthesizing", mode: "carol" },
          preludeActive: true,
          preludeSkipped: true,
          autoplayPending: false,
          nowSec: 5,
          countInStartAt: null,
        }),
      ).toBe(false);

      expect(
        canShowSkipPrelude({
          state: { kind: "synthesizing", mode: "carol" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: true,
          nowSec: 5,
          countInStartAt: null,
        }),
      ).toBe(false);
    });

    it("checks nowSec < countInStartAt during singing+carol and hides otherwise", () => {
      expect(
        canShowSkipPrelude({
          state: { kind: "singing", durationSec: 30, mode: "carol" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 9.9,
          countInStartAt: 10,
        }),
      ).toBe(true);

      expect(
        canShowSkipPrelude({
          state: { kind: "singing", durationSec: 30, mode: "carol" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 10,
          countInStartAt: 10,
        }),
      ).toBe(false);

      expect(
        canShowSkipPrelude({
          state: { kind: "singing", durationSec: 30, mode: "carol" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 5,
          countInStartAt: null,
        }),
      ).toBe(false);

      expect(
        canShowSkipPrelude({
          state: { kind: "synthesizing", mode: "decree" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 5,
          countInStartAt: 10,
        }),
      ).toBe(false);

      expect(
        canShowSkipPrelude({
          state: { kind: "ready" },
          preludeActive: true,
          preludeSkipped: false,
          autoplayPending: false,
          nowSec: 5,
          countInStartAt: 10,
        }),
      ).toBe(false);
    });
  });
});
