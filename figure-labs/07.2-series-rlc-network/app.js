(function () {
  "use strict";

  const model = window.Figure71Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    resistance: document.getElementById("resistance"),
    inductance: document.getElementById("inductance"),
    capacitance: document.getElementById("capacitance"),
    resistanceValue: document.getElementById("resistance-value"),
    inductanceValue: document.getElementById("inductance-value"),
    capacitanceValue: document.getElementById("capacitance-value"),
    transfer: document.getElementById("transfer-value"),
    dcGain: document.getElementById("dc-gain-value"),
    finalValue: document.getElementById("final-value"),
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

  function svgMathText(x, y, parts, options) {
    const settings = options || {};
    const size = settings.fontSize || 14;
    const subSize = Math.max(8, size * 0.68);
    const content = (typeof parts === "string" ? [parts] : parts)
      .map(function (part) {
        if (typeof part === "string") {
          return escapeXml(part);
        }
        return (
          `${escapeXml(part.base)}` +
          `<tspan font-size="${subSize}" baseline-shift="sub">${escapeXml(part.sub)}</tspan>`
        );
      })
      .join("");
    return (
      `<text x="${x}" y="${y}" font-size="${size}"` +
      `${settings.anchor ? ` text-anchor="${settings.anchor}"` : ""}` +
      `${settings.weight ? ` font-weight="${settings.weight}"` : ""}` +
      ` fill="${settings.fill || COLORS.ink}">${content}</text>`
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
      capacitanceF: parseFloat(controls.capacitance.value),
    };
  }

  function writeSettings(settings) {
    controls.resistance.value = settings.resistanceOhm;
    controls.inductance.value = settings.inductanceH;
    controls.capacitance.value = settings.capacitanceF;
  }

  function writeReadouts(result) {
    controls.resistanceValue.textContent = `${formatNumber(result.resistanceOhm, 0)} Ω`;
    controls.inductanceValue.textContent = `${formatNumber(result.inductanceH, 1)} H`;
    controls.capacitanceValue.textContent = `${formatNumber(result.capacitanceF * 1000, 0)} mF`;
    controls.transfer.textContent = result.transferFunction;
    controls.dcGain.textContent = formatNumber(result.dcGain, 3);
    controls.finalValue.textContent = `${formatNumber(result.finalSample.capacitorV, 4)} V`;
    controls.caption.textContent =
      `Series RLC network with R = ${result.resistanceOhm.toFixed(0)} Ω, ` +
      `L = ${result.inductanceH.toFixed(1)} H, C = ${(result.capacitanceF * 1000).toFixed(0)} mF. ` +
      `G(s) = ${result.transferFunction}. The 1 V step gives a final capacitor voltage of 1 V; ` +
      `the finite-step simulation ends at ${result.finalSample.capacitorV.toFixed(4)} V. ` +
      "The curve is a teaching illustration, not a measured circuit.";
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 600;
    const R = result.resistanceOhm;
    const L = result.inductanceH;
    const C = result.capacitanceF;
    const plotLeft = 465;
    const plotTop = 125;
    const plotWidth = 405;
    const plotHeight = 330;
    const yMax = Math.max(1.2, Math.max.apply(null, result.samples.map(function (sample) {
      return sample.capacitorV;
    })) * 1.1);

    function xForTime(time) {
      return plotLeft + (time / result.durationS) * plotWidth;
    }

    function yForVoltage(value) {
      return plotTop + plotHeight - (value / yMax) * plotHeight;
    }

    function pathFor(key) {
      return result.samples
        .map(function (sample, index) {
          return `${index === 0 ? "M" : "L"} ${xForTime(sample.time).toFixed(2)} ${yForVoltage(sample[key]).toFixed(2)}`;
        })
        .join(" ");
    }

    const description =
      `Series RLC circuit with R = ${R.toFixed(0)} ohms, L = ${L.toFixed(1)} henries, ` +
      `and C = ${(C * 1000).toFixed(0)} millifarads. The input is a 1 volt step; the output is the ` +
      `capacitor voltage. The transfer function is ${result.transferFunction}. ` +
      "The right panel shows the finite-step capacitor-voltage response, not a measured circuit.";

    const parts = [
      `<title id="diagram-title">Series RLC network and capacitor-voltage response</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 34, "Series RLC network", { fontSize: 24, weight: 700, fill: COLORS.tealDark }),
      svgText(24, 58, "KVL and Laplace impedances give a capacitor-voltage transfer function.", { fontSize: 14, fill: COLORS.muted }),
      svgText(40, 105, "The series loop", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
    ];

    // Series loop.
    const top = 180;
    const bottom = 430;
    const left = 80;
    const right = 350;
    parts.push(
      `<line x1="${left}" y1="${top}" x2="${left + 30}" y2="${top}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${left + 190}" y1="${top}" x2="${right}" y2="${top}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${right}" y1="${top}" x2="${right}" y2="292" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${right}" y1="328" x2="${right}" y2="${bottom}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${right}" y1="${bottom}" x2="${left}" y2="${bottom}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<rect x="${left + 35}" y="${top - 18}" width="70" height="36" fill="${COLORS.paper}" stroke="${COLORS.teal}" stroke-width="2"/>`,
      svgText(left + 70, top - 28, "R", { fontSize: 16, weight: 700, anchor: "middle", fill: COLORS.tealDark }),
      `<path d="M ${left + 130} ${top} q 10 -34 20 0 q 10 34 20 0 q 10 -34 20 0 q 10 34 20 0" fill="none" stroke="${COLORS.teal}" stroke-width="2.4"/>`,
      svgText(left + 170, top - 28, "L", { fontSize: 16, weight: 700, anchor: "middle", fill: COLORS.tealDark }),
      `<line x1="${right - 24}" y1="292" x2="${right + 24}" y2="292" stroke="${COLORS.teal}" stroke-width="2.8"/>`,
      `<line x1="${right - 24}" y1="328" x2="${right + 24}" y2="328" stroke="${COLORS.teal}" stroke-width="2.8"/>`,
      svgText(right + 34, 305, "C", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
      // Source on the left branch.
      `<line x1="${left}" y1="${bottom}" x2="${left}" y2="328" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${left - 20}" y1="328" x2="${left + 20}" y2="328" stroke="${COLORS.coral}" stroke-width="2.6"/>`,
      `<line x1="${left - 12}" y1="316" x2="${left + 12}" y2="316" stroke="${COLORS.coral}" stroke-width="2.6"/>`,
      `<line x1="${left}" y1="316" x2="${left}" y2="${top}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      svgMathText(left - 28, 300, [{ base: "v", sub: "in" }], { fontSize: 15, weight: 700, anchor: "end", fill: COLORS.coral }),
      svgText(left - 34, 285, "+", { fontSize: 18, weight: 700, anchor: "end", fill: COLORS.coral }),
      svgText(left - 34, 335, "−", { fontSize: 18, weight: 700, anchor: "end", fill: COLORS.coral }),
      // Current and output.
      `<path d="M 305 158 L 325 180 L 305 202" fill="none" stroke="${COLORS.amber}" stroke-width="1.8"/>`,
      svgText(325, 150, "i", { fontSize: 16, weight: 700, fill: COLORS.amber }),
      svgText(right + 44, 292, "+", { fontSize: 18, weight: 700, fill: COLORS.coral }),
      svgText(right + 44, 338, "−", { fontSize: 18, weight: 700, fill: COLORS.coral }),
      svgMathText(right + 70, 315, [{ base: "v", sub: "C" }], { fontSize: 16, weight: 700, fill: COLORS.coral }),
      svgText(120, 500, `R = ${R.toFixed(0)} Ω,  L = ${L.toFixed(1)} H,  C = ${(C * 1000).toFixed(0)} mF`, { fontSize: 14, fill: COLORS.body }),
      svgMathText(40, 545, [
        { base: "v", sub: "in" },
        " = 1.0 V step; output ",
        { base: "v", sub: "C" },
        " is the capacitor voltage.",
      ], { fontSize: 14, fill: COLORS.muted }),
    );

    // Response plot.
    parts.push(
      svgMathText(plotLeft, 105, [
        "Capacitor voltage ",
        { base: "v", sub: "C" },
        " (V)",
      ], { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
      rectBox(plotLeft, plotTop, plotWidth, plotHeight, { fill: COLORS.paper, stroke: COLORS.lightLine, strokeWidth: 1.2 }),
    );

    const yTicks = [0, yMax / 2, yMax];
    yTicks.forEach(function (value, index) {
      const y = yForVoltage(value);
      if (index > 0) {
        parts.push(`<line x1="${plotLeft}" y1="${y.toFixed(2)}" x2="${plotLeft + plotWidth}" y2="${y.toFixed(2)}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`);
      }
      parts.push(svgText(plotLeft - 8, y + 4, formatNumber(value, 1), { fontSize: 12, anchor: "end", fill: COLORS.muted }));
    });

    for (let index = 0; index <= 5; index += 1) {
      const time = (result.durationS * index) / 5;
      const x = xForTime(time);
      parts.push(`<line x1="${x.toFixed(2)}" y1="${plotTop}" x2="${x.toFixed(2)}" y2="${plotTop + plotHeight}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`);
      parts.push(svgText(x, plotTop + plotHeight + 20, formatNumber(time, 0), { fontSize: 12, anchor: "middle", fill: COLORS.muted }));
    }

    parts.push(
      `<line x1="${plotLeft}" y1="${yForVoltage(1).toFixed(2)}" x2="${plotLeft + plotWidth}" y2="${yForVoltage(1).toFixed(2)}" stroke="${COLORS.muted}" stroke-width="1" stroke-dasharray="5 4"/>`,
      `<path d="${pathFor("capacitorV")}" fill="none" stroke="${COLORS.teal}" stroke-width="2.4"/>`,
      svgText(plotLeft + plotWidth / 2, plotTop + plotHeight + 44, "Time t (s)", { fontSize: 14, anchor: "middle", fill: COLORS.body }),
      svgText(plotLeft, 545, "The dashed line is the 1 V steady value; the curve is a finite-step simulation.", { fontSize: 14, fill: COLORS.muted }),
    );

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

  [controls.resistance, controls.inductance, controls.capacitance].forEach(function (input) {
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


