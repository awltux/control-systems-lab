"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

function read(file) {
  return fs.readFileSync(path.resolve(__dirname, file), "utf8");
}

test("the model identifies Figure 3.1 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-3.1");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "The motor loop and its signals");
  assert.deepEqual(model.LOOPS, ["closed", "open"]);
  assert.deepEqual(model.COMPARISONS, ["volts", "rpm"]);
  assert.deepEqual(model.FAULTS, [
    "none",
    "loadDisturbance",
    "tachometerNoise",
    "tachometerBias",
    "actuatorBias",
  ]);
  assert.deepEqual(model.FIXED, {
    referenceRpm: 1000,
    actualRpm: 900,
    physicalShortfallRpm: 100,
    referenceScalingVoltsPerRpm: 0.010,
    tachometerScalingVoltsPerRpm: 0.010,
    referenceVolts: 10.0,
    tachometerBaseVolts: 9.0,
    noiseSampleVolts: 0.2,
    biasVolts: 0.5,
  });
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.analyze, "function");
  assert.equal(Object.isFrozen(model.FIXED), true);
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
});

test("the defaults and Figure 3.1 preset match the static example", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.deepEqual(result.settings, {
    loop: "closed",
    comparison: "volts",
    fault: "none",
  });
  assert.equal(model.PRESETS.figure.settings, model.DEFAULTS);
  assert.equal(result.loopClosed, true);
  assert.equal(result.comparisonMode, "volts");
  assert.equal(result.unity, false);
  assert.equal(result.nonUnity, true);
  assert.equal(result.reference.rpm, 1000);
  assert.equal(result.reference.volts, 10);
  assert.equal(result.reference.value, 10);
  assert.equal(result.reference.unit, "V");
  assert.equal(result.actual.rpm, 900);
  assert.equal(result.actual.value, 900);
  assert.equal(result.actual.unit, "rpm");
  assert.equal(result.measurement.volts, 9);
  assert.equal(result.measurement.rpm, 900);
  assert.equal(result.measurement.connected, true);
  assert.equal(result.measurement.value, 9);
  assert.equal(result.measurement.unit, "V");
  assert.equal(result.error.present, true);
  assert.equal(result.error.value, 1);
  assert.equal(result.error.volts, 1);
  assert.equal(result.error.rpm, 100);
  assert.equal(result.error.unit, "V");
  assert.equal(result.physicalShortfall.value, 100);
  assert.equal(result.physicalShortfall.unit, "rpm");
  assert.equal(result.physicalShortfall.rpm, 100);
  assert.equal(result.fault, "none");
  assert.equal(result.checks.errorFormed, true);
  assert.equal(result.signals.control.value, null);
  assert.equal(result.signals.actuatorOutput.value, null);
  assert.deepEqual(result.warnings, []);
  assert.match(result.message, /1\.0 V error/i);
  assert.match(result.message, /diagram is a snapshot and the separate time view is illustrative/i);
  assert.match(result.status, /separate illustrative time view/i);
});

test("the static diagram makes no controller claim; the time view is separate", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(result.checks.snapshotOnly, true);
  assert.equal(result.checks.dynamicSimulation, false);
  assert.equal(result.checks.controllerHasActed, false);
  assert.equal(result.checks.newSteadyStateClaimed, false);
  assert.match(result.status, /separate illustrative time view is not a controller design/i);
  assert.match(result.status, /controller output is not specified/i);
  assert.match(result.status, /drawn as a block with no gain or rule/i);
  assert.match(result.message, /diagram is a snapshot and the separate time view is illustrative/i);
});

test("volts and rpm are two views of the same 100 rpm physical shortfall", () => {
  const volts = model.analyze({ comparison: "volts" });
  const rpm = model.analyze({ comparison: "rpm" });

  assert.equal(volts.unity, false);
  assert.equal(volts.nonUnity, true);
  assert.equal(volts.comparison.unit, "V");
  assert.equal(volts.reference.comparisonValue, 10);
  assert.equal(volts.reference.value, 10);
  assert.equal(volts.reference.unit, "V");
  assert.equal(volts.measurement.value, 9);
  assert.equal(volts.measurement.unit, "V");
  assert.equal(volts.error.value, 1);
  assert.equal(volts.error.unit, "V");
  assert.match(volts.message, /1\.0 V error/i);

  assert.equal(rpm.unity, true);
  assert.equal(rpm.nonUnity, false);
  assert.equal(rpm.comparison.unit, "rpm");
  assert.equal(rpm.reference.comparisonValue, 1000);
  assert.equal(rpm.reference.value, 1000);
  assert.equal(rpm.reference.unit, "rpm");
  assert.equal(rpm.measurement.value, 900);
  assert.equal(rpm.measurement.unit, "rpm");
  assert.equal(rpm.error.value, 100);
  assert.equal(rpm.error.unit, "rpm");
  assert.match(rpm.message, /100 rpm error/i);
  assert.match(rpm.message, /rpm comparison/i);

  assert.equal(volts.physicalShortfall.rpm, 100);
  assert.equal(rpm.physicalShortfall.rpm, 100);
  assert.equal(volts.actual.rpm, 900);
  assert.equal(rpm.actual.rpm, 900);
});

test("an open loop removes the measurement and error but not the physical shortfall", () => {
  const open = model.analyze({ loop: "open" });

  assert.equal(open.loopClosed, false);
  assert.equal(open.loop, "open");
  assert.equal(open.measurement.connected, false);
  assert.equal(open.measurement.comparisonValue, null);
  assert.equal(open.error.present, false);
  assert.equal(open.error.value, null);
  assert.equal(open.error.volts, null);
  assert.equal(open.error.rpm, null);
  assert.equal(open.error.measurementValue, null);
  assert.equal(open.reference.rpm, 1000);
  assert.equal(open.actual.rpm, 900);
  assert.equal(open.physicalShortfall.rpm, 100);
  assert.equal(open.measurement.volts, 9);
  assert.equal(open.checks.measurementPathPresent, false);
  assert.equal(open.checks.errorFormed, false);
  assert.equal(open.checks.closedLoop, false);
  assert.match(open.warnings.join(" "), /feedback\/measurement path is open/i);
  assert.match(open.message, /no error is formed/i);
  assert.match(open.message, /open loop/i);
  assert.match(open.status, /controller sees no measurement/i);
  assert.equal(open.signals.control.value, null);
});

test("every fault has a defined entry, observability, and warning", () => {
  const expected = {
    loadDisturbance: { entry: "plant", observability: "indirect" },
    tachometerNoise: { entry: "measurement", observability: "direct" },
    tachometerBias: { entry: "measurement", observability: "direct" },
    actuatorBias: { entry: "actuator", observability: "indirect" },
  };

  model.FAULTS.forEach(function (fault) {
    const result = model.analyze({ fault });
    assert.equal(result.fault, fault);
    assert.equal(result.actual.rpm, 900);
    assert.equal(result.physicalShortfall.rpm, 100);
    assert.equal(result.checks.snapshotOnly, true);
    assert.equal(result.signals.control.value, null);

    if (fault === "none") {
      assert.equal(result.faultInfo.active, false);
      assert.equal(result.faultInfo.entry, "none");
      assert.equal(result.faultInfo.observability, "none");
      assert.equal(result.faultInfo.observable, false);
      assert.deepEqual(result.warnings, []);
      return;
    }

    assert.equal(result.faultInfo.active, true);
    assert.equal(result.faultInfo.entry, expected[fault].entry);
    assert.equal(result.faultEntry, expected[fault].entry);
    assert.equal(result.faultInfo.observability, expected[fault].observability);
    assert.equal(result.faultObservable, true);
    assert.equal(result.faultDistinguishable, false);
    assert.equal(result.checks.faultActive, true);
    assert.equal(result.checks.controllerCanObserveFault, true);
    assert.equal(result.checks.feedbackCanDistinguishFault, false);
    assert.ok(result.warnings.length >= 1);
    assert.match(result.message, /diagram is a snapshot.*the separate time view is illustrative/i);
  });
});

test("a load disturbance enters at the plant and is not measurable directly", () => {
  const result = model.analyze({ fault: "loadDisturbance" });

  assert.equal(result.measurement.volts, 9);
  assert.equal(result.measurement.rpm, 900);
  assert.equal(result.error.value, 1);
  assert.equal(result.error.volts, 1);
  assert.equal(result.faultInfo.magnitude, null);
  assert.equal(result.faultInfo.magnitudeLabel, "not specified");
  assert.equal(result.faultInfo.observability, "indirect");
  assert.match(result.warnings.join(" "), /enters at the plant and is not measured/i);
  assert.match(result.message, /load-torque disturbance enters at the plant/i);
  assert.match(result.message, /cannot measure the load torque/i);
  assert.match(result.status, /cannot distinguish the load torque/i);
});

test("tachometer noise is a fixed +0.2 V sample and converts back to 920 rpm", () => {
  const volts = model.analyze({ fault: "tachometerNoise" });
  const rpm = model.analyze({
    fault: "tachometerNoise",
    comparison: "rpm",
  });

  assert.equal(volts.measurement.volts, 9.2);
  assert.equal(volts.measurement.rpm, 920);
  assert.equal(volts.measurement.corrupted, true);
  assert.equal(volts.measurement.noiseVolts, 0.2);
  assert.equal(volts.error.value, 0.8);
  assert.equal(volts.error.volts, 0.8);
  assert.equal(volts.error.rpm, 80);
  assert.equal(volts.error.unit, "V");
  assert.equal(volts.actual.rpm, 900);
  assert.equal(volts.physicalShortfall.rpm, 100);
  assert.equal(volts.faultInfo.magnitude.volts, 0.2);
  assert.equal(volts.faultInfo.magnitude.illustrative, true);
  assert.match(volts.warnings.join(" "), /\+0\.2 V noise sample/i);
  assert.match(volts.warnings.join(" "), /cannot distinguish/i);
  assert.match(volts.message, /0\.8 V error/i);

  assert.equal(rpm.measurement.value, 920);
  assert.equal(rpm.measurement.unit, "rpm");
  assert.equal(rpm.error.value, 80);
  assert.equal(rpm.error.unit, "rpm");
  assert.equal(rpm.error.volts, 0.8);
  assert.match(rpm.message, /920 rpm/i);
  assert.match(rpm.message, /80 rpm error/i);
  assert.equal(rpm.actual.rpm, 900);
  assert.equal(rpm.physicalShortfall.rpm, 100);
});

test("tachometer bias is a fixed +0.5 V bias and converts back to 950 rpm", () => {
  const volts = model.analyze({ fault: "tachometerBias" });
  const rpm = model.analyze({ fault: "tachometerBias", comparison: "rpm" });

  assert.equal(volts.measurement.volts, 9.5);
  assert.equal(volts.measurement.rpm, 950);
  assert.equal(volts.measurement.corrupted, true);
  assert.equal(volts.measurement.biasVolts, 0.5);
  assert.equal(volts.error.value, 0.5);
  assert.equal(volts.error.volts, 0.5);
  assert.equal(volts.error.rpm, 50);
  assert.equal(volts.actual.rpm, 900);
  assert.equal(volts.faultInfo.magnitude.volts, 0.5);
  assert.equal(volts.faultInfo.magnitude.illustrative, true);
  assert.match(volts.warnings.join(" "), /\+0\.5 V bias/i);
  assert.match(volts.message, /0\.5 V error/i);

  assert.equal(rpm.measurement.value, 950);
  assert.equal(rpm.error.value, 50);
  assert.equal(rpm.error.volts, 0.5);
  assert.match(rpm.message, /950 rpm/i);
  assert.match(rpm.message, /50 rpm error/i);
  assert.equal(rpm.actual.rpm, 900);
  assert.equal(rpm.physicalShortfall.rpm, 100);
});

test("actuator bias enters downstream of the controller without a magnitude", () => {
  const result = model.analyze({ fault: "actuatorBias" });

  assert.equal(result.measurement.volts, 9);
  assert.equal(result.measurement.rpm, 900);
  assert.equal(result.error.value, 1);
  assert.equal(result.faultInfo.entry, "actuator");
  assert.equal(result.faultInfo.observability, "indirect");
  assert.equal(result.faultInfo.magnitude, null);
  assert.equal(result.faultInfo.magnitudeLabel, "not specified");
  assert.match(result.warnings.join(" "), /downstream of the controller/i);
  assert.match(result.message, /actuator bias enters at the drive actuator/i);
  assert.match(result.message, /cannot measure the bias/i);
  assert.equal(result.actual.rpm, 900);
  assert.equal(result.physicalShortfall.rpm, 100);
});

test("an open loop cannot observe any active fault", () => {
  model.FAULTS.forEach(function (fault) {
    if (fault === "none") {
      return;
    }
    const result = model.analyze({ loop: "open", fault });

    assert.equal(result.error.present, false);
    assert.equal(result.faultInfo.observability, "none");
    assert.equal(result.faultObservable, false);
    assert.equal(result.faultDistinguishable, false);
    assert.equal(result.faultInfo.observable, false);
    assert.match(
      result.warnings.join(" "),
      /feedback\/measurement path is open/i,
    );
    assert.match(result.message, /open loop/i);
    assert.match(result.message, /no error is formed/i);
  });
});

test("the physical snapshot is stable across every setting combination", () => {
  model.LOOPS.forEach(function (loop) {
    model.COMPARISONS.forEach(function (comparison) {
      model.FAULTS.forEach(function (fault) {
        const result = model.analyze({ loop, comparison, fault });

        assert.equal(result.reference.rpm, 1000);
        assert.equal(result.actual.rpm, 900);
        assert.equal(result.physicalShortfall.rpm, 100);
        assert.equal(result.checks.snapshotOnly, true);
        assert.equal(result.checks.dynamicSimulation, false);
        assert.equal(result.checks.controllerHasActed, false);
        assert.equal(result.checks.newSteadyStateClaimed, false);
        assert.equal(result.signals.control.value, null);
        assert.equal(result.signals.actuatorOutput.value, null);
        assert.equal(result.signals.plantOutput.value, 900);
        assert.equal(result.signals.plantOutput.unit, "rpm");
      });
    });
  });
});

test("invalid input falls back safely, including boolean values, without mutation", () => {
  const input = { loop: true, comparison: false, fault: 0 };
  const snapshot = JSON.stringify(input);

  assert.deepEqual(model.normalizeSettings(input), model.DEFAULTS);
  assert.equal(JSON.stringify(input), snapshot);
  assert.deepEqual(model.normalizeSettings(), model.DEFAULTS);
  assert.deepEqual(model.normalizeSettings(null), model.DEFAULTS);
  assert.deepEqual(model.normalizeSettings("closed"), model.DEFAULTS);
  assert.deepEqual(model.normalizeSettings({ loop: "open" }), {
    loop: "open",
    comparison: "volts",
    fault: "none",
  });
  assert.deepEqual(
    model.normalizeSettings({
      loop: "open",
      comparison: "rpm",
      fault: "tachometerNoise",
      extra: "ignored",
    }),
    { loop: "open", comparison: "rpm", fault: "tachometerNoise" },
  );

  const invalid = model.analyze({
    loop: "not-a-loop",
    comparison: "not-a-unit",
    fault: "not-a-fault",
  });
  assert.deepEqual(invalid.settings, model.DEFAULTS);
  assert.equal(invalid.fault, "none");
  assert.equal(JSON.stringify(input), snapshot);
});

test("the analysis is deterministic", () => {
  const settings = {
    loop: "open",
    comparison: "rpm",
    fault: "tachometerBias",
  };
  const first = model.analyze(settings);
  const second = model.analyze(settings);

  assert.deepEqual(first, second);
  assert.deepEqual(settings, {
    loop: "open",
    comparison: "rpm",
    fault: "tachometerBias",
  });
});

test("the required presets expose the intended Figure 3.1 comparisons", () => {
  assert.deepEqual(Object.keys(model.PRESETS), [
    "figure",
    "unity",
    "openLoop",
    "tachometerNoise",
    "tachometerBias",
    "actuatorBias",
    "loadDisturbance",
  ]);
  assert.deepEqual(
    Object.keys(model.PRESETS).map(function (key) {
      return model.PRESETS[key].label;
    }),
    [
      "Figure 3.1",
      "Unity comparison",
      "Open loop",
      "Tachometer noise",
      "Tachometer bias",
      "Actuator bias",
      "Load disturbance",
    ],
  );

  Object.values(model.PRESETS).forEach(function (preset) {
    assert.equal(typeof preset.description, "string");
    assert.ok(preset.description.length > 0);
    assert.deepEqual(Object.keys(preset.settings).sort(), [
      "comparison",
      "fault",
      "loop",
    ]);
    model.analyze(preset.settings);
  });

  assert.deepEqual(model.analyze(model.PRESETS.figure.settings).settings, {
    loop: "closed",
    comparison: "volts",
    fault: "none",
  });
  assert.deepEqual(model.analyze(model.PRESETS.unity.settings).settings, {
    loop: "closed",
    comparison: "rpm",
    fault: "none",
  });
  assert.deepEqual(model.analyze(model.PRESETS.openLoop.settings).settings, {
    loop: "open",
    comparison: "volts",
    fault: "none",
  });
  [
    "tachometerNoise",
    "tachometerBias",
    "actuatorBias",
    "loadDisturbance",
  ].forEach(function (key) {
    assert.deepEqual(model.analyze(model.PRESETS[key].settings).settings, {
      loop: "closed",
      comparison: "volts",
      fault: key,
    });
  });
});

test("the model offers no controller gain, controller rule, or tuning setting", () => {
  assert.deepEqual(Object.keys(model.DEFAULTS), [
    "loop",
    "comparison",
    "fault",
  ]);
  Object.values(model.PRESETS).forEach(function (preset) {
    assert.deepEqual(Object.keys(preset.settings).sort(), [
      "comparison",
      "fault",
      "loop",
    ]);
  });
});

test("the page is offline, stores nothing, and makes no AI or network call", () => {
  const page = read("../index.html");
  const app = read("../app.js");
  const source = read("../model.js");
  const timeSource = read("../time-model.js");

  assert.match(page, /<link rel="stylesheet" href="\.\.\/shared\/lab\.css">/);
  assert.match(page, /<script src="\.\.\/shared\/lab-ui\.js"><\/script>/);
  assert.match(page, /<script src="model\.js"><\/script>/);
  assert.match(page, /<script src="time-model\.js"><\/script>/);
  assert.match(page, /<script src="app\.js"><\/script>/);
  assert.ok(
    page.indexOf('src="model.js"') <
      page.indexOf('src="time-model.js"') &&
      page.indexOf('src="time-model.js"') <
        page.indexOf('src="app.js"'),
  );
  assert.match(page, /Runs offline/);
  assert.match(page, /No AI required/);
  assert.match(page, /Signal snapshot/);
  assert.match(page, /Illustrative time view/);
  assert.doesNotMatch(page, /https?:\/\//);
  assert.doesNotMatch(page, /<script[^>]+src=["']https?:/i);
  assert.doesNotMatch(page, /<link[^>]+href=["']https?:/i);
  assert.doesNotMatch(page, /@import|url\(\s*["']?https?:/i);
  assert.doesNotMatch(page, /openai|anthropic|generativeai|huggingface/i);

  [page, app, source, timeSource].forEach(function (text) {
    assert.doesNotMatch(
      text,
      /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/,
    );
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB/);
  });
});

test("the page distinguishes the signal snapshot from the illustrative time view", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /The upper diagram is a signal snapshot/i);
  assert.match(page, /separate time view below/i);
  assert.match(page, /inject.*at t = 2\.0 s/i);
  assert.match(page, /fixed,\s+clearly labelled illustrative controller and motor/i);
  assert.match(page, /not a\s+controller design/i);
  assert.match(page, /id="time-diagram"[^>]*role="img"/);
  assert.match(page, /id="time-diagram"[^>]*aria-labelledby="time-title time-desc"/);
  assert.match(page, /id="time-caption"/);
  assert.match(app, /<title id="time-title">/);
  assert.match(app, /<desc id="time-desc">/);
  assert.match(app, /renderTimeDiagram\(timeResult\)/);
  assert.match(page, /1\.0 V/);
  assert.match(page, /100 rpm/);
  assert.match(page, /0\.010 V\/rpm/);
  assert.match(page, /\+0\.2 V noise sample/i);
  assert.match(page, /\+0\.5 V bias/i);
});

test("every control, preset, and reset is visibly labelled and present", () => {
  const page = read("../index.html");

  ["closed", "open"].forEach(function (value) {
    assert.match(page, new RegExp(`name="loop" value="${value}"`));
  });
  ["volts", "rpm"].forEach(function (value) {
    assert.match(page, new RegExp(`name="comparison" value="${value}"`));
  });
  assert.match(page, /id="loop-label"/);
  assert.match(page, /id="comparison-label"/);
  assert.match(
    page,
    /role="radiogroup"\s+aria-labelledby="loop-label"/,
  );
  assert.match(
    page,
    /role="radiogroup"\s+aria-labelledby="comparison-label"/,
  );
  assert.match(
    page,
    /<label class="field-label" for="fault">Fault shown<\/label>/,
  );
  assert.match(page, /<select id="fault"/);

  model.FAULTS.forEach(function (fault) {
    assert.match(page, new RegExp(`<option value="${fault}"`));
  });
  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });
  assert.match(page, /id="reset"/);
  assert.match(page, /Reset to Figure 3\.1/);
});

test("the readouts, units, and status checks are present", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  [
    "readout-reference-speed",
    "readout-reference-voltage",
    "readout-plant-output",
    "readout-tachometer",
    "readout-measurement",
    "readout-error",
    "readout-control",
    "readout-actuator",
    "readout-disturbance",
    "readout-noise",
    "readout-bias",
    "readout-shortfall",
  ].forEach(function (id) {
    assert.match(page, new RegExp(`id="${id}"`));
  });
  [
    "readout-measurement-unit",
    "readout-error-unit",
    "readout-reference-speed-unit",
    "readout-reference-voltage-unit",
    "readout-plant-output-unit",
    "readout-tachometer-unit",
    "readout-control-unit",
    "readout-actuator-unit",
    "readout-shortfall-unit",
  ].forEach(function (id) {
    assert.match(page, new RegExp(`id="${id}"`));
  });

  assert.match(page, />Signal<\/th>/);
  assert.match(page, />Value<\/th>/);
  assert.match(page, />Unit<\/th>/);
  assert.match(page, /Reference speed/);
  assert.match(page, /Plant output \(actual speed\)/);
  assert.match(page, /Measurement \(at summing junction\)/);
  assert.match(page, /Error \(reference − measurement\)/);
  assert.match(page, /Control \(controller output\)/);
  assert.match(page, /Actuator output/);
  assert.match(page, /Load disturbance/);
  assert.match(page, /Tachometer noise \(sample\)/);
  assert.match(page, /Tachometer bias/);
  assert.match(page, /Physical shortfall \(actual\)/);

  assert.match(page, /id="loop-status"/);
  assert.match(page, /id="message"/);
  assert.match(page, /id="check-loop"/);
  assert.match(page, /id="check-comparison"/);
  assert.match(page, /id="check-error"/);
  assert.match(page, /id="check-fault-entry"/);
  assert.match(page, /id="check-observability"/);
  assert.match(page, /id="check-distinguish"/);
  assert.match(page, /id="status-detail"/);
  assert.match(page, /id="warnings"/);
  assert.match(app, /result\.status/);
  assert.match(app, /result\.warnings/);
  assert.match(app, /result\.faultInfo/);
  assert.match(app, /result\.physicalShortfall/);
  assert.match(app, /result\.measurement/);
  assert.match(app, /result\.error/);
});

test("the live image has a pin control, accessible title/description, and caption", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="pin-image"[^>]*aria-pressed="false"/);
  assert.match(page, /class="panel pin-target"/);
  assert.match(page, /class="panel controls-panel"/);
  assert.ok(
    page.indexOf('class="panel pin-target"') <
      page.indexOf('class="panel controls-panel"'),
  );
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(page, /id="diagram-caption"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-image"\)/);
  assert.match(app, /Load-torque disturbance|load-torque disturbance/);
  assert.match(app, /tachometer noise/);
  assert.match(app, /tachometer bias/);
  assert.match(app, /actuator bias/);
  assert.match(app, /actuator output/);
  assert.match(app, /plant output/);
  assert.match(app, /control/);
});

test("the live region is polite, and the page has a no-script fallback", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(page, /<noscript>/);
  assert.match(app, /ui\.announce\(liveSummary, result\.message \+ " " \+ timeResult\.message\)/);
  assert.match(page, /id="diagram-caption"/);
});

test("the required presets and reset are present", () => {
  const page = read("../index.html");

  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });
  assert.match(page, /data-preset="figure"/);
  assert.match(page, /id="reset"/);
});

test("the page uses the shared sticky-image layout and has no duplicate ids", () => {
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
