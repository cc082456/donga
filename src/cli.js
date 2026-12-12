#!/usr/bin/env node

import { classifyFile, scanDirectory } from "./index.js";

const usage = `Usage:
  donga classify <file-name>
  donga scan <directory>

The CLI only classifies and lists files. It does not move, delete, or modify them.`;

async function main(args) {
  const [command, target, ...extra] = args;

  if (command === "--help" || command === "-h") {
    console.log(usage);
    return;
  }

  if (command === "classify" && target && extra.length === 0) {
    console.log(classifyFile(target));
    return;
  }

  if (command === "scan" && target && extra.length === 0) {
    console.log(JSON.stringify(await scanDirectory(target), null, 2));
    return;
  }

  console.error(usage);
  process.exitCode = 2;
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`donga: ${error.message}`);
  process.exitCode = 1;
});
