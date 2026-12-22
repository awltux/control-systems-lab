/*
 * App 12.1 — First-Order Time Constant
 * Deterministic reference model for a first-order step response.
 *
 * Model (zero initial output):
 *   y(t) = K * u * (1 - exp(-t / tau))
 *
 * Loaded directly by the browser and by the Node test suite.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FirstOrderModel = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const APP_ID = "12.1";
  const VERSION = "0.1.0";
  const FRACTION_AT_TIME_CONSTANT = 1 - Math.exp(-1);

  function validateParameters(params) {
    const errors = [];
    const source = params || {};

    if (!Number.isFinite(source.K) || source.K <= 0) {
      errors.push("K must be a finite number greater than 0.");
    }
    if (!Number.isFinite(source.tau) || source.tau <= 0) {
      errors.push("tau must be a finite number greater than 0.");
    }
    if (!Number.isFinite(source.u) || source.u <= 0) {
      errors.push("u must be a finite number greater than 0.");
    }

    return errors;
  }

  function assertValidParameters(params) {
    const errors = validateParameters(params);
    if (errors.length > 0) {
      throw new Error(errors.join(" "));
    }
  }

  function assertValidTime(t) {
    if (!Number.isFinite(t) || t < 0) {
      throw new Error("t must be a finite number greater than or equal to 0.");
    }
  }

  function finalValue(params) {
    assertValidParameters(params);
    return params.K * params.u;
  }

  function responseAtTime(params, t) {
    assertValidParameters(params);
    assertValidTime(t);
    return params.K * params.u * (1 - Math.exp(-t / params.tau));
  }

  function fractionAtTime(tau, t) {
    if (!Number.isFinite(tau) || tau <= 0) {
      throw new Error("tau must be a finite number greater than 0.");
    }
    assertValidTime(t);
    return 1 - Math.exp(-t / tau);
  }

  function responseAtTimeConstant(params) {
    assertValidParameters(params);
    return params.K * params.u * FRACTION_AT_TIME_CONSTANT;
  }

  function timeToFraction(tau, fraction) {
    if (!Number.isFinite(tau) || tau <= 0) {
      throw new Error("tau must be a finite number greater than 0.");
    }
    if (!Number.isFinite(fraction) || fraction <= 0 || fraction >= 1) {
      throw new Error("fraction must be greater than 0 and less than 1.");
    }
    return -tau * Math.log(1 - fraction);
  }

  function toleranceFor(params, toleranceFraction) {
    assertValidParameters(params);
    const fraction =
      Number.isFinite(toleranceFraction) && toleranceFraction > 0
        ? toleranceFraction
        : 0.02;
    return Math.max(0.01, fraction * Math.abs(finalValue(params)));
  }

  function isPredictionClose(params, t, answer, toleranceFraction) {
    assertValidParameters(params);
    assertValidTime(t);

    if (!Number.isFinite(answer)) {
      return false;
    }

    const expected = responseAtTime(params, t);
    const tolerance = toleranceFor(params, toleranceFraction);
    return Math.abs(answer - expected) <= tolerance;
  }

  return Object.freeze({
    APP_ID,
    VERSION,
    FRACTION_AT_TIME_CONSTANT,
    validateParameters,
    finalValue,
    responseAtTime,
    fractionAtTime,
    responseAtTimeConstant,
    timeToFraction,
    toleranceFor,
    isPredictionClose,
  });
});
