# Figure Lab 4.2 — Heater balance

| Field | Value |
|---|---|
| Model ID | `fig-4.2` |
| Version | `0.1.0` |
| Title | Heater balance |
| Book figure | Chapter 4, Figure 4.2 |
| Page | `figure-labs/04.2-heater-balance/index.html` |
| Model type | Illustrative deterministic finite-step balance |

## Purpose

Let the reader see power, loss, storage, and equilibrium in a single-state
thermal model. The reader can change heater power, loss coefficient, thermal
mass, initial temperature, and the time marker; temperature, the rise above
ambient, loss, net power, rate, and equilibrium update together. The static book
figure remains the primary explanation. This is an optional figure experiment,
not a scored practice app or a measured greenhouse.

The default values are:

- thermal mass $C=20\,000\ \text{J}/^\circ\text{C}$;
- heater power $P=2000\ \text{W}$;
- loss coefficient $k=100\ \text{W}/^\circ\text{C}$;
- constant ambient $T_{amb}=10\ ^\circ\text{C}$;
- initial temperature $T_0=15\ ^\circ\text{C}$;
- $\theta_0=5\ ^\circ\text{C}$, initial loss $500\ \text{W}$, net power
  $1500\ \text{W}$, rate $0.075\ ^\circ\text{C}/\text{s}$;
- equilibrium $\theta^*=20\ ^\circ\text{C}$, $T^*=30\ ^\circ\text{C}$.

## Controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Heater power $P$ | 0–2000 W, step 50 | 2000 | Adds energy; changes the equilibrium temperature. |
| Loss coefficient $k$ | 50–200 W/°C, step 5 | 100 | Determines loss $k\theta$ and the equilibrium. |
| Thermal mass $C$ | 10 000–30 000 J/°C, step 1000 | 20 000 | Changes the rate for a given net power; not the equilibrium. |
| Initial temperature $T_0$ | 0–40 °C, step 0.5 | 15 | Sets the starting state and direction. |
| Time marker | 0–600 s, step 1 | 0 | Selects the instant shown on the graph and readouts. |

Ambient temperature is fixed at **10 °C**. Presets: **Figure 4.2**,
**At equilibrium**, **Heater off**, **Strong loss**, and **Half power**.
**Reset** returns to Figure 4.2.

## Model

The balance is

$$
C\frac{dT}{dt}=P-k(T-T_{amb}).
$$

With $\theta=T-T_{amb}$,

$$
C\frac{d\theta}{dt}=P-k\theta.
$$

The page evaluates

$$
\theta_{next}=\theta+\Delta t\frac{P-k\theta}{C}
$$

with a fixed $\Delta t=0.5\ \text{s}$ for 1201 samples over
$0\le t\le600\ \text{s}$. It reports the sample at the marker. The temperature
is $T=T_{amb}+\theta$. The equilibrium is
$\theta^*=P/k$, $T^*=T_{amb}+P/k$. The finite-step result is not an exact
solution.

The model has one lumped state, a linear loss, constant ambient, and constant
parameters. It has no spatial temperature variation, transport delay, heater
saturation, sensor lag, noise, or controller. The temperature is reported in
absolute degrees Celsius; the equilibrium shift above ambient and the absolute
temperature are different quantities.

## Display

The pinned figure combines a lumped-zone schematic with a
temperature-versus-time graph. The graph shows:

- time 0–600 s and temperature 0–60 °C on fixed axes;
- the ambient line at 10 °C and the equilibrium line $T^*$;
- the model curve;
- a dashed tangent at the marker; and
- a vertical marker and dot.

Readouts: temperature at marker, rise above ambient, loss, net power, rate, and
equilibrium. The caption and accessible description repeat the marker values;
the live region announces the model summary.

## Evidence and tests

The deterministic model tests cover:

- model identity, version, defaults, limits, and presets;
- sample count and fixed time step;
- the opening values, equilibrium, and unit relationships;
- equilibrium start, heater-off cooling, strong loss, half power, and the
  effect of thermal mass;
- the ambient offset in absolute temperature;
- marker sampling; and
- deterministic behavior, non-mutation, and invalid-input fallback.

The page tests cover offline/no-network/no-AI behavior, labelled controls, the
readout table, accessible SVG title and description, the live region, the pin
control, script order, the no-script fallback, and no duplicate ids. The full
learner test command includes this model test.

## Boundaries

This is a concept experiment for Chapter 4. It does not model a real greenhouse,
a distributed heater, nonlinear/radiative loss, heater limits, sensor dynamics,
delay, noise, or a controller. It does not choose a controller or score a
reader. The book's static Figure 4.2 works without the page.
