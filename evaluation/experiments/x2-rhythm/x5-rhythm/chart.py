"""Create the thread chart directly from the measured rhythm metrics."""
import json
from pathlib import Path
import sys

trial = Path(sys.argv[1])
dev = json.loads((trial/"metrics.json").read_text())
held = json.loads((Path(sys.argv[2])/"metrics.json").read_text()) if len(sys.argv)>2 else None

series = [
    ("Incumbent A", dev["incumbent"], 1),
    ("Early primary C", dev["presetC"], 2),
    ("Candidate · development", dev["candidate"], 3),
]
if held:
    series.append(("Candidate · confirmation", held["candidate"], 4))

fallback = ["#667085", "#9e52be", "#19705d", "#2174ce"]
rows = []
for length in "234":
    target = dev["candidate"][length]["reference"]
    band = f"left:{target-5:.3f}%;width:10%"
    rows.append(f'<div class="group"><h3>{length} syllables <small>Dictionary {target:.1f}%</small></h3>')
    for name, values, color in series:
        value = values[length]["retained"]
        rows.append(f'<div class="row"><span>{name}</span><div class="track"><i class="band" style="{band}"></i>'
                    f'<i class="fill" style="width:{value:.3f}%;background:var(--chart-{color},{fallback[color-1]})"></i>'
                    f'<i class="target" style="left:{target:.3f}%"></i></div><b>{value:.1f}%</b></div>')
    rows.append('</div>')

print("""<!doctype html><html lang="en"><meta charset="utf-8"><style>
body{font:14px var(--font-sans,system-ui);color:var(--foreground,#16202a)}
h2{font-size:17px;margin:0 0 4px}p{margin:0 0 14px;color:var(--muted-foreground,#53606b)}
.group{margin-bottom:12px}h3{font-weight:650;font-size:13px;margin:0 0 4px}
small{font-size:12px;color:var(--muted-foreground,#53606b);margin-left:8px;font-weight:400}
.row{display:grid;grid-template-columns:minmax(95px,185px) minmax(85px,1fr) 50px;align-items:center;gap:8px;min-height:25px}
.row span{font-size:12px}b{font-variant-numeric:tabular-nums;text-align:right;font-weight:550}
.track{position:relative;height:11px;background:var(--muted,#edf1f4);border-radius:2px}
.fill,.band,.target{position:absolute;display:block}.fill{height:5px;left:0;top:3px;border-radius:2px}
.band{height:11px;background:var(--accent-surface,var(--secondary,#d0ebe4))}
.target{width:1px;background:var(--foreground,#16202a);height:11px}
@media(max-width:460px){.row{grid-template-columns:116px 1fr 44px}}
</style><body>
<h2>Bare roots retaining secondary stress</h2>
<p>Audited-min3 syllables. The shaded band is within ±5 points of the dictionary.</p>""")
print("\n".join(rows))
print("</body></html>")
