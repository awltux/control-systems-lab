# Figure Lab 7.2 â€” DC motor

| Field | Value |
|---|---|
| Model ID | `fig-7.3` |
| Version | `0.1.0` |
| Title | DC motor |
| Book figure | Chapter 7, Figure 7.3 |
| Page | `figure-labs/07.3-dc-motor/index.html` |
| Model type | Illustrative ideal electromechanical model |

## Purpose

Let the reader vary a DC motor's resistance, inductance, inertia, friction,
voltage step, and load torque; read the voltage-to-speed and load-to-speed
transfer functions; distinguish `L/R` from `J/b`; and compare the steady and
tachometer predictions with a finite-step simulation. This is an optional figure
experiment, not a controller design or a measured motor.

## Controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Resistance `R` | 1â€“5 Ohm, step 0.5 | 2 | Winding resistance. |
| Inductance `L` | 0.1â€“1 H, step 0.1 | 0.5 | Winding inductance. |
| Inertia `J` | 0.005â€“0.05 kgÂ·mÂ², step 0.005 | 0.02 | Shaft and load inertia. |
| Friction `b` | 0â€“0.05 NÂ·mÂ·s/rad, step 0.005 | 0.02 | Viscous friction. |
| Voltage step | 1â€“24 V, step 1 | 12 | Applied terminal voltage. |
| Load torque `T_L` | 0â€“0.2 NÂ·m, step 0.01 | 0 | Opposing load torque. |

Fixed: `K_t = 0.1 NÂ·m/A`, `K_e = 0.1 VÂ·s/rad`, `K_s = 0.2 VÂ·s/rad`.
Presets: Figure 7.3, low inductance, low inertia, high friction, and loaded motor.
Reset returns to Figure 7.3.

## Model

The electrical and mechanical equations are

$$
L\frac{di}{dt}+Ri+K_e\omega=v,
\qquad
J\frac{d\omega}{dt}+b\omega=K_ti-T_L.
$$

With zero initial conditions, eliminating current gives

$$
D(s)=(Ls+R)(Js+b)+K_tK_e,
$$

$$
\frac{\Omega(s)}{V(s)}=\frac{K_t}{D(s)},
\qquad
\frac{\Omega(s)}{T_L(s)}=-\frac{Ls+R}{D(s)}.
$$

The default denominator is `0.01sÂ² + 0.05s + 0.05`; the steady speed at 12 V and
zero load is 24 rad/s; the tachometer gives `K_s Ï‰`, or 4.8 V. The separate time
scales are `L/R` and `J/b`. Both voltage and load torque are steps applied from
rest at `t = 0`; set `T_L = 0` for the pure voltage response. The model does not
compute poles, damping ratio, natural frequency, overshoot, settling, stability,
frequency response, or a controller.

## Display and accessibility

The pinned SVG shows the electrical and mechanical blocks, the coupling arrows,
the load and back-emf relations, the tachometer, the electrical and mechanical
time-scale labels, and the speed response. The caption and accessible description
repeat the parameters, transfer functions, steady speed, tachometer reading, and
model boundary. Controls are labelled; the preset and reset buttons are native;
the pin control uses `aria-pressed`. The page has a no-script fallback and works
from `file://`.

## Tests

```powershell
node --test figure-labs/07.3-dc-motor/tests/model.test.js
```

The tests cover model identity/defaults, transfer-function coefficients, the
steady-speed formula, the tachometer relation, both time constants, the
finite-step simulation, load-torque sign, presets, invalid-input fallback,
determinism/non-mutation, offline/no-network/no-storage/no-AI rules, labelled
controls, readouts, the live region, pin controls, SVG accessibility, and no
duplicate ids.

## Boundaries

The motor is an ideal linear electromechanical model with zero initial current and
speed, constant parameters, ideal torque and back-emf coupling, and viscous
friction. It is not a real motor, a measurement, a controller, or a second-order
performance analysis. The figure shows a finite-step illustration.

