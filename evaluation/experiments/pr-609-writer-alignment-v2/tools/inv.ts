import { graphemes } from "../../../../src/elements/graphemes/index.js";
const keys = [...new Set(graphemes.map(g => `${g.form}\t${g.phoneme}`))].sort();
console.log(keys.join("\n"));
