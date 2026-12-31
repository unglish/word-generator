// Time left until midnight on New Year's Eve, by the clock and timezone of the
// device, whichever city is on show.
import { yearRungIn } from "../yule/edition.ts";

export interface TimeLeft {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

/**
 * Hours from UTC on 1 January 2027 in places that changed their clocks during 2026
 * (tz database 2026b to 2026f). Browsers carry their own copy of the rules, and
 * Chrome 151 still has the old ones, which puts midnight an hour out.
 */
const CHANGED_IN_2026: Readonly<Record<string, number>> = {
  "America/Vancouver": -7,
  "America/Edmonton": -6,
  "America/Yellowknife": -6,
  "America/Inuvik": -6,
  "America/Winnipeg": -5,
  "America/Havana": -4,
  "Africa/Casablanca": 0,
  "Africa/El_Aaiun": 0,
};

function midnightBefore(year: number, zone: string): number {
  const offset = year === 2027 ? CHANGED_IN_2026[zone] : undefined;
  return offset === undefined ? new Date(year, 0, 1).getTime() : Date.UTC(year, 0, 1, -offset);
}

const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** What is left of the old year, or null once the new one is here. */
export function timeLeft(now: Date, zone = deviceZone()): TimeLeft | null {
  const midnight = midnightBefore(yearRungIn(now), zone);
  // Rounded up, so the last second reads 1 and zero is midnight itself.
  const total = Math.ceil((midnight - now.getTime()) / 1000);
  if (total <= 0) return null;
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
}

const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;
const twoDigits = (n: number) => String(n).padStart(2, "0");

/** Runs in place of the title, and calls back if midnight strikes while the page is open. */
export function mountCountdown(title: HTMLElement, onMidnight: () => void): void {
  const lead = document.createElement("span");
  const clock = document.createElement("span");
  lead.className = "countdown-lead";
  clock.className = "countdown-clock";
  lead.ariaHidden = clock.ariaHidden = "true";
  const timer = document.createElement("div");
  timer.className = "countdown";
  timer.setAttribute("role", "timer");
  timer.append(lead, clock);
  title.append(timer);
  title.classList.add("counting");

  let next = 0;
  let waiting = false;
  const tick = () => {
    window.clearTimeout(next);
    const now = new Date();
    const year = yearRungIn(now);
    const left = timeLeft(now);
    if (!left) {
      lead.textContent = "Happy New Year!";
      clock.textContent = String(year);
      timer.ariaLabel = `Happy New Year! It is ${year}.`;
      if (waiting) onMidnight();
      waiting = false;
      return;
    }
    waiting = true;
    const { days, hours, minutes, seconds } = left;
    lead.textContent = days ? `${year} in ${count(days, "day")} and` : `${year} reaches you in`;
    // Each character has a box of its own, so the clock holds still as it runs.
    clock.replaceChildren(...[...[hours, minutes, seconds].map(twoDigits).join(":")].map((c) => {
      const box = document.createElement("i");
      box.textContent = c;
      if (c === ":") box.className = "colon";
      return box;
    }));
    timer.ariaLabel = `${lead.textContent} ${count(hours, "hour")} and ${count(minutes, "minute")}`;
    next = window.setTimeout(tick, 1000 - (now.getTime() % 1000));
  };
  tick();
  // A sleeping laptop or a tab in the background can miss midnight.
  document.addEventListener("visibilitychange", () => !document.hidden && waiting && tick());
}
