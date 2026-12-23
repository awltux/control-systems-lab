"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

test("the default lower loop is feedback with all three conditions present", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(result.classification, "feedback");
  assert.deepEqual(result.checks, {
    measured: true,
    compared: true,
    actionChanges: true,
  });
});

test("a timer leaves the loop open even when a thermometer is available", () => {
  const result = model.analyze({
    ...model.DEFAULTS,
    controller: "timer",
    thermometerAvailable: true,
  });

  assert.equal(result.classification, "open-loop");
  assert.equal(result.checks.measured, true);
  assert.equal(result.checks.compared, false);
  assert.equal(result.checks.actionChanges, false);
  assert.match(result.message, /ignores it/i);
});

test("a thermostat without a thermometer is an incomplete loop", () => {
  const result = model.analyze({
    ...model.DEFAULTS,
    controller: "thermostat",
    thermometerAvailable: false,
  });

  assert.equal(result.classification, "incomplete");
  assert.deepEqual(result.checks, {
    measured: false,
    compared: false,
    actionChanges: false,
  });
  assert.match(result.message, /incomplete/i);
});

test("a timer without a thermometer is also open loop", () => {
  const result = model.analyze({
    ...model.DEFAULTS,
    controller: "timer",
    thermometerAvailable: false,
  });

  assert.equal(result.classification, "open-loop");
  assert.deepEqual(result.checks, {
    measured: false,
    compared: false,
    actionChanges: false,
  });
});

test("the disturbance changes the picture but not the loop classification", () => {
  const calm = model.analyze({ ...model.DEFAULTS, disturbanceOn: false });
  const disturbed = model.analyze({ ...model.DEFAULTS, disturbanceOn: true });

  assert.equal(calm.classification, disturbed.classification);
  assert.deepEqual(calm.checks, disturbed.checks);
});

test("invalid controller and boolean values fall back safely", () => {
  const result = model.normalizeSettings({
    controller: "not-a-controller",
    thermometerAvailable: "not-a-boolean",
    disturbanceOn: "false",
  });

  assert.deepEqual(result, {
    controller: "thermostat",
    thermometerAvailable: true,
    disturbanceOn: false,
  });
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
