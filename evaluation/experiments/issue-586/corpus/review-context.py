"""Recount reviewed environments in the pinned #568 source cohort. Use Python 3."""
from argparse import ArgumentParser
from collections import Counter, defaultdict
import gzip
from hashlib import sha256
import json
from pathlib import Path
import re

arguments = ArgumentParser()
arguments.add_argument("roots", type=Path)
arguments.add_argument("cmudict", type=Path)
arguments.add_argument("output", type=Path)
args = arguments.parse_args()
if sha256(args.cmudict.read_bytes()).hexdigest() != "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22":
    raise SystemExit("CMUdict source digest does not match the audited root builder")

roots = list(map(json.loads, gzip.open(args.roots, "rt")))
dictionary = args.cmudict.read_text().splitlines()
groups = re.compile(r"[aeiouy]+")
vowels = {"AE": "a", "EH": "e", "IH": "i", "AH": "u", "AA": "o", "UH": "u"}
direct = {"K": ("ck", "c", "k"), "CH": ("tch", "ch"), "JH": ("dg", "g", "j")}
tense = {"AA", "AO", "UH", "UW", "IY", "EY", "AY", "OY", "AW", "OW"}
suffixes = {"y", "ey", "ery", "er", "es", "ing", "ish", "ed", "able", "ory", "ist", "ism", "ous", "age"}
marked_contractions = {"betcha","gotcha"}
# The mechanical spelling/phone test alone also splits hockey as hock + ey, ketchup
# as ketch + up and ruckus as ruck + us. This sensitivity removes only reviewed,
# transparent modern boundaries at the particular consonant, not every possible split.
reviewed_joins = {
    "backup", "blacken", "bloodsucker", "bloodsucking", "checkerboard", "checkup",
    "cocksucker", "cocky", "crackerjack", "crockery", "duckies", "ducky", "firecracker",
    "gimmicky", "jackass", "lockup", "lucky", "meatpacking", "mockery", "mockingbird",
    "motherfucker", "motherfucking", "mucky", "nutcracker", "pickup", "picky", "plucky",
    "politicking", "puckish", "rocky", "sicken", "slacken", "sticky", "stocky", "tacky",
    "thicken", "trickery", "tricky", "wacky", "woodpecker",
    "betcha", "bitchy", "catchy", "flycatcher", "gotcha", "hatchery", "itchy",
    "patchy", "scratchy", "sketchy", "twitchy", "wretched",
    "allegedly", "drudgery",
}
surface_phones = {}
stem_phones = {r["source"]["spelling"]: [p["raw"] for p in r["phones"]] for r in roots}
for r in roots:
    for surface in r["surfaces"]:
        tokens = dictionary[surface["line"] - 1].split("#", 1)[0].split()
        label = re.sub(r"\(\d+\)$", "", tokens[0])
        assert label == surface["spelling"], (label, surface)
        if label in surface_phones:
            assert surface_phones[label] == tokens[1:]
        surface_phones[label] = tokens[1:]

def sounds(xs):
    return tuple(x.rstrip("012") for x in xs)

def root_seam(word, phones, boundary, after):
    """Conservative sensitivity only: does independently attested material end at the target?"""
    left, right = word[:boundary], word[boundary:]
    if word in marked_contractions:
        return "contraction"
    prefix, tail = sounds(phones[:after]), sounds(phones[after:])
    if right in suffixes:
        for pos in range(max(0, len(left) - 20), len(left) - 1):
            if pos and left[:pos] not in surface_phones:
                continue
            for base in (left[pos:], left[pos:] + "e"):
                if base in surface_phones:
                    ph = sounds(surface_phones[base])
                    if ph and len(ph) <= len(prefix) and prefix[-len(ph):] == ph:
                        return "possible-suffix"
    if len(right) > 1 and right in surface_phones and sounds(surface_phones[right]) == tail:
        for base in (left, left + "e"):
            if base in surface_phones and sounds(surface_phones[base]) == prefix:
                return "possible-compound"
    return None

def rows_from(words):
    for word, phones in words.items():
        nuclei = [i for i, p in enumerate(phones) if p[-1:].isdigit()]
        glyphs = list(groups.finditer(word))
        if len(glyphs) != len(nuclei):
            continue
        for i, (left, right) in enumerate(zip(nuclei, nuclei[1:])):
            if right != left + 2:
                continue
            sound = phones[left+1]
            if sound not in direct:
                continue
            lhs, rhs = glyphs[i:i+2]
            form = word[lhs.end():rhs.start()]
            if form not in direct[sound] or phones[left][-1] == "0" or vowels.get(phones[left][:-1]) != lhs.group():
                continue
            if sound == "JH" and not rhs.group().startswith("e"):
                continue
            yield dict(word=word, left=phones[left][:-1], right=phones[right], right_letters=rhs.group(),
                       sound=sound, form=form, lengths=str(min(4,len(nuclei))), at_end=rhs.end() == len(word),
                       seam=root_seam(word, phones, rhs.start(), right))

rows = {name: list(rows_from(cohort)) for name,cohort in (("audited_roots",stem_phones),("audited_surfaces",surface_phones))}

def shape(row):
    if row["left"] == "UH":
        return False
    if row["sound"] == "JH" and (row["right_letters"] not in {"e","eo"} or row["at_end"]):
        return False
    if row["right"][:-1] in tense:
        return row["sound"] in {"K","CH"} and row["at_end"] and row["right"][:-1]=="IY" and row["right_letters"] == "y"
    return True

def ratio(rs):
    rs = list(rs)
    return [sum(r["form"] == direct[r["sound"]][0] for r in rs), len(rs)]

def split(rs,key,categories):
    return {k:ratio(r for r in rs if r[key] == k) for k in categories}

report = {}
for name, rr in rows.items():
    sub = {}
    for sound in direct:
        base=[r for r in rr if r["sound"] == sound]
        filt=[r for r in base if shape(r)]
        sub[sound] = {
          "original": ratio(base),
          "reviewed": ratio(filt),
          "reviewed_by_length": split(filt, "lengths", ("2","3","4")),
          "reviewed_by_left": split(filt,"left",vowels),
          "reviewed_by_right_letters":split(filt,"right_letters",sorted({r["right_letters"] for r in filt})),
          "reviewed_excluding_possible_joins": ratio(r for r in filt if not r["seam"]),
          "reviewed_excluding_joins_by_length":split([r for r in filt if not r["seam"]], "lengths", ("2","3","4")),
          "reviewed_without_named_joins":ratio(r for r in filt if r["word"] not in reviewed_joins),
          "reviewed_without_named_joins_by_length":split([r for r in filt if r["word"] not in reviewed_joins], "lengths", ("2","3","4")),
          "named_joins_removed":[r for r in filt if r["word"] in reviewed_joins],
          "original_by_left": split(base,"left",vowels),
          "reviewed_possible_joins":[r for r in filt if r["seam"]],
          "reviewed_following_eo":[r for r in filt if r["right_letters"]=="eo"],
          "original_final_y_or_ey":[r for r in base if r["at_end"] and r["right_letters"] in {"y","ey"}],
        }
    report[name] = sub
args.output.write_text(json.dumps({"rootCount":len(roots), "surfaceCount":len(surface_phones), "cohorts":report},
                                  ensure_ascii=False,indent=2)+"\n")
for n,cs in report.items():
    print(n)
    for s,c in cs.items():
        print(s,c["reviewed"],c["reviewed_by_length"],c["reviewed_without_named_joins"],c["reviewed_without_named_joins_by_length"],c["original_by_left"])
