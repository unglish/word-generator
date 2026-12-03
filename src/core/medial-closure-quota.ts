import type { BaseSpelling, SpellingUnit } from "./base-spelling.js";
import { countDoubledLetters, type IsDoubledForm } from "./hard-letter.js";

type Owner = number | undefined;

interface MedialEdit {
  start: number;
  unit: SpellingUnit;
  to: string;
}

/** Keep unchanged letters' owners. A boundary transform can expand or replace one phone's spelling. */
function projectOwners(source: string, target: string, owners: Owner[]): Owner[] | undefined {
  let start = 0;
  while (start < source.length && source[start] === target[start]) start++;
  let end = source.length;
  let targetEnd = target.length;
  while (end > start && targetEnd > start && source[end - 1] === target[targetEnd - 1]) {
    end--;
    targetEnd--;
  }
  const inserted = targetEnd - start;
  if (!inserted) return [...owners.slice(0, start), ...owners.slice(end)];

  // Appending the k of c → ck and the n of n → nn extends the final phone.
  // A substitution such as /z/ s → zz retains the replaced phone.
  const owner = end > start ? owners[start] : owners[start - 1] ?? owners[start];
  if (owner === undefined || owners.slice(start, end).some(id => id !== owner)) return;
  if (start === end && start > 0 && end < source.length && owners[start] !== owner) return;
  return [...owners.slice(0, start), ...Array<Owner>(inserted).fill(owner), ...owners.slice(end)];
}

/** Count physical doubled consonants and complete closure spellings on their owning phones. */
export function createMedialClosureQuota(
  isDirectForm: IsDoubledForm,
  closureForms: Iterable<{ phoneme: string; to: string }>,
) {
  const bySound = new Map<string, Set<string>>();
  for (const form of closureForms) {
    const targets = bySound.get(form.phoneme) ?? new Set<string>();
    targets.add(form.to);
    bySound.set(form.phoneme, targets);
  }

  return (base: BaseSpelling, edit?: MedialEdit, attachedRoot?: string): number => {
    const { cells, units, phones } = base.current();
    let surface = cells.map(cell => cell.text).join("");
    let owners = cells.map((cell, index): Owner => {
      const origin = cell.origin;
      if (origin.kind !== "rewrite") return units[origin.unitId].choiceId;
      // A hard-letter repair can introduce a letter absent at selection, as in /k/ c → ck.
      if (origin.sourceUnitIds.length === 1) return units[origin.sourceUnitIds[0]].choiceId;
      return base.letterSource(index)?.id;
    });
    if (edit) {
      const { start, unit, to } = edit;
      surface = surface.slice(0, start) + to + surface.slice(start + unit.selected.length);
      owners.splice(start, unit.selected.length, ...Array<Owner>(to.length).fill(unit.choiceId));
    }
    if (attachedRoot !== undefined && attachedRoot !== surface) {
      const projected = projectOwners(surface, attachedRoot, owners);
      // A replacement that spans several sounds cannot certify the proposed closure against the quota.
      if (!projected) return Infinity;
      owners = projected;
      surface = attachedRoot;
    }

    const totalLetters = new Map<number, number>();
    for (const owner of owners) {
      if (owner !== undefined) totalLetters.set(owner, (totalLetters.get(owner) ?? 0) + 1);
    }
    let count = 0;
    for (let start = 0; start < owners.length;) {
      const owner = owners[start];
      let end = start + 1;
      while (end < owners.length && owners[end] === owner) end++;
      if (owner !== undefined) {
        const sound = phones[owner].soundAtSpelling;
        const text = surface.slice(start, end);
        const wholeForm = text.length === totalLetters.get(owner) &&
          (isDirectForm(sound, text) || bySound.get(sound)?.has(text));
        count += Math.max(wholeForm ? 1 : 0, countDoubledLetters(text, []));
      }
      start = end;
    }
    return count;
  };
}
