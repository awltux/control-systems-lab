(function () {
  "use strict";

  const model = window.Figure41Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    tankArea: document.getElementById("tank-area"),
    inflow: document.getElementById("inflow"),
    leak: document.getElementById("leak"),
    initialLevel: document.getElementById("initial-level"),
    markerTime: document.getElementById("marker-time"),
    tankAreaValue: document.getElementById("tank-area-value"),
    inflowValue: document.getElementById("inflow-value"),
    leakValue: document.getElementById("leak-value"),
    initialLevelValue: document.getElementById("initial-level-value"),
    markerTimeValue: document.getElementById("marker-time-value"),
    markerLevel: document.getElementById("marker-level"),
    markerLeak: document.getElementById("marker-leak"),
    markerNet: document.getElementById("marker-net"),
    markerRate: document.getElementById("marker-rate"),
    equilibriumLevel: document.getElementById("equilibrium-level"),
    diagramCaption: document.getElementById("diagram-caption"),
  };

  const inputElements = [
    controls.tankArea,
    controls.inflow,
    controls.leak,
    controls.initialLevel,
    controls.markerTime,
  ];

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

  function scaledFontSize(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return value;
    }
    return number >= 24 ? number * 1.15 : number * 1.45;
  }

  function svgText(x, y, text, attributes) {
    const normalized = { ...(attributes || {}) };
    if (normalized["font-size"] !== undefined) {
      normalized["font-size"] = scaledFontSize(normalized["font-size"]);
    }
    const extra = Object.entries(normalized)
      .map(function ([name, value]) {
        return ` ${name}="${value}"`;
      })
      .join("");
    return `<text x="${x}" y="${y}"${extra}>${escapeXml(text)}</text>`;
  }

  function rectBox(x, y, width, height, attributes) {
    const extra = Object.entries(attributes || {})
      .map(function ([name, value]) {
        return ` ${name}="${value}"`;
      })
      .join("");
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}"${extra}/>`;
  }

  function readSettings() {
    return {
      tankAreaM2: parseFloat(controls.tankArea.value),
      inflowLps: parseFloat(controls.inflow.value),
      leakCoefficient: parseFloat(controls.leak.value),
      initialLevelM: parseFloat(controls.initialLevel.value),
      markerTimeS: parseFloat(controls.markerTime.value),
    };
  }

  function writeSettings(settings) {
    controls.tankArea.value = settings.tankAreaM2;
    controls.inflow.value = settings.inflowLps;
    controls.leak.value = settings.leakCoefficient;
    controls.initialLevel.value = settings.initialLevelM;
    controls.markerTime.value = settings.markerTimeS;
  }

  function writeReadouts(result) {
    const marker = result.marker;
    controls.tankAreaValue.textContent = `${formatNumber(result.settings.tankAreaM2, 1)} m²`;
    controls.inflowValue.textContent = `${formatNumber(result.settings.inflowLps, 1)} L/s`;
    controls.leakValue.textContent = `${formatNumber(result.settings.leakCoefficient, 3)} m²/s`;
    controls.initialLevelValue.textContent = `${formatNumber(result.settings.initialLevelM, 2)} m`;
    controls.markerTimeValue.textContent = `${formatNumber(result.settings.markerTimeS, 0)} s`;
    controls.markerLevel.textContent = `${formatNumber(marker.levelM, 3)} m`;
    controls.markerLeak.textContent = `${formatNumber(marker.leakFlowM3PerS * 1000, 2)} L/s`;
    controls.markerNet.textContent = `${formatNumber(marker.netFlowM3PerS * 1000, 2)} L/s`;
    controls.markerRate.textContent = `${formatNumber(marker.rateMps * 1000, 2)} mm/s`;
    controls.equilibriumLevel.textContent = `${formatNumber(result.equilibrium.levelM, 2)} m`;
    controls.diagramCaption.textContent =
      `At t = ${formatNumber(result.settings.markerTimeS, 0)} s the level is ` +
      `${formatNumber(marker.levelM, 3)} m; the leak is ` +
      `${formatNumber(marker.leakFlowM3PerS * 1000, 2)} L/s and the net flow is ` +
      `${formatNumber(marker.netFlowM3PerS * 1000, 2)} L/s. ` +
      `The rate is ${formatNumber(marker.rateMps * 1000, 2)} mm/s and the equilibrium ` +
      `is ${formatNumber(result.equilibrium.levelM, 2)} m. The dashed horizontal ` +
      "line is the equilibrium; the dashed tangent passes through the marker. " +
      "The curve is an illustrative finite-step model, not a measurement.";
  }

  function renderDiagram(result) {
    const width = 940;
    const height = 520;
    const settings = result.settings;
    const marker = result.marker;
    const maxLevel = 0.9;

    const graphLeft = 380;
    const graphRight = 900;
    const graphTop = 90;
    const graphBottom = 430;
    const graphWidth = graphRight - graphLeft;
    const graphHeight = graphBottom - graphTop;

    const tankLeft = 70;
    const tankRight = 280;
    const tankTop = 130;
    const tankBottom = 370;
    const tankWidth = tankRight - tankLeft;
    const tankHeight = tankBottom - tankTop;

    function xForTime(time) {
      return graphLeft + (time / model.DURATION) * graphWidth;
    }

    function yForLevel(level) {
      return graphBottom - (level / maxLevel) * graphHeight;
    }

    function yForTankLevel(level) {
      return tankBottom - (Math.max(0, level) / maxLevel) * tankHeight;
    }

    const curvePath = result.samples
      .map(function (sample, index) {
        const command = index === 0 ? "M" : "L";
        return `${command} ${xForTime(sample.time).toFixed(2)} ${yForLevel(sample.levelM).toFixed(2)}`;
      })
      .join(" ");

    const markerX = xForTime(marker.time);
    const markerY = yForLevel(marker.levelM);
    const tangentHalfTime = 20;
    const tangentStartLevel =
      marker.levelM - marker.rateMps * tangentHalfTime;
    const tangentEndLevel =
      marker.levelM + marker.rateMps * tangentHalfTime;
    const tangentStartX = xForTime(
      Math.max(0, marker.time - tangentHalfTime),
    );
    const tangentEndX = xForTime(
      Math.min(model.DURATION, marker.time + tangentHalfTime),
    );
    const tangentStartY = yForLevel(
      Math.min(maxLevel, Math.max(0, tangentStartLevel)),
    );
    const tangentEndY = yForLevel(
      Math.min(maxLevel, Math.max(0, tangentEndLevel)),
    );

    const tankWaterTop = yForTankLevel(marker.levelM);
    const waterHeight = Math.max(0, tankBottom - tankWaterTop);

    const description =
      `A tank with cross-section ${formatNumber(settings.tankAreaM2, 1)} square ` +
      `metres is shown beside a level-versus-time graph. At the time marker ` +
      `of ${formatNumber(settings.markerTimeS, 0)} seconds the level is ` +
      `${formatNumber(marker.levelM, 3)} metres, the leak is ` +
      `${formatNumber(marker.leakFlowM3PerS * 1000, 2)} litres per second, the ` +
      `net flow is ${formatNumber(marker.netFlowM3PerS * 1000, 2)} litres per ` +
      `second, and the rate is ${formatNumber(marker.rateMps * 1000, 2)} ` +
      `millimetres per second. The equilibrium is ` +
      `${formatNumber(result.equilibrium.levelM, 2)} metres. The curve is a ` +
      "finite-step illustration, not a measurement.";

    const parts = [
      `<title id="diagram-title">Tank balance and level response</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      rectBox(0, 0, width, height, { fill: "#fffdf8" }),
      svgText(24, 34, "Tank balance", {
        "font-size": 24,
        "font-weight": 700,
        fill: "#0d4d45",
      }),
      svgText(24, 96, "Tank", {
        "font-size": 17,
        "font-weight": 700,
        fill: "#0d4d45",
      }),
      rectBox(tankLeft, tankTop, tankWidth, tankHeight, {
        fill: "#f6f2e8",
        stroke: "#7b7362",
        "stroke-width": 2,
        rx: 8,
      }),
      rectBox(tankLeft + 4, tankWaterTop, tankWidth - 8, waterHeight, {
        fill: "#bfe0db",
      }),
      `<line x1="${tankLeft}" y1="${tankWaterTop.toFixed(2)}" x2="${tankRight}" y2="${tankWaterTop.toFixed(2)}" stroke="#0d7067" stroke-width="2"/>`,
      `<line x1="${tankLeft - 18}" y1="${tankWaterTop.toFixed(2)}" x2="${tankLeft}" y2="${tankWaterTop.toFixed(2)}" stroke="#0d7067" stroke-width="1.5"/>`,
      svgText(tankLeft + 12, tankWaterTop - 10, "h = " + formatNumber(marker.levelM, 2) + " m", {
        "font-size": 14,
        "text-anchor": "start",
        fill: "#0d4d45",
      }),
      svgText(24, 414, `A = ${formatNumber(settings.tankAreaM2, 1)} m²`, {
        "font-size": 15,
        fill: "#39424d",
      }),
      svgText(24, 438, `h* = ${formatNumber(result.equilibrium.levelM, 2)} m`, {
        "font-size": 15,
        fill: "#39424d",
      }),
      `<line x1="112" y1="70" x2="112" y2="122" stroke="#2c6fa8" stroke-width="2.2" marker-end="url(#arrow-blue)"/>`,
      svgText(122, 88, `qin = ${formatNumber(settings.inflowLps, 1)} L/s`, {
        "font-size": 15,
        fill: "#2c6fa8",
      }),
      `<line x1="286" y1="322" x2="338" y2="366" stroke="#b6492e" stroke-width="2.2" marker-end="url(#arrow-coral)"/>`,
      svgText(286, 314, "qout", {
        "font-size": 15,
        fill: "#b6492e",
      }),
      svgText(286, 392, `${formatNumber(marker.leakFlowM3PerS * 1000, 2)} L/s`, {
        "font-size": 14,
        fill: "#b6492e",
      }),
      `<defs>
        <marker id="arrow-blue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#2c6fa8"/></marker>
        <marker id="arrow-coral" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#b6492e"/></marker>
      </defs>`,
      svgText(graphLeft, 78, "Level h (m) against time", {
        "font-size": 17,
        "font-weight": 700,
        fill: "#0d4d45",
      }),
      rectBox(graphLeft, graphTop, graphWidth, graphHeight, {
        fill: "#fffdf8",
        stroke: "#cfc5b3",
        "stroke-width": 1.2,
      }),
    ];

    for (let tick = 0; tick <= 3; tick += 1) {
      const level = tick * 0.3;
      const y = yForLevel(level);
      parts.push(
        `<line x1="${graphLeft}" y1="${y.toFixed(2)}" x2="${graphRight}" y2="${y.toFixed(2)}" stroke="#e3dccf" stroke-width="1"/>`,
        svgText(graphLeft - 10, y + 4, formatNumber(level, 1), {
          "font-size": 12,
          "text-anchor": "end",
          fill: "#6d6455",
        }),
      );
    }

    for (let tick = 0; tick <= 300; tick += 60) {
      const x = xForTime(tick);
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="${graphTop}" x2="${x.toFixed(2)}" y2="${graphBottom}" stroke="#e3dccf" stroke-width="1"/>`,
        svgText(x, graphBottom + 20, formatNumber(tick, 0), {
          "font-size": 12,
          "text-anchor": "middle",
          fill: "#6d6455",
        }),
      );
    }

    const equilibriumY = yForLevel(result.equilibrium.levelM);
    parts.push(
      `<line x1="${graphLeft}" y1="${equilibriumY.toFixed(2)}" x2="${graphRight}" y2="${equilibriumY.toFixed(2)}" stroke="#8a7d65" stroke-width="1.2" stroke-dasharray="6 4"/>`,
      svgText(graphRight - 4, equilibriumY - 7, `h* = ${formatNumber(result.equilibrium.levelM, 2)} m`, {
        "font-size": 12,
        "text-anchor": "end",
        fill: "#6d6455",
      }),
    );

    parts.push(
      `<path d="${curvePath}" fill="none" stroke="#0d7067" stroke-width="2.4"/>`,
      `<line x1="${tangentStartX.toFixed(2)}" y1="${tangentStartY.toFixed(2)}" x2="${tangentEndX.toFixed(2)}" y2="${tangentEndY.toFixed(2)}" stroke="#b6492e" stroke-width="1.4" stroke-dasharray="5 4"/>`,
      `<line x1="${markerX.toFixed(2)}" y1="${graphTop}" x2="${markerX.toFixed(2)}" y2="${graphBottom}" stroke="#b6492e" stroke-width="1" stroke-dasharray="4 4"/>`,
      `<circle cx="${markerX.toFixed(2)}" cy="${markerY.toFixed(2)}" r="5" fill="#b6492e" stroke="#fffdf8" stroke-width="2"/>`,
      svgText(graphLeft + graphWidth / 2, 500, "Time t (s)", {
        "font-size": 14,
        "text-anchor": "middle",
        fill: "#39424d",
      }),
    );

    diagram.innerHTML = parts.join("");
  }

  function update() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.simulate(settings);
    writeSettings(result.settings);
    writeReadouts(result);
    renderDiagram(result);
    ui.announce(liveSummary, result.message);
  }

  function setPreset(name) {
    const preset = model.PRESETS[name];
    if (!preset) {
      return;
    }
    writeSettings(preset.settings);
    update();
  }

  inputElements.forEach(function (input) {
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });

  presetButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setPreset(button.getAttribute("data-preset"));
    });
  });

  document.getElementById("reset").addEventListener("click", function () {
    setPreset("figure");
  });

  ui.bindPin(document.getElementById("pin-image"), {});

  update();
})();
