/*
 * Figure 12.1 experiment — The first-order step response
 * Deterministic wrapper around the App 12.1 v0.1.0 analytic model.
 *
 * The lab adds normalised/absolute views, landmarks, the initial tangent,
 * and a time marker. It does not add noise, a second lag, or a controller.
 */
(function (root, factory) {
  "use strict";

  const appModel =
    root && root.FirstOrderModel
      ? root.FirstOrderModel
      : typeof require === "function"
        ? require("../../apps/12.1-first-order-time-constant/model.js")
        : null;
  const api = factory(appModel);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure121Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (appModel) {
  "use strict";

  if (!appModel || typeof appModel.responseAtTime !== "function") {
    throw new Error("Figure 12.1 needs the App 12.1 model loaded first.");
  }

  const MODEL_ID = "fig-12.1";
  const VERSION = "0.1.0";
  const TITLE = "The first-order step response";
  const SOURCE_APP = Object.freeze({
    id: appModel.APP_ID,
    version: appModel.VERSION,
  });

  const VIEWS = Object.freeze(["normalised", "absolute"]);
  const FRACTION_AT_TAU = appModel.FRACTION_AT_TIME_CONSTANT;
  const FRACTION_AT_THREE_TAU = 1 - Math.exp(-3);
  const TIME_95_MULTIPLE = -Math.log(0.05);

  const LIMITS = Object.freeze({
    K: Object.freeze({ min: 0.5, max: 2.5, step: 0.1 }),
    u: Object.freeze({ min: 0.5, max: 2.0, step: 0.1 }),
    tau: Object.freeze({ min: 1, max: 8, step: 0.5 }),
    markerTau: Object.freeze({ min: 0, max: 5, step: 0.1 }),
  });

  const DEFAULTS = Object.freeze({
    K: 1.0,
    u: 1.0,
    tau: 1.0,
    markerTau: 1.0,
    view: "normalised",
    showTangent: true,
    showFinal: true,
    showLandmarks: true,
    showMarker: true,
  });

  // One fixed scale for every absolute response, based on the full slider
  // ranges. The axes do not rescale when K, u, or tau changes.
  const ABSOLUTE_AXIS = Object.freeze({
    xMax: 5 * LIMITS.tau.max,
    yMax: LIMITS.K.max * LIMITS.u.max,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 12.1",
      description:
        "The normalised shape with the 63.2% and 95% landmarks and the initial tangent.",
      settings: DEFAULTS,
    }),
    appExample: Object.freeze({
      label: "App 12.1 example",
      description:
        "The practice app's example: K = 2.0, u = 1.5, tau = 4.0 s, final change 3.0.",
      settings: Object.freeze({
        ...DEFAULTS,
        K: 2.0,
        u: 1.5,
        tau: 4.0,
        view: "absolute",
      }),
    }),
    doubleGain: Object.freeze({
      label: "Double K",
      description: "Double the gain and keep the same step and time constant.",
      settings: Object.freeze({
        ...DEFAULTS,
        K: 2.0,
        view: "absolute",
      }),
    }),
    doubleStep: Object.freeze({
      label: "Double u",
      description: "Double the step and keep the same gain and time constant.",
      settings: Object.freeze({
        ...DEFAULTS,
        u: 2.0,
        view: "absolute",
      }),
    }),
    slow: Object.freeze({
      label: "Slow process",
      description: "A larger time constant: the final change is unchanged but the landmarks move later.",
      settings: Object.freeze({
        ...DEFAULTS,
        tau: 6.0,
        view: "absolute",
      }),
    }),
  });

  function numberOr(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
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

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function normalizeSettings(input) {
    const source = input || {};
    const view = VIEWS.includes(source.view) ? source.view : DEFAULTS.view;

    return {
      K: clamp(numberOr(source.K, DEFAULTS.K), LIMITS.K.min, LIMITS.K.max),
      u: clamp(numberOr(source.u, DEFAULTS.u), LIMITS.u.min, LIMITS.u.max),
      tau: clamp(
        numberOr(source.tau, DEFAULTS.tau),
        LIMITS.tau.min,
        LIMITS.tau.max,
      ),
      markerTau: clamp(
        numberOr(source.markerTau, DEFAULTS.markerTau),
        LIMITS.markerTau.min,
        LIMITS.markerTau.max,
      ),
      view,
      showTangent: booleanOr(source.showTangent, DEFAULTS.showTangent),
      showFinal: booleanOr(source.showFinal, DEFAULTS.showFinal),
      showLandmarks: booleanOr(source.showLandmarks, DEFAULTS.showLandmarks),
      showMarker: booleanOr(source.showMarker, DEFAULTS.showMarker),
    };
  }

  function curveFor(settings, finalChange) {
    const points = [];
    const samples = 120;

    for (let index = 0; index <= samples; index += 1) {
      const tauMultiple = (5 * index) / samples;
      const t = tauMultiple * settings.tau;
      const fraction = appModel.fractionAtTime(settings.tau, t);
      points.push(
        Object.freeze({
          tauMultiple,
          t,
          fraction,
          value: fraction * finalChange,
        }),
      );
    }

    return Object.freeze(points);
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const { K, u, tau, markerTau, view } = settings;
    const finalChange = appModel.finalValue({ K, u, tau });
    const markerTime = markerTau * tau;
    const markerFraction = appModel.fractionAtTime(tau, markerTime);
    const time95 = appModel.timeToFraction(tau, 0.95);
    const curve = curveFor(settings, finalChange);

    return {
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      sourceApp: SOURCE_APP,
      settings,
      view,
      finalChange,
      marker: {
        tauMultiple: markerTau,
        time: markerTime,
        fraction: markerFraction,
        value: finalChange * markerFraction,
      },
      landmarks: {
        tau: {
          key: "tau",
          tauMultiple: 1,
          time: tau,
          fraction: FRACTION_AT_TAU,
          value: finalChange * FRACTION_AT_TAU,
        },
        threeTau: {
          key: "threeTau",
          tauMultiple: 3,
          time: 3 * tau,
          fraction: FRACTION_AT_THREE_TAU,
          value: finalChange * FRACTION_AT_THREE_TAU,
        },
        ninetyFive: {
          key: "ninetyFive",
          tauMultiple: TIME_95_MULTIPLE,
          time: time95,
          fraction: 0.95,
          value: 0.95 * finalChange,
        },
      },
      time95,
      tangent: {
        slope: finalChange / tau,
        endTime: tau,
        endValue: finalChange,
      },
      curve,
      xMax: view === "normalised" ? 5 : ABSOLUTE_AXIS.xMax,
      yMax: view === "normalised" ? 1 : ABSOLUTE_AXIS.yMax,
      message:
        `At t = τ the response has covered 63.2% of the final change; at 3τ, 95.0%. ` +
        `The exact 95% time is ${TIME_95_MULTIPLE.toFixed(4)}τ. ` +
        (view === "normalised"
          ? "In the normalised view, K, u, and τ are hidden because they do not change the shape."
          : `The absolute view uses fixed axes of 0–${ABSOLUTE_AXIS.xMax} s and 0–${ABSOLUTE_AXIS.yMax.toFixed(1)} output units, with Ku = ${finalChange.toFixed(2)} and τ = ${tau.toFixed(1)} s.`),
    };
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    SOURCE_APP,
    VIEWS,
    LIMITS,
    DEFAULTS,
    ABSOLUTE_AXIS,
    PRESETS,
    FRACTION_AT_TAU,
    FRACTION_AT_THREE_TAU,
    TIME_95_MULTIPLE,
    normalizeSettings,
    analyze,
  });
});
