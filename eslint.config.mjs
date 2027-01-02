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
  "src/config/language.ts",
];

/** What the varieties of English share. Each variety's own data comes in through EnglishVariety. */
const SHARED_ENGLISH = [
  "src/config/english-roots.ts",
  "src/config/english-suffixes.ts",
  "src/config/english-variety.ts",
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
    ignores: ["**/*.test.ts"],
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

/** Files whose types ESLint reads, with the projects that hold them. */
const TYPED = ["src/**/*.ts", "scripts/**/*.ts", "evaluation/**/*.ts", "demo/review/**/*.ts"];
const PROJECTS = ["tsconfig.test.json", "tsconfig.review.json", "tsconfig.quality.json", "tsconfig.corpus.json"];

/** What code written in a hurry, or by an AI, gets wrong most: unhandled cases, `any`, needless or hidden casts, and lost promises. */
const TYPE_SAFETY = {
  "@typescript-eslint/switch-exhaustiveness-check": ["error", { allowDefaultCaseForExhaustiveSwitch: false, requireDefaultForNonUnion: true }],
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-non-null-assertion": "error",
  "@typescript-eslint/no-unnecessary-type-assertion": "error",
  "@typescript-eslint/no-floating-promises": "error",
  "@typescript-eslint/no-misused-promises": "error",
  "@typescript-eslint/consistent-type-imports": ["error", { disallowTypeAnnotations: false }],
};

/** The tools read much JSON, whose type is `any` until they name it. The engine has no such excuse. */
const NO_UNSAFE = Object.fromEntries(["argument", "assignment", "call", "member-access", "return"].map((use) => [`@typescript-eslint/no-unsafe-${use}`, "error"]));

/** Just above what the engine needs today. Split a function that outgrows them. */
const SIZE_LIMITS = {
  complexity: ["error", 20],
  "max-depth": ["error", 4],
  "max-params": ["error", 6],
  "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
};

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
    files: TYPED,
    languageOptions: { parserOptions: { project: PROJECTS, tsconfigRootDir: import.meta.dirname } },
  },
  { files: TYPED, ignores: ["**/*.test.ts", "**/*.spec.ts", "scripts/fixtures/**"], rules: TYPE_SAFETY },
  { files: ["src/**/*.ts"], ignores: ["**/*.test.ts"], rules: NO_UNSAFE },
  {
    files: ["src/**/*.ts"],
    ignores: ["**/*.test.ts", "src/config/data/**", "src/phonotactic/arpabet-bigrams.ts"],
    rules: SIZE_LIMITS,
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
