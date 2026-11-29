"""Extract paired, selected trace witnesses without opening earlier holdouts."""
from pathlib import Path
import json
import sys


def load(path):
    return json.loads(path.read_text())


def stages(word):
    return {stage["name"]: stage for stage in word["trace"]["stages"]}


def describe(case):
    return [{
        "written": word["written"]["clean"], "ipa": word["pronunciation"],
        "selection": word["trace"]["selection"], "morphology": word["trace"].get("morphology"),
        "graphemeSelections": word["trace"]["graphemeSelections"],
        "repairs": word["trace"]["repairs"],
        "stages": stages(word),
    } for word in case["words"][2:]]


def same_phone(left, right):
    return left["pronunciation"].replace("ˌ", ".").replace("ˈ", ".").lstrip(".") == (
        right["pronunciation"].replace("ˌ", ".").replace("ˈ", ".").lstrip("."))


def example_families(left, right):
    a, b = stages(left), stages(right)
    variant = "x2SecondaryPlacement" if "x2SecondaryPlacement" in b else "x2ReturnedSecondaryPlacement"
    if variant not in b:
        return
    mark = b[variant]
    shifted = [i for i, (x, y) in enumerate(zip(mark["before"], mark["after"]))
               if x.get("stress") != y.get("stress")]
    if a.get("assembleMorphology") and b.get("assembleMorphology"):
        a_assembly, b_assembly = a["assembleMorphology"], b["assembleMorphology"]
        a_suffix, b_suffix = left["trace"]["morphology"], right["trace"]["morphology"]
        if a_suffix != b_suffix:
            yield "affix-trace-change"
        if [s["nucleus"] for s in a_assembly["after"]] != [s["nucleus"] for s in b_assembly["after"]]:
            yield "affix-assembled-nucleus-change"
        if a.get("repairFinalStressedNuclei") != b.get("repairFinalStressedNuclei"):
            if a.get("repairFinalStressedNuclei", {}).get("after", []) != b.get("repairFinalStressedNuclei", {}).get("after", []):
                yield "affix-post-stress-difference"
        if shifted and a_suffix == b_suffix:
            yield "affix-metadata-unchanged"
    if left["trace"]["selection"]["selectedAttempt"] != right["trace"]["selection"]["selectedAttempt"]:
        yield "winner-switch"
    elif shifted:
        if a.get("alternateUnstressedRootNuclei") == b.get("alternateUnstressedRootNuclei"):
            yield "lexical-alternation-unchanged"
        if same_phone(left, right):
            yield "same-winner-phone-unchanged"
        else:
            yield "same-winner-phone-change"
        if a["generatePronunciation"]["after"] != b["generatePronunciation"]["after"]:
            an = [s["nucleus"] for s in a["generatePronunciation"]["after"]]
            bn = [s["nucleus"] for s in b["generatePronunciation"]["after"]]
            if an != bn:
                yield "same-winner-vowels-change"
    if shifted and left["written"]["clean"] != right["written"]["clean"]:
        yield "spelling-change"
    if shifted and left["trace"]["repairs"] != right["trace"]["repairs"]:
        yield "repair-trace-change"


directory = Path(sys.argv[1])
examples = {}
for path in sorted((directory / "cohorts").glob("*.replays.json")):
    for twowords in load(path).values():
        for family in example_families(*twowords["words"][2:]):
            if family not in examples:
                examples[family] = dict(source=path.name, key=twowords["key"],
                                        draw=twowords["draw"], pair=describe(twowords))
(directory / "replay-summary.json").write_text(json.dumps(examples, ensure_ascii=False, indent=2) + "\n")
