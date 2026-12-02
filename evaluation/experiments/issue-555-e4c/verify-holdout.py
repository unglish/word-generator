import gzip
import hashlib
import json
import subprocess
import sys
from pathlib import Path

root = Path(sys.argv[1])
archive = "archive/pr-581:evaluation/experiments/issue-555-e4a/e4a/"
def frozen(name):
    return json.loads(subprocess.check_output(["git", "show", archive + name]))

raw_hashes = {row["seed"]: row["expected"] for row in frozen("cloud-final-equivalence.json")["streams"]}
result = {}
for engine, name, proof in [
    ("legacy-weighted", "validation-legacy", "legacy-weighted-provenance.json"),
    ("joint-rime-onset", "validation-default", "exact-joint-rime-onset-provenance.json"),
]:
    streams = []
    for filename, expected in frozen(proof)["shards"].items():
        path = root / name / filename
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        with gzip.open(path, "rb") as rows:
            first = json.loads(rows.readline())
            rows.seek(0)
            row_hash = hashlib.sha256()
            count = 0
            while block := rows.read(4 * 1024 * 1024):
                row_hash.update(block)
                count += block.count(b"\n")
        seed = first["seed"]
        assert first["word"]["trace"]["engine"] == engine, (seed, engine)
        assert digest == expected and count == 10000, (seed, digest, expected, count)
        if engine == "joint-rime-onset":
            assert row_hash.hexdigest() == raw_hashes[seed], (seed, row_hash.hexdigest())
        streams.append({"seed": seed, "draws": count, "archivedGzipSha256": expected,
            "observedGzipSha256": digest, "uncompressedSha256": row_hash.hexdigest(),
            "identical": True})
    result[engine] = {"capture": "public English default" if name == "validation-default" else "explicit English override", "reviewedArchive": archive + proof, "streams": streams}
(root / "default-validation-equivalence.json").write_text(json.dumps(result, indent=2) + "\n")
print("50,000 default and 50,000 explicit legacy word traces exactly match their reviewed arms.")
