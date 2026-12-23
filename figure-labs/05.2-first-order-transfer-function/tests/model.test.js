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

test("the transfer model identifies Figure 5.2 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-5.2");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "First-order transfer functions");
  assert.deepEqual(model.MODES, ["rc", "tank"]);
  assert.deepEqual(model.VIEWS, ["step", "impulse"]);
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.inspect, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the Figure 5.2 RC preset gives G(s) = 1/(s+1)", () => {
  const result = model.inspect(model.DEFAULTS);

  assert.equal(result.mode, "rc");
  assert.equal(result.view, "step");
  assert.equal(result.transferFunction, "1 / (1.000 s + 1)");
  closeTo(result.a, 1, 9);
  closeTo(result.b, 1, 9);
  closeTo(result.pole, -1, 9);
  assert.equal(result.checks.zeroCount, 0);
  assert.equal(result.checks.proper, true);
  assert.equal(result.checks.strictlyProper, true);
  closeTo(result.dcGain, 1, 9);
  closeTo(result.stepFinal, 1, 9);
  closeTo(result.impulsePeak, 1, 9);
  assert.equal(result.axisDurationS, 5);
  assert.equal(result.axisA, 100);
  assert.equal(result.durationS, 5);
  assert.equal(result.samples.length, 401);
  assert.equal(result.samples[0].analytic, 0);
  assert.equal(result.samples[0].direct, 0);
});

test("the tank preset gives the Chapter 4 first-order transfer function", () => {
  const result = model.inspect(model.PRESETS.tank.settings);

  assert.equal(result.mode, "tank");
  assert.equal(result.transferFunction, "1 / (2.0 s + 0.020)");
  closeTo(result.a, 0.01, 9);
  closeTo(result.b, 0.5, 9);
  closeTo(result.pole, -0.01, 9);
  closeTo(result.dcGain, 50, 9);
  closeTo(result.stepFinal, 0.5, 9);
  closeTo(result.impulsePeak, 0.5, 9);
  assert.equal(result.axisDurationS, 1000);
  assert.equal(result.axisA, 0.05);
  assert.ok(result.durationS < result.axisDurationS);
  assert.equal(result.checks.zeroCount, 0);
  assert.equal(result.checks.strictlyProper, true);
});

test("a faster RC pole has a shorter simulation but the same final step", () => {
  const fast = model.inspect(model.PRESETS.fastRC.settings);
  const medium = model.inspect(model.PRESETS.mediumRC.settings);

  closeTo(fast.a, 100, 9);
  closeTo(fast.pole, -100, 9);
  closeTo(fast.stepFinal, 1, 9);
  closeTo(medium.a, 4, 9);
  closeTo(medium.pole, -4, 9);
  assert.ok(fast.durationS < medium.durationS);
  assert.equal(fast.axisDurationS, 5);
  assert.equal(medium.axisDurationS, 5);
  assert.equal(fast.axisA, 100);
  assert.equal(medium.axisA, 100);
});

test("the impulse view starts at b and decays to zero", () => {
  const result = model.inspect({ ...model.DEFAULTS, view: "impulse" });

  closeTo(result.samples[0].analytic, 1, 9);
  closeTo(result.samples[0].direct, 1, 9);
  assert.ok(result.samples[result.samples.length - 1].analytic < 0.01);
  assert.ok(result.samples[result.samples.length - 1].direct < 0.01);
});

test("the direct step and impulse simulations agree with the inverse prediction", () => {
  const step = model.inspect({ ...model.DEFAULTS, view: "step" });
  const impulse = model.inspect({ ...model.DEFAULTS, view: "impulse" });
  const tank = model.inspect({ ...model.PRESETS.tank.settings, view: "step" });

  assert.equal(step.checks.directMatchesAnalytic, true);
  assert.equal(impulse.checks.directMatchesAnalytic, true);
  assert.equal(tank.checks.directMatchesAnalytic, true);
  closeTo(step.finalSample.analytic, 0.9933, 2);
  closeTo(step.finalSample.direct, 0.9933, 2);
});

test("the direct simulation is deterministic and does not mutate its input", () => {
  const input = {
    mode: "tank",
    rcResistanceOhm: 5000,
    rcCapacitanceF: 0.00005,
    tankAreaM2: 3,
    tankLeakM2PerS: 0.03,
    view: "step",
  };
  const snapshot = JSON.stringify(input);
  const first = model.inspect(input);
  const second = model.inspect(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(Object.isFrozen(first.samples[0]), true);
  assert.equal(Object.isFrozen(first), true);
});

test("invalid mode/view and out-of-range parameters are handled safely", () => {
  const result = model.inspect({
    mode: "unknown",
    view: "unknown",
    rcResistanceOhm: 1,
    rcCapacitanceF: 1,
    tankAreaM2: -5,
    tankLeakM2PerS: 99,
  });

  assert.equal(result.mode, model.DEFAULTS.mode);
  assert.equal(result.view, model.DEFAULTS.view);
  assert.equal(result.settings.rcResistanceOhm, model.LIMITS.rcResistanceOhm.min);
  assert.equal(result.settings.rcCapacitanceF, model.LIMITS.rcCapacitanceF.max);
  assert.equal(result.settings.tankAreaM2, model.LIMITS.tankAreaM2.min);
  assert.equal(result.settings.tankLeakM2PerS, model.LIMITS.tankLeakM2PerS.max);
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
  assert.match(page, /id="rc-r"/);
  assert.match(page, /id="rc-c"/);
  assert.match(page, /id="tank-a"/);
  assert.match(page, /id="tank-k"/);
  assert.match(page, /id="transfer-value"/);
  assert.match(page, /id="pole-value"/);
  assert.match(page, /id="zero-value"/);
  assert.match(page, /id="proper-value"/);
  assert.match(page, /id="dc-gain-value"/);
  assert.match(page, /id="laplace-final-value"/);
  assert.match(page, /id="direct-final-value"/);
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
