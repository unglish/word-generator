import {
  generateWord,
  type Phoneme,
  type Syllable,
  type Word,
  type WordGenerationOptions,
  type WrittenForm,
} from "@unglish/word-generator";

const options: WordGenerationOptions = { seed: 42, morphology: false };
const word: Word = generateWord(options);
const written: WrittenForm = word.written;
const syllable: Syllable | undefined = word.syllables[0];
if (!written.clean || !syllable) {
  throw new Error("The packed generator returned an empty word");
}
const sounds: Phoneme[] = [...syllable.onset, ...syllable.nucleus, ...syllable.coda];
if (!sounds.some(({ sound }) => sound)) {
  throw new Error("The packed generator returned a syllable with no sounds");
}
