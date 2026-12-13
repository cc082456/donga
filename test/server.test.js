import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "../src/server.js";

test("serves the health endpoint and static frontend", async (t) => {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok", version: "1.0.1" });

  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Your files stay on your device/);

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
    },
    logEvent: (entry) => events.push(JSON.parse(entry)),
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const baseUrl = `http://127.0.0.1:${address.port}`;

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

  const invalidEvent = await fetch(`${baseUrl}/api/experiment-events`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": "target-user",
    },
    body: JSON.stringify({ event: "file_name_uploaded" }),
  });
  assert.equal(invalidEvent.status, 400);
  assert.equal(events.length, 1);
});
