/** Exact base-word edit provenance. Offsets are JavaScript UTF-16 string offsets. */
export interface SpellingPhone {
  id: number;
  part: "root";
  syllableIndex: number;
  segment: "onset" | "nucleus" | "coda";
  segmentIndex: number;
  soundAtSpelling: string;
}

export interface SpellingUnit {
  id: number;
  choiceId: number;
  phoneIds: number[];
  selected: string;
  afterDoubling: string;
  sourceCellIds: number[];
}

export type SpellingCellOrigin =
  | { kind: "selection"; unitId: number; offset: number }
  | { kind: "rewrite"; editId: number; sourceUnitIds: number[]; ownership: "unresolved" };

export interface SpellingCell {
  id: number;
  text: string;
  origin: SpellingCellOrigin;
}

/** Writer stage that made an edit; every edit is labelled by its call site. */
export type SpellingPhase = "selection" | "syllable" | "word" | "gap";

export interface SpellingEdit {
  phase: SpellingPhase;
  id: number;
  rule: string;
  start: number;
  input: SpellingCell[];
  output: SpellingCell[];
  before: string;
  after: string;
}

export interface BaseSpellingTrace {
  version: 1;
  scope: "root-before-morphology";
  surface: string;
  phones: SpellingPhone[];
  units: SpellingUnit[];
  cells: SpellingCell[];
  edits: SpellingEdit[];
  unresolvedCells: number;
}

/** Live units/cells exist independently of tracing; only discarded edit history is optional. */
export class BaseSpelling {
  private cells: SpellingCell[] = [];
  private units: SpellingUnit[] = [];
  private nextCellId = 0;
  private nextEditId = 0;
  private readonly edits?: SpellingEdit[];

  constructor(private readonly phones: SpellingPhone[], retainHistory: boolean) {
    if (retainHistory) this.edits = [];
  }

  appendChoice(choiceId: number, selected: string, afterDoubling: string): void {
    const id = this.units.length;
    const cells = afterDoubling.split("").map(
      (text, offset): SpellingCell => ({
        id: this.nextCellId++,
        text,
        origin: { kind: "selection", unitId: id, offset },
      }),
    );
    this.units.push({
      id,
      choiceId,
      phoneIds: [choiceId],
      selected,
      afterDoubling,
      sourceCellIds: cells.map((cell) => cell.id),
    });
    this.cells.push(...cells);
  }

  get length(): number {
    return this.cells.length;
  }

  edit(phase: SpellingPhase, start: number, deleteCount: number, insert: string, rule: string): void {
    if (
      !Number.isInteger(start) || !Number.isInteger(deleteCount)
      || start < 0 || deleteCount < 0 || start + deleteCount > this.cells.length
    ) {
      throw new Error(`Invalid base-spelling edit range: ${rule}`);
    }
    const input = this.cells.slice(start, start + deleteCount);
    const before = input.map((cell) => cell.text).join("");
    if (before === insert) return;
    const id = this.nextEditId++;
    const sourceUnitIds = [
      ...new Set(input.flatMap((cell) =>
        cell.origin.kind === "selection" ? [cell.origin.unitId] : cell.origin.sourceUnitIds)),
    ];
    const output = insert.split("").map(
      (text): SpellingCell => ({
        id: this.nextCellId++,
        text,
        origin: { kind: "rewrite", editId: id, sourceUnitIds, ownership: "unresolved" },
      }),
    );
    this.cells.splice(start, deleteCount, ...output);
    this.edits?.push({ id, phase, rule, start, input, output, before, after: insert });
  }

  surface(): string {
    return this.cells.map((cell) => cell.text).join("");
  }

  assertSurface(surface: string): void {
    if (this.surface() !== surface) throw new Error("Unrecorded base-spelling edit.");
  }

  current(): { cells: readonly SpellingCell[]; units: readonly SpellingUnit[]; phones: readonly SpellingPhone[] } {
    return { cells: this.cells, units: this.units, phones: this.phones };
  }

  snapshot(): BaseSpellingTrace {
    return {
      version: 1,
      scope: "root-before-morphology",
      surface: this.surface(),
      phones: this.phones,
      units: this.units.slice(),
      cells: this.cells.slice(),
      edits: this.edits?.slice() ?? [],
      unresolvedCells: this.cells.filter((cell) => cell.origin.kind === "rewrite").length,
    };
  }
}
