"""Report rhythm gates and placement, with per-fold pairing checked against A."""
import argparse
from collections import Counter, defaultdict
import gzip
from itertools import zip_longest
import json
from pathlib import Path

from baseline import OLD, dictionary, production_bare

def load(path):
    return json.loads(path.read_text())

def stress_stats(data, arm, reference):
    def rate(row, field):
        return row[field] / row["n"] * 100
    metrics = {}
    for length in "234":
        row = data[f"{arm}/all/{length}"]
        target = rate(reference[length], "secondary")
        final = rate(row, "secondary")
        metrics[length] = {
            "n": row["n"], "reference": target, "planned": rate(row, "planned"), "retained": final,
            "gap": abs(final-target),
            "foldGap": {fold: abs(rate(data[f"{arm}/{fold}/{length}"], "secondary")-target) for fold in range(5)},
        }
    return metrics

def placement(rimes, label, length):
    result = {}
    for group in ("inferred", "supplied"):
        population = rimes.get(f"{label}/{group}")
        if population is None:
            continue
        counts = population["counts"]
        prefix = f"rhythm/{length}/"
        result[group] = {key.removeprefix(prefix): n for key, n in counts.items() if key.startswith(prefix)}
    return result

def transitions(cohorts):
    by_cell = defaultdict(Counter)
    phase_order = ["applyStress", "repairNucleusWordPositions", "x2SecondaryPlacement",
                   "alternateUnstressedRootNuclei"]
    for path in sorted(cohorts.glob("*.jsonl.gz")):
        stem = path.name.removesuffix(".jsonl.gz")
        meta = load(path.with_name(stem + ".json"))
        with gzip.open(path, "rt") as f:
            for line in f:
                row = json.loads(line)["arms"]["C"]
                counts = by_cell[f"{meta['cell']}/{meta['profile']}/{row['syllables']}"]
                counts["n"] += 1
                phases = row["stressStages"]
                for phase in phase_order:
                    for i, (mark, nucleus, coda_count) in enumerate(phases.get(phase, [])):
                        if mark == "ˌ":
                            counts[f"{phase}/slot{i}/{'closed' if coda_count else 'open'}/{'-'.join(nucleus)}"] += 1
                stages = {name: {i for i, (mark, _, _) in enumerate(slots) if mark == "ˌ"}
                          for name, slots in phases.items()}
                planned = stages["applyStress"]
                repaired = stages["repairNucleusWordPositions"]
                chosen = stages.get("x2SecondaryPlacement", repaired)
                current = {i for i, slot in enumerate(row["root"]) if slot.get("stress") == "ˌ"}
                for stage, slots in [("planned",planned), ("repaired",repaired), ("placed",chosen), ("retained",current)]:
                    counts[stage] += bool(slots)
                counts["plannedSlotsLostInRepair"] += len(planned-repaired)
                counts["placedSlotsLostAtWriter"] += len(chosen-current)
                counts["writerSlotsAddedAfterPlacement"] += len(current-chosen)
        print("stress transitions", stem, flush=True)
    return by_cell

def compare_operations(cohorts, baseline_dir):
    """Check full 64-bit pairing and root lengths, and locate changed phone scores."""
    effects = defaultdict(Counter)
    changes = defaultdict(Counter)
    for path in sorted(cohorts.glob("*.jsonl.gz")):
        stem = path.name.removesuffix(".jsonl.gz")
        meta = load(path.with_name(stem + ".json"))
        with gzip.open(path, "rt") as fresh, gzip.open(baseline_dir/path.name, "rt") if baseline_dir else gzip.open(path, "rt") as old:
            for x, y in zip_longest(fresh, old):
                a, b = json.loads(x), json.loads(y)
                assert (a["key"], a["draw"]) == (b["key"], b["draw"])
                cand, base = a["arms"]["C"], b["arms"]["A"]
                previous = b["arms"]["C"] if baseline_dir else base
                assert cand["syllables"] == base["syllables"]
                assert cand["morphology"] == base["morphology"]
                group = f"{meta['cell']}/{meta['profile']}"
                counts = changes[group]
                for name, left, right in [
                    ("letters", len(base["spelling"]), len(cand["spelling"])),
                    ("rootLetters",base["rootLengths"]["letters"],cand["rootLengths"]["letters"]),
                    ("rootPhones",base["rootLengths"]["phonemes"],cand["rootLengths"]["phonemes"]),
                ]:
                    counts[f"{name}/{right-left:+d}"] += 1
                if cand["bi"] is None or previous["bi"] is None:
                    continue
                get_slots = lambda r: {i for i,s in enumerate(r["root"]) if s.get("stress") == "ˌ"}
                old_slots, new_slots = get_slots(previous), get_slots(cand)
                left = ",".join(map(str,sorted(old_slots))) or "-"
                right = ",".join(map(str,sorted(new_slots))) or "-"
                primary = next((i for i,s in enumerate(cand["root"]) if s.get("stress") == "ˈ"), -1)
                key = f"{group}/len{cand['syllables']}/primary{primary}/{left}>{right}"
                tally = effects[key]
                tally["pairs"] += 1
                tally["uciSum"] += cand["bi"]-previous["bi"]
                tally["winnerSwitch"] += cand["selected"] != previous["selected"]
                tally["schwaDifference"] += cand["schwas"]-previous["schwas"]
                tally["phoneChange"] += cand["bigramRaw"] != previous["bigramRaw"]
        print("operation pairs", stem, flush=True)
    return dict(lengthChanges=changes, effects=effects)

def main():
    p = argparse.ArgumentParser()
    p.add_argument("trial", type=Path)
    p.add_argument("--best", type=Path)
    args = p.parse_args()
    trial, best = args.trial, args.best
    score = load(trial/"summary.json")
    is_confirmation = load(trial/"variant.json")["confirmation"]
    cohorts = trial/"cohorts"
    old = OLD/"results/development"
    ref = dictionary()
    generated = production_bare(cohorts)
    preset = generated if is_confirmation else production_bare(old)
    a = stress_stats(preset, "A", ref)
    c = stress_stats(generated, "C", ref)
    old_c = None if is_confirmation else stress_stats(preset, "C", ref)
    current_best = load(best/"metrics.json")["candidate"] if best else old_c
    gates = score["decisions"]["C"]["gate"]
    legality = load(trial/"writer-legality.json")["strata"]
    gates["writerStressAndEdgeProvenance"] = all(not any(
        counts.get(k) for k in ("edge/unaccounted","flag/primary","flag/secondary","flag/onset-coda",
                                "flag/onset-nucleus","flag/nucleus-coda","flag/following-onset","flag/unknown-nucleus"))
        for counts in legality.values())
    assert gates["writerStressAndEdgeProvenance"], "Legality invariant failed. Exclude this trial from quality ranking."
    rimes = load(trial/"rime-fit.json")["populations"]
    baseline_rimes = rimes if is_confirmation else load(Path(__file__).with_name("baseline-rimes.json"))["populations"]
    for l, metrics in c.items():
        assert ref[l]["n"] == rimes["dictionary/inferred"]["counts"][f"rhythm/{l}/total"]
        assert ref[l]["secondary"] == rimes["dictionary/inferred"]["counts"][f"rhythm/{l}/secondary"]
        for label, series, scope in [("C", c, rimes), ("A", a, baseline_rimes), ("C", old_c, baseline_rimes)]:
            if series is None:
                continue
            counts = scope[f"production/lexicon-bare/{label}/inferred"]["counts"]
            prefix = f"rhythm/{l}"
            entry = series[l]
            def rate(group):
                return 100 * counts.get(group+"/secondary", 0) / counts[group+"/total"]
            entry["suppliedN"] = entry["n"]
            entry["suppliedRetained"] = entry["retained"]
            entry["n"] = counts[prefix+"/total"]
            entry["retained"] = rate(prefix)
            entry["gap"] = abs(rate(prefix)-entry["reference"])
            entry["foldGap"] = {fold: abs(rate(f"{prefix}/fold/{fold}")-entry["reference"]) for fold in range(5)}
    at_least_a = all(c[l]["gap"] <= a[l]["gap"] for l in "34")
    in_band = all(c[l]["gap"] <= 5 for l in "234")
    improvement = None
    if current_best:
        worst = max(current_best[l]["gap"] for l in "34")
        driven = [l for l in "34" if current_best[l]["gap"] == worst]
        points = worst-max(c[l]["gap"] for l in "34")
        fold_wins = {l: sum(c[l]["foldGap"][f] < previous
                            for f, previous in enumerate(current_best[l]["foldGap"].values()))
                     for l in driven}
        no_regression = all(c[l]["gap"] <= current_best[l]["gap"] for l in "34")
        improvement = dict(points=points, foldWins=fold_wins, noRegression=no_regression,
                           rankAdvance=all(gates.values()) and no_regression and points>=1 and min(fold_wins.values())>=4)
    compact = {
        "incumbent":a, "presetC":old_c, "candidate":c, "gates":gates, "atLeastIncumbent":at_least_a,
        "inAllBands":in_band, "improvement":improvement,
        "quality": {g: item["C"] for g,item in score["checks"].items()},
        "performance": {g: item["performance"] for g,item in score["datasets"].items()},
        "placement": {l: {
            "dictionary": placement(rimes,"dictionary",l),
            "A": placement(baseline_rimes,"production/lexicon-bare/A",l),
            "candidate": placement(rimes,"production/lexicon-bare/C",l),
            **({"originalC": placement(baseline_rimes,"production/lexicon-bare/C",l)} if old_c else {}),
        } for l in "234"},
        "phaseEvents":transitions(cohorts),
        **compare_operations(cohorts, None if is_confirmation else old),
    }
    (trial/"metrics.json").write_text(json.dumps(compact, indent=2)+"\n")
    print(json.dumps({k:compact[k] for k in ("candidate","gates","quality","atLeastIncumbent","inAllBands","improvement")},indent=2))

if __name__ == "__main__":
    main()
