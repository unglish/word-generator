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

Rebuild the wasm from upstream when bumping Chimera:

```sh
# in a chimera checkout with Rust wasm32 + bun
bun run wasm
cp src/wasm/chimera.wasm /path/to/word-generator/demo/vocal/chimera/wasm/
# refresh the matching .ts files under demo/vocal/chimera/ as needed
```
