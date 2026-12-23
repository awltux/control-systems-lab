/*
 * Figure 2.1 experiment — The design cycle and its evidence
 * A deterministic checklist model for the five-stage design cycle.
 * It is a process model, not a greenhouse simulation.
 */
(function (root, factory) {
  "use strict";

  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.Figure21Model = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MODEL_ID = "fig-2.1";
  const VERSION = "0.1.0";
  const TITLE = "The design cycle and its evidence";
  const OVERVIEW_KEY = "overview";

  const STAGES = Object.freeze([
    Object.freeze({
      key: "frame",
      label: "Frame",
      question: "What should the loop achieve, and how will we know?",
      evidence: Object.freeze([
        Object.freeze({
          key: "goal",
          label: "Goal",
          detail: "State the outcome the loop should achieve.",
        }),
        Object.freeze({
          key: "success",
          label: "Measurable success",
          detail:
            "Measure what success looks like, including a number and a time window.",
        }),
        Object.freeze({
          key: "constraints",
          label: "Constraints",
          detail: "State the limits, such as budget, safety, and maintenance.",
        }),
        Object.freeze({
          key: "assumptions",
          label: "Assumptions",
          detail: "State what the Frame treats as true but has not established.",
        }),
      ]),
    }),
    Object.freeze({
      key: "model",
      label: "Model",
      question: "What must the model answer, and what limits does it have?",
      evidence: Object.freeze([
        Object.freeze({
          key: "purpose",
          label: "Purpose",
          detail: "Say what question the model must answer.",
        }),
        Object.freeze({
          key: "assumptions",
          label: "Assumptions",
          detail: "List the assumptions that could invalidate the model.",
        }),
        Object.freeze({
          key: "validation",
          label: "Validation",
          detail: "Check the model against evidence before relying on it.",
        }),
      ]),
    }),
    Object.freeze({
      key: "design",
      label: "Design",
      question: "Which candidate structures were compared?",
      evidence: Object.freeze([
        Object.freeze({
          key: "architectures",
          label: "Candidate architectures",
          detail: "Compare more than one candidate structure.",
        }),
        Object.freeze({
          key: "tradeoffs",
          label: "Trade-offs",
          detail: "Record what each option gains and gives up.",
        }),
        Object.freeze({
          key: "rationale",
          label: "Decision rationale",
          detail:
            "Record why the preferred candidate and its trade-offs were chosen.",
        }),
      ]),
    }),
    Object.freeze({
      key: "test",
      label: "Test",
      question: "What was tested, under which conditions, and what happened?",
      evidence: Object.freeze([
        Object.freeze({
          key: "protocol",
          label: "Protocol",
          detail: "State the inputs and conditions before testing.",
        }),
        Object.freeze({
          key: "records",
          label: "Records",
          detail: "Keep the results, including failures, so they can be reviewed.",
        }),
        Object.freeze({
          key: "acceptance",
          label: "Acceptance rule",
          detail:
            "State in advance how the test evidence will be judged, and record the acceptance decision.",
        }),
      ]),
    }),
    Object.freeze({
      key: "learn",
      label: "Learn",
      question: "What does the evidence mean for the next decision?",
      evidence: Object.freeze([
        Object.freeze({
          key: "comparison",
          label: "Comparison",
          detail: "Compare the test evidence with the goal and constraints.",
        }),
        Object.freeze({
          key: "decision",
          label: "Decision",
          detail: "Record whether to continue, revise, or return to an earlier stage.",
        }),
        Object.freeze({
          key: "nextTest",
          label: "Next test",
          detail:
            "Record the next test or action, and what would change the decision.",
        }),
      ]),
    }),
  ]);

  const STAGE_KEYS = Object.freeze([
    OVERVIEW_KEY,
    ...STAGES.map(function (stage) {
      return stage.key;
    }),
  ]);

  const EVIDENCE_KEYS = Object.freeze(
    STAGES.reduce(function (map, stage) {
      map[stage.key] = Object.freeze(
        stage.evidence.map(function (item) {
          return item.key;
        }),
      );
      return map;
    }, {}),
  );

  function makeEvidence(overrides) {
    const evidence = {};

    STAGES.forEach(function (stage) {
      evidence[stage.key] = {};
      stage.evidence.forEach(function (item) {
        evidence[stage.key][item.key] = true;
      });
    });

    Object.keys(overrides || {}).forEach(function (stageKey) {
      const changes = overrides[stageKey];
      if (!changes || !evidence[stageKey]) {
        return;
      }
      Object.keys(changes).forEach(function (evidenceKey) {
        if (Object.prototype.hasOwnProperty.call(evidence[stageKey], evidenceKey)) {
          evidence[stageKey][evidenceKey] = changes[evidenceKey];
        }
      });
    });

    STAGES.forEach(function (stage) {
      evidence[stage.key] = Object.freeze(evidence[stage.key]);
    });

    return Object.freeze(evidence);
  }

  // The Figure 2.1 preset mirrors the five-stage cycle and its evidence
  // categories. It leaves the final Learn decision open so that the
  // Review-ready preset is a distinct, fully completed packet.
  const FIGURE_EVIDENCE = makeEvidence({
    learn: { decision: false },
  });

  const DEFAULTS = Object.freeze({
    stage: OVERVIEW_KEY,
    evidence: FIGURE_EVIDENCE,
  });

  const PRESETS = Object.freeze({
    figure: Object.freeze({
      label: "Figure 2.1",
      description:
        "The five-stage cycle with evidence gathered through Test; the final Learn decision is still open.",
      settings: DEFAULTS,
    }),
    frameGap: Object.freeze({
      label: "Frame gap",
      description:
        "The Frame is missing its constraints. Later evidence does not repair the frame.",
      settings: Object.freeze({
        stage: "frame",
        evidence: makeEvidence({ frame: { constraints: false } }),
      }),
    }),
    modelUnvalidated: Object.freeze({
      label: "Model unvalidated",
      description:
        "The Model has not been checked against evidence, so its predictions are not yet trusted.",
      settings: Object.freeze({
        stage: "model",
        evidence: makeEvidence({ model: { validation: false } }),
      }),
    }),
    failedTest: Object.freeze({
      label: "Failed test",
      description:
        "A test result is not recorded and no Learn decision is recorded. The work returns to an earlier stage.",
      settings: Object.freeze({
        stage: "test",
        evidence: makeEvidence({
          test: { records: false },
          learn: { comparison: false, decision: false },
        }),
      }),
    }),
    reviewReady: Object.freeze({
      label: "Review ready",
      description:
        "Every stage has its evidence, so a complete review packet exists.",
      settings: Object.freeze({
        stage: OVERVIEW_KEY,
        evidence: makeEvidence({}),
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
    const stage = STAGE_KEYS.includes(source.stage)
      ? source.stage
      : DEFAULTS.stage;
    const sourceEvidence =
      source.evidence && typeof source.evidence === "object"
        ? source.evidence
        : {};
    const evidence = {};

    STAGES.forEach(function (stageDefinition) {
      const stageSource =
        sourceEvidence[stageDefinition.key] &&
        typeof sourceEvidence[stageDefinition.key] === "object"
          ? sourceEvidence[stageDefinition.key]
          : {};
      evidence[stageDefinition.key] = {};
      stageDefinition.evidence.forEach(function (item) {
        evidence[stageDefinition.key][item.key] = booleanOr(
          stageSource[item.key],
          DEFAULTS.evidence[stageDefinition.key][item.key],
        );
      });
    });

    return { stage, evidence };
  }

  function stageReport(stageDefinition, settingsEvidence) {
    const missing = [];
    let present = 0;

    stageDefinition.evidence.forEach(function (item) {
      if (settingsEvidence[stageDefinition.key][item.key]) {
        present += 1;
      } else {
        missing.push({
          key: item.key,
          label: item.label,
          detail: item.detail,
        });
      }
    });

    return {
      key: stageDefinition.key,
      label: stageDefinition.label,
      question: stageDefinition.question,
      ready: missing.length === 0,
      present,
      total: stageDefinition.evidence.length,
      missing,
    };
  }

  function flattenMissing(stages, onlyStageKey) {
    const flattened = [];

    stages.forEach(function (stage) {
      if (onlyStageKey && stage.key !== onlyStageKey) {
        return;
      }
      stage.missing.forEach(function (item) {
        flattened.push({
          stage: stage.key,
          stageLabel: stage.label,
          key: item.key,
          label: item.label,
          detail: item.detail,
        });
      });
    });

    return flattened;
  }

  function describeMissing(items) {
    return items
      .map(function (item) {
        return item.stageLabel + ": " + item.label;
      })
      .join("; ");
  }

  function analyze(input) {
    const settings = normalizeSettings(input);
    const stages = STAGES.map(function (stageDefinition) {
      return stageReport(stageDefinition, settings.evidence);
    });
    const missingAllEvidence = flattenMissing(stages);
    const selectedStage =
      settings.stage === OVERVIEW_KEY
        ? null
        : stages.find(function (stage) {
            return stage.key === settings.stage;
          });
    const missingEvidence =
      settings.stage === OVERVIEW_KEY
        ? missingAllEvidence
        : flattenMissing(stages, settings.stage);
    const completeReviewPacket = missingAllEvidence.length === 0;
    const readyStageCount = stages.filter(function (stage) {
      return stage.ready;
    }).length;

    let message;
    if (completeReviewPacket) {
      message =
        "A complete review packet exists: every stage has its evidence. The cycle is still iterative: new test evidence or a changed assumption can return the work to an earlier stage.";
    } else if (settings.stage === OVERVIEW_KEY) {
      message =
        "A complete review packet does not exist yet. " +
        readyStageCount +
        " of " +
        STAGES.length +
        " stages have all their evidence. Missing: " +
        describeMissing(missingAllEvidence) +
        ". A failed test or a changed assumption returns the work to an earlier stage.";
    } else if (!selectedStage.ready) {
      message =
        selectedStage.label +
        " is not ready: missing " +
        selectedStage.missing
          .map(function (item) {
            return item.label;
          })
          .join(", ") +
        ". A complete review packet does not exist. Later evidence does not remove this gap; return to this stage before relying on it.";
    } else {
      message =
        selectedStage.label +
        " has all its evidence, but a complete review packet does not exist yet because other stages are missing evidence. A failed test or a changed assumption returns the work to an earlier stage.";
    }

    return {
      modelId: MODEL_ID,
      version: VERSION,
      settings,
      stages,
      selectedStage,
      missingEvidence,
      missingAllEvidence,
      readyStageCount,
      stageCount: STAGES.length,
      completeReviewPacket,
      message,
    };
  }

  return Object.freeze({
    MODEL_ID,
    VERSION,
    TITLE,
    OVERVIEW_KEY,
    STAGES,
    STAGE_KEYS,
    EVIDENCE_KEYS,
    DEFAULTS,
    PRESETS,
    normalizeSettings,
    analyze,
  });
});
