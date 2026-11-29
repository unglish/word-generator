"""Lock candidate, scoring source, order and evidence before each holdout role."""
import argparse
import json
from pathlib import Path

from followup import ROOT, digest, source_hashes


CANDIDATES = {
    "stable-topup": {"fit": "original-topup-fit.json", "name": "stable", "complexity": (1, 1)},
    "returned-inert": {"fit": "returned-inert-fit.json", "name": "returned", "complexity": (3, 1)},
    "hybrid": {"fit": "hybrid-fit.json", "name": "hybrid", "complexity": (4, 2)},
}


def load(path):
    return json.loads(path.read_text())


def proofs(role, variants):
    evidence, qualifies = {}, {}
    for variant in variants:
        directory = ROOT / f"{role}-{CANDIDATES[variant]['name']}"
        decision = load(directory / "decision.json")
        manifest = load(directory / "run-manifest.json")
        assert manifest["role"] == role and manifest["variant"] == variant
        keys = ("decision.json", "summary.json", "rime-fit.json", "writer-legality.json",
                "surface-coverage.json", "operations.json", "replay-summary.json",
                "perf.json", "run-manifest.json", "progress.jsonl")
        if role == "tuning" and variant == "hybrid":
            receipt = directory / "branch-parity" / "check-all.log"
            assert "Matched all 600000 independently executed paired keys" in receipt.read_text()
            keys += ("branch-parity/check-all.log", "branch-parity/progress.jsonl")
        evidence[variant] = {str((directory/key).relative_to(ROOT)): digest(directory/key) for key in keys}
        qualifies[variant] = decision
    return evidence, qualifies


def rank(decisions):
    available = {name: result["minProductionGain"] for name, result in decisions.items() if result["qualifies"]}
    ranking = []
    while available:
        top = max(available.values())
        tied = [name for name, gain in available.items() if top - gain <= 0.1]
        best = min(tied, key=lambda name: (*CANDIDATES[name]["complexity"], list(CANDIDATES).index(name)))
        ranking.append(best)
        del available[best]
    return ranking


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("role", choices=["replication", "terminal"])
    args = parser.parse_args()
    seeds = ROOT / f"{args.role}-seeds.json"
    if args.role == "replication":
        evidence, decisions = proofs("tuning", CANDIDATES)
        ranking = rank(decisions)
        reason = "Tuning qualifiers ranked by minimum production gain and registered ties"
    else:
        replicate = load(ROOT/"replication-lock.json")
        evidence, decisions = proofs("replication", replicate["ranking"])
        ranking = [name for name in replicate["ranking"] if decisions[name]["qualifies"]][:1]
        reason = "First survivor in frozen replication order"
    if not ranking:
        print(f"{args.role} remains unopened. No qualifier.")
        return
    variants = {name: source_hashes(name, ROOT/CANDIDATES[name]["fit"]) for name in ranking}
    if args.role == "replication":
        for name in ranking:
            trial = ROOT / f"tuning-{CANDIDATES[name]['name']}"
            observed = load(trial / "run-manifest.json")["sha256"]
            if name == "stable-topup":
                # The initial runner was started before the scoring adapters
                # and the timing exclusion latch were installed.
                for line in (trial / "effective-scoring.sha256").read_text().splitlines():
                    expected, source = line.split(maxsplit=1)
                    observed[source] = expected
            fit = CANDIDATES[name]["fit"]
            pinned = [path for path in observed if "/src/" in path or path
                      in {fit, "summarize.py", "decide.py", "operations.py"}]
            pinned += [path for path in observed if path.endswith((
                "/cohorts.ts", "/rhythm.ts", "/config.ts", "/strategies.ts",
                "/perf.ts", "/rime-fit.ts", "/writer-legality.ts", "/surface-coverage.ts"))]
            assert all(variants[name][path] == observed[path] for path in pinned), name
    if args.role == "terminal":
        assert variants[ranking[0]] == replicate["variants"][ranking[0]]
    support = {name: digest(ROOT/name) for name in ("PROTOCOL.md", "LEDGER.md", "seed-disjointness.json", "capacity.sha256")}
    with (ROOT / f"{args.role}-lock.json").open("x") as out:
        json.dump(dict(seedSHA256=digest(seeds), ranking=ranking, reason=reason, evidence=evidence,
                       support=support, variants=variants), out, indent=2)
        out.write("\n")
    print("Frozen order:", ", ".join(ranking))


if __name__ == "__main__":
    main()
