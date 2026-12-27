import { describe, expect, it, onTestFinished, vi } from "vitest";
import { collectGarbage, tableMegabytes } from "../test-support/garbage.js";
import { shareBySettings } from "./share-by-settings.js";

describe("shareBySettings", () => {
  it("builds once for equal settings and again for changed ones", () => {
    let builds = 0;
    const share = shareBySettings(({ sounds }: { sounds: string[] }) => ({ sounds, build: ++builds }));
    const first = share({ sounds: ["a", "b"] });
    expect(share({ sounds: ["a", "c"] }).build).toBe(2);
    expect(share({ sounds: ["a", "b"] })).toBe(first);
    expect(builds).toBe(2);
  });

  it("finds a part again for as long as something holds it", async () => {
    const share = shareBySettings((settings: { id: number }) => ({ ...settings }));
    const held = share({ id: 1 });
    await collectGarbage();
    expect(share({ id: 1 })).toBe(held);
  });

  it("holds a few parts at most while a loop builds many, and none afterwards", async () => {
    const share = shareBySettings(({ megabytes }: { megabytes: number }) => new Uint8Array(megabytes * 1e6));
    const before = tableMegabytes();
    for (let i = 0; i < 50; i++) share({ megabytes: 1 + i / 1_000 });
    expect(tableMegabytes() - before).toBeLessThan(6);
    await collectGarbage();
    expect(tableMegabytes() - before).toBeLessThan(1);
    expect(share({ megabytes: 1 })).toBe(share({ megabytes: 1 }));
  });

  it("builds every time where there is no WeakRef", async () => {
    vi.stubGlobal("WeakRef", undefined);
    vi.resetModules();
    onTestFinished(() => {
      vi.unstubAllGlobals();
      vi.resetModules();
    });
    const { shareBySettings: withoutWeakRef } = await import("./share-by-settings.js");
    vi.unstubAllGlobals();
    const share = withoutWeakRef((settings: { id: number }) => ({ ...settings }));
    const first = share({ id: 1 });
    expect(share({ id: 1 })).toEqual(first);
    expect(share({ id: 1 })).not.toBe(first);
  });
});
