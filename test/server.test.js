import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createServer } from "../src/server.js";

async function listen(server, t) {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return `http://127.0.0.1:${address.port}`;
}

test("serves the health endpoint and static frontend", async (t) => {
  const baseUrl = await listen(createServer(), t);

  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok", version: "1.0.1" });

  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Your files stay on your device/);

  const script = await fetch(`${baseUrl}/app.js`);
  assert.equal(script.status, 200);
  assert.match(script.headers.get("content-type"), /javascript/);

  const styles = await fetch(`${baseUrl}/styles.css`);
  assert.equal(styles.status, 200);
  assert.match(styles.headers.get("content-type"), /css/);

  const missing = await fetch(`${baseUrl}/unknown`);
  assert.equal(missing.status, 404);
});

test("serves targeted flags and records events with the server-assigned variant", async (t) => {
  const events = [];
  const server = createServer({
    env: {
      DONGA_FLAG_CATEGORY_BREAKDOWN: "false",
      DONGA_FLAG_CATEGORY_BREAKDOWN_TARGETS: "target-user:true",
      DONGA_FLAG_CATEGORY_BADGES: "false",
      DONGA_FLAG_CLEAR_FILES: "true",
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_SALT: "integration-test",
      DONGA_RESEARCH_TOKEN: "test-research-secret",
    },
    logEvent: (entry) => events.push(JSON.parse(entry)),
  });
  const baseUrl = await listen(server, t);

  const configResponse = await fetch(`${baseUrl}/api/config`, {
    headers: { "X-User-Id": "target-user" },
  });
  assert.equal(configResponse.status, 200);
  const config = await configResponse.json();
  assert.deepEqual(config.flags, {
    category_breakdown: true,
    category_badges: false,
    clear_files: true,
  });
  assert.ok(["control", "compact"].includes(config.experiments.summary_layout));

  const eventResponse = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": "target-user",
    },
    body: JSON.stringify({ event: "exposure" }),
  });
  assert.equal(eventResponse.status, 202);
  assert.equal(events.length, 1);
  assert.equal(events[0].userId, "target-user");
  assert.equal(events[0].experiment, "summary_layout");
  assert.equal(events[0].variant, config.experiments.summary_layout);
  assert.equal(events[0].event, "exposure");
  assert.equal(typeof events[0].timestamp, "string");

  const invalidatedSession = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": "target-user",
      Authorization: "Bearer test-research-secret",
    },
    body: JSON.stringify({
      event: "session_invalidated",
      reason: "prototype_failure",
    }),
  });
  assert.equal(invalidatedSession.status, 202);
  assert.equal(events[1].reason, "prototype_failure");

  const invalidationWithoutReason = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": "target-user",
    },
    body: JSON.stringify({ event: "session_invalidated", reason: "private details" }),
  });
  assert.equal(invalidationWithoutReason.status, 400);
  assert.equal(events.length, 2);

  const invalidEvent = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": "target-user",
    },
    body: JSON.stringify({ event: "file_name_uploaded" }),
  });
  assert.equal(invalidEvent.status, 400);
  assert.equal(events.length, 2);
});

test("validates config and experiment event requests", async (t) => {
  const server = createServer();
  const baseUrl = await listen(server, t);
  const missingUser = await fetch(`${baseUrl}/api/config`);
  assert.equal(missingUser.status, 400);

  const invalidUser = await fetch(`${baseUrl}/api/config`, {
    headers: { "X-User-Id": "not a valid id" },
  });
  assert.equal(invalidUser.status, 400);

  const missingEventUser = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event: "exposure" }),
  });
  assert.equal(missingEventUser.status, 400);

  const unauthenticatedFacilitatorEvent = await fetch(
    `${baseUrl}/api/experiment-events`,
    {
      method: "POST",
      headers: {
        "X-User-Id": "valid-user",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ event: "session_started" }),
    },
  );
  assert.equal(unauthenticatedFacilitatorEvent.status, 403);

  const wrongContentType = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: { "X-User-Id": "valid-user", "Content-Type": "text/plain" },
    body: "{}",
  });
  assert.equal(wrongContentType.status, 415);

  const malformedJson = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: { "X-User-Id": "valid-user", "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(malformedJson.status, 400);

  const tooLarge = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: { "X-User-Id": "valid-user", "Content-Type": "application/json" },
    body: JSON.stringify({ event: "x".repeat(4096) }),
  });
  assert.equal(tooLarge.status, 413);

  for (const body of ["null", "[]", "{}", '"exposure"']) {
    const invalidBody = await fetch(`${baseUrl}/api/experiment-events`, {
      method: "POST",
      headers: { "X-User-Id": "valid-user", "Content-Type": "application/json" },
      body,
    });
    assert.equal(invalidBody.status, 400);
  }

  const unsupportedMethod = await fetch(`${baseUrl}/api/config`, { method: "PUT" });
  assert.equal(unsupportedMethod.status, 405);
  assert.equal(unsupportedMethod.headers.get("allow"), "GET");

  const unsupportedPost = await fetch(`${baseUrl}/not-an-api`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
  assert.equal(unsupportedPost.status, 405);
  assert.equal(unsupportedPost.headers.get("allow"), "GET, POST");
});

test("reports static asset read failures", async (t) => {
  const errors = [];
  const root = await mkdtemp(path.join(os.tmpdir(), "donga-web-test-"));
  const server = createServer({
    root: path.join(root, "missing"),
    logError: (message) => errors.push(message),
  });
  try {
    const baseUrl = await listen(server, t);
    const response = await fetch(baseUrl);
    assert.equal(response.status, 500);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^Unable to serve \//);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
