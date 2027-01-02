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
