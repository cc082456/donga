import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { version } from "../package.json" with { type: "json" };

const webRoot = fileURLToPath(new URL("../web/", import.meta.url));
const staticFiles = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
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

export function createServer({ root = webRoot } = {}) {
  return createHttpServer(async (request, response) => {
    if (request.method !== "GET") {
      response.setHeader("Allow", "GET");
      send(response, 405, "text/plain; charset=utf-8", "Method not allowed");
      return;
    }

    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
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
      console.error(`Unable to serve ${pathname}: ${error.message}`);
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
