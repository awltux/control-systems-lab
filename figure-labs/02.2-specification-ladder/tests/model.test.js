"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

function read(file) {
  return fs.readFileSync(path.resolve(__dirname, file), "utf8");
}

function keys(items) {
  return items.map(function (item) {
    return item.key;
  });
}

test("the model identifies Figure 2.2 and its version", () => {
  assert.equal(model.MODEL_ID, "fig-2.2");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "From need to testable requirement");
});

test("the ladder rungs, test conditions, and constraints are defined in order", () => {
  assert.deepEqual(
    model.RUNGS.map(function (rung) {
      return rung.key;
    }),
    ["need", "requirement", "test", "solution"],
  );
  assert.deepEqual(keys(model.TEST_CONDITIONS), [
    "normal",
    "disturbance",
    "coldStart",
    "sensorFault",
  ]);
  assert.deepEqual(keys(model.CONSTRAINTS), [
    "budget",
    "safety",
    "maintenance",
  ]);
  assert.deepEqual(model.REQUIREMENT_QUALITIES, ["vague", "measurable"]);
  assert.deepEqual(model.EVIDENCE_TYPES, ["qualitative", "quantitative"]);
  assert.deepEqual(model.SOLUTION_TIMINGS, ["not-chosen", "proposed"]);
});

test("the Figure 2.2 preset matches the static example and leaves the solution unchosen", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(model.PRESETS.figure.settings, model.DEFAULTS);
  assert.equal(result.checks.requirementMeasurable, true);
  assert.equal(result.checks.evidenceTestable, true);
  assert.equal(result.checks.coverageComplete, true);
  assert.equal(result.checks.constraintsComplete, true);
  assert.equal(result.checks.prerequisitesComplete, true);
  assert.equal(result.checks.solutionProposed, false);
  assert.equal(result.checks.prematureSolution, false);
  assert.equal(result.reviewReady, true);
  assert.deepEqual(result.settings.testCoverage, {
    normal: true,
    disturbance: true,
    coldStart: true,
    sensorFault: true,
  });
  assert.deepEqual(result.settings.constraints, {
    budget: true,
    safety: true,
    maintenance: true,
  });
  assert.deepEqual(result.testCoverageGaps, []);
  assert.deepEqual(result.missingConstraints, []);
  assert.deepEqual(result.missingItems, []);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(
    result.rungs.map(function (rung) {
      return rung.key + ":" + rung.state;
    }),
    [
      "need:stated",
      "requirement:ready",
      "test:ready",
      "solution:not-chosen",
    ],
  );
  assert.match(result.message, /The ladder is review-ready/i);
  assert.match(result.message, /No solution has been chosen/i);
  assert.match(result.message, /none is required for the brief/i);
});

test("the required presets are present with labels and complete settings", () => {
  assert.deepEqual(Object.keys(model.PRESETS), [
    "figure",
    "vagueNeed",
    "controllerFirst",
    "reviewReady",
  ]);
  assert.deepEqual(
    Object.values(model.PRESETS).map(function (preset) {
      return preset.label;
    }),
    ["Figure 2.2", "Vague need", "Controller first", "Review-ready brief"],
  );

  Object.values(model.PRESETS).forEach(function (preset) {
    assert.equal(typeof preset.description, "string");
    assert.ok(preset.description.length > 0);
    assert.equal(
      model.REQUIREMENT_QUALITIES.includes(preset.settings.requirementQuality),
      true,
    );
    assert.equal(
      model.EVIDENCE_TYPES.includes(preset.settings.acceptanceEvidence),
      true,
    );
    assert.equal(
      model.SOLUTION_TIMINGS.includes(preset.settings.solutionTiming),
      true,
    );
    model.TEST_CONDITIONS.forEach(function (condition) {
      assert.equal(
        typeof preset.settings.testCoverage[condition.key],
        "boolean",
      );
    });
    model.CONSTRAINTS.forEach(function (constraint) {
      assert.equal(
        typeof preset.settings.constraints[constraint.key],
        "boolean",
      );
    });
  });

  assert.match(
    model.PRESETS.controllerFirst.description,
    /premature/i,
  );
  assert.match(model.PRESETS.controllerFirst.description, /not a required step/i);
  assert.match(
    model.PRESETS.figure.description,
    /all four test conditions/i,
  );
  assert.match(model.PRESETS.figure.description, /no solution chosen/i);
  assert.match(
    model.PRESETS.reviewReady.description,
    /proposed candidate solution/i,
  );
  assert.match(
    model.PRESETS.reviewReady.description,
    /not a required controller or gain/i,
  );
});

test("the Vague need preset fails requirement, evidence, coverage, and constraint checks", () => {
  const result = model.analyze(model.PRESETS.vagueNeed.settings);

  assert.equal(result.checks.requirementMeasurable, false);
  assert.equal(result.checks.evidenceTestable, false);
  assert.equal(result.checks.coverageComplete, false);
  assert.equal(result.checks.constraintsComplete, false);
  assert.equal(result.checks.prerequisitesComplete, false);
  assert.equal(result.checks.solutionProposed, false);
  assert.equal(result.checks.prematureSolution, false);
  assert.equal(result.reviewReady, false);
  assert.deepEqual(keys(result.testCoverageGaps), [
    "disturbance",
    "coldStart",
    "sensorFault",
  ]);
  assert.deepEqual(keys(result.missingConstraints), [
    "safety",
    "maintenance",
  ]);
  assert.deepEqual(result.missingItems, [
    "A measurable requirement (a quantity, target, and condition)",
    "Quantitative acceptance evidence",
    "Test condition: Disturbance or door opening",
    "Test condition: Cold start",
    "Test condition: Sensor fault",
    "Constraint: Safety",
    "Constraint: Maintenance",
  ]);
  assert.equal(result.warnings.length, result.missingItems.length);
  assert.match(result.message, /No solution is chosen; that is not a gap/i);
});

test("the Controller first preset flags a premature solution while the ladder is incomplete", () => {
  const result = model.analyze(model.PRESETS.controllerFirst.settings);

  assert.equal(result.checks.solutionProposed, true);
  assert.equal(result.checks.prematureSolution, true);
  assert.equal(result.checks.prerequisitesComplete, false);
  assert.equal(result.reviewReady, false);
  assert.equal(result.warnings[result.warnings.length - 1],
    "A proposed solution is premature because the ladder is not ready.");
  assert.match(result.message, /A proposed solution is premature/i);
  assert.equal(
    result.rungs.find(function (rung) {
      return rung.key === "solution";
    }).state,
    "premature",
  );
});

test("the Review-ready brief preset is complete with a proposed candidate solution", () => {
  const result = model.analyze(model.PRESETS.reviewReady.settings);

  assert.equal(result.settings.solutionTiming, "proposed");
  assert.equal(result.checks.requirementMeasurable, true);
  assert.equal(result.checks.evidenceTestable, true);
  assert.equal(result.checks.coverageComplete, true);
  assert.equal(result.checks.constraintsComplete, true);
  assert.equal(result.checks.prerequisitesComplete, true);
  assert.equal(result.checks.solutionProposed, true);
  assert.equal(result.checks.prematureSolution, false);
  assert.equal(result.reviewReady, true);
  assert.deepEqual(result.missingItems, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(
    result.rungs.find(function (rung) {
      return rung.key === "solution";
    }).state,
    "proposed",
  );
  assert.match(result.message, /The ladder is review-ready/i);
  assert.match(result.message, /candidate, not a selection/i);
  assert.match(result.message, /can now be compared/i);
});

test("the two review-ready presets differ only in solution timing", () => {
  const figure = model.analyze(model.PRESETS.figure.settings);
  const reviewReady = model.analyze(model.PRESETS.reviewReady.settings);
  const figureSettings = { ...figure.settings };
  const readySettings = { ...reviewReady.settings };

  assert.equal(figure.reviewReady, true);
  assert.equal(reviewReady.reviewReady, true);
  assert.equal(figure.checks.solutionProposed, false);
  assert.equal(reviewReady.checks.solutionProposed, true);
  assert.equal(figure.checks.prematureSolution, false);
  assert.equal(reviewReady.checks.prematureSolution, false);
  assert.deepEqual(
    { ...figureSettings, solutionTiming: "same" },
    { ...readySettings, solutionTiming: "same" },
  );
  assert.match(figure.message, /No solution has been chosen/i);
  assert.match(reviewReady.message, /candidate, not a selection/i);
});

test("a solution not being chosen never counts as a gap", () => {
  const result = model.analyze(model.PRESETS.figure.settings);

  assert.equal(result.settings.solutionTiming, "not-chosen");
  assert.equal(result.checks.solutionProposed, false);
  assert.equal(result.reviewReady, true);
  assert.deepEqual(result.missingItems, []);
  assert.deepEqual(result.warnings, []);
});

test("a proposed solution at the very start is premature", () => {
  const result = model.analyze({
    requirementQuality: "vague",
    acceptanceEvidence: "qualitative",
    testCoverage: {
      normal: false,
      disturbance: false,
      coldStart: false,
      sensorFault: false,
    },
    constraints: {
      budget: false,
      safety: false,
      maintenance: false,
    },
    solutionTiming: "proposed",
  });

  assert.equal(result.checks.solutionProposed, true);
  assert.equal(result.checks.prematureSolution, true);
  assert.equal(result.reviewReady, false);
  assert.match(result.message, /premature/i);
});

test("invalid input falls back safely and the evaluation is deterministic", () => {
  const input = {
    requirementQuality: "not-a-quality",
    acceptanceEvidence: "not-evidence",
    testCoverage: {
      normal: false,
      disturbance: "false",
      coldStart: "not-a-boolean",
      sensorFault: true,
    },
    constraints: {
      budget: false,
      safety: "true",
      maintenance: "not-a-boolean",
    },
    solutionTiming: "not-a-timing",
  };
  const snapshot = JSON.stringify(input);
  const settings = model.normalizeSettings(input);

  assert.deepEqual(settings, {
    requirementQuality: "measurable",
    acceptanceEvidence: "quantitative",
    testCoverage: {
      normal: false,
      disturbance: false,
      coldStart: true,
      sensorFault: true,
    },
    constraints: {
      budget: false,
      safety: true,
      maintenance: true,
    },
    solutionTiming: "not-chosen",
  });
  assert.equal(JSON.stringify(input), snapshot);
  assert.deepEqual(model.normalizeSettings(), model.DEFAULTS);

  const first = model.analyze(model.PRESETS.figure.settings);
  const second = model.analyze(model.PRESETS.figure.settings);
  assert.deepEqual(first, second);
});

test("the model holds no controller or gain requirement", () => {
  assert.deepEqual(Object.keys(model.DEFAULTS), [
    "requirementQuality",
    "acceptanceEvidence",
    "testCoverage",
    "constraints",
    "solutionTiming",
  ]);
  assert.doesNotMatch(JSON.stringify(model.DEFAULTS), /controller|gain/i);
  assert.doesNotMatch(
    model.analyze(model.PRESETS.reviewReady.settings).message,
    /controller|gain/i,
  );
});

test("the page is offline, stores nothing, and makes no AI or network call", () => {
  const page = read("../index.html");
  const app = read("../app.js");
  const modelSource = read("../model.js");

  assert.match(page, /Runs offline/);
  assert.match(page, /No AI required/);
  assert.match(page, /Process checklist/);
  assert.match(page, /not a\s+greenhouse simulation/i);
  assert.match(page, /does\s+not require choosing a controller or a gain/i);
  assert.doesNotMatch(page, /https?:\/\/(?!www\.w3\.org)/);
  assert.doesNotMatch(page, /<script[^>]+src=["']https?:/i);
  assert.doesNotMatch(page, /<link[^>]+href=["']https?:/i);
  assert.doesNotMatch(page, /@import|url\(\s*["']?https?:/i);
  assert.doesNotMatch(page, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource/);
  assert.doesNotMatch(app, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource/);
  assert.doesNotMatch(modelSource, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource/);
  assert.doesNotMatch(page, /localStorage|sessionStorage|indexedDB/);
  assert.doesNotMatch(app, /localStorage|sessionStorage|indexedDB/);
  assert.doesNotMatch(modelSource, /localStorage|sessionStorage|indexedDB/);
  assert.match(page, /<script src="\.\.\/shared\/lab-ui\.js"><\/script>/);
  assert.match(page, /<script src="model\.js"><\/script>/);
  assert.match(page, /<script src="app\.js"><\/script>/);
});

test("the live image is pinnable and appears before the controls in DOM order", () => {
  const page = read("../index.html");
  const css = read("../../shared/lab.css");

  assert.match(page, /id="pin-image"[^>]*aria-pressed="false"/);
  assert.match(page, /class="panel pin-target"/);
  assert.match(page, /class="panel controls-panel"/);
  assert.ok(
    page.indexOf('class="panel pin-target"') <
      page.indexOf('class="panel controls-panel"'),
  );
  assert.match(css, /\.is-pinned\s+\.pin-target\s*\{[^}]*position:\s*sticky/s);
  assert.match(
    css,
    /@media \(max-width: 920px\) \{[\s\S]*?\.experiment-layout\s*\{[^}]*flex-direction:\s*column/s,
  );
});

test("every control is labelled and results have a text summary and polite live region", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  [
    ["requirement-quality", ["vague", "measurable"]],
    ["acceptance-evidence", ["qualitative", "quantitative"]],
    ["solution-timing", ["not-chosen", "proposed"]],
  ].forEach(function (entry) {
    const name = entry[0];
    assert.match(page, new RegExp(`id="${name}-label"`));
    assert.match(
      page,
      new RegExp(
        `role="radiogroup"\\s+aria-labelledby="${name}-label"`,
      ),
    );
    entry[1].forEach(function (value) {
      assert.match(
        page,
        new RegExp(`name="${name}" value="${value}"`),
      );
    });
  });

  const checkboxIds = {
    normal: "test-normal",
    disturbance: "test-disturbance",
    coldStart: "test-cold-start",
    sensorFault: "test-sensor-fault",
  };
  model.TEST_CONDITIONS.forEach(function (condition) {
    const id = checkboxIds[condition.key];
    assert.match(
      page,
      new RegExp(
        `<input id="${id}" type="checkbox" data-test-condition="${condition.key}"`,
      ),
    );
    assert.match(page, new RegExp(`<label class="check-row" for="${id}">`));
  });

  const constraintIds = {
    budget: "constraint-budget",
    safety: "constraint-safety",
    maintenance: "constraint-maintenance",
  };
  model.CONSTRAINTS.forEach(function (constraint) {
    const id = constraintIds[constraint.key];
    assert.match(
      page,
      new RegExp(
        `<input id="${id}" type="checkbox" data-constraint="${constraint.key}"`,
      ),
    );
    assert.match(page, new RegExp(`<label class="check-row" for="${id}">`));
  });

  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });

  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(page, /id="reset"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-image"\)/);

  const ids = Array.from(page.matchAll(/\bid="([^"]+)"/g)).map(function (match) {
    return match[1];
  });
  assert.equal(new Set(ids).size, ids.length);
});

test("the live ladder shows rungs, warnings, and an explicit unchosen solution", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /Figure 2\.2 preset matches the static/i);
  assert.match(page, /all four test conditions and all three constraints/i);
  assert.match(page, /proposed candidate solution/i);
  assert.match(page, /not a required controller or gain/i);
  assert.match(
    page,
    /constraints\s+and\s+assumptions\s+apply\s+at\s+every\s+rung/i,
  );
  assert.match(app, /The requirement ladder/);
  assert.match(app, /Build the ladder upward/);
  assert.match(app, /Warnings and solution timing/);
  assert.match(app, /Not chosen/);
  assert.match(app, /premature/);
  assert.match(app, /No controller or gain is selected by this checklist/);
  assert.match(app, /Constraints and assumptions apply at every rung/);
  assert.match(app, /result\.testCoverageGaps/);
  assert.match(app, /result\.missingConstraints/);
  assert.match(app, /result\.rungs/);
});
