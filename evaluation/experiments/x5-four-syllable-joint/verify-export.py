from hashlib import sha256
import json
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parent
revision="a51eecf46ab7fdc4a9f7937069600e85dc5d0c9d"
repo=Path(subprocess.check_output(["git","rev-parse","--show-toplevel"],cwd=ROOT,text=True).strip())
report={}
for phase,engine,patch in (
    ("development","engine","implementation.patch"),
    ("development-late","engine-late","late-implementation.patch"),
    ("development-vowels","engine-vowels","vowel-implementation.patch"),
    ("development-preview","engine-preview","preview-implementation.patch"),
    ("development-wider","engine-wider","wider-implementation.patch"),
):
    with tempfile.TemporaryDirectory(dir="/private/tmp",prefix="x2-four-export-") as directory:
        target=Path(directory)
        export=subprocess.Popen(["git","archive",revision],cwd=repo,stdout=subprocess.PIPE)
        assert export.stdout
        subprocess.run(["tar","-x","-C",directory],stdin=export.stdout,check=True)
        assert export.wait()==0
        with (ROOT/patch).open("rb") as source:
            subprocess.run(["patch","--quiet","-d",directory,"-p1"],stdin=source,check=True)
        lock=json.loads((ROOT/phase/"lock.json").read_text())
        matched=0
        for name,expected in lock.items():
            if not name.startswith(engine+"/"):
                continue
            relative=name.removeprefix(engine+"/")
            assert sha256((target/relative).read_bytes()).hexdigest()==expected,(phase,relative)
            matched+=1
        report[phase]={"checkpoint":revision,"matchedEngineFiles":matched}
print(json.dumps(report,indent=2))
