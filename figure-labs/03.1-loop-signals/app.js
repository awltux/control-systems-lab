(function () {
  "use strict";

  const model = window.Figure31Model;
  const timeModel = window.Figure31TimeModel;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const timeDiagram = document.getElementById("time-diagram");
  const timeCaption = document.getElementById("time-caption");
  const liveSummary = document.getElementById("live-summary");

  const loopInputs = Array.from(
    document.querySelectorAll('input[name="loop"]'),
  );
  const comparisonInputs = Array.from(
    document.querySelectorAll('input[name="comparison"]'),
  );
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    fault: document.getElementById("fault"),
    referenceSpeed: document.getElementById("readout-reference-speed"),
    referenceVoltage: document.getElementById("readout-reference-voltage"),
    plantOutput: document.getElementById("readout-plant-output"),
    tachometer: document.getElementById("readout-tachometer"),
    measurement: document.getElementById("readout-measurement"),
    measurementUnit: document.getElementById("readout-measurement-unit"),
    error: document.getElementById("readout-error"),
    errorUnit: document.getElementById("readout-error-unit"),
    control: document.getElementById("readout-control"),
    controlUnit: document.getElementById("readout-control-unit"),
    actuator: document.getElementById("readout-actuator"),
    actuatorUnit: document.getElementById("readout-actuator-unit"),
    disturbance: document.getElementById("readout-disturbance"),
    disturbanceUnit: document.getElementById("readout-disturbance-unit"),
    noise: document.getElementById("readout-noise"),
    bias: document.getElementById("readout-bias"),
    shortfall: document.getElementById("readout-shortfall"),
    loopStatus: document.getElementById("loop-status"),
    message: document.getElementById("message"),
    checkLoop: document.getElementById("check-loop"),
    checkComparison: document.getElementById("check-comparison"),
    checkError: document.getElementById("check-error"),
    checkFaultEntry: document.getElementById("check-fault-entry"),
    checkObservability: document.getElementById("check-observability"),
    checkDistinguish: document.getElementById("check-distinguish"),
    statusDetail: document.getElementById("status-detail"),
    warnings: document.getElementById("warnings"),
    caption: document.getElementById("diagram-caption"),
    timeCaption: timeCaption,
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
    coral: "#b6492e",
    coralDark: "#7c2f1e",
    amber: "#995a0d",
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

  function formatNumber(value, digits) {
    return ui.formatNumber(Number(value), digits);
  }

  function formatVolts(value) {
    return ui.formatNumber(Number(value), 1);
  }

  function formatRpm(value) {
    const number = Number(value);
    const digits = Math.abs(number - Math.round(number)) < 0.000001 ? 0 : 1;
    return ui.formatNumber(number, digits);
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
      loop: checkedValue(loopInputs, model.DEFAULTS.loop),
      comparison: checkedValue(comparisonInputs, model.DEFAULTS.comparison),
      fault: controls.fault.value,
    };
  }

  function writeSettings(settings) {
    loopInputs.forEach(function (input) {
      input.checked = input.value === settings.loop;
    });
    comparisonInputs.forEach(function (input) {
      input.checked = input.value === settings.comparison;
    });
    controls.fault.value = settings.fault;
  }

  function writeReadouts(result) {
    controls.referenceSpeed.textContent = formatRpm(result.reference.rpm);
    controls.referenceVoltage.textContent = formatVolts(result.reference.volts);
    controls.plantOutput.textContent = formatRpm(result.actual.rpm);
    controls.tachometer.textContent = formatVolts(result.measurement.volts);

    if (result.loopClosed) {
      controls.measurement.textContent = result.unity
        ? formatRpm(result.measurement.rpm)
        : formatVolts(result.measurement.volts);
      controls.measurementUnit.textContent = result.measurement.unit;
    } else {
      controls.measurement.textContent = "Not connected";
      controls.measurementUnit.textContent = "—";
    }

    if (result.error.present) {
      if (result.unity) {
        controls.error.textContent = formatRpm(result.error.rpm);
      } else {
        controls.error.textContent = formatVolts(result.error.volts);
      }
      controls.errorUnit.textContent = result.error.unit;
    } else {
      controls.error.textContent = "Not formed";
      controls.errorUnit.textContent = "—";
    }

    controls.control.textContent = "Not specified";
    controls.controlUnit.textContent = "—";
    controls.actuator.textContent = "Not specified";
    controls.actuatorUnit.textContent = "—";
    controls.disturbance.textContent = result.signals.disturbance.value;
    controls.disturbanceUnit.textContent = "—";

    controls.noise.textContent =
      result.fault === "tachometerNoise"
        ? "+" + formatVolts(result.measurement.noiseVolts)
        : "0.0";
    controls.bias.textContent =
      result.fault === "tachometerBias"
        ? "+" + formatVolts(result.measurement.biasVolts)
        : "0.0";

    controls.shortfall.textContent = formatRpm(result.physicalShortfall.rpm);
  }

  function updateStatus(result) {
    controls.loopStatus.textContent = result.loopClosed
      ? "Closed-loop snapshot"
      : "Open loop";
    controls.loopStatus.setAttribute(
      "data-loop",
      result.loopClosed ? "closed-loop" : "open-loop",
    );

    controls.checkLoop.textContent = result.loopClosed ? "Yes" : "No";
    controls.checkLoop.setAttribute(
      "data-value",
      result.loopClosed ? "yes" : "no",
    );

    controls.checkComparison.textContent = result.unity
      ? "RPM (unity)"
      : "Volts (non-unity)";

    controls.checkError.textContent = result.error.present ? "Yes" : "No";
    controls.checkError.setAttribute(
      "data-value",
      result.error.present ? "yes" : "no",
    );

    const entryLabels = {
      none: "None",
      plant: "Plant",
      measurement: "Measurement",
      actuator: "Actuator",
    };
    controls.checkFaultEntry.textContent =
      entryLabels[result.faultInfo.entry] || "—";

    const observabilityLabels = {
      none: "None",
      direct: "Direct",
      indirect: "Indirect",
    };
    controls.checkObservability.textContent =
      result.fault === "none"
        ? "No fault"
        : observabilityLabels[result.faultInfo.observability] || "—";

    if (result.fault === "none") {
      controls.checkDistinguish.textContent = "—";
      controls.checkDistinguish.removeAttribute("data-value");
    } else {
      controls.checkDistinguish.textContent =
        result.faultInfo.distinguishable ? "Yes" : "No";
      controls.checkDistinguish.setAttribute(
        "data-value",
        result.faultInfo.distinguishable ? "yes" : "no",
      );
    }

    controls.message.textContent = result.message;
    controls.statusDetail.textContent = result.status;

    if (result.warnings.length > 0) {
      controls.warnings.className = "note";
      controls.warnings.textContent = "Warnings: " + result.warnings.join(" ");
    } else {
      controls.warnings.className = "note quiet";
      controls.warnings.textContent = "No warnings for this snapshot.";
    }
  }

  function writeCaption(result) {
    const parts = [];
    if (result.loopClosed) {
      const measurement = result.unity
        ? formatRpm(result.measurement.rpm) + " rpm"
        : formatVolts(result.measurement.volts) + " V";
      const error = result.unity
        ? formatRpm(result.error.rpm) + " rpm"
        : formatVolts(result.error.volts) + " V";
      parts.push(
        `Closed loop, ${result.unity ? "rpm" : "volts"} comparison: the summing junction shows a ${error} error from the reference and the ${measurement} measurement.`,
      );
    } else {
      parts.push(
        "Open loop: the tachometer signal does not return to the summing junction, so no error is formed.",
      );
    }
    parts.push(
      `Actual speed stays ${formatRpm(result.actual.rpm)} rpm, a ${formatRpm(result.physicalShortfall.rpm)} rpm physical shortfall.`,
    );
    if (result.fault !== "none") {
      parts.push(
        `The ${result.faultInfo.label.toLowerCase()} is shown at its entry point.`,
      );
    }
    parts.push(
      "The controller is a block only in this diagram; the separate time view below uses a fixed illustrative loop, not a controller design.",
    );
    controls.caption.textContent = parts.join(" ");
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 600;
    const unity = result.unity;
    const fault = result.fault;
    const loadActive = fault === "loadDisturbance";
    const noiseActive = fault === "tachometerNoise";
    const biasActive = fault === "tachometerBias";
    const actuatorActive = fault === "actuatorBias";

    const tachVoltsText = formatVolts(result.measurement.volts) + " V";
    const measurementLabel = result.loopClosed
      ? "measurement " +
        (unity
          ? `${formatRpm(result.measurement.rpm)} rpm (${formatVolts(result.measurement.volts)} V)`
          : `${formatVolts(result.measurement.volts)} V (${formatRpm(result.measurement.rpm)} rpm)`)
      : `not returned: ${formatVolts(result.measurement.volts)} V (${formatRpm(result.measurement.rpm)} rpm)`;
    const errorPillText = result.error.present
      ? unity
        ? `error ${formatRpm(result.error.rpm)} rpm`
        : `error ${formatVolts(result.error.volts)} V`
      : "error not formed";

    const subtitle =
      `${result.loopClosed ? "Closed loop" : "Open loop"} · ` +
      `${unity ? "RPM comparison (unity)" : "Volts comparison (non-unity)"} · ` +
      `${result.faultInfo.label}. Diagram snapshot; the separate time view below is illustrative.`;

    const description =
      "Static signal-snapshot block diagram of the motor speed loop. " +
      "The reference is 1000 rpm, scaled at 0.010 V/rpm to 10.0 V. " +
      `The plant output is 900 rpm and the tachometer scales it at 0.010 V/rpm to ${tachVoltsText}. ` +
      (result.loopClosed
        ? `The summing junction forms an error of ${unity ? formatRpm(result.error.rpm) + " rpm" : formatVolts(result.error.volts) + " V"}. `
        : "The feedback/measurement path is open, so no measurement returns and no error is formed. ") +
      "The controller is a block only; no gain or rule is chosen, and the control and actuator-output signals are not specified. " +
      "A load-torque disturbance enters the plant, tachometer noise and bias enter the measurement path, and an actuator bias enters the drive actuator. " +
      `Loop: ${result.loopClosed ? "closed" : "open"}. ` +
      `Comparison: ${unity ? "rpm, comparable output units" : "volts, non-unity scaling"}. ` +
      `Fault: ${result.faultInfo.label}. ` +
      "Actual speed remains 900 rpm, a 100 rpm physical shortfall. " +
      result.status +
      " The diagram models no time response; the separate time view below is illustrative.";

    const forwardColor = COLORS.body;
    const faultColor = COLORS.coral;
    const mutedColor = COLORS.disabled;
    const mutedText = COLORS.disabledText;
    const tachColor = COLORS.teal;

    const parts = [];

    parts.push(
      `<title id="diagram-title">${escapeXml("The motor loop and its signals — signal snapshot")}</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      "<defs>",
      marker("arrow-forward", forwardColor),
      marker("arrow-teal", tachColor),
      marker("arrow-fault", faultColor),
      marker("arrow-muted", mutedColor),
      "</defs>",
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 32, "Figure 3.1 snapshot — the motor speed loop", {
        fontSize: 21,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 55, subtitle, { fontSize: 13, fill: COLORS.muted }),
      `<line x1="24" y1="66" x2="876" y2="66" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
    );

    // Reference speed and its voltage scaling.
    parts.push(
      rectBox(14, 190, 92, 84),
      svgText(60, 218, "Reference", {
        fontSize: 13,
        weight: 700,
        anchor: "middle",
      }),
      svgText(60, 240, "1000 rpm", {
        fontSize: 15,
        weight: 700,
        anchor: "middle",
        fill: COLORS.tealDark,
      }),
      svgText(60, 258, "reference speed", {
        fontSize: 11,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(106, 232, 118, 232, forwardColor, "arrow-forward"),
      rectBox(118, 202, 104, 60),
      svgText(170, 227, "Ref scaling", {
        fontSize: 12.5,
        weight: 700,
        anchor: "middle",
      }),
      svgText(170, 247, "0.010 V/rpm", {
        fontSize: 11.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(222, 232, 252, 232, forwardColor, "arrow-forward"),
      svgText(237, 180, "10.0 V", {
        fontSize: 12.5,
        weight: 700,
        anchor: "middle",
        fill: COLORS.tealDark,
      }),
    );

    // Summing junction, error, controller, actuator, and plant.
    parts.push(
      `<circle cx="270" cy="232" r="18" fill="${COLORS.paper}" stroke="${COLORS.body}" stroke-width="1.8"/>`,
      svgText(259, 239, "+", {
        fontSize: 18,
        weight: 700,
        anchor: "middle",
      }),
    );
    if (result.loopClosed) {
      parts.push(
        svgText(282, 244, "−", {
          fontSize: 18,
          weight: 700,
          anchor: "middle",
        }),
      );
    }

    parts.push(
      arrowLine(288, 232, 386, 232, forwardColor, "arrow-forward"),
      rectBox(282, 148, 132, 34, {
        fill: COLORS.amberSoft,
        stroke: COLORS.line,
        rx: 9,
      }),
      svgText(348, 170, errorPillText, {
        fontSize: 13,
        weight: 700,
        anchor: "middle",
        fill: COLORS.amber,
      }),
      rectBox(386, 190, 104, 84),
      svgText(438, 218, "Controller", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(438, 240, "block only", {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      svgText(438, 258, "no gain chosen", {
        fontSize: 11,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(490, 232, 516, 232, forwardColor, "arrow-forward"),
      svgText(503, 298, "control", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      svgText(503, 314, "not specified", {
        fontSize: 11,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      rectBox(516, 190, 104, 84),
      svgText(568, 218, "Drive", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(568, 240, "actuator", {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      arrowLine(620, 232, 648, 232, forwardColor, "arrow-forward"),
      svgText(634, 298, "actuator output", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      svgText(634, 314, "not specified", {
        fontSize: 11,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      rectBox(648, 182, 138, 100),
      svgText(717, 216, "Motor /", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(717, 238, "conveyor", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(717, 260, "plant", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      arrowLine(786, 232, 862, 232, forwardColor, "arrow-forward"),
      svgText(790, 208, "plant output", {
        fontSize: 12,
        anchor: "start",
        fill: COLORS.muted,
      }),
      svgText(790, 227, "900 rpm", {
        fontSize: 16,
        weight: 700,
        anchor: "start",
        fill: COLORS.tealDark,
      }),
    );

    // Plant output tap and tachometer input.
    parts.push(
      `<path d="M 862 232 V 422 H 786" fill="none" stroke="${tachColor}" stroke-width="2.2" marker-end="url(#arrow-teal)"/>`,
      rectBox(648, 386, 138, 72),
      svgText(717, 410, "Tachometer", {
        fontSize: 14,
        weight: 700,
        anchor: "middle",
      }),
      svgText(717, 430, "0.010 V/rpm", {
        fontSize: 11.5,
        anchor: "middle",
        fill: COLORS.muted,
      }),
      svgText(717, 449, `out ${tachVoltsText}`, {
        fontSize: 12,
        anchor: "middle",
        fill: COLORS.tealDark,
      }),
    );

    // Measurement path back to the summing junction.
    if (result.loopClosed) {
      parts.push(
        `<path d="M 648 422 H 270 V 252" fill="none" stroke="${tachColor}" stroke-width="2.2" marker-end="url(#arrow-teal)"/>`,
      );
    } else {
      parts.push(
        `<path d="M 648 422 H 300" fill="none" stroke="#9c907a" stroke-width="2.2" stroke-dasharray="7 6"/>`,
        `<circle cx="300" cy="422" r="9" fill="${COLORS.paper}" stroke="${COLORS.amber}" stroke-width="2"/>`,
        `<path d="M 296 418 L 304 426 M 304 418 L 296 426" fill="none" stroke="${COLORS.amber}" stroke-width="2"/>`,
      );
    }
    parts.push(
      svgText(304, 409, measurementLabel, {
        fontSize: 12.5,
        weight: result.loopClosed ? 700 : 400,
        fill: result.loopClosed ? COLORS.tealDark : COLORS.amber,
      }),
    );

    // Fault entry points: load torque, actuator bias, tachometer noise, and
    // tachometer bias. Inactive entries stay visible but muted.
    const loadColor = loadActive ? faultColor : mutedColor;
    const actuatorColor = actuatorActive ? faultColor : mutedColor;
    const noiseColor = noiseActive ? faultColor : mutedColor;
    const biasColor = biasActive ? faultColor : mutedColor;

    parts.push(
      arrowLine(717, 128, 717, 180, loadColor, loadActive ? "arrow-fault" : "arrow-muted", loadActive ? "" : "5 4"),
      svgText(717, 110, "load-torque disturbance", {
        fontSize: 12.5,
        weight: loadActive ? 700 : 400,
        anchor: "middle",
        fill: loadActive ? COLORS.coralDark : mutedText,
      }),
      arrowLine(568, 146, 568, 188, actuatorColor, actuatorActive ? "arrow-fault" : "arrow-muted", actuatorActive ? "" : "5 4"),
      svgText(568, 133, "actuator bias", {
        fontSize: 12.5,
        weight: actuatorActive ? 700 : 400,
        anchor: "middle",
        fill: actuatorActive ? COLORS.coralDark : mutedText,
      }),
      arrowLine(540, 498, 540, 426, noiseColor, noiseActive ? "arrow-fault" : "arrow-muted", noiseActive ? "" : "5 4"),
      svgText(540, 520, "tachometer noise", {
        fontSize: 11.5,
        weight: noiseActive ? 700 : 400,
        anchor: "middle",
        fill: noiseActive ? COLORS.coralDark : mutedText,
      }),
      arrowLine(420, 498, 420, 426, biasColor, biasActive ? "arrow-fault" : "arrow-muted", biasActive ? "" : "5 4"),
      svgText(420, 520, "tachometer bias", {
        fontSize: 11.5,
        weight: biasActive ? 700 : 400,
        anchor: "middle",
        fill: biasActive ? COLORS.coralDark : mutedText,
      }),
    );

    if (noiseActive) {
      parts.push(
        svgText(540, 538, "+0.2 V sample", {
          fontSize: 11,
          weight: 700,
          anchor: "middle",
          fill: COLORS.coralDark,
        }),
      );
    } else if (biasActive) {
      parts.push(
        svgText(420, 538, "+0.5 V bias", {
          fontSize: 11,
          weight: 700,
          anchor: "middle",
          fill: COLORS.coralDark,
        }),
      );
    } else if (loadActive) {
      parts.push(
        svgText(717, 122, "entry at plant: magnitude not specified", {
          fontSize: 10.5,
          anchor: "middle",
          fill: COLORS.coralDark,
        }),
      );
    } else if (actuatorActive) {
      parts.push(
        svgText(568, 120, "entry at actuator", {
          fontSize: 10.5,
          anchor: "middle",
          fill: COLORS.coralDark,
        }),
      );
    }

    // Static snapshot footer.
    parts.push(
      `<line x1="24" y1="558" x2="876" y2="558" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
      svgText(
        24,
        576,
        "Diagram snapshot only — the separate time view below is illustrative; no controller action or new steady state is claimed.",
        { fontSize: 12, fill: COLORS.muted },
      ),
      svgText(
        24,
        593,
        "The controller is a block only. Control and actuator output are not specified; actual speed stays 900 rpm.",
        { fontSize: 12, fill: COLORS.muted },
      ),
    );

    diagram.innerHTML = parts.join("");
  }

  function renderTimeDiagram(result) {
    const width = 900;
    const height = 600;
    const plotLeft = 160;
    const plotRight = 876;
    const plotWidth = plotRight - plotLeft;
    const laneTops = [112, 210, 308, 406];
    const laneHeight = 78;
    const rpmView = result.settings.comparison === "rpm";
    const unit = rpmView ? "rpm" : "V";
    const closed = result.settings.loop === "closed";
    const eventTime = result.eventTime;

    const lanes = [
      {
        key: "speedRpm",
        title: "Actual speed (rpm)",
        min: 880,
        max: 1040,
        ticks: [880, 960, 1040],
        reference: 1000,
        digits: 0,
        color: "#0d7067",
      },
      {
        key: "tachometerVolts",
        title: "Tachometer (V)",
        min: 8.5,
        max: 10.5,
        ticks: [8.5, 9.5, 10.5],
        reference: 10.0,
        digits: 1,
        color: "#2f7d6b",
      },
      {
        key: "measurementValue",
        title: `Measurement (${unit})`,
        min: rpmView ? 850 : 8.5,
        max: rpmView ? 1050 : 10.5,
        ticks: rpmView ? [850, 950, 1050] : [8.5, 9.5, 10.5],
        reference: rpmView ? 1000 : 10.0,
        digits: rpmView ? 0 : 1,
        color: "#2c6fa8",
        unavailable: closed ? null : "Not connected (open loop)",
      },
      {
        key: "errorValue",
        title: `Error (${unit})`,
        min: rpmView ? -60 : -0.6,
        max: rpmView ? 120 : 1.2,
        ticks: rpmView ? [-50, 0, 50, 100] : [-0.5, 0, 0.5, 1.0],
        reference: 0,
        digits: rpmView ? 0 : 1,
        color: COLORS.coral,
        unavailable: closed ? null : "Not formed (open loop)",
      },
    ];

    lanes.forEach(function (lane, index) {
      lane.top = laneTops[index];
    });

    function xForTime(time) {
      return plotLeft + (time / timeModel.DURATION) * plotWidth;
    }

    function yForLane(lane, value) {
      const fraction = (value - lane.min) / (lane.max - lane.min);
      return lane.top + laneHeight - fraction * laneHeight;
    }

    function tracePath(lane) {
      return result.samples
        .map(function (sample, index) {
          const value = sample[lane.key];
          const x = xForTime(sample.time).toFixed(2);
          const y = yForLane(lane, value).toFixed(2);
          return `${index === 0 ? "M" : "L"} ${x} ${y}`;
        })
        .join(" ");
    }

    const eventText = result.event
      ? `Fault injected at t = ${eventTime.toFixed(1)} s at the ${result.event.entry}: ${result.event.detail}.`
      : "No fault injected. The illustrative loop starts at 900 rpm and approaches 1000 rpm.";
    const openNote = closed
      ? ""
      : " Measurement path open; no error is formed.";

    const description =
      `${result.message} Four stacked lanes show actual speed, tachometer output, ` +
      `measurement at the summing junction, and error. ` +
      `${eventText}${openNote} The time view is illustrative and is not a controller design.`;

    const parts = [
      `<title id="time-title">Illustrative time view — fault entry and measurement points</title>`,
      `<desc id="time-desc">${escapeXml(description)}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 30, "Illustrative time view — fault entry and measurement points", {
        fontSize: 20,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 52, "Fixed illustrative loop · starts from the 900 rpm snapshot; the diagram above is the snapshot", {
        fontSize: 12.5,
        fill: COLORS.muted,
      }),
      `<rect x="24" y="64" width="852" height="30" rx="9" fill="${COLORS.amberSoft}" stroke="${COLORS.lightLine}" stroke-width="1"/>`,
      svgText(36, 84, eventText + openNote, {
        fontSize: 13,
        weight: eventTime === null ? 400 : 700,
        fill: eventTime === null ? COLORS.muted : COLORS.coralDark,
      }),
    ];

    lanes.forEach(function (lane) {
      parts.push(
        rectBox(plotLeft, lane.top, plotWidth, laneHeight, {
          fill: COLORS.paper,
          stroke: COLORS.lightLine,
          rx: 4,
          strokeWidth: 1,
        }),
      );
      parts.push(
        svgText(24, lane.top + 18, lane.title, {
          fontSize: 13,
          weight: 700,
          fill: COLORS.tealDark,
        }),
      );

      lane.ticks.forEach(function (tick) {
        const y = yForLane(lane, tick);
        parts.push(
          `<line x1="${plotLeft}" y1="${y.toFixed(2)}" x2="${plotRight}" y2="${y.toFixed(2)}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`,
          `<text x="${plotLeft - 8}" y="${(y + 4).toFixed(2)}" text-anchor="end" font-size="10.5" fill="${COLORS.muted}">${formatNumber(tick, lane.digits)}</text>`,
        );
      });

      const referenceY = yForLane(lane, lane.reference);
      parts.push(
        `<line x1="${plotLeft}" y1="${referenceY.toFixed(2)}" x2="${plotRight}" y2="${referenceY.toFixed(2)}" stroke="${COLORS.line}" stroke-width="1" stroke-dasharray="5 4"/>`,
      );
    });

    for (let tick = 0; tick <= 6; tick += 1) {
      const x = xForTime(tick);
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="${laneTops[0]}" x2="${x.toFixed(2)}" y2="${laneTops[3] + laneHeight}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`,
        `<text x="${x.toFixed(2)}" y="${laneTops[3] + laneHeight + 20}" text-anchor="middle" font-size="11" fill="${COLORS.muted}">${tick}</text>`,
      );
    }

    lanes.forEach(function (lane) {
      if (lane.unavailable) {
        parts.push(
          svgText(plotLeft + plotWidth / 2, lane.top + laneHeight / 2 + 4, lane.unavailable, {
            fontSize: 14,
            anchor: "middle",
            fill: COLORS.muted,
          }),
        );
      } else {
        parts.push(
          `<path d="${tracePath(lane)}" fill="none" stroke="${lane.color}" stroke-width="2.2"/>`,
        );
      }
    });

    if (eventTime !== null) {
      const eventX = xForTime(eventTime);
      parts.push(
        `<line x1="${eventX.toFixed(2)}" y1="${laneTops[0]}" x2="${eventX.toFixed(2)}" y2="${laneTops[3] + laneHeight}" stroke="${COLORS.coral}" stroke-width="1.5" stroke-dasharray="4 4"/>`,
      );
    }

    parts.push(
      svgText(plotLeft + plotWidth / 2, 530, "Time t (s)", {
        fontSize: 13,
        anchor: "middle",
        fill: COLORS.body,
      }),
      svgText(24, 552, "Solid: selected signal · dashed: reference · vertical: fault injection", {
        fontSize: 11.5,
        fill: COLORS.muted,
      }),
      svgText(24, 578, "The static diagram is a snapshot; this time view is illustrative, not a controller design.", {
        fontSize: 11.5,
        fill: COLORS.muted,
      }),
    );

    timeDiagram.innerHTML = parts.join("");
  }

  function writeTimeCaption(result) {
    const resultOpen = result.settings.loop === "open";
    const eventText = result.event
      ? `The selected ${result.event.label.toLowerCase()} enters at t = ${result.eventTime.toFixed(1)} s at the ${result.event.entry} (${result.event.detail}).`
      : "No fault is injected.";
    const openText = resultOpen
      ? " The feedback path is open: the fixed 20 V drive is used, no measurement returns, and no error is formed."
      : "";
    const intro = result.event
      ? "Illustrative time view. The static diagram above shows the selected fault present; this time view starts from the 900 rpm snapshot before that fault and injects it at t = 2.0 s. "
      : "Illustrative time view. The static diagram above shows no fault; this time view starts from the 900 rpm snapshot with no injected fault. ";
    timeCaption.textContent =
      intro +
      `${eventText} A fixed illustrative controller (20 V feedforward; 0.5 V/V feedback, or 0.005 V/rpm in the RPM view) ` +
      "and first-order motor (50 rpm/V, τ = 0.8 s) are used. Load and actuator values are illustrative." +
      openText +
      " This is not a controller design.";
  }

  function renderNow() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.analyze(settings);
    const timeResult = timeModel.simulate(settings);

    writeSettings(settings);
    writeReadouts(result);
    updateStatus(result);
    writeCaption(result);
    renderDiagram(result);
    renderTimeDiagram(timeResult);
    writeTimeCaption(timeResult);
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

  loopInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  comparisonInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  controls.fault.addEventListener("change", scheduleRender);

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
