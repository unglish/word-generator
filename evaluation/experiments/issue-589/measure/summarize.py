import gzip
import hashlib
import io
import json
import sys
from collections import Counter
from pathlib import Path

here = Path(__file__).resolve().parent
out = Path(sys.argv[1])
scratch = Path(sys.argv[2])
reference = json.loads((here / "reference-562.json").read_text())
arms = ("control", "noTarget", "respell")
strata = ("all", "bare", "affixed")
pairs = ("control -> noTarget", "control -> respell", "noTarget -> respell")
length_fields = (
    "rootLetters", "scoredRootLetters", "finalLetters",
    "rootMonosyllableLetters", "finalMonosyllableLetters",
)


def read_json(path):
    return json.loads(path.read_text())


def merge(target, source):
    for key, value in source.items():
        if isinstance(value, dict):
            merge(target.setdefault(key, {}), value)
        else:
            target[key] = target.get(key, 0) + value


def bins(histogram):
    return [histogram.get("2", 0), histogram.get("3", 0),
            sum(histogram.get(str(length), 0) for length in range(4))]


def witness_summary(stream, witnesses):
    for kind, witness in stream["witnesses"].items():
        if kind in witnesses:
            continue
        witnesses[kind] = {
            "seed": stream["seed"], "draw": witness["draw"], "key": witness["key"],
            "file": stream["profile"] + "-" + str(stream["seed"]) + "/" + witness["file"],
            "arms": {arm: {
                "word": observation["word"], "ipa": observation["ipa"],
                "rootSpelling": observation["root"]["word"],
                "root": observation["root"]["syllables"],
                "affixes": observation["affixes"],
                "selectedAttempt": observation["selectedAttempt"],
                "selectedSpelling": observation["selectedSpelling"],
                "target": witness["hits"][arm],
            } for arm, observation in witness["arms"].items()},
        }


def tally_projection(filename, stream, spellings, root_spellings, phonological_lengths):
    local_spellings = {arm: {stratum: set() for stratum in strata} for arm in arms}
    local_roots = {arm: {stratum: set() for stratum in strata} for arm in arms}
    counts = {arm: {stratum: {field: Counter() for field in length_fields} for stratum in strata} for arm in arms}
    key_digest = hashlib.sha256()
    keys = set()
    with gzip.open(filename, "rt", encoding="utf-8") as rows:
        for draw, line in enumerate(rows):
            row = json.loads(line)
            assert (row["profile"], row["seed"], row["draw"]) == (stream["profile"], stream["seed"], draw)
            assert row["mode"] == stream["options"]["mode"]
            assert row["morphology"] == stream["options"]["morphology"]
            assert row["key"] not in keys
            keys.add(row["key"])
            key_digest.update((row["key"] + "\n").encode())
            for arm, observation in row["arms"].items():
                root = observation["root"]
                length = str(len(observation["word"]))
                root_length = str(len(root["word"]))
                for stratum in ("all", "affixed" if observation["affixes"] else "bare"):
                    local_spellings[arm][stratum].add(observation["word"])
                    local_roots[arm][stratum].add(root["word"])
                    tally = counts[arm][stratum]
                    tally["finalLetters"][length] += 1
                    tally["rootLetters"][root_length] += 1
                    tally["scoredRootLetters"][str(root["scoreLetters"])] += 1
                    lexical_root = root["syllables"]
                    root_phones = sum(len(syllable[position]) for syllable in lexical_root
                                      for position in ("onset", "nucleus", "coda"))
                    phonological_lengths[arm][stratum]["rootSyllables"][len(lexical_root)] += 1
                    phonological_lengths[arm][stratum]["rootPhonemes"][root_phones] += 1
                    if len(observation["surfaceSyllables"]) == 1:
                        tally["finalMonosyllableLetters"][length] += 1
                    if len(root["syllables"]) == 1:
                        tally["rootMonosyllableLetters"][root_length] += 1
    assert len(keys) == stream["draws"]
    assert key_digest.hexdigest() == stream["keyDigest"]
    for arm in arms:
        for stratum in strata:
            expected = stream["arms"][arm][stratum]
            for field in length_fields:
                assert counts[arm][stratum][field] == expected[field]
            assert len(local_spellings[arm][stratum]) == expected["distinctSpellings"]
            assert len(local_roots[arm][stratum]) == expected["distinctRootSpellings"]
            spellings[arm][stratum].update(local_spellings[arm][stratum])
            root_spellings[arm][stratum].update(local_roots[arm][stratum])


def verify_stream(stream, profile):
    assert stream["profile"] == profile["id"]
    assert stream["options"] == profile["options"]
    assert stream["draws"] == stream["fullWordControlEqual"] == 10_000
    assert stream["keyDigest"] == reference["keyDigests"][profile["id"]][str(stream["seed"])]
    for arm in arms:
        assert stream["arms"][arm]["all"]["draws"] == stream["draws"]
        assert sum(stream["arms"][arm][part]["draws"] for part in strata[1:]) == stream["draws"]
        for part in strata:
            data = stream["arms"][arm][part]
            for histogram in ("targetStates", "acceptance", "executedAttempts", "writerCallsByDraw"):
                assert sum(data[histogram].values()) == data["draws"]
            assert sum(int(index) * count for index, count in data["executedAttempts"].items()) == data["attempts"]
            assert sum(int(index) * count for index, count in data["writerCallsByDraw"].items()) == data["writerCalls"]
            assert sum(data["writerCallsByPhase"].values()) == data["writerCalls"]
            for state in ("match", "wrong", "unmapped"):
                assert sum(hit[state] for hit in data["targetHits"].values()) == data["targetStates"].get(state, 0)
    for name in pairs:
        data = stream["paired"][name]
        assert data["draws"] == stream["draws"]
        for histogram in ("targetTransitions", "rootLetterTransitions", "finalLetterTransitions"):
            assert sum(data[histogram].values()) == stream["draws"]
            left, right = name.split(" -> ")
            field = {"targetTransitions": "targetStates", "rootLetterTransitions": "rootLetters",
                     "finalLetterTransitions": "finalLetters"}[histogram]
            for index, arm in enumerate((left, right)):
                counts = Counter()
                for transition, count in data[histogram].items():
                    counts[transition.split(" -> ")[index]] += count
                assert counts == stream["arms"][arm]["all"][field]


def profile_totals(profile):
    output = {"arms": {arm: {stratum: {} for stratum in strata} for arm in arms},
              "paired": {name: {} for name in pairs}, "streams": [], "witnesses": {}}
    spellings = {arm: {stratum: set() for stratum in strata} for arm in arms}
    root_spellings = {arm: {stratum: set() for stratum in strata} for arm in arms}
    phonological_lengths = {arm: {stratum: {"rootSyllables": Counter(), "rootPhonemes": Counter()}
                                    for stratum in strata} for arm in arms}
    for seed in profile["seeds"]:
        name = profile["id"] + "-" + str(seed)
        stream = read_json(out / "streams" / (name + ".json"))
        verify_stream(stream, profile)
        tally_projection(out / "projections" / (name + ".jsonl.gz"), stream,
                         spellings, root_spellings, phonological_lengths)
        for arm in arms:
            for stratum in strata:
                stats = {key: value for key, value in stream["arms"][arm][stratum].items()
                         if not key.endswith("Bins") and not key.startswith("distinct")}
                merge(output["arms"][arm][stratum], stats)
        merge(output["paired"], stream["paired"])
        output["streams"].append({key: stream[key] for key in (
            "seed", "draws", "keyDigest", "controlDigest", "fullWordControlEqual",
            "traceToggles", "firstEligibleExists", "runtime", "seconds",
        )})
        witness_summary(stream, output["witnesses"])

    for arm in arms:
        for stratum in strata:
            stats = output["arms"][arm][stratum]
            stats["distinctSpellings"] = len(spellings[arm][stratum])
            stats["distinctRootSpellings"] = len(root_spellings[arm][stratum])
            stats.update(phonological_lengths[arm][stratum])
            stats["targetTypes"] = {state: sorted(word for word, counts in stats["targetHits"].items() if counts[state])
                                    for state in ("match", "wrong", "unmapped", "first", "surface")}
            stats["targetTypes"]["spelling"] = sorted(stats["targetHits"])
            for histogram in length_fields:
                stats[histogram + "Bins"] = bins(stats[histogram])
    output["targetTypeChanges"] = {}
    for name in pairs:
        left, right = name.split(" -> ")
        output["targetTypeChanges"][name] = {}
        for state in ("match", "wrong", "unmapped", "first", "surface", "spelling"):
            left_types = set(output["arms"][left]["all"]["targetTypes"][state])
            right_types = set(output["arms"][right]["all"]["targetTypes"][state])
            output["targetTypeChanges"][name][state] = {
                "gained": sorted(right_types - left_types),
                "lost": sorted(left_types - right_types),
            }
    return output


reports = {profile["id"]: profile_totals(profile) for profile in reference["profiles"]}
control_audits = [read_json(file) for file in sorted((out / "controls").glob("*.json"))]
assert len(control_audits) == len(reference["profiles"])
summary = {
    "baselineCommit": "413d69c3f0764da4ed902553be8bff8316aa3944",
    "referenceCommit": reference["archiveCommit"],
    "referenceMonosyllables": reference["reference"],
    "profiles": reports,
    "configurationOnlyOffAudit": control_audits,
}
(out / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
witnesses_by_file = {}
for profile, report in reports.items():
    for kind, witness in report["witnesses"].items():
        entry = witnesses_by_file.setdefault(witness["file"], {"profile": profile, "kinds": []})
        entry["kinds"].append(kind)
witness_archive = []
for file, selection in witnesses_by_file.items():
    witness = read_json(scratch / file)
    assert witness["profile"] == selection["profile"]
    assert all(kind in witness["kinds"] for kind in selection["kinds"])
    witness_archive.append({"selectedKinds": selection["kinds"], **witness})
with (out / "witnesses.json.gz").open("wb") as target:
    with gzip.GzipFile(filename="", mode="wb", fileobj=target, mtime=0) as compressed:
        with io.TextIOWrapper(compressed, encoding="utf-8") as output:
            json.dump(witness_archive, output, ensure_ascii=False, separators=(",", ":"))
            output.write("\n")



def count_bins(stats, field):
    return " / ".join(map(str, stats[field + "Bins"]))


def format_row(cells):
    return "| " + " | ".join(map(str, cells)) + " |"


def table(headers):
    lines.append(format_row(headers))
    lines.append(format_row(["---"] * len(headers)))


lines = [
    "# Written targeting on the sound-first engine", "",
    "Each profile reports 50,000 paired development keys. Length bins are 2 / 3 / at most 3.",
    "Spelling diversity counts distinct finished spellings and distinct root spellings in the 50,000-draw profile.",
    "The exact-target counts use the same 100 spellings and all 150 dictionary readings from #562.", "",
]
table(["Profile", "Arm", "Retained root", "Scored root", "Finished word", "Finished monosyllables",
       "Unique finished / root", "List hits", "Exact draws / types", "Wrong", "Unmapped"])
for profile, report in reports.items():
    for arm in arms:
        stats = report["arms"][arm]["all"]
        targets = stats["targetStates"]
        lines.append(format_row([
            profile, arm, count_bins(stats, "rootLetters"), count_bins(stats, "scoredRootLetters"),
            count_bins(stats, "finalLetters"), count_bins(stats, "finalMonosyllableLetters"),
            f'{stats["distinctSpellings"]} / {stats["distinctRootSpellings"]}',
            stats["draws"] - targets.get("off-list", 0),
            f'{targets.get("match", 0)} / {len(stats["targetTypes"]["match"])}',
            targets.get("wrong", 0), targets.get("unmapped", 0),
        ]))

lines.extend(["", "## Search costs", ""])
table(["Profile", "Arm", "Root attempts / draw", "Writes / draw", "Writer vetoes / affected draws",
       "Spelling retries / affected draws", "Selected retries", "Fallbacks", "Scheduled selections"])
for profile, report in reports.items():
    for arm in arms:
        stats = report["arms"][arm]["all"]
        lines.append(format_row([
            profile, arm, f'{stats["attempts"] / stats["draws"]:.4f}',
            f'{stats["writerCalls"] / stats["draws"]:.4f}',
            f'{stats["writerVetoes"]} / {stats["drawsWithWriterVeto"]}',
            f'{stats["spellingRetries"]} / {stats["drawsWithSpellingRetries"]}',
            stats["selectedSpellingRetries"], stats["fallbacks"], stats["acceptance"].get("scheduled", 0),
        ]))

lines.extend(["", "## Changes at the same word key", ""])
table(["Profile", "Pair", "Root index", "Lexical root", "Root spelling", "Realized affixes", "Spelling", "IPA",
       "Root and affixes held, spelling changed", "Exact gains / losses"])
for profile, report in reports.items():
    for pair, stats in report["paired"].items():
        moves = stats["targetTransitions"]
        gains = sum(count for move, count in moves.items() if not move.startswith("match ->") and move.endswith("-> match"))
        losses = sum(count for move, count in moves.items() if move.startswith("match ->") and not move.endswith("-> match"))
        lines.append(format_row([profile, pair, stats["changedSelectedAttempt"], stats["changedRoot"],
                                 stats["changedRootSpelling"], stats["changedRealizedAffixes"], stats["changedSpelling"],
                                 stats["changedIPA"], stats["rootAndAffixesHeldSpellingChanged"], f"{gains} / {losses}"]))

lines.extend(["", "## Replay checks", ""])
lines.append(f'{sum(seed["fullWordControlEqual"] for report in reports.values() for seed in report["streams"]):,} control words and full traces matched clean 413d69c3. All 20 word-key digests matched #562.')
lines.append(f'{sum(seed["traceToggles"] for report in reports.values() for seed in report["streams"]):,} trace-on/off word comparisons matched.')
lines.append("")
table(["Profile", "Reference-off keys", "Different spelling", "Different IPA", "Different root index", "Different attempts"])
for audit in control_audits:
    lines.append(format_row([audit["profile"], audit["draws"],
                             *(audit["differences"].get(field, 0) for field in ("spelling", "ipa", "selectedAttempt", "attemptsExecuted"))]))
(out / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
