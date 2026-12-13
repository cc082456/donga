import { createHash } from "node:crypto";

const flagDefaults = Object.freeze({
  category_breakdown: true,
  category_badges: true,
  clear_files: true,
});
const experimentName = "summary_layout";
const experimentVariants = ["control", "compact"];
const defaultSalt = "donga-summary-layout-v1";
const experimentDuration = 14 * 24 * 60 * 60 * 1000;

function parseBoolean(value, variableName) {
  if (value === undefined) {
    return undefined;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  throw new TypeError(`${variableName} must be "true" or "false"`);
}

function parseTargets(value, variableName) {
  const targets = new Map();
  if (!value) {
    return targets;
  }

  for (const entry of value.split(",")) {
    const separator = entry.lastIndexOf(":");
    const userId = entry.slice(0, separator);
    const enabled = parseBoolean(entry.slice(separator + 1), variableName);
    if (separator < 1 || !isValidUserId(userId) || enabled === undefined) {
      throw new TypeError(
        `${variableName} entries must use the format user-id:true or user-id:false`,
      );
    }
    if (targets.has(userId)) {
      throw new TypeError(`${variableName} contains duplicate user ${userId}`);
    }
    targets.set(userId, enabled);
  }

  return targets;
}

export function isValidUserId(userId) {
  return typeof userId === "string" && /^[A-Za-z0-9._:-]{1,128}$/.test(userId);
}

function parseExperimentWindow(env) {
  const startValue = env.DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT;
  const endValue = env.DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT;
  if (startValue === undefined && endValue === undefined) {
    return null;
  }
  if (
    typeof startValue !== "string" ||
    typeof endValue !== "string" ||
    !startValue.endsWith("Z") ||
    !endValue.endsWith("Z")
  ) {
    throw new TypeError("Experiment start and end must both be UTC ISO timestamps");
  }

  const start = Date.parse(startValue);
  const end = Date.parse(endValue);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new TypeError("Experiment start and end must be valid UTC ISO timestamps");
  }
  if (end - start !== experimentDuration) {
    throw new RangeError("The summary layout experiment window must be exactly 14 days");
  }
  return { start, end };
}

export function createFeatureFlagService(env = process.env, { now = Date.now } = {}) {
  const flags = Object.keys(flagDefaults).map((name) => {
    const envName = `DONGA_FLAG_${name.toUpperCase()}`;
    return {
      name,
      enabled: parseBoolean(env[envName], envName) ?? flagDefaults[name],
      targets: parseTargets(env[`${envName}_TARGETS`], `${envName}_TARGETS`),
    };
  });
  const salt = env.DONGA_EXPERIMENT_SUMMARY_LAYOUT_SALT ?? defaultSalt;
  const experimentWindow = parseExperimentWindow(env);

  function getConfiguration(userId) {
    const resolvedFlags = Object.fromEntries(
      flags.map(({ name, enabled, targets }) => [
        name,
        targets.has(userId) ? targets.get(userId) : enabled,
      ]),
    );
    const digest = createHash("sha256")
      .update(`${salt}:${experimentName}:${userId}`)
      .digest();
    const currentTime = now();
    const active = experimentWindow !== null &&
      currentTime >= experimentWindow.start &&
      currentTime < experimentWindow.end;
    const variant = active
      ? experimentVariants[digest.readUInt32BE(0) % experimentVariants.length]
      : "control";

    return {
      flags: resolvedFlags,
      experiments: { [experimentName]: variant },
    };
  }

  return { getConfiguration };
}
