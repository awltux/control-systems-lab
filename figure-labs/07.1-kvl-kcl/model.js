/*
 * Figure 7.1 experiment — KVL and KCL
 *
 * A deterministic DC resistive two-branch network. It demonstrates Kirchhoff's
 * voltage law around two loops and Kirchhoff's current law at the shared node.
 */
(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure71KvlKclModel = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-7.1";
  const VERSION = "0.1.0";
  const TITLE = "KVL and KCL";

  const LIMITS = Object.freeze({
    sourceVoltageV: Object.freeze({ min: 1, max: 24, step: 1 }),
    seriesResistanceOhm: Object.freeze({ min: 1, max: 10, step: 1 }),
    branch2ResistanceOhm: Object.freeze({ min: 1, max: 10, step: 1 }),
    branch3ResistanceOhm: Object.freeze({ min: 1, max: 10, step: 1 }),
  });

  const DEFAULTS = Object.freeze({
    sourceVoltageV: 12,
    seriesResistanceOhm: 2,
    branch2ResistanceOhm: 3,
    branch3ResistanceOhm: 5,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 7.1",
      description: "12 V source, R1 = 2 Ω, R2 = 3 Ω, R3 = 5 Ω.",
      settings: DEFAULTS,
    }),
    balancedBranches: Object.freeze({
      label: "Balanced branches",
      description: "R2 = R3 = 4 Ω; the node divides the current equally.",
      settings: Object.freeze({ ...DEFAULTS, branch2ResistanceOhm: 4, branch3ResistanceOhm: 4 }),
    }),
    unequalBranches: Object.freeze({
      label: "Unequal branches",
      description: "R2 = 2 Ω and R3 = 8 Ω; the branch currents differ.",
      settings: Object.freeze({ ...DEFAULTS, branch2ResistanceOhm: 2, branch3ResistanceOhm: 8 }),
    }),
    highSeries: Object.freeze({
      label: "High series resistance",
      description: "R1 = 8 Ω; more voltage drops in the series element.",
      settings: Object.freeze({ ...DEFAULTS, seriesResistanceOhm: 8 }),
    }),
    lowBranches: Object.freeze({
      label: "Low branch resistances",
      description: "R2 = 2 Ω and R3 = 3 Ω; larger branch currents.",
      settings: Object.freeze({ ...DEFAULTS, branch2ResistanceOhm: 2, branch3ResistanceOhm: 3 }),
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
      sourceVoltageV: clamp(
        numberOr(source.sourceVoltageV, DEFAULTS.sourceVoltageV),
        LIMITS.sourceVoltageV.min,
        LIMITS.sourceVoltageV.max,
      ),
      seriesResistanceOhm: clamp(
        numberOr(source.seriesResistanceOhm, DEFAULTS.seriesResistanceOhm),
        LIMITS.seriesResistanceOhm.min,
        LIMITS.seriesResistanceOhm.max,
      ),
      branch2ResistanceOhm: clamp(
        numberOr(source.branch2ResistanceOhm, DEFAULTS.branch2ResistanceOhm),
        LIMITS.branch2ResistanceOhm.min,
        LIMITS.branch2ResistanceOhm.max,
      ),
      branch3ResistanceOhm: clamp(
        numberOr(source.branch3ResistanceOhm, DEFAULTS.branch3ResistanceOhm),
        LIMITS.branch3ResistanceOhm.min,
        LIMITS.branch3ResistanceOhm.max,
      ),
    };
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const Vs = settings.sourceVoltageV;
    const R1 = settings.seriesResistanceOhm;
    const R2 = settings.branch2ResistanceOhm;
    const R3 = settings.branch3ResistanceOhm;
    const parallel = (R2 * R3) / (R2 + R3);
    const total = R1 + parallel;
    const i1 = Vs / total;
    const nodeV = i1 * parallel;
    const i2 = nodeV / R2;
    const i3 = nodeV / R3;
    const vR1 = i1 * R1;
    const vR2 = nodeV;
    const vR3 = nodeV;
    const kclResidual = i1 - i2 - i3;
    const kvl1Residual = Vs - vR1 - vR2;
    const kvl2Residual = Vs - vR1 - vR3;
    const kvlOuterResidual = vR2 - vR3;
    const message =
      `DC resistive network with Vs = ${Vs.toFixed(1)} V, R1 = ${R1.toFixed(1)} Ω, ` +
      `R2 = ${R2.toFixed(1)} Ω, and R3 = ${R3.toFixed(1)} Ω. ` +
      `The parallel branch is ${parallel.toFixed(3)} Ω, the node voltage is ` +
      `${nodeV.toFixed(3)} V, and the currents are i1 = ${i1.toFixed(3)} A, ` +
      `i2 = ${i2.toFixed(3)} A, i3 = ${i3.toFixed(3)} A. ` +
      `KCL at the node gives i1 - i2 - i3 = ${kclResidual.toFixed(6)} A. ` +
      `KVL gives Vs - vR1 - vR2 = ${kvl1Residual.toFixed(6)} V and ` +
      `Vs - vR1 - vR3 = ${kvl2Residual.toFixed(6)} V. ` +
      "This is an illustrative DC resistive network, not a controller design.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      sourceVoltageV: Vs,
      seriesResistanceOhm: R1,
      branch2ResistanceOhm: R2,
      branch3ResistanceOhm: R3,
      parallelResistanceOhm: parallel,
      totalResistanceOhm: total,
      nodeVoltageV: nodeV,
      branchCurrentsA: Object.freeze({ i1, i2, i3 }),
      resistorVoltagesV: Object.freeze({ vR1, vR2, vR3 }),
      kclResidual,
      kvl1Residual,
      kvl2Residual,
      kvlOuterResidual,
      message,
      checks: Object.freeze({
        kclBalanced: Math.abs(kclResidual) < 1e-9,
        kvl1Balanced: Math.abs(kvl1Residual) < 1e-9,
        kvl2Balanced: Math.abs(kvl2Residual) < 1e-9,
        outerLoopBalanced: Math.abs(kvlOuterResidual) < 1e-9,
        positiveCurrents: i1 > 0 && i2 > 0 && i3 > 0,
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
    normalizeSettings,
    analyze,
  });
});
