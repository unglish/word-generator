# Scratch: one row per measure.ts result with the headline numbers.
# usage: python3 -I compare-measures.py LABEL=FILE.json ...
import json, sys
rows = []
for arg in sys.argv[1:]:
    label, path = arg.split("=", 1)
    try:
        d = json.load(open(path))
    except Exception as e:
        print(label, "missing", e); continue
    sp = d["stressPatterns"]; vb = d["vowelByStress"]; uf = d["unstressedFull"]; pn = d["pairNovelty"]["byLength"]["all"]; nv = d["novelty"]
    def g(o, *keys):
        for k in keys:
            if isinstance(o, dict) and k in o: o = o[k]
            else: return None
        return o
    rows.append((label, sp["2"]["tv"], sp["3"]["tv"], sp["4"]["tv"], d["shape"]["g"]["secondaryPerRoot"], vb["P"]["tv"], vb["S"]["tv"], vb["U"]["tv"],
                 uf["all"]["gPer100"], uf["final/closed"]["gPer100"], pn, nv["1"]["g"], nv["3"]["g"],
                 d["rimes"]["final/stressed"]["rimeTv"], d["rimes"]["final/unstressed"]["rimeTv"], d["rimes"]["medial/unstressed"]["rimeTv"], d["rimes"]["initial/unstressed"]["rimeTv"]))
d0 = json.load(open(sys.argv[1].split("=", 1)[1]))
print("dictionary: secondaries per root", d0["shape"]["d"]["secondaryPerRoot"], "| unstressed full per 100 roots all", d0["unstressedFull"]["all"]["dPer100"], "final/closed", d0["unstressedFull"]["final/closed"]["dPer100"])
print(f"{'arm':16s} tv2   tv3   tv4   sec/root vP    vS    vU    uFull uFinCl | pairNovelty / novelty(1) / novelty(3) | rimeTV fin/str fin/uns med/uns ini/uns")
for r in rows:
    def f(x):
        return f"{x:.2f}" if isinstance(x, (int, float)) else json.dumps(x, ensure_ascii=False)[:60]
    print(f"{r[0]:16s} " + " ".join(f(x) for x in r[1:10]) + " | " + " / ".join(f(x) for x in r[10:13]) + " | " + " ".join(f(x) for x in r[13:]))
