export function rejectRemovedGenerationMode(argv) {
  if (argv.some(arg => arg === "--mode" || arg.startsWith("--mode="))) {
    throw new Error("The --mode option was removed. Omit it to generate lexicon words.");
  }
}
