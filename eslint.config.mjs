import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import { noBranchAssertion } from "./scripts/lib/no-branch-assertion.mjs";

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
    files: [
      "src/core/engines/**/*.ts",
      "src/core/legacy-weighted.ts",
      "src/core/root-engine.ts",
      "src/core/shape-planner.ts",
      "src/core/segment-boundaries.ts",
      "src/core/cluster-building.ts",
      "src/core/root-final-codas.ts",
      "src/core/repair.ts",
    ],
    ignores: [
      "src/core/engines/language-adapters.ts",
      "src/core/engines/registry.ts",
      "src/core/engines/builtin.ts",
      "**/*.test.ts",
    ],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", {
        patterns: [
          {
            group: ["**/config/language.js"],
            importNames: ["LanguageConfig"],
            message: "Root engines take their own config. Translate a LanguageConfig in src/core/engines/language-adapters.ts.",
          },
          {
            group: ["**/config/english.js", "**/config/english-roots.js", "**/elements/phonemes.js"],
            message: "Root engines take English data only through their engine config. Read it in src/core/engines/language-adapters.ts.",
          },
          {
            group: ["**/index.js", "**/index"],
            message: "Engine modules import from the defining module, not the package entry point, so the LanguageConfig boundary stays visible.",
          },
        ],
      }],
    },
  },
  {
    files: ["**/*.test.ts", "**/*.spec.ts"],
    plugins: { local: { rules: { "no-branch-assertion": noBranchAssertion } } },
    rules: { "local/no-branch-assertion": "error" },
  },
);
