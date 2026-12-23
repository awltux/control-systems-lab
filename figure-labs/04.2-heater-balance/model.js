/*
 * Figure 4.2 experiment — Heater balance
 *
 * A deterministic, finite-step model of a lumped thermal mass:
 *
 *   C dT/dt = P - k (T - Tamb)
 *
 * With theta = T - Tamb, C dtheta/dt = P - k theta. The model has no delay,
 * saturation, sensor, or controller. It is an illustrative figure experiment,
 * not a scored practice app.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure42Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-4.2";
  const VERSION = "0.1.0";
  const TITLE = "Heater balance";
  const DURATION = 600;
  const DT = 0.5;
  const AMBIENT_C = 10;

  const LIMITS = Object.freeze({
    heaterPowerW: Object.freeze({ min: 0, max: 2000, step: 50 }),
    lossCoefficientWPerC: Object.freeze({ min: 50, max: 200, step: 5 }),
    thermalMassJPerC: Object.freeze({ min: 10000, max: 30000, step: 1000 }),
    initialTemperatureC: Object.freeze({ min: 0, max: 40, step: 0.5 }),
    markerTimeS: Object.freeze({ min: 0, max: 600, step: 1 }),
  });

  const DEFAULTS = Object.freeze({
    heaterPowerW: 2000,
    lossCoefficientWPerC: 100,
    thermalMassJPerC: 20000,
    initialTemperatureC: 15,
    markerTimeS: 0,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 4.2",
      description: "The book's default heater: 2 kW, 100 W/°C loss, 15 °C initial temperature.",
      settings: DEFAULTS,
    }),
    atEquilibrium: Object.freeze({
      label: "At equilibrium",
      description: "Start at the 30 °C equilibrium; the net power is zero.",
      settings: Object.freeze({ ...DEFAULTS, initialTemperatureC: 30 }),
    }),
    heaterOff: Object.freeze({
      label: "Heater off",
      description: "Turn the heater off; the zone cools toward the 10 °C ambient.",
      settings: Object.freeze({ ...DEFAULTS, heaterPowerW: 0 }),
    }),
    strongLoss: Object.freeze({
      label: "Strong loss",
      description: "Raise the loss coefficient to 200 W/°C; the equilibrium falls to 20 °C.",
      settings: Object.freeze({ ...DEFAULTS, lossCoefficientWPerC: 200 }),
    }),
    halfPower: Object.freeze({
      label: "Half power",
      description: "Use 1 kW; the temperature rise above ambient halves, to 20 °C.",
      settings: Object.freeze({ ...DEFAULTS, heaterPowerW: 1000 }),
    }),
  });

  const ASSUMPTIONS = Object.freeze([
    "The heater and its load are one lumped thermal mass at a uniform temperature.",
    "The loss is linear in the temperature difference from a constant 10 °C ambient.",
    "Thermal mass and loss coefficient are constant during the run.",
    "There is no transport delay, heater saturation, sensor lag, or controller.",
    "The display is a model output, not a measurement.",
  ]);

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function numberOr(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function normalizeSettings(input) {
    const source = input || {};
    return {
      heaterPowerW: clamp(
        numberOr(source.heaterPowerW, DEFAULTS.heaterPowerW),
        LIMITS.heaterPowerW.min,
        LIMITS.heaterPowerW.max,
      ),
      lossCoefficientWPerC: clamp(
        numberOr(
          source.lossCoefficientWPerC,
          DEFAULTS.lossCoefficientWPerC,
        ),
        LIMITS.lossCoefficientWPerC.min,
        LIMITS.lossCoefficientWPerC.max,
      ),
      thermalMassJPerC: clamp(
        numberOr(source.thermalMassJPerC, DEFAULTS.thermalMassJPerC),
        LIMITS.thermalMassJPerC.min,
        LIMITS.thermalMassJPerC.max,
      ),
      initialTemperatureC: clamp(
        numberOr(source.initialTemperatureC, DEFAULTS.initialTemperatureC),
        LIMITS.initialTemperatureC.min,
        LIMITS.initialTemperatureC.max,
      ),
      markerTimeS: clamp(
        numberOr(source.markerTimeS, DEFAULTS.markerTimeS),
        LIMITS.markerTimeS.min,
        LIMITS.markerTimeS.max,
      ),
    };
  }

  function simulate(input) {
    const settings = normalizeSettings(input);
    const capacity = settings.thermalMassJPerC;
    const lossCoefficient = settings.lossCoefficientWPerC;
    const steps = Math.round(DURATION / DT);
    const samples = [];
    let theta = settings.initialTemperatureC - AMBIENT_C;

    for (let index = 0; index <= steps; index += 1) {
      const time = index * DT;
      const lossW = lossCoefficient * theta;
      const netPowerW = settings.heaterPowerW - lossW;
      const rateCPerS = netPowerW / capacity;
      samples.push(
        Object.freeze({
          time,
          temperatureC: AMBIENT_C + theta,
          thetaC: theta,
          lossW,
          netPowerW,
          rateCPerS,
        }),
      );
      theta += rateCPerS * DT;
    }

    const markerIndex = Math.round(settings.markerTimeS / DT);
    const atMarker = samples[Math.min(markerIndex, samples.length - 1)];
    const finalSample = samples[samples.length - 1];
    const equilibriumThetaC = settings.heaterPowerW / lossCoefficient;
    const equilibriumTemperatureC = AMBIENT_C + equilibriumThetaC;

    const message =
      `Heater model: P = ${settings.heaterPowerW.toFixed(0)} W, ` +
      `k = ${settings.lossCoefficientWPerC.toFixed(0)} W/°C, ` +
      `C = ${settings.thermalMassJPerC.toFixed(0)} J/°C, ambient = ` +
      `${AMBIENT_C.toFixed(0)} °C, initial temperature = ` +
      `${settings.initialTemperatureC.toFixed(1)} °C. The equilibrium is ` +
      `${equilibriumTemperatureC.toFixed(1)} °C. At the time marker, ` +
      `t = ${settings.markerTimeS.toFixed(0)} s, the temperature is ` +
      `${atMarker.temperatureC.toFixed(2)} °C, the rise above ambient is ` +
      `${atMarker.thetaC.toFixed(2)} °C, the loss is ` +
      `${atMarker.lossW.toFixed(1)} W, and the net power is ` +
      `${atMarker.netPowerW.toFixed(1)} W; the rate is ` +
      `${atMarker.rateCPerS.toFixed(4)} °C/s. ` +
      "This is an illustrative finite-step model, not a measurement or a controller.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      illustrative: true,
      ambientC: AMBIENT_C,
      settings,
      durationS: DURATION,
      stepS: DT,
      samples: Object.freeze(samples),
      marker: atMarker,
      finalSample,
      equilibrium: Object.freeze({
        thetaC: equilibriumThetaC,
        temperatureC: equilibriumTemperatureC,
        heaterPowerW: settings.heaterPowerW,
      }),
      message,
      assumptions: ASSUMPTIONS,
    });
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    DURATION,
    DT,
    AMBIENT_C,
    LIMITS,
    DEFAULTS,
    PRESETS,
    ASSUMPTIONS,
    normalizeSettings,
    simulate,
  });
});
