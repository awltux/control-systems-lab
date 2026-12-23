(function () {
  "use strict";

  const model = window.Figure51Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    real: document.getElementById("real"),
    imag: document.getElementById("imag"),
    realValue: document.getElementById("real-value"),
    imagValue: document.getElementById("imag-value"),
    rectangular: document.getElementById("rectangular-value"),
    magnitude: document.getElementById("magnitude-value"),
    phase: document.getElementById("phase-value"),
    quadrant: document.getElementById("quadrant-value"),
    polar: document.getElementById("polar-value"),
    jz: document.getElementById("jz-value"),
    conjugate: document.getElementById("conjugate-value"),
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
    return number >= 22 ? number * 1.1 : number * 1.5;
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

  function readSettings() {
    return {
      real: parseFloat(controls.real.value),
      imag: parseFloat(controls.imag.value),
    };
  }

  function writeSettings(settings) {
    controls.real.value = settings.real;
    controls.imag.value = settings.imag;
  }

  function writeReadouts(result) {
    controls.realValue.textContent = formatNumber(result.real, 1);
    controls.imagValue.textContent = formatNumber(result.imag, 1);
    controls.rectangular.textContent = `${formatNumber(result.real, 1)} ${
      result.imag < 0 ? "−" : "+"
    } ${formatNumber(Math.abs(result.imag), 1)}j`;
    controls.magnitude.textContent = formatNumber(result.magnitude, 3);
    controls.phase.textContent = result.phaseDeg === null
      ? "undefined at origin"
      : `${formatNumber(result.phaseDeg, 2)}°`;
    controls.quadrant.textContent = result.quadrant;
    controls.polar.textContent = result.polar;
    controls.jz.textContent = `${formatNumber(result.jz.real, 1)} ${
      result.jz.imag < 0 ? "−" : "+"
    } ${formatNumber(Math.abs(result.jz.imag), 1)}j`;
    controls.conjugate.textContent = `${formatNumber(result.conjugate.real, 1)} ${
      result.conjugate.imag < 0 ? "−" : "+"
    } ${formatNumber(Math.abs(result.conjugate.imag), 1)}j`;
    controls.caption.textContent =
      "The horizontal axis is Re and the vertical axis is Im. " +
      "The dashed projections mark a and b. " +
      `z = ${result.real.toFixed(1)} + ${result.imag.toFixed(1)}j has magnitude ` +
      `${result.magnitude.toFixed(3)} and phase ${result.phaseText}. ` +
      `jz is ${result.jz.real.toFixed(1)} + ${result.jz.imag.toFixed(1)}j, ` +
      "a 90° rotation with the same magnitude; the right-angle square marks the " +
      "corner between z and jz. " +
      `z̄ is ${result.conjugate.real.toFixed(1)} + ${result.conjugate.imag.toFixed(1)}j, ` +
      "the reflection across the real axis.";
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 600;
    const plotLeft = 180;
    const plotTop = 80;
    const plotSize = 430;
    const centerX = plotLeft + plotSize / 2;
    const centerY = plotTop + plotSize / 2;
    const range = 6;
    const scale = plotSize / (2 * range);

    function xFor(value) {
      return centerX + value * scale;
    }

    function yFor(value) {
      return centerY - value * scale;
    }

    const zPath = `M ${xFor(result.real).toFixed(2)} ${yFor(result.imag).toFixed(2)}`;
    const jzPath = `M ${xFor(result.jz.real).toFixed(2)} ${yFor(result.jz.imag).toFixed(2)}`;
    const angle = result.angleRad || 0;
    const zX = xFor(result.real);
    const zY = yFor(result.imag);
    const phaseArcPoints = [];
    if (result.phaseDeg !== null) {
      for (let index = 0; index <= 24; index += 1) {
        const fraction = index / 24;
        const current = angle * fraction;
        phaseArcPoints.push(
          `${index === 0 ? "M" : "L"} ${(centerX + 60 * Math.cos(current)).toFixed(2)} ${(centerY - 60 * Math.sin(current)).toFixed(2)}`,
        );
      }
    }

    const description =
      `Complex plane with horizontal Re axis and vertical Im axis. ` +
      `z = ${result.real.toFixed(1)} + ${result.imag.toFixed(1)}j. ` +
      `Dashed projections mark the real part a and imaginary part b. ` +
      `The vector has magnitude ${result.magnitude.toFixed(3)} and phase ` +
      `${result.phaseText}. A right-angle mark shows the 90-degree rotation ` +
      `from z to jz. The rotated vector jz is ` +
      `${result.jz.real.toFixed(1)} + ${result.jz.imag.toFixed(1)}j. ` +
      `The conjugate z bar is ${result.conjugate.real.toFixed(1)} + ` +
      `${result.conjugate.imag.toFixed(1)}j, the reflection across the real axis.`;

    const parts = [
      `<title id="diagram-title">Complex plane: z and its rotation jz</title>`,
      `<desc id="diagram-desc">${escapeXml(description)}</desc>`,
      `<defs><marker id="axis-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${COLORS.line}"/></marker></defs>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 34, "Complex numbers as magnitude and phase", {
        fontSize: 22,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(24, 56, "Rectangular form and polar form show the same point.", {
        fontSize: 13,
        fill: COLORS.muted,
      }),
      `<rect x="${plotLeft}" y="${plotTop}" width="${plotSize}" height="${plotSize}" fill="${COLORS.paper}" stroke="${COLORS.lightLine}" stroke-width="1.2"/>`,
      `<line x1="${plotLeft}" y1="${centerY}" x2="${plotLeft + plotSize}" y2="${centerY}" stroke="${COLORS.line}" stroke-width="1.2" marker-end="url(#axis-arrow)"/>`,
      `<line x1="${centerX}" y1="${plotTop + plotSize}" x2="${centerX}" y2="${plotTop}" stroke="${COLORS.line}" stroke-width="1.2" marker-end="url(#axis-arrow)"/>`,
    ];

    for (let tick = -5; tick <= 5; tick += 1) {
      if (tick === 0) {
        continue;
      }
      const x = xFor(tick);
      const y = yFor(tick);
      parts.push(
        `<line x1="${x}" y1="${centerY - 4}" x2="${x}" y2="${centerY + 4}" stroke="${COLORS.muted}" stroke-width="1"/>`,
        `<line x1="${centerX - 4}" y1="${y}" x2="${centerX + 4}" y2="${y}" stroke="${COLORS.muted}" stroke-width="1"/>`,
      );
      if (tick % 5 === 0) {
        parts.push(
          svgText(x, centerY + 22, tick.toFixed(0), {
            fontSize: 11,
            anchor: "middle",
            fill: COLORS.muted,
          }),
          svgText(centerX + 18, y + 4, tick.toFixed(0), {
            fontSize: 11,
            fill: COLORS.muted,
          }),
        );
      }
    }

    parts.push(
      svgText(plotLeft + plotSize + 8, centerY - 10, "Re", {
        fontSize: 13,
        anchor: "start",
        weight: 700,
        fill: COLORS.body,
      }),
      svgText(centerX - 12, plotTop + 18, "Im", {
        fontSize: 13,
        anchor: "end",
        weight: 700,
        fill: COLORS.body,
      }),
      svgText(centerX + 12, centerY + 20, "0", {
        fontSize: 11,
        fill: COLORS.muted,
      }),
    );

    if (result.magnitude > 0) {
      if (Math.abs(result.real) > 1e-9) {
        parts.push(
          `<line x1="${zX.toFixed(2)}" y1="${zY.toFixed(2)}" x2="${zX.toFixed(2)}" y2="${centerY}" stroke="${COLORS.muted}" stroke-width="1" stroke-dasharray="3 4"/>`,
          svgText(zX, centerY - 8, "a", {
            fontSize: 12,
            anchor: "middle",
            fill: COLORS.body,
          }),
        );
      }
      if (Math.abs(result.imag) > 1e-9) {
        parts.push(
          `<line x1="${zX.toFixed(2)}" y1="${zY.toFixed(2)}" x2="${centerX}" y2="${zY.toFixed(2)}" stroke="${COLORS.muted}" stroke-width="1" stroke-dasharray="3 4"/>`,
          svgText(centerX - 12, zY + 5, "b", {
            fontSize: 12,
            anchor: "end",
            fill: COLORS.body,
          }),
        );
      }
    }

    if (phaseArcPoints.length > 0) {
      parts.push(
        `<path d="${phaseArcPoints.join(" ")}" fill="none" stroke="${COLORS.amber}" stroke-width="1.5"/>`,
      );
      if (Math.abs(angle) > 0.01) {
        parts.push(
          svgText(
            centerX + 76 * Math.cos(angle / 2),
            centerY - 76 * Math.sin(angle / 2),
            "φ",
            {
              fontSize: 13,
              anchor: "middle",
              weight: 700,
              fill: COLORS.amber,
            },
          ),
        );
      }
    }

    if (result.magnitude > 0) {
      const rightAngleRadius = 22;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      const vx = -Math.sin(angle);
      const vy = Math.cos(angle);
      const p1x = centerX + rightAngleRadius * ux;
      const p1y = centerY - rightAngleRadius * uy;
      const p2x = centerX + rightAngleRadius * (ux + vx);
      const p2y = centerY - rightAngleRadius * (uy + vy);
      const p3x = centerX + rightAngleRadius * vx;
      const p3y = centerY - rightAngleRadius * vy;
      parts.push(
        `<path class="right-angle-mark" d="M ${p1x.toFixed(2)} ${p1y.toFixed(2)} L ${p2x.toFixed(2)} ${p2y.toFixed(2)} L ${p3x.toFixed(2)} ${p3y.toFixed(2)}" fill="none" stroke="${COLORS.body}" stroke-width="1.4"/>`,
      );
    }

    if (result.magnitude > 0) {
      const midpointX = (centerX + zX) / 2;
      const midpointY = (centerY + zY) / 2;
      const magnitudeLabelX = midpointX - 14 * Math.sin(angle);
      const magnitudeLabelY = midpointY - 14 * Math.cos(angle);
      const jzX = xFor(result.jz.real);
      const jzY = yFor(result.jz.imag);
      const zbarX = xFor(result.conjugate.real);
      const zbarY = yFor(result.conjugate.imag);

      parts.push(
        `<line x1="${centerX}" y1="${centerY}" x2="${zX.toFixed(2)}" y2="${zY.toFixed(2)}" stroke="${COLORS.teal}" stroke-width="3"/>`,
        `<circle cx="${zX.toFixed(2)}" cy="${zY.toFixed(2)}" r="5" fill="${COLORS.teal}"/>`,
        svgText(zX + 9, zY - 9, "z", {
          fontSize: 16,
          weight: 700,
          fill: COLORS.tealDark,
        }),
        svgText(magnitudeLabelX, magnitudeLabelY, "|z|", {
          fontSize: 12,
          anchor: "middle",
          weight: 700,
          fill: COLORS.tealDark,
        }),
        `<line x1="${centerX}" y1="${centerY}" x2="${jzX.toFixed(2)}" y2="${jzY.toFixed(2)}" stroke="${COLORS.amber}" stroke-width="2.2" stroke-dasharray="7 5"/>`,
        `<circle cx="${jzX.toFixed(2)}" cy="${jzY.toFixed(2)}" r="4" fill="${COLORS.amber}"/>`,
        svgText(jzX + 9, jzY - 9, "jz", {
          fontSize: 15,
          weight: 700,
          fill: COLORS.amber,
        }),
      );

      if (Math.abs(result.imag) > 1e-9) {
        parts.push(
          `<line x1="${centerX}" y1="${centerY}" x2="${zbarX.toFixed(2)}" y2="${zbarY.toFixed(2)}" stroke="${COLORS.coral}" stroke-width="1.8" stroke-dasharray="3 5"/>`,
          `<circle cx="${zbarX.toFixed(2)}" cy="${zbarY.toFixed(2)}" r="4" fill="${COLORS.coral}"/>`,
          svgText(zbarX + 9, zbarY - 9, "z̄", {
            fontSize: 15,
            weight: 700,
            fill: COLORS.coral,
          }),
        );
      }
    } else {
      parts.push(
        svgText(centerX, centerY - 20, "z = 0 (origin)", {
          fontSize: 15,
          anchor: "middle",
          fill: COLORS.muted,
        }),
      );
    }

    parts.push(
      svgText(660, 95, "Formula map", {
        fontSize: 13,
        weight: 700,
        fill: COLORS.tealDark,
      }),
      svgText(660, 130, "z = a + jb", {
        fontSize: 11.5,
        fill: COLORS.tealDark,
      }),
      svgText(660, 164, "|z| = √(a² + b²)", {
        fontSize: 11.5,
        fill: COLORS.body,
      }),
      svgText(660, 198, "φ = arg z", {
        fontSize: 11.5,
        fill: COLORS.body,
      }),
      svgText(660, 232, "z = |z|(cos φ + j sin φ)", {
        fontSize: 11.5,
        fill: COLORS.tealDark,
      }),
      svgText(660, 266, "jz = −b + ja", {
        fontSize: 11.5,
        fill: COLORS.amber,
      }),
      svgText(660, 300, "z̄ = a − jb", {
        fontSize: 11.5,
        fill: COLORS.coral,
      }),
      svgText(660, 334, "z z̄ = |z|²", {
        fontSize: 11.5,
        fill: COLORS.body,
      }),
      svgText(24, 540, `|z| = ${result.magnitude.toFixed(3)}`, {
        fontSize: 15,
        fill: COLORS.tealDark,
      }),
      svgText(24, 564, `phase = ${result.phaseText}`, {
        fontSize: 15,
        fill: COLORS.body,
      }),
      svgText(24, 588, `quadrant = ${result.quadrant}`, {
        fontSize: 15,
        fill: COLORS.body,
      }),
    );

    diagram.innerHTML = parts.join("");
  }

  function update() {
    const settings = model.normalizeSettings(readSettings());
    const result = model.analyze(settings);
    const enriched = {
      ...result,
      angleRad: result.phaseDeg === null ? 0 : (result.phaseDeg * Math.PI) / 180,
    };
    writeSettings(result.settings);
    writeReadouts(result);
    renderDiagram(enriched);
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

  [controls.real, controls.imag].forEach(function (input) {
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

  ui.bindPin(document.getElementById("pin-image"), { announcer: liveSummary });

  writeSettings(model.DEFAULTS);
  update();
})();
