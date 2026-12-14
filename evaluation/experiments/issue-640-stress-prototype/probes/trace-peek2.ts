const REPO = process.argv[2];
const { generateWord } = await import(`${REPO}/src/index.ts`);
const show = (syls: any[]) => syls.map((s: any) => `${s.stress ?? ""}${s.onset.map((p: any) => p.sound ?? p).join("")}|${s.nucleus.map((p: any) => p.sound ?? p).join("")}|${s.coda.map((p: any) => p.sound ?? p).join("")}`).join(" . ");
for (const seed of process.argv.slice(3).map(Number)) {
  const w = generateWord({ seed, trace: true });
  const t = w.trace;
  console.log(`\n== ${seed} ${w.written.clean} /${w.pronunciation}/ attempts=${t.attempts?.length ?? "?"} selection=${JSON.stringify(t.selection)?.slice(0, 160)}`);
  console.log("  plans:", JSON.stringify(t.syllablePlans)?.slice(0, 300));
  let last = "";
  for (const st of t.stages ?? []) {
    const after = st.after;
    const syls = Array.isArray(after) ? after : after?.syllables;
    const line = syls ? show(syls) : JSON.stringify(after)?.slice(0, 120);
    if (line !== last) console.log(`  ${String(st.name).padEnd(34)} ${line}`);
    last = line;
  }
  console.log("  repairs:", (t.repairs ?? []).map((r: any) => `${r.rule}:${r.before}>${r.after}`).join(", "), "| structural:", (t.structural ?? []).filter((e: any) => e.event !== "aspirationDecision").map((e: any) => e.event + (e.inserted ? `(${e.inserted})` : e.dropped ? `(-${e.dropped})` : "")).join(", "));
}
