import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { captureRun } from "../capture.js";
import { git } from "../git.js";
import type { Protocol } from "../model.js";
import { writePacket, type DrawEvidence, type Packet } from "./packet.js";
import { loadReference, ROOT } from "./reference.js";
import { renderPacket } from "./report.js";

// Hand-picked draws use the default `joint-rime-onset` engine.
// Optional `baseSetup` lets a fixture pin a compact valid config derived from `original`.
async function captureFixture(protocol: Protocol, configOverrides: string, baseSetup = "") {
  const directory = await mkdtemp(join(tmpdir(), "unglish-uci-packet-"));
  const baseline = join(directory, "baseline"), generator = join(directory, "generator");
  const before = join(directory, "before"), after = join(directory, "after"), out = join(directory, "packet");
  const protocolPath = join(directory, "protocol.json");
  // One file over this tree's own source, so that no test has to load a second copy of the generator.
  const source = (path: string) => JSON.stringify(join(ROOT, "src", path));
  async function writeGenerator(checkout: string, overrides: string): Promise<void> {
    await mkdir(join(checkout, "src"), { recursive: true });
    await writeFile(join(checkout, "package.json"), JSON.stringify({ type: "module" }));
    await writeFile(join(checkout, "src/index.ts"), `
import { englishConfig as original } from ${source("config/english.ts")};
import { createGenerator } from ${source("core/generate.ts")};
export { createGenerator };
export { createSeededRng } from ${source("utils/random.ts")};
const settings = ${baseSetup || "original"};
const baseConfig = { ...settings, root: { ...settings.root, engine: "joint-rime-onset" } };
export const englishConfig = { ...baseConfig, ${overrides} };
export const { generateWord } = createGenerator(englishConfig);
`);
    git(checkout, "init", "-q");
    git(checkout, "add", "src", "package.json");
    git(checkout, "-c", "user.name=Quality Test", "-c", "user.email=quality@example.invalid", "-c", "commit.gpgsign=false",
      "commit", "--no-verify", "-qm", protocol.id);
  }
  try {
    await writeFile(protocolPath, JSON.stringify(protocol));
    await writeGenerator(baseline, "");
    await writeGenerator(generator, configOverrides);
    await captureRun({ root: ROOT, protocol, cohort: "development", generatorRoot: baseline, out: before, id: "fixture-before", rootEngine: "joint-rime-onset" });
    await captureRun({ root: ROOT, protocol, cohort: "development", generatorRoot: generator, out: after, id: "fixture-after" });
    await writePacket({ before, after, protocolPath, engineLabels: { before: "joint-rime-onset" } }, out);
    const packet: Packet = JSON.parse(await readFile(join(out, "packet.json"), "utf8"));
    const markdown = await readFile(join(out, "packet.md"), "utf8");
    return { packet, markdown };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

it("carries an aspiration-only change from public generator captures through both packet formats", async () => {
  const protocol: Protocol = {
    schemaVersion: 1, id: "aspiration-fixture", wordsPerReplicate: 12, reviewDrawsPerReplicate: 1,
    profiles: [{ id: "lexicon-default", options: { morphology: true },
      seeds: { development: [69212153, 43], validation: [44, 45] } }],
  };
  const { packet, markdown } = await captureFixture(protocol, `
    pronunciation: { ...original.pronunciation, aspiration: { ...original.pronunciation.aspiration, fallbackProbability: 0,
      rules: original.pronunciation.aspiration.rules.map(rule => ({ ...rule, probability: 0 })) } }`);
  const ipaChanges = packet.draws.filter(draw => draw.before.ipa !== draw.after.ipa);
  expect(pairKey(packet.draws[1])).toEqual({
    profile: "lexicon-default", seed: 69212153, drawIndex: 1, random: { scheme: "stage-streams/1", key: "3af246b906060881" },
  });
  expect(ipaChanges.length).toBeGreaterThan(0);
  expect(packet.summaries.pooled.outputChanges.overall).toMatchObject({
    draws: 24, any: ipaChanges.length, ipa: ipaChanges.length, spelling: 0, projectedPhones: 0, comparableProjections: 24,
  });
  expect(packet.changedDraws.map(change => packet.draws[change.rowIndex])).toEqual(ipaChanges);
  expect(packet.changedDraws.every(change => change.fields.join() === "ipa")).toBe(true);
  const first = ipaChanges[0];
  expect(packet.changedDraws[0].trace.attemptComparison).toEqual({
    scope: "same-attempt", before: first.before.selectedAttempt, after: first.after.selectedAttempt,
  });
  expect(packet.draws.map(draw => draw.before.surface)).toEqual(packet.draws.map(draw => draw.after.surface));
  expect(packet.movers.flatMap(bucket => [...bucket.positive, ...bucket.negative])).toEqual([]);
  expect(packet.generatedPairs.pairs.every(pair => pair.delta === 0)).toBe(true);
  expect(markdown).toContain(`/${first.before.ipa}/`);
  expect(markdown).toContain(`/${first.after.ipa}/`);
  expect(markdown).toContain(`| All | 24 | ${ipaChanges.length} | 0 | ${ipaChanges.length} | 0/24 |`);
  expect(markdown).toContain(`| IPA | Same winning attempt ${first.before.selectedAttempt} ·`);
  expect(markdown).toContain("aspiration events differ");
  expect(markdown).toContain("Higher pair percentile");
  expect(markdown).toContain("All pair counts match");
  expect(packet.captures.before.rootEngine).toEqual({ status: "declared", label: "joint-rime-onset" });
  expect(packet.captures.after.rootEngine).toEqual({ status: "unverified" });
});

type PairKey = Pick<DrawEvidence, "profile" | "seed" | "drawIndex" | "random">;
function pairKey({ profile, seed, drawIndex, random }: PairKey): PairKey {
  return { profile, seed, drawIndex, random };
}

it("distinguishes different winning attempts and explains scored movers through both packet formats", async () => {
  // Removing root repairs alters winning attempts while stream keys stay fixed.
  const seeds = [80, 152, 19];
  const protocol: Protocol = {
    schemaVersion: 1, id: "acceptance-fixture", wordsPerReplicate: 1, reviewDrawsPerReplicate: 1,
    profiles: [{ id: "lexicon-default", options: { morphology: false, syllableCount: 2 },
      seeds: { development: seeds, validation: [44, 45] } }],
  };
  const compactBase = `(() => {
    const keep = new Set(["b", "t", "s", "k", "n", "æ", "ɪ", "ə", "ɑ", "u"]);
    const consonants = ["b", "t", "s", "k", "n"];
    const filterMap = (map: Map<string, any[]>) => new Map([...map].filter(([k]) => keep.has(k)).map(([k, v]) => [k, v.filter(p => keep.has(p.sound))]));
    const { rootInitial: _ri, ...onsetLength } = original.root.generationWeights.onsetLength;
    const { rootFinal: _rf, ...codaLength } = original.root.generationWeights.codaLength;
    const banned = consonants.flatMap(a => consonants.filter(b => b !== a).map(b => [a, b] as [string, string]));
    return {
      ...original,
      morphology: undefined,
      phonology: {
        ...original.phonology,
        phonemes: original.phonology.phonemes.filter(p => keep.has(p.sound)),
        phonemeMaps: {
          onset: filterMap(original.phonology.phonemeMaps.onset),
          nucleus: filterMap(original.phonology.phonemeMaps.nucleus),
          coda: filterMap(original.phonology.phonemeMaps.coda),
        },
        clusterConstraint: { banned, repair: "drop-coda" as const },
        medialOnsetDrops: undefined,
        bannedWordFinalCodas: undefined,
        codaConstraints: { allowedFinal: ["t", "s", "k", "n"] },
        checkedVowels: ["ɪ", "æ"],
      },
      root: {
        ...original.root,
        generationWeights: { ...original.root.generationWeights, onsetLength, codaLength },
        // Keep the English planning probability for these draws. The reduced inventory has no /h/ bridge.
        hiatusPolicy: { planGuardProbability: 98, postVowelGlideMultiplier: 1, fallbackBridgeOnsets: [] },
        rootRepetition: undefined,
        unstressedRootNuclei: undefined,
        medialCodaDrops: undefined,
        medialOnsetAlternations: undefined,
      },
      targets: {
        ...original.targets,
        phonemeLengthWeights: [[3, 1]] as [number, number][],
        phonemeToSyllableWeights: { 3: [[2, 1]] as [number, number][] },
      },
      spelling: {
        ...original.spelling,
        writtenFormConstraints: { ...original.spelling.writtenFormConstraints, hardLetters: undefined, letterContexts: undefined, oneLetterWords: undefined, wordStartOnly: undefined, initialSpellings: undefined },
      },
      pronunciation: { ...original.pronunciation, rootRepetition: undefined, stressedRootOpening: undefined, aspiration: { enabled: false, targets: [{ segment: "onset" as const }], rules: [{ id: "off", when: {}, probability: 0 }], fallbackProbability: 0 } },
    };
  })()`;
  const { packet, markdown } = await captureFixture(protocol, "root: { ...baseConfig.root, rootRepairs: [] }", compactBase);
  const keys = ["c8eaf05eb61d786e", "7c091611249d6704", "0efcc10353aef26a"].map((key, i) => ({
    profile: "lexicon-default", seed: seeds[i], drawIndex: 0, random: { scheme: "stage-streams/1", key },
  }));
  expect(packet.schemaVersion).toBe(3);
  expect(packet.guide.bySeed.map(seed => seed.seed)).toEqual(seeds);
  expect(packet.guide.pooled.before.draws).toBe(seeds.length);
  expect(packet.metric.guide.rarePair.reference).toEqual({ numerator: 488, denominator: 45904, rate: 488 / 45904 });
  expect(markdown).toContain("## Guide metrics");
  for (const draw of packet.draws) {
    for (const side of [draw.before, draw.after]) {
      if (side.surface.kind !== "scored") throw new Error("Fixture draws should project.");
      expect(markdown).toContain(`T ${side.surface.guide.trigram.raw.toFixed(3)} / `);
    }
  }
  expect(packet.draws.map(pairKey)).toEqual(keys);
  expect(packet.examples.map(pairKey)).toEqual(keys);
  expect(packet.changedDraws.map(pairKey)).toEqual(keys);
  for (const change of packet.changedDraws) expect(pairKey(packet.draws[change.rowIndex])).toEqual(pairKey(change));

  const winnerOnly = packet.changedDraws.find(change => change.fields.join() === "selectedAttempt");
  if (!winnerOnly) throw new Error("Fixture needs a changed winner with identical output.");
  const draw = packet.draws[winnerOnly.rowIndex];
  expect(draw.before.selectedAttempt).not.toBe(draw.after.selectedAttempt);
  expect(draw.before).toEqual({ ...draw.after, selectedAttempt: draw.before.selectedAttempt });
  expect(winnerOnly.trace.attemptComparison).toEqual({
    scope: "different-winners", before: draw.before.selectedAttempt, after: draw.after.selectedAttempt,
  });
  expect(winnerOnly.trace.firstStageDifference?.kind).toBe("phone");
  const label = `Different winning attempts (before ${draw.before.selectedAttempt}, after ${draw.after.selectedAttempt})`;
  expect(markdown).toContain(`| winning attempt | ${label} ·`);

  const { rows } = await loadReference();
  const reaching = rows.filter(row => row.length >= 2);
  const movers = packet.movers.flatMap(bucket => [...bucket.positive, ...bucket.negative]);
  expect(movers.map(pairKey)).toEqual(expect.arrayContaining(keys.filter(key => key.seed !== winnerOnly.seed)));
  expect(movers).toHaveLength(2);
  const modelComparisons = new Set<boolean>();
  const positionalCount = (phones: string[]) => reaching.filter(row => row[0] === phones[0] && row[1] === phones[1]).length;
  const pair = (phones: string[], count: number) => `\`${phones.slice(0, 2).join(" ")}\` ${count}/${reaching.length}`;
  for (const mover of movers) {
    const left = mover.before.surface, right = mover.after.surface;
    if (left.kind !== "scored" || right.kind !== "scored") throw new Error("Expected a scored mover.");
    expect(mover.traces.before.selection?.selectedAttempt).toBe(mover.before.selectedAttempt);
    expect(mover.traces.after.selection?.selectedAttempt).toBe(mover.after.selectedAttempt);
    expect(mover.traces.before.random).toEqual(mover.random);
    expect(mover.traces.after.random).toEqual(mover.random);
    expect(mover.changes.attemptComparison.scope).toBe("different-winners");
    const before = positionalCount(left.phones), after = positionalCount(right.phones);
    expect(mover.changedReferencePairs[0]).toMatchObject({ position: 0,
      before: { symbols: left.phones.slice(0, 2), count: before, reaching: reaching.length },
      after: { symbols: right.phones.slice(0, 2), count: after, reaching: reaching.length } });
    expect(mover.contributions.before.bigram[0].symbols).toEqual(left.phones.slice(0, 2));
    expect(mover.contributions.after.bigram[0].symbols).toEqual(right.phones.slice(0, 2));
    const raw = (right.score.bigram.raw - left.score.bigram.raw).toFixed(6);
    const crossFold = left.score.fold !== right.score.fold;
    const rawCell = crossFold ? `${raw} (different held-out models, folds ${left.score.fold} → ${right.score.fold})` : raw;
    modelComparisons.add(crossFold);
    expect(markdown).toContain(`| ${rawCell} | Position 1 · ${pair(left.phones, before)} → ${pair(right.phones, after)} | Different winning attempts`);
  }
  expect(modelComparisons).toEqual(new Set([false, true]));

  // Packets written before attempt comparisons existed render identically.
  const withoutAttempts = JSON.parse(JSON.stringify(packet, (key, value: unknown) => key === "attemptComparison" ? undefined : value));
  expect(renderPacket(withoutAttempts)).toBe(markdown);
});
