const REPO = process.argv[2];
const { generateWord } = await import(`${REPO}/src/index.ts`);
const show = (syls: any[]) => syls.map((s: any) => `${s.stress ?? ""}${s.onset.map((p: any) => p.sound).join("")}|${s.nucleus.map((p: any) => p.sound).join("")}|${s.coda.map((p: any) => p.sound).join("")}`).join(" . ");
for (const seed of process.argv.slice(3).map(Number)) {
  const w = generateWord({ seed, trace: true });
  const t = w.trace;
  console.log(`\n== ${seed} ${w.written.clean} /${w.pronunciation}/  trace keys: ${Object.keys(t).join(",")}`);
  console.log("repairs:", JSON.stringify(t.repairs)?.slice(0, 600));
  console.log("structural:", JSON.stringify(t.structural)?.slice(0, 700));
  const stages = t.stages ?? [];
  let last = "";
  for (const st of stages) {
    const line = st.after?.syllables ? show(st.after.syllables) : st.syllables ? show(st.syllables) : JSON.stringify(Object.keys(st));
    if (line !== last) console.log(`  ${String(st.name ?? st.stage).padEnd(34)} ${line}`);
    last = line;
  }
  if (stages[0]) console.log("  stage keys:", Object.keys(stages[0]).join(","));
}
