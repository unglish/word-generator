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

/** Units and cells are the same with or without tracing. Untraced, they are built only when read. */
export class BaseSpelling {
  private cells: SpellingCell[] = [];
  private units: SpellingUnit[] = [];
  private nextCellId = 0;
  private materialized: boolean;
  private pendingChoiceIds: number[] = [];
  private pendingSelected: string[] = [];
  private pendingAfterDoubling: string[] = [];
  private surfaceText = "";

  constructor(private readonly phones: SpellingPhone[], traced: boolean) {
    this.materialized = traced;
  }

  private pushChoice(choiceId: number, selected: string, afterDoubling: string): void {
    const id = this.units.length;
    const len = afterDoubling.length;
    const sourceCellIds = new Array<number>(len);
    for (let offset = 0; offset < len; offset++) {
      const cellId = this.nextCellId++;
      sourceCellIds[offset] = cellId;
      this.cells.push({
        id: cellId,
        text: afterDoubling[offset],
        origin: { kind: "selection", unitId: id, offset },
      });
    }
    this.units.push({
      id,
      choiceId,
      phoneIds: [choiceId],
      selected,
      afterDoubling,
      sourceCellIds,
    });
  }

  private ensureMaterialized(): void {
    if (this.materialized) return;
    this.materialized = true;
    const count = this.pendingChoiceIds.length;
    for (let i = 0; i < count; i++) {
      this.pushChoice(this.pendingChoiceIds[i], this.pendingSelected[i], this.pendingAfterDoubling[i]);
    }
    this.pendingChoiceIds.length = 0;
    this.pendingSelected.length = 0;
    this.pendingAfterDoubling.length = 0;
  }

  appendChoice(choiceId: number, selected: string, afterDoubling: string): void {
    if (!this.materialized) {
      this.pendingChoiceIds.push(choiceId);
      this.pendingSelected.push(selected);
      this.pendingAfterDoubling.push(afterDoubling);
      this.surfaceText += afterDoubling;
      return;
    }
    this.pushChoice(choiceId, selected, afterDoubling);
  }

  surface(): string {
    if (!this.materialized) return this.surfaceText;
    let out = "";
    for (let i = 0; i < this.cells.length; i++) out += this.cells[i].text;
    return out;
  }

  current(): { cells: readonly SpellingCell[]; units: readonly SpellingUnit[]; phones: readonly SpellingPhone[] } {
    this.ensureMaterialized();
    return { cells: this.cells, units: this.units, phones: this.phones };
  }

  snapshot(): BaseSpellingTrace {
    this.ensureMaterialized();
    return {
      version: 1,
      scope: "root-before-morphology",
      surface: this.surface(),
      phones: this.phones,
      units: this.units.slice(),
      cells: this.cells.slice(),
      edits: [],
      unresolvedCells: 0,
    };
  }
}
