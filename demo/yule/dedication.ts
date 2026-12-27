import type { Phrase, Segment } from "../vocal/chimera/wasm/types.ts";

export type AudienceId = "unglish" | "friends" | "family" | "followers" | "custom";

export interface AudienceOption {
  readonly id: AudienceId;
  readonly label: string;
  readonly bannerLabel: string;
  readonly addressee: string;
}

export const AUDIENCES: readonly AudienceOption[] = [
  {
    id: "unglish",
    label: "Followers of Unglish",
    bannerLabel: "Followers of Unglish",
    addressee: "followers of Unglish",
  },
  {
    id: "friends",
    label: "Friends",
    bannerLabel: "Friends",
    addressee: "friends",
  },
  {
    id: "family",
    label: "Family",
    bannerLabel: "Family",
    addressee: "family",
  },
  {
    id: "followers",
    label: "Followers",
    bannerLabel: "Followers",
    addressee: "followers",
  },
  {
    id: "custom",
    label: "A specific person",
    bannerLabel: "",
    addressee: "",
  },
];

export const AUDIENCE_BY_ID: Readonly<Record<AudienceId, AudienceOption>> = {
  unglish: AUDIENCES[0],
  friends: AUDIENCES[1],
  family: AUDIENCES[2],
  followers: AUDIENCES[3],
  custom: AUDIENCES[4],
};

export type YearToneId = "great" | "hard" | "strange";

export interface YearToneOption {
  readonly id: YearToneId;
  readonly label: string;
}

export const YEAR_TONES: readonly YearToneOption[] = [
  { id: "hard", label: "A hard year" },
  { id: "great", label: "A great year" },
  { id: "strange", label: "A strange year" },
];

export const YEAR_TONE_BY_ID: Readonly<Record<YearToneId, YearToneOption>> = {
  hard: YEAR_TONES[0],
  great: YEAR_TONES[1],
  strange: YEAR_TONES[2],
};

export type WishId = "peace" | "courage" | "together";

export interface WishOption {
  readonly id: WishId;
  readonly label: string;
}

export const WISHES: readonly WishOption[] = [
  { id: "peace", label: "Peace and rest" },
  { id: "courage", label: "Bold new beginnings" },
  { id: "together", label: "More time together" },
];

export const WISH_BY_ID: Readonly<Record<WishId, WishOption>> = {
  peace: WISHES[0],
  courage: WISHES[1],
  together: WISHES[2],
};

export interface DedicationConfig {
  readonly message?: string;
  readonly audience: AudienceId;
  readonly to: string;
  readonly year: YearToneId;
  readonly wish: WishId;
  readonly from: string;
}

export interface ComposedDedication {
  readonly bannerTarget: string;
  readonly addressee: string;
  readonly body: string;
  readonly signature: string;
}

const YEAR_REFLECTION: Readonly<Record<YearToneId, string>> = {
  hard: "we have carried one another through heavy days and testing seasons this year.",
  great: "I am grateful for this bright, generous year of shared warmth.",
  strange: "we have weathered an unpredictable, unforgettable year side by side.",
};

const WISH_BLESSING: Readonly<Record<WishId, string>> = {
  peace: "May the year ahead bring steadier days, deeper rest, and quiet joy.",
  courage: "May the year ahead bring open doors, fresh courage, and bright horizons.",
  together: "May the year ahead bring fuller tables, unhurried evenings, and more time together.",
};

const HEART_STATEMENT =
  "The words about to be sung were chosen from the bottom of the heart, full of deep meaning.";

export function resolveDedicationTarget(
  config: Pick<DedicationConfig, "audience" | "to">,
): string {
  const trimmedTo = config.to.trim();
  if (config.audience === "custom") {
    return trimmedTo.length > 0 ? trimmedTo : AUDIENCE_BY_ID.unglish.addressee;
  }
  const option = AUDIENCE_BY_ID[config.audience] ?? AUDIENCE_BY_ID.unglish;
  return option.addressee;
}

function resolveBannerTarget(
  config: Pick<DedicationConfig, "audience" | "to">,
): string {
  const trimmedTo = config.to.trim();
  if (config.audience === "custom" && trimmedTo.length > 0) {
    return trimmedTo;
  }
  const option = AUDIENCE_BY_ID[config.audience] ?? AUDIENCE_BY_ID.unglish;
  return option.bannerLabel;
}

export function salutation(config: Pick<DedicationConfig, "audience" | "to">): string {
  return `Dear ${resolveDedicationTarget(config)},`;
}

/** Editable starting point, leaving room for a personal addition. */
export function suggestMessage(config: DedicationConfig): string {
  return `${salutation(config)} ${YEAR_REFLECTION[config.year]} ${WISH_BLESSING[config.wish]}`;
}

export function composeSolemnDedication(
  config: DedicationConfig,
): ComposedDedication {
  const addressee = resolveDedicationTarget(config);
  const bannerTarget = resolveBannerTarget(config);
  const reflection = YEAR_REFLECTION[config.year] ?? YEAR_REFLECTION.great;
  const blessing = WISH_BLESSING[config.wish] ?? WISH_BLESSING.peace;
  const body = config.message?.trim() || `${salutation(config)} ${reflection} ${HEART_STATEMENT} ${blessing}`;
  const trimmedFrom = config.from.trim();
  const signature = trimmedFrom.length > 0 ? `With warmth, ${trimmedFrom}` : "";

  return {
    bannerTarget,
    addressee,
    body,
    signature,
  };
}

export interface DedicationSpeechPlanners {
  readonly tokenizeIpa: (ipa: string) => Segment[];
  readonly textToPhrases: (text: string) => Phrase[];
}

const OPENING_IPA = "dɪɹ";

const AUDIENCE_IPA: Readonly<Record<Exclude<AudienceId, "custom">, string>> = {
  unglish: "ˈfɑ.loʊ.ɚz ʌv ˈʌŋ.ɡlɪʃ",
  friends: "fɹɛndz",
  family: "ˈfæm.ə.li",
  followers: "ˈfɑ.loʊ.ɚz",
};

const YEAR_REFLECTION_IPA: Readonly<Record<YearToneId, string>> = {
  hard: "wi hæv ˈkæɹ.id wʌn ə.ˈnʌð.ɚ θɹu ˈhɛ.vi deɪz ænd ˈtɛs.tɪŋ ˈsi.zənz ðɪs jɪɹ",
  great: "aɪ æm ˈɡɹeɪt.fəl fɔɹ ðɪs bɹaɪt ˈdʒɛn.ɚ.əs jɪɹ ʌv ʃɛɹd wɔɹmθ",
  strange: "wi hæv ˈwɛð.ɚd æn ˌʌn.pɹɪ.ˈdɪk.tə.bəl ˌʌn.fɚ.ˈɡɛt.ə.bəl jɪɹ saɪd baɪ saɪd",
};

const HEART_STATEMENT_CLAUSES_IPA: readonly [string, string] = [
  "ðə wɝdz ə.ˈbaʊt tu bi sʌŋ wɝ ˈtʃoʊ.zən fɹʌm ðə ˈbɑ.təm ʌv ðə hɑɹt",
  "fʊl ʌv dip ˈmi.nɪŋ",
];

const WISH_BLESSING_IPA: Readonly<Record<WishId, string>> = {
  peace: "meɪ ðə jɪɹ ə.ˈhɛd bɹɪŋ ˈstɛ.di.ɚ deɪz ˈdi.pɚ ɹɛst ænd ˈkwaɪ.ət dʒɔɪ",
  courage: "meɪ ðə jɪɹ ə.ˈhɛd bɹɪŋ ˈoʊ.pən dɔɹz fɹɛʃ ˈkɝ.ɪdʒ ænd bɹaɪt hə.ˈɹaɪ.zənz",
  together: "meɪ ðə jɪɹ ə.ˈhɛd bɹɪŋ ˈfʊl.ɚ ˈteɪ.bəlz ʌn.ˈhɝ.id ˈiv.nɪŋz ænd mɔɹ taɪm tə.ˈɡɛð.ɚ",
};

const SIGNATURE_PREFIX_IPA = "wɪð wɔɹmθ";

const OPENING_PAUSE_SEC = 0.24;
const REFLECTION_PAUSE_SEC = 0.34;
const HEART_CLAUSE_PAUSE_SEC = 0.16;
const HEART_END_PAUSE_SEC = 0.34;
const WISH_BEFORE_SIG_PAUSE_SEC = 0.32;

function flattenPhraseSegments(phrases: readonly Phrase[]): Segment[] {
  const segments: Segment[] = [];
  for (const phrase of phrases) {
    const count = phrase.segments.length;
    for (let i = 0; i < count; i += 1) {
      const seg = phrase.segments[i];
      segments.push(i === count - 1 ? { ...seg, wordEnd: true } : { ...seg });
    }
  }
  return segments;
}

function joinSegmentGroups(
  first: readonly Segment[],
  second: readonly Segment[],
): Segment[] {
  if (first.length === 0) return second.map((seg) => ({ ...seg }));
  if (second.length === 0) return first.map((seg) => ({ ...seg }));
  const combined = first.map((seg) => ({ ...seg }));
  combined[combined.length - 1] = {
    ...combined[combined.length - 1],
    wordEnd: true,
  };
  for (const seg of second) {
    combined.push({ ...seg });
  }
  return combined;
}

function makeStatementPhrase(segments: readonly Segment[], pause: number): Phrase {
  return {
    segments: segments.map((seg) => ({ ...seg })),
    intonation: "statement",
    pause,
    words: [],
  };
}

function resolveTargetSegments(
  config: Pick<DedicationConfig, "audience" | "to">,
  planners: DedicationSpeechPlanners,
): Segment[] {
  const trimmedTo = config.to.trim();
  if (config.audience === "custom" && trimmedTo.length > 0) {
    const customSegments = flattenPhraseSegments(planners.textToPhrases(trimmedTo));
    if (customSegments.length > 0) {
      return customSegments;
    }
  }
  const audienceIpa =
    config.audience === "custom"
      ? AUDIENCE_IPA.unglish
      : (AUDIENCE_IPA[config.audience] ?? AUDIENCE_IPA.unglish);
  return planners.tokenizeIpa(audienceIpa);
}

function defaultPhrases(config: DedicationConfig, planners: DedicationSpeechPlanners): Phrase[] {
  const hasFrom = config.from.trim().length > 0;

  const openingSegments = joinSegmentGroups(
    planners.tokenizeIpa(OPENING_IPA),
    resolveTargetSegments(config, planners),
  );
  const reflectionIpa = YEAR_REFLECTION_IPA[config.year] ?? YEAR_REFLECTION_IPA.great;
  const blessingIpa = WISH_BLESSING_IPA[config.wish] ?? WISH_BLESSING_IPA.peace;

  return [
    makeStatementPhrase(openingSegments, OPENING_PAUSE_SEC),
    makeStatementPhrase(planners.tokenizeIpa(reflectionIpa), REFLECTION_PAUSE_SEC),
    makeStatementPhrase(
      planners.tokenizeIpa(HEART_STATEMENT_CLAUSES_IPA[0]),
      HEART_CLAUSE_PAUSE_SEC,
    ),
    makeStatementPhrase(
      planners.tokenizeIpa(HEART_STATEMENT_CLAUSES_IPA[1]),
      HEART_END_PAUSE_SEC,
    ),
    makeStatementPhrase(
      planners.tokenizeIpa(blessingIpa),
      hasFrom ? WISH_BEFORE_SIG_PAUSE_SEC : 0,
    ),
  ];
}

export function buildDedicationPhrases(
  config: DedicationConfig,
  planners: DedicationSpeechPlanners,
): Phrase[] {
  const trimmedFrom = config.from.trim();
  const note = config.message?.trim();
  const rawPhrases = note ? [...planners.textToPhrases(note)] : defaultPhrases(config, planners);
  if (trimmedFrom) {
    if (note && rawPhrases.length) {
      const last = rawPhrases.length - 1;
      rawPhrases[last] = { ...rawPhrases[last], pause: WISH_BEFORE_SIG_PAUSE_SEC };
    }
    const fromSegments = flattenPhraseSegments(planners.textToPhrases(trimmedFrom));
    const signatureSegments = joinSegmentGroups(
      planners.tokenizeIpa(SIGNATURE_PREFIX_IPA),
      fromSegments,
    );
    rawPhrases.push(makeStatementPhrase(signatureSegments, 0));
  }

  const phrases = rawPhrases.filter((phrase) => phrase.segments.length > 0);
  if (phrases.length > 0) {
    phrases[phrases.length - 1] = {
      ...phrases[phrases.length - 1],
      pause: 0,
    };
  }
  return phrases;
}

export function dedicationSpeechCacheKey(
  config: DedicationConfig,
  voiceId: string,
): string {
  const normalizedTo = config.audience === "custom" ? config.to.trim() : "";
  return JSON.stringify([
    config.audience,
    normalizedTo,
    config.message?.trim() || "",
    config.year,
    config.wish,
    config.from.trim(),
    voiceId.trim(),
  ]);
}

// The hand-written IPA uses dots between syllables. The tokenizer marks both
// dots and spaces as word ends, so reunite syllables for the printed greeting.
export function dedicationWordSizes(config: DedicationConfig, phrases: readonly Phrase[]): number[] {
  const audience = config.audience === "custom" ? "unglish" : config.audience;
  const target = config.audience === "custom" && config.to.trim() ? "" : AUDIENCE_IPA[audience];
  const script = config.message?.trim() ? [] : [
    OPENING_IPA + " " + target,
    YEAR_REFLECTION_IPA[config.year],
    ...HEART_STATEMENT_CLAUSES_IPA,
    WISH_BLESSING_IPA[config.wish],
  ];
  return phrases.flatMap(({segments}, index) => {
    const groups = script[index]?.trim().split(" ") ?? [];
    const sizes: number[] = [];
    let start = 0;
    let syllables = 0;
    segments.forEach((segment, i) => {
      const last = i === segments.length - 1;
      if (!segment.wordEnd && !last) return;
      const count = groups[sizes.length]?.split(".").length ?? 1;
      syllables++;
      if (!last && syllables < count) return;
      sizes.push(i + 1 - start);
      start = i + 1;
      syllables = 0;
    });
    return sizes;
  });
}
