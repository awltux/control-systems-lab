# Figure Lab 3.2 — Feedback and feedforward

| Field | Value |
|---|---|
| Model ID | `fig-3.2` |
| Version | `0.1.0` |
| Title | Feedback and feedforward |
| Book figure | Chapter 3, Figure 3.2 |
| Page | `figure-labs/03.2-feedforward/index.html` |
| Model type | Static topology check, not a dynamic simulation |

## Purpose

Let the reader switch the information paths in the Figure 3.2 greenhouse
example and see which paths are active, whether the known door disturbance is
covered, what remains for feedback, and the warnings. The static topology is:

- a temperature feedback loop: reference temperature, comparator, controller,
  actuator/heater, plant/greenhouse, output temperature, temperature sensor,
  and measurement;
- a load disturbance: the door opening;
- a door-state sensor measuring that disturbance; and
- a feedforward block from the door state to the actuator/plant input.

The page is a topology check. It does not simulate a time response, choose a
controller gain, or add a controller rule. It never claims that a controller
action has occurred or that the greenhouse has reached a new steady state.

## Controls

- **Temperature feedback:** on or off. Off removes the temperature
  measurement from the comparator, so there is no feedback correction.
- **Door-state feedforward:** on or off. It can act only when the door state is
  also measured.
- **Door state measured:** on or off. When off, the feedforward path has no
  input, is inactive, and gets a warning.
- **Feedforward sign:** Correct (the action opposes the door opening) or
  Reversed (the action adds to the door disturbance instead of opposing it).
- **Presets:** Figure 3.2, Feedback only, Feedforward only, Both paths, Door
  not measured, and Reversed sign.
- **Reset:** returns to the Figure 3.2 preset.
- **Pin image to top:** toggles a sticky live SVG while the controls scroll
  beneath it. The button becomes “Unpin image”; the same SVG remains in view
  with its pin control.

The page shows the active paths, the feedforward action and door coverage, the
known door disturbance covered check, what remains for feedback, the warnings,
a detailed status paragraph, a concise message, and a visible diagram caption.
The checklist and warning text are the readouts; colour is never the only cue.

## State model

`feedbackActive` equals the feedback setting. The feedforward path is
`feedforwardActive` only when feedforward is on **and** the door state is
measured. If feedforward is on but the door is not measured,
`feedforwardBlocked` is true and the path is inactive.

`activePaths` contains `"feedback"` when feedback is active and
`"feedforward"` when the feedforward path has an input. A reversed-sign
feedforward is still an active path in this list: it acts, but it acts in the
wrong direction. `feedforwardCorrectAction` is true only for an active path
with the correct sign; `feedforwardReversedAction` is true only for an active
path with the reversed sign.

The door disturbance is:

- `doorDisturbance.known` — the door state is measured;
- `doorDisturbance.covered` — the feedforward path is active and its sign is
  correct;
- `doorDisturbance.worsened` — the feedforward path is active and its sign is
  reversed;
- `doorDisturbance.leftToFeedback` — the door is not covered and feedback is
  on;
- `doorDisturbance.uncorrected` — the door is not covered and feedback is
  off.

What remains for feedback:

- when the door is covered: other unmeasured disturbances and model error;
- when the door is not covered: the door opening, which feedback corrects
  after it affects the greenhouse, plus other disturbances and model error;
- when feedback is off: the remaining effects are uncorrected rather than
  handed to feedback;
- when the feedforward sign is reversed: the feedback path also has to remove
  the extra feedforward action that adds to the door disturbance.

The Figure 3.2 preset has feedback on, feedforward on, the door measured, and
the correct sign. The door disturbance is covered, and feedback remains the
fallback for other disturbances and model error.

## Warnings

The page issues warnings in these cases, in this order:

1. Feedback is off, so there is no feedback correction.
2. Feedforward is configured but the door state is not measured, so the path
   has no input and is inactive.
3. Feedforward is active with the reversed sign, so its action adds to the
   door disturbance rather than opposing it.
4. The door state is measured but feedforward is off, so the door opening is
   not handled by feedforward.
5. No path is active: feedback is off and feedforward has no active input.

The Figure 3.2 preset has no warnings. A reversed sign is warned about only
when the feedforward path is active; when the path is off or has no door
input, the path warning is the relevant one, because there is no active
feedforward action to add to the disturbance.

## Model API

The UMD module exports:

`MODEL_ID`, `VERSION`, `TITLE`, `FEEDFORWARD_SIGNS`, `COMPONENTS`, `DEFAULTS`,
`PRESETS`, `normalizeSettings(input)`, and `analyze(input)`.

- `FEEDFORWARD_SIGNS` is `correct`, `reversed`.
- `COMPONENTS` lists the static greenhouse elements: Reference temperature,
  Comparator, Controller, Actuator/heater, Plant/greenhouse, Output
  temperature, Temperature sensor, Measurement, Door opening (load
  disturbance), Door-state sensor, and Feedforward block.
- `normalizeSettings` accepts
  `{ feedback, feedforward, doorMeasured, feedforwardSign }`, falls back item
  by item, accepts boolean strings and `0`/`1`, treats other values as
  invalid, and never mutates its input.
- `analyze` returns `settings`, `activePaths`, `paths`, `feedbackActive`,
  `feedforwardActive`, `feedforwardConfigured`, `feedforwardBlocked`,
  `doorMeasured`, `feedforwardSign`, `feedforwardSignCorrect`,
  `feedforwardSignReversed`, `feedforwardCorrectAction`,
  `feedforwardReversedAction`, `doorDisturbanceKnown`, `doorDisturbanceCovered`,
  `doorDisturbanceWorsened`, `disturbanceCovered`, `doorDisturbance`,
  `whatRemainsForFeedback`, `checks`, `warnings`, `statusParts`, `status`, and
  `message`.

Additional result details:

- `paths.feedback` has `key`, `label`, `active`, and `detail`.
- `paths.feedforward` has `key`, `label`, `active`, `configured`, `blocked`,
  `hasInput`, `sign`, `signCorrect`, `signReversed`, `effective`, `action`,
  and `detail`. `action` is `off`, `blocked`, `opposes the door opening`, or
  `adds to the door disturbance`.
- `activePaths` is an array of the active path keys. A reversed-sign
  feedforward can be in the array while `feedforwardCorrectAction` is false.
- `doorDisturbance` contains `known`, `covered`, `worsened`, `leftToFeedback`,
  `uncorrected`, and `statement`. `statement` repeats
  `whatRemainsForFeedback`.
- `checks` contains `topologyOnly`, `dynamicSimulation`,
  `timeResponseModeled`, `controllerGainsModeled`, `controllerHasActed`, and
  `newSteadyStateClaimed` (all fixed flags), plus the path, sign, and
  disturbance booleans listed above.
- `statusParts` separates `feedback`, `feedforward`, `door`, `coverage`,
  `remainingForFeedback`, and `topology`.
- `warnings` is the ordered warning list described above.
- `message` is the concise summary used for the polite live region.

## Presets

| Preset key | Label | Feedback | Feedforward | Door measured | Sign |
|---|---|---|---|---|---|
| `figure` | Figure 3.2 | on | on | yes | correct |
| `feedbackOnly` | Feedback only | on | off | yes | correct |
| `feedforwardOnly` | Feedforward only | off | on | yes | correct |
| `both` | Both paths | on | on | yes | correct |
| `doorNotMeasured` | Door not measured | on | on | no | correct |
| `reversedSign` | Reversed sign | on | on | yes | reversed |

- **Figure 3.2** is the default and its settings are the frozen `DEFAULTS`
  object.
- **Feedback only** keeps the door-state sensor present and measured, but
  turns feedforward off. The door opening is left to feedback.
- **Feedforward only** turns feedback off and keeps the feedforward path on
  with the door measured and the correct sign. The known door disturbance is
  covered; other disturbances and model error are uncorrected.
- **Both paths** has the same active topology as Figure 3.2. It is listed
  separately so both paths can be named explicitly; the two presets differ in
  label and description only.
- **Door not measured** keeps feedforward on but removes the door
  measurement. The feedforward path has no input and is inactive; the door
  opening is left to feedback, and a warning is issued.
- **Reversed sign** keeps both paths active and the door measured, but
  reverses the feedforward sign. The feedforward action adds to the door
  disturbance instead of opposing it; a warning is issued.

## Figure parity

The Figure 3.2 preset matches the static example: temperature feedback,
door-state feedforward, the door measured, and the correct feedforward sign.
The page shows the reference temperature, comparator, controller,
actuator/heater, plant/greenhouse, output temperature, temperature sensor,
measurement, door opening as the load disturbance, door-state sensor, and
feedforward block, with the feedforward path entering the actuator/plant
input.

The feedback-only, feedforward-only, both-paths, door-not-measured, and
reversed-sign presets are topology comparisons. They do not add a controller
gain, a controller rule, a time response, or a new steady state. Showing the
door opening as a disturbance and the feedforward block as driving the
actuator/plant input follows the static example; the reversed-sign and
door-not-measured warnings make the information limits explicit.

## Deliberate limitations

- This is a static topology check, not a simulation. It does not calculate
  greenhouse temperature, actuator effort, settling time, overshoot, or any
  other time response.
- The controller is a block only. No controller gain or controller rule is
  chosen.
- Feedforward can cover only the measured door disturbance. Feedback remains
  necessary for other disturbances and model error, even when feedforward is
  active.
- A reversed feedforward sign makes the known door disturbance worse, but the
  page does not quantify the worsened temperature; feedback must remove the
  resulting error if it is active.
- If the door state is not measured, the page does not invent a feedforward
  action: the path is inactive and the page warns.
- There is no scored practice, answer key, or AI mentor for this page.

## Accessibility and offline behaviour

- Feedback, feedforward, and door measurement are labelled checkboxes; the
  feedforward sign is a native radio group; presets and reset are buttons.
- Every readout is text: active-path checks, coverage, what remains for
  feedback, warnings, a detailed status, and a concise message. The diagram
  uses text labels and path colours with distinct labels, so colour is not the
  only cue.
- The live SVG has a `<title>`, a dynamic `<desc>`, text labels, and a visible
  caption. `#live-summary` is a debounced polite live region announcing the
  result message.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed` and
  keeps the same SVG in view.
- The page uses the shared stylesheet and shared UI helper. It makes no
  network request, uses no remote fonts or scripts, stores nothing, and makes
  no AI call. It opens from `file://`.
- Without JavaScript it shows a no-script notice; the static figure remains
  the fallback. The layout has no horizontal overflow at 320–390 CSS px.
- Nothing is committed, and no README, package manifest, shared design file,
  existing lab, or book file is changed by this experiment.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/03.2-feedforward/tests/model.test.js
```

The tests cover model identity, defaults, the Figure preset, every preset,
feedback-only, feedforward-only, both-paths, door-not-measured, reversed-sign,
active-path and coverage logic, what remains for feedback, warnings, invalid
booleans and signs, non-mutation, determinism, the absence of controller gains
or dynamic claims, offline/no-network/no-storage/no-AI rules, labelled
controls, readouts, the polite live region, the pin control, the diagram title
and description, and the page’s explicit topology limits.
