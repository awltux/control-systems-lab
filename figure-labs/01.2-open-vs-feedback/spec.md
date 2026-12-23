# Figure Lab 1.2 — Open loop versus feedback

| Field | Value |
|---|---|
| Model ID | `fig-1.2` |
| Version | `0.1.0` |
| Book figure | Chapter 1, Figure 1.2 |
| Book chapter | `control-systems-book/chapters/01-why-control-matters/chapter.md` |
| Page | `figure-labs/01.2-open-vs-feedback/index.html` |

## Purpose

Let the reader change the information path in Figure 1.2 and see whether the lower loop is feedback. The page is a concept model of measurement, comparison, and action; it is not a temperature simulator.

## Controls

- **Controller:** thermostat or timer.
- **Thermometer available:** on/off.
- **Show a disturbance:** on/off. This changes the arrows in both panels but not the loop classification.
- **Presets:** Figure 1.2, Use a timer, Remove the thermometer, Door stays closed.
- **Reset:** returns all controls to the Figure 1.2 preset.
- **Pin image to top:** toggles a sticky live diagram. While pinned, the diagram remains at the top of the viewport as the controls scroll beneath it; the button becomes “Unpin image” and returns the diagram to normal flow.

The upper panel is a fixed open-loop schedule. The lower panel is the loop being changed.

## State model

The lower loop has three checks:

1. a temperature measurement is available;
2. the measurement is compared with a desired value;
3. the action changes because of that comparison.

| Controller | Thermometer available | Classification | Result |
|---|---:|---|---|
| Thermostat | Yes | Feedback | All three conditions hold |
| Thermostat | No | Incomplete | The thermostat has no measurement to compare |
| Timer | Yes | Open loop | The thermometer is present but not used for control |
| Timer | No | Open loop | No measurement or feedback path |

The disturbance arrow shows an external effect; it does not change the classification.

## Default

The Figure 1.2 preset is thermostat + thermometer + disturbance. It reproduces the static figure: the upper panel is an open loop with a timer; the lower panel has feedback from the temperature measurement to the comparison.

## Accessibility and offline behaviour

- The controller choice is a native radio group; the two other settings are labelled checkboxes.
- The diagram carries a title and a dynamic textual description. The three-question list states every conclusion in text, so colour is not the only cue.
- A debounced polite live region announces the lower-loop classification and check results.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed`. The pinned image is the same live diagram, not a copy, and the pin control stays visible with it.
- On narrow screens the image appears before the controls; pinning keeps it at the top while the controls scroll underneath. The layout has no horizontal overflow at 320–390 CSS px.
- The page uses no network calls, remote fonts, remote scripts, `fetch`, storage, or AI.
- Without JavaScript it shows a no-script notice; the book's static figure remains the fallback.

## Boundaries

This is a concept experiment, not an official practice item. It has no scored variants or self-check marks. The book's worked example and exercises remain complete without it.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/01.2-open-vs-feedback/tests/model.test.js
```

The tests cover all four controller/thermometer combinations, the disturbance neutral case, validation fallbacks, the pin/sticky structure, and offline/no-fetch constraints.
