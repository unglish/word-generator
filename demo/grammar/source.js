export function toForm(word) {
    const single = word.syllables.length === 1;
    return {
        text: word.written.clean,
        ipa: word.pronunciation,
        stress: word.syllables.map(s => (single || s.stress === "ˈ" ? "1" : s.stress === "ˌ" ? "2" : "0")).join(""),
        sounds: word.syllables.map(s => [s.onset.map(p => p.sound), [...s.nucleus, ...s.coda].map(p => p.sound)]),
    };
}
const rootSounds = (word) => {
    if (!word.lexical)
        throw new Error("The word generator is too old: this package needs version 0.6.0 or later");
    return word.lexical.root.map(s => [...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound).join(" ")).join(".");
};
/** Whether an ending sits on the same spelling, after the ordinary English joins. */
export function sharesSpelling(base, full) {
    const last = base.at(-1) ?? "";
    const stems = [base, base.replace(/e$/, ""), base + last, base.replace(/y$/, "i"), `${base}k`, base.replace(/le$/, "l")];
    return stems.some(stem => full.startsWith(stem));
}
const cache = new WeakMap();
/** Words from @unglish/word-generator. Pass the module: `import * as generator from "@unglish/word-generator"`. */
export function wordGeneratorSource(generator) {
    const { createGenerator, englishConfig } = generator;
    const known = cache.get(englishConfig);
    if (known)
        return known;
    const { morphology } = englishConfig;
    const bare = createGenerator(englishConfig);
    const forced = new Map();
    const withSuffix = (written) => {
        let made = forced.get(written);
        if (!made) {
            const suffix = morphology.suffixes.find(s => s.written === written);
            if (!suffix)
                throw new Error(`The word generator has no suffix "${written}"`);
            made = createGenerator({
                ...englishConfig,
                morphology: {
                    ...morphology,
                    fittedSuffixes: undefined,
                    suffixes: [{ ...suffix, frequency: 1 }],
                    templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
                },
            });
            forced.set(written, made);
        }
        return made;
    };
    const source = {
        id: "@unglish/word-generator",
        family({ seed, suffix, endings, syllables }) {
            const options = { seed, syllableCount: syllables };
            if (suffix) {
                const word = withSuffix(suffix).generateWord({ ...options, trace: true });
                // The trace says when a root cannot carry the suffix, as -ity after a vowel.
                return word.trace?.morphology?.hostRedraws?.length ? null : { base: toForm(word), endings: {} };
            }
            const base = bare.generateWord({ ...options, morphology: false });
            const forms = {};
            for (const ending of endings) {
                const word = withSuffix(ending).generateWord(options);
                if (rootSounds(word) !== rootSounds(base) || !sharesSpelling(base.written.clean, word.written.clean))
                    return null;
                forms[ending] = toForm(word);
            }
            return { base: toForm(base), endings: forms };
        },
    };
    cache.set(englishConfig, source);
    return source;
}
