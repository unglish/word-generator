import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { englishConfig, generateWord } from "../../../src/index.js";
import type { Grapheme } from "../../../src/types.js";
import type { LanguageConfig } from "../../../src/config/language.js";
import { buildGraphemeMaps } from "../../../src/elements/graphemes/index.js";
import { BaseSpelling, type BaseSpellingTrace, type SpellingCell, type SpellingEdit, type SpellingPhone } from "../../../src/core/base-spelling.js";
import { spellingBoundaryContexts } from "../../../src/core/spelling-context.js";
import { createSpellingCoveragePlanner } from "../../../src/core/spelling-coverage.js";
import { createBaseSpellingEvidenceVerifier } from "../../../src/core/spelling-evidence.js";

function glyph(phoneme: string, form: string): Grapheme {
  return { phoneme, form, frequency: 1, startWord: 1, midWord: 1, endWord: 1, reading: { kind: "single-phone" } };
}

function plannerFixture(graphemes: Grapheme[], choices: number[], parts: number[], limit: number) {
  const config: LanguageConfig = { ...englishConfig, graphemes, ...buildGraphemeMaps(graphemes), doubling: undefined,
    writtenFormConstraints: { policy: "preserve-phones", maxConsonantLetters: limit } };
  const phones: SpellingPhone[] = [];
  for (const [id, inventoryIndex] of choices.entries()) {
    const phoneme = englishConfig.phonemes.find(entry => entry.sound === graphemes[inventoryIndex].phoneme)!;
    const segment = phoneme.nucleus ? "nucleus" : "coda";
    const syllableIndex = parts[id];
    const segmentIndex = phones.filter(phone => phone.syllableIndex === syllableIndex && phone.segment === segment).length;
    phones.push({ id, part: "root", syllableIndex, segmentIndex, segment, soundAtSpelling: phoneme.sound, boundary: { phoneme } });
  }
  const base = new BaseSpelling(phones, true, true);
  const state = spellingBoundaryContexts(phones).map((context, id) => {
    const grapheme = graphemes[choices[id]];
    base.appendChoice(id, grapheme.form, grapheme.form, choices[id]);
    return { ...context, grapheme, form: grapheme.form };
  });
  const planner = createSpellingCoveragePlanner(config);
  const apply = (scope: "base-before-word-rules" | "base-after-word-rules") =>
    assert.equal(planner.apply(base, state, scope).status, "respell", "fixture must produce a real certificate");
  apply("base-before-word-rules");
  return { config, base, apply };
}

type Event = number | "interrupt" | "append";

function licensedUnit(edit: SpellingEdit) {
  const origin = edit.output[0]?.origin;
  return origin?.kind === "licensed" ? origin : undefined;
}

// Independent oracle: the writer commits each certificate in one uninterrupted,
// right-to-left block. Other edits can precede, separate, or follow whole blocks.
function completeBlocks(trace: BaseSpellingTrace, history: Event[]): boolean {
  const blocks: number[][] = [];
  let previousCertificate: number | undefined;
  for (const event of history) {
    const origin = typeof event === "number" ? licensedUnit(trace.edits[event]) : undefined;
    if (origin) {
      if (origin.certificateId !== previousCertificate) blocks.push([]);
      if (origin.certificateId !== blocks.length - 1) return false;
      blocks[blocks.length - 1].push(origin.unitId);
    }
    previousCertificate = origin?.certificateId;
  }
  const required = trace.certificates!.map(cert => cert.replacements.map(entry => entry.unitId).sort((a, b) => b - a));
  return isDeepStrictEqual(blocks, required);
}

// Keep final cells, surface, offsets and provenance consistent with the supplied
// history. Otherwise the verifier can reject a missing edit for a stale surface.
function materialize(trace: BaseSpellingTrace, history: Event[]): BaseSpellingTrace {
  const cells = trace.cells.slice();
  for (const edit of trace.edits.slice().reverse()) cells.splice(edit.start, edit.output.length, ...edit.input);
  const ids = new Map(cells.map(cell => [cell.id, cell.id]));
  const mappedId = (id: number) => ids.get(id) ?? -1 - id;
  let nextId = Math.max(...ids.values()) + 1;
  const edits: SpellingEdit[] = [];
  function emit(edit: SpellingEdit): void {
    cells.splice(edit.start, edit.input.length, ...edit.output);
    edits.push(edit);
  }
  for (const event of history) {
    if (event === "append" || event === "interrupt") {
      const start = cells.length;
      const id = edits.length;
      const partId = trace.phones.at(-1)!.syllableIndex;
      const mark: SpellingCell = { id: nextId++, text: "x", partId,
        origin: { kind: "rewrite", editId: id, sourceUnitIds: [], ownership: "unresolved" } };
      emit({ id, start, phase: "word", rule: "append", before: "", after: "x", input: [], output: [mark], partId });
      if (event === "interrupt") {
        emit({ id: edits.length, start, phase: "word", rule: "remove", before: "x", after: "", input: [mark], output: [], partId });
      }
      continue;
    }
    const source = trace.edits[event];
    const id = edits.length;
    const first = cells.findIndex(cell => cell.id === mappedId(source.input[0].id));
    // A repeated replacement tries to consume its already-used input.
    const start = first < 0 ? source.start : first;
    const input = source.input.map(cell => cells.find(live => live.id === mappedId(cell.id)) ?? cell);
    const output = source.output.map(cell => {
      assert.notEqual(cell.origin.kind, "selection");
      const fresh = nextId++;
      ids.set(cell.id, fresh);
      return { ...cell, id: fresh, origin: { ...cell.origin, editId: id } };
    });
    emit({ ...source, id, start, input, output });
  }
  const certificates = trace.certificates!.map(cert => ({ ...cert, inputCellIds: cert.inputCellIds.map(mappedId),
    replacements: cert.replacements.map(replacement => ({ ...replacement, inputCellIds: replacement.inputCellIds.map(mappedId) })) }));
  return { ...trace, edits, cells, surface: cells.map(cell => cell.text).join(""), certificates,
    unresolvedCells: cells.filter(cell => cell.origin.kind === "rewrite").length };
}

// Enumerate every subset of replacements. Also exercise single duplicates and
// swaps, including complete but wrong-order groups whose spelling still matches.
function* histories(trace: BaseSpellingTrace): Generator<Event[]> {
  const indices = trace.edits.map((_, i) => i);
  const licensed = indices.filter(i => licensedUnit(trace.edits[i]));
  for (let mask = 0; mask < 2 ** licensed.length; mask++) {
    const kept = indices.filter(i => !licensed.includes(i) || (mask & (1 << licensed.indexOf(i))) !== 0);
    yield kept;
    for (let gap = 0; gap <= kept.length; gap++) {
      yield [...kept.slice(0, gap), "interrupt", ...kept.slice(gap)];
    }
  }
  for (const i of licensed) {
    yield [...indices.slice(0, i), i, ...indices.slice(i)];
    if (licensed.includes(i + 1)) {
      yield [...indices.slice(0, i), i + 1, i, ...indices.slice(i + 2)];
    }
  }
  yield [...indices, "append"];
}

let checked = 0;
let accepted = 0;
let mismatches = 0;
function verdict(verify: ReturnType<typeof createBaseSpellingEvidenceVerifier>, candidate: BaseSpellingTrace): string {
  try {
    assert.deepEqual(verify(candidate), { version: 2, verifiedCertificates: candidate.certificates!.length });
    return "accept";
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith("Invalid spelling")) throw error;
    return error.message;
  }
}

function check(name: string, trace: BaseSpellingTrace, config: LanguageConfig, sizes: number[]): void {
  assert.deepEqual(trace.certificates?.map(cert => cert.replacements.length), sizes, `${name}: fixture coverage changed`);
  const verify = createBaseSpellingEvidenceVerifier(config);
  const original = trace.edits.map((_, i) => i);
  assert.deepEqual(verify(trace), { version: 2, verifiedCertificates: sizes.length }, `${name}: genuine writer trace`);
  assert.deepEqual(materialize(trace, original), trace, `${name}: reconstruction must reproduce genuine writer trace`);
  let witness = "";
  let valid = 0;
  let invalid = 0;
  for (const history of histories(trace)) {
    const expected = completeBlocks(trace, history);
    const candidate = materialize(trace, history);
    const actual = verdict(verify, candidate);
    checked++;
    if (expected) valid++;
    else invalid++;
    if ((actual === "accept") !== expected) {
      mismatches++;
      if (!witness) {
        const events = history.map(event => typeof event === "number" ? `${trace.edits[event].before}→${trace.edits[event].after}` : event);
        witness = `${name}: ${events.join(", ") || "(no edits)"} produced "${candidate.surface}", expected ${expected ? "accept" : "reject"}, observed ${actual}`;
      }
    }
  }
  assert.ok(valid > 0 && invalid > 0, `${name}: both verdicts must be exercised`);
  accepted += valid;
  if (witness) console.error(witness);
}

const real = generateWord({ seed: 156, morphology: false, trace: true }).trace!.baseSpelling!;
check("English seed 156", real, englishConfig, [2]);

// Keep the genuine spelling and cell IDs while removing just one piece of
// evidence. These histories differ from the missing/reordered edits above.
const badPhase = structuredClone(real);
badPhase.edits[0].phase = "syllable";
const badRule = structuredClone(real);
badRule.edits[0].rule = "wordRule";
const corruptions: Array<[string, BaseSpellingTrace]> = [["wrong writer phase", badPhase], ["wrong writer rule", badRule]];
assert.equal(real.edits[0].output.length, 2, "requires a two-cell licensed edit");
for (const offset of real.edits[0].output.keys()) {
  const mixed = structuredClone(real);
  const edit = mixed.edits[0];
  const cell = edit.output[offset];
  assert.ok(cell.origin.kind === "licensed" && mixed.cells.some(live => live.id === cell.id));
  const rewrite: SpellingCell = { ...cell,
    origin: { kind: "rewrite", editId: edit.id, sourceUnitIds: cell.origin.sourceUnitIds, ownership: "unresolved" } };
  edit.output[offset] = rewrite;
  mixed.cells = mixed.cells.map(live => live.id === cell.id ? rewrite : live);
  mixed.unresolvedCells = mixed.cells.filter(live => live.origin.kind === "rewrite").length;
  corruptions.push([`missing license on cell ${offset + 1}`, mixed]);
}
const wrongCertificate = structuredClone(real);
const secondCell = wrongCertificate.edits[0].output[1];
const finalCell = wrongCertificate.cells.find(cell => cell.id === secondCell.id);
assert.ok(secondCell.origin.kind === "licensed" && finalCell);
assert.deepEqual(finalCell, secondCell);
assert.equal(wrongCertificate.certificates!.length, 1);
assert.equal(secondCell.origin.certificateId, 0);
secondCell.origin = { ...secondCell.origin, certificateId: 1 };
finalCell.origin = secondCell.origin;
corruptions.push(["nonexistent certificate on cell 2", wrongCertificate]);

const verifyEnglish = createBaseSpellingEvidenceVerifier(englishConfig);
for (const [label, candidate] of corruptions) {
  checked++;
  if (verdict(verifyEnglish, candidate) === "accept") {
    mismatches++;
    console.error(`English seed 156: accepted ${label} at "${candidate.surface}"`);
  }
}

const ph = glyph("f", "ph");
const f = glyph("f", "f");
const a = glyph("æ", "a");
for (const count of [1, 2, 3]) {
  const fixture = plannerFixture([ph, f], Array(count).fill(0), Array(count).fill(0), count);
  check(`one certificate, ${count} replacement(s)`, fixture.base.snapshot(), fixture.config, [count]);
}

const same = plannerFixture([{ ...a, reading: undefined }, ph, a, f], [0, 1], [0, 0], 1);
const sameTrace = same.base.snapshot();
const sameCertificate = sameTrace.certificates![0];
const equalForms = sameCertificate.replacements.find(entry => entry.before === entry.after);
assert.ok(equalForms, "requires a change of inventory with identical spelling");
assert.notEqual(sameCertificate.contexts[equalForms.unitId].inventoryIndex, sameCertificate.choices[equalForms.unitId].inventoryIndex);
assert.equal(materialize(sameTrace, [0]).surface, sameCertificate.after, "a truncated trace already has the promised spelling");
check("same spelling, different inventory", sameTrace, same.config, [2]);

const two = plannerFixture([ph, a, glyph("r", "rh"), f, glyph("r", "r")], [0, 0, 1, 2, 1], [0, 0, 1, 1, 2], 2);
two.base.edit("word", two.base.length - 1, 1, "s", "wordRule", 2);
two.apply("base-after-word-rules");
check("two certificates across a word rule", two.base.snapshot(), two.config, [2, 1]);

console.log(`Spelling-certificate replay: ${checked} histories, ${accepted} expected accepts, ${checked - accepted} expected rejections, ${mismatches} mismatches.`);
if (mismatches) process.exitCode = 1;
