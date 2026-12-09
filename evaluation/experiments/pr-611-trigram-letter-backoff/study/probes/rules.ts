// The aligner's known errors (docs/cmu-writer-alignment.md#known-errors) as rules on aligned pairs. A root is known
// misaligned when any pair matches. Rules read only the aligned pairs, never a writer's output.
import type { Pair, Root } from "./model.ts";
const VOWELS = new Set("i: ɪ ɛ æ ɑ ɔ ʌ ʊ u eɪ aɪ əʊ aʊ ɔɪ ɚ ə ɜ".split(" "));
export const isVowel = (s: string) => VOWELS.has(s);
const vowelLetter = /[aeiou]/;
/** Each rule: does pair k of the root match it? */
export const RULES: Record<string, (pairs: Pair[], k: number) => boolean> = {
  // `ce`=/ə/ adolescence, `t`=/ə/ castle, `te`=/ə/ fasten, `t`=/eɪ/ ballet, `ci`=/aɪ/ science, `r`=/aɪ ɚ/ choir.
  "vowel from a consonant letter": (ps, k) => {
    // The silent letter of sc, -stle, -sten or -et went to the vowel: the vowel's group starts with c or t. Or the
    // group has no vowel letter at all (`r`=/aɪ ɚ/ choir). Swaps are the swap rule's; syllabic /ə l/ spelled `l` is CMU's reading.
    const p = ps[k]; if (!isVowel(p.sounds[0].sound)) return false;
    if (p.sounds.length === 2 && !isVowel(p.sounds[1].sound)) return false;
    return /^[ct]/.test(p.letters) || !/[aeiouy]/.test(p.letters);
  },
  // `ew`=/w/ farewell, `oi`=/w/ choir, `er`=/r/ cashier.
  "consonant group led by a vowel letter": (ps, k) => {
    const p = ps[k]; if (p.sounds.length !== 1 || isVowel(p.sounds[0].sound)) return false;
    if (/^[uoi]$/.test(p.letters) && /^(w|j)$/.test(p.sounds[0].sound)) return p.letters === "u" && p.sounds[0].sound === "j";
    // The -ically and -fully readings (c·all·y) are the documented reading of a silent vowel, not an error.
    if (p.sounds[0].sound === "l" && /^[auo]l+$/.test(p.letters)) return false;
    return vowelLetter.test(p.letters[0]);
  },
  // `ke·y` key, `ce·i` ceiling, `ne·u` neutral: the doc's count rule.
  "silent-e group takes a digraph's e": (ps, k) => {
    const p = ps[k], q = ps[k + 1]; if (!q || p.sounds.length !== 1 || isVowel(p.sounds[0].sound) || !/[^aeiou]e$/.test(p.letters)) return false;
    return /^[aeiuy]/.test(q.letters) && isVowel(q.sounds[0].sound) && !["ə", "æ", "ʌ"].includes(q.sounds[0].sound);
  },
  // `g`=/g j/ configure, `b`=/b j/ beauty, `c`=/k j/ cue.
  "consonant letter takes /j/": (ps, k) => { const p = ps[k]; return p.sounds.length === 2 && p.sounds[1].sound === "j" && !isVowel(p.sounds[0].sound) && /^[^aeiouy]$/.test(p.letters); },
  // `ti`=/ʃ/ `a`=/i: ə/ dementia.
  "ti or ci takes a sounded i": (ps, k) => { const p = ps[k], q = ps[k + 1]; return !!q && p.sounds.length === 1 && p.sounds[0].sound === "ʃ" && /i$/.test(p.letters) && q.sounds.length === 2 && isVowel(q.sounds[0].sound) && isVowel(q.sounds[1].sound); },
  // `c`=/k/ `qu`=/w/ acquire.
  "c then qu for /w/": (ps, k) => { const p = ps[k], q = ps[k + 1]; return !!q && p.letters === "c" && p.sounds[0].sound === "k" && q.letters === "qu" && q.sounds[0].sound === "w"; },
  // `u`=/g w/ language.
  "u for /g w/": (ps, k) => ps[k].letters === "u" && ps[k].sounds.map((s) => s.sound).join(" ") === "g w",
  // swaps other than /ə/ before l, m or n: `te`=/ə t/ laureate, `le`=/ɛ l/ marveled.
  "swap that should not fire": (ps, k) => { const p = ps[k]; return p.sounds.length === 2 && p.letters.length === 2 && p.letters[1] !== undefined && /e$/.test(p.letters) && !isVowel(p.sounds[1].sound) && isVowel(p.sounds[0].sound) && !(p.sounds[0].sound === "ə" && /^[lmn]$/.test(p.sounds[1].sound)); },
  // `x`=/g/ `h`=/z/ exhibit.
  "x for /g/ or h for /z/": (ps, k) => { const p = ps[k]; return p.sounds.length === 1 && ((p.letters === "x" && p.sounds[0].sound === "g") || (p.letters === "h" && p.sounds[0].sound === "z")); },
};
/** The rules a pair matches, by name. */
export const pairRules = (pairs: Pair[], k: number) => Object.entries(RULES).filter(([, f]) => f(pairs, k)).map(([n]) => n);
export const isKnownMisaligned = (r: Root) => r.pairs.some((_, k) => pairRules(r.pairs, k).length > 0);
