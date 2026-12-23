(function () {
  "use strict";

  const model = window.Figure72Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    resistance: document.getElementById("resistance"),
    inductance: document.getElementById("inductance"),
    inertia: document.getElementById("inertia"),
    damping: document.getElementById("damping"),
    voltage: document.getElementById("voltage"),
    load: document.getElementById("load"),
    resistanceValue: document.getElementById("resistance-value"),
    inductanceValue: document.getElementById("inductance-value"),
    inertiaValue: document.getElementById("inertia-value"),
    dampingValue: document.getElementById("damping-value"),
    voltageValue: document.getElementById("voltage-value"),
    loadValue: document.getElementById("load-value"),
    transferVoltage: document.getElementById("transfer-voltage-value"),
    transferLoad: document.getElementById("transfer-load-value"),
    tauE: document.getElementById("tau-e-value"),
    tauM: document.getElementById("tau-m-value"),
    steady: document.getElementById("steady-value"),
    tach: document.getElementById("tach-value"),
    finalSpeed: document.getElementById("final-speed-value"),
    caption: document.getElementById("diagram-caption"),
  };

  const COLORS = {
    paper: "#fffdf8",
    ink: "#1c2530",
    body: "#39424d",
    muted: "#596371",
    line: "#b9ad96",
    lightLine: "#e5ddcd",
    teal: "#0d7067",
    tealDark: "#08524b",
    tealSoft: "#e2f1ed",
    amber: "#995a0d",
    amberSoft: "#fbf0dc",
    coral: "#b6492e",
  };

  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[character];
    });
  }

  function formatNumber(value, digits) {
    return ui.formatNumber(Number(value), digits);
  }

  function svgText(x, y, content, options) {
    const settings = options || {};
    return (
      `<text x="${x}" y="${y}" font-size="${settings.fontSize || 14}"` +
      `${settings.anchor ? ` text-anchor="${settings.anchor}"` : ""}` +
      `${settings.weight ? ` font-weight="${settings.weight}"` : ""}` +
      ` fill="${settings.fill || COLORS.ink}">${escapeXml(content)}</text>`
    );
  }

  function rectBox(x, y, width, height, options) {
    const settings = options || {};
    return (
      `<rect x="${x}" y="${y}" width="${width}" height="${height}"` +
      `${settings.rx === undefined ? "" : ` rx="${settings.rx}"`}` +
      ` fill="${settings.fill || COLORS.paper}" stroke="${settings.stroke || COLORS.lightLine}"` +
      `${settings.strokeWidth ? ` stroke-width="${settings.strokeWidth}"` : ""}/>`
    );
  }

  function readSettings() {
    return {
      resistanceOhm: parseFloat(controls.resistance.value),
      inductanceH: parseFloat(controls.inductance.value),
      inertiaKgM2: parseFloat(controls.inertia.value),
      damping: parseFloat(controls.damping.value),
      voltageV: parseFloat(controls.voltage.value),
      loadTorqueNm: parseFloat(controls.load.value),
    };
  }

  function writeSettings(settings) {
    controls.resistance.value = settings.resistanceOhm;
    controls.inductance.value = settings.inductanceH;
    controls.inertia.value = settings.inertiaKgM2;
    controls.damping.value = settings.damping;
    controls.voltage.value = settings.voltageV;
    controls.load.value = settings.loadTorqueNm;
  }

  function writeReadouts(result) {
    controls.resistanceValue.textContent = `${formatNumber(result.resistanceOhm, 1)} Î©`;
    controls.inductanceValue.textContent = `${formatNumber(result.inductanceH, 1)} H`;
    controls.inertiaValue.textContent = `${formatNumber(result.inertiaKgM2, 3)} kgÂ·mÂ²`;
    controls.dampingValue.textContent = `${formatNumber(result.damping, 3)} NÂ·mÂ·s/rad`;
    controls.voltageValue.textContent = `${formatNumber(result.voltageV, 0)} V`;
    controls.loadValue.textContent = `${formatNumber(result.loadTorqueNm, 2)} NÂ·m`;
    controls.transferVoltage.textContent = result.transferFunctionVoltage;
    controls.transferLoad.textContent = result.transferFunctionLoad;
    controls.tauE.textContent = `${formatNumber(result.electricalTimeConstant, 3)} s`;
    controls.tauM.textContent = result.mechanicalTimeConstant === null
      ? "undefined at b = 0"
      : `${formatNumber(result.mechanicalTimeConstant, 3)} s`;
    controls.steady.textContent = `${formatNumber(result.steadySpeed, 3)} rad/s`;
    controls.tach.textContent = `${formatNumber(result.tachometerV, 3)} V`;
    controls.finalSpeed.textContent = `${formatNumber(result.finalSample.speedRadPerS, 3)} rad/s`;
    controls.caption.textContent =
      `Ideal DC motor with R = ${result.resistanceOhm.toFixed(1)} Î©, L = ${result.inductanceH.toFixed(1)} H, ` +
      `J = ${result.inertiaKgM2.toFixed(3)} kgÂ·mÂ², b = ${result.damping.toFixed(3)} NÂ·mÂ·s/rad, ` +
      `K_t = ${result.fixed.torqueConstant}, K_e = ${result.fixed.backEmfConstant}. ` +
      `D(s) = ${result.denominator.s2.toFixed(4)} sÂ² + ${result.denominator.s1.toFixed(4)} s + ${result.denominator.s0.toFixed(4)}. ` +
      `Steady speed ${result.steadySpeed.toFixed(3)} rad/s; tachometer ${result.tachometerV.toFixed(3)} V. ` +
      "Voltage and load torque are steps from rest; the curve is a finite-step illustration, not a measurement.";
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 620;
    const plotLeft = 455;
    const plotTop = 115;
    const plotWidth = 410;
    const plotHeight = 330;
    const speeds = result.samples.map(function (sample) {
      return sample.speedRadPerS;
    });
    const lowSpeed = Math.min(0, result.steadySpeed, ...speeds);
    const highSpeed = Math.max(0, result.steadySpeed, ...speeds);
    const speedSpan = Math.max(1, highSpeed - lowSpeed);
    const yMin = lowSpeed === 0 ? 0 : lowSpeed - speedSpan * 0.1;
    const yMax = highSpeed === 0 ? 1 : highSpeed + speedSpan * 0.1;

    function xForTime(time) {
      return plotLeft + (time / result.durationS) * plotWidth;
    }

    function yForSpeed(speed) {
      return plotTop + plotHeight - ((speed - yMin) / (yMax - yMin)) * plotHeight;
    }

    function pathFor(key) {
      return result.samples
        .map(function (sample, index) {
          return `${index === 0 ? "M" : "L"} ${xForTime(sample.time).toFixed(2)} ${yForSpeed(sample[key]).toFixed(2)}`;
        })
        .join(" ");
    }

    const description =
      `Ideal DC motor with resistance ${result.resistanceOhm.toFixed(1)} ohms, ` +
      `inductance ${result.inductanceH.toFixed(1)} henries, inertia ${result.inertiaKgM2.toFixed(3)} kg metres squared, ` +
      `damping ${result.damping.toFixed(3)} newton metre seconds per radian, ` +
      `voltage step ${result.voltageV.toFixed(0)} volts, and load torque ${result.loadTorqueNm.toFixed(2)} newton metres. ` +
      `The electrical and mechanical blocks are coupled by the torque constant and back-emf constant. ` +
      `Steady speed is ${result.steadySpeed.toFixed(3)} radians per second; the tachometer is ${result.tachometerV.toFixed(3)} volts. ` +
      "The right panel shows the finite-step speed response, not a measured motor.";

    const parts = [
      `<title id="diagram-title">DC motor and speed response</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 34, "DC motor", { fontSize: 24, weight: 700, fill: COLORS.tealDark }),
      svgText(24, 58, "The electrical and mechanical equations are coupled by K_t and K_e.", { fontSize: 14, fill: COLORS.muted }),
      svgText(40, 95, "Motor block schematic", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
    ];

    // Electrical-port block.
    parts.push(
      rectBox(55, 120, 320, 82, { fill: COLORS.tealSoft, stroke: COLORS.teal, strokeWidth: 1.4, rx: 10 }),
      svgText(70, 148, "Electrical port", { fontSize: 15, weight: 700, fill: COLORS.tealDark }),
      svgText(70, 178, "L di/dt + R i + K_e Ï‰ = v", { fontSize: 15, fill: COLORS.body }),
      `<line x1="20" y1="161" x2="55" y2="161" stroke="${COLORS.teal}" stroke-width="1.6" marker-end="url(#arrow-teal)"/>`,
      svgText(18, 148, "v", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
      `<line x1="375" y1="161" x2="410" y2="161" stroke="${COLORS.teal}" stroke-width="1.6" marker-end="url(#arrow-teal)"/>`,
      svgText(393, 148, "i", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
    );

    // Coupling arrows between boxes.
    parts.push(
      `<line x1="150" y1="202" x2="150" y2="318" stroke="${COLORS.amber}" stroke-width="1.6" marker-end="url(#arrow-amber)"/>`,
      svgText(160, 270, "T_e = K_t i", { fontSize: 14, fill: COLORS.amber }),
      `<line x1="300" y1="318" x2="300" y2="202" stroke="${COLORS.coral}" stroke-width="1.6" marker-end="url(#arrow-coral)"/>`,
      svgText(310, 270, "K_e Ï‰", { fontSize: 14, fill: COLORS.coral }),
    );

    // Mechanical-port block.
    parts.push(
      rectBox(55, 320, 320, 82, { fill: COLORS.amberSoft, stroke: COLORS.amber, strokeWidth: 1.4, rx: 10 }),
      svgText(70, 348, "Mechanical port", { fontSize: 15, weight: 700, fill: COLORS.amber }),
      svgText(70, 378, "J dÏ‰/dt + b Ï‰ = T_e âˆ’ T_L", { fontSize: 15, fill: COLORS.body }),
      `<line x1="20" y1="361" x2="55" y2="361" stroke="${COLORS.coral}" stroke-width="1.6" marker-end="url(#arrow-coral)"/>`,
      svgText(18, 348, "T_L", { fontSize: 16, weight: 700, fill: COLORS.coral }),
      `<line x1="375" y1="361" x2="410" y2="361" stroke="${COLORS.amber}" stroke-width="1.6" marker-end="url(#arrow-amber)"/>`,
      svgText(393, 348, "Ï‰", { fontSize: 16, weight: 700, fill: COLORS.amber }),
      svgText(55, 465, "Tachometer: v_tach = K_s Ï‰", { fontSize: 14, fill: COLORS.body }),
      svgText(55, 490, `K_t = ${result.fixed.torqueConstant} NÂ·m/A,  K_e = ${result.fixed.backEmfConstant} VÂ·s/rad,  K_s = ${result.fixed.tachometerGain} VÂ·s/rad`, { fontSize: 13, fill: COLORS.muted }),
      svgText(55, 535, `L/R = ${result.electricalTimeConstant.toFixed(3)} s`, { fontSize: 14, fill: COLORS.body }),
      svgText(190, 535, `J/b = ${result.mechanicalTimeConstant === null ? "undefined" : `${result.mechanicalTimeConstant.toFixed(3)} s`}`, { fontSize: 14, fill: COLORS.body }),
    );

    // Speed response.
    parts.push(
      svgText(plotLeft, 95, "Speed response", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
      rectBox(plotLeft, plotTop, plotWidth, plotHeight, { fill: COLORS.paper, stroke: COLORS.lightLine, strokeWidth: 1.2 }),
    );

    [0, 0.5, 1].forEach(function (fraction, index) {
      const value = yMin + fraction * (yMax - yMin);
      const y = yForSpeed(value);
      if (index > 0) {
        parts.push(`<line x1="${plotLeft}" y1="${y.toFixed(2)}" x2="${plotLeft + plotWidth}" y2="${y.toFixed(2)}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`);
      }
      parts.push(svgText(plotLeft - 8, y + 4, formatNumber(value, 1), { fontSize: 12, anchor: "end", fill: COLORS.muted }));
    });

    for (let index = 0; index <= 4; index += 1) {
      const time = (result.durationS * index) / 4;
      const x = xForTime(time);
      parts.push(`<line x1="${x.toFixed(2)}" y1="${plotTop}" x2="${x.toFixed(2)}" y2="${plotTop + plotHeight}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`);
      parts.push(svgText(x, plotTop + plotHeight + 20, formatNumber(time, 0), { fontSize: 12, anchor: "middle", fill: COLORS.muted }));
    }

    parts.push(
      `<line x1="${plotLeft}" y1="${yForSpeed(result.steadySpeed).toFixed(2)}" x2="${plotLeft + plotWidth}" y2="${yForSpeed(result.steadySpeed).toFixed(2)}" stroke="${COLORS.muted}" stroke-width="1" stroke-dasharray="5 4"/>`,
      `<path d="${pathFor("speedRadPerS")}" fill="none" stroke="${COLORS.amber}" stroke-width="2.4"/>`,
      svgText(plotLeft + plotWidth / 2, plotTop + plotHeight + 44, "Time t (s)", { fontSize: 14, anchor: "middle", fill: COLORS.body }),
      `<text x="${plotLeft - 35}" y="${plotTop + plotHeight / 2}" font-size="13" fill="${COLORS.body}" text-anchor="middle" transform="rotate(-90 ${plotLeft - 35} ${plotTop + plotHeight / 2})">Ï‰ (rad/s)</text>`,
      svgText(plotLeft, 530, `Steady speed = ${result.steadySpeed.toFixed(2)} rad/s; the dashed line marks that value.`, { fontSize: 14, fill: COLORS.muted }),
    );

    const defs = [
      `<defs>`,
      `<marker id="arrow-teal" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${COLORS.teal}"/></marker>`,
      `<marker id="arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${COLORS.amber}"/></marker>`,
      `<marker id="arrow-coral" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${COLORS.coral}"/></marker>`,
      `</defs>`,
    ];
    parts.splice(3, 0, defs.join(""));

    diagram.innerHTML = parts.join("");
  }

  function update() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.analyze(settings);
    writeSettings(settings);
    writeReadouts(result);
    renderDiagram(result);
    ui.announce(liveSummary, result.message);
  }

  function applyPreset(name) {
    const preset = model.PRESETS[name];
    if (!preset) {
      return;
    }
    writeSettings(preset.settings);
    update();
  }

  [controls.resistance, controls.inductance, controls.inertia, controls.damping, controls.voltage, controls.load].forEach(function (input) {
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });
  presetButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      applyPreset(button.getAttribute("data-preset"));
    });
  });
  document.getElementById("reset").addEventListener("click", function () {
    applyPreset("figure");
  });

  ui.bindPin(document.getElementById("pin-panel"), {
    label: "Pin panel to top",
    pinnedLabel: "Unpin panel",
    announcer: liveSummary,
    pinnedAnnouncement: "Panel pinned to the top of the page.",
    unpinnedAnnouncement: "Panel unpinned.",
  });

  writeSettings(model.DEFAULTS);
  update();
})();

