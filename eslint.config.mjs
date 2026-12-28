import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import { importsOnly } from "./scripts/lib/imports-only.mjs";
import { noBranchAssertion } from "./scripts/lib/no-branch-assertion.mjs";

const local = { rules: { "imports-only": importsOnly, "no-branch-assertion": noBranchAssertion } };

/** The generator core and what it is built on. A name that ends in a slash is a folder. */
const ANY_LANGUAGE = [
  "src/core/",
  "src/utils/",
  "src/types.ts",
  "src/config/builtin-ids.ts",
  "src/config/copy-settings.ts",
  "src/config/language.ts",
  "src/config/optional-setting.ts",
];

/** What the varieties of English share. Each variety's own data comes in through EnglishVariety. */
const SHARED_ENGLISH = [
  "src/config/affix-families.ts",
  "src/config/english-roots.ts",
  "src/config/english-suffixes.ts",
  "src/config/english-variety.ts",
  "src/config/weights.ts",
  "src/elements/english-inventory.ts",
];

/** Each list belongs to one variety: its config, its vowels and its dictionary counts. */
const VARIETIES = [
  ["src/config/english.ts", "src/elements/phonemes.ts", "src/config/data/american/"],
  ["src/config/british-english.ts", "src/elements/british-vowels.ts", "src/config/data/british/"],
];

/** Let `modules` import nothing but `allowed`. */
function importBoundary(modules, allowed, message) {
  return {
    files: modules.map((name) => name.endsWith("/") ? `${name}**/*.ts` : name),
    ignores: ["**/*.test.ts", "**/*.bench.ts"],
    plugins: { local },
    rules: { "local/imports-only": ["error", { allowed, message }] },
  };
}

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
  importBoundary(ANY_LANGUAGE, ANY_LANGUAGE, "The generator core works for any language. Take the data from the generator's config."),
  importBoundary(
    SHARED_ENGLISH, [...ANY_LANGUAGE, ...SHARED_ENGLISH],
    "Varieties of English share this file. Take their data from the EnglishVariety it is given.",
  ),
  ...VARIETIES.map((own) => importBoundary(
    own, [...ANY_LANGUAGE, ...SHARED_ENGLISH, ...own],
    "Each variety of English keeps its own data. Put what they share in english-variety.ts or english-inventory.ts.",
  )),
  {
    files: ["src/core/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: { "no-restricted-syntax": ["error", IPA_STRING] },
  },
  {
    // Writers and morphology also compare written letters.
    files: ["src/core/**/*.ts"],
    ignores: ["**/*.test.ts", "src/core/writers/**", "src/core/morphology/**"],
    rules: { "no-restricted-syntax": ["error", IPA_STRING, ONE_LETTER_STRING] },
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
      "src/core/root-stress.ts",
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
    plugins: { local },
    rules: {
      "local/no-branch-assertion": "error",
      "no-restricted-properties": ["error", {
        object: "vi",
        property: "mock",
        message: "Test files share loaded modules, so vi.mock may not replace one. In the test, call vi.resetModules() and vi.doMock(), then import the module; undo both when the test finishes.",
      }],
    },
  },
);
