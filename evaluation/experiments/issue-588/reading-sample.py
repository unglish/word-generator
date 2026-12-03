"""Select a small blinded, balanced long-root comparison from the primary development profile."""
import gzip
import hashlib
import json
from collections import Counter
from pathlib import Path
import sys

fitted, revised, output = (Path(arg) for arg in sys.argv[1:])
counts = Counter()
rows = []
with gzip.open(fitted, "rt") as left, gzip.open(revised, "rt") as right:
    for a, b in zip(left, right, strict=True):
        a, b = json.loads(a), json.loads(b)
        assert (a["profile"], a["key"]) == (b["profile"], b["key"])
        if a["profile"] != "lexicon-default" or a["rootSyl"] < 3 or b["rootSyl"] != a["rootSyl"]:
            continue
        if counts[a["seed"]] >= 4 or a["word"] == b["word"]:
            continue
        counts[a["seed"]] += 1
        rows.append((a, b))
assert len(counts) == 5 and len(rows) == 20
rank = lambda salt, pair: hashlib.sha256((salt + pair[0]["key"]).encode()).digest()
fitted_a = {a["key"] for a, _ in sorted(rows, key=lambda pair: rank("side", pair))[:10]}
rows.sort(key=lambda pair: rank("order", pair))
sheet = ["# Which long words would you keep?", "",
         "Each row contains two words generated with the same word key. Read each spelling aloud before opening the pronunciations. Which word was easier to read, and which sounded more like a plausible new English word? Record A, B, or a tie for each question.", "",
         "| Pair | A | B |", "| ---: | --- | --- |"]
sounds = ["", "<details><summary>Pronunciations in the same order</summary>", "", "| Pair | A | B |", "| ---: | --- | --- |"]
key = ["# Long-root reading sample answer key", "",
       "The sample takes the first four pairs with different spellings and at least three root syllables in each lexicon development stream. Word scores play no part in selection. Ten pairs show the fitted engine on the left. The sample is for development review.", "",
       "| Pair | Fitted engine | Word key | Seed | Draw (zero-based) | Root syllables |",
       "| ---: | --- | --- | ---: | ---: | ---: |"]
for i, (a, b) in enumerate(rows, 1):
    first, second = (a, b) if a["key"] in fitted_a else (b, a)
    side = "A" if first is a else "B"
    sheet.append(f"| {i} | {first['word']} | {second['word']} |")
    sounds.append(f"| {i} | /{first['ipa']}/ | /{second['ipa']}/ |")
    key.append(f"| {i} | {side} | `{a['key']}` | {a['seed']} | {a['drawIndex']} | {a['rootSyl']} |")
(output / "reading-sample.md").write_text("\n".join(sheet + sounds + ["", "</details>", "", "[Reveal the engine assignments](reading-key.md)"]) + "\n")
(output / "reading-key.md").write_text("\n".join(key) + "\n")
