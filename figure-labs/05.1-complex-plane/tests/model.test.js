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

test("the complex model identifies Figure 5.1 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-5.1");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "Complex numbers as magnitude and phase");
  assert.deepEqual(model.DEFAULTS, { real: 3, imag: 2 });
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.analyze, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the Figure 5.1 preset gives magnitude, phase, quadrant, and jz", () => {
  const result = model.analyze(model.DEFAULTS);

  closeTo(result.magnitude, Math.sqrt(13), 6);
  closeTo(result.phaseDeg, 33.6900675, 4);
  assert.equal(result.quadrant, "I");
  closeTo(result.jz.real, -2, 9);
  closeTo(result.jz.imag, 3, 9);
  assert.deepEqual(result.conjugate, { real: 3, imag: -2 });
  assert.match(result.message, /magnitude/i);
  assert.match(result.message, /90°/);
});

test("multiplication by j rotates without changing magnitude", () => {
  const result = model.analyze({ real: -4, imag: 2 });
  const rotated = model.analyze(result.jz);

  closeTo(rotated.magnitude, result.magnitude, 9);
  closeTo(rotated.phaseDeg, -116.565051, 4);
  assert.equal(result.jz.real, -2);
  assert.equal(result.jz.imag, -4);
});

test("quadrant and axis labels cover the complex plane", () => {
  assert.equal(model.analyze({ real: 1, imag: 1 }).quadrant, "I");
  assert.equal(model.analyze({ real: -1, imag: 1 }).quadrant, "II");
  assert.equal(model.analyze({ real: -1, imag: -1 }).quadrant, "III");
  assert.equal(model.analyze({ real: 1, imag: -1 }).quadrant, "IV");
  assert.equal(model.analyze({ real: 2, imag: 0 }).quadrant, "positive real axis");
  assert.equal(model.analyze({ real: 0, imag: 2 }).quadrant, "positive imaginary axis");
  assert.equal(model.analyze({ real: -2, imag: 0 }).quadrant, "negative real axis");
  assert.equal(model.analyze({ real: 0, imag: -2 }).quadrant, "negative imaginary axis");
});

test("the origin has no fabricated phase", () => {
  const result = model.analyze({ real: 0, imag: 0 });

  assert.equal(result.magnitude, 0);
  assert.equal(result.phaseDeg, null);
  assert.equal(result.phaseText, "undefined at the origin");
  assert.equal(result.quadrant, "origin");
  assert.equal(result.polar, "0");
  assert.equal(result.jz.real, 0);
  assert.equal(result.jz.imag, 0);
});

test("negative real and negative imaginary points use the stated convention", () => {
  assert.equal(model.analyze({ real: -2, imag: 0 }).phaseDeg, 180);
  assert.equal(model.analyze({ real: 0, imag: -2 }).phaseDeg, -90);
  assert.equal(model.analyze({ real: 1, imag: 0 }).phaseDeg, 0);
  assert.equal(model.analyze({ real: 0, imag: 2 }).phaseDeg, 90);
});

test("presets expose the intended points", () => {
  assert.deepEqual(model.PRESETS.figure.settings, model.DEFAULTS);
  assert.deepEqual(model.PRESETS.onePlusJ.settings, { real: 1, imag: 1 });
  assert.deepEqual(model.PRESETS.negative.settings, { real: -2, imag: 1 });
  assert.deepEqual(model.PRESETS.oneMinusJ.settings, { real: 1, imag: -1 });
  assert.deepEqual(model.PRESETS.pureImag.settings, { real: 0, imag: 2 });
});

test("invalid or out-of-range input is clamped or falls back", () => {
  const result = model.analyze({ real: true, imag: 99 });

  assert.equal(result.real, model.DEFAULTS.real);
  assert.equal(result.imag, model.LIMITS.imag.max);
});

test("the model is deterministic and does not mutate its input", () => {
  const input = { real: 1.5, imag: -2.5 };
  const snapshot = JSON.stringify(input);
  const first = model.analyze(input);
  const second = model.analyze(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(input), snapshot);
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

test("the complex plane labels the Re and Im axes at their positive ends", () => {
  const app = read("../app.js");

  assert.match(app, /svgText\(plotLeft \+ plotSize \+ 8, centerY - 10, "Re"/);
  assert.match(app, /svgText\(centerX - 12, plotTop \+ 18, "Im"/);
  assert.match(app, /svgText\(centerX \+ 12, centerY \+ 20, "0"/);
  assert.match(app, /marker-end="url\(#axis-arrow\)"/);
  assert.doesNotMatch(app, /"Real axis"|"Imaginary axis"/);
});

test("the figure maps the complex-number formulas onto the plane", () => {
  const app = read("../app.js");

  [
    "Formula map",
    "z = a + jb",
    "|z| = √(a² + b²)",
    "φ = arg z",
    "z = |z|(cos φ + j sin φ)",
    "jz = −b + ja",
    "z̄ = a − jb",
    "z z̄ = |z|²",
  ].forEach(function (formula) {
    assert.ok(app.includes(formula), `missing formula: ${formula}`);
  });
  assert.match(app, /svgText\(zX, centerY - 8, "a"/);
  assert.match(app, /svgText\(centerX - 12, zY \+ 5, "b"/);
  assert.match(app, /svgText\(magnitudeLabelX, magnitudeLabelY, "\|z\|"/);
  assert.match(app, /"φ",/);
  assert.match(app, /"z̄"/);
  assert.match(app, /class="right-angle-mark"/);
  assert.match(app, /rightAngleRadius = 22/);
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
  assert.match(page, /id="real"/);
  assert.match(page, /id="imag"/);
  assert.match(page, /id="rectangular-value"/);
  assert.match(page, /id="magnitude-value"/);
  assert.match(page, /id="phase-value"/);
  assert.match(page, /id="quadrant-value"/);
  assert.match(page, /id="polar-value"/);
  assert.match(page, /id="jz-value"/);
  assert.match(page, /id="conjugate-value"/);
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
