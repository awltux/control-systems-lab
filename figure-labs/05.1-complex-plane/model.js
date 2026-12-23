/*
 * Figure 5.1 experiment — Complex numbers as magnitude and phase
 *
 * A deterministic complex-plane explorer. It shows z = a + jb, its polar
 * form, and the rotated vector jz. It is not a frequency-response or
 * controller-design tool.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure51Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-5.1";
  const VERSION = "0.1.0";
  const TITLE = "Complex numbers as magnitude and phase";
  const LIMITS = Object.freeze({
    real: Object.freeze({ min: -5, max: 5, step: 0.1 }),
    imag: Object.freeze({ min: -5, max: 5, step: 0.1 }),
  });
  const DEFAULTS = Object.freeze({ real: 3, imag: 2 });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 5.1",
      description: "The book example z = 3 + 2j and its 90-degree rotation jz.",
      settings: DEFAULTS,
    }),
    onePlusJ: Object.freeze({
      label: "1 + j",
      description: "Magnitude √2 and phase 45°.",
      settings: Object.freeze({ real: 1, imag: 1 }),
    }),
    negative: Object.freeze({
      label: "-2 + j",
      description: "A vector in quadrant II.",
      settings: Object.freeze({ real: -2, imag: 1 }),
    }),
    oneMinusJ: Object.freeze({
      label: "1 - j",
      description: "A vector in quadrant IV with phase -45°.",
      settings: Object.freeze({ real: 1, imag: -1 }),
    }),
    pureImag: Object.freeze({
      label: "2j",
      description: "A pure imaginary vector with phase 90°.",
      settings: Object.freeze({ real: 0, imag: 2 }),
    }),
  });

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function numberOr(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  function cleanZero(value) {
    return value === 0 ? 0 : value;
  }

  function normalizeSettings(input) {
    const source = input || {};
    return {
      real: clamp(numberOr(source.real, DEFAULTS.real), LIMITS.real.min, LIMITS.real.max),
      imag: clamp(numberOr(source.imag, DEFAULTS.imag), LIMITS.imag.min, LIMITS.imag.max),
    };
  }

  function quadrantFor(real, imag) {
    if (real === 0 && imag === 0) {
      return "origin";
    }
    if (imag === 0) {
      return real > 0 ? "positive real axis" : "negative real axis";
    }
    if (real === 0) {
      return imag > 0 ? "positive imaginary axis" : "negative imaginary axis";
    }
    if (real > 0 && imag > 0) {
      return "I";
    }
    if (real < 0 && imag > 0) {
      return "II";
    }
    if (real < 0 && imag < 0) {
      return "III";
    }
    return "IV";
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const real = cleanZero(settings.real);
    const imag = cleanZero(settings.imag);
    const magnitude = Math.hypot(real, imag);
    const origin = magnitude === 0;
    const phaseDeg = origin
      ? null
      : (Math.atan2(imag, real) * 180) / Math.PI;
    const quadrant = quadrantFor(real, imag);
    const jz = Object.freeze({
      real: cleanZero(-imag),
      imag: cleanZero(real),
    });
    const conjugate = Object.freeze({ real, imag: cleanZero(-imag) });
    const phaseText = origin
      ? "undefined at the origin"
      : `${phaseDeg.toFixed(2)}°`;
    const message =
      `Complex number z = ${real.toFixed(1)} + ${imag.toFixed(1)}j. ` +
      `Magnitude |z| = ${magnitude.toFixed(3)}. Phase = ${phaseText}. ` +
      `Quadrant: ${quadrant}. ` +
      `Multiplying by j gives jz = ${jz.real.toFixed(1)} + ${jz.imag.toFixed(1)}j; ` +
      "this is a 90° counterclockwise rotation with the same magnitude. " +
      "This is a complex-number illustration, not a controller or frequency-response model.";

    return Object.freeze({
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      real,
      imag,
      magnitude,
      phaseDeg,
      phaseText,
      quadrant,
      polar: origin
        ? "0"
        : `${magnitude.toFixed(3)} ∠ ${phaseDeg.toFixed(2)}°`,
      jz,
      conjugate,
      message,
      checks: Object.freeze({
        atOrigin: origin,
        phaseDefined: !origin,
        magnitudePositive: magnitude > 0,
        jzRotated: Math.abs(jz.real + imag) < 1e-9 && Math.abs(jz.imag - real) < 1e-9,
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
