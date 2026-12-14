import json, sys
S = sys.argv[1]
O = f"{S}/out2"
def load(name): return json.load(open(f"{O}/{name}.json"))
rows = [
  ("Default engine (joint-rime-onset)", [
    ("Today", "default-lexical-{seed}-none"),
    ("Stress kept off schwa", "proto-on-default-lexical-{seed}-none"),
    ("Stress fitted after sounds", "proto-fitted-default-lexical-{seed}-none"),
    ("Stress planned before sounds", "proto-planned-default-lexical-{seed}-none"),
  ]),
  ("Sound-first engine (opt-in today)", [
    ("Today", "sound-first-lexical-{seed}-none"),
    ("Stress fitted after sounds", "proto-fitted-sound-first-lexical-{seed}-none"),
    ("Stress planned before sounds", "proto-planned-sound-first-lexical-{seed}-none"),
  ]),
]
def share(c, keys):
    t = sum(c.values()); return 100 * sum(c.get(k, 0) for k in keys) / t
metrics = [
  dict(id="pair", name="Roots with a sound pair English roots never have", unit="%", ref_name="English",
       g=lambda j: share(j["pairNovelty"]["byLength"]["all"]["g"], ["stress-only", "segmental"]),
       d=lambda j: share(j["pairNovelty"]["byLength"]["all"]["d"], ["stress-only", "segmental"])),
  dict(id="seq", name="Roots with a 2 or 3 sound sequence English roots never have", unit="%", ref_name="English",
       g=lambda j: share(j["novelty"]["1"]["g"], ["stress-only", "segmental"]),
       d=lambda j: share(j["novelty"]["1"]["d"], ["stress-only", "segmental"])),
  dict(id="pattern", name="Stress pattern mismatch in 4-syllable roots", unit="%", ref_name="Noise floor",
       g=lambda j: 100 * j["stressPatterns"]["4"]["tv"], d=None),
  dict(id="full", name="Unstressed full vowels in closed final syllables, per 100 roots", unit="", ref_name="English",
       g=lambda j: j["unstressedFull"]["final/closed"]["gPer100"],
       d=lambda j: j["unstressedFull"]["final/closed"]["dPer100"]),
]
base = load("default-lexical-2604000-none")
# Noise floor for the pattern column: the report's own resampled floor, read from the text report.
import re
floor = float(re.search(r"n=4\s+TV [\d.]+% \(floor ([\d.]+)%\)", open(f"{O}/default-lexical-2604000-none.txt").read()).group(1))
out_metrics = []
for m in metrics:
    ref = floor if m["d"] is None else m["d"](base)
    out_metrics.append(dict(id=m["id"], name=m["name"], unit=m["unit"], refName=m["ref_name"], ref=round(ref, 2)))
out_groups = []; spread = {m["id"]: 0.0 for m in metrics}
for gname, members in rows:
    g = dict(name=gname, rows=[])
    for label, pattern in members:
        a = load(pattern.format(seed=2604000)); b = load(pattern.format(seed=3000000))
        vals = {}
        for m in metrics:
            va, vb = m["g"](a), m["g"](b)
            vals[m["id"]] = round(va, 2)
            spread[m["id"]] = max(spread[m["id"]], abs(va - vb))
        g["rows"].append(dict(label=label, values=vals))
    out_groups.append(g)
data = dict(metrics=out_metrics, groups=out_groups)
print(json.dumps(data, ensure_ascii=False, indent=1))
print("max |A-B| per column:", {k: round(v, 2) for k, v in spread.items()}, file=sys.stderr)
html = open(f"{S}/chart/template.html").read().replace("/*DATA*/null", json.dumps(data, ensure_ascii=False))
open(f"{S}/chart/stress-variants.html", "w").write(html)
