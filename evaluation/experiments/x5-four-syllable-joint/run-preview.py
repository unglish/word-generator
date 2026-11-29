from hashlib import sha256
import itertools
import json
import os
from pathlib import Path
import sys
from watchdog import run_phase

ROOT = Path(__file__).resolve().parent
ENGINE = ROOT / "engine-preview"
INPUT = ROOT.parent / "x5-local/inputs"
role = sys.argv[1]
seeds = ROOT / f"{role}-seeds.json"
fit = ROOT / "preview-final-fit.json"
out = ROOT / (sys.argv[2] if len(sys.argv) > 2 else role)
kind = sys.argv[3] if len(sys.argv) > 3 else "measure"
assert role == "development", "Independent data require a locked shortlist and a fresh access policy."
env = dict(os.environ, X2_JOINT_ARMS="N", X2_RHYTHM_VARIANT="stable-topup", X2_RHYTHM_FIT=str(ENGINE/"evaluation/x2/fits/stable-topup.json"))
digest = lambda path: sha256(path.read_bytes()).hexdigest()
assert digest(seeds) == json.loads((ROOT / "seed-digests.json").read_text())[seeds.name]

def cmd(block, file, mode="measure"):
    return ["node", "--import", "tsx", "evaluation/x2/joint-run.ts", str(INPUT), str(fit), str(seeds),
            str(block), str(file), mode]

if kind == "measure":
    out.mkdir()
    paths = [*ROOT.glob("*.py"), ROOT/"PROTOCOL.md", ROOT/"N-PROTOCOL.md", ROOT/"N-registration.sha256", fit, seeds,
             *ENGINE.glob("src/**/*.ts"), *ENGINE.glob("evaluation/**/*.ts"), *ENGINE.glob("evaluation/x2/fits/*.json"),
             *ENGINE.glob("evaluation/quality/uci/data/*"), ENGINE/"package-lock.json", ENGINE/"evaluation/quality/protocol.json"]
    (out/"lock.json").write_text(json.dumps({str(p.relative_to(ROOT)): digest(p) for p in sorted(paths) if p.is_file()}, indent=2)+"\n")
    for wave in itertools.batched(range(15), 5):
        run_phase(out, env, "generate", {str(b): cmd(b, out) for b in wave},
                  r".+ paired draws 12000 replayed \d+", 4, engine=ENGINE)
elif kind == "benchmark":
    # Command entry is intentionally manual only after verifying the machine is idle.
    assert out.is_dir()
    for block in range(5):
        run_phase(out, env, "timing", {str(block): cmd(block, out/f"timing-{block}.json", "benchmark")},
                  r"timed .+", 4, engine=ENGINE)
