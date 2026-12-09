import { englishConfig, fallback, rootOf, soundsOf } from "./common.ts";
console.log(englishConfig.phonemes.map((p: any) => p.sound).join(" "));
console.log(JSON.stringify(fallback));
let n = 0, withE = 0; for (let s = 0; s < 2000; s++) { const r = soundsOf(rootOf(s)); n++; if (r.some((x) => x.sound === "ɜ")) withE++; }
console.log({ n, withE });
