/*
 * Figure 3.1 experiment — illustrative time view
 *
 * This is a separate, fixed-parameter closed-loop illustration. The static
 * figure and signal table remain a signal snapshot. The time view starts at
 * that snapshot's 900 rpm speed and injects the selected fault at t = 2 s.
 *
 * It is not a controller design. The controller, motor, load and actuator
 * magnitudes are illustrative and are not part of the static signal map.
 */
(function (root, factory) {
  "use strict";

  const staticModel =
    root && root.Figure31Model
      ? root.Figure31Model
      : typeof require === "function"
        ? require("./model.js")
        : null;
  const api = factory(staticModel);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure31TimeModel = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (staticModel) {
  "use strict";

  if (!staticModel || typeof staticModel.normalizeSettings !== "function") {
    throw new Error("Figure 3.1 time view needs the static model loaded first.");
  }

  const MODEL_ID = "fig-3.1-time";
  const VERSION = "0.1.0";
  const TITLE = "Illustrative time view";

  const EVENT_TIME = 2.0;
  const DURATION = 6.0;
  const DT = 0.02;

  const ILLUSTRATIVE = Object.freeze({
    initialSpeedRpm: 900,
    referenceRpm: 1000,
    referenceVolts: 10,
    tachometerVoltsPerRpm: 0.010,
    controllerFeedforwardVolts: 20,
    controllerKpVoltsPerVolt: 0.5,
    controllerKpVoltsPerRpm: 0.005,
    motorRpmPerVolt: 50,
    motorTauSeconds: 0.8,
    loadStepRpm: 50,
    actuatorBiasDriveVolts: 0.5,
    tachometerNoisePulseVolts: 0.2,
    tachometerNoisePulseSeconds: 0.2,
    tachometerBiasVolts: 0.5,
  });

  const FAULT_EVENTS = Object.freeze({
    none: Object.freeze({
      label: "No fault",
      entry: null,
      detail: "No fault is injected.",
    }),
    loadDisturbance: Object.freeze({
      label: "Load-torque disturbance",
      entry: "plant",
      detail: "illustrative load step (−50 rpm equivalent)",
    }),
    tachometerNoise: Object.freeze({
      label: "Tachometer noise",
      entry: "tachometer",
      detail: "illustrative +0.2 V pulse (0.2 s)",
    }),
    tachometerBias: Object.freeze({
      label: "Tachometer bias",
      entry: "tachometer",
      detail: "illustrative +0.5 V step",
    }),
    actuatorBias: Object.freeze({
      label: "Actuator bias",
      entry: "actuator",
      detail: "illustrative +0.5 V drive bias",
    }),
  });

  function formatNumber(value, digits) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(digits) : "—";
  }

  function formatValue(value, unit) {
    return `${formatNumber(value, unit === "rpm" ? 1 : 2)} ${unit}`;
  }

  function simulate(input) {
    const settings = staticModel.normalizeSettings(input);
    const comparison = settings.comparison;
    const loop = settings.loop;
    const fault = settings.fault;
    const closed = loop === "closed";
    const rpmView = comparison === "rpm";
    const noiseActive = fault === "tachometerNoise";
    const biasActive = fault === "tachometerBias";
    const loadActive = fault === "loadDisturbance";
    const actuatorActive = fault === "actuatorBias";

    const steps = Math.round(DURATION / DT);
    const samples = [];
    let speed = ILLUSTRATIVE.initialSpeedRpm;

    for (let index = 0; index <= steps; index += 1) {
      const time = index * DT;
      const noise =
        noiseActive &&
        time >= EVENT_TIME &&
        time < EVENT_TIME + ILLUSTRATIVE.tachometerNoisePulseSeconds
          ? ILLUSTRATIVE.tachometerNoisePulseVolts
          : 0;
      const bias =
        biasActive && time >= EVENT_TIME ? ILLUSTRATIVE.tachometerBiasVolts : 0;
      const load =
        loadActive && time >= EVENT_TIME ? ILLUSTRATIVE.loadStepRpm : 0;
      const actuatorBias =
        actuatorActive && time >= EVENT_TIME
          ? ILLUSTRATIVE.actuatorBiasDriveVolts
          : 0;

      const tachometerVolts =
        speed * ILLUSTRATIVE.tachometerVoltsPerRpm + noise + bias;
      const measurementRpm =
        tachometerVolts / ILLUSTRATIVE.tachometerVoltsPerRpm;
      const measurementValue = closed
        ? rpmView
          ? measurementRpm
          : tachometerVolts
        : null;
      const errorValue = closed
        ? rpmView
          ? ILLUSTRATIVE.referenceRpm - measurementRpm
          : ILLUSTRATIVE.referenceVolts - tachometerVolts
        : null;

      const controllerDriveVolts = closed
        ? ILLUSTRATIVE.controllerFeedforwardVolts +
          (rpmView
            ? ILLUSTRATIVE.controllerKpVoltsPerRpm * errorValue
            : ILLUSTRATIVE.controllerKpVoltsPerVolt * errorValue)
        : ILLUSTRATIVE.controllerFeedforwardVolts;

      const plantTargetRpm =
        ILLUSTRATIVE.motorRpmPerVolt *
          (controllerDriveVolts + actuatorBias) -
        load;

      samples.push(
        Object.freeze({
          time,
          speedRpm: speed,
          tachometerVolts,
          measurementValue,
          errorValue,
          controllerDriveVolts,
          loadRpm: load,
          actuatorBiasDriveVolts: actuatorBias,
          measurementConnected: closed,
          errorPresent: closed,
        }),
      );

      speed += (DT * (plantTargetRpm - speed)) / ILLUSTRATIVE.motorTauSeconds;
    }

    const event = FAULT_EVENTS[fault];
    const active = fault !== "none";
    const finalSample = samples[samples.length - 1];
    const finalUnitMeasurement = rpmView ? "rpm" : "V";
    const finalMeasurement = closed
      ? formatValue(
          rpmView
            ? finalSample.tachometerVolts /
                ILLUSTRATIVE.tachometerVoltsPerRpm
            : finalSample.tachometerVolts,
          finalUnitMeasurement,
        )
      : "not returned";
    const finalError = closed
      ? formatValue(
          rpmView
            ? ILLUSTRATIVE.referenceRpm -
                finalSample.tachometerVolts /
                  ILLUSTRATIVE.tachometerVoltsPerRpm
            : ILLUSTRATIVE.referenceVolts - finalSample.tachometerVolts,
          finalUnitMeasurement,
        )
      : "not formed";

    const eventPhase = active
      ? `${event.label} enters at t = ${EVENT_TIME.toFixed(1)} s at the ${event.entry} (${event.detail}).`
      : "No fault is injected.";

    const message =
      `Illustrative time view: ${eventPhase} ` +
      `The fixed controller and motor start from ${ILLUSTRATIVE.initialSpeedRpm} rpm; the comparison is ${comparison}. ` +
      (closed
        ? `At t = ${DURATION.toFixed(1)} s the illustrative actual speed is ${formatNumber(finalSample.speedRpm, 1)} rpm, measurement ${finalMeasurement}, and error ${finalError}. `
        : `The feedback path is open: the measurement is not returned and no error is formed; the fixed drive is ${ILLUSTRATIVE.controllerFeedforwardVolts} V. `) +
      "Load and actuator magnitudes are illustrative. The diagram above remains a signal snapshot; this time view is not a controller design.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      illustrative: true,
      settings,
      eventTime: active ? EVENT_TIME : null,
      event: active
        ? Object.freeze({
            label: event.label,
            entry: event.entry,
            detail: event.detail,
            time: EVENT_TIME,
          })
        : null,
      eventLabel: eventPhase,
      samples: Object.freeze(samples),
      finalSample,
      message,
      illustrativeValues: ILLUSTRATIVE,
    });
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    EVENT_TIME,
    DURATION,
    DT,
    ILLUSTRATIVE,
    FAULT_EVENTS,
    simulate,
  });
});
