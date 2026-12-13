import assert from "node:assert/strict";
import test from "node:test";
import { createFeatureFlagService, isValidUserId } from "../src/feature-flags.js";

test("resolves environment defaults and per-user feature flag overrides", () => {
  const service = createFeatureFlagService({
    DONGA_FLAG_CATEGORY_BREAKDOWN: "false",
    DONGA_FLAG_CATEGORY_BREAKDOWN_TARGETS: "user-on:true,user-off:false",
    DONGA_FLAG_CATEGORY_BADGES: "false",
    DONGA_FLAG_CLEAR_FILES: "true",
  });

  assert.deepEqual(service.getConfiguration("user-on").flags, {
    category_breakdown: true,
    category_badges: false,
    clear_files: true,
  });
  assert.deepEqual(service.getConfiguration("user-off").flags, {
    category_breakdown: false,
    category_badges: false,
    clear_files: true,
  });
  assert.deepEqual(service.getConfiguration("unmatched-user").flags, {
    category_breakdown: false,
    category_badges: false,
    clear_files: true,
  });
});

test("assigns users consistently to one of the two experiment variants", () => {
  const start = Date.now() - 60 * 60 * 1000;
  const service = createFeatureFlagService({
    DONGA_EXPERIMENT_SUMMARY_LAYOUT_SALT: "test-salt",
    DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT: new Date(start).toISOString(),
    DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT:
      new Date(start + 14 * 24 * 60 * 60 * 1000).toISOString(),
  });
  const firstAssignment = service.getConfiguration("stable-user").experiments.summary_layout;
  assert.equal(
    service.getConfiguration("stable-user").experiments.summary_layout,
    firstAssignment,
  );
  assert.ok(["control", "compact"].includes(firstAssignment));

  const assignedVariants = new Set(
    Array.from({ length: 100 }, (_, index) =>
      service.getConfiguration(`user-${index}`).experiments.summary_layout,
    ),
  );
  assert.deepEqual(assignedVariants, new Set(["control", "compact"]));
});

test("keeps the experiment on control outside its configured 14-day window", () => {
  const start = Date.parse("2026-01-01T00:00:00.000Z");
  const end = start + 14 * 24 * 60 * 60 * 1000;
  const env = {
    DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT: new Date(start).toISOString(),
    DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT: new Date(end).toISOString(),
  };
  const before = createFeatureFlagService(env, { now: () => start - 1 });
  const during = createFeatureFlagService(env, { now: () => start });
  const after = createFeatureFlagService(env, { now: () => end });

  assert.equal(before.getConfiguration("user-1").experiments.summary_layout, "control");
  assert.ok(["control", "compact"].includes(
    during.getConfiguration("user-1").experiments.summary_layout,
  ));
  assert.equal(after.getConfiguration("user-1").experiments.summary_layout, "control");
  assert.equal(
    createFeatureFlagService().getConfiguration("user-1").experiments.summary_layout,
    "control",
  );
});

test("rejects malformed feature flag environment values", () => {
  assert.throws(
    () => createFeatureFlagService({ DONGA_FLAG_CLEAR_FILES: "yes" }),
    /DONGA_FLAG_CLEAR_FILES must be "true" or "false"/,
  );
  assert.throws(
    () => createFeatureFlagService({ DONGA_FLAG_CLEAR_FILES_TARGETS: "user-id:maybe" }),
    /DONGA_FLAG_CLEAR_FILES_TARGETS must be "true" or "false"/,
  );
  assert.throws(
    () => createFeatureFlagService({ DONGA_FLAG_CLEAR_FILES_TARGETS: ":true" }),
    /entries must use the format user-id:true or user-id:false/,
  );
  assert.throws(
    () => createFeatureFlagService({ DONGA_FLAG_CLEAR_FILES_TARGETS: "bad id:true" }),
    /entries must use the format user-id:true or user-id:false/,
  );
  assert.throws(
    () => createFeatureFlagService({
      DONGA_FLAG_CLEAR_FILES_TARGETS: "same-user:true,same-user:false",
    }),
    /contains duplicate user same-user/,
  );
  assert.throws(
    () => createFeatureFlagService({
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT: "2026-01-01T00:00:00Z",
    }),
    /start and end must both be UTC ISO timestamps/,
  );
  assert.throws(
    () => createFeatureFlagService({
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT: "2026-01-01T00:00:00Z",
      DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT: "2026-01-14T00:00:00Z",
    }),
    /exactly 14 days/,
  );
});

test("validates stable user identifiers", () => {
  assert.equal(isValidUserId("browser-id:1"), true);
  assert.equal(isValidUserId(""), false);
  assert.equal(isValidUserId("contains spaces"), false);
  assert.equal(isValidUserId("x".repeat(129)), false);
  assert.equal(isValidUserId(null), false);
});
