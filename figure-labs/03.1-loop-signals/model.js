/*
 * Figure 3.1 experiment — The motor loop and its signals
 * A deterministic signal snapshot, not a dynamic simulation.
 *
 * The model compares the fixed 1000 rpm reference with the fixed 900 rpm
 * speed and treats selected faults as entry points or fixed, illustrative
 * corruptions. It never integrates a plant, chooses a controller gain, or
 * claims that the controller has acted.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure31Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-3.1";
  const VERSION = "0.1.0";
  const TITLE = "The motor loop and its signals";

  const LOOPS = Object.freeze(["closed", "open"]);
  const COMPARISONS = Object.freeze(["volts", "rpm"]);
  const FAULTS = Object.freeze([
    "none",
    "loadDisturbance",
    "tachometerNoise",
    "tachometerBias",
    "actuatorBias",
  ]);

  // Fixed snapshot values. The two 0.010 V/rpm scales make the volt and rpm
  // comparisons different views of the same physical shortfall.
  const FIXED = Object.freeze({
    referenceRpm: 1000,
    actualRpm: 900,
    physicalShortfallRpm: 100,
    referenceScalingVoltsPerRpm: 0.010,
    tachometerScalingVoltsPerRpm: 0.010,
    referenceVolts: 10.0,
    tachometerBaseVolts: 9.0,
    noiseSampleVolts: 0.2,
    biasVolts: 0.5,
  });

  const FAULT_INFO = Object.freeze({
    none: Object.freeze({
      key: "none",
      label: "No fault",
      entry: "none",
      entryLabel: "None",
      summary: "No signal corruption or unmeasured entry is selected.",
    }),
    loadDisturbance: Object.freeze({
      key: "loadDisturbance",
      label: "Load-torque disturbance",
      entry: "plant",
      entryLabel: "Plant",
      summary:
        "An unmeasured load-torque disturbance enters at the motor/conveyor plant.",
    }),
    tachometerNoise: Object.freeze({
      key: "tachometerNoise",
      label: "Tachometer noise (+0.2 V sample)",
      entry: "measurement",
      entryLabel: "Measurement (tachometer path)",
      summary:
        "An illustrative +0.2 V noise sample is added to the tachometer output.",
    }),
    tachometerBias: Object.freeze({
      key: "tachometerBias",
      label: "Tachometer bias (+0.5 V)",
      entry: "measurement",
      entryLabel: "Measurement (tachometer path)",
      summary:
        "An illustrative +0.5 V bias is added to the tachometer output.",
    }),
    actuatorBias: Object.freeze({
      key: "actuatorBias",
      label: "Actuator bias",
      entry: "actuator",
      entryLabel: "Drive actuator",
      summary:
        "An unmeasured actuator bias enters at the drive actuator, downstream of the controller.",
    }),
  });

  const DEFAULTS = Object.freeze({
    loop: "closed",
    comparison: "volts",
    fault: "none",
  });

  function preset(label, description, settings) {
    return Object.freeze({
      label,
      description,
      settings: Object.freeze({ ...DEFAULTS, ...settings }),
    });
  }

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 3.1",
      description:
        "Closed loop, volts comparison, no fault: 1000 rpm is scaled to 10.0 V and the 900 rpm tachometer signal returns as 9.0 V, giving a 1.0 V error. The physical shortfall is 100 rpm.",
      settings: DEFAULTS,
    }),
    unity: preset(
      "Unity comparison",
      "Compare 1000 rpm with 900 rpm directly: the error is 100 rpm, the same physical shortfall, because the reference and measurement are in comparable output units.",
      { comparison: "rpm" },
    ),
    openLoop: preset(
      "Open loop",
      "Remove the feedback/measurement path. The tachometer still exists, but no measurement returns, so no error is formed and the controller cannot see the 100 rpm shortfall.",
      { loop: "open" },
    ),
    tachometerNoise: preset(
      "Tachometer noise",
      "Closed loop, volts comparison, with an illustrative +0.2 V noise sample added to the 9.0 V tachometer output. The measurement becomes 9.2 V (920 rpm equivalent); actual speed is still 900 rpm.",
      { fault: "tachometerNoise" },
    ),
    tachometerBias: preset(
      "Tachometer bias",
      "Closed loop, volts comparison, with an illustrative +0.5 V bias added to the 9.0 V tachometer output. The measurement becomes 9.5 V (950 rpm equivalent); actual speed is still 900 rpm.",
      { fault: "tachometerBias" },
    ),
    actuatorBias: preset(
      "Actuator bias",
      "Closed loop, volts comparison, with an actuator-bias entry at the drive actuator. The bias is not measured; the static diagram shows the entry, and the separate time view uses an illustrative magnitude.",
      { fault: "actuatorBias" },
    ),
    loadDisturbance: preset(
      "Load disturbance",
      "Closed loop, volts comparison, with a load-torque disturbance entry at the plant. Feedback can see only the resulting speed; the static diagram shows the entry, and the separate time view uses an illustrative magnitude.",
      { fault: "loadDisturbance" },
    ),
  });

  function cleanNumber(value) {
    if (!Number.isFinite(value)) {
      return value;
    }
    return Math.round(value * 1000000) / 1000000;
  }

  function formatVolts(value) {
    return cleanNumber(value).toFixed(1) + " V";
  }

  function formatRpm(value) {
    const rounded = cleanNumber(value);
    if (Math.abs(rounded - Math.round(rounded)) < 0.000001) {
      return Math.round(rounded).toFixed(0) + " rpm";
    }
    return rounded.toFixed(1) + " rpm";
  }

  function indefinite(text) {
    return (/^(8|11|18)/.test(String(text)) ? "an " : "a ") + text;
  }

  function normalizeSettings(input) {
    const source = input && typeof input === "object" ? input : {};

    // All three settings are enumerations. A boolean, number, or unknown
    // string is invalid and falls back to the Figure 3.1 value.
    return {
      loop: LOOPS.includes(source.loop) ? source.loop : DEFAULTS.loop,
      comparison: COMPARISONS.includes(source.comparison)
        ? source.comparison
        : DEFAULTS.comparison,
      fault: FAULTS.includes(source.fault) ? source.fault : DEFAULTS.fault,
    };
  }

  function faultObservability(fault, loopClosed) {
    if (fault === "none" || !loopClosed) {
      return "none";
    }
    if (fault === "tachometerNoise" || fault === "tachometerBias") {
      return "direct";
    }
    return "indirect";
  }

  function faultMagnitude(fault) {
    if (fault === "tachometerNoise") {
      return Object.freeze({
        volts: FIXED.noiseSampleVolts,
        label: "+0.2 V noise sample",
        illustrative: true,
      });
    }
    if (fault === "tachometerBias") {
      return Object.freeze({
        volts: FIXED.biasVolts,
        label: "+0.5 V bias",
        illustrative: true,
      });
    }
    return null;
  }

  function faultNote(fault, loopClosed) {
    if (fault === "none") {
      return "No fault is selected.";
    }
    if (fault === "loadDisturbance") {
      return loopClosed
        ? "The controller cannot measure the load torque; it can observe only the resulting speed through the tachometer."
        : "The controller has no observation of the load torque or its effect while the loop is open.";
    }
    if (fault === "tachometerNoise") {
      return loopClosed
        ? "The corrupted measurement reaches the controller directly; feedback cannot tell the noise sample from a true speed change."
        : "The noise corrupts the tachometer output, but the measurement does not return to the controller while the loop is open.";
    }
    if (fault === "tachometerBias") {
      return loopClosed
        ? "The biased measurement reaches the controller directly; feedback cannot tell the bias from a true speed change."
        : "The bias corrupts the tachometer output, but the measurement does not return to the controller while the loop is open.";
    }
    if (fault === "actuatorBias") {
      return loopClosed
        ? "The actuator bias is downstream of the controller; only the resulting speed can be observed through the tachometer."
        : "The controller has no observation of the actuator bias or its effect while the loop is open.";
    }
    return "No fault is selected.";
  }

  function collectWarnings(context) {
    const warnings = [];
    const loopClosed = context.loopClosed;
    const fault = context.fault;
    const measurementVolts = context.measurementVolts;
    const measurementRpm = context.measurementRpm;

    if (!loopClosed) {
      warnings.push(
        "The feedback/measurement path is open: no measurement returns and no error is formed.",
      );
    }

    if (fault === "loadDisturbance") {
      warnings.push(
        loopClosed
          ? "The load-torque disturbance enters at the plant and is not measured. Feedback can see only its effect on speed."
          : "The load-torque disturbance enters at the plant, but the open loop gives the controller no observation of its effect.",
      );
    } else if (fault === "tachometerNoise") {
      warnings.push(
        `An illustrative +${FIXED.noiseSampleVolts.toFixed(1)} V noise sample makes the tachometer output ${formatVolts(measurementVolts)} instead of ${formatVolts(FIXED.tachometerBaseVolts)} (${formatRpm(measurementRpm)} equivalent). ` +
          (loopClosed
            ? "Feedback cannot distinguish the noise from a real speed change."
            : "The loop is open, so the controller does not receive the corrupted measurement."),
      );
    } else if (fault === "tachometerBias") {
      warnings.push(
        `An illustrative +${FIXED.biasVolts.toFixed(1)} V bias makes the tachometer output ${formatVolts(measurementVolts)} instead of ${formatVolts(FIXED.tachometerBaseVolts)} (${formatRpm(measurementRpm)} equivalent). ` +
          (loopClosed
            ? "Feedback cannot distinguish the bias from a real speed change."
            : "The loop is open, so the controller does not receive the biased measurement."),
      );
    } else if (fault === "actuatorBias") {
      warnings.push(
        loopClosed
          ? "The actuator bias enters at the drive actuator, downstream of the controller. Feedback can see only the resulting speed, not the bias itself."
          : "The actuator bias enters at the drive actuator, but the open loop gives the controller no observation of its effect.",
      );
    }

    return warnings;
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const loop = settings.loop;
    const comparisonMode = settings.comparison;
    const fault = settings.fault;
    const loopClosed = loop === "closed";
    const unity = comparisonMode === "rpm";
    const nonUnity = comparisonMode === "volts";

    const noiseVolts = fault === "tachometerNoise" ? FIXED.noiseSampleVolts : 0;
    const biasVolts = fault === "tachometerBias" ? FIXED.biasVolts : 0;
    const measurementVolts = cleanNumber(
      FIXED.tachometerBaseVolts + noiseVolts + biasVolts,
    );
    const measurementRpm = cleanNumber(
      measurementVolts / FIXED.tachometerScalingVoltsPerRpm,
    );
    const referenceVolts = cleanNumber(FIXED.referenceVolts);
    const referenceRpm = FIXED.referenceRpm;
    const referenceComparisonValue = unity ? referenceRpm : referenceVolts;
    const measurementComparisonValue = unity ? measurementRpm : measurementVolts;
    const errorVolts = cleanNumber(referenceVolts - measurementVolts);
    const errorRpm = cleanNumber(referenceRpm - measurementRpm);
    const errorComparisonValue = unity ? errorRpm : errorVolts;

    const measurement = {
      connected: loopClosed,
      volts: measurementVolts,
      rpm: measurementRpm,
      value: measurementComparisonValue,
      unit: unity ? "rpm" : "V",
      comparisonValue: loopClosed ? measurementComparisonValue : null,
      noiseVolts,
      biasVolts,
      corrupted: fault === "tachometerNoise" || fault === "tachometerBias",
    };

    const error = {
      present: loopClosed,
      value: loopClosed ? errorComparisonValue : null,
      unit: unity ? "rpm" : "V",
      volts: loopClosed ? errorVolts : null,
      rpm: loopClosed ? errorRpm : null,
      referenceValue: referenceComparisonValue,
      measurementValue: loopClosed ? measurementComparisonValue : null,
    };

    const comparison = Object.freeze({
      mode: comparisonMode,
      unit: unity ? "rpm" : "V",
      unity,
      nonUnity,
      referenceValue: referenceComparisonValue,
      measurementValue: measurementComparisonValue,
      errorValue: loopClosed ? errorComparisonValue : null,
      scalingVoltsPerRpm: FIXED.referenceScalingVoltsPerRpm,
      description: unity
        ? "RPM comparison uses comparable output units: 1000 rpm is compared with 900 rpm, so the error is 100 rpm and matches the physical shortfall."
        : "Volts comparison is non-unity: 10.0 V is compared with 9.0 V, so the error is 1.0 V while the physical shortfall is 100 rpm.",
    });

    const faultInfo = {
      ...FAULT_INFO[fault],
      active: fault !== "none",
      observability: faultObservability(fault, loopClosed),
      observable: faultObservability(fault, loopClosed) !== "none",
      distinguishable: false,
      magnitude: faultMagnitude(fault),
      magnitudeLabel:
        fault === "tachometerNoise"
          ? "+0.2 V illustrative noise sample"
          : fault === "tachometerBias"
            ? "+0.5 V illustrative bias"
            : "not specified",
      note: faultNote(fault, loopClosed),
    };

    const physicalShortfall = Object.freeze({
      value: FIXED.physicalShortfallRpm,
      unit: "rpm",
      rpm: FIXED.physicalShortfallRpm,
      referenceRpm,
      actualRpm: FIXED.actualRpm,
    });

    const reference = Object.freeze({
      value: referenceComparisonValue,
      unit: unity ? "rpm" : "V",
      rpm: referenceRpm,
      volts: referenceVolts,
      scalingVoltsPerRpm: FIXED.referenceScalingVoltsPerRpm,
      comparisonValue: referenceComparisonValue,
    });

    const actual = Object.freeze({
      value: FIXED.actualRpm,
      unit: "rpm",
      rpm: FIXED.actualRpm,
      sensorBaseVolts: FIXED.tachometerBaseVolts,
    });

    const signals = {
      reference: {
        label: "Reference speed",
        rpm: referenceRpm,
        volts: referenceVolts,
      },
      measurement: {
        label: "Measurement (at the summing junction)",
        connected: loopClosed,
        volts: measurementVolts,
        rpm: measurementRpm,
        value: loopClosed ? measurementComparisonValue : null,
        unit: unity ? "rpm" : "V",
      },
      error: {
        label: "Error (reference − measurement)",
        present: loopClosed,
        value: loopClosed ? errorComparisonValue : null,
        unit: unity ? "rpm" : "V",
        volts: loopClosed ? errorVolts : null,
        rpm: loopClosed ? errorRpm : null,
      },
      control: {
        label: "Control (controller output)",
        value: null,
        unit: null,
        status: "Not specified",
        note: "The controller is a block only; no gain or controller rule is chosen.",
      },
      actuatorOutput: {
        label: "Actuator output",
        value: null,
        unit: null,
        status: "Not specified",
        note: "No actuator model or time response is included.",
      },
      plantOutput: {
        label: "Plant output (actual speed)",
        value: FIXED.actualRpm,
        unit: "rpm",
      },
      disturbance: {
        label: "Load disturbance",
        active: fault === "loadDisturbance",
        value: fault === "loadDisturbance" ? "Entry at plant" : "Shown, not active",
        unit: null,
        note: "Magnitude is not specified in the diagram; the separate time view is illustrative.",
      },
      noise: {
        label: "Tachometer noise",
        active: fault === "tachometerNoise",
        value: noiseVolts,
        unit: "V",
        note:
          fault === "tachometerNoise"
            ? "Illustrative +0.2 V sample; actual speed remains 900 rpm."
            : "No active noise sample.",
      },
      bias: {
        label: "Tachometer bias",
        active: fault === "tachometerBias",
        value: biasVolts,
        unit: "V",
        note:
          fault === "tachometerBias"
            ? "Illustrative +0.5 V bias; actual speed remains 900 rpm."
            : "No active bias.",
      },
      actuatorBias: {
        label: "Actuator bias",
        active: fault === "actuatorBias",
        value: fault === "actuatorBias" ? "Entry at actuator" : "Shown, not active",
        unit: null,
        note: "Magnitude is not specified in the diagram; the separate time view is illustrative.",
      },
    };

    const checks = {
      snapshotOnly: true,
      dynamicSimulation: false,
      controllerHasActed: false,
      newSteadyStateClaimed: false,
      closedLoop: loopClosed,
      measurementPathPresent: loopClosed,
      errorFormed: loopClosed,
      unityComparison: unity,
      nonUnityComparison: nonUnity,
      faultActive: fault !== "none",
      loadDisturbanceEntry: fault === "loadDisturbance",
      tachometerNoiseEntry: fault === "tachometerNoise",
      tachometerBiasEntry: fault === "tachometerBias",
      actuatorBiasEntry: fault === "actuatorBias",
      controllerCanObserveFault: faultInfo.observable,
      feedbackCanDistinguishFault: faultInfo.distinguishable,
    };

    const referenceText = unity
      ? formatRpm(referenceRpm)
      : formatVolts(referenceVolts);
    const measurementText = unity
      ? formatRpm(measurementRpm)
      : formatVolts(measurementVolts);
    const errorText = unity
      ? formatRpm(errorComparisonValue)
      : formatVolts(errorComparisonValue);

    let controllerSees;
    if (loopClosed) {
      controllerSees = `The controller sees ${indefinite(errorText)} summing-junction error from the ${referenceText} reference and the ${measurementText} measurement.`;
      if (fault === "tachometerNoise") {
        controllerSees +=
          " The measurement includes the illustrative +0.2 V noise sample.";
      } else if (fault === "tachometerBias") {
        controllerSees +=
          " The measurement includes the illustrative +0.5 V bias.";
      }
      controllerSees +=
        " The controller output is not specified: the controller is drawn as a block with no gain or rule.";
    } else {
      controllerSees = `The controller sees no measurement and no error because the feedback path is open; the reference is still ${referenceText}.`;
    }

    const physical =
      fault === "tachometerNoise" || fault === "tachometerBias"
        ? `The corruption changes the measurement, not the actual speed: actual speed remains ${formatRpm(FIXED.actualRpm)} against the ${formatRpm(referenceRpm)} reference, so the physical shortfall is ${formatRpm(FIXED.physicalShortfallRpm)}.`
        : `Actual speed is ${formatRpm(FIXED.actualRpm)} against the ${formatRpm(referenceRpm)} reference, so the physical shortfall is ${formatRpm(FIXED.physicalShortfallRpm)}.`;

    let faultEntry;
    if (fault === "none") {
      faultEntry =
        "No fault is selected. The load-torque, tachometer-noise, tachometer-bias, and actuator-bias entry points are drawn for context.";
    } else if (fault === "loadDisturbance") {
      faultEntry =
        "The load-torque disturbance enters at the motor/conveyor plant; its magnitude is not specified in this snapshot.";
    } else if (fault === "tachometerNoise") {
      faultEntry = `The illustrative +0.2 V noise sample enters the tachometer/measurement path: the tachometer output is ${formatVolts(measurementVolts)} (equivalent to ${formatRpm(measurementRpm)}).`;
    } else if (fault === "tachometerBias") {
      faultEntry = `The illustrative +0.5 V bias enters the tachometer/measurement path: the tachometer output is ${formatVolts(measurementVolts)} (equivalent to ${formatRpm(measurementRpm)}).`;
    } else {
      faultEntry =
        "The actuator bias enters at the drive actuator, downstream of the controller; its magnitude is not specified in this snapshot.";
    }

    let feedbackLimit;
    if (!loopClosed) {
      feedbackLimit =
        "The loop is open, so the controller cannot observe the physical shortfall or the fault; feedback cannot distinguish anything in this snapshot.";
    } else if (
      fault === "tachometerNoise" ||
      fault === "tachometerBias"
    ) {
      feedbackLimit =
        "Because the corruption enters the measurement path, the controller cannot distinguish it from a real speed change; feedback alone cannot separate the two.";
    } else if (fault === "loadDisturbance") {
      feedbackLimit =
        "Feedback sees only the resulting speed, so it cannot distinguish the load torque from another cause of the same shortfall.";
    } else if (fault === "actuatorBias") {
      feedbackLimit =
        "Feedback sees only the resulting speed, so it cannot distinguish the actuator bias from another cause of the same shortfall.";
    } else {
      feedbackLimit =
        "Feedback can show the speed through the tachometer, but it cannot distinguish a true speed shortfall from a measurement corruption or an unmeasured plant or actuator fault.";
    }

    const snapshot =
      "The diagram is a signal snapshot; the separate illustrative time view is not a controller design.";

    const statusParts = {
      controllerSees,
      physical,
      faultEntry,
      feedbackLimit,
      snapshot,
    };
    const status = [
      controllerSees,
      physical,
      faultEntry,
      feedbackLimit,
      snapshot,
    ].join(" ");

    let message;
    const comparisonWord = unity ? "rpm" : "volts";
    if (!loopClosed) {
      message =
        `Open loop, ${comparisonWord} comparison: the measurement path is absent, so no error is formed. ` +
        `Actual speed is ${formatRpm(FIXED.actualRpm)} against the ${formatRpm(referenceRpm)} reference, a ${formatRpm(FIXED.physicalShortfallRpm)} physical shortfall. ` +
        (fault === "none"
          ? "The controller cannot see the shortfall. "
          : `The ${faultInfo.label.toLowerCase()} is shown at its entry point, but the open loop gives the controller no observation of it. `) +
        "The diagram is a snapshot; the separate time view is illustrative.";
    } else if (fault === "none") {
      message =
        `Closed loop, ${comparisonWord} comparison: the controller sees ${indefinite(errorText)} error from the ${referenceText} reference and the ${measurementText} measurement. ` +
        `Actual speed is ${formatRpm(FIXED.actualRpm)}, a ${formatRpm(FIXED.physicalShortfallRpm)} physical shortfall; the diagram is a snapshot and the separate time view is illustrative.`;
    } else if (fault === "tachometerNoise") {
      message =
        `Closed loop, ${comparisonWord} comparison: the illustrative +0.2 V noise sample makes the measurement ${measurementText}, so the controller sees ${indefinite(errorText)} error. ` +
        `Actual speed remains ${formatRpm(FIXED.actualRpm)}, a ${formatRpm(FIXED.physicalShortfallRpm)} physical shortfall; feedback cannot distinguish the noise from a real speed change. The diagram is a snapshot; the separate time view is illustrative.`;
    } else if (fault === "tachometerBias") {
      message =
        `Closed loop, ${comparisonWord} comparison: the illustrative +0.5 V bias makes the measurement ${measurementText}, so the controller sees ${indefinite(errorText)} error. ` +
        `Actual speed remains ${formatRpm(FIXED.actualRpm)}, a ${formatRpm(FIXED.physicalShortfallRpm)} physical shortfall; feedback cannot distinguish the bias from a real speed change. The diagram is a snapshot; the separate time view is illustrative.`;
    } else if (fault === "loadDisturbance") {
      message =
        `Closed loop, ${comparisonWord} comparison: the load-torque disturbance enters at the plant. The controller still sees ${indefinite(errorText)} error, but cannot measure the load torque; feedback sees only the resulting speed. ` +
        `Actual speed remains ${formatRpm(FIXED.actualRpm)}, a ${formatRpm(FIXED.physicalShortfallRpm)} physical shortfall; the diagram is a snapshot and the separate time view is illustrative.`;
    } else {
      message =
        `Closed loop, ${comparisonWord} comparison: the actuator bias enters at the drive actuator. The controller still sees ${indefinite(errorText)} error, but cannot measure the bias; feedback sees only the resulting speed. ` +
        `Actual speed remains ${formatRpm(FIXED.actualRpm)}, a ${formatRpm(FIXED.physicalShortfallRpm)} physical shortfall; the diagram is a snapshot and the separate time view is illustrative.`;
    }

    const warnings = collectWarnings({
      loopClosed,
      fault,
      measurementVolts,
      measurementRpm,
    });

    return {
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      loop,
      loopClosed,
      comparisonMode,
      unity,
      nonUnity,
      comparison,
      reference,
      actual,
      measurement,
      error,
      physicalShortfall,
      fault,
      faultInfo,
      faultEntry: faultInfo.entry,
      faultObservable: faultInfo.observable,
      faultDistinguishable: faultInfo.distinguishable,
      signals,
      checks,
      warnings,
      statusParts,
      status,
      message,
    };
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    LOOPS,
    COMPARISONS,
    FAULTS,
    FAULT_INFO,
    FIXED,
    DEFAULTS,
    PRESETS,
    normalizeSettings,
    analyze,
  });
});
