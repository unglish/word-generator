"""Produce a deterministic listening set balanced by fold, profile and root length."""
import argparse
import gzip
import json
from pathlib import Path
import random

from baseline import OLD

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("trial", type=Path)
    args = parser.parse_args()
    directory = args.trial
    confirmation = json.loads((directory / "variant.json").read_text())["confirmation"]
    rng = random.Random(0x58325259)
    pairs = []
    for path in sorted((directory/"cohorts").glob("production-*.jsonl.gz")):
        meta = json.loads(path.with_name(path.name.removesuffix(".jsonl.gz") + ".json").read_text())
        with gzip.open(path, "rt") as current, gzip.open(
            path if confirmation else OLD/"results/development"/path.name, "rt",
        ) as base:
            # Uniform reservoir sampling among changed pronunciations within each length.
            pools = {n: [] for n in (2,3,4)}
            seen = {n: 0 for n in pools}
            for a,b in zip(current, base, strict=True):
                a,b = json.loads(a), json.loads(b)
                assert a["key"] == b["key"]
                c, incumbent = a["arms"]["C"], b["arms"]["A"]
                n = c["syllables"]
                if n not in pools or c["ipa"] == incumbent["ipa"]:
                    continue
                seen[n] += 1
                pair = dict(key=a["key"], draw=a["draw"], fold=meta["fold"], profile=meta["profile"],
                            rootLength=n, options=[("candidate",c),("incumbent",incumbent)])
                keep = rng.randrange(seen[n])
                if len(pools[n]) < 2:
                    pools[n].append(pair)
                elif keep < 2:
                    pools[n][keep] = pair
            for pool in pools.values():
                assert len(pool) == 2
                pairs.extend(pool)
    rng.shuffle(pairs)
    table, answers = [], {}
    for i,p in enumerate(pairs,1):
        items = p.pop("options")
        rng.shuffle(items)
        table.append(f"| {i} | " + " | ".join(f"{r['spelling']} /{r['ipa']}/" for _,r in items) + " |")
        answers[i] = dict(**p, order=[side for side,_ in items])
    (directory/"blind.md").write_text("# Blinded rhythm pairs\n\nRead the IPA aloud and choose which sounds more natural, or mark a tie. "
        "Record all choices before opening the answer key.\n\n| Pair | Left | Right |\n| --- | --- | --- |\n"
        + "\n".join(table) + "\n")
    (directory/"blind.key.json").write_text(json.dumps(answers,indent=2)+"\n")

if __name__ == "__main__":
    main()
