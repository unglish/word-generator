from hashlib import sha256
import json
import os
from pathlib import Path
from watchdog import run_phase

ROOT=Path(__file__).resolve().parent
out=ROOT/"verification"/"timing"
out.mkdir()
datasets={"development":"ABCJE", "development-late":"ABCL", "development-vowels":"ABCM", "development-preview":"ABCN", "development-wider":"ABCO"}
for name in datasets:
    for file,digest in json.loads((ROOT/name/"lock.json").read_text()).items():
        if "/" in file or file.endswith("-fit.json") or file.endswith("-seeds.json"):
            assert sha256((ROOT/file).read_bytes()).hexdigest()==digest,(name,file)
for block in range(5):
    path=out/f"timing-{block}.json"
    run_phase(out,dict(os.environ),"timing",{str(block):["node","--import","tsx",str(ROOT/"benchmark.mts"),
        str(block),str(path)]},r"timed .+",4,engine=ROOT/"engine")
    results=json.loads(path.read_text())
    assert len(results)==36
    for name,arms in datasets.items():
        selected=[]
        for row in results:
            if row["arm"] not in arms:
                continue
            meta=json.loads((ROOT/name/f"{row['target']}-{row['profile']}-{block}.json").read_text())
            assert row["seed"]==meta["seed"]
            assert row["checksum"]==meta["arms"][row["arm"]]["benchmarkChecksum"]
            selected.append(row)
        with (ROOT/name/path.name).open("x") as f:
            json.dump(selected,f,indent=2)
            f.write("\n")
