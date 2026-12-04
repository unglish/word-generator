import assert from "node:assert/strict";
import { createGenerator, englishConfig } from "../../../src/index.js";
import type { LanguageConfig } from "../../../src/config/language.js";
import "../../../src/core/engines/sound-first.js";
import { verifyBaseSpellingEvidence } from "../../../src/core/spelling-evidence.js";
import { findExample } from "../../../src/test-support/find-example.js";

export function verifyLiveSpellingCertificates() {
  return ["legacy-weighted", "joint-rime-onset", "sound-first"].map(engine => {
    const config: LanguageConfig = {
      ...englishConfig,
      rootEngine: engine,
      writtenFormConstraints: {
        ...englishConfig.writtenFormConstraints,
        policy: "preserve-phones",
        maxConsonantLetters: 1,
        maxFinalConsonantLetters: 1,
      },
    };
    const { word, seed } = findExample(candidate => (candidate.trace?.baseSpelling?.certificates?.length ?? 0) > 0, {
      generator: createGenerator(config),
      options: { mode: "lexicon", morphology: false },
      property: `a spelling certificate from ${engine}`,
      limit: 256,
    });
    const trace = word.trace?.baseSpelling;
    assert.ok(trace?.certificates);
    assert.equal(word.trace?.engine, engine);
    const certificates = trace.certificates.length;
    assert.doesNotThrow(() => {
      assert.equal(verifyBaseSpellingEvidence(trace, config).verifiedCertificates, certificates);
    }, `replay of ${engine} at seed ${seed}`);
    return { engine, seed, certificates };
  });
}
