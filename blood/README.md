# Word generator in Blood

A port of the word generator to [Blood](https://blood-lang.org/), a language that compiles to native code and WebAssembly.
With the English config, it gives the same words as the TypeScript for the same seeds: spelling, hyphenation and pronunciation.
It is an experiment. The npm package and the demo use `src/`.

The port reads its config from a file exported from `src/config`, so change a config there and export it again.

## Run it

You need Blood 0.0.20 and Node 24. From the repository root:

```sh
npm ci && npx tsc
node --import tsx blood/tools/export-config.ts
cd blood
blood build --opt 3 -o words
./words words data/english.json 0 20 0 1
```

The numbers are the first seed, how many words, the syllables in each root (0 draws a length) and whether to add prefixes and suffixes (0 or 1).
Each line has the spelling, the hyphenated spelling and the pronunciation.

## Compare it with the TypeScript

```sh
node tools/words.ts ../dist/index.js 0 100000 0 1 > ts.txt
./words words data/english.json 0 100000 0 1 | cmp - ts.txt
```

`cmp` prints nothing when every word matches. `blood test` checks the pattern matcher and the random numbers.

To time both, run each a few times in turn. They print the milliseconds to load and the nanoseconds per word:

```sh
node tools/bench.ts ../dist/index.js 100000
./words bench data/english.json 100000
```

## WebAssembly

This needs clang 20 or later and `wasm-ld`:

```sh
blood build unglish.unglish_words --opt 3 --target wasm32-unknown-unknown --emit cdylib -o unglish.wasm
node tools/wasm.mjs unglish.wasm data/english.json 0 20
```

## What it leaves out

- Traces, the phonotactic scorer, the word pool and custom random number sources.
- Config features English does not use, such as cluster patterns, rules on prefixes and reduced secondary stress. Loading a config that has one fails with a message naming it.
