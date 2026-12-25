# Evidence for the word-length fix

"Before" and "main" are commit 624a6060. "After" and "new" are this change. The branch now sits on fcd68705, which changed only the demo's text cards, so the word counts still hold. The screenshots are from fcd68705.

- `before.png` and `after.png` show the demo's two length charts, taken from the built page of each version.
- `calibration-*.json` hold thirty runs of 200,000 words, made with `npm run calibrate:phonemes`. Main's words came in through `--generator-root`. Both files for finished words are scored against ordinary words. Each file for bare roots is scored against the root table solved with the same lengths.
- `long-words.txt` counts the faults that grow with word length.
- `speed.txt` gives the processor work per word.
