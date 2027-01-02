import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { captureRun } from "../capture.js";
import { git } from "../git.js";
import type { Protocol } from "../model.js";
import { writePacket, type DrawPair, type Packet } from "./packet.js";
import { loadReference, ROOT } from "./reference.js";

const schedule = (id: string, wordsPerReplicate: number, development: number[], morphology: boolean): Protocol => ({
  schemaVersion: 1, id, wordsPerReplicate, reviewDrawsPerReplicate: 1,
  profiles: [{ id: "lexicon-default", options: { morphology }, seeds: { development, validation: [44, 45] } }],
});

/** Compares two generators whose configs are the values of these expressions. Both can use `english`. */
async function comparePackets(protocol: Protocol, configs: { before: string; after: string }) {
  const directory = await mkdtemp(join(tmpdir(), "unglish-uci-packet-"));
  // One file over this tree's own source, so that no test has to load a second copy of the generator.
  const source = (path: string) => JSON.stringify(join(ROOT, "src", path));
  async function capture(arm: keyof typeof configs): Promise<string> {
    const generatorRoot = join(directory, `${arm}-generator`), out = join(directory, arm);
    await mkdir(join(generatorRoot, "src"), { recursive: true });
    await writeFile(join(generatorRoot, "package.json"), JSON.stringify({ type: "module" }));
    await writeFile(join(generatorRoot, "src/index.ts"), `
import { englishConfig as english } from ${source("config/english.ts")};
import { createGenerator } from ${source("core/generate.ts")};
export { createSeededRng } from ${source("utils/random.ts")};
export const englishConfig = ${configs[arm]};
export const { generateWord } = createGenerator(englishConfig);
`);
    git(generatorRoot, "init", "-q");
    git(generatorRoot, "add", "src", "package.json");
    git(generatorRoot, "-c", "user.name=Quality Test", "-c", "user.email=quality@example.invalid", "-c", "commit.gpgsign=false",
      "commit", "--no-verify", "-qm", protocol.id);
    await captureRun({ root: ROOT, protocol, cohort: "development", generatorRoot, out, id: `fixture-${arm}` });
    return out;
  }
  try {
    const out = join(directory, "packet");
    await writePacket({ before: await capture("before"), after: await capture("after"), cohort: "development" }, out);
    const packet: Packet = JSON.parse(await readFile(join(out, "packet.json"), "utf8"));
    return { packet, markdown: await readFile(join(out, "packet.md"), "utf8") };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const pairKey = ({ profile, seed, drawIndex, random }: Pick<DrawPair, "profile" | "seed" | "drawIndex" | "random">) =>
  ({ profile, seed, drawIndex, random });

it("carries an aspiration-only change from public generator captures through both packet formats", async () => {
  const silent = "{ afterS: 0, wordInitial: 0, stressed: 0, postStressed: 0, otherwise: 0 }";
  const { packet, markdown } = await comparePackets(schedule("aspiration-fixture", 12, [69212153, 43], true), {
    before: "english", after: `{ ...english, pronunciation: { ...english.pronunciation, aspiration: ${silent} } }`,
  });
  const ipaChanges = packet.draws.filter(draw => draw.before.ipa !== draw.after.ipa);
  expect(pairKey(packet.draws[1])).toEqual({
    profile: "lexicon-default", seed: 69212153, drawIndex: 1, random: { scheme: "stage-streams/1", key: "3af246b906060881" },
  });
  expect(ipaChanges.length).toBeGreaterThan(0);
  expect(packet.summaries.pooled.changes).toMatchObject({
    draws: 24, any: ipaChanges.length, ipa: ipaChanges.length, spelling: 0, projectedPhones: 0, comparableProjections: 24,
  });
  expect(packet.changedDraws.map(change => packet.draws[change.rowIndex])).toEqual(ipaChanges);
  expect(packet.changedDraws.every(change => change.fields.join() === "ipa")).toBe(true);
  const first = ipaChanges[0];
  expect(packet.draws.map(draw => draw.before.surface)).toEqual(packet.draws.map(draw => draw.after.surface));
  expect(packet.movers.flatMap(({ higher, lower }) => [...higher, ...lower])).toEqual([]);
  expect(packet.generatedPairs.pairs.every(pair => pair.delta === 0)).toBe(true);
  expect(markdown).toContain(`/${first.before.ipa}/`);
  expect(markdown).toContain(`/${first.after.ipa}/`);
  expect(markdown).toContain(`| All | 24 | ${ipaChanges.length} | 0 | ${ipaChanges.length} | 0/24 |`);
  expect(markdown).toContain(`| IPA | Same winning attempt ${first.before.selectedAttempt} ·`);
  expect(markdown).toContain("events differ: aspirationDecision");
  expect(markdown).toContain("Higher pair percentile");
  expect(markdown).toContain("All pair counts match");
  expect([packet.captures.before.rootEngine, packet.captures.after.rootEngine]).toEqual(["joint-rime-onset", "joint-rime-onset"]);
});

/**
 * Roots of two syllables and five sounds. Where two stops of one level meet, the first drops out with this chance, which
 * leaves the root a sound short, so the search goes on to another root.
 */
const stopLanguage = (equalSonorityDrop: number) => `{
  id: "stops", name: "Stops",
  phonology: {
    phonemes: english.phonology.phonemes.filter(({ sound }) => ["t", "k", "æ"].includes(sound)),
    clusterLimits: { maxOnset: 1, maxCoda: 1 },
    sonority: {
      mannerOfArticulation: { stop: 1, highVowel: 9, lowVowel: 8, midVowel: 8 }, placeOfArticulation: {}, voicedBonus: 0, tenseBonus: 0,
      exempt: [], equalSonorityDrop: ${equalSonorityDrop}, risingCodaDrop: 0,
    },
  },
  root: {
    engine: "phonotactics", stress: "first",
    generationWeights: {
      onsetLength: { monosyllabic: [[1, 1]], followingNucleus: [[1, 1]], default: [[1, 1]] },
      codaLength: {
        monosyllabic: {}, monosyllabicDefault: [[0, 1]], polysyllabicNonzero: [[1, 1]], zeroWeightEndOfWord: 1, zeroWeightMidWord: 1,
      },
    },
  },
  rootLengths: { 5: { 2: 1 } },
  spelling: { writer: "direct", mapping: { t: "t", k: "k", æ: "a" } },
}`;

it("tells another winning attempt from another word, and explains what moved a word, in both packet formats", async () => {
  const { packet, markdown } = await comparePackets(schedule("attempt-fixture", 60, [80, 82], false), { before: stopLanguage(0), after: stopLanguage(50) });
  expect(packet.metric.rarePair.reference).toEqual({ numerator: 488, denominator: 45904, rate: 488 / 45904 });
  expect(markdown).toContain("## Guide metrics");
  expect(packet.examples).toHaveLength(8);
  for (const change of packet.changedDraws) expect(pairKey(packet.draws[change.rowIndex])).toEqual(pairKey(change));

  const winnerOnly = packet.changedDraws.find(({ fields }) => fields.join() === "selectedAttempt");
  if (!winnerOnly) throw new Error("The fixture needs a changed winner with identical output.");
  const { before, after } = packet.draws[winnerOnly.rowIndex];
  expect(before).toEqual({ ...after, selectedAttempt: before.selectedAttempt });
  expect(before.selectedAttempt).not.toBe(after.selectedAttempt);

  const { rows } = await loadReference();
  const movers = packet.movers.flatMap(({ higher, lower }) => [...higher, ...lower]);
  const folds = new Set<string>();
  for (const { traces, changedReferencePairs: [moved], contributions, ...mover } of movers) {
    const left = mover.before.surface, right = mover.after.surface;
    if (left.kind !== "scored" || right.kind !== "scored" || !moved.before || !moved.after) throw new Error("Expected scored words of one length.");
    expect([traces.before, traces.after].map(({ random, selection }) => [random, selection?.selectedAttempt]))
      .toEqual([mover.before, mover.after].map(({ selectedAttempt }) => [mover.random, selectedAttempt]));
    // The first two neighbours that differ, and how many reference words have them in the same place.
    const at = moved.position;
    const reaching = rows.filter(({ length }) => length >= at + 2);
    const count = (phones: string[]) => reaching.filter(row => row[at] === phones[at] && row[at + 1] === phones[at + 1]).length;
    const cells = [left, right].map(({ phones }) => ({ symbols: phones.slice(at, at + 2), count: count(phones), reaching: reaching.length }));
    expect([moved.before, moved.after]).toMatchObject(cells);
    expect([contributions.before, contributions.after].map(({ bigram }) => bigram[at].symbols)).toEqual(cells.map(({ symbols }) => symbols));
    const raw = (right.score.bigram.raw - left.score.bigram.raw).toFixed(6);
    const models = left.score.fold === right.score.fold ? "" : ` (different held-out models, folds ${left.score.fold} → ${right.score.fold})`;
    folds.add(models && "different");
    const [was, is] = cells.map(({ symbols, count: words }) => `\`${symbols.join(" ")}\` ${words}/${reaching.length}`);
    expect(markdown).toContain(`| ${raw}${models} | Position ${at + 1} · ${was} → ${is} | Different winning attempts`);
  }
  expect(folds).toEqual(new Set(["", "different"]));
});
