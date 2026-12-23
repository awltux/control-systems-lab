"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

function read(file) {
  return fs.readFileSync(path.resolve(__dirname, file), "utf8");
}

function evidenceKeys(result) {
  return result.missingEvidence.map(function (item) {
    return item.key;
  });
}

function kebabCase(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();
}

test("the model identifies Figure 2.1 and its version", () => {
  assert.equal(model.MODEL_ID, "fig-2.1");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "The design cycle and its evidence");
});

test("the five stages are ordered, with four Frame items and three for the others", () => {
  assert.deepEqual(
    model.STAGES.map(function (stage) {
      return stage.label;
    }),
    ["Frame", "Model", "Design", "Test", "Learn"],
  );
  assert.deepEqual(model.STAGE_KEYS, [
    "overview",
    "frame",
    "model",
    "design",
    "test",
    "learn",
  ]);

  model.STAGES.forEach(function (stage) {
    assert.equal(stage.evidence.length, stage.key === "frame" ? 4 : 3);
    assert.equal(
      stage.evidence.length,
      model.EVIDENCE_KEYS[stage.key].length,
    );
  });
});

test("the finalized Figure 2.1 evidence items and labels are present", () => {
  const byKey = Object.fromEntries(
    model.STAGES.map(function (stage) {
      return [
        stage.key,
        Object.fromEntries(
          stage.evidence.map(function (item) {
            return [item.key, item.label];
          }),
        ),
      ];
    }),
  );

  assert.deepEqual(Object.keys(byKey.frame), [
    "goal",
    "success",
    "constraints",
    "assumptions",
  ]);
  assert.deepEqual(Object.keys(byKey.design), [
    "architectures",
    "tradeoffs",
    "rationale",
  ]);
  assert.deepEqual(Object.keys(byKey.test), [
    "protocol",
    "records",
    "acceptance",
  ]);
  assert.deepEqual(Object.keys(byKey.learn), [
    "comparison",
    "decision",
    "nextTest",
  ]);
  assert.equal(byKey.design.rationale, "Decision rationale");
  assert.equal(byKey.test.acceptance, "Acceptance rule");
  assert.equal(byKey.learn.nextTest, "Next test");
});

test("the Figure 2.1 preset is the default: Overview with only the Learn decision open", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(result.settings.stage, "overview");
  assert.equal(result.selectedStage, null);
  assert.equal(result.readyStageCount, 4);
  assert.equal(result.completeReviewPacket, false);
  assert.deepEqual(result.missingAllEvidence.map(function (item) {
    return item.stage + "." + item.key;
  }), ["learn.decision"]);
  assert.deepEqual(result.missingEvidence, result.missingAllEvidence);
  assert.match(result.message, /complete review packet does not exist/i);
  assert.equal(model.PRESETS.figure.settings, model.DEFAULTS);
});

test("the required presets are present with labels and complete settings", () => {
  assert.deepEqual(
    Object.keys(model.PRESETS),
    ["figure", "frameGap", "modelUnvalidated", "failedTest", "reviewReady"],
  );
  assert.deepEqual(
    Object.values(model.PRESETS).map(function (preset) {
      return preset.label;
    }),
    ["Figure 2.1", "Frame gap", "Model unvalidated", "Failed test", "Review ready"],
  );

  Object.values(model.PRESETS).forEach(function (preset) {
    assert.equal(typeof preset.description, "string");
    assert.ok(preset.description.length > 0);
    assert.equal(model.STAGE_KEYS.includes(preset.settings.stage), true);
    model.STAGES.forEach(function (stage) {
      stage.evidence.forEach(function (item) {
        assert.equal(
          typeof preset.settings.evidence[stage.key][item.key],
          "boolean",
        );
      });
    });
  });
});

test("the Frame gap preset isolates a missing constraint in the Frame", () => {
  const result = model.analyze(model.PRESETS.frameGap.settings);

  assert.equal(result.settings.stage, "frame");
  assert.equal(result.selectedStage.key, "frame");
  assert.equal(result.selectedStage.ready, false);
  assert.equal(result.selectedStage.present, 3);
  assert.equal(result.completeReviewPacket, false);
  assert.deepEqual(evidenceKeys(result), ["constraints"]);
  assert.match(result.message, /Frame is not ready/i);
  assert.match(result.message, /constraints/i);
  assert.equal(result.readyStageCount, 4);
});

test("the Model unvalidated preset isolates a missing validation", () => {
  const result = model.analyze(model.PRESETS.modelUnvalidated.settings);

  assert.equal(result.selectedStage.key, "model");
  assert.equal(result.selectedStage.ready, false);
  assert.deepEqual(evidenceKeys(result), ["validation"]);
  assert.equal(result.completeReviewPacket, false);
  assert.match(result.message, /Model is not ready/i);
  assert.match(result.message, /validation/i);
});

test("the Failed test preset leaves Test and Learn evidence missing and points back", () => {
  const result = model.analyze(model.PRESETS.failedTest.settings);

  assert.equal(result.selectedStage.key, "test");
  assert.equal(result.selectedStage.ready, false);
  assert.deepEqual(evidenceKeys(result), ["records"]);
  assert.deepEqual(
    result.missingAllEvidence.map(function (item) {
      return item.stage + "." + item.key;
    }),
    ["test.records", "learn.comparison", "learn.decision"],
  );
  assert.equal(result.readyStageCount, 3);
  assert.equal(result.completeReviewPacket, false);
  assert.match(result.message, /Test is not ready/i);
  assert.match(result.message, /return to this stage/i);
});

test("the Review ready preset creates a complete review packet", () => {
  const result = model.analyze(model.PRESETS.reviewReady.settings);

  assert.equal(result.settings.stage, "overview");
  assert.equal(result.completeReviewPacket, true);
  assert.equal(result.readyStageCount, 5);
  assert.deepEqual(result.missingAllEvidence, []);
  assert.deepEqual(result.missingEvidence, []);
  assert.match(result.message, /A complete review packet exists/i);
});

test("Overview summarizes every stage and every missing item", () => {
  const result = model.analyze({
    stage: "overview",
    evidence: {
      ...model.PRESETS.reviewReady.settings.evidence,
      frame: { goal: false, success: true, constraints: true, assumptions: true },
      test: { protocol: true, records: false },
    },
  });

  assert.equal(result.selectedStage, null);
  assert.equal(result.stages.length, 5);
  assert.equal(result.readyStageCount, 3);
  assert.equal(result.completeReviewPacket, false);
  assert.deepEqual(
    result.stages.map(function (stage) {
      return [stage.key, stage.ready, stage.present, stage.total];
    }),
    [
      ["frame", false, 3, 4],
      ["model", true, 3, 3],
      ["design", true, 3, 3],
      ["test", false, 2, 3],
      ["learn", true, 3, 3],
    ],
  );
  assert.deepEqual(
    result.missingAllEvidence.map(function (item) {
      return item.stage + "." + item.key;
    }),
    ["frame.goal", "test.records"],
  );
  assert.deepEqual(result.missingEvidence, result.missingAllEvidence);
  assert.match(result.message, /3 of 5 stages/i);
});

test("a ready selected stage still reports an incomplete packet elsewhere", () => {
  const result = model.analyze({
    ...model.DEFAULTS,
    stage: "frame",
  });

  assert.equal(result.selectedStage.key, "frame");
  assert.equal(result.selectedStage.ready, true);
  assert.deepEqual(result.missingEvidence, []);
  assert.equal(result.completeReviewPacket, false);
  assert.match(result.message, /Frame has all its evidence/i);
  assert.match(result.message, /does not exist yet/i);
});

test("invalid input falls back safely without mutating defaults", () => {
  const input = {
    stage: "not-a-stage",
    evidence: {
      frame: { goal: "not-a-boolean", success: false },
      model: { validation: "true", unexpected: false },
      test: { records: "false" },
    },
  };
  const snapshot = JSON.stringify(input);
  const settings = model.normalizeSettings(input);

  assert.equal(settings.stage, "overview");
  assert.equal(settings.evidence.frame.goal, true);
  assert.equal(settings.evidence.frame.success, false);
  assert.equal(settings.evidence.model.validation, true);
  assert.equal(settings.evidence.test.records, false);
  assert.equal(settings.evidence.learn.decision, false);
  assert.equal(Object.prototype.hasOwnProperty.call(
    settings.evidence.model,
    "unexpected",
  ), false);
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(model.normalizeSettings().stage, "overview");
  assert.equal(model.normalizeSettings().evidence.frame.goal, true);
});

test("the model holds no controller or gain state", () => {
  assert.deepEqual(Object.keys(model.DEFAULTS), ["stage", "evidence"]);
  assert.doesNotMatch(JSON.stringify(model.DEFAULTS), /controller|gain/i);
  assert.equal(
    model.PRESETS.reviewReady.settings.evidence.controller,
    undefined,
  );
});

test("the page is offline, stores nothing, and makes no AI or network call", () => {
  const page = read("../index.html");
  const app = read("../app.js");
  const modelSource = read("../model.js");

  assert.match(page, /Runs offline/);
  assert.match(page, /No AI required/);
  assert.match(page, /Process checklist/);
  assert.match(page, /not a greenhouse simulation/i);
  assert.match(page, /does not choose a controller or a gain/i);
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

  assert.match(page, /id="stage-label"[^>]*>Stage to review</);
  assert.match(page, /role="radiogroup"\s+aria-labelledby="stage-label"/);
  ["overview", "frame", "model", "design", "test", "learn"].forEach(function (value) {
    assert.match(
      page,
      new RegExp(`name="stage" value="${value}"`),
    );
  });

  model.STAGES.forEach(function (stage) {
    stage.evidence.forEach(function (item) {
      const id = "ev-" + stage.key + "-" + kebabCase(item.key);
      assert.match(page, new RegExp(`<label class="check-row" for="${id}">`));
      assert.match(
        page,
        new RegExp(
          `<input id="${id}" type="checkbox" data-stage="${stage.key}" data-evidence="${item.key}"`,
        ),
      );
    });
  });

  ["Decision rationale", "Acceptance rule", "Next test"].forEach(function (label) {
    assert.match(page, new RegExp(label));
  });

  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });

  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(page, /id="reset"/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-image"\)/);
  assert.match(app, /failed test returns to Design or Model/);
  assert.match(app, /learning can reopen the Frame/);

  const ids = Array.from(page.matchAll(/\bid="([^"]+)"/g)).map(function (match) {
    return match[1];
  });
  assert.equal(new Set(ids).size, ids.length);
});

test("the SVG source shows return paths rather than a rigid waterfall", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /not a\s+rigid waterfall/i);
  assert.match(page, /return path/i);
  assert.match(app, /stroke-dasharray="7 5"/);
  assert.match(app, /marker-end="url\(#arrowReturn\)"/);
  assert.match(app, /return paths show/i);
});
