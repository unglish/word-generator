import json
from pathlib import Path
import sys
p = Path(sys.argv[1])
s = json.loads((p/"summary.json").read_text())
available=s["cells"]["production/lexicon-bare"]["arms"]
sources={arm:s for arm in available if arm not in ("A","B")}
if p.name=="development":
    for name,arm in (("development-late","L"),("development-vowels","M"),("development-preview","N"),("development-wider","O")):
        other=p.parent/name/"summary.json"
        if other.is_file(): sources[arm]=json.loads(other.read_text())
bare = {arm:d["cells"]["production/lexicon-bare"]["arms"][arm] for arm,d in sources.items()}
show = [("contour/2010", "Secondary 1, primary 3"), ("primary/3", "Primary on slot 3"),
        ("secondarySlot/1", "Secondary on slot 1"), ("adjacency", "Adjacent stress"),
        ("secondary/4", "Any secondary")]
palette = {k:v for k,v in {"C":"--chart-3", "J":"--chart-1", "E":"--chart-2", "L":"--chart-4", "M":"--chart-5", "N":"--chart-6", "O":"--accent"}.items() if k in sources}
pct = lambda v: f"{v:.1f}%"
rows = []
for metric, title in show:
    goal = s["target"][metric]["pct"]
    bars = []
    for arm, color in palette.items():
        value = bare[arm]["rhythm"]["inferred"][metric]["pct"]
        bars.append(f'<div class="track"><span class="band" style="--lo:{max(0,goal-5):.3f}%;--span:{min(10,goal+5,105-goal):.3f}%"></span><span class="bar" style="--value:{value:.3f}%;--series:var({color})"></span><span class="target" style="--reference:{goal:.3f}%"></span></div><span class="num">{pct(value)}</span>')
    rows.append(f'<section><h3>{title} <small>Dictionary {pct(goal)}</small></h3><div class="bars">{"".join(bars)}</div></section>')
points = []
for profile in ("lexicon-bare","lexicon-default"):
    key = "production/"+profile
    for arm, source in sources.items():
        if arm=="C": continue
        cell=source["cells"][key]["pairs"][arm+"-C/root4"]
        ci=cell["interval"]
        points.append((profile,arm,cell["mean"],ci["low"],ci["high"]))
first=min(-1.0, min(lo for _,_,_,lo,_ in points))
last=max(0.5, max(hi for _,_,_,_,hi in points))
scale=lambda x:100*(x-first)/(last-first)
quality=[]
for profile,arm,mu,lo,hi in points:
    quality.append(f'<div class="qrow"><span>{profile.removeprefix("lexicon-").title()} {arm}</span><span class="qtrack" style="--floor:{scale(-.5):.4f}%;--lo:{scale(lo):.4f}%;--span:{scale(hi)-scale(lo):.4f}%;--value:{scale(mu):.4f}%;--series:var({palette[arm]})"><i></i><b></b></span><span class="num">{mu:+.2f} [{lo:+.2f}, {hi:+.2f}]</span></div>')
legend = "".join(f'<span><i style="background:var({palette[arm]})"></i>{label}</span>' for arm,label in (("C","Stable"),("J","Joint"),("E","Planned ending"),("L","Legal"),("M","Vowel-sensitive"),("N","Bounded preview"),("O","Wider preview")) if arm in palette)
doc = f'''<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Four-syllable rhythm and pronunciation</title>
<style>
body {{color:var(--foreground);font:14px var(--font-sans,system-ui);}}
h2 {{font-size:18px;margin:16px 0 8px;}}
p {{color:var(--muted-foreground);margin:5px 0 12px;line-height:1.45;}}
h3 {{font-size:13px;font-weight:600;margin:10px 0 5px;display:flex;justify-content:space-between;gap:8px;}}
small {{font-size:12px;color:var(--muted-foreground);font-weight:400;}}
.legend {{display:flex;gap:15px;flex-wrap:wrap;margin:8px 0 13px;}}
.legend span {{display:flex;align-items:center;gap:6px;white-space:nowrap;}}
.legend i {{width:8px;height:8px;border-radius:2px;}}
.bars {{display:grid;grid-template-columns:minmax(0,1fr) 48px;align-items:center;gap:4px 10px;}}
.track {{position:relative;height:12px;background:var(--muted);border-radius:3px;}}
.bar,.band,.target {{display:block;position:absolute;height:100%;}}
.band {{left:var(--lo);width:var(--span);background:var(--success-surface,var(--accent-surface));}}
.bar {{z-index:1;left:0;width:var(--value);height:65%;top:17%;background:var(--series);border-radius:2px;}}
.target {{z-index:2;left:var(--reference);border-left:1px solid var(--foreground);}}
.num {{font-variant-numeric:tabular-nums;text-align:right;font-size:12px;white-space:nowrap;}}
.qrow {{display:grid;grid-template-columns:77px minmax(0,1fr) auto;align-items:center;gap:9px;margin:10px 0;}}
.qtrack {{position:relative;height:15px;background:var(--muted);border-radius:3px;}}
.qtrack:before {{content:"";position:absolute;left:var(--floor);height:100%;border-left:1px dashed var(--foreground);}}
.qtrack i {{position:absolute;left:var(--lo);width:var(--span);top:7px;border-top:2px solid var(--series);}}
.qtrack b {{position:absolute;left:var(--value);top:4px;width:8px;height:8px;transform:translateX(-50%);border-radius:50%;background:var(--series);}}
@media(max-width:420px) {{.qrow {{grid-template-columns:62px minmax(0,1fr) auto;gap:6px;}}}}
</style>
<main><h2>Placement in bare four-syllable roots</h2>
<div class="legend">{legend}</div>
<p>The marker is the dictionary rate. Shading spans the registered ±5 percentage-point band.</p>
{"".join(rows)}
<h2>Pronunciation score versus stable</h2>
<p>Paired four-syllable UCI deltas and 95% block intervals. The dashed line marks −0.50.</p>
{"".join(quality)}</main></html>'''
(p/"comparison.html").write_text(doc)
