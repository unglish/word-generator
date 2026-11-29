from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
prior = ROOT.parent / "x5-rhythm"
protocol = json.loads((prior / "base/evaluation/quality/protocol.json").read_text())
previous = json.loads((prior / "confirmation-seeds.json").read_text())
used = {seed for row in protocol["profiles"] for seeds in row["seeds"].values() for seed in seeds}
used.update(seed for seeds in previous.values() for seed in seeds)
digests = {}
for role in ("tuning", "replication", "terminal"):
    reservation = {}
    for profile in ("lexicon-bare", "lexicon-default"):
        seeds = []
        for block in range(15):
            address = f"X2-X5-followup/v1/{role}/{profile}/{block}"
            seed = int.from_bytes(sha256(address.encode()).digest()[:4], "big")
            assert seed not in used
            used.add(seed)
            seeds.append(seed)
        reservation[profile] = seeds
    path = ROOT / f"{role}-seeds.json"
    content = (json.dumps(reservation, indent=2) + "\n").encode()
    with path.open("xb") as f:
        f.write(content)
    digests[path.name] = sha256(content).hexdigest()
with (ROOT / "seed-digests.json").open("x") as f:
    json.dump(digests, f, indent=2)
    f.write("\n")
