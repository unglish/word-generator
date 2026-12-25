# British English

`britishEnglishConfig` gives words a British spelling and a Southern British
accent. It has its own vowels and its own dictionary counts, and shares its
consonants, its affixes and most of its rules with American English. The
[README](../README.md#british-english) shows how to use it, and
[British roots](british-roots.md) says where its counts come from.

## What differs

| Words | American | British |
| --- | --- | --- |
| *lot* | LAHT, with the vowel of *father* | LOT, with a short vowel of its own |
| *star*, *starring* | STAHR, STAH-ring | STAH, STAH-ring |
| *near*, *square*, *cure* | NEER, SKWAIR, KYOOR | NEE-uh, SKWEH-uh, KYOO-uh |
| *tune*, *new* | TOON, NOO | TYOON, NYOO |
| *legendary* | LEJ-uhn-dair-ee | LEJ-uhn-duh-ree |
| spelling | *color*, *center*, *criticize* | *colour*, *centre*, *criticise* |
| before a suffix | *traveling*, *marvelous*, *skillful* | *travelling*, *marvellous*, *skilful* |

`src/config/british-english.test.ts` lists more words, and the ones each rule
must leave alone, such as *specialist* and *favourable*.

## The silent "r"

A British word has two forms, and only one of them has every "r".

- `word.lexical` is the dictionary form. *Star* ends in "r" there. The spelling
  and the suffix rules read this form.
- `word.syllables` and `word.pronunciation` are the spoken form. An "r" is there
  only when a vowel follows, as in *starring*.

The setting is `pronunciation.prevocalicOnly`.

## Limits

- Some speakers add an "r" where the spelling has none, as in *drawing*. The
  config does not.
- The demo, the review page and the quality reports use American English only.
