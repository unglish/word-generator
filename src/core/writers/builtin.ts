/** Register the shipped writers. */
import { DIRECT_WRITER_ID, FITTED_PAIR_TRIGRAM_WRITER_ID, NO_WRITER_ID } from "../../config/builtin-ids.js";
import { BaseSpelling } from "../base-spelling.js";
import { startSpelling } from "./spelling.js";
import { createFittedPairTrigramWriter } from "./fitted-pair-trigram.js";
import { registerWriter } from "./registry.js";
import { fittedPairTrigramConfig } from "./spelling-adapter.js";

registerWriter({
  id: FITTED_PAIR_TRIGRAM_WRITER_ID,
  shared: true,
  configFromSpelling: fittedPairTrigramConfig,
  create: createFittedPairTrigramWriter,
});

registerWriter({
  id: DIRECT_WRITER_ID,
  shared: true,
  configFromSpelling: ({ mapping }) => {
    if (!mapping) throw new Error("The direct writer requires spelling.mapping");
    return mapping;
  },
  create: mapping => ({
    id: DIRECT_WRITER_ID,
    scope: "word",
    write({ syllables, trace }) {
      const spelling = startSpelling(syllables, trace);
      for (const phone of spelling.phones) {
        const form = mapping.get(phone.soundAtSpelling);
        if (!form) throw new Error(`No spelling for /${phone.soundAtSpelling}/`);
        spelling.append(phone, form, { weights: [[form, 1]], roll: 0 });
      }
      return spelling.finish();
    },
  }),
});

registerWriter({
  id: NO_WRITER_ID,
  shared: true,
  configFromSpelling: () => undefined,
  create: () => ({
    id: NO_WRITER_ID,
    scope: "none",
    write: () => ({ written: { clean: "", hyphenated: "" }, spelling: new BaseSpelling([], false) }),
  }),
});
