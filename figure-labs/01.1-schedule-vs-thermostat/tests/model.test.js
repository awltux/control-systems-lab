"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

function assertClose(actual, expected, tolerance, message) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || "values differ"}: expected ${expected}, got ${actual}`,
  );
}

test("Figure 1.1 preset matches the published illustrative comparison", () => {
  const result = model.simulate(model.DEFAULTS);
  const sampledMax = function (series) {
    const points = series.points.filter(function (point) {
      return point.minute % model.CONSTANTS.plotSampleMinutes === 0;
    });
    return Math.max.apply(
      null,
      points.map(function (point) {
        return point.temperature;
      }),
    );
  };

  assertClose(result.schedule.minTemperature, 16.1671, 0.01);
  assertClose(sampledMax(result.schedule), 21.8382, 0.01);
  assert.ok(result.schedule.minutesOutsideBand > 0);
  assert.equal(result.thermostat.minutesOutsideBand, 0);
  assertClose(result.thermostat.minTemperature, 18.972, 0.03);
  assertClose(sampledMax(result.thermostat), 20.9753, 0.01);
  assert.equal(result.schedule.points.length, 361);
  assert.equal(result.schedule.points[0].temperature, 20.3);
});

test("with the door closed, both default controllers remain in the band", () => {
  const result = model.simulate(model.PRESETS.closed.settings);

  assert.equal(result.schedule.minutesOutsideBand, 0);
  assert.equal(result.thermostat.minutesOutsideBand, 0);
  assert.ok(result.schedule.minTemperature > 18);
  assert.ok(result.thermostat.minTemperature > 18);
});

test("an undersized heater defeats feedback as well as the schedule", () => {
  const result = model.simulate(model.PRESETS.smallHeater.settings);

  assert.ok(result.schedule.minutesOutsideBand > 0);
  assert.ok(result.thermostat.minutesOutsideBand > 0);
  assert.ok(result.thermostat.minTemperature < 18);
});

test("a severe door loss makes both default loops miss the target", () => {
  const result = model.simulate(model.PRESETS.severeDoor.settings);

  assert.ok(result.schedule.minutesOutsideBand > 0);
  assert.ok(result.thermostat.minutesOutsideBand > 0);
  assert.ok(result.thermostat.minTemperature < 18);
});

test("changing the thermostat band affects the thermostat but not the fixed schedule", () => {
  const a = model.simulate(model.DEFAULTS);
  const b = model.simulate({
    ...model.DEFAULTS,
    thermostatOnBelow: 18.5,
    thermostatOffAbove: 20.0,
  });

  assert.deepEqual(a.schedule, b.schedule);
  assert.notEqual(a.thermostat.heaterOnMinutes, b.thermostat.heaterOnMinutes);
  assert.notDeepEqual(a.thermostat.points, b.thermostat.points);
});

test("settings are clamped and the switching band keeps a gap", () => {
  const settings = model.normalizeSettings({
    heaterPower: 99,
    doorLoss: -3,
    doorOpen: "true",
    showMode: "unexpected",
    thermostatOnBelow: 20.5,
    thermostatOffAbove: 20.5,
  });

  assert.equal(settings.heaterPower, 3.0);
  assert.equal(settings.doorLoss, 0.0);
  assert.equal(settings.doorOpen, true);
  assert.equal(settings.showMode, "both");
  assert.equal(settings.thermostatOnBelow, 20.5);
  assert.equal(settings.thermostatOffAbove, 21.0);
});

test("show modes select the matching series", () => {
  const result = model.simulate(model.DEFAULTS);

  assert.equal(model.seriesForMode(result, "schedule"), result.schedule);
  assert.equal(model.seriesForMode(result, "thermostat"), result.thermostat);
  assert.equal(model.seriesForMode(result, "both"), null);
});

test("the page is offline and contains no external script or fetch dependency", () => {
  const page = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8");
  const app = fs.readFileSync(path.resolve(__dirname, "../app.js"), "utf8");

  assert.match(page, /Runs offline/);
  assert.match(page, /No AI required/);
  assert.doesNotMatch(page, /https?:\/\/(?!www\.w3\.org)/);
  assert.doesNotMatch(page, /<script[^>]+src=["']https?:/i);
  assert.doesNotMatch(page, /<link[^>]+href=["']https?:/i);
  assert.doesNotMatch(app, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
});

test("the live image has a pin control and can stick above the controls", () => {
  const page = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8");
  const css = fs.readFileSync(path.resolve(__dirname, "../../shared/lab.css"), "utf8");

  assert.match(page, /id="pin-image"[^>]*aria-pressed="false"/);
  assert.match(page, /class="panel pin-target"/);
  assert.ok(page.indexOf('class="panel pin-target"') < page.indexOf('class="panel controls-panel"'));
  assert.match(css, /\.is-pinned\s+\.pin-target\s*\{[^}]*position:\s*sticky/s);
});
