import { rmSync } from "node:fs";

// Incremental tsc leaves the compiled files of deleted modules on disk.
// Clear its cache with the output so the package is rebuilt in full.
rmSync(new URL("../dist/", import.meta.url), { recursive: true, force: true });
rmSync(new URL("../tsconfig.tsbuildinfo", import.meta.url), { force: true });
