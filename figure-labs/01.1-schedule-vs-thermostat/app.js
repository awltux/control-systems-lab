(function () {
  "use strict";

  const model = window.Figure11Model;
  const ui = window.FigureLabUI;
  const chart = document.getElementById("chart");
  const liveSummary = document.getElementById("live-summary");

  const controls = {
    heaterPower: document.getElementById("heater-power"),
    heaterPowerValue: document.getElementById("heater-power-value"),
    doorOpen: document.getElementById("door-open"),
    doorLoss: document.getElementById("door-loss"),
    doorLossValue: document.getElementById("door-loss-value"),
    thermostatOn: document.getElementById("thermostat-on"),
    thermostatOnValue: document.getElementById("thermostat-on-value"),
    thermostatOff: document.getElementById("thermostat-off"),
    thermostatOffValue: document.getElementById("thermostat-off-value"),
    showModeInputs: Array.from(document.querySelectorAll('input[name="show-mode"]')),
    legendItems: Array.from(document.querySelectorAll("[data-series]")),
    scheduleMin: document.getElementById("schedule-min"),
    thermostatMin: document.getElementById("thermostat-min"),
    scheduleOutside: document.getElementById("schedule-outside"),
    thermostatOutside: document.getElementById("thermostat-outside"),
    scheduleHeater: document.getElementById("schedule-heater"),
    thermostatHeater: document.getElementById("thermostat-heater"),
    chartSummary: document.getElementById("chart-summary"),
  };

  function selectedMode() {
    const selected = controls.showModeInputs.find(function (input) {
      return input.checked;
    });
    return selected ? selected.value : "both";
  }

  function readSettings() {
    return {
      heaterPower: Number.parseFloat(controls.heaterPower.value),
      doorLoss: Number.parseFloat(controls.doorLoss.value),
      doorOpen: controls.doorOpen.checked,
      showMode: selectedMode(),
      thermostatOnBelow: Number.parseFloat(controls.thermostatOn.value),
      thermostatOffAbove: Number.parseFloat(controls.thermostatOff.value),
    };
  }

  function writeSettings(settings) {
    controls.heaterPower.value = settings.heaterPower;
    controls.doorLoss.value = settings.doorLoss;
    controls.doorOpen.checked = settings.doorOpen;
    controls.thermostatOn.value = settings.thermostatOnBelow;
    controls.thermostatOff.value = settings.thermostatOffAbove;
    controls.showModeInputs.forEach(function (input) {
      input.checked = input.value === settings.showMode;
    });
  }

  function writeReadouts(settings) {
    controls.heaterPowerValue.textContent = settings.heaterPower.toFixed(1);
    controls.doorLossValue.textContent = settings.doorLoss.toFixed(1);
    controls.thermostatOnValue.textContent = settings.thermostatOnBelow.toFixed(1);
    controls.thermostatOffValue.textContent = settings.thermostatOffAbove.toFixed(1);
  }

  function formatTemperature(value) {
    return `${ui.formatNumber(value, 1)} °C`;
  }

  function formatMinutes(value) {
    return `${Math.round(value)} min`;
  }

  function visibleSeries(result, showMode) {
    const series = [];
    if (showMode !== "thermostat") {
      series.push(result.schedule);
    }
    if (showMode !== "schedule") {
      series.push(result.thermostat);
    }
    return series;
  }

  function niceRange(series) {
    const lows = series.map(function (item) {
      return item.minTemperature;
    });
    const highs = series.map(function (item) {
      return item.maxTemperature;
    });
    let low = Math.min(18, ...lows);
    let high = Math.max(22, ...highs);
    const pad = Math.max(0.5, (high - low) * 0.06);
    low = Math.floor((low - pad) * 2) / 2;
    high = Math.ceil((high + pad) * 2) / 2;
    return { low, high };
  }

  function tickValues(low, high) {
    const range = high - low;
    const step = range > 12 ? 2 : range > 6 ? 1 : 0.5;
    const values = [];
    const first = Math.ceil(low / step) * step;
    for (let value = first; value <= high + 1e-9; value += step) {
      values.push(Number(value.toFixed(2)));
    }
    return { step, values };
  }

  function polyline(points, x, y) {
    return points
      .map(function (point) {
        return `${x(point.minute).toFixed(2)},${y(point.temperature).toFixed(2)}`;
      })
      .join(" ");
  }

  function renderChart(result, settings) {
    const c = result.constants;
    const series = visibleSeries(result, settings.showMode);
    const range = niceRange(series);
    const W = 760;
    const H = 360;
    const left = 68;
    const right = 22;
    const top = 34;
    const bottom = 56;
    const plotWidth = W - left - right;
    const plotHeight = H - top - bottom;
    const x = function (minute) {
      return left + (minute / c.durationMinutes) * plotWidth;
    };
    const y = function (temperature) {
      return top + ((range.high - temperature) / (range.high - range.low)) * plotHeight;
    };
    const ticks = tickValues(range.low, range.high);
    const parts = [];

    parts.push(
      '<title id="chart-title">Greenhouse temperature over the afternoon</title>',
      '<desc id="chart-desc">' +
        `Fixed schedule and thermostat temperatures from 12:00 to 18:00. ` +
        `The target band is 18 to 22 degrees Celsius. ` +
        `Schedule minimum ${formatTemperature(result.schedule.minTemperature)}; ` +
        `thermostat minimum ${formatTemperature(result.thermostat.minTemperature)}.` +
        "</desc>",
    );

    parts.push(
      `<rect x="${left}" y="${y(c.targetHigh).toFixed(2)}" width="${plotWidth}" height="${(
        y(c.targetLow) - y(c.targetHigh)
      ).toFixed(2)}" fill="#e8f1df"/>`,
    );

    if (settings.doorOpen) {
      parts.push(
        `<rect x="${x(c.doorStartMinute).toFixed(2)}" y="${top}" width="${(
          x(c.doorEndMinute) - x(c.doorStartMinute)
        ).toFixed(2)}" height="${plotHeight}" fill="#f6d7ca" opacity="0.65"/>`,
      );
    }

    for (let hour = 12; hour <= 18; hour += 1) {
      const px = x((hour - 12) * 60);
      parts.push(
        `<line x1="${px.toFixed(2)}" y1="${top}" x2="${px.toFixed(2)}" y2="${
          top + plotHeight
        }" stroke="#e1d8c7" stroke-width="1"/>`,
      );
      parts.push(
        `<text x="${px.toFixed(2)}" y="${
          top + plotHeight + 24
        }" text-anchor="middle" fill="#596371" font-size="14">${hour}:00</text>`,
      );
    }

    ticks.values.forEach(function (value) {
      const py = y(value);
      parts.push(
        `<line x1="${left}" y1="${py.toFixed(2)}" x2="${
          left + plotWidth
        }" y2="${py.toFixed(2)}" stroke="#e1d8c7" stroke-width="1"/>`,
      );
      parts.push(
        `<text x="${left - 12}" y="${(py + 5).toFixed(2)}" text-anchor="end" fill="#596371" font-size="14">${value.toFixed(
          ticks.step < 1 ? 1 : 0,
        )}</text>`,
      );
    });

    parts.push(
      `<line x1="${left}" y1="${top}" x2="${left}" y2="${
        top + plotHeight
      }" stroke="#847b6b" stroke-width="1.5"/>`,
      `<line x1="${left}" y1="${top + plotHeight}" x2="${
        left + plotWidth
      }" y2="${top + plotHeight}" stroke="#847b6b" stroke-width="1.5"/>`,
      `<text x="${(left + plotWidth / 2).toFixed(2)}" y="${
        H - 17
      }" text-anchor="middle" fill="#2a3440" font-size="15" font-weight="700">Time of day</text>`,
      `<text x="24" y="${top + plotHeight / 2}" transform="rotate(-90 24 ${
        top + plotHeight / 2
      })" text-anchor="middle" fill="#2a3440" font-size="15" font-weight="700">Air temperature (°C)</text>`,
      `<text x="${left + 10}" y="${y(18.24).toFixed(
        2,
      )}" fill="#42612b" font-size="13" font-weight="700">target band 18–22 °C</text>`,
    );

    if (settings.doorOpen) {
      const mid = (x(c.doorStartMinute) + x(c.doorEndMinute)) / 2;
      parts.push(
        `<text x="${mid.toFixed(2)}" y="${top + 22}" text-anchor="middle" fill="#8d3220" font-size="13" font-weight="700">door open</text>`,
      );
    }

    const chartPoints = function (series) {
      return series.points.filter(function (point) {
        return point.minute % c.plotSampleMinutes === 0;
      });
    };

    if (settings.showMode !== "schedule") {
      parts.push(
        `<polyline points="${polyline(
          chartPoints(result.thermostat),
          x,
          y,
        )}" fill="none" stroke="#0d6f66" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`,
      );
    }

    if (settings.showMode !== "thermostat") {
      parts.push(
        `<polyline points="${polyline(
          chartPoints(result.schedule),
          x,
          y,
        )}" fill="none" stroke="#c26a2d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="7 5"/>`,
      );
    }

    chart.innerHTML = parts.join("");
  }

  function renderNow() {
    const raw = readSettings();
    const settings = model.normalizeSettings(raw);
    const result = model.simulate(settings);
    const mode = settings.showMode;

    writeSettings(settings);
    writeReadouts(settings);

    controls.legendItems.forEach(function (item) {
      const series = item.getAttribute("data-series");
      item.hidden = mode !== "both" && mode !== series;
    });

    renderChart(result, settings);

    controls.scheduleMin.textContent = formatTemperature(result.schedule.minTemperature);
    controls.thermostatMin.textContent = formatTemperature(result.thermostat.minTemperature);
    controls.scheduleOutside.textContent = formatMinutes(result.schedule.minutesOutsideBand);
    controls.thermostatOutside.textContent = formatMinutes(result.thermostat.minutesOutsideBand);
    controls.scheduleHeater.textContent = formatMinutes(result.schedule.heaterOnMinutes);
    controls.thermostatHeater.textContent = formatMinutes(result.thermostat.heaterOnMinutes);

    const summary =
      `Minimum: schedule ${formatTemperature(result.schedule.minTemperature)}, ` +
      `thermostat ${formatTemperature(result.thermostat.minTemperature)}. ` +
      `Minutes outside 18–22 °C: schedule ${Math.round(
        result.schedule.minutesOutsideBand,
      )}, thermostat ${Math.round(result.thermostat.minutesOutsideBand)}.`;
    controls.chartSummary.textContent = summary;
    ui.announce(liveSummary, summary);
  }

  const scheduleRender = ui.scheduleFrame(renderNow);

  function applySettings(input) {
    const settings = model.normalizeSettings(input);
    writeSettings(settings);
    scheduleRender();
  }

  controls.heaterPower.addEventListener("input", scheduleRender);
  controls.doorOpen.addEventListener("change", scheduleRender);
  controls.doorLoss.addEventListener("input", scheduleRender);
  controls.thermostatOn.addEventListener("input", scheduleRender);
  controls.thermostatOff.addEventListener("input", scheduleRender);
  controls.showModeInputs.forEach(function (input) {
    input.addEventListener("change", scheduleRender);
  });

  document.querySelectorAll("[data-preset]").forEach(function (button) {
    button.addEventListener("click", function () {
      const preset = model.PRESETS[button.getAttribute("data-preset")];
      if (preset) {
        applySettings(preset.settings);
      }
    });
  });

  document.getElementById("reset").addEventListener("click", function () {
    applySettings(model.DEFAULTS);
  });

  ui.bindPin(document.getElementById("pin-image"), {
    announcer: liveSummary,
  });

  applySettings(model.DEFAULTS);
})();
