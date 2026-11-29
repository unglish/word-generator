from collections import Counter
import json
from pathlib import Path
import sys
p=Path(sys.argv[1])
d=json.loads((p/"summary.json").read_text())
q=d["cells"]
b=q["production/lexicon-bare"]["arms"]
target=d["target"]
labels=tuple(b)

def table(header, rows):
    print("| " + " | ".join(header) + " |")
    print("| " + " | ".join("---" for _ in header) + " |")
    for row in rows:
        print("| "+" | ".join(map(str,row))+" |")
    print()

def rate(r):
    return f'{r["pct"]:.2f}% ({r["n"]:,}/{r["denominator"]:,})' if r["pct"] is not None else "—"

def qscore(a):
    ci=a["interval"]
    return f'{a["mean"]:+.3f} [{ci["low"]:+.3f}, {ci["high"]:+.3f}]'

print("## Rhythm in bare production roots\n")
keys=d["gatedRhythmMetrics"]
table(["Metric","Reference",*labels],[
    (k,rate(target[k]),*(rate(b[L]["rhythm"]["inferred"][k]) for L in labels)) for k in keys])
print("## Paired pronunciation quality\n")
out=[]
for key,cell in q.items():
    for arm in labels:
        if arm=="A": continue
        compare=cell["pairs"]
        poly=compare[f"{arm}-A/poly"]
        if arm=="C":
            four=compare["C-A/root4"];four_score="against A: "+qscore(four)
        elif arm=="B":
            four=compare["B-A/root4"];four_score="against A: "+qscore(four)
        else:
            four=compare[f"{arm}-C/root4"];four_score=qscore(four)
        out.append((key,arm,qscore(poly),f'{poly["positiveBlocks"]}/15',f'{four["n"]:,}',four_score))
table(["Target/profile","Arm","Poly vs A (95% CI)","Positive blocks","Paired four roots","Four vs C (95% CI)"],out)
print("## Operations and parity\n")
out=[]
for key,cell in q.items():
    for arm,a in cell["arms"].items():
        base=cell["arms"]["A"]
        ranks=a["lengths"]
        four=ranks["4"]
        out.append((key,arm," / ".join(f'{ranks[str(i)]["roots"]:,}' for i in (2,3,4)),
                    f'{four["meanWritten"]:.3f} / {four["meanRootPhones"]:.3f}',
                    f'{a["attempts"]:.3f} / {four["attempts"]:.3f}',
                    f'{a["fallback"]:.3f}% / {four["fallback"]:.3f}%',
                    f'{a["rime"]["surface"]:.2f}% / {a["rimeFour"]["surface"]:.2f}%',
                    f'{a["pairedSpeedVsA"]*100:+.2f}%' if "pairedSpeedVsA" in a else "pending"))
table(["Target/profile","Arm","Root lengths 2 / 3 / 4","Four written chars / root phones","Attempts all / 4","Fallback all / 4","Retained rime all / 4","Paired speed vs A"],out)
print("## Actual morphology on returned four-syllable words\n")
rows=[]
for key,cell in q.items():
    for arm,a in cell["arms"].items():
        suffixes=Counter()
        by_length=Counter()
        for path,n in a["returnedSuffix"].items():
            suffix,length,_=path.split("/")
            suffixes[suffix]+=n
            if suffix!="bare": by_length[length]+=n
        n=sum(by_length.values())
        if not n: continue
        r=a["rhythm"]["returned-affixed"]
        rows.append((key,arm,n," / ".join(f"{l}: {by_length[l]}" for l in sorted(by_length)),
                     suffixes["tion"],suffixes["sion"],rate(r["secondary/4"]),rate(r["contour/2010"])))
table(["Cell","Arm","Affixed returned 4","Root lengths","Attached -tion","Attached -sion","Any secondary","Secondary 1, primary 3"],rows)
