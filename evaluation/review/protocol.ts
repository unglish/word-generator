/** The first study's wording. Saved v1 reviews and exports still use it. */
export const LEGACY_RUBRIC = {
  version: "written-v1",
  question: "How plausible is this spelling as an English word?",
  labels: [
    "Very implausible",
    "Somewhat implausible",
    "Neither plausible nor implausible",
    "Somewhat plausible",
    "Very plausible",
  ],
  familiarity: "I knew this as an English word before this review.",
};

export const RUBRIC = {
  version: "written-v2",
  question: "How much does this look like an English word?",
  labels: ["Not at all", "A little", "Moderately", "Very much", "Completely"],
  familiarity: "I recognize this as an existing English word.",
  instruction: "It can be made up. Go with your first impression of the spelling.",
};

export type Rubric = typeof LEGACY_RUBRIC & { instruction?: string };

export type Answer = { comment?: string | null } & (
  | { status: "rated"; rating: number; familiar: boolean }
  | { status: "skipped"; rating: null; familiar: null }
);

export type Submission = Answer & {
  session_id: string;
  submission_token: string;
  response_id: string;
  position: number;
};

interface Item { position: number; sample_id: string; spelling: string }
export interface Assignment { rubric: Rubric; items: Item[] }

export type Continuation =
  | { exhausted: true }
  | { exhausted: false; session_id: string; submission_token: string; assignment: Assignment };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TOKEN = /^[0-9a-f]{64}$/;
const RATINGS: unknown[] = [1, 2, 3, 4, 5];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isText(value: unknown, pattern: RegExp): value is string {
  return typeof value === "string" && pattern.test(value);
}

export function supportedRubric(value: unknown): value is Rubric {
  const fields = ["version", "question", "labels", "familiarity", "instruction"] as const;
  const rubrics: Rubric[] = [LEGACY_RUBRIC, RUBRIC];
  return isRecord(value) && rubrics.some(rubric =>
    fields.every(field => JSON.stringify(value[field]) === JSON.stringify(rubric[field])));
}

export function validAnswer(answer: unknown): answer is Answer {
  if (!isRecord(answer)) return false;
  const { status, rating, familiar, comment } = answer;
  if (comment != null && (typeof comment !== "string" || comment.length > 2000)) return false;
  switch (status) {
  case "rated": return RATINGS.includes(rating) && typeof familiar === "boolean";
  case "skipped": return rating === null && familiar === null;
  default: return false;
  }
}

function isItem(value: unknown, index: number): value is Item {
  return isRecord(value) && value.position === index && typeof value.sample_id === "string" && isText(value.spelling, /./);
}

function isAssignment(value: unknown): value is Assignment {
  if (!isRecord(value) || !supportedRubric(value.rubric) || !Array.isArray(value.items)) return false;
  const items: unknown[] = value.items;
  return items.length >= 1 && items.length <= 20 && items.every(isItem)
    && new Set(items.map(item => item.spelling)).size === items.length;
}

export function parseAssignment(value: unknown): Assignment {
  if (isAssignment(value)) return value;
  throw new Error("This study uses an unsupported review format. Please contact the study owner.");
}

export function parseContinuation(value: unknown): Continuation {
  if (isRecord(value)) {
    const { exhausted, session_id, submission_token, assignment } = value;
    if (exhausted === true) return { exhausted };
    if (exhausted === false && isText(session_id, UUID) && isText(submission_token, TOKEN))
      return { exhausted, session_id, submission_token, assignment: parseAssignment(assignment) };
  }
  throw new Error("The server returned an invalid continuation. Please retry.");
}
