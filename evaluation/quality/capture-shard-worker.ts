import { parentPort } from "node:worker_threads";
import { loadGenerator } from "./generator-checkout.js";
import { runCaptureShard, type GeneratorModule, type Profile, type ShardResult } from "./capture-shard.js";

export interface CaptureShardRequest {
  id: number;
  generatorRoot: string;
  rootEngine: string | undefined;
  out: string;
  profile: Profile;
  seed: number;
  wordsPerReplicate: number;
  reviewDrawsPerReplicate: number;
  normalizationAliases: Record<string, string>;
}

export type CaptureShardReply =
  | { id: number; result: ShardResult }
  | { id: number; error: { name: string; message: string } };

const port = parentPort;
if (!port) {
  throw new Error("capture-shard-worker must be run inside a Node worker_threads Worker.");
}

const generatorCache = new Map<string, Promise<GeneratorModule>>();

function getGenerator(generatorRoot: string): Promise<GeneratorModule> {
  let cached = generatorCache.get(generatorRoot);
  if (!cached) {
    cached = loadGenerator(generatorRoot);
    generatorCache.set(generatorRoot, cached);
  }
  return cached;
}

port.on("message", async (request: CaptureShardRequest) => {
  try {
    const generator = await getGenerator(request.generatorRoot);
    const result = await runCaptureShard({
      generator,
      rootEngine: request.rootEngine,
      out: request.out,
      profile: request.profile,
      seed: request.seed,
      wordsPerReplicate: request.wordsPerReplicate,
      reviewDrawsPerReplicate: request.reviewDrawsPerReplicate,
      normalizationAliases: request.normalizationAliases,
    });
    port.postMessage({ id: request.id, result } satisfies CaptureShardReply);
  } catch (error) {
    port.postMessage({
      id: request.id,
      error: error instanceof Error
        ? { name: error.name, message: error.message }
        : { name: "Error", message: String(error) },
    } satisfies CaptureShardReply);
  }
});
