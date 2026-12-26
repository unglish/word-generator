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
