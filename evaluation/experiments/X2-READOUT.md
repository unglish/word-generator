# Replay the X2 stress checkpoint and listening packet

The PR branch contains the opt-in stable-vowel rule and its trace tests. This archive contains the experiments behind the decision. The [stable-rule confirmation](x2-rhythm/x5-rhythm-followup/REPORT.md) reports the gains against X5. The [four-syllable replication](x5-four-syllable-joint/replication/RESULT.md) explains why the later candidate stayed experimental.

For listening, start with the [coordinator instructions](x5-four-syllable-listening/README.md). Distribute only the assigned form, eligibility reminder and individual blank CSV. The two published CSVs were generated from a fresh directory. The answer keys and methods are for use after rating.

## Reproduce the listening packet

From the root of a clean checkout of this archive tag, install dependencies using Node 24 and npm. Python 3 is required. Run the following commands to materialize the two frozen engine exports. Use an empty checkout of the tag for these steps.

~~~sh
(
  set -eu
  set -o pipefail
  joint=evaluation/experiments/x5-four-syllable-joint
  for export_name in base engine-wider; do
    mkdir "$joint/$export_name"
    git archive a51eecf46ab7fdc4a9f7937069600e85dc5d0c9d | tar -x -C "$joint/$export_name"
  done
  patch -s -d "$joint/engine-wider" -p1 < "$joint/wider-implementation.patch"
)
~~~

With dependencies installed at the checkout root, follow [the reproduction commands](x5-four-syllable-listening/METHODS.md#reproduce-locally). They replay the 30 production replication shards and compare the population, forms and keys byte for byte. They also verify response handling and the generator checkpoint. The full replication includes the letter-target controls.

The [original archive](x2-rhythm/README.md) covers the earlier ordering and stable-vowel runs. The four-syllable packet here includes the registered protocols, fit and scoring code, development summaries, replication records and trace witnesses. Temporary engine exports, development draw shards, machine logs and the unused four-syllable terminal seeds stay outside this snapshot. Historical report links to those local artifacts refer to the original run.
