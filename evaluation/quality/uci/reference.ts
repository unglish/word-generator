/** The ordinary words that the scorer ranks against, as the sounds of their first dictionary pronunciation. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { observeWordIdentity, projectLegacyArpabet, type ObservedWordInput } from "../../../src/phonology/identity.js";
import { parseCmuRecords, selectCompatibleCmu } from "../../corpus/cmu.js";
import { readPinned } from "../../corpus/joint.js";
import { CMU_SHA256, sha256 } from "../../review/wordlikeness/model.js";
import { digest } from "../serialization.js";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const DATA = join(ROOT, "evaluation/quality/uci/data");
const ROWS_FILE = "ordinary-surface-phones.txt.gz";
const PIN_FILE = "reference.json";
const SPELLINGS_SHA256 = "9b61f2af444a2177d3cac89464d81e39970ef65a0fab54b3a18465a5dc6c5f3b";

/** What the rows are and where they come from. `descriptorSha256` names them in reports. */
interface ReferencePin {
  descriptor: { provenance: { rowsSha256: string } };
  descriptorSha256: string;
}
const readPin = async (): Promise<ReferencePin> => JSON.parse(await readFile(join(DATA, PIN_FILE), "utf8"));

export async function readSpellings(): Promise<string[]> {
  return (await readPinned(join(ROOT, "data/cmu/ordinary/spellings.txt"), SPELLINGS_SHA256)).trimEnd().split("\n");
}

export async function loadReference() {
  const { descriptor, descriptorSha256 } = await readPin();
  const text = gunzipSync(await readFile(join(DATA, ROWS_FILE))).toString("utf8");
  if (sha256(text) !== descriptor.provenance.rowsSha256) throw new Error("The UCI reference differs from its pinned rows.");
  return { descriptorSha256, spellings: await readSpellings(), rows: text.trimEnd().split("\n").map(line => line.split(" ")) };
}

/** Rebuild the reference from the dictionary. Write it to `out`, or check that it is the shipped one. */
export async function buildReference(dictionary: string, out?: string): Promise<ReferencePin> {
  const { entries } = selectCompatibleCmu(parseCmuRecords(await readPinned(dictionary, CMU_SHA256)));
  const phonesOf = new Map(entries.map(({ spelling, phones }) => [spelling, phones]));
  const lines = (await readSpellings()).map(spelling => {
    const phones = phonesOf.get(spelling);
    if (!phones) throw new Error(`Missing compatible pronunciation for ${spelling}.`);
    return `${phones.map(({ base }) => base).join(" ")}\n`;
  });
  const text = lines.join("");
  const shipped = await readPin();
  const descriptor = { ...shipped.descriptor, provenance: { ...shipped.descriptor.provenance, rowsSha256: sha256(text) } };
  const pin: ReferencePin = { descriptor, descriptorSha256: digest(descriptor) };
  if (out !== undefined) {
    await mkdir(out);
    await writeFile(join(out, ROWS_FILE), gzipSync(text), { flag: "wx" });
    await writeFile(join(out, PIN_FILE), `${JSON.stringify(pin, null, 2)}\n`, { flag: "wx" });
  } else if (pin.descriptorSha256 !== shipped.descriptorSha256) {
    throw new Error("Rebuilt UCI reference differs from the shipped reference.");
  }
  return pin;
}

/** A word's sounds in the reference's symbols, or the sounds it has none for. */
export type Projection = { kind: "projected"; phones: string[] } | { kind: "ineligible"; unmapped: string[] };

export function projectSurface(word: ObservedWordInput): Projection {
  const { segments, ...observed } = observeWordIdentity(word, { sourceProfile: "english-legacy-v1", layer: "surface" });
  const { items } = projectLegacyArpabet({ ...observed, segments });
  const unmapped = items.flatMap(({ token, sourceIndex }) => token === null ? [segments[sourceIndex].rawSound] : []);
  if (unmapped.length || !items.length) return { kind: "ineligible", unmapped };
  return { kind: "projected", phones: items.flatMap(({ token }) => token ?? []) };
}
