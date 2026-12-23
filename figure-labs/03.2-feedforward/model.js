/*
 * Figure 3.2 experiment — Feedback and feedforward
 * A deterministic topology check for the greenhouse example.
 *
 * It reports which paths are active, whether the measured door opening is
 * covered by feedforward, what remains for feedback, and the warnings. It
 * never simulates a time response or adds controller gains.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure32Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-3.2";
  const VERSION = "0.1.0";
  const TITLE = "Feedback and feedforward";

  const FEEDFORWARD_SIGNS = Object.freeze(["correct", "reversed"]);

  const COMPONENTS = Object.freeze([
    "Reference temperature",
    "Comparator",
    "Controller",
    "Actuator/heater",
    "Plant/greenhouse",
    "Output temperature",
    "Temperature sensor",
    "Measurement",
    "Door opening (load disturbance)",
    "Door-state sensor",
    "Feedforward block",
  ]);

  const DEFAULTS = Object.freeze({
    feedback: true,
    feedforward: true,
    doorMeasured: true,
    feedforwardSign: "correct",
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
      label: "Figure 3.2",
      description:
        "The static Figure 3.2 example: temperature feedback, door-state feedforward, the door measured, and the correct feedforward sign. Both paths are active.",
      settings: DEFAULTS,
    }),
    feedbackOnly: preset(
      "Feedback only",
      "Temperature feedback remains on and the feedforward path is off. The door state is still measured, but it is not used by a feedforward action; the door opening is left to feedback.",
      { feedforward: false },
    ),
    feedforwardOnly: preset(
      "Feedforward only",
      "Temperature feedback is off and the door-state feedforward path stays on with the door measured and the correct sign. The known door disturbance is covered, but other disturbances and model error are not corrected.",
      { feedback: false },
    ),
    both: Object.freeze({
      label: "Both paths",
      description:
        "Temperature feedback and door-state feedforward are both active, with the door measured and the correct sign. This is the same active topology as the Figure 3.2 preset.",
      settings: DEFAULTS,
    }),
    doorNotMeasured: preset(
      "Door not measured",
      "Feedforward is on but the door state is not measured. The feedforward path has no input and is inactive; the door opening is left to feedback.",
      { doorMeasured: false },
    ),
    reversedSign: preset(
      "Reversed sign",
      "Both paths are active, but the feedforward sign is reversed. The feedforward action adds to the door disturbance instead of opposing it, and feedback must remove the resulting error.",
      { feedforwardSign: "reversed" },
    ),
  });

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

  function normalizeSettings(input) {
    const source = input && typeof input === "object" ? input : {};

    return {
      feedback: booleanOr(source.feedback, DEFAULTS.feedback),
      feedforward: booleanOr(source.feedforward, DEFAULTS.feedforward),
      doorMeasured: booleanOr(source.doorMeasured, DEFAULTS.doorMeasured),
      feedforwardSign: FEEDFORWARD_SIGNS.includes(source.feedforwardSign)
        ? source.feedforwardSign
        : DEFAULTS.feedforwardSign,
    };
  }

  function remainingForFeedback(context) {
    const feedbackActive = context.feedbackActive;
    const feedforwardConfigured = context.feedforwardConfigured;
    const doorMeasured = context.doorMeasured;
    const covered = context.doorDisturbanceCovered;
    const worsened = context.doorDisturbanceWorsened;

    if (covered) {
      return feedbackActive
        ? "The known door disturbance is handled by feedforward. Feedback remains for other disturbances and model error."
        : "The known door disturbance is handled by feedforward, but feedback is off; other disturbances and model error are uncorrected.";
    }

    if (worsened) {
      return feedbackActive
        ? "The reversed feedforward action adds to the door disturbance. Feedback remains to remove the door's effect and the extra feedforward action, plus other disturbances and model error."
        : "The reversed feedforward action adds to the door disturbance, and feedback is off; nothing corrects it.";
    }

    if (!doorMeasured) {
      if (feedforwardConfigured) {
        return feedbackActive
          ? "The door opening is not measured, so feedforward has no input. The door disturbance remains for feedback to correct after it affects the greenhouse, along with other disturbances and model error."
          : "The door opening is not measured, so feedforward has no input. Feedback is off, so no active path corrects the greenhouse.";
      }
      return feedbackActive
        ? "The door opening is not measured and feedforward is off. The door disturbance remains for feedback to correct after it affects the greenhouse, along with other disturbances and model error."
        : "The door opening is not measured and both feedback and feedforward are off; no active path corrects the greenhouse.";
    }

    if (!feedforwardConfigured) {
      return feedbackActive
        ? "The door state is measured, but feedforward is off. The door disturbance remains for feedback to correct after it affects the greenhouse, along with other disturbances and model error."
        : "The door state is measured, but feedforward and feedback are off; no active path corrects the door opening.";
    }

    return feedbackActive
      ? "The known door disturbance is not covered by an active feedforward path. Feedback remains for other disturbances and model error."
      : "The known door disturbance is not covered by an active feedforward path, and feedback is off.";
  }

  function collectWarnings(context) {
    const warnings = [];

    if (!context.feedbackActive) {
      warnings.push(
        "Feedback is off: the temperature sensor does not return a measurement, so there is no feedback correction.",
      );
    }
    if (context.feedforwardBlocked) {
      warnings.push(
        "Feedforward is configured, but the door state is not measured, so the feedforward path has no input and is inactive.",
      );
    }
    if (context.feedforwardReversedAction) {
      warnings.push(
        "The feedforward sign is reversed: the feedforward action adds to the door disturbance rather than opposing it.",
      );
    }
    if (context.doorMeasured && !context.feedforwardConfigured) {
      warnings.push(
        "The door state is measured, but feedforward is off; the door opening is not handled by feedforward.",
      );
    }
    if (!context.feedbackActive && !context.feedforwardActive) {
      warnings.push(
        "No path is active: feedback is off and feedforward has no active input.",
      );
    }

    return warnings;
  }

  function buildMessage(context) {
    const suffix =
      " The topology panel is a check, not a time response; the separate time view is illustrative, and no controller gain is modeled in the topology.";

    if (context.feedbackActive && context.feedforwardCorrectAction) {
      return (
        "Both paths are active: the measured door opening is handled by feedforward with the correct sign, and temperature feedback remains for other disturbances and model error." +
        suffix
      );
    }
    if (context.feedbackActive && context.feedforwardReversedAction) {
      return (
        "Both paths are active, but the feedforward sign is reversed: the feedforward action adds to the door disturbance instead of opposing it. Feedback must remove the resulting error." +
        suffix
      );
    }
    if (context.feedbackActive) {
      if (context.feedforwardBlocked) {
        return (
          "Feedback is active, but feedforward has no input because the door state is not measured. The door opening is left to feedback." +
          suffix
        );
      }
      return (
        `Feedback only: ${
          context.doorMeasured
            ? "the door state is measured, but feedforward is off"
            : "feedforward is off and the door state is not measured"
        }; the door opening is left to feedback after it affects the greenhouse.` +
        suffix
      );
    }
    if (context.feedforwardCorrectAction) {
      return (
        "Feedforward only: the measured door opening is handled with the correct sign, but feedback is off, so other disturbances and model error are uncorrected." +
        suffix
      );
    }
    if (context.feedforwardReversedAction) {
      return (
        "Feedforward only, with the sign reversed: the feedforward action adds to the door disturbance, and feedback is off, so nothing corrects it." +
        suffix
      );
    }
    if (context.feedforwardBlocked) {
      return (
        "Feedforward has no input because the door state is not measured, and feedback is off; no active path corrects the greenhouse." +
        suffix
      );
    }
    return (
      "Neither feedback nor feedforward is active; no path corrects the greenhouse." +
      suffix
    );
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const feedbackActive = settings.feedback;
    const feedforwardConfigured = settings.feedforward;
    const doorMeasured = settings.doorMeasured;
    const signCorrect = settings.feedforwardSign === "correct";
    const signReversed = settings.feedforwardSign === "reversed";
    const feedforwardActive = feedforwardConfigured && doorMeasured;
    const feedforwardBlocked = feedforwardConfigured && !doorMeasured;
    const feedforwardCorrectAction = feedforwardActive && signCorrect;
    const feedforwardReversedAction = feedforwardActive && signReversed;

    const doorDisturbanceCovered = feedforwardCorrectAction;
    const doorDisturbanceWorsened = feedforwardReversedAction;
    const doorDisturbanceLeftToFeedback =
      !doorDisturbanceCovered && feedbackActive;
    const doorDisturbanceUncorrected = !doorDisturbanceCovered && !feedbackActive;

    const activePaths = [];
    if (feedbackActive) {
      activePaths.push("feedback");
    }
    if (feedforwardActive) {
      activePaths.push("feedforward");
    }

    const context = {
      feedbackActive,
      feedforwardConfigured,
      feedforwardActive,
      feedforwardBlocked,
      feedforwardCorrectAction,
      feedforwardReversedAction,
      doorMeasured,
      signCorrect,
      signReversed,
      doorDisturbanceCovered,
      doorDisturbanceWorsened,
      doorDisturbanceLeftToFeedback,
      doorDisturbanceUncorrected,
    };

    const whatRemainsForFeedback = remainingForFeedback(context);
    const warnings = collectWarnings(context);
    const message = buildMessage(context);

    const feedbackDetail = feedbackActive
      ? "The temperature sensor measurement returns to the comparator."
      : "Feedback is off: no temperature measurement returns to the comparator, so there is no temperature error and no feedback correction.";

    let feedforwardAction;
    let feedforwardDetail;
    if (!feedforwardConfigured) {
      feedforwardAction = "off";
      feedforwardDetail = "Feedforward is off.";
    } else if (feedforwardBlocked) {
      feedforwardAction = "blocked";
      feedforwardDetail =
        "Feedforward has no input because the door state is not measured.";
    } else if (feedforwardReversedAction) {
      feedforwardAction = "adds to the door disturbance";
      feedforwardDetail =
        "The measured door state drives the actuator/plant input with the sign reversed, so the feedforward action adds to the door disturbance.";
    } else {
      feedforwardAction = "opposes the door opening";
      feedforwardDetail =
        "The measured door state drives the actuator/plant input with the correct sign, opposing the door opening.";
    }

    const paths = {
      feedback: {
        key: "feedback",
        label: "Temperature feedback",
        active: feedbackActive,
        detail: feedbackDetail,
      },
      feedforward: {
        key: "feedforward",
        label: "Door-state feedforward",
        active: feedforwardActive,
        configured: feedforwardConfigured,
        blocked: feedforwardBlocked,
        hasInput: doorMeasured,
        sign: settings.feedforwardSign,
        signCorrect,
        signReversed,
        effective: feedforwardCorrectAction,
        action: feedforwardAction,
        detail: feedforwardDetail,
      },
    };

    const doorDisturbance = {
      known: doorMeasured,
      covered: doorDisturbanceCovered,
      worsened: doorDisturbanceWorsened,
      leftToFeedback: doorDisturbanceLeftToFeedback,
      uncorrected: doorDisturbanceUncorrected,
      statement: whatRemainsForFeedback,
    };

    const checks = {
      topologyOnly: true,
      dynamicSimulation: false,
      timeResponseModeled: false,
      controllerGainsModeled: false,
      controllerHasActed: false,
      newSteadyStateClaimed: false,
      feedbackActive,
      feedbackMeasurementReturned: feedbackActive,
      feedforwardConfigured,
      feedforwardActive,
      feedforwardBlocked,
      doorMeasured,
      feedforwardSignCorrect: signCorrect,
      feedforwardSignReversed: signReversed,
      feedforwardCorrectAction,
      feedforwardReversedAction,
      doorDisturbanceKnown: doorMeasured,
      doorDisturbanceCovered,
      doorDisturbanceWorsened,
      doorDisturbanceLeftToFeedback,
      doorDisturbanceUncorrected,
      otherDisturbancesRemainForFeedback: feedbackActive,
    };

    const feedbackPart = feedbackActive
      ? "Feedback path: active."
      : "Feedback path: off.";
    let feedforwardPart;
    if (!feedforwardConfigured) {
      feedforwardPart = "Feedforward path: off.";
    } else if (feedforwardBlocked) {
      feedforwardPart =
        "Feedforward path: inactive — the door state is not measured, so it has no input.";
    } else if (feedforwardReversedAction) {
      feedforwardPart =
        "Feedforward path: active, but the sign is reversed, so its action adds to the door disturbance instead of opposing it.";
    } else {
      feedforwardPart =
        "Feedforward path: active with the correct sign to oppose the door opening.";
    }

    const doorPart = doorMeasured
      ? "Door state: measured."
      : "Door state: not measured.";
    let coveragePart;
    if (doorDisturbanceCovered) {
      coveragePart =
        "Known door disturbance covered by feedforward: yes.";
    } else if (doorDisturbanceWorsened) {
      coveragePart =
        "Known door disturbance covered by feedforward: no — the reversed action adds to it.";
    } else {
      coveragePart =
        "Known door disturbance covered by feedforward: no.";
    }

    const topologyPart =
      "The topology panel is a check, not a dynamic simulation: it models no time response and no controller gain. The separate time view is illustrative.";

    const statusParts = {
      feedback: feedbackPart,
      feedforward: feedforwardPart,
      door: doorPart,
      coverage: coveragePart,
      remainingForFeedback: whatRemainsForFeedback,
      topology: topologyPart,
    };
    const status = [
      feedbackPart,
      feedforwardPart,
      doorPart,
      coveragePart,
      whatRemainsForFeedback,
      topologyPart,
    ].join(" ");

    return {
      modelId: MODEL_ID,
      version: VERSION,
      title: TITLE,
      settings,
      activePaths,
      paths,
      feedbackActive,
      feedforwardActive,
      feedforwardConfigured,
      feedforwardBlocked,
      doorMeasured,
      feedforwardSign: settings.feedforwardSign,
      feedforwardSignCorrect: signCorrect,
      feedforwardSignReversed: signReversed,
      feedforwardCorrectAction,
      feedforwardReversedAction,
      doorDisturbanceKnown: doorMeasured,
      doorDisturbanceCovered,
      doorDisturbanceWorsened,
      disturbanceCovered: doorDisturbanceCovered,
      doorDisturbance,
      whatRemainsForFeedback,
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
    FEEDFORWARD_SIGNS,
    COMPONENTS,
    DEFAULTS,
    PRESETS,
    normalizeSettings,
    analyze,
  });
});
