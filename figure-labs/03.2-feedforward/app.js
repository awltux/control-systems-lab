(function () {
  "use strict";

  const model = window.Figure32Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");

  const signInputs = Array.from(
    document.querySelectorAll('input[name="feedforwardSign"]'),
  );
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    feedback: document.getElementById("feedback"),
    feedforward: document.getElementById("feedforward"),
    doorMeasured: document.getElementById("door-measured"),
    pathStatus: document.getElementById("path-status"),
    checkFeedback: document.getElementById("check-feedback"),
    checkFeedforward: document.getElementById("check-feedforward"),
    checkSign: document.getElementById("check-sign"),
    checkDoor: document.getElementById("check-door"),
    checkCovered: document.getElementById("check-covered"),
    checkActivePaths: document.getElementById("check-active-paths"),
    whatRemains: document.getElementById("what-remains"),
    message: document.getElementById("message"),
    warnings: document.getElementById("warnings"),
    statusDetail: document.getElementById("status-detail"),
    caption: document.getElementById("diagram-caption"),
  };

  const COLORS = {
    paper: "#fffdf8",
    ink: "#1c2530",
    body: "#39424d",
    muted: "#596371",
    line: "#b9ad96",
    lightLine: "#e5ddcd",
    paperWarm: "#fbf7ed",
    teal: "#0d7067",
    tealDark: "#08524b",
    tealSoft: "#e2f1ed",
    coral: "#b6492e",
    coralDark: "#7c2f1e",
    coralSoft: "#fbe9e2",
    amber: "#995a0d",
    amberDark: "#6c4108",
    amberSoft: "#fbf0dc",
    disabled: "#b9ad96",
    disabledText: "#8a8172",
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

  function checkedValue(inputs, fallback) {
    const selected = inputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : fallback;
  }

  function svgText(x, y, content, options) {
    const settings = options || {};
    const anchor = settings.anchor
      ? ` text-anchor="${settings.anchor}"`
      : "";
    const weight = settings.weight ? ` font-weight="${settings.weight}"` : "";
    return (
      `<text x="${x}" y="${y}" font-size="${settings.fontSize || 13}"` +
      `${anchor}${weight} fill="${settings.fill || COLORS.ink}">` +
      `${escapeXml(content)}</text>`
    );
  }

  function rectBox(x, y, width, height, options) {
    const settings = options || {};
    return (
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" ` +
      `rx="${settings.rx === undefined ? 12 : settings.rx}" ` +
      `fill="${settings.fill || COLORS.paper}" ` +
      `stroke="${settings.stroke || COLORS.line}" ` +
      `stroke-width="${settings.strokeWidth || 1.8}"` +
      (settings.dash ? ` stroke-dasharray="${settings.dash}"` : "") +
      "/>"
    );
  }

  function arrowLine(x1, y1, x2, y2, color, markerId, dash) {
    return (
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ` +
      `stroke="${color}" stroke-width="2.2"` +
      (dash ? ` stroke-dasharray="${dash}"` : "") +
      (markerId ? ` marker-end="url(#${markerId})"` : "") +
      "/>"
    );
  }

  function marker(id, color) {
    return (
      `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" ` +
      `markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
      `<path d="M 0 0 L 10 5 L 0 10 z" fill="${color}"/></marker>`
    );
  }

  function readSettings() {
    return {
      feedback: controls.feedback.checked,
      feedforward: controls.feedforward.checked,
      doorMeasured: controls.doorMeasured.checked,
      feedforwardSign: checkedValue(
        signInputs,
        model.DEFAULTS.feedforwardSign,
      ),
    };
  }

  function writeSettings(settings) {
    controls.feedback.checked = settings.feedback;
    controls.feedforward.checked = settings.feedforward;
    controls.doorMeasured.checked = settings.doorMeasured;
    signInputs.forEach(function (input) {
      input.checked = input.value === settings.feedforwardSign;
    });
  }

  function badgeFor(result) {
    if (result.feedforwardReversedAction) {
      return { text: "Reversed feedforward", tone: "incomplete" };
    }
    if (result.activePaths.length === 0) {
      return { text: "No active path", tone: "incomplete" };
    }
    if (result.feedbackActive && result.feedforwardCorrectAction) {
      return { text: "Both paths active", tone: "closed-loop" };
    }
    if (result.feedbackActive && !result.feedforwardCorrectAction) {
      return { text: "Feedback only", tone: "open-loop" };
    }
    if (!result.feedbackActive && result.feedforwardCorrectAction) {
      return { text: "Feedforward only", tone: "open-loop" };
    }
    return { text: "No active path", tone: "incomplete" };
  }

  function updateStatus(result) {
    const badge = badgeFor(result);
    controls.pathStatus.textContent = badge.text;
    controls.pathStatus.setAttribute("data-loop", badge.tone);

    controls.checkFeedback.textContent = result.feedbackActive ? "On" : "Off";
    controls.checkFeedback.setAttribute(
      "data-value",
      result.feedbackActive ? "yes" : "no",
    );

    let feedforwardText;
    if (!result.feedforwardConfigured) {
      feedforwardText = "Off";
    } else if (result.feedforwardBlocked) {
      feedforwardText = "Inactive — no door input";
    } else if (result.feedforwardSignReversed) {
      feedforwardText = "On — reversed sign";
    } else {
      feedforwardText = "On — correct sign";
    }
    controls.checkFeedforward.textContent = feedforwardText;
    controls.checkFeedforward.setAttribute(
      "data-value",
      result.feedforwardCorrectAction ? "yes" : "no",
    );

    controls.checkSign.textContent = result.feedforwardSignReversed
      ? "Reversed"
      : "Correct";
    controls.checkSign.setAttribute(
      "data-value",
      result.feedforwardSignReversed ? "no" : "yes",
    );

    controls.checkDoor.textContent = result.doorMeasured
      ? "Measured"
      : "Not measured";
    controls.checkDoor.setAttribute(
      "data-value",
      result.doorMeasured ? "yes" : "no",
    );

    let coveredText;
    if (result.doorDisturbanceCovered) {
      coveredText = "Yes";
    } else if (result.doorDisturbanceWorsened) {
      coveredText = "No — reversed action";
    } else {
      coveredText = "No";
    }
    controls.checkCovered.textContent = coveredText;
    controls.checkCovered.setAttribute(
      "data-value",
      result.doorDisturbanceCovered ? "yes" : "no",
    );

    let pathText;
    if (result.activePaths.length === 0) {
      pathText = "None";
    } else if (
      result.activePaths.length === 2
    ) {
      pathText = "Feedback + feedforward";
    } else if (result.activePaths[0] === "feedback") {
      pathText = "Feedback";
    } else {
      pathText = "Feedforward";
    }
    controls.checkActivePaths.textContent = pathText;
    controls.checkActivePaths.setAttribute(
      "data-value",
      result.activePaths.length > 0 ? "yes" : "no",
    );

    controls.whatRemains.textContent = result.whatRemainsForFeedback;
    controls.message.textContent = result.message;
    controls.statusDetail.textContent = result.status;

    if (result.warnings.length > 0) {
      controls.warnings.className = "note";
      controls.warnings.textContent = "Warnings: " + result.warnings.join(" ");
    } else {
      controls.warnings.className = "note quiet";
      controls.warnings.textContent = "No warnings for this topology.";
    }
  }

  function writeCaption(result) {
    const pathText =
      result.activePaths.length === 0
        ? "no active path"
        : result.activePaths.join(" + ") + " active";
    let coverageText;
    if (result.doorDisturbanceCovered) {
      coverageText =
        "the known door disturbance is covered by feedforward";
    } else if (result.doorDisturbanceWorsened) {
      coverageText =
        "the reversed feedforward action adds to the door disturbance";
    } else {
      coverageText =
        "feedforward does not cover the door disturbance";
    }

    controls.caption.textContent =
      `Topology only: ${pathText}. The door state is ${
        result.doorMeasured ? "measured" : "not measured"
      }; ${coverageText}. ${result.whatRemainsForFeedback} ` +
      "No time response or controller gain is modeled.";
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 600;

    const feedbackActive = result.feedbackActive;
    const doorMeasured = result.doorMeasured;

    let feedforwardColor = COLORS.teal;
    let feedforwardMarker = "arrow-teal";
    let feedforwardDash = "";
    let feedforwardFill = COLORS.tealSoft;
    let feedforwardActionLabel = "Opposes the door opening";
    let feedforwardActionColor = COLORS.tealDark;

    if (!result.feedforwardConfigured) {
      feedforwardColor = COLORS.disabled;
      feedforwardMarker = "arrow-muted";
      feedforwardDash = "7 6";
      feedforwardFill = COLORS.paper;
      feedforwardActionLabel = "Feedforward off";
      feedforwardActionColor = COLORS.amberDark;
    } else if (result.feedforwardBlocked) {
      feedforwardColor = COLORS.disabled;
      feedforwardMarker = "arrow-muted";
      feedforwardDash = "7 6";
      feedforwardFill = COLORS.paper;
      feedforwardActionLabel = "No door input";
      feedforwardActionColor = COLORS.amberDark;
    } else if (result.feedforwardSignReversed) {
      feedforwardColor = COLORS.coral;
      feedforwardMarker = "arrow-fault";
      feedforwardDash = "";
      feedforwardFill = COLORS.coralSoft;
      feedforwardActionLabel = "Reversed: adds to the door opening";
      feedforwardActionColor = COLORS.coralDark;
    }

    const feedbackColor = feedbackActive ? COLORS.teal : COLORS.disabled;
    const feedbackMarker = feedbackActive ? "arrow-teal" : "arrow-muted";
    const feedbackDash = feedbackActive ? "" : "7 6";
    const feedbackFill = feedbackActive ? COLORS.tealSoft : COLORS.paper;

    const feedbackPart = feedbackActive
      ? "Feedback path active."
      : "Feedback path off; no temperature measurement returns to the comparator.";
    let feedforwardPart;
    if (!result.feedforwardConfigured) {
      feedforwardPart = "Feedforward path off.";
    } else if (result.feedforwardBlocked) {
      feedforwardPart =
        "Feedforward path inactive because the door state is not measured; it has no input.";
    } else if (result.feedforwardSignReversed) {
      feedforwardPart =
        "Feedforward path active with the reversed sign, so its action adds to the door opening.";
    } else {
      feedforwardPart =
        "Feedforward path active with the correct sign to oppose the door opening.";
    }

    const subtitle =
      `Feedback: ${feedbackActive ? "on" : "off"} · ` +
      `Feedforward: ${
        !result.feedforwardConfigured
          ? "off"
          : result.feedforwardBlocked
            ? "inactive (no door input)"
            : result.feedforwardSignReversed
              ? "on (reversed sign)"
              : "on (correct sign)"
      } · Door: ${doorMeasured ? "measured" : "not measured"}. Topology only; no time response.`;

    const description =
      "Static topology block diagram of the greenhouse example. " +
      "The temperature feedback loop runs from reference temperature through the comparator, controller, actuator/heater, and plant/greenhouse to output temperature, with a temperature sensor returning a measurement. " +
      "The door opening is a load disturbance at the plant; a door-state sensor and feedforward block drive the actuator/plant input. " +
      feedbackPart +
      " " +
      feedforwardPart +
      " " +
      result.status +
      " The controller is a block only; no controller gain or controller rule is chosen. No time response is modeled.";

    const parts = [];

    parts.push(
      `<title id="diagram-title">${escapeXml("Figure 3.2 — feedback and feedforward in a greenhouse")}</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      "<defs>",
      marker("arrow-forward", COLORS.body),
      marker("arrow-teal", COLORS.teal),
      marker("arrow-fault", COLORS.coral),
      marker("arrow-muted", COLORS.disabled),
      marker("arrow-disturbance", COLORS.amber),
      "</defs>",
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 32, "Figure 3.2 — feedback and feedforward", {
        fontSize: 21,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 55, subtitle, { fontSize: 13, fill: COLORS.muted }),
      `<line x1="24" y1="66" x2="876" y2="66" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
    );

    // Top row: door-state sensor and the feedforward block.
    parts.push(
      rectBox(300, 78, 120, 62, {
        fill: feedforwardFill,
        stroke: feedforwardColor,
        dash: feedforwardDash,
      }),
      svgText(360, 105, "Feedforward", {
        fontSize: 13.5,
        weight: 700,
        anchor: "middle",
        fill: result.feedforwardActive
          ? COLORS.ink
          : COLORS.disabledText,
      }),
      svgText(360, 123, "block", {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      rectBox(490, 78, 160, 62, {
        fill: doorMeasured ? COLORS.tealSoft : COLORS.paper,
        stroke: doorMeasured ? COLORS.teal : COLORS.disabled,
        dash: doorMeasured ? "" : "7 6",
      }),
      svgText(570, 103, "Door-state", {
        fontSize: 13.5,
        weight: 700,
        anchor: "middle",
        fill: doorMeasured ? COLORS.ink : COLORS.disabledText,
      }),
      svgText(570, 121, "sensor", {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(
        490,
        109,
        420,
        109,
        feedforwardColor,
        feedforwardMarker,
        feedforwardDash,
      ),
      arrowLine(
        360,
        140,
        360,
        232,
        feedforwardColor,
        feedforwardMarker,
        feedforwardDash,
      ),
      svgText(372, 174, feedforwardActionLabel, {
        fontSize: 11.5,
        weight: 700,
        fill: feedforwardActionColor,
      }),
    );

    if (!doorMeasured) {
      parts.push(
        svgText(570, 136, "not measuring", {
          fontSize: 10.5,
          anchor: "middle",
          fill: COLORS.amberDark,
        }),
      );
    }

    // Door opening as the load disturbance, and the door-state measurement
    // link when the door is measured.
    parts.push(
      `<line x1="570" y1="140" x2="570" y2="150" stroke="${
        doorMeasured ? COLORS.teal : COLORS.disabled
      }" stroke-width="1.8" stroke-dasharray="2 4"/>`,
      arrowLine(
        570,
        150,
        570,
        188,
        COLORS.amber,
        "arrow-disturbance",
      ),
      svgText(580, 166, "Door opening (load disturbance)", {
        fontSize: 12,
        fill: COLORS.amberDark,
      }),
    );

    // Forward chain: reference, comparator, controller, input junction,
    // actuator/heater, and plant/greenhouse.
    parts.push(
      rectBox(16, 200, 112, 100),
      svgText(72, 236, "Reference", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(72, 257, "temperature", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(128, 250, 152, 250, COLORS.body, "arrow-forward"),
      `<circle cx="172" cy="250" r="20" fill="${COLORS.paper}" stroke="${COLORS.body}" stroke-width="1.8"/>`,
      svgText(172, 218, "Comparator", {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      svgText(161, 257, "+", {
        fontSize: 18,
        weight: 700,
        anchor: "middle",
      }),
    );
    if (feedbackActive) {
      parts.push(
        svgText(183, 266, "−", {
          fontSize: 18,
          weight: 700,
          anchor: "middle",
        }),
      );
    }

    parts.push(
      arrowLine(192, 250, 222, 250, COLORS.body, "arrow-forward"),
      svgText(207, 238, "error", {
        fontSize: 11,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      rectBox(222, 200, 108, 100),
      svgText(276, 236, "Controller", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(276, 256, "no gain chosen", {
        fontSize: 11.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      svgText(276, 274, "no rule chosen", {
        fontSize: 11.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(330, 250, 342, 250, COLORS.body, "arrow-forward"),
      `<circle cx="360" cy="250" r="18" fill="${
        result.feedforwardActive ? COLORS.tealSoft : COLORS.paper
      }" stroke="${COLORS.body}" stroke-width="1.8"/>`,
      svgText(360, 257, "+", {
        fontSize: 18,
        weight: 700,
        anchor: "middle",
      }),
      svgText(360, 330, "actuator / plant input", {
        fontSize: 11.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(378, 250, 404, 250, COLORS.body, "arrow-forward"),
      rectBox(404, 200, 112, 100),
      svgText(460, 238, "Actuator /", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(460, 258, "heater", {
        fontSize: 13,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(516, 250, 544, 250, COLORS.body, "arrow-forward"),
      rectBox(544, 190, 156, 120),
      svgText(622, 230, "Plant /", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(622, 252, "greenhouse", {
        fontSize: 13,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(700, 250, 860, 250, COLORS.body, "arrow-forward"),
      svgText(720, 228, "Output temperature", {
        fontSize: 12.5,
        fill: COLORS.muted,
      }),
    );

    // Temperature feedback path.
    parts.push(
      `<path d="M 830 250 V 425 H 700" fill="none" stroke="${feedbackColor}" stroke-width="2.2"${
        feedbackDash ? ` stroke-dasharray="${feedbackDash}"` : ""
      } marker-end="url(#${feedbackMarker})"/>`,
      rectBox(544, 390, 156, 70, {
        fill: feedbackFill,
        stroke: feedbackColor,
        dash: feedbackDash,
      }),
      svgText(622, 420, "Temperature", {
        fontSize: 13.5,
        weight: 700,
        anchor: "middle",
        fill: feedbackActive ? COLORS.ink : COLORS.disabledText,
      }),
      svgText(622, 439, "sensor", {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.muted,
      }),
    );

    if (feedbackActive) {
      parts.push(
        `<path d="M 544 425 H 172 V 270" fill="none" stroke="${COLORS.teal}" stroke-width="2.2" marker-end="url(#arrow-teal)"/>`,
        svgText(300, 412, "measurement", {
          fontSize: 12.5,
          weight: 700,
          fill: COLORS.tealDark,
        }),
      );
    } else {
      parts.push(
        `<path d="M 544 425 H 260" fill="none" stroke="${COLORS.disabled}" stroke-width="2.2" stroke-dasharray="7 6"/>`,
        `<circle cx="248" cy="425" r="9" fill="${COLORS.paper}" stroke="${COLORS.amber}" stroke-width="2"/>`,
        `<path d="M 244 421 L 252 429 M 252 421 L 244 429" fill="none" stroke="${COLORS.amber}" stroke-width="2"/>`,
        svgText(270, 412, "feedback off", {
          fontSize: 12.5,
          weight: 700,
          fill: COLORS.amber,
        }),
      );
    }

    // Footer.
    parts.push(
      `<line x1="24" y1="522" x2="876" y2="522" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
      svgText(
        24,
        547,
        "Topology check only — no time response, no controller gain, and no controller rule are modeled.",
        { fontSize: 12, fill: COLORS.muted },
      ),
      svgText(
        24,
        568,
        "Feedback is the fallback for other disturbances and model error; feedforward acts only on the measured door state.",
        { fontSize: 12, fill: COLORS.muted },
      ),
    );

    diagram.innerHTML = parts.join("");
  }

  function renderNow() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.analyze(settings);

    writeSettings(settings);
    updateStatus(result);
    writeCaption(result);
    renderDiagram(result);
    ui.announce(liveSummary, result.message);
  }

  const scheduleRender = ui.scheduleFrame(renderNow);

  function applyPreset(key) {
    const preset = model.PRESETS[key];
    if (!preset) {
      return;
    }
    const settings = model.normalizeSettings(preset.settings);
    writeSettings(settings);
    renderNow();
  }

  controls.feedback.addEventListener("change", scheduleRender);
  controls.feedforward.addEventListener("change", scheduleRender);
  controls.doorMeasured.addEventListener("change", scheduleRender);
  signInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  presetButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      applyPreset(button.getAttribute("data-preset"));
    });
  });

  document.getElementById("reset").addEventListener("click", function () {
    applyPreset("figure");
  });

  ui.bindPin(document.getElementById("pin-image"), {
    announcer: liveSummary,
  });

  writeSettings(model.DEFAULTS);
  renderNow();
})();
