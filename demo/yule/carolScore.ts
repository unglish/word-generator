// Writes carol phrases from a compact melody notation with chord names, and
// harmonizes each melody note into the treble and bass parts.
//
// A melody is a list of tokens: "[F]" sets the chord for the notes after it,
// "C5:1.5" is a note with its length in beats (a length carries on to later
// notes until another is given), and "|" marks a bar line for the reader.
import type { CarolNote, CarolPhraseSpec, CarolSection } from "./carols.ts";

const LETTER_PC: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const QUALITY_INTERVALS: Readonly<Record<string, readonly number[]>> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  dim: [0, 3, 6],
};

export interface ScoreKey {
  readonly tonic: number;
  readonly mode: "major" | "minor";
}

export interface ScoreLine {
  readonly melody: string;
  readonly section: CarolSection;
  /** Beats of the first notes sung before the line's first bar line. */
  readonly pickup?: number;
  /** Bar lengths of the bars that start in this line, if not the carol's own. */
  readonly bars?: readonly number[];
  readonly refrain?: boolean;
  /** Names the line, so a later line can sing the same words. */
  readonly label?: string;
  /** Sings the words of the line with this label again. */
  readonly sameWordsAs?: string;
}

/** A section sung again with the words it had the first time. */
export interface RepeatedSection {
  readonly again: readonly ScoreLine[];
}

export type FormPart = readonly ScoreLine[] | RepeatedSection;

export interface ScoreOptions {
  readonly key: ScoreKey;
  readonly beatsPerBar: 3 | 4;
  /** Beats taken from the end of a line's last note for a breath, at most. */
  readonly breath: number;
}

interface Chord {
  readonly root: number;
  readonly pcs: readonly number[];
}

interface MelodyNote {
  readonly midi: number;
  readonly beats: number;
  readonly chord: Chord;
}

const pc = (midi: number) => ((midi % 12) + 12) % 12;
const intervalClass = (a: number, b: number) => pc(b - a);
const isClash = (a: number, b: number) => {
  const ic = intervalClass(a, b);
  return ic === 1 || ic === 11;
};

function parsePitch(token: string): number {
  const match = /^([A-G])(#|b)?(-?\d)$/.exec(token);
  if (!match) throw new Error(`Unreadable pitch "${token}"`);
  const [, letter, accidental, octave] = match;
  const shift = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  return (Number(octave) + 1) * 12 + LETTER_PC[letter] + shift;
}

function parseChord(name: string): Chord {
  const match = /^([A-G])(#|b)?(m7|maj7|m|7|dim)?$/.exec(name);
  if (!match) throw new Error(`Unreadable chord "${name}"`);
  const [, letter, accidental, quality = ""] = match;
  const root = pc(LETTER_PC[letter] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0));
  return { root, pcs: QUALITY_INTERVALS[quality].map((step) => pc(root + step)) };
}

export function parseMelody(melody: string): MelodyNote[] {
  const notes: MelodyNote[] = [];
  let chord: Chord | undefined;
  let beats = 1;
  for (const token of melody.trim().split(/\s+/)) {
    if (token === "|") continue;
    const chordMatch = /^\[(.+)\](.*)$/.exec(token);
    let rest = token;
    if (chordMatch) {
      chord = parseChord(chordMatch[1]);
      rest = chordMatch[2];
      if (!rest) continue;
    }
    const [pitch, length] = rest.split(":");
    if (length !== undefined) beats = Number(length);
    if (!(beats > 0)) throw new Error(`Bad length in "${token}"`);
    if (!chord) throw new Error(`Melody "${melody}" needs a chord before its first note`);
    notes.push({ midi: parsePitch(pitch), beats, chord });
  }
  return notes;
}

function scalePcs(key: ScoreKey): Set<number> {
  const steps = key.mode === "major" ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10, 11];
  return new Set(steps.map((step) => pc(key.tonic + step)));
}

// Cost of an interval between the lead and the treble above it.
const UPPER_INTERVAL_COST: Readonly<Record<number, number>> = {
  0: 4,
  2: 5,
  3: 0,
  4: 0,
  5: 1.5,
  6: 5,
  7: 2,
  8: 1,
  9: 1,
  10: 6,
};

const BASS_LOW = 52;
const BASS_HIGH = 67;
const UPPER_HIGH = 81;

interface Voicing {
  readonly upper: number;
  readonly bass: number;
}

function bassRoleCost(chord: Chord, bass: number): number {
  const step = intervalClass(chord.root, bass);
  if (step === 0) return 0;
  if (!chord.pcs.includes(pc(bass))) return 6;
  if (step === 7) return 1.5;
  if (step === 3 || step === 4) return 2.5;
  return 4;
}

function fits(lead: number, upper: number, bass: number): boolean {
  if (bass - 12 > lead || lead > upper) return false;
  if (isClash(lead, upper) || isClash(bass, lead) || isClash(bass, upper)) return false;
  return intervalClass(bass, lead) !== 6 && intervalClass(bass, upper) !== 6;
}

function noteCandidates(note: MelodyNote, scale: Set<number>): { voicing: Voicing; cost: number }[] {
  const lead = note.midi;
  const leadInChord = note.chord.pcs.includes(pc(lead));
  for (const bassPool of ["chord", "scale"] as const) {
    const found: { voicing: Voicing; cost: number }[] = [];
    for (let bass = BASS_LOW; bass <= BASS_HIGH; bass += 1) {
      const bassInChord = note.chord.pcs.includes(pc(bass));
      if (bassPool === "chord" ? !bassInChord : !scale.has(pc(bass))) continue;
      for (let upper = lead; upper <= lead + 10; upper += 1) {
        const intervalCost = UPPER_INTERVAL_COST[upper - lead];
        if (intervalCost === undefined || !fits(lead, upper, bass)) continue;
        const upperInChord = note.chord.pcs.includes(pc(upper));
        if (!upperInChord && !scale.has(pc(upper))) continue;
        let cost = intervalCost + bassRoleCost(note.chord, bass) + Math.abs(bass - 59) * 0.05;
        if (!upperInChord) cost += leadInChord ? 2.5 : 0.5;
        if (upper > UPPER_HIGH) cost += 3 * (upper - UPPER_HIGH);
        found.push({ voicing: { upper, bass }, cost });
      }
    }
    if (found.length) return found;
  }
  throw new Error(`No harmony for melody note ${lead}`);
}

function moveCost(from: Voicing, to: Voicing, sameChord: boolean): number {
  const bassMove = to.bass === from.bass && sameChord ? -1 : Math.abs(to.bass - from.bass) * 0.08;
  return Math.abs(to.upper - from.upper) * 0.35 + bassMove;
}

// Chooses the voicing of every note in a line together, so the treble and
// bass move as little as the harmony allows.
function harmonize(notes: readonly MelodyNote[], key: ScoreKey) {
  const scale = scalePcs(key);
  const steps = notes.map((note) => noteCandidates(note, scale));
  let totals = steps[0].map((candidate) => candidate.cost);
  const back: number[][] = [];
  for (let i = 1; i < steps.length; i += 1) {
    const sameChord = notes[i - 1].chord === notes[i].chord;
    const from = steps[i - 1];
    const choice: number[] = [];
    totals = steps[i].map((candidate) => {
      let best = Infinity;
      let bestIndex = 0;
      from.forEach((previous, j) => {
        const total = totals[j] + moveCost(previous.voicing, candidate.voicing, sameChord);
        if (total < best) {
          best = total;
          bestIndex = j;
        }
      });
      choice.push(bestIndex);
      return best + candidate.cost;
    });
    back.push(choice);
  }
  let index = totals.indexOf(Math.min(...totals));
  const chosen: Voicing[] = [];
  for (let i = steps.length - 1; i >= 0; i -= 1) {
    chosen[i] = steps[i][index].voicing;
    if (i > 0) index = back[i - 1][index];
  }
  return {
    upper: chosen.map((voicing, i) => [voicing.upper, notes[i].beats] as const),
    bass: chosen.map((voicing, i) => [voicing.bass, notes[i].beats] as const),
  };
}

function isRepeat(part: FormPart): part is RepeatedSection {
  return !Array.isArray(part);
}

const sumBeats = (notes: readonly { readonly beats: number }[]) =>
  notes.reduce((sum, note) => sum + note.beats, 0);

/**
 * Lays a carol's sections out in the order they are sung. A rest after each
 * line fills its last bar, less the next line's pickup, and every line gives
 * up to `breath` beats of its last note so the singers can breathe.
 */
export function buildPhrases(form: readonly FormPart[], options: ScoreOptions): CarolPhraseSpec[] {
  interface Pending {
    readonly line: ScoreLine;
    readonly notes: MelodyNote[];
    readonly repeatsLine?: number;
  }
  const pending: Pending[] = [];
  const firstLineOfSection = new Map<readonly ScoreLine[], number>();
  for (const part of form) {
    const lines = isRepeat(part) ? part.again : part;
    const sectionStart = pending.length;
    const firstTime = isRepeat(part) ? firstLineOfSection.get(lines) : undefined;
    if (isRepeat(part) && firstTime === undefined) {
      throw new Error("A section is sung again before it is sung once");
    }
    if (!isRepeat(part) && !firstLineOfSection.has(lines)) firstLineOfSection.set(lines, sectionStart);
    const labels = new Map<string, number>();
    lines.forEach((line, i) => {
      if (line.label) labels.set(line.label, sectionStart + i);
      let repeatsLine = firstTime === undefined ? undefined : firstTime + i;
      if (repeatsLine === undefined && line.sameWordsAs !== undefined) {
        repeatsLine = labels.get(line.sameWordsAs) ?? findLabel(pending, line.sameWordsAs);
      }
      // Always point at the line that first had these words.
      while (repeatsLine !== undefined && pending[repeatsLine].repeatsLine !== undefined) {
        repeatsLine = pending[repeatsLine].repeatsLine;
      }
      pending.push({ line, notes: parseMelody(line.melody), ...(repeatsLine === undefined ? {} : { repeatsLine }) });
    });
  }

  return pending.map(({ line, notes, repeatsLine }, i) => {
    const pickup = line.pickup ?? 0;
    const nextPickup = pending[i + 1]?.line.pickup ?? 0;
    const sung = sumBeats(notes);
    const held = sung - pickup + nextPickup;
    const bars = line.bars ?? [options.beatsPerBar];
    const barTotal = line.bars
      ? sumBeats(line.bars.map((beats) => ({ beats })))
      : Math.ceil(held / options.beatsPerBar - 1e-9) * options.beatsPerBar;
    let rest = barTotal - held;
    if (rest < -1e-9) throw new Error(`Line "${line.melody}" is longer than its bars`);
    const voiced = notes.slice();
    const last = voiced[voiced.length - 1];
    // A short last note runs on into the next line; a longer one gives up a breath.
    const breath = last.beats >= 1 ? Math.min(options.breath, last.beats / 2) : 0;
    if (rest < breath) {
      voiced[voiced.length - 1] = { ...last, beats: last.beats - (breath - rest) };
      rest = breath;
    }
    const { upper, bass } = harmonize(voiced, options.key);
    const phrase: CarolPhraseSpec = {
      notes: voiced.map((note) => [note.midi, note.beats] as const),
      upper,
      bass,
      restAfterBeats: Number(rest.toFixed(6)),
      section: line.section,
      ...(pickup ? { pickupBeats: pickup } : {}),
      ...(line.bars ? { bars } : {}),
      ...(line.refrain ? { refrain: true } : {}),
      ...(repeatsLine === undefined ? {} : { repeatsLine }),
    };
    return phrase;
  });

  function findLabel(lines: readonly Pending[], label: string): number {
    const index = lines.findIndex((entry) => entry.line.label === label);
    if (index < 0) throw new Error(`No line is labelled "${label}"`);
    return index;
  }
}

/** The syllables of each line in the first verse, as hymnals print a meter. */
export function hymnMeter(lines: readonly ScoreLine[]): string {
  return lines.map((line) => parseMelody(line.melody).length).join(".");
}
