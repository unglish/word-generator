import { createSeededRng, toNarrowIpa } from "../../dist/index.js";
import { GrammarError, type Lexicon } from "../grammar/index.js";
import type {
  BodyMix,
  Gesture,
  Plan,
  PlannedSegment,
  SungNote,
  Syllable as ChimeraSyllable,
} from "../vocal/chimera/wasm/types.ts";
import { AULD_LANG_SYNE_GRAMMAR } from "../nye/auldLangSyne.ts";
import { castFamilies, type Roots } from "../nye/families.ts";
import {
  CAROL_BY_ID,
  CAROL_INDEX_BY_ID,
  VOICE_BY_ID,
  resolvePartOctaveShift,
  type CarolDef,
  type CarolNote,
  type CarolSection,
  type VoicePartId,
  type VoicePreset,
} from "./carols.ts";
import { composeSolemnDedication } from "./dedication.ts";
import { editionOfSong } from "./edition.ts";
import {
  FUNCTION_WORD_PHONETICS,
  YULE_FOLKLORE_GRAMMAR,
  YULE_GRAMMAR,
  functionWordToChimeraSyllable,
  getYuleLexicon,
  soundToChimeraSyllable,
  writeYuleGrammar,
  type GrammarToken,
} from "./grammar.ts";
import type { YuleParams } from "./state.ts";

export interface TimedCarolNote {
  readonly note: SungNote;
  readonly startSec: number;
  readonly endSec: number;
  readonly lineIndex: number;
  readonly wordIndex: number;
  readonly syllableIndex: number;
}

export interface CarolWordSyllable {
  readonly text: string;
  readonly noteIndex: number;
}

export interface CarolWord {
  readonly written: string;
  readonly ipa: string;
  readonly syllables: readonly CarolWordSyllable[];
}

export interface CarolLine {
  readonly words: readonly CarolWord[];
  readonly ipa: string;
  readonly refrain: boolean;
  readonly section?: CarolSection;
  readonly startSec: number;
  readonly endSec: number;
  readonly restAfterSec: number;
}

export interface FolkloreSpecimen {
  readonly feastName: string;
  readonly feastIpa: string;
  readonly dishName: string;
  readonly dishIpa: string;
  readonly dishNote: string;
  readonly decree: string;
  readonly decreeOpener: string;
  readonly decreeCloser: string;
  readonly decreeSpeakIpa: string;
  readonly honorific: string;
  readonly honorificIpa: string;
}

export interface LexiconUsageStats {
  readonly inventedCount: number;
  readonly uniqueInvented: number;
}

/** A bar of the carol, from its first beat. */
export interface CarolBar {
  readonly startSec: number;
  readonly beats: number;
}

export interface YuleBroadsheet {
  readonly params: YuleParams;
  readonly carol: CarolDef;
  readonly voice: VoicePreset;
  readonly bpm: number;
  readonly vibrato: number;
  readonly durationSec: number;
  readonly bars: readonly CarolBar[];
  readonly lines: readonly CarolLine[];
  readonly notes: readonly TimedCarolNote[];
  readonly partNotes: Readonly<Record<VoicePartId, readonly TimedCarolNote[]>>;
  readonly folklore: FolkloreSpecimen;
  readonly lexiconStats: LexiconUsageStats;
}

interface LexiconFormShape {
  readonly text: string;
  readonly ipa: string;
  readonly stress: string;
  readonly sounds: readonly (readonly [readonly string[], readonly string[]])[];
}

interface LexiconEntryShape {
  readonly id: string;
  readonly class: string;
  readonly suffix?: string | null;
  readonly forms: Readonly<Record<string, LexiconFormShape | undefined>>;
}

function capitalize(text: string): string {
  if (!text) return text;
  return text[0].toUpperCase() + text.slice(1);
}

function lowercaseFirst(text: string): string {
  if (!text) return text;
  return text[0].toLowerCase() + text.slice(1);
}

function deriveSeed(baseSeed: number, carolIndex: number, morph: boolean, salt: number): number {
  const mixed =
    Math.imul(baseSeed ^ 0x9e3779b9, 2654435761) ^
    Math.imul(carolIndex + 1, 2246822519) ^
    Math.imul(morph ? 3 : 1, 3266489917) ^
    Math.imul(salt, 668265263);
  return (mixed >>> 0) || 1;
}

function splitWordForDisplay(word: string, count: number): string[] {
  if (count <= 1 || word.length <= 1) return [word];

  const vowelRuns: { start: number; end: number }[] = [];
  const vowelRe = /[aeiouy]+/gi;
  let match: RegExpExecArray | null = vowelRe.exec(word);
  while (match !== null) {
    vowelRuns.push({ start: match.index, end: match.index + match[0].length });
    match = vowelRe.exec(word);
  }

  if (vowelRuns.length >= count) {
    const cuts: number[] = [];
    for (let i = 0; i < count - 1; i += 1) {
      const leftIdx = Math.floor(((i + 1) * vowelRuns.length) / count) - 1;
      const rightIdx = Math.min(vowelRuns.length - 1, leftIdx + 1);
      const gapStart = vowelRuns[leftIdx].end;
      const gapEnd = vowelRuns[rightIdx].start;
      const gapLen = gapEnd - gapStart;
      const cut = gapLen <= 1 ? gapStart : gapStart + Math.floor(gapLen / 2);
      const prev = cuts[cuts.length - 1] ?? 0;
      cuts.push(Math.max(prev + 1, Math.min(word.length - (count - 1 - i), cut)));
    }
    const slices: string[] = [];
    let pos = 0;
    for (const cut of cuts) {
      slices.push(word.slice(pos, cut));
      pos = cut;
    }
    slices.push(word.slice(pos));
    if (slices.every((part) => part.length > 0)) {
      return slices;
    }
  }

  const fallback: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const start = Math.round((i * word.length) / count);
    const end = Math.round(((i + 1) * word.length) / count);
    fallback.push(word.slice(start, Math.max(start + 1, end)));
  }
  return fallback;
}

const CONSONANT_SUFFIX = /^[^aeiouy]/;

/** Splits "kindness" where the word was joined, not in the middle of its consonants. */
function splitDerivedWord(word: string, entry: LexiconEntryShape | undefined, roots: Roots | undefined): string[] | undefined {
  const suffix = entry && roots?.has(entry.id) ? entry.suffix : undefined;
  if (!suffix || !CONSONANT_SUFFIX.test(suffix) || !word.endsWith(suffix)) return undefined;
  return [word.slice(0, -suffix.length), suffix];
}

function splitTokensIntoLines(tokens: readonly GrammarToken[]): GrammarToken[][] {
  const lines: GrammarToken[][] = [[]];
  for (const token of tokens) {
    if (token.before.includes("\n") && lines[lines.length - 1].length > 0) {
      lines.push([]);
    }
    lines[lines.length - 1].push(token);
  }
  return lines.filter((line) => line.length > 0);
}

function joinTokensWithTitleCase(tokens: readonly GrammarToken[]): string {
  return tokens
    .map((token, index) => {
      const text = token.kind === "invented" ? capitalize(token.text) : token.text;
      return (index > 0 ? token.before : "") + text;
    })
    .join("");
}

function collectInventedIpa(lexicon: Lexicon, tokens: readonly GrammarToken[]): string[] {
  const out: string[] = [];
  for (const token of tokens) {
    if (token.kind !== "invented" || !token.entry) continue;
    const entry = lexicon.get(token.entry) as LexiconEntryShape | undefined;
    const form = entry?.forms[token.form ?? "base"] ?? entry?.forms.base;
    if (form?.ipa) out.push(form.ipa);
  }
  return out;
}

export function effectiveCustomRecipient(params: Pick<YuleParams, "audience" | "to">): string {
  return params.audience === "custom" ? params.to.trim() : "";
}

export function formatDecreeText(
  opener: string,
  closer: string,
  feastName: string,
  honorific: string,
  to: string,
): string {
  const closerClause = lowercaseFirst(closer);
  return to
    ? `${opener}, ${to} is hereby proclaimed ${honorific} for ${feastName}, and ${closerClause}`
    : `${opener}, every household observing ${feastName} under the ${honorific} ${closerClause}`;
}

function buildFolklore(
  params: YuleParams,
  lexicon: Lexicon,
  carolIndex: number,
  emblemId: string,
  uniqueInventedIds: Set<string>,
): { readonly folklore: FolkloreSpecimen; readonly inventedUses: number } {
  const names = { emblem: emblemId };
  const feastRes = writeYuleGrammar(lexicon, YULE_FOLKLORE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 31),
    start: "feast",
    names,
  });
  const honorificRes = writeYuleGrammar(lexicon, YULE_FOLKLORE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 43),
    start: "honorific",
    names,
  });
  const dishRes = writeYuleGrammar(lexicon, YULE_FOLKLORE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 59),
    start: "dish",
    names,
  });
  const dishNoteRes = writeYuleGrammar(lexicon, YULE_FOLKLORE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 71),
    start: "dishNote",
    names,
  });
  const openerRes = writeYuleGrammar(lexicon, YULE_FOLKLORE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 83),
    start: "decreeOpener",
    names,
  });
  const closerRes = writeYuleGrammar(lexicon, YULE_FOLKLORE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 97),
    start: "decreeCloser",
    names,
  });

  let inventedUses = 0;
  for (const res of [feastRes, honorificRes, dishRes, dishNoteRes, closerRes]) {
    for (const token of res.tokens) {
      if (token.kind === "invented" && token.entry) {
        inventedUses += 1;
        uniqueInventedIds.add(token.entry);
      }
    }
  }

  const feastName = joinTokensWithTitleCase(feastRes.tokens);
  const honorific = joinTokensWithTitleCase(honorificRes.tokens);
  const dishName = dishRes.text;
  const dishNote = dishNoteRes.text;

  const feastIpas = collectInventedIpa(lexicon, feastRes.tokens);
  const honorificIpas = collectInventedIpa(lexicon, honorificRes.tokens);
  const dishIpas = collectInventedIpa(lexicon, dishRes.tokens);
  const closerIpas = collectInventedIpa(lexicon, closerRes.tokens);

  const feastIpa = `/${feastIpas.join(" ")}/`;
  const honorificIpa = `/${honorificIpas.join(" ")}/`;
  const dishIpa = `/${dishIpas.join(" ")}/`;

  const decreeOpener = openerRes.text;
  const decreeCloser = closerRes.text;
  const decree = formatDecreeText(
    decreeOpener,
    decreeCloser,
    feastName,
    honorific,
    effectiveCustomRecipient(params),
  );

  const decreeSpeakIpa = [...feastIpas, ...dishIpas, ...honorificIpas, ...closerIpas]
    .map((ipa) => toNarrowIpa(ipa))
    .filter((ipa) => ipa.length > 0)
    .join(" | ");

  return {
    folklore: {
      feastName,
      feastIpa,
      dishName,
      dishIpa,
      dishNote,
      decree,
      decreeOpener,
      decreeCloser,
      decreeSpeakIpa,
      honorific,
      honorificIpa,
    },
    inventedUses,
  };
}

function pickRefrainEntry(lexicon: Lexicon, seed: number): LexiconEntryShape {
  const rng = createSeededRng(seed);
  const picked =
    (lexicon.pick({ class: "noun", needs: [{ syllables: 1 }] }, rng) as LexiconEntryShape | undefined) ??
    (lexicon.pick({ class: "verb", needs: [{ syllables: 1 }] }, rng) as LexiconEntryShape | undefined) ??
    (lexicon.pick({ class: "adjective", needs: [{ syllables: 1 }] }, rng) as LexiconEntryShape | undefined) ??
    (lexicon.entries("noun")[0] as LexiconEntryShape);
  return picked;
}

function pickEmblemId(
  lexicon: Lexicon,
  carolNames: Readonly<Record<string, string>>,
): string {
  for (const id of Object.values(carolNames)) {
    const entry = lexicon.get(id) as LexiconEntryShape | undefined;
    if (entry && entry.class === "noun") {
      return entry.id;
    }
  }
  const fallback = lexicon.entries("noun")[0] as LexiconEntryShape;
  return fallback.id;
}

export function buildYuleBroadsheet(params: YuleParams): YuleBroadsheet {
  try {
    return buildFromLexicon(params, getYuleLexicon(params.seed, params.morph));
  } catch (error) {
    // A verse can need more distinct forms of a given length than this seed
    // supplied. Retry only that case, preserving every already playable link.
    if (!(error instanceof GrammarError) || !error.message.startsWith("The lexicon has no unused ")) {
      throw error;
    }
    return buildFromLexicon(params, getYuleLexicon(params.seed, params.morph, "expanded"));
  }
}

function buildFromLexicon(params: YuleParams, coined: Lexicon): YuleBroadsheet {
  const carol = CAROL_BY_ID[params.carol];
  const voice = VOICE_BY_ID[params.voice];
  const carolIndex = CAROL_INDEX_BY_ID[params.carol];

  // Auld Lang Syne also sings words made from its other words, as "kindness" is from "kind".
  const families = params.carol === "auld"
    ? castFamilies(coined, deriveSeed(params.seed, carolIndex, params.morph, 7))
    : undefined;
  const lexicon = families?.lexicon ?? coined;
  const carolResult = writeYuleGrammar(lexicon, families ? AULD_LANG_SYNE_GRAMMAR : YULE_GRAMMAR, {
    seed: deriveSeed(params.seed, carolIndex, params.morph, 11),
    start: params.carol,
    ...(families ? { names: families.names } : {}),
  });

  const grammarLines = splitTokensIntoLines(carolResult.tokens);

  const bpm = Math.max(48, Math.round(carol.bpm * voice.tempoScale));
  const vibrato = Number((carol.vibrato * voice.vibratoScale).toFixed(2));
  const secPerBeat = 60 / bpm;

  const hasRefrain = carol.phrases.some((phrase) => phrase.refrain);
  const refrainEntry = hasRefrain
    ? pickRefrainEntry(lexicon, deriveSeed(params.seed, carolIndex, params.morph, 19))
    : null;

  const trebleShift = resolvePartOctaveShift(params.choir, "treble", voice);
  const leadShift = resolvePartOctaveShift(params.choir, "lead", voice);
  const bassShift = resolvePartOctaveShift(params.choir, "bass", voice);

  const lines: CarolLine[] = [];
  const trebleNotes: TimedCarolNote[] = [];
  const leadNotes: TimedCarolNote[] = [];
  const bassNotes: TimedCarolNote[] = [];

  const uniqueInventedIds = new Set<string>();
  let inventedCount = 0;

  // A carol that opens on a pickup starts with the rest of that first bar.
  const firstPickup = carol.phrases[0]?.pickupBeats ?? 0;
  const firstBar = carol.phrases[0]?.bars?.[0] ?? carol.backing.beatsPerBar;
  let cursorSec = firstPickup > 0 ? (firstBar - firstPickup) * secPerBeat : 0;
  let grammarLineCursor = 0;
  const tokensByLine: (readonly GrammarToken[])[] = [];

  const pushTripleNote = (
    phraseNotes: readonly CarolNote[],
    phraseUpper: readonly CarolNote[],
    phraseBass: readonly CarolNote[],
    noteOffset: number,
    syl: ChimeraSyllable,
    lineIndex: number,
    wordIndex: number,
    syllableIndex: number,
  ): number => {
    const [rawLeadMidi, beats] = phraseNotes[noteOffset];
    const [rawUpperMidi] = phraseUpper[noteOffset];
    const [rawBassMidi] = phraseBass[noteOffset];
    const noteIndex = leadNotes.length;
    const startSec = cursorSec;
    const endSec = cursorSec + beats * secPerBeat;
    cursorSec = endSec;

    trebleNotes.push({
      note: { midi: rawUpperMidi + trebleShift, beats, syl },
      startSec,
      endSec,
      lineIndex,
      wordIndex,
      syllableIndex,
    });
    leadNotes.push({
      note: { midi: rawLeadMidi + leadShift, beats, syl },
      startSec,
      endSec,
      lineIndex,
      wordIndex,
      syllableIndex,
    });
    bassNotes.push({
      note: { midi: rawBassMidi + bassShift, beats, syl },
      startSec,
      endSec,
      lineIndex,
      wordIndex,
      syllableIndex,
    });
    return noteIndex;
  };

  carol.phrases.forEach((phrase, lineIndex) => {
    const lineStartSec = cursorSec;
    const words: CarolWord[] = [];
    const ipaParts: string[] = [];

    if (phrase.refrain && refrainEntry) {
      const baseForm = refrainEntry.forms.base!;
      const baseText = baseForm.text;
      const [onset, rime] = baseForm.sounds[0] ?? [[], ["ə"]];
      const total = phrase.notes.length;
      const groupSizes = total === 9 ? [5, 4] : [total];
      let noteOffset = 0;

      uniqueInventedIds.add(refrainEntry.id);

      groupSizes.forEach((groupSize, groupIndex) => {
        const isLastGroup = groupIndex === groupSizes.length - 1;
        const groupSyllables: CarolWordSyllable[] = [];
        const groupPieces: string[] = [];

        for (let i = 0; i < groupSize; i += 1) {
          const isFirstOverall = groupIndex === 0 && i === 0;
          const isLastInGroup = i === groupSize - 1;
          const rawLabel = isFirstOverall ? capitalize(baseText) : baseText;
          const suffix = isLastInGroup ? (isLastGroup ? "" : ",") : "-";
          const label = `${rawLabel}${suffix}`;
          const syl = soundToChimeraSyllable(
            onset,
            rime,
            rawLabel,
            true,
            isLastGroup && isLastInGroup,
          );
          const noteIndex = pushTripleNote(
            phrase.notes,
            phrase.upper,
            phrase.bass,
            noteOffset,
            syl,
            lineIndex,
            groupIndex,
            i,
          );
          groupSyllables.push({ text: label, noteIndex });
          groupPieces.push(label);
          ipaParts.push(baseForm.ipa);
          inventedCount += 1;
          noteOffset += 1;
        }

        words.push({
          written: groupPieces.join(""),
          ipa: baseForm.ipa,
          syllables: groupSyllables,
        });
      });
    } else {
      // A repeated chorus sings the words its first time had.
      let lineTokens: readonly GrammarToken[];
      if (phrase.repeatsLine !== undefined) {
        lineTokens = tokensByLine[phrase.repeatsLine] ?? [];
      } else {
        lineTokens = grammarLines[grammarLineCursor] ?? [];
        grammarLineCursor += 1;
      }
      tokensByLine[lineIndex] = lineTokens;

      const wordTokens = lineTokens.filter((token) => token.kind !== "punctuation");
      const lastWordToken = wordTokens[wordTokens.length - 1];
      let noteOffset = 0;

      for (const token of lineTokens) {
        if (token.kind === "punctuation") {
          const prevWord = words[words.length - 1];
          if (prevWord && prevWord.syllables.length > 0) {
            const lastIdx = prevWord.syllables.length - 1;
            const updatedSyls = prevWord.syllables.map((syl, idx) =>
              idx === lastIdx ? { ...syl, text: `${syl.text}${token.text}` } : syl,
            );
            words[words.length - 1] = {
              ...prevWord,
              written: `${prevWord.written}${token.text}`,
              syllables: updatedSyls,
            };
          }
          continue;
        }

        const wordIndex = words.length;
        const isFirstWord = wordIndex === 0;
        const isLastWord = token === lastWordToken;
        const displayText = isFirstWord ? capitalize(token.text) : token.text;

        if (token.kind === "function") {
          const key = token.text.toLowerCase();
          const phon = FUNCTION_WORD_PHONETICS[key];
          if (!phon) {
            throw new Error(`Missing FUNCTION_WORD_PHONETICS entry for "${key}"`);
          }
          const wordSyllables: CarolWordSyllable[] = [];
          phon.syllables.forEach((phonSyl, sylIdx) => {
            const sylText =
              isFirstWord && sylIdx === 0 ? capitalize(phonSyl.text) : phonSyl.text;
            const isWordEnd = sylIdx === phon.syllables.length - 1;
            const syl = functionWordToChimeraSyllable(
              phonSyl,
              sylText,
              isWordEnd,
              isLastWord && isWordEnd,
            );
            const noteIndex = pushTripleNote(
              phrase.notes,
              phrase.upper,
              phrase.bass,
              noteOffset,
              syl,
              lineIndex,
              wordIndex,
              sylIdx,
            );
            wordSyllables.push({ text: sylText, noteIndex });
            noteOffset += 1;
          });

          words.push({
            written: displayText,
            ipa: phon.ipa,
            syllables: wordSyllables,
          });
          ipaParts.push(phon.ipa);
        } else if (token.kind === "invented") {
          const sounds = token.sounds ?? [];
          const entry = token.entry
            ? (lexicon.get(token.entry) as LexiconEntryShape | undefined)
            : undefined;
          const slices = splitDerivedWord(displayText, entry, families?.roots)
            ?? splitWordForDisplay(displayText, Math.max(1, sounds.length));
          const form = entry?.forms[token.form ?? "base"] ?? entry?.forms.base;
          const ipa = form?.ipa ?? "";

          if (token.entry) {
            uniqueInventedIds.add(token.entry);
            inventedCount += 1;
          }

          const wordSyllables: CarolWordSyllable[] = [];
          slices.forEach((slice, sylIdx) => {
            const [onset, rime] = sounds[Math.min(sylIdx, sounds.length - 1)] ?? [[], ["ə"]];
            const isWordEnd = sylIdx === slices.length - 1;
            const syl = soundToChimeraSyllable(
              onset,
              rime,
              slice,
              isWordEnd,
              isLastWord && isWordEnd,
            );
            const noteIndex = pushTripleNote(
              phrase.notes,
              phrase.upper,
              phrase.bass,
              noteOffset,
              syl,
              lineIndex,
              wordIndex,
              sylIdx,
            );
            wordSyllables.push({ text: slice, noteIndex });
            noteOffset += 1;
          });

          words.push({
            written: displayText,
            ipa,
            syllables: wordSyllables,
          });
          if (ipa) ipaParts.push(ipa);
        }
      }
    }

    const lineEndSec = cursorSec;
    const restAfterSec = (phrase.restAfterBeats ?? 0) * secPerBeat;
    cursorSec += restAfterSec;

    lines.push({
      words,
      ipa: `/${ipaParts.join(" ")}/`,
      refrain: Boolean(phrase.refrain),
      ...(phrase.section ? { section: phrase.section } : {}),
      startSec: lineStartSec,
      endSec: lineEndSec,
      restAfterSec,
    });
  });

  const emblemId = pickEmblemId(lexicon, carolResult.names);
  const { folklore, inventedUses } = buildFolklore(
    params,
    lexicon,
    carolIndex,
    emblemId,
    uniqueInventedIds,
  );
  inventedCount += inventedUses;

  return {
    params,
    carol,
    voice,
    bpm,
    vibrato,
    durationSec: cursorSec,
    bars: carolBars(carol, secPerBeat),
    lines,
    notes: leadNotes,
    partNotes: {
      treble: trebleNotes,
      lead: leadNotes,
      bass: bassNotes,
    },
    folklore,
    lexiconStats: {
      inventedCount,
      uniqueInvented: uniqueInventedIds.size,
    },
  };
}

/**
 * The bars of a carol in order. Each phrase fills whole bars, counting from
 * its first bar line to the next phrase's, and names their lengths when they
 * are not the carol's usual bar.
 */
export function carolBars(carol: CarolDef, secPerBeat: number): CarolBar[] {
  const bars: CarolBar[] = [];
  const meter = carol.backing.beatsPerBar;
  const phrases = carol.phrases;
  const firstPickup = phrases[0]?.pickupBeats ?? 0;
  let beat = 0;
  if (firstPickup > 0) {
    const first = phrases[0].bars?.[0] ?? meter;
    bars.push({ startSec: 0, beats: first });
    beat = first;
  }
  phrases.forEach((phrase, i) => {
    const sung = phrase.notes.reduce((sum, [, beats]) => sum + beats, 0);
    const held =
      sung - (phrase.pickupBeats ?? 0) + (phrase.restAfterBeats ?? 0) + (phrases[i + 1]?.pickupBeats ?? 0);
    const lengths = phrase.bars ?? Array.from({ length: Math.round(held / meter) }, () => meter);
    for (const beats of lengths) {
      bars.push({ startSec: beat * secPerBeat, beats });
      beat += beats;
    }
  });
  return bars;
}

export function planChoirPart(
  planSong: typeof import("../vocal/chimera/wasm/engine.ts").planSong,
  partNotes: readonly TimedCarolNote[],
  options: { readonly body: BodyMix; readonly bpm: number; readonly vibrato: number },
): Plan {
  if (partNotes.length === 0) {
    return { gestures: [], segments: [], end: 0 };
  }

  const groups: TimedCarolNote[][] = [];
  for (const entry of partNotes) {
    const currentGroup = groups[groups.length - 1];
    const prevEntry = currentGroup?.[currentGroup.length - 1];
    const samePhrase = currentGroup && currentGroup[0].lineIndex === entry.lineIndex;
    const continuousWithPrev = prevEntry !== undefined && entry.startSec - prevEntry.endSec <= 1e-4;
    if (currentGroup && (samePhrase || continuousWithPrev)) {
      currentGroup.push(entry);
    } else {
      groups.push([entry]);
    }
  }

  const gestures: Gesture[] = [];
  const segments: PlannedSegment[] = [];
  let end = partNotes[partNotes.length - 1].endSec;

  for (const group of groups) {
    const phrasePlan = planSong(
      group.map((entry) => entry.note),
      {
        body: options.body,
        bpm: options.bpm,
        t0: group[0].startSec,
        vibrato: options.vibrato,
      },
    );
    gestures.push(...phrasePlan.gestures);
    segments.push(...phrasePlan.segments);
    if (phrasePlan.end > end) {
      end = phrasePlan.end;
    }
  }

  return { gestures, segments, end };
}

export function withSheetParams(sheet: YuleBroadsheet, nextParams: YuleParams): YuleBroadsheet {
  return {
    ...sheet,
    params: nextParams,
    folklore: {
      ...sheet.folklore,
      decree: formatDecreeText(
        sheet.folklore.decreeOpener,
        sheet.folklore.decreeCloser,
        sheet.folklore.feastName,
        sheet.folklore.honorific,
        effectiveCustomRecipient(nextParams),
      ),
    },
  };
}

export function withSheetRecipient(sheet: YuleBroadsheet, to: string): YuleBroadsheet {
  if (sheet.params.to === to) return sheet;
  return withSheetParams(sheet, {
    ...sheet.params,
    to,
  });
}

export function formatLineText(line: CarolLine): string {
  return line.words.map((word) => word.written).join(" ");
}

export function formatShareText(sheet: YuleBroadsheet, shareUrl: string): string {
  const dedication = composeSolemnDedication(sheet.params);
  const parts: string[] = [
    `${editionOfSong(sheet.carol.id).title} · ${sheet.carol.hymnNo}, ${sheet.carol.title} (seed #${sheet.params.seed})`,
  ];
  if (dedication.bannerTarget) {
    parts.push(`Dedicated to ${dedication.bannerTarget}.`);
  }
  if (sheet.params.message || sheet.params.preset) parts.push(dedication.body);
  if (dedication.signature) {
    parts.push(`${dedication.signature}.`);
  }
  parts.push("");
  for (const line of sheet.lines) {
    parts.push(formatLineText(line));
  }
  parts.push("");
  parts.push(shareUrl);
  return parts.join("\n");
}
