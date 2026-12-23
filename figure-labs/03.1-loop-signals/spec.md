# Figure Lab 3.1 — The motor loop and its signals

| Field | Value |
|---|---|
| Model ID | `fig-3.1` |
| Version | `0.1.0` |
| Title | The motor loop and its signals |
| Book figure | Chapter 3, Figure 3.1 |
| Page | `figure-labs/03.1-loop-signals/index.html` |
| Model type | Signal snapshot plus a separate illustrative fixed-parameter time view |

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

The upper diagram is a signal snapshot and the static values remain fixed:
actual speed 900 rpm and physical shortfall 100 rpm in every comparison mode
and fault selection. A separate time view below it is an illustrative fixed-
parameter closed-loop model. It starts from the same 900 rpm snapshot, uses a
fixed controller and first-order motor, and injects the selected fault at
t = 2.0 s. That time view is not a controller design and does not change the
snapshot values.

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
- **Pin image to top:** toggles a sticky live SVG for the signal-snapshot
  diagram while the controls scroll beneath it. The button becomes “Unpin
  image”; the same SVG remains in view with its pin control. The separate time
  view below is not pinned.

All controls also update the time view. The time view is illustrative; it does
not replace or change the snapshot values.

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

All fault modes keep the **snapshot** actual speed at 900 rpm and the physical
shortfall at 100 rpm. In rpm mode, a corrupted tachometer measurement is
converted back to its equivalent rpm for display (920 rpm for noise, 950 rpm
for bias). In the static diagram, a load disturbance and an actuator bias are
entry points only; the separate time view uses illustrative magnitudes for
them.

When the loop is open, the observability of every fault is `none`. Feedback
can show the speed through the tachometer, but it cannot distinguish a true
shortfall from a tachometer corruption or an unmeasured plant/actuator fault.
The status text states what the controller sees, what is physical, where the
selected fault enters, and what feedback can and cannot distinguish.

## Illustrative time view

The time view is a separate `time-model.js` UMD module. It uses the static
model's normalized settings and a fixed illustrative loop:

| Parameter | Illustrative value |
|---|---|
| Initial speed | 900 rpm |
| Reference | 1000 rpm / 10.0 V |
| Controller drive offset | 20 V |
| Feedback gain | 0.5 V/V in the Volts comparison; 0.005 V/rpm in the RPM comparison |
| Motor gain | 50 rpm/V |
| Motor time constant | 0.8 s |
| Load disturbance step | 50 rpm equivalent at t = 2.0 s |
| Actuator bias | +0.5 V drive at t = 2.0 s |
| Tachometer noise | +0.2 V pulse for 0.2 s at t = 2.0 s |
| Tachometer bias | +0.5 V step at t = 2.0 s |

The simulation samples 0–6 s at 0.02 s per point (301 points). In closed loop
the controller uses the selected comparison unit; in open loop it uses the
fixed 20 V drive and no measurement is returned. The graph shows four
measurement points in separate lanes: actual speed, tachometer output,
measurement at the summing junction, and error. A vertical line and banner mark
the selected fault entry at t = 2.0 s, and the banner names the entry point
(plant, tachometer, or actuator). With no fault selected, no line is drawn.

The curve starts before the fault, so the static snapshot and the time view
are different representations: the snapshot shows the selected fault present;
the time view starts from the same 900 rpm speed before it enters at 2.0 s.
The time view is illustrative and is not a controller design.

## Model API

The static UMD module exports:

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
- `checks` contains booleans describing the static model, including
  `snapshotOnly` (true), `dynamicSimulation` (false for this static model),
  `controllerHasActed` (false), `newSteadyStateClaimed` (false),
  `closedLoop`, `measurementPathPresent`, `errorFormed`, `unityComparison`,
  `nonUnityComparison`, fault-entry flags, `controllerCanObserveFault`, and
  `feedbackCanDistinguishFault` (false). These flags do not describe the
  separate time model.
- `warnings` lists open-loop, fault-entry, and measurement-corruption limits.
- `statusParts` splits the status into `controllerSees`, `physical`,
  `faultEntry`, `feedbackLimit`, and `snapshot`.
- `message` is the concise summary used for the polite live region.

The time UMD module (`fig-3.1-time`) exports `MODEL_ID`, `VERSION`, `TITLE`,
`EVENT_TIME`, `DURATION`, `DT`, `ILLUSTRATIVE`, `FAULT_EVENTS`, and
`simulate(input)`. The result contains `settings`, `eventTime`, `event`,
`eventLabel`, `samples` (301 points), `finalSample`, `message`,
`illustrativeValues`, and `illustrative: true`.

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
and the readout table are lab extensions of the snapshot. The separate time
view is a further lab extension: it adds a fixed, clearly labeled
controller/motor response and illustrative fault magnitudes so the paths can
be seen over time. It is not a controller design and does not alter the static
snapshot.

## Deliberate limitations

- The signal diagram is a static snapshot; its actual speed and 100 rpm
  shortfall do not change with loop, comparison, or fault selection.
- The controller is a block only in the snapshot diagram. The time view uses
  fixed illustrative controller and motor parameters, not a controller design.
- The time view's load and actuator magnitudes are illustrative, not measured
  or specified by the static example.
- Tachometer noise and bias are illustrative fixed values, not a noise model
  or a stochastic process. The time view uses a 0.2 s pulse for the noise
  sample and a step for the bias.
- Feedback cannot separate a true speed shortfall from a corrupted
  measurement or an unmeasured plant/actuator effect. The page says so
  explicitly rather than presenting the tachometer reading as the truth.
- The time view is a demonstration of measurement points; it is not a
  validated model of a real motor or a controller design.
- There is no scored practice, answer key, or AI mentor for this page.

## Accessibility and offline behaviour

- Loop and comparison are native radio groups with visible labels and help
  text; the fault is a labelled `<select>`; presets and reset are buttons.
- Every readout has a visible label and unit. The status box gives the
  controller view, a check list, warnings, a detailed status, and a concise
  message.
- The snapshot SVG has a `<title>`, a dynamic `<desc>`, text labels, arrows,
  and a fault-entry highlight that is never the only cue. The diagram caption
  repeats the key comparison and the snapshot limit.
- The time-view SVG has its own `<title>` and dynamic `<desc>`, four labelled
  lanes, fixed axes with units, a fault-entry banner, a vertical event line,
  and a visible caption. Its event banner names the entry point, so the
  injection is not encoded by color alone.
- `#live-summary` is a debounced polite live region announcing both the
  snapshot result and the time-view result.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed` and
  keeps the same SVG in view.
- The page uses the shared stylesheet and shared UI helper. Its only local
  style is for the fault select, which the shared stylesheet does not cover.
- The page makes no network request, uses no remote fonts or scripts, stores
  nothing, and makes no AI call. It opens from `file://`.
- Without JavaScript it shows a no-script notice; the book’s static figure
  remains the fallback. The layout has no horizontal overflow at 320–390 CSS
  px.
- The time view is an illustrative fixed-parameter model; its controller and
  motor parameters are not a design recommendation.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/03.1-loop-signals/tests/model.test.js
node --test figure-labs/03.1-loop-signals/tests/time-model.test.js
```

The tests cover the static model identity, constants, defaults, the Figure
preset, both comparison modes, the open loop, every fault, invalid input and
non-mutation, determinism, the full preset set, offline/no-network/no-storage/
no-AI rules, labelled controls, readouts, the polite live region, the pin
control, the diagram title and description, and the page’s snapshot/time-view
distinction. The time-model tests cover the event time, four fault paths,
tachometer noise pulse versus bias step, load and actuator effects, the rpm
comparison, open loop, deterministic samples, and the illustrative boundary.
