import type { LanguageConfig } from "../config/language.js";
import { buildGraphemeMaps } from "../elements/graphemes/index.js";

/** Make a rare spelling easier to exercise while retaining its positional and context rules. */
export function boostGraphemeForms(config: LanguageConfig, phoneme: string, forms: readonly string[], factor: number): LanguageConfig {
  const graphemes = config.graphemes.map(g => g.phoneme === phoneme && forms.includes(g.form)
    ? { ...g, frequency: g.frequency * factor }
    : g);
  return { ...config, graphemes, graphemeMaps: buildGraphemeMaps(graphemes).graphemeMaps };
}
