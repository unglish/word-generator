import { functionWord } from "./function-words.js";
import { FORMS, WORD_CLASSES } from "./types.js";
export class GrammarError extends Error {
    name = "GrammarError";
}
export const TOKEN = /(\s*)(\{[^{}]*\}|\p{L}[\p{L}\p{M}]*(?:['’\-]\p{L}[\p{L}\p{M}]*)*|['’]\p{L}+|[^\s\p{L}])/gu;
export const SYMBOL = /#([\w.-]+)#/g;
const NAME = /^[A-Za-z][\w-]*$/;
const isClass = (word) => WORD_CLASSES.includes(word);
const ALL_FORMS = new Set(Object.values(FORMS).flat());
/** Reads the inside of a slot, such as "noun:hero plural 2". */
export function parseSlot(source) {
    const fail = (message) => { throw new GrammarError(`{${source}}: ${message}`); };
    const [head = "", ...words] = source.trim().split(/\s+/);
    const parts = head.split(":");
    const [first = "", name] = parts;
    if (parts.length > 2 || (parts.length === 2 && !name))
        return fail("write a name as {noun:hero}");
    const slot = { form: "base" };
    if (isClass(first)) {
        slot.class = first;
        if (name !== undefined) {
            if (!NAME.test(name) || isClass(name))
                return fail(`"${name}" cannot be a name`);
            slot.name = name;
        }
    }
    else {
        if (name !== undefined)
            return fail(`"${first}" is not a word class. Use ${WORD_CLASSES.join(", ")}`);
        if (!NAME.test(first))
            return fail("this is neither a word class nor a name");
        slot.name = first;
    }
    for (const word of words) {
        if (ALL_FORMS.has(word))
            slot.form = word;
        else if (word === "mass")
            slot.countable = false;
        else if (word === "countable")
            slot.countable = true;
        else if (word === "transitive")
            slot.object = true;
        else if (word === "intransitive")
            slot.object = false;
        else if (/^[1-9]$/.test(word))
            slot.syllables = Number(word);
        else
            return fail(`"${word}" means nothing here`);
    }
    if (slot.class)
        checkFit(slot, slot.class, source);
    // A plain {noun} is one you can count, so that "a {noun}" and "{noun plural}" are safe.
    if (slot.class === "noun")
        slot.countable ??= true;
    return slot;
}
/** Throws when a slot asks a class for something it does not have. */
export function checkFit(slot, wordClass, source) {
    if (!FORMS[wordClass].includes(slot.form))
        throw new GrammarError(`{${source}}: a ${wordClass} has no ${slot.form} form`);
    if (slot.countable !== undefined && wordClass !== "noun")
        throw new GrammarError(`{${source}}: only a noun can be ${slot.countable ? "countable" : "mass"}`);
    if (slot.object !== undefined && wordClass !== "verb")
        throw new GrammarError(`{${source}}: only a verb can be ${slot.object ? "transitive" : "intransitive"}`);
    if (slot.countable === false && slot.form === "plural")
        throw new GrammarError(`{${source}}: a mass noun has no plural`);
}
const alternatives = (rule) => (typeof rule === "string" ? [rule] : rule);
/** Finds mistakes in a set of rules without writing anything, on every path through them. */
export function checkGrammar(grammar, options = {}) {
    const rules = typeof grammar === "string" ? { origin: grammar } : grammar;
    const starts = typeof options.start === "string" ? [options.start] : options.start ?? ["origin"];
    const problems = new Map(), reached = new Set(), borrowed = new Set();
    const report = (rule, text, message) => problems.set(`${rule}\n${text}\n${message}`, { rule, text, message });
    // A rule ends if some alternative reaches only rules that end. Grow that set until it settles.
    const ends = new Set();
    for (let grew = true; grew;) {
        grew = false;
        for (const [symbol, rule] of Object.entries(rules)) {
            if (ends.has(symbol))
                continue;
            if (alternatives(rule).some(text => [...text.matchAll(SYMBOL)].every(m => ends.has(m[1]) || !Object.hasOwn(rules, m[1])))) {
                ends.add(symbol);
                grew = true;
            }
        }
    }
    const memo = new Map();
    // Returns the names that every path through the rule has bound by its end.
    const walk = (symbol, bound, path) => {
        const key = `${symbol}|${[...bound].sort().join("|")}`;
        const done = memo.get(key);
        if (done)
            return done;
        reached.add(symbol);
        memo.set(key, bound); // a rule that contains itself adds nothing on the inner turn
        const options = alternatives(rules[symbol]);
        if (!options.length)
            report(symbol, "", "this rule has no text");
        let after;
        for (const text of options) {
            let names = new Map(bound);
            const pieces = text.split(/(#[\w.-]+#)/);
            for (const piece of pieces) {
                const inner = /^#([\w.-]+)#$/.exec(piece)?.[1];
                if (inner !== undefined) {
                    if (!Object.hasOwn(rules, inner))
                        report(symbol, text, `there is no rule "${inner}"`);
                    else
                        names = new Map(walk(inner, names, [...path, symbol]));
                    continue;
                }
                if (/#/.test(piece))
                    report(symbol, text, 'a stray "#": write a rule as #name#');
                if (/[{}]/.test(piece.replace(/\{[^{}]*\}/g, "")))
                    report(symbol, text, "a brace is missing its partner");
                for (const [, , token] of piece.matchAll(TOKEN)) {
                    if (token.startsWith("{") && token.endsWith("}"))
                        readSlot(symbol, text, token.slice(1, -1), names);
                    else if (/\p{L}/u.test(token) && !functionWord(token))
                        borrowed.add(token.toLowerCase());
                }
            }
            after = after ? new Map([...after].filter(([name, c]) => names.get(name) === c)) : names;
        }
        const result = after ?? new Map(bound);
        memo.set(key, result);
        return result;
    };
    const readSlot = (rule, text, source, names) => {
        try {
            const slot = parseSlot(source);
            const known = slot.name === undefined ? undefined : names.get(slot.name);
            if (slot.class && slot.name !== undefined) {
                if (known && known !== slot.class)
                    report(rule, text, `"${slot.name}" is already a ${known}`);
                names.set(slot.name, slot.class);
            }
            else if (!slot.class) {
                if (known)
                    checkFit(slot, known, source);
                else
                    report(rule, text, `{${source}} is used before every path has named "${slot.name}"`);
            }
        }
        catch (error) {
            if (!(error instanceof GrammarError))
                throw error;
            report(rule, text, error.message);
        }
    };
    for (const start of starts) {
        if (!Object.hasOwn(rules, start))
            report(start, "", `there is no rule "${start}" to start from`);
        else
            walk(start, new Map(Object.entries(options.names ?? {})), []);
    }
    for (const symbol of reached)
        if (!ends.has(symbol))
            report(symbol, "", "every way through this rule comes back to itself, so it never ends");
    return { problems: [...problems.values()], unused: Object.keys(rules).filter(r => !reached.has(r)), borrowed: [...borrowed].sort() };
}
