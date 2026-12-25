/** Main-thread speech planning: IPA → phrases → gestural plan → worklet. */
import type { BodyMix } from "../wasm/types.ts";
import { tokenizeIpa, type Phrase } from "../wasm/engine.ts";
import { planPhrases, type Plan, type Segment } from "../wasm/engine.ts";
import { engine } from "../audio/AudioEngine.ts";
import type { Gesture } from "../wasm/types.ts";

/**
 * IPA → phrases for speaking.
 *
 * Unglish (and IPA generally) uses `.` as a *syllable* boundary, not a sentence
 * break. Splitting on `.` used to turn each syllable into its own phrase with a
 * 300ms inter-phrase pause — audible as stop-start speech on multi-syllable words.
 * Only `|?!` start a new phrase; trailing phrase pause stays 0 so a single word
 * is one continuous utterance.
 */
export function ipaToPhrases(text: string): Phrase[] {
  return text
    .split(/[|?!]+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({ segments: tokenizeIpa(p), intonation: "statement" as const, pause: 0, words: [] }));
}

export function speakPhrases(phrases: { segments: Segment[]; intonation?: "statement" | "question" | "flat"; pause?: number; words?: string[] }[], o: { body: BodyMix; rate: number; f0: number }): { plan: Plan } {
  const plan = planPhrases(phrases, { body: o.body, t0: 0, rate: o.rate, f0: o.f0 });
  engine.schedule({ gestures: plan.gestures.map((g: Gesture) => ({ ...g, targets: { ...g.targets } })), segments: plan.segments, end: plan.end });
  return { plan };
}

export function speakText(ipa: string, o: { body: BodyMix; rate: number; f0: number }): { plan: Plan } | null {
  const phrases = ipaToPhrases(ipa);
  if (!phrases.length) return null;
  return speakPhrases(phrases, o);
}

export function stopSpeaking(): void {
  engine.stopSpeech();
}
