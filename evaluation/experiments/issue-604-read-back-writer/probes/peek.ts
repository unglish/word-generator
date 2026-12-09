import { configFor, createGenerator } from "./common.ts";
const g = createGenerator(configFor("fitted-pair-trigram-read-back"));
for (let seed = 604000; seed < 604000 + 25 * 12; seed += 25) {
  const w = g.generateWord({ seed, trace: true, morphology: false });
  const rb = w.trace!.readBack!;
  console.log(w.written.clean, rb.kept, rb.threshold.toExponential(2), rb.candidates.map((c: any) => `${c.written}:${c.score.toExponential(1)}${c.flagged ? "!" : ""}:${c.weakest?.letters}=${c.weakest?.sounds.join(" ")}`).join(" "));
}
