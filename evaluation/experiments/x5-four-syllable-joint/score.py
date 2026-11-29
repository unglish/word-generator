from collections import Counter
from pathlib import Path
from statistics import mean, median, stdev
import json
import sys

ROOT = Path(__file__).resolve().parent
directory = ROOT / sys.argv[1]
read = lambda path: json.loads(path.read_text())
fit = read(ROOT/"contour-fit.json")
ordinary = sorted(fit["distributions"]["pooled"])
tc = 2.1447866879169273

def interval(values):
    center = mean(values)
    radius = tc * stdev(values) / len(values)**0.5
    return dict(blockMean=center, low=center-radius, high=center+radius)

def extract(counts, label):
    return {k.removeprefix(label): n for k, n in counts.items() if k.startswith(label)}

def rhythm(counts, label):
    metrics = {}
    def metric(name, n, denom):
        metrics[name] = dict(n=n, denominator=denom, pct=100*n/denom if denom else None)

    for length in (2, 3, 4):
        d = extract(counts, f"{label}/{length}/contour/")
        total = sum(d.values())
        ordinary_n = sum(v for k, v in d.items() if k.count("1") == 1 and k.count("2") <= 1)
        with_second = sum(v for k, v in d.items() if "2" in k)
        metric(f"secondary/{length}", with_second, total)
        if length != 4:
            continue
        secondary_slots = sum(k.count("2") * n for k, n in d.items())
        for k in ordinary:
            metric("contour/" + k, d.get(k, 0), total)
            metric("ordinary-contour/" + k, d.get(k, 0), ordinary_n)
        for i in range(4):
            metric(f"primary/{i+1}", sum(v for k,v in d.items() if k[i] == "1"), total)
            secondary = sum(v for k,v in d.items() if k[i] == "2")
            metric(f"secondarySlot/{i+1}", secondary, secondary_slots)
            metric(f"secondaryIncidence/{i+1}", secondary, total)
        adjacent = sum(v for k,v in d.items() if "2" in k and any(
            k[i] in "12" and k[i+1] in "12" for i in range(3)))
        metric("adjacency", adjacent, with_second)
        metric("adjacencyUnconditional", adjacent, total)
        metric("ordinaryCoverage", ordinary_n, total)
        metric("noPrimary", sum(v for k,v in d.items() if k.count("1") == 0), total)
        metric("multiplePrimary", sum(v for k,v in d.items() if k.count("1") > 1), total)
        metric("multipleSecondary", sum(v for k,v in d.items() if k.count("2") > 1), total)
        metric("anyFirstSecondaryThirdPrimary", sum(v for k,v in d.items() if k[0] == "2" and k[2] == "1"), total)
        for k, v in d.items():
            if k not in ordinary:
                metric("extra/" + k, v, total)
    return metrics

dictionary = {label: rhythm(fit["counts"], label) for label in ("all", "fold0", "fold1", "fold2", "fold3", "fold4", "tion", "other-spelling")}
target = dictionary["all"]
gating = ["secondary/2", "secondary/3", "secondary/4", "adjacency"] + [
    k for k in target if k.startswith(("contour/", "primary/", "secondarySlot/"))]

def paired(rows, label):
    blocks = [{"block": r["block"], **r["pairs"].get(label, {"n":0,"delta":0,"wins":0,"ties":0,"losses":0})} for r in rows]
    n = sum(p["n"] for p in blocks)
    if not n:
        return {"n": 0, "blocks": blocks}
    samples = [p["delta"]/p["n"] for p in blocks if p["n"]]
    return dict(n=n, mean=sum(p["delta"] for p in blocks)/n, wins=sum(p["wins"] for p in blocks),
                ties=sum(p["ties"] for p in blocks), losses=sum(p["losses"] for p in blocks),
                positiveBlocks=sum(s > 0 for s in samples), interval=interval(samples) if len(samples) == 15 else None,
                blocks=blocks)

timings = [x for path in sorted(directory.glob("timing-[0-4].json")) for x in read(path)]
blocks = [read(p) for p in sorted(directory.glob("*-*-*-*.json"))]
assert len(blocks) == 60, f"Expected 60 complete shards, saw {len(blocks)}."
role=directory.name if directory.name in {"replication", "terminal"} else "development"
seeds = read(ROOT/f"{role}-seeds.json")
out = {"target": target, "dictionary": dictionary, "gatedRhythmMetrics": gating, "cells": {}}
for key in sorted({(r["target"], r["profile"]) for r in blocks}):
    cell, profile = key
    rows = sorted((r for r in blocks if (r["target"], r["profile"]) == key), key=lambda r:r["block"])
    assert [r["seed"] for r in rows] == seeds[profile]
    assert len({r["reference"] for r in rows}) == 1
    assert all(r["count"] == 12000 for r in rows)
    names = rows[0]["labels"]
    assert all(r["labels"] == names for r in rows)
    n = sum(r["count"] for r in rows)
    comparisons = {k: paired(rows,k) for k in sorted({k for r in rows for k in r["pairs"]})}
    groups = {}
    for arm in names:
        a = [r["arms"][arm] for r in rows]
        c = Counter()
        for shard in a:
            c.update(shard["counts"])
        root_lengths = sorted(int(k) for k in extract(c, "length/") if k.isdecimal())
        processed = sum(c[f"length/{i}"] for i in root_lengths)
        assert processed == n
        profile_rhythm = {prefix: rhythm(c,prefix) for prefix in
          ("inferred", "inferred-bare", "inferred-affixed", "supplied", "returned-bare", "returned-affixed", "returned-inferred-affixed")}
        diffs = {k: profile_rhythm["inferred"][k]["pct"] - target[k]["pct"] for k in gating}
        rime = {stage: 100*c[f"rime/{stage}/same"]/c["rime/slots"] for stage in ("writer","surface","surfaceStrict")}
        rime4 = {stage: 100*c[f"rime/4/{stage}/same"]/c["rime/4/slots"] for stage in ("writer","surface","surfaceStrict")}
        length = {i: dict(roots=c[f"length/{i}"],
          returned=c[f"returnedLength/{i}"],
          meanWritten=c[f"length/{i}/letters"]/c[f"length/{i}"],
          meanRootLetters=c[f"length/{i}/rootLetters"]/c[f"length/{i}"],
          meanRootPhones=c[f"length/{i}/phonemes"]/c[f"length/{i}"],
          attempts=c[f"length/{i}/executed"]/c[f"length/{i}"],
          fallback=100*c[f"length/{i}/accepted/fallback"]/c[f"length/{i}"],
          accepted=extract(c, f"length/{i}/accepted/"), selected=extract(c, f"length/{i}/winner/"))
          for i in root_lengths}
        speed = []
        for r in timings:
            if (r["target"],r["profile"],r["arm"]) != (cell,profile,arm):
                continue
            assert r["seed"] == rows[r["block"]]["seed"]
            assert r["checksum"] == rows[r["block"]]["arms"][arm]["benchmarkChecksum"], r
            speed.append(r["wps"])
        rhythms_by_block = [rhythm(shard["counts"], "inferred") for shard in a]
        groups[arm] = dict(n=n, rhythm=profile_rhythm, rhythmGap=diffs,
            rhythmInterval={k: interval([b[k]["pct"] for b in rhythms_by_block]) for k in gating},
            worstRhythmGap=max(abs(d) for d in diffs.values()), rime=rime, rimeFour=rime4, lengths=length,
            attempts=c["attempts/executed"]/n, pruned=c["attempts/pruned"], writerAttempts=c["attempt/writer"],
            surfaceAttempts=c["attempt/surface"], fallback=100*sum(c[f"length/{i}/accepted/fallback"] for i in root_lengths)/n,
            spellingUniqueness=100*sum(s["uniqueWritten"] for s in a)/n, ipaUniqueness=100*sum(s["uniqueIpa"] for s in a)/n,
            legality=extract(c,"writer/"), repairs=extract(c, "attempt/repair/"),
            actualEnding=extract(c, "fourRootEnding/"), returnedSuffix=extract(c,"fourReturned/"),
            endingTransition=extract(c,"shapeTransition/"), contourStages=extract(c, "rootStage/"),
            inferenceCoverage=extract(c,"inferred/unavailable/"), timings=speed, medianWps=median(speed) if speed else None,
            coverage=extract(c, "projection/"), pairCoverage=extract(c,"coverage/"), parity=c["outOfScope/exact"])
    for candidate in groups.values():
        if candidate["timings"]:
            candidate["pairedSpeedVsA"] = median(c/a-1 for c, a in zip(candidate["timings"], groups["A"]["timings"], strict=True))
            candidate["pairedSpeedVsStable"] = median(c/s-1 for c, s in zip(candidate["timings"], groups["C"]["timings"], strict=True))
    armgates = {}
    for arm in names[2:]:
        baseline, late, candidate = [groups[s] for s in ("A","B",arm)]
        quality = comparisons[f"{arm}-A/poly"]
        rime = candidate["rime"]["surface"]-late["rime"]["surface"]
        if cell == "production":
            armgates[arm] = {
                "quality": quality["mean"] >= 0.5,
                "positiveBlocks": quality["positiveBlocks"] >= 12,
                "lateQuality": comparisons[f"{arm}-B/poly"]["mean"] >= -0.5,
                "lateRime": rime >= 2.0,
                "fallback": candidate["fallback"]-baseline["fallback"] <= 1,
                "attempts": candidate["attempts"]/baseline["attempts"] <= 1.05,
                "diversity": all(candidate[k] - baseline[k] >= -1 for k in ("spellingUniqueness","ipaUniqueness")),
                "legality": all(not v or not k.startswith("unaccounted/") for k,v in candidate["legality"].items()),
                "speed": candidate["pairedSpeedVsA"] >= -0.10 if candidate["medianWps"] else None,
            }
            if arm != "C":
                four = comparisons[f"{arm}-C/root4"]
                armgates[arm]["fourOnlyNI"] = four["n"] >= 9000 and four["interval"]["low"] > -0.5
            if profile == "lexicon-bare":
                armgates[arm]["rhythm"] = candidate["worstRhythmGap"] <= 5
        else:
            armgates[arm] = {"control":quality["mean"] >= -0.5}
        armgates[arm]["scoreCoverage"] = (candidate["coverage"].get("yes") == n and
            (arm == "C" or not baseline["pairCoverage"].get(f"{arm}-C/poly/true/false")))
    out["cells"]["/".join(key)] = dict(arms=groups, pairs=comparisons, gates=armgates)

with (directory/"summary.json").open("w") as f:
    json.dump(out,f,indent=2)
    f.write("\n")

for key,cell in out["cells"].items():
    for arm in cell["arms"]:
        c = cell["arms"][arm]
        score = cell["pairs"].get(f"{arm}-A/poly", {})
        four = cell["pairs"].get(f"{arm}-C/root4", {})
        worst = sorted(c["rhythmGap"].items(), key=lambda kv:abs(kv[1]), reverse=True)[:4]
        print(key, arm, f"poly {score.get('mean',0):+.3f}", f"four vs C {four.get('mean',0):+.3f}",
              f"worst {worst}", cell["gates"].get(arm))
