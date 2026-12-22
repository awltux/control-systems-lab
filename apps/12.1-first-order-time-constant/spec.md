# App 12.1 Specification — First-Order Time Constant

| Field | Value |
|---|---|
| App ID | 12.1 |
| Version | 0.1.0 |
| Book chapter | 12, First-Order Dynamics |
| Format | Self-contained browser app; classic scripts; no server |
| Network | None |
| AI | None at runtime |
| Entry point | [`index.html`](index.html) |
| Mentor guide | [`mentor-pack.md`](mentor-pack.md) |
| Reference model | [`model.js`](model.js) |
| Frozen variants | [`variants.js`](variants.js) |

## 1. Purpose

The app lets a beginner explore the step response of a linear first-order system and practise predicting the output at a chosen time. It is a teaching model. It is not an identification or tuning tool for a real plant.

## 2. Model

The output starts at zero and follows:

```
y(t) = K u (1 - exp(-t / tau))
```

where:

- `K` is the steady-state gain, in output units per input unit;
- `tau` is the time constant in seconds;
- `u` is the size of the input step, in input units;
- `t` is time in seconds, with `t >= 0`.

This is the solution of:

```
dy/dt = (K u - y) / tau,    y(0) = 0
```

The model has one pole at `-1/tau`. The final value is `K u`. At `t = tau`, the output has covered `1 - exp(-1) = 63.21205588...%` of the final change. The 95% point is reached at `t = -tau ln(0.05) ≈ 2.996 tau`.

### Assumptions and exclusions

- Linear, time-invariant, first-order dynamics.
- A single step input and zero initial output.
- Positive finite `K`, `tau`, and `u`.
- No measurement noise, transport delay, saturation, rate limit, hysteresis, dead zone, nonlinearity, or second time scale.
- No real hardware or plant-safety conclusions.

The app deliberately omits an initial-output control and a second pole so that the first lesson is the meaning of `K`, `u`, and `tau`.

## 3. State and ranges

Explore controls:

| Control | Label | Range | Step |
|---|---|---|---|
| Gain | Steady-state gain K | 0.5–2.5 | 0.1 |
| Time constant | Time constant τ (s) | 1–8 | 0.5 |
| Step size | Step size u | 0.5–2.0 | 0.1 |
| Observation time | Observation time t (s) | 0–6τ | 0.1 |

Defaults: `K = 2.0`, `tau = 4.0 s`, `u = 1.5`, `t = 4.0 s`.

When `tau` changes, the maximum observation time becomes `6 * tau`. If the current `t` exceeds the new maximum, the app clamps it to the maximum.

Readouts:

- `Final value K·u`.
- `Output at t = τ`.
- `Output at current t`, with its fraction of the final change.
- `Time to 95% (≈3τ)`.
- The graph shows the response, the final-value asymptote, a marker at `t = tau`, and the selected time marker.

## 4. Modes

### Explore

All four sliders update the response immediately. The graph and readouts always show the result of the current settings. No prediction is scored.

`Reset to defaults` restores the defaults and clears any modified time.

### Practice

A frozen variant supplies `K`, `tau`, `u`, and `askTime`. The app shows the variant context, parameters, and the question. The response curve is hidden until the learner checks an answer.

- The learner enters a numeric prediction.
- `Check answer` compares it with the model using the tolerance rule below.
- The curve is revealed after the first submission, whether the answer is correct or not.
- `Show hint` reveals the fixed hint for that variant. It does not reveal the numerical answer.
- Changing the variant clears the answer, feedback, hint, and revealed curve.

Answer tolerance:

```
tolerance = max(0.01, 0.02 * abs(K * u))
```

A prediction is accepted when its absolute difference from the model value is at most this tolerance. The app reports the accepted numeric range after an attempt.

The practice items are unscored. The app is a self-check, not an examination system.

## 5. Frozen variants

The variants are fixed publication artifacts in [`variants.js`](variants.js). They do not change at runtime. The app derives expected values from the model; `variants.js` stores parameters, prompts, and hints, not answers.

| ID | Context | K | τ (s) | u | Asked time (s) | Expected output |
|---|---|---:|---:|---:|---:|---:|
| V1 | Tank after a pump step | 2.0 | 4.0 | 1.5 | 4.0 | 1.896361676 |
| V2 | Thermal zone after a heater step | 1.5 | 2.0 | 2.0 | 6.0 | 2.850638795 |
| V3 | Sensor after a sudden change | 2.5 | 3.0 | 1.0 | 1.5 | 0.983673351 |
| V4 | Slow process after a step | 0.8 | 5.0 | 1.0 | 10.0 | 0.691731773 |

The test suite independently checks these values. Publication-time AI may generate a larger candidate bank in the authoring process; only reviewed, frozen variants may be added to an edition of this app.

## 6. User interface contract

The browser must show:

- an **Explore** / **Practice** mode switch;
- the model statement in the header;
- controls with visible labels and current values;
- a step-response graph with axes, ticks, a final-value line, a time-constant marker, and a selected-time marker;
- practice feedback that announces correctness or the accepted range;
- a **Session data** panel with download and copy actions.

The mentor must be able to refer to these labels exactly as written. Changing a visible label, its range, or its meaning requires an update to the mentor pack in the same change.

The graph has a text summary below it and an accessible name on the SVG. The session snapshot is generated in the browser. It is not uploaded.

## 7. Session snapshot

The schema identifier is `control-systems-lab.session/1`.

The snapshot contains:

- `schema`, `exported_at`, and `app` metadata;
- `mode`, either `explore` or `practice`;
- `explore`: `K`, `tau_s`, `u`, `time_s`, `final_value`, `at_time_constant`, `output_at_time`, `fraction_at_time`, `time_to_95_percent_s`;
- `practice`: variant identity, parameters, asked time, submission state, answer, correctness, expected value, tolerance, and hint-use flag.

An unsubmitted practice item has `submitted: false` and null answer/result fields. The example in [`../../exports/example-session.json`](../../exports/example-session.json) shows the shape for an Explore snapshot.

The snapshot contains no personal profile and no student identifier. It records the current page state only.

## 8. Constraints

- No external libraries, fonts, images, analytics, or network requests.
- Must work from `file://` and from a static host.
- Must work without an AI service.
- Must be deterministic for a given set of inputs.
- The model implementation must remain testable outside the browser.
- Any future source of noise, delay, or second-order dynamics requires a new specification and version; it must not be silently added to this model.

## 9. Accessibility

- Controls have visible labels.
- Range inputs expose their current value and purpose.
- Buttons are keyboard-operable and have visible focus.
- Feedback is announced through a live region.
- The plot has an accessible name and a text summary; meaning is not carried by colour alone.
- The page has a logical heading order and a skip link.

## 10. Tests

Run:

```powershell
node --test apps/12.1-first-order-time-constant/tests/model.test.js
```

The tests cover parameter validation, the closed form, the 63.2% and 95% points, scaling, prediction tolerance, frozen variant constraints and values, offline/no-AI checks, and the pilot metadata.

## 11. Open limits

- No visual or interaction automation is included in the repository test command.
- The graph is a teaching sketch, not a numerical analysis package.
- The four variants cover a small range of times (`0.5τ`, `τ`, `2τ`, `3τ`). A future app version may add more frozen cases.
- The app does not identify a time constant from noisy measurements; that belongs in a later exercise or app.
