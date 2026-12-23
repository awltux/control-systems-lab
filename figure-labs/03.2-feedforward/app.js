(function () {
  "use strict";

  const model = window.Figure32Model;
  const timeModel = window.Figure32TimeModel;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const timeComparison = document.getElementById("time-comparison");
  const timeDetail = document.getElementById("time-detail");
  const timeComparisonCaption = document.getElementById("time-comparison-caption");
  const timeCaption = document.getElementById("time-caption");
  const liveSummary = document.getElementById("live-summary");
  const pinTarget = document.querySelector(".pin-target");
  const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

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
    blue: "#2c6fa8",
    blueSoft: "#e3eef8",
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
      "The flow diagram models no time; the time graphs tab is illustrative.";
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
      } · Door: ${doorMeasured ? "measured" : "not measured"}. Topology check; time graphs in the Time graphs tab.`;

    const description =
      "Static topology block diagram of the greenhouse example. " +
      "The temperature feedback loop runs from reference temperature through the comparator, controller, actuator/heater, and plant/greenhouse to output temperature, with a temperature sensor returning a measurement. " +
      "The door opening is a load disturbance at the plant; a door-state sensor and feedforward block drive the actuator/plant input. " +
      feedbackPart +
      " " +
      feedforwardPart +
      " " +
      result.status +
      " The controller is a block only in the topology; no controller gain or controller rule is chosen there. The flow diagram models no time response; the time graphs tab is illustrative.";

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
        "Topology check only — the time graphs tab is illustrative; no controller gain or rule is modeled here.",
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

  const TIME_COLORS = {
    both: { color: COLORS.teal, width: 2.6, dash: "" },
    feedbackOnly: { color: COLORS.blue, width: 2.2, dash: "" },
    feedforwardOnly: { color: COLORS.amber, width: 2.2, dash: "" },
    reversedSign: { color: COLORS.coral, width: 2.3, dash: "" },
    doorNotMeasured: { color: COLORS.disabled, width: 2.0, dash: "6 5" },
  };

  function renderTimeComparison(result, comparison) {
    const width = 900;
    const height = 400;
    const plotLeft = 85;
    const plotRight = 860;
    const plotTop = 90;
    const plotBottom = 290;
    const yMin = 10;
    const yMax = 21;
    const selectedKey = result.comparisonKey;

    function xForTime(time) {
      return plotLeft + (time / timeModel.DURATION) * (plotRight - plotLeft);
    }

    function yForTemperature(value) {
      return plotBottom - ((value - yMin) / (yMax - yMin)) * (plotBottom - plotTop);
    }

    function comparisonPath(entry) {
      return entry.result.samples
        .map(function (sample, index) {
          return `${index === 0 ? "M" : "L"} ${xForTime(sample.time).toFixed(2)} ${yForTemperature(sample.temperatureC).toFixed(2)}`;
        })
        .join(" ");
    }

    const description =
      "Temperature comparison for the five topology presets at the same " +
      "illustrative fixed plant and controller. The door opens at 20 seconds. " +
      "The selected configuration is highlighted. " +
      comparison
        .map(function (entry) {
          return `${entry.label} finishes at ${entry.result.finalSample.temperatureC.toFixed(2)} degrees Celsius`;
        })
        .join("; ") +
      ". Actual door loss is 600 watts; the feedforward model predicts 500 watts.";

    const parts = [
      `<title id="time-comparison-title">Temperature by configuration</title>`,
      `<desc id="time-comparison-desc">${escapeXml(description)}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 30, "Temperature by configuration", {
        fontSize: 21,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 52, "Fixed illustrative plant. Door opens at 20 s. Actual loss 600 W; feedforward predicts 500 W.", {
        fontSize: 12.5,
        fill: COLORS.muted,
      }),
      svgText(876, 30, `Current: ${result.label}`, {
        fontSize: 12.5,
        weight: 700,
        anchor: "end",
        fill: COLORS.ink,
      }),
      rectBox(plotLeft, plotTop, plotRight - plotLeft, plotBottom - plotTop, {
        fill: COLORS.paper,
        stroke: COLORS.lightLine,
        strokeWidth: 1.2,
      }),
    ];

    for (let tick = 10; tick <= 20; tick += 5) {
      const y = yForTemperature(tick);
      parts.push(
        `<line x1="${plotLeft}" y1="${y.toFixed(2)}" x2="${plotRight}" y2="${y.toFixed(2)}" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
        svgText(plotLeft - 10, y + 4, tick.toFixed(0), {
          fontSize: 12,
          anchor: "end",
          fill: COLORS.muted,
        }),
      );
    }

    for (let tick = 0; tick <= 120; tick += 20) {
      const x = xForTime(tick);
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="${plotTop}" x2="${x.toFixed(2)}" y2="${plotBottom}" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
        svgText(x, plotBottom + 20, tick.toFixed(0), {
          fontSize: 12,
          anchor: "middle",
          fill: COLORS.muted,
        }),
      );
    }

    const referenceY = yForTemperature(timeModel.FIXED.referenceC);
    const eventX = xForTime(timeModel.DOOR_OPEN_TIME);
    parts.push(
      `<line x1="${plotLeft}" y1="${referenceY.toFixed(2)}" x2="${plotRight}" y2="${referenceY.toFixed(2)}" stroke="${COLORS.line}" stroke-width="1.2" stroke-dasharray="6 4"/>`,
      svgText(plotRight - 4, referenceY - 6, "reference 20 °C", {
        fontSize: 12,
        anchor: "end",
        fill: COLORS.muted,
      }),
      `<line x1="${eventX.toFixed(2)}" y1="${plotTop}" x2="${eventX.toFixed(2)}" y2="${plotBottom}" stroke="${COLORS.coral}" stroke-width="1.2" stroke-dasharray="4 4"/>`,
      svgText(eventX + 5, plotTop - 6, "door opens", {
        fontSize: 11.5,
        fill: COLORS.coralDark,
      }),
    );

    const ordered = comparison.filter(function (entry) {
      return entry.key !== selectedKey;
    });
    if (selectedKey) {
      const selected = comparison.find(function (entry) {
        return entry.key === selectedKey;
      });
      if (selected) {
        ordered.push(selected);
      }
    }

    ordered.forEach(function (entry) {
      const style = TIME_COLORS[entry.key] || TIME_COLORS.doorNotMeasured;
      const selected = entry.key === selectedKey;
      parts.push(
        `<path d="${comparisonPath(entry)}" fill="none" stroke="${style.color}" stroke-width="${selected ? 3.4 : style.width}"${style.dash ? ` stroke-dasharray="${style.dash}"` : ""}/>`,
      );
    });

    comparison.forEach(function (entry, index) {
      const style = TIME_COLORS[entry.key] || TIME_COLORS.doorNotMeasured;
      const selected = entry.key === selectedKey;
      const x = [80, 230, 380, 530, 680][index];
      parts.push(
        `<line x1="${x}" y1="365" x2="${x + 26}" y2="365" stroke="${style.color}" stroke-width="${selected ? 3.4 : style.width}"${style.dash ? ` stroke-dasharray="${style.dash}"` : ""}/>`,
        svgText(x + 32, 369, entry.label, {
          fontSize: 12,
          weight: selected ? 700 : 400,
          fill: COLORS.ink,
        }),
      );
    });

    parts.push(
      svgText(width / 2, 342, "Time t (s)", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.body,
      }),
    );
    timeComparison.innerHTML = parts.join("");
  }

  function renderTimeDetail(result) {
    const width = 900;
    const height = 620;
    const plotLeft = 160;
    const plotRight = 876;
    const laneTops = [90, 178, 266, 354, 442];
    const laneHeight = 68;
    const plotBottom = 510;
    const selectedLabel = result.label;

    function xForTime(time) {
      return plotLeft + (time / timeModel.DURATION) * (plotRight - plotLeft);
    }

    const lanes = [
      {
        key: "doorMeasuredValue",
        title: "Door measured",
        min: 0,
        max: 1,
        ticks: [0, 1],
        digits: 0,
        color: COLORS.amber,
        missing: "Not measured; feedforward has no input.",
        show: result.doorMeasurementEnabled,
      },
      {
        key: "errorC",
        title: "Error (°C)",
        min: 0,
        max: 8,
        ticks: [0, 4, 8],
        digits: 0,
        color: COLORS.coral,
        missing: "No error formed (feedback is off).",
        show: result.feedbackActive,
      },
      {
        key: "feedbackW",
        title: "Feedback W",
        min: 0,
        max: 600,
        ticks: [0, 300, 600],
        digits: 0,
        color: COLORS.blue,
        missing: "No feedback correction.",
        show: result.feedbackActive,
      },
      {
        key: "feedforwardW",
        title: "Feedforward W",
        min: -600,
        max: 600,
        ticks: [-500, 0, 500],
        digits: 0,
        color: COLORS.amber,
        missing: result.feedforwardBlocked
          ? "Inactive: door is not measured."
          : "Feedforward is off.",
        show: result.feedforwardActive,
      },
      {
        key: "heaterW",
        title: "Total heater W",
        min: 0,
        max: 1600,
        ticks: [0, 800, 1600],
        digits: 0,
        color: COLORS.teal,
        missing: null,
        show: true,
      },
    ];

    lanes.forEach(function (lane, index) {
      lane.top = laneTops[index];
    });

    function yForLane(lane, value) {
      return (
        lane.top +
        laneHeight -
        ((value - lane.min) / (lane.max - lane.min)) * laneHeight
      );
    }

    function tracePath(lane) {
      return result.samples
        .filter(function (sample) {
          return sample[lane.key] !== null && Number.isFinite(sample[lane.key]);
        })
        .map(function (sample, index) {
          return `${index === 0 ? "M" : "L"} ${xForTime(sample.time).toFixed(2)} ${yForLane(lane, sample[lane.key]).toFixed(2)}`;
        })
        .join(" ");
    }

    const description =
      `Selected ${selectedLabel}: door measurement, temperature error, ` +
      "feedback correction, feedforward correction, and total heater power. " +
      "The door opens at 20 seconds. Actual door loss is 600 watts; the " +
      "feedforward model predicts 500 watts. The model is fixed and illustrative.";

    const parts = [
      `<title id="time-detail-title">Selected configuration measurements</title>`,
      `<desc id="time-detail-desc">${escapeXml(description)}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 30, "Selected configuration: measurements", {
        fontSize: 21,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 52, `Current selection: ${selectedLabel}. Fixed illustrative plant and proportional controller.`, {
        fontSize: 12.5,
        fill: COLORS.muted,
      }),
      `<line x1="${xForTime(timeModel.DOOR_OPEN_TIME).toFixed(2)}" y1="${laneTops[0]}" x2="${xForTime(timeModel.DOOR_OPEN_TIME).toFixed(2)}" y2="${plotBottom}" stroke="${COLORS.coral}" stroke-width="1.2" stroke-dasharray="4 4"/>`,
    ];

    lanes.forEach(function (lane) {
      parts.push(
        rectBox(plotLeft, lane.top, plotRight - plotLeft, laneHeight, {
          fill: COLORS.paper,
          stroke: COLORS.lightLine,
          strokeWidth: 1,
        }),
        svgText(24, lane.top + 20, lane.title, {
          fontSize: 12.5,
          weight: 700,
          fill: COLORS.tealDark,
        }),
      );

      lane.ticks.forEach(function (tick) {
        const y = yForLane(lane, tick);
        parts.push(
          `<line x1="${plotLeft}" y1="${y.toFixed(2)}" x2="${plotRight}" y2="${y.toFixed(2)}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`,
          svgText(plotLeft - 8, y + 4, tick.toFixed(lane.digits), {
            fontSize: 11.5,
            anchor: "end",
            fill: COLORS.muted,
          }),
        );
      });

      if (lane.key === "errorC" || lane.key === "feedforwardW") {
        const zeroY = yForLane(lane, 0);
        parts.push(
          `<line x1="${plotLeft}" y1="${zeroY.toFixed(2)}" x2="${plotRight}" y2="${zeroY.toFixed(2)}" stroke="${COLORS.line}" stroke-width="1" stroke-dasharray="5 4"/>`,
        );
      }
    });

    for (let tick = 0; tick <= 120; tick += 20) {
      const x = xForTime(tick);
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="${laneTops[0]}" x2="${x.toFixed(2)}" y2="${plotBottom}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`,
        svgText(x, plotBottom + 20, tick.toFixed(0), {
          fontSize: 11.5,
          anchor: "middle",
          fill: COLORS.muted,
        }),
      );
    }

    lanes.forEach(function (lane) {
      if (!lane.show) {
        parts.push(
          svgText(plotLeft + (plotRight - plotLeft) / 2, lane.top + laneHeight / 2 + 4, lane.missing, {
            fontSize: 12.5,
            anchor: "middle",
            fill: COLORS.muted,
          }),
        );
        return;
      }
      parts.push(
        `<path d="${tracePath(lane)}" fill="none" stroke="${lane.color}" stroke-width="2.1"/>`,
      );
    });

    parts.push(
      svgText(plotLeft + (plotRight - plotLeft) / 2, 558, "Time t (s)", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.body,
      }),
      svgText(24, 595, "Fixed illustrative plant and proportional controller; no sensor noise or lag, no actuator saturation, not a controller design.", {
        fontSize: 11.5,
        fill: COLORS.muted,
      }),
    );

    timeDetail.innerHTML = parts.join("");
  }

  function writeTimeCaptions(result, comparison) {
    const endings = comparison
      .map(function (entry) {
        return `${entry.label} ${entry.result.finalSample.temperatureC.toFixed(2)} °C`;
      })
      .join("; ");
    const selected = result.comparisonKey
      ? "highlighted"
      : "not one of the five compared presets";
    const selectedNote = result.comparisonKey
      ? `The current selection (${result.label}) is highlighted.`
      : `The current selection (${result.label}) is ${selected} in the comparison.`;
    timeComparisonCaption.textContent =
      "The comparison uses five topology presets with the same fixed plant and " +
      "controller. " +
      `${endings}. ${selectedNote} The door-not-measured line overlaps the ` +
      "feedback-only temperature because feedforward has no input when the door " +
      "is not measured. The door opens at 20 s; actual loss is 600 W while the " +
      "feedforward model predicts 500 W. This is not a controller design.";

    const final = result.finalSample;
    const errorText = result.feedbackActive
      ? `${final.errorC.toFixed(2)} °C`
      : "not formed";
    const feedbackText = result.feedbackActive
      ? `${final.feedbackW.toFixed(1)} W`
      : "not active";
    const feedforwardText = result.feedforwardActive
      ? `${final.feedforwardW.toFixed(1)} W`
      : "not active";
    timeCaption.textContent =
      `Selected configuration: ${result.label}. At t = 120 s, temperature is ` +
      `${final.temperatureC.toFixed(2)} °C, error is ${errorText}, feedback ` +
      `correction is ${feedbackText}, feedforward correction is ` +
      `${feedforwardText}, and total heater power is ${final.heaterW.toFixed(1)} W. ` +
      "The door state measurement, error, corrections, and heater power are " +
      "shown for the current topology. The time graphs tab is a fixed " +
      "illustrative model, not a controller design.";
  }

  function renderNow() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.analyze(settings);
    const timeResult = timeModel.simulate(settings);
    const comparison = timeModel.compare();

    writeSettings(settings);
    updateStatus(result);
    writeCaption(result);
    renderDiagram(result);
    renderTimeComparison(timeResult, comparison);
    renderTimeDetail(timeResult);
    writeTimeCaptions(timeResult, comparison);
    ui.announce(liveSummary, result.message + " " + timeResult.message);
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

  function activateTab(tab, moveFocus) {
    tabButtons.forEach(function (candidate) {
      const active = candidate === tab;
      candidate.setAttribute("aria-selected", String(active));
      candidate.tabIndex = active ? 0 : -1;
    });
    tabPanels.forEach(function (panel) {
      panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    });
    if (pinTarget) {
      pinTarget.scrollTop = 0;
    }
    if (moveFocus) {
      tab.focus();
    }
  }

  tabButtons.forEach(function (tab, index) {
    tab.addEventListener("click", function () {
      activateTab(tab, false);
    });
    tab.addEventListener("keydown", function (event) {
      let next = null;
      if (event.key === "ArrowRight") {
        next = tabButtons[(index + 1) % tabButtons.length];
      } else if (event.key === "ArrowLeft") {
        next = tabButtons[(index - 1 + tabButtons.length) % tabButtons.length];
      } else if (event.key === "Home") {
        next = tabButtons[0];
      } else if (event.key === "End") {
        next = tabButtons[tabButtons.length - 1];
      }
      if (next) {
        event.preventDefault();
        activateTab(next, true);
      }
    });
  });

  ui.bindPin(document.getElementById("pin-panel"), {
    label: "Pin panel to top",
    pinnedLabel: "Unpin panel",
    announcer: liveSummary,
    pinnedAnnouncement: "Panel pinned to the top of the page.",
    unpinnedAnnouncement: "Panel unpinned.",
  });

  writeSettings(model.DEFAULTS);
  renderNow();
})();
