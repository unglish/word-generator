// Copied from the build of @unglish/grammar. Import the package by name once it is published.
import { createLexicon, DEFAULT_SIZES, Lexicon, WORD_CLASSES, wordGeneratorSource } from './grammar/index.js';

export { english, isRealWord, write } from './grammar/index.js';

/** How long one step may coin new words, in milliseconds. */
const STEP_MS = 16;
const TIME_IS_UP = Symbol('time is up');

/**
 * The list `createLexicon` makes, coined in short steps. Yields after each step and returns the list.
 * Word classes never affect each other, so they are coined one at a time.
 */
export function* lexiconInSteps({ generator, ...options }, stepMs = STEP_MS) {
    const source = wordGeneratorSource(generator);
    const entries = [];
    for (const wordClass of WORD_CLASSES) {
        yield;
        const sizes = Object.fromEntries(WORD_CLASSES.map(c => [c, c === wordClass ? DEFAULT_SIZES[c] : 0]));
        const part = yield* coinInSteps({ ...options, sizes }, source, stepMs);
        entries.push(...part.entries());
    }
    return new Lexicon({ seed: options.seed, source: source.id, entries });
}

/**
 * `createLexicon` cannot pause, so each step calls it again with the same seed. It then asks for the
 * same words in the same order: earlier answers come from memory, and when the time is up the next
 * new question ends the call.
 */
function* coinInSteps(options, { id, family }, stepMs) {
    const answers = [];
    for (;;) {
        let asked = 0;
        let end;
        const remembered = question => {
            if (asked === answers.length) {
                // The clock starts at the first new question, so every step gets further.
                end ??= performance.now() + stepMs;
                if (performance.now() > end) throw TIME_IS_UP;
                answers.push(family(question));
            }
            return answers[asked++];
        };
        try {
            return createLexicon({ ...options, source: { id, family: remembered } });
        } catch (error) {
            if (error !== TIME_IS_UP) throw error;
        }
        yield;
    }
}

/** Lets the page paint and answer clicks. Browsers hold timers back in a hidden tab, but not messages. */
const pause = () => new Promise(resolve => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => { port1.close(); resolve(); };
    port2.postMessage(null);
});

/**
 * One list of words for the whole page, coined between other work. `getOptions` is asked once per list.
 *
 * - `use(card)` calls `card` with the list: now if it is ready, otherwise as soon as it is.
 * - `renew()` drops the list, even a half-made one, and starts another for the cards still waiting.
 */
export function createWordList(getOptions) {
    let lexicon;
    let current;
    const waiting = new Set();

    async function renew() {
        const steps = current = lexiconInSteps(getOptions());
        lexicon = undefined;
        try {
            let step;
            do {
                await pause();
                if (steps !== current) return;
                step = steps.next();
            } while (!step.done);
            lexicon = step.value;
            for (const card of waiting) {
                await pause();
                if (steps !== current) return;
                waiting.delete(card);
                card(lexicon);
            }
        } catch (error) {
            // The next click starts again.
            current = undefined;
            waiting.clear();
            reportError(error);
        }
    }

    function use(card) {
        if (lexicon) return card(lexicon);
        waiting.add(card);
        if (!current) renew();
    }

    return { use, renew };
}
