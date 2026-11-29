import { vowelSensitiveSlots } from "./engine-vowels/evaluation/x2/vowel-compatibility.js";
import assert from "node:assert/strict";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { createGenerator } from "./engine-vowels/src/index.js";
import { withExperimentalRootStress } from "./engine-vowels/src/core/experimental-root-stress.js";
import { resolveStressRules } from "./engine-vowels/src/config/language.js";
import type { Word, WordGenerationOptions } from "./engine-vowels/src/types.js";
import { profiles, targets } from "./engine-vowels/evaluation/x2/config.js";
import { jointStrategies } from "./engine-vowels/evaluation/x2/joint-strategies.js";
import { endingShape } from "./engine-vowels/evaluation/x2/joint-reference.js";
import { add } from "./engine-vowels/evaluation/x2/rime-audit.js";

const [, , path] = process.argv;
assert(path);
const directory = resolve(path);
const engine = new URL("./engine-vowels/", import.meta.url).pathname;
const fitPath = new URL("./vowel-fit.json", import.meta.url).pathname;
process.chdir(engine);
process.env.X2_RHYTHM_VARIANT = "stable-topup";
process.env.X2_RHYTHM_FIT = "evaluation/x2/fits/stable-topup.json";
const variants = await jointStrategies(fitPath);
const config = targets.production;
const { stressedNucleusBan, secondaryStressBan } = resolveStressRules(config.pronunciation.stress).nucleus;
const stages = ["rawRootSelection", "generateSyllables", "repairHAfterBackVowel",
  "repairStressedNuclei", "repairNucleusWordPositions", "alternateUnstressedRootNuclei",
  "assembleMorphology", "repairFinalStressedNuclei", "generateWrittenForm", "generatePronunciation"];

type PairRow = {r: string; i: number | null; w: number; p: string; text: string; ipa: string};
function reproduce(generator: ReturnType<typeof createGenerator>, options: WordGenerationOptions, key: string, row: PairRow) {
  const draws = [key.slice(0,8), key.slice(8)].map(v => Number.parseInt(v,16)/2**32);
  const result = generator.generateWord({ ...options, trace: true, rand: () => {
    const roll = draws.shift();
    assert(roll !== undefined);
    return roll;
  } });
  assert.equal(result.written.clean, row.text);
  assert.equal(result.pronunciation, row.ipa);
  assert.equal(result.trace?.selection?.selectedAttempt, row.w);
  assert.equal(draws.length, 0);
  return result;
}

function segmentChange(a: Word, b: Word) {
  const snaps = (w: Word) => new Map(w.trace?.stages.map(stage => [stage.name,
    stage.after.map(({onset,nucleus,coda}) => [onset,nucleus,coda])]));
  const [x,y] = [snaps(a),snaps(b)];
  return stages.find(stage => JSON.stringify(x.get(stage)) !== JSON.stringify(y.get(stage))) ?? "none";
}
const result: Record<string, Record<string,number>> = {};
const generation = ["C","M"].map(label => {
  assert(label === "C" || label === "M");
  return createGenerator(withExperimentalRootStress(config, {stress: variants[label]}));
});
for (const name of (await readdir(directory)).filter(n => n.startsWith("production-") && n.endsWith(".pairs.gz")).sort()) {
  const profile = profiles.find(p => name.includes(p.id));
  assert(profile);
  const counts: Record<string,number> = {};
  for (const line of gunzipSync(await readFile(resolve(directory,name))).toString().split("\n")) {
    const [key,,,s,j]: [string, PairRow, PairRow, PairRow, PairRow] = JSON.parse(line);
    if (s.r.length !== 4 || Number.parseInt(key.slice(-4),16) % 4 !== 0) continue;
    const [stable,joint] = [s,j].map((row,i) => reproduce(generation[i],profile.options,key,row));
    const lexicalStressInput = stable.trace?.stages.find(stage => stage.name === "applyStress")?.before;
    assert(lexicalStressInput && lexicalStressInput.length === 4);
    const legalPrimary = lexicalStressInput.map(slot => !stressedNucleusBan?.includes(slot.nucleus[0]));
    const legalSecondary = lexicalStressInput.map(slot => !slot.nucleus.some(v => secondaryStressBan?.includes(v)));
    const shape = endingShape(lexicalStressInput.map(slot => ({codaLength:slot.coda.length})));
    add(counts, `mask/${shape}/${legalPrimary.map(Number).join("")}/${legalSecondary.map(Number).join("")}`);
    add(counts, "n");
    const base = stable.trace?.stages.find(stage => stage.name === "applyStress")?.after;
    assert(base);
    const unchanged = base.map(s => s.stress === "ˈ" ? "1" : s.stress === "ˌ" ? "2" : "0");
    const typed = new Map(config.phonemes.map(phone => [phone.sound,phone]));
    const phonemes = (tokens: string[]) => tokens.map(token => {
      const phone = typed.get(token);
      assert(phone, token);
      return phone;
    });
    const critical = vowelSensitiveSlots(lexicalStressInput.map(slot => ({
      onset: phonemes(slot.onset), nucleus: phonemes(slot.nucleus), coda: phonemes(slot.coda)
    })), {prefix: !!stable.trace?.morphology?.prefix, suffix: !!stable.trace?.morphology?.suffix});
    add(counts, `compat/${shape}/${legalPrimary.map(Number).join("")}/${legalSecondary.map(Number).join("")}/${critical.map(Number).join("")}/${unchanged.join("")}`);
    for (const [label,row,word] of [["M",j,joint]] as const) {
      if (row.i === null || s.i === null) continue;
      const changes = [...row.r].filter((mark,i) => critical[i] && (mark !== "0") !== (unchanged[i] !== "0")).length;
      add(counts, `compatChange/${label}/${changes}/n`);
      add(counts, `compatChange/${label}/${changes}/delta`, row.i-s.i);
      const reason = row.w === s.w ? segmentChange(stable,word) : "winner-switch";
      add(counts, `impact/${label}/${reason}/n`);
      add(counts, `impact/${label}/${reason}/delta`, row.i-s.i);
      if (row.r === "2010" && s.r !== "2010") {
        const legal = legalPrimary[2] && legalSecondary[0];
        add(counts, `new2010/${label}/${reason}/${legal}/n`);
        add(counts, `new2010/${label}/${reason}/${legal}/delta`, row.i-s.i);
      }
    }
  }
  result[name]=counts;
  console.log("diagnosed",name,counts.n);
}
await writeFile(resolve(directory,"vowel-compatibility.json"),JSON.stringify(result,null,2)+"\n");
