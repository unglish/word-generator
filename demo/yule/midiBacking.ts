export type BackingFeel = "oompah" | "waltz" | "sleigh" | "carillon" | "hymn";

export interface BackingVampSpec {
  readonly bpm: number;
  readonly beatsPerBar: 3 | 4;
  readonly vampChords: readonly (readonly number[])[];
  readonly feel: BackingFeel;
}

export interface BackingCarolStep {
  readonly startSec: number;
  readonly durationSec: number;
  readonly leadMidi: number;
  readonly upperMidi: number;
  readonly bassMidi: number;
  readonly refrain?: boolean;
}

export type MidiInstrument = "organ" | "celesta" | "bass" | "sleigh" | "metronome";

export interface MidiEvent {
  readonly timeSec: number;
  readonly durationSec: number;
  readonly instrument: MidiInstrument;
  readonly midi: number;
  readonly velocity: number;
}

export interface CountInSchedule {
  readonly countInStartAt: number;
  readonly carolStartAt: number;
  readonly countInBeats: 3 | 4;
  readonly beatSec: number;
}

/** A bar of the carol, for a carol whose bars are not all the same length. */
export interface BackingBar {
  readonly startSec: number;
  readonly beats: number;
}

export interface CarolTransitionSpec extends Pick<BackingVampSpec, "bpm" | "beatsPerBar" | "feel"> {
  readonly totalDurationSec?: number;
  readonly bars?: readonly BackingBar[];
  readonly countInStartAt?: number;
  readonly countInChord?: readonly number[];
}

const DEFAULT_CHORD: readonly number[] = [60, 64, 67];
const VAMP_LOOKAHEAD_SEC = 0.12;
const CAROL_LOOKAHEAD_SEC = 0.25;
const SCHEDULER_INTERVAL_MS = 35;
const SLEIGH_NOISE_DURATION_SEC = 0.15;

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function computeNextDownbeat(
  nowSec: number,
  vampStartSec: number,
  bpm: number,
  beatsPerBar: number,
  minLeadSec = 0.08,
): number {
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? Math.max(20, bpm) : 120;
  const safeBeats = Number.isFinite(beatsPerBar) && beatsPerBar > 0 ? beatsPerBar : 4;
  const barSec = (60 / safeBpm) * safeBeats;
  const targetSec = nowSec + Math.max(0, minLeadSec);

  let barIndex = Math.max(0, Math.floor((targetSec - vampStartSec) / barSec));
  while (vampStartSec + barIndex * barSec < targetSec) {
    barIndex += 1;
  }
  return vampStartSec + barIndex * barSec;
}

export function computeCountInEntry(
  nowSec: number,
  vampStartSec: number,
  bpm: number,
  beatsPerBar: 3 | 4,
  options?: {
    readonly minLeadSec?: number;
    readonly minPreludeBars?: number;
  },
): CountInSchedule {
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? Math.max(20, bpm) : 120;
  const safeBeats: 3 | 4 = beatsPerBar === 3 ? 3 : 4;
  const beatSec = 60 / safeBpm;
  const barSec = beatSec * safeBeats;
  const minLeadSec = Math.max(0, options?.minLeadSec ?? 0.08);
  const rawMinBars = options?.minPreludeBars ?? 2;
  const minPreludeBars = Number.isFinite(rawMinBars) ? Math.max(1, Math.ceil(rawMinBars)) : 2;

  const minBarSec = vampStartSec + minPreludeBars * barSec;
  const nextFromNow = computeNextDownbeat(nowSec, vampStartSec, safeBpm, safeBeats, minLeadSec);
  const countInStartAt = Math.max(nextFromNow, minBarSec);
  return {
    countInStartAt,
    carolStartAt: countInStartAt + barSec,
    countInBeats: safeBeats,
    beatSec,
  };
}

function clampVelocity(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0.05, Math.min(1, value));
}

function toBassMidi(midi: number): number {
  let note = Math.round(midi);
  while (note > 55) note -= 12;
  while (note < 38) note += 12;
  return note;
}

function toBassFifth(rootMidi: number): number {
  const fifthUp = rootMidi + 7;
  return fifthUp <= 57 ? fifthUp : rootMidi - 5;
}

function toOrganVoicing(notes: readonly number[]): number[] {
  const unique = new Set<number>();
  for (const raw of notes) {
    if (!Number.isFinite(raw)) continue;
    let note = Math.round(raw);
    while (note < 55) note += 12;
    while (note > 76) note -= 12;
    unique.add(note);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

function toCelestaNote(midi: number): number {
  let note = Math.round(midi);
  while (note < 72) note += 12;
  while (note > 91) note -= 12;
  return note;
}

function pushEvent(
  events: MidiEvent[],
  timeSec: number,
  durationSec: number,
  instrument: MidiInstrument,
  midi: number,
  velocity: number,
  maxStartSec?: number,
): void {
  if (!Number.isFinite(timeSec) || !Number.isFinite(durationSec) || !Number.isFinite(midi)) {
    return;
  }
  if (timeSec < 0 || durationSec <= 0) return;
  if (maxStartSec !== undefined && timeSec >= maxStartSec - 1e-6) return;
  events.push({
    timeSec,
    durationSec,
    instrument,
    midi,
    velocity: clampVelocity(velocity),
  });
}

function pushChord(
  events: MidiEvent[],
  timeSec: number,
  durationSec: number,
  voicing: readonly number[],
  velocity: number,
  maxStartSec?: number,
): void {
  for (const note of voicing) {
    pushEvent(events, timeSec, durationSec, "organ", note, velocity, maxStartSec);
  }
}

export function buildVampBarEvents(barIndex: number, spec: BackingVampSpec): readonly MidiEvent[] {
  const safeBpm = Number.isFinite(spec.bpm) && spec.bpm > 0 ? Math.max(20, spec.bpm) : 120;
  const beatsPerBar = spec.beatsPerBar === 3 ? 3 : 4;
  const beatSec = 60 / safeBpm;
  const barSec = beatSec * beatsPerBar;

  const chords = spec.vampChords.length > 0 ? spec.vampChords : [DEFAULT_CHORD];
  const idx = ((Math.floor(barIndex) % chords.length) + chords.length) % chords.length;
  const rawChord = chords[idx] && chords[idx].length > 0 ? chords[idx] : DEFAULT_CHORD;

  const voicing = toOrganVoicing(rawChord);
  const bassRoot = toBassMidi(rawChord[0]);
  const bassFifth = toBassFifth(bassRoot);
  const celestaScale = [
    ...voicing.map(toCelestaNote),
    toCelestaNote(voicing[0] + 12),
  ];

  const events: MidiEvent[] = [];

  if (spec.feel === "waltz") {
    // Classic 3/4 Christmas music-box waltz: warm oom-pah-pah.
    pushEvent(events, 0, beatSec * 0.92, "bass", bassRoot, 0.82, barSec);
    pushChord(events, 0, beatSec * 0.78, voicing, 0.52, barSec);
    for (let beat = 1; beat < beatsPerBar; beat += 1) {
      const vel = beat === 1 ? 0.58 : 0.48;
      // Gentle arpeggiated organ lift on beats 2 & 3
      voicing.forEach((note, nIdx) => {
        const offset = beat * beatSec + nIdx * 0.022;
        pushEvent(events, offset, beatSec * 0.62, "organ", note, vel, barSec);
      });
    }
    if (beatsPerBar === 4) {
      pushEvent(events, 2 * beatSec, beatSec * 0.8, "bass", bassFifth, 0.62, barSec);
    }
    // Climbing music-box celesta across the bar
    for (let beat = 0; beat < beatsPerBar; beat += 1) {
      const celNote = celestaScale[(beat + idx) % celestaScale.length];
      pushEvent(events, beat * beatSec, beatSec * 0.85, "celesta", celNote, 0.66, barSec);
    }
    if (barIndex % 2 === 1) {
      const sparkle = celestaScale[celestaScale.length - 1];
      pushEvent(
        events,
        (beatsPerBar - 0.5) * beatSec,
        beatSec * 0.55,
        "celesta",
        sparkle,
        0.54,
        barSec,
      );
    }
    // Soft sleigh shimmer on beat 1 and final beat
    pushEvent(events, 0, 0.06, "sleigh", 84, 0.46, barSec);
    pushEvent(events, (beatsPerBar - 1) * beatSec, 0.06, "sleigh", 84, 0.34, barSec);
  } else if (spec.feel === "carillon") {
    // Bell-tower ostinato with prominent celesta arpeggio and crisp sleigh pulse.
    pushEvent(events, 0, beatSec * 1.15, "bass", bassRoot, 0.84, barSec);
    if (beatsPerBar === 4) {
      pushEvent(events, 2 * beatSec, beatSec * 0.9, "bass", bassFifth, 0.68, barSec);
    }
    pushChord(events, 0, beatSec * (beatsPerBar - 0.35), voicing, 0.5, barSec);
    const subdivisions = beatsPerBar * 2;
    for (let step = 0; step < subdivisions; step += 1) {
      const t = step * (beatSec * 0.5);
      const celNote = celestaScale[step % celestaScale.length];
      const accent = step === 0 ? 0.88 : step % 2 === 0 ? 0.68 : 0.5;
      pushEvent(events, t, beatSec * 0.48, "celesta", celNote, accent, barSec);
      pushEvent(events, t, 0.055, "sleigh", 84, step % 2 === 0 ? 0.66 : 0.38, barSec);
    }
  } else if (spec.feel === "hymn") {
    // Warm parlor-organ hymn intro with chiming celesta & steady gentle sleigh bells.
    const halfBar = beatsPerBar === 4 ? 2 : 1.5;
    pushEvent(events, 0, beatSec * 1.5, "bass", bassRoot, 0.8, barSec);
    pushEvent(events, halfBar * beatSec, beatSec * 1.25, "bass", bassFifth, 0.68, barSec);

    pushChord(events, 0, beatSec * Math.min(halfBar - 0.12, 1.85), voicing, 0.64, barSec);
    pushChord(
      events,
      halfBar * beatSec,
      beatSec * Math.max(0.6, beatsPerBar - halfBar - 0.15),
      voicing,
      0.56,
      barSec,
    );

    for (let beat = 0; beat < beatsPerBar; beat += 1) {
      const celNote = celestaScale[beat % celestaScale.length];
      pushEvent(
        events,
        beat * beatSec,
        beatSec * 0.85,
        "celesta",
        celNote,
        beat === 0 ? 0.7 : 0.48,
        barSec,
      );
      pushEvent(events, beat * beatSec, 0.06, "sleigh", 84, beat === 0 ? 0.52 : 0.34, barSec);
    }
  } else if (spec.feel === "sleigh") {
    // Jaunty Jingle-Bells horse-trot with peppy stabs and shimmering sleigh bells.
    for (let beat = 0; beat < beatsPerBar; beat += 1) {
      const bassNote = beat % 2 === 0 ? bassRoot : bassFifth;
      pushEvent(
        events,
        beat * beatSec,
        beatSec * 0.62,
        "bass",
        bassNote,
        beat === 0 ? 0.9 : 0.72,
        barSec,
      );
    }
    pushChord(events, 0, beatSec * 0.65, voicing, 0.68, barSec);
    for (let beat = 1; beat < beatsPerBar; beat += 1) {
      pushChord(events, beat * beatSec, beatSec * 0.42, voicing, beat % 2 === 1 ? 0.62 : 0.5, barSec);
    }
    const subdivisions = beatsPerBar * 2;
    for (let step = 0; step < subdivisions; step += 1) {
      const t = step * (beatSec * 0.5);
      const celNote = celestaScale[step % celestaScale.length];
      pushEvent(events, t, beatSec * 0.42, "celesta", celNote, step % 2 === 0 ? 0.72 : 0.5, barSec);
      pushEvent(events, t, 0.055, "sleigh", 84, step % 2 === 0 ? 0.88 : 0.52, barSec);
    }
  } else {
    // Default "oompah": bouncy Casio block chord on 1, off-beat stabs, root/fifth tuba bounce.
    pushEvent(events, 0, beatSec * 0.72, "bass", bassRoot, 0.9, barSec);
    if (beatsPerBar === 4) {
      pushEvent(events, 2 * beatSec, beatSec * 0.72, "bass", bassFifth, 0.78, barSec);
    } else {
      pushEvent(events, 1.5 * beatSec, beatSec * 0.6, "bass", bassFifth, 0.7, barSec);
    }

    pushChord(events, 0, beatSec * 0.72, voicing, 0.66, barSec);
    for (let beat = 1; beat < beatsPerBar; beat += 1) {
      const isOffBeatStab = beat % 2 === 1;
      pushChord(
        events,
        beat * beatSec,
        beatSec * (isOffBeatStab ? 0.42 : 0.52),
        voicing,
        isOffBeatStab ? 0.6 : 0.46,
        barSec,
      );
    }

    const subdivisions = beatsPerBar * 2;
    for (let step = 0; step < subdivisions; step += 1) {
      const t = step * (beatSec * 0.5);
      const celNote = celestaScale[step % celestaScale.length];
      pushEvent(events, t, beatSec * 0.45, "celesta", celNote, step % 2 === 0 ? 0.68 : 0.46, barSec);
      pushEvent(events, t, 0.055, "sleigh", 84, step % 2 === 0 ? 0.78 : 0.44, barSec);
    }
  }

  events.sort((a, b) => a.timeSec - b.timeSec);
  return events;
}

interface GridBeat {
  readonly timeSec: number;
  readonly beatInBar: number;
  readonly beatsInBar: number;
}

// Every beat of the carol with its place in the bar. Without bars, every bar
// has the carol's usual length.
function beatGrid(
  bars: readonly BackingBar[] | undefined,
  beatsPerBar: number,
  beatSec: number,
  totalSec: number,
): GridBeat[] {
  const grid: GridBeat[] = [];
  if (bars && bars.length > 0) {
    for (const bar of bars) {
      const count = Math.max(1, Math.round(bar.beats));
      for (let beat = 0; beat < count; beat += 1) {
        grid.push({ timeSec: bar.startSec + beat * beatSec, beatInBar: beat, beatsInBar: count });
      }
    }
    return grid;
  }
  const totalBeats = Math.ceil(totalSec / beatSec);
  for (let beat = 0; beat < totalBeats; beat += 1) {
    grid.push({ timeSec: beat * beatSec, beatInBar: beat % beatsPerBar, beatsInBar: beatsPerBar });
  }
  return grid;
}

function findActiveStep(steps: readonly BackingCarolStep[], timeSec: number): BackingCarolStep {
  let fallback = steps[0];
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    if (timeSec >= step.startSec - 1e-4 && timeSec < step.startSec + step.durationSec - 1e-4) {
      return step;
    }
    if (step.startSec <= timeSec) {
      fallback = step;
    } else {
      break;
    }
  }
  return fallback;
}

function sameNumberArray(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function buildCountInChimeNotes(
  beatsPerBar: 3 | 4,
  leadInChord?: readonly number[],
): number[] {
  const validNotes = (leadInChord ?? []).filter((n) => Number.isFinite(n));
  if (validNotes.length === 0) {
    return beatsPerBar === 3 ? [79, 83, 84] : [79, 81, 83, 84];
  }

  let base = toCelestaNote(validNotes[0]);
  while (base > 79) base -= 12;

  const pitchSet = new Set<number>();
  for (const raw of validNotes) {
    let note = Math.round(raw);
    while (note < base) note += 12;
    while (note >= base + 12) note -= 12;
    pitchSet.add(note);
  }
  const ascending = Array.from(pitchSet).sort((a, b) => a - b);
  ascending.push(base + 12);

  if (ascending.length < beatsPerBar) {
    const fallback = [base, base + 4, base + 7, base + 12];
    return beatsPerBar === 3 ? fallback.slice(1) : fallback;
  }
  return ascending.slice(ascending.length - beatsPerBar);
}

export function buildCountInEvents(
  bpm: number,
  beatsPerBar: 3 | 4,
  leadInChord?: readonly number[],
): readonly MidiEvent[] {
  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? Math.max(20, bpm) : 120;
  const safeBeats: 3 | 4 = beatsPerBar === 3 ? 3 : 4;
  const beatSec = 60 / safeBpm;
  const barSec = beatSec * safeBeats;

  const rawChord = leadInChord && leadInChord.length > 0 ? leadInChord : DEFAULT_CHORD;
  const voiced = toOrganVoicing(rawChord);
  const organVoicing = voiced.length > 0 ? voiced : toOrganVoicing(DEFAULT_CHORD);
  const chimeNotes = buildCountInChimeNotes(safeBeats, leadInChord);

  const events: MidiEvent[] = [];

  // Warm soft organ chord swell holding underneath so harmony never drops out.
  pushChord(events, 0, Math.max(0.15, barSec - 0.05), organVoicing, 0.36, barSec);

  for (let beat = 0; beat < safeBeats; beat += 1) {
    const t = beat * beatSec;
    const sleighVel =
      beat === 0
        ? 0.96
        : 0.78 + ((beat - 1) / Math.max(1, safeBeats - 2)) * 0.14;
    const celVel = beat === 0 ? 0.86 : 0.74 + (beat / safeBeats) * 0.14;

    pushEvent(events, t, 0.06, "sleigh", 84, sleighVel, barSec);
    pushEvent(events, t, beatSec * 0.65, "celesta", chimeNotes[beat], celVel, barSec);
    pushEvent(
      events,
      t,
      0.06,
      "metronome",
      beat === 0 ? 93 : 81,
      beat === 0 ? 1.0 : 0.85,
      barSec,
    );
  }

  // Subtle upbeat sleigh shimmer on the final half-beat leading straight into Beat 1.
  pushEvent(events, (safeBeats - 0.5) * beatSec, 0.055, "sleigh", 84, 0.62, barSec);

  events.sort((a, b) => a.timeSec - b.timeSec);
  return events;
}

export function buildCarolBackingEvents(
  steps: readonly BackingCarolStep[],
  bpm: number,
  beatsPerBar: 3 | 4,
  feel: BackingFeel,
  totalDurationSec?: number,
  bars?: readonly BackingBar[],
): readonly MidiEvent[] {
  const validSteps = steps
    .filter(
      (s) =>
        Number.isFinite(s.startSec) &&
        Number.isFinite(s.durationSec) &&
        Number.isFinite(s.leadMidi) &&
        Number.isFinite(s.upperMidi) &&
        Number.isFinite(s.bassMidi) &&
        s.startSec >= 0 &&
        s.durationSec > 0,
    )
    .slice()
    .sort((a, b) => a.startSec - b.startSec);

  if (validSteps.length === 0) return [];

  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? Math.max(20, bpm) : 120;
  const safeBeats = beatsPerBar === 3 ? 3 : 4;
  const beatSec = 60 / safeBpm;
  const barSec = beatSec * safeBeats;
  const stepsEndSec = validSteps.reduce(
    (max, step) => Math.max(max, step.startSec + step.durationSec),
    0,
  );
  const totalSec =
    totalDurationSec !== undefined && Number.isFinite(totalDurationSec) && totalDurationSec > 0
      ? Math.max(stepsEndSec, totalDurationSec)
      : stepsEndSec;
  if (totalSec <= 0) return [];

  const events: MidiEvent[] = [];
  const beats = beatGrid(bars, safeBeats, beatSec, totalSec);
  const downbeats = beats.filter((beat) => beat.beatInBar === 0).map((beat) => beat.timeSec);
  let downbeatCursor = 0;

  // 1. Warm cheesy organ pad/chords following the 3-part harmony, ducked behind voices.
  interface OrganSpan {
    timeSec: number;
    endSec: number;
    voicing: number[];
    velocity: number;
  }
  const organSpans: OrganSpan[] = [];
  for (const step of validSteps) {
    const voicing = toOrganVoicing([step.bassMidi, step.leadMidi, step.upperMidi]);
    const velocity = step.refrain ? 0.48 : feel === "hymn" ? 0.44 : 0.38;
    const stepEnd = step.startSec + step.durationSec;
    const prev = organSpans[organSpans.length - 1];
    while (downbeatCursor + 1 < downbeats.length && downbeats[downbeatCursor + 1] <= step.startSec + 1e-6) {
      downbeatCursor += 1;
    }
    const nearDownbeat = [downbeats[downbeatCursor], downbeats[downbeatCursor + 1]].some(
      (time) => time !== undefined && Math.abs(step.startSec - time) < beatSec * 0.08,
    );

    if (
      prev &&
      sameNumberArray(prev.voicing, voicing) &&
      !nearDownbeat &&
      step.startSec - prev.endSec < beatSec * 0.35 &&
      stepEnd - prev.timeSec <= barSec * 1.05
    ) {
      prev.endSec = stepEnd;
      prev.velocity = Math.max(prev.velocity, velocity);
    } else {
      organSpans.push({
        timeSec: step.startSec,
        endSec: stepEnd,
        voicing,
        velocity,
      });
    }
  }

  for (let i = 0; i < organSpans.length; i += 1) {
    const span = organSpans[i];
    const nextStart = i + 1 < organSpans.length ? organSpans[i + 1].timeSec : totalSec;
    if (nextStart > span.endSec + 1e-4) {
      span.endSec = nextStart;
    }
    const dur = Math.max(0.12, (span.endSec - span.timeSec) * 0.92);
    pushChord(events, span.timeSec, dur, span.voicing, span.velocity);
  }

  // 2. Beat-grid bass reinforcement, celesta accents, and sleigh bell pulse across the carol.
  const jaunty = feel === "sleigh" || feel === "oompah" || feel === "carillon";

  for (const { timeSec: beatTime, beatInBar, beatsInBar } of beats) {
    if (beatTime >= totalSec - 0.02) break;

    const isDownbeat = beatInBar === 0;
    const step = findActiveStep(validSteps, beatTime);
    const bassRoot = toBassMidi(step.bassMidi);
    const bassFifth = toBassFifth(bassRoot);
    const remainSec = Math.max(0.08, totalSec - beatTime);

    // Bass pulse
    if (feel === "waltz") {
      if (isDownbeat) {
        pushEvent(events, beatTime, Math.min(beatSec * 1.15, remainSec), "bass", bassRoot, 0.72);
      } else if (beatInBar === beatsInBar - 1) {
        pushEvent(events, beatTime, Math.min(beatSec * 0.65, remainSec), "bass", bassFifth, 0.38);
      }
    } else if (feel === "hymn") {
      if (isDownbeat || (beatsInBar === 4 && beatInBar === 2)) {
        pushEvent(
          events,
          beatTime,
          Math.min(beatSec * 1.35, remainSec),
          "bass",
          isDownbeat ? bassRoot : bassFifth,
          isDownbeat ? 0.74 : 0.58,
        );
      }
    } else if (feel === "sleigh") {
      pushEvent(
        events,
        beatTime,
        Math.min(beatSec * 0.58, remainSec),
        "bass",
        beatInBar % 2 === 0 ? bassRoot : bassFifth,
        isDownbeat ? 0.78 : 0.58,
      );
    } else if (feel === "carillon") {
      if (isDownbeat || (beatsInBar === 4 && beatInBar === 2)) {
        pushEvent(
          events,
          beatTime,
          Math.min(beatSec * 0.95, remainSec),
          "bass",
          isDownbeat ? bassRoot : bassFifth,
          isDownbeat ? 0.76 : 0.6,
        );
      }
    } else {
      // oompah
      if (isDownbeat) {
        pushEvent(events, beatTime, Math.min(beatSec * 0.72, remainSec), "bass", bassRoot, 0.78);
      } else if (beatsInBar === 4 && beatInBar === 2) {
        pushEvent(events, beatTime, Math.min(beatSec * 0.68, remainSec), "bass", bassFifth, 0.64);
      } else if (beatsInBar === 3 && beatInBar === 2) {
        pushEvent(events, beatTime, Math.min(beatSec * 0.58, remainSec), "bass", bassFifth, 0.52);
      }
    }

    // Celesta bell accents on downbeats, refrains, and carillon beats
    if (isDownbeat) {
      pushEvent(
        events,
        beatTime,
        Math.min(beatSec * 0.9, remainSec),
        "celesta",
        toCelestaNote(step.upperMidi),
        step.refrain ? 0.68 : 0.5,
      );
    } else if (step.refrain || feel === "carillon") {
      const accentNote =
        beatInBar % 2 === 1 ? toCelestaNote(step.leadMidi) : toCelestaNote(step.upperMidi);
      pushEvent(
        events,
        beatTime,
        Math.min(beatSec * 0.55, remainSec),
        "celesta",
        accentNote,
        step.refrain ? 0.54 : 0.44,
      );
    }

    // Sleigh bell pulse across the whole carol
    const beatSleighVel = jaunty
      ? isDownbeat
        ? step.refrain
          ? 0.82
          : 0.72
        : step.refrain
          ? 0.62
          : 0.54
      : isDownbeat
        ? 0.42
        : 0.26;
    pushEvent(events, beatTime, 0.055, "sleigh", 84, beatSleighVel);

    // Off-beat eighth-note sleigh shake + refrain sparkle for jaunty feels
    const offBeatTime = beatTime + beatSec * 0.5;
    if (jaunty && offBeatTime < totalSec - 0.04) {
      pushEvent(
        events,
        offBeatTime,
        0.05,
        "sleigh",
        84,
        step.refrain ? 0.48 : 0.36,
      );
      if (step.refrain && beatInBar % 2 === 0) {
        const offStep = findActiveStep(validSteps, offBeatTime);
        pushEvent(
          events,
          offBeatTime,
          Math.min(beatSec * 0.4, Math.max(0.08, totalSec - offBeatTime)),
          "celesta",
          toCelestaNote(offStep.upperMidi),
          0.42,
        );
      }
    }
  }

  events.sort((a, b) => a.timeSec - b.timeSec);
  return events;
}

interface ActiveVoice {
  readonly startTime: number;
  readonly endTime: number;
  readonly tag: "vamp" | "carol";
  readonly voiceGain: GainNode;
  readonly stopAt: (when: number) => void;
  readonly disconnect: () => void;
}

function setParamValueAt(param: AudioParam, value: number, time: number): void {
  if (typeof param.setValueAtTime === "function") {
    param.setValueAtTime(value, time);
  } else {
    param.value = value;
  }
}

function rampParamLinear(param: AudioParam, value: number, endTime: number): void {
  if (typeof param.linearRampToValueAtTime === "function") {
    param.linearRampToValueAtTime(value, endTime);
  } else {
    param.value = value;
  }
}

function rampParamExp(param: AudioParam, value: number, endTime: number): void {
  const safeVal = Math.max(0.0001, value);
  if (typeof param.exponentialRampToValueAtTime === "function") {
    param.exponentialRampToValueAtTime(safeVal, endTime);
  } else {
    rampParamLinear(param, safeVal, endTime);
  }
}

function cancelParamScheduled(param: AudioParam, time: number): void {
  if (typeof param.cancelScheduledValues === "function") {
    param.cancelScheduledValues(time);
  }
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * SLEIGH_NOISE_DURATION_SEC));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Deterministic xorshift32 noise for crisp, reproducible sleigh shimmer.
  let seed = 0x51e19b07;
  for (let i = 0; i < length; i += 1) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    data[i] = ((seed >>> 0) / 0xffffffff) * 2 - 1;
  }
  return buffer;
}

export class MidiBackingEngine {
  /** Sleigh bells keep time on the Christmas card only. */
  private readonly sleighBells: boolean;

  constructor(options: { readonly sleighBells?: boolean } = {}) {
    this.sleighBells = options.sleighBells ?? true;
  }

  private ctx: AudioContext | null = null;
  private dest: AudioNode | null = null;
  private busGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private duckBaseLevel = 1;
  private duckSegments: Array<{
    startAt: number;
    endAt: number;
    fromLevel: number;
    toLevel: number;
  }> = [];

  private mode: "idle" | "vamp" | "carol" = "idle";
  private timerId: ReturnType<typeof setInterval> | null = null;
  private activeVoices = new Set<ActiveVoice>();

  private vampSpec: BackingVampSpec | null = null;
  private vampStartSec = 0;
  private vampNextBarIndex = 0;
  private vampNextBarTime = 0;

  private carolEvents: readonly MidiEvent[] = [];
  private carolCursor = 0;
  private carolStartAt = 0;
  private carolEndAt = 0;
  private carolBpm = 120;

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!this.busGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    const target = on ? 1 : 0;
    const gain = this.busGain.gain;
    if (typeof gain.setTargetAtTime === "function") {
      cancelParamScheduled(gain, now);
      setParamValueAt(gain, gain.value, now);
      gain.setTargetAtTime(target, now, 0.015);
    } else {
      gain.value = target;
    }
  }

  private sampleDuckLevel(atTime: number): number {
    let level = this.duckBaseLevel;
    for (const seg of this.duckSegments) {
      if (seg.endAt <= atTime) {
        level = seg.toLevel;
        continue;
      }
      if (seg.startAt >= atTime) {
        break;
      }
      const span = seg.endAt - seg.startAt;
      if (span > 0) {
        const t = (atTime - seg.startAt) / span;
        return seg.fromLevel + (seg.toLevel - seg.fromLevel) * t;
      }
      return seg.toLevel;
    }
    return level;
  }

  private truncateDuckSegmentsFrom(startAt: number, levelAtStart: number): void {
    const kept: typeof this.duckSegments = [];
    for (const seg of this.duckSegments) {
      if (seg.startAt >= startAt) {
        continue;
      }
      if (seg.endAt > startAt) {
        kept.push({
          startAt: seg.startAt,
          endAt: startAt,
          fromLevel: seg.fromLevel,
          toLevel: levelAtStart,
        });
      } else {
        kept.push(seg);
      }
    }
    this.duckSegments = kept;
  }

  setDuckLevel(level: number, atTime?: number, rampSec = 0.25): void {
    const clamped = Number.isFinite(level) ? Math.max(0.1, Math.min(1, level)) : 1;
    if (!this.duckGain || !this.ctx) {
      this.duckBaseLevel = clamped;
      this.duckSegments = [];
      return;
    }

    const now = this.ctx.currentTime;
    while (this.duckSegments.length > 0 && this.duckSegments[0].endAt <= now) {
      this.duckBaseLevel = this.duckSegments[0].toLevel;
      this.duckSegments.shift();
    }

    const startAt =
      atTime !== undefined && Number.isFinite(atTime) ? Math.max(now, atTime) : now;
    const safeRamp = Number.isFinite(rampSec) ? Math.max(0, rampSec) : 0.25;
    const gain = this.duckGain.gain;
    const anchor = this.sampleDuckLevel(startAt);

    this.truncateDuckSegmentsFrom(startAt, anchor);
    cancelParamScheduled(gain, startAt);
    if (safeRamp <= 0) {
      this.duckSegments.push({
        startAt,
        endAt: startAt,
        fromLevel: clamped,
        toLevel: clamped,
      });
      setParamValueAt(gain, clamped, startAt);
    } else {
      this.duckSegments.push({
        startAt,
        endAt: startAt + safeRamp,
        fromLevel: anchor,
        toLevel: clamped,
      });
      setParamValueAt(gain, anchor, startAt);
      rampParamLinear(gain, clamped, startAt + safeRamp);
    }
  }

  private ensureBus(ctx: AudioContext, dest: AudioNode): GainNode {
    if (this.ctx === ctx && this.dest === dest && this.busGain && this.duckGain) {
      return this.duckGain;
    }
    if (this.duckGain) {
      try {
        this.duckGain.disconnect();
      } catch {
        // ignore
      }
    }
    if (this.busGain) {
      try {
        this.busGain.disconnect();
      } catch {
        // ignore
      }
    }
    this.duckSegments = [];
    const bus = ctx.createGain();
    bus.gain.value = this.enabled ? 1 : 0;
    bus.connect(dest);
    const duck = ctx.createGain();
    duck.gain.value = this.duckBaseLevel;
    duck.connect(bus);
    this.ctx = ctx;
    this.dest = dest;
    this.busGain = bus;
    this.duckGain = duck;
    this.noiseBuffer = createNoiseBuffer(ctx);
    return duck;
  }

  startVamp(ctx: AudioContext, dest: AudioNode, spec: BackingVampSpec): number {
    this.stop();
    this.ensureBus(ctx, dest);

    const vampStartSec = ctx.currentTime + 0.02;
    this.mode = "vamp";
    this.vampSpec = spec;
    this.vampStartSec = vampStartSec;
    this.vampNextBarIndex = 0;
    this.vampNextBarTime = vampStartSec;

    this.pump();
    this.startTimer();
    return vampStartSec;
  }

  nextDownbeatTime(ctx: AudioContext, minLeadSec?: number): number {
    if (this.mode === "vamp" && this.vampSpec) {
      return computeNextDownbeat(
        ctx.currentTime,
        this.vampStartSec,
        this.vampSpec.bpm,
        this.vampSpec.beatsPerBar,
        minLeadSec,
      );
    }
    return ctx.currentTime + (minLeadSec ?? 0.06);
  }

  nextCountInEntry(
    ctx: AudioContext,
    options?: {
      readonly minLeadSec?: number;
      readonly minPreludeBars?: number;
    },
  ): CountInSchedule {
    const minLeadSec = Math.max(0, options?.minLeadSec ?? 0.08);
    if (this.mode === "vamp" && this.vampSpec) {
      return computeCountInEntry(
        ctx.currentTime,
        this.vampStartSec,
        this.vampSpec.bpm,
        this.vampSpec.beatsPerBar,
        options,
      );
    }
    const safeBpm =
      Number.isFinite(this.carolBpm) && this.carolBpm > 0 ? Math.max(20, this.carolBpm) : 120;
    const countInBeats: 3 | 4 = 4;
    const beatSec = 60 / safeBpm;
    const countInStartAt = ctx.currentTime + minLeadSec;
    return {
      countInStartAt,
      carolStartAt: countInStartAt + beatSec * countInBeats,
      countInBeats,
      beatSec,
    };
  }

  transitionToCarol(
    ctx: AudioContext,
    dest: AudioNode,
    steps: readonly BackingCarolStep[],
    startAt: number,
    spec: CarolTransitionSpec,
    totalDurationSec?: number,
  ): void {
    this.ensureBus(ctx, dest);

    const effectiveTotalDurationSec =
      totalDurationSec !== undefined ? totalDurationSec : spec.totalDurationSec;
    const hasCountIn =
      spec.countInStartAt !== undefined &&
      Number.isFinite(spec.countInStartAt) &&
      spec.countInStartAt < startAt - 0.05;
    const vampCutoffSec = hasCountIn ? spec.countInStartAt! : startAt;

    let lastVampChord: readonly number[] | undefined;

    // If a vamp was running, fill remaining prelude bars strictly before vampCutoffSec and fade cleanly.
    if (this.mode === "vamp" && this.vampSpec) {
      const safeVampBpm = Math.max(20, this.vampSpec.bpm);
      const vampBarSec = (60 / safeVampBpm) * this.vampSpec.beatsPerBar;
      while (this.vampNextBarTime < vampCutoffSec - 0.02) {
        this.scheduleVampBar(this.vampNextBarIndex, this.vampNextBarTime, vampCutoffSec);
        this.vampNextBarIndex += 1;
        this.vampNextBarTime += vampBarSec;
      }
      if (this.vampSpec.vampChords.length > 0) {
        const lastBarIdx = Math.max(0, this.vampNextBarIndex - 1);
        lastVampChord = this.vampSpec.vampChords[lastBarIdx % this.vampSpec.vampChords.length];
      }
      this.truncateVampVoicesAt(ctx, vampCutoffSec);
    } else {
      this.fadeOutActiveVoices(ctx);
    }

    this.vampSpec = null;

    const countInEvents: MidiEvent[] = [];
    if (hasCountIn) {
      const countInStartAt = spec.countInStartAt!;
      const countInOffset = countInStartAt - startAt;
      const rawCountIn = buildCountInEvents(
        spec.bpm,
        spec.beatsPerBar,
        spec.countInChord ?? lastVampChord,
      );
      for (const ev of rawCountIn) {
        const relTime = countInOffset + ev.timeSec;
        if (relTime >= -0.005) continue;
        const maxDur = Math.max(0.02, -relTime);
        countInEvents.push({
          ...ev,
          timeSec: relTime,
          durationSec: Math.min(ev.durationSec, maxDur),
        });
      }
    }

    const carolOnlyEvents = buildCarolBackingEvents(
      steps,
      spec.bpm,
      spec.beatsPerBar,
      spec.feel,
      effectiveTotalDurationSec,
      spec.bars,
    );
    const events =
      countInEvents.length > 0 ? [...countInEvents, ...carolOnlyEvents] : carolOnlyEvents;

    const explicitDur =
      effectiveTotalDurationSec !== undefined &&
      Number.isFinite(effectiveTotalDurationSec) &&
      effectiveTotalDurationSec > 0
        ? effectiveTotalDurationSec
        : 0;
    const totalCarolDur = Math.max(
      explicitDur,
      carolOnlyEvents.reduce((max, ev) => Math.max(max, ev.timeSec + ev.durationSec), 0),
    );

    this.mode = "carol";
    this.carolEvents = events;
    this.carolCursor = 0;
    this.carolStartAt = startAt;
    this.carolEndAt = startAt + totalCarolDur;
    this.carolBpm = Number.isFinite(spec.bpm) && spec.bpm > 0 ? Math.max(20, spec.bpm) : 120;

    this.pump();
    if (events.length > 0) {
      this.startTimer();
    } else {
      this.clearTimer();
    }
  }

  beatPhase(ctx: AudioContext | null): number {
    if (!ctx || this.mode === "idle") return 0;
    if (this.mode === "vamp" && this.vampSpec) {
      const safeBpm = Math.max(20, this.vampSpec.bpm);
      return (ctx.currentTime - this.vampStartSec) * (safeBpm / 60);
    }
    if (this.mode === "carol") {
      return (ctx.currentTime - this.carolStartAt) * (this.carolBpm / 60);
    }
    return 0;
  }

  stop(): void {
    this.clearTimer();
    if (this.ctx) {
      this.stopAllVoices(this.ctx);
      if (this.duckGain) {
        const now = this.ctx.currentTime;
        const gain = this.duckGain.gain;
        cancelParamScheduled(gain, now);
        setParamValueAt(gain, 1, now);
      }
    } else {
      this.activeVoices.clear();
    }
    this.duckBaseLevel = 1;
    this.duckSegments = [];
    this.mode = "idle";
    this.vampSpec = null;
    this.carolEvents = [];
    this.carolCursor = 0;
    this.carolStartAt = 0;
    this.carolEndAt = 0;
  }

  private startTimer(): void {
    if (this.timerId !== null) return;
    this.timerId = setInterval(() => {
      this.pump();
    }, SCHEDULER_INTERVAL_MS);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private pruneFinishedVoices(now: number): void {
    for (const voice of Array.from(this.activeVoices)) {
      if (voice.endTime < now - 0.05) {
        voice.disconnect();
        this.activeVoices.delete(voice);
      }
    }
  }

  private truncateVampVoicesAt(ctx: AudioContext, cutoffSec: number): void {
    const now = ctx.currentTime;
    for (const voice of Array.from(this.activeVoices)) {
      if (voice.tag !== "vamp") continue;
      if (voice.startTime >= cutoffSec - 0.005) {
        const gain = voice.voiceGain.gain;
        cancelParamScheduled(gain, now);
        setParamValueAt(gain, 0, now);
        voice.stopAt(now);
        voice.disconnect();
        this.activeVoices.delete(voice);
      } else if (voice.endTime > cutoffSec) {
        const gain = voice.voiceGain.gain;
        const fadeStart = Math.max(now, cutoffSec - 0.025);
        cancelParamScheduled(gain, fadeStart);
        setParamValueAt(gain, Math.max(0.0001, gain.value), fadeStart);
        rampParamLinear(gain, 0.0001, cutoffSec);
        voice.stopAt(cutoffSec + 0.01);
      }
    }
  }

  private fadeOutActiveVoices(ctx: AudioContext, fadeSec = 0.025): void {
    const now = ctx.currentTime;
    for (const voice of Array.from(this.activeVoices)) {
      const gain = voice.voiceGain.gain;
      if (voice.startTime >= now || voice.endTime <= now) {
        cancelParamScheduled(gain, now);
        setParamValueAt(gain, 0, now);
        voice.stopAt(now);
        voice.disconnect();
        this.activeVoices.delete(voice);
      } else {
        const fadeEnd = Math.min(voice.endTime, now + fadeSec);
        cancelParamScheduled(gain, now);
        setParamValueAt(gain, Math.max(0.0001, gain.value), now);
        rampParamLinear(gain, 0.0001, fadeEnd);
        voice.stopAt(fadeEnd + 0.005);
      }
    }
  }

  private stopAllVoices(ctx: AudioContext): void {
    const now = ctx.currentTime;
    for (const voice of Array.from(this.activeVoices)) {
      const gain = voice.voiceGain.gain;
      cancelParamScheduled(gain, now);
      setParamValueAt(gain, 0, now);
      voice.stopAt(now);
      voice.disconnect();
    }
    this.activeVoices.clear();
  }

  private scheduleVampBar(barIndex: number, barStartTime: number, cutoffSec?: number): void {
    if (!this.vampSpec) return;
    const events = buildVampBarEvents(barIndex, this.vampSpec);
    for (const ev of events) {
      const absStart = barStartTime + ev.timeSec;
      if (cutoffSec !== undefined && absStart >= cutoffSec - 0.005) {
        continue;
      }
      const maxDur =
        cutoffSec !== undefined ? Math.max(0.02, cutoffSec - absStart) : ev.durationSec;
      const clippedDur = Math.min(ev.durationSec, maxDur);
      this.scheduleVoice(ev, absStart, clippedDur, "vamp");
    }
  }

  private pump(): void {
    const ctx = this.ctx;
    if (!ctx || !this.busGain) return;
    const now = ctx.currentTime;
    this.pruneFinishedVoices(now);

    if (this.mode === "vamp" && this.vampSpec) {
      const safeBpm = Math.max(20, this.vampSpec.bpm);
      const barSec = (60 / safeBpm) * this.vampSpec.beatsPerBar;
      while (this.vampNextBarTime <= now + VAMP_LOOKAHEAD_SEC) {
        this.scheduleVampBar(this.vampNextBarIndex, this.vampNextBarTime);
        this.vampNextBarIndex += 1;
        this.vampNextBarTime += barSec;
      }
      return;
    }

    if (this.mode === "carol") {
      const horizon = now + CAROL_LOOKAHEAD_SEC;
      while (this.carolCursor < this.carolEvents.length) {
        const ev = this.carolEvents[this.carolCursor];
        const absStart = this.carolStartAt + ev.timeSec;
        if (absStart > horizon) break;
        this.carolCursor += 1;
        if (absStart + ev.durationSec < now - 0.02) continue;
        this.scheduleVoice(ev, Math.max(now, absStart), ev.durationSec, "carol");
      }

      if (this.carolCursor >= this.carolEvents.length && now > this.carolEndAt + 0.25) {
        this.clearTimer();
      }
    }
  }

  private scheduleVoice(
    ev: MidiEvent,
    startTime: number,
    durationSec: number,
    tag: "vamp" | "carol",
  ): void {
    const ctx = this.ctx;
    const bus = this.duckGain ?? this.busGain;
    if (!ctx || !bus) return;

    if (ev.instrument === "sleigh") {
      if (!this.sleighBells) return;
      this.scheduleSleigh(ctx, bus, startTime, ev.velocity, tag);
    } else if (ev.instrument === "celesta") {
      this.scheduleCelesta(ctx, bus, startTime, durationSec, ev.midi, ev.velocity, tag);
    } else if (ev.instrument === "bass") {
      this.scheduleBass(ctx, bus, startTime, durationSec, ev.midi, ev.velocity, tag);
    } else if (ev.instrument === "metronome") {
      this.scheduleMetronome(ctx, bus, startTime, durationSec, ev.midi, ev.velocity, tag);
    } else {
      this.scheduleOrgan(ctx, bus, startTime, durationSec, ev.midi, ev.velocity, tag);
    }
  }

  private registerVoice(
    voice: ActiveVoice,
    primary: { onended?: ((...args: never[]) => unknown) | null },
  ): void {
    this.activeVoices.add(voice);
    primary.onended = () => {
      voice.disconnect();
      this.activeVoices.delete(voice);
    };
  }

  private scheduleOrgan(
    ctx: AudioContext,
    bus: GainNode,
    startTime: number,
    durationSec: number,
    midi: number,
    velocity: number,
    tag: "vamp" | "carol",
  ): void {
    const freq = midiToHz(midi);
    const tri = ctx.createOscillator();
    tri.type = "triangle";
    tri.frequency.value = freq;

    const sq = ctx.createOscillator();
    sq.type = "square";
    sq.frequency.value = freq;

    const sqGain = ctx.createGain();
    sqGain.gain.value = 0.22;

    const voiceGain = ctx.createGain();
    const peak = 0.045 * velocity;
    const release = Math.min(0.05, Math.max(0.02, durationSec * 0.25));
    const sustainEnd = Math.max(startTime + 0.015, startTime + durationSec - release);
    const endTime = startTime + durationSec + 0.04;

    setParamValueAt(voiceGain.gain, 0.0001, startTime);
    rampParamLinear(voiceGain.gain, peak, startTime + 0.012);
    setParamValueAt(voiceGain.gain, peak * 0.88, sustainEnd);
    rampParamLinear(voiceGain.gain, 0.0001, endTime);

    const filter =
      typeof ctx.createBiquadFilter === "function" ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = "lowpass";
      filter.frequency.value = 1600;
      tri.connect(filter);
      sq.connect(sqGain);
      sqGain.connect(filter);
      filter.connect(voiceGain);
    } else {
      tri.connect(voiceGain);
      sq.connect(sqGain);
      sqGain.connect(voiceGain);
    }
    voiceGain.connect(bus);

    tri.start(startTime);
    sq.start(startTime);
    tri.stop(endTime + 0.01);
    sq.stop(endTime + 0.01);

    this.registerVoice(
      {
        startTime,
        endTime: endTime + 0.01,
        tag,
        voiceGain,
        stopAt: (when) => {
          try {
            tri.stop(when);
          } catch {
            // already stopped
          }
          try {
            sq.stop(when);
          } catch {
            // already stopped
          }
        },
        disconnect: () => {
          try {
            tri.disconnect();
            sq.disconnect();
            sqGain.disconnect();
            filter?.disconnect();
            voiceGain.disconnect();
          } catch {
            // ignore
          }
        },
      },
      tri,
    );
  }

  private scheduleCelesta(
    ctx: AudioContext,
    bus: GainNode,
    startTime: number,
    durationSec: number,
    midi: number,
    velocity: number,
    tag: "vamp" | "carol",
  ): void {
    const freq = midiToHz(midi);
    const fund = ctx.createOscillator();
    fund.type = "sine";
    fund.frequency.value = freq;

    const bell = ctx.createOscillator();
    bell.type = "sine";
    bell.frequency.value = freq * 3;

    const bellGain = ctx.createGain();
    bellGain.gain.value = 0.16;

    const voiceGain = ctx.createGain();
    const peak = 0.05 * velocity;
    const decayDur = Math.max(0.16, Math.min(0.65, durationSec));
    const endTime = startTime + decayDur + 0.02;

    setParamValueAt(voiceGain.gain, 0.0001, startTime);
    rampParamLinear(voiceGain.gain, peak, startTime + 0.002);
    rampParamExp(voiceGain.gain, 0.0001, endTime);

    fund.connect(voiceGain);
    bell.connect(bellGain);
    bellGain.connect(voiceGain);
    voiceGain.connect(bus);

    fund.start(startTime);
    bell.start(startTime);
    fund.stop(endTime + 0.01);
    bell.stop(endTime + 0.01);

    this.registerVoice(
      {
        startTime,
        endTime: endTime + 0.01,
        tag,
        voiceGain,
        stopAt: (when) => {
          try {
            fund.stop(when);
          } catch {
            // already stopped
          }
          try {
            bell.stop(when);
          } catch {
            // already stopped
          }
        },
        disconnect: () => {
          try {
            fund.disconnect();
            bell.disconnect();
            bellGain.disconnect();
            voiceGain.disconnect();
          } catch {
            // ignore
          }
        },
      },
      fund,
    );
  }

  private scheduleBass(
    ctx: AudioContext,
    bus: GainNode,
    startTime: number,
    durationSec: number,
    midi: number,
    velocity: number,
    tag: "vamp" | "carol",
  ): void {
    const freq = midiToHz(midi);
    const tri = ctx.createOscillator();
    tri.type = "triangle";
    tri.frequency.value = freq;

    const saw = ctx.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = freq;

    const sawGain = ctx.createGain();
    sawGain.gain.value = 0.25;

    const voiceGain = ctx.createGain();
    const peak = 0.09 * velocity;
    const release = Math.min(0.045, Math.max(0.02, durationSec * 0.22));
    const sustainEnd = Math.max(startTime + 0.02, startTime + durationSec - release);
    const endTime = startTime + durationSec + 0.03;

    setParamValueAt(voiceGain.gain, 0.0001, startTime);
    rampParamLinear(voiceGain.gain, peak, startTime + 0.008);
    rampParamLinear(voiceGain.gain, peak * 0.72, sustainEnd);
    rampParamLinear(voiceGain.gain, 0.0001, endTime);

    const filter =
      typeof ctx.createBiquadFilter === "function" ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = "lowpass";
      filter.frequency.value = 420;
      tri.connect(filter);
      saw.connect(sawGain);
      sawGain.connect(filter);
      filter.connect(voiceGain);
    } else {
      tri.connect(voiceGain);
      saw.connect(sawGain);
      sawGain.connect(voiceGain);
    }
    voiceGain.connect(bus);

    tri.start(startTime);
    saw.start(startTime);
    tri.stop(endTime + 0.01);
    saw.stop(endTime + 0.01);

    this.registerVoice(
      {
        startTime,
        endTime: endTime + 0.01,
        tag,
        voiceGain,
        stopAt: (when) => {
          try {
            tri.stop(when);
          } catch {
            // already stopped
          }
          try {
            saw.stop(when);
          } catch {
            // already stopped
          }
        },
        disconnect: () => {
          try {
            tri.disconnect();
            saw.disconnect();
            sawGain.disconnect();
            filter?.disconnect();
            voiceGain.disconnect();
          } catch {
            // ignore
          }
        },
      },
      tri,
    );
  }

  private scheduleSleigh(
    ctx: AudioContext,
    bus: GainNode,
    startTime: number,
    velocity: number,
    tag: "vamp" | "carol",
  ): void {
    const noise = this.noiseBuffer ?? createNoiseBuffer(ctx);
    this.noiseBuffer = noise;

    const src = ctx.createBufferSource();
    src.buffer = noise;

    const voiceGain = ctx.createGain();
    const peak = 0.032 * velocity;
    const endTime = startTime + 0.062;

    setParamValueAt(voiceGain.gain, 0.0001, startTime);
    rampParamLinear(voiceGain.gain, peak, startTime + 0.003);
    rampParamExp(voiceGain.gain, 0.0001, endTime);

    const filter =
      typeof ctx.createBiquadFilter === "function" ? ctx.createBiquadFilter() : null;
    if (filter) {
      filter.type = "bandpass";
      filter.frequency.value = 7200;
      filter.Q.value = 4;
      src.connect(filter);
      filter.connect(voiceGain);
    } else {
      src.connect(voiceGain);
    }
    voiceGain.connect(bus);

    src.start(startTime);
    src.stop(endTime + 0.015);

    this.registerVoice(
      {
        startTime,
        endTime: endTime + 0.015,
        tag,
        voiceGain,
        stopAt: (when) => {
          try {
            src.stop(when);
          } catch {
            // already stopped
          }
        },
        disconnect: () => {
          try {
            src.disconnect();
            filter?.disconnect();
            voiceGain.disconnect();
          } catch {
            // ignore
          }
        },
      },
      src,
    );
  }

  private scheduleMetronome(
    ctx: AudioContext,
    bus: GainNode,
    startTime: number,
    durationSec: number,
    midi: number,
    velocity: number,
    tag: "vamp" | "carol",
  ): void {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = midiToHz(midi);

    const voiceGain = ctx.createGain();
    const peak = 0.18 * velocity;
    const decayDur = Math.max(0.045, Math.min(0.08, durationSec));
    const endTime = startTime + decayDur + 0.01;

    setParamValueAt(voiceGain.gain, 0.0001, startTime);
    rampParamLinear(voiceGain.gain, peak, startTime + 0.002);
    rampParamExp(voiceGain.gain, 0.0001, endTime);

    osc.connect(voiceGain);
    voiceGain.connect(bus);

    osc.start(startTime);
    osc.stop(endTime + 0.01);

    this.registerVoice(
      {
        startTime,
        endTime: endTime + 0.01,
        tag,
        voiceGain,
        stopAt: (when) => {
          try {
            osc.stop(when);
          } catch {
            // already stopped
          }
        },
        disconnect: () => {
          try {
            osc.disconnect();
            voiceGain.disconnect();
          } catch {
            // ignore
          }
        },
      },
      osc,
    );
  }
}
