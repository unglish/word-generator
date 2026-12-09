// Print A and F for the last /k/ after a given history.   bun probe-end.ts "a-key" "b-key"
import { fullCounts } from "./common.ts";
import { EDGE, explain } from "./model.ts";
const c = fullCounts();
const [a, b] = process.argv.slice(2);
for (const w of ["c k", "k k", "ck k", "que k", "ke k"]) {
  const A = explain(c, a, b, w), F = explain(c, b, w, EDGE);
  const f = (t: any[]) => t.map((l) => `${l.level}${l.key ? `[${l.key.replace("\t", "·")}]` : ""} ${l.seen ? `${l.c}/${l.types}/${l.total}` : "unseen"} → ${l.value.toPrecision(2)}`).join("; ");
  console.log(`${w}: A=${A.at(-1)!.value.toPrecision(2)} F=${F.at(-1)!.value.toPrecision(2)} A·F=${(A.at(-1)!.value * F.at(-1)!.value).toPrecision(2)}\n  A: ${f(A)}\n  F: ${f(F)}`);
}
