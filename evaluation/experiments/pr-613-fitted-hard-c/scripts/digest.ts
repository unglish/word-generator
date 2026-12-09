// #604 W5 hard c: output digests through the public API, to compare two checkouts.
//   REPO=<checkout> bun digest.ts [--words 5000] [--roots 20000] [--first 3604000] [--dump <dir>]
// For each writer: SHA-256 of `words` traced words (JSON of the whole Word, trace included) and of `roots`
// bare roots (`morphology: false`; written form and pronunciation). The default generator is English as
// shipped (`legacy`); the fitted writers use the config in docs/fitted-writer.md. With --dump, writes one
// line per word so two checkouts can be diffed word by word.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const R = process.env.REPO;
if (!R) throw new Error("Set REPO to a checkout of unglish/word-generator.");
const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const WORDS = Number(arg("words", "5000")), ROOTS = Number(arg("roots", "20000")), FIRST = Number(arg("first", "3604000"));
const DUMP = arg("dump");
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);

const fitted = (writer: string) => {
  const doubling = { ...englishConfig.doubling };
  delete doubling.medialOnset;
  return { ...englishConfig, writer, gapSpellings: [], doubling };
};
const configs: Record<string, any> = {
  default: englishConfig,
  "fitted-context-free": fitted("fitted-context-free"),
  "fitted-pair-bigram": fitted("fitted-pair-bigram"),
  "fitted-pair-trigram": fitted("fitted-pair-trigram"),
};
if (DUMP) mkdirSync(DUMP, { recursive: true });
for (const [name, config] of Object.entries(configs)) {
  const generator = createGenerator(config);
  const words = createHash("sha256"), roots = createHash("sha256");
  const wordLines: string[] = [], rootLines: string[] = [];
  for (let seed = FIRST; seed < FIRST + WORDS; seed++) {
    const word = generator.generateWord({ seed, trace: true });
    words.update(JSON.stringify(word));
    if (DUMP) wordLines.push(`${seed}\t${word.written.clean}\t${word.pronunciation}`);
  }
  for (let seed = FIRST; seed < FIRST + ROOTS; seed++) {
    const word = generator.generateWord({ seed, morphology: false });
    const line = `${word.written.clean}\t${word.written.hyphenated}\t${word.pronunciation}`;
    roots.update(line + "\n");
    if (DUMP) rootLines.push(`${seed}\t${line}`);
  }
  console.log(`${name}\t${WORDS} traced words ${words.digest("hex").slice(0, 16)}\t${ROOTS} roots ${roots.digest("hex").slice(0, 16)}`);
  if (DUMP) {
    writeFileSync(`${DUMP}/${name}-words.tsv`, wordLines.join("\n") + "\n");
    writeFileSync(`${DUMP}/${name}-roots.tsv`, rootLines.join("\n") + "\n");
  }
}
