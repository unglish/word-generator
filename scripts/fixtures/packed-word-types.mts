import {
  generateWord, type Phoneme, type Syllable, type Word, type WordGenerationOptions, type WrittenForm,
} from "@unglish/word-generator";

const options: WordGenerationOptions = { seed: 42, morphology: false };
const word: Word = generateWord(options);
const written: WrittenForm = word.written;
const syllables: Syllable[] = word.syllables;
const sounds: Phoneme[] = syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
if (!written.clean || !sounds.every(({ sound }) => sound)) throw new Error("The packed generator returned an empty word");
