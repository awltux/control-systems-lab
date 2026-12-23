# Figure Lab 1.1 — Schedule versus thermostat

| Field | Value |
|---|---|
| Model ID | `fig-1.1` |
| Version | `0.1.0` |
| Book figure | Chapter 1, Figure 1.1 |
| Book chapter | `control-systems-book/chapters/01-why-control-matters/chapter.md` |
| Page | `figure-labs/01.1-schedule-vs-thermostat/index.html` |

## Purpose

Let the reader vary the heater, the door loss, and the thermostat switching band and see the fixed schedule and the feedback thermostat respond. The experiment is illustrative, deterministic, offline, and needs no AI.

## Controls and ranges

- **Controllers to show:** both, schedule, thermostat. Default: both.
- **Heater power:** 0.6–3.0 kW, step 0.1. Default: 2.0 kW.
- **Door opens at 14:00 for one hour:** on/off. Default: on.
- **Door/wind loss:** 0.0–2.5 kW, step 0.1, applied only during the one-hour event. Default: 1.0 kW.
- **More controls — Heater on below:** 16.5–20.5 °C, step 0.1. Default: 19.0 °C.
- **More controls — Heater off above:** 20.5–23.0 °C, step 0.1. Default: 21.0 °C. The model keeps at least a 0.5 °C gap above the lower threshold.
- **Presets:** Figure 1.1, Door stays closed, Heater too small, Severe door loss.
- **Reset:** returns every control to the Figure 1.1 preset.
- **Pin image to top:** toggles a sticky live chart. While pinned, the chart remains at the top of the viewport as the controls scroll beneath it; the button becomes “Unpin image” and returns the chart to normal flow.

## Model

The model is the illustrative lumped heat model used for the static Figure 1.1:

- heat capacity 0.25 kWh/°C;
- heat-loss coefficient 0.04 kW/°C;
- outside temperature 5 °C;
- initial greenhouse temperature 20.3 °C at 12:00;
- schedule: heater on for 18 minutes of every 60;
- door event: extra loss at 14:00–15:00;
- one-minute time step over 12:00–18:00;
- the chart plots the same 10-minute samples used by the static figure;
- target band 18–22 °C.

The fixed schedule never uses the temperature. The thermostat switches on below its lower threshold and off above its upper threshold. The model has no sensor delay, heater dynamics, weather variation, or measured data. It is not suitable for design of a real greenhouse.

## Readouts and derived values

- Lowest schedule and thermostat temperatures in °C.
- Minutes outside 18–22 °C for each controller.
- Heater-on minutes for each controller.

The chart shows the target band, the one-hour door event when enabled, the schedule as a dashed line, and the thermostat as a solid line. The page updates immediately on every control change.

## Default parity

The Figure 1.1 preset reproduces the key features of the static figure: the fixed schedule falls well below the target band after the door event, while the default thermostat stays inside the band. For example, the schedule's lowest temperature is about 16.17 °C and it is outside the band for over 100 minutes; the thermostat's lowest temperature is about 18.97 °C with no minutes outside the band. Values depend on the one-minute simulation and may differ slightly from a visual reading of the static SVG.

## Accessibility and offline behaviour

- Every control has a visible label; the hidden range inputs expose their focus state.
- The SVG chart is an image with a title and a dynamic description; the same summary is available as ordinary text.
- The readout table gives the numbers without requiring colour.
- A debounced polite live region announces the main readout change.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed`. The pinned image is the same live chart, not a copy, and the pin control stays visible with it.
- On narrow screens the image appears before the controls; pinning keeps it at the top while the controls scroll underneath. The layout has no horizontal overflow at 320–390 CSS px.
- No network calls, remote fonts, remote scripts, `fetch`, storage, or AI.
- Without JavaScript the page shows a no-script notice; the book's static figure remains the fallback.

## Boundaries

This is a concept experiment, not an official practice item. There are no scored variants or self-check marks. The chapter's static figure and exercises remain complete without it.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/01.1-schedule-vs-thermostat/tests/model.test.js
```

The tests check the Figure 1.1 preset, the door-closed case, the heater-capacity and severe-loss failures, clamping, switching-band ordering, schedule independence from thermostat thresholds, the pin/sticky structure, and offline/no-fetch constraints.
