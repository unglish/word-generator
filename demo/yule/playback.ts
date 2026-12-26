export type PlaybackMode = "carol" | "decree";

export type PlaybackState =
  | { readonly kind: "loading" }
  | { readonly kind: "ready" }
  | { readonly kind: "synthesizing"; readonly mode: PlaybackMode }
  | {
      readonly kind: "singing";
      readonly durationSec: number;
      readonly mode: PlaybackMode;
    }
  | { readonly kind: "error"; readonly message: string };

export type PlaybackKind = PlaybackState["kind"];

export const AUTOPLAY_UNLOCK_PROMPT = "Select anywhere on stage to start with sound.";

export function buildDecreeCacheKey(params: {
  readonly seed: number;
  readonly carol: string;
  readonly voice: string;
  readonly morph: boolean;
}): string {
  return `decree:${params.seed}:${params.carol}:${params.voice}:${params.morph ? 1 : 0}`;
}

export function formatIdleCarolStatus(
  carol: { readonly hymnNo: string; readonly title: string } | null | undefined,
): string {
  return carol ? `${carol.hymnNo} · ${carol.title}` : "";
}

export function parseSeedInput(raw: string, min: number, max: number): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return null;
  }
  return parsed;
}

export function buildSkipCountInSchedule(
  nowSec: number,
  bpm: number,
  beatsPerBar: 3 | 4,
): {
  readonly countInStartAt: number;
  readonly carolStartAt: number;
  readonly countInBeats: 3 | 4;
  readonly beatSec: number;
} {
  const countInStartAt = nowSec + 0.08;
  const beatSec = 60 / bpm;
  return {
    countInStartAt,
    carolStartAt: countInStartAt + beatSec * beatsPerBar,
    countInBeats: beatsPerBar,
    beatSec,
  };
}

export function canShowSkipPrelude(opts: {
  readonly state: PlaybackState;
  readonly preludeActive: boolean;
  readonly preludeSkipped: boolean;
  readonly autoplayPending: boolean;
  readonly nowSec: number;
  readonly countInStartAt: number | null;
}): boolean {
  if (opts.preludeSkipped || opts.autoplayPending) {
    return false;
  }
  if (opts.state.kind === "synthesizing" && opts.state.mode === "carol") {
    return opts.preludeActive;
  }
  if (opts.state.kind === "singing" && opts.state.mode === "carol") {
    return opts.countInStartAt !== null && opts.nowSec < opts.countInStartAt;
  }
  return false;
}

export function canStartPlayback(hasApi: boolean, kind: PlaybackKind): boolean {
  return hasApi && (kind === "ready" || kind === "singing" || kind === "error");
}

export function canTriggerPlay(kind: PlaybackKind): boolean {
  return kind !== "synthesizing";
}

export function isCurrentAction(actionId: number, currentActionId: number): boolean {
  return actionId === currentActionId;
}

export type RenderOutcome =
  | { readonly action: "ignore" }
  | { readonly action: "recover-ready"; readonly status: string }
  | { readonly action: "play"; readonly durationSec: number };

export function resolveRenderOutcome(
  actionId: number,
  currentActionId: number,
  stateKind: PlaybackKind,
  durationSec: number,
  minDurationSec = 0,
): RenderOutcome {
  if (!isCurrentAction(actionId, currentActionId) || stateKind !== "synthesizing") {
    return { action: "ignore" };
  }
  if (durationSec <= 0) {
    return {
      action: "recover-ready",
      status: "Ready to sing. Select Play carol to try again.",
    };
  }
  return {
    action: "play",
    durationSec: Math.max(minDurationSec, durationSec),
  };
}
