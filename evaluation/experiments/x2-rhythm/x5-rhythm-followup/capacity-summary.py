"""Aggregate the archived development's replayed opportunity counts and calibrations."""
from collections import defaultdict, Counter
import json
from pathlib import Path

from baseline import dictionary

ROOT = Path(__file__).resolve().parent
ARCHIVE = ROOT.parent / "x5-rhythm"


def read(path):
    return json.loads(path.read_text())


def group_replays():
    groups = defaultdict(Counter)
    fits = read(ARCHIVE / "topup-fit.json")
    for path in sorted((ROOT / "historical-capacity").glob("lexicon-*.json")):
        for key, counts in read(path)["cells"].items():
            profile, fold, morph, split, n, primary = key.split("/")
            cell = groups[profile, morph, split, n, primary, int(fold)]
            cell.update(counts)
    assert {key[-1] for key in groups} == set(range(5))
    assert {key[0] for key in groups} == {"lexicon-bare", "lexicon-default"}
    return groups, fits


def verdict(groups, fits):
    results = {}
    original = read(ARCHIVE / "topup-capacity.json")
    for profile in ("lexicon-bare", "lexicon-default"):
        for morphology in ("bare", "affixed"):
            for split in ("supplied", "inferred"):
                for n in ("2", "3", "4"):
                    keys = [(p, f) for p, f in {(key[-2], key[-1]) for key in groups}
                            if (profile, morphology, split, n, p, f) in groups]
                    if not keys:
                        continue
                    rows = {f"{p}/{f}": groups[profile, morphology, split, n, p, f] for p, f in keys}
                    totals = sum(rows.values(), Counter())
                    predicted = sum(
                        totals_for_fold.get("archived/roots", 0) * fits[str(f)][n+"/"+p]["probability"]
                        for p, f in keys if (n+"/"+p) in fits[str(f)]
                        for totals_for_fold in [rows[f"{p}/{f}"]]
                    )
                    total, retained = totals["roots"], totals["retained"]
                    result = dict(
                        total=total, retained=retained, archivedFitExpected=(retained+predicted)/total,
                        ceilings={category: (retained+totals[category+"/roots"])/total
                                  for category in ("archived", "returned-full", "returned-inert")},
                        opportunity={k: v for k,v in totals.items() if not k.startswith("slot/")},
                        placement=Counter({k: v for k,v in totals.items() if k.startswith("slot/")}),
                        byPrimaryAndFold=rows,
                    )
                    results["/".join([profile, morphology, split, n])] = result
                    if profile == "lexicon-bare" and morphology == "bare" and split == "supplied":
                        frozen = original[f"5/{n}"]
                        assert (total, retained, totals["archived/roots"]) == (
                            frozen["total"], frozen["retained"], frozen["addable"])
                        print(n, "matched archived denominators", total, retained, totals["archived/roots"],
                              result["ceilings"])
    return results


def calibrate(groups, fits, capability):
    ref = dictionary()
    table, evidence = {}, {}
    for omitted in range(6):
        output = table[str(omitted)] = {}
        for n in (2, 3, 4):
            data = {p: sum((counter for (profile, morph, split, length, primary, fold), counter in groups.items()
                           if profile == "lexicon-bare" and morph == "bare" and split == "supplied" and int(length) == n
                           and int(primary) == p and fold != omitted), Counter()) for p in range(n)}
            total = sum(count["roots"] for count in data.values())
            marked = sum(count["retained"] for count in data.values())
            rates = {}
            d = ref[str(n)]
            for p in range(n):
                rates[p] = sum(v for k,v in d.items() if k.startswith("template/") and k[9:].find("1") == p and "2" in k[9:]) / d[f"primary/{p}"]
            addable = lambda p: data[p][capability+"/roots"]
            def additions(p, shift):
                return min(addable(p), max(0, (rates[p]+shift) * data[p]["roots"] - data[p]["retained"]))
            low, high = -1, 1
            for _ in range(40):
                mid = (low + high) / 2
                if marked + sum(additions(p, mid) for p in range(n)) < total * d["secondary"]/d["n"]:
                    low = mid
                else:
                    high = mid
            for p in range(n):
                key = f"{n}/{p}"
                output[key] = dict(weights=fits[str(omitted)][key]["weights"],
                                   probability=additions(p, high)/addable(p) if addable(p) else 0)
            evidence[f"{omitted}/{n}"] = dict(total=total, retained=marked,
                support={p: {"retained": data[p]["retained"], "eligible": addable(p), "roots": data[p]["roots"]} for p in range(n)},
                predicted=(marked + sum(additions(p, high) for p in range(n)))/total)
    return table, evidence


if __name__ == "__main__":
    import sys
    groups, fits = group_replays()
    result = verdict(groups, fits)
    (ROOT / "archived-capacity.json").write_text(json.dumps(result,ensure_ascii=False) + "\n")
    if len(sys.argv) > 1:
        capability = sys.argv[1]
        assert capability in ("returned-full", "returned-inert")
        table, evidence = calibrate(groups, fits, capability)
        (ROOT / f"{capability}-fit.json").write_text(json.dumps(table, indent=2) + "\n")
        (ROOT / f"{capability}-fit-support.json").write_text(json.dumps(evidence, indent=2) + "\n")
