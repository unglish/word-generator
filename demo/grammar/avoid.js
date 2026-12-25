import { functionWords } from "./function-words.js";
import { hash } from "./random.js";
import { COUNT, DATA, HASHES } from "./real-words-data.js";
let filter;
/**
 * Whether a spelling is an ordinary English word. A real noun in a verb's place reads as a
 * mistake, so a lexicon turns these away. Never misses a listed word. About 1 invented word
 * in 100 is turned away by accident, which costs nothing but another draw.
 */
export function isRealWord(text) {
    const word = text.toLowerCase();
    if (functionWords.has(word))
        return true;
    filter ??= Uint8Array.from(atob(DATA), c => c.charCodeAt(0));
    const bits = filter.length * 8;
    for (let i = 0; i < HASHES; i++) {
        const bit = hash(`${i}/${word}`) % bits;
        if (!(filter[bit >> 3] & (1 << (bit & 7))))
            return false;
    }
    return true;
}
export const REAL_WORD_COUNT = COUNT;
// Kept short on purpose: stems that would spoil a line wherever they turn up. Broader
// filtering by sound belongs to the word generator (issue #17 there).
const ANYWHERE = /shit|fuck|fuk|cunt|cock|dick|penis|piss|wank|twat|slut|whore|nigg|niga|fagg|dyke|tranny|pussy|puss[ie]|jizz|tits|titt|rape|rapi[sn]|nazi|kike|spic|chink|gook|coon|paki|retard|incest/;
const WHOLE = new Set("ass arse anus bint bints bum bums butt clit crap cum cums fag fags fanny fart gash git gits hoe hoes jap japs knob knobs knobb minge nonce nonces nonse nig nigs poof poofs poo prat prats prick pricks sod sods spaz tard tart tarts tit turd turds wog wogs yid yids mammy".split(" "));
const STARTS = /^(cum|coc|dik|fag|pis|poo|tit|ars|anal|jew|mong)/;
const SOUNDS = ["ʃ ɪ t", "f ʌ k", "k ʌ n t", "n ɪ g", "f æ g", "p ɪ s", "k ʌ m", "t w ɑ t", "d ɪ k", "k ɑ k", "k ɔ k", "s l ʌ t", "w æ ŋ k", "b ɪ tʃ", "p ʊ s i:"];
/** Whether a word looks or sounds rude, in English. A short list, not a guarantee. */
export function isRude(form) {
    const word = form.text.toLowerCase();
    if (ANYWHERE.test(word) || STARTS.test(word) || WHOLE.has(word))
        return true;
    if (!form.sounds)
        return false;
    const sounds = ` ${form.sounds.flatMap(([onset, rime]) => [...onset, ...rime]).join(" ")} `;
    // Sounds count from the start of the word, where they are heard most clearly.
    return SOUNDS.some(s => sounds.startsWith(` ${s} `));
}
