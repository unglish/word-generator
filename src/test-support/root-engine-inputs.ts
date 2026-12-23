/** What a generator built from `config` hands its root engine. */
import type { LanguageConfig } from "../config/language.js";
import { configSections } from "../core/config-sections.js";
import { jointRimeOnsetConfig } from "../core/engines/builtin.js";
import { buildRootPhonology } from "../core/root-engine.js";

export const jointRimeOnsetConfigFor = (config: LanguageConfig) => jointRimeOnsetConfig(configSections(config).root);
export const rootPhonologyFor = (config: LanguageConfig) => buildRootPhonology(configSections(config).phonology);
