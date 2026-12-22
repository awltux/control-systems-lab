"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const model = require("../model.js");
const variants = require("../variants.js");

const APP_DIR = path.resolve(__dirname, "..");

function assertClose(actual, expected, tolerance, message) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${message || "values differ"}: expected ${expected}, got ${actual}`,
  );
}

test("parameter validation rejects non-positive or non-finite values", () => {
  assert.deepEqual(model.validateParameters({ K: 2, tau: 4, u: 1 }), []);
  assert.match(
    model.validateParameters({ K: 0, tau: 4, u: 1 }).join(" "),
    /K must be/,
  );
  assert.match(
    model.validateParameters({ K: 2, tau: -1, u: 1 }).join(" "),
    /tau must be/,
  );
  assert.match(
    model.validateParameters({ K: 2, tau: 4, u: NaN }).join(" "),
    /u must be/,
  );
  assert.throws(() => model.finalValue({ K: 0, tau: 4, u: 1 }));
  assert.throws(() => model.responseAtTime({ K: 2, tau: 4, u: 1 }, -1));
});

test("step response starts at zero and follows the closed-form solution", () => {
  const params = { K: 2.0, tau: 4.0, u: 1.5 };

  assert.equal(model.responseAtTime(params, 0), 0);
  assert.equal(model.finalValue(params), 3.0);

  const t = 1.7;
  const expected = 3.0 * (1 - Math.exp(-t / 4.0));
  assertClose(model.responseAtTime(params, t), expected, 1e-12);
});

test("at t = tau the response reaches 63.2% of the final change", () => {
  const params = { K: 2.0, tau: 4.0, u: 1.5 };
  const fraction = model.fractionAtTime(params.tau, params.tau);

  assertClose(fraction, 1 - Math.exp(-1), 1e-12);
  assertClose(fraction, 0.6321205588, 1e-9);
  assertClose(model.responseAtTimeConstant(params), 1.896361676, 1e-9);
});

test("95% of the change is reached at about 3 tau", () => {
  const tau = 4.0;
  const time95 = model.timeToFraction(tau, 0.95);

  assertClose(time95 / tau, 2.9957322736, 1e-9);
  assertClose(model.fractionAtTime(tau, time95), 0.95, 1e-12);
});

test("K and u scale the final value while tau changes the timing", () => {
  const slow = { K: 2.0, tau: 8.0, u: 1.5 };
  const fast = { K: 2.0, tau: 4.0, u: 1.5 };
  const doubled = { K: 4.0, tau: 4.0, u: 1.5 };

  assert.equal(model.finalValue(slow), model.finalValue(fast));
  assert.equal(model.finalValue(doubled), 2 * model.finalValue(fast));
  assert.ok(model.responseAtTime(slow, 4.0) < model.responseAtTime(fast, 4.0));
  assertClose(
    model.responseAtTime(doubled, 4.0),
    2 * model.responseAtTime(fast, 4.0),
    1e-12,
  );
});

test("prediction checking uses a tolerance relative to the final value", () => {
  const params = { K: 2.0, tau: 4.0, u: 1.5 };
  const expected = model.responseAtTime(params, 4.0);
  const tolerance = model.toleranceFor(params);

  assertClose(tolerance, 0.06, 1e-12);
  assert.equal(model.isPredictionClose(params, 4.0, expected), true);
  assert.equal(model.isPredictionClose(params, 4.0, expected + 0.059), true);
  assert.equal(model.isPredictionClose(params, 4.0, expected - 0.059), true);
  assert.equal(model.isPredictionClose(params, 4.0, expected + 0.061), false);
  assert.equal(model.isPredictionClose(params, 4.0, NaN), false);
  assert.throws(() => model.isPredictionClose(params, -1, 0));
});

test("all frozen variants are structurally valid and within interface ranges", () => {
  const ids = new Set();

  assert.equal(variants.length, 4);

  for (const variant of variants) {
    assert.match(variant.id, /^V\d+$/);
    assert.equal(ids.has(variant.id), false, `duplicate id ${variant.id}`);
    ids.add(variant.id);

    assert.equal(typeof variant.title, "string");
    assert.equal(typeof variant.context, "string");
    assert.equal(typeof variant.hint, "string");
    assert.deepEqual(
      model.validateParameters({
        K: variant.K,
        tau: variant.tau,
        u: variant.u,
      }),
      [],
    );

    assert.ok(variant.K >= 0.5 && variant.K <= 2.5);
    assert.ok(variant.tau >= 1.0 && variant.tau <= 8.0);
    assert.ok(variant.u >= 0.5 && variant.u <= 2.0);
    assert.ok(variant.askTime >= 0 && variant.askTime <= 6 * variant.tau);
  }
});

test("frozen variant expected outputs match the reference model", () => {
  const expected = {
    V1: 1.896361676,
    V2: 2.850638795,
    V3: 0.983673351,
    V4: 0.691731773,
  };

  for (const variant of variants) {
    const value = model.responseAtTime(
      { K: variant.K, tau: variant.tau, u: variant.u },
      variant.askTime,
    );
    assertClose(value, expected[variant.id], 1e-9, variant.id);
  }
});

test("the browser app has no network or AI dependency", () => {
  const files = ["index.html", "app.js", "model.js", "variants.js", "styles.css"];

  for (const file of files) {
    const source = fs.readFileSync(path.join(APP_DIR, file), "utf8");
    assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest)\s*\(/);
    assert.doesNotMatch(source, /\b(WebSocket|EventSource)\b/);
    assert.doesNotMatch(source, /https?:\/\//);
  }
});

test("app metadata identifies the pilot", () => {
  assert.equal(model.APP_ID, "12.1");
  assert.equal(model.VERSION, "0.1.0");
});

test("the example session snapshot matches the reference model", () => {
  const example = JSON.parse(
    fs.readFileSync(
      path.resolve(__dirname, "../../../exports/example-session.json"),
      "utf8",
    ),
  );

  assert.equal(example.schema, "control-systems-lab.session/1");
  assert.equal(example.app.id, model.APP_ID);
  assert.equal(example.app.version, model.VERSION);
  assert.equal(example.mode, "explore");

  const params = {
    K: example.explore.K,
    tau: example.explore.tau_s,
    u: example.explore.u,
  };
  const time = example.explore.time_s;

  assertClose(example.explore.final_value, model.finalValue(params), 1e-12);
  assertClose(
    example.explore.at_time_constant,
    model.responseAtTimeConstant(params),
    1e-12,
  );
  assertClose(
    example.explore.output_at_time,
    model.responseAtTime(params, time),
    1e-12,
  );
  assertClose(
    example.explore.fraction_at_time,
    model.fractionAtTime(params.tau, time),
    1e-12,
  );
  assertClose(
    example.explore.time_to_95_percent_s,
    model.timeToFraction(params.tau, 0.95),
    1e-12,
  );

  assert.equal(example.practice.variant_id, "V1");
  assert.equal(example.practice.submitted, false);
  assert.equal(example.practice.answer, null);
  assert.equal(example.practice.expected, null);
});
