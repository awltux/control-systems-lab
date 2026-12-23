# Figure Lab 3.1 — The motor loop and its signals

| Field | Value |
|---|---|
| Model ID | `fig-3.1` |
| Version | `0.1.0` |
| Title | The motor loop and its signals |
| Book figure | Chapter 3, Figure 3.1 |
| Page | `figure-labs/03.1-loop-signals/index.html` |
| Model type | Signal snapshot, not a dynamic simulation |

## Purpose

Let the reader inspect one static snapshot of the Figure 3.1 motor speed
loop and see how the same physical shortfall appears in two different
comparison units. The fixed example is:

- reference speed 1000 rpm, scaled at 0.010 V/rpm to 10.0 V;
- actual speed 900 rpm, scaled by the tachometer at 0.010 V/rpm to 9.0 V;
- summing junction with the reference positive and the measurement negative;
- error 1.0 V when compared in volts, or 100 rpm when compared in rpm;
- controller shown as a block only, with no gain or controller rule chosen;
- drive actuator, motor/conveyor plant, load-torque disturbance entry, and
  tachometer noise entry.

The page is a signal snapshot. It never simulates a time response, predicts
that the controller has acted, or claims that the loop has reached a new
steady state. The physical shortfall remains 100 rpm in every comparison
mode and with every fault.

## Controls

- **Feedback path:** Closed or Open. Open removes the feedback/measurement
  path, so the controller receives no measurement and no error is formed.
- **Comparison units:** Volts (non-unity, compare 10.0 V and 9.0 V) or RPM
  (unity/comparable output units, compare 1000 rpm and 900 rpm).
- **Fault shown:** No fault, Load-torque disturbance, Tachometer noise
  (+0.2 V sample), Tachometer bias (+0.5 V), or Actuator bias.
- **Presets:** Figure 3.1, Unity comparison, Open loop, Tachometer noise,
  Tachometer bias, Actuator bias, and Load disturbance.
- **Reset:** returns to the Figure 3.1 preset.
- **Pin image to top:** toggles a sticky live SVG while the controls scroll
  beneath it. The button becomes “Unpin image”; the same SVG remains in view
  with its pin control.

The readout table shows reference speed, reference voltage, plant output
(actual speed), tachometer output, measurement, error, control, actuator
output, load disturbance, tachometer noise, tachometer bias, and the physical
shortfall, with a unit column. Control and actuator output are deliberately
“Not specified” because the controller is only a block.

## State model

The snapshot is fixed; the controls select a view or a fault entry.

| Quantity | Volts mode | RPM mode |
|---|---:|---:|
| Reference | 10.0 V | 1000 rpm |
| Plant output (actual speed) | 900 rpm | 900 rpm |
| Tachometer output | 9.0 V | 9.0 V |
| Measurement at the summing junction | 9.0 V | 900 rpm |
| Error | 1.0 V | 100 rpm |
| Physical shortfall | 100 rpm | 100 rpm |

`unity` is true for the rpm comparison and false for the volts comparison.
In volts mode the error is 1.0 V because the comparison uses the non-unity
0.010 V/rpm scale. In rpm mode the error is 100 rpm because the reference and
measurement are compared in comparable output units. Neither mode changes the
actual speed.

If the loop is open, no measurement is returned and no error is formed. The
tachometer output and the 100 rpm physical shortfall are still present; the
controller simply has no observation of them.

### Faults

Tachometer noise and bias are illustrative signal corruptions in the
measurement path with fixed magnitudes:

| Fault | Entry | Snapshot effect | Controller observability (closed loop) | Magnitude |
|---|---|---|---|---|
| `none` | — | No corruption | — | — |
| `loadDisturbance` | Plant | Actual speed remains 900 rpm; load torque is not measured | Indirect: only the resulting speed can be seen | Not specified |
| `tachometerNoise` | Measurement | +0.2 V sample: output 9.2 V, 920 rpm equivalent, error 0.8 V / 80 rpm | Direct: the corrupted measurement reaches the controller, but it cannot be distinguished from a true speed change | +0.2 V illustrative sample |
| `tachometerBias` | Measurement | +0.5 V bias: output 9.5 V, 950 rpm equivalent, error 0.5 V / 50 rpm | Direct: the corrupted measurement reaches the controller, but it cannot be distinguished from a true speed change | +0.5 V illustrative bias |
| `actuatorBias` | Actuator | Actual speed remains 900 rpm; bias is not measured | Indirect: only the resulting speed can be seen | Not specified |

All fault modes keep the actual speed at 900 rpm and the physical shortfall
at 100 rpm. In rpm mode, a corrupted tachometer measurement is converted back
to its equivalent rpm for display (920 rpm for noise, 950 rpm for bias). A
load disturbance and an actuator bias are entry points only; no magnitude or
time response is invented for them.

When the loop is open, the observability of every fault is `none`. Feedback
can show the speed through the tachometer, but it cannot distinguish a true
shortfall from a tachometer corruption or an unmeasured plant/actuator fault.
The status text states what the controller sees, what is physical, where the
selected fault enters, and what feedback can and cannot distinguish.

## Model API

The UMD module exports:

`MODEL_ID`, `VERSION`, `TITLE`, `LOOPS`, `COMPARISONS`, `FAULTS`,
`FAULT_INFO`, `FIXED`, `DEFAULTS`, `PRESETS`, `normalizeSettings(input)`, and
`analyze(input)`.

- `LOOPS` is `closed`, `open`.
- `COMPARISONS` is `volts`, `rpm`.
- `FAULTS` is `none`, `loadDisturbance`, `tachometerNoise`,
  `tachometerBias`, `actuatorBias`.
- `FIXED` holds the 1000 rpm reference, 900 rpm actual speed, 100 rpm
  physical shortfall, the two 0.010 V/rpm scales, 10.0 V and 9.0 V, and the
  illustrative +0.2 V noise and +0.5 V bias magnitudes.
- `normalizeSettings` falls back item by item for all three enumerations,
  treats booleans, numbers, and unknown strings as invalid, and never mutates
  its input.
- `analyze` returns `settings`, `loop`, `loopClosed`, `comparisonMode`,
  `unity`, `nonUnity`, `comparison`, `reference`, `actual`, `measurement`,
  `error`, `physicalShortfall`, `fault`, `faultInfo`, `faultEntry`,
  `faultObservable`, `faultDistinguishable`, `signals`, `checks`, `warnings`,
  `statusParts`, `status`, and `message`.

Additional result details:

- `reference` contains `{ value, unit, rpm, volts, scalingVoltsPerRpm, comparisonValue }`.
- `actual` contains `{ value, unit, rpm, sensorBaseVolts }`.
- `measurement` contains `connected`, `volts`, `rpm`, `value`, `unit`,
  `comparisonValue`, `noiseVolts`, `biasVolts`, and `corrupted`.
- `error` contains `present`, `value`, `unit`, `volts`, `rpm`,
  `referenceValue`, and `measurementValue`. When the loop is open, `present`
  is false and `value`, `volts`, and `rpm` are null.
- `physicalShortfall` contains `{ value, unit, rpm, referenceRpm, actualRpm }`.
- `faultInfo` extends the fault definition with `active`, `observability`
  (`none`, `direct`, or `indirect`), `observable`, `distinguishable`,
  `magnitude`, `magnitudeLabel`, and `note`.
- `checks` contains booleans including `snapshotOnly`, `dynamicSimulation`
  (always false), `controllerHasActed` (always false),
  `newSteadyStateClaimed` (always false), `closedLoop`,
  `measurementPathPresent`, `errorFormed`, `unityComparison`,
  `nonUnityComparison`, fault-entry flags, `controllerCanObserveFault`, and
  `feedbackCanDistinguishFault` (always false).
- `warnings` lists open-loop, fault-entry, and measurement-corruption limits.
- `statusParts` splits the status into `controllerSees`, `physical`,
  `faultEntry`, `feedbackLimit`, and `snapshot`.
- `message` is the concise summary used for the polite live region.

## Presets and the Figure 3.1 default

| Preset key | Label | Loop | Comparison | Fault |
|---|---|---|---|---|
| `figure` | Figure 3.1 | closed | volts | none |
| `unity` | Unity comparison | closed | rpm | none |
| `openLoop` | Open loop | open | volts | none |
| `tachometerNoise` | Tachometer noise | closed | volts | tachometerNoise |
| `tachometerBias` | Tachometer bias | closed | volts | tachometerBias |
| `actuatorBias` | Actuator bias | closed | volts | actuatorBias |
| `loadDisturbance` | Load disturbance | closed | volts | loadDisturbance |

The `figure` preset is the default and its settings are the frozen `DEFAULTS`
object. The fault presets stay closed and in volts mode; they are intended to
isolate the fault entry. The `unity` preset changes only the comparison to
rpm and the `openLoop` preset changes only the loop to open.

## Figure parity

The Figure 3.1 preset matches the static example described for this
experiment:

- reference 1000 rpm scaled at 0.010 V/rpm to 10.0 V;
- actual speed 900 rpm;
- tachometer scaling 0.010 V/rpm, giving 9.0 V;
- reference positive and measurement negative at the summing junction;
- a 1.0 V error in volts;
- a controller block with no chosen gain or rule;
- a drive actuator, motor/conveyor plant, load-torque disturbance entry, and
  tachometer noise entry.

The rpm comparison, the open-loop state, the tachometer-bias and
actuator-bias entry points, the fixed +0.2 V/+0.5 V illustrative magnitudes,
and the readout table are lab extensions. They do not add a controller gain,
a controller rule, a magnitude for the unmeasured faults, or a time response.

## Deliberate limitations

- This is a static signal snapshot, not a simulation. Actual speed and the
  100 rpm shortfall do not change with loop, comparison, or fault selection.
- The controller is a block only. Control and actuator output are not
  specified, and no controller action or new steady state is claimed.
- Tachometer noise and bias are illustrative fixed values, not a noise model
  or a stochastic process.
- A load disturbance and an actuator bias are entry points without a specified
  magnitude or time response.
- Feedback cannot separate a true speed shortfall from a corrupted
  measurement or an unmeasured plant/actuator effect. The page says so
  explicitly rather than presenting the tachometer reading as the truth.
- There is no scored practice, answer key, or AI mentor for this page.

## Accessibility and offline behaviour

- Loop and comparison are native radio groups with visible labels and help
  text; the fault is a labelled `<select>`; presets and reset are buttons.
- Every readout has a visible label and unit. The status box gives the
  controller view, a check list, warnings, a detailed status, and a concise
  message.
- The live SVG has a `<title>`, a dynamic `<desc>`, text labels, arrows, and
  a fault-entry highlight that is never the only cue. The diagram caption
  repeats the key comparison and the snapshot limit.
- `#live-summary` is a debounced polite live region announcing the result
  message.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed` and
  keeps the same SVG in view.
- The page uses the shared stylesheet and shared UI helper. Its only local
  style is for the fault select, which the shared stylesheet does not cover.
- The page makes no network request, uses no remote fonts or scripts, stores
  nothing, and makes no AI call. It opens from `file://`.
- Without JavaScript it shows a no-script notice; the book’s static figure
  remains the fallback. The layout has no horizontal overflow at 320–390 CSS
  px.
- Nothing is committed, and no README, package manifest, shared design file,
  existing lab, or book file is changed by this experiment.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/03.1-loop-signals/tests/model.test.js
```

The tests cover model identity, constants, defaults, the Figure preset, both
comparison modes, the open loop, every fault, invalid input and non-mutation,
determinism, the full preset set, offline/no-network/no-storage/no-AI rules,
labelled controls, readouts, the polite live region, the pin control, the
diagram title and description, and the page’s explicit snapshot limits.
