import { readFileSync } from "node:fs";
import { createGenerator, englishConfig } from "../../../src/index.js";
import "../../../src/core/engines/sound-first.js";
const R = new URL("../../..", import.meta.url).pathname;
const all = readFileSync(R + "data/cmu/ordinary/spellings.txt", "utf8").split("\n").map((l) => l.trim().split(/\s+/)[0]).filter((w) => /^[a-z]+$/.test(w));
const tri = (w: string) => { const s = "^" + w + "$"; const o: string[] = []; for (let i = 0; i + 3 <= s.length; i++) o.push(s.slice(i, i + 3)); return o; };
// 10-fold: held-out dictionary words scored against the other nine folds
const fold = (w: string) => { let h = 0; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 10; };
const counts = Array.from({ length: 10 }, () => new Map<string, number>());
const total = new Map<string, number>();
for (const w of all) for (const t of tri(w)) { counts[fold(w)].set(t, (counts[fold(w)].get(t) ?? 0) + 1); total.set(t, (total.get(t) ?? 0) + 1); }
const rare = (w: string, excl: number | null, k: number) => tri(w).some((t) => ((total.get(t) ?? 0) - (excl === null ? 0 : counts[excl].get(t) ?? 0)) < k);
const bucket = (n: number) => (n <= 4 ? "≤4" : n <= 7 ? "5–7" : n <= 10 ? "8–10" : "11+");
const report = (name: string, words: string[], heldOut: boolean) => {
  const b: Record<string, [number, number, number]> = {};
  for (const w of words) { const k = bucket(w.length); b[k] ??= [0, 0, 0]; b[k][0]++; if (rare(w, heldOut ? fold(w) : null, 1)) b[k][1]++; if (rare(w, heldOut ? fold(w) : null, 3)) b[k][2]++; }
  const tot = Object.values(b).reduce((a, x) => [a[0] + x[0], a[1] + x[1], a[2] + x[2]], [0, 0, 0]);
  console.log(name.padEnd(22), "unseen-trigram words:", (100 * tot[1] / tot[0]).toFixed(1) + "%", "| <3-word trigram:", (100 * tot[2] / tot[0]).toFixed(1) + "%", "| by letters:", ["≤4", "5–7", "8–10", "11+"].map((k) => b[k] ? `${k}: ${(100 * b[k][1] / b[k][0]).toFixed(1)}% (n=${b[k][0]})` : "").join("  "));
};
report("dictionary (held out)", all, true);
for (const [name, cfg] of [["joint-rime-onset", englishConfig], ["sound-first", { ...englishConfig, rootEngine: "sound-first" }]] as const) {
  const g = createGenerator(cfg as any); const ws: string[] = [];
  for (let s = 9000000; s < 9020000; s++) ws.push((g.generateWord({ seed: s }) as any).written.clean.toLowerCase());
  report(name, ws, false);
  report(name + " bare", ws.filter((_, i) => true).filter((w, i) => false), false);
}
