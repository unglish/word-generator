"""Write an independent phase result from its completed block scores and gate data."""
from collections import Counter
import json
from pathlib import Path
import sys
phase=Path(sys.argv[1])
data=json.loads((phase/"summary.json").read_text())
candidate=next(k for k in data["cells"]["production/lexicon-bare"]["arms"] if k not in "ABC")
def ci(row):
    i=row["interval"]
    return f'{row["mean"]:+.3f} [{i["low"]:+.3f}, {i["high"]:+.3f}]'

def rate(u):
    return f'{u["n"]:,}/{u["denominator"]:,} ({u["pct"]:.2f}%)'

def table(heading,rows):
    print("| "+" | ".join(heading)+" |")
    print("| "+" | ".join("---" for _ in heading)+" |")
    for row in rows: print("| "+" | ".join(map(str,row))+" |")
    print()

print(f"# {phase.name.capitalize()} result for arm {candidate}\n")
failures={k:[g for g,v in c["gates"][candidate].items() if v is not True] for k,c in data["cells"].items()}
if any(failures.values()):
    print("Failed or pending gates apply in the following cells.\n")
    for k,gs in failures.items():
        if gs: print(f"- {k}, " + ", ".join(gs))
else:
    print("All registered evaluation gates passed.\n")

print("\n## Pronunciation\n")
rows=[]
for k,c in data["cells"].items():
    q=c["pairs"][candidate+"-A/poly"]
    four=c["pairs"][candidate+"-C/root4"]
    rows.append((k,ci(q),q["positiveBlocks"],four["n"],ci(four)))
table(["Profile","Polysyllabic vs A (95% CI)","Positive blocks","Scored four-root pairs","Four-root vs C (95% CI)"],rows)

print("## Bare production rhythm\n")
bare=data["cells"]["production/lexicon-bare"]["arms"][candidate]
m=bare["rhythm"]["inferred"]
rows=[(name,rate(data["target"][name]),rate(m[name]),f'{bare["rhythmGap"][name]:+.2f}') for name in data["gatedRhythmMetrics"]]
table(["Metric","Dictionary","Candidate","Difference (pp)"],rows)
print("## Runtime and generator behavior\n")
rows=[]
for k,c in data["cells"].items():
    o=c["arms"][candidate]; a=c["arms"]["A"]; b=c["arms"]["B"]
    speed=f'{o["pairedSpeedVsA"]*100:+.2f}%' if "pairedSpeedVsA" in o else "pending"
    cells=o["lengths"]
    rows.append((k," / ".join(f'{cells[str(n)]["roots"]:,}' for n in (2,3,4)),
      f'{(o["attempts"]/a["attempts"]-1)*100:+.3f}%',f'{o["fallback"]-a["fallback"]:+.3f}',
      f'{o["rime"]["surface"]-b["rime"]["surface"]:+.2f}',speed))
table(["Profile","Returned root counts 2 / 3 / 4","Attempts vs A","Fallback vs A (pp)","Rime survival vs B (pp)","Untraced throughput vs A"],rows)

print("## Phone and operation parity\n")
rows=[]
for key in data["cells"]:
    parity=Counter()
    observed=Counter()
    for path in phase.glob(key.replace("/","-")+"-*.json"):
        arms=json.loads(path.read_text())["arms"]
        parity.update({k:v for k,v in arms["A"]["counts"].items() if k.startswith(("late/","preview/","outOfScope/"))})
        observed.update({k:v for k,v in arms[candidate]["counts"].items() if k.startswith("preview/")})
    rows.append((key,parity["outOfScope/exact"],parity["late/rawAttemptParity"],
       parity["preview/sameWinnerVowelDistance/0"],parity["preview/sameWinnerVowelDistance/1"],
       observed["preview/selected/fallback"]))
table(["Profile","Out-of-scope matches","Identical raw proposals","Same winner and phones","Same winner and one vowel change","Selected preview fallbacks"],rows)
