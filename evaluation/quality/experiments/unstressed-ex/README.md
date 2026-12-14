# Reproduce the unstressed -ex comparison

Run from this evidence directory under the repository with dependencies installed.
Keep the original JSON files for comparison. The script writes results into the current directory.

```sh
mkdir -p replay/base replay/candidate
git archive fa5abbf2bb646d28978f81c4085242c5768b5fda src package.json tsconfig.json | tar -xf - -C replay/base
git archive c19a3fc254473bd15b7b36fe64a658bcf9c3ebf7 src package.json tsconfig.json | tar -xf - -C replay/candidate
cp compare.mjs run.sh replay/
cd replay
sh run.sh
for f in ../results-*.json; do cmp "$f" "$(basename "$f")" || exit 1; done
```

The comparison covers 150,000 default and 50,000 morphology-disabled draws. Of 138 roots ending in /ɚks/, 37 changed. All retained their winning attempt, score and exact acceptance. The selected root loses two letters, which moves one count in the proposal histogram. All 184 plural controls and eight roots spelled with final -works matched including their traces. The final 50,000 default draws were held out during prototyping.
