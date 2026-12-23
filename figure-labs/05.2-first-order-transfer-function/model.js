/*
 * Figure 5.2 experiment — First-order transfer functions
 *
 * A deterministic comparison of a first-order RC network and the Chapter 4
 * tank. The general form is G(s) = b / (s + a). The lab shows the pole-zero
 * map, inverse-Laplace step/impulse response, and a direct finite-step check.
 * It uses a pole rather than Chapter 12's time-constant landmarks.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure52Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-5.2";
  const VERSION = "0.1.0";
  const TITLE = "First-order transfer functions";
  const MODES = Object.freeze(["rc", "tank"]);
  const VIEWS = Object.freeze(["step", "impulse"]);
  const TANK_STEP_Q = 0.01;

  const LIMITS = Object.freeze({
    rcResistanceOhm: Object.freeze({ min: 1000, max: 10000, step: 1000 }),
    rcCapacitanceF: Object.freeze({ min: 0.00001, max: 0.0001, step: 0.00001 }),
    tankAreaM2: Object.freeze({ min: 1, max: 4, step: 0.1 }),
    tankLeakM2PerS: Object.freeze({ min: 0.02, max: 0.05, step: 0.005 }),
  });
  const RC_AXIS_DURATION_S =
    5 * LIMITS.rcResistanceOhm.max * LIMITS.rcCapacitanceF.max;
  const TANK_AXIS_DURATION_S =
    (5 * LIMITS.tankAreaM2.max) / LIMITS.tankLeakM2PerS.min;
  const RC_AXIS_A =
    1 / (LIMITS.rcResistanceOhm.min * LIMITS.rcCapacitanceF.min);
  const TANK_AXIS_A =
    LIMITS.tankLeakM2PerS.max / LIMITS.tankAreaM2.min;

  const DEFAULTS = Object.freeze({
    mode: "rc",
    rcResistanceOhm: 10000,
    rcCapacitanceF: 0.0001,
    tankAreaM2: 2,
    tankLeakM2PerS: 0.02,
    view: "step",
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 5.2",
      description: "The RC example: 10 kΩ, 100 μF, G(s) = 1/(s+1), with the pole at −1 s⁻¹.",
      settings: DEFAULTS,
    }),
    tank: Object.freeze({
      label: "Tank example",
      description: "The Chapter 4 tank: A = 2 m², k = 0.02 m²/s, G(s) = 1/(2s+0.02).",
      settings: Object.freeze({ ...DEFAULTS, mode: "tank" }),
    }),
    fastRC: Object.freeze({
      label: "Fast RC",
      description: "1 kΩ and 10 μF: a much faster pole farther left.",
      settings: Object.freeze({
        ...DEFAULTS,
        rcResistanceOhm: 1000,
        rcCapacitanceF: 0.00001,
      }),
    }),
    mediumRC: Object.freeze({
      label: "Medium RC",
      description: "5 kΩ and 50 μF: a pole between the fast and slow examples.",
      settings: Object.freeze({
        ...DEFAULTS,
        rcResistanceOhm: 5000,
        rcCapacitanceF: 0.00005,
      }),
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
    const mode = MODES.includes(source.mode) ? source.mode : DEFAULTS.mode;
    const view = VIEWS.includes(source.view) ? source.view : DEFAULTS.view;
    return {
      mode,
      rcResistanceOhm: clamp(
        numberOr(source.rcResistanceOhm, DEFAULTS.rcResistanceOhm),
        LIMITS.rcResistanceOhm.min,
        LIMITS.rcResistanceOhm.max,
      ),
      rcCapacitanceF: clamp(
        numberOr(source.rcCapacitanceF, DEFAULTS.rcCapacitanceF),
        LIMITS.rcCapacitanceF.min,
        LIMITS.rcCapacitanceF.max,
      ),
      tankAreaM2: clamp(
        numberOr(source.tankAreaM2, DEFAULTS.tankAreaM2),
        LIMITS.tankAreaM2.min,
        LIMITS.tankAreaM2.max,
      ),
      tankLeakM2PerS: clamp(
        numberOr(source.tankLeakM2PerS, DEFAULTS.tankLeakM2PerS),
        LIMITS.tankLeakM2PerS.min,
        LIMITS.tankLeakM2PerS.max,
      ),
      view,
    };
  }

  function modelFor(settings) {
    if (settings.mode === "tank") {
      const a = settings.tankLeakM2PerS / settings.tankAreaM2;
      const b = 1 / settings.tankAreaM2;
      return {
        a,
        b,
        stepInput: TANK_STEP_Q,
        outputUnit: "m",
        inputUnit: "m³/s",
        transferFunction: `1 / (${settings.tankAreaM2.toFixed(1)} s + ${settings.tankLeakM2PerS.toFixed(3)})`,
        reducedForm: `b/(s+a) with a=${a.toFixed(4)} s⁻¹, b=${b.toFixed(4)}`,
        title: "Tank",
        pole: -a,
        dcGain: b / a,
        stepFinal: (b / a) * TANK_STEP_Q,
        impulsePeak: b,
      };
    }
    const a = 1 / (settings.rcResistanceOhm * settings.rcCapacitanceF);
    const b = a;
    return {
      a,
      b,
      stepInput: 1,
      outputUnit: "V",
      inputUnit: "V",
      transferFunction: `1 / (${(
        settings.rcResistanceOhm * settings.rcCapacitanceF
      ).toFixed(3)} s + 1)`,
      reducedForm: `b/(s+a) with a=${a.toFixed(3)} s⁻¹, b=${b.toFixed(3)}`,
      title: "RC network",
      pole: -a,
      dcGain: 1,
      stepFinal: 1,
      impulsePeak: b,
    };
  }

  function inspect(input) {
    const settings = normalizeSettings(input);
    const model = modelFor(settings);
    const duration = 5 / model.a;
    const axisDurationS =
      settings.mode === "tank" ? TANK_AXIS_DURATION_S : RC_AXIS_DURATION_S;
    const axisA = settings.mode === "tank" ? TANK_AXIS_A : RC_AXIS_A;
    const dt = duration / 400;
    const samples = [];
    let direct = settings.view === "impulse" ? model.b : 0;

    for (let index = 0; index <= 400; index += 1) {
      const time = index * dt;
      const analytic =
        settings.view === "impulse"
          ? model.b * Math.exp(-model.a * time)
          : (model.b / model.a) *
            model.stepInput *
            (1 - Math.exp(-model.a * time));
      samples.push(
        Object.freeze({
          time,
          analytic,
          direct,
        }),
      );
      if (settings.view === "impulse") {
        direct += dt * (-model.a * direct);
      } else {
        direct +=
          dt *
          (-model.a * direct + model.b * model.stepInput);
      }
    }

    const finalSample = samples[samples.length - 1];
    const analyticFinal = finalSample.analytic;
    const directFinal = finalSample.direct;
    const message =
      `First-order ${model.title}. G(s) = ${model.transferFunction}, ` +
      `pole at ${model.pole.toFixed(4)} s⁻¹, no finite zero, strictly proper. ` +
      `DC gain ${model.dcGain.toFixed(3)} ${model.outputUnit}/${model.inputUnit}. ` +
      `${settings.view === "step" ? "Unit-step" : "Unit-impulse"} view: ` +
      `Laplace prediction at ${duration.toFixed(2)} s is ` +
      `${analyticFinal.toFixed(4)} ${model.outputUnit}, direct simulation is ` +
      `${directFinal.toFixed(4)} ${model.outputUnit}. ` +
      "This is a fixed illustrative first-order model, not a controller design.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      fixed: Object.freeze({
        tankStepQ: TANK_STEP_Q,
      }),
      mode: settings.mode,
      view: settings.view,
      ...model,
      durationS: duration,
      axisDurationS,
      axisA,
      stepS: dt,
      samples: Object.freeze(samples),
      finalSample,
      message,
      checks: Object.freeze({
        proper: true,
        strictlyProper: true,
        zeroCount: 0,
        directMatchesAnalytic: Math.abs(analyticFinal - directFinal) < 0.01 * Math.max(1, Math.abs(analyticFinal)),
      }),
    });
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    MODES,
    VIEWS,
    LIMITS,
    DEFAULTS,
    PRESETS,
    TANK_STEP_Q,
    normalizeSettings,
    inspect,
  });
});
