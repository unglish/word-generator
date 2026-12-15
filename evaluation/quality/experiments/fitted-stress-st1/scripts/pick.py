"""Format a paired run for a pull request, with no hand selection.

    python3 -I pick.py PAIRED.json [ROWS]

Prints the counts, then the first ROWS changed seeds in seed order (default 20), then the
first 8 of each kind of change, then every changed seed whose after-word shows one of the
listed patterns that a reader should look at.
"""
import json
import sys

paired = json.load(open(sys.argv[1], encoding="utf-8"))
limit = int(sys.argv[2]) if len(sys.argv) > 2 else 20
counts, rows = paired["counts"], paired["rows"]
seeds = counts["seeds"]


def pct(n):
    return f"{100 * n / seeds:.2f}%"


def table(selected):
    out = ["| Seed | Before | IPA | After | IPA | Change |", "| ---: | --- | --- | --- | --- | --- |"]
    for r in selected:
        out.append(f"| {r['seed']} | {r['before']} | /{r['beforeIpa']}/ | {r['after']} | /{r['afterIpa']}/ | {r['kind']} |")
    return "\n".join(out)


print(f"Seeds {paired['first']} to {paired['first'] + paired['count'] - 1}: {seeds} words.")
for key in ("changed", "changed spelling", "changed pronunciation", "selected attempt differs", "affix differs"):
    print(f"- {key}: {counts.get(key, 0)} ({pct(counts.get(key, 0))})")
for key in sorted(k for k in counts if k.startswith("kind: ")):
    print(f"- {key[6:]}: {counts[key]} ({pct(counts[key])})")
print()
rules = sorted({k.split(" repair ")[1] for k in counts if " repair " in k})
print("| Repair | Before | After |\n| --- | ---: | ---: |")
for rule in rules:
    print(f"| {rule} | {pct(counts.get('before repair ' + rule, 0))} | {pct(counts.get('after repair ' + rule, 0))} |")
print(f"| any | {pct(counts.get('before any repair', 0))} | {pct(counts.get('after any repair', 0))} |")
print()
print(f"First {limit} changed seeds\n")
print(table(rows[:limit]))
for kind in sorted({r["kind"] for r in rows}):
    print(f"\nFirst 8: {kind}\n")
    print(table([r for r in rows if r["kind"] == kind][:8]))
