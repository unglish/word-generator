import unglish from "./index";
import { createWordSearch } from "./core/generate";
import { defaultRuntime } from "./default-runtime";

self.unglish = unglish;
self.createWordSearch = (words, options) => createWordSearch(defaultRuntime, words, options);
