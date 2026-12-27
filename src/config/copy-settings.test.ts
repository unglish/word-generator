import { describe, expect, it } from "vitest";
import { copySettings, freezeSettings, sameSettings } from "./copy-settings.js";

describe("copySettings", () => {
  it("copies nested objects, arrays and maps", () => {
    const source = { list: [[1, 2]], map: new Map([["a", [{ sound: "a" }]]]), none: undefined };
    const copy = copySettings(source);
    expect(copy).toEqual(source);
    source.list[0][1] = 9;
    source.map.get("a")![0].sound = "b";
    expect(copy).toEqual({ list: [[1, 2]], map: new Map([["a", [{ sound: "a" }]]]), none: undefined });
  });

  it("keeps a shared object shared", () => {
    const phoneme = { sound: "a" };
    const copy = copySettings({ list: [phoneme], map: new Map([["a", phoneme]]) });
    expect(copy.map.get("a")).toBe(copy.list[0]);
    expect(copy.list[0]).not.toBe(phoneme);
  });

  it("shares patterns", () => {
    const match = /a$/g;
    expect(copySettings({ match }).match).toBe(match);
  });

  it("shares frozen tables, which nothing can edit", () => {
    const table = { rows: [{ weight: 1 }] };
    freezeSettings(table);
    expect(copySettings({ table }).table).toBe(table);
    expect(() => { table.rows[0].weight = 2; }).toThrow(TypeError);
    expect(() => table.rows.pop()).toThrow(TypeError);
  });

  it("reads inherited settings and getters", () => {
    const source = Object.create({ inherited: 1 }, { computed: { enumerable: true, get: () => 2 } });
    expect(copySettings(source)).toEqual({ inherited: 1, computed: 2 });
  });

  it("copies an object that throws when asked for an unknown setting", () => {
    const strict = new Proxy({ known: [1] }, {
      get(target, key, receiver) {
        if (!Reflect.has(target, key)) throw new Error(`Unknown setting ${String(key)}`);
        return Reflect.get(target, key, receiver);
      },
    });
    expect(copySettings({ strict })).toEqual({ strict: { known: [1] } });
  });
});

describe("sameSettings", () => {
  it("accepts two copies of the same settings", () => {
    const vowel = { sound: "a", weight: Number.NaN };
    const source = { list: [vowel, null], map: new Map([["a", [vowel]]]), match: /a$/i, none: undefined };
    expect(sameSettings(copySettings(source), copySettings(source))).toBe(true);
    expect(sameSettings(new Set(["a", "b"]), new Set(["a", "b"]))).toBe(true);
  });

  const vowel = { sound: "a" };
  it.each([
    ["a value changed deep inside", [{ map: new Map([["a", [{ weight: 1 }]]]) }], [{ map: new Map([["a", [{ weight: 2 }]]]) }]],
    ["a setting that is only there in one, as undefined", { a: 1 }, { a: 1, b: undefined }],
    ["a renamed setting", { a: 1 }, { b: 1 }],
    ["settings in another order", { a: 1, b: 1 }, { b: 1, a: 1 }],
    ["a map in another order", new Map([["a", 1], ["b", 1]]), new Map([["b", 1], ["a", 1]])],
    ["a longer list", [1], [1, undefined]],
    ["another set", new Set(["a", "b"]), new Set(["a", "c"])],
    ["a list for a map", [], new Map()],
    ["null for an object", null, {}],
    ["minus zero for zero", 0, -0],
    ["a second pattern that reads the same", /a$/i, /a$/i],
    ["two equal objects for one used twice", [vowel, vowel], [{ ...vowel }, { ...vowel }]],
  ])("refuses %s", (_, a, b) => {
    expect(sameSettings(a, b)).toBe(false);
    expect(sameSettings(b, a)).toBe(false);
  });

  it("compares settings that contain themselves", () => {
    const loop = (weight: number) => {
      const settings: Record<string, unknown> = {};
      settings.self = settings;
      return Object.assign(settings, { weight });
    };
    expect(sameSettings(loop(1), loop(1))).toBe(true);
    expect(sameSettings(loop(1), loop(2))).toBe(false);
  });
});
