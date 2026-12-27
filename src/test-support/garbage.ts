/** Collect garbage from a test, to check what the generator keeps in memory. */
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

setFlagsFromString("--expose-gc");
const collect = runInNewContext("gc") as () => void;
setFlagsFromString("--no-expose-gc");

/** Megabytes of tables still in use. The second collection counts what the first one freed. */
export function tableMegabytes(): number {
  collect();
  collect();
  return process.memoryUsage().arrayBuffers / 1e6;
}

/** Collect everything nothing holds. A `WeakRef` holds its target until the job that read it ends. */
export async function collectGarbage(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  collect();
}
