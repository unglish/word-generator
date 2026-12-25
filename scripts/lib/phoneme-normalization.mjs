import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONFIG_PATH = join(process.cwd(), 'data', 'cmu', 'phoneme-normalization.json');

let cachedNormalization = null;

export function loadPhonemeNormalization() {
  cachedNormalization ??= JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
  return cachedNormalization;
}

export function toPercentMap(rawCounts) {
  const total = Object.values(rawCounts).reduce((a, b) => a + b, 0);
  const out = {};
  for (const [k, count] of Object.entries(rawCounts)) {
    out[k] = total > 0 ? (count / total) * 100 : 0;
  }
  return out;
}

export function sortByValueDesc(obj) {
  return Object.fromEntries(
    Object.entries(obj).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
  );
}
