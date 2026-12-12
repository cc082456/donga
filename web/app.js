const extensions = new Map([
  [".bmp", "Image"],
  [".gif", "Image"],
  [".jpeg", "Image"],
  [".jpg", "Image"],
  [".png", "Image"],
  [".svg", "Image"],
  [".webp", "Image"],
  [".csv", "Document"],
  [".doc", "Document"],
  [".docx", "Document"],
  [".md", "Document"],
  [".pdf", "Document"],
  [".rtf", "Document"],
  [".txt", "Document"],
  [".xls", "Document"],
  [".xlsx", "Document"],
  [".7z", "Archive"],
  [".gz", "Archive"],
  [".tar", "Archive"],
  [".zip", "Archive"],
  [".m4a", "Audio"],
  [".mp3", "Audio"],
  [".ogg", "Audio"],
  [".wav", "Audio"],
  [".mkv", "Video"],
  [".mov", "Video"],
  [".mp4", "Video"],
  [".webm", "Video"],
  [".c", "Code"],
  [".cpp", "Code"],
  [".css", "Code"],
  [".go", "Code"],
  [".html", "Code"],
  [".java", "Code"],
  [".js", "Code"],
  [".json", "Code"],
  [".py", "Code"],
  [".rs", "Code"],
  [".sh", "Code"],
  [".ts", "Code"],
  [".xml", "Code"],
  [".yaml", "Code"],
  [".yml", "Code"],
]);

const picker = document.querySelector("#file-picker");
const clearButton = document.querySelector("#clear-button");
const emptyState = document.querySelector("#empty-state");
const summary = document.querySelector("#summary");
const fileList = document.querySelector("#file-list");

function categoryFor(name) {
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot).toLowerCase() : "";
  return extensions.get(extension) ?? "Other";
}

function showFiles(files) {
  fileList.replaceChildren();
  const counts = new Map();

  for (const file of files) {
    const category = categoryFor(file.name);
    counts.set(category, (counts.get(category) ?? 0) + 1);
    const item = document.createElement("li");
    const name = document.createElement("span");
    const badge = document.createElement("span");
    name.className = "file-name";
    name.textContent = file.name;
    badge.className = "category";
    badge.textContent = category;
    item.append(name, badge);
    fileList.append(item);
  }

  const total = files.length;
  emptyState.hidden = total > 0;
  summary.hidden = total === 0;
  clearButton.disabled = total === 0;
  summary.textContent = total
    ? `${total} ${total === 1 ? "file" : "files"} · ${[...counts]
        .map(([category, count]) => `${category} ${count}`)
        .join(" · ")}`
    : "";
}

picker.addEventListener("change", () => showFiles(Array.from(picker.files ?? [])));
clearButton.addEventListener("click", () => {
  picker.value = "";
  showFiles([]);
  picker.focus();
});
