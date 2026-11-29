"""Hash the portable inputs, reports, and complete scored and replayed evidence."""
from hashlib import sha256
from pathlib import Path

ROOT=Path(__file__).resolve().parent
phases=("development","development-late","development-vowels","development-preview","development-wider","replication")
output=ROOT/"packet.sha256"
files=set(p for p in ROOT.iterdir() if p.is_file() and p!=output)
for phase in phases:
    files.update(p for p in (ROOT/phase).iterdir() if p.is_file())
for directory in ("witnesses","verification"):
    files.update(p for p in (ROOT/directory).rglob("*") if p.is_file())
with output.open("w") as digest:
    for path in sorted(files):
        h=sha256()
        with path.open("rb") as handle:
            for part in iter(lambda:handle.read(1024*1024),b""):
                h.update(part)
        digest.write(f"{h.hexdigest()}  {path.relative_to(ROOT)}\n")
