/** Generates, archives and counts one stream of draws. Also the worker thread that `capture.ts` starts for a stream. */
import { createWriteStream } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parentPort, workerData } from "node:worker_threads";
import { createGzip } from "node:zlib";
import { checkoutOptions, loadGenerator, withRootEngine, type GeneratorCheckout } from "./generator-checkout.js";
import type { Draw, Profile } from "./model.js";
import { streamFile } from "./run-files.js";
import { addDraw, emptyTally, type StreamTally } from "./tally.js";

export interface StreamRequest {
  generatorRoot: string;
  rootEngine: string | undefined;
  out: string;
  profile: Profile;
  seed: number;
  words: number;
  reviewDraws: number;
  aliases: Record<string, string>;
}

export function* generatedDraws(
  generator: GeneratorCheckout, profile: Profile, seed: number, count: number, rootEngine?: string,
): Generator<Draw> {
  const { createGenerator, englishConfig } = generator;
  if (rootEngine && !createGenerator) throw new Error("The generator checkout has no createGenerator to choose a root engine with.");
  const { generateWord } = (rootEngine && createGenerator?.(withRootEngine(englishConfig, rootEngine))) || generator;
  const options = checkoutOptions(generator, { ...profile.options, rand: generator.createSeededRng(seed), trace: true });
  for (let drawIndex = 0; drawIndex < count; drawIndex++) {
    yield { profile: profile.id, seed, drawIndex, word: generateWord(options) };
  }
}

export async function captureStream(request: StreamRequest): Promise<StreamTally> {
  const { generatorRoot, rootEngine, out, profile, seed, words, reviewDraws, aliases } = request;
  const generator = await loadGenerator(generatorRoot);
  const tally = emptyTally(seed);
  function* lines() {
    for (const draw of generatedDraws(generator, profile, seed, words, rootEngine)) {
      addDraw(tally, draw, reviewDraws, aliases);
      yield `${JSON.stringify(draw)}\n`;
    }
  }
  const file = createWriteStream(join(out, streamFile(profile.id, seed)), { flags: "wx" });
  await pipeline(Readable.from(lines()), createGzip(), file);
  return tally;
}

export const STREAM_WORKER = "capture-stream";
if (workerData?.worker === STREAM_WORKER) parentPort?.postMessage(await captureStream(workerData.request));
