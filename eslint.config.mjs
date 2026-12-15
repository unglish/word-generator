import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import { noBranchAssertion } from "./scripts/lib/no-branch-assertion.mjs";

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
          regex: "(^|/)(config/english(-roots)?|elements/phonemes)(\\.js)?$",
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
    // Root engines are built from their own configs. Only the registry's
    // language adapters translate a LanguageConfig into an engine config.
    // Inline import("…").LanguageConfig types are not caught here.
    // pronounce.ts and phonotactic-tables.ts are also imported by engines but
    // still read English phonemes and LanguageConfig; #594 step 2 moves them.
    files: [
      "src/core/engines/**/*.ts",
      "src/core/legacy-weighted.ts",
      "src/core/root-engine.ts",
      "src/core/shape-planner.ts",
      "src/core/segment-boundaries.ts",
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
      "src/core/engines/language-adapters.ts",
      "src/core/engines/registry.ts",
      "**/*.test.ts",
    ],
    rules: languageConfigBoundary("Root engines", "src/core/engines/language-adapters.ts"),
  },
  {
    // Writers other than legacy take their own config. Only the writers'
    // language adapters translate a LanguageConfig into a writer config.
    files: ["src/core/writers/**/*.ts"],
    ignores: [
      "src/core/writers/legacy.ts",
      "src/core/writers/registry.ts",
      "src/core/writers/language-adapters.ts",
      "**/*.test.ts",
    ],
    rules: languageConfigBoundary("Writers", "src/core/writers/language-adapters.ts"),
  },
  {
    files: ["src/core/engines/**/*.ts"],
    ignores: ["src/core/engines/builtin.ts", "src/core/engines/sound-first.ts", "**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{
        group: ["**/registry.js", "**/language-adapters.js"],
        message: "Only engine registration modules connect factories to the language adapters and registry.",
      }] }],
    },
  },
  {
    files: ["**/*.test.ts", "**/*.spec.ts"],
    plugins: { local: { rules: { "no-branch-assertion": noBranchAssertion } } },
    rules: { "local/no-branch-assertion": "error" },
  },
);
