// Tables for attributed odd spots.
import { CAUSES, countBucket, type Spot } from "./attribute.ts";
export interface Row { id: string; sounds: string; spelling: string; spots: Spot[]; min: number; legacyOdd?: boolean; dictOdd?: boolean }
const pct = (a: number, b: number) => b ? (100 * a / b).toFixed(1) + "%" : "–";
const tally = <T extends string>(xs: T[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return m; };
export const primary = (r: Row) => CAUSES.find((c) => r.spots.some((s) => s.cause === c))!;
export function causeTable(rows: Row[], label: string, examples = 10) {
  const odd = rows.filter((r) => r.spots.length); const spots = odd.flatMap((r) => r.spots);
  const ctl = odd.some((r) => r.legacyOdd !== undefined) ? ` Of these, ${odd.filter((r) => r.legacyOdd).length} are odd in the legacy writer's spelling of the same root too.`
    : odd.some((r) => r.dictOdd !== undefined) ? ` Of these, ${odd.filter((r) => r.dictOdd).length} are roots whose own dictionary spelling is odd too.` : "";
  const out = [`### ${label}`, "", `${odd.length} of ${rows.length} roots odd (${pct(odd.length, rows.length)}), ${spots.length} odd spots.${ctl}`, "",
    "| Cause | Spots | Share of spots | Roots (first cause) | Share of odd roots | Roots with any | First-cause roots whose control is odd too |", "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"];
  for (const c of CAUSES) {
    const s = spots.filter((x) => x.cause === c).length, p = odd.filter((r) => primary(r) === c).length, any = odd.filter((r) => r.spots.some((x) => x.cause === c)).length;
    const ctlOdd = odd.filter((r) => primary(r) === c && (r.legacyOdd ?? r.dictOdd)).length;
    out.push(`| ${c} | ${s} | ${pct(s, spots.length)} | ${p} | ${pct(p, odd.length)} | ${any} | ${ctlOdd} (${pct(ctlOdd, p)}) |`);
  }
  const cross = (name: string, f: (s: Spot) => string) => { const t = tally(spots.map(f)); out.push(`- ${name}: ${[...t].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} (${pct(v, spots.length)})`).join(", ")}`); };
  out.push("", "Attributes of all odd spots:", "");
  cross("pairs spanned (root edges count as one)", (s) => s.span === 1 ? "inside one pair" : `${s.span} tokens`);
  cross("level the last pair's draw was seen at", (s) => s.firstPair ? "first pair (one pair back at most)" : s.level === 3 ? "two pairs back" : s.level === 2 ? "one pair back only" : "neither");
  cross("two-pair history of that draw", (s) => s.historySeen ? "seen" : "never seen or none");
  cross("smallest table count among its pairs", (s) => countBucket(s.minCount));
  cross("a two-sound pair among its pairs", (s) => s.twoSound ? "yes" : "no");
  cross("a silent-letter group among its pairs", (s) => s.silent ? "yes" : "no");
  cross("a pair mostly from known-misaligned roots", (s) => s.badPair ? "yes" : "no");
  cross("position", (s) => s.position);
  out.push("", "Backoff spots (the five one-back and two-back causes): smallest pair count, silent letters, position, and for a seen history its count c(h) and types T(h), whose share T/(c+T) goes to backoff:", "");
  const back = spots.filter((s) => s.cause.startsWith("one back") || s.cause.startsWith("two back"));
  const bt = tally(back.map((s) => countBucket(s.minCount))); out.push(`- ${[...bt].map(([k, v]) => `${k}: ${v} (${pct(v, back.length)})`).join(", ")}`);
  const bs = tally(back.map((s) => s.silent ? "silent" : "no silent")); out.push(`- ${[...bs].map(([k, v]) => `${k}: ${v} (${pct(v, back.length)})`).join(", ")}`);
  const bp = tally(back.map((s) => s.position)); out.push(`- ${[...bp].map(([k, v]) => `${k}: ${v} (${pct(v, back.length)})`).join(", ")}`);
  const hs = back.filter((s) => s.historySeen); const ht = tally(hs.map((s) => s.historyTotal <= 2 ? "c(h) ≤ 2" : s.historyTotal <= 5 ? "c(h) 3–5" : s.historyTotal <= 20 ? "c(h) 6–20" : "c(h) > 20"));
  out.push(`- seen histories: ${[...ht].map(([k, v]) => `${k}: ${v}`).join(", ")}; median backoff share T/(c+T) ${(() => { const v = hs.map((s) => s.historyTypes / (s.historyTotal + s.historyTypes)).sort((x, y) => x - y); return v.length ? v[v.length >> 1].toFixed(2) : "–"; })()}`);
  out.push("", `First ${examples} odd roots of each first cause, in seed order:`);
  for (const c of CAUSES) {
    const ex = odd.filter((r) => primary(r) === c).slice(0, examples); if (!ex.length) continue;
    out.push("", `**${c}**`, "", "| Seed | Sounds | Spelling | Odd spot | Pairs (# = root edge) | Last draw seen | History | Pair counts | Drawn p |", "| --- | --- | --- | --- | --- | --- | --- | --- | ---: |");
    for (const r of ex) { const s = r.spots.find((x) => x.cause === c)!;
      out.push(`| ${r.id} | /${r.sounds}/ | ${r.spelling} | \`${s.window}\` (${s.position}) | ${s.tokens.join(" · ")} | ${s.firstPair ? "first pair" : ["", "neither", "one back", "two back"][s.level]} | ${s.historySeen ? `c=${s.historyTotal} T=${s.historyTypes}` : "–"} | min ${s.minCount}${s.badPair ? `, bad ${s.badPair.replace(" ", "=/")}/` : ""}${s.silent ? ", silent" : ""}${s.twoSound ? ", two-sound" : ""} | ${Number.isNaN(s.drawP) ? "end" : s.drawP.toFixed(3)} |`); }
  }
  return out.join("\n");
}
