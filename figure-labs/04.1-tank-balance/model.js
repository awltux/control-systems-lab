/*
 * Figure 4.1 experiment — Tank balance
 *
 * A deterministic, finite-step model of a well-mixed tank with a linear leak:
 *
 *   A dh/dt = qin - k h
 *
 * The lab is a rate-and-accumulation experiment. It is not a measurement, a
 * controller design, or a scored practice app.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure41Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-4.1";
  const VERSION = "0.1.0";
  const TITLE = "Tank balance";
  const DURATION = 300;
  const DT = 0.5;

  const LIMITS = Object.freeze({
    tankAreaM2: Object.freeze({ min: 1.0, max: 4.0, step: 0.1 }),
    inflowLps: Object.freeze({ min: 0, max: 16, step: 0.5 }),
    leakCoefficient: Object.freeze({ min: 0.02, max: 0.05, step: 0.001 }),
    initialLevelM: Object.freeze({ min: 0, max: 0.8, step: 0.01 }),
    markerTimeS: Object.freeze({ min: 0, max: 300, step: 1 }),
  });

  const DEFAULTS = Object.freeze({
    tankAreaM2: 2.0,
    inflowLps: 8,
    leakCoefficient: 0.02,
    initialLevelM: 0.1,
    markerTimeS: 0,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 4.1",
      description: "The book's default tank: 8 L/s inflow, linear leak, 0.10 m initial level.",
      settings: DEFAULTS,
    }),
    atEquilibrium: Object.freeze({
      label: "At equilibrium",
      description: "Start at h = 0.40 m, where inflow and leak balance. The net rate is zero.",
      settings: Object.freeze({ ...DEFAULTS, initialLevelM: 0.4 }),
    }),
    inflowOff: Object.freeze({
      label: "Inflow off",
      description: "Start at equilibrium with no pump; the leak drains the tank toward zero.",
      settings: Object.freeze({ ...DEFAULTS, inflowLps: 0, initialLevelM: 0.4 }),
    }),
    highInflow: Object.freeze({
      label: "High inflow",
      description: "Raise the inflow to 14 L/s; the linear model's equilibrium rises to 0.70 m.",
      settings: Object.freeze({ ...DEFAULTS, inflowLps: 14 }),
    }),
    strongLeak: Object.freeze({
      label: "Strong leak",
      description: "Raise the leak coefficient; the equilibrium falls to 0.16 m.",
      settings: Object.freeze({ ...DEFAULTS, leakCoefficient: 0.05 }),
    }),
  });

  const ASSUMPTIONS = Object.freeze([
    "The tank is well mixed and has a constant cross-sectional area.",
    "The leak is linear in level, qout = k h, over the modeled range.",
    "There is no overflow, evaporation, or other unmodeled outlet.",
    "The inlet and leak coefficients are constant during the run.",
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
      tankAreaM2: clamp(
        numberOr(source.tankAreaM2, DEFAULTS.tankAreaM2),
        LIMITS.tankAreaM2.min,
        LIMITS.tankAreaM2.max,
      ),
      inflowLps: clamp(
        numberOr(source.inflowLps, DEFAULTS.inflowLps),
        LIMITS.inflowLps.min,
        LIMITS.inflowLps.max,
      ),
      leakCoefficient: clamp(
        numberOr(source.leakCoefficient, DEFAULTS.leakCoefficient),
        LIMITS.leakCoefficient.min,
        LIMITS.leakCoefficient.max,
      ),
      initialLevelM: clamp(
        numberOr(source.initialLevelM, DEFAULTS.initialLevelM),
        LIMITS.initialLevelM.min,
        LIMITS.initialLevelM.max,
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
    const area = settings.tankAreaM2;
    const inflowM3PerS = settings.inflowLps / 1000;
    const leak = settings.leakCoefficient;
    const steps = Math.round(DURATION / DT);
    const samples = [];
    let level = settings.initialLevelM;

    for (let index = 0; index <= steps; index += 1) {
      const time = index * DT;
      const leakM3PerS = leak * level;
      const netM3PerS = inflowM3PerS - leakM3PerS;
      const rateMps = netM3PerS / area;
      samples.push(
        Object.freeze({
          time,
          levelM: level,
          leakFlowM3PerS: leakM3PerS,
          netFlowM3PerS: netM3PerS,
          rateMps,
        }),
      );
      level += rateMps * DT;
    }

    const markerIndex = Math.round(settings.markerTimeS / DT);
    const atMarker = samples[Math.min(markerIndex, samples.length - 1)];
    const finalSample = samples[samples.length - 1];
    const equilibriumLevelM = inflowM3PerS / leak;

    const message =
      `Tank model: qin = ${settings.inflowLps.toFixed(1)} L/s, ` +
      `k = ${settings.leakCoefficient.toFixed(3)} m²/s, ` +
      `A = ${settings.tankAreaM2.toFixed(1)} m², initial level = ` +
      `${settings.initialLevelM.toFixed(2)} m. The equilibrium is ` +
      `${equilibriumLevelM.toFixed(2)} m. At the time marker, ` +
      `t = ${settings.markerTimeS.toFixed(0)} s, the level is ` +
      `${atMarker.levelM.toFixed(3)} m, the leak is ` +
      `${(atMarker.leakFlowM3PerS * 1000).toFixed(2)} L/s, and the net flow is ` +
      `${(atMarker.netFlowM3PerS * 1000).toFixed(2)} L/s; the rate is ` +
      `${(atMarker.rateMps * 1000).toFixed(2)} mm/s. ` +
      "This is an illustrative finite-step model, not a measurement or a controller.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      illustrative: true,
      settings,
      durationS: DURATION,
      stepS: DT,
      samples: Object.freeze(samples),
      marker: atMarker,
      finalSample,
      equilibrium: Object.freeze({
        levelM: equilibriumLevelM,
        inflowLps: settings.inflowLps,
        leakLps: settings.inflowLps,
      }),
      message: message,
      assumptions: ASSUMPTIONS,
    });
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    DURATION,
    DT,
    LIMITS,
    DEFAULTS,
    PRESETS,
    ASSUMPTIONS,
    normalizeSettings,
    simulate,
  });
});
