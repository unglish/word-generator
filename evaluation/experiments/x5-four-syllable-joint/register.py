from hashlib import sha256
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parent
digests = {}
for role in ("development", "replication", "terminal"):
    seeds = {}
    for profile in ("lexicon-bare", "lexicon-default"):
        seeds[profile] = [int.from_bytes(
            sha256(f"X2-X5-four-syllable-joint/v1/{role}/{profile}/{block}".encode()).digest()[:4], "big")
            for block in range(15)]
    name = f"{role}-seeds.json"
    content = (json.dumps(seeds, indent=2) + "\n").encode()
    with (ROOT/name).open("xb") as file:
        file.write(content)
    digests[name] = sha256(content).hexdigest()
with (ROOT/"seed-digests.json").open("x") as file:
    file.write(json.dumps(digests, indent=2) + "\n")
