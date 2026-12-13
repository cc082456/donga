import assert from "node:assert/strict";
import test from "node:test";
import { analyzeExperimentEvents, parseEventLog } from "../scripts/analyze-experiment.js";

const startAt = "2026-01-01T00:00:00.000Z";
const endAt = "2026-01-15T00:00:00.000Z";
const timestamp = "2026-01-08T12:00:00.000Z";

function makeEvent(userId, variant, event, extra = {}) {
  return {
    type: "experiment_event",
    userId,
    experiment: "summary_layout",
    variant,
    event,
    timestamp,
    ...extra,
  };
}

function makeParticipants(count, { completed = 0, safetyPasses = 0 } = {}) {
  return Array.from({ length: count }, (_, index) => {
    const userId = `participant-${index}`;
    const variant = index % 2 === 0 ? "control" : "compact";
    return [
      makeEvent(userId, variant, "session_started"),
      makeEvent(userId, variant, "session_validated"),
      ...(index < completed ? [makeEvent(userId, variant, "task_completed")] : []),
      ...(index < safetyPasses ? [makeEvent(userId, variant, "safety_pass")] : []),
    ];
  }).flat();
}

test("reports the pre-registered M1 and M2 results across both variants", () => {
  const report = analyzeExperimentEvents(makeParticipants(12, {
    completed: 8,
    safetyPasses: 10,
  }), { startAt, endAt });

  assert.equal(report.overall.attempted, 12);
  assert.equal(report.overall.valid, 12);
  assert.equal(report.overall.taskCompletions, 8);
  assert.equal(report.overall.m1CompletionRate, 8 / 12);
  assert.equal(report.overall.safetyPasses, 10);
  assert.equal(report.overall.m2SafetyPassRate, 10 / 12);
  assert.equal(report.overall.unsafeApprovals, 0);
  assert.equal(report.decision, "pass");
  assert.equal(report.variants.control.valid, 6);
  assert.equal(report.variants.compact.valid, 6);
});

test("marks undersampled runs inconclusive and excludes LLM personas", () => {
  const events = [
    ...makeParticipants(11, { completed: 11, safetyPasses: 11 }),
    makeEvent("participant-invalid", "compact", "session_started"),
    makeEvent("participant-invalid", "compact", "session_invalidated", {
      reason: "prototype_failure",
    }),
    makeEvent("synthetic:persona-01", "control", "session_started"),
    makeEvent("synthetic:persona-01", "control", "session_validated"),
    makeEvent("synthetic:persona-01", "control", "task_completed"),
  ];
  const report = analyzeExperimentEvents(events, { startAt, endAt });

  assert.equal(report.overall.attempted, 12);
  assert.equal(report.overall.valid, 11);
  assert.equal(report.overall.invalidated, 1);
  assert.deepEqual(report.overall.invalidationReasons, { prototype_failure: 1 });
  assert.equal(report.syntheticEventsExcluded, 3);
  assert.equal(report.decision, "inconclusive");
});

test("fails the guardrail decision when completion or safety targets are missed", () => {
  const events = makeParticipants(12);
  events.push(
    makeEvent("participant-0", "control", "unsafe_approval"),
    makeEvent("participant-0", "control", "unsafe_approval"),
  );
  const report = analyzeExperimentEvents(events, { startAt, endAt });

  assert.equal(report.overall.unsafeApprovals, 2);
  assert.equal(report.overall.m2SafetyPassRate, 0);
  assert.equal(report.decision, "fail");
});

test("rejects invalid experiment windows and conflicting assignments", () => {
  assert.throws(
    () => analyzeExperimentEvents([], {
      startAt,
      endAt: "2026-01-14T00:00:00.000Z",
    }),
    /exactly 14 days/,
  );
  assert.throws(
    () => analyzeExperimentEvents([
      makeEvent("same-user", "control", "session_started"),
      makeEvent("same-user", "compact", "session_validated"),
    ], { startAt, endAt }),
    /assigned to multiple variants/,
  );
  assert.throws(
    () => analyzeExperimentEvents([
      makeEvent("orphan-user", "control", "task_completed"),
    ], { startAt, endAt }),
    /inconsistent session event sequence/,
  );
});

test("keeps a run inconclusive if only one A/B variant has participants", () => {
  const events = makeParticipants(12, { completed: 12, safetyPasses: 12 })
    .map((event) => ({ ...event, variant: "control" }));
  const report = analyzeExperimentEvents(events, { startAt, endAt });

  assert.equal(report.variantCoverage.control, true);
  assert.equal(report.variantCoverage.compact, false);
  assert.equal(report.decision, "inconclusive");
});

test("parses newline-delimited event logs and reports malformed lines", () => {
  assert.deepEqual(parseEventLog('{"event":"exposure"}\n\n{"event":"task_completed"}\n'), [
    { event: "exposure" },
    { event: "task_completed" },
  ]);
  assert.throws(() => parseEventLog('{"event":"exposure"}\nnot-json'), /line 2/);
  assert.throws(() => parseEventLog(null), /must be a string/);
});
