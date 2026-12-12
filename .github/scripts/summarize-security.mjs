import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

function readReport(file) {
  if (!existsSync(file)) {
    return { status: "not available", counts: {}, total: 0, error: "Report file missing" };
  }
  try {
    return { status: "completed", data: JSON.parse(readFileSync(file, "utf8")) };
  } catch (error) {
    return { status: "failed", counts: {}, total: 0, error: error.message };
  }
}

function severityCounts(report, scanner) {
  if (report.status !== "completed") {
    return { status: report.status, counts: {}, total: 0, error: report.error };
  }

  const data = report.data;
  if (scanner === "npm audit") {
    if (data.error) {
      return {
        status: "failed",
        counts: {},
        total: 0,
        error: data.error.summary ?? data.error.code ?? "npm audit failed",
      };
    }
    const counts = data.metadata?.vulnerabilities ?? {};
    return {
      status: "completed",
      counts,
      total: Object.values(counts).reduce((sum, value) => sum + Number(value || 0), 0),
    };
  }

  if (data.error) {
    return { status: "failed", counts: {}, total: 0, error: data.error };
  }
  const counts = { low: 0, moderate: 0, high: 0, critical: 0 };
  for (const vulnerability of data.vulnerabilities ?? []) {
    const severity = String(vulnerability.severity ?? "unknown").toLowerCase();
    counts[severity] = (counts[severity] ?? 0) + 1;
  }
  return {
    status: "completed",
    counts,
    total: (data.vulnerabilities ?? []).length,
  };
}

const audit = severityCounts(readReport("npm-audit.json"), "npm audit");
const snykRaw = readReport("snyk-report.json");
const snyk = existsSync("snyk-report.json")
  ? severityCounts(snykRaw, "Snyk")
  : process.env.SNYK_CONFIGURED === "true"
    ? { status: "failed", counts: {}, total: 0, error: "Report file missing" }
    : { status: "skipped (SNYK_TOKEN not configured)", counts: {}, total: 0 };

const formatCounts = (counts) =>
  ["critical", "high", "moderate", "low"]
    .map((severity) => `${severity}: ${counts[severity] ?? 0}`)
    .join(", ");
const lines = [
  "# Dependency security scan",
  "",
  `Generated: ${new Date().toISOString()}`,
  "",
  "| Scanner | Status | Findings |",
  "| --- | --- | --- |",
  `| npm audit | ${audit.status}${audit.error ? ` (${audit.error})` : ""} | ${formatCounts(audit.counts)} |`,
  `| Snyk | ${snyk.status}${snyk.error ? ` (${snyk.error})` : ""} | ${formatCounts(snyk.counts)} |`,
  "",
  "Reports are generated from the lockfile and uploaded as workflow artifacts.",
];
writeFileSync("security-report.md", `${lines.join("\n")}\n`);

const needsAttention =
  audit.status !== "completed" ||
  snyk.status === "failed" ||
  audit.total > 0 ||
  snyk.total > 0;
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `needs-attention=${needsAttention}\n`);
}
console.log(lines.join("\n"));
