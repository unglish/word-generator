"""Scratch: tables from stress-rates.ts outputs.

    python3 -I stress-table.py DICT.json LABEL=FILE.json ...

Prints, for each syllable count from 2 to 5, how far each run's pattern shares are from the
dictionary's (total variation), and its clash, final-primary and secondary rates. Rates are
per syllable count because the generator and the dictionary have different length mixes, so a
rate over all roots mixes the two effects. Then the top patterns for two and three syllables.
"""
import json
import sys

d = json.load(open(sys.argv[1], encoding="utf-8"))
rows = [("dictionary", d)] + [
    (a.split("=", 1)[0], json.load(open(a.split("=", 1)[1], encoding="utf-8"))) for a in sys.argv[2:]
]
LENGTHS = ("2", "3", "4", "5")


def shares(r, n):
    by = r["patterns"].get(n, {})
    total = sum(by.values())
    return {k: v / total for k, v in by.items()} if total else {}


def tv(a, b):
    return 0.5 * sum(abs(a.get(k, 0) - b.get(k, 0)) for k in set(a) | set(b))


def pct(x):
    return f"{100 * x:.1f}%"


print("Roots by syllable count (share of roots with two or more syllables)\n")
print("| Roots | " + " | ".join(LENGTHS) + " | 6+ | Roots counted |")
print("| --- | " + " | ".join("---:" for _ in LENGTHS) + " | ---: | ---: |")
for label, r in rows:
    poly = r["polysyllabic"]
    cells = [pct(r["byLength"].get(n, {"roots": 0})["roots"] / poly) for n in LENGTHS]
    rest = sum(v["roots"] for n, v in r["byLength"].items() if int(n) >= 6) / poly
    print(f"| {label} | " + " | ".join(cells) + f" | {pct(rest)} | {poly} |")

for title, fn in (
    ("Pattern distance from the dictionary (total variation)", lambda r, n: pct(tv(shares(d, n), shares(r, n)))),
    ("Roots with two adjacent stressed syllables", lambda r, n: pct(r["byLength"][n]["clash"] / r["byLength"][n]["roots"])),
    ("Roots with primary stress on the last syllable", lambda r, n: pct(r["byLength"][n]["finalPrimary"] / r["byLength"][n]["roots"])),
    ("Secondary stresses per root", lambda r, n: f"{r['byLength'][n]['secondaries'] / r['byLength'][n]['roots']:.2f}"),
):
    print(f"\n{title}\n")
    print("| Roots | " + " | ".join(f"{n} syllables" for n in LENGTHS) + " |")
    print("| --- | " + " | ".join("---:" for _ in LENGTHS) + " |")
    for label, r in rows:
        print(f"| {label} | " + " | ".join(fn(r, n) if n in r["byLength"] else "n/a" for n in LENGTHS) + " |")

for n in ("2", "3"):
    top = sorted(shares(d, n).items(), key=lambda kv: -kv[1])[:6]
    print(f"\n{n}-syllable patterns (share of {n}-syllable roots)\n")
    print("| Pattern | " + " | ".join(label for label, _ in rows) + " |")
    print("| --- | " + " | ".join("---:" for _ in rows) + " |")
    for k, _ in top:
        print(f"| {k} | " + " | ".join(pct(shares(r, n).get(k, 0)) for _, r in rows) + " |")
    seen = {k for k, _ in top}
    print("| other | " + " | ".join(pct(sum(v for k, v in shares(r, n).items() if k not in seen)) for _, r in rows) + " |")
