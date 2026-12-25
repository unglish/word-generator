import { isRealWord, isRude } from "./avoid.js";
import { hash, seeded } from "./random.js";
import { wordGeneratorSource } from "./source.js";
import { FORMS, WORD_CLASSES } from "./types.js";
/** Endings each class puts on a bare root, and the forms each one makes. */
const INFLECTIONS = {
    noun: { s: ["plural"] },
    verb: { s: ["present"], ed: ["past", "participle"], ing: ["gerund"] },
    adjective: { er: ["comparative"], est: ["superlative"] },
    adverb: {},
};
export const suffixShares = {
    /** A little more marked than real English, so that a class shows without shouting. */
    some: { noun: { er: 8, ment: 3, ness: 3, ity: 3, ist: 1, ism: 1 }, verb: { ize: 3 }, adjective: { al: 12, ive: 6, able: 6, ous: 5, ful: 3, less: 2 }, adverb: { ly: 100 } },
    /** Easiest to read: most adjectives and many nouns announce themselves. */
    many: { noun: { er: 15, ment: 6, ness: 4, ity: 6, ist: 3, ism: 2 }, verb: { ize: 6 }, adjective: { al: 24, ive: 12, able: 12, ous: 12, ful: 8, less: 7 }, adverb: { ly: 100 } },
    /** Hardest to read: position alone tells the class. Adverbs keep -ly. */
    few: { noun: {}, verb: {}, adjective: {}, adverb: { ly: 100 } },
};
/** Suffixes that make mass nouns, like "darkness". */
const MASS = new Set(["ness", "ity", "ism"]);
/** Spellings a bare root must not have, because they announce another class. */
const MISLEADING = {
    noun: /(ing|ed|ly|[^s]s|ize|est|less|ful|ous|able|al|ic|ive)$/,
    verb: /(ing|ed|ly|[^s]s|ness|ment|ity|ism|ist|tion|ous|able|ful|al|ic|ive|er|est|y)$/,
    adjective: /(ing|ed|ly|[^s]s|ness|ment|ity|ism|ist|tion|ize|est|er)$/,
    adverb: /$^/,
};
/** Share of plain two-syllable English words that stress the first syllable, by class. */
const EARLY_STRESS = { noun: 0.84, verb: 0.31, adjective: 0.82, adverb: 1 };
// Fixed rounds, not dice, so that even a small lexicon has short and long words, mass nouns,
// and verbs that go with and without an object. Their lengths (10 and 7) share no factor, so
// every pairing turns up.
const SYLLABLES = [1, 2, 1, 2, 3, 1, 2, 2, 1, 3];
const FRAMES = ["transitive", "intransitive", "transitive", "either", "intransitive", "transitive", "either"];
const isMassTurn = (index) => index % 7 === 6;
/** The first few mass nouns stay bare, since a suffix would make every one of them long. */
const BARE_MASS_NOUNS = 21;
const extend = (form, text, ipa, sounds, newSyllable = false) => {
    const last = form.sounds.length - 1;
    return {
        text,
        ipa: form.ipa + (newSyllable ? "." : "") + ipa,
        stress: form.stress + (newSyllable ? "0" : ""),
        sounds: newSyllable
            ? [...form.sounds, [[], sounds]]
            : form.sounds.map(([onset, rime], i) => [onset, i === last ? [...rime, ...sounds] : rime]),
    };
};
/** Endings on top of a suffix, as in "sneezer" + s. The generator attaches one suffix at a time. */
function endingsAfterSuffix(base, suffix) {
    const { text } = base;
    switch (suffix) {
        case "er":
        case "ism": return { base, plural: extend(base, `${text}s`, "z", ["z"]) };
        case "ment":
        case "ist": return { base, plural: extend(base, `${text}s`, "s", ["s"]) };
        case "ness": return { base, plural: extend(base, `${text}es`, "ɪz", ["ɪ", "z"], true) };
        case "ity": return { base, plural: extend(base, text.replace(/y$/, "ies"), "z", ["z"]) };
        case "ize": {
            const past = extend(base, `${text}d`, "d", ["d"]);
            return { base, present: extend(base, `${text}s`, "ɪz", ["ɪ", "z"], true), past, participle: past, gerund: extend(base, text.replace(/e$/, "ing"), "ɪŋ", ["ɪ", "ŋ"], true) };
        }
        default: return { base };
    }
}
export const DEFAULT_SIZES = { noun: 60, verb: 40, adjective: 40, adverb: 14 };
/** A fixed list of invented words. A few are common and most are rare, as in real text. */
export class Lexicon {
    seed;
    source;
    #entries;
    #byId;
    #byClass;
    constructor(data) {
        this.seed = data.seed;
        this.source = data.source;
        this.#entries = data.entries;
        this.#byId = new Map(data.entries.map(e => [e.id, e]));
        this.#byClass = new Map(WORD_CLASSES.map(c => [c, data.entries.filter(e => e.class === c)]));
    }
    entries(wordClass) {
        return wordClass ? this.#byClass.get(wordClass) ?? [] : this.#entries;
    }
    get(id) {
        return this.#byId.get(id);
    }
    /** Every entry that fits, from the most common to the rarest. */
    matches({ class: wordClass, needs = [], exclude, test }) {
        return this.entries(wordClass).filter(e => !exclude?.has(e.id) && needs.every(n => fits(e, n)) && (!test || test(e)));
    }
    /** Draws one entry that fits, common words more often than rare ones. Undefined when none fits. */
    pick(query, rand) {
        const entries = this.entries(query.class);
        const options = this.matches(query);
        // Zipf's law as Mandelbrot amended it: weight falls with rank.
        const weights = options.map(e => 1 / (entries.indexOf(e) + 2.7));
        let roll = rand() * weights.reduce((a, b) => a + b, 0);
        for (let i = 0; i < options.length; i++)
            if ((roll -= weights[i]) < 0)
                return options[i];
        return options.at(-1);
    }
    toJSON() {
        return { version: 1, seed: this.seed, source: this.source, entries: [...this.#entries] };
    }
    /** Loads what {@link toJSON} saved. Text written from it stays the same whatever the generator does later. */
    static fromJSON(data) {
        if (data?.version !== 1 || !Array.isArray(data.entries))
            throw new Error("This is not a version 1 Unglish lexicon");
        for (const e of data.entries) {
            if (!WORD_CLASSES.includes(e.class) || !e.forms?.base?.text)
                throw new Error(`Lexicon entry ${JSON.stringify(e.id)} has no class or no base form`);
            for (const name of Object.keys(e.forms))
                if (!FORMS[e.class].includes(name))
                    throw new Error(`Lexicon entry "${e.id}" is a ${e.class} with a ${name} form`);
        }
        return new Lexicon(data);
    }
}
/** Syllables in a form, counting "more" and "most" where an adjective needs them. */
export function syllablesOf(entry, name) {
    const form = entry.forms[name];
    return form ? form.stress.length : entry.forms.base.stress.length + 1;
}
function fits(entry, need) {
    const name = need.form ?? "base";
    if (!entry.forms[name] && !(entry.class === "adjective" && FORMS.adjective.includes(name)))
        return false;
    if (need.syllables !== undefined && syllablesOf(entry, name) !== need.syllables)
        return false;
    if (need.countable !== undefined && (entry.countable ?? true) !== need.countable)
        return false;
    if (need.object !== undefined && entry.frame !== undefined && entry.frame !== "either" && (entry.frame === "transitive") !== need.object)
        return false;
    return true;
}
function planSuffix(wordClass, index, shares, rand) {
    // -ness and its kind belong to mass nouns, and -ize to verbs with an object. Scale them so
    // that their share of the whole class still holds.
    const allowed = (suffix) => {
        if (wordClass === "noun")
            return MASS.has(suffix) === isMassTurn(index) ? (isMassTurn(index) ? 7 : 7 / 6) : 0;
        if (wordClass === "verb")
            return FRAMES[index % 7] === "intransitive" ? 0 : 7 / 5;
        return 1;
    };
    let roll = rand() * 100;
    if (wordClass === "noun" && isMassTurn(index) && index < BARE_MASS_NOUNS)
        return null;
    for (const [suffix, share] of Object.entries(shares))
        if ((roll -= share * allowed(suffix)) < 0)
            return suffix;
    return null;
}
const ATTEMPTS = 600;
function coin(options, source, shares, wordClass, index, taken) {
    // Each entry has its own stream, so a longer lexicon keeps every word of a shorter one.
    const rand = seeded(hash(`${options.seed}/${wordClass}/${index}`));
    const suffix = planSuffix(wordClass, index, shares[wordClass] ?? {}, rand);
    const early = rand() < EARLY_STRESS[wordClass];
    const planned = SYLLABLES[index % 10];
    const syllables = suffix ? Math.min(planned, 2) : planned;
    const inflections = Object.entries(INFLECTIONS[wordClass]);
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const seed = Math.floor(rand() * 2 ** 32);
        const family = source.family({ seed, suffix, endings: inflections.map(([ending]) => ending), syllables });
        if (!family)
            continue;
        const { base } = family;
        let forms = { base };
        if (suffix)
            forms = endingsAfterSuffix(base, suffix);
        else {
            if (base.text.length < 3 || MISLEADING[wordClass].test(base.text))
                continue;
            if (base.stress.length === 2 && (base.stress[0] === "1") !== early)
                continue;
            // English compares short adjectives with endings and long ones with "more".
            const inflects = wordClass !== "adjective" || base.stress.length === 1 || (base.stress.length === 2 && base.text.endsWith("y"));
            if (inflects)
                for (const [ending, names] of inflections)
                    for (const name of names)
                        forms[name] = family.endings[ending];
        }
        const all = Object.values(forms);
        const texts = new Set(all.map(f => f.text));
        if ([...texts].some(t => taken.has(t)))
            continue;
        if (!options.allowRealWords && [...texts].some(isRealWord))
            continue;
        if (!options.allowRude && all.some(isRude))
            continue;
        if (options.accept && ![...texts].every(t => options.accept(t, wordClass)))
            continue;
        for (const t of texts)
            taken.add(t);
        return {
            id: `${wordClass}-${index}`, class: wordClass, suffix, seed,
            ...(wordClass === "noun" ? { countable: !isMassTurn(index) } : {}),
            ...(wordClass === "verb" ? { frame: FRAMES[index % 7] } : {}),
            forms,
        };
    }
    throw new Error(`Found no ${wordClass} that passes after ${ATTEMPTS} tries. Loosen "accept", or allow real words`);
}
/** Coins a lexicon. The first call also builds the word generator's tables, which takes a second or two. */
export function createLexicon(options) {
    if (!Number.isInteger(options?.seed))
        throw new TypeError("createLexicon needs a whole-number seed");
    const source = options.source ?? (options.generator && wordGeneratorSource(options.generator));
    if (!source)
        throw new TypeError("createLexicon needs a word generator: pass { generator } or { source }");
    const sizes = { ...DEFAULT_SIZES, ...options.sizes };
    const { suffixes = "some" } = options;
    const shares = typeof suffixes === "string" ? suffixShares[suffixes] : { ...suffixShares.some, ...suffixes };
    if (!shares)
        throw new TypeError(`Unknown suffixes "${String(suffixes)}": use some, many or few`);
    const entries = [];
    for (const wordClass of WORD_CLASSES) {
        // Spellings are unique within a class only. Across classes they may rarely meet, as in
        // English, and keeping classes apart means more nouns never change a verb.
        const taken = new Set();
        const size = sizes[wordClass];
        if (!Number.isInteger(size) || size < 0)
            throw new RangeError(`The number of ${wordClass}s must be a whole number`);
        for (let i = 0; i < size; i++)
            entries.push(coin(options, source, shares, wordClass, i, taken));
    }
    return new Lexicon({ seed: options.seed, source: source.id, entries });
}
