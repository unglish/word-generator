/** Writes an affix onto a root or a word: *hop-ping*, *happi-ness*. */
import type { BoundaryTransform, FinalERole } from "../../config/language.js";
import type { Syllable } from "../../types.js";
import type { AppliedSoundRule, JoinedAffix } from "./attach.js";
import { readFinalE } from "./final-e.js";
import { matchesSyllable } from "./plan.js";

/** A pattern with a `g` or `y` flag remembers where it last matched. These two start afresh each time. */
const matches = (text: string, pattern: RegExp): boolean => new RegExp(pattern).test(text);
const rewrite = (text: string, pattern: RegExp, replacement: string): string => text.replace(new RegExp(pattern), replacement);

export interface WrittenJoin {
  readonly host: string;
  readonly affix: string;
}

function applies({ match, affixMatch, boundarySyllable, finalE, blockedBy }: BoundaryTransform, { host, affix }: WrittenJoin, beside: Syllable, applied: readonly string[]): boolean {
  const role: FinalERole | undefined = finalE && readFinalE(host, beside);
  return !blockedBy?.some((name) => applied.includes(name))
    && (!affixMatch || matches(affix, affixMatch))
    && (boundarySyllable?.some((condition) => matchesSyllable(condition, beside)) ?? true)
    && (!finalE || (role !== undefined && finalE.includes(role)))
    && matches(host, match);
}

/** `beside` is the syllable next to the affix, as the affix makes it sound. */
export function writeJoin(host: string, { affix, form }: JoinedAffix, beside: Syllable): WrittenJoin {
  const applied: string[] = [];
  let join: WrittenJoin = { host, affix: form.written };
  for (const transform of affix.boundaryTransforms ?? []) {
    if (!applies(transform, join, beside, applied)) continue;
    join = { host: rewrite(join.host, transform.match, transform.replace), affix: transform.affixWritten ?? join.affix };
    applied.push(transform.name);
  }
  return join;
}

/** Write the sounds that the suffix changed in its host. */
export const respell = (host: string, rules: readonly AppliedSoundRule[]): string =>
  rules.reduce((written, { rule }) => rewrite(written, rule.writtenMatch, rule.writtenReplace), host);

/** The host's last syllable as it sounds beside the suffix, so a softened c is not spelled as a hard one. */
export function soundsBeside(syllable: Syllable, rules: readonly AppliedSoundRule[]): Syllable {
  return rules.reduce((current, { change }) => {
    // A later stress repair may already have replaced the vowel.
    if (!change || current[change.segment].at(-1)?.sound !== change.before) return current;
    return { ...current, [change.segment]: current[change.segment].with(-1, change.after) };
  }, syllable);
}
