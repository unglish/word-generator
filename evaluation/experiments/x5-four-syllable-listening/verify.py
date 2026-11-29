"""Check the listening material and exercise the response workflow in a disposable directory."""
import csv
import gzip
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory

packet = Path(__file__).resolve().parent
outputs = ["blind.md", "blind-mirrored.md", "answers.md", "answers.json"]
answers = json.loads((packet / "answers.json").read_text())
legacy = json.loads((packet / "legacy/answers.json").read_text())
assert [(r["key"], r["C"], r["O"]) for r in answers] == [(r["key"], r["C"], r["O"]) for r in legacy]
assert len(answers) == 21
editions = {r["edition"] for r in answers}
assert len(editions) == 1
edition = editions.pop()
assert re.fullmatch("[a-f0-9]{16}", edition)

with gzip.open(packet / "population.jsonl.gz", "rt") as source:
    population = list(map(json.loads, source))
one_vowel = [r for r in population if r["vowel"] is not None]
assert len(population) == 21724 and len(one_vowel) == 1530
assert sum(r["C"]["s"] != r["O"]["s"] for r in one_vowel) == 1528

# Check the scores and identity against the underlying replication shards, independently of the new display labels.
for r in answers:
    stem = f"production-{r['profile']}-{r['block']}"
    replication = packet.parent / "x5-four-syllable-joint/replication"
    labels = json.loads((replication / (stem + ".json")).read_text())["labels"]
    with gzip.open(replication / (stem + ".pairs.gz"), "rt") as source:
        match, = (pair for pair in map(json.loads, source) if pair[0] == r["key"])
    for arm in ["C", "O"]:
        assert r[arm] == match[labels.index(arm) + 1]
    changed_stress = r["C"]["s"] != r["O"]["s"]
    assert r["spoken_stress_changed"] == changed_stress
    if r["vowel"] is not None:
        assert changed_stress and r["change"] == "stress and one vowel changed"
    assert r["mirror_options"] == r["options"][::-1]
    assert set(r["options"]) == {"C", "O"}

def table_rows(path):
    return [[v.strip() for v in line.strip("|").split("|")]
            for line in path.read_text().splitlines() if re.match(r"^\| \d+ \|", line)]

key_rows = table_rows(packet / "answers.md")[:21]
assert len(key_rows) == 21
for form, (file, field) in enumerate([("blind.md", "options"), ("blind-mirrored.md", "mirror_options")], 1):
    sheet = packet / file
    assert edition in sheet.read_text()
    prompt_rows = table_rows(sheet)
    assert len(prompt_rows) == len(answers) == len(key_rows)
    for r, fields, key_fields in zip(answers, prompt_rows, key_rows):
        a, b = r[field]
        assert fields == [str(r["row"]), f"/{r[a]['ipa']}/", f"/{r[b]['ipa']}/"]
        assert key_fields[0] == fields[0]
        assert key_fields[form] == ("A" if a == "C" else "B")
        assert key_fields[3].split(" · ")[0] == r["change"]
    # Every matched two-item contrast puts the candidate on each side once.
    def check_pair(items):
        assert Counter(r[field][0] for r in items) == {"C": 1, "O": 1}

    for target in [False, True]:
        check_pair(r for r in answers if r["mechanism"] == "stress contour" and (r["O"]["r"] == "2010") == target)
    for direction in [-1, 1]:
        matched = [[r for r in answers if r["vowel"] and direction * r["delta"] > 0 and r["profile"] == profile]
                   for profile in ["lexicon-bare", "lexicon-default"]]
        for pair in matched:
            check_pair(pair)
            pair.sort(key=lambda r: abs(r["delta"]))
        assert len(matched[0]) == len(matched[1]) == 2
        for magnitude in zip(*matched):
            check_pair(magnitude)
        check_pair(r for r in answers if r["mechanism"] == "winner switch" and direction * r["delta"] > 0)
    for profile in ["lexicon-bare", "lexicon-default"]:
        check_pair(r for r in answers if r["mechanism"] == "winner switch" and r["profile"] == profile and r["delta"])


def run(directory, *arguments, check=True):
    return subprocess.run([sys.executable, str(packet / "prepare.py"), str(directory), *arguments],
                          check=check, capture_output=True, text=True)


def expect_refusal(directory, reason):
    result = run(directory, "--listener", "1", check=False)
    assert result.returncode != 0 and not result.stdout, result
    assert reason in result.stderr, result.stderr


with TemporaryDirectory() as scratch:
    dest = Path(scratch)
    first_handoff = run(dest).stdout
    assert "Listener 1 (created, 0 of 21 filled)" in first_handoff
    assert "Listener 2 (created, 0 of 21 filled)" in first_handoff
    assert "you or anyone reading aloud for you" in first_handoff
    for name in outputs:
        assert (dest / name).read_bytes() == (packet / name).read_bytes(), name
    saved = {}
    for listener in [1, 2, 3]:
        status = run(dest, "--listener", str(listener)).stdout
        expected = "created" if listener == 3 else "existing"
        assert f"Listener {listener} ({expected}, 0 of 21 filled)" in status
        form = 1 if listener % 2 else 2
        path, = (dest / "responses").glob(f"listener-{listener:03d}-*.csv")
        with path.open(newline="") as f:
            reader = csv.DictReader(f)
            assert reader.fieldnames == ["edition", "form", "row", "choice"]
            rows = list(reader)
        assert len(rows) == 21
        for idx, row in enumerate(rows, 1):
            assert row == {"edition": edition, "form": str(form), "row": str(idx), "choice": ""}
            row["choice"] = ["A", "B", "either"][(idx + listener) % 3]
        with path.open("w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=["edition", "form", "row", "choice"])
            writer.writeheader()
            writer.writerows(rows)
        saved[path] = path.read_bytes()
    assert run(dest).stdout.count("(existing, 21 of 21 filled)") == 2
    assert "Listener 3 (existing, 21 of 21 filled)" in run(dest, "--listener", "3").stdout
    assert all(path.read_bytes() == original for path, original in saved.items())

    first, second, _ = sorted(saved)
    first.write_bytes(saved[second])
    expect_refusal(dest, "and form 1")
    assert first.read_bytes() == saved[second]

    header, *lines = saved[first].decode().splitlines()
    bad_files = [
        ("expected CSV header", ["garbage"]),
        ("expected CSV header", ["form,edition,row,choice", *lines]),
        ("must match edition", [header, lines[0].replace(edition, "older-edition"), *lines[1:]]),
        ("duplicate or unknown row", [header, lines[1], *lines[1:]]),
        ("duplicate or unknown row", [header, *lines, f"{edition},1,22,"]),
        ("missing 1 of 21", [header, *lines[1:]]),
        ("requires A, B, either", [header, f"{edition},1,1,other", *lines[1:]]),
        ("expected four fields", [header, f"{edition},1,1", *lines[1:]]),
        ("could not read the response CSV", [header, '"unclosed quote']),
    ]
    for reason, records in bad_files:
        invalid = ("\n".join(records) + "\n").encode()
        first.write_bytes(invalid)
        expect_refusal(dest, reason)
        assert first.read_bytes() == invalid

    # Row numbers identify votes even if a spreadsheet reorders rows or adds a UTF-8 BOM.
    partial = [line.rsplit(",", 1)[0] + "," for line in lines]
    partial[0] += "B"
    reordered = ("\r\n".join([header, *reversed(partial)]) + "\r\n").encode("utf-8-sig")
    first.write_bytes(reordered)
    assert "Listener 1 (existing, 1 of 21 filled)" in run(dest, "--listener", "1").stdout
    assert first.read_bytes() == reordered

    # A conflicting assignment must also block creation when the expected path is absent.
    other_form = first.with_name(first.name.replace("-form-1", "-form-2"))
    other_form.write_bytes(saved[second])
    expect_refusal(dest, "Conflicting response file")
    assert first.read_bytes() == reordered
    first.unlink()
    expect_refusal(dest, "Conflicting response file")
    assert not first.exists() and other_form.read_bytes() == saved[second]
    other_form.unlink()
    first.write_bytes(saved[first])

    # Even a listener who mistakenly annotates a prompt is protected from overwrite.
    prompt = dest / "blind.md"
    annotated = prompt.read_bytes() + b"\n1. B\n"
    prompt.write_bytes(annotated)
    assert run(dest, check=False).returncode != 0
    assert prompt.read_bytes() == annotated
    assert all(path.read_bytes() == original for path, original in saved.items())

print("Verified both forms, all 21 archived pairs, side balance, stress labels, response validation and rating preservation.")
