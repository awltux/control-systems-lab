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

test("the time model identifies the separate illustrative view", () => {
  assert.equal(timeModel.MODEL_ID, "fig-3.1-time");
  assert.equal(timeModel.VERSION, "0.1.0");
  assert.equal(timeModel.TITLE, "Illustrative time view");
  assert.equal(timeModel.EVENT_TIME, 2);
  assert.equal(timeModel.DURATION, 6);
  assert.equal(timeModel.DT, 0.02);
  assert.equal(timeModel.ILLUSTRATIVE.motorTauSeconds, 0.8);
  assert.equal(timeModel.ILLUSTRATIVE.motorRpmPerVolt, 50);
  assert.equal(timeModel.ILLUSTRATIVE.controllerFeedforwardVolts, 20);
  assert.equal(typeof timeModel.simulate, "function");
});

test("the time view starts from the 900 rpm snapshot and samples the full window", () => {
  const result = timeModel.simulate({
    loop: "closed",
    comparison: "volts",
    fault: "none",
  });

  assert.equal(result.samples.length, 301);
  assert.equal(result.samples[0].speedRpm, 900);
  assert.equal(result.samples[0].tachometerVolts, 9);
  assert.equal(result.samples[0].measurementValue, 9);
  assert.equal(result.samples[0].errorValue, 1);
  assert.equal(result.eventTime, null);
  assert.equal(result.event, null);
  assert.match(result.message, /No fault is injected/i);
  assert.match(result.message, /illustrative time view/i);
  closeTo(result.samples[result.samples.length - 1].speedRpm, 1000, 0.1);
});

test("each selected fault enters at t = 2 s at its annotated entry point", () => {
  const expected = {
    loadDisturbance: { entry: "plant", finalSpeed: 960.06 },
    tachometerNoise: { entry: "tachometer", finalSpeed: 999.99 },
    tachometerBias: { entry: "tachometer", finalSpeed: 990.01 },
    actuatorBias: { entry: "actuator", finalSpeed: 1019.96 },
  };

  Object.keys(expected).forEach(function (fault) {
    const result = timeModel.simulate({
      loop: "closed",
      comparison: "volts",
      fault: fault,
    });

    assert.equal(result.eventTime, 2);
    assert.equal(result.event.entry, expected[fault].entry);
    assert.equal(result.event.time, 2);
    assert.match(result.eventLabel, /t = 2\.0 s/i);
    assert.match(result.eventLabel, new RegExp(result.event.label, "i"));
    closeTo(
      result.samples[result.samples.length - 1].speedRpm,
      expected[fault].finalSpeed,
      2,
    );
    assert.match(result.message, /not a controller design/i);
  });
});

test("tachometer noise is a short pulse while tachometer bias is a persistent step", () => {
  const noise = timeModel.simulate({
    loop: "closed",
    comparison: "volts",
    fault: "tachometerNoise",
  });
  const bias = timeModel.simulate({
    loop: "closed",
    comparison: "volts",
    fault: "tachometerBias",
  });
  const noiseAtEvent = noise.samples[100];
  const noiseAfterPulse = noise.samples[110];
  const biasAtEvent = bias.samples[100];
  const biasAtEnd = bias.samples[bias.samples.length - 1];

  assert.equal(noiseAtEvent.time, 2);
  closeTo(noiseAtEvent.measurementValue, 10.1582, 3);
  assert.ok(noiseAfterPulse.measurementValue < noiseAtEvent.measurementValue);
  closeTo(noise.samples[noise.samples.length - 1].speedRpm, 999.99, 1);
  closeTo(biasAtEvent.measurementValue, 10.4582, 3);
  closeTo(biasAtEnd.measurementValue, 10.4001, 3);
  closeTo(biasAtEnd.errorValue, -0.4001, 3);
});

test("load and actuator faults have illustrative magnitudes and different final effects", () => {
  const load = timeModel.simulate({
    loop: "closed",
    comparison: "volts",
    fault: "loadDisturbance",
  });
  const actuator = timeModel.simulate({
    loop: "closed",
    comparison: "volts",
    fault: "actuatorBias",
  });
  const loadFinal = load.samples[load.samples.length - 1];
  const actuatorFinal = actuator.samples[actuator.samples.length - 1];

  closeTo(loadFinal.speedRpm, 960.06, 1);
  closeTo(loadFinal.errorValue, 0.3994, 3);
  closeTo(actuatorFinal.speedRpm, 1019.96, 1);
  closeTo(actuatorFinal.errorValue, -0.1996, 3);
  assert.match(load.event.detail, /illustrative/i);
  assert.match(actuator.event.detail, /illustrative/i);
});

test("the rpm comparison displays rpm measurement and error without changing the dynamics", () => {
  const volts = timeModel.simulate({
    loop: "closed",
    comparison: "volts",
    fault: "tachometerBias",
  });
  const rpm = timeModel.simulate({
    loop: "closed",
    comparison: "rpm",
    fault: "tachometerBias",
  });
  const voltsFinal = volts.samples[volts.samples.length - 1];
  const rpmFinal = rpm.samples[rpm.samples.length - 1];

  assert.equal(voltsFinal.measurementValue, voltsFinal.tachometerVolts);
  closeTo(rpmFinal.measurementValue, 1040.01, 1);
  closeTo(rpmFinal.errorValue, -40.01, 1);
  closeTo(voltsFinal.speedRpm, rpmFinal.speedRpm, 8);
});

test("an open loop has no measurement or error and uses the fixed drive", () => {
  const result = timeModel.simulate({
    loop: "open",
    comparison: "volts",
    fault: "tachometerBias",
  });
  const final = result.samples[result.samples.length - 1];

  assert.equal(result.samples[0].measurementConnected, false);
  assert.equal(result.samples[0].measurementValue, null);
  assert.equal(result.samples[0].errorValue, null);
  assert.equal(final.measurementValue, null);
  assert.equal(final.errorValue, null);
  assert.equal(final.controllerDriveVolts, 20);
  closeTo(final.speedRpm, 1000, 0.1);
  assert.match(result.message, /feedback path is open/i);
  assert.match(result.message, /measurement is not returned/i);
});

test("the time view is deterministic and does not mutate its input", () => {
  const settings = {
    loop: "closed",
    comparison: "rpm",
    fault: "loadDisturbance",
  };
  const snapshot = JSON.stringify(settings);
  const first = timeModel.simulate(settings);
  const second = timeModel.simulate(settings);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(settings), snapshot);
  assert.equal(first.illustrative, true);
  assert.equal(Object.isFrozen(first.samples[0]), true);
});

test("invalid input falls back to the static model defaults", () => {
  const result = timeModel.simulate({
    loop: true,
    comparison: "not-a-unit",
    fault: 0,
  });

  assert.deepEqual(result.settings, {
    loop: "closed",
    comparison: "volts",
    fault: "none",
  });
  assert.equal(result.eventTime, null);
});
