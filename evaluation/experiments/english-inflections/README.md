# English inflection experiment for #658

The English table is opt-in. The tested commit is `9186457d` with the same generator as the selector at `43178cb8`. The main branch baseline is `0c770022`. The archived measurements and scripts here are separate from the changes on main.

## How to read the measurements

- `comparison.md` and `comparison.json` use the project's frozen development protocol. They compare the unchanged default settings against main across the default, bare and bare monosyllable profiles. All 15 compressed word archives matched byte for byte across the baseline and candidate. Their SHA-256 digests are in `default-word-archives.sha256`.
- `audit.json.gz` compares default English to the opt-in table on five 100,000-word streams starting at seeds 658033 through 658037. `fresh.json.gz` uses five additional 20,000-word streams starting at seeds 658060 through 658064. Each generator uses its own copy of the seeded random stream. Draw indices start at zero. These are development samples.
- `reference.json.gz` gives counts from the archived dictionary used for fitting. In the three count files, group rows are [ed, ing, s, all suffixed forms]. All forms with a suffix count, even those with prefixes. A group describes the lexical root before attachment. M means monosyllabic. P, S and U indicate primary, secondary and unstressed final syllables. The group named td includes all roots ending in /t/ or /d/, including clusters. The S group pools secondary-stressed endings in /n k l r/. Other en excludes /ʃən/ from unstressed /ən/.
- `totals` counts syllables, ordinary dictionary matches, words with any recorded repair, words with a boundary nucleus repair, attempts, fallbacks and literal spelling endings on suffixed words. `winner` counts pairs with different selected attempt indices.
- `traces.json.gz` contains 22 selected witness pairs with full traces for both arms. An index of null means a direct seed. These examples were selected to illustrate switches and retentions on particular endings.

## Reproduction

Run these commands at the repository root on the evidence tag with locked dependencies installed and the archive/pr-568 tag fetched.

```sh
mkdir -p tmp
dir=evaluation/experiments/english-inflections
npm run report:inflections
npm run fit:inflections -- --out tmp/rebuilt-inflections.json
cmp tmp/rebuilt-inflections.json evaluation/corpus/english-inflections-v1.json
node --import tsx "$dir/measure.mjs" reference > tmp/reference.json
node --import tsx "$dir/measure.mjs" audit > tmp/audit.json
node --import tsx "$dir/measure.mjs" fresh > tmp/fresh.json
node --import tsx "$dir/traces.mjs" > tmp/traces.json
```

The count tables summarize paired traces from the prototype run. The post-split replay checks the selected spelling, pronunciation, prefix and suffix, probabilities, roll, calibration context and multiplier, selected attempt and number of attempts against each saved candidate draw. The table matches the prototype byte for byte with SHA-256 `242b56298bfdcbbc69ad4148927277ee58ac466b80d21fda44eceee945cd787c`. To reproduce the default comparison at the tested commit, run `npm run quality:pr -- --base 0c770022` from a clean checkout of `9186457d`.
