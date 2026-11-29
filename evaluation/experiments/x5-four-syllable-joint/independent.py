"""Run a locked fresh role at most once, using only its registered arms."""
from hashlib import sha256
import itertools
import json
import os
from pathlib import Path
import sys
from watchdog import run_phase

ROOT=Path(__file__).resolve().parent
read=lambda p: json.loads(p.read_text())
digest=lambda p: sha256(p.read_bytes()).hexdigest()
role=sys.argv[1]
assert role in {"replication","terminal"}
phase=sys.argv[2] if len(sys.argv)>2 else "measure"
lock_path=ROOT/f"{role}-lock.json"
lock=read(lock_path)
assert lock["ranking"] and (role!="terminal" or len(lock["ranking"])==1)
assert all(digest(ROOT/name)==expected for name,expected in lock["input"].items())
out=ROOT/role
seeds=ROOT/f"{role}-seeds.json"
assert digest(seeds)==lock["seedSHA256"]
engine=ROOT/lock["engine"]
env=dict(os.environ,X2_RHYTHM_VARIANT="stable-topup",
    X2_RHYTHM_FIT=str(engine/"evaluation/x2/fits/stable-topup.json"),X2_JOINT_ARMS="".join(lock["ranking"]))
def cmd(block,file,mode="measure"):
    return ["node","--import","tsx","evaluation/x2/joint-run.ts",str(ROOT/"verification"),
            str(ROOT/lock["fit"]),str(seeds),str(block),str(file),mode]
if phase=="measure":
    assert not out.exists()
    with (ROOT/f"{role}-access.json").open("x") as f:
        json.dump(dict(lockSHA256=digest(lock_path),seedSHA256=digest(seeds)),f)
    out.mkdir()
    (out/"lock.json").write_text(lock_path.read_text())
    for wave in itertools.batched(range(15),5):
        run_phase(out,env,"generate",{str(b):cmd(b,out) for b in wave},r".+ paired draws 12000 replayed \d+",4,engine=engine)
elif phase=="benchmark":
    assert len(list(out.glob("*-*-*-*.json")))==60
    for b in range(5):
        run_phase(out,env,"timing",{str(b):cmd(b,out/f"timing-{b}.json","benchmark")},r"timed .+",4,engine=engine)
