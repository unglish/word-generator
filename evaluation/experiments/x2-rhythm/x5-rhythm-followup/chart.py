"""Create the inline T3 decision chart from completed phase decisions."""
from html import escape
import json
from pathlib import Path
import sys

PHASES = {
    "tuning-stable": "Archived top-up",
    "tuning-returned": "Returned-vowel tuning",
    "replication-returned": "Development replication",
    "terminal-returned": "Terminal confirmation",
    "tuning-hybrid": "Four-syllable intervention",
    "replication-hybrid": "Four-syllable replication",
    "terminal-hybrid": "Terminal confirmation",
    "replication-stable": "Top-up replication",
    "terminal-stable": "Terminal confirmation",
}
COLORS = [f"--chart-{i}" for i in range(1, 7)]
paths = [p for arg in sys.argv[1:] if (p := Path(arg) / "decision.json").exists()]
rows = [(PHASES[p.parent.name], json.loads(p.read_text())) for p in paths]
assert rows

parts = ['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root { color: var(--foreground); font-family: var(--font-sans, system-ui); }
main { padding-block: 8px; }
h2 { margin: 12px 0 5px; font-size: 17px; font-weight: 650; }
p { margin: 0 0 10px; font-size: 13px; color: var(--muted-foreground); }
.grid { display: grid; gap: 10px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.grid.quality { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.panel { min-width: 0; padding: 16px; background: var(--card); border-radius: var(--radius, 12px); }
.panel strong { display: block; min-height: 30px; font-size: 13px; }
.plot { position: relative; border-bottom: 1px solid var(--border); }
.band { position: absolute; top: 0; height: 100%; background: var(--accent-surface); border-inline: 1px solid var(--border); }
.floor { position: absolute; height: 100%; border-left: 1px dashed var(--muted-foreground); }
.datum { height: 20px; position: relative; }
.dot { height: 9px; width: 9px; border-radius: 50%; position: absolute; top: 6px; transform: translateX(-50%); }
.interval { position: absolute; height: 2px; top: 10px; opacity: .75; }
.scale { display: flex; justify-content: space-between; font-size: 10px; color: var(--muted-foreground); margin-top: 5px; }
.legend { margin: 10px 0 8px; display: flex; flex-wrap: wrap; gap: 4px 14px; }
.key { font-size: 12px; }
.swatch { display: inline-block; height: 8px; width: 8px; border-radius: 50%; margin-right: 6px; vertical-align: 1px; }
@media (max-width: 480px) { .grid { gap: 6px; } .panel { padding-inline: 9px; } }
</style><main><h2>Secondary stress in bare roots</h2>
<p>Share of roots with a secondary mark. Shading covers ±5 percentage points around the dictionary rate.</p>
<div class="grid">''']


def pos(x, left, right):
    return 100 * (x - left) / (right - left)


def panel(label, first, last, band, data, unit):
    parts.append(f'<div class="panel"><strong>{label}</strong><div class="plot">')
    if isinstance(band, tuple):
        low, high = [pos(x, first, last) for x in band]
        parts.append(f'<div class="band" style="left:{low}%;width:{high-low}%"></div>')
    else:
        parts.append(f'<div class="floor" style="left:{pos(band,first,last)}%"></div>')
    for index, (name, estimate, interval) in enumerate(data):
        color = f"var({COLORS[index]})"
        title = f"{name}: {estimate:.2f}{unit}"
        if interval:
            title += f", seed 95% interval [{interval[0]:.2f}, {interval[1]:.2f}]"
        parts.append(f'<div class="datum" title="{escape(title)}" aria-label="{escape(title)}">')
        if interval:
            low, high = [pos(x, first, last) for x in interval]
            parts.append(f'<div class="interval" style="left:{low}%;width:{high-low}%;background:{color}"></div>')
        parts.append(f'<div class="dot" style="left:{pos(estimate,first,last)}%;background:{color}"></div></div>')
    parts.append(f'</div><div class="scale"><span>{first:g}{unit}</span><span>{last:g}{unit}</span></div></div>')


for n, label in [("2", "Two syllables"), ("3", "Three syllables"), ("4", "Four syllables")]:
    target = rows[0][1]["rhythm"][n]["dictionary"]["rate"]
    data = [(phase, d["rhythm"][n]["C"]["rate"], None) for phase, d in rows]
    panel(label, 15, 72, (target - 5, target + 5), data, "%")
parts.append('''</div><h2>Pronunciation quality versus A</h2>
<p>Paired phoneme-bigram percentile points. Whiskers show 95% intervals across seed blocks. The dashed line marks the +0.5 floor.</p>
<div class="grid quality">''')
all_uci = [d["quality"][f"production/{p}"]["interval95"] for _, d in rows
           for p in ("lexicon-bare", "lexicon-default")]
left = min(0.2, min(l for l, _ in all_uci) - 0.05)
right = max(1.3, max(r for _, r in all_uci) + 0.05)
for p, label in [("lexicon-bare", "Bare"), ("lexicon-default", "Affix-enabled")]:
    records = [(phase, row["quality"], row["interval95"]) for phase, d in rows
               for row in [d["quality"][f"production/{p}"]]]
    panel(label, left, right, 0.5, records, "")
parts.append('</div><div class="legend">')
for index, (name, _) in enumerate(rows):
    parts.append(f'<span class="key"><span class="swatch" style="background:var({COLORS[index]})"></span>{escape(name)}</span>')
parts.append("</div></main></html>")
Path("outcome.html").write_text("\n".join(parts))
