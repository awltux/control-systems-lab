(function () {
  "use strict";

  const model = window.Figure12Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");

  const controls = {
    controllerInputs: Array.from(document.querySelectorAll('input[name="controller"]')),
    thermometer: document.getElementById("thermometer-available"),
    disturbance: document.getElementById("door-disturbance"),
    classification: document.getElementById("classification"),
    checkMeasured: document.getElementById("check-measured"),
    checkCompared: document.getElementById("check-compared"),
    checkAction: document.getElementById("check-action"),
    message: document.getElementById("message"),
    caption: document.getElementById("diagram-caption"),
  };

  function selectedController() {
    const selected = controls.controllerInputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : "thermostat";
  }

  function readSettings() {
    return {
      controller: selectedController(),
      thermometerAvailable: controls.thermometer.checked,
      disturbanceOn: controls.disturbance.checked,
    };
  }

  function writeSettings(settings) {
    controls.controllerInputs.forEach(function (input) {
      input.checked = input.value === settings.controller;
    });
    controls.thermometer.checked = settings.thermometerAvailable;
    controls.disturbance.checked = settings.disturbanceOn;
  }

  function box(x, y, w, h, title, role, fill) {
    return (
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" ` +
      `fill="${fill || "#fffaf0"}" stroke="#6b6354" stroke-width="1.6"/>` +
      `<text x="${x + w / 2}" y="${y + 25}" text-anchor="middle" fill="#25303b" ` +
      `font-size="14" font-weight="700">${title}</text>` +
      `<text x="${x + w / 2}" y="${y + 44}" text-anchor="middle" fill="#657080" ` +
      `font-size="11">${role}</text>`
    );
  }

  function label(x, y, text, size, color, weight, anchor) {
    return (
      `<text x="${x}" y="${y}" font-size="${size || 12}" fill="${color || "#25303b"}" ` +
      `font-weight="${weight || "400"}" text-anchor="${anchor || "start"}">${text}</text>`
    );
  }

  function arrow(x1, y1, x2, y2, color, marker, dash) {
    const stroke = color || "#524a3d";
    const dashAttr = dash ? ` stroke-dasharray="${dash}"` : "";
    return (
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" ` +
      `stroke-width="2.4" marker-end="url(#${marker || "arrow"})"${dashAttr}/>`
    );
  }

  function topPanel(disturbanceOn) {
    const parts = [];
    parts.push(
      label(30, 30, "A. Open loop: the action is planned, not corrected by a measurement of the output.", 15, "#1d4a42", "700"),
      box(30, 88, 140, 60, "Timer / schedule", "open-loop controller"),
      box(220, 88, 110, 60, "Heater", "actuator"),
      box(370, 88, 150, 60, "Greenhouse", "plant"),
      box(570, 88, 120, 60, "Temperature", "output"),
      arrow(170, 118, 213, 118),
      arrow(330, 118, 363, 118),
      arrow(520, 118, 563, 118),
    );
    if (disturbanceOn) {
      parts.push(
        arrow(445, 58, 445, 81, "#a13d2a", "arrowRed", "5 4"),
        label(457, 53, "wind, door, sun", 11, "#8d3220"),
      );
    }
    parts.push(
      label(30, 176, "No feedback path: the timer does not use a measurement of the greenhouse temperature.", 12, "#52606f"),
      '<line x1="30" y1="198" x2="830" y2="198" stroke="#d8cebd" stroke-width="1"/>',
    );
    return parts.join("");
  }

  function thermostatPanel(result) {
    const parts = [];
    const hasSensor = result.settings.thermometerAvailable;
    const feedback = result.classification === "feedback";
    const title = hasSensor
      ? "B. Closed loop: the measurement is compared with the goal."
      : "B. Incomplete loop: the thermostat has no measurement.";
    parts.push(label(30, 232, title, 15, "#1d4a42", "700"));
    parts.push(
      box(30, 278, 140, 60, "Setpoint", "reference"),
      box(240, 278, 120, 60, "Thermostat", "controller"),
      box(390, 278, 110, 60, "Heater", "actuator"),
      box(530, 278, 150, 60, "Greenhouse", "plant"),
      box(710, 278, 120, 60, "Temperature", "output"),
      '<circle cx="215" cy="308" r="15" fill="#fffdf8" stroke="#6b6354" stroke-width="1.8"/>',
      label(205, 303, "+", 14, "#25303b", "700", "middle"),
      label(215, 327, "−", 14, "#25303b", "700", "middle"),
      label(215, 272, "compare", 11, "#657080", "400", "middle"),
      arrow(170, 308, 196, 308),
      arrow(230, 308, 240, 308),
      arrow(360, 308, 383, 308),
      arrow(500, 308, 523, 308),
      arrow(680, 308, 703, 308),
    );

    if (result.settings.disturbanceOn) {
      parts.push(
        arrow(605, 248, 605, 271, "#a13d2a", "arrowRed", "5 4"),
        label(617, 243, "disturbance", 11, "#8d3220"),
      );
    }

    if (hasSensor) {
      parts.push(
        box(530, 398, 150, 46, "Thermometer", "sensor"),
        '<path d="M 695 308 L 695 421 L 690 421" fill="none" stroke="#0d6f66" stroke-width="2.4" marker-end="url(#arrow)"/>',
        '<path d="M 530 421 L 215 421 L 215 324" fill="none" stroke="#0d6f66" stroke-width="2.4" marker-end="url(#arrow)"/>',
        label(350, 412, "measurement", 12, "#0b6258", "700"),
      );
    } else {
      parts.push(label(180, 350, "missing measurement", 12, "#a13d2a", "700"));
    }

    if (feedback) {
      parts.push(
        label(
          30,
          500,
          "The temperature measurement returns from the sensor to the comparison.",
          12,
          "#52606f",
        ),
      );
    } else {
      parts.push(
        label(
          30,
          500,
          "Without a measurement the thermostat cannot compare, so the feedback path is missing.",
          12,
          "#52606f",
        ),
      );
    }
    return parts.join("");
  }

  function timerPanel(result) {
    const parts = [];
    const hasSensor = result.settings.thermometerAvailable;
    const title = hasSensor
      ? "B. Open loop: the timer has no feedback path from the thermometer."
      : "B. Open loop: a timer follows a schedule, not a measurement.";
    parts.push(label(30, 232, title, 15, "#1d4a42", "700"));
    parts.push(
      box(30, 278, 140, 60, "Timer / schedule", "open-loop controller"),
      box(250, 278, 110, 60, "Heater", "actuator"),
      box(400, 278, 150, 60, "Greenhouse", "plant"),
      box(600, 278, 120, 60, "Temperature", "output"),
      arrow(170, 308, 243, 308),
      arrow(360, 308, 393, 308),
      arrow(550, 308, 593, 308),
    );

    if (result.settings.disturbanceOn) {
      parts.push(
        arrow(475, 248, 475, 271, "#a13d2a", "arrowRed", "5 4"),
        label(487, 243, "disturbance", 11, "#8d3220"),
      );
    }

    if (hasSensor) {
      parts.push(
        arrow(660, 338, 660, 391, "#657080", "arrow", "5 4"),
        box(600, 398, 150, 46, "Thermometer", "not used for control"),
        label(30, 500, "The thermometer is available, but the timer does not use it for control.", 12, "#52606f"),
      );
    } else {
      parts.push(label(30, 500, "The timer does not measure the temperature and has no feedback path.", 12, "#52606f"));
    }
    return parts.join("");
  }

  function renderDiagram(result) {
    const settings = result.settings;
    const lower = settings.controller === "thermostat" ? thermostatPanel(result) : timerPanel(result);
    const title = "Open-loop and feedback information paths";
    const description =
      "The upper panel is always an open-loop timer-heater-greenhouse loop. " +
      `The lower panel uses a ${settings.controller}. ` +
      `The lower loop is ${result.classification}. ` +
      `Measurement available: ${result.checks.measured ? "yes" : "no"}. ` +
      `Measurement compared: ${result.checks.compared ? "yes" : "no"}.`;
    diagram.innerHTML =
      '<title id="diagram-title">' + title + "</title>" +
      '<desc id="diagram-desc">' + description + "</desc>" +
      '<defs>' +
      '<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="#524a3d"/></marker>' +
      '<marker id="arrowRed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M 0 0 L 10 5 L 0 10 z" fill="#a13d2a"/></marker>' +
      "</defs>" +
      '<rect x="0" y="0" width="860" height="560" fill="#fffdf8"/>' +
      topPanel(settings.disturbanceOn) +
      lower;
    diagram.setAttribute(
      "aria-label",
      `Open-loop and feedback information paths. Lower loop: ${result.classification}.`,
    );
  }

  function updateStatus(result) {
    const labels = {
      feedback: "Feedback loop",
      "open-loop": "Open loop",
      incomplete: "Incomplete loop",
    };

    controls.classification.textContent = labels[result.classification];
    controls.classification.setAttribute("data-loop", result.classification);

    const checks = [
      [controls.checkMeasured, result.checks.measured],
      [controls.checkCompared, result.checks.compared],
      [controls.checkAction, result.checks.actionChanges],
    ];
    checks.forEach(function (entry) {
      const element = entry[0];
      const value = entry[1];
      element.textContent = value ? "Yes" : "No";
      element.setAttribute("data-value", value ? "yes" : "no");
    });

    controls.message.textContent = result.message;
    const caption =
      result.classification === "feedback"
        ? "The lower loop uses feedback: the thermometer returns a measurement to the comparison."
        : result.classification === "incomplete"
          ? "The lower loop is incomplete: a thermostat has no measurement to compare."
          : "The lower loop is open loop: its action does not change because of the temperature measurement.";
    controls.caption.textContent = caption;
    ui.announce(
      liveSummary,
      `Lower loop: ${labels[result.classification]}. ` +
        `Measurement ${result.checks.measured ? "available" : "missing"}; ` +
        `comparison ${result.checks.compared ? "present" : "absent"}; ` +
        `action ${result.checks.actionChanges ? "changes" : "does not change"}.`,
    );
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

  controls.controllerInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  controls.thermometer.addEventListener("change", scheduleRender);
  controls.disturbance.addEventListener("change", scheduleRender);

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
