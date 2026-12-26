import {
  CAROLS,
  CAROL_BY_ID,
  HEADPIECES,
  HEADPIECE_BY_ID,
  VOICES,
  VOICE_BY_ID,
  type CarolId,
  type ChoirSize,
  type HeadpieceId,
  type VoiceId,
} from "./carols.ts";
import {
  AUDIENCE_BY_ID,
  WISH_BY_ID,
  YEAR_TONE_BY_ID,
  type AudienceId,
  type WishId,
  type YearToneId,
} from "./dedication.ts";

export interface YuleParams {
  readonly seed: number;
  readonly carol: CarolId;
  readonly choir: ChoirSize;
  readonly voice: VoiceId;
  readonly hat: HeadpieceId;
  readonly to: string;
  readonly audience: AudienceId;
  readonly year: YearToneId;
  readonly wish: WishId;
  readonly from: string;
  readonly morph: boolean;
  readonly snow: boolean;
  readonly backing: boolean;
}

export const MIN_YULE_SEED = 1;
export const MAX_YULE_SEED = 999_999_999;
export const MAX_RECIPIENT_LENGTH = 40;
export const MAX_SENDER_LENGTH = 32;

export const DEFAULT_YULE_PARAMS: YuleParams = Object.freeze({
  seed: 2512,
  carol: "deck",
  choir: "trio",
  voice: "baritone",
  hat: "choir",
  to: "",
  audience: "unglish",
  year: "great",
  wish: "peace",
  from: "",
  morph: true,
  snow: true,
  backing: true,
});

function isControlCode(code: number): boolean {
  return (code >= 0x00 && code <= 0x1f) || (code >= 0x7f && code <= 0x9f);
}

function sanitizeText(raw: string, maxLength: number): string {
  let cleaned = "";
  for (const ch of raw) {
    const code = ch.codePointAt(0) ?? 0;
    if (!isControlCode(code)) cleaned += ch;
  }
  return cleaned.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

export function sanitizeRecipient(raw: string): string {
  return sanitizeText(raw, MAX_RECIPIENT_LENGTH);
}

export function sanitizeSender(raw: string): string {
  return sanitizeText(raw, MAX_SENDER_LENGTH);
}

export function coerceYuleSeed(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined || raw === "") {
    return DEFAULT_YULE_PARAMS.seed;
  }
  const parsed = typeof raw === "number" ? Math.trunc(raw) : Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < MIN_YULE_SEED) {
    return DEFAULT_YULE_PARAMS.seed;
  }
  return Math.min(MAX_YULE_SEED, parsed);
}

function parseCarolId(raw: string | null): CarolId {
  if (raw && Object.prototype.hasOwnProperty.call(CAROL_BY_ID, raw)) {
    return raw as CarolId;
  }
  return DEFAULT_YULE_PARAMS.carol;
}

function parseVoiceId(raw: string | null): VoiceId {
  if (raw && Object.prototype.hasOwnProperty.call(VOICE_BY_ID, raw)) {
    return raw as VoiceId;
  }
  return DEFAULT_YULE_PARAMS.voice;
}

function parseHeadpieceId(raw: string | null): HeadpieceId {
  if (raw && Object.prototype.hasOwnProperty.call(HEADPIECE_BY_ID, raw)) {
    return raw as HeadpieceId;
  }
  return DEFAULT_YULE_PARAMS.hat;
}

function parseAudienceId(raw: string | null | undefined, to: string): AudienceId {
  if ((raw === null || raw === undefined) && to.length > 0) {
    return "custom";
  }
  if (raw && Object.prototype.hasOwnProperty.call(AUDIENCE_BY_ID, raw)) {
    return raw as AudienceId;
  }
  return DEFAULT_YULE_PARAMS.audience;
}

function parseYearToneId(raw: string | null | undefined): YearToneId {
  if (raw && Object.prototype.hasOwnProperty.call(YEAR_TONE_BY_ID, raw)) {
    return raw as YearToneId;
  }
  return DEFAULT_YULE_PARAMS.year;
}

function parseWishId(raw: string | null | undefined): WishId {
  if (raw && Object.prototype.hasOwnProperty.call(WISH_BY_ID, raw)) {
    return raw as WishId;
  }
  return DEFAULT_YULE_PARAMS.wish;
}

export function parseYuleParams(search: string): YuleParams {
  const qs = new URLSearchParams(search);
  const morphRaw = qs.get("morph");
  const morph = morphRaw !== "0" && morphRaw !== "false";
  const snowRaw = qs.get("snow");
  const snow = snowRaw !== "0" && snowRaw !== "false";
  const backingRaw = qs.get("backing");
  const backing = backingRaw !== "0" && backingRaw !== "false";
  const to = sanitizeRecipient(qs.get("to") ?? "");
  return {
    seed: coerceYuleSeed(qs.get("seed")),
    carol: parseCarolId(qs.get("carol")),
    choir: "trio",
    voice: parseVoiceId(qs.get("voice")),
    hat: parseHeadpieceId(qs.get("hat")),
    to,
    audience: parseAudienceId(qs.get("audience"), to),
    year: parseYearToneId(qs.get("year")),
    wish: parseWishId(qs.get("wish")),
    from: sanitizeSender(qs.get("from") ?? ""),
    morph,
    snow,
    backing,
  };
}

export function serializeYuleParams(params: YuleParams): string {
  const qs = new URLSearchParams();
  qs.set("seed", String(coerceYuleSeed(params.seed)));
  qs.set("carol", parseCarolId(params.carol));
  const voice = parseVoiceId(params.voice);
  if (voice !== DEFAULT_YULE_PARAMS.voice) qs.set("voice", voice);
  const hat = parseHeadpieceId(params.hat);
  if (hat !== DEFAULT_YULE_PARAMS.hat) qs.set("hat", hat);
  const to = sanitizeRecipient(params.to ?? "");
  const audience = parseAudienceId(params.audience, to);
  if (audience === "custom") {
    if (to.length > 0) qs.set("to", to);
  } else if (audience !== DEFAULT_YULE_PARAMS.audience) {
    qs.set("audience", audience);
  }
  const year = parseYearToneId(params.year);
  if (year !== DEFAULT_YULE_PARAMS.year) qs.set("year", year);
  const wish = parseWishId(params.wish);
  if (wish !== DEFAULT_YULE_PARAMS.wish) qs.set("wish", wish);
  const from = sanitizeSender(params.from ?? "");
  if (from.length > 0) qs.set("from", from);
  if (!params.morph) qs.set("morph", "0");
  if (!params.snow) qs.set("snow", "0");
  if (!params.backing) qs.set("backing", "0");
  return `?${qs.toString()}`;
}

export function randomYuleSeed(): number {
  const min = 1000;
  const span = 999_000;
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return min + (buf[0] % span);
  }
  return min + Math.floor(Math.random() * span);
}

function unitRandom(rng?: () => number): number {
  const raw = rng ? rng() : Math.random();
  if (!Number.isFinite(raw)) return 0;
  return Math.min(0.999999999999, Math.max(0, raw));
}

export function shuffleAllYuleParams(current: YuleParams, rng?: () => number): YuleParams {
  const minSeed = 1000;
  const seedSpan = 999_000;
  let nextSeed = rng
    ? minSeed + Math.floor(unitRandom(rng) * seedSpan)
    : randomYuleSeed();
  if (nextSeed === current.seed) {
    nextSeed = nextSeed >= minSeed + seedSpan - 1 ? minSeed : nextSeed + 1;
  }

  const otherCarols = CAROLS.filter((carol) => carol.id !== current.carol);
  const nextCarol = otherCarols[Math.floor(unitRandom(rng) * otherCarols.length)].id;
  const nextVoice = VOICES[Math.floor(unitRandom(rng) * VOICES.length)].id;
  const nextHat = HEADPIECES[Math.floor(unitRandom(rng) * HEADPIECES.length)].id;

  return {
    seed: nextSeed,
    carol: nextCarol,
    choir: "trio",
    voice: nextVoice,
    hat: nextHat,
    to: current.to,
    audience: current.audience,
    year: current.year,
    wish: current.wish,
    from: current.from,
    morph: current.morph,
    snow: current.snow,
    backing: current.backing,
  };
}
