"""Run one fixed-role trial with the archived per-process watchdog."""
import argparse
import hashlib
import itertools
from functools import partial
import json
import os
import sys
from pathlib import Path

from run import ROOT, OLD, FITS, run_phase


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def engine_for(variant):
    return ROOT / {"stable-topup": "engine", "returned-inert": "engine-returned", "hybrid": "engine-hybrid"}[variant]


def source_hashes(variant, fit):
    engine = engine_for(variant)
    source = [*sorted((engine / "src").rglob("*.ts")),
              *sorted((engine / "evaluation").rglob("*.ts")),
              *sorted(ROOT.glob("*.py")), fit, ROOT / "PROTOCOL.md",
              engine / "package-lock.json", engine / "evaluation/quality/protocol.json",
              *sorted((engine / "evaluation/quality/uci/data").glob("*")),
              engine / "data/cmu/ordinary/spellings.txt", ROOT / "seed-disjointness.json"]
    hashes = {str(p.relative_to(ROOT)): digest(p) for p in source if p.is_file()}
    inputs = [*sorted(FITS.glob("fold-*.json")), *sorted((OLD / "inputs").glob("*"))]
    hashes.update({"../x5-local/" + str(p.relative_to(OLD)): digest(p) for p in inputs if p.is_file()})
    return hashes


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("variant")
    parser.add_argument("fit", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("--role", choices=("tuning", "replication", "terminal"), default="tuning")
    args = parser.parse_args()
    known = json.loads((ROOT / "seed-digests.json").read_text())
    seeds = ROOT / f"{args.role}-seeds.json"
    assert digest(seeds) == known[seeds.name]
    out = args.out.resolve()
    assert out.parent == ROOT
    fit = args.fit.resolve()
    assert fit.parent == ROOT
    assert not out.exists(), out
    hashes = source_hashes(args.variant, fit)
    phase = partial(run_phase, engine=engine_for(args.variant))
    if args.role != "tuning":
        lock_path = ROOT / f"{args.role}-lock.json"
        lock = json.loads(lock_path.read_text())
        assert lock["seedSHA256"] == digest(seeds)
        assert args.variant in lock["ranking"]
        if args.role == "terminal":
            assert lock["ranking"] == [args.variant]
        assert all(digest(ROOT/name) == expected for group in lock["evidence"].values() for name, expected in group.items())
        assert hashes == lock["variants"][args.variant], "Source or fit does not match the lock"
        reservation = "terminal-access.json" if args.role == "terminal" else f"replication-{args.variant}-access.json"
        with (ROOT / reservation).open("x") as marker:
            json.dump(dict(out=out.name, seedSHA256=digest(seeds), lockSHA256=digest(lock_path)), marker)
    out.mkdir()
    (out / "run-manifest.json").write_text(json.dumps(dict(
        role=args.role, variant=args.variant, seedSHA256=digest(seeds), sha256=hashes,
    ), indent=2) + "\n")
    env = dict(os.environ, X2_FRESH_SEEDS=str(seeds), X2_RHYTHM_VARIANT=args.variant,
               X2_RHYTHM_FIT=str(fit))
    cohorts = out / "cohorts"

    def ts(script, *a):
        return ["node", "--import", "tsx", f"evaluation/x2/{script}.ts", *map(str, a)]

    for blocks in itertools.batched(range(15), 5):
        phase(out, env, "generate", {str(block): ts("cohorts", "--out", cohorts,
                  "--fits", FITS, "--fold", block, "--cohort", "validation", "--finalist", "C")
                  for block in blocks}, r".+ paired draws 10000 replayed \d+", 4)
    phase(out, env, "timing", {"all": ts("perf", FITS, out/"perf.json",
              "validation", "preset", "C", "C")}, r"timed .+ [0-4]", 20)
    phase(out, env, "legality", {"writer": ts("writer-legality", cohorts, FITS,
          out/"writer-legality.json", "preset", "C")}, r"writer audit .+", 60)
    from decide import assert_writer_legal
    assert_writer_legal(out)
    phase(out, env, "score", {
        "paired": [sys.executable, str(ROOT/"summarize.py"), str(cohorts), str(out/"perf.json"), str(out/"summary.json")],
        "rimes": ts("rime-fit", OLD/"inputs", cohorts, out/"rime-fit.json"),
        "operations": [sys.executable, str(ROOT/"operations.py"), str(cohorts), str(fit), str(out/"operations.json")],
    }, r"(rime comparison|paired score|operation pairs) .+", 60)
    phase(out, env, "surface", {
        "coverage": ts("surface-coverage", cohorts, FITS, out/"surface-coverage.json", "preset", "C"),
    }, r"surface coverage .+", 30)


if __name__ == "__main__":
    main()
