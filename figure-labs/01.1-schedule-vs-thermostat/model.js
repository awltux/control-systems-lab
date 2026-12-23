/*
 * Figure 1.1 experiment — Schedule versus thermostat
 * Deterministic teaching model for a small greenhouse.
 *
 * This is the same illustrative model used to construct the static
 * Figure 1.1 chart. It is not measured greenhouse data.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure11Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-1.1";
  const VERSION = "0.1.0";
  const TITLE = "Schedule versus thermostat";

  const CONSTANTS = Object.freeze({
    heatCapacity: 0.25, // kWh per °C
    lossCoefficient: 0.04, // kW per °C
    outsideTemperature: 5.0, // °C
    initialTemperature: 20.3, // °C at 12:00
    durationMinutes: 360,
    plotSampleMinutes: 10,
    doorStartMinute: 120,
    doorEndMinute: 180,
    targetLow: 18.0,
    targetHigh: 22.0,
    scheduleOnMinutes: 18,
    schedulePeriodMinutes: 60,
  });

  const LIMITS = Object.freeze({
    heaterPower: Object.freeze({ min: 0.6, max: 3.0, step: 0.1 }),
    doorLoss: Object.freeze({ min: 0.0, max: 2.5, step: 0.1 }),
    thermostatOnBelow: Object.freeze({ min: 16.5, max: 20.5, step: 0.1 }),
    thermostatOffAbove: Object.freeze({ min: 20.5, max: 23.0, step: 0.1 }),
  });

  const SHOW_MODES = Object.freeze(["both", "schedule", "thermostat"]);

  const DEFAULTS = Object.freeze({
    heaterPower: 2.0,
    doorLoss: 1.0,
    doorOpen: true,
    showMode: "both",
    thermostatOnBelow: 19.0,
    thermostatOffAbove: 21.0,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 1.1",
      description: "The opening comparison with the door open.",
      settings: Object.freeze({ ...DEFAULTS }),
    }),
    closed: Object.freeze({
      label: "Door stays closed",
      description: "Remove the unexpected disturbance.",
      settings: Object.freeze({ ...DEFAULTS, doorOpen: false }),
    }),
    smallHeater: Object.freeze({
      label: "Heater too small",
      description: "The thermostat still calls for heat, but the actuator has little authority.",
      settings: Object.freeze({ ...DEFAULTS, heaterPower: 0.8 }),
    }),
    severeDoor: Object.freeze({
      label: "Severe door loss",
      description: "A larger loss than the heater can replace.",
      settings: Object.freeze({ ...DEFAULTS, doorLoss: 2.2 }),
    }),
  });

  function numberOr(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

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
    const heaterPower = clamp(
      numberOr(source.heaterPower, DEFAULTS.heaterPower),
      LIMITS.heaterPower.min,
      LIMITS.heaterPower.max,
    );
    const doorLoss = clamp(
      numberOr(source.doorLoss, DEFAULTS.doorLoss),
      LIMITS.doorLoss.min,
      LIMITS.doorLoss.max,
    );
    const thermostatOnBelow = clamp(
      numberOr(source.thermostatOnBelow, DEFAULTS.thermostatOnBelow),
      LIMITS.thermostatOnBelow.min,
      LIMITS.thermostatOnBelow.max,
    );
    let thermostatOffAbove = clamp(
      numberOr(source.thermostatOffAbove, DEFAULTS.thermostatOffAbove),
      LIMITS.thermostatOffAbove.min,
      LIMITS.thermostatOffAbove.max,
    );

    // Keep a half-degree gap so the switching rule is unambiguous.
    thermostatOffAbove = Math.min(
      LIMITS.thermostatOffAbove.max,
      Math.max(thermostatOffAbove, thermostatOnBelow + 0.5),
    );

    return {
      heaterPower,
      doorLoss,
      doorOpen: booleanOr(source.doorOpen, DEFAULTS.doorOpen),
      showMode: SHOW_MODES.includes(source.showMode)
        ? source.showMode
        : DEFAULTS.showMode,
      thermostatOnBelow,
      thermostatOffAbove,
    };
  }

  function seriesFor(mode, settings) {
    const c = CONSTANTS;
    let temperature = c.initialTemperature;
    let heaterOn = false;
    let heaterOnMinutes = 0;
    let minutesOutsideBand = 0;
    let minTemperature = temperature;
    let maxTemperature = temperature;
    const points = [];

    for (let minute = 0; minute <= c.durationMinutes; minute += 1) {
      points.push({
        minute,
        timeHours: 12 + minute / 60,
        temperature,
      });
      minTemperature = Math.min(minTemperature, temperature);
      maxTemperature = Math.max(maxTemperature, temperature);

      if (minute === c.durationMinutes) {
        break;
      }

      if (mode === "schedule") {
        heaterOn = minute % c.schedulePeriodMinutes < c.scheduleOnMinutes;
      } else if (temperature < settings.thermostatOnBelow) {
        heaterOn = true;
      } else if (temperature > settings.thermostatOffAbove) {
        heaterOn = false;
      }

      const doorExtra =
        settings.doorOpen &&
        minute >= c.doorStartMinute &&
        minute < c.doorEndMinute
          ? settings.doorLoss
          : 0;

      const dTPerHour =
        (settings.heaterPower * (heaterOn ? 1 : 0) -
          c.lossCoefficient * (temperature - c.outsideTemperature) -
          doorExtra) /
        c.heatCapacity;

      temperature += dTPerHour / 60;
      if (heaterOn) {
        heaterOnMinutes += 1;
      }
      if (
        temperature < c.targetLow ||
        temperature > c.targetHigh
      ) {
        minutesOutsideBand += 1;
      }
    }

    return {
      key: mode,
      points,
      minTemperature,
      maxTemperature,
      minutesOutsideBand,
      heaterOnMinutes,
    };
  }

  function simulate(input) {
    const settings = normalizeSettings(input);
    return {
      modelId: MODEL_ID,
      version: VERSION,
      settings,
      constants: CONSTANTS,
      schedule: seriesFor("schedule", settings),
      thermostat: seriesFor("thermostat", settings),
    };
  }

  function seriesForMode(result, mode) {
    if (mode === "schedule") {
      return result.schedule;
    }
    if (mode === "thermostat") {
      return result.thermostat;
    }
    return null;
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    CONSTANTS,
    LIMITS,
    SHOW_MODES,
    DEFAULTS,
    PRESETS,
    normalizeSettings,
    simulate,
    seriesForMode,
  });
});
