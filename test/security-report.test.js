import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("../.github/scripts/summarize-security.mjs", import.meta.url),
);

async function runReport({ audit, snykConfigured = "false", snyk } = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "donga-security-test-"));
  try {
    if (audit) {
      await writeFile(path.join(directory, "npm-audit.json"), JSON.stringify(audit));
    }
    if (snyk) {
      await writeFile(path.join(directory, "snyk-report.json"), JSON.stringify(snyk));
    }
    const outputPath = path.join(directory, "github-output.txt");
    const result = spawnSync(process.execPath, [script], {
      cwd: directory,
      encoding: "utf8",
      env: {
        ...process.env,
        GITHUB_OUTPUT: outputPath,
        SNYK_CONFIGURED: snykConfigured,
      },
    });
    assert.equal(result.status, 0, result.stderr);
    return {
      report: await readFile(path.join(directory, "security-report.md"), "utf8"),
      output: await readFile(outputPath, "utf8"),
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("clean npm audit report does not raise an issue when Snyk is not configured", async () => {
  const result = await runReport({
    audit: {
      metadata: {
        vulnerabilities: { low: 0, moderate: 0, high: 0, critical: 0 },
      },
    },
  });
  assert.match(result.output, /needs-attention=false/);
  assert.match(result.report, /Snyk \| skipped \(SNYK_TOKEN not configured\)/);
});

test("vulnerabilities and configured-but-failed scans require attention", async () => {
  const result = await runReport({
    audit: {
      metadata: {
        vulnerabilities: { low: 0, moderate: 0, high: 1, critical: 0 },
      },
    },
    snykConfigured: "true",
  });
  assert.match(result.output, /needs-attention=true/);
  assert.match(result.report, /high: 1/);
  assert.match(result.report, /Snyk \| failed \(Report file missing\)/);
});
