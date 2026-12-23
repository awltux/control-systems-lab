# Figure Lab 5.1 — Complex numbers as magnitude and phase

| Field | Value |
|---|---|
| Model ID | `fig-5.1` |
| Version | `0.1.0` |
| Title | Complex numbers as magnitude and phase |
| Book figure | Chapter 5, Figure 5.1 |
| Page | `figure-labs/05.1-complex-plane/index.html` |
| Model type | Static complex-plane representation |

## Purpose

Let the reader see a complex number as a point, read its magnitude and phase,
and see the 90° rotation caused by multiplication by `j`. The page is an
optional figure experiment, not a frequency-response, Laplace, or controller
model.

The default is `z = 3 + 2j`: magnitude `√13 ≈ 3.606`, phase about `33.69°`,
quadrant I, and `jz = -2 + 3j`.

## Controls

| Control | Range | Default | Effect |
|---|---:|---:|---|
| Real part `a` | −5 to 5, step 0.1 | 3 | Horizontal component of `z`. |
| Imaginary part `b` | −5 to 5, step 0.1 | 2 | Vertical component of `z`. |

Presets: Figure 5.1, `1 + j`, `-2 + j`, `1 - j`, and `2j`. Reset returns to
Figure 5.1.

## Model

The model reports:

- rectangular form `z = a + jb`;
- magnitude `√(a² + b²)`;
- phase `atan2(b, a)` in degrees, in the range −180° to 180°;
- quadrant or axis label;
- polar form `|z| ∠ φ`;
- the rotated vector `jz = −b + ja`; and
- the conjugate `a − jb` (used in the model's checks).

At the origin `(0, 0)`, the magnitude is 0 and the phase is undefined/null. The
page does not invent a direction. On an axis the phase is reported correctly:
positive real 0°, positive imaginary 90°, negative real 180°, and negative
imaginary −90°.

The model is deterministic, clamps out-of-range or invalid numeric input, and
never mutates its input. It does not add time, frequency response, a transfer
function, or a controller.

## Display and accessibility

The pinned SVG shows the complex plane with the positive ends of the axes
labelled **Re** (horizontal) and **Im** (vertical), arrowheads on those positive
ends, and a **0** at the origin. It also shows the vector `z`, the rotated vector
`jz`, a phase arc, and the numeric readouts. The caption and accessible
description repeat the axis and key values. The live region announces the model
summary. Controls are labelled, the preset and reset are native buttons, and the
pin control uses `aria-pressed`. The page has a no-script fallback and works from
`file://`.

## Tests

```powershell
node --test figure-labs/05.1-complex-plane/tests/model.test.js
```

The tests cover model identity/defaults, magnitude and phase in all quadrants,
axes, the origin, `jz`, presets, clamping, determinism/non-mutation, offline/
no-network/no-storage/no-AI rules, labelled controls, readouts, the live region,
the pin control, the SVG title/description, the Re/Im end labels with arrowheads
and origin 0, and no duplicate ids.

## Boundaries

This is a representation of a complex number as a vector. It is not a transfer
function, a frequency-response plot, a Laplace-transform calculator, or a
controller. The phase convention is −180° to 180°.
