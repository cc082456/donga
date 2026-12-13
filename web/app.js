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
const featureStatus = document.querySelector("#feature-status");
const flags = {
  category_breakdown: true,
  category_badges: true,
  clear_files: true,
};
let currentFiles = [];
let userId;

function showFeatureStatus(message) {
  featureStatus.hidden = false;
  featureStatus.textContent = message;
}

function getUserId() {
  const storageKey = "donga-user-id";
  let id = localStorage.getItem(storageKey);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(storageKey, id);
  }
  return id;
}

async function trackExperimentEvent(event) {
  try {
    const response = await fetch("/api/experiment-events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": userId,
      },
      body: JSON.stringify({ event }),
    });
    if (!response.ok) {
      throw new Error(`Event endpoint returned ${response.status}`);
    }
  } catch (error) {
    console.error("Unable to record experiment event:", error);
    showFeatureStatus("Experiment tracking is unavailable; your file preview still works.");
  }
}

function categoryFor(name) {
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot).toLowerCase() : "";
  return extensions.get(extension) ?? "Other";
}

function showFiles(files) {
  currentFiles = files;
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
    badge.hidden = !flags.category_badges;
    item.append(name, badge);
    fileList.append(item);
  }

  const total = files.length;
  emptyState.hidden = total > 0;
  summary.hidden = total === 0;
  clearButton.disabled = total === 0;
  summary.textContent = total
    ? flags.category_breakdown
      ? `${total} ${total === 1 ? "file" : "files"} · ${[...counts]
          .map(([category, count]) => `${category} ${count}`)
          .join(" · ")}`
      : `${total} ${total === 1 ? "file" : "files"}`
    : "";
}

picker.addEventListener("change", () => {
  const files = Array.from(picker.files ?? []);
  showFiles(files);
  if (files.length > 0) {
    void trackExperimentEvent("files_selected");
  }
});
clearButton.addEventListener("click", () => {
  picker.value = "";
  showFiles([]);
  picker.focus();
  void trackExperimentEvent("files_cleared");
});

async function initializeFeatureConfiguration() {
  try {
    userId = getUserId();
    const response = await fetch("/api/config", {
      headers: { "X-User-Id": userId },
    });
    if (!response.ok) {
      throw new Error(`Configuration endpoint returned ${response.status}`);
    }
    const configuration = await response.json();
    for (const name of Object.keys(flags)) {
      if (typeof configuration.flags?.[name] !== "boolean") {
        throw new Error(`Configuration is missing the ${name} flag`);
      }
      flags[name] = configuration.flags[name];
    }
    const variant = configuration.experiments?.summary_layout;
    if (variant !== "control" && variant !== "compact") {
      throw new Error("Configuration contains an unsupported summary layout");
    }
    summary.classList.toggle("summary--compact", variant === "compact");
    clearButton.hidden = !flags.clear_files;
    showFiles(currentFiles);
    void trackExperimentEvent("exposure");
  } catch (error) {
    console.error("Unable to load feature configuration:", error);
    showFeatureStatus("Feature settings are unavailable; using the standard preview.");
  }
}

void initializeFeatureConfiguration();
