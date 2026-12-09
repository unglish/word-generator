// The read-back witnesses from the bigram and trigram packets, and dictionary controls that must pass.
export const WITNESSES: { kind: "vowel" | "consonant"; word: string; sounds: string }[] = [
  { kind: "vowel", word: "herd", sounds: "h i: r d" },
  { kind: "vowel", word: "partee", sounds: "p ɚ t i:" },
  { kind: "vowel", word: "larine", sounds: "l ɛ r i: n" },
  { kind: "vowel", word: "learine", sounds: "l ɛ r i: n" },
  { kind: "vowel", word: "vork", sounds: "v ɚ k" },
  { kind: "vowel", word: "virk", sounds: "v ɚ k" },
  { kind: "vowel", word: "arine", sounds: "ɛ r aɪ n" },
  { kind: "vowel", word: "airine", sounds: "ɛ r aɪ n" },
  { kind: "vowel", word: "sardlald", sounds: "s ɚ d l ə l d" },
  { kind: "vowel", word: "dealwon", sounds: "d ɛ l w ɑ n" },
  { kind: "vowel", word: "pirti", sounds: "p ɚ t i:" },
  { kind: "vowel", word: "grym", sounds: "g r i: m" },
  { kind: "consonant", word: "eceave", sounds: "ɪ k i: v" },
  { kind: "consonant", word: "quegren", sounds: "k ɪ g r ɛ n" },
  { kind: "consonant", word: "inalleme", sounds: "ɪ ŋ æ l i: m" },
  { kind: "consonant", word: "chetray", sounds: "k ɛ t r eɪ" },
  { kind: "consonant", word: "contial", sounds: "k ɑ n tʃ ə l" },
  { kind: "consonant", word: "contile", sounds: "k ɑ n tʃ ə l" },
  { kind: "consonant", word: "firtun", sounds: "f ɚ tʃ ə n" },
  { kind: "consonant", word: "crucc", sounds: "k r u tʃ" },
  { kind: "consonant", word: "watiate", sounds: "w eɪ ʃ ə t" },
  { kind: "consonant", word: "spici", sounds: "s p ɪ ʃ" },
];

/**
 * Dictionary controls, read as their aligned sounds with the reader holding out their fold. Chosen before any
 * reader was scored: unusual vowel spellings (many, said, women, busy, pretty, bury, heart, sergeant, leopard,
 * people, police, ski, machine, sew, word, work, guard, build, friend, bread, colonel), the witnesses' own patterns
 * spelled right (herd, heard, bird, party, pert, fern, worm, nature, question, special, nation, ocean, chorus,
 * school, chef, crutch, wash), and plain words.
 */
export const CONTROLS = [
  "many", "said", "women", "busy", "pretty", "bury", "heart", "sergeant", "leopard", "people", "police", "ski",
  "machine", "sew", "word", "work", "guard", "build", "friend", "bread", "colonel",
  "herd", "heard", "bird", "party", "pert", "fern", "worm", "nature", "question", "special", "nation", "ocean",
  "chorus", "school", "chef", "crutch", "wash", "cat", "ring", "spin", "ship", "green", "marine", "airline",
];

/** The witnesses' sounds with each vowel keyed by the stress the packets gave (p primary, s secondary, u unstressed). */
export const KEYED: Record<string, string> = {
  herd: "h i:~p r d", partee: "p ɚ~u t i:~p", larine: "l ɛ~p r i:~s n", learine: "l ɛ~p r i:~s n",
  vork: "v ɚ~p k", virk: "v ɚ~p k", arine: "ɛ~u r aɪ~p n", airine: "ɛ~u r aɪ~p n",
  sardlald: "s ɚ~p d l ə~u l d", dealwon: "d ɛ~p l w ɑ~s n", pirti: "p ɚ~u t i:~p", grym: "g r i:~p m",
  eceave: "ɪ~p k i:~u v", quegren: "k ɪ~p g r ɛ~u n", inalleme: "ɪ~u ŋ æ~u l i:~p m", chetray: "k ɛ~p t r eɪ~s",
  contial: "k ɑ~p n tʃ ə~u l", contile: "k ɑ~p n tʃ ə~u l", firtun: "f ɚ~p tʃ ə~u n", crucc: "k r u~p tʃ",
  watiate: "w eɪ~p ʃ ə~u t", spici: "s p ɪ~p ʃ",
};
