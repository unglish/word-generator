import json, sys
S = sys.argv[1]
runs = [
 ("EN-loo", None),
 ("def-main-A", "default-lexical-2604000-none"),
 ("def-skip-A", "proto-on-default-lexical-2604000-none"),
 ("def-fit-A", "proto-fitted-default-lexical-2604000-none"),
 ("def-plan-A", "proto-planned-default-lexical-2604000-none"),
 ("def-plan-B", "proto-planned-default-lexical-3000000-none"),
 ("sf-main-A", "sound-first-lexical-2604000-none"),
 ("sf-main-B", "sound-first-lexical-3000000-none"),
 ("sf-fit-A", "proto-fitted-sound-first-lexical-2604000-none"),
 ("sf-plan-A", "proto-planned-sound-first-lexical-2604000-none"),
 ("sf-plan-B", "proto-planned-sound-first-lexical-3000000-none"),
]
data = {name: (json.load(open(f"{S}/{f}.json")) if f else None) for name, f in runs}
base = data["def-main-A"]
def share(counter, key):
    t = sum(counter.values()); return 100 * counter.get(key, 0) / t if t else float("nan")
rows = []
def row(label, fn_g, fn_d):
    vals = []
    for name, _ in runs:
        j = data[name]
        try:
            v = fn_d(base) if j is None else fn_g(j)
        except Exception as e:
            v = float("nan")
        vals.append(v)
    rows.append((label, vals))
row("pair novel: stress-only, all %", lambda j: share(j["pairNovelty"]["byLength"]["all"]["g"], "stress-only"), lambda j: share(j["pairNovelty"]["byLength"]["all"]["d"], "stress-only"))
row("pair novel: segmental, all %", lambda j: share(j["pairNovelty"]["byLength"]["all"]["g"], "segmental"), lambda j: share(j["pairNovelty"]["byLength"]["all"]["d"], "segmental"))
for n in ["2", "3", "4"]:
    row(f"pair stress-only, {n}{'+' if n=='4' else ''} syll %", lambda j, n=n: share(j["pairNovelty"]["byLength"][n]["g"], "stress-only"), lambda j, n=n: share(j["pairNovelty"]["byLength"][n]["d"], "stress-only"))
for n in ["2", "3", "4"]:
    row(f"pair segmental, {n}{'+' if n=='4' else ''} syll %", lambda j, n=n: share(j["pairNovelty"]["byLength"][n]["g"], "segmental"), lambda j, n=n: share(j["pairNovelty"]["byLength"][n]["d"], "segmental"))
row("2-3 seq: none novel %", lambda j: share(j["novelty"]["1"]["g"], "none"), lambda j: share(j["novelty"]["1"]["d"], "none"))
row("2-3 seq: stress-only %", lambda j: share(j["novelty"]["1"]["g"], "stress-only"), lambda j: share(j["novelty"]["1"]["d"], "stress-only"))
row("2-3 seq: segmental %", lambda j: share(j["novelty"]["1"]["g"], "segmental"), lambda j: share(j["novelty"]["1"]["d"], "segmental"))
for n in ["2", "3", "4"]:
    row(f"stress pattern TV, {n} syll %", lambda j, n=n: 100 * j["stressPatterns"][n]["tv"], lambda j: 0.0)
row("secondary per root", lambda j: j["shape"]["g"]["secondaryPerRoot"], lambda j: j["shape"]["d"]["secondaryPerRoot"])
for lv in "PSU":
    row(f"vowel | {lv} TV %", lambda j, lv=lv: 100 * j["vowelByStress"][lv]["tv"], lambda j: 0.0)
def reduced(c):
    t = sum(c.values()); return 100 * sum(c.get(k, 0) for k in ("ə", "ɪ", "ɚ")) / t
row("unstressed with schwa/ɪ/ɚ %", lambda j: reduced(j["vowelByStress"]["U"]["g"]), lambda j: reduced(j["vowelByStress"]["U"]["d"]))
for ctx in ["initial/open", "initial/closed", "medial/open", "medial/closed", "final/open", "final/closed"]:
    row(f"unstr. full /100 roots, {ctx}", lambda j, ctx=ctx: j["unstressedFull"][ctx]["gPer100"], lambda j, ctx=ctx: j["unstressedFull"][ctx]["dPer100"])
for v in ["eɪ", "aɪ", "æ", "ɛ", "ɑ", "ɔ", "aʊ", "ɔɪ", "i:", "ɪ", "ɚ", "əʊ", "u"]:
    row(f"unstressed share of {v} %", lambda j, v=v: 100 * j["unstressedShareByVowel"][v]["g"], lambda j, v=v: 100 * j["unstressedShareByVowel"][v]["d"])
for ctx in ["mono/stressed", "initial/stressed", "initial/unstressed", "medial/stressed", "medial/unstressed", "final/stressed", "final/unstressed"]:
    row(f"rime TV, {ctx} %", lambda j, ctx=ctx: 100 * j["rimes"][ctx]["rimeTv"], lambda j: 0.0)
row("mean syllables", lambda j: j["shape"]["g"]["meanSyllables"], lambda j: j["shape"]["d"]["meanSyllables"])
names = [n for n, _ in runs]
print(f"{'':36}" + "".join(f"{n:>14}" for n in names))
for label, vals in rows:
    print(f"{label:36}" + "".join(f"{v:14.2f}" if abs(v) >= 1 or v == 0 else f"{v:14.3f}" for v in vals))
