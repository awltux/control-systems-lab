# Figure Lab 7.1 â€” Series RLC network

| Field | Value |
|---|---|
| Model ID | `fig-7.2` |
| Version | `0.1.0` |
| Title | Series RLC network |
| Book figure | Chapter 7, Figure 7.2 |
| Page | `figure-labs/07.2-series-rlc-network/index.html` |
| Model type | Illustrative electrical-network model |

## Purpose

Let the reader vary the resistance, inductance, and capacitance of a series RLC
loop, read the capacitor-voltage transfer function, and compare it with a
finite-step simulation. The input is a 1 V step and the output is the capacitor
voltage. This is an optional figure experiment, not a controller design or a
measured circuit.

## Controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Resistance `R` | 1â€“10 Ohm, step 1 | 2 | Resistance in the series loop. |
| Inductance `L` | 0.1â€“1 H, step 0.1 | 0.5 | Inductance in the series loop. |
| Capacitance `C` | 0.005â€“0.05 F, step 0.005 | 0.01 | Capacitor whose voltage is the output. |

Presets: Figure 7.2, low resistance, high resistance, large capacitance, and
large inductance. Reset returns to Figure 7.2.

## Model

For the series loop,

$$
v_{in}=Ri+L\frac{di}{dt}+v_C,
\qquad
i=C\frac{dv_C}{dt}.
$$

Under zero initial conditions, `Z_R = R`, `Z_L = Ls`, and `Z_C = 1/(Cs)`, so

$$
\frac{V_C(s)}{V_{in}(s)}
=\frac{1}{LCs^2+RCs+1}.
$$

The default is `R = 2`, `L = 0.5`, `C = 0.01`, giving
`1/(0.005sÂ² + 0.02s + 1)`. The DC gain is 1, so the final capacitor voltage for a
1 V step is 1 V.

The model integrates the loop current and capacitor voltage directly with
`dt = 0.002 s` over 10 s. It does not compute damping ratio, natural frequency,
poles, overshoot, settling, stability, frequency response, or a controller.

## Display and accessibility

The pinned SVG has a labelled series loop with source, resistor, inductor,
capacitor, current direction, output voltage, and a capacitor-voltage response
plot. The response plot marks the 1 V steady value with a dashed line. The
caption and accessible description repeat the parameters, transfer function, and
model boundary. Controls are labelled; the preset and reset buttons are native;
the pin control uses `aria-pressed`. The page has a no-script fallback and works
from `file://`.

## Tests

```powershell
node --test figure-labs/07.2-series-rlc-network/tests/model.test.js
```

The tests cover model identity/defaults, transfer functions, the RLC state
integration, presets, invalid-input fallback, determinism/non-mutation,
offline/no-network/no-storage/no-AI rules, labelled controls, readouts, the live
region, pin controls, SVG accessibility, and no duplicate ids.

## Boundaries

The loop is an ideal linear RLC network with zero initial current and voltage,
constant parameters, and a 1 V step. It is not a real circuit, a measurement, a
controller, or a second-order performance analysis. The figure shows a finite-step
illustration.


