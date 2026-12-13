#!/usr/bin/env node

import path from "node:path";
import { fileURLToPath } from "node:url";
import { classifyFile, scanDirectory } from "./index.js";

const usage = `Usage:
  donga classify <file-name>
  donga scan <directory>

The CLI only classifies and lists files. It does not move, delete, or modify them.`;

export async function main(args, { log = console.log, error = console.error } = {}) {
  const [command, target, ...extra] = args;

  if (command === "--help" || command === "-h") {
    log(usage);
    return 0;
  }

  try {
    if (command === "classify" && target && extra.length === 0) {
      log(classifyFile(target));
      return 0;
    }

    if (command === "scan" && target && extra.length === 0) {
      log(JSON.stringify(await scanDirectory(target), null, 2));
      return 0;
    }
  } catch (caughtError) {
    error(`donga: ${caughtError.message}`);
    return 1;
  }

  error(usage);
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (exitCode) => {
      process.exitCode = exitCode;
    },
    (error) => {
      console.error(`donga: ${error.message}`);
      process.exitCode = 1;
    },
  );
}
