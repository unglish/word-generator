import { resolveStressRules, type LanguageConfig } from "../../src/config/language.js";
import { isCheckedOpenFinalAllowed, isNucleusWordPositionAllowed } from "../../src/core/nucleus-position.js";
import { buildRootRimePolicy, isNucleusCodaPairAllowed } from "../../src/core/rime-compatibility.js";
import type { SyllableSnapshot } from "../../src/core/trace.js";
import type { AffixForm } from "../../src/core/morphology/realization.js";
import type { Word } from "../../src/types.js";

export const add = (counts: Record<string, number>, key: string, count = 1) => {
  counts[key] = (counts[key] ?? 0) + count;
};

const equal = <T>(left: readonly T[], right: readonly T[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const rimeChange = (before: SyllableSnapshot, after: SyllableSnapshot) => {
  const nucleus = !equal(before.nucleus, after.nucleus);
  const coda = !equal(before.coda, after.coda);
  return nucleus ? coda ? "both" : "nucleus" : coda ? "coda" : "same";
};

function attachingPhones(affix: AffixForm | undefined) {
  if (!affix || affix.syllableCount !== 0) return [];
  return affix.syllables?.length
    ? affix.syllables.flatMap(syllable => [...syllable.onset, ...syllable.nucleus, ...syllable.coda])
    : affix.phonemes;
}

function verifyRawSelection(structural: NonNullable<Word["trace"]>["structural"], raw: readonly SyllableSnapshot[], generated: readonly SyllableSnapshot[]) {
  const recovered = generated.map(({ coda, onset, ...s }) => ({ ...s, coda: [...coda], onset: [...onset] }));
  for (const event of [...structural].reverse()) {
    switch (event.event) {
      case "vowelHiatusFallback": {
        const onset = recovered[event.rightSyllableIndex].onset;
        if (!equal(onset, [event.inserted])) throw new Error("Cannot reverse vowel hiatus bridge.");
        onset.pop();
        break;
      }
      case "risingCodaBoundaryDrop":
      case "sspBoundaryDrop":
      case "junctionBoundaryDrop": {
        const coda = recovered[event.leftSyllableIndex].coda;
        if (!equal(coda, event.remainingCoda)) throw new Error("Typed coda-drop trace does not match its resulting coda.");
        coda.push(event.dropped);
        if (!equal(coda, event.preDropCoda)) throw new Error("Typed coda-drop trace does not match its input coda.");
        break;
      }
      case "boundaryDrop":
        recovered[event.leftSyllableIndex].coda.push(event.dropped);
        break;
    }
  }
  if (
    recovered.length !== raw.length ||
    recovered.some((s, i) => rimeChange(s, raw[i]) !== "same" || !equal(s.onset, raw[i].onset))
  ) throw new Error("Typed reversal disagrees with the captured pre-boundary selection.");
}

export function createRootPolicyAudit(config: LanguageConfig) {
  const rimes = buildRootRimePolicy(config.codaConstraints);
  const stress = resolveStressRules(config.pronunciation.stress).nucleus;
  const phonemes = new Map(config.phonemes.map(phone => [phone.sound, phone]));
  return function violations(root: readonly SyllableSnapshot[], syllableIndex: number) {
    const syllable = root[syllableIndex];
    const rules = new Set<string>();
    const lastOnset = syllable.onset.at(-1) ?? "";
    if (syllable.coda.some(sound => rimes.onsetRime?.coda?.get(lastOnset)?.has(sound))) rules.add("onset-coda");
    for (const [index, sound] of syllable.nucleus.entries()) {
      const phoneme = phonemes.get(sound);
      const edges = {
        initial: syllableIndex === 0 && syllable.onset.length === 0 && index === 0,
        final: syllableIndex === root.length - 1 && syllable.coda.length === 0 && index === syllable.nucleus.length - 1,
      };
      if (!phoneme) rules.add("unknown-nucleus");
      else if (
        !isNucleusWordPositionAllowed(phoneme, edges) ||
        (config.forbidOpenCheckedFinal && !isCheckedOpenFinalAllowed(phoneme, edges))
      ) rules.add("edge");
      if (rimes.onsetRime?.nucleus?.get(lastOnset)?.has(sound)) rules.add("onset-nucleus");
      if (syllable.coda.some(coda => !isNucleusCodaPairAllowed(sound, coda, rimes.nucleusCoda))) rules.add("nucleus-coda");
      const nextOnset = root[syllableIndex + 1]?.onset[0];
      if (nextOnset && !syllable.coda.length && index === syllable.nucleus.length - 1 &&
        !isNucleusCodaPairAllowed(sound, nextOnset, rimes.followingOnset)) rules.add("following-onset");
      if (syllable.stress === "ˈ" && index === 0 && stress.stressedNucleusBan?.includes(sound)) rules.add("primary");
      if (syllable.stress === "ˌ" && stress.secondaryStressBan?.includes(sound)) rules.add("secondary");
    }
    return [...rules];
  };
}

export function createRimeAudit(config: LanguageConfig) {
  const violations = createRootPolicyAudit(config);
  return function audit(
    word: Word,
    counts: Record<string, number>,
    detail = false,
    witnesses?: Record<string, unknown>,
  ) {
    const trace = word.trace;
    const lexical = word.lexical;
    if (!trace || !lexical) throw new Error("X2 requires a traced generator and lexical result.");
    const stages = new Map(trace.stages.map(stage => [stage.name, stage]));
    const raw = stages.get("rawRootSelection")?.after;
    const generated = stages.get("generateSyllables")?.after;
    if (!raw || !generated) throw new Error("Missing raw or generated root stage.");
    verifyRawSelection(trace.structural, raw, generated);
    const length = raw.length;
    const lengthBand = length < 4 ? String(length) : "4+";
    const dimensions = ["overall", `length=${lengthBand}`, `morph=${trace.morphology?.template ?? "disabled"}`];
    const marked = stages.get("applyStress")?.after;
    const seen = new Set<number>();
    const firstChanges = new Map<number, string>();
    const evidence = [];
    let previous = raw;
    const start = lexical.rootSyllableStart;
    const affixed = trace.summary.morphologyApplied;
    const assembly = stages.get("assembleMorphology");
    const prefix = attachingPhones(trace.morphology?.realization?.prefix?.resolved);
    const suffix = attachingPhones(trace.morphology?.realization?.suffix?.resolved);
    if (assembly && (
      (prefix.length && !equal(assembly.after[start].onset.slice(0, prefix.length), prefix)) ||
      (suffix.length && !equal(assembly.after[start + length - 1].coda.slice(-suffix.length), suffix))
    )) throw new Error("Affix realization disagrees with the assembled root span.");

    const record = (name: string, before: readonly SyllableSnapshot[], after: readonly SyllableSnapshot[], sequential: boolean) => {
      if (before.length !== length || after.length !== length) throw new Error(`Unexpected root span at ${name}.`);
      let changedSlots = 0;
      let netChangedSlots = 0;
      for (let index = 0; index < length; index++) {
        const source = before[index];
        const current = after[index];
        const change = rimeChange(source, current);
        const net = rimeChange(raw[index], current);
        const position = length === 1 ? "isolated" : index === 0 ? "initial" : index === length - 1 ? "final" : "medial";
        const mark = marked?.[index]?.stress ?? "unstressed";
        const shape = raw[index].coda.length === 0 ? "open" : "closed";
        const slotDimensions = [...dimensions, `mark=${mark}`, `position=${position}`, `shape=${shape}`, `stratum=${lengthBand}/${mark}/${position}/${shape}`];
        const illegal = violations(after, index);
        if (change !== "same") {
          changedSlots++;
          if (sequential && !seen.has(index)) {
            seen.add(index);
            firstChanges.set(index, name);
          }
        }
        if (net !== "same") netChangedSlots++;
        if (witnesses) for (const rule of illegal) {
          witnesses[`${name}/${rule}`] ??= {
            key: trace.random?.key, written: word.written.clean, index, source, current,
            raw: raw[index], change, net, rootSyllableStart: start,
          };
        }
        for (const dimension of slotDimensions) {
          const key = `${name}/${dimension}`;
          add(counts, key + "/slots");
          add(counts, key + "/delta/" + change);
          add(counts, key + "/net/" + net);
          if (change === "same" && source.stress !== current.stress) add(counts, key + "/stress-only");
          if (change === "same" && current.reducedNuclei?.length) add(counts, key + "/reduction-without-phone-change");
          if (seen.has(index)) {
            add(counts, key + "/ever-changed");
            if (net === "same") add(counts, key + "/restored");
          }
          if (change !== "same" && illegal.length) add(counts, key + "/changed-then-illegal");
          if (net !== "same" && illegal.length) add(counts, key + "/net-changed-and-illegal");
          add(counts, key + (illegal.length ? "/illegal" : "/legal"));
          for (const rule of illegal) add(counts, key + "/violations/" + rule);
        }
        if (detail && (change !== "same" || source.stress !== current.stress || illegal.length)) {
          evidence.push({ name, index, before: source, after: current, change, net, illegal });
        }
      }
      for (const dimension of dimensions) {
        const key = `${name}/${dimension}`;
        add(counts, key + "/words");
        if (changedSlots > 0) add(counts, key + "/words-any");
        if (changedSlots === length) add(counts, key + "/words-all");
        if (netChangedSlots > 0) add(counts, key + "/net-words-any");
        if (netChangedSlots === length) add(counts, key + "/net-words-all");
      }
    };

    const rootStages = [
      "generateSyllables", "repairClusters", "repairFinalCoda", "repairClusterShape",
      "repairHAfterBackVowel", "applyStress", "repairStressedNuclei",
      "repairNucleusWordPositions", "alternateUnstressedRootNuclei",
    ];
    record("rawRootSelection", raw, raw, true);
    for (const name of rootStages) {
      const stage = stages.get(name);
      if (!stage) {
        const expected = name !== "alternateUnstressedRootNuclei";
        add(counts, `stage-${expected ? "missing" : "skipped"}/${name}`);
        continue;
      }
      record(name, previous, stage.after, true);
      previous = stage.after;
    }
    const preAssembly = previous;
    const writer = stages.get("generateWrittenForm")?.before;
    if (!writer) throw new Error("Missing input to the root writer.");
    for (const repair of trace.repairs) {
      if (repair.nucleusReplacement) {
        add(counts, `indexed-repair/${repair.rule}`);
        add(counts, `indexed-repair/${repair.rule}/slot${repair.nucleusReplacement.syllableIndex}`);
      }
    }

    // Affixed domains branch at assembly. The strict projection keeps appended suffix phones.
    const strict = (syllables: readonly SyllableSnapshot[]) => syllables.slice(start, start + length);
    const assembled = (syllables: readonly SyllableSnapshot[]) =>
      strict(syllables).map((s, i) => ({
        ...s,
        onset: i === 0 ? s.onset.slice(prefix.length) : s.onset,
        coda: i === length - 1 && suffix.length ? s.coda.slice(0, -suffix.length) : s.coda,
      }));
    if (assembly) {
      if (suffix.length) {
        add(counts, "affix/suffix-added-coda-slots");
        add(counts, "affix/suffix-added-coda-phones", suffix.length);
        if (detail) evidence.push({ name: "suffixAddedCoda", index: length - 1, phones: suffix });
      }
      const affixedRoot = assembled(assembly.after);
      record("assembleMorphology", assembly.before, affixedRoot, true);
      record("assembleMorphologyStrict", assembly.before, strict(assembly.after), false);
      const finalRepair = stages.get("repairFinalStressedNuclei");
      if (finalRepair) {
        record("assembledFinalStressRepair", affixedRoot, assembled(finalRepair.after), true);
        add(counts, "affix/final-repaired-affix-only-slots", finalRepair.after.filter((s, i) =>
          (i < start || i >= start + length) && rimeChange(s, finalRepair.before[i]) !== "same").length);
      } else add(counts, "stage-missing/repairFinalStressedNuclei");
    } else add(counts, affixed ? "stage-missing/assembleMorphology" : "stage-skipped/assembleMorphology");
    if (affixed) record("copiedBackFinalRepair", preAssembly, writer, true);
    else add(counts, "stage-skipped/repairFinalStressedNuclei");
    record("deliveredWriter", raw, writer, false);
    const surface = stages.get("generatePronunciation");
    if (surface) {
      record("generatePronunciation", assembled(surface.before), assembled(surface.after), true);
      record("deliveredSurface", raw, assembled(surface.after), false);
      record("deliveredSurfaceStrict", raw, strict(surface.after), false);
    } else add(counts, "stage-missing/generatePronunciation");

    add(counts, "raw-boundary-reversal-verified");
    add(counts, "ever/words");
    add(counts, "ever/all-slots", length);
    add(counts, "ever/slots", seen.size);
    if (seen.size) add(counts, "ever/words-any");
    if (seen.size === length) add(counts, "ever/words-all");
    for (const stage of firstChanges.values()) add(counts, `first-change/${stage}`);
    const first = firstChanges.values().next().value;
    if (first) add(counts, `word-first-change/${first}`);
    return detail ? { raw, writer, rootSyllableStart: start, evidence, repairs: trace.repairs, structural: trace.structural, morphology: trace.morphology } : undefined;
  };
}
