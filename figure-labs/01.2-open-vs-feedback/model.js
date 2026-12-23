/*
 * Figure 1.2 experiment — Open loop versus feedback
 * A small state model for the information path, not a numerical plant.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure12Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-1.2";
  const VERSION = "0.1.0";
  const TITLE = "Open loop versus feedback";

  const CONTROLLERS = Object.freeze(["thermostat", "timer"]);
  const LOOP_TYPES = Object.freeze(["feedback", "open-loop", "incomplete"]);

  const DEFAULTS = Object.freeze({
    controller: "thermostat",
    thermometerAvailable: true,
    disturbanceOn: true,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 1.2",
      description: "The two-panel book figure with a thermostat and its measurement.",
      settings: Object.freeze({ ...DEFAULTS }),
    }),
    timer: Object.freeze({
      label: "Use a timer",
      description: "Keep the thermometer but let a schedule decide the heater action.",
      settings: Object.freeze({
        ...DEFAULTS,
        controller: "timer",
      }),
    }),
    noThermometer: Object.freeze({
      label: "Remove the thermometer",
      description: "The thermostat has no measurement to compare with its setpoint.",
      settings: Object.freeze({
        ...DEFAULTS,
        thermometerAvailable: false,
      }),
    }),
    calm: Object.freeze({
      label: "Door stays closed",
      description: "Remove the disturbance arrow.",
      settings: Object.freeze({ ...DEFAULTS, disturbanceOn: false }),
    }),
  });

  function booleanOr(value, fallback) {
    if (typeof value === "boolean") {
      return value;
    }
    if (value === "true" || value === 1) {
      return true;
    }
    if (value === "false" || value === 0) {
      return false;
    }
    return fallback;
  }

  function normalizeSettings(input) {
    const source = input || {};
    return {
      controller: CONTROLLERS.includes(source.controller)
        ? source.controller
        : DEFAULTS.controller,
      thermometerAvailable: booleanOr(
        source.thermometerAvailable,
        DEFAULTS.thermometerAvailable,
      ),
      disturbanceOn: booleanOr(source.disturbanceOn, DEFAULTS.disturbanceOn),
    };
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const isThermostat = settings.controller === "thermostat";
    const measured = settings.thermometerAvailable;
    const compared = isThermostat && measured;
    const actionChanges = compared;

    let loop = "open-loop";
    if (compared) {
      loop = "feedback";
    } else if (isThermostat) {
      loop = "incomplete";
    }

    let message;
    if (loop === "feedback") {
      message =
        "The measurement returns to the comparison, so the thermostat can change the heater action.";
    } else if (loop === "incomplete") {
      message =
        "The thermostat has no measurement to compare with its setpoint. This loop is incomplete rather than a working open-loop schedule.";
    } else if (!isThermostat && measured) {
      message =
        "A thermometer is available, but the timer ignores it. A sensor alone does not create feedback.";
    } else {
      message =
        "A fixed schedule does not measure the controlled variable and does not correct it. This is open-loop control.";
    }

    return {
      modelId: MODEL_ID,
      version: VERSION,
      settings,
      checks: {
        measured,
        compared,
        actionChanges,
      },
      classification: loop,
      message,
    };
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    CONTROLLERS,
    LOOP_TYPES,
    DEFAULTS,
    PRESETS,
    normalizeSettings,
    analyze,
  });
});
