import { createGenerator, englishConfig } from "../../../src/index.ts";

export const policies = {
  current: englishConfig,
  early: {
    ...englishConfig,
    syllableStructure: {
      ...englishConfig.syllableStructure,
      letterLengthRelaxedAfter: { 1: { 2: 1, 3: 1 } },
    },
  },
  off: { ...englishConfig, experimentalWrittenTargeting: "off" },
  respell: { ...englishConfig, experimentalWrittenTargeting: "respell" },
  moderate: {
    ...englishConfig,
    syllableStructure: {
      ...englishConfig.syllableStructure,
      letterLengthRelaxedAfter: { 1: { 2: 2, 3: 1 } },
    },
  },
};
export const arms = Object.keys(policies);
export const generators = arms.map((key) => createGenerator(policies[key]));
