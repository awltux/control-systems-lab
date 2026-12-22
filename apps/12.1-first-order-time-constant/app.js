(function () {
  "use strict";

  const model = window.FirstOrderModel;
  const variants = window.FirstOrderVariants || [];
  const DEFAULTS = Object.freeze({ K: 2.0, tau: 4.0, u: 1.5, t: 4.0 });

  if (!model) {
    throw new Error("The first-order model could not be loaded.");
  }

  const els = {
    modeExplore: document.getElementById("mode-explore"),
    modePractice: document.getElementById("mode-practice"),
    panelExplore: document.getElementById("panel-explore"),
    panelPractice: document.getElementById("panel-practice"),

    K: document.getElementById("K"),
    tau: document.getElementById("tau"),
    u: document.getElementById("u"),
    t: document.getElementById("t"),
    KValue: document.getElementById("K-value"),
    tauValue: document.getElementById("tau-value"),
    uValue: document.getElementById("u-value"),
    tValue: document.getElementById("t-value"),
    resetExplore: document.getElementById("reset-explore"),

    explorePlot: document.getElementById("explore-plot"),
    plotCaption: document.getElementById("plot-caption"),
    explorePlotSummary: document.getElementById("explore-plot-summary"),
    finalValue: document.getElementById("final-value"),
    atTau: document.getElementById("at-tau"),
    atT: document.getElementById("at-t"),
    atTNote: document.getElementById("at-t-note"),
    time95: document.getElementById("time-95"),

    variant: document.getElementById("variant"),
    variantContext: document.getElementById("variant-context"),
    practiceK: document.getElementById("practice-K"),
    practiceTau: document.getElementById("practice-tau"),
    practiceU: document.getElementById("practice-u"),
    practiceTime: document.getElementById("practice-time"),
    practiceQuestion: document.getElementById("practice-question"),
    prediction: document.getElementById("prediction"),
    checkAnswer: document.getElementById("check-answer"),
    showHint: document.getElementById("show-hint"),
    practiceFeedback: document.getElementById("practice-feedback"),
    practiceHint: document.getElementById("practice-hint"),
    practicePlotPlaceholder: document.getElementById("practice-plot-placeholder"),
    practicePlotWrap: document.getElementById("practice-plot-wrap"),
    practicePlot: document.getElementById("practice-plot"),
    practicePlotSummary: document.getElementById("practice-plot-summary"),

    downloadSession: document.getElementById("download-session"),
    copySession: document.getElementById("copy-session"),
    sessionDetails: document.getElementById("session-details"),
    sessionJson: document.getElementById("session-json"),
    sessionStatus: document.getElementById("session-status"),
  };

  const state = {
    mode: "explore",
    practiceIndex: 0,
    practiceSubmitted: false,
    practiceAnswer: null,
    practiceCorrect: null,
    practiceExpected: null,
    practiceHintUsed: false,
  };

  function formatNumber(value, digits) {
    return Number.isFinite(value) ? value.toFixed(digits) : "—";
  }

  function formatParam(value) {
    return formatNumber(value, 1);
  }

  function formatPercent(fraction) {
    return Number.isFinite(fraction) ? `${(fraction * 100).toFixed(1)}%` : "—";
  }

  function formatAxisTick(value) {
    const rounded = Math.round(value * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  }

  function clamp(value, low, high) {
    return Math.min(Math.max(value, low), high);
  }

  function getExploreParams() {
    return {
      K: Number(els.K.value),
      tau: Number(els.tau.value),
      u: Number(els.u.value),
    };
  }

  function getExploreTime() {
    return Number(els.t.value);
  }

  function currentVariant() {
    return variants[state.practiceIndex] || null;
  }

  function setFeedback(text, kind) {
    els.practiceFeedback.textContent = text;
    els.practiceFeedback.classList.toggle("good", kind === "good");
    els.practiceFeedback.classList.toggle("bad", kind === "bad");
  }

  function clearFeedback() {
    setFeedback("", null);
  }

  function drawPlot(svg, plotParams, plotTime, chartLabel) {
    const width = 720;
    const height = 380;
    const margin = { top: 34, right: 28, bottom: 64, left: 74 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const final = model.finalValue(plotParams);
    const yMax = final * 1.12;
    const xMax = 6 * plotParams.tau;
    const x = (time) => margin.left + (time / xMax) * innerWidth;
    const y = (value) => margin.top + innerHeight - (value / yMax) * innerHeight;

    const parts = [];

    for (let index = 0; index <= 6; index += 1) {
      const time = index * plotParams.tau;
      const px = x(time);
      parts.push(
        `<line class="plot-grid" x1="${px.toFixed(2)}" y1="${margin.top}" x2="${px.toFixed(2)}" y2="${margin.top + innerHeight}"></line>`,
      );
      parts.push(
        `<text class="plot-tick" x="${px.toFixed(2)}" y="${margin.top + innerHeight + 23}" text-anchor="middle">${formatAxisTick(time)}</text>`,
      );
    }

    for (const value of [0, final * 0.25, final * 0.5, final * 0.75, final]) {
      const py = y(value);
      parts.push(
        `<line class="plot-grid" x1="${margin.left}" y1="${py.toFixed(2)}" x2="${margin.left + innerWidth}" y2="${py.toFixed(2)}"></line>`,
      );
      parts.push(
        `<text class="plot-tick" x="${margin.left - 12}" y="${(py + 5).toFixed(2)}" text-anchor="end">${formatNumber(value, 2)}</text>`,
      );
    }

    parts.push(
      `<line class="plot-axis" x1="${margin.left}" y1="${margin.top}" x2="${margin.left}" y2="${margin.top + innerHeight}"></line>`,
    );
    parts.push(
      `<line class="plot-axis" x1="${margin.left}" y1="${margin.top + innerHeight}" x2="${margin.left + innerWidth}" y2="${margin.top + innerHeight}"></line>`,
    );

    parts.push(
      `<text class="plot-axis-label" x="${margin.left + innerWidth / 2}" y="${height - 14}" text-anchor="middle">Time (s)</text>`,
    );
    parts.push(
      `<text class="plot-axis-label" transform="translate(19 ${margin.top + innerHeight / 2}) rotate(-90)" text-anchor="middle">Output</text>`,
    );

    const yFinal = y(final);
    parts.push(
      `<line class="plot-final" x1="${margin.left}" y1="${yFinal.toFixed(2)}" x2="${margin.left + innerWidth}" y2="${yFinal.toFixed(2)}"></line>`,
    );
    parts.push(
      `<text class="plot-note-strong" x="${margin.left + innerWidth - 8}" y="${(yFinal - 8).toFixed(2)}" text-anchor="end">Final ${formatNumber(final, 2)}</text>`,
    );

    const xTau = x(plotParams.tau);
    const atTau = model.responseAtTimeConstant(plotParams);
    const yTau = y(atTau);
    parts.push(
      `<line class="plot-time-constant" x1="${xTau.toFixed(2)}" y1="${margin.top}" x2="${xTau.toFixed(2)}" y2="${margin.top + innerHeight}"></line>`,
    );
    parts.push(
      `<text class="plot-note" x="${(xTau + 8).toFixed(2)}" y="${margin.top + 18}">τ = ${formatNumber(plotParams.tau, 1)} s</text>`,
    );
    parts.push(
      `<circle class="plot-point" cx="${xTau.toFixed(2)}" cy="${yTau.toFixed(2)}" r="6"></circle>`,
    );
    parts.push(
      `<text class="plot-note" x="${(xTau + 10).toFixed(2)}" y="${(yTau - 12).toFixed(2)}">y(τ) = ${formatNumber(atTau, 3)}</text>`,
    );

    model.validateParameters(plotParams);

    const points = [];
    for (let index = 0; index <= 240; index += 1) {
      const time = (xMax * index) / 240;
      const value = model.responseAtTime(plotParams, time);
      points.push(`${x(time).toFixed(2)},${y(value).toFixed(2)}`);
    }
    parts.push(`<path class="plot-curve" d="M ${points.join(" L ")}"></path>`);

    const currentValue = model.responseAtTime(plotParams, plotTime);
    const markerX = x(Math.min(plotTime, xMax));
    const markerY = y(currentValue);
    parts.push(
      `<circle class="plot-marker" cx="${markerX.toFixed(2)}" cy="${markerY.toFixed(2)}" r="6"></circle>`,
    );

    const accessibleLabel =
      `${chartLabel}. The output starts at zero, approaches ${formatNumber(final, 3)}, and is ${formatNumber(currentValue, 3)} at t = ${formatNumber(plotTime, 1)} seconds.`;

    svg.setAttribute("aria-label", accessibleLabel);
    svg.innerHTML = `<title>${chartLabel}</title>${parts.join("")}`;
  }

  function updateExplore() {
    const params = getExploreParams();
    const tau = params.tau;
    const maxTime = 6 * tau;

    els.KValue.textContent = formatParam(params.K);
    els.tauValue.textContent = formatParam(params.tau);
    els.uValue.textContent = formatParam(params.u);

    els.t.max = String(maxTime);
    if (Number(els.t.value) > maxTime) {
      els.t.value = String(maxTime);
    }

    const time = getExploreTime();
    els.tValue.textContent = formatParam(time);

    const errors = model.validateParameters(params);
    if (errors.length > 0) {
      els.explorePlotSummary.textContent = errors.join(" ");
      return;
    }

    const final = model.finalValue(params);
    const atTimeConstant = model.responseAtTimeConstant(params);
    const atTime = model.responseAtTime(params, time);
    const fraction = model.fractionAtTime(tau, time);
    const time95 = model.timeToFraction(tau, 0.95);

    drawPlot(
      els.explorePlot,
      params,
      time,
      "First-order step response in Explore mode",
    );

    els.finalValue.textContent = formatNumber(final, 3);
    els.atTau.textContent = formatNumber(atTimeConstant, 3);
    els.atT.textContent = formatNumber(atTime, 3);
    els.atTNote.textContent = `t = ${formatNumber(time, 1)} s · ${formatPercent(fraction)} of final change`;
    els.time95.textContent = `${formatNumber(time95, 1)} s`;
    els.plotCaption.textContent = `τ = ${formatNumber(tau, 1)} s · window 0–${formatNumber(maxTime, 1)} s`;
    els.explorePlotSummary.textContent =
      `The final value is ${formatNumber(final, 3)}. At t = τ = ${formatNumber(tau, 1)} s, the output is ${formatNumber(atTimeConstant, 3)} (${formatPercent(model.FRACTION_AT_TIME_CONSTANT)} of the change). ` +
      `At t = ${formatNumber(time, 1)} s, it is ${formatNumber(atTime, 3)} (${formatPercent(fraction)}). ` +
      `The 95% level is reached at about ${formatNumber(time95, 1)} s.`;

    refreshSessionIfOpen();
  }

  function resetExplore() {
    els.K.value = String(DEFAULTS.K);
    els.tau.value = String(DEFAULTS.tau);
    els.u.value = String(DEFAULTS.u);
    els.t.value = String(DEFAULTS.t);
    updateExplore();
  }

  function populateVariants() {
    for (let index = 0; index < variants.length; index += 1) {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `${variants[index].id} — ${variants[index].title}`;
      els.variant.appendChild(option);
    }
  }

  function updatePracticeView() {
    const variant = currentVariant();
    if (!variant) {
      return;
    }

    els.variantContext.textContent = variant.context;
    els.practiceK.textContent = formatParam(variant.K);
    els.practiceTau.textContent = formatParam(variant.tau);
    els.practiceU.textContent = formatParam(variant.u);
    els.practiceTime.textContent = formatParam(variant.askTime);
    els.practiceQuestion.textContent =
      `The output starts at zero. What is the output at t = ${formatParam(variant.askTime)} s?`;
  }

  function resetPracticeHint() {
    els.practiceHint.hidden = true;
    els.practiceHint.textContent = "";
    els.showHint.disabled = false;
    els.showHint.textContent = "Show hint";
    els.showHint.setAttribute("aria-expanded", "false");
    state.practiceHintUsed = false;
  }

  function loadVariant(index) {
    const safeIndex = clamp(index, 0, Math.max(variants.length - 1, 0));
    state.practiceIndex = safeIndex;
    state.practiceSubmitted = false;
    state.practiceAnswer = null;
    state.practiceCorrect = null;
    state.practiceExpected = null;

    els.variant.value = String(safeIndex);
    els.prediction.value = "";
    clearFeedback();
    resetPracticeHint();

    els.practicePlotPlaceholder.hidden = false;
    els.practicePlotWrap.hidden = true;
    els.practicePlotSummary.textContent = "";

    updatePracticeView();
    refreshSessionIfOpen();
  }

  function setMode(mode) {
    const next = mode === "practice" ? "practice" : "explore";
    state.mode = next;

    els.panelExplore.hidden = next !== "explore";
    els.panelPractice.hidden = next !== "practice";
    els.modeExplore.setAttribute("aria-pressed", String(next === "explore"));
    els.modePractice.setAttribute("aria-pressed", String(next === "practice"));

    if (next === "explore") {
      updateExplore();
    } else {
      updatePracticeView();
      refreshSessionIfOpen();
    }
  }

  function checkPracticeAnswer() {
    const variant = currentVariant();
    if (!variant) {
      return;
    }

    const raw = els.prediction.value.trim();
    if (raw === "") {
      setFeedback("Enter your prediction before checking.", "bad");
      return;
    }

    const answer = Number(raw);
    if (!Number.isFinite(answer)) {
      setFeedback("Enter a numerical prediction.", "bad");
      return;
    }

    const params = { K: variant.K, tau: variant.tau, u: variant.u };
    const expected = model.responseAtTime(params, variant.askTime);
    const final = model.finalValue(params);
    const fraction = model.fractionAtTime(variant.tau, variant.askTime);
    const tolerance = model.toleranceFor(params);
    const correct = model.isPredictionClose(params, variant.askTime, answer);

    state.practiceSubmitted = true;
    state.practiceAnswer = answer;
    state.practiceCorrect = correct;
    state.practiceExpected = expected;

    if (correct) {
      setFeedback(
        `Correct. At t = ${formatParam(variant.askTime)} s, the output is ${formatNumber(expected, 3)}. ` +
          `The final value is ${formatNumber(final, 3)}, and the asked time covers ${formatPercent(fraction)} of the final change.`,
        "good",
      );
    } else {
      setFeedback(
        `Not yet. At t = ${formatParam(variant.askTime)} s, the model gives ${formatNumber(expected, 3)} ` +
          `(${formatPercent(fraction)} of the final change). The accepted range is ` +
          `${formatNumber(expected - tolerance, 3)} to ${formatNumber(expected + tolerance, 3)}.`,
        "bad",
      );
    }

    els.practicePlotPlaceholder.hidden = true;
    els.practicePlotWrap.hidden = false;
    drawPlot(
      els.practicePlot,
      params,
      variant.askTime,
      "Practice step response for the selected variant",
    );
    els.practicePlotSummary.textContent =
      `The final value is ${formatNumber(final, 3)}. At t = ${formatParam(variant.askTime)} s, ` +
      `the output is ${formatNumber(expected, 3)} (${formatPercent(fraction)} of the final change).`;

    refreshSessionIfOpen();
  }

  function showPracticeHint() {
    const variant = currentVariant();
    if (!variant) {
      return;
    }

    state.practiceHintUsed = true;
    els.practiceHint.textContent = variant.hint;
    els.practiceHint.hidden = false;
    els.showHint.disabled = true;
    els.showHint.textContent = "Hint shown";
    els.showHint.setAttribute("aria-expanded", "true");
    refreshSessionIfOpen();
  }

  function buildSessionObject() {
    const params = getExploreParams();
    const time = getExploreTime();
    const variant = currentVariant();

    const practice = variant
      ? {
          variant_id: variant.id,
          variant_title: variant.title,
          asked_time_s: variant.askTime,
          parameters: { K: variant.K, tau_s: variant.tau, u: variant.u },
          submitted: state.practiceSubmitted,
          answer: state.practiceSubmitted ? state.practiceAnswer : null,
          correct: state.practiceSubmitted ? state.practiceCorrect : null,
          expected: state.practiceSubmitted ? state.practiceExpected : null,
          tolerance: model.toleranceFor({
            K: variant.K,
            tau: variant.tau,
            u: variant.u,
          }),
          hint_used: state.practiceHintUsed,
        }
      : null;

    return {
      schema: "control-systems-lab.session/1",
      exported_at: new Date().toISOString(),
      app: {
        id: model.APP_ID,
        title: "First-Order Time Constant",
        version: model.VERSION,
      },
      mode: state.mode,
      model: {
        name: "first-order step response",
        initial_output: 0,
        equation: "y(t) = K * u * (1 - exp(-t / tau))",
      },
      explore: {
        K: params.K,
        tau_s: params.tau,
        u: params.u,
        time_s: time,
        final_value: model.finalValue(params),
        at_time_constant: model.responseAtTimeConstant(params),
        output_at_time: model.responseAtTime(params, time),
        fraction_at_time: model.fractionAtTime(params.tau, time),
        time_to_95_percent_s: model.timeToFraction(params.tau, 0.95),
      },
      practice,
    };
  }

  function sessionJSON() {
    return JSON.stringify(buildSessionObject(), null, 2);
  }

  function refreshSessionIfOpen() {
    if (els.sessionDetails.open) {
      els.sessionJson.value = sessionJSON();
    }
  }

  function downloadSession() {
    const json = sessionJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const mode = state.mode === "practice" ? "practice" : "explore";

    link.href = url;
    link.download = `app-${model.APP_ID}-session-${mode}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    els.sessionStatus.textContent = `Downloaded app-${model.APP_ID}-session-${mode}.json.`;
  }

  async function copySession() {
    const json = sessionJSON();
    els.sessionJson.value = json;

    try {
      await navigator.clipboard.writeText(json);
      els.sessionStatus.textContent = "Session JSON copied to the clipboard.";
    } catch (error) {
      els.sessionDetails.open = true;
      els.sessionJson.focus();
      els.sessionJson.select();

      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (fallbackError) {
        copied = false;
      }

      els.sessionStatus.textContent = copied
        ? "Session JSON copied to the clipboard."
        : "Copy was blocked. Select the JSON and copy it manually.";
    }
  }

  function addEventListeners() {
    for (const input of [els.K, els.tau, els.u, els.t]) {
      input.addEventListener("input", updateExplore);
    }

    els.resetExplore.addEventListener("click", resetExplore);
    els.modeExplore.addEventListener("click", () => setMode("explore"));
    els.modePractice.addEventListener("click", () => setMode("practice"));

    els.variant.addEventListener("change", () => {
      loadVariant(Number(els.variant.value));
    });

    els.checkAnswer.addEventListener("click", checkPracticeAnswer);
    els.showHint.addEventListener("click", showPracticeHint);

    els.prediction.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        checkPracticeAnswer();
      }
    });

    els.downloadSession.addEventListener("click", downloadSession);
    els.copySession.addEventListener("click", copySession);

    els.sessionDetails.addEventListener("toggle", () => {
      if (els.sessionDetails.open) {
        els.sessionJson.value = sessionJSON();
      }
    });
  }

  function applyQuerySettings() {
    const query = new URLSearchParams(window.location.search);
    const variantId = (query.get("variant") || "").toUpperCase();

    if (variantId) {
      const index = variants.findIndex((variant) => variant.id === variantId);
      if (index >= 0) {
        loadVariant(index);
      }
    }

    if ((query.get("mode") || "").toLowerCase() === "practice") {
      setMode("practice");
    }
  }

  function init() {
    populateVariants();
    resetExplore();
    loadVariant(0);
    applyQuerySettings();
    addEventListeners();
    setMode(state.mode);
  }

  init();
})();
