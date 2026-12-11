# Independent count: root g/gg for dʒ or ʒ before a letter other than e, i, y (bare words).
import json, sys
def load(path):
    with open(path) as f:
        for line in f:
            yield json.loads(line)
for label, path in (("before", sys.argv[1]), ("after", sys.argv[2])):
    bad, unaligned = {"dʒ": 0, "ʒ": 0}, 0
    words = {}
    for o in load(path):
        words[o["seed"]] = (o["w"], o["ipa"])
        pairs = [g.split(">", 1) for g in o["gs"]]
        if "".join(e for _, e in pairs) != o["w"]:
            unaligned += 1
            continue
        at = 0
        for sound, text in pairs:
            at += len(text)
            nxt = o["w"][at:at + 1]
            if sound in bad and text in ("g", "gg") and nxt not in ("e", "i", "y"):
                bad[sound] += 1
    print(label, len(words), "bad g:", bad, "unaligned:", unaligned)
    if label == "before":
        first = words
    else:
        changed = [s for s in first if first[s][0] != words[s][0]]
        print("changed words:", len(changed), "same ipa among changed:", sum(first[s][1] == words[s][1] for s in changed))
