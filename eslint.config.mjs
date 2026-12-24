import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import { noBranchAssertion } from "./scripts/lib/no-branch-assertion.mjs";

const ENGLISH_DATA = "(^|/)(config/(data/.*|english[^/]*|weights)|elements/[^/]*)(\\.js)?$";

const SOUND_MESSAGE = "src/core works for any language. Name sounds in the generator's config, or test a sound's features.";
const IPA_STRING = { selector: "Literal[value=/[æðŋθɐ-ʯ]/]", message: SOUND_MESSAGE };
/** One letter can name a sound, as "s" and "i:" do. A flag passed to RegExp is not a sound. */
const ONE_LETTER_STRING = {
  selector: "Literal[value=/^[a-z]:?$/]:not(NewExpression[callee.name='RegExp'] > Literal)",
  message: SOUND_MESSAGE,
};

/** Keep a module family's own config apart from the language config that `adapters` translates. */
function languageConfigBoundary(subject, adapters) {
  return {
    "@typescript-eslint/no-restricted-imports": ["error", {
      patterns: [
        {
          regex: "(^|/)config/language(\\.js)?$",
          importNames: ["LanguageConfig"],
          message: `${subject} take their own config. Translate a LanguageConfig in ${adapters}.`,
        },
        {
          regex: ENGLISH_DATA,
          message: `${subject} take English data only through their own config. Read it in ${adapters}.`,
        },
        {
          regex: "^(\\.\\.?/)*\\.\\.(/(index(\\.js)?)?)?$",
          message: `${subject} import from the defining module, not the package entry point, so the LanguageConfig boundary stays visible.`,
        },
      ],
    }],
  };
}

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      ecmaVersion: 12,
      sourceType: "module",
    },
    rules: {
      indent: ["error", 2],
      "linebreak-style": ["error", "unix"],
      quotes: ["error", "double"],
      semi: ["error", "always"],
    },
  },
  {
    // Listed modules below have a stricter version of this rule, which replaces it.
    files: ["src/core/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns: [{
        regex: ENGLISH_DATA,
        message: "src/core works for any language. Take the data from the generator's config.",
      }] }],
      "no-restricted-syntax": ["error", IPA_STRING],
    },
  },
  {
    // Writers and morphology also compare written letters.
    files: ["src/core/**/*.ts"],
    ignores: ["**/*.test.ts", "src/core/writers/**", "src/core/morphology/**"],
    rules: { "no-restricted-syntax": ["error", IPA_STRING, ONE_LETTER_STRING] },
  },
  {
    // Varieties of English share these. Each variety's own data comes in through EnglishVariety.
    files: ["src/config/english-*.ts", "src/elements/english-inventory.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns: [{
        regex: "(^|/)(data/.*|english|elements/phonemes)(\\.js)?$",
        message: "Varieties of English share this file. Take their data from the EnglishVariety it is given.",
      }] }],
    },
  },
  {
    // Root engines are built from the config's root section and the shared
    // phonology. Only config-sections.ts splits a LanguageConfig into those.
    // Inline import("…").LanguageConfig types are not caught here.
    files: [
      "src/core/engines/**/*.ts",
      "src/core/root-engine.ts",
      "src/core/shape-planner.ts",
      "src/core/segment-boundaries.ts",
      "src/core/phonotactic-tables.ts",
      "src/core/pronounce.ts",
      "src/core/cluster-building.ts",
      "src/core/root-final-codas.ts",
      "src/core/repair.ts",
      "src/core/junction.ts",
      "src/core/nucleus-repair.ts",
      "src/core/stress-repair.ts",
      "src/core/fitted-stress.ts",
      "src/core/fitted-stress-data.ts",
      "src/core/segment-selection.ts",
      "src/core/coda-shape.ts",
      "src/core/nucleus-position.ts",
      "src/core/rime-compatibility.ts",
      "src/core/root-repetition.ts",
      "src/core/stage-streams.ts",
      "src/core/trace.ts",
    ],
    ignores: [
      "**/*.test.ts",
    ],
    rules: languageConfigBoundary("Root engines", "src/core/config-sections.ts"),
  },
  {
    // Writers and morphology read their own config sections.
    files: ["src/core/writers/**/*.ts", "src/core/morphology/**/*.ts", "src/core/syllable-sampling.ts"],
    ignores: ["**/*.test.ts"],
    rules: languageConfigBoundary("Writers and morphology", "src/core/config-sections.ts"),
  },
  {
    files: ["src/core/engines/**/*.ts"],
    ignores: ["src/core/engines/builtin.ts", "**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{
        group: ["**/registry.js", "**/builtin.js"],
        message: "Only builtin.ts registers engine factories.",
      }] }],
    },
  },
  {
    files: ["**/*.test.ts", "**/*.spec.ts"],
    plugins: { local: { rules: { "no-branch-assertion": noBranchAssertion } } },
    rules: { "local/no-branch-assertion": "error" },
  },
);
