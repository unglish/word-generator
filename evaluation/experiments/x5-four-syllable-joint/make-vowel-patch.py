from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
paths = [
    "src/core/experimental-root-stress.ts", "src/core/generate.ts",
    "tsconfig.rhythm.json",
    *[str(p.relative_to(ROOT/"engine-vowels")) for p in sorted((ROOT/"engine-vowels/evaluation/x2").glob("*.ts"))
      if not (ROOT/"base"/p.relative_to(ROOT/"engine-vowels")).exists()],
]
for path in paths:
    base = "base/" + path
    args = ["git","diff","--no-index","--no-ext-diff","--",base if (ROOT/base).exists() else "/dev/null","engine-vowels/"+path]
    proc = subprocess.run(args, cwd=ROOT, capture_output=True, text=True)
    assert proc.returncode in (0,1), proc.stderr
    for line in proc.stdout.splitlines(keepends=True):
        if line.startswith(("diff --git ", "--- ", "+++ ")):
            line = line.replace("a/base/", "a/").replace("a/engine-vowels/", "a/").replace("b/engine-vowels/", "b/")
        sys.stdout.write(line)
