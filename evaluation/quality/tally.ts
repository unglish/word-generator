/** Counts what each stream of draws holds, and adds the streams of a profile up. */
import { distributionDistance } from "./distribution.js";
import { classifyWord, METRIC_DEFINITIONS, wordStrata, type MetricId } from "./metrics.js";
import type { Draw, MetricCounts, ProfileSummary } from "./model.js";

type Counts = Map<string, number>;
interface Stratum {
  morphology: string;
  syllables: number;
  words: number;
  hits: Counts;
  eligible: Counts;
}
/** Plain data, because a worker thread sends it. */
export interface StreamTally {
  seed: number;
  words: number;
  letters: number;
  spellings: Set<string>;
  phonemeLengths: Counts;
  phonemes: Counts;
  trigrams: Counts;
  strata: Map<string, Stratum>;
  reviewSamples: Draw[];
  witnesses: Map<MetricId, Draw[]>;
}
const WITNESSES_PER_METRIC = 2;

export const emptyTally = (seed: number): StreamTally => ({
  seed, words: 0, letters: 0, spellings: new Set(), phonemeLengths: new Map(), phonemes: new Map(), trigrams: new Map(),
  strata: new Map(), reviewSamples: [], witnesses: new Map(),
});

const add = (counts: Counts, key: string, by = 1): void => { counts.set(key, (counts.get(key) ?? 0) + by); };
const addAll = (counts: Counts, more: Counts): void => { for (const [key, count] of more) add(counts, key, count); };

function stratumOf(strata: Map<string, Stratum>, morphology: string, syllables: number): Stratum {
  const id = `${morphology}/syllables:${syllables}`;
  const stratum = strata.get(id) ?? { morphology, syllables, words: 0, hits: new Map(), eligible: new Map() };
  strata.set(id, stratum);
  return stratum;
}

/** `aliases` names the references' spelling of a sound where it differs from the generator's. */
export function addDraw(
  tally: StreamTally, draw: Draw, reviewDraws: number, aliases: Readonly<Record<string, string>>,
): void {
  const { word } = draw;
  const observed = classifyWord(word), eligible = wordStrata(word);
  const morphology = eligible.affixedWords ? word.trace?.morphology?.template ?? "bare" : "bare";
  const stratum = stratumOf(tally.strata, morphology, word.syllables.length);
  stratum.words++;
  for (const { id, denominator } of METRIC_DEFINITIONS) {
    if (!eligible[denominator]) continue;
    add(stratum.eligible, id);
    if (!observed[id]) continue;
    add(stratum.hits, id);
    const witnesses = tally.witnesses.get(id) ?? [];
    if (witnesses.length < WITNESSES_PER_METRIC) tally.witnesses.set(id, [...witnesses, draw]);
  }

  tally.words++;
  tally.spellings.add(word.written.clean);
  tally.letters += word.written.clean.length;
  const sounds = word.syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda])
    .map(({ sound }) => sound.replace(/ʰ/g, ""));
  for (const sound of sounds) add(tally.phonemes, aliases[sound] ?? sound);
  add(tally.phonemeLengths, String(sounds.length));
  for (const [, trigram] of word.written.clean.toLowerCase().matchAll(/(?=([a-z]{3}))/g)) add(tally.trigrams, trigram);
  if (draw.drawIndex < reviewDraws) tally.reviewSamples.push(draw);
}

function metricsOf(strata: Iterable<Stratum>): MetricCounts {
  const hits: Counts = new Map(), eligible: Counts = new Map();
  for (const stratum of strata) {
    addAll(hits, stratum.hits);
    addAll(eligible, stratum.eligible);
  }
  const count = (id: MetricId) => {
    const all = eligible.get(id) ?? 0, hit = hits.get(id) ?? 0;
    return { hits: hit, eligible: all, rate: all ? hit / all : null };
  };
  return Object.fromEntries(METRIC_DEFINITIONS.map(({ id }) => [id, count(id)])) as MetricCounts;
}

interface References { phonemes: Record<string, number>; trigrams: Record<string, number> }

/** The streams must be in protocol order, so that each run adds its floating-point numbers up in the same order. */
export function summarizeProfile(id: string, streams: readonly StreamTally[], references: References) {
  const words = streams.reduce((total, stream) => total + stream.words, 0);
  const letters = streams.reduce((total, stream) => total + stream.letters, 0);
  const strata = new Map<string, Stratum>();
  const phonemeLengths: Counts = new Map(), phonemes: Counts = new Map(), trigrams: Counts = new Map();
  const syllables: Counts = new Map(), morphology: Counts = new Map();
  for (const stream of streams) {
    addAll(phonemeLengths, stream.phonemeLengths);
    addAll(phonemes, stream.phonemes);
    addAll(trigrams, stream.trigrams);
    for (const part of stream.strata.values()) {
      const stratum = stratumOf(strata, part.morphology, part.syllables);
      stratum.words += part.words;
      addAll(stratum.hits, part.hits);
      addAll(stratum.eligible, part.eligible);
      add(syllables, String(part.syllables), part.words);
      add(morphology, part.morphology, part.words);
    }
  }
  const counts = { phonemes: Object.fromEntries(phonemes), trigrams: Object.fromEntries(trigrams) };
  const summary: ProfileSummary = {
    id, words,
    uniqueSpellings: new Set(streams.flatMap(({ spellings }) => [...spellings])).size, meanLetters: letters / words,
    syllableCounts: Object.fromEntries(syllables), phonemeLengths: Object.fromEntries(phonemeLengths),
    morphologyCounts: Object.fromEntries(morphology),
    distributions: {
      phonemes: distributionDistance(counts.phonemes, references.phonemes),
      trigrams: distributionDistance(counts.trigrams, references.trigrams),
    },
    metrics: metricsOf(strata.values()),
    replicates: streams.map(stream =>
      ({ seed: stream.seed, words: stream.words, metrics: metricsOf(stream.strata.values()) })),
    strata: [...strata]
      .map(([stratumId, stratum]) => ({ id: stratumId, words: stratum.words, metrics: metricsOf([stratum]) }))
      .sort((a, b) => a.id.localeCompare(b.id, "en")),
  };
  const witnesses = METRIC_DEFINITIONS.flatMap(metric => {
    const draws = streams.flatMap(stream => stream.witnesses.get(metric.id) ?? []).slice(0, WITNESSES_PER_METRIC);
    return draws.length ? [[`${id}/${metric.id}`, draws] as const] : [];
  });
  return { summary, counts, witnesses };
}
