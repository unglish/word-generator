/** Reads the CMU Pronouncing Dictionary and picks the entries every count here uses. */
export const CMU_PARSER_VERSION = "cmu-lossless-records-v1";
export const CMU_COMPATIBILITY_POLICY = "cmu-ascii-first-v1";
export const CMU_COMPATIBILITY_DEFINITION = {
  id: CMU_COMPATIBILITY_POLICY,
  exclusionOrder: [
    "alternate_pronunciation", "non_ascii_spelling", "unsupported_pronunciation", "no_vowel", "duplicate_spelling",
  ],
  spelling: "lowercase-ascii-letters",
  pronunciation: "first-valid-unlabelled-entry-in-source-order",
  weighting: "equal-selected-spelling-types",
  phoneProjection: "original-arpabet-with-explicit-vowel-stress",
} as const;
export const VOWELS = new Set("AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW".split(" "));
export const CONSONANTS = new Set("B CH D DH F G HH JH K L M N NG P R S SH T TH V W Y Z ZH".split(" "));

export type CmuPhone =
  | { kind: "vowel"; raw: string; base: string; stress: 0 | 1 | 2 }
  | { kind: "consonant"; raw: string; base: string };

/** One dictionary row: its 1-based source line, its label and its phone tokens. */
export interface CmuRecord {
  line: number;
  label: string;
  tokens: string[];
}

export interface SelectedCmuEntry extends CmuRecord {
  spelling: string;
  phones: CmuPhone[];
}

type CmuExclusion = typeof CMU_COMPATIBILITY_DEFINITION.exclusionOrder[number];

const STRESS = { "0": 0, "1": 1, "2": 2 } as const;
const isStress = (mark: string): mark is keyof typeof STRESS => mark in STRESS;

export const normalizeSpelling = (spelling: string): string | null =>
  /^[a-z]+$/i.test(spelling) ? spelling.toLowerCase() : null;

export function parseCmuPhone(raw: string): CmuPhone | null {
  if (CONSONANTS.has(raw)) return { kind: "consonant", raw, base: raw };
  const base = raw.slice(0, -1), mark = raw.slice(-1);
  return VOWELS.has(base) && isStress(mark) ? { kind: "vowel", raw, base, stress: STRESS[mark] } : null;
}

export const validCmuToken = (token: string): boolean => parseCmuPhone(token) !== null;

/** Splits the dictionary into rows, without its blank lines and comments. */
export function parseCmuRecords(text: string): CmuRecord[] {
  return text.split("\n").flatMap((raw, index) => {
    const row = raw.trim();
    if (!row || row.startsWith(";;;")) return [];
    const [label, ...tokens] = row.split(/\s+#/)[0].split(/\s+/);
    return [{ line: index + 1, label, tokens }];
  });
}

/** The entry a row gives, or the first rule that leaves it out. */
function select({ line, label, tokens }: CmuRecord, seen: ReadonlySet<string>): SelectedCmuEntry | CmuExclusion {
  if (/\(\d+\)$/.test(label)) return "alternate_pronunciation";
  const spelling = normalizeSpelling(label);
  if (spelling === null) return "non_ascii_spelling";
  const phones = tokens.map(parseCmuPhone).filter(phone => phone !== null);
  if (!tokens.length || phones.length < tokens.length) return "unsupported_pronunciation";
  if (!phones.some(phone => phone.kind === "vowel")) return "no_vowel";
  return seen.has(spelling) ? "duplicate_spelling" : { line, label, spelling, tokens: [...tokens], phones };
}

/** The first valid unlabelled pronunciation of each ASCII spelling, in source order. */
export function selectCompatibleCmu(records: readonly CmuRecord[]) {
  const entries: SelectedCmuEntry[] = [];
  const excluded: Partial<Record<CmuExclusion, number>> = {};
  const seen = new Set<string>();
  for (const record of records) {
    const selected = select(record, seen);
    if (typeof selected === "string") {
      excluded[selected] = (excluded[selected] ?? 0) + 1;
    } else {
      seen.add(selected.spelling);
      entries.push(selected);
    }
  }
  return { entries, excluded };
}
