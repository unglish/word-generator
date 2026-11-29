"""Apply the registered gates and produce a compact, reproducible decision."""
from pathlib import Path
import json
import sys


def read(path):
    return json.loads(path.read_text())


def assert_writer_legal(directory):
    legality = read(directory / "writer-legality.json")["strata"]
    forbidden = {"edge/unaccounted", "flag/primary", "flag/secondary", "flag/onset-coda",
                 "flag/onset-nucleus", "flag/nucleus-coda", "flag/following-onset", "flag/unknown-nucleus"}
    assert all(not any(scope.get(key) for key in forbidden) for scope in legality.values()), "writer invariant"


def compare(directory, best=None):
    summary = read(directory / "summary.json")
    counts = read(directory / "rime-fit.json")["populations"]
    verdict = summary["decisions"]["C"]
    assert_writer_legal(directory)
    assert read(directory / "surface-coverage.json"), "incomplete surface verification"
    placement = {}
    rhythm = {}
    for n in (2, 3, 4):
        prefix = f"rhythm/{n}/"
        populations = {
            "dictionary": counts["dictionary/inferred"]["counts"],
            **{arm: counts[f"production/lexicon-bare/{arm}/inferred"]["counts"] for arm in ("A", "B", "P", "C")},
        }
        rate = lambda c, key: 100 * c.get(prefix + key + "secondary", 0) / c[prefix + key + "total"]
        truth = rate(populations["dictionary"], "")
        entry = rhythm[n] = {}
        for label, row in populations.items():
            total = row[prefix + "total"]
            retained = row.get(prefix + "secondary", 0)
            entry[label] = dict(total=total, retained=retained, rate=rate(row, ""), gap=abs(rate(row, "")-truth))
            if label != "dictionary":
                entry[label]["seed"] = {
                    str(i): dict(total=row[f"{prefix}fold/{i}/total"], rate=rate(row,f"fold/{i}/"),
                            gap=abs(rate(row, f"fold/{i}/")-truth)) for i in range(15)
                }
        placement[n] = {
            label: {k.removeprefix(prefix): v for k, v in row.items()
                    if k.startswith(prefix) and "/fold/" not in k} for label, row in populations.items()
        }
    best_label = "P"
    if best is not None:
        current = read(directory / "run-manifest.json")
        previous = read(best / "run-manifest.json")
        assert current["role"] == previous["role"] == "tuning"
        assert current["seedSHA256"] == previous["seedSHA256"]
        accepted = read(best / "decision.json")
        assert accepted["advancement"]["advance"], best
        best_label = best.name
        for n in rhythm:
            rhythm[n][best_label] = accepted["rhythm"][str(n)]["C"]
    groups = (3, 4)
    driving = max(groups, key=lambda n: rhythm[n][best_label]["gap"])
    shrunk = {n: rhythm[n][best_label]["gap"] - rhythm[n]["C"]["gap"] for n in groups}
    wins = sum(
        rhythm[driving]["C"]["seed"][str(i)]["gap"] < rhythm[driving][best_label]["seed"][str(i)]["gap"]
        for i in range(15)
    )
    worst_delta = rhythm[driving][best_label]["gap"] - max(rhythm[n]["C"]["gap"] for n in groups)
    all_bands = all(rows["C"]["gap"] <= 5 for rows in rhythm.values())
    advance = verdict["qualifies"] and worst_delta >= 1 and min(shrunk.values()) >= 0 and wins >= 12
    production = {}
    for group, dataset in summary["datasets"].items():
        q = dataset["pairs"]["A-C"]["poly"]
        production[group] = dict(**summary["checks"][group]["C"], scored=q["scored"], seedMeans=q["foldMeans"],
                                 seedScored=q["foldScored"], interval95=q["foldInterval95"])
    return dict(quality=production, gates=verdict["gate"], writerProvenance=True, rhythm=rhythm,
                placement=placement, allBands=all_bands, bestComparator=best_label,
                advancement=dict(advance=advance, driving=driving, shrink=shrunk, seedWins=wins, worstGapImprovement=worst_delta),
                milestone=verdict["qualifies"] and all(rhythm[n]["C"]["gap"] <= rhythm[n]["A"]["gap"] for n in groups),
                qualifies=advance and all_bands, minProductionGain=verdict["worstProductionDelta"])


if __name__ == "__main__":
    directory = Path(sys.argv[1])
    decision = compare(directory, Path(sys.argv[2]) if len(sys.argv) > 2 else None)
    (directory / "decision.json").write_text(json.dumps(decision, indent=2) + "\n")
    print(json.dumps({k: v for k, v in decision.items() if k not in {"rhythm", "placement"}}, indent=2))
