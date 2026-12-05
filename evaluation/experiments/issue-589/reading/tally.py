from collections import Counter, defaultdict
import json
from pathlib import Path

here = Path(__file__).resolve().parent
key = json.loads((here / 'facilitator.json').read_text())
votes = json.loads((here / 'model-votes.json').read_text())
result = {}
for question in ['readability', 'plausibility']:
    choices = votes[question].split()
    assert len(key) == len(choices) == 24
    totals = defaultdict(Counter)
    by_mode = defaultdict(lambda: defaultdict(Counter))
    for index, (row, vote) in enumerate(zip(key, choices), 1):
        assert row['row'] == index and vote in {'A', 'B', 'T'}
        arm = 'tie' if vote == 'T' else row['sides'][0 if vote == 'A' else 1]['arm']
        pair = '/'.join(row['pair'])
        totals[pair][arm] += 1
        by_mode[row['profile'].split('-')[0]][pair][arm] += 1
    assert all(sum(row.values()) == 8 for row in totals.values())
    result[question] = {'all': totals, 'byMode': by_mode}
print(json.dumps(result, indent=2))
