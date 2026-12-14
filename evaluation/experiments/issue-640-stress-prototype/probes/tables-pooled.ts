// Scratch: are the fitted engine tables for "mono" and "final" (and "mono" and "init") the same rows?
const [REPO] = process.argv.slice(2);
const t = JSON.parse(await Bun.file(`${REPO}/data/fitted/e2-engine-tables-v1.json`).text());
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
for (const key of Object.keys(t)) {
  const v = t[key];
  if (!v || typeof v !== "object" || Array.isArray(v)) { console.log(key, "(not keyed)", typeof v); continue; }
  const ks = Object.keys(v);
  const sizes = ks.slice(0, 8).map((k) => `${k}:${Array.isArray(v[k]) ? v[k].length : Object.keys(v[k] ?? {}).length}`).join(" ");
  let note = "";
  if ("mono" in v && "final" in v) note += ` mono==final ${same(v.mono, v.final)}`;
  if ("mono" in v && "init" in v) note += ` mono==init ${same(v.mono, v.init)}`;
  if ("medial" in v && "final" in v) note += ` medial==final ${same(v.medial, v.final)}`;
  console.log(`${key}: ${ks.length} keys [${sizes}]${note}`);
}
