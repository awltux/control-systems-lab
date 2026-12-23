# Figure Lab 7.1 — KVL and KCL

| Field | Value |
|---|---|
| Model ID | `fig-7.1` |
| Version | `0.1.0` |
| Title | KVL and KCL |
| Book figure | Chapter 7, Figure 7.1 |
| Page | `figure-labs/07.1-kvl-kcl/index.html` |
| Model type | Illustrative DC resistive-circuit model |

## Purpose

Demonstrate Kirchhoff's voltage law around two loops and Kirchhoff's current law
at a shared node. The reader varies a DC source and three resistors and checks
that the loop-voltage and node-current residuals remain zero while the individual
voltages and currents change. This is an optional figure experiment, not a
controller design or a hardware measurement.

## Controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Source `Vs` | 1–24 V, step 1 | 12 | Ideal DC source. |
| Series `R1` | 1–10 Ohm, step 1 | 2 | Feeds the shared node. |
| Branch `R2` | 1–10 Ohm, step 1 | 3 | First parallel branch. |
| Branch `R3` | 1–10 Ohm, step 1 | 5 | Second parallel branch. |

Presets: Figure 7.1, balanced branches, unequal branches, high series resistance,
and low branch resistances. Reset returns to Figure 7.1.

## Model

The two branches are in parallel:

$$
R_{23}=\frac{R_2R_3}{R_2+R_3},
\qquad
i_1=\frac{V_s}{R_1+R_{23}},
\qquad
v_A=i_1R_{23}.
$$

The branch currents and resistor voltages are

$$
i_2=\frac{v_A}{R_2},
\qquad
i_3=\frac{v_A}{R_3},
\qquad
v_{R1}=i_1R_1,
\qquad
v_{R2}=v_{R3}=v_A.
$$

The checks are

$$
i_1-i_2-i_3=0,
\qquad
V_s-v_{R1}-v_{R2}=0,
\qquad
V_s-v_{R1}-v_{R3}=0,
\qquad
v_{R2}-v_{R3}=0.
$$

The page reports the residuals. It does not model tolerances, noise, power limits,
thermal drift, or a controller. The same KVL/KCL structure applies after replacing
each resistor by its Laplace-domain impedance; the DC resistor values are the
special case used here.

## Display and accessibility

The pinned SVG has a labelled source, R1, the shared node, R2, R3, current
directions, and four balance cards. Each card shows the nonzero left and right
sides of its balance, a comparison bar pair, and the equation; the residual values
remain in the readout table. The caption and accessible description repeat the
parameters, node voltage, currents, and residual checks. Controls are labelled;
the preset and reset buttons are native; the pin control uses `aria-pressed`. The
page has a no-script fallback and works from `file://`.

## Tests

```powershell
node --test figure-labs/07.1-kvl-kcl/tests/model.test.js
```

The tests cover model identity/defaults, KCL and KVL residuals, node/current
solutions, presets, invalid-input fallback, determinism/non-mutation, offline/no-
network/no-storage/no-AI rules, labelled controls, readouts, live region, pin
controls, SVG accessibility, and unique ids.

## Boundaries

The network is an ideal DC resistive circuit with an ideal source. It is not a
controller, a power design, a hardware measurement, or a Laplace-domain circuit
with storage elements. The s-domain impedance extension is stated, not simulated.
