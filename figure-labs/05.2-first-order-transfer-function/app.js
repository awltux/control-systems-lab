(function () {
  "use strict";

  const model = window.Figure52Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const modeInputs = Array.from(document.querySelectorAll('input[name="mode"]'));
  const viewInputs = Array.from(document.querySelectorAll('input[name="view"]'));
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    rcFields: document.getElementById("rc-fields"),
    tankFields: document.getElementById("tank-fields"),
    rcR: document.getElementById("rc-r"),
    rcC: document.getElementById("rc-c"),
    tankA: document.getElementById("tank-a"),
    tankK: document.getElementById("tank-k"),
    rcRValue: document.getElementById("rc-r-value"),
    rcCValue: document.getElementById("rc-c-value"),
    tankAValue: document.getElementById("tank-a-value"),
    tankKValue: document.getElementById("tank-k-value"),
    transfer: document.getElementById("transfer-value"),
    pole: document.getElementById("pole-value"),
    zero: document.getElementById("zero-value"),
    proper: document.getElementById("proper-value"),
    dcGain: document.getElementById("dc-gain-value"),
    finalStep: document.getElementById("final-step-value"),
    impulsePeak: document.getElementById("impulse-peak-value"),
    laplaceFinal: document.getElementById("laplace-final-value"),
    directFinal: document.getElementById("direct-final-value"),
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
    coral: "#b6492e",
    amber: "#995a0d",
    amberSoft: "#fbf0dc",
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

  function scaledFontSize(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      return value;
    }
    return number >= 22 ? number * 1.1 : number * 1.4;
  }

  function svgText(x, y, content, options) {
    const settings = options || {};
    return (
      `<text x="${x}" y="${y}" font-size="${settings.fontSize ? scaledFontSize(settings.fontSize) : scaledFontSize(13)}"` +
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

  function checkedValue(inputs, fallback) {
    const selected = inputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : fallback;
  }

  function readSettings() {
    return {
      mode: checkedValue(modeInputs, model.DEFAULTS.mode),
      rcResistanceOhm: parseFloat(controls.rcR.value),
      rcCapacitanceF: parseFloat(controls.rcC.value),
      tankAreaM2: parseFloat(controls.tankA.value),
      tankLeakM2PerS: parseFloat(controls.tankK.value),
      view: checkedValue(viewInputs, model.DEFAULTS.view),
    };
  }

  function writeSettings(settings) {
    controls.rcR.value = settings.rcResistanceOhm;
    controls.rcC.value = settings.rcCapacitanceF;
    controls.tankA.value = settings.tankAreaM2;
    controls.tankK.value = settings.tankLeakM2PerS;
    modeInputs.forEach(function (input) {
      input.checked = input.value === settings.mode;
    });
    viewInputs.forEach(function (input) {
      input.checked = input.value === settings.view;
    });
  }

  function setModeFields(mode) {
    controls.rcFields.hidden = mode !== "rc";
    controls.tankFields.hidden = mode !== "tank";
  }

  function writeReadouts(result) {
    controls.rcRValue.textContent = `${formatNumber(result.settings.rcResistanceOhm / 1000, 1)} kΩ`;
    controls.rcCValue.textContent = `${formatNumber(result.settings.rcCapacitanceF * 1e6, 0)} μF`;
    controls.tankAValue.textContent = `${formatNumber(result.settings.tankAreaM2, 1)} m²`;
    controls.tankKValue.textContent = `${formatNumber(result.settings.tankLeakM2PerS, 3)} m²/s`;
    controls.transfer.textContent = result.transferFunction;
    controls.pole.textContent = `${formatNumber(result.pole, 4)} s⁻¹`;
    controls.zero.textContent = "none (finite)";
    controls.proper.textContent = "strictly proper";
    controls.dcGain.textContent =
      `${formatNumber(result.dcGain, 3)} ${result.outputUnit}/${result.inputUnit}`;
    controls.finalStep.textContent =
      `${formatNumber(result.stepFinal, 3)} ${result.outputUnit}`;
    controls.impulsePeak.textContent =
      `${formatNumber(result.impulsePeak, 3)} ${result.outputUnit}`;
    controls.laplaceFinal.textContent =
      `${formatNumber(result.finalSample.analytic, 4)} ${result.outputUnit}`;
    controls.directFinal.textContent =
      `${formatNumber(result.finalSample.direct, 4)} ${result.outputUnit}`;
    controls.caption.textContent =
      `${result.title}: G(s) = ${result.transferFunction}; pole at ` +
      `${result.pole.toFixed(4)} s⁻¹; no finite zero; strictly proper. ` +
      `DC gain ${result.dcGain.toFixed(3)} ${result.outputUnit}/${result.inputUnit}. ` +
      `In the ${result.view} view, the inverse-Laplace value at ${result.durationS.toFixed(2)} s ` +
      `is ${result.finalSample.analytic.toFixed(4)} ${result.outputUnit}, while the ` +
      `direct simulation gives ${result.finalSample.direct.toFixed(4)} ${result.outputUnit}. ` +
      `The time axis is fixed at ${result.axisDurationS.toFixed(2)} s for this mode, ` +
      `and the pole-zero real axis is fixed at ${result.axisA.toFixed(2)} s⁻¹; the plotted ` +
      `response window ends at ${result.durationS.toFixed(2)} s.`;
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 600;
    const poleLeft = 55;
    const poleTop = 100;
    const poleWidth = 300;
    const poleHeight = 300;
    const responseLeft = 420;
    const responseTop = 100;
    const responseWidth = 440;
    const responseHeight = 330;
    const timeMax = result.axisDurationS;
    const axisA = result.axisA;
    const yMax =
      result.view === "step"
        ? Math.max(0.001, result.stepFinal * 1.12)
        : Math.max(0.001, result.impulsePeak * 1.12);

    function xForPole(value) {
      return poleLeft + ((value + 3 * axisA) / (3.5 * axisA)) * poleWidth;
    }

    function xForTime(time) {
      return responseLeft + (time / timeMax) * responseWidth;
    }

    function yForResponse(value) {
      return responseTop + responseHeight - (value / yMax) * responseHeight;
    }

    function poleAxisDigits() {
      if (axisA >= 10) {
        return 0;
      }
      if (axisA >= 1) {
        return 1;
      }
      return 4;
    }

    function timeDigits() {
      if (timeMax >= 100) {
        return 0;
      }
      if (timeMax >= 10) {
        return 1;
      }
      return 2;
    }

    const description =
      `First-order ${result.title} transfer function ${result.transferFunction}, ` +
      `with pole at ${result.pole.toFixed(4)} reciprocal seconds and no finite zero. ` +
      `The ${result.view} view compares the inverse-Laplace prediction with a direct ` +
      "finite-step simulation.";

    const parts = [
      `<title id="diagram-title">First-order transfer function, pole, and response</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 34, "First-order transfer function", {
        fontSize: 22,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 56, `G(s) = ${result.transferFunction}   ·   pole at ${result.pole.toFixed(4)} s⁻¹`, {
        fontSize: 14,
        fill: COLORS.muted,
      }),
      svgText(55, 86, "Pole-zero map", {
        fontSize: 17,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      rectBox(poleLeft, poleTop, poleWidth, poleHeight, {
        fill: COLORS.paper,
        stroke: COLORS.lightLine,
        strokeWidth: 1.2,
      }),
      `<line x1="${poleLeft}" y1="${poleTop + poleHeight / 2}" x2="${poleLeft + poleWidth}" y2="${poleTop + poleHeight / 2}" stroke="${COLORS.line}" stroke-width="1.2"/>`,
      `<line x1="${xForPole(0)}" y1="${poleTop}" x2="${xForPole(0)}" y2="${poleTop + poleHeight}" stroke="${COLORS.line}" stroke-width="1.2"/>`,
      svgText(poleLeft + poleWidth / 2, poleTop + poleHeight + 24, "Real part of s", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.body,
      }),
      svgText(poleLeft + 8, poleTop + 20, "Imaginary part", {
        fontSize: 12.5,
        fill: COLORS.body,
      }),
    ];

    [-3, -2, -1, 0].forEach(function (multiple) {
      const x = xForPole(multiple * axisA);
      const label = formatNumber(multiple * axisA, poleAxisDigits());
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="${poleTop + poleHeight / 2 - 4}" x2="${x.toFixed(2)}" y2="${poleTop + poleHeight / 2 + 4}" stroke="${COLORS.muted}" stroke-width="1"/>`,
        svgText(x, poleTop + poleHeight / 2 + 20, label, {
          fontSize: 11,
          anchor: "middle",
          fill: COLORS.muted,
        }),
      );
    });

    const poleX = xForPole(result.pole);
    const zeroNote = "pole at s = −a; no finite zero";
    parts.push(
      `<circle cx="${poleX.toFixed(2)}" cy="${(poleTop + poleHeight / 2).toFixed(2)}" r="6" fill="${COLORS.coral}"/>`,
      `<line x1="${poleX.toFixed(2)}" y1="${(poleTop + poleHeight / 2 - 10).toFixed(2)}" x2="${poleX.toFixed(2)}" y2="${(poleTop + poleHeight / 2 + 10).toFixed(2)}" stroke="${COLORS.coral}" stroke-width="2"/>`,
      svgText(poleX + 8, poleTop + poleHeight / 2 - 12, `s = ${result.pole.toFixed(4)}`, {
        fontSize: 12.5,
        weight: 700,
        fill: COLORS.coral,
      }),
      svgText(poleLeft, poleTop + poleHeight + 48, zeroNote, {
        fontSize: 12.5,
        fill: COLORS.muted,
      }),
      svgText(responseLeft, 86, `${result.view === "step" ? "Step" : "Impulse"} response`, {
        fontSize: 17,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      rectBox(responseLeft, responseTop, responseWidth, responseHeight, {
        fill: COLORS.paper,
        stroke: COLORS.lightLine,
        strokeWidth: 1.2,
      }),
    );

    const yTicks = [0, yMax / 2, yMax];
    yTicks.forEach(function (value, index) {
      const y = yForResponse(value);
      if (index > 0) {
        parts.push(
          `<line x1="${responseLeft}" y1="${y.toFixed(2)}" x2="${responseLeft + responseWidth}" y2="${y.toFixed(2)}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`,
        );
      }
      parts.push(
        svgText(responseLeft - 8, y + 4, formatNumber(value, 3), {
          fontSize: 11,
          anchor: "end",
          fill: COLORS.muted,
        }),
      );
    });

    for (let index = 0; index <= 4; index += 1) {
      const time = (timeMax * index) / 4;
      const x = xForTime(time);
      parts.push(
        `<line x1="${x.toFixed(2)}" y1="${responseTop}" x2="${x.toFixed(2)}" y2="${responseTop + responseHeight}" stroke="${COLORS.lightLine}" stroke-width="0.8"/>`,
        svgText(x, responseTop + responseHeight + 20, formatNumber(time, timeDigits()), {
          fontSize: 11,
          anchor: "middle",
          fill: COLORS.muted,
        }),
      );
    }

    function pathFor(key) {
      return result.samples
        .map(function (sample, index) {
          return `${index === 0 ? "M" : "L"} ${xForTime(sample.time).toFixed(2)} ${yForResponse(sample[key]).toFixed(2)}`;
        })
        .join(" ");
    }

    parts.push(
      `<path d="${pathFor("analytic")}" fill="none" stroke="${COLORS.teal}" stroke-width="2.3"/>`,
      `<path d="${pathFor("direct")}" fill="none" stroke="${COLORS.coral}" stroke-width="1.6" stroke-dasharray="6 4"/>`,
      result.durationS < timeMax - 1e-9
        ? `<line x1="${xForTime(result.durationS).toFixed(2)}" y1="${responseTop}" x2="${xForTime(result.durationS).toFixed(2)}" y2="${responseTop + responseHeight}" stroke="${COLORS.muted}" stroke-width="1" stroke-dasharray="4 4"/>`
        : "",
      svgText(responseLeft + responseWidth / 2, responseTop + responseHeight + 44, "Time t (s)", {
        fontSize: 12.5,
        anchor: "middle",
        fill: COLORS.body,
      }),
      `<line x1="420" y1="530" x2="446" y2="530" stroke="${COLORS.teal}" stroke-width="2.2"/>`,
      svgText(454, 534, "inverse Laplace", {
        fontSize: 12,
        fill: COLORS.body,
      }),
      `<line x1="610" y1="530" x2="636" y2="530" stroke="${COLORS.coral}" stroke-width="1.6" stroke-dasharray="6 4"/>`,
      svgText(644, 534, "direct simulation", {
        fontSize: 12,
        fill: COLORS.body,
      }),
      svgText(24, 582, `View: ${result.view}. Fixed first-order LTI model; no controller, delay, saturation, or noise.`, {
        fontSize: 12,
        fill: COLORS.muted,
      }),
    );

    diagram.innerHTML = parts.join("");
  }

  function update() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.inspect(settings);
    writeSettings(settings);
    setModeFields(settings.mode);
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

  [controls.rcR, controls.rcC, controls.tankA, controls.tankK].forEach(function (input) {
    input.addEventListener("input", update);
    input.addEventListener("change", update);
  });
  modeInputs.forEach(function (input) {
    input.addEventListener("change", update);
  });
  viewInputs.forEach(function (input) {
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

  ui.bindPin(document.getElementById("pin-image"), { announcer: liveSummary });

  writeSettings(model.DEFAULTS);
  update();
})();
