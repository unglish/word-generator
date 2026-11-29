"""Select and lock only fully qualifying profiles. Never generates words."""
import hashlib
import json
from pathlib import Path
import sys

ROOT=Path(__file__).resolve().parent
read=lambda p: json.loads(p.read_text())
digest=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
source=ROOT/sys.argv[1]
role=sys.argv[2]
assert role in {"replication","terminal"}
summary=read(source/"summary.json")
production=[s for k,s in summary["cells"].items() if k.startswith("production/")]
assert len(production)==2
options=[arm for arm in production[0]["arms"] if arm not in "ABC"]
prior=read(ROOT/"replication-lock.json")["ranking"] if role=="terminal" else options
eligible=[arm for arm in prior if all(all(x is True for x in s["gates"][arm].values()) for s in summary["cells"].values())]
if not eligible:
    print("No qualifier. Reserved phases remain closed.")
    raise SystemExit()
gains={arm:min(s["pairs"][f"{arm}-A/poly"]["mean"] for s in production) for arm in eligible}
ranking=[]
if role=="terminal":
    ranking=eligible[:1]
else:
    while eligible:
        high=max(gains[arm] for arm in eligible)
        group=[arm for arm in eligible if gains[arm]>=high-0.1]
        group.sort(key=lambda arm: options.index(arm))
        ranking+=group
        eligible=[arm for arm in eligible if arm not in group]
seedfile=ROOT/f"{role}-seeds.json"
assert digest(seedfile)==read(ROOT/"seed-digests.json")[seedfile.name]
engine=Path(sys.argv[3]).resolve()
fit=Path(sys.argv[4]).resolve()
assert engine.is_dir() and fit.is_file()
immutable=[ROOT/"PROTOCOL.md",ROOT/"registration.sha256",ROOT/"O-PROTOCOL.md",ROOT/"O-registration.sha256",ROOT/"score.py",source/"summary.json",
    ROOT/"verification/development-ranking.json",ROOT/"benchmark.mts",ROOT/"timing-registration.sha256",
    source/"lock.json",seedfile,fit,Path(__file__).resolve(),ROOT/"independent.py",
    *engine.glob("src/**/*.ts"),*engine.glob("evaluation/**/*.ts"),
    *engine.glob("evaluation/x2/fits/*.json"),*engine.glob("evaluation/quality/uci/data/*"),
    engine/"package-lock.json",engine/"evaluation/quality/protocol.json"]
with (ROOT/f"{role}-lock.json").open("x") as f:
    json.dump(dict(ranking=ranking,minPolyGain=gains, engine=str(engine.relative_to(ROOT)),
        fit=str(fit.relative_to(ROOT)), seedSHA256=digest(seedfile),
        input={str(p.relative_to(ROOT)):digest(p) for p in sorted(immutable) if p.is_file()}),f,indent=2)
    f.write("\n")
print(role,ranking)
