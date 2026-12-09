// The decisive draw for a few roots under the shipped chain and under E (final pairs as their own tokens):
// each candidate's A at every level and its F, from the fitted counts. Sampling is not involved.
//   REPO=… ALIGNED=… bun probe-e.ts > e-traces.md
import { aligned, fitted } from "./common.ts";
import { Counts, EDGE, explain, keyOf, type Root } from "./model.ts";
import { markSounds } from "./variants.ts";
const plain = new Counts(fitted(aligned));
const endTok = (r: Root) => { const flat = r.pairs.flatMap((p) => p.sounds); const n = markSounds(flat, flat.map((x) => x.sound), { end: true }); let at = 0; return r.pairs.map((p) => [p.letters, ...p.sounds.map(() => n[at++])].join(" ")); };
const ended = new Counts(fitted(aligned), endTok);
const endStressTok = (r: Root) => { const flat = r.pairs.flatMap((p) => p.sounds); const n = markSounds(flat, flat.map((x) => x.sound), { endStress: true }); let at = 0; return r.pairs.map((p) => [p.letters, ...p.sounds.map(() => n[at++])].join(" ")); };
const endedStressed = new Counts(fitted(aligned), endStressTok);
const LV: Record<string, string> = { unigram: "uni", "last letter": "L1", "last two letters": "L2", pair: "P", "letter and pair": "LP", "two pairs": "PP" };
const fmt = (t: ReturnType<typeof explain>) => t.map((l) => `${LV[l.level]} ${l.seen ? `${l.c}/${l.types}/${l.total}` : "unseen"} → ${l.value.toPrecision(2)}`).join(" · ");
/** A candidate: its pairs from the decision on, as tokens of the plain chain; the last one ends the root. */
function show(title: string, a: string, b: string, cands: string[][], lastStress = "+") {
  const out = [`### ${title}`, "", `History \`${a.split(" ")[0]}\` · \`${b.split(" ")[0]}\`. Weight = A × F, where F is the chance of the rest after the candidate's first pair.`, ""];
  for (const [label, c, mark] of [["shipped", plain, ""], ["E", ended, "$"], ["ES", endedStressed, lastStress + "$"]] as const) {
    const rows: [string, number, string][] = [];
    for (const toks of cands) {
      const ts = mark ? toks.map((t, i) => i === toks.length - 1 ? t + mark : t) : toks;
      const A = explain(c, a, b, ts[0]);
      let F = 1, prev2 = b, prev1 = ts[0]; const fparts: string[] = [];
      for (const t of [...ts.slice(1), EDGE]) { const e = explain(c, prev2, prev1, t); F *= e.at(-1)!.value; fparts.push(`${t === EDGE ? "end" : t.split(" ")[0]}: ${fmt(e)}`); prev2 = prev1; prev1 = t; }
      rows.push([ts.map((t) => t.split(" ")[0]).join("+"), A.at(-1)!.value * F, `A ${A.at(-1)!.value.toPrecision(2)} (${fmt(A)}); F ${F.toPrecision(2)} (${fparts.join("; ")})`]);
    }
    const tot = rows.reduce((s, r) => s + r[1], 0);
    out.push(`**${label}**`, "", ...rows.map(([n, w, d]) => `- \`${n}\` ${(100 * w / tot).toFixed(1)}%: ${d}`), "");
  }
  console.log(out.join("\n"));
}
console.log("# Decisive draws under the shipped chain, E and ES\n\nLevels as in traces.md: `c/T/n` = count of the pair after the history / distinct followers / total. Shares are among the candidates listed.\n");
show("/ˈθrɪk/ (generated `thric`)", "r r", "i ɪ", [["c k"], ["ck k"], ["k k"]]);
show("/ˈpræ.tɚk/ ending (generated `rhaterc` type)", "t t", "er ɚ", [["c k"], ["k k"], ["que k"]], "-");
show("/ˈbɛl/", "b b", "e ɛ", [["ll l"], ["l l"]]);
show("/ˈbæks/ (generated `backs`)", "b b", "a æ", [["x k s"], ["ck k", "s s"], ["c k", "s s"], ["k k", "s s"]]);
show("/ˈstrɪks/ (generated `strics`)", "r r", "i ɪ", [["x k s"], ["c k", "s s"], ["ck k", "s s"]]);
