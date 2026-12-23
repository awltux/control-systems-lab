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

test("the heater model identifies Figure 4.2 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-4.2");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "Heater balance");
  assert.equal(model.DURATION, 600);
  assert.equal(model.DT, 0.5);
  assert.equal(model.AMBIENT_C, 10);
  assert.deepEqual(model.DEFAULTS, {
    heaterPowerW: 2000,
    lossCoefficientWPerC: 100,
    thermalMassJPerC: 20000,
    initialTemperatureC: 15,
    markerTimeS: 0,
  });
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.simulate, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the Figure 4.2 preset matches the opening heater and equilibrium", () => {
  const result = model.simulate(model.DEFAULTS);

  assert.equal(result.samples.length, 1201);
  assert.equal(result.samples[0].time, 0);
  assert.equal(result.samples[0].temperatureC, 15);
  assert.equal(result.samples[0].thetaC, 5);
  closeTo(result.samples[0].lossW, 500, 6);
  closeTo(result.samples[0].netPowerW, 1500, 6);
  closeTo(result.samples[0].rateCPerS, 0.075, 6);
  assert.equal(result.equilibrium.thetaC, 20);
  assert.equal(result.equilibrium.temperatureC, 30);
  assert.match(result.message, /equilibrium is 30\.0/i);
});

test("the equilibrium has zero net power while the heater and loss remain nonzero", () => {
  const result = model.simulate(model.PRESETS.atEquilibrium.settings);
  const marker = result.marker;

  closeTo(marker.temperatureC, 30, 6);
  closeTo(marker.thetaC, 20, 6);
  closeTo(marker.lossW, 2000, 6);
  closeTo(marker.netPowerW, 0, 6);
  closeTo(marker.rateCPerS, 0, 6);
  closeTo(result.samples[1].temperatureC, 30, 6);
});

test("with the heater off the zone cools toward ambient", () => {
  const result = model.simulate(model.PRESETS.heaterOff.settings);

  assert.equal(result.equilibrium.temperatureC, 10);
  assert.ok(result.finalSample.temperatureC < 10.5);
  assert.ok(result.samples[0].netPowerW < 0);
  assert.ok(result.samples[0].rateCPerS < 0);
  assert.match(result.message, /equilibrium is 10\.0/i);
});

test("an initial temperature below equilibrium rises and one above falls", () => {
  const below = model.simulate({ initialTemperatureC: 15 });
  const above = model.simulate({ initialTemperatureC: 40 });
  const equal = model.simulate({ initialTemperatureC: 30 });

  assert.ok(below.samples[0].rateCPerS > 0);
  assert.ok(above.samples[0].rateCPerS < 0);
  closeTo(equal.samples[0].rateCPerS, 0, 6);
  assert.equal(below.equilibrium.temperatureC, 30);
  assert.equal(above.equilibrium.temperatureC, 30);
});

test("strong loss and half power both change the equilibrium", () => {
  const strong = model.simulate(model.PRESETS.strongLoss.settings);
  const half = model.simulate(model.PRESETS.halfPower.settings);

  closeTo(strong.equilibrium.temperatureC, 20, 6);
  closeTo(half.equilibrium.temperatureC, 20, 6);
  closeTo(strong.finalSample.temperatureC, 19.9878, 3);
  closeTo(half.finalSample.temperatureC, 19.752, 2);
});

test("thermal mass changes the rate but not the equilibrium", () => {
  const light = model.simulate({ thermalMassJPerC: 10000 });
  const heavy = model.simulate({ thermalMassJPerC: 30000 });

  assert.ok(light.samples[0].rateCPerS > heavy.samples[0].rateCPerS);
  assert.equal(light.equilibrium.temperatureC, heavy.equilibrium.temperatureC);
  assert.ok(light.finalSample.temperatureC > heavy.finalSample.temperatureC);
});

test("the ambient offset separates absolute temperature from the rise", () => {
  const result = model.simulate(model.DEFAULTS);
  const final = result.finalSample;

  closeTo(final.temperatureC, final.thetaC + 10, 8);
  closeTo(result.equilibrium.temperatureC, result.equilibrium.thetaC + 10, 8);
  assert.equal(result.equilibrium.thetaC, 20);
  assert.equal(result.equilibrium.temperatureC, 30);
});

test("the time marker selects the corresponding sample", () => {
  const result = model.simulate({ markerTimeS: 120 });
  const expected = result.samples[240];

  assert.equal(result.marker.time, 120);
  assert.deepEqual(result.marker, expected);
  assert.equal(result.samples[240].time, 120);
});

test("the heater model is deterministic and does not mutate its input", () => {
  const settings = {
    heaterPowerW: 1500,
    lossCoefficientWPerC: 125,
    thermalMassJPerC: 18000,
    initialTemperatureC: 18,
    markerTimeS: 90,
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
    heaterPowerW: true,
    lossCoefficientWPerC: "not a number",
    thermalMassJPerC: 1,
    initialTemperatureC: 100,
    markerTimeS: 9999,
  });

  assert.equal(result.settings.heaterPowerW, model.DEFAULTS.heaterPowerW);
  assert.equal(
    result.settings.lossCoefficientWPerC,
    model.DEFAULTS.lossCoefficientWPerC,
  );
  assert.equal(
    result.settings.thermalMassJPerC,
    model.LIMITS.thermalMassJPerC.min,
  );
  assert.equal(
    result.settings.initialTemperatureC,
    model.LIMITS.initialTemperatureC.max,
  );
  assert.equal(result.settings.markerTimeS, model.LIMITS.markerTimeS.max);
  assert.equal(result.marker.time, 600);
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
  assert.match(page, /id="heater-power"/);
  assert.match(page, /id="loss"/);
  assert.match(page, /id="thermal-mass"/);
  assert.match(page, /id="initial-temperature"/);
  assert.match(page, /id="marker-time"/);
  assert.match(page, /id="marker-temperature"/);
  assert.match(page, /id="marker-theta"/);
  assert.match(page, /id="marker-loss"/);
  assert.match(page, /id="marker-net"/);
  assert.match(page, /id="marker-rate"/);
  assert.match(page, /id="equilibrium-temperature"/);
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
