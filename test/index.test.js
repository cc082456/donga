import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { classifyFile, scanDirectory } from "../src/index.js";

test("classifies common file extensions case-insensitively", () => {
  assert.equal(classifyFile("photo.JPEG"), "image");
  assert.equal(classifyFile("report.pdf"), "document");
  assert.equal(classifyFile("archive.zip"), "archive");
  assert.equal(classifyFile("script.ts"), "code");
  assert.equal(classifyFile("unknown.bin"), "other");
});

test("rejects empty file names", () => {
  assert.throws(() => classifyFile("  "), {
    name: "TypeError",
    message: "filePath must be a non-empty string",
  });
});

test("scans direct files without changing them or following directories", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "donga-test-"));
  try {
    await writeFile(path.join(directory, "z.txt"), "keep");
    await writeFile(path.join(directory, "a.png"), "keep");
    await mkdir(path.join(directory, "nested"));
    await writeFile(path.join(directory, "nested", "hidden.pdf"), "keep");
    if (process.platform !== "win32") {
      await symlink(path.join(directory, "z.txt"), path.join(directory, "link.txt"));
    }

    const result = await scanDirectory(directory);
    assert.deepEqual(result, [
      { name: "a.png", category: "image" },
      { name: "z.txt", category: "document" },
    ]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("reports a missing directory instead of returning a success-shaped fallback", async () => {
  await assert.rejects(scanDirectory(path.join(os.tmpdir(), "donga-does-not-exist")));
});
