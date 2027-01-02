import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { loadJson, runCommand, saveJson } from "../../cli-helpers.js";
import { collectedExport, createCollector } from "./collection-core.js";
import { CollectorJournal, initializeCollector, loadCollection } from "./collection-journal.js";
import { createCollectorServer } from "./collection-server.js";
import type { ComparisonPlan, EnrollmentRoster, WrittenComparison } from "../comparison-model.js";

await runCommand({
  async initialize({ one, maybe }) {
    const comparison = await loadJson<WrittenComparison>(one("input")), plan = await loadJson<ComparisonPlan>(one("plan"));
    const roster = maybe("roster");
    const { manifest, credentials } = createCollector(comparison, plan, roster ? await loadJson<EnrollmentRoster>(roster) : null);
    await initializeCollector(one("out"), manifest, credentials);
    return `Created private collection ${manifest.digest}; participant/owner credentials are in credentials.json. No responses collected.`;
  },
  async serve({ one, maybe }) {
    const port = Number(maybe("port") ?? 4179);
    const journal = await CollectorJournal.openWriter(one("input"));
    const server = createCollectorServer(journal);
    try {
      await once(server.listen(port, "127.0.0.1"), "listening");
    } catch (error) {
      await journal.close();
      throw error;
    }
    const stop = () => { server.close(() => void journal.close()); };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    return `Collector ready at http://127.0.0.1:${port}/. Use the participant token as the URL fragment; owner credentials remain private.`;
  },
  async export({ one }) {
    const state = await loadCollection(one("input"));
    const { comparison, roster } = state.manifest;
    await mkdir(one("out"), { mode: 0o700 });
    await saveJson(join(one("out"), "export.json"), collectedExport(state));
    await saveJson(join(one("out"), "audit.json"), state);
    if (roster) await saveJson(join(one("out"), "roster.json"), roster);
    return `Exported ${state.events.length} recorded responses with frozen source/plan and receipt chain. Purpose: ${comparison.registration.purpose}.`;
  },
}, ["input", "plan", "roster", "out", "port"]);
