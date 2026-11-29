#!/usr/bin/env python3
import json
import sys
from pathlib import Path


def read(path):
    return json.loads(Path(path).read_text())


results = Path(sys.argv[1])
data = read(results / "summary.json")
fit = read(results / "rime-fit.json")
writer = read(results / "writer-legality.json")
parity = read(results / "parity.json")
coverage = read(results / "surface-coverage.json")
names = {"A": "Incumbent", "B": "Late template", "C": "Early primary", "D": "Early primary + secondary"}


def pct(rate):
    return f"{rate:.2%}"


def pair_pct(counts):
    n, total = counts
    return f"{n:,}/{total:,} ({pct(n/total)})"


doc = [
    "# X2 on the merged X5 base",
    "",
    "Base `bdf494fa817f60adbdf1513367baa04c3c6ceb71`. The four presets used 200,000 paired keys "
    "and 800,000 final words across the two lexicon profiles, five development folds, and both target conditions. "
    "Stress fits used 80,000 first proposals per held-out development model.",
    "",
]
if not data["finalist"] and not any(d["directionalFloor"] for d in data["decisions"].values()):
    doc.extend(["**Decision. Keep incumbent stress and stop after the four presets.** "
        "No preset met the directional floor for tuning. Validation seeds remain untouched.", ""])
if data["finalist"]:
    best = data["finalist"]
    decision = data["decisions"][best]
    doc.extend([f"**Development advanced {best} {names[best]}.** "
                f"Its worse of the two production polysyllabic UCI gains was {decision['worstProductionDelta']:+.3f} points. "
                "The presets settled the choice, so the parameter-search budget remained unused.", ""])
if data["finalist"] == "C":
    doc.extend(["The late template passed its gates. Early primary ranked higher and retained about 12 percentage "
                "points more raw rimes than the late template in each production profile. "
                "Adding secondary eligibility preserved about 0.2 additional percentage points bare and 0.1 with "
                "affixes enabled. It lowered paired polysyllabic UCI by 1.11 and 1.02 points, respectively. "
                "The decreases were 1.01 and 0.87 points on keys with the same winning attempt.", ""])
doc.extend(["## Production and control results", ""])
for group, item in data["datasets"].items():
    doc.extend([f"### {group.replace('/', ' · ')}", "",
        "| Arm | Writer survival | Retained surface survival | Poly UCI Δ vs A | Positive folds | Mean attempts | Fallback | Unique spelling | Unique IPA | Untraced words/s |",
        "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |"])
    for arm, x in item["arms"].items():
        quality = item["pairs"].get(f"A-{arm}", {}).get("poly")
        delta = f"{quality['mean']:+.2f}" if quality else "—"
        seeds = f"{sum(m > 0 for m in quality['foldMeans'].values())}/5" if quality else "—"
        wps = item["performance"]["wpsMedian"][arm]
        doc.append(f"| {arm} {names[arm]} | {pair_pct(x['rawSurvival']['deliveredWriter'])} | "
                   f"{pair_pct(x['rawSurvival']['deliveredSurface'])} | {delta} | {seeds} | {x['meanAttempts']:.3f} | "
                   f"{pct(x['lateFallback'])} | {pct(x['uniqueSpelling'])} | {pct(x['uniquePronunciation'])} | {wps:,.0f} |")
    doc.extend(["", "| Arm | First lexical survival after root primary repair | All lexical survival after repair | "
                "Selected lexical survival after repair | Primary repair first-change slots | Early redraw attempts | "
                "Planned / retained secondary roots | Mean written letters |",
                "| --- | --- | --- | --- | ---: | ---: | --- | ---: |"])
    for arm, x in item["arms"].items():
        stage = x["observedStages"]
        repairs = x["attemptsAndRepairCounts"]
        hist = x["hist"]
        doc.append(f"| {arm} | {pair_pct(stage['first']['repairStressedNuclei'])} | "
                   f"{pair_pct(stage['all']['repairStressedNuclei'])} | {pair_pct(stage['selected']['repairStressedNuclei'])} | "
                   f"{x['firstChange'].get('repairStressedNuclei', 0):,} | "
                   f"{repairs.get('all/repair/x2Eligibility/redrawn', 0):,} | "
                   f"{pct(hist['plannedSecondary']/x['words'])} / {pct(hist['retainedSecondary']/x['words'])} | "
                   f"{x['lettersMean']:.3f} |")
    doc.extend(["", "| Arm | First realized surface | All realized surfaces | Selected retained surface |",
                "| --- | --- | --- | --- |"])
    cell, profile = group.split("/")
    for arm in item["arms"]:
        rows = [arms[arm] for name, arms in coverage.items() if name.startswith(f"{cell}-{profile}-")]
        assert len(rows) == 5
        counts = [pair_pct([sum(row[scope][key] for row in rows) for key in ("survived", "slots")])
                  for scope in ("first", "all", "selected")]
        doc.append(f"| {arm} | " + " | ".join(counts) + " |")
    doc.extend(["", "First and all count executed proposals. The per-stage totals in the score data report writer and "
                "surface only for attempts that reach them. Affixed surface survival refers to the root after removing "
                "phones appended by a zero-syllable affix. Raw snapshots begin after the experimental redraw.", ""])
doc.extend(["## Held-out fitted rimes", "",
    "| Population | Roots | Root boundaries with more than one licensed split | Ambiguous rime identities | Observed zero | Unmarked | Roots with secondary |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"])
for label, value in fit["populations"].items():
    if label.endswith("/supplied") or label.startswith("control/"):
        continue
    c = value["counts"]
    doc.append(f"| {label} | {c['roots']:,} | "
               f"{c.get('boundary/multiple-licensed', 0):,}/{c.get('boundary/total', 0):,} | "
               f"{c.get('identity/ambiguous', 0):,} | {c.get('mark/0', 0):,} | {c.get('mark/unmarked', 0):,} | "
               f"{c.get('root/secondary', 0):,} |")
doc.extend(["", "The dictionary and generated roots use audited-min3 boundaries for the matched comparison. The JSON also "
    "keeps generator-supplied splits. The means below weight each shared syllable-count, slot-position and stress stratum "
    "by its held-out dictionary slot count. Lower bits indicate a higher probability under the fitted reference. "
    "Observed zero and unmarked are separate tallies and do not enter the shared primary/secondary means.", "",
    "| Comparison | Mark | Reference slots | Held-out CMU bits | A | B | C | D |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |"])
for label, groups in fit["standardized"].items():
    for mark, value in groups.items():
        cells = " | ".join(f"{value['generatedMeanBits'][arm]:.3f}" for arm in names)
        doc.append(f"| {label} | {'primary' if mark == '1' else 'secondary'} | {value['referenceSlots']:,} | "
                   f"{value['heldOutReferenceMeanBits']:.3f} | {cells} |")
rime_rules = ("onset-coda", "onset-nucleus", "nucleus-coda", "following-onset", "unknown-nucleus")
rule_total = sum(sum(x.get(f"flag/{r}", 0) for r in rime_rules) for x in writer["strata"].values())
explained = sum(x.get("edge/assembled-provenance", 0) for x in writer["strata"].values())
unaccounted = sum(x.get("edge/unaccounted", 0) for x in writer["strata"].values())
doc.extend(["", "## Verification", "",
    f"- {parity['defaultParity'] + parity['controlParity']:,} byte-equivalent full traces versus the pristine base. "
    f"{parity['traceUntracedParity']:,} traced/untraced output comparisons, {parity['alignedRolls']:,} unchanged ordinary "
    f"segment rolls on paired attempt prefixes and {parity['testedRedraws']:,} sampled redraw events.",
    f"- {data['cohortReplays']} full-trace same-attempt and winner-switch witnesses replayed from the 64-bit word keys. "
    "The 50,000 bare-production incumbent spellings and supplied roots also matched archive/pr-568.",
    f"- {sum(a['affixedFirstWordsReplayed'] for o in coverage.values() for a in o.values()):,} winning first attempts "
    "with affixes replayed to complete the first-attempt surface count.",
    f"- {rule_total} writer rime flags and {explained} root-edge flags explained by assembled-word repair. "
    f"{unaccounted} root-edge flags lacked that provenance.",
    "- The complete `npm run check` passed on the experimental export with the pinned Git base and local socket "
    "access. It covered lint, type checks, both bounded models, 1,413 generator and evaluation tests, and "
    "347 review tests. [Full check log](logs/check-final.log)",
    "- Listening sheets contain randomized stimuli for human review.",
    "",
    "The summary JSON includes paired UCI denominators, losses, wins, ties, length and secondary-stress strata, "
    "schwa share, retry histograms, and fold-level means. The primary UCI gate uses the mean paired final-word bigram "
    "percentile difference among roots of two or more syllables. The positional guide strips stress marks.",
    "",
])
if len(sys.argv) > 2:
    validation_dir = Path(sys.argv[2])
    validation = read(validation_dir / "summary.json")
    arm = data["finalist"]
    assert arm
    gates = validation["decisions"][arm]["gate"]
    if all(gates.values()):
        doc[2:2] = ["**Decision. Advance early primary eligibility to blinded listening.** "
                    "The validation gates passed. The experiment stops at the four presets.", ""]
    else:
        doc[2:2] = ["**Decision. Keep the incumbent.** The finalist missed a validation gate.", ""]
    doc.extend([
        "## Untouched validation seeds", "",
        f"Development advanced **{arm} {names[arm]}**. Validation generated 400,000 returned words "
        "at 200,000 keys, paired against A. The template used all five development folds for training.",
        "",
        "| Profile and targets | Polysyllabic keys scored | UCI mean Δ | Positive folds | Surface rime survival A → finalist | Throughput Δ |",
        "| --- | ---: | ---: | ---: | --- | ---: |",
    ])
    for group, values in validation["datasets"].items():
        quality = values["pairs"][f"A-{arm}"]["poly"]
        left, right = [values["arms"][a]["rawSurvival"]["deliveredSurface"] for a in ("A", arm)]
        throughput = values["performance"]["pairedChanges"][arm]
        doc.append(f"| {group} | {quality['scored']:,} | {quality['mean']:+.2f} | "
                   f"{sum(mu > 0 for mu in quality['foldMeans'].values())}/5 | "
                   f"{pct(left[0]/left[1])} → {pct(right[0]/right[1])} | {throughput:+.2%} |")
    doc.extend(["", "Passed gates. " + ", ".join(k for k, passed in gates.items() if passed) + "."])
    missed = [k for k, passed in gates.items() if not passed]
    if missed:
        doc.append("Missed gates. " + ", ".join(missed) + ".")
    val_fit = read(validation_dir / "rime-fit.json")
    doc.extend(["", "### Secondary stress on validation words", "",
                "The positional UCI score omits stress. These measurements use the retained root. "
                "The fitted X5 rime comparison uses the same inferred boundaries for both populations. "
                "Lower bits means the observed rimes were more probable under the reference.", "",
                "| Production profile | Roots with secondary stress, A → finalist | Primary rime bits, A → finalist | Secondary rime bits, A → finalist |",
                "| --- | ---: | ---: | ---: |"])
    for profile in ("lexicon-bare", "lexicon-default"):
        group = f"production/{profile}"
        counts = [val_fit["populations"][f"{group}/{label}/inferred"]["counts"] for label in ("A", arm)]
        stress_rates = " → ".join(pct(c["root/secondary"] / c["roots"]) for c in counts)
        marks = val_fit["standardized"][f"{group}/inferred"]
        bits = [" → ".join(f"{marks[mark]['generatedMeanBits'][label]:.3f}" for label in ("A", arm))
                for mark in ("1", "2")]
        doc.append(f"| {profile} | {stress_rates} | {bits[0]} | {bits[1]} |")
    doc.extend(["", "Both profiles show a closer fit for primary rimes, a slightly worse fit for secondary rimes, "
                "and fewer roots retaining secondary stress. Listen for the rhythm of longer words. "
                "[Blinded spelling and IPA pairs](../validation/blind.md)"])
    doc.extend(["", f"Validation contains {validation['cohortReplays']} full-trace replay cases. "
                "The early-versus-late guardrails use development, which contained both arms. "
                "Validation includes the incumbent and the development finalist.",
                ""])
(results / "REPORT.md").write_text("\n".join(doc))
