"""Compare two independently generated, protocol-keyed captures made with capture.mjs."""
import collections
import gzip
import itertools
import json
import pathlib
import sys

before, after, destination = map(pathlib.Path, sys.argv[1:])
destination.mkdir(exist_ok=True, parents=True)
assert sorted(p.name for p in before.glob('*.gz')) == sorted(p.name for p in after.glob('*.gz'))
read = lambda path: (json.loads(row) for row in gzip.open(path, 'rt'))
changes = []
examples = collections.defaultdict(list)
coverage = collections.defaultdict(collections.Counter)
counts = collections.Counter()
failures = collections.Counter()
checks = {0:'lexical',1:'surface_syllables',2:'pronunciation',3:'root_selection',11:'selected_attempt',
          12:'stream_key',13:'morphology_template',16:'structural_trace_and_plan',17:'selected_graphemes'}
for file in sorted(before.glob('*.gz')):
    profile, seed = file.name[:-9].rsplit('-', 1)
    for draw, (a,b) in enumerate(itertools.zip_longest(read(file),read(after / file.name))):
        assert a and b
        counts[profile] += 1
        for field, name in checks.items():
            if a[field] != b[field]:
                failures[name] += 1
        for side,row in [('before',a),('after',b)]:
            if row[14] or row[15]:
                failures[side+'_surface_reconciliation'] += 1
            for pos in row[8]:
                if pos['cue']:
                    coverage[side,profile,pos['t'],pos['prev'],pos['vowel']][pos['form']] += 1
        if a[4:6] == b[4:6]:
            if b[9] != a[9]:
                failures['new_edit_without_visible_change'] += 1
            continue
        record = {'profile':profile,'seed':int(seed),'draw':draw,'key':b[12],
                  'before':a[4],'after':b[4],'beforeHyphenated':a[5],'afterHyphenated':b[5],
                  'beforeBase':a[7],'afterBase':b[7],'beforeParts':a[6],'afterParts':b[6],
                  'pronunciation':b[2],'template':b[13],'edits':b[9],'prevRespelling':a[10],'newRespelling':b[10],
                  'beforePositions':a[8],'afterPositions':b[8]}
        changes.append(record)
        if not b[9]:
            failures['visible_difference_without_declared_edit'] += 1
        for edit in b[9]:
            label=(profile,edit['after'],b[13])
            if len(examples[label])<4:
                examples[label].append(record)
        if b[5].replace('&shy;','') != b[4]:
            failures['changed_hyphenated_clean_mismatch'] += 1
results={'words':dict(counts),'checksIdentical':list(checks.values()),'changedWords':len(changes),
         'differences':dict(failures),'coverage':[dict(side=s,profile=p,target=t,phone=v,nucleusLetters=g,forms=dict(forms))
         for (s,p,t,v,g),forms in coverage.items()]}
for name,value in [('summary',results),('changes',changes),('examples',list(itertools.chain.from_iterable(examples.values())))]:
    (destination/(name+'.json')).write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n')
print('words',counts,'changed',len(changes),'failures',dict(failures))
print('per spelling',collections.Counter(e['after'] for r in changes for e in r['edits']))
assert set(counts)=={'lexicon-default','lexicon-bare','text-default','monosyllables-bare'}
assert all(count==50000 for count in counts.values()), counts
assert not failures, dict(failures)
