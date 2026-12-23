(function () {
  "use strict";

  const model = window.Figure42Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    heaterPower: document.getElementById("heater-power"),
    loss: document.getElementById("loss"),
    thermalMass: document.getElementById("thermal-mass"),
    initialTemperature: document.getElementById("initial-temperature"),
    markerTime: document.getElementById("marker-time"),
    heaterPowerValue: document.getElementById("heater-power-value"),
    lossValue: document.getElementById("loss-value"),
    thermalMassValue: document.getElementById("thermal-mass-value"),
    initialTemperatureValue: document.getElementById("initial-temperature-value"),
    markerTimeValue: document.getElementById("marker-time-value"),
    markerTemperature: document.getElementById("marker-temperature"),
    markerTheta: document.getElementById("marker-theta"),
    markerLoss: document.getElementById("marker-loss"),
    markerNet: document.getElementById("marker-net"),
    markerRate: document.getElementById("marker-rate"),
    equilibriumTemperature: document.getElementById("equilibrium-temperature"),
    diagramCaption: document.getElementById("diagram-caption"),
  };

  const inputElements = [
    controls.heaterPower,
    controls.loss,
    controls.thermalMass,
    controls.initialTemperature,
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
      heaterPowerW: parseFloat(controls.heaterPower.value),
      lossCoefficientWPerC: parseFloat(controls.loss.value),
      thermalMassJPerC: parseFloat(controls.thermalMass.value),
      initialTemperatureC: parseFloat(controls.initialTemperature.value),
      markerTimeS: parseFloat(controls.markerTime.value),
    };
  }

  function writeSettings(settings) {
    controls.heaterPower.value = settings.heaterPowerW;
    controls.loss.value = settings.lossCoefficientWPerC;
    controls.thermalMass.value = settings.thermalMassJPerC;
    controls.initialTemperature.value = settings.initialTemperatureC;
    controls.markerTime.value = settings.markerTimeS;
  }

  function writeReadouts(result) {
    const marker = result.marker;
    controls.heaterPowerValue.textContent = `${formatNumber(result.settings.heaterPowerW, 0)} W`;
    controls.lossValue.textContent = `${formatNumber(result.settings.lossCoefficientWPerC, 0)} W/°C`;
    controls.thermalMassValue.textContent = `${formatNumber(result.settings.thermalMassJPerC, 0)} J/°C`;
    controls.initialTemperatureValue.textContent = `${formatNumber(result.settings.initialTemperatureC, 1)} °C`;
    controls.markerTimeValue.textContent = `${formatNumber(result.settings.markerTimeS, 0)} s`;
    controls.markerTemperature.textContent = `${formatNumber(marker.temperatureC, 2)} °C`;
    controls.markerTheta.textContent = `${formatNumber(marker.thetaC, 2)} °C`;
    controls.markerLoss.textContent = `${formatNumber(marker.lossW, 1)} W`;
    controls.markerNet.textContent = `${formatNumber(marker.netPowerW, 1)} W`;
    controls.markerRate.textContent = `${formatNumber(marker.rateCPerS, 4)} °C/s`;
    controls.equilibriumTemperature.textContent = `${formatNumber(result.equilibrium.temperatureC, 1)} °C`;
    controls.diagramCaption.textContent =
      `At t = ${formatNumber(result.settings.markerTimeS, 0)} s the temperature is ` +
      `${formatNumber(marker.temperatureC, 2)} °C, the rise above the ` +
      `${formatNumber(result.ambientC, 0)} °C ambient is ` +
      `${formatNumber(marker.thetaC, 2)} °C, the loss is ` +
      `${formatNumber(marker.lossW, 1)} W, and the net power is ` +
      `${formatNumber(marker.netPowerW, 1)} W. The rate is ` +
      `${formatNumber(marker.rateCPerS, 4)} °C/s and the equilibrium is ` +
      `${formatNumber(result.equilibrium.temperatureC, 1)} °C. The dashed horizontal ` +
      "lines mark the ambient and equilibrium; the dashed tangent passes through " +
      "the marker. The curve is an illustrative finite-step model, not a measurement.";
  }

  function renderDiagram(result) {
    const width = 940;
    const height = 520;
    const settings = result.settings;
    const marker = result.marker;
    const maxTemperature = 60;

    const graphLeft = 380;
    const graphRight = 900;
    const graphTop = 90;
    const graphBottom = 430;
    const graphWidth = graphRight - graphLeft;
    const graphHeight = graphBottom - graphTop;

    const zoneLeft = 70;
    const zoneRight = 280;
    const zoneTop = 140;
    const zoneBottom = 370;

    function xForTime(time) {
      return graphLeft + (time / model.DURATION) * graphWidth;
    }

    function yForTemperature(temperature) {
      return graphBottom - (temperature / maxTemperature) * graphHeight;
    }

    const curvePath = result.samples
      .map(function (sample, index) {
        const command = index === 0 ? "M" : "L";
        return `${command} ${xForTime(sample.time).toFixed(2)} ${yForTemperature(sample.temperatureC).toFixed(2)}`;
      })
      .join(" ");

    const markerX = xForTime(marker.time);
    const markerY = yForTemperature(marker.temperatureC);
    const tangentHalfTime = 30;
    const tangentStartTemperature =
      marker.temperatureC - marker.rateCPerS * tangentHalfTime;
    const tangentEndTemperature =
      marker.temperatureC + marker.rateCPerS * tangentHalfTime;
    const tangentStartX = xForTime(
      Math.max(0, marker.time - tangentHalfTime),
    );
    const tangentEndX = xForTime(
      Math.min(model.DURATION, marker.time + tangentHalfTime),
    );
    const tangentStartY = yForTemperature(
      Math.min(maxTemperature, Math.max(0, tangentStartTemperature)),
    );
    const tangentEndY = yForTemperature(
      Math.min(maxTemperature, Math.max(0, tangentEndTemperature)),
    );

    const description =
      `A thermal zone with thermal mass ${formatNumber(settings.thermalMassJPerC, 0)} ` +
      `joules per degree Celsius is shown beside a temperature-versus-time graph. ` +
      `The ambient temperature is ${formatNumber(result.ambientC, 0)} degrees Celsius. ` +
      `At the time marker of ${formatNumber(settings.markerTimeS, 0)} seconds the ` +
      `temperature is ${formatNumber(marker.temperatureC, 2)} degrees Celsius, ` +
      `the rise above ambient is ${formatNumber(marker.thetaC, 2)} degrees Celsius, ` +
      `the loss is ${formatNumber(marker.lossW, 1)} watts, and the net power is ` +
      `${formatNumber(marker.netPowerW, 1)} watts. The equilibrium is ` +
      `${formatNumber(result.equilibrium.temperatureC, 1)} degrees Celsius. ` +
      "The curve is a finite-step illustration, not a measurement.";

    const parts = [
      `<title id="diagram-title">Heater balance and temperature response</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      rectBox(0, 0, width, height, { fill: "#fffdf8" }),
      svgText(24, 34, "Heater balance", {
        "font-size": 24,
        "font-weight": 700,
        fill: "#0d4d45",
      }),
      svgText(24, 96, "Lumped thermal zone", {
        "font-size": 17,
        "font-weight": 700,
        fill: "#0d4d45",
      }),
      rectBox(zoneLeft, zoneTop, zoneRight - zoneLeft, zoneBottom - zoneTop, {
        fill: "#f8e2c2",
        stroke: "#7b7362",
        "stroke-width": 2,
        rx: 10,
      }),
      svgText(175, 190, "T = " + formatNumber(marker.temperatureC, 1) + " °C", {
        "font-size": 22,
        "font-weight": 700,
        "text-anchor": "middle",
        fill: "#8a5410",
      }),
      svgText(175, 220, "θ = " + formatNumber(marker.thetaC, 1) + " °C", {
        "font-size": 16,
        "text-anchor": "middle",
        fill: "#39424d",
      }),
      svgText(175, 250, "C = " + formatNumber(settings.thermalMassJPerC, 0) + " J/°C", {
        "font-size": 15,
        "text-anchor": "middle",
        fill: "#39424d",
      }),
      svgText(175, 280, "Tamb = " + formatNumber(result.ambientC, 0) + " °C", {
        "font-size": 15,
        "text-anchor": "middle",
        fill: "#39424d",
      }),
      `<line x1="112" y1="458" x2="112" y2="380" stroke="#b6601f" stroke-width="2.4" marker-end="url(#arrow-orange)"/>`,
      svgText(122, 448, `P = ${formatNumber(settings.heaterPowerW, 0)} W`, {
        "font-size": 15,
        fill: "#8a5410",
      }),
      `<line x1="286" y1="232" x2="342" y2="188" stroke="#b6492e" stroke-width="2.2" marker-end="url(#arrow-coral)"/>`,
      svgText(286, 256, "kθ", {
        "font-size": 15,
        fill: "#b6492e",
      }),
      svgText(286, 276, `${formatNumber(marker.lossW, 0)} W`, {
        "font-size": 14,
        fill: "#b6492e",
      }),
      svgText(24, 482, `T* = ${formatNumber(result.equilibrium.temperatureC, 1)} °C`, {
        "font-size": 15,
        fill: "#39424d",
      }),
      `<defs>
        <marker id="arrow-orange" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#b6601f"/></marker>
        <marker id="arrow-coral" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#b6492e"/></marker>
      </defs>`,
      svgText(graphLeft, 78, "Temperature T (°C) against time", {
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

    for (let tick = 0; tick <= 60; tick += 15) {
      const y = yForTemperature(tick);
      parts.push(
        `<line x1="${graphLeft}" y1="${y.toFixed(2)}" x2="${graphRight}" y2="${y.toFixed(2)}" stroke="#e3dccf" stroke-width="1"/>`,
        svgText(graphLeft - 10, y + 4, formatNumber(tick, 0), {
          "font-size": 12,
          "text-anchor": "end",
          fill: "#6d6455",
        }),
      );
    }

    for (let tick = 0; tick <= 600; tick += 100) {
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

    const ambientY = yForTemperature(result.ambientC);
    const equilibriumY = yForTemperature(result.equilibrium.temperatureC);
    parts.push(
      `<line x1="${graphLeft}" y1="${ambientY.toFixed(2)}" x2="${graphRight}" y2="${ambientY.toFixed(2)}" stroke="#8a7d65" stroke-width="1.2" stroke-dasharray="3 4"/>`,
      svgText(graphRight - 4, ambientY - 6, `ambient ${formatNumber(result.ambientC, 0)} °C`, {
        "font-size": 12,
        "text-anchor": "end",
        fill: "#6d6455",
      }),
      `<line x1="${graphLeft}" y1="${equilibriumY.toFixed(2)}" x2="${graphRight}" y2="${equilibriumY.toFixed(2)}" stroke="#8a7d65" stroke-width="1.2" stroke-dasharray="6 4"/>`,
      svgText(graphRight - 4, equilibriumY - 7, `T* = ${formatNumber(result.equilibrium.temperatureC, 1)} °C`, {
        "font-size": 12,
        "text-anchor": "end",
        fill: "#6d6455",
      }),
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
