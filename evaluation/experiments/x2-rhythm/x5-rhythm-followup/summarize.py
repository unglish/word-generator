#!/usr/bin/env python3
import argparse
import gzip
import itertools
import json
import math
import random
import statistics as st
from contextlib import ExitStack
from collections import Counter, defaultdict
from pathlib import Path


def load(path):
    return json.loads(path.read_text())


class Pair:
    def __init__(self):
        self.eligible = []
        self.a = []
        self.b = []
        self.n = 0
        self.changed = 0
        self.unigrams = []
        self.schwa = [0, 0]
        self.phones = [0, 0]
        self.folds = defaultdict(list)

    def add(self, a, b, fold):
        self.n += 1
        self.changed += a["ipa"] != b["ipa"]
        for i, word in enumerate((a, b)):
            self.schwa[i] += word["schwas"]
            self.phones[i] += word["phones"]
        if a["uni"] is not None and b["uni"] is not None:
            self.unigrams.append(b["uni"] - a["uni"])
        if a["bi"] is None or b["bi"] is None:
            return
        delta = b["bi"] - a["bi"]
        self.eligible.append(delta)
        self.a.append(a["bi"])
        self.b.append(b["bi"])
        self.folds[fold].append(delta)

    def summary(self):
        diffs = self.eligible
        fold_mean = {k: st.mean(v) for k, v in sorted(self.folds.items())}
        uncertainty = None
        if len(fold_mean) == 15:
            center = st.mean(fold_mean.values())
            half_width = 2.144787 * st.stdev(fold_mean.values()) / math.sqrt(15)
            uncertainty = [center - half_width, center + half_width]
        return dict(
            keys=self.n, scored=len(diffs), changedIpa=self.changed,
            wins=sum(d > 0 for d in diffs), losses=sum(d < 0 for d in diffs),
            ties=sum(d == 0 for d in diffs), mean=st.mean(diffs) if diffs else None,
            medians=[st.median(self.a), st.median(self.b)] if diffs else None,
            meanUnigram=st.mean(self.unigrams) if self.unigrams else None,
            foldMeans=fold_mean, foldScored={k: len(v) for k, v in sorted(self.folds.items())},
            foldInterval95=uncertainty,
            schwa=[s/p if p else None for s, p in zip(self.schwa, self.phones)],
        )


class Arm:
    def __init__(self):
        self.metadata = Counter()
        self.counts = Counter()
        self.row_counts = Counter()
        self.perf = {}

    def row(self, word):
        hist = self.row_counts
        hist["words"] += 1
        hist["phones"] += word["phones"]
        hist["schwas"] += word["schwas"]
        hist["letters"] += len(word["spelling"])
        hist["poly"] += word["syllables"] > 1
        hist["plannedSecondary"] += "ˌ" in word["template"]
        hist["retainedSecondary"] += word["retainedSecondary"]
        hist["retainedSecondarySlots"] += sum(s.get("stress") == "ˌ" for s in word["root"])
        hist[f"morph/{word['morphology']}"] += 1
        hist[f"rootLength/{word['syllables']}"] += 1
        hist[f"scoring/{word['eligible']}"] += 1

    def summary(self):
        c, m, hist = self.counts, self.metadata, self.row_counts
        n = m["words"]
        assert n == hist["words"] == c["selected/attempts"]
        assert sum(c[f"state/{status}"] for status in ("exact", "relaxed", "fallback")) == n
        executed = sum(int(key.split("/")[-1]) * freq for key, freq in c.items() if key.startswith("attempt-count/"))
        assert executed == c["all/attempts"]
        survival = {}
        for stage in ("deliveredWriter", "deliveredSurface", "deliveredSurfaceStrict"):
            key = f"{stage}/overall"
            survival[stage] = [c[key + "/net/same"], c[key + "/slots"]]
        rime_rules = ("onset-coda", "onset-nucleus", "nucleus-coda", "following-onset", "unknown-nucleus")
        stages = ("rawRootSelection", "generateSyllables", "repairStressedNuclei", "repairNucleusWordPositions",
                  "alternateUnstressedRootNuclei", "generateWrittenForm", "generatePronunciation")
        return dict(
            words=n, attempts=executed, meanAttempts=executed/n,
            lateFallback=c["state/fallback"]/n, fallbackCount=c["state/fallback"],
            uniqueSpelling=m["uniqueWritten"]/n, uniquePronunciation=m["uniqueIpa"]/n,
            uniqueSpellingCount=m["uniqueWritten"], uniquePronunciationCount=m["uniqueIpa"],
            rawSurvival=survival,
            observedStages={scope: {stage: [c[f"{scope}/{stage}/survived"], c[f"{scope}/{stage}/slots"]]
                                    for stage in stages} for scope in ("first", "all", "selected")},
            firstChange={key.removeprefix("first-change/"): freq for key, freq in c.items()
                         if key.startswith("first-change/")},
            writerRimeViolations=sum(c[f"deliveredWriter/overall/violations/{rule}"] for rule in rime_rules),
            writerEdgeFlags=c["deliveredWriter/overall/violations/edge"],
            writerPrimaryFlags=c["deliveredWriter/overall/violations/primary"],
            writerSecondaryFlags=c["deliveredWriter/overall/violations/secondary"],
            lettersMean=hist["letters"]/n, phonesMean=hist["phones"]/n,
            hist=hist, attemptsAndRepairCounts=c,
        )


def compare(dataset, perf):
    base = dataset["arms"]["A"]
    out = {}
    for label, other in dataset["arms"].items():
        pair = dataset["pairs"].get(f"A-{label}")
        if not pair:
            continue
        q = pair["poly"]
        rates = lambda x: x["rawSurvival"]["deliveredSurface"][0] / x["rawSurvival"]["deliveredSurface"][1]
        result = {
            "quality": q["mean"],
            "positiveSeeds": sum(x > 0 for x in q["foldMeans"].values()),
            "retryChange": other["meanAttempts"] / base["meanAttempts"] - 1,
            "fallbackChange": other["lateFallback"] - base["lateFallback"],
            "spellingUniquenessChange": other["uniqueSpelling"] - base["uniqueSpelling"],
            "pronunciationUniquenessChange": other["uniquePronunciation"] - base["uniquePronunciation"],
            "writerRimeViolationsChange": other["writerRimeViolations"] - base["writerRimeViolations"],
            "throughputChange": perf.get(label) if perf else None,
        }
        if label in "CD" and "B" in dataset["arms"]:
            result["vsLateSurvival"] = rates(other) - rates(dataset["arms"]["B"])
            result["vsLateQuality"] = dataset["pairs"][f"B-{label}"]["poly"]["mean"]
        out[label] = result
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("cohorts", type=Path)
    parser.add_argument("performance", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--blind", type=Path)
    parser.add_argument("--presets", type=Path)
    parser.add_argument("--preset-performance", type=Path)
    args = parser.parse_args()
    assert bool(args.presets) == bool(args.preset_performance)
    datasets = {}
    trial_arms = set()
    checksums = Counter()
    blind = {}
    replay_count = 0
    for path in sorted(args.cohorts.glob("*.jsonl.gz")):
        stem = path.name.removesuffix(".jsonl.gz")
        meta = load(path.with_name(stem + ".json"))
        preset = None
        if args.presets:
            preset = load(args.presets / (stem + ".json"))
            assert all(meta[key] == preset[key] for key in ("cell", "profile", "seed", "fold", "count", "reference"))
            trial_arms.update(meta["arms"])
            meta["arms"] = {**preset["arms"], **meta["arms"]}
        key = (meta["cell"], meta["profile"])
        folds, arms, pairs = datasets.setdefault(key, (set(), defaultdict(Arm), defaultdict(lambda: defaultdict(Pair))))
        fold = meta["fold"]
        assert fold not in folds
        folds.add(fold)
        for label, arm in meta["arms"].items():
            state = arms[label]
            state.metadata.update(words=meta["count"], uniqueWritten=arm["uniqueWritten"], uniqueIpa=arm["uniqueIpa"])
            state.counts.update(arm["counts"])
        examples = load(path.with_name(stem + ".replays.json"))
        replay_count += len(examples)
        with ExitStack() as stack:
            f = stack.enter_context(gzip.open(path, "rt"))
            p = stack.enter_context(gzip.open(args.presets / path.name, "rt")) if preset else None
            for draw, line in enumerate(f):
                row = json.loads(line)
                if p:
                    earlier = json.loads(next(p))
                    assert earlier["key"] == row["key"] and earlier["draw"] == row["draw"]
                    row["arms"] = {**earlier["arms"], **row["arms"]}
                assert row["draw"] == draw
                assert len(row["key"]) == 16
                for label, arm in row["arms"].items():
                    arms[label].row(arm)
                    checksums[(*key, fold, label)] += len(arm["spelling"])
                for (left, a), (right, b) in itertools.combinations(row["arms"].items(), 2):
                    if args.presets and (right not in trial_arms or left not in ("A", "B")):
                        continue
                    d = pairs[f"{left}-{right}"]
                    length = "poly" if a["syllables"] >= 2 else "mono"
                    same = "same-attempt" if a["selected"] == b["selected"] else "winner-switch"
                    planned = bool("ˌ" in b["template"])
                    secondary = b["retainedSecondary"]
                    groups = ["all", length, same, f"{length}/{same}", f"{length}/len{a['syllables']}",
                              f"{length}/morph-{a['morphology']}", f"{length}/planned-secondary-{planned}",
                              f"{length}/retained-secondary-{secondary}",
                              f"{length}/{same}/retained-secondary-{secondary}"]
                    for group in groups:
                        d[group].add(a, b, fold)
                if args.blind and key[0] == "production" and draw in (0, 101, 503, 997):
                    blind[f"{meta['profile']}/{fold}/{draw}"] = row
        assert draw + 1 == meta["count"]
        print("paired score", stem, flush=True)
    perf_rows = load(args.performance)
    preset_perf = load(args.preset_performance) if args.preset_performance else []
    for timing in perf_rows:
        key = (timing["cell"], timing["profile"], timing["round"], timing["arm"])
        assert timing["checksum"] == checksums[key], key
    scores = {}
    checks = {}
    for (cell, profile), (folds, arms, pairs) in datasets.items():
        assert folds == set(range(15))
        timed_folds = set(range(5))
        group = f"{cell}/{profile}"
        perf = defaultdict(dict)
        for row in perf_rows:
            if (row["cell"], row["profile"]) == (cell, profile):
                perf[row["arm"]][row["round"]] = row["wordsPerSecond"]
        assert set(perf) == {"A", "C"} and all(set(x) == timed_folds for x in perf.values())
        changes = {arm: st.median(perf[arm][fold]/perf["A"][fold] - 1 for fold in timed_folds) for arm in perf}
        if preset_perf:
            previous = defaultdict(dict)
            for row in preset_perf:
                if (row["cell"], row["profile"]) == (cell, profile):
                    previous[row["arm"]][row["round"]] = row["wordsPerSecond"]
            for arm in set(arms) - set(perf):
                perf[arm] = previous[arm]
                changes[arm] = st.median(previous[arm][fold]/previous["A"][fold] - 1 for fold in folds)
        assert set(perf) <= set(arms)
        item = {
            "arms": {arm: value.summary() for arm, value in arms.items()},
            "pairs": {pair: {s: p.summary() for s, p in split.items()} for pair, split in pairs.items()},
            "performance": {"wpsMedian": {arm: st.median(wps.values()) for arm, wps in perf.items()}, "pairedChanges": changes},
        }
        scores[group] = item
        checks[group] = compare(item, changes)
    decisions = {}
    for arm in ("C",):
        if trial_arms and arm not in trial_arms:
            continue
        prod = [arms[arm] for group, arms in checks.items() if group.startswith("production/")]
        control = [arms[arm] for group, arms in checks.items() if group.startswith("control/")]
        quality = [r["quality"] for r in prod]
        gate = {
            "productionQuality": all(r["quality"] >= 0.5 and r["positiveSeeds"] >= 12 for r in prod),
            "controlQuality": all(r["quality"] >= -0.5 for r in control),
            "fallback": all(r["fallbackChange"] <= 0.01 for r in prod),
            "retries": all(r["retryChange"] <= 0.05 for r in prod),
            "diversity": all(min(r["spellingUniquenessChange"], r["pronunciationUniquenessChange"]) >= -0.01 for r in prod),
            "legality": all(r["writerRimeViolationsChange"] <= 0 for r in prod),
            "perf": all(r["throughputChange"] >= -0.10 for r in prod),
        }
        if arm in "CD" and "vsLateSurvival" in prod[0]:
            gate["survivalVsLate"] = all(r["vsLateSurvival"] >= 0.02 for r in prod)
            gate["qualityVsLate"] = all(r["vsLateQuality"] >= -0.5 for r in prod)
        decisions[arm] = dict(gate=gate, qualifies=all(gate.values()),
                              directionalFloor=min(quality) >= 0 and max(quality) >= 0.25,
                              worstProductionDelta=min(quality))
    ranking = sorted([arm for arm, row in decisions.items() if row["qualifies"]],
                     key=lambda arm: decisions[arm]["worstProductionDelta"], reverse=True)
    finalist = None
    if ranking:
        top = decisions[ranking[0]]["worstProductionDelta"]
        finalist = min(arm for arm in ranking if top - decisions[arm]["worstProductionDelta"] <= 0.1)
    result = dict(cohortReplays=replay_count, datasets=scores, checks=checks, decisions=decisions, finalist=finalist)
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    if args.blind:
        rng = random.Random(0x58325836)
        rows, answer = [], {}
        for order, (source, example) in enumerate(sorted(blind.items()), 1):
            items = list(example["arms"].items())
            rng.shuffle(items)
            rows.append(f"| {order} | " + " | ".join(f"{arm['spelling']} /{arm['ipa']}/" for _, arm in items) + " |")
            answer[order] = {"source": source, "key": example["key"], "order": [label for label, _ in items]}
        n = len(next(iter(answer.values()))["order"])
        headings = " | ".join(f"Option {i}" for i in range(1, n + 1))
        args.blind.write_text("# Blind reading set\n\nEach row uses the same draw from the generators being compared. "
                              "Read each pronunciation aloud from its IPA, then record the option that sounds most natural, "
                              "or a tie. Open the answer key after recording all preferences.\n\n"
                              f"| Group | {headings} |\n| " + " | ".join(["---"] * (n + 1)) + " |\n"
                              + "\n".join(rows) + "\n")
        args.blind.with_suffix(".key.json").write_text(json.dumps(answer, indent=2) + "\n")


if __name__ == "__main__":
    main()
