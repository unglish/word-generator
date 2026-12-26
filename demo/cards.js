/**
 * What the cards on the home page say. The page makes its cards with these functions, and so does the
 * build when it makes the first ones (scripts/inject-ready-cards.js).
 */

export function singleCard({ generateWord }, morphology) {
    const w = generateWord({ morphology });
    return { written: w.written.clean, ipa: w.pronunciation };
}

const firstWords = [
    "Ignore Haters \u2014", "Always", "Just", "Never", "Forever", "Never Quit \u2014",
    "Passionately", "Fearlessly", "Endlessly", "Forget Fear \u2014",
    "You Can", "Relentlessly",
];
const lastWords = [
    "It", "Your Dreams", "Success", "Your Enemies", "Fear", "Love", "Tomorrow",
    "Yourself", "The Future", "Greatness", "Excellence", "Possibilities",
    "Potential", "Destiny", "The World", "Your Goals", "Perfection",
    "Innovation", "Happiness", "Victory", "Hard Things"
];
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export function sloganCard({ generateWord }, morphology) {
    const w = generateWord({ syllableCount: 1, morphology });
    return `${pick(firstWords)} ${w.written.clean} ${pick(lastWords)}`;
}

/** Options for the list of words that the haiku, sentence and paragraph share. */
export const wordListOptions = (generator, morphology, seed = Math.floor(Math.random() * 2 ** 32)) => ({
    seed,
    generator,
    suffixes: morphology ? 'some' : 'few',
});

const ipa = lexicon => token => token.entry ? lexicon.get(token.entry).forms[token.form].ipa : token.text;
const render = (tokens, show) => tokens.map((t, i) => {
    const before = i === 0 ? '' : t.before.includes('\n') ? '\n' : t.before;
    return before + show(t);
}).join('');

export function haikuCard({ write, english }, lexicon) {
    const { text, tokens } = write(lexicon, english, { start: 'haiku' });
    return { written: text, ipa: render(tokens, ipa(lexicon)) };
}

export function sentenceCard({ write, english }, lexicon) {
    return write(lexicon, english).text;
}

export function paragraphCard({ write, english }, lexicon) {
    const texts = [0, 1].map(() => write(lexicon, english, { start: 'paragraph' }));
    const invented = texts.flatMap(t => t.tokens).filter(t => t.kind === 'invented');
    const different = new Set(invented.map(t => t.entry)).size;
    return {
        texts: texts.map(t => t.text),
        stats: `${invented.length} invented words \u00b7 ${different} different ones`,
    };
}
