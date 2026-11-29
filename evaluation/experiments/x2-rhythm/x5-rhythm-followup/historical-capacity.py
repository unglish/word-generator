"""Replay only the registered original development streams, with one clock per fold."""
import os
from run import ROOT, OLD, FITS, run_phase

out = ROOT / "historical-capacity"
out.mkdir()
env = dict(os.environ)
for name in ("X2_RHYTHM_VARIANT", "X2_RHYTHM_FIT", "X2_FRESH_SEEDS"):
    env.pop(name, None)
for profile in ("lexicon-bare", "lexicon-default"):
    run_phase(out, env, f"capacity-{profile}", {str(fold): [
        "node", "--import", "tsx", "evaluation/x2/returned-capacity.ts", str(OLD/"results/development"), str(FITS),
        str(OLD/"inputs/mapped-roots.jsonl.gz"), str(ROOT/"original-topup-fit.json"),
        str(out/f"{profile}-{fold}.json"), str(fold), profile
    ] for fold in range(5)}, r"completed capacity replay .+", 1)
