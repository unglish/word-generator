import { readFile } from "node:fs/promises";
import type { Protocol } from "../quality/model.js";
import { validateProtocol } from "../quality/capture.js";
import { englishConfig } from "../../src/index.js";

export const BASE = "bdf494fa817f60adbdf1513367baa04c3c6ceb71";
export const protocol: Protocol = JSON.parse(await readFile(new URL("../quality/protocol.json", import.meta.url), "utf8"));
validateProtocol(protocol);
export const profiles = protocol.profiles.filter(({ id }) => id === "lexicon-bare" || id === "lexicon-default");
export const targets = {
  production: englishConfig,
  control: { ...englishConfig, syllableStructure: {
    ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined,
  } },
};
export const arms = ["A", "B", "C", "D"] as const;
export type Arm = typeof arms[number];
