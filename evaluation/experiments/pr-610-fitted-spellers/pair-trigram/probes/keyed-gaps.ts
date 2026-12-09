// Which stress-keyed vowels have no one-sound pair in the aligned roots.
import { readAligned } from "./ngram.ts";
import { englishConfig, fallback } from "./common.ts";
import { stressWriters } from "./variants.ts";
const vowels = englishConfig.phonemes.filter((p: any) => p.role === "vowel" || p.type === "vowel" || /[aeiouæɑɔəɛɪʊʌɚɜ]/.test(p.sound)).map((p: any) => p.sound);
const { keyedFallback } = stressWriters(readAligned(process.argv[2]), englishConfig.phonemes.map((p: any) => p.sound), fallback);
console.log(Object.entries(keyedFallback).filter(([k]) => vowels.includes(k.split("~")[0])).map(([k, v]) => `${k}=${v}`).join(" "));
