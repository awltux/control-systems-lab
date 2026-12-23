/*
 * Figure 2.2 experiment — From need to testable requirement
 * A deterministic specification-ladder checklist.
 * It is a process/checklist model, not a greenhouse simulation.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure22Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-2.2";
  const VERSION = "0.1.0";
  const TITLE = "From need to testable requirement";

  const RUNGS = Object.freeze([
    Object.freeze({
      key: "need",
      label: "Need",
      question: "What outcome is wanted?",
    }),
    Object.freeze({
      key: "requirement",
      label: "Measurable requirement",
      question: "What quantity, target, and condition define success?",
    }),
    Object.freeze({
      key: "test",
      label: "Test specification",
      question: "What evidence and conditions will test the requirement?",
    }),
    Object.freeze({
      key: "solution",
      label: "Candidate solution",
      question: "Is a solution being proposed at the right time?",
    }),
  ]);

  const REQUIREMENT_QUALITIES = Object.freeze(["vague", "measurable"]);
  const EVIDENCE_TYPES = Object.freeze(["qualitative", "quantitative"]);

  const TEST_CONDITIONS = Object.freeze([
    Object.freeze({ key: "normal", label: "Normal operation" }),
    Object.freeze({
      key: "disturbance",
      label: "Disturbance or door opening",
    }),
    Object.freeze({ key: "coldStart", label: "Cold start" }),
    Object.freeze({ key: "sensorFault", label: "Sensor fault" }),
  ]);

  const CONSTRAINTS = Object.freeze([
    Object.freeze({ key: "budget", label: "Budget" }),
    Object.freeze({ key: "safety", label: "Safety" }),
    Object.freeze({ key: "maintenance", label: "Maintenance" }),
  ]);

  const SOLUTION_TIMINGS = Object.freeze(["not-chosen", "proposed"]);

  function makeFlags(definitions, overrides) {
    const flags = {};
    definitions.forEach(function (definition) {
      flags[definition.key] = true;
    });
    Object.keys(overrides || {}).forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(flags, key)) {
        flags[key] = overrides[key];
      }
    });
    return Object.freeze(flags);
  }

  const FIGURE_TEST_COVERAGE = makeFlags(TEST_CONDITIONS, {});
  const FIGURE_CONSTRAINTS = makeFlags(CONSTRAINTS, {});

  // The Figure 2.2 preset matches the static example: all four test
  // conditions and all three constraints, with the candidate solution unchosen.
  const DEFAULTS = Object.freeze({
    requirementQuality: "measurable",
    acceptanceEvidence: "quantitative",
    testCoverage: FIGURE_TEST_COVERAGE,
    constraints: FIGURE_CONSTRAINTS,
    solutionTiming: "not-chosen",
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 2.2",
      description:
        "The static figure's example state: a measurable requirement, quantitative evidence, all four test conditions, all three constraints, and no solution chosen.",
      settings: DEFAULTS,
    }),
    vagueNeed: Object.freeze({
      label: "Vague need",
      description:
        "A vague need with qualitative evidence, partial coverage, and partial constraints. It cannot yet be tested.",
      settings: Object.freeze({
        requirementQuality: "vague",
        acceptanceEvidence: "qualitative",
        testCoverage: makeFlags(TEST_CONDITIONS, {
          disturbance: false,
          coldStart: false,
          sensorFault: false,
        }),
        constraints: makeFlags(CONSTRAINTS, {
          safety: false,
          maintenance: false,
        }),
        solutionTiming: "not-chosen",
      }),
    }),
    controllerFirst: Object.freeze({
      label: "Controller first",
      description:
        "A solution is proposed before the requirement, evidence, coverage, and constraints are ready. This is a premature solution, not a required step.",
      settings: Object.freeze({
        requirementQuality: "vague",
        acceptanceEvidence: "qualitative",
        testCoverage: makeFlags(TEST_CONDITIONS, {
          disturbance: false,
          coldStart: false,
          sensorFault: false,
        }),
        constraints: makeFlags(CONSTRAINTS, {
          safety: false,
          maintenance: false,
        }),
        solutionTiming: "proposed",
      }),
    }),
    reviewReady: Object.freeze({
      label: "Review-ready brief",
      description:
        "The complete ladder with a proposed candidate solution. The candidate is not a required controller or gain; it remains a proposal, not a selection.",
      settings: Object.freeze({
        requirementQuality: "measurable",
        acceptanceEvidence: "quantitative",
        testCoverage: makeFlags(TEST_CONDITIONS, {}),
        constraints: makeFlags(CONSTRAINTS, {}),
        solutionTiming: "proposed",
      }),
    }),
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
    const source = input || {};
    const requirementQuality = REQUIREMENT_QUALITIES.includes(
      source.requirementQuality,
    )
      ? source.requirementQuality
      : DEFAULTS.requirementQuality;
    const acceptanceEvidence = EVIDENCE_TYPES.includes(
      source.acceptanceEvidence,
    )
      ? source.acceptanceEvidence
      : DEFAULTS.acceptanceEvidence;
    const sourceCoverage =
      source.testCoverage && typeof source.testCoverage === "object"
        ? source.testCoverage
        : {};
    const sourceConstraints =
      source.constraints && typeof source.constraints === "object"
        ? source.constraints
        : {};
    const testCoverage = {};
    const constraints = {};

    TEST_CONDITIONS.forEach(function (condition) {
      testCoverage[condition.key] = booleanOr(
        sourceCoverage[condition.key],
        DEFAULTS.testCoverage[condition.key],
      );
    });
    CONSTRAINTS.forEach(function (constraint) {
      constraints[constraint.key] = booleanOr(
        sourceConstraints[constraint.key],
        DEFAULTS.constraints[constraint.key],
      );
    });

    return {
      requirementQuality,
      acceptanceEvidence,
      testCoverage,
      constraints,
      solutionTiming: SOLUTION_TIMINGS.includes(source.solutionTiming)
        ? source.solutionTiming
        : DEFAULTS.solutionTiming,
    };
  }

  function missingLabels(definitions, flags) {
    return definitions
      .filter(function (definition) {
        return !flags[definition.key];
      })
      .map(function (definition) {
        return {
          key: definition.key,
          label: definition.label,
        };
      });
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const testCoverageGaps = missingLabels(
      TEST_CONDITIONS,
      settings.testCoverage,
    );
    const missingConstraints = missingLabels(
      CONSTRAINTS,
      settings.constraints,
    );

    const requirementMeasurable = settings.requirementQuality === "measurable";
    const evidenceTestable = settings.acceptanceEvidence === "quantitative";
    const coverageComplete = testCoverageGaps.length === 0;
    const constraintsComplete = missingConstraints.length === 0;
    const prerequisitesComplete =
      requirementMeasurable &&
      evidenceTestable &&
      coverageComplete &&
      constraintsComplete;
    const solutionProposed = settings.solutionTiming === "proposed";
    const prematureSolution = solutionProposed && !prerequisitesComplete;
    const reviewReady = prerequisitesComplete && !prematureSolution;

    const missingItems = [];
    if (!requirementMeasurable) {
      missingItems.push(
        "A measurable requirement (a quantity, target, and condition)",
      );
    }
    if (!evidenceTestable) {
      missingItems.push("Quantitative acceptance evidence");
    }
    testCoverageGaps.forEach(function (gap) {
      missingItems.push("Test condition: " + gap.label);
    });
    missingConstraints.forEach(function (constraint) {
      missingItems.push("Constraint: " + constraint.label);
    });

    const warnings = missingItems.slice();
    if (prematureSolution) {
      warnings.push(
        "A proposed solution is premature because the ladder is not ready.",
      );
    }

    let testDetail;
    if (!evidenceTestable && testCoverageGaps.length > 0) {
      testDetail =
        "The acceptance evidence is qualitative and test coverage has gaps.";
    } else if (!evidenceTestable) {
      testDetail = "The acceptance evidence is qualitative.";
    } else if (testCoverageGaps.length > 0) {
      testDetail =
        "Missing test conditions: " +
        testCoverageGaps
          .map(function (gap) {
            return gap.label;
          })
          .join(", ") +
        ".";
    } else {
      testDetail =
        "Quantitative evidence and all four test conditions are present.";
    }

    let solutionState;
    let solutionDetail;
    if (!solutionProposed) {
      solutionState = "not-chosen";
      solutionDetail =
        "No solution has been chosen; the brief can keep the solution open.";
    } else if (prematureSolution) {
      solutionState = "premature";
      solutionDetail =
        "A solution is proposed before the requirement, evidence, coverage, and constraints are ready.";
    } else {
      solutionState = "proposed";
      solutionDetail =
        "A proposed solution can now be compared; it is still a candidate, not a selection.";
    }

    const rungs = [
      {
        key: "need",
        label: "Need",
        state: "stated",
        detail: "The starting need is stated; it is not yet a measurable requirement.",
      },
      {
        key: "requirement",
        label: "Measurable requirement",
        state: requirementMeasurable ? "ready" : "gap",
        detail: requirementMeasurable
          ? "The requirement has a quantity, target, and condition."
          : "The requirement is still a vague wish.",
      },
      {
        key: "test",
        label: "Test specification",
        state:
          evidenceTestable && coverageComplete ? "ready" : "gap",
        detail: testDetail,
      },
      {
        key: "solution",
        label: "Candidate solution",
        state: solutionState,
        detail: solutionDetail,
      },
    ];

    let message;
    if (reviewReady) {
      message =
        "The ladder is review-ready: the requirement is measurable, the evidence is testable, coverage is complete, and constraints are recorded. " +
        (solutionProposed
          ? "A proposed solution can now be compared; it remains a candidate, not a selection."
          : "No solution has been chosen, and none is required for the brief.");
    } else {
      message = "The ladder is not review-ready.";
      if (missingItems.length > 0) {
        message += " Missing: " + missingItems.join("; ") + ".";
      }
      if (prematureSolution) {
        message +=
          " A proposed solution is premature because the ladder is not ready; return to the unmet requirement, evidence, coverage, or constraint.";
      } else if (!solutionProposed) {
        message += " No solution is chosen; that is not a gap.";
      }
    }

    return {
      modelId: MODEL_ID,
      version: VERSION,
      settings,
      checks: {
        requirementMeasurable,
        evidenceTestable,
        coverageComplete,
        constraintsComplete,
        prerequisitesComplete,
        solutionProposed,
        prematureSolution,
      },
      testCoverageGaps,
      missingConstraints,
      missingItems,
      warnings,
      rungs,
      reviewReady,
      message,
    };
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    RUNGS,
    REQUIREMENT_QUALITIES,
    EVIDENCE_TYPES,
    TEST_CONDITIONS,
    CONSTRAINTS,
    SOLUTION_TIMINGS,
    DEFAULTS,
    PRESETS,
    normalizeSettings,
    analyze,
  });
});
