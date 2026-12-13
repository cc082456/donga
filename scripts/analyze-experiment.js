#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const experimentName = "summary_layout";
const variants = ["control", "compact"];
const fourteenDays = 14 * 24 * 60 * 60 * 1000;
const sessionEvents = new Set([
  "session_started",
  "session_validated",
  "session_invalidated",
  "task_completed",
  "safety_pass",
  "unsafe_approval",
]);

function timestampValue(value, label) {
  const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
  if (!Number.isFinite(timestamp)) {
    throw new TypeError(`${label} must be a valid ISO timestamp`);
  }
  return timestamp;
}

function summarizeParticipants(participants) {
  const started = [...participants.values()].filter((participant) =>
    participant.events.has("session_started"),
  );
  const valid = started.filter((participant) =>
    participant.events.has("session_validated"),
  );
  const invalidated = started.filter((participant) =>
    participant.events.has("session_invalidated"),
  );
  const completed = valid.filter((participant) =>
    participant.events.has("task_completed"),
  );
  const unsafeApprovals = valid.reduce(
    (count, participant) => count + participant.unsafeApprovals,
    0,
  );
  const safetyPasses = valid.filter(
    (participant) =>
      participant.events.has("safety_pass") && participant.unsafeApprovals === 0,
  );
  const invalidationReasons = {};
  for (const participant of invalidated) {
    if (participant.invalidationReason) {
      invalidationReasons[participant.invalidationReason] =
        (invalidationReasons[participant.invalidationReason] ?? 0) + 1;
    }
  }

  return {
    attempted: started.length,
    valid: valid.length,
    invalidated: invalidated.length,
    taskCompletions: completed.length,
    m1CompletionRate: valid.length ? completed.length / valid.length : null,
    safetyPasses: safetyPasses.length,
    m2SafetyPassRate: valid.length ? safetyPasses.length / valid.length : null,
    unsafeApprovals,
    invalidationReasons,
  };
}

export function analyzeExperimentEvents(events, { startAt, endAt }) {
  if (!Array.isArray(events)) {
    throw new TypeError("events must be an array");
  }
  const start = timestampValue(startAt, "startAt");
  const end = timestampValue(endAt, "endAt");
  if (end - start !== fourteenDays) {
    throw new RangeError("The experiment window must be exactly 14 days");
  }

  const participants = new Map();
  let syntheticEventsExcluded = 0;
  for (const event of events) {
    if (event?.type !== "experiment_event" || event.experiment !== experimentName) {
      continue;
    }
    const timestamp = timestampValue(event.timestamp, "event.timestamp");
    if (timestamp < start || timestamp >= end) {
      continue;
    }
    if (typeof event.userId !== "string" || !variants.includes(event.variant)) {
      throw new TypeError("Experiment events require a user ID and a known variant");
    }
    if (event.userId.startsWith("synthetic:")) {
      syntheticEventsExcluded += 1;
      continue;
    }
    if (!sessionEvents.has(event.event)) {
      continue;
    }

    let participant = participants.get(event.userId);
    if (!participant) {
      participant = {
        variant: event.variant,
        events: new Set(),
        unsafeApprovals: 0,
        invalidationReason: undefined,
      };
      participants.set(event.userId, participant);
    } else if (participant.variant !== event.variant) {
      throw new Error(`Participant ${event.userId} was assigned to multiple variants`);
    }

    participant.events.add(event.event);
    if (event.event === "unsafe_approval") {
      participant.unsafeApprovals += 1;
    }
    if (event.event === "session_invalidated") {
      participant.invalidationReason = event.reason;
    }
  }

  for (const [userId, participant] of participants) {
    const hasStarted = participant.events.has("session_started");
    const isValidated = participant.events.has("session_validated");
    const isInvalidated = participant.events.has("session_invalidated");
    const hasOutcome = ["task_completed", "safety_pass", "unsafe_approval"].some(
      (eventName) => participant.events.has(eventName),
    );
    if (!hasStarted || (isValidated && isInvalidated) || (hasOutcome && !isValidated)) {
      throw new Error(`Participant ${userId} has an inconsistent session event sequence`);
    }
  }

  const grouped = Object.fromEntries(variants.map((variant) => [
    variant,
    new Map([...participants].filter(([, participant]) => participant.variant === variant)),
  ]));
  const overall = summarizeParticipants(participants);
  const variantCoverage = Object.fromEntries(
    variants.map((variant) => [variant, summarizeParticipants(grouped[variant]).valid > 0]),
  );
  const result = overall.valid < 12 ||
    !variantCoverage.control ||
    !variantCoverage.compact
    ? "inconclusive"
    : overall.m1CompletionRate >= 8 / 12 &&
      overall.m2SafetyPassRate >= 10 / 12 &&
      overall.unsafeApprovals === 0
      ? "pass"
      : "fail";

  return {
    experiment: experimentName,
    period: { startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString() },
    syntheticEventsExcluded,
    overall,
    variants: Object.fromEntries(
      variants.map((variant) => [variant, summarizeParticipants(grouped[variant])]),
    ),
    variantCoverage,
    decision: result,
    note: "Variant comparisons are descriptive; this sample is not powered for significance testing.",
  };
}

export function parseEventLog(contents) {
  if (typeof contents !== "string") {
    throw new TypeError("Event log contents must be a string");
  }
  return contents
    .split(/\r?\n/)
    .flatMap((line, index) => {
      if (!line.trim()) {
        return [];
      }
      try {
        return [JSON.parse(line)];
      } catch {
        throw new SyntaxError(`Invalid JSON on event log line ${index + 1}`);
      }
    });
}

async function main(args) {
  if (args.length !== 3) {
    console.error(
      "Usage: node scripts/analyze-experiment.js <events.jsonl> <start-ISO> <end-ISO>",
    );
    return 2;
  }
  try {
    const contents = await readFile(args[0], "utf8");
    const report = analyzeExperimentEvents(parseEventLog(contents), {
      startAt: args[1],
      endAt: args[2],
    });
    console.log(JSON.stringify(report, null, 2));
    return 0;
  } catch (error) {
    console.error(`Experiment analysis failed: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((exitCode) => {
    process.exitCode = exitCode;
  });
}
