# Usage: python3 pairs.py <before.jsonl> <after.jsonl> <issue: 500|511> [n]
# Paired-seed comparison: changed-word count, and n example pairs (half that
# had the issue's pattern before, half other changed words, evenly spaced).
import json, sys


def load(path):
    return [json.loads(line) for line in open(path)]


def has_pattern(r, issue):
    if 'error' in r:
        return False
    s0 = r['full'][0]
    if issue == '500':
        initial = not s0['o'] and s0['n'][0] == 'ʊ'
        nasal = any(s['n'][-1] == 'ʊ' and any(p in ('n', 'm') for p in s['c']) for s in r['root'])
        return initial or nasal
    return s0['o'][:1] == ['ð']


before, after = load(sys.argv[1]), load(sys.argv[2])
issue = sys.argv[3]
n = int(sys.argv[4]) if len(sys.argv) > 4 else 20
assert len(before) == len(after)
changed = [(b, a) for b, a in zip(before, after) if (b.get('w'), b.get('ipa')) != (a.get('w'), a.get('ipa'))]
targeted = [p for p in changed if has_pattern(p[0], issue)]
other = [p for p in changed if not has_pattern(p[0], issue)]
print(f'words {len(before)}  changed {len(changed)} ({100 * len(changed) / len(before):.2f}%)  '
      f'had pattern {len(targeted)}  other changed {len(other)}')
print(f'pattern words left after: {sum(has_pattern(a, issue) for a in after)}')
errors = sum('error' in a for a in after)
print(f'errors after: {errors}')


def spaced(items, k):
    if not items or k <= 0:
        return []
    step = max(1, len(items) // k)
    return items[::step][:k]


for label, items in (('pattern', spaced(targeted, n // 2)), ('other', spaced(other, n - n // 2))):
    print(f'-- {label}')
    for b, a in items:
        print(f"{b['seed']:>7} {b['w']} /{b['ipa']}/ -> {a['w']} /{a['ipa']}/")
