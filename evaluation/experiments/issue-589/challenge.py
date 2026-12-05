"""Demonstrate which user-visible selection mistakes the public checker catches."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
VARIANTS = {
    'fallback reports the winning index as work done': (
        'selectedAttempt: best.attemptIndex, attemptsExecuted, acceptedBy,',
        'selectedAttempt: best.attemptIndex, attemptsExecuted: best.attemptIndex + 1, acceptedBy,'),
    'a veto stops after one spelling': (
        'const MAX_WRITER_CANDIDATES = 3;', 'const MAX_WRITER_CANDIDATES = 1;'),
    'the latest tied fallback wins': (
        'return candidate.score.letterPenalty < best.score.letterPenalty;',
        'return candidate.score.letterPenalty <= best.score.letterPenalty;'),
}


def main():
    results = []
    with tempfile.TemporaryDirectory() as scratch:
        tree = Path(scratch)
        shutil.copytree(ROOT / 'src', tree / 'src')
        shutil.copy(ROOT / 'package.json', tree)
        (tree / 'node_modules').symlink_to((ROOT / 'node_modules').resolve())
        script = tree / HERE.relative_to(ROOT) / 'verify-public.mjs'
        script.parent.mkdir(parents=True)
        shutil.copy(HERE / script.name, script)
        protocol = tree / 'evaluation/quality/protocol.json'
        protocol.parent.mkdir(parents=True)
        shutil.copy(ROOT / 'evaluation/quality/protocol.json', protocol)
        target = tree / 'src/core/generate.ts'
        original = target.read_text()
        for name, (before, after) in VARIANTS.items():
            assert original.count(before) == 1, before
            target.write_text(original.replace(before, after))
            run = subprocess.run(['node', '--import', 'tsx', str(script), '200'], cwd=tree, text=True, capture_output=True)
            witness = next((line for line in run.stderr.splitlines() if line.startswith('Error: ') and ' draw ' in line), None)
            assert run.returncode != 0 and witness and 'AssertionError' in run.stderr, (name, run.stdout, run.stderr)
            results.append({'variant': name, 'status': run.returncode, 'witness': witness[7:]})
    print(json.dumps(results, indent=2))


if __name__ == '__main__':
    main()
