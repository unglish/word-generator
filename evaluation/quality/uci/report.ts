/** Writes a packet as Markdown. */
import type { Manifest } from "../model.js";
import {
  changedFields, changeIn, measureOf, spreadOver,
  type ArmComparison, type ArmSummary, type ChangeField, type Measures, type Packet, type ScoredWord, type Summaries,
} from "./packet.js";
import type { Ranked } from "./scorer.js";
import { ARMS, type Arm, type Measure, type Share, type Spread } from "./statistics.js";
import type { StageDifference, TraceChanges } from "./trace-difference.js";

type Format = (value: Measure) => string;
const orDash = (show: (value: number) => string): Format => value => value === null ? "—" : show(value);
const number = orDash(value => value.toFixed(3));
const points = orDash(value => (100 * value).toFixed(3));
const percent = orDash(value => `${(100 * value).toFixed(2)}%`);
const signedPoints = orDash(value => `${value > 0 ? "+" : ""}${(100 * value).toFixed(2)}`);
const perTenThousand = orDash(value => (value * 10_000).toFixed(3));
const code = (value: string): string => `\`${value.replaceAll("|", "\\|").replaceAll("`", "'")}\``;
const ratio = ({ numerator, denominator }: Share): string => `${numerator}/${denominator}`;
const ratioAndRate = (value: Share): string => `${ratio(value)} (${percent(value.rate)})`;

const row = (...cells: (string | number)[]): string => `| ${cells.join(" | ")} |`;
/** A table whose columns from `firstNumber` up to `firstNote` hold numbers and whose others hold text. */
const table = (columns: string, firstNumber: number, rows: readonly string[], firstNote = Infinity): string[] =>
  [`| ${columns} |`, row(...columns.split(" | ").map((_, i) => i < firstNumber || i >= firstNote ? "---" : "---:")), ...rows, ""];

const form = ({ spelling, ipa }: ScoredWord): string => `${code(spelling)} /${ipa.replaceAll("|", "\\|")}/`;

function word(scored: ScoredWord): string {
  const { surface, realSpelling } = scored;
  const annotated = `${form(scored)} · root ${scored.rootSyllables}`;
  if (surface.kind === "ineligible") return `${annotated} · ${surface.unmapped.length ? "unmapped phones" : "empty surface"}`;
  const { phones, rarePairs, realPronunciation, score } = surface;
  const ranked = (label: string, { raw, percentile }: Ranked) => `${label} ${number(raw)} / ${number(percentile)}`;
  return [
    annotated, code(phones.join(" ")), `fold ${score.fold} / ${score.peers} peers`,
    ranked("U", score.unigram), ranked("B", score.bigram), ranked("T", score.trigram),
    ...rarePairs.length ? [`rare ${rarePairs.map(({ symbols }) => code(symbols.join(" "))).join(", ")}`] : [],
    ...realPronunciation ? ["dictionary pronunciation"] : [], ...realSpelling ? ["dictionary spelling"] : [],
  ].join(" · ");
}

export function formatStageDifference(change: StageDifference | null): string {
  if (!change) return "recorded syllables match";
  switch (change.kind) {
  case "stage": return `stage ${change.stage + 1} is ${change.before ?? "absent"} before and ${change.after ?? "absent"} after`;
  case "syllable": {
    const [before, after] = [change.before, change.after].map(syllable => syllable === null ? "absent" : code(syllable));
    return `${code(change.stage)} (${change.snapshot}), syllable ${change.syllable + 1} before ${before}, after ${after}`;
  }
  }
}

function traceSummary({ firstStageDifference, events, sections }: TraceChanges, before: ScoredWord, after: ScoredWord): string {
  const attempts = before.selectedAttempt === after.selectedAttempt ? `Same winning attempt ${before.selectedAttempt}`
    : `Different winning attempts (before ${before.selectedAttempt}, after ${after.selectedAttempt})`;
  return [
    attempts, formatStageDifference(firstStageDifference),
    ...events.length ? [`events differ: ${events.join(", ")}`] : [],
    ...firstStageDifference || !sections.length ? [] : [`differences in ${sections.join(", ")}`],
  ].join(" · ");
}

const FIELD_NAMES: Record<ChangeField, string> = {
  spelling: "spelling", ipa: "IPA", projectedPhones: "projected phones",
  projectionEligibility: "projection eligibility", rootSyllables: "root syllables", selectedAttempt: "winning attempt",
};

function changeSection({ summaries: { pooled, bySeed }, changedDraws, draws }: Packet): string[] {
  const counts = (label: string, c: Summaries["pooled"]["changes"]) =>
    row(label, c.draws, c.any, c.spelling, c.ipa, `${c.projectedPhones}/${c.comparableProjections}`,
      c.projectionEligibility, c.rootSyllables, c.selectedAttempt);
  const sample = changedDraws.slice(0, 20);
  return [
    "## Changes across paired draws", "",
    "Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.", "",
    ...table("Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt", 1, [
      counts("All", pooled.changes), ...pooled.changesByRoot.map(c => counts(`Before root ${c.bucket}`, c)),
      ...bySeed.map(({ seed, changes }) => counts(`Seed ${seed}`, changes)),
    ]),
    ...sample.length ? [
      `Showing ${sample.length} of ${changedDraws.length} changed draws in protocol order. The JSON lists every changed draw and its row index.`,
      "Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.", "",
      ...table("Seed/draw | Before | After | Changed fields | Winning attempts and trace observations", 5, sample.map(({ seed, drawIndex, rowIndex, trace }) => {
        const { before, after } = draws[rowIndex], fields = changedFields(draws[rowIndex]).map(field => FIELD_NAMES[field]);
        return row(`${seed}/${drawIndex}`, form(before), form(after), fields.join(", "), traceSummary(trace, before, after));
      })),
    ] : [],
  ];
}

function soundPairSection({ generatedPairs: { comparableDraws, excludedDraws, tokens, pairs } }: Packet): string[] {
  const gains = pairs.filter(({ delta }) => delta > 0).sort((a, b) => b.delta - a.delta);
  const losses = pairs.filter(({ delta }) => delta < 0).sort((a, b) => a.delta - b.delta);
  return [
    "## Adjacent sound pairs in generated output", "",
    `Across ${comparableDraws} mutually projectable draws (${excludedDraws} excluded), before had ${tokens.before} adjacent tokens and after had ${tokens.after}. Repeats count at every position within a word.`, "",
    ...gains.length + losses.length ? [
      `${gains.length + losses.length} distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.`, "",
      ...table("Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens", 1,
        [...gains.slice(0, 5), ...losses.slice(0, 5)].map(({ symbols, before, after, delta, beforeShare, afterShare }) =>
          row(code(symbols), before, after, `${delta > 0 ? "+" : ""}${delta}`,
            perTenThousand(beforeShare), perTenThousand(afterShare)))),
    ] : ["All pair counts match.", ""],
  ];
}

function rankTable(overall: ArmComparison, byRoot: Summaries["pooled"]["byRoot"]): string[] {
  const arm = ({ draws, ineligible, noPeers, unigram, bigram }: ArmSummary) =>
    [draws, ineligible, noPeers, number(unigram.median), number(bigram.median), ratio(bigram.below10)];
  const line = (label: string, comparison: ArmComparison) => row(label, ...arm(comparison.before), ...arm(comparison.after),
    number(changeIn("unigramMedian", comparison)), number(changeIn("bigramMedian", comparison)), points(changeIn("bigramBelow10", comparison)));
  return table(
    "Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp)",
    1, [line("All", overall), ...byRoot.map(bucket => line(bucket.bucket, bucket))]);
}

const range = (value: Spread, show: Format): string =>
  value ? `${show(value.min)} to ${show(value.max)} (${value.seeds} seeds)` : "—";
const rangeAndMean = (value: Spread, show: Format): string =>
  value ? `${show(value.min)} to ${show(value.max)} (mean ${show(value.mean)})` : "—";

const GUIDE_MEASURES: [label: string, name: keyof Measures, show: Format, showChange: Format][] = [
  ["T median", "trigramMedian", number, number], ["T < 10", "trigramBelow10", percent, signedPoints],
  ["Rare pair", "rarePair", percent, signedPoints], ["Dictionary pronunciation", "realPronunciation", percent, signedPoints],
  ["Dictionary spelling", "realSpelling", percent, signedPoints],
];
const DUPLICATES = [["Duplicate spelling", "duplicateSpelling"], ["Duplicate IPA", "duplicateIpa"]] as const;

function guideSection({ summaries: { pooled, bySeed }, rarePairs, metric }: Packet): string[] {
  const { trigram, rarePair } = metric;
  const line = (sample: string, arm: string, { trigram: ranks, ...summary }: ArmSummary, duplicates: string[]) => row(
    sample, arm, number(ranks.median),
    ...[ranks.below10, summary.rarePair, summary.realPronunciation, summary.realSpelling].map(ratioAndRate), ...duplicates,
  );
  const duplicateSpreads = DUPLICATES.map(([label, name]) =>
    ({ label, spreads: spreadOver(bySeed, (seed, arm) => seed.duplicates[arm][name].rate) }));
  const pooledLine = (arm: Arm) => line("Pooled", arm, pooled.overall[arm],
    duplicateSpreads.map(({ spreads }) => `${rangeAndMean(spreads[arm], percent)} per seed`));
  const spreadRow = (label: string, spreads: ReturnType<typeof spreadOver>, show: Format, showChange: Format, pooledChange: Measure) =>
    row(label, rangeAndMean(spreads.before, show), rangeAndMean(spreads.after, show), rangeAndMean(spreads.change, showChange),
      showChange(pooledChange));
  return [
    "## Guide metrics", "",
    `Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (additive smoothing ${trigram.smoothing} over ${trigram.vocabulary} outcomes). A rare pair is an adjacent pair found in at most ${rarePair.maxReferenceRows} reference spellings' pronunciations; ${ratio(rarePair.reference)} reference words (${percent(rarePair.reference.rate)}) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.`, "",
    ...table("Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA", 2, [
      ...ARMS.map(pooledLine),
      ...bySeed.flatMap(({ seed, overall, duplicates }) => ARMS.map(arm =>
        line(`Seed ${seed}`, arm, overall[arm], DUPLICATES.map(([, name]) => ratioAndRate(duplicates[arm][name]))))),
    ]),
    "Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.", "",
    ...table("Metric | Before across seeds | After across seeds | Change across seeds | Pooled change", 4, [
      ...GUIDE_MEASURES.map(([label, name, show, showChange]) => {
        const spreads = spreadOver(bySeed, ({ overall }, arm) => measureOf(name, overall[arm]));
        return spreadRow(label, spreads, show, showChange, changeIn(name, pooled.overall));
      }),
      ...duplicateSpreads.map(({ label, spreads }) => spreadRow(label, spreads, percent, signedPoints, null)),
    ]),
    `${rarePairs.distinct} distinct rare pairs occur. The most frequent in each arm, by draws containing them:`, "",
    ...table("Arm | Sound pair | Reference spellings | Before draws | After draws", 2, ARMS.flatMap(arm => rarePairs.top[arm].map(({ symbols, referenceRows, before, after }) =>
      row(arm, code(symbols.join(" ")), referenceRows, before, after)))),
  ];
}

function seedSection({ summaries: { bySeed, pooled } }: Packet): string[] {
  const changes = (label: string, comparisonOf: (seed: Summaries["bySeed"][number]) => ArmComparison) => {
    const spreadOf = (name: keyof Measures, show: Format) =>
      range(spreadOver(bySeed, (seed, arm) => measureOf(name, comparisonOf(seed)[arm])).change, show);
    return row(label, spreadOf("unigramMedian", number), spreadOf("bigramMedian", number), spreadOf("bigramBelow10", points));
  };
  return [
    "## Paired seeds", "",
    ...table("Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs", 1, bySeed.map(({ seed, paired: { unigram, bigram } }) =>
      row(seed, number(unigram.medianChange), unigram.pairs, number(bigram.medianChange), bigram.pairs))),
    ...table("Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp)", 1, [
      changes("All", seed => seed.overall), ...pooled.byRoot.map(({ bucket }, index) => changes(bucket, seed => seed.byRoot[index])),
    ]),
    ...bySeed.flatMap(({ seed, overall, byRoot }) => [`### Seed ${seed}`, "", ...rankTable(overall, byRoot)]),
  ];
}

function rawChange({ surface: before }: ScoredWord, { surface: after }: ScoredWord): string {
  if (before.kind !== "scored" || after.kind !== "scored") return "—";
  const change = (after.score.bigram.raw - before.score.bigram.raw).toFixed(6), { fold } = before.score;
  return fold === after.score.fold ? change : `${change} (different held-out models, folds ${fold} → ${after.score.fold})`;
}

type Mover = Packet["movers"][number]["higher"][number];
function moverRow({ seed, drawIndex, before, after, change, trace, changedReferencePairs: [pair] }: Mover): string {
  const counted = (contribution: typeof pair.before) =>
    contribution ? `${code(contribution.symbols.join(" "))} ${contribution.count}/${contribution.reaching}` : "absent";
  return row(`${seed}/${drawIndex}`, word(before), word(after), number(change), rawChange(before, after),
    pair ? `Position ${pair.position + 1} · ${counted(pair.before)} → ${counted(pair.after)}` : "Same positional pairs",
    traceSummary(trace, before, after));
}

function moverSection({ movers }: Packet): string[] {
  const direction = (title: string, rows: readonly Mover[]) => [
    `#### ${title}`, "",
    ...rows.length ? table("Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations", 3, rows.map(moverRow), 5)
      : ["No movers in this direction.", ""],
  ];
  return [
    "## Biggest percentile changes", "",
    "Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.", "",
    ...movers.flatMap(({ bucket, higher, lower }) =>
      [`### Before root ${bucket}`, "", ...direction("Higher pair percentile", higher), ...direction("Lower pair percentile", lower)]),
  ];
}

const environment = ({ node, platform, arch, packageLockDigest }: Manifest["environment"]): string =>
  `${node} · ${platform}/${arch} · lock ${code(packageLockDigest)}`;

export function renderPacket(packet: Packet): string {
  const { schedule, summaries, captures, metric } = packet;
  const capture = (name: string, { manifest, rootEngine }: Packet["captures"]["before"]) => {
    const { generator, environment: generated, evaluationEnvironment: evaluated = generated } = manifest;
    return row(`${name} ${code(manifest.id)}`,
      `${code(generator.commit)} (${generator.dirty ? "dirty" : "clean"}) · source ${code(generator.sourceDigest)}`,
      rootEngine === null ? "not recorded" : code(rootEngine),
      environment(generated) + (environment(generated) === environment(evaluated) ? "" : ` · evaluation ${environment(evaluated)}`));
  };
  return [
    "# Surface positional UCI comparison", "",
    `Paired ${schedule.profile} / ${schedule.cohort} with ${schedule.drawsPerSeed} draws per seed.`, "",
    ...table("Capture | Generator revision and source | Root engine | Capture environment", 4,
      [capture("Before", captures.before), capture("After", captures.after)]),
    ...environment(captures.before.manifest.environment) === environment(captures.after.manifest.environment) ? []
      : ["Generation environments differ. Word differences can reflect the runtime or dependencies as well as the generator change.", ""],
    `Capture protocol ${code(captures.before.manifest.protocolDigest)}, reference ${code(metric.referenceSha256)}, scorer ${code(metric.scorer)}.`, "",
    "U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.", "",
    ...changeSection(packet), ...soundPairSection(packet),
    "## Pooled", "", ...rankTable(summaries.pooled.overall, summaries.pooled.byRoot),
    ...guideSection(packet), ...seedSection(packet),
    "## First four paired draws per seed", "",
    "Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.", "",
    ...table("Seed/draw | Before | After | Δ B percentile", 3, packet.examples.map(({ seed, drawIndex, before, after, change }) =>
      row(`${seed}/${drawIndex}`, word(before), word(after), number(change)))),
    ...moverSection(packet),
  ].join("\n");
}
