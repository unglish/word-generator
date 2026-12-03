"""Summarize the published dictionary screen and traced generator cohorts.

Usage: python3 calibrate.py review-context.json maximum/ output.json [realized/ [previous/]]
Generate maximum and optional realized shards with follower-coverage.mjs.
"""
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

source, maximum_dir, output, *realized_dirs = map(Path, sys.argv[1:])
references = json.loads(source.read_text())['cohorts']
alternatives = {'ck': {'c','k','ck'}, 'tch': {'ch','tch'}}
sound = {'ck': 'K', 'tch': 'CH'}
profiles = ['lexicon-default', 'lexicon-bare', 'text-default']

def dictionary(cohort, target):
    data = references[cohort][sound[target]]
    removed, positive = Counter(), Counter()
    for row in data['named_joins_removed']:
        follower = row['right_letters']
        removed[follower] += 1
        positive[follower] += row['form'] == target
    return {f: {'all': ns, 'withoutReviewedJoins': [ns[0] - positive[f], ns[1] - removed[f]]}
            for f,ns in data['reviewed_by_right_letters'].items()}

def generated(directory, profile_ids):
    records = defaultdict(Counter)
    for profile_id in profile_ids:
        shard = json.loads((directory / (profile_id + '.json')).read_text())
        for key, n in shard.items():
            target, letters, length, before, after = json.loads(key)
            if before not in alternatives[target]:
                continue
            assert after in alternatives[target]
            cell = records[target, letters]
            cell['draws'] += n
            cell['baseline'] += n * (before == target)
            cell['after'] += n * (after == target)
    return {target: {letters: dict(counts) for (t,letters),counts in sorted(records.items()) if t == target}
            for target in alternatives}

def pool(rows, letters):
    result = Counter()
    for letter in letters:
        result.update(rows[letter])
    return result

def rounded_proposal(target, rows):
    hits, total = target
    gain = rows['after'] - rows['baseline']
    assert total and gain > 0
    required = rows['draws'] * hits / total - rows['baseline']
    return max(0,min(100,round(100 * required / gain)))

reference = {target: {cohort:dictionary(cohort,target) for cohort in references} for target in alternatives}
maximum = generated(maximum_dir, profiles)
probabilities = {}
for target, sets in [('ck', ['a','o','eiuy']), ('tch', ['eiuy'])]:
    for letters in sets:
        stems = reference[target]['audited_roots']
        target_ratio = [sum(stems[letter]['withoutReviewedJoins'][i] for letter in letters) for i in (0,1)]
        observed = pool(maximum[target], letters)
        probabilities[target+' before '+','.join(letters)] = {
            'reviewedRootClosureCountAndAlternatives':target_ratio,
            'development':dict(observed), 'proposalPercent':rounded_proposal(target_ratio,observed)}
report = {'developmentDrawsWithPotentialPolysyllables':150000,
          'alternatives':{k:sorted(v) for k,v in alternatives.items()}, 'dictionary':reference,
          'developmentMaximum':maximum,'fittedGroups':probabilities}
if realized_dirs:
    r=realized_dirs[0]
    report['developmentRealized']=generated(r,profiles)
    if (r/'lexicon-bare-independent.json').exists():
        report['independentBareLexicon'] = {'seedsInclusive':[1000000,1059999],
            'realized':generated(r,['lexicon-bare-independent'])}
        if len(realized_dirs) > 1:
            report['independentBareLexicon']['previous'] = generated(realized_dirs[1], ['lexicon-bare-independent'])
output.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
