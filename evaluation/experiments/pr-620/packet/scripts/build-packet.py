# Assemble packet.md from packet-template.md and the raw tables.  python3 build-packet.py <packet dir>
import sys, re
d = sys.argv[1]
t = open(f"{d}/scripts/packet-template.md").read()
blocks = []
for base in (2604000, 2704000, 2804000, 2904000):
    md = open(f"{d}/raw/main/packet-{base}-fitted-pair-trigram.md").read().splitlines()
    rows = [l for l in md if l.startswith("| ")]
    same = [l for l in md if l.startswith("Same sounds")][0]
    rows[0] = "| Seed | Today: sounds | Today | Trigram: sounds | Trigram | Parts (today / trigram) |"
    blocks.append(f"### Seeds {base:,} to {base + 47:,}\n\n" + "\n".join(rows) + f"\n\n{same}\n")
cmp = open(f"{d}/raw/trigram-0bfe02e1-vs-main.md").read().splitlines()
changed = [l for l in cmp if l.startswith("| ")] + [""] + [l for l in cmp if l.startswith("Changed:")]
t = t.replace("{{TABLES}}", "\n".join(blocks).rstrip()).replace("{{CHANGED}}", "\n".join(changed))
open(f"{d}/packet.md", "w").write(t)
print(len(t.splitlines()), "lines")
