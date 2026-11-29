"""Publish a pair of blinded read-aloud forms and initialize individual response files."""
import argparse
import csv
import gzip
import io
import json
import os
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
from statistics import median, quantiles
from tempfile import NamedTemporaryFile

packet_dir = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("directory", nargs="?", type=Path, default=packet_dir, help="output directory for this edition")
parser.add_argument("--listener", type=int, help="positive listener number (default: initialize listeners 1 and 2)")
args = parser.parse_args()
if args.listener is not None and args.listener < 1:
    parser.error("--listener must be positive")
directory = args.directory.resolve()
source = directory / "population.jsonl.gz"
with gzip.open(source if source.exists() else packet_dir / source.name, "rt") as stream:
    population = [json.loads(line) for line in stream]


def rank(purpose, row):
    identity = f"X2-replication-listening/v1/{purpose}/{row['profile']}/{row['key']}"
    return sha256(identity.encode()).hexdigest()


def sign(row):
    delta = row["delta"]
    if delta is None:
        return "unscored"
    return "gain" if delta > 0 else "loss" if delta < 0 else "tie"


def signed(value):
    return f"{value:+.2f}" if value else "0.00"


def change(row):
    if row["mechanism"] == "one vowel":
        if row["C"]["s"] != row["O"]["s"]:
            return "stress and one vowel changed"
        return "one vowel changed with the same stress"
    return row["mechanism"]


groups = defaultdict(list)
for row in population:
    groups[row["profile"], row["mechanism"], sign(row)].append(row)

chosen = []
used = set()


def take(group, predicate=lambda row: True, magnitude=None, side_stratum=0):
    eligible = [row for row in groups[group] if row["key"] not in used and predicate(row)]
    assert eligible, group
    target = 0
    if magnitude:
        sizes = [abs(row["delta"]) for row in eligible]
        target = median(sizes) if magnitude == "median" else quantiles(sizes, n=5, method="inclusive")[3]
    selected = min(eligible, key=lambda row: (
        abs(abs(row["delta"]) - target) if magnitude else 0,
        rank("sample", row),
    ))
    used.add(selected["key"])
    # Cross the two profiles with the target contour, magnitude or score direction.
    # Each form balances the matched comparisons even when used on its own.
    profile, mechanism, _ = group
    offset = sha256(mechanism.encode()).digest()[0] % 2
    side = (offset + (profile == "lexicon-default") + side_stratum) % 2
    options = ["C", "O"] if side == 0 else ["O", "C"]
    chosen.append({**selected, "options": options, "mirror_options": options[::-1],
                   "spoken_stress_changed": selected["C"]["s"] != selected["O"]["s"],
                   "change": change(selected)})


for profile in ["lexicon-bare", "lexicon-default"]:
    affixes = profile == "lexicon-default"
    take((profile, "same pronunciation", "tie"), lambda r: r["C"]["text"] == r["O"]["text"])
    for target_contour in [True, False]:
        take((profile, "stress contour", "tie"), lambda r:
             (r["O"]["r"] == "2010") == target_contour
             and r["C"]["r"] != r["O"]["r"]
             and (not affixes or (len(r["O"]["s"]) > 4) == target_contour),
             side_stratum=int(target_contour))
    for result in ["loss", "gain"]:
        for magnitude in ["median", "upper fifth"]:
            take((profile, "one vowel", result), lambda r:
                 not affixes or r["O"]["t"] == (magnitude == "upper fifth"), magnitude,
                 side_stratum=(magnitude == "upper fifth") + (result == "loss"))
        take((profile, "winner switch", result), lambda r: not affixes or r["O"]["t"], "median",
             side_stratum=int(result == "loss"))
    take((profile, "one vowel", "tie"))
    if groups.get((profile, "winner switch", "tie")):
        take((profile, "winner switch", "tie"))

chosen.sort(key=lambda row: rank("row-order", row))

instructions = (
    "Read both pronunciations aloud, in the order shown, or have someone read them to you. "
    "Which sounds more natural as an English word? Enter A, B, or either in the choice column "
    "of your assigned response CSV. Check that its edition and form match this page. "
    "The mark ˈ comes before the strongest beat and ˌ before a lighter beat. "
    "An affix can make a spoken word longer than its four-syllable root."
)
forms = {"1": [], "2": []}
key = [
    "# Four-syllable listening key",
    "",
    "Open after recording your choices. C is the confirmed stable rule. O is the experimental four-syllable rule. The score is the percentile for pairs of neighboring phones in the final word. It ignores stress and aspiration. A positive change favors O on that measure. Your listening preference answers a separate question.",
    "",
    "A stress-contour pair keeps the same native phones while the stress marks change. Aspiration can follow the new stress. In each sampled pair labeled “stress and one vowel changed,” the same root proposal won and both the spoken stress pattern and one spoken vowel changed. A vote on that row applies to the combined pronunciation. A winner switch returns a different root proposal from the same word key.",
    "",
    "| Row | Stable option on form 1 | Stable option on form 2 | Change | Stable spelling → experimental spelling | Stable score → experimental score | Δ points |",
    "| --- | --- | --- | --- | --- | --- | ---: |",
]
details = [
    "",
    "## Root and spoken word",
    "",
    "Each digit represents one syllable, with 1 for primary stress, 2 for secondary stress, and 0 for unstressed. Contours and zero-based attempt indices are written in stable-to-experimental order. Vowel positions count from one in the final spoken word.",
    "",
    "| Row | Production profile | Affix attached C / O | Root contour | Spoken contour | Winning attempt C / O | Vowel change | Word key |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
]
answers = []
for number, row in enumerate(chosen, 1):
    c, o = row["C"], row["O"]
    stable_sides = []
    for form, order in [("1", row["options"]), ("2", row["mirror_options"])]:
        a, b = (row[label] for label in order)
        forms[form].append(f"| {number} | /{a['ipa']}/ | /{b['ipa']}/ |")
        stable_sides.append("A" if order[0] == "C" else "B")
    key.append(f"| {number} | {' | '.join(stable_sides)} | {row['change']} · {sign(row)} | {c['text']} → {o['text']} | {c['i']:.2f} → {o['i']:.2f} | {signed(row['delta'])} |")
    vowel = row["vowel"]
    vtext = f"{vowel['syllable']} · /{vowel['before']}/ → /{vowel['after']}/" if vowel else "—"
    attached = " / ".join("yes" if side["t"] else "no" for side in (c, o))
    details.append(f"| {number} | {row['profile']} | {attached} | {c['r']} → {o['r']} | {c['s']} → {o['s']} | {c['w']} / {o['w']} | {vtext} | {row['key']} |")
    answers.append({"row": number, **row})
key.extend(details)
key.extend([
    "",
    "## How often each change occurred",
    "",
    "The sheet deliberately gives uncommon changes enough examples to hear them. Use the counts below for their frequency. One affix-enabled pair had no score in either arm.",
    "",
    "| Change | Score direction | Bare population | Bare prompts | Affix-enabled population | Affix-enabled prompts |",
    "| --- | --- | ---: | ---: | ---: | ---: |",
])
def condition(row):
    return row["profile"], change(row), sign(row)


sample = Counter(map(condition, chosen))
census = Counter(map(condition, population))
for mechanism, direction in sorted({(m, s) for _, m, s in census}):
    counts = [value for p in ["lexicon-bare", "lexicon-default"] for value in
              (census[p, mechanism, direction], sample[p, mechanism, direction])]
    key.append("| " + " | ".join([mechanism, direction, *(f"{n:,}" for n in counts)]) + " |")

assert len(chosen) == len(used) == 21
assert abs(sum(r["options"][0] == "C" for r in chosen) - sum(r["options"][0] == "O" for r in chosen)) == 1

# Bind answers to the actual prompts, identities and side assignments, including identical-IPA controls.
payload = json.dumps([instructions, forms, answers], ensure_ascii=False, sort_keys=True, separators=(",", ":"))
edition = sha256(payload.encode()).hexdigest()[:16]
for answer in answers:
    answer["edition"] = edition


def create_once(path, data):
    """Publish a complete file atomically and report whether it was created."""
    path.parent.mkdir(parents=True, exist_ok=True)
    staged = NamedTemporaryFile(dir=path.parent, delete=False)
    temp = Path(staged.name)
    try:
        with staged:
            staged.write(data)
        try:
            os.link(temp, path)
        except FileExistsError:
            return False
        return True
    finally:
        temp.unlink()


def publish_once(path, content):
    data = content.encode("utf-8")
    if not create_once(path, data) and path.read_bytes() != data:
        raise SystemExit(f"{path} already contains different data. Use a fresh output directory.")


response_header = ["edition", "form", "row", "choice"]
row_ids = [str(answer["row"]) for answer in answers]


def filled_count(path, form):
    remaining = set(row_ids)
    filled = 0
    try:
        with path.open(encoding="utf-8-sig", newline="") as source:
            reader = csv.reader(source, strict=True)
            if next(reader, None) != response_header:
                raise SystemExit(f"{path}: expected CSV header {','.join(response_header)}.")
            for row in reader:
                if len(row) != len(response_header):
                    raise SystemExit(f"{path}: expected four fields at line {reader.line_num}.")
                saved_edition, saved_form, number, choice = row
                if (saved_edition, saved_form) != (edition, form):
                    raise SystemExit(f"{path}: line {reader.line_num} must match edition {edition} and form {form}.")
                if number not in remaining:
                    raise SystemExit(f"{path}: duplicate or unknown row number at line {reader.line_num}.")
                remaining.remove(number)
                if choice not in ("", "A", "B", "either"):
                    raise SystemExit(f"{path}: row {number} requires A, B, either, or a blank choice.")
                if choice:
                    filled += 1
    except (UnicodeError, csv.Error, OSError) as error:
        raise SystemExit(f"{path}: could not read the response CSV ({error}).") from error
    if remaining:
        raise SystemExit(f"{path}: missing {len(remaining)} of {len(row_ids)} required rows.")
    return filled


def listener_handoff(listener):
    form = "1" if listener % 2 else "2"
    prefix = f"listener-{listener:03d}-{edition}"
    folder = directory / "responses"
    response = folder / f"{prefix}-form-{form}.csv"
    for other in sorted(folder.glob(f"{prefix}-*.csv")):
        if other != response:
            raise SystemExit(f"Conflicting response file for listener {listener} in this edition: {other}")

    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(response_header)
    writer.writerows((edition, form, number, "") for number in row_ids)
    created = create_once(response, buffer.getvalue().encode("utf-8"))
    filled = 0 if created else filled_count(response, form)
    status = "created" if created else "existing"
    return f"Listener {listener} ({status}, {filled} of {len(row_ids)} filled): {directory / form_names[form]} and {response}"


publish_once(directory / "answers.json", json.dumps(answers, ensure_ascii=False, indent=2) + "\n")
key.insert(2, f"Edition `{edition}`. Match the edition and form in the listener’s CSV before scoring.\n")
publish_once(directory / "answers.md", "\n".join(key) + "\n")
form_names = {"1": "blind.md", "2": "blind-mirrored.md"}
for form, prompts in forms.items():
    sheet = [f"# Four-syllable read-aloud · form {form}", "", f"Edition `{edition}`.", "",
             instructions, "", "| Row | Option A | Option B |", "| --- | --- | --- |", *prompts]
    publish_once(directory / form_names[form], "\n".join(sheet) + "\n")

handoffs = [listener_handoff(listener) for listener in ([args.listener] if args.listener else [1, 2])]
print("Include this reminder with the two files.\nBefore rating, please tell the coordinator if you "
      "or anyone reading aloud for you knows the experiment or has seen earlier examples, keys, methods or results.")
print(*handoffs, sep="\n")
