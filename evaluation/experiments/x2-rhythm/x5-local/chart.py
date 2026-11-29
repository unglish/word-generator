#!/usr/bin/env python3
import json
import sys
from pathlib import Path

summary = json.loads(Path(sys.argv[1]).read_text())
data = summary["datasets"]
names = dict(A="Incumbent", B="Late template", C="Early primary", D="Early primary + secondary")
labels = dict(**{"lexicon-bare": "Bare lexicon", "lexicon-default": "Affix-enabled lexicon"})
groups = [(profile, data[f"production/{profile}"]) for profile in labels]
rows = []
deltas = [a["mean"] for _, group in groups for key, pair in group["pairs"].items()
          if key.startswith("A-") and (a := pair["poly"])["mean"] is not None]
span = max(0.5, *(abs(v) for v in deltas)) * 1.12
for profile, group in groups:
    rows.append(f'<h3>{labels[profile]}</h3><div class="grid">')
    rows.append('<span></span><div class="column">Retained rime survival</div><div class="column">Final-word UCI Δ</div>')
    for arm, values in group["arms"].items():
        kept, slots = values["rawSurvival"]["deliveredSurface"]
        pct = kept / slots * 100
        q = group["pairs"].get("A-" + arm, {}).get("poly", {}).get("mean", 0)
        width = abs(q) / span * 50
        left = 50 - width if q < 0 else 50
        rows.append(f'<span class="label">{names[arm]}</span>')
        rows.append(f'<div class="measure"><span class="track"><i style="width:{pct:.3f}%"></i></span>'
                    f'<b>{pct:.1f}%</b></div>')
        rows.append(f'<div class="measure"><span class="track delta" '
                    f'style="--gate:{50 + 0.5/span*50:.3f}%"><i '
                    f'class="{"negative" if q < 0 else ""}" style="left:{left:.3f}%;width:{width:.3f}%"></i></span>'
                    f'<b>{q:+.2f}</b></div>')
    rows.append("</div>")
page = """<!doctype html><html lang="en"><meta charset="utf-8">
<title>X2 development results</title>
<style>
body{margin:0;font:14px var(--font-sans,system-ui);color:var(--foreground,#29343b)}
h3{margin:14px 0 8px;font-size:15px}
.grid{display:grid;grid-template-columns:minmax(95px,1.15fr) minmax(84px,1fr) minmax(84px,1fr);gap:7px 12px;align-items:center}
.column{font-size:12px;color:var(--muted-foreground,#697881);line-height:1.2}
.label{line-height:1.2}
.measure{display:flex;align-items:center;gap:6px}
.measure b{font:12px var(--font-mono,monospace);min-width:40px;text-align:right}
.track{position:relative;display:block;flex:1;height:12px;background:var(--muted,#e9eef0);border-radius:2px}
.track i{position:absolute;inset:0 auto 0 0;border-radius:2px;background:var(--chart-2,#238a83)}
.track i.negative{background:var(--chart-4,#b6573f)}
.delta::before,.delta::after{content:"";position:absolute;left:50%;inset-block:-2px;border-left:1px solid var(--foreground,#29343b)}
.delta::after{left:var(--gate);border-left:1px dashed var(--muted-foreground,#697881)}
p{font-size:12px;color:var(--muted-foreground,#697881);margin:12px 0 2px;line-height:1.45}
@media(max-width:500px){.grid{gap:7px 6px}.measure{gap:3px}.measure b{font-size:11px;min-width:34px}.label{font-size:12px}}
</style>
""" + "\n".join(rows) + """
<p>Production letter targets. Rime survival uses all delivered root slots. UCI uses paired polysyllabic words and is shown in bigram percentile points versus the incumbent. The dashed line marks the +0.50 quality gate.</p>
</html>
"""
Path(sys.argv[2]).write_text(page)
