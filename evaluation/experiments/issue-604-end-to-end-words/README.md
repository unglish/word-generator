# End-to-end words with a fitted writer (#604 W4)

Made at `86e7030d`, after #611. Public API only, default options. The left column is the default generator. The
right is the same config with `writer: "fitted-pair-trigram"`, no gap spellings and no medial onset doubler, as
`docs/fitted-writer.md` sets a fitted writer. Each writer picks its own roots, so a row's two words share only the
seed.

- `packet-<base>-fitted-pair-trigram.md`: 48 consecutive seeds from each of four bases, every seed in order.
- `counts-2604000-fitted-pair-trigram.md`: 5,000 words. Throws, letters and sounds per word, root attempts, why
  attempts were rejected, spelling budgets and time per word.
- `novelty-2604000.md`: 20,000 words per writer. The share that are CMU spellings and the share that are distinct.
- `end-to-end.ts`, `novelty.ts`: the scripts. Run them with `bun` from any folder, with `REPO` set to a checkout
  and, for `novelty.ts`, `CMU` set to a `cmudict.dict`.

The earlier packets with sounds held fixed are in `archive/pr-611` under `whole-words/`.
