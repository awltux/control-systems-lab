/*
 * App 12.1 — frozen practice variants.
 *
 * These are publication-time artifacts. They do not change at runtime and are
 * covered by the test suite. The app recomputes their expected outputs with
 * the reference model; it does not store answers in this file.
 */
(function (root, factory) {
  "use strict";

  const variants = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = variants;
  }
  if (root) {
    root.FirstOrderVariants = variants;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  return [
    {
      id: "V1",
      title: "Tank level",
      context:
        "A tank level follows a first-order model after a pump-command step. The output starts at zero and settles toward K times u.",
      K: 2.0,
      tau: 4.0,
      u: 1.5,
      askTime: 4.0,
      hint:
        "At t = τ, the output has covered 1 − e⁻¹ ≈ 63.2% of its final change.",
    },
    {
      id: "V2",
      title: "Thermal zone",
      context:
        "A thermal zone is heated after a step change. The output starts at zero and approaches its new steady value.",
      K: 1.5,
      tau: 2.0,
      u: 2.0,
      askTime: 6.0,
      hint:
        "The asked time is 6 s, which is 3τ. At 3τ, about 95.0% of the change has occurred.",
    },
    {
      id: "V3",
      title: "Sensor lag",
      context:
        "A sensor reading follows a first-order lag after a sudden input change. The output starts at zero.",
      K: 2.5,
      tau: 3.0,
      u: 1.0,
      askTime: 1.5,
      hint:
        "The asked time is 1.5 s, which is 0.5τ. At 0.5τ, the fraction is 1 − e⁻⁰·⁵ ≈ 39.3%.",
    },
    {
      id: "V4",
      title: "Slow process",
      context:
        "A slow process responds to a step input. The output starts at zero and rises toward the final value.",
      K: 0.8,
      tau: 5.0,
      u: 1.0,
      askTime: 10.0,
      hint:
        "The asked time is 10 s, which is 2τ. At 2τ, about 86.5% of the change has occurred.",
    },
  ];
});
