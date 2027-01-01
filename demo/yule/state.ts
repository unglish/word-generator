import {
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
import { YULETIDE, type Edition, type Scene } from "./edition.ts";

export { CHRISTMAS_SCENES as SCENES, type Scene } from "./edition.ts";

export type Lock = "scene" | "carol" | "voice" | "hat" | "seed";
export const MAX_MESSAGE_LENGTH = 280;
export function sanitizeMessage(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .split("")
    .filter((c) => c === "\n" || !isControlCode(c.charCodeAt(0)))
    .join("")
    .slice(0, MAX_MESSAGE_LENGTH)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
}
export interface YuleParams {
  readonly preset?: boolean;
  readonly scene?: Scene;
  readonly message?: string;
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

export function defaultParams(edition: Edition): YuleParams {
  return edition === YULETIDE
    ? DEFAULT_YULE_PARAMS
    : { ...DEFAULT_YULE_PARAMS, seed: edition.seed, carol: edition.songs[0], hat: edition.hats[0] };
}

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

export function coerceYuleSeed(raw: string | number | null | undefined, edition: Edition = YULETIDE): number {
  if (raw === null || raw === undefined || raw === "") {
    return edition.seed;
  }
  const parsed = typeof raw === "number" ? Math.trunc(raw) : Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < MIN_YULE_SEED) {
    return edition.seed;
  }
  return Math.min(MAX_YULE_SEED, parsed);
}

function parseCarolId(raw: string | null, edition: Edition): CarolId {
  return edition.songs.find((id) => id === raw) ?? edition.songs[0];
}

function parseVoiceId(raw: string | null): VoiceId {
  if (raw && Object.prototype.hasOwnProperty.call(VOICE_BY_ID, raw)) {
    return raw as VoiceId;
  }
  return DEFAULT_YULE_PARAMS.voice;
}

function parseHeadpieceId(raw: string | null, edition: Edition): HeadpieceId {
  return edition.hats.find((id) => id === raw) ?? edition.hats[0];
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

// Wire order is permanent, independent of menu order. New layouts can use a different fragment key.
// Each edition keeps its own order of songs, headpieces and scenes (edition.ts).
const CARD_VOICES = ["baritone", "alto", "chorister", "ghost", "feral"] as const;
const CARD_AUDIENCES = ["unglish", "friends", "family", "followers", "custom"] as const;
const CARD_YEARS = ["great", "hard", "strange"] as const;
const CARD_WISHES = ["peace", "courage", "together"] as const;

function cardFragment(p: YuleParams, edition: Edition): string {
  const flags =
    edition.wire.songs.indexOf(p.carol) |
    (CARD_VOICES.indexOf(p.voice) << 3) |
    (edition.wire.hats.indexOf(p.hat) << 6) |
    (edition.wire.scenes.indexOf(p.scene) << 9) |
    (CARD_AUDIENCES.indexOf(p.audience) << 12) |
    (CARD_YEARS.indexOf(p.year) << 15) |
    (CARD_WISHES.indexOf(p.wish) << 17) |
    (Number(!p.morph) << 19) |
    (Number(!p.snow) << 20) |
    (Number(!p.backing) << 21) |
    (Number(!!p.preset) << 22);
  const seed = coerceYuleSeed(p.seed, edition);
  const hash = new URLSearchParams();
  hash.set("c", flags.toString(36) + (seed === edition.seed ? "" : "." + seed.toString(36)));
  if (p.audience === "custom" && p.to) hash.set("t", sanitizeRecipient(p.to));
  if (p.from) hash.set("f", sanitizeSender(p.from));
  const message = !p.preset && sanitizeMessage(p.message ?? "");
  if (message) {
    // Non-Latin text and emoji can triple in length when percent encoded.
    const utf8 = new TextEncoder().encode(message);
    const raw = new URLSearchParams({ m: message }).toString();
    if (Math.ceil((utf8.length * 4) / 3) < raw.length - 2) {
      hash.set(
        "u",
        btoa(String.fromCharCode(...utf8))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replace(/=+$/, ""),
      );
    } else hash.set("m", message);
  }
  return "#" + hash;
}

function readCard(hash: URLSearchParams, edition: Edition): YuleParams {
  const match = /^([0-9a-z]{1,5})(?:\.([0-9a-z]{1,6}))?$/.exec(hash.get("c") ?? "");
  const flags = match ? parseInt(match[1], 36) : 0;
  const scene = edition.wire.scenes[(flags >> 9) & 7];
  const audience = CARD_AUDIENCES[(flags >> 12) & 7] ?? "unglish";
  const preset = Boolean(flags & (1 << 22));
  let message = hash.get("m") ?? "";
  const encoded = hash.get("u");
  if (encoded && encoded.length <= MAX_MESSAGE_LENGTH * 4) {
    try {
      const bytes = atob(encoded.replaceAll("-", "+").replaceAll("_", "/"));
      message = new TextDecoder("utf-8", { fatal: true }).decode(
        Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
      );
    } catch {
      // A truncated note must not prevent playback.
    }
  }
  message = sanitizeMessage(message);
  return {
    ...defaultParams(edition),
    ...(scene ? { scene } : {}),
    ...(preset ? { preset } : message ? { message } : {}),
    seed: match?.[2] ? coerceYuleSeed(parseInt(match[2], 36), edition) : edition.seed,
    carol: edition.wire.songs[flags & 7] ?? edition.songs[0],
    voice: CARD_VOICES[(flags >> 3) & 7] ?? "baritone",
    hat: edition.wire.hats[(flags >> 6) & 7] ?? "choir",
    audience,
    to: audience === "custom" ? sanitizeRecipient(hash.get("t") ?? "") : "",
    from: sanitizeSender(hash.get("f") ?? ""),
    year: CARD_YEARS[(flags >> 15) & 3] ?? "great",
    wish: CARD_WISHES[(flags >> 17) & 3] ?? "peace",
    morph: !(flags & (1 << 19)),
    snow: !(flags & (1 << 20)),
    backing: !(flags & (1 << 21)),
  };
}

export function parseYuleParams(search: string, edition: Edition = YULETIDE): YuleParams {
  const [query, fragment] = search.split("#", 2);
  const hash = new URLSearchParams(fragment);
  if (hash.has("c")) return readCard(hash, edition);
  const qs = new URLSearchParams(query);
  const morphRaw = qs.get("morph");
  const morph = morphRaw !== "0" && morphRaw !== "false";
  const snowRaw = qs.get("snow");
  const snow = snowRaw !== "0" && snowRaw !== "false";
  const backingRaw = qs.get("backing");
  const backing = backingRaw !== "0" && backingRaw !== "false";
  const to = sanitizeRecipient(qs.get("to") ?? "");
  const scene = edition.scenes.find((name) => name.toLowerCase().replace(" ", "-") === qs.get("scene"));
  const message = sanitizeMessage(hash.get("message") ?? "");
  return {
    ...(scene ? { scene } : {}),
    ...(message ? { message } : qs.has("g") ? { preset: true } : {}),
    seed: coerceYuleSeed(qs.get("seed"), edition),
    carol: parseCarolId(qs.get("carol"), edition),
    choir: "trio",
    voice: parseVoiceId(qs.get("voice")),
    hat: parseHeadpieceId(qs.get("hat"), edition),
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

export function serializeYuleParams(params: YuleParams, receiving = false, edition: Edition = YULETIDE): string {
  if (receiving) return cardFragment(params, edition);
  const qs = new URLSearchParams();
  qs.set("seed", String(coerceYuleSeed(params.seed, edition)));
  if (edition.songs.length > 1) qs.set("carol", parseCarolId(params.carol, edition));
  if (params.scene) qs.set("scene", params.scene.toLowerCase().replace(" ", "-"));
  const message = sanitizeMessage(params.message ?? "");
  // Fragments stay on the device when the browser requests the page.
  const hash = new URLSearchParams();
  if (params.preset) qs.set("g", "1");
  if (message && !params.preset) hash.set("message", message);
  const voice = parseVoiceId(params.voice);
  if (voice !== DEFAULT_YULE_PARAMS.voice) qs.set("voice", voice);
  const hat = parseHeadpieceId(params.hat, edition);
  if (hat !== DEFAULT_YULE_PARAMS.hat) qs.set("hat", hat);
  const to = sanitizeRecipient(params.to ?? "");
  const audience = parseAudienceId(params.audience, to);
  if (audience === "custom") {
    if (to.length > 0) qs.set("to", to);
    else qs.set("audience", audience);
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
  return `?${qs.toString()}${hash.size ? "#" + hash : ""}`;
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

export function shuffleAllYuleParams(
  current: YuleParams,
  rng?: () => number,
  locks: ReadonlySet<Lock> = new Set(),
  edition: Edition = YULETIDE,
): YuleParams {
  const minSeed = 1000;
  const seedSpan = 999_000;
  let nextSeed = rng ? minSeed + Math.floor(unitRandom(rng) * seedSpan) : randomYuleSeed();
  if (nextSeed === current.seed) {
    nextSeed = nextSeed >= minSeed + seedSpan - 1 ? minSeed : nextSeed + 1;
  }

  const otherCarols = edition.songs.filter((id) => id !== current.carol);
  const nextCarol = otherCarols[Math.floor(unitRandom(rng) * otherCarols.length)] ?? current.carol;
  const otherScenes = edition.scenes.filter((scene) => scene !== (current.scene ?? edition.scenes[0]));
  const voices = VOICES.filter((v) => v.id !== current.voice);
  const hats = edition.hats.filter((id) => id !== current.hat);
  return {
    ...current,
    scene: locks.has("scene")
      ? current.scene
      : otherScenes[Math.floor(unitRandom(rng) * otherScenes.length)],
    seed: locks.has("seed") ? current.seed : nextSeed,
    carol: locks.has("carol") ? current.carol : nextCarol,
    choir: "trio",
    voice: locks.has("voice") ? current.voice : voices[Math.floor(unitRandom(rng) * voices.length)].id,
    hat: locks.has("hat") ? current.hat : hats[Math.floor(unitRandom(rng) * hats.length)],
  };
}
