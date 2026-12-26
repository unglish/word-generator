# Unglish × Chimera vocal demo

Playable page at `vocal.html`: generates an Unglish nonce word and speaks its IPA with a vendored slice of [Chimera](https://github.com/jamesondh/chimera-vocal-synth) (physical-modeling voice, MIT).

## Layout

- `main.ts` — UI glue (generate + speak + head mount)
- `words.js` — what the page needs to know about a word; the page and the build both make their words with it
- `chimera/` — speak-path + 3D head sources + `chimera.wasm` from Chimera (see `chimera/LICENSE`, `chimera/SOURCE.txt`)
- `chimera/ui/headView.ts` — vanilla WebGL mount for `Anatomy3D`, restyled grayscale

Voice presets (adult male / female / child) are `BodyMix` + default f0 in `main.ts` (`BODIES`). Retune f0 Hz there; blend `female`/`child` weights for in-between bodies.

## Ready-made words

`npm run build` puts words with and without affixes into `vocal.html` (`scripts/inject-ready-words.js`). One of them shows in the first paint, and Speak waits only for the voice engine. The page then loads the word generator and, last, the 3D head. Generate shows ready-made words until the generator is there, and new ones from then on. The words come from the seeds 0, 1, 2 and so on, so the same commit always gives the same words; words that look rude are left out. Without them (`npm run dev`), the first word waits for the generator.

"Generate + speak" may be pressed before the voice engine is there. The page then speaks the word it shows as soon as it can, unless Stop is pressed, the tab is hidden at that moment, or a minute has passed.

## Open Graph loop

`../vocal-og-loop.mp4` + `../vocal-og-poster.png` are the link-preview assets referenced from `vocal.html`. Regenerate with:

```sh
# video (1080²) + poster (1200×630 with headline/CTA)
node scripts/vocal-og/capture.mjs --serve

# poster only
node scripts/vocal-og/capture.mjs --serve --poster-only
```

That boots a noindex capture page (`vocal-og-capture.html`) which mounts the same Anatomy3D head, loops nonsense IPA, and burns in the Unglish wordmark. Poster mode (`?mode=poster`) lays out conversion copy for the 1.91:1 card crop.

## Voice engine

`chimera/wasm/chimera.wasm` is a changed build, not the author's own file. It is made from their source at commit `e939cf7`, a later speed fix from the same project (`e780f7d`, by oso), and `chimera/engine.patch`, which

- leaves out what this page never uses: animal voices, beatbox, singing and reading English text,
- builds for a small file without function names, except the sound itself, which is built for speed,
- finds distances in the throat faster, with exactly the same results.

It sounds the same as the author's file. `engine.test.ts` speaks one word in each voice, and compares the sound, the head's movements and the plans for every vowel and consonant with what the author's file gave.

To make the same file again, use Rust 1.100.0 from rustup (`rustc -V` prints `rustc 1.100.0 (0ef1bc386 2026-11-09)`) with the `wasm32-unknown-unknown` target:

```sh
git clone https://github.com/jamesondh/chimera-vocal-synth
cd chimera-vocal-synth
git checkout e939cf733f7bbaed9e5698a242b1161dc9580679
git cherry-pick --no-commit e780f7dd1159e82bb1aed70f273b4b5b69cf74aa
git apply /path/to/word-generator/demo/vocal/chimera/engine.patch

# Keep your own folder names out of the file, so that its bytes do not depend on them.
export RUSTFLAGS="--remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=/cargo --remap-path-prefix=$(rustc --print sysroot)/lib/rustlib/src/rust=/rustc/0ef1bc386059596dada8fb65b50425aab2ea637a"
cargo build --locked -p chimera-wasm --no-default-features --profile speech --target wasm32-unknown-unknown

cp target/wasm32-unknown-unknown/speech/chimera_wasm.wasm /path/to/word-generator/demo/vocal/chimera/wasm/chimera.wasm
shasum -a 256 /path/to/word-generator/demo/vocal/chimera/wasm/chimera.wasm
# 8b9f4cbb73faf9ec805cc72bcc0a7bbd4d77b64bc19cde60ab354bc973ee97f9
```

This was checked on a Mac with Apple silicon. Another Rust version gives other bytes; `engine.test.ts` then tells whether that word still sounds the same.

`cargo test --locked --release -p chimera -p chimera-wasm` in the same folder runs the author's own tests on the changed source.

To move to a newer Chimera, check out its commit, skip the fixes it already has, and apply the patch. Run the author's tests, save `git diff` as the new `engine.patch`, build, and refresh the `.ts` files here as needed. If the sound was meant to change, listen to it, then update the fingerprints in `engine.test.ts`.
