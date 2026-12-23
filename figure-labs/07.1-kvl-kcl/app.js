(function () {
  "use strict";

  const model = window.Figure71KvlKclModel;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));

  const controls = {
    source: document.getElementById("source"),
    r1: document.getElementById("r1"),
    r2: document.getElementById("r2"),
    r3: document.getElementById("r3"),
    sourceValue: document.getElementById("source-value"),
    r1Value: document.getElementById("r1-value"),
    r2Value: document.getElementById("r2-value"),
    r3Value: document.getElementById("r3-value"),
    node: document.getElementById("node-value"),
    i1: document.getElementById("i1-value"),
    i2: document.getElementById("i2-value"),
    i3: document.getElementById("i3-value"),
    kcl: document.getElementById("kcl-value"),
    kvl1: document.getElementById("kvl1-value"),
    kvl2: document.getElementById("kvl2-value"),
    outer: document.getElementById("outer-value"),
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
    const shift = size * 0.32;
    const content = (typeof parts === "string" ? [parts] : parts)
      .map(function (part) {
        if (typeof part === "string") {
          return escapeXml(part);
        }
        return (
          `${escapeXml(part.base)}` +
          `<tspan font-size="${subSize}" dy="${shift}">${escapeXml(part.sub)}</tspan>` +
          `<tspan dy="${-shift}"></tspan>`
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
      sourceVoltageV: parseFloat(controls.source.value),
      seriesResistanceOhm: parseFloat(controls.r1.value),
      branch2ResistanceOhm: parseFloat(controls.r2.value),
      branch3ResistanceOhm: parseFloat(controls.r3.value),
    };
  }

  function writeSettings(settings) {
    controls.source.value = settings.sourceVoltageV;
    controls.r1.value = settings.seriesResistanceOhm;
    controls.r2.value = settings.branch2ResistanceOhm;
    controls.r3.value = settings.branch3ResistanceOhm;
  }

  function writeReadouts(result) {
    controls.sourceValue.textContent = `${formatNumber(result.sourceVoltageV, 0)} V`;
    controls.r1Value.textContent = `${formatNumber(result.seriesResistanceOhm, 0)} Ω`;
    controls.r2Value.textContent = `${formatNumber(result.branch2ResistanceOhm, 0)} Ω`;
    controls.r3Value.textContent = `${formatNumber(result.branch3ResistanceOhm, 0)} Ω`;
    controls.node.textContent = `${formatNumber(result.nodeVoltageV, 3)} V`;
    controls.i1.textContent = `${formatNumber(result.branchCurrentsA.i1, 3)} A`;
    controls.i2.textContent = `${formatNumber(result.branchCurrentsA.i2, 3)} A`;
    controls.i3.textContent = `${formatNumber(result.branchCurrentsA.i3, 3)} A`;
    controls.kcl.textContent = `${formatNumber(result.kclResidual, 6)} A`;
    controls.kvl1.textContent = `${formatNumber(result.kvl1Residual, 6)} V`;
    controls.kvl2.textContent = `${formatNumber(result.kvl2Residual, 6)} V`;
    controls.outer.textContent = `${formatNumber(result.kvlOuterResidual, 6)} V`;
    controls.caption.textContent =
      `DC resistive network with Vs = ${result.sourceVoltageV.toFixed(0)} V, ` +
      `R1 = ${result.seriesResistanceOhm.toFixed(0)} Ω, R2 = ${result.branch2ResistanceOhm.toFixed(0)} Ω, ` +
      `R3 = ${result.branch3ResistanceOhm.toFixed(0)} Ω. ` +
      `The node is at ${result.nodeVoltageV.toFixed(3)} V; i1 = ${result.branchCurrentsA.i1.toFixed(3)} A, ` +
      `i2 = ${result.branchCurrentsA.i2.toFixed(3)} A, i3 = ${result.branchCurrentsA.i3.toFixed(3)} A. ` +
      `The KCL residual is ${result.kclResidual.toFixed(6)} A. ` +
      "The right panel shows the loop and node balances.";
  }

  function renderDiagram(result) {
    const width = 900;
    const height = 600;
    const parts = [
      `<title id="diagram-title">KVL and KCL in a two-branch resistive network</title>`,
      `<desc id="diagram-desc">${escapeXml(
        `DC source ${result.sourceVoltageV.toFixed(0)} volts with series resistor R1 = ${result.seriesResistanceOhm.toFixed(0)} ohms, ` +
          `and parallel branches R2 = ${result.branch2ResistanceOhm.toFixed(0)} ohms and R3 = ${result.branch3ResistanceOhm.toFixed(0)} ohms. ` +
          `The node voltage is ${result.nodeVoltageV.toFixed(3)} volts. The source current is ${result.branchCurrentsA.i1.toFixed(3)} amperes; ` +
          `the branch currents are ${result.branchCurrentsA.i2.toFixed(3)} and ${result.branchCurrentsA.i3.toFixed(3)} amperes. ` +
          "The KCL residual and two loop KVL residuals are zero within rounding.",
      )}</desc>`,
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${COLORS.paper}"/>`,
      svgText(24, 34, "KVL and KCL", { fontSize: 24, weight: 700, fill: COLORS.tealDark }),
      svgText(24, 58, "The shared node and the two closed loops give three independent checks.", { fontSize: 14, fill: COLORS.muted }),
      svgText(40, 96, "The network", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
      svgText(470, 96, "The balances", { fontSize: 16, weight: 700, fill: COLORS.tealDark }),
    ];

    // Circuit: source, series resistor, two parallel branches.
    const top = 180;
    const bottom = 440;
    const sourceX = 80;
    const nodeX = 300;
    const branch3X = 390;
    parts.push(
      `<line x1="${sourceX}" y1="${top}" x2="115" y2="${top}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<rect x="115" y="${top - 18}" width="80" height="36" fill="${COLORS.paper}" stroke="${COLORS.teal}" stroke-width="2"/>`,
      svgMathText(155, top - 28, [{ base: "R", sub: "1" }], { fontSize: 15, weight: 700, anchor: "middle", fill: COLORS.tealDark }),
      `<line x1="195" y1="${top}" x2="${nodeX}" y2="${top}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${nodeX}" y1="${top}" x2="${branch3X}" y2="${top}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<circle cx="${nodeX}" cy="${top}" r="5" fill="${COLORS.amber}"/>`,
      svgText(nodeX + 10, top - 10, "A", { fontSize: 17, weight: 700, fill: COLORS.amber }),
      `<line x1="${nodeX}" y1="${top}" x2="${nodeX}" y2="250" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<rect x="${nodeX - 25}" y="250" width="50" height="80" fill="${COLORS.paper}" stroke="${COLORS.teal}" stroke-width="2"/>`,
      svgMathText(nodeX - 34, 292, [{ base: "R", sub: "2" }], { fontSize: 15, weight: 700, anchor: "end", fill: COLORS.tealDark }),
      `<line x1="${nodeX}" y1="330" x2="${nodeX}" y2="${bottom}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${branch3X}" y1="${top}" x2="${branch3X}" y2="250" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<rect x="${branch3X - 25}" y="250" width="50" height="80" fill="${COLORS.paper}" stroke="${COLORS.teal}" stroke-width="2"/>`,
      svgMathText(branch3X + 34, 292, [{ base: "R", sub: "3" }], { fontSize: 15, weight: 700, fill: COLORS.tealDark }),
      `<line x1="${branch3X}" y1="330" x2="${branch3X}" y2="${bottom}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${sourceX}" y1="${bottom}" x2="${branch3X}" y2="${bottom}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${sourceX}" y1="${top}" x2="${sourceX}" y2="317" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      `<line x1="${sourceX - 18}" y1="317" x2="${sourceX + 18}" y2="317" stroke="${COLORS.coral}" stroke-width="2.6"/>`,
      `<line x1="${sourceX - 11}" y1="330" x2="${sourceX + 11}" y2="330" stroke="${COLORS.coral}" stroke-width="2.6"/>`,
      `<line x1="${sourceX}" y1="330" x2="${sourceX}" y2="${bottom}" stroke="${COLORS.line}" stroke-width="1.8"/>`,
      svgMathText(sourceX - 32, 308, [{ base: "V", sub: "s" }], { fontSize: 15, weight: 700, anchor: "end", fill: COLORS.coral }),
      svgText(sourceX - 36, 300, "+", { fontSize: 18, weight: 700, anchor: "end", fill: COLORS.coral }),
      svgText(sourceX - 36, 342, "−", { fontSize: 18, weight: 700, anchor: "end", fill: COLORS.coral }),
      `<path d="M 220 158 L 240 180 L 220 202" fill="none" stroke="${COLORS.amber}" stroke-width="1.8"/>`,
      svgText(242, 151, "i1", { fontSize: 15, weight: 700, fill: COLORS.amber }),
      `<path d="M 332 215 L 332 235" fill="none" stroke="${COLORS.amber}" stroke-width="1.8" marker-end="url(#arrow-amber)"/>`,
      svgText(344, 225, "i2", { fontSize: 15, weight: 700, fill: COLORS.amber }),
      `<path d="M 422 215 L 422 235" fill="none" stroke="${COLORS.amber}" stroke-width="1.8" marker-end="url(#arrow-amber)"/>`,
      svgText(434, 225, "i3", { fontSize: 15, weight: 700, fill: COLORS.amber }),
      svgMathText(155, 505, [{ base: "V", sub: "s" }, ` = ${result.sourceVoltageV.toFixed(0)} V`], { fontSize: 14, fill: COLORS.body }),
      svgMathText(155, 530, [
        { base: "R", sub: "1" },
        ` = ${result.seriesResistanceOhm.toFixed(0)} Ω, `,
        { base: "R", sub: "2" },
        ` = ${result.branch2ResistanceOhm.toFixed(0)} Ω, `,
        { base: "R", sub: "3" },
        ` = ${result.branch3ResistanceOhm.toFixed(0)} Ω`,
      ], { fontSize: 14, fill: COLORS.body }),
    );

    // Balance panel.
    const balanceX = 470;
    const cards = [
      {
        title: "KCL at node A",
        equation: "i1 = i2 + i3",
        left: { value: result.branchCurrentsA.i1, color: COLORS.amber },
        right: [
          { value: result.branchCurrentsA.i2, color: "#b97820" },
          { value: result.branchCurrentsA.i3, color: "#d9a04a" },
        ],
        unit: "A",
        color: COLORS.amber,
        background: COLORS.amberSoft,
      },
      {
        title: "KVL loop 1",
        equation: [
          { base: "V", sub: "s" },
          " = ",
          { base: "V", sub: "R1" },
          " + ",
          { base: "V", sub: "R2" },
        ],
        left: { value: result.sourceVoltageV, color: COLORS.teal },
        right: [
          { value: result.resistorVoltagesV.vR1, color: "#1d8f86" },
          { value: result.resistorVoltagesV.vR2, color: "#7aa7a1" },
        ],
        unit: "V",
        color: COLORS.teal,
        background: COLORS.tealSoft,
      },
      {
        title: "KVL loop 2",
        equation: [
          { base: "V", sub: "s" },
          " = ",
          { base: "V", sub: "R1" },
          " + ",
          { base: "V", sub: "R3" },
        ],
        left: { value: result.sourceVoltageV, color: COLORS.teal },
        right: [
          { value: result.resistorVoltagesV.vR1, color: "#1d8f86" },
          { value: result.resistorVoltagesV.vR3, color: "#7aa7a1" },
        ],
        unit: "V",
        color: COLORS.teal,
        background: COLORS.tealSoft,
      },
      {
        title: "Outer loop",
        equation: [
          { base: "V", sub: "R2" },
          " = ",
          { base: "V", sub: "R3" },
        ],
        left: { value: result.resistorVoltagesV.vR2, color: COLORS.coral },
        right: [{ value: result.resistorVoltagesV.vR3, color: "#d88b78" }],
        unit: "V",
        color: COLORS.coral,
        background: "#fbebe6",
      },
    ];

    cards.forEach(function (card, index) {
      const y = 104 + index * 112;
      const barX = balanceX + 16;
      const barWidth = 342;
      const barY = y + 78;
      const rightTotal = card.right.reduce(function (sum, item) {
        return sum + item.value;
      }, 0);
      const rightText = card.right
        .map(function (item) {
          return `${formatNumber(item.value, 3)} ${card.unit}`;
        })
        .join(" + ");
      let segmentX = barX;

      parts.push(
        rectBox(balanceX, y, 390, 104, { fill: card.background, stroke: card.color, strokeWidth: 1.2, rx: 10 }),
        svgText(balanceX + 16, y + 22, card.title, { fontSize: 15, weight: 700, fill: card.color }),
        svgMathText(balanceX + 16, y + 44, card.equation, { fontSize: 14, fill: COLORS.body }),
        svgText(balanceX + 16, y + 64, `${formatNumber(card.left.value, 3)} ${card.unit} = ${rightText}`, { fontSize: 13, weight: 700, fill: COLORS.body }),
        `<rect x="${barX}" y="${barY}" width="${barWidth}" height="6" rx="3" fill="${card.left.color}"/>`,
      );

      card.right.forEach(function (item) {
        const width = rightTotal === 0 ? 0 : (item.value / rightTotal) * barWidth;
        parts.push(
          `<rect x="${segmentX.toFixed(2)}" y="${barY + 12}" width="${width.toFixed(2)}" height="6" rx="3" fill="${item.color}"/>`,
        );
        segmentX += width;
      });
    });

    parts.push(
      svgText(40, 574, "KVL and KCL are identities of the network equations. The residuals remain zero as the resistors and source change.", {
        fontSize: 12,
        fill: COLORS.muted,
      }),
    );

    const defs = `<defs><marker id="arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${COLORS.amber}"/></marker></defs>`;
    parts.splice(3, 0, defs);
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

  [controls.source, controls.r1, controls.r2, controls.r3].forEach(function (input) {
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
