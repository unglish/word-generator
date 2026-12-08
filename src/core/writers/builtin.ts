/** Register the shipped writers under their ids. */
import { legacyWriter } from "./legacy.js";
import { registerWriter } from "./registry.js";

registerWriter(legacyWriter);
