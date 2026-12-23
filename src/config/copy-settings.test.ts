import { describe, expect, it } from "vitest";
import { copySettings } from "./copy-settings.js";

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
