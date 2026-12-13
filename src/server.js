import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import packageJson from "../package.json" with { type: "json" };
import { createFeatureFlagService, isValidUserId } from "./feature-flags.js";

const { version } = packageJson;
const webRoot = fileURLToPath(new URL("../web/", import.meta.url));
const staticFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
]);
const experimentEvents = new Set([
  "exposure",
  "files_selected",
  "files_cleared",
  "session_started",
  "session_validated",
  "session_invalidated",
  "task_completed",
  "safety_pass",
  "unsafe_approval",
]);
const invalidationReasons = new Set([
  "facilitator_interruption",
  "prototype_failure",
  "other",
]);
const facilitatorEvents = new Set([
  "session_started",
  "session_validated",
  "session_invalidated",
  "task_completed",
  "safety_pass",
  "unsafe_approval",
]);

function send(response, status, contentType, body) {
  response.writeHead(status, {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy":
      "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  });
  response.end(body);
}

function sendJson(response, status, body) {
  send(response, status, "application/json; charset=utf-8", JSON.stringify(body));
}

function userIdFromRequest(request) {
  const userId = request.headers["x-user-id"];
  return typeof userId === "string" && isValidUserId(userId) ? userId : null;
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) {
      throw new RangeError("Request body exceeds 4096 bytes");
    }
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export function createServer({
  root = webRoot,
  env = process.env,
  logEvent = console.log,
  logError = console.error,
} = {}) {
  const featureFlags = createFeatureFlagService(env);
  const researchToken = env.DONGA_RESEARCH_TOKEN;
  return createHttpServer(async (request, response) => {
    if (request.method !== "GET") {
      if (request.method === "POST" && request.url === "/api/experiment-events") {
        const userId = userIdFromRequest(request);
        if (!userId) {
          sendJson(response, 400, { error: "A valid X-User-Id header is required" });
          return;
        }
        if (!request.headers["content-type"]?.startsWith("application/json")) {
          sendJson(response, 415, { error: "Content-Type must be application/json" });
          return;
        }

        let body;
        try {
          body = await readJsonBody(request);
        } catch (error) {
          const tooLarge = error instanceof RangeError;
          sendJson(response, tooLarge ? 413 : 400, {
            error: tooLarge ? "Request body exceeds 4096 bytes" : "Invalid JSON body",
          });
          return;
        }
        if (
          !body ||
          typeof body !== "object" ||
          Array.isArray(body) ||
          !experimentEvents.has(body.event) ||
          (body.event === "session_invalidated" && !invalidationReasons.has(body.reason))
        ) {
          sendJson(response, 400, { error: "Unsupported experiment event or invalidation reason" });
          return;
        }
        if (facilitatorEvents.has(body.event)) {
          const authorization = request.headers.authorization;
          const providedToken = typeof authorization === "string" &&
            authorization.startsWith("Bearer ")
            ? Buffer.from(authorization.slice("Bearer ".length))
            : Buffer.alloc(0);
          const expectedToken = typeof researchToken === "string"
            ? Buffer.from(researchToken)
            : Buffer.alloc(0);
          if (
            expectedToken.length === 0 ||
            providedToken.length !== expectedToken.length ||
            !timingSafeEqual(providedToken, expectedToken)
          ) {
            sendJson(response, 403, { error: "Facilitator authorization is required" });
            return;
          }
        }

        const configuration = featureFlags.getConfiguration(userId);
        const eventRecord = {
          type: "experiment_event",
          userId,
          experiment: "summary_layout",
          variant: configuration.experiments.summary_layout,
          event: body.event,
          timestamp: new Date().toISOString(),
        };
        if (body.event === "session_invalidated") {
          eventRecord.reason = body.reason;
        }
        logEvent(JSON.stringify(eventRecord));
        sendJson(response, 202, { status: "accepted" });
        return;
      }
      response.setHeader("Allow", "GET");
      if (request.method === "POST") {
        response.setHeader("Allow", "GET, POST");
      }
      send(response, 405, "text/plain; charset=utf-8", "Method not allowed");
      return;
    }

    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    if (pathname === "/api/config") {
      const userId = userIdFromRequest(request);
      if (!userId) {
        sendJson(response, 400, { error: "A valid X-User-Id header is required" });
        return;
      }
      response.setHeader("Cache-Control", "no-store");
      sendJson(response, 200, featureFlags.getConfiguration(userId));
      return;
    }
    if (pathname === "/healthz") {
      send(
        response,
        200,
        "application/json; charset=utf-8",
        JSON.stringify({ status: "ok", version }),
      );
      return;
    }

    const asset = staticFiles.get(pathname);
    if (!asset) {
      send(response, 404, "text/plain; charset=utf-8", "Not found");
      return;
    }

    try {
      const body = await readFile(path.join(root, asset[0]));
      send(response, 200, asset[1], body);
    } catch (error) {
      logError(`Unable to serve ${pathname}: ${error.message}`);
      send(response, 500, "text/plain; charset=utf-8", "Internal server error");
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  createServer().listen(port, "0.0.0.0", () => {
    console.log(`Donga web server listening on port ${port}`);
  });
}
