"""Extract genuine IPA stimuli and stable replay keys from a completed local phase."""
import gzip
from hashlib import sha256
import json
from pathlib import Path
import random
import sys

directory=Path(sys.argv[1])
arm=sys.argv[2]
blind=directory.name=="terminal"
data=json.loads((directory/"summary.json").read_text())
if blind:
    assert all(all(g is True for g in x["gates"][arm].values()) for x in data["cells"].values())
groups={}
for path in sorted(directory.glob("production-*.pairs.gz")):
    profile="lexicon-bare" if "lexicon-bare" in path.name else "lexicon-default"
    labels=tuple(data["cells"]["production/"+profile]["arms"])
    with gzip.open(path,"rt") as src:
        for line in src:
            key,*raw=json.loads(line)
            rows=dict(zip(labels,raw,strict=True))
            stable,candidate=rows["C"],rows[arm]
            if len(stable["r"])!=4 or stable["ipa"]==candidate["ipa"]:
                continue
            attached="affixed root" if candidate["t"] else "bare root"
            moved="secondary 1 and primary 3" if candidate["r"]=="2010" else "other contour"
            group=(profile,attached,moved)
            rank=sha256(f"X2-four-stimulus/v1/{key}".encode()).hexdigest()
            items=groups.setdefault(group,[])
            items.append((rank,key,rows,group))
            items.sort()
            del items[2:]
rng=random.Random(0x58424634)
items=[sample for group in groups.values() for sample in group]
rng.shuffle(items)
header = ["# Four-syllable pronunciation prompts", "",
    "Each row contains real outputs generated from the same caller key. Read the IPA aloud, then note differences in placement, vowel quality and naturalness.",
    ""]
header.extend(["| Row | Option A | Option B |", "| --- | --- | --- |"] if blind else
              ["| Word key | Profile/stratum | Stable | Candidate |", "| --- | --- | --- | --- |"])
answers={}
for n,(_,key,rows,group) in enumerate(items,1):
    order=["C",arm]
    if blind: rng.shuffle(order)
    ipa=[f"{rows[label]['text']} /{rows[label]['ipa']}/" for label in order]
    prefix=[str(n)] if blind else [f"`{key}`",", ".join(group)]
    header.append("| "+" | ".join(prefix+ipa)+" |")
    answers[n]={"key":key, "profile":group[0], "stratum":group[1:], "arms":order}
(directory/("blind.md" if blind else "stimuli.md")).write_text("\n".join(header)+"\n")
(directory/("blind.key.json" if blind else "stimuli.keys.json")).write_text(json.dumps(answers,indent=2)+"\n")
