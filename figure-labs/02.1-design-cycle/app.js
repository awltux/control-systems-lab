(function () {
  "use strict";

  const model = window.Figure21Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");

  const stageInputs = Array.from(
    document.querySelectorAll('input[name="stage"]'),
  );
  const evidenceInputs = Array.from(
    document.querySelectorAll("[data-evidence]"),
  );
  const evidenceGroups = Array.from(
    document.querySelectorAll("[data-evidence-group]"),
  );

  const controls = {
    overviewNote: document.getElementById("evidence-overview-note"),
    stageStatus: document.getElementById("stage-status"),
    stageEvidence: document.getElementById("stage-evidence"),
    missingEvidence: document.getElementById("missing-evidence"),
    packetStatus: document.getElementById("packet-status"),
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

  function selectedStageKey() {
    const selected = stageInputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : model.DEFAULTS.stage;
  }

  function readSettings() {
    const evidence = {};

    model.STAGES.forEach(function (stage) {
      evidence[stage.key] = {};
      stage.evidence.forEach(function (item) {
        evidence[stage.key][item.key] = false;
      });
    });

    evidenceInputs.forEach(function (input) {
      const stageKey = input.getAttribute("data-stage");
      const evidenceKey = input.getAttribute("data-evidence");
      if (
        evidence[stageKey] &&
        Object.prototype.hasOwnProperty.call(evidence[stageKey], evidenceKey)
      ) {
        evidence[stageKey][evidenceKey] = input.checked;
      }
    });

    return {
      stage: selectedStageKey(),
      evidence,
    };
  }

  function syncEvidenceGroups(stageKey) {
    evidenceGroups.forEach(function (group) {
      group.hidden =
        group.getAttribute("data-evidence-group") !== stageKey;
    });
    controls.overviewNote.hidden = stageKey !== model.OVERVIEW_KEY;
  }

  function writeSettings(settings) {
    stageInputs.forEach(function (input) {
      input.checked = input.value === settings.stage;
    });
    evidenceInputs.forEach(function (input) {
      const stageKey = input.getAttribute("data-stage");
      const evidenceKey = input.getAttribute("data-evidence");
      input.checked = Boolean(
        settings.evidence[stageKey] &&
          settings.evidence[stageKey][evidenceKey],
      );
    });
    syncEvidenceGroups(settings.stage);
  }

  function boxTitle(stage, index, selectedKey, result) {
    const x = 24 + index * 186;
    const y = 44;
    const width = 168;
    const height = 184;
    const selected = selectedKey === stage.key;
    const fill = selected
      ? "#e2f1ed"
      : stage.ready
        ? "#f5fbf9"
        : "#fbf0dc";
    const stroke = selected
      ? "#1c2530"
      : stage.ready
        ? "#0d7067"
        : "#b6492e";
    const strokeWidth = selected ? 3.5 : 2;
    const parts = [
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="14" ` +
        `fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`,
      `<text x="${x + 16}" y="${y + 28}" font-size="16" font-weight="700" ` +
        `fill="#1c2530">${escapeXml(stage.label)}</text>`,
    ];

    if (selected) {
      parts.push(
        `<text x="${x + width - 14}" y="${y + 26}" text-anchor="end" ` +
          `font-size="10.5" font-weight="700" fill="#08524b">selected</text>`,
      );
    }

    parts.push(
      `<text x="${x + 16}" y="${y + 48}" font-size="11" font-weight="700" ` +
        `fill="${stage.ready ? "#08524b" : "#7c2f1e"}">` +
        `${stage.present}/${stage.total} ${stage.ready ? "ready" : "gap"}</text>`,
    );

    model.STAGES[index].evidence.forEach(function (item, itemIndex) {
      const present = Boolean(
        result.settings.evidence[stage.key][item.key],
      );
      const itemY = y + 76 + itemIndex * 22;
      parts.push(
        `<text x="${x + 15}" y="${itemY}" font-size="12" font-weight="700" ` +
          `fill="${present ? "#0d7067" : "#a13d2a"}">` +
          `${present ? "✓" : "×"}</text>`,
        `<text x="${x + 32}" y="${itemY}" font-size="10.5" ` +
          `fill="${present ? "#25303b" : "#8d3220"}">` +
          `${escapeXml(item.label)}</text>`,
      );
    });

    return parts.join("");
  }

  function renderDiagram(result) {
    const selectedKey = result.selectedStage
      ? result.selectedStage.key
      : null;
    let description =
      "The five-stage design cycle: Frame, Model, Design, Test, Learn. ";

    result.stages.forEach(function (stage) {
      description +=
        stage.label +
        " has " +
        stage.present +
        " of " +
        stage.total +
        " evidence items present" +
        (stage.ready
          ? ". "
          : "; missing " +
            stage.missing
              .map(function (item) {
                return item.label;
              })
              .join(", ") +
            ". ");
    });

    if (result.selectedStage) {
      description += "Selected stage: " + result.selectedStage.label + ". ";
    } else {
      description += "Overview mode. ";
    }
    description +=
      "Return paths show that a failed test returns to Design or Model and that learning can reopen the Frame.";

    const parts = [
      '<title id="diagram-title">The five-stage design cycle and its evidence</title>',
      '<desc id="diagram-desc">' + escapeXml(description) + "</desc>",
      "<defs>",
      '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" ' +
        'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        '<path d="M 0 0 L 10 5 L 0 10 z" fill="#524a3d"/></marker>',
      '<marker id="arrowReturn" viewBox="0 0 10 10" refX="9" refY="5" ' +
        'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        '<path d="M 0 0 L 10 5 L 0 10 z" fill="#a13d2a"/></marker>',
      "</defs>",
      '<rect x="0" y="0" width="960" height="440" fill="#fffdf8"/>',
      '<text x="24" y="24" font-size="11" fill="#596371">' +
        "✓ evidence present    × evidence missing    selected stage outlined" +
        "</text>",
    ];

    for (let index = 0; index < 4; index += 1) {
      const x1 = 24 + index * 186 + 168;
      const x2 = 24 + (index + 1) * 186;
      parts.push(
        `<line x1="${x1}" y1="136" x2="${x2}" y2="136" stroke="#524a3d" ` +
          'stroke-width="2.2" marker-end="url(#arrow)"/>',
      );
    }

    parts.push(
      '<path d="M 666 228 L 666 270 Q 666 278 658 278 L 488 278 ' +
        'Q 480 278 480 270 L 480 230" fill="none" stroke="#a13d2a" ' +
        'stroke-width="2.2" stroke-dasharray="7 5" ' +
        'marker-end="url(#arrowReturn)"/>',
      '<text x="574" y="298" text-anchor="middle" font-size="11" ' +
        'font-weight="700" fill="#8d3220">failed test returns to Design or Model</text>',
      '<path d="M 852 228 L 852 330 Q 852 338 844 338 L 116 338 ' +
        'Q 108 338 108 330 L 108 230" fill="none" stroke="#a13d2a" ' +
        'stroke-width="2.2" stroke-dasharray="7 5" ' +
        'marker-end="url(#arrowReturn)"/>',
      '<text x="480" y="358" text-anchor="middle" font-size="11" ' +
        'font-weight="700" fill="#8d3220">learning can reopen the Frame</text>',
    );

    result.stages.forEach(function (stage, index) {
      parts.push(boxTitle(stage, index, selectedKey, result));
    });

    parts.push(
      '<text x="480" y="410" text-anchor="middle" font-size="12" fill="#596371">' +
        "Forward arrows are evidence flow. Dashed arrows are returns, not a one-way waterfall." +
        "</text>",
    );

    diagram.innerHTML = parts.join("");
  }

  function updateStatus(result) {
    const selected = result.selectedStage;
    const overview = result.settings.stage === model.OVERVIEW_KEY;

    if (overview) {
      controls.stageStatus.textContent = "Overview";
      controls.stageStatus.setAttribute("data-state", "overview");
    } else {
      controls.stageStatus.textContent =
        selected.label + (selected.ready ? " ready" : " incomplete");
      controls.stageStatus.setAttribute(
        "data-state",
        selected.ready ? "ready" : "incomplete",
      );
    }

    controls.stageEvidence.innerHTML = "";

    if (overview) {
      result.stages.forEach(function (stage) {
        const row = document.createElement("li");
        const label = document.createElement("span");
        const value = document.createElement("span");
        label.textContent = stage.label + (stage.ready ? " — ready" : " — gap");
        value.className = "check-value";
        value.setAttribute("data-value", stage.ready ? "yes" : "no");
        value.textContent = stage.present + " of " + stage.total;
        row.appendChild(label);
        row.appendChild(value);
        controls.stageEvidence.appendChild(row);
      });
    } else {
      const definition = model.STAGES.find(function (stage) {
        return stage.key === selected.key;
      });
      definition.evidence.forEach(function (item) {
        const present = Boolean(
          result.settings.evidence[selected.key][item.key],
        );
        const row = document.createElement("li");
        const label = document.createElement("span");
        const value = document.createElement("span");
        label.textContent = item.label;
        value.className = "check-value";
        value.setAttribute("data-value", present ? "yes" : "no");
        value.textContent = present ? "Present" : "Missing";
        row.appendChild(label);
        row.appendChild(value);
        controls.stageEvidence.appendChild(row);
      });
    }

    const missing = result.missingEvidence;
    if (selected && missing.length === 0) {
      controls.missingEvidence.className = "note quiet";
      controls.missingEvidence.textContent =
        "This stage has all its evidence. Other stages may still have gaps.";
    } else if (missing.length > 0) {
      controls.missingEvidence.className = "note";
      controls.missingEvidence.textContent =
        "Missing evidence: " +
        missing
          .map(function (item) {
            return overview
              ? item.stageLabel + ": " + item.label
              : item.label;
          })
          .join("; ") +
        ".";
    } else {
      controls.missingEvidence.className = "note quiet";
      controls.missingEvidence.textContent = "No evidence is missing.";
    }

    controls.packetStatus.textContent =
      "Complete review packet: " +
      (result.completeReviewPacket ? "Yes" : "No");
    controls.packetStatus.setAttribute(
      "data-value",
      result.completeReviewPacket ? "yes" : "no",
    );
    controls.message.textContent = result.message;

    if (overview) {
      controls.caption.textContent =
        "Overview: " +
        result.readyStageCount +
        " of " +
        result.stageCount +
        " stages have all their evidence. " +
        (result.completeReviewPacket
          ? "A complete review packet exists."
          : "The review packet is incomplete.");
    } else {
      controls.caption.textContent =
        selected.label +
        ": " +
        selected.present +
        " of " +
        selected.total +
        " evidence items present. " +
        (selected.ready ? "This stage is ready." : "This stage has gaps.") +
        " " +
        (result.completeReviewPacket
          ? "A complete review packet exists."
          : "The review packet is incomplete.");
    }

    const summary =
      (overview ? "Overview" : selected.label) +
      ". " +
      (overview
        ? result.readyStageCount +
          " of " +
          result.stageCount +
          " stages have all their evidence."
        : selected.present +
          " of " +
          selected.total +
          " evidence items present.") +
      " Complete review packet: " +
      (result.completeReviewPacket ? "yes" : "no") +
      "." +
      (missing.length > 0
        ? " Missing: " +
          missing
            .map(function (item) {
              return overview
                ? item.stageLabel + " " + item.label
                : item.label;
            })
            .join(", ") +
          "."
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

  stageInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  evidenceInputs.forEach(function (input) {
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
