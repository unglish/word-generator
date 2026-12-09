const { fitPairBigramTable } = await import(`${process.env.REPO}/evaluation/corpus/writer-fit.ts`);
const r = (spelling: string, p: string) => ({ spelling, fold: 0, pairs: p.split(" ").map((t) => { const [letters, s] = t.split("="); return { letters, sounds: s.split("+").map((sound) => ({ sound })) }; }) });
console.log(JSON.stringify(fitPairBigramTable([r("box", "b=b o=ɑ x=k+s"), r("socks", "s=s o=ɑ ck=k s=s"), r("ox", "o=ɑ x=k+s")])));
