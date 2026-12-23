"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const timeModel = require("../time-model.js");

function closeTo(actual, expected, digits) {
  const tolerance = Math.pow(10, -digits) / 2;
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

function settings(overrides) {
  return {
    feedback: true,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "correct",
    ...overrides,
  };
}

test("the time model identifies the separate illustrative view", () => {
  assert.equal(timeModel.MODEL_ID, "fig-3.2-time");
  assert.equal(timeModel.VERSION, "0.1.0");
  assert.equal(timeModel.TITLE, "Feedback and feedforward — illustrative time view");
  assert.equal(timeModel.DURATION, 120);
  assert.equal(timeModel.DT, 0.2);
  assert.equal(timeModel.DOOR_OPEN_TIME, 20);
  assert.equal(timeModel.FIXED.referenceC, 20);
  assert.equal(timeModel.FIXED.actualDoorLossW, 600);
  assert.equal(timeModel.FIXED.feedforwardModelW, 500);
  assert.deepEqual(timeModel.COMPARISON_KEYS, [
    "both",
    "feedbackOnly",
    "feedforwardOnly",
    "reversedSign",
    "doorNotMeasured",
  ]);
});

test("the default model starts at equilibrium and opens the door at 20 s", () => {
  const result = timeModel.simulate(settings());
  const atDoor = result.samples[100];

  assert.equal(result.samples.length, 601);
  assert.equal(result.samples[0].temperatureC, 20);
  assert.equal(result.samples[0].errorC, 0);
  assert.equal(result.samples[0].feedbackW, 0);
  assert.equal(result.samples[0].feedforwardW, 0);
  assert.equal(result.samples[0].heaterW, 800);
  assert.equal(atDoor.time, 20);
  assert.equal(atDoor.doorOpen, true);
  assert.equal(atDoor.feedforwardW, 500);
  assert.equal(atDoor.doorMeasuredValue, 1);
  assert.equal(result.comparisonKey, "both");
  assert.equal(result.label, "Both paths");
  assert.match(result.message, /door opens at 20 s/i);
  assert.match(result.message, /not a controller design/i);
});

test("the comparisons show the expected ordering of final temperatures", () => {
  const results = Object.fromEntries(
    timeModel.compare().map(function (entry) {
      return [entry.key, entry.result.finalSample.temperatureC];
    }),
  );

  closeTo(results.both, 19.375, 2);
  closeTo(results.feedbackOnly, 16.251, 2);
  closeTo(results.feedforwardOnly, 18.773, 2);
  closeTo(results.reversedSign, 13.127, 2);
  closeTo(results.doorNotMeasured, results.feedbackOnly, 2);
});

test("both paths reduce the model-error residual while feedback has an offset", () => {
  const both = timeModel.simulate(settings());
  const feedbackOnly = timeModel.simulate(
    settings({ feedforward: false }),
  );
  const feedforwardOnly = timeModel.simulate(
    settings({ feedback: false }),
  );

  closeTo(both.finalSample.temperatureC, 19.3752, 2);
  closeTo(both.finalSample.errorC, 0.6248, 2);
  closeTo(both.finalSample.feedbackW, 50, 1);
  closeTo(both.finalSample.feedforwardW, 500, 1);
  closeTo(both.finalSample.heaterW, 1350, 1);

  closeTo(feedbackOnly.finalSample.temperatureC, 16.2512, 2);
  closeTo(feedbackOnly.finalSample.errorC, 3.7488, 2);
  closeTo(feedbackOnly.finalSample.feedbackW, 299.9, 1);
  assert.equal(feedbackOnly.finalSample.feedforwardW, 0);
  assert.equal(feedbackOnly.feedforwardActive, false);

  closeTo(feedforwardOnly.finalSample.temperatureC, 18.7725, 2);
  assert.equal(feedforwardOnly.finalSample.errorC, null);
  assert.equal(feedforwardOnly.finalSample.feedbackW, 0);
  closeTo(feedforwardOnly.finalSample.feedforwardW, 500, 1);
});

test("reversed feedforward adds to the disturbance and worsens the temperature", () => {
  const reversed = timeModel.simulate(
    settings({ feedforwardSign: "reversed" }),
  );
  const both = timeModel.simulate(settings());

  closeTo(reversed.finalSample.temperatureC, 13.127, 2);
  closeTo(reversed.finalSample.errorC, 6.873, 2);
  closeTo(reversed.finalSample.feedforwardW, -500, 1);
  closeTo(reversed.finalSample.feedbackW, 550, 0);
  closeTo(reversed.finalSample.heaterW, 849.8, 1);
  assert.ok(reversed.finalSample.temperatureC < both.finalSample.temperatureC);
  assert.equal(reversed.comparisonKey, "reversedSign");
});

test("a missing door measurement blocks feedforward and removes its measurement", () => {
  const blocked = timeModel.simulate(
    settings({ doorMeasured: false }),
  );
  const feedbackOnly = timeModel.simulate(
    settings({ feedforward: false }),
  );

  assert.equal(blocked.feedforwardActive, false);
  assert.equal(blocked.feedforwardBlocked, true);
  assert.equal(blocked.samples[100].doorMeasuredValue, null);
  closeTo(
    blocked.finalSample.temperatureC,
    feedbackOnly.finalSample.temperatureC,
    2,
  );
  assert.match(blocked.message, /door state is not measured/i);
  assert.equal(blocked.comparisonKey, "doorNotMeasured");
});

test("a no-path configuration has no error or corrections but retains nominal heater power", () => {
  const result = timeModel.simulate(
    settings({ feedback: false, feedforward: false }),
  );

  assert.equal(result.finalSample.errorC, null);
  assert.equal(result.finalSample.feedbackW, 0);
  assert.equal(result.finalSample.feedforwardW, 0);
  assert.equal(result.finalSample.heaterW, 800);
  assert.equal(result.label, "No active path");
  assert.equal(result.comparisonKey, null);
  closeTo(result.finalSample.temperatureC, 12.635, 2);
});

test("the comparison includes the five canonical configurations and their labels", () => {
  const comparison = timeModel.compare();

  assert.deepEqual(
    comparison.map(function (entry) {
      return entry.key;
    }),
    ["both", "feedbackOnly", "feedforwardOnly", "reversedSign", "doorNotMeasured"],
  );
  assert.deepEqual(
    comparison.map(function (entry) {
      return entry.label;
    }),
    ["Both paths", "Feedback only", "Feedforward only", "Reversed sign", "Door not measured"],
  );
  assert.equal(comparison[0].result.comparisonKey, "both");
  assert.equal(comparison[4].result.comparisonKey, "doorNotMeasured");
});

test("the time model is deterministic and does not mutate its input", () => {
  const input = settings({ feedforwardSign: "reversed" });
  const snapshot = JSON.stringify(input);
  const first = timeModel.simulate(input);
  const second = timeModel.simulate(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(Object.isFrozen(first.samples[0]), true);
  assert.equal(Object.isFrozen(first), true);
});

test("invalid input falls back safely to the static model defaults", () => {
  const result = timeModel.simulate({
    feedback: "not-a-boolean",
    feedforward: "not-a-boolean",
    doorMeasured: "not-a-boolean",
    feedforwardSign: "not-a-sign",
  });

  assert.deepEqual(result.settings, {
    feedback: true,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "correct",
  });
  assert.equal(result.comparisonKey, "both");
});

test("the time model stays independent of the network and AI", () => {
  const source = require("node:fs").readFileSync(
    require("node:path").resolve(__dirname, "../time-model.js"),
    "utf8",
  );

  assert.doesNotMatch(
    source,
    /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/,
  );
  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB/);
  assert.doesNotMatch(source, /openai|anthropic|generativeai|huggingface/i);
});
