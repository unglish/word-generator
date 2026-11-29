"""Audit proposal capacity separately from the candidate's realized outcomes."""
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
import sys

REDUCTION_SOURCES = {"ʌ", "ɛ", "ɑ", "ɔ", "æ", "ɜ", "ɪ"}
BANNED = {"ə", "ɚ"}


def load(path):
    return json.loads(path.read_text())


def slots_at(row, phase):
    return row["stressStages"].get(phase, [])


def count_capacity(tally, root, weights, root_final):
    n = len(root)
    primary = next((i for i, slot in enumerate(root) if slot[0] == "ˈ"), -1)
    if n not in (2, 3, 4) or primary < 0:
        return
    counts = tally[f"{n}/p{primary}"]
    counts["total"] += 1
    if any(mark == "ˌ" for mark, _, _ in root):
        counts["retained"] += 1
        return
    available = Counter()
    for i, (mark, nucleus, coda) in enumerate(root):
        if mark not in (None, ".") or set(nucleus) & BANNED:
            continue
        weight = weights[f"{n}/{primary}"]["weights"][i][bool(coda)]
        kind = "open" if not coda else "closed"
        vowels = "+".join(nucleus)
        category = "immune" if not set(nucleus) & REDUCTION_SOURCES else "rule-source"
        counts[f"slot/{i}/{kind}/{vowels}/{category}/weight-{weight}"] += 1
        available[category] += bool(weight)
        available["zero-weight-immune"] += category == "immune" and not weight
        if root_final and i != n - 1 and set(nucleus) <= {"ɑ", "ɔ"} and weight > 0:
            available["position-zero"] += 1
    for key, count in available.items():
        if count:
            counts[f"{key}/roots"] += 1
            counts[f"{key}/slots"] += count
    counts["immune-or-position-zero/roots"] += bool(available["immune"] + available["position-zero"])
    counts["any-weighted-full/roots"] += bool(available["immune"] + available["rule-source"])


def as_slots(root):
    return [(slot.get("stress"), slot["nucleus"], len(slot["coda"])) for slot in root]


def segment_root(row):
    return [[slot[key] for key in ("onset", "nucleus", "coda")] for slot in row["root"]]


def tally_operations(cohorts, fit, out):
    weights = load(fit)["5"]
    capacities = defaultdict(lambda: defaultdict(Counter))
    operations = defaultdict(Counter)
    for path in sorted(cohorts.glob("*.jsonl.gz")):
        stem = path.name.removesuffix(".jsonl.gz")
        meta = load(cohorts / f"{stem}.json")
        group = f"{meta['cell']}/{meta['profile']}"
        block = meta["fold"]
        with gzip.open(path, "rt") as source:
            for draw, line in enumerate(source):
                row = json.loads(line)
                assert row["draw"] == draw
                a, p, c = (row["arms"][name] for name in ("A", "P", "C"))
                n = p["syllables"]
                assert c["syllables"] == n == a["syllables"]
                assert c["morphology"] == p["morphology"] == a["morphology"]
                affixed = p["morphology"] not in ("bare", "disabled")
                old_alt = slots_at(p, "alternateUnstressedRootNuclei")
                for scope, slots in (("proposal", old_alt), ("writer", as_slots(p["root"]))):
                    count_capacity(capacities[f"{group}/{scope}/all"], slots, weights, not affixed)
                    count_capacity(capacities[f"{group}/{scope}/{block}"], slots, weights, not affixed)
                placed = slots_at(c, "x2SecondaryPlacement")
                before = slots_at(c, "alternateUnstressedRootNuclei")
                added = [i for i, (prior, current) in enumerate(zip(before, placed))
                         if prior[0] != "ˌ" and current[0] == "ˌ"]
                for label in ("all", str(block)):
                    counts = operations[f"{group}/{label}/{n}/{p['morphology']}"]
                    counts["pairs"] += 1
                    counts["originalMarked"] += p["retainedSecondary"]
                    counts["candidateMarked"] += c["retainedSecondary"]
                    counts["candidateGainedMark"] += not p["retainedSecondary"] and c["retainedSecondary"]
                    counts["candidateLostMark"] += p["retainedSecondary"] and not c["retainedSecondary"]
                    counts["winnerSwitch"] += c["selected"] != p["selected"]
                    counts["writerSegmentChange"] += segment_root(c) != segment_root(p)
                    counts["writtenChange"] += c["spelling"] != p["spelling"]
                    counts["phoneSequenceChange"] += c["bi"] != p["bi"] or c["uni"] != p["uni"]
                    counts["schwaDelta"] += c["schwas"] - p["schwas"]
                    returned_slot = c.get("returnedSlot")
                    if returned_slot is not None:
                        counts["returnedAdded"] += 1
                        assert c["root"][returned_slot].get("stress") == "ˌ"
                        counts[f"returnedAddedSlot/{returned_slot}/{'+'.join(c['root'][returned_slot]['nucleus'])}"] += 1
                    counts["proposalAdded"] += bool(added)
                    counts["proposalAddedSurvivedWriter"] += any(c["root"][i].get("stress") == "ˌ" for i in added)
                    for i in added:
                        counts[f"proposalAddedSlot/{i}/{'+'.join(placed[i][1])}"] += 1
                    if c["bi"] is not None and p["bi"] is not None:
                        counts["scored"] += 1
                        counts["uciDelta"] += c["bi"] - p["bi"]
                    for field, left, right in (
                        ("letters", len(a["spelling"]), len(c["spelling"])),
                        ("rootLetters", a["rootLengths"]["letters"], c["rootLengths"]["letters"]),
                        ("rootPhones", a["rootLengths"]["phonemes"], c["rootLengths"]["phonemes"]),
                    ):
                        counts[f"A-C/{field}/{right-left:+d}"] += 1
        print("operation pairs", stem, flush=True)
    out.write_text(json.dumps(dict(capacity=capacities, operations=operations), ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    tally_operations(*map(Path, sys.argv[1:]))
