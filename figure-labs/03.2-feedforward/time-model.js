/*
 * Figure 3.2 experiment — illustrative time view
 *
 * A separate fixed-parameter greenhouse model showing how the selected
 * feedback/feedforward topology affects temperature, error, measured door
 * state, feedback and feedforward corrections, and total heater power.
 *
 * The door opens at t = 20 s. Its actual loss is 600 W while the illustrative
 * feedforward model predicts 500 W, so feedforward cannot remove the model
 * error. This is a teaching comparison, not a controller design.
 */
(function (root, factory) {
  "use strict";

  const staticModel =
    root && root.Figure32Model
      ? root.Figure32Model
      : typeof require === "function"
        ? require("./model.js")
        : null;
  const api = factory(staticModel);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure32TimeModel = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (staticModel) {
  "use strict";

  if (!staticModel || typeof staticModel.normalizeSettings !== "function") {
    throw new Error("Figure 3.2 time view needs the static model loaded first.");
  }

  const MODEL_ID = "fig-3.2-time";
  const VERSION = "0.1.0";
  const TITLE = "Feedback and feedforward — illustrative time view";
  const DURATION = 120;
  const DT = 0.2;
  const DOOR_OPEN_TIME = 20;

  const FIXED = Object.freeze({
    referenceC: 20,
    ambientC: 10,
    initialC: 20,
    capacityJPerC: 2000,
    lossWPerC: 80,
    nominalHeaterW: 800,
    controllerKpWPerC: 80,
    actualDoorLossW: 600,
    feedforwardModelW: 500,
  });

  const COMPARISON_KEYS = Object.freeze([
    "both",
    "feedbackOnly",
    "feedforwardOnly",
    "reversedSign",
    "doorNotMeasured",
  ]);

  function sameSettings(a, b) {
    return (
      a.feedback === b.feedback &&
      a.feedforward === b.feedforward &&
      a.doorMeasured === b.doorMeasured &&
      a.feedforwardSign === b.feedforwardSign
    );
  }

  function labelFor(settings) {
    for (const key of ["both", "feedbackOnly", "feedforwardOnly", "reversedSign", "doorNotMeasured"]) {
      const preset = staticModel.PRESETS[key];
      if (preset && sameSettings(settings, preset.settings)) {
        return key === "both" ? "Both paths" : preset.label;
      }
    }
    if (!settings.feedback && !settings.feedforward) {
      return "No active path";
    }
    if (!settings.feedback && settings.feedforward && !settings.doorMeasured) {
      return "Feedforward blocked, no feedback";
    }
    if (!settings.feedback && settings.feedforward && settings.feedforwardSign === "reversed") {
      return "Feedforward only, reversed sign";
    }
    return "Custom configuration";
  }

  function simulate(input) {
    const settings = staticModel.normalizeSettings(input);
    const feedbackActive = settings.feedback;
    const feedforwardActive = settings.feedforward && settings.doorMeasured;
    const feedforwardBlocked = settings.feedforward && !settings.doorMeasured;
    const signReversed = settings.feedforwardSign === "reversed";
    const doorMeasurementEnabled = settings.doorMeasured;
    const steps = Math.round(DURATION / DT);
    const samples = [];
    let temperature = FIXED.initialC;

    for (let index = 0; index <= steps; index += 1) {
      const time = index * DT;
      const doorOpen = time >= DOOR_OPEN_TIME;
      const errorC = feedbackActive ? FIXED.referenceC - temperature : null;
      const feedbackW = feedbackActive ? FIXED.controllerKpWPerC * errorC : 0;
      const feedforwardW = feedforwardActive && doorOpen
        ? signReversed
          ? -FIXED.feedforwardModelW
          : FIXED.feedforwardModelW
        : 0;
      const totalHeaterW =
        FIXED.nominalHeaterW +
        (feedbackActive ? feedbackW : 0) +
        (feedforwardActive ? feedforwardW : 0);
      const doorLossW = doorOpen ? FIXED.actualDoorLossW : 0;
      const lossW =
        FIXED.lossWPerC * (temperature - FIXED.ambientC) + doorLossW;

      samples.push(
        Object.freeze({
          time,
          temperatureC: temperature,
          errorC,
          feedbackW,
          feedforwardW,
          heaterW: totalHeaterW,
          doorMeasuredValue: doorMeasurementEnabled ? (doorOpen ? 1 : 0) : null,
          doorOpen,
          doorLossW,
          feedforwardActive,
          feedbackActive,
        }),
      );

      temperature += (DT * (totalHeaterW - lossW)) / FIXED.capacityJPerC;
    }

    const finalSample = samples[samples.length - 1];
    const label = labelFor(settings);
    const doorState = doorMeasurementEnabled
      ? "The door state is measured."
      : "The door state is not measured; feedforward has no input.";
    const feedbackText = feedbackActive
      ? "Feedback is active."
      : "Feedback is off; no temperature error is formed.";
    const feedforwardText = feedforwardActive
      ? signReversed
        ? "Feedforward is active with the reversed sign."
        : "Feedforward is active with the correct sign."
      : feedforwardBlocked
        ? "Feedforward is configured but inactive."
        : "Feedforward is off.";

    const finalError = feedbackActive
      ? `${finalSample.errorC.toFixed(2)} °C`
      : "not formed";
    const finalFeedback = feedbackActive
      ? `${finalSample.feedbackW.toFixed(1)} W`
      : "not active";
    const finalFeedforward = feedforwardActive
      ? `${finalSample.feedforwardW.toFixed(1)} W`
      : "not active";
    const message =
      `Illustrative time view for ${label}. Fixed greenhouse: C = ` +
      `${FIXED.capacityJPerC} J/°C, loss = ${FIXED.lossWPerC} W/°C, ` +
      `reference ${FIXED.referenceC} °C, ambient ${FIXED.ambientC} °C, ` +
      `nominal heater ${FIXED.nominalHeaterW} W, proportional controller ` +
      `${FIXED.controllerKpWPerC} W/°C. The door opens at ` +
      `${DOOR_OPEN_TIME} s; actual loss is ${FIXED.actualDoorLossW} W and ` +
      `the feedforward model predicts ${FIXED.feedforwardModelW} W. ` +
      `${feedbackText} ${feedforwardText} ${doorState} At ` +
      `${DURATION} s, temperature is ${finalSample.temperatureC.toFixed(2)} °C, ` +
      `error is ${finalError}, feedback correction is ${finalFeedback}, ` +
      `feedforward correction is ${finalFeedforward}, and total heater power ` +
      `is ${finalSample.heaterW.toFixed(1)} W. This is a fixed illustrative ` +
      "comparison, not a controller design.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      illustrative: true,
      settings,
      label,
      comparisonKey: comparisonKeyFor(settings),
      feedbackActive,
      feedforwardActive,
      feedforwardBlocked,
      signReversed,
      doorMeasurementEnabled,
      durationS: DURATION,
      stepS: DT,
      doorOpenTimeS: DOOR_OPEN_TIME,
      samples: Object.freeze(samples),
      finalSample,
      message,
      fixed: FIXED,
    });
  }

  function comparisonKeyFor(settings) {
    return (
      COMPARISON_KEYS.find(function (key) {
        return sameSettings(settings, staticModel.PRESETS[key].settings);
      }) || null
    );
  }

  function compare() {
    return Object.freeze(
      COMPARISON_KEYS.map(function (key) {
        const preset = staticModel.PRESETS[key];
        const result = simulate(preset.settings);
        return Object.freeze({
          key,
          label: preset.label,
          result,
        });
      }),
    );
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    DURATION,
    DT,
    DOOR_OPEN_TIME,
    FIXED,
    COMPARISON_KEYS,
    simulate,
    compare,
    labelFor,
  });
});
