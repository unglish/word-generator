"""Print report tables without changing score or placement decisions."""
import json
from math import sqrt
from pathlib import Path
from statistics import mean, stdev
import sys


def read(path):
    return json.loads(path.read_text())


def placement(row):
    slots = [0] * 4
    weights = dict(heavy=0, light=0, unknown=0)
    adjacent = 0
    for key, count in row.items():
        if not key.startswith("placement/"):
            continue
        _, primary, position, _, weight = key.split("/")
        if int(primary) >= 0 and abs(int(primary)-int(position)) == 1:
            adjacent += count
        slots[int(position)] += count
        weights[weight] += count
    n = sum(slots)
    return n, slots, weights, adjacent


def pp(value):
    return f"{value:+.2f}"


def seed_table(label, group, row):
    print(f"### {label} · {group}\n")
    print(f"Mean {row['quality']:+.3f} points across {row['scored']:,} paired keys. "
          f"{row['positiveSeeds']}/15 blocks positive. "
          f"Seed-level 95% interval [{row['interval95'][0]:+.3f}, {row['interval95'][1]:+.3f}].\n")
    print("| Block | Paired keys | UCI gain |\n| --- | ---: | ---: |")
    for i, gain in row["seedMeans"].items():
        print(f"| {int(i)+1} | {row['seedScored'][i]:,} | {gain:+.3f} |")
    print()


paths = [Path(p) for p in sys.argv[1:]]
decisions = {p.name: read(p/"decision.json") for p in paths}
print("## Gates by phase\n")
print("| Phase | Bare 2 (marked/total) | Bare 3 | Bare 4 | Bare UCI | Affix-enabled UCI | Other gates |")
print("| --- | ---: | ---: | ---: | ---: | ---: | --- |")
for label, d in decisions.items():
    estimates = []
    for length in ("2", "3", "4"):
        c = d["rhythm"][length]["C"]
        estimates.append(f"{c['rate']:.2f}% ({c['retained']:,}/{c['total']:,})")
    q = d["quality"]
    failed = ", ".join(g for g, passed in d["gates"].items() if not passed)
    print(f"| {label} | " + " | ".join(estimates)
          + f" | {q['production/lexicon-bare']['quality']:+.3f} | {q['production/lexicon-default']['quality']:+.3f} | {failed or 'Pass'} |")
print()
print("## Rhythm uncertainty across seed blocks\n")
print("| Phase | Two-syllable 95% interval | Three-syllable 95% interval | Four-syllable 95% interval |")
print("| --- | ---: | ---: | ---: |")
for label, d in decisions.items():
    intervals = []
    for length in ("2", "3", "4"):
        rates = [row["rate"] for row in d["rhythm"][length]["C"]["seed"].values()]
        center = mean(rates)
        half = 2.144787 * stdev(rates) / sqrt(len(rates))
        intervals.append(f"{center-half:.2f}%–{center+half:.2f}%")
    print(f"| {label} | " + " | ".join(intervals) + " |")
print()
print("## Operational and control deltas\n")
print("| Phase | Profile | Target off UCI | vs B UCI | vs B rime survival pp | Fallback pp | Attempts % | Spelling / IPA uniqueness pp | Throughput % |")
print("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
for label, d in decisions.items():
    for profile in ("lexicon-bare", "lexicon-default"):
        p, c = (d["quality"][f"{cell}/{profile}"] for cell in ("production", "control"))
        print(f"| {label} | {profile} | {c['quality']:+.3f} | {p['vsLateQuality']:+.3f} | "
              f"{pp(100*p['vsLateSurvival'])} | {pp(100*p['fallbackChange'])} | {pp(100*p['retryChange'])} | "
              f"{pp(100*p['spellingUniquenessChange'])} / {pp(100*p['pronunciationUniquenessChange'])} | "
              f"{pp(100*p['throughputChange'])} |")
print()
print("## Secondary placement and weight\n")
print("One count per secondary slot. Weight and adjacency are based on the audited-min3 split. "
      "Adjacency requires a known primary slot.\n")
for length in ("2", "3", "4"):
    print(f"### {length} syllables\n")
    print("| Phase | Arm | Slots | First / Second / Third / Last | Heavy / Light / Unknown | Adjacent | Initial primary / roots |")
    print("| --- | --- | ---: | --- | --- | ---: | ---: |")
    for label, d in decisions.items():
        for arm in ("dictionary", "A", "P", "C"):
            p = d["placement"][length][arm]
            n, slots, weights, adj = placement(p)
            slot_text = " / ".join(f"{v:,}" for v in slots)
            weight_text = " / ".join(f"{v:,}" for v in weights.values())
            print(f"| {label} | {arm} | {n:,} | {slot_text} | {weight_text} | {adj:,} | "
                  f"{p['primary/0']:,} / {p['total']:,} |")
    print()
print("## Paired UCI per independent block\n")
for label, decision in decisions.items():
    for group, row in decision["quality"].items():
        seed_table(label, group, row)
