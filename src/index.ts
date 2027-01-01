import { englishConfig } from "./config/english.js";
import { generateWord, generateWords } from "./default-runtime.js";
import * as phonemes from "./elements/phonemes.js";
import * as random from "./utils/random.js";

export { englishConfig, generateWord, generateWords };
export * from "./core/index.js";
export {
  LEGACY_ENGLISH_IDENTITIES,
  observeCmuToken,
  observeWordIdentity,
  PHONEME_IDENTITY_CONTRACT,
  projectIdentityStress,
  projectLegacyArpabet,
} from "./phonology/identity.js";
export type {
  CmuTokenObservation,
  CoarseProjectionItem,
  IdentityEntry,
  IdentityObservationOptions,
  ObservedPhoneInput,
  ObservedWordInput,
  Recorded,
  SegmentObservation,
  StressObservation,
  WordIdentityObservation,
} from "./phonology/identity.js";
export {
  narrowIpaProfile,
  phonesFromWord,
  toNarrowIpa,
  toNarrowPhones,
  toNarrowPronunciation,
} from "./phonology/narrow-ipa.js";
export type {
  NarrowIpaOptions,
  NarrowIpaProfile,
  NarrowIpaProfileId,
  NarrowPhoneIn,
  NarrowPhoneOut,
  NarrowIpaRemap,
} from "./phonology/narrow-ipa.js";

export default {
  generateWord,
  random,
  phonemes,
};
