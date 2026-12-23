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
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test("the tank model identifies Figure 4.1 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-4.1");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "Tank balance");
  assert.equal(model.DURATION, 300);
  assert.equal(model.DT, 0.5);
  assert.deepEqual(model.DEFAULTS, {
    tankAreaM2: 2.0,
    inflowLps: 8,
    leakCoefficient: 0.02,
    initialLevelM: 0.1,
    markerTimeS: 0,
  });
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.simulate, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the Figure 4.1 preset matches the opening tank and equilibrium", () => {
  const result = model.simulate(model.DEFAULTS);

  assert.equal(result.settings.tankAreaM2, 2.0);
  assert.equal(result.samples.length, 601);
  assert.equal(result.samples[0].time, 0);
  assert.equal(result.samples[0].levelM, 0.1);
  closeTo(result.samples[0].leakFlowM3PerS, 0.002, 6);
  closeTo(result.samples[0].netFlowM3PerS, 0.006, 6);
  closeTo(result.samples[0].rateMps, 0.003, 6);
  assert.equal(result.equilibrium.levelM, 0.4);
  assert.equal(result.equilibrium.inflowLps, 8);
  assert.equal(result.marker.time, 0);
  assert.match(result.message, /equilibrium is 0\.40 m/i);
  assert.match(result.message, /illustrative finite-step model/i);
});

test("the equilibrium has zero net rate while both flows remain nonzero", () => {
  const result = model.simulate(model.PRESETS.atEquilibrium.settings);
  const marker = result.marker;

  assert.equal(marker.levelM, 0.4);
  closeTo(marker.leakFlowM3PerS, 0.008, 6);
  closeTo(marker.netFlowM3PerS, 0, 6);
  closeTo(marker.rateMps, 0, 6);
  closeTo(result.samples[1].levelM, 0.4, 6);
});

test("an inflow-off tank drains toward zero", () => {
  const result = model.simulate(model.PRESETS.inflowOff.settings);

  assert.equal(result.equilibrium.levelM, 0);
  assert.ok(result.finalSample.levelM < 0.02);
  assert.equal(result.samples[0].netFlowM3PerS < 0, true);
  assert.equal(result.samples[0].rateMps < 0, true);
  assert.match(result.message, /equilibrium is 0\.00 m/i);
});

test("initial level above equilibrium falls, while initial below equilibrium rises", () => {
  const below = model.simulate({ initialLevelM: 0.1 });
  const above = model.simulate({ initialLevelM: 0.7 });
  const equal = model.simulate({ initialLevelM: 0.4 });

  assert.ok(below.samples[0].rateMps > 0);
  assert.ok(above.samples[0].rateMps < 0);
  closeTo(equal.samples[0].rateMps, 0, 6);
  assert.equal(below.equilibrium.levelM, 0.4);
  assert.equal(above.equilibrium.levelM, 0.4);
});

test("the high-inflow and strong-leak presets change the predicted equilibrium", () => {
  const high = model.simulate(model.PRESETS.highInflow.settings);
  const strong = model.simulate(model.PRESETS.strongLeak.settings);

  closeTo(high.equilibrium.levelM, 0.7, 6);
  closeTo(strong.equilibrium.levelM, 0.16, 6);
  closeTo(high.finalSample.levelM, 0.67035, 3);
  closeTo(strong.finalSample.levelM, 0.15997, 3);
});

test("changing the tank area changes the rate but not the equilibrium", () => {
  const small = model.simulate({ tankAreaM2: 1.0 });
  const large = model.simulate({ tankAreaM2: 4.0 });

  assert.ok(small.samples[0].rateMps > large.samples[0].rateMps);
  assert.equal(small.equilibrium.levelM, large.equilibrium.levelM);
  assert.ok(small.finalSample.levelM > large.finalSample.levelM);
});

test("the time marker selects the corresponding sample", () => {
  const result = model.simulate({ markerTimeS: 60 });
  const expected = result.samples[120];

  assert.equal(result.marker.time, 60);
  assert.deepEqual(result.marker, expected);
  assert.equal(result.samples[120].time, 60);
  assert.equal(result.samples[120].levelM, result.marker.levelM);
});

test("the tank model is deterministic and does not mutate its input", () => {
  const settings = {
    tankAreaM2: 2.0,
    inflowLps: 10,
    leakCoefficient: 0.03,
    initialLevelM: 0.2,
    markerTimeS: 45,
  };
  const before = JSON.stringify(settings);
  const first = model.simulate(settings);
  const second = model.simulate(settings);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(settings), before);
  assert.equal(Object.isFrozen(first.samples[0]), true);
  assert.equal(Object.isFrozen(first), true);
});

test("invalid or out-of-range settings fall back or clamp safely", () => {
  const result = model.simulate({
    tankAreaM2: true,
    inflowLps: "not a number",
    leakCoefficient: 10,
    initialLevelM: -3,
    markerTimeS: 999,
  });

  assert.equal(result.settings.tankAreaM2, model.DEFAULTS.tankAreaM2);
  assert.equal(result.settings.inflowLps, model.DEFAULTS.inflowLps);
  assert.equal(result.settings.leakCoefficient, model.LIMITS.leakCoefficient.max);
  assert.equal(result.settings.initialLevelM, model.LIMITS.initialLevelM.min);
  assert.equal(result.settings.markerTimeS, model.LIMITS.markerTimeS.max);
  assert.equal(result.marker.time, 300);
});

test("the page is offline and has no AI or network dependency", () => {
  const page = read("../index.html");
  const app = read("../app.js");
  const source = read("../model.js");

  assert.doesNotMatch(page, /<script[^>]+src=["']https?:/i);
  assert.doesNotMatch(page, /<link[^>]+href=["']https?:/i);
  assert.doesNotMatch(page, /@import|url\(\s*["']?https?:/i);
  assert.doesNotMatch(page, /openai|anthropic|generativeai|huggingface/i);
  [page, app, source].forEach(function (text) {
    assert.doesNotMatch(text, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/);
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB/);
  });
  assert.match(page, /<script src="\.\.\/shared\/lab-ui\.js"><\/script>/);
  assert.match(page, /<script src="model\.js"><\/script>/);
  assert.match(page, /<script src="app\.js"><\/script>/);
});

test("the page has labelled controls, presets, readouts, and the shared pin", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="pin-image"[^>]*aria-pressed="false"/);
  assert.match(page, /class="panel pin-target"/);
  assert.match(page, /class="panel controls-panel"/);
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-image"\)/);
  assert.match(page, /id="tank-area"/);
  assert.match(page, /id="inflow"/);
  assert.match(page, /id="leak"/);
  assert.match(page, /id="initial-level"/);
  assert.match(page, /id="marker-time"/);
  assert.match(page, /id="marker-level"/);
  assert.match(page, /id="marker-leak"/);
  assert.match(page, /id="marker-net"/);
  assert.match(page, /id="marker-rate"/);
  assert.match(page, /id="equilibrium-level"/);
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
  assert.match(
    css,
    /@media \(max-width: 920px\) \{[\s\S]*?\.experiment-layout\s*\{[^}]*flex-direction:\s*column/s,
  );
  const ids = Array.from(page.matchAll(/\bid="([^"]+)"/g)).map(function (match) {
    return match[1];
  });
  assert.equal(new Set(ids).size, ids.length);
});
