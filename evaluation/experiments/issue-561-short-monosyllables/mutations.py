"""Run the committed guard against two English configs and a combined-only count shift."""
from pathlib import Path
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

out = Path(sys.argv[1])
test = Path("evaluation/quality/short-monosyllables.test.ts")
original = test.read_text()
configs = {
    "unscheduled": "letterLengthRelaxedAfter: undefined",
    "raisedPeak": "letterLengthTargets: { ...englishConfig.syllableStructure.letterLengthTargets, 1: [2, 5, 6, 8] }",
}
expected_bins = {
    "unscheduled": ["two letters (24/10645)"],
    "raisedPeak": ["two letters (564/10645)", "three letters (0/10645)"],
    "jointLoss": ["at most three letters (544/10645)"],
}
def run(variant):
    text = original
    if variant == "jointLoss":
        # Shift every third two-letter and every ninth three-letter form to four letters.
        # This preserves both individual floors while crossing the combined floor.
        text = text.replace("  return lengths;", """  let twos = 0, threes = 0;
  return lengths.map(n => {
    if (n === 2 && ++twos % 3 === 0) return 4;
    if (n === 3 && ++threes % 9 === 0) return 4;
    return n;
  });""")
    else:
        text = text.replace("createSeededRng, generateWord", "createSeededRng, createGenerator, englishConfig")
        text = text.replace("  const lengths: number[] = [];", """  const { generateWord } = createGenerator({
    ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, """ + configs[variant] + """ },
  });
  const lengths: number[] = [];""")
    assert text != original
    scratch = test.with_name("calibration-561-" + variant + ".test.ts")
    with scratch.open("x") as f:
        f.write(text)
    try:
        proc = subprocess.run(["node_modules/.bin/vitest", "run", str(scratch)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        (out / ("mutation-" + variant + ".log")).write_text(proc.stdout)
        failures = set(re.findall(r"AssertionError: (.*? \(\d+/\d+\)):", proc.stdout))
        assert proc.returncode == 1 and failures == set(expected_bins[variant]), proc.stdout
    finally:
        scratch.unlink()
    print(variant, "failed as expected", flush=True)

with ThreadPoolExecutor(max_workers=3) as pool:
    list(pool.map(run, expected_bins))
