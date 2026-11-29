# Stopping rules for the next local X2 tuning round

These are the operator instructions for a new development round on longer-word rhythm. The completed X5 experiment and its frozen scorecard are the baseline. Start from its primary-only candidate C and compare every variant with the incumbent A on the same five development seeds.

## When another trial is worth running

Count the share of bare roots that retain secondary stress, separately for three and four syllables. Use one vote per distinct X5 dictionary root. For each length, calculate the absolute percentage-point gap between generator and dictionary. Track the larger of those two gaps. Also report two-syllable roots so a tradeoff is visible.

A completed variant becomes the new best if it clears the existing quality and operational gates, reduces the larger gap by at least **1 percentage point** from the best accepted variant, and leaves neither length farther from the dictionary than that variant. Check that the gap for the length driving the improvement shrinks on at least four of five paired development seeds. Compare with the best accepted result, initially C. A trial that misses can still supply evidence for a different mechanism.

The previous scorecard's gates include at least **+0.5** final-word phone-pair percentile points versus A on polysyllabic roots in each production profile, plus the letter-target controls, retry, diversity, legality, survival and throughput checks. A partial fold, extra generated words, a code change, or an attractive example cannot qualify a variant.

Reserve fresh confirmation seeds before inspecting new development results. Keep the old validation set out of tuning. Run locally for as many hours and distinct variants as the evidence warrants.

- **Record the first milestone** when a qualifying variant brings both the three- and four-syllable gaps down to the incumbent's gaps or better. Keep that result available as a finalist. Continue toward the five-percentage-point dictionary band for two-, three- and four-syllable roots while a supported idea remains.
- **Review after two consecutive misses.** Before spending another full trial, identify the gap or failed gate, cite a trace or measured pattern, name the mechanism to change and predict an observable outcome that could disprove the idea. Keep a short ledger of ideas tested, ruled out or still supported. Another parameter value earns a trial when previous measurements suggest a direction or bracket. A renamed variant, another seed or a promising isolated word is insufficient.
- **Stop on success or exhaustion.** Stop when a qualifying variant reaches the target bands, or after reviewing the remaining gaps and finding no distinct supported experiment. Save the best qualifying result, the closest misses and the reason for stopping. Run confirmation once on the locked finalist if it merits advancing. Listening comes after selection.
- **Stop for diagnosis** if word keys disagree, deterministic replay fails or a legality invariant breaks. Exclude that trial from quality scoring.

## When a process is stuck

- Allow **3 minutes without a new completed unit of work** during generation or timing. For generation, track each active fold independently until its last shard. A new 10,000-pair shard for that fold counts. During timing, a completed benchmark round counts. Silence from one stuck fold must stay visible while others finish. Start each clock at phase entry. Repeated log messages, file touches and agent commentary cannot reset it.
- A long healthy trial can finish. For slower phases, define observable units of actual work at launch, such as scored shards or completed benchmark blocks. When a production-sized unit is expected to exceed three minutes, use smaller observable units or record a phase-specific inactivity window based on measured runtime. Elapsed time alone does not end a healthy trial.
- At a stall, stop the affected trial's process group, preserve partial outputs and logs, and record the last completed unit. Exclude incomplete output from ranking. Retry the same variant and seeds in a fresh directory after identifying and correcting the cause. A repeat of the same unexplained stall pauses that path for diagnosis. Independent viable ideas can still proceed.
- Log the variant, change, elapsed time, completed folds, per-length gaps, quality gates, comparison with best, and the stop or continue decision. Report the best completed variant and reason for stopping even when none improves on C.

The prior five-fold, four-arm local run completed successive per-fold shards about every 30–37 seconds. Generation took about 131 seconds overall and the separate untraced benchmark about 114 seconds. These observations set an inactivity window for this machine.
