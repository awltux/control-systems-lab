# Figure Lab 5.2 — First-order transfer functions

| Field | Value |
|---|---|
| Model ID | `fig-5.2` |
| Version | `0.1.0` |
| Title | First-order transfer functions |
| Book figure | Chapter 5, Figure 5.2 |
| Page | `figure-labs/05.2-first-order-transfer-function/index.html` |
| Model type | Illustrative first-order LTI transfer-function lab |

## Purpose

Let the reader compare an RC network and the Chapter 4 tank in the common
first-order form `G(s) = b/(s+a)`, identify the pole, and compare inverse-Laplace
step/impulse predictions with a direct finite-step simulation. The page is an
optional figure experiment, not a controller design and not a measured
component.

## Modes and controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Model mode | RC or Tank | RC | Selects the first-order physical example. |
| RC resistance R | 1–10 kΩ, step 1 kΩ | 10 kΩ | Sets the RC pole magnitude. |
| RC capacitance C | 10–100 μF, step 10 μF | 100 μF | Sets the RC pole magnitude. |
| Tank area A | 1–4 m², step 0.1 | 2.0 m² | Sets the tank pole magnitude and transfer scale. |
| Tank leak k | 0.020–0.050 m²/s, step 0.005 | 0.020 | Sets the tank pole magnitude and DC gain. |
| View | Step or Impulse | Step | Selects the response being checked. |

The tank step input is fixed at `0.01 m³/s`; the RC step input is fixed at
1 V. Presets: Figure 5.2 (RC), Tank example, Fast RC, and Medium RC. Reset
returns to Figure 5.2.

## Model

For RC:

$$
G(s)=\frac{1}{RCs+1}
=\frac{a}{s+a},
\qquad a=\frac{1}{RC},\quad b=a.
$$

For the tank:

$$
G(s)=\frac{1}{As+k},
\qquad a=\frac{k}{A},\quad b=\frac{1}{A}.
$$

Both are strictly proper, with no finite zero and pole at `s = -a`. The DC gain
is `b/a`: 1 for the RC example of Figure 5.2 and `1/k` for the tank.

The inverse-Laplace responses are:

- impulse: `b e^{-at}`;
- unit step of size `U`: `(b/a) U (1-e^{-at})`.

The direct check uses `dy/dt = -ay + bu`. The step view starts at zero; the
impulse view starts at `b` with zero input, which directly checks the
impulse-response formula. The time window is `5/a`, with 401 samples. The two
curves should agree as the time step is reduced. The displayed time axis is fixed
at the maximum window for the selected mode—5 s for the RC network and 1000 s for
the tank—so changing the pole changes the visible width of the response instead of
rescaling the axis. The pole-zero real axis is also fixed at the maximum pole
magnitude for the mode—100 s⁻¹ for the RC network and 0.05 s⁻¹ for the tank—so
changing the pole moves it along a common scale. The response window still ends at
`5/a`; a dashed marker shows that end when it is inside the fixed time axis.

No time constant, Chapter 12 landmarks, controller, delay, saturation, noise,
or real hardware is modeled.

## Display and accessibility

The pinned SVG contains a pole-zero map and a response plot. The pole-zero map
uses the real `s` axis and marks the single pole; no finite zero is present. The
response plot shows the inverse-Laplace curve and the direct simulation with
different line styles. The time axis and the pole-zero real axis are fixed at the
mode maxima, and a dashed marker shows the `5/a` window when it ends before the
time-axis maximum. Readouts show
the transfer function, pole, zero status,
properness, DC gain, final step, impulse peak, and the two end values. The
accessible description and visible caption repeat the key values; the live
region announces the summary. Controls are labelled; the pin control uses
`aria-pressed`; the page has a no-script fallback and works from `file://`.

## Tests

```powershell
node --test figure-labs/05.2-first-order-transfer-function/tests/model.test.js
```

The tests cover model identity/defaults, RC and tank transfer functions, poles,
zero status, properness, DC gain, step and impulse responses, direct-simulation
agreement, mode/view switching, presets, clamping, determinism/non-mutation,
offline/no-network/no-storage/no-AI rules, labelled controls, readouts, the live
region, the pin control, the SVG title/description, and no duplicate ids.

## Boundaries

The model is an ideal first-order LTI system with zero initial conditions and
constant parameters. It does not model a real component, a nonlinear or
distributed plant, a controller, delay, saturation, or noise.
