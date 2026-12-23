"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

function read(file) {
  return fs.readFileSync(path.resolve(__dirname, file), "utf8");
}

function closeTo(actual, expected, digits) {
  const tolerance = Math.pow(10, -digits) / 2;
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} near ${expected}`);
}

test("the motor model identifies Figure 7.3 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-7.3");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "DC motor");
  assert.deepEqual(model.DEFAULTS, {
    resistanceOhm: 2,
    inductanceH: 0.5,
    inertiaKgM2: 0.02,
    damping: 0.02,
    voltageV: 12,
    loadTorqueNm: 0,
  });
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.analyze, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the default motor transfer functions and steady speed match the figure", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(result.transferFunctionVoltage, "0.1 / (0.0100 sÂ² + 0.0500 s + 0.0500)");
  assert.equal(result.transferFunctionLoad, "âˆ’(0.5 s + 2.0) / (0.0100 sÂ² + 0.0500 s + 0.0500)");
  assert.deepEqual(result.denominator, { s2: 0.01, s1: 0.05, s0: 0.05 });
  closeTo(result.steadySpeed, 24, 9);
  closeTo(result.tachometerV, 4.8, 9);
  closeTo(result.electricalTimeConstant, 0.25, 9);
  closeTo(result.mechanicalTimeConstant, 1, 9);
  assert.equal(result.samples.length, 1601);
  closeTo(result.finalSample.speedRadPerS, 24, 1);
});

test("a positive load torque lowers the steady speed", () => {
  const loaded = model.analyze({ ...model.DEFAULTS, loadTorqueNm: 0.1 });
  const more = model.analyze({ ...model.DEFAULTS, loadTorqueNm: 0.2 });

  closeTo(loaded.steadySpeed, 20, 9);
  closeTo(more.steadySpeed, 16, 9);
  assert.ok(more.steadySpeed < loaded.steadySpeed);
});

test("the simulation remains finite for every preset", () => {
  Object.keys(model.PRESETS).forEach(function (key) {
    const result = model.analyze(model.PRESETS[key].settings);
    assert.equal(result.samples.length, 1601, key);
    assert.ok(Number.isFinite(result.finalSample.speedRadPerS), key);
  });
});

test("invalid or out-of-range settings are clamped or replaced", () => {
  const result = model.analyze({
    resistanceOhm: 99,
    inductanceH: -1,
    inertiaKgM2: 99,
    damping: -1,
    voltageV: 99,
    loadTorqueNm: -5,
  });

  assert.equal(result.resistanceOhm, model.LIMITS.resistanceOhm.max);
  assert.equal(result.inductanceH, model.LIMITS.inductanceH.min);
  assert.equal(result.inertiaKgM2, model.LIMITS.inertiaKgM2.max);
  assert.equal(result.damping, model.LIMITS.damping.min);
  assert.equal(result.voltageV, model.LIMITS.voltageV.max);
  assert.equal(result.loadTorqueNm, model.LIMITS.loadTorqueNm.min);
});

test("zero viscous friction leaves J/b undefined rather than infinite", () => {
  const result = model.analyze({ ...model.DEFAULTS, damping: 0 });

  assert.equal(result.mechanicalTimeConstant, null);
  assert.equal(result.checks.finiteTimeConstants, false);
});

test("the model is deterministic and does not mutate its input", () => {
  const input = { ...model.DEFAULTS, voltageV: 18, loadTorqueNm: 0.05 };
  const snapshot = JSON.stringify(input);
  const first = model.analyze(input);
  const second = model.analyze(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(Object.isFrozen(first.samples[0]), true);
});

test("the page is offline and has no AI or network dependency", () => {
  const page = read("../index.html");
  const app = read("../app.js");
  const source = read("../model.js");

  assert.doesNotMatch(page, /<script[^>]+src=["']https?:/i);
  assert.doesNotMatch(page, /<link[^>]+href=["']https?:/i);
  assert.doesNotMatch(page, /openai|anthropic|generativeai|huggingface/i);
  [page, app, source].forEach(function (text) {
    assert.doesNotMatch(text, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/);
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB/);
  });
  assert.match(page, /<script src="\.\.\/shared\/lab-ui\.js"><\/script>/);
  assert.match(page, /<script src="model\.js"><\/script>/);
  assert.match(page, /<script src="app\.js"><\/script>/);
});

test("the page has labelled controls, readouts, and the shared pin", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="pin-panel"[^>]*aria-pressed="false"/);
  assert.match(page, /class="panel pin-target pin-target-scroll"/);
  assert.match(page, /class="panel controls-panel"/);
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-panel"\)/);
  assert.match(page, /id="resistance"/);
  assert.match(page, /id="inductance"/);
  assert.match(page, /id="inertia"/);
  assert.match(page, /id="damping"/);
  assert.match(page, /id="voltage"/);
  assert.match(page, /id="load"/);
  assert.match(page, /id="transfer-voltage-value"/);
  assert.match(page, /id="transfer-load-value"/);
  assert.match(page, /id="tau-e-value"/);
  assert.match(page, /id="tau-m-value"/);
  assert.match(page, /id="steady-value"/);
  assert.match(page, /id="tach-value"/);
  assert.match(page, /id="final-speed-value"/);
  assert.match(page, /id="reset"/);
  assert.match(page, /<noscript>/);
  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });
});

test("the page has unique ids and uses the shared sticky layout", () => {
  const page = read("../index.html");
  const css = read("../../shared/lab.css");

  assert.match(css, /\.is-pinned\s+\.pin-target\s*\{[^}]*position:\s*sticky/s);
  assert.match(css, /\.is-pinned \.pin-target-scroll\s*\{[^}]*max-height/s);
  assert.match(
    css,
    /@media \(max-width: 920px\) \{[\s\S]*?\.experiment-layout\s*\{[^}]*flex-direction:\s*column/s,
  );
  const ids = Array.from(page.matchAll(/\bid="([^"]+)"/g)).map(function (match) {
    return match[1];
  });
  assert.equal(new Set(ids).size, ids.length);
});

