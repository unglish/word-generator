import type { TraceCollector } from "./trace.js";

export type StructuralRecorder = Pick<TraceCollector, "recordStructural">;
