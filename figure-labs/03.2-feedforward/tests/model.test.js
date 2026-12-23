"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const model = require("../model.js");

function read(file) {
  return fs.readFileSync(path.resolve(__dirname, file), "utf8");
}

test("the model identifies Figure 3.2 and exports the required API", () => {
  assert.equal(model.MODEL_ID, "fig-3.2");
  assert.equal(model.VERSION, "0.1.0");
  assert.equal(model.TITLE, "Feedback and feedforward");
  assert.deepEqual(model.FEEDFORWARD_SIGNS, ["correct", "reversed"]);
  assert.equal(typeof model.normalizeSettings, "function");
  assert.equal(typeof model.analyze, "function");
  assert.equal(Object.isFrozen(model.DEFAULTS), true);
  assert.equal(Object.isFrozen(model.PRESETS), true);
  assert.ok(Array.isArray(model.COMPONENTS));
  [
    "Reference temperature",
    "Comparator",
    "Controller",
    "Actuator/heater",
    "Plant/greenhouse",
    "Output temperature",
    "Temperature sensor",
    "Measurement",
    "Door opening (load disturbance)",
    "Door-state sensor",
    "Feedforward block",
  ].forEach(function (component) {
    assert.ok(model.COMPONENTS.includes(component));
  });
});

test("the defaults and Figure 3.2 preset match the static example", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.deepEqual(result.settings, {
    feedback: true,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "correct",
  });
  assert.equal(model.PRESETS.figure.settings, model.DEFAULTS);
  assert.equal(result.feedbackActive, true);
  assert.equal(result.feedforwardConfigured, true);
  assert.equal(result.feedforwardActive, true);
  assert.equal(result.feedforwardBlocked, false);
  assert.equal(result.feedforwardSignCorrect, true);
  assert.equal(result.feedforwardSignReversed, false);
  assert.deepEqual(result.activePaths, ["feedback", "feedforward"]);
  assert.equal(result.doorMeasured, true);
  assert.equal(result.doorDisturbanceKnown, true);
  assert.equal(result.doorDisturbanceCovered, true);
  assert.equal(result.disturbanceCovered, true);
  assert.equal(result.doorDisturbanceWorsened, false);
  assert.equal(result.doorDisturbance.covered, true);
  assert.equal(result.doorDisturbance.known, true);
  assert.equal(result.doorDisturbance.leftToFeedback, false);
  assert.equal(result.paths.feedback.active, true);
  assert.equal(result.paths.feedforward.active, true);
  assert.equal(result.paths.feedforward.effective, true);
  assert.equal(
    result.paths.feedforward.action,
    "opposes the door opening",
  );
  assert.deepEqual(result.warnings, []);
  assert.match(result.whatRemainsForFeedback, /door disturbance is handled by feedforward/i);
  assert.match(result.whatRemainsForFeedback, /Feedback remains for other disturbances/i);
  assert.match(result.message, /Both paths are active/i);
  assert.match(result.message, /not a time response/i);
  assert.match(result.message, /no controller gain is modeled/i);
});

test("the topology model makes no dynamic or controller claim", () => {
  const result = model.analyze(model.DEFAULTS);

  assert.equal(result.checks.topologyOnly, true);
  assert.equal(result.checks.dynamicSimulation, false);
  assert.equal(result.checks.timeResponseModeled, false);
  assert.equal(result.checks.controllerGainsModeled, false);
  assert.equal(result.checks.controllerHasActed, false);
  assert.equal(result.checks.newSteadyStateClaimed, false);
  assert.match(result.status, /not a dynamic simulation/i);
  assert.match(result.status, /no time response and no controller gain/i);
  assert.match(result.message, /flow diagram is a check, not a time response/i);
});

test("the required presets are present with labels and complete settings", () => {
  assert.deepEqual(Object.keys(model.PRESETS), [
    "figure",
    "feedbackOnly",
    "feedforwardOnly",
    "both",
    "doorNotMeasured",
    "reversedSign",
  ]);
  assert.deepEqual(
    Object.keys(model.PRESETS).map(function (key) {
      return model.PRESETS[key].label;
    }),
    [
      "Figure 3.2",
      "Feedback only",
      "Feedforward only",
      "Both paths",
      "Door not measured",
      "Reversed sign",
    ],
  );

  Object.values(model.PRESETS).forEach(function (preset) {
    assert.equal(typeof preset.description, "string");
    assert.ok(preset.description.length > 0);
    assert.deepEqual(Object.keys(preset.settings).sort(), [
      "doorMeasured",
      "feedback",
      "feedforward",
      "feedforwardSign",
    ]);
    assert.equal(typeof preset.settings.feedback, "boolean");
    assert.equal(typeof preset.settings.feedforward, "boolean");
    assert.equal(typeof preset.settings.doorMeasured, "boolean");
    assert.ok(model.FEEDFORWARD_SIGNS.includes(preset.settings.feedforwardSign));
    model.analyze(preset.settings);
  });
});

test("the feedback-only preset leaves the door opening to feedback", () => {
  const result = model.analyze(model.PRESETS.feedbackOnly.settings);

  assert.deepEqual(result.settings, {
    feedback: true,
    feedforward: false,
    doorMeasured: true,
    feedforwardSign: "correct",
  });
  assert.equal(result.feedbackActive, true);
  assert.equal(result.feedforwardConfigured, false);
  assert.equal(result.feedforwardActive, false);
  assert.equal(result.feedforwardBlocked, false);
  assert.deepEqual(result.activePaths, ["feedback"]);
  assert.equal(result.doorDisturbanceCovered, false);
  assert.equal(result.doorDisturbanceWorsened, false);
  assert.equal(result.doorDisturbance.leftToFeedback, true);
  assert.equal(result.doorDisturbance.uncorrected, false);
  assert.equal(result.paths.feedforward.action, "off");
  assert.match(
    result.warnings.join(" "),
    /door state is measured, but feedforward is off/i,
  );
  assert.match(result.message, /Feedback only/i);
  assert.match(result.message, /door opening is left to feedback/i);
  assert.match(result.whatRemainsForFeedback, /feedforward is off/i);
});

test("the feedforward-only preset covers the door but has no feedback correction", () => {
  const result = model.analyze(model.PRESETS.feedforwardOnly.settings);

  assert.deepEqual(result.settings, {
    feedback: false,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "correct",
  });
  assert.equal(result.feedbackActive, false);
  assert.equal(result.feedforwardActive, true);
  assert.equal(result.feedforwardBlocked, false);
  assert.deepEqual(result.activePaths, ["feedforward"]);
  assert.equal(result.doorDisturbanceCovered, true);
  assert.equal(result.doorDisturbanceWorsened, false);
  assert.equal(result.doorDisturbance.leftToFeedback, false);
  assert.equal(result.doorDisturbance.uncorrected, false);
  assert.match(result.warnings.join(" "), /Feedback is off/i);
  assert.match(result.message, /Feedforward only/i);
  assert.match(result.message, /feedback is off/i);
  assert.match(result.whatRemainsForFeedback, /feedback is off/i);
  assert.match(result.whatRemainsForFeedback, /uncorrected/i);
});

test("the both-paths preset is the same active topology as the Figure preset", () => {
  const figure = model.analyze(model.PRESETS.figure.settings);
  const both = model.analyze(model.PRESETS.both.settings);

  assert.deepEqual(model.PRESETS.both.settings, model.PRESETS.figure.settings);
  assert.deepEqual(both, figure);
  assert.deepEqual(both.activePaths, ["feedback", "feedforward"]);
  assert.equal(both.doorDisturbanceCovered, true);
  assert.deepEqual(both.warnings, []);
});

test("feedforward without a door measurement is inactive and warns", () => {
  const result = model.analyze(model.PRESETS.doorNotMeasured.settings);

  assert.deepEqual(result.settings, {
    feedback: true,
    feedforward: true,
    doorMeasured: false,
    feedforwardSign: "correct",
  });
  assert.equal(result.feedforwardConfigured, true);
  assert.equal(result.feedforwardActive, false);
  assert.equal(result.feedforwardBlocked, true);
  assert.deepEqual(result.activePaths, ["feedback"]);
  assert.equal(result.doorDisturbance.known, false);
  assert.equal(result.doorDisturbanceCovered, false);
  assert.equal(result.doorDisturbance.leftToFeedback, true);
  assert.equal(result.paths.feedforward.blocked, true);
  assert.equal(result.paths.feedforward.hasInput, false);
  assert.equal(result.paths.feedforward.action, "blocked");
  assert.match(
    result.warnings.join(" "),
    /door state is not measured.*no input.*inactive/i,
  );
  assert.match(result.message, /feedforward has no input/i);
  assert.match(result.message, /door state is not measured/i);
  assert.match(result.whatRemainsForFeedback, /not measured/i);
  assert.match(result.whatRemainsForFeedback, /no input/i);
  assert.equal(result.checks.feedforwardBlocked, true);
});

test("the reversed feedforward sign warns that it adds to the disturbance", () => {
  const result = model.analyze(model.PRESETS.reversedSign.settings);

  assert.deepEqual(result.settings, {
    feedback: true,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "reversed",
  });
  assert.equal(result.feedforwardActive, true);
  assert.equal(result.feedforwardSignReversed, true);
  assert.equal(result.feedforwardCorrectAction, false);
  assert.equal(result.feedforwardReversedAction, true);
  assert.deepEqual(result.activePaths, ["feedback", "feedforward"]);
  assert.equal(result.doorDisturbanceCovered, false);
  assert.equal(result.doorDisturbanceWorsened, true);
  assert.equal(result.doorDisturbance.leftToFeedback, true);
  assert.equal(result.paths.feedforward.signReversed, true);
  assert.equal(
    result.paths.feedforward.action,
    "adds to the door disturbance",
  );
  assert.match(
    result.warnings.join(" "),
    /sign is reversed.*adds to the door disturbance rather than opposing it/i,
  );
  assert.match(result.message, /sign is reversed/i);
  assert.match(result.message, /adds to the door disturbance/i);
  assert.match(
    result.whatRemainsForFeedback,
    /reversed feedforward action adds to the door disturbance/i,
  );
});

test("reversed sign without feedback is still reported as an active wrong action", () => {
  const result = model.analyze({
    feedback: false,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "reversed",
  });

  assert.deepEqual(result.activePaths, ["feedforward"]);
  assert.equal(result.doorDisturbanceWorsened, true);
  assert.equal(result.doorDisturbanceCovered, false);
  assert.equal(result.doorDisturbance.uncorrected, true);
  assert.match(result.warnings.join(" "), /Feedback is off/i);
  assert.match(result.warnings.join(" "), /sign is reversed/i);
  assert.match(result.message, /Feedforward only, with the sign reversed/i);
});

test("no active path is reported when both paths are off or feedforward is blocked", () => {
  const bothOff = model.analyze({
    feedback: false,
    feedforward: false,
    doorMeasured: true,
  });
  assert.deepEqual(bothOff.activePaths, []);
  assert.equal(bothOff.doorDisturbanceCovered, false);
  assert.equal(bothOff.doorDisturbance.uncorrected, true);
  assert.match(bothOff.warnings.join(" "), /Feedback is off/i);
  assert.match(bothOff.warnings.join(" "), /No path is active/i);
  assert.match(bothOff.message, /Neither feedback nor feedforward is active/i);

  const blocked = model.analyze({
    feedback: false,
    feedforward: true,
    doorMeasured: false,
  });
  assert.deepEqual(blocked.activePaths, []);
  assert.equal(blocked.feedforwardBlocked, true);
  assert.equal(blocked.doorDisturbanceCovered, false);
  assert.equal(blocked.doorDisturbance.uncorrected, true);
  assert.match(blocked.warnings.join(" "), /Feedback is off/i);
  assert.match(blocked.warnings.join(" "), /door state is not measured/i);
  assert.match(blocked.warnings.join(" "), /No path is active/i);
  assert.match(blocked.message, /no active path corrects the greenhouse/i);
});

test("invalid boolean and sign input falls back safely without mutation", () => {
  const input = {
    feedback: "false",
    feedforward: 0,
    doorMeasured: "true",
    feedforwardSign: "not-a-sign",
  };
  const snapshot = JSON.stringify(input);

  assert.deepEqual(model.normalizeSettings(input), {
    feedback: false,
    feedforward: false,
    doorMeasured: true,
    feedforwardSign: "correct",
  });
  assert.equal(JSON.stringify(input), snapshot);
  assert.deepEqual(model.normalizeSettings(), model.DEFAULTS);
  assert.deepEqual(model.normalizeSettings(null), model.DEFAULTS);
  assert.deepEqual(model.normalizeSettings("figure"), model.DEFAULTS);
  assert.deepEqual(
    model.normalizeSettings({
      feedback: "yes",
      feedforward: null,
      doorMeasured: undefined,
      feedforwardSign: true,
    }),
    model.DEFAULTS,
  );
  assert.deepEqual(
    model.normalizeSettings({
      feedback: "true",
      feedforward: "false",
      doorMeasured: 1,
      feedforwardSign: "reversed",
    }),
    {
      feedback: true,
      feedforward: false,
      doorMeasured: true,
      feedforwardSign: "reversed",
    },
  );

  const invalid = model.analyze({
    feedback: "not-a-boolean",
    feedforward: "not-a-boolean",
    doorMeasured: "not-a-boolean",
    feedforwardSign: "not-a-sign",
  });
  assert.deepEqual(invalid.settings, model.DEFAULTS);
  assert.equal(JSON.stringify(input), snapshot);
});

test("the analysis is deterministic and does not mutate its settings", () => {
  const settings = {
    feedback: true,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "reversed",
  };
  const snapshot = JSON.stringify(settings);
  const first = model.analyze(settings);
  const second = model.analyze(settings);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(settings), snapshot);
});

test("the model holds no controller gain, tuning, or dynamic setting", () => {
  assert.deepEqual(Object.keys(model.DEFAULTS), [
    "feedback",
    "feedforward",
    "doorMeasured",
    "feedforwardSign",
  ]);
  Object.values(model.PRESETS).forEach(function (preset) {
    assert.deepEqual(Object.keys(preset.settings).sort(), [
      "doorMeasured",
      "feedback",
      "feedforward",
      "feedforwardSign",
    ]);
  });
  Object.values(model.PRESETS).forEach(function (preset) {
    const result = model.analyze(preset.settings);
    assert.equal(result.checks.topologyOnly, true);
    assert.equal(result.checks.dynamicSimulation, false);
    assert.equal(result.checks.timeResponseModeled, false);
    assert.equal(result.checks.controllerGainsModeled, false);
    assert.equal(result.checks.controllerHasActed, false);
    assert.equal(result.checks.newSteadyStateClaimed, false);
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
  assert.match(page, /Topology check/);
  assert.match(page, /Illustrative time graphs/);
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

test("the page states the topology limits and the feedforward warnings", () => {
  const page = read("../index.html");

  assert.match(page, /static <strong>Flow diagram<\/strong>/);
  assert.match(page, /Figure 3\.2 greenhouse topology/i);
  assert.match(page, /The flow diagram models no time/i);
  assert.match(page, /time graphs tab\s+is\s+illustrative/i);
  assert.match(page, /topology controller is a block only/i);
  assert.match(page, /no controller gain or controller rule is chosen/i);
  assert.match(page, /door state is not measured/i);
  assert.match(page, /feedforward path has no input and is inactive/i);
  assert.match(page, /door opening is left to feedback/i);
  assert.match(page, /feedforward sign is reversed/i);
  assert.match(page, /adds to the door disturbance instead of opposing it/i);
  assert.match(page, /Figure 3\.2 preset matches the static example/i);
});

test("the page adds two accessible time graphs for the configurations", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="time-comparison"[^>]*role="img"/);
  assert.match(page, /id="time-comparison"[^>]*aria-labelledby="time-comparison-title time-comparison-desc"/);
  assert.match(page, /id="time-detail"[^>]*role="img"/);
  assert.match(page, /id="time-detail"[^>]*aria-labelledby="time-detail-title time-detail-desc"/);
  assert.match(page, /id="time-comparison-caption"/);
  assert.match(page, /id="time-caption"/);
  assert.match(app, /<title id="time-comparison-title">/);
  assert.match(app, /<desc id="time-comparison-desc">/);
  assert.match(app, /<title id="time-detail-title">/);
  assert.match(app, /<desc id="time-detail-desc">/);
  assert.match(app, /renderTimeComparison\(timeResult, comparison\)/);
  assert.match(app, /renderTimeDetail\(timeResult\)/);
  assert.match(app, /writeTimeCaptions\(timeResult, comparison\)/);
});

test("the flow diagram and time graphs share one tabbed panel", () => {
  const page = read("../index.html");
  const app = read("../app.js");
  const css = read("../../shared/lab.css");

  assert.match(page, /class="view-tabs"[^>]*role="tablist"/);
  assert.match(page, /id="tab-flow"[^>]*role="tab"[^>]*aria-selected="true"[^>]*aria-controls="view-flow"[^>]*tabindex="0"/s);
  assert.match(page, /id="tab-time"[^>]*role="tab"[^>]*aria-selected="false"[^>]*aria-controls="view-time"[^>]*tabindex="-1"/s);
  assert.match(page, /id="view-flow"[^>]*role="tabpanel"[^>]*aria-labelledby="tab-flow"/s);
  assert.match(page, /id="view-time"[^>]*role="tabpanel"[^>]*aria-labelledby="tab-time"[^>]*tabindex="0"[^>]*hidden/s);
  assert.match(page, />Flow diagram<\/button>/);
  assert.match(page, />Time graphs<\/button>/);
  assert.doesNotMatch(page, /id="time-heading"/);

  const panelStart = page.indexOf('class="panel pin-target pin-target-scroll"');
  const flowPanel = page.indexOf('id="view-flow"');
  const timePanel = page.indexOf('id="view-time"');
  const comparison = page.indexOf('id="time-comparison"');
  const detail = page.indexOf('id="time-detail"');
  const live = page.indexOf('id="live-summary"');
  assert.ok(panelStart >= 0 && panelStart < flowPanel);
  assert.ok(flowPanel < timePanel);
  assert.ok(timePanel < comparison && comparison < detail && detail < live);

  assert.match(app, /function activateTab\(tab, moveFocus\)/);
  assert.match(app, /event\.key === "ArrowRight"/);
  assert.match(app, /event\.key === "ArrowLeft"/);
  assert.match(app, /event\.key === "Home"/);
  assert.match(app, /event\.key === "End"/);
  assert.match(app, /panel\.hidden = panel\.id !== tab\.getAttribute\("aria-controls"\)/);
  assert.match(app, /pinTarget\.scrollTop = 0/);

  assert.match(css, /\.view-tabs\s*\{/);
  assert.match(css, /\.view-tab\[aria-selected="true"\]/);
  assert.match(css, /\.is-pinned \.pin-target-scroll\s*\{[^}]*max-height/s);
  assert.match(css, /\.is-pinned \.pin-target-scroll\s*\{[^}]*overflow-y:\s*auto/s);
});

test("the pin control labels and announces the combined panel", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="pin-panel"[^>]*>Pin panel to top<\/button>/);
  assert.match(app, /label: "Pin panel to top"/);
  assert.match(app, /pinnedLabel: "Unpin panel"/);
  assert.match(app, /pinnedAnnouncement: "Panel pinned to the top of the page\."/);
  assert.match(app, /unpinnedAnnouncement: "Panel unpinned\."/);
});

test("every control, preset, and reset is visibly labelled and present", () => {
  const page = read("../index.html");

  ["feedback", "feedforward", "door-measured"].forEach(function (id) {
    assert.match(page, new RegExp(`<input id="${id}" type="checkbox"`));
    assert.match(page, new RegExp(`<label class="check-row" for="${id}">`));
  });
  assert.match(page, /<label class="check-row" for="feedback">/);
  assert.match(page, /<label class="check-row" for="feedforward">/);
  assert.match(page, /<label class="check-row" for="door-measured">/);
  assert.match(page, /id="paths-label"/);
  assert.match(page, /id="feedforward-sign-label"/);
  assert.match(
    page,
    /role="radiogroup"\s+aria-labelledby="feedforward-sign-label"/,
  );
  ["correct", "reversed"].forEach(function (value) {
    assert.match(
      page,
      new RegExp(`name="feedforwardSign" value="${value}"`),
    );
  });

  Object.keys(model.PRESETS).forEach(function (key) {
    assert.match(page, new RegExp(`data-preset="${key}"`));
  });
  assert.match(page, /data-preset="figure"/);
  assert.match(page, /id="reset"/);
  assert.match(page, /Reset to Figure 3\.2/);
  assert.match(page, /id="feedback-sign-help"|id="feedforward-sign-help"/);
});

test("the readouts, status checks, and live summary are present", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  [
    "path-status",
    "check-feedback",
    "check-feedforward",
    "check-sign",
    "check-door",
    "check-covered",
    "check-active-paths",
    "status-detail",
    "what-remains",
    "message",
    "warnings",
    "diagram-caption",
    "live-summary",
    "time-comparison",
    "time-comparison-caption",
    "time-detail",
    "time-caption",
  ].forEach(function (id) {
    assert.match(page, new RegExp(`id="${id}"`));
  });

  assert.match(page, /Feedback path/);
  assert.match(page, /Feedforward path/);
  assert.match(page, /Feedforward sign/);
  assert.match(page, /Door state/);
  assert.match(page, /Known door disturbance covered/);
  assert.match(page, /Active paths/);
  assert.match(page, /What remains for feedback/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(
    app,
    /ui\.announce\(liveSummary, result\.message \+ " " \+ timeResult\.message\)/,
  );
  assert.match(app, /result\.activePaths/);
  assert.match(app, /result\.doorDisturbanceCovered/);
  assert.match(app, /result\.whatRemainsForFeedback/);
  assert.match(app, /result\.warnings/);
  assert.match(app, /result\.feedforwardCorrectAction/);
});

test("the live image has a pin control, accessible title/description, and caption", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /id="pin-panel"[^>]*aria-pressed="false"/);
  assert.match(page, /class="panel pin-target pin-target-scroll"/);
  assert.match(page, /class="panel controls-panel"/);
  assert.ok(
    page.indexOf('class="panel pin-target pin-target-scroll"') <
      page.indexOf('class="panel controls-panel"'),
  );
  assert.match(page, /id="diagram"[^>]*role="img"/);
  assert.match(page, /id="diagram"[^>]*aria-labelledby="diagram-title diagram-desc"/);
  assert.match(page, /id="diagram-caption"/);
  assert.match(app, /<title id="diagram-title">/);
  assert.match(app, /<desc id="diagram-desc">/);
  assert.match(app, /ui\.bindPin\(document\.getElementById\("pin-panel"\)/);
  assert.match(app, /reference temperature/i);
  assert.match(app, /Comparator/);
  assert.match(app, /Controller/);
  assert.match(app, /Actuator \//);
  assert.match(app, /heater/);
  assert.match(app, /Plant \//);
  assert.match(app, /greenhouse/);
  assert.match(app, /Output temperature/);
  assert.match(app, /Temperature/);
  assert.match(app, /sensor/);
  assert.match(app, /measurement/);
  assert.match(app, /Door opening \(load disturbance\)/);
  assert.match(app, /Door-state/);
  assert.match(app, /Feedforward/);
  assert.match(app, /actuator \/ plant input/);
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

test("the live region is polite and the page has a no-script fallback", () => {
  const page = read("../index.html");
  const app = read("../app.js");

  assert.match(page, /<noscript>/);
  assert.match(page, /id="diagram-caption"/);
  assert.match(page, /id="live-summary"[^>]*aria-live="polite"/);
  assert.match(
    app,
    /ui\.announce\(liveSummary, result\.message \+ " " \+ timeResult\.message\)/,
  );
});
