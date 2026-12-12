import { extname } from "node:path";
import { readdir } from "node:fs/promises";

const categories = new Map([
  [".bmp", "image"],
  [".gif", "image"],
  [".jpeg", "image"],
  [".jpg", "image"],
  [".png", "image"],
  [".svg", "image"],
  [".webp", "image"],
  [".csv", "document"],
  [".doc", "document"],
  [".docx", "document"],
  [".md", "document"],
  [".pdf", "document"],
  [".rtf", "document"],
  [".txt", "document"],
  [".xls", "document"],
  [".xlsx", "document"],
  [".zip", "archive"],
  [".gz", "archive"],
  [".tar", "archive"],
  [".7z", "archive"],
  [".mp3", "audio"],
  [".wav", "audio"],
  [".ogg", "audio"],
  [".m4a", "audio"],
  [".mp4", "video"],
  [".mov", "video"],
  [".mkv", "video"],
  [".webm", "video"],
  [".c", "code"],
  [".cpp", "code"],
  [".css", "code"],
  [".go", "code"],
  [".html", "code"],
  [".java", "code"],
  [".js", "code"],
  [".json", "code"],
  [".py", "code"],
  [".rs", "code"],
  [".sh", "code"],
  [".ts", "code"],
  [".xml", "code"],
  [".yaml", "code"],
  [".yml", "code"],
]);

export function classifyFile(filePath) {
  if (typeof filePath !== "string" || filePath.trim() === "") {
    throw new TypeError("filePath must be a non-empty string");
  }

  return categories.get(extname(filePath).toLowerCase()) ?? "other";
}

export async function scanDirectory(directoryPath) {
  if (typeof directoryPath !== "string" || directoryPath.trim() === "") {
    throw new TypeError("directoryPath must be a non-empty string");
  }

  const entries = await readdir(directoryPath, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => ({ name: entry.name, category: classifyFile(entry.name) }))
    .sort((left, right) =>
      left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
    );
}
