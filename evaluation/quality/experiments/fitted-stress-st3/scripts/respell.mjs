// Dictionary-style respelling: one fixed spelling per sound, primary stress in capitals.
// Short vowels that end a syllable borrow the next consonant letter ("NAG-ging"), as Wikipedia's key does.
const MULTI = ["tʃ", "dʒ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "oʊ", "i:", "iː", "u:", "uː", "ɑ:", "ɑː", "ɔ:", "ɔː", "ɜ:", "ɜː"];
const CONS = { b: "b", d: "d", f: "f", g: "g", h: "h", j: "y", k: "k", l: "l", m: "m", n: "n", ŋ: "ng", p: "p", r: "r", s: "s", t: "t", v: "v", w: "w", z: "z", ʃ: "sh", ʒ: "zh", θ: "th", ð: "dh", tʃ: "ch", dʒ: "j" };
// [closed syllable, open syllable]
const VOWEL = {
  æ: ["a", "a"], ɛ: ["e", "eh"], ɪ: ["i", "ih"], ʌ: ["u", "uh"], ʊ: ["uu", "uu"], ɑ: ["o", "ah"], "ɑ:": ["ah", "ah"], "ɑː": ["ah", "ah"],
  ə: ["u", "uh"], ɚ: ["ur", "ur"], "ɜ:": ["ur", "ur"], "ɜː": ["ur", "ur"], ɔ: ["aw", "aw"], "ɔ:": ["aw", "aw"], "ɔː": ["aw", "aw"],
  i: ["ee", "ee"], "i:": ["ee", "ee"], "iː": ["ee", "ee"], u: ["oo", "oo"], "u:": ["oo", "oo"], "uː": ["oo", "oo"],
  eɪ: ["ay", "ay"], aɪ: ["igh", "igh"], aʊ: ["ow", "ow"], ɔɪ: ["oy", "oy"], əʊ: ["oh", "oh"], oʊ: ["oh", "oh"],
};
const BEFORE_R = { ɛ: "air", eɪ: "air", ɪ: "eer", i: "eer", "i:": "eer", ʊ: "oor", u: "oor", "u:": "oor", ɑ: "ar", "ɑ:": "ar", ɔ: "or", "ɔ:": "or", əʊ: "or", oʊ: "or", aɪ: "ire", aʊ: "our", ə: "er", ʌ: "ur" };
const SHORT = new Set(["æ", "ɛ", "ɪ", "ʌ", "ʊ", "ɑ"]);

function tokens(s) {
  const out = [];
  for (let i = 0; i < s.length;) {
    const m = MULTI.find(t => s.startsWith(t, i));
    if (m) { out.push(m); i += m.length; continue; }
    const c = s[i++];
    if (c === "ʰ" || c === "ː" || c === ":") continue;
    out.push(c);
  }
  return out;
}

export function syllables(ipa) {
  const sylls = [];
  let cur = { stress: 0, segs: [] };
  for (const t of tokens(ipa)) {
    if (t === "ˈ" || t === "ˌ" || t === ".") {
      if (cur.segs.length) sylls.push(cur);
      cur = { stress: t === "ˈ" ? 1 : t === "ˌ" ? 2 : 0, segs: [] };
    } else cur.segs.push(t);
  }
  if (cur.segs.length) sylls.push(cur);
  return sylls;
}

export function respell(ipa) {
  const sylls = syllables(ipa).map(s => ({ ...s, segs: [...s.segs], lead: "" }));
  const unknown = [];
  // A short vowel can't end a syllable in English spelling: take the next consonant.
  // Move it when the next syllable is unstressed ("KOT-urz"), copy it when that syllable is stressed ("AT-tayt"),
  // and leave an unstressed open vowel alone before a stress ("gih-ZURMZ").
  sylls.forEach((syl, si) => {
    const v = syl.segs.findIndex(t => t in VOWEL);
    const next = sylls[si + 1];
    if (!next || v !== syl.segs.length - 1 || !SHORT.has(syl.segs[v]) || !(next.segs[0] in CONS)) return;
    if (syl.stress === 0 && next.stress !== 0) return;
    syl.segs.push(next.segs[0]);
    if (next.stress === 0 && next.segs.length > 1) next.segs.shift();
  });
  const parts = sylls.map(syl => {
    const v = syl.segs.findIndex(t => t in VOWEL);
    let text = "";
    for (let k = 0; k < syl.segs.length; k++) {
      const t = syl.segs[k];
      if (k === v) {
        const coda = syl.segs.slice(v + 1);
        if (coda[0] === "r" && BEFORE_R[t]) { text += BEFORE_R[t]; k++; continue; }
        text += v === 0 && t === "aɪ" ? "eye" : VOWEL[t][coda.length > 0 ? 0 : 1];
      } else if (t in CONS) text += CONS[t];
      else if (t in VOWEL) text += VOWEL[t][0];
      else { text += t; unknown.push(t); }
    }
    return { text, stress: syl.stress };
  });
  return { parts, unknown, plain: parts.map(p => (p.stress === 1 ? p.text.toUpperCase() : p.text)).join("-") };
}
