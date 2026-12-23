/*
 * Figure 7.3 experiment â€” DC motor
 *
 * A deterministic ideal DC-motor model with electrical and mechanical ports.
 * Voltage and load torque are applied as steps from t = 0. The model reports
 * the transfer functions, L/R and J/b, steady speed, and a tachometer reading.
 */
(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure72Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-7.3";
  const VERSION = "0.1.0";
  const TITLE = "DC motor";
  const DURATION = 8;
  const DT = 0.005;
  const KT = 0.1;
  const KE = 0.1;
  const KS = 0.2;

  const LIMITS = Object.freeze({
    resistanceOhm: Object.freeze({ min: 1, max: 5, step: 0.5 }),
    inductanceH: Object.freeze({ min: 0.1, max: 1, step: 0.1 }),
    inertiaKgM2: Object.freeze({ min: 0.005, max: 0.05, step: 0.005 }),
    damping: Object.freeze({ min: 0, max: 0.05, step: 0.005 }),
    voltageV: Object.freeze({ min: 1, max: 24, step: 1 }),
    loadTorqueNm: Object.freeze({ min: 0, max: 0.2, step: 0.01 }),
  });

  const DEFAULTS = Object.freeze({
    resistanceOhm: 2,
    inductanceH: 0.5,
    inertiaKgM2: 0.02,
    damping: 0.02,
    voltageV: 12,
    loadTorqueNm: 0,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 7.3",
      description: "R = 2 Î©, L = 0.5 H, J = 0.02 kgÂ·mÂ², b = 0.02 NÂ·mÂ·s/rad, 12 V, no load.",
      settings: DEFAULTS,
    }),
    lowInductance: Object.freeze({
      label: "Low inductance",
      description: "L = 0.1 H; more electrical current response.",
      settings: Object.freeze({ ...DEFAULTS, inductanceH: 0.1 }),
    }),
    lowInertia: Object.freeze({
      label: "Low inertia",
      description: "J = 0.005 kgÂ·mÂ²; less mechanical inertia.",
      settings: Object.freeze({ ...DEFAULTS, inertiaKgM2: 0.005 }),
    }),
    highFriction: Object.freeze({
      label: "High friction",
      description: "b = 0.05 NÂ·mÂ·s/rad.",
      settings: Object.freeze({ ...DEFAULTS, damping: 0.05 }),
    }),
    loaded: Object.freeze({
      label: "Loaded motor",
      description: "T_L = 0.10 NÂ·m applied with the voltage step.",
      settings: Object.freeze({ ...DEFAULTS, loadTorqueNm: 0.1 }),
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
      inertiaKgM2: clamp(
        numberOr(source.inertiaKgM2, DEFAULTS.inertiaKgM2),
        LIMITS.inertiaKgM2.min,
        LIMITS.inertiaKgM2.max,
      ),
      damping: clamp(
        numberOr(source.damping, DEFAULTS.damping),
        LIMITS.damping.min,
        LIMITS.damping.max,
      ),
      voltageV: clamp(
        numberOr(source.voltageV, DEFAULTS.voltageV),
        LIMITS.voltageV.min,
        LIMITS.voltageV.max,
      ),
      loadTorqueNm: clamp(
        numberOr(source.loadTorqueNm, DEFAULTS.loadTorqueNm),
        LIMITS.loadTorqueNm.min,
        LIMITS.loadTorqueNm.max,
      ),
    };
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const R = settings.resistanceOhm;
    const L = settings.inductanceH;
    const J = settings.inertiaKgM2;
    const b = settings.damping;
    const V = settings.voltageV;
    const TL = settings.loadTorqueNm;
    const denominator = Object.freeze({
      s2: L * J,
      s1: L * b + R * J,
      s0: R * b + KT * KE,
    });
    const D = `${denominator.s2.toFixed(4)} sÂ² + ${denominator.s1.toFixed(4)} s + ${denominator.s0.toFixed(4)}`;
    const transferVoltage = `${KT} / (${D})`;
    const transferLoad = `âˆ’(${L.toFixed(1)} s + ${R.toFixed(1)}) / (${D})`;
    const steadySpeed = (KT * V - R * TL) / (R * b + KT * KE);
    const tachometerV = KS * steadySpeed;
    const tauE = L / R;
    const tauM = b > 0 ? J / b : null;
    const samples = [];
    const steps = Math.round(DURATION / DT);
    let current = 0;
    let speed = 0;

    for (let index = 0; index <= steps; index += 1) {
      const time = index * DT;
      samples.push(Object.freeze({ time, currentA: current, speedRadPerS: speed }));
      const di = (V - R * current - KE * speed) / L;
      const dSpeed = (KT * current - b * speed - TL) / J;
      current += di * DT;
      speed += dSpeed * DT;
    }

    const finalSample = samples[samples.length - 1];
    const message =
      `Ideal DC motor with R = ${R.toFixed(1)} Î©, L = ${L.toFixed(1)} H, ` +
      `J = ${J.toFixed(3)} kgÂ·mÂ², b = ${b.toFixed(3)} NÂ·mÂ·s/rad, ` +
      `K_t = ${KT}, K_e = ${KE}, voltage ${V.toFixed(0)} V, load ${TL.toFixed(2)} NÂ·m. ` +
      `Omega/V = ${transferVoltage}; Omega/T_L = ${transferLoad}. ` +
      `L/R = ${tauE.toFixed(3)} s; J/b = ${tauM === null ? "undefined at b = 0" : `${tauM.toFixed(3)} s`}. ` +
      `Steady speed is ${steadySpeed.toFixed(3)} rad/s and the tachometer is ${tachometerV.toFixed(3)} V. ` +
      `The finite-step simulation ends at ${finalSample.speedRadPerS.toFixed(3)} rad/s. ` +
      "The voltage and load torque are applied as steps from rest; this is an illustrative model, not a controller design.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      resistanceOhm: R,
      inductanceH: L,
      inertiaKgM2: J,
      damping: b,
      voltageV: V,
      loadTorqueNm: TL,
      fixed: Object.freeze({ torqueConstant: KT, backEmfConstant: KE, tachometerGain: KS }),
      denominator,
      transferFunctionVoltage: transferVoltage,
      transferFunctionLoad: transferLoad,
      steadySpeed,
      tachometerV,
      electricalTimeConstant: tauE,
      mechanicalTimeConstant: tauM,
      durationS: DURATION,
      stepS: DT,
      samples: Object.freeze(samples),
      finalSample,
      message,
      checks: Object.freeze({
        backEmfAtSteady: KE * steadySpeed,
        loadTorqueSign: TL >= 0,
        finiteTimeConstants: tauM !== null,
        simulationFinite: Number.isFinite(finalSample.speedRadPerS),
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
    KT,
    KE,
    KS,
    normalizeSettings,
    analyze,
  });
});

