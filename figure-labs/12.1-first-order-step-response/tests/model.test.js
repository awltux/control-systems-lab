"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");
const appModel = require("../../../apps/12.1-first-order-time-constant/model.js");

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

test("the model identifies Figure 12.1 and its source app", () => {
  assert.equal(model.MODEL_ID, "fig-12.1");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "The first-order step response");
  assert.deepEqual(model.SOURCE_APP, { id: "12.1", version: "0.1.0" });
});

test("the defaults match the Figure 12.1 normalised shape", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(result.settings.view, "normalised");
  assert.equal(result.settings.K, 1.0);
  assert.equal(result.settings.u, 1.0);
  assert.equal(result.settings.tau, 1.0);
  assert.equal(result.settings.markerTau, 1.0);
  assert.equal(result.finalChange, 1);
  assert.equal(result.xMax, 5);
  assert.equal(result.yMax, 1);
  assert.equal(result.curve.length, 121);
  assert.equal(result.curve[0].fraction, 0);
  closeTo(result.marker.time, 1, 6);
  closeTo(result.marker.fraction, model.FRACTION_AT_TAU, 8);
});

test("the formula and landmarks match App 12.1", () => {
  const result = model.analyze({ K: 2.0, u: 1.5, tau: 4.0 });
  const params = { K: 2.0, u: 1.5, tau: 4.0 };

  assert.equal(result.finalChange, appModel.finalValue(params));
  closeTo(result.landmarks.tau.value, appModel.responseAtTime(params, 4), 8);
  closeTo(result.landmarks.threeTau.value, 2.8506387947, 7);
  closeTo(result.time95, appModel.timeToFraction(4, 0.95), 8);
  closeTo(result.time95, 4 * -Math.log(0.05), 8);
  closeTo(result.landmarks.ninetyFive.value, 2.85, 6);
});

test("the exact 95% multiple and the 3τ landmark are distinguished", () => {
  const result = model.analyze(model.DEFAULTS);

  closeTo(model.FRACTION_AT_TAU, 0.6321205588, 7);
  closeTo(model.FRACTION_AT_THREE_TAU, 0.9502129316, 7);
  closeTo(model.TIME_95_MULTIPLE, -Math.log(0.05), 8);
  assert.ok(model.TIME_95_MULTIPLE < 3);
  closeTo(result.landmarks.threeTau.tauMultiple, 3, 6);
  closeTo(result.landmarks.ninetyFive.tauMultiple, 2.995732, 5);
});

test("K and u change height but not the normalised curve", () => {
  const a = model.analyze({ K: 1, u: 1, tau: 2 });
  const b = model.analyze({ K: 2, u: 2, tau: 2 });

  assert.deepEqual(
    a.curve.map(function (point) {
      return point.fraction;
    }),
    b.curve.map(function (point) {
      return point.fraction;
    }),
  );
  assert.equal(b.finalChange, 4 * a.finalChange);
  closeTo(b.landmarks.tau.value / a.landmarks.tau.value, 4, 8);
  closeTo(b.tangent.slope / a.tangent.slope, 4, 8);
});

test("τ changes timing but not the final change", () => {
  const a = model.analyze({ K: 1, u: 1, tau: 2 });
  const b = model.analyze({ K: 1, u: 1, tau: 4 });

  assert.equal(a.finalChange, b.finalChange);
  closeTo(b.landmarks.tau.time, 2 * a.landmarks.tau.time, 8);
  closeTo(b.time95, 2 * a.time95, 8);
  closeTo(b.tangent.slope, a.tangent.slope / 2, 8);
  assert.equal(b.marker.time, 4);
  assert.equal(a.marker.time, 2);
});

test("the absolute view uses fixed full-range axes and keeps the same numeric response", () => {
  const normalised = model.analyze({ K: 2, u: 1.5, tau: 4, view: "normalised" });
  const absolute = model.analyze({ K: 2, u: 1.5, tau: 4, view: "absolute" });

  assert.equal(normalised.xMax, 5);
  assert.equal(normalised.yMax, 1);
  assert.equal(absolute.xMax, 40);
  assert.equal(absolute.yMax, 5);
  assert.equal(absolute.xMax, model.ABSOLUTE_AXIS.xMax);
  assert.equal(absolute.yMax, model.ABSOLUTE_AXIS.yMax);
  assert.equal(normalised.finalChange, absolute.finalChange);
  assert.equal(normalised.marker.value, absolute.marker.value);
  assert.equal(normalised.marker.fraction, absolute.marker.fraction);
});

test("the absolute axes do not rescale when K, u, or tau changes", () => {
  const low = model.analyze({ K: 0.5, u: 0.5, tau: 1, view: "absolute" });
  const high = model.analyze({ K: 2.5, u: 2.0, tau: 8, view: "absolute" });

  assert.equal(low.xMax, 40);
  assert.equal(low.yMax, 5);
  assert.equal(high.xMax, low.xMax);
  assert.equal(high.yMax, low.yMax);
  assert.ok(high.finalChange > low.finalChange);
  assert.ok(high.landmarks.tau.time > low.landmarks.tau.time);
});

test("the initial tangent reaches the final change at τ", () => {
  const result = model.analyze({ K: 2, u: 1.5, tau: 4 });

  closeTo(result.tangent.slope, 3 / 4, 8);
  closeTo(result.tangent.endTime, 4, 8);
  closeTo(result.tangent.endValue, 3, 8);
});

test("the marker is clamped and the settings are stable", () => {
  assert.equal(model.normalizeSettings({ markerTau: -2 }).markerTau, 0);
  assert.equal(model.normalizeSettings({ markerTau: 99 }).markerTau, 5);
  assert.equal(model.normalizeSettings({ K: 99 }).K, 2.5);
  assert.equal(model.normalizeSettings({ u: -1 }).u, 0.5);
  assert.equal(model.normalizeSettings({ tau: 99 }).tau, 8);
  assert.equal(model.normalizeSettings({ view: "unknown" }).view, "normalised");
});

test("invalid input falls back safely without mutation", () => {
  const input = {
    K: "2",
    u: 1.5,
    tau: 4,
    markerTau: 1,
    view: "normalised",
    showTangent: "yes",
  };
  const snapshot = JSON.stringify(input);
  const result = model.analyze(input);

  assert.equal(result.settings.K, 1);
  assert.equal(result.settings.showTangent, true);
  assert.equal(result.settings.showFinal, true);
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(model.analyze(null).settings.tau, 1);
});

test("the required presets expose the intended Figure 12.1 comparisons", () => {
  assert.deepEqual(Object.keys(model.PRESETS), [
    "figure",
    "appExample",
    "doubleGain",
    "doubleStep",
    "slow",
  ]);
  assert.deepEqual(
    Object.keys(model.PRESETS).map(function (key) {
      return model.PRESETS[key].label;
    }),
    ["Figure 12.1", "App 12.1 example", "Double K", "Double u", "Slow process"],
  );

  assert.equal(model.analyze(model.PRESETS.appExample.settings).finalChange, 3);
  assert.equal(model.analyze(model.PRESETS.appExample.settings).settings.tau, 4);
  assert.equal(model.analyze(model.PRESETS.doubleGain.settings).finalChange, 2);
  assert.equal(model.analyze(model.PRESETS.doubleStep.settings).finalChange, 2);
  assert.equal(model.analyze(model.PRESETS.slow.settings).finalChange, 1);
  assert.equal(model.analyze(model.PRESETS.slow.settings).settings.tau, 6);
});

test("the page loads the App 12.1 model before the lab model", () => {
  const page = read("../index.html");

  assert.match(
    page,
    /<script src="\.\.\/\.\.\/apps\/12\.1-first-order-time-constant\/model\.js"><\/script>/,
  );
  assert.match(
    page,
    /<script src="\.\.\/shared\/lab-ui\.js"><\/script>/,
  );
  assert.match(page, /<script src="model\.js"><\/script>/);
  assert.match(page, /<script src="app\.js"><\/script>/);
  assert.ok(
    page.indexOf("apps/12.1-first-order-time-constant/model.js") <
      page.indexOf('src="model.js"'),
  );
});

test("the page is offline and has no network, storage, or AI dependency", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.doesNotMatch(page, /https?:\/\//);
  assert.doesNotMatch(page, /fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage/);
  assert.doesNotMatch(app, /fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|openai/i);
});

test("the live image has a pin control and accessible diagram", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="pin-image"[^>]*aria-pressed="false"/);
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-image"\)/);
});

test("every required control is visibly labelled", () => {
  const page = read("../index.html");

  assert.match(page, /<label for="K">Steady-state gain K<\/label>/);
  assert.match(page, /<label for="u">Step size u<\/label>/);
  assert.match(page, /<label for="tau">Time constant τ \(s\)<\/label>/);
  assert.match(page, /<label for="marker-tau">Marker at t\/τ<\/label>/);
  assert.match(page, /<input\s+id="K"\s+type="range"/);
  assert.match(page, /<input\s+id="u"\s+type="range"/);
  assert.match(page, /<input\s+id="tau"\s+type="range"/);
  assert.match(page, /<input\s+id="marker-tau"\s+type="range"/);
  assert.match(page, /name="view" value="normalised"/);
  assert.match(page, /name="view" value="absolute"/);
  ["show-tangent", "show-final", "show-landmarks", "show-marker"].forEach(
    function (id) {
      assert.match(page, new RegExp(`id="${id}"`));
      assert.match(page, new RegExp(`for="${id}"`));
    },
  );
});

test("the normalised view hides K, u and tau and their absolute readouts", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="gain-step-row"/);
  assert.match(page, /id="tau-field"/);
  assert.match(page, /id="marker-field"/);
  assert.match(page, /id="readout-note"/);
  assert.match(page, /id="row-final-change"/);
  assert.match(page, /id="row-marker-fraction"/);
  assert.match(app, /setShown\(controls\.gainStepRow, !normalised\)/);
  assert.match(app, /setShown\(controls\.tauField, !normalised\)/);
  assert.match(app, /absoluteOnlyRows\.forEach/);
  assert.match(app, /absolutePresetButtons\.forEach/);
  assert.match(app, /preset\.settings\.view === "absolute"/);
  assert.match(app, /Normalised view: only the fraction at the marker is shown/);
});

test("the required presets and reset are present", () => {
  const page = read("../index.html");

  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });
  assert.match(page, /id="reset"/);
  assert.match(page, /data-preset="figure"/);
});

test("the readouts and live region are present", () => {
  const page = read("../index.html");

  [
    "final-change",
    "marker-time",
    "marker-output",
    "marker-fraction",
    "time-95",
    "pole",
  ].forEach(function (id) {
    assert.match(page, new RegExp(`id="${id}"`));
  });
  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(page, /<noscript>/);
});
