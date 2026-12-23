import type { Affix, BoundaryTransform, MorphophonemicRule } from "./language.js";

/** What a language's affixes share. {@link expandAffixes} turns it into plain affixes. */
export interface AffixRules<Family extends string, Spelling extends string, Sound extends string> {
  /** Spelling rules at the join. They apply in the order written here. */
  readonly spelling: Readonly<Record<Spelling, FamilySpellingRule>>;
  readonly sounds: Readonly<Record<Sound, MorphophonemicRule>>;
  readonly families: Readonly<Record<Family, AffixFamily<Spelling>>>;
}

export interface FamilySpellingRule {
  readonly rule: BoundaryTransform;
  /** A family passes the rule on only to affixes whose spelling matches. */
  readonly affixes?: RegExp;
}

/** Settings an affix inherits unless it has its own. */
export interface AffixFamily<Spelling extends string> extends Pick<Affix, "stressEffect" | "hostCondition"> {
  readonly spelling: readonly Spelling[];
}

type SharedSetting = "stressEffect" | "hostCondition" | "boundaryTransforms" | "morphophonemicRules";

export interface FamilyAffix<Family extends string, Spelling extends string, Sound extends string>
  extends Omit<Affix, SharedSetting>, Partial<Pick<Affix, "stressEffect" | "hostCondition">> {
  readonly family: Family;
  /** Exactly these spelling rules, in place of the family's. */
  readonly spelling?: readonly Spelling[];
  /** Family spelling rules this affix does without. */
  readonly withoutSpelling?: readonly Spelling[];
  readonly sounds?: readonly Sound[];
}

/** Give each affix its family's settings and look up the rules it names. */
export function expandAffixes<Family extends string, Spelling extends string, Sound extends string>(
  rules: AffixRules<Family, Spelling, Sound>,
  affixes: readonly FamilyAffix<Family, Spelling, Sound>[],
): Affix[] {
  const spellingOrder = Object.keys(rules.spelling) as Spelling[];
  return affixes.map(({ family, spelling, withoutSpelling, sounds, ...affix }) => {
    const { spelling: shared, ...inherited } = rules.families[family];
    const inherits = (name: Spelling) => shared.includes(name) && !withoutSpelling?.includes(name)
      && (rules.spelling[name].affixes?.test(affix.written) ?? true);
    const names = spellingOrder.filter((name) => spelling ? spelling.includes(name) : inherits(name));
    return {
      ...inherited,
      ...affix,
      ...(names.length ? { boundaryTransforms: names.map((name) => rules.spelling[name].rule) } : {}),
      ...(sounds?.length ? { morphophonemicRules: sounds.map((name) => rules.sounds[name]) } : {}),
    };
  });
}
