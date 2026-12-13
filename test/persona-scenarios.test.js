import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { analyzeExperimentEvents } from "../scripts/analyze-experiment.js";
import { createServer } from "../src/server.js";

const personasPath = fileURLToPath(
  new URL("../docs/research/persona-scenarios.json", import.meta.url),
);
const personas = JSON.parse(await readFile(personasPath, "utf8"));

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

test("provides ten distinct LLM persona scenarios with variant-specific feedback", () => {
  assert.equal(personas.length, 10);
  assert.equal(new Set(personas.map(({ id }) => id)).size, 10);
  assert.equal(new Set(personas.map(({ persona }) => persona)).size, 10);
  for (const persona of personas) {
    assert.match(persona.id, /^synthetic:/);
    assert.ok(persona.pattern.length > 20);
    assert.ok(persona.scenario.length > 20);
    assert.ok(persona.events.includes("files_selected"));
    assert.ok(persona.feedback.control.length > 20);
    assert.ok(persona.feedback.compact.length > 20);
  }
});

test("evaluates persona scenarios through the app configuration and event APIs", async (t) => {
  const events = [];
  const windowStart = Date.now() - 60 * 60 * 1000;
  const server = createServer({
    env: {
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_SALT: "persona-evaluation",
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT: new Date(windowStart).toISOString(),
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT:
        new Date(windowStart + 14 * 24 * 60 * 60 * 1000).toISOString(),
    },
    logEvent: (entry) => events.push(JSON.parse(entry)),
  });
  const baseUrl = await listen(server, t);
  const variants = new Set();

  for (const persona of personas) {
    const headers = { "X-User-Id": persona.id };
    const firstConfigResponse = await fetch(`${baseUrl}/api/config`, { headers });
    assert.equal(firstConfigResponse.status, 200);
    const firstConfig = await firstConfigResponse.json();
    const secondConfigResponse = await fetch(`${baseUrl}/api/config`, { headers });
    const secondConfig = await secondConfigResponse.json();
    assert.deepEqual(secondConfig, firstConfig);
    variants.add(firstConfig.experiments.summary_layout);

    for (const event of ["exposure", ...persona.events]) {
      const eventResponse = await fetch(`${baseUrl}/api/experiment-events`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ event }),
      });
      assert.equal(eventResponse.status, 202, `${persona.persona}: ${event}`);
    }
  }

  assert.deepEqual(variants, new Set(["control", "compact"]));
  assert.ok(events.every(({ userId }) => userId.startsWith("synthetic:")));
  const reportStart = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const report = analyzeExperimentEvents(events, {
    startAt: new Date(reportStart).toISOString(),
    endAt: new Date(reportStart + 14 * 24 * 60 * 60 * 1000).toISOString(),
  });
  assert.equal(report.syntheticEventsExcluded, events.length);
  assert.equal(report.overall.attempted, 0);
  assert.equal(report.decision, "inconclusive");
});
