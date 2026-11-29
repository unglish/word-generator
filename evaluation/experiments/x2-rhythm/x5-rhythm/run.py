#!/usr/bin/env python3
"""Run paired rhythm trials with independent fold and phase stall detection."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent
ENGINE = ROOT / "engine"
OLD = ROOT.parent / "x5-local"
PRESET = OLD / "results"
FITS = PRESET / "fits"
TIMEOUT = 180

def run_phase(out, env, phase, commands, pattern, expected_units):
    """Reset inactivity only on a runner's completed shard or benchmark block."""
    clock = time.monotonic()
    tasks = []
    try:
        with (out / "progress.jsonl").open("a", buffering=1) as progress:
            def record(**message):
                progress.write(json.dumps(dict(utc=datetime.now(timezone.utc).isoformat(),
                    phase=phase, seconds=round(time.monotonic()-clock, 2), **message))+"\n")
            for label, command in commands.items():
                log = out / f"{phase}-{label}.log"
                with log.open("xb") as dest:
                    child = subprocess.Popen(command, cwd=ENGINE, env=env, stdout=dest,
                        stderr=subprocess.STDOUT, start_new_session=True)
                tasks.append(dict(label=label, child=child, log=log, units=set(), last=time.monotonic()))
                record(task=label, event="start", pid=child.pid)
            while tasks:
                for task in tasks[:]:
                    label, child = task["label"], task["child"]
                    for line in task["log"].read_text(errors="replace").splitlines():
                        if re.fullmatch(pattern, line) and line not in task["units"]:
                            task["units"].add(line)
                            task["last"] = time.monotonic()
                            record(task=label, event="unit", unit=line)
                    status = child.poll()
                    if status is not None:
                        record(task=label, event="exit", status=status, units=len(task["units"]))
                        if status or len(task["units"]) != expected_units:
                            raise RuntimeError(f"{phase} {label} exited with {status} and {len(task['units'])} units; see {task['log']}")
                        tasks.remove(task)
                    elif time.monotonic()-task["last"] > TIMEOUT:
                        record(task=label, event="stall", units=sorted(task["units"]))
                        raise TimeoutError(f"{phase} {label} stalled; see {task['log']}")
                if tasks:
                    time.sleep(2)
    finally:
        for task in tasks:
            child = task["child"]
            if child.poll() is None:
                os.killpg(child.pid, signal.SIGTERM)
                try:
                    child.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    os.killpg(child.pid, signal.SIGKILL)
                    child.wait()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("variant")
    parser.add_argument("output", type=Path)
    parser.add_argument("--confirmation", action="store_true")
    parser.add_argument("--best", type=Path)
    args = parser.parse_args()
    out = args.output.resolve()
    assert out.is_relative_to(ROOT) and not out.is_relative_to(ENGINE)
    env = dict(os.environ, X2_RHYTHM_VARIANT=args.variant, X2_RHYTHM_FIT=str(ROOT / "rhythm-fit.json"))
    env.pop("X2_CONFIRMATION_SEEDS", None)
    out.mkdir()
    if args.confirmation:
        lock = json.loads((ROOT / "finalist-lock.json").read_text())
        assert args.variant == lock["variant"]
        for name, expected in lock["sha256"].items():
            assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest() == expected, name
        seed_file = ROOT / "confirmation-seeds.json"
        assert hashlib.sha256(seed_file.read_bytes()).hexdigest() == (ROOT / "confirmation-seeds.sha256").read_text().split()[0]
        with (ROOT / "confirmation-access.json").open("x") as marker:
            json.dump(dict(variant=args.variant, output=str(out)), marker)
        env["X2_CONFIRMATION_SEEDS"] = str(seed_file)
    cohorts = out/"cohorts"
    (out/"variant.json").write_text(json.dumps(dict(variant=args.variant, confirmation=args.confirmation))+"\n")
    node = ["node", "--import", "tsx"]
    def ts(script, *a):
        return node + [f"evaluation/x2/{script}.ts", *map(str,a)]
    labels = ["--cohort", "validation", "--finalist", "C"] if args.confirmation else ["--trial-arm","C","--only-trial-arm"]
    run_phase(out, env, "generate", {str(fold): ts("cohorts", "--out", cohorts, "--fits", FITS, "--fold", fold, *labels)
        for fold in range(5)}, r".+ paired draws 10000 replayed \d+", 4)
    run_phase(out, env, "timing", {"all": ts("perf", FITS, out/"perf.json",
        "validation" if args.confirmation else "development", "preset", "C", "C")}, r"timed .+ [0-4]", 20)
    summary = [sys.executable, str(ROOT/"summarize.py"), str(cohorts), str(out/"perf.json"), str(out/"summary.json")]
    if not args.confirmation:
        summary += ["--presets", str(PRESET/"development"), "--preset-performance", str(PRESET/"perf.json")]
    run_phase(out, env, "score", {
        "paired": summary,
        "rimes": ts("rime-fit", OLD/"inputs", cohorts, out/"rime-fit.json"),
        "legality": ts("writer-legality", cohorts, FITS, out/"writer-legality.json", "preset", "C"),
    }, r"(rime comparison|writer audit|paired score) .+", 20)
    run_phase(out, env, "surface", {
        "coverage": ts("surface-coverage", cohorts, FITS, out/"surface-coverage.json", "preset", "C"),
    }, r"surface coverage .+", 10)
    measure = [sys.executable, str(ROOT/"measure.py"), str(out)]
    if args.best:
        measure += ["--best", str(args.best.resolve())]
    run_phase(out, env, "measure", {"all": measure},
              r"(stress transitions|operation pairs) .+", 40)

if __name__ == "__main__":
    main()
