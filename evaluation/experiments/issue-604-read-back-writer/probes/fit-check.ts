const R = process.env.REPO!;
const { fitReadBackPairs, keyStress } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const st = (spelling: string, pairs: any[]) => ({ spelling, fold: 0, pairs: pairs.map(([letters, sound, slot, stress]: any) => ({ letters, sounds: [{ sound, token: "", syllable: 0, slot, stress, edge: "only" }] })) });
const roots = [st("doctor", [["d", "d", "onset", "primary"], ["o", "ɑ", "nucleus", "primary"], ["c", "k", "coda", "primary"], ["t", "t", "onset", "unstressed"], ["or", "ɚ", "nucleus", "unstressed"]]), st("word", [["w", "w", "onset", "primary"], ["or", "ɚ", "nucleus", "primary"], ["d", "d", "coda", "primary"]])];
console.log(JSON.stringify(keyStress(roots).map((r: any) => r.pairs.map((p: any) => p.sounds[0].sound))), JSON.stringify(fitReadBackPairs(roots).pairs.pairs));
