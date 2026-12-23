# Figure Lab 12.1 — The first-order step response

| Field | Value |
|---|---|
| Model ID | `fig-12.1` |
| Version | `0.1.0` |
| Title | The first-order step response |
| Book figure | Chapter 12, Figure 12.1 |
| Book chapter | `control-systems-book/chapters/12-first-order-dynamics/` |
| Source app | App 12.1 v0.1.0 — First-Order Time Constant |
| Page | `figure-labs/12.1-first-order-step-response/index.html` |

## Purpose

Let the reader see why a first-order step response is described by one final
change and one time scale. The page adds a normalised view, an absolute view,
the initial tangent, the final-change line, the 63.2% and 95% landmarks, and a
movable time marker to the analytic model already used by App 12.1 v0.1.0.

This is an optional concept experiment, not a scored practice surface. The
scored exploration and prediction tasks remain in App 12.1. `K` is the plant's
steady-state gain, not a controller gain; no controller or controller tuning is
modeled.

## Controls

- **View:** Normalised (`y/(Ku)` against `t/τ`) or Absolute (`y` against `t` in
  seconds).
- **Steady-state gain K:** 0.5–2.5, step 0.1. Shown only in Absolute.
- **Step size u:** 0.5–2.0, step 0.1. Shown only in Absolute.
- **Time constant τ:** 1–8 s, step 0.5. Shown only in Absolute.
- **Marker at t/τ:** 0–5, step 0.1. Visible in both views; the absolute time is
  reported in the Absolute view.
- **Show:** initial tangent, final-change line, 63.2%/95% landmarks, and the
  current time marker.
- **Presets:** Figure 12.1, App 12.1 example, Double K, Double u, and Slow
  process.
- **Reset:** returns to the Figure 12.1 preset.
- **Pin image to top:** toggles a sticky live plot while the controls scroll
  beneath it; the button becomes “Unpin image” and returns the plot to normal
  flow.

All visible sliders update the live image and readouts immediately. In the
Normalised view the K, u and τ fields are hidden, the plot subtitle does not
print their values, and only the normalised fraction readout remains. Their
absolute-value rows (final change, marker time, output at marker, 95% time and
pole) are hidden until the Absolute view is selected. The absolute-only
presets (App 12.1 example, Double K, Double u, and Slow process) are also
hidden in Normalised; the Figure 12.1 preset and reset remain. The page does
not score predictions or generate official exercises.

## Model

The model is the zero-initial first-order step response from App 12.1:

`y(t) = K u (1 - exp(-t / tau))`, with one pole at `-1/tau`.

The lab's model wrapper does not duplicate the calculation. It loads the App
12.1 v0.1.0 UMD model and uses its `finalValue`, `fractionAtTime`, and
`timeToFraction` functions. The normalised view uses
`y/(Ku) = 1 - exp(-t/tau)` and the axes `t/τ = 0…5`, `y/(Ku) = 0…1`. The
absolute view uses `y` with fixed axes derived from the full control ranges:
`t = 0…40 s` (five times the maximum τ) and `y = 0…5.0` (maximum K times
maximum u). Changing K, u or τ therefore moves the curve inside a fixed frame
rather than rescaling the frame.

Constants:

- `1 - exp(-1) = 63.2121%` at `t = tau`;
- `1 - exp(-3) = 95.0213%` at `t = 3 tau`;
- `-ln(0.05) = 2.995732...`, the exact 95% multiple.

The lab uses the 3τ landmark because the book and Figure 12.1 use it as the
convenient 95% reading; it also reports the exact 95% time.

## Model API

The UMD module exports `MODEL_ID`, `VERSION`, `TITLE`, `SOURCE_APP`, `VIEWS`,
`LIMITS`, `DEFAULTS`, `ABSOLUTE_AXIS`, `PRESETS`, `FRACTION_AT_TAU`,
`FRACTION_AT_THREE_TAU`, `TIME_95_MULTIPLE`, `normalizeSettings(input)`, and
`analyze(input)`.

`analyze` returns:

- `modelId`, `version`, `title`, `sourceApp`;
- normalized `settings`, `view`, `finalChange`;
- `marker` (`tauMultiple`, `time`, `fraction`, `value`);
- `landmarks` at `tau`, `threeTau`, and the exact `ninetyFive` time;
- `time95`;
- `tangent` (`slope`, `endTime`, `endValue`);
- 121 `curve` points with `tauMultiple`, `t`, `fraction`, and `value`;
- `xMax`, `yMax` for the selected view: `5` and `1` in Normalised, and the
  fixed `40` s and `5.0` output units in Absolute;
- `message`.

## Presets

| Key | Label | View | K | u | τ | Purpose |
|---|---|---|---:|---:|---:|---|
| `figure` | Figure 12.1 | normalised | 1.0 | 1.0 | 1.0 | The static normalised shape |
| `appExample` | App 12.1 example | absolute | 2.0 | 1.5 | 4.0 | The practice app's example |
| `doubleGain` | Double K | absolute | 2.0 | 1.0 | 1.0 | Height scales with gain |
| `doubleStep` | Double u | absolute | 1.0 | 2.0 | 1.0 | Height scales with step |
| `slow` | Slow process | absolute | 1.0 | 1.0 | 6.0 | Timing changes; height does not |

## Figure parity and deliberate differences

The static Figure 12.1 is the normalised curve with the final-change line, the
initial tangent, and the 63.2% and 95% landmarks. The Figure 12.1 preset follows
that same normalised view, parameters, line, tangent, and landmarks. The lab
adds toggles and a current-time marker at `t = τ`; that marker is a lab control,
not a mark in the static figure. The absolute view, its fixed 0–40 s and 0–5.0
axes, the App 12.1 example preset, the double-height presets, and the pole
readout are lab extensions.

The lab also links to App 12.1 for the scored practice tasks; it does not
replace or alter that app.

## Accessibility and offline behaviour

- Every slider has a visible label, a numeric output, and a help sentence.
- The view is a native radio group; each show option is a labelled checkbox.
- The live SVG has a title, description, text labels, and a linear curve; no
  information is conveyed by colour alone.
- `#diagram-caption` gives a visible explanation and `#live-summary` is a
  debounced polite live region. The readout table gives the same values in text.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed`.
  The pinned image is the same live SVG, not a copy.
- The page uses no network calls, remote fonts, remote scripts, `fetch`,
  storage, or AI. It works from `file://`.
- Without JavaScript it shows a no-script notice; the static figure remains the
  fallback.

## Boundaries

This is an optional concept experiment for one linear, time-invariant,
first-order step response with zero initial output. It has no noise, delay,
saturation, nonlinearity, second time constant, controller, or design task. It
is not a scored practice item and does not replace App 12.1 or the chapter.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/12.1-first-order-step-response/tests/model.test.js
```

The tests cover the model identity and API, formula and landmark values,
parity with App 12.1, normalised/absolute behaviour, fixed absolute axes across
the full parameter range, K/u height scaling, τ timing scaling, exact and
approximate 95% points, tangents, invalid-input fallbacks, presets, the hidden
Normalised parameter controls and absolute readouts, offline/no-network/
no-storage/no-AI constraints, pinned image structure, and accessible controls.
