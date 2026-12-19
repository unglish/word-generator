/**
 * Replays a base spelling's ledger to check that its edits account for every
 * letter: each edit consumes the cells it names, its output cells are new and
 * descend from the units it consumed, and the replay ends at the recorded
 * cells and surface. Writers record version 1 ledgers.
 */
import type { BaseSpellingTrace, SpellingCell } from "./base-spelling.js";

/** Throws when the ledger does not replay to its own cells and surface. */
export function verifyBaseSpellingEvidence(trace: BaseSpellingTrace): void {
  const require = (condition: unknown, message: string): void => {
    if (!condition) throw new Error(`Invalid spelling evidence: ${message}`);
  };
  const equal = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  require(trace.version === 1, "unsupported ledger version");
  require(trace.capabilities === undefined && trace.certificates === undefined, "v1 cannot declare v2 capabilities");
  require(trace.phones.length === trace.units.length, "phone/unit cardinality");
  const knownIds = new Set<number>();
  const cells: SpellingCell[] = [];
  for (const [i, unit] of trace.units.entries()) {
    require(unit.id === i && unit.choiceId === i && equal(unit.phoneIds, [i]), "unit/phone identity");
    require(unit.sourceCellIds.length === unit.afterDoubling.length, "source-cell length");
    require(trace.phones[i]?.id === i, "phone identity");
    unit.sourceCellIds.forEach((id, offset) => {
      require(!knownIds.has(id), "reused source ID");
      knownIds.add(id);
      cells.push({ id, text: unit.afterDoubling[offset], origin: { kind: "selection", unitId: i, offset } });
    });
  }
  for (const [i, edit] of trace.edits.entries()) {
    require(edit.id === i && Number.isInteger(edit.start) && edit.start >= 0, "edit identity/range");
    require(equal(cells.slice(edit.start, edit.start + edit.input.length), edit.input), "edit input cells");
    require(edit.before === edit.input.map(cell => cell.text).join("") &&
      edit.after === edit.output.map(cell => cell.text).join(""), "edit text");
    const sources = [...new Set(edit.input.flatMap(cell =>
      cell.origin.kind === "rewrite" ? cell.origin.sourceUnitIds : [cell.origin.unitId]))];
    for (const cell of edit.output) {
      require(!knownIds.has(cell.id) && cell.text.length === 1, "output cell identity/length");
      knownIds.add(cell.id);
      require(cell.origin.kind === "rewrite" && cell.origin.editId === edit.id && equal(cell.origin.sourceUnitIds, sources) &&
        cell.origin.ownership === "unresolved" && cell.origin.spellingUnitId === undefined, "rewrite ancestry is not ownership");
      require(cell.partId === undefined, "v1 part identity unavailable");
    }
    cells.splice(edit.start, edit.input.length, ...edit.output);
  }
  require(equal(cells, trace.cells) && cells.map(cell => cell.text).join("") === trace.surface, "final cells/surface");
  require(trace.unresolvedCells === cells.filter(cell => cell.origin.kind === "rewrite").length, "unresolved count");
}
