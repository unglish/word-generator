import { RUBRIC } from "../../evaluation/review/protocol.js";
import type { Answer, Assignment, Rubric } from "../../evaluation/review/protocol.js";
import { ApiError, ReviewApi } from "./api.js";
import { latestSession, pendingReviewRequest, phaseOf, ReviewStore, StalePositionError } from "./local.js";
import type { LocalSession, Phase, ReviewPosition } from "./local.js";

function element(id: string): HTMLElement;
function element<T extends HTMLElement>(id: string, type: new () => T): T;
function element(id: string, type = HTMLElement): HTMLElement {
  const node = document.getElementById(id);
  if (!(node instanceof type)) throw new Error(`Missing review element: ${id}`);
  return node;
}
const start = element("start", HTMLButtonElement);
const submit = element("submit", HTMLButtonElement);
const skip = element("skip", HTMLButtonElement);
const more = element("more", HTMLButtonElement);
const retry = element("retry", HTMLButtonElement);
const form = element("rating-form", HTMLFormElement);
const ratings = element("rating-fieldset", HTMLFieldSetElement);
const familiar = element("familiar", HTMLInputElement);
const comment = element("comment", HTMLTextAreaElement);
const error = element("error");

const url = import.meta.env.VITE_REVIEW_SUPABASE_URL ?? "";
const publishableKey = import.meta.env.VITE_REVIEW_SUPABASE_PUBLISHABLE_KEY ?? "";
const study = import.meta.env.VITE_REVIEW_STUDY_ID ?? "";
const connect = (id: string) => ({ key: `${url}|${id}`, api: new ReviewApi(url, publishableKey, id) });

let review = connect(study);
let store: ReviewStore;
let session: LocalSession | undefined;
/** Set when the page cannot go on until it is reloaded. */
let halted: "storage" | "refused" | undefined;
let busy = false;
let sending = false;
let shown: ReviewPosition | undefined;
let retryCount = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

const FINISHED: Record<Exclude<Phase["kind"], "starting" | "reviewing">, { title: string; copy: string }> = {
  sending: {
    title: "All words reviewed. Still sending…",
    copy: "Your responses are saved on this device. Keep this page open while they send, or return on this device when the connection is back.",
  },
  finished: {
    title: "Thank you. Your review is submitted.",
    copy: "Your judgments will help us understand which spellings look like English words. You can stop here or review another batch of up to 20 unseen words.",
  },
  continuing: {
    title: "Preparing your next words…",
    copy: "Your previous batch is submitted. If the connection is interrupted, retry or return on this device to resume the same next batch.",
  },
  exhausted: {
    title: "Thank you. You’ve reviewed every spelling in this study.",
    copy: "There are no unseen words left in this review chain. All your responses have been received. You can close this page.",
  },
};

function ratingOption(text: string, index: number): HTMLLabelElement {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "radio";
  input.name = "rating";
  input.value = String(index + 1);
  input.required = true;
  label.append(input, document.createTextNode(text));
  return label;
}

const isCurrent = (rubric: Rubric) => rubric.version === RUBRIC.version;
const selectedRating = () => form.querySelector<HTMLInputElement>("input[name=rating]:checked");

function showWord({ id, next }: LocalSession, { rubric, items }: Assignment): void {
  if (shown?.sessionId === id && shown.position === next) return;
  shown = { sessionId: id, position: next };
  element("progress").textContent = `Word ${next + 1} of ${items.length}`;
  element("word").textContent = items[next].spelling;
  element("question").textContent = rubric.question;
  element("instruction").textContent = rubric.instruction ?? "";
  element("instruction").hidden = !rubric.instruction;
  element("familiar-label").textContent = rubric.familiarity;
  element("comment-field").hidden = !isCurrent(rubric);
  element("rating-options").replaceChildren(...rubric.labels.map(ratingOption));
  form.reset();
  element("word").focus();
}

function showFinished(kind: keyof typeof FINISHED, { rubric }: Assignment): void {
  const { title, copy } = FINISHED[kind];
  const heading = element("finished-title");
  if (heading.textContent !== title) {
    heading.textContent = title;
    heading.focus();
  }
  element("finished-copy").textContent = copy;
  more.hidden = kind !== "finished" || !isCurrent(rubric);
  element("next-study").hidden = kind !== "finished" || isCurrent(rubric);
}

function statusText(pending: number): string {
  if (halted === "storage") return "Review paused: local storage is unavailable.";
  if (pending) return `${pending} ${pending === 1 ? "response" : "responses"} saved on this device; waiting to send.`;
  return session?.assignment ? "All submitted responses have been received." : "Your progress will be saved on this device.";
}

function render(): void {
  const phase: Phase = session ? phaseOf(session) : { kind: "starting" };
  element("intro").hidden = phase.kind !== "starting";
  element("review").hidden = phase.kind !== "reviewing";
  element("finished").hidden = phase.kind === "starting" || phase.kind === "reviewing";
  if (session && phase.kind === "reviewing") showWord(session, phase.assignment);
  else if (phase.kind !== "starting" && phase.kind !== "reviewing") showFinished(phase.kind, phase.assignment);

  const pending = session?.outbox.length ?? 0;
  element("status").textContent = statusText(pending);
  retry.hidden = halted !== undefined || (!pending && !error.textContent);
  start.textContent = busy ? "Loading your words…" : "Start reviewing";
  for (const control of [start, more, ratings, comment, skip, submit]) control.disabled = busy || halted !== undefined;
  submit.disabled ||= !selectedRating();
}

function showError(message: string): void {
  error.textContent = message;
  error.hidden = !message;
}

function accept(incoming: LocalSession): LocalSession {
  return session = latestSession(session, incoming);
}

/** A failure is the server's, another tab's, or, for everything else, this device's storage. */
function fail(failure: unknown): void {
  if (failure instanceof ApiError) {
    if (!failure.retryable) halted = "refused";
    showError(failure.message);
  } else if (failure instanceof StalePositionError) {
    accept(failure.saved);
    showError(failure.message);
  } else {
    halted = "storage";
    showError("We could not save your progress on this device. Allow site storage and reload this page. The current word has not advanced.");
  }
  render();
}

/** Saves one step of the reviewer's, and then asks for the batch that the session waits for, if any. */
async function advance(step: () => Promise<LocalSession>): Promise<void> {
  if (busy || halted) return;
  busy = true;
  render();
  try {
    const saved = accept(await step());
    showError("");
    render();
    const request = pendingReviewRequest(saved);
    if (request) accept(await store.receive(review.key, await review.api.request(request)));
  } catch (failure) {
    fail(failure);
  } finally {
    busy = false;
    render();
  }
  void flush();
}

/**
 * Sends the waiting answers, in order, until they have all arrived. Only a failed timed retry lengthens the
 * wait, so quick answering during a short fault does not delay recovery.
 */
async function flush(timedRetry = false): Promise<void> {
  if (sending || halted || !session?.assignment) return;
  sending = true;
  clearTimeout(timer);
  try {
    let saved = accept(await store.get(review.key) ?? session);
    while (saved.outbox.length) {
      const [response] = saved.outbox;
      await review.api.submit(response);
      saved = accept(await store.acknowledge(review.key, response.response_id));
      retryCount = 0;
      showError("");
      render();
    }
  } catch (failure) {
    fail(failure);
    if (!halted) {
      if (timedRetry) retryCount++;
      timer = setTimeout(() => void flush(true), Math.min(30000, 1000 * 2 ** retryCount));
    }
  } finally {
    sending = false;
    render();
  }
}

function answer(judgment: Answer): void {
  if (!shown) return;
  const position = shown;
  const note = element("comment-field").hidden ? null : comment.value.trim() || null;
  void advance(() => store.enqueue(review.key, position, { ...judgment, comment: note }));
}

async function resume(): Promise<void> {
  if (!session || halted) return;
  retryCount = 0;
  try {
    const saved = accept(await store.get(review.key) ?? session);
    if (pendingReviewRequest(saved)) void advance(() => store.ensure(review.key));
    else void flush();
  } catch (failure) {
    fail(failure);
  }
}

start.addEventListener("click", () => void advance(() => store.ensure(review.key)));
more.addEventListener("click", () => {
  const completed = session;
  if (completed) void advance(() => store.nextBatch(review.key, completed.id));
});
form.addEventListener("change", render);
form.addEventListener("submit", event => {
  event.preventDefault();
  const rating = selectedRating();
  if (rating) answer({ status: "rated", rating: Number(rating.value), familiar: familiar.checked });
});
skip.addEventListener("click", () => answer({ status: "skipped", rating: null, familiar: null }));
retry.addEventListener("click", () => void resume());
window.addEventListener("online", () => void resume());
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void resume();
});

async function initialize(): Promise<void> {
  if (!url || !publishableKey || !study) {
    element("status").textContent = "This study is not configured yet. Please check back with the study owner.";
    return;
  }
  try {
    store = await ReviewStore.open();
    session = await store.get(review.key);
    if (!session && study === "written-v2-baseline") {
      // A reviewer who left the first study unfinished finishes it before starting the second.
      const first = connect("written-v1-baseline");
      const saved = await store.get(first.key);
      if (saved && ["reviewing", "sending"].includes(phaseOf(saved).kind)) {
        review = first;
        session = saved;
      }
    }
    render();
    void resume();
  } catch (failure) {
    fail(failure);
  }
}
void initialize();
