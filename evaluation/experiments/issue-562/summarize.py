import gzip
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path

root = Path(sys.argv[1])
stream_dir = Path(sys.argv[2])
out = Path(sys.argv[3])
streams = [json.loads(path.read_text()) for path in sorted(stream_dir.glob("*.json"))]
assert len(streams) == 20
metadata = streams[0]["metadata"]
assert all(stream["metadata"] == metadata for stream in streams)
assert len(metadata["targetReadings"]) == 100
assert sum(len(entry["variants"]) for entry in metadata["targetReadings"].values()) == 150
profiles = metadata["profiles"]
assert {stream["profile"] for stream in streams} == {profile["id"] for profile in profiles}
ordinary_words = (root / "data/cmu/ordinary/spellings.txt").read_text().splitlines()
rows = gzip.decompress((root / "evaluation/quality/uci/data/ordinary-surface-phones.txt.gz").read_bytes())
pin = json.loads((root / "evaluation/quality/uci/data/reference.json").read_text())["descriptor"]["provenance"]
assert hashlib.sha256(rows).hexdigest() == pin["rowsSha256"]
assert hashlib.sha256((root / "data/cmu/ordinary/spellings.txt").read_bytes()).hexdigest() == pin["ordinarySpellingsSha256"]
rows = rows.decode().splitlines()
assert len(ordinary_words) == len(rows) == 45_904
vowels = set("AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW".split())
ordinary_mono = [word for word, row in zip(ordinary_words, rows) if sum(phone in vowels for phone in row.split()) == 1]
assert len(ordinary_mono) == 6_846

def add_dict(into, source):
    for key, value in source.items():
        if isinstance(value, dict):
            add_dict(into.setdefault(key, {}), value)
        else:
            into[key] = into.get(key, 0) + value

def sum_dict(sources):
    result = {}
    for source in sources:
        add_dict(result, source)
    return result

def lengths(histogram):
    return {
        "2": histogram.get("2", 0),
        "3": histogram.get("3", 0),
        "<=3": sum(count for key, count in histogram.items() if int(key) <= 3),
    }

def distinct(tallies):
    readings = tallies["targetHits"]
    return {
        label: sorted(spelling for spelling, entry in readings.items() if entry[label])
        for label in ("spelling", "match", "wrong", "unmapped", "first", "surface", "coarseSurface")
    } | {
        "wrongOnly": sorted(spelling for spelling, entry in readings.items() if entry["wrong"] and not entry["match"]),
    }

def report_arm(tallies):
    return {
        **tallies,
        "finalBins": lengths(tallies["finalLetterLengths"]),
        "finalMonosyllableBins": lengths(tallies["finalMonosyllableLetterLengths"]),
        "targetTypes": distinct(tallies),
    }

def arm_totals(stratum):
    assert sum(stratum["acceptance"].values()) == stratum["draws"]
    assert sum(stratum["targetStates"].values()) == stratum["draws"]
    assert sum(stratum["rootLetterLengths"].values()) == stratum["draws"]
    assert sum(stratum["finalLetterLengths"].values()) == stratum["draws"]
    assert sum(stratum["finalMonosyllableLetterLengths"].values()) == stratum["finishedMonosyllables"]
    assert sum(stratum["scheduledFinalLetterLengths"].values()) == stratum["scheduled"]
    assert sum(stratum["scheduledSelectedAttempts"].values()) == stratum["scheduled"]
    for state in ("match", "wrong", "unmapped"):
        assert sum(hit[state] for hit in stratum["targetHits"].values()) == stratum["targetStates"].get(state, 0)
    for hit in stratum["targetHits"].values():
        assert hit["spelling"] == hit["match"] + hit["wrong"] + hit["unmapped"]
        assert sum(hit["wrongReadings"].values()) == hit["wrong"]

def verify(stream):
    assert stream["sampleSize"] == 10_000
    assert stream["tallies"]["off"]["all"]["scheduled"] == 0
    assert stream["tallies"]["on"]["all"]["draws"] == stream["tallies"]["off"]["all"]["draws"] == stream["sampleSize"]
    assert stream["pairs"]["all"]["keys"] == stream["sampleSize"]
    for arm in ("on", "off"):
        assert stream["tallies"][arm]["all"] == sum_dict(stream["tallies"][arm][part] for part in ("bare", "affixed"))
        for part, stratum in stream["tallies"][arm].items():
            arm_totals(stratum)
            assert stratum["draws"] == stream["pairs"][part]["keys"]
    assert stream["pairs"]["all"] == sum_dict(stream["pairs"][part] for part in ("bare", "affixed"))
    for part, pair in stream["pairs"].items():
        assert sum(pair["lengthTransitions"].values()) == pair["differentOutput"]
        assert sum(pair["targetTransitions"].values()) == pair["differentOutput"]
        assert pair["differentOutput"] == pair["shorter"] + pair["sameLength"] + pair["longer"]
        assert pair["differentOutput"] <= stream["tallies"]["on"][part]["scheduled"]
        for key in (2, 3):
            length_gain = sum(count for transition, count in pair["lengthTransitions"].items() if int(transition.split(" -> ")[1]) == key)
            length_loss = sum(count for transition, count in pair["lengthTransitions"].items() if int(transition.split(" -> ")[0]) == key)
            assert length_gain - length_loss == stream["tallies"]["on"][part]["finalLetterLengths"].get(str(key), 0) - stream["tallies"]["off"][part]["finalLetterLengths"].get(str(key), 0)
        for state in ("match", "wrong", "unmapped", "off-list"):
            gain = sum(count for transition, count in pair["targetTransitions"].items() if transition.split(" -> ")[1] == state)
            loss = sum(count for transition, count in pair["targetTransitions"].items() if transition.split(" -> ")[0] == state)
            assert gain - loss == stream["tallies"]["on"][part]["targetStates"].get(state, 0) - stream["tallies"]["off"][part]["targetStates"].get(state, 0)

def profile_report(profile):
    observed = {stream["seed"]: stream for stream in streams if stream["profile"] == profile["id"]}
    assert set(observed) == set(profile["seeds"])
    ordered = [observed[seed] for seed in profile["seeds"]]
    for stream in ordered:
        verify(stream)
    assert len({stream["keyDigest"] for stream in ordered}) == len(ordered)
    paired = sum_dict(stream["pairs"] for stream in ordered)
    arms = sum_dict(stream["tallies"] for stream in ordered)
    for arm, strata in arms.items():
        arms[arm] = {part: report_arm(tallies) for part, tallies in strata.items()}
    changes = {}
    for part in ("all", "bare", "affixed"):
        changes[part] = {
            label: {
                "onOnly": sorted(set(arms["on"][part]["targetTypes"][label]) - set(arms["off"][part]["targetTypes"][label])),
                "offOnly": sorted(set(arms["off"][part]["targetTypes"][label]) - set(arms["on"][part]["targetTypes"][label])),
            } for label in ("spelling", "match", "wrong", "wrongOnly", "first", "surface", "coarseSurface")
        }
    return {
        "options": profile["options"], "arms": ordered[0]["armMap"], "totals": arms, "paired": paired, "targetTypeChanges": changes,
        "seeds": [{key: stream[key] for key in ("seed", "keyDigest", "tallies", "pairs", "controls", "controlDigest")} for stream in ordered],
        "witnesses": [
            {"kind": kind, "seed": stream["seed"], "drawIndex": witness["drawIndex"], "key": witness["key"],
             **{arm: { "spelling": witness[arm]["word"]["written"]["clean"], "ipa": witness[arm]["word"]["pronunciation"],
                        "selected": witness[arm]["word"]["trace"]["selection"]["selectedAttempt"],
                        "rootLetters": witness[arm]["word"]["trace"]["selection"]["selected"]["letters"],
                        "template": witness[arm]["word"]["trace"].get("morphology", {}).get("template", "bare"),
                        "target": witness[arm]["target"]
                      } for arm in ("on", "off")}
            }
            for stream in ordered
            for kind, witness in stream["witnesses"].items()
        ],
    }
report = {profile["id"]: profile_report(profile) for profile in profiles}
on_keys = [stream["keyDigest"] for stream in streams if stream["profile"] == "text-default"]
off_keys = [stream["keyDigest"] for stream in streams if stream["profile"] == "text-bare"]
assert on_keys == off_keys
reference = {
    "ordinaryTypes": len(ordinary_words),
    "ordinaryMonosyllables": len(ordinary_mono),
    "ordinaryMonosyllableBins": lengths(Counter(map(str, map(len, ordinary_mono)))),
}
out.write_text(json.dumps({"metadata": metadata, "reference": reference, "profiles": report}, indent=2) + "\n")
print("| Profile | Affixes | Keys | Scheduled | Changed spelling / IPA / either | Final 2, 3, ≤3 off → on | Spelling draws off → on | Exact draws off → on | Wrong draws off → on | Exact types off → on |")
print("|---|---|---:|---:|---:|---|---:|---:|---:|---:|")
for profile, result in report.items():
    for part in ("all", "bare", "affixed"):
        a, b = (result["totals"][arm][part] for arm in ("on", "off"))
        if not a["draws"] or part == "bare" and not result["options"]["morphology"]:
            continue
        pair = result["paired"][part]
        final = ", ".join(str(b["finalBins"][key]) for key in ("2", "3", "<=3")) + " → " + ", ".join(str(a["finalBins"][key]) for key in ("2", "3", "<=3"))
        exact_draws = f"{b['targetStates'].get('match', 0)} → {a['targetStates'].get('match', 0)}"
        wrong_draws = f"{b['targetStates'].get('wrong', 0)} → {a['targetStates'].get('wrong', 0)}"
        spelling_draws = f"{b['draws'] - b['targetStates'].get('off-list', 0)} → {a['draws'] - a['targetStates'].get('off-list', 0)}"
        exact = f"{len(b['targetTypes']['match'])} → {len(a['targetTypes']['match'])}"
        print(f"| {profile} | {part} | {a['draws']:,} | {a['scheduled']} | {pair['differentSpelling']} / {pair['differentIpa']} / {pair['differentOutput']} | {final} | {spelling_draws} | {exact_draws} | {wrong_draws} | {exact} |")
