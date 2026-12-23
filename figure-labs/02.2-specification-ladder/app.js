(function () {
  "use strict";

  const model = window.Figure22Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");

  const requirementQualityInputs = Array.from(
    document.querySelectorAll('input[name="requirement-quality"]'),
  );
  const acceptanceEvidenceInputs = Array.from(
    document.querySelectorAll('input[name="acceptance-evidence"]'),
  );
  const solutionTimingInputs = Array.from(
    document.querySelectorAll('input[name="solution-timing"]'),
  );
  const testCoverageInputs = Array.from(
    document.querySelectorAll("[data-test-condition]"),
  );
  const constraintInputs = Array.from(
    document.querySelectorAll("[data-constraint]"),
  );

  const controls = {
    reviewStatus: document.getElementById("review-status"),
    checkRequirement: document.getElementById("check-requirement"),
    checkEvidence: document.getElementById("check-evidence"),
    checkCoverage: document.getElementById("check-coverage"),
    checkConstraints: document.getElementById("check-constraints"),
    checkSolution: document.getElementById("check-solution"),
    missingItems: document.getElementById("missing-items"),
    message: document.getElementById("message"),
    caption: document.getElementById("diagram-caption"),
  };

  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      }[character];
    });
  }

  function wrapText(text, maxChars) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = "";

    words.forEach(function (word) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxChars) {
        current += " " + word;
      } else {
        lines.push(current);
        current = word;
      }
    });
    if (current) {
      lines.push(current);
    }
    return lines;
  }

  function checkedValue(inputs, fallback) {
    const selected = inputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : fallback;
  }

  function readFlags(inputs, attribute, definitions) {
    const flags = {};
    definitions.forEach(function (definition) {
      flags[definition.key] = false;
    });
    inputs.forEach(function (input) {
      const key = input.getAttribute(attribute);
      if (Object.prototype.hasOwnProperty.call(flags, key)) {
        flags[key] = input.checked;
      }
    });
    return flags;
  }

  function readSettings() {
    return {
      requirementQuality: checkedValue(
        requirementQualityInputs,
        model.DEFAULTS.requirementQuality,
      ),
      acceptanceEvidence: checkedValue(
        acceptanceEvidenceInputs,
        model.DEFAULTS.acceptanceEvidence,
      ),
      testCoverage: readFlags(
        testCoverageInputs,
        "data-test-condition",
        model.TEST_CONDITIONS,
      ),
      constraints: readFlags(
        constraintInputs,
        "data-constraint",
        model.CONSTRAINTS,
      ),
      solutionTiming: checkedValue(
        solutionTimingInputs,
        model.DEFAULTS.solutionTiming,
      ),
    };
  }

  function writeSettings(settings) {
    requirementQualityInputs.forEach(function (input) {
      input.checked = input.value === settings.requirementQuality;
    });
    acceptanceEvidenceInputs.forEach(function (input) {
      input.checked = input.value === settings.acceptanceEvidence;
    });
    solutionTimingInputs.forEach(function (input) {
      input.checked = input.value === settings.solutionTiming;
    });
    testCoverageInputs.forEach(function (input) {
      const key = input.getAttribute("data-test-condition");
      input.checked = Boolean(settings.testCoverage[key]);
    });
    constraintInputs.forEach(function (input) {
      const key = input.getAttribute("data-constraint");
      input.checked = Boolean(settings.constraints[key]);
    });
  }

  function countFlags(flags, definitions) {
    return definitions.filter(function (definition) {
      return flags[definition.key];
    }).length;
  }

  function rungStyle(rung) {
    if (rung.state === "premature") {
      return {
        fill: "#fbe9e2",
        stroke: "#a13d2a",
        color: "#7c2f1e",
        glyph: "×",
        label: "Premature",
        dash: "",
      };
    }
    if (rung.state === "gap") {
      return {
        fill: "#fbf0dc",
        stroke: "#b6492e",
        color: "#7c2f1e",
        glyph: "×",
        label: rung.key === "requirement" ? "Vague" : "Gap",
        dash: "",
      };
    }
    if (rung.state === "not-chosen") {
      return {
        fill: "#fffdf8",
        stroke: "#6b6354",
        color: "#45505d",
        glyph: "–",
        label: "Not chosen",
        dash: ' stroke-dasharray="6 4"',
      };
    }
    if (rung.key === "requirement") {
      return {
        fill: "#f5fbf9",
        stroke: "#0d7067",
        color: "#08524b",
        glyph: "✓",
        label: "Measurable",
        dash: "",
      };
    }
    if (rung.key === "test") {
      return {
        fill: "#f5fbf9",
        stroke: "#0d7067",
        color: "#08524b",
        glyph: "✓",
        label: "Coverage complete",
        dash: "",
      };
    }
    if (rung.key === "solution") {
      return {
        fill: "#f5fbf9",
        stroke: "#0d7067",
        color: "#08524b",
        glyph: "✓",
        label: "Proposed (candidate)",
        dash: "",
      };
    }
    return {
      fill: "#f5fbf9",
      stroke: "#0d7067",
      color: "#08524b",
      glyph: "✓",
      label: "Stated",
      dash: "",
    };
  }

  const rungPositions = {
    solution: 86,
    test: 200,
    requirement: 314,
    need: 428,
  };

  const rungNotes = {
    need: "starting point",
    requirement: "quantity, target, condition",
    test: "evidence and conditions",
    solution: "timing, not a required choice",
  };

  function renderDiagram(result) {
    const description =
      "The requirement ladder from need to measurable requirement to test specification to candidate solution. " +
      result.rungs
        .map(function (rung) {
          return rung.label + ": " + rung.state + " (" + rung.detail + ")";
        })
        .join("; ") +
      ". " +
      result.message;

    const warningLines = [];
    if (!result.checks.requirementMeasurable) {
      warningLines.push("Requirement is vague.");
    }
    if (!result.checks.evidenceTestable) {
      warningLines.push("Acceptance evidence is qualitative.");
    }
    if (result.testCoverageGaps.length > 0) {
      warningLines.push(
        "Missing test conditions: " +
          result.testCoverageGaps
            .map(function (gap) {
              return gap.label;
            })
            .join(", ") +
          ".",
      );
    }
    if (result.missingConstraints.length > 0) {
      warningLines.push(
        "Missing constraints: " +
          result.missingConstraints
            .map(function (constraint) {
              return constraint.label;
            })
            .join(", ") +
          ".",
      );
    }
    if (result.checks.prematureSolution) {
      warningLines.push("A proposed solution is premature.");
    }

    const noWarnings = warningLines.length === 0;
    if (noWarnings) {
      warningLines.push("No warnings. The ladder is ready.");
    }

    const timingLine = !result.checks.solutionProposed
      ? "Solution timing: not chosen (not a gap)."
      : result.checks.prematureSolution
        ? "Solution timing: proposed too soon."
        : "Solution timing: proposed candidate; not a selection.";

    const parts = [
      '<title id="diagram-title">The requirement ladder</title>',
      '<desc id="diagram-desc">' + escapeXml(description) + "</desc>",
      "<defs>",
      '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" ' +
        'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        '<path d="M 0 0 L 10 5 L 0 10 z" fill="#524a3d"/></marker>',
      "</defs>",
      '<rect x="0" y="0" width="900" height="610" fill="#fffdf8"/>',
      '<text x="30" y="38" font-size="13.5" font-weight="700" fill="#1c2530">' +
        "Build the ladder upward: need → requirement → test specification → candidate solution" +
        "</text>",
      '<text x="30" y="60" font-size="11.5" fill="#596371">' +
        "The candidate-solution rung records timing; it is never a required choice." +
        "</text>",
      '<line x1="58" y1="74" x2="58" y2="520" stroke="#6b6354" stroke-width="3"/>',
      '<line x1="442" y1="74" x2="442" y2="520" stroke="#6b6354" stroke-width="3"/>',
      '<line x1="250" y1="424" x2="250" y2="392" stroke="#524a3d" ' +
        'stroke-width="2.2" marker-end="url(#arrow)"/>',
      '<line x1="250" y1="310" x2="250" y2="278" stroke="#524a3d" ' +
        'stroke-width="2.2" marker-end="url(#arrow)"/>',
      '<line x1="250" y1="196" x2="250" y2="164" stroke="#524a3d" ' +
        'stroke-width="2.2" marker-end="url(#arrow)"/>',
      '<rect x="500" y="80" width="376" height="460" rx="16" ' +
        'fill="#fbf7ed" stroke="#d9d0be"/>',
      '<text x="520" y="110" font-size="14" font-weight="700" fill="#1c2530">' +
        "Warnings and solution timing" +
        "</text>",
    ];

    if (result.rungs.length) {
      // Rail labels make the two uprights legible as a ladder.
      parts.push(
        '<text x="45" y="548" text-anchor="middle" font-size="10.5" ' +
          'fill="#596371">need</text>',
        '<text x="45" y="76" text-anchor="middle" font-size="10.5" ' +
          'fill="#596371">solution</text>',
      );
    }

    result.rungs.forEach(function (rung) {
      const y = rungPositions[rung.key];
      const style = rungStyle(rung);
      parts.push(
        `<rect x="78" y="${y}" width="344" height="74" rx="12" ` +
          `fill="${style.fill}" stroke="${style.stroke}" stroke-width="2"${style.dash}/>`,
        `<text x="98" y="${y + 26}" font-size="15.5" font-weight="700" ` +
          `fill="#1c2530">${escapeXml(rung.label)}</text>`,
        `<text x="98" y="${y + 48}" font-size="12.5" font-weight="700" ` +
          `fill="${style.color}">${style.glyph} ${escapeXml(style.label)}</text>`,
        `<text x="98" y="${y + 65}" font-size="10.5" fill="#657080">` +
          `${escapeXml(rungNotes[rung.key] || "")}</text>`,
      );
    });

    let textY = 138;
    warningLines.forEach(function (line) {
      const wrapped = wrapText(line, 50);
      wrapped.forEach(function (part, index) {
        parts.push(
          `<text x="${520 + (index === 0 ? 0 : 12)}" y="${textY}" ` +
            `font-size="11.5" fill="${noWarnings ? "#08524b" : "#25303b"}">` +
            `${index === 0 ? "• " : ""}${escapeXml(part)}</text>`,
        );
        textY += 17;
      });
      textY += 4;
    });

    textY += 7;
    const timingColor = result.checks.prematureSolution
      ? "#7c2f1e"
      : result.checks.solutionProposed
        ? "#08524b"
        : "#45505d";
    wrapText(timingLine, 50).forEach(function (part, index) {
      parts.push(
        `<text x="${520 + (index === 0 ? 0 : 12)}" y="${textY}" ` +
          `font-size="11.5" font-weight="700" fill="${timingColor}">` +
          `${index === 0 ? "• " : ""}${escapeXml(part)}</text>`,
      );
      textY += 17;
    });

    parts.push(
      '<text x="520" y="522" font-size="11.5" fill="#596371">' +
        "Constraints and assumptions apply at every rung." +
        "</text>",
      '<text x="30" y="574" font-size="11.5" fill="#596371">' +
        "The solution rung records timing; it is never a required choice." +
        "</text>",
      '<text x="30" y="594" font-size="11.5" fill="#596371">' +
        "No controller or gain is selected by this checklist." +
        "</text>",
    );

    diagram.innerHTML = parts.join("");
  }

  function updateStatus(result) {
    controls.reviewStatus.textContent = result.reviewReady
      ? "Review-ready brief"
      : "Not review-ready";
    controls.reviewStatus.setAttribute(
      "data-state",
      result.reviewReady ? "ready" : "not-ready",
    );

    controls.checkRequirement.textContent = result.checks.requirementMeasurable
      ? "Yes"
      : "No";
    controls.checkRequirement.setAttribute(
      "data-value",
      result.checks.requirementMeasurable ? "yes" : "no",
    );
    controls.checkEvidence.textContent = result.checks.evidenceTestable
      ? "Yes"
      : "No";
    controls.checkEvidence.setAttribute(
      "data-value",
      result.checks.evidenceTestable ? "yes" : "no",
    );
    controls.checkCoverage.textContent = result.checks.coverageComplete
      ? "Yes"
      : "No";
    controls.checkCoverage.setAttribute(
      "data-value",
      result.checks.coverageComplete ? "yes" : "no",
    );
    controls.checkConstraints.textContent = result.checks.constraintsComplete
      ? "Yes"
      : "No";
    controls.checkConstraints.setAttribute(
      "data-value",
      result.checks.constraintsComplete ? "yes" : "no",
    );

    let solutionText;
    let solutionValue;
    if (!result.checks.solutionProposed) {
      solutionText = "Not chosen";
      solutionValue = "yes";
    } else if (result.checks.prematureSolution) {
      solutionText = "Proposed too soon";
      solutionValue = "no";
    } else {
      solutionText = "Proposed candidate";
      solutionValue = "yes";
    }
    controls.checkSolution.textContent = solutionText;
    controls.checkSolution.setAttribute("data-value", solutionValue);

    if (result.missingItems.length > 0) {
      controls.missingItems.className = "note";
      controls.missingItems.textContent =
        "Missing: " + result.missingItems.join("; ") + ".";
    } else {
      controls.missingItems.className = "note quiet";
      controls.missingItems.textContent = "No missing items.";
    }

    controls.message.textContent = result.message;

    const coverageCount = countFlags(
      result.settings.testCoverage,
      model.TEST_CONDITIONS,
    );
    const constraintCount = countFlags(
      result.settings.constraints,
      model.CONSTRAINTS,
    );
    const solutionDescription = !result.checks.solutionProposed
      ? "not chosen"
      : result.checks.prematureSolution
        ? "proposed too soon"
        : "proposed candidate";

    controls.caption.textContent =
      "Requirement: " +
      (result.checks.requirementMeasurable ? "measurable" : "vague") +
      "; acceptance evidence: " +
      (result.checks.evidenceTestable ? "quantitative" : "qualitative") +
      "; test coverage: " +
      coverageCount +
      " of " +
      model.TEST_CONDITIONS.length +
      " conditions; constraints: " +
      constraintCount +
      " of " +
      model.CONSTRAINTS.length +
      "; solution timing: " +
      solutionDescription +
      ". " +
      (result.reviewReady
        ? "The brief is review-ready."
        : "The ladder is not review-ready.");

    const summary =
      (result.reviewReady ? "Review-ready brief" : "Not review-ready") +
      ". Requirement " +
      (result.checks.requirementMeasurable ? "measurable" : "vague") +
      "; evidence " +
      (result.checks.evidenceTestable ? "testable" : "not testable") +
      "; test coverage " +
      (result.checks.coverageComplete ? "complete" : "has gaps") +
      "; constraints " +
      (result.checks.constraintsComplete ? "complete" : "incomplete") +
      ". Solution timing: " +
      solutionDescription +
      "." +
      (result.missingItems.length > 0
        ? " Missing: " + result.missingItems.join("; ") + "."
        : "") +
      (result.checks.prematureSolution
        ? " The proposed solution is premature."
        : "");
    ui.announce(liveSummary, summary);
  }

  function renderNow() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.analyze(settings);
    writeSettings(settings);
    renderDiagram(result);
    updateStatus(result);
  }

  const scheduleRender = ui.scheduleFrame(renderNow);

  function applySettings(input) {
    const settings = model.normalizeSettings(input);
    writeSettings(settings);
    scheduleRender();
  }

  requirementQualityInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  acceptanceEvidenceInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  solutionTimingInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  testCoverageInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  constraintInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });

  document.querySelectorAll("[data-preset]").forEach(function (button) {
    button.addEventListener("click", function () {
      const preset = model.PRESETS[button.getAttribute("data-preset")];
      if (preset) {
        applySettings(preset.settings);
      }
    });
  });

  document.getElementById("reset").addEventListener("click", function () {
    applySettings(model.DEFAULTS);
  });

  ui.bindPin(document.getElementById("pin-image"), {
    announcer: liveSummary,
  });

  applySettings(model.DEFAULTS);
})();
