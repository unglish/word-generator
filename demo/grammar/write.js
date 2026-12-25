import { functionWord } from "./function-words.js";
import { hash, seeded } from "./random.js";
import { checkFit, GrammarError, parseSlot, SYMBOL, TOKEN } from "./rules.js";
import { UPOS } from "./types.js";
const FEATS = {
    plural: "Number=Plur",
    present: "Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin",
    past: "Mood=Ind|Tense=Past|VerbForm=Fin",
    participle: "Tense=Past|VerbForm=Part",
    gerund: "VerbForm=Ger",
    comparative: "Degree=Cmp",
    superlative: "Degree=Sup",
};
const MAX_DEPTH = 60;
const isWord = (text) => /\p{L}/u.test(text);
export const join = (tokens) => tokens.map((t, i) => (i ? t.before : "") + t.text).join("");
function expand(rules, start, rand) {
    const run = (symbol, from, depth) => {
        if (depth > MAX_DEPTH)
            throw new GrammarError(`Rule "${symbol}" keeps expanding. Run checkGrammar to find the loop`);
        if (!Object.hasOwn(rules, symbol))
            throw new GrammarError(from ? `Rule "${from}" needs a rule "${symbol}"` : `There is no rule "${symbol}" to start from`);
        const rule = rules[symbol];
        const text = typeof rule === "string" ? rule : rule[Math.floor(rand() * rule.length)];
        if (text === undefined)
            throw new GrammarError(`Rule "${symbol}" has no text`);
        return text.replace(SYMBOL, (_, inner) => run(inner, symbol, depth + 1));
    };
    return run(start, undefined, 0);
}
/** A or an, by the sound that follows. */
function vowelFirst(token) {
    const onset = token.sounds?.[0]?.[0];
    if (onset)
        return onset.length === 0;
    return /^(?:[aeio](?!ne\b|nce\b|u[a-z])|u(?!ni|s[ei]|til)|hour|honest|heir)/i.test(token.text);
}
function draw(lexicon, slot, needs, used, cast, rand) {
    const query = { class: slot.class, needs };
    // Avoid a word already in this sentence, unless the lexicon has no other.
    const entry = lexicon.pick({ ...query, exclude: new Set([...used, ...cast]) }, rand) ?? lexicon.pick({ ...query, exclude: cast }, rand);
    if (entry)
        return entry;
    const wants = needs.map(n => [n.countable === false ? "mass" : "", n.object === undefined ? "" : n.object ? "transitive" : "intransitive", n.form ?? "", n.syllables ? `${n.syllables} syllables` : ""].filter(Boolean).join(" ")).join(", then ");
    throw new GrammarError(`The lexicon has no unused ${slot.class} for: ${wants}. Give it more ${slot.class}s with the "sizes" option`);
}
/** Writes text from rules, or from one pattern such as "The {adjective} {noun} {verb past intransitive}." */
export function write(lexicon, grammar, options = {}) {
    const rules = typeof grammar === "string" ? { origin: grammar } : grammar;
    const seed = options.seed ?? (options.rand ? undefined : Math.floor(Math.random() * 2 ** 32));
    const rand = options.rand ?? seeded(hash(`write/${seed}`));
    const pieces = [...expand(rules, options.start ?? "origin", rand).matchAll(TOKEN)].map(([, space = "", source = ""]) => ({
        before: space.includes("\n") ? space.replace(/[^\n]/g, "") : space && " ",
        source,
        slot: source.startsWith("{") && source.endsWith("}") ? parseSlot(source.slice(1, -1)) : undefined,
    }));
    // A named word must fit every place it returns to, so gather those before drawing any.
    const needs = new Map();
    for (const { slot } of pieces)
        if (slot?.name !== undefined)
            needs.set(slot.name, [...(needs.get(slot.name) ?? []), slot]);
    const names = new Map();
    for (const [name, id] of Object.entries(options.names ?? {})) {
        const entry = lexicon.get(id);
        if (!entry)
            throw new GrammarError(`The name "${name}" points to "${id}", which is not in this lexicon`);
        names.set(name, entry);
    }
    const tokens = [];
    let used = new Set();
    for (const { before, source, slot } of pieces) {
        if (!slot) {
            if (!isWord(source))
                tokens.push({ text: source, before, kind: "punctuation", upos: "PUNCT" });
            else {
                const known = functionWord(source);
                tokens.push(known ? { text: source, before, kind: "function", upos: known.upos[0], stress: known.stress } : { text: source, before, kind: "borrowed" });
            }
            if (/^[.!?]$/.test(source))
                used = new Set();
            continue;
        }
        let entry = slot.name === undefined ? undefined : names.get(slot.name);
        if (entry) {
            if (slot.class && slot.class !== entry.class)
                throw new GrammarError(`${source}: "${slot.name}" is already a ${entry.class}`);
            checkFit(slot, entry.class, source.slice(1, -1));
        }
        else {
            if (!slot.class)
                throw new GrammarError(`${source} is used before "${slot.name}" is named. Name it first, as in {noun:${slot.name}}`);
            const cast = new Set([...names.values()].map(e => e.id));
            const wanted = slot.name === undefined ? [slot] : needs.get(slot.name);
            for (const need of wanted)
                checkFit(need, slot.class, source.slice(1, -1));
            entry = draw(lexicon, slot, wanted, used, cast, rand);
            if (slot.name !== undefined)
                names.set(slot.name, entry);
        }
        used.add(entry.id);
        const form = entry.forms[slot.form];
        const feats = FEATS[slot.form];
        let gap = before;
        if (!form) {
            // Long adjectives compare with a word, not an ending: "more krymphal".
            const helper = slot.form === "comparative" ? "more" : "most";
            tokens.push({ text: helper, before: gap, kind: "function", upos: "ADV", feats: slot.form === "comparative" ? "Degree=Cmp" : "Degree=Sup", stress: functionWord(helper).stress });
            gap = " ";
        }
        const shown = form ?? entry.forms.base;
        tokens.push({ text: shown.text, before: gap, kind: "invented", upos: UPOS[entry.class], ...(form && feats ? { feats } : {}), entry: entry.id, form: form ? slot.form : "base", stress: shown.stress, sounds: shown.sounds });
    }
    tokens.forEach((token, i) => {
        if (token.kind !== "function" || !/^an?$/i.test(token.text))
            return;
        const next = tokens.slice(i + 1).find(t => t.kind !== "punctuation");
        if (next) {
            const an = vowelFirst(next);
            token.text = an ? "an" : "a";
        }
    });
    capitalise(tokens);
    return { text: join(tokens), tokens, names: Object.fromEntries([...names].map(([name, e]) => [name, e.id])), ...(seed === undefined ? {} : { seed }) };
}
function capitalise(tokens) {
    let start = true;
    tokens.forEach((token, i) => {
        if (token.kind !== "punctuation") {
            if (start || token.text === "i")
                token.text = token.text.charAt(0).toUpperCase() + token.text.slice(1);
            start = false;
        }
        else if (/\d/.test(token.text)) {
            start = false; // "no. 12" and "5:30" do not end a sentence
        }
        else if (/^[.!?]$/.test(token.text)) {
            // In "…?" said the snint, the speech ends but the sentence goes on.
            const quoted = /^["”’]$/.test(tokens[i + 1]?.text ?? "") && tokens[i + 1]?.before === "";
            start = token.text === "." || !quoted;
        }
    });
}
/** Exports text as CoNLL-U, the Universal Dependencies file format. Heads and relations are left blank. */
export function toConllu(lexicon, { tokens }) {
    const sentences = [[]];
    tokens.forEach((token, i) => {
        sentences.at(-1).push(token);
        const next = tokens[i + 1];
        const closes = /^[.!?]$/.test(token.text) || (/^["”’]$/.test(token.text) && /^[.!?]$/.test(tokens[i - 1]?.text ?? ""));
        if (next && closes && next.before !== "")
            sentences.push([]);
    });
    return sentences.map((sentence, s) => {
        const rows = sentence.map((t, i) => {
            const lemma = t.entry ? lexicon.get(t.entry).forms.base.text : t.text.toLowerCase();
            return [i + 1, t.text, lemma, t.upos ?? "X", "_", t.feats ?? "_", "_", "_", "_", sentence[i + 1]?.before === "" ? "SpaceAfter=No" : "_"].join("\t");
        });
        return [`# sent_id = ${s + 1}`, `# text = ${join(sentence)}`, ...rows, ""].join("\n");
    }).join("\n") + "\n";
}
