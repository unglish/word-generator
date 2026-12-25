/**
 * Starter English. Every real word in it is a function word, so all nouns, verbs and
 * adjectives are invented. Plain data in Tracery's shape: spread it and change what you like.
 *
 * Start from "sentence" (the default), "paragraph" or "haiku".
 */
export const english = {
    origin: "#sentence#",
    // Noun phrases: .one is singular, .many is plural.
    "one": ["the {noun}", "the {noun}", "the {noun}", "a {noun}", "a {noun}", "the {adjective} {noun}", "a {adjective} {noun}", "every {noun}", "this {noun}", "her {noun}", "the {noun} of {noun mass}", "one of the {noun plural}"],
    "many": ["the {noun plural}", "the {noun plural}", "{adjective} {noun plural}", "the {adjective} {noun plural}", "most {noun plural}", "some {noun plural}", "these {noun plural}", "their {noun plural}", "both {noun plural}", "all the {noun plural}"],
    "thing": ["#one#", "#one#", "#many#", "the {noun mass}", "some {noun mass}"],
    "place": ["in the {noun}", "under the {noun}", "beyond the {adjective} {noun}", "beside a {noun}", "near the {noun plural}", "among the {noun plural}", "behind her {noun}", "between two {noun plural}", "without {noun mass}", "above the {noun mass}"],
    "when": ["when", "while", "until", "after", "before", "because", "although"],
    "quality": ["{adjective}", "{adjective}", "{adjective}", "very {adjective}", "too {adjective}", "not {adjective}", "{adjective} and {adjective}"],
    "sentence": [
        // Someone does something to something.
        "#one# {verb past transitive} #thing#.",
        "#many# {verb past transitive} #thing#.",
        "#one# {verb present transitive} #thing#.",
        "#many# {verb transitive} #thing#.",
        "#one# {adverb} {verb past transitive} #thing#.",
        "#many# have always {verb participle transitive} #thing#.",
        "nobody {verb past transitive} the {noun} but the {noun}.",
        "she {verb past transitive} it with a {adjective} {noun}.",
        // Something happens.
        "#one# {verb past intransitive} #place#.",
        "#many# {verb past intransitive} {adverb}.",
        "#one# {verb past intransitive}, and so did #one#.",
        "#one# was {verb gerund intransitive} #place#.",
        "#many# are still {verb gerund intransitive}.",
        "#place#, #many# {verb past intransitive}.",
        "they {verb past intransitive} and {verb past intransitive} until the {noun} {verb past intransitive}.",
        // Something is something.
        "#one# is #quality#.",
        "#many# are #quality#.",
        "#many# were never {adjective}.",
        "#one# is {adjective comparative} than #one#.",
        "it was the {adjective superlative} {noun} #place#.",
        "there was {noun mass} #place#.",
        "there were no {noun plural} #place#.",
        "this is not a {noun} but a {noun}.",
        // Questions, refusals and orders.
        "does the {noun} {verb transitive} #thing#?",
        "did #many# ever {verb intransitive}?",
        "who {verb past transitive} the {noun}?",
        "why are the {noun plural} so {adjective}?",
        "was it a {noun} or a {noun}?",
        "#one# did not {verb transitive} #thing#.",
        "no {noun} can {verb transitive} a {noun} without {noun mass}.",
        "you must not {verb transitive} the {adjective} {noun}.",
        "{verb transitive} the {noun}, then {verb transitive} the {noun plural}.",
        "never {verb transitive} a {adjective} {noun}!",
        // Seen from the other side, or folded into something longer.
        "#one# was {verb participle transitive} by #thing#.",
        "#many# were {verb participle transitive} #place#.",
        "the {noun} that {verb past transitive} #one# was #quality#.",
        "the {noun plural} that they {verb past transitive} were #quality#.",
        "#when# the {noun} {verb past intransitive}, #many# {verb past intransitive}.",
        "#one# {verb past intransitive} #when# #many# {verb past transitive} it.",
        "if you {verb transitive} the {noun}, the {noun plural} will {verb intransitive}.",
        "the more they {verb past intransitive}, the {adjective comparative} it was.",
        "#one# would rather {verb intransitive} than {verb transitive} #thing#.",
        "neither the {noun} nor the {noun} could {verb intransitive}.",
    ],
    // Paragraphs. Named words come back, which is what holds the sentences together. Every
    // opening names the hero, its mood, its habit, the things it keeps and the place.
    "paragraph": ["#open# #loss# #close.loss#", "#open# #rival# #close.rival#", "#open# #impostor#", "#open# #lack#"],
    "open": [
        "there was once a {adjective:mood} {noun:hero} that {verb:habit past transitive} the {noun:thing plural} of a {noun:place}. it {habit past} them {adverb}, and it {habit past} them again.",
        "every {noun:hero} has its {noun:thing plural}. this {hero} was {adjective:mood}, and it {verb:habit past transitive} them all in the {noun:place}.",
        "the {noun:hero} of the {noun:place} was {adjective:mood}. it had many {noun:thing plural}, and it {verb:habit past transitive} them all.",
        "in the {adjective} {noun:place} there was a {adjective:mood} {noun:hero}. it would {verb:habit transitive} a {noun:thing}, and then another, and then another.",
        "beyond the {noun:place} there was a {adjective:mood} {noun:hero}. it {verb:habit past transitive} its {noun:thing plural} there, {adverb} and {adverb}.",
    ],
    "loss": [
        "but nothing is for ever. {adverb}, one after another, the {thing plural} {verb past intransitive}.",
        "then there were fewer {thing plural}, and then there were none.",
    ],
    "close.loss": [
        "without them the {hero} was not so {mood}. who can be {mood} without a {thing}?",
        "now there is only the {hero}, as {mood} as ever, and it has nothing to {habit}.",
    ],
    "rival": [
        "then a {adjective} {noun:other} {verb past intransitive} near the {place}. it could {habit} a {thing} too, and it did.",
        "but a {adjective} {noun:other} was there too, behind the {place}. when the {hero} {verb past intransitive}, the {other} {habit past} a {thing}.",
    ],
    "close.rival": [
        "since then the {other} has {habit participle} the {thing plural}, and the {hero} only {verb present intransitive}.",
        "now they {habit} the {thing plural} together, and the {hero} is not so {mood}.",
    ],
    "impostor": [
        "then there was one more {thing}, but it was not a {thing}. it was a {noun:other}, and the {hero} could not {habit} it. so they {verb past intransitive} together instead, and soon the {other} was {mood} too.",
        "then there was one more {thing}. \"do not {habit} me!\" it {verb past intransitive}. and the {hero} never {habit past} a {thing} again.",
    ],
    "lack": [
        "but to {habit} a {thing} it had to have {noun:stuff mass}, and soon there was none. only a {noun:other} had any {stuff}. so now they {habit} the {thing plural} together, the {hero} and the {other}.",
    ],
    // Haiku. A number in a slot is the syllables of the finished word, so every line adds up.
    "haiku": "#five#,\n#seven#:\n#five.last#.",
    "five": ["the {adjective 2} {noun 2}", "under the {noun 2}", "beneath a {noun 2}", "{adjective 1} {noun plural 1} in {noun mass 2}", "without the {noun plural 2}", "beside her {noun 2}", "no {noun 2} {verb present intransitive 2}"],
    "seven": ["the {noun plural 2} {verb intransitive 2} {adverb 2}", "a {noun 1} of {noun mass 2} {verb past intransitive 2}", "and every {noun 2} {verb past intransitive 2}", "the {adjective 2} {noun 2} {verb past intransitive 2}", "where {adjective 1} {noun plural 2} {verb past transitive 1} {noun mass 2}"],
    "five.last": ["only {noun mass 2} now", "then it was {adjective 2}", "and the {noun 1} {verb past intransitive 2}", "still the {noun 1} {verb present intransitive 2}", "one {adjective 1} {noun 1}, and then", "so {adjective 1}, so {adjective 2}"],
};
