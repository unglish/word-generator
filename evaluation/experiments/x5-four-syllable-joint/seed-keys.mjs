import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createSeededRng } from "./engine/src/utils/random.ts";

const file = path => readFileSync(new URL(path, import.meta.url));
const json = path => JSON.parse(file(path));
const protocol = json("../x5-rhythm/base/evaluation/quality/protocol.json");
const prior = json("../x5-rhythm/confirmation-seeds.json");
const followup = ["tuning", "replication", "terminal"];
const digests = json("./seed-digests.json");
const roles = new Map([
  ["originalDevelopment", protocol.profiles.flatMap(p => p.seeds.development)],
  ["originalValidation", protocol.profiles.flatMap(p => p.seeds.validation)],
  ["trial02Confirmation", Object.values(prior).flat()],
  ...followup.map(role => [`stable-${role}`, Object.values(json(`../x5-rhythm-followup/${role}-seeds.json`)).flat()]),
]);
for (const [name, digest] of Object.entries(digests)) {
  assert.equal(createHash("sha256").update(file(name)).digest("hex"), digest);
  roles.set(name, Object.values(json(name)).flat());
}
const seeds = new Set();
const keys = new Map();
const counts = {};
for (const [role, list] of roles) {
  counts[role] = { seeds: list.length, keys: 0 };
  for (const seed of list) {
    assert(!seeds.has(seed), "Seed shared by roles");
    seeds.add(seed);
    const random = createSeededRng(seed);
    for (let draw = 0; draw < (role.endsWith(".json") ? 12000 : 10000); draw++) {
      const key = BigInt(random() * 2 ** 32) << 32n | BigInt(random() * 2 ** 32);
      assert(!keys.has(key), `Reused word key in ${role} and ${keys.get(key)}`);
      keys.set(key, role);
      counts[role].keys++;
    }
  }
}
console.log(JSON.stringify({ roles: counts, distinctSeeds: seeds.size, distinct64BitKeys: keys.size }, null, 2));
