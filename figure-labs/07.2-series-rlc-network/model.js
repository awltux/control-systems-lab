/*
 * Figure 7.2 experiment â€” Series RLC network
 *
 * A deterministic series RLC circuit with the capacitor voltage as output.
 * This is an illustrative electrical-network model, not a controller design.
 */
(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure71Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-7.2";
  const VERSION = "0.1.0";
  const TITLE = "Series RLC network";
  const DURATION = 10;
  const DT = 0.002;
  const INPUT_V = 1;

  const LIMITS = Object.freeze({
    resistanceOhm: Object.freeze({ min: 1, max: 10, step: 1 }),
    inductanceH: Object.freeze({ min: 0.1, max: 1, step: 0.1 }),
    capacitanceF: Object.freeze({ min: 0.005, max: 0.05, step: 0.005 }),
  });

  const DEFAULTS = Object.freeze({
    resistanceOhm: 2,
    inductanceH: 0.5,
    capacitanceF: 0.01,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 7.2",
      description: "R = 2 Î©, L = 0.5 H, C = 0.01 F.",
      settings: DEFAULTS,
    }),
    lowResistance: Object.freeze({
      label: "Low resistance",
      description: "R = 1 Î©; less resistance in the loop.",
      settings: Object.freeze({ ...DEFAULTS, resistanceOhm: 1 }),
    }),
    highResistance: Object.freeze({
      label: "High resistance",
      description: "R = 10 Î©; more resistance in the loop.",
      settings: Object.freeze({ ...DEFAULTS, resistanceOhm: 10 }),
    }),
    largeCapacitance: Object.freeze({
      label: "Large capacitance",
      description: "C = 0.05 F; more capacitance.",
      settings: Object.freeze({ ...DEFAULTS, capacitanceF: 0.05 }),
    }),
    largeInductance: Object.freeze({
      label: "Large inductance",
      description: "L = 1.0 H; more inductance.",
      settings: Object.freeze({ ...DEFAULTS, inductanceH: 1 }),
    }),
  });

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function numberOr(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function normalizeSettings(input) {
    const source = input || {};
    return {
      resistanceOhm: clamp(
        numberOr(source.resistanceOhm, DEFAULTS.resistanceOhm),
        LIMITS.resistanceOhm.min,
        LIMITS.resistanceOhm.max,
      ),
      inductanceH: clamp(
        numberOr(source.inductanceH, DEFAULTS.inductanceH),
        LIMITS.inductanceH.min,
        LIMITS.inductanceH.max,
      ),
      capacitanceF: clamp(
        numberOr(source.capacitanceF, DEFAULTS.capacitanceF),
        LIMITS.capacitanceF.min,
        LIMITS.capacitanceF.max,
      ),
    };
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const R = settings.resistanceOhm;
    const L = settings.inductanceH;
    const C = settings.capacitanceF;
    const lc = L * C;
    const rc = R * C;
    const samples = [];
    let current = 0;
    let capacitorVoltage = 0;
    const steps = Math.round(DURATION / DT);

    for (let index = 0; index <= steps; index += 1) {
      const time = index * DT;
      samples.push(
        Object.freeze({
          time,
          inputV: INPUT_V,
          currentA: current,
          capacitorV: capacitorVoltage,
        }),
      );
      const di = (INPUT_V - R * current - capacitorVoltage) / L;
      const dv = current / C;
      current += di * DT;
      capacitorVoltage += dv * DT;
    }

    const finalSample = samples[samples.length - 1];
    const message =
      `Series RLC network with the capacitor voltage as output. ` +
      `G(s) = 1/(${lc.toFixed(4)} sÂ² + ${rc.toFixed(4)} s + 1). ` +
      `DC gain 1. For a 1 V step, the final capacitor voltage is 1 V. ` +
      `The finite-step simulation ends at ${finalSample.capacitorV.toFixed(4)} V. ` +
      "This is an illustrative electrical-network model, not a controller design.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      resistanceOhm: R,
      inductanceH: L,
      capacitanceF: C,
      inputV: INPUT_V,
      transferFunction: `1 / (${lc.toFixed(4)} sÂ² + ${rc.toFixed(4)} s + 1)`,
      denominator: Object.freeze({
        lc: lc,
        rc: rc,
        constant: 1,
      }),
      dcGain: 1,
      durationS: DURATION,
      stepS: DT,
      samples: Object.freeze(samples),
      finalSample,
      message,
      checks: Object.freeze({
        finalNearOne: Math.abs(finalSample.capacitorV - 1) < 0.05,
        twoStorageElements: true,
        finiteZeroCount: 0,
      }),
    });
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    LIMITS,
    DEFAULTS,
    PRESETS,
    DURATION,
    DT,
    INPUT_V,
    normalizeSettings,
    analyze,
  });
});


