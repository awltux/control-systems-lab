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

test("the KVL/KCL model identifies Figure 7.1 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-7.1");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "KVL and KCL");
  assert.deepEqual(model.DEFAULTS, {
    sourceVoltageV: 12,
    seriesResistanceOhm: 2,
    branch2ResistanceOhm: 3,
    branch3ResistanceOhm: 5,
  });
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.analyze, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the default network satisfies KCL and both loop KVL equations", () => {
  const result = model.analyze(model.DEFAULTS);

  closeTo(result.parallelResistanceOhm, 1.875, 9);
  closeTo(result.totalResistanceOhm, 3.875, 9);
  closeTo(result.nodeVoltageV, 5.8064516129, 9);
  closeTo(result.branchCurrentsA.i1, 3.0967741935, 9);
  closeTo(result.branchCurrentsA.i2, 1.935483871, 9);
  closeTo(result.branchCurrentsA.i3, 1.1612903226, 9);
  closeTo(result.kclResidual, 0, 9);
  closeTo(result.kvl1Residual, 0, 9);
  closeTo(result.kvl2Residual, 0, 9);
  closeTo(result.kvlOuterResidual, 0, 9);
  assert.equal(result.checks.kclBalanced, true);
  assert.equal(result.checks.kvl1Balanced, true);
  assert.equal(result.checks.kvl2Balanced, true);
  assert.equal(result.checks.outerLoopBalanced, true);
});

test("changing one branch changes the currents while KCL and KVL remain balanced", () => {
  const result = model.analyze({ ...model.DEFAULTS, branch2ResistanceOhm: 2, branch3ResistanceOhm: 8 });

  assert.ok(result.branchCurrentsA.i2 > result.branchCurrentsA.i3);
  closeTo(result.kclResidual, 0, 9);
  closeTo(result.kvl1Residual, 0, 9);
  closeTo(result.kvl2Residual, 0, 9);
  closeTo(result.kvlOuterResidual, 0, 9);
});

test("all presets are valid and keep the balances zero", () => {
  Object.keys(model.PRESETS).forEach(function (key) {
    const result = model.analyze(model.PRESETS[key].settings);
    assert.ok(result.checks.kclBalanced, key);
    assert.ok(result.checks.kvl1Balanced, key);
    assert.ok(result.checks.kvl2Balanced, key);
    assert.ok(result.checks.positiveCurrents, key);
  });
});

test("invalid or out-of-range settings are clamped or replaced", () => {
  const result = model.analyze({
    sourceVoltageV: 99,
    seriesResistanceOhm: -1,
    branch2ResistanceOhm: "bad",
    branch3ResistanceOhm: 0,
  });

  assert.equal(result.sourceVoltageV, model.LIMITS.sourceVoltageV.max);
  assert.equal(result.seriesResistanceOhm, model.LIMITS.seriesResistanceOhm.min);
  assert.equal(result.branch2ResistanceOhm, model.DEFAULTS.branch2ResistanceOhm);
  assert.equal(result.branch3ResistanceOhm, model.LIMITS.branch3ResistanceOhm.min);
});

test("the model is deterministic and does not mutate its input", () => {
  const input = {
    sourceVoltageV: 18,
    seriesResistanceOhm: 3,
    branch2ResistanceOhm: 5,
    branch3ResistanceOhm: 7,
  };
  const snapshot = JSON.stringify(input);
  const first = model.analyze(input);
  const second = model.analyze(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(Object.isFrozen(first.branchCurrentsA), true);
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

test("the page has labelled controls, balance readouts, and the shared pin", () => {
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
  ["source", "r1", "r2", "r3"].forEach(function (id) {
    assert.match(page, new RegExp(`id="${id}"`));
  });
  ["node-value", "i1-value", "i2-value", "i3-value", "kcl-value", "kvl1-value", "kvl2-value", "outer-value"].forEach(function (id) {
    assert.match(page, new RegExp(`id="${id}"`));
  });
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
