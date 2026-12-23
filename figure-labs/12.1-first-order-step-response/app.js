(function () {
  "use strict";

  const model = window.Figure121Model;
  const ui = window.FigureLabUI;
  const diagram = document.getElementById("diagram");
  const liveSummary = document.getElementById("live-summary");
  const viewInputs = Array.from(document.querySelectorAll('input[name="view"]'));
  const presetButtons = Array.from(document.querySelectorAll("[data-preset]"));
  const absolutePresetButtons = presetButtons.filter(function (button) {
    const preset = model.PRESETS[button.getAttribute("data-preset")];
    return preset && preset.settings.view === "absolute";
  });
  const rangeInputs = Array.from(document.querySelectorAll('input[type="range"]'));
  const flagInputs = Array.from(
    document.querySelectorAll(
      "#show-tangent, #show-final, #show-landmarks, #show-marker",
    ),
  );

  const controls = {
    K: document.getElementById("K"),
    u: document.getElementById("u"),
    tau: document.getElementById("tau"),
    markerTau: document.getElementById("marker-tau"),
    KValue: document.getElementById("K-value"),
    uValue: document.getElementById("u-value"),
    tauValue: document.getElementById("tau-value"),
    markerTauValue: document.getElementById("marker-tau-value"),
    finalChange: document.getElementById("final-change"),
    markerTime: document.getElementById("marker-time"),
    markerOutput: document.getElementById("marker-output"),
    markerFraction: document.getElementById("marker-fraction"),
    time95: document.getElementById("time-95"),
    pole: document.getElementById("pole"),
    caption: document.getElementById("diagram-caption"),
    readoutNote: document.getElementById("readout-note"),
    gainStepRow: document.getElementById("gain-step-row"),
    tauField: document.getElementById("tau-field"),
    markerField: document.getElementById("marker-field"),
  };

  const absoluteOnlyRows = [
    "row-final-change",
    "row-marker-time",
    "row-marker-output",
    "row-time-95",
    "row-pole",
  ].map(function (id) {
    return document.getElementById(id);
  });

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

  function formatPercent(value, digits) {
    return `${formatNumber(value * 100, digits)}%`;
  }

  function checkedInput(inputs, fallback) {
    const selected = inputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : fallback;
  }

  function readSettings() {
    return {
      K: parseFloat(controls.K.value),
      u: parseFloat(controls.u.value),
      tau: parseFloat(controls.tau.value),
      markerTau: parseFloat(controls.markerTau.value),
      view: checkedInput(viewInputs, model.DEFAULTS.view),
      showTangent: document.getElementById("show-tangent").checked,
      showFinal: document.getElementById("show-final").checked,
      showLandmarks: document.getElementById("show-landmarks").checked,
      showMarker: document.getElementById("show-marker").checked,
    };
  }

  function writeSettings(settings) {
    controls.K.value = settings.K;
    controls.u.value = settings.u;
    controls.tau.value = settings.tau;
    controls.markerTau.value = settings.markerTau;

    viewInputs.forEach(function (input) {
      input.checked = input.value === settings.view;
    });
    document.getElementById("show-tangent").checked = settings.showTangent;
    document.getElementById("show-final").checked = settings.showFinal;
    document.getElementById("show-landmarks").checked = settings.showLandmarks;
    document.getElementById("show-marker").checked = settings.showMarker;
  }

  function writeReadouts(result) {
    const settings = result.settings;
    const marker = result.marker;

    controls.KValue.textContent = formatNumber(settings.K, 1);
    controls.uValue.textContent = formatNumber(settings.u, 1);
    controls.tauValue.textContent = formatNumber(settings.tau, 1);
    controls.markerTauValue.textContent = formatNumber(settings.markerTau, 1);

    controls.finalChange.textContent = formatNumber(result.finalChange, 2);
    controls.markerTime.textContent =
      `${formatNumber(marker.time, 2)} s (` +
      `${formatNumber(marker.tauMultiple, 1)}τ)`;
    controls.markerOutput.textContent = formatNumber(marker.value, 3);
    controls.markerFraction.textContent = formatPercent(marker.fraction, 1);
    controls.time95.textContent =
      `${formatNumber(result.time95, 2)} s (` +
      `${formatNumber(result.landmarks.ninetyFive.tauMultiple, 3)}τ)`;
    controls.pole.textContent = `${formatNumber(-1 / settings.tau, 3)} s⁻¹`;
  }

  function setShown(element, shown) {
    element.hidden = !shown;
    element.style.display = shown ? "" : "none";
  }

  function writeView(settings) {
    const normalised = settings.view === "normalised";

    setShown(controls.gainStepRow, !normalised);
    setShown(controls.tauField, !normalised);
    absoluteOnlyRows.forEach(function (row) {
      setShown(row, !normalised);
    });

    controls.markerField.style.gridColumn = normalised ? "1 / -1" : "";
    absolutePresetButtons.forEach(function (button) {
      setShown(button, !normalised);
    });
    controls.readoutNote.textContent = normalised
      ? "Normalised view: only the fraction at the marker is shown. K, u and τ are hidden because the shape is independent of them."
      : "Values refer to the change from the pre-step steady state, not to an absolute level. The final change is K·u.";
  }

  function renderChart(result) {
    const settings = result.settings;
    const isNormalised = settings.view === "normalised";
    const width = 920;
    const height = 560;
    const left = 86;
    const right = 40;
    const top = 94;
    const bottom = 472;
    const plotWidth = width - left - right;
    const plotHeight = bottom - top;
    const tau = settings.tau;
    const finalChange = result.finalChange;
    const yMax = result.yMax;

    function xForTime(seconds) {
      return left + (seconds / result.xMax) * plotWidth;
    }

    function xForTauMultiple(multiple) {
      return isNormalised
        ? left + (multiple / 5) * plotWidth
        : xForTime(multiple * tau);
    }

    function xForPoint(point) {
      return isNormalised
        ? xForTauMultiple(point.tauMultiple)
        : xForTime(point.t);
    }

    function yForValue(value) {
      return top + plotHeight - (value / yMax) * plotHeight;
    }

    function pointValue(point) {
      return isNormalised ? point.fraction : point.value;
    }

    const xTickLabels = [];
    const yTickLabels = [];
    for (let tick = 0; tick <= 5; tick += 1) {
      const seconds = isNormalised
        ? null
        : (tick * result.xMax) / 5;
      const x = isNormalised
        ? xForTauMultiple(tick)
        : xForTime(seconds);
      xTickLabels.push(
        `<line x1="${x.toFixed(2)}" y1="${top}" x2="${x.toFixed(2)}" y2="${bottom}" stroke="#e5ddcd" stroke-width="1"/>` +
          `<text x="${x.toFixed(2)}" y="${(bottom + 24).toFixed(2)}" text-anchor="middle" font-size="14" fill="#596371">` +
          `${isNormalised ? String(tick) : formatNumber(seconds, 1)}` +
          "</text>",
      );
    }
    for (let tick = 0; tick <= 4; tick += 1) {
      const fraction = tick / 4;
      const y = yForValue(fraction * yMax);
      yTickLabels.push(
        `<line x1="${left}" y1="${y.toFixed(2)}" x2="${width - right}" y2="${y.toFixed(2)}" stroke="#e5ddcd" stroke-width="1"/>` +
          `<text x="${left - 12}" y="${(y + 5).toFixed(2)}" text-anchor="end" font-size="14" fill="#596371">` +
          `${isNormalised ? `${Math.round(fraction * 100)}%` : formatNumber(fraction * yMax, 2)}` +
          "</text>",
      );
    }

    const curve = result.curve
      .map(function (point) {
        return `${xForPoint(point).toFixed(2)},${yForValue(pointValue(point)).toFixed(2)}`;
      })
      .join(" L ");

    const finalY = yForValue(isNormalised ? 1 : finalChange);
    const finalLine = settings.showFinal
      ? `<line x1="${left}" y1="${finalY.toFixed(2)}" x2="${width - right}" y2="${finalY.toFixed(2)}" stroke="#8b7b5c" stroke-width="1.4" stroke-dasharray="6 5"/>` +
        `<text x="${width - right - 4}" y="${(finalY - 8).toFixed(2)}" text-anchor="end" font-size="13" fill="#7a6c56">` +
        `${isNormalised ? "100% of final change" : `final change ${formatNumber(finalChange, 2)}`}` +
        "</text>"
      : "";

    const tangentX = isNormalised ? xForTauMultiple(1) : xForTime(tau);
    const tangentY = yForValue(isNormalised ? 1 : finalChange);
    const tangent = settings.showTangent
      ? `<line x1="${left}" y1="${bottom}" x2="${tangentX.toFixed(2)}" y2="${tangentY.toFixed(2)}" stroke="#b06b12" stroke-width="1.6" stroke-dasharray="7 5"/>` +
        `<text x="${(left + 20).toFixed(2)}" y="${(bottom - 12).toFixed(2)}" font-size="13" fill="#8a5410">initial tangent</text>`
      : "";

    const tauLandmark = result.landmarks.tau;
    const threeTauLandmark = result.landmarks.threeTau;
    const landmarkTauY = yForValue(
      isNormalised ? tauLandmark.fraction : tauLandmark.value,
    );
    const landmarkThreeTauY = yForValue(
      isNormalised ? threeTauLandmark.fraction : threeTauLandmark.value,
    );
    const landmarks = settings.showLandmarks
      ? `<circle cx="${xForTauMultiple(1).toFixed(2)}" cy="${landmarkTauY.toFixed(2)}" r="5" fill="#fffdf8" stroke="#0d7067" stroke-width="2"/>` +
        `<text x="${(xForTauMultiple(1) + 9).toFixed(2)}" y="${(landmarkTauY + 22).toFixed(2)}" font-size="13" fill="#0b6258">63.2% at τ</text>` +
        `<circle cx="${xForTauMultiple(3).toFixed(2)}" cy="${landmarkThreeTauY.toFixed(2)}" r="5" fill="#fffdf8" stroke="#0d7067" stroke-width="2"/>` +
        `<text x="${(xForTauMultiple(3) + 9).toFixed(2)}" y="${(landmarkThreeTauY - 10).toFixed(2)}" font-size="13" fill="#0b6258">95.0% at 3τ</text>`
      : "";

    const markerX = isNormalised
      ? xForTauMultiple(result.marker.tauMultiple)
      : xForTime(result.marker.time);
    const markerY = yForValue(
      isNormalised ? result.marker.fraction : result.marker.value,
    );
    const marker = settings.showMarker
      ? `<line x1="${markerX.toFixed(2)}" y1="${top}" x2="${markerX.toFixed(2)}" y2="${bottom}" stroke="#6b7280" stroke-width="1.2" stroke-dasharray="3 4"/>` +
        `<circle cx="${markerX.toFixed(2)}" cy="${markerY.toFixed(2)}" r="6" fill="#0d4d45"/>` +
        `<text x="${Math.min(markerX + 9, width - right - 4).toFixed(2)}" y="${(top + 20).toFixed(2)}" font-size="13" fill="#39424d">` +
        `${isNormalised ? `t = ${formatNumber(result.marker.tauMultiple, 1)}τ` : `t = ${formatNumber(result.marker.time, 2)} s`}` +
        "</text>"
      : "";

    const xTitle = isNormalised
      ? "Time in multiples of τ"
      : "Time t (s)";
    const yTitle = isNormalised
      ? "Fraction of final change"
      : "Output change y";
    const title = isNormalised
      ? "Normalised first-order step response"
      : "First-order step response — absolute output";
    const subtitle = isNormalised
      ? "Normalised shape: y/(K u) against t/τ."
      : `K = ${formatNumber(settings.K, 1)} · u = ${formatNumber(settings.u, 1)} · τ = ${formatNumber(tau, 1)} s · Ku = ${formatNumber(finalChange, 2)} · fixed axes 0–${formatNumber(result.xMax, 0)} s × 0–${formatNumber(result.yMax, 1)}`;

    diagram.innerHTML =
      `<title id="diagram-title">${escapeXml(title)}</title>` +
      `<desc id="diagram-desc">The response starts at zero and approaches the final change. ` +
      `At t = τ it has covered 63.2%; at 3τ it has covered 95.0%. The initial tangent meets the final-change line at t = τ.</desc>` +
      `<rect x="0" y="0" width="${width}" height="${height}" fill="#fffdf8"/>` +
      `<g font-family="Segoe UI, Arial, sans-serif">` +
      `<text x="40" y="36" font-size="22" font-weight="700" fill="#0d4d45">${escapeXml(title)}</text>` +
      `<text x="40" y="61" font-size="15" fill="#596371">${escapeXml(subtitle)}</text>` +
      `<rect x="${left}" y="${top}" width="${plotWidth}" height="${plotHeight}" fill="#fffdf8" stroke="#d8cfbd" stroke-width="1"/>` +
      xTickLabels.join("") +
      yTickLabels.join("") +
      `<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#847b6b" stroke-width="1.5"/>` +
      `<line x1="${left}" y1="${bottom}" x2="${width - right}" y2="${bottom}" stroke="#847b6b" stroke-width="1.5"/>` +
      finalLine +
      tangent +
      `<path d="M ${curve}" fill="none" stroke="#0d7067" stroke-width="3"/>` +
      landmarks +
      marker +
      `<text x="${left + plotWidth / 2}" y="${bottom + 52}" text-anchor="middle" font-size="15" fill="#39424d">${escapeXml(xTitle)}</text>` +
      `<text x="25" y="${top + plotHeight / 2}" text-anchor="middle" font-size="15" fill="#39424d" transform="rotate(-90 25 ${top + plotHeight / 2})">${escapeXml(yTitle)}</text>` +
      `<text x="${left}" y="${height - 22}" font-size="13" fill="#596371">Solid: response · dashed: initial tangent and final change · circles: landmarks</text>` +
      "</g>";
  }

  function writeCaption(result) {
    if (result.settings.view === "normalised") {
      controls.caption.textContent =
        "Normalised view. K, u and τ are hidden because they do not change the shape; switch to Absolute to vary them.";
    } else {
      controls.caption.textContent =
        "Absolute view on fixed axes. K and u change the height; τ changes the timing. The axes do not rescale.";
    }
  }

  function renderNow() {
    const settings = readSettings();
    const result = model.analyze(settings);

    writeView(result.settings);
    writeReadouts(result);
    renderChart(result);
    writeCaption(result);
    ui.announce(
      liveSummary,
      result.message,
    );
  }

  const scheduleRender = ui.scheduleFrame(renderNow);

  function applyPreset(key) {
    const preset = model.PRESETS[key];
    if (!preset) {
      return;
    }
    writeSettings(preset.settings);
    renderNow();
  }

  viewInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });
  rangeInputs.forEach(function (input) {
    input.addEventListener("input", scheduleRender);
  });
  flagInputs.forEach(function (input) {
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

  ui.bindPin(document.getElementById("pin-image"), {
    announcer: liveSummary,
  });

  renderNow();
})();
