import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { authorizeOwner, authorizeParticipant, collectedExport, CollectorError, nextAssignment } from "./collection-core.js";
import type { CollectorJournal } from "./collection-journal.js";
import { collectorHtml } from "./collection-ui.js";

async function readJson(request: IncomingMessage): Promise<unknown> {
  let text = "";
  for await (const chunk of request.setEncoding("utf8")) {
    text += chunk;
    if (text.length > 16384) throw new CollectorError("Answer submission is too large.", 413);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new CollectorError("Invalid JSON answer submission.", 400);
  }
}

export function createCollectorServer(journal: CollectorJournal): Server {
  const { state } = journal;
  const participant = (token: string) => authorizeParticipant(state.manifest, token);
  const routes: Record<string, (token: string, request: IncomingMessage) => unknown> = {
    "GET /api/next": token => nextAssignment(state, participant(token)),
    "POST /api/answer": async (token, request) => journal.submit(participant(token), await readJson(request)),
    "GET /api/export": token => { authorizeOwner(state.manifest, token); return collectedExport(state); },
    "GET /api/audit": token => { authorizeOwner(state.manifest, token); return state; },
  };
  const answer = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    response.setHeader("cache-control", "no-store");
    response.setHeader("x-content-type-options", "nosniff");
    response.setHeader("referrer-policy", "no-referrer");
    const send = (status: number, value: unknown) => {
      response.writeHead(status, { "content-type": "application/json; charset=utf-8" }).end(JSON.stringify(value));
    };
    const route = `${request.method} ${request.url}`;
    if (route === "GET /") {
      const nonce = randomBytes(16).toString("base64");
      response.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
      }).end(collectorHtml(nonce));
      return;
    }
    if (!Object.hasOwn(routes, route)) return send(404, { error: "Unknown collection route." });
    try {
      const token = (request.headers.authorization ?? "").replace(/^Bearer /, "");
      send(200, await routes[route](token, request));
    } catch (error) {
      if (error instanceof CollectorError) return send(error.status, { error: error.message });
      console.error("Collector request failed; inspect local storage before resuming.");
      send(503, { error: "The save could not be confirmed. Please retry or contact the study owner." });
    }
  };
  return createServer((request, response) => { void answer(request, response); });
}
