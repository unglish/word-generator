export const WORD_CLASSES = ["noun", "verb", "adjective", "adverb"];
/** The Universal Dependencies tag for each class. */
export const UPOS = { noun: "NOUN", verb: "VERB", adjective: "ADJ", adverb: "ADV" };
/** The forms a pattern can ask of each class. */
export const FORMS = {
    noun: ["base", "plural"],
    verb: ["base", "present", "past", "participle", "gerund"],
    adjective: ["base", "comparative", "superlative"],
    adverb: ["base"],
};
