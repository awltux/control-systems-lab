# Figure Lab 4.1 — Tank balance

| Field | Value |
|---|---|
| Model ID | `fig-4.1` |
| Version | `0.1.0` |
| Title | Tank balance |
| Book figure | Chapter 4, Figure 4.1 |
| Page | `figure-labs/04.1-tank-balance/index.html` |
| Model type | Illustrative deterministic finite-step balance |

## Purpose

Let the reader see a rate and an accumulation in a single-state tank. The
reader can change the tank area, inflow, linear leak, initial level, and time
marker; the tank level, leak, net flow, rate, and equilibrium update together.
The static book figure remains the primary explanation. This page is an optional
figure experiment, not a scored practice app or a measured tank.

The opening values are:

- tank cross-section $A=2.0\ \text{m}^2$;
- initial level $h_0=0.10\ \text{m}$;
- inflow $q_{in}=8\ \text{L/s}=0.008\ \text{m}^3/\text{s}$;
- leak $q_{out}=k h$ with $k=0.020\ \text{m}^2/\text{s}$;
- initial leak $2\ \text{L/s}$, net inflow $6\ \text{L/s}$, rate
  $3\ \text{mm/s}$;
- equilibrium $h^*=q_{in}/k=0.40\ \text{m}$.

## Controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Tank area $A$ | 1.0–4.0 m², step 0.1 | 2.0 | Changes the rate for a given net flow; does not change the equilibrium level. |
| Inflow $q_{in}$ | 0–16 L/s, step 0.5 | 8 | Adds volume; changes the equilibrium level. |
| Leak coefficient $k$ | 0.020–0.050 m²/s, step 0.001 | 0.020 | Determines $q_{out}=kh$ and the equilibrium. |
| Initial level $h_0$ | 0–0.80 m, step 0.01 | 0.10 | Sets the starting state and the initial direction. |
| Time marker | 0–300 s, step 1 | 0 | Selects the instant shown on the tank, graph, and readouts. |

Presets: **Figure 4.1**, **At equilibrium**, **Inflow off**, **High inflow**,
and **Strong leak**. **Reset** returns to Figure 4.1.

## Model

The balance is

$$
A\frac{dh}{dt}=q_{in}-kh,
$$

or

$$
\frac{dh}{dt}=\frac{q_{in}-kh}{A}.
$$

The page converts L/s to m³/s, evaluates

$$
h_{next}=h+\Delta t\frac{q_{in}-kh}{A}
$$

with a fixed $\Delta t=0.5\ \text{s}$ for 601 samples over
$0\le t\le300\ \text{s}$, and reports the sample at the chosen marker. The leak
and rate at sample $n$ are computed from $h_n$; the value is then advanced. This
is a finite-step illustration, not an exact solution. The equilibrium is
$h^*=q_{in}/k$.

The model has one state, $h$. It assumes constant cross-section, a well-mixed
tank, a linear leak over the modeled range, no overflow or evaporation, no other
outlet, no sensor lag, and no controller. A real hole or valve may have a
nonlinear flow law; that is a stated limitation, not a hidden feature of this
page.

## Display

The pinned figure combines a tank schematic with a level-versus-time graph. The
tank water level and all readouts are at the time marker. The graph shows:

- time 0–300 s and level 0–0.9 m on fixed axes;
- the model curve;
- the equilibrium line $h^*$;
- a dashed tangent at the marker; and
- a vertical marker and dot.

Readouts: level at marker, leak flow, net flow, rate, and equilibrium. The
caption and accessible description repeat the marker values; the live region
announces the model summary.

## Evidence and tests

The deterministic model tests cover:

- model identity, version, defaults, limits, and presets;
- sample count and the fixed time step;
- the opening values and equilibrium;
- zero net flow at an equilibrium start;
- inflow-off draining, an initial level above equilibrium, and strong leaks;
- the effect of area on rate but not on equilibrium;
- marker sampling and unit conversion; and
- deterministic behavior, non-mutation, and invalid-input fallback.

The page tests cover offline/no-network/no-AI behavior, labelled controls, the
readout table, accessible SVG title and description, the live region, the pin
control, script order, the no-script fallback, and no duplicate ids. The full
learner test command includes this model test.

## Boundaries

This is a concept experiment for Chapter 4. It does not model a real tank's
geometry, nonlinear leak, overflow, sensor, noise, delay, or controller. It
does not choose a design or score a reader. The book's static Figure 4.1 works
without the page.
