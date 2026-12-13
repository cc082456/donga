import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { main } from "../src/cli.js";

function createOutput() {
  const stdout = [];
  const stderr = [];
  return {
    stdout,
    stderr,
    io: {
      log: (message) => stdout.push(message),
      error: (message) => stderr.push(message),
    },
  };
}

test("prints help and exits successfully", async () => {
  const output = createOutput();
  const exitCode = await main(["--help"], output.io);

  assert.equal(exitCode, 0);
  assert.match(output.stdout[0], /Usage:/);
  assert.deepEqual(output.stderr, []);
});

test("classifies a file name and prints its category", async () => {
  const output = createOutput();
  const exitCode = await main(["classify", "photo.jpg"], output.io);

  assert.equal(exitCode, 0);
  assert.deepEqual(output.stdout, ["image"]);
  assert.deepEqual(output.stderr, []);
});

test("scans a directory and prints the sorted result as JSON", async () => {
  const output = createOutput();
  const directory = await mkdtemp(path.join(os.tmpdir(), "donga-cli-test-"));
  try {
    await writeFile(path.join(directory, "b.txt"), "document");
    await writeFile(path.join(directory, "a.png"), "image");
    const exitCode = await main(["scan", directory], output.io);

    assert.equal(exitCode, 0);
    assert.deepEqual(JSON.parse(output.stdout[0]), [
      { name: "a.png", category: "image" },
      { name: "b.txt", category: "document" },
    ]);
    assert.deepEqual(output.stderr, []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rejects unsupported commands with the usage exit code", async () => {
  const output = createOutput();
  const exitCode = await main(["unknown"], output.io);

  assert.equal(exitCode, 2);
  assert.deepEqual(output.stdout, []);
  assert.match(output.stderr[0], /Usage:/);
});

test("reports scan failures and exits with an error code", async () => {
  const output = createOutput();
  const directory = await mkdtemp(path.join(os.tmpdir(), "donga-cli-test-"));
  try {
    const exitCode = await main(["scan", path.join(directory, "missing")], output.io);

    assert.equal(exitCode, 1);
    assert.deepEqual(output.stdout, []);
    assert.match(output.stderr[0], /^donga: /);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
