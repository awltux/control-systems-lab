# Figure Lab 2.2 — From need to testable requirement

| Field | Value |
|---|---|
| Model ID | `fig-2.2` |
| Version | `0.1.0` |
| Title | From need to testable requirement |
| Book figure | Chapter 2, Figure 2.2 |
| Book chapter | `control-systems-book/chapters/02-the-control-design-cycle/` |
| Page | `figure-labs/02.2-specification-ladder/index.html` |

## Purpose

Let the reader build a requirement ladder from a need to a measurable
requirement, a test specification, and a candidate solution, then check whether
the specification is measurable, testable, and complete enough for a
review-ready brief. The page is a process/checklist concept model, not a
greenhouse simulation. It does not model a plant, a controller, or a gain, and
it never requires choosing a controller or a gain.

## Controls

- **Requirement quality:** vague or measurable.
- **Acceptance evidence:** qualitative or quantitative.
- **Test-condition coverage:** normal operation, disturbance or door opening,
  cold start, sensor fault.
- **Constraints recorded:** budget, safety, maintenance.
- **Solution timing:** not chosen yet or a proposed solution.
- **Presets:** Figure 2.2, Vague need, Controller first, Review-ready brief.
- **Reset:** returns all controls to the Figure 2.2 preset.
- **Pin image to top:** toggles a sticky live ladder. While pinned, the ladder
  remains at the top of the viewport as the controls scroll beneath it; the
  button becomes “Unpin image” and returns the ladder to normal flow.

The live SVG shows the four ladder rungs, their status, the warnings list, and
the static side note that constraints and assumptions apply at every rung. The
Figure 2.2 preset explicitly shows that the solution has not been chosen.

## State model

The ladder has four rungs:

1. **Need** — the starting point, always stated.
2. **Measurable requirement** — needs a quantity, target, and condition.
3. **Test specification** — needs quantitative acceptance evidence and coverage
   of all four test conditions.
4. **Candidate solution** — records timing only: not chosen, proposed, or
   proposed prematurely.

The checks are:

| Check | Rule |
|---|---|
| `requirementMeasurable` | `requirementQuality === "measurable"` |
| `evidenceTestable` | `acceptanceEvidence === "quantitative"` |
| `coverageComplete` | all four test conditions are present |
| `constraintsComplete` | all three constraints are present |
| `prerequisitesComplete` | all four checks above are true |
| `solutionProposed` | `solutionTiming === "proposed"` |
| `prematureSolution` | `solutionProposed && !prerequisitesComplete` |
| `reviewReady` | `prerequisitesComplete && !prematureSolution` |

A missing solution is **not** a gap. A review-ready brief can have
`solutionTiming === "not-chosen"`. A proposed solution is premature only while
the ladder is incomplete. Once the ladder is ready, a proposal is a candidate
for comparison, not a selection. Review readiness never includes choosing a
controller or gain.

`missingItems` lists the unmet requirement, qualitative evidence, missing test
conditions, and missing constraints, in that order. `warnings` includes those
missing items and adds the premature-solution warning when it applies.

## Model API

The UMD module exports `MODEL_ID`, `VERSION`, `TITLE`, `RUNGS`,
`REQUIREMENT_QUALITIES`, `EVIDENCE_TYPES`, `TEST_CONDITIONS`, `CONSTRAINTS`,
`SOLUTION_TIMINGS`, `DEFAULTS`, `PRESETS`, `normalizeSettings(input)`, and
`analyze(input)`.

- `RUNGS` is ordered Need, Measurable requirement, Test specification, Candidate
  solution.
- `TEST_CONDITIONS` is `normal`, `disturbance`, `coldStart`, `sensorFault`.
- `CONSTRAINTS` is `budget`, `safety`, `maintenance`.
- `normalizeSettings` accepts
  `{ requirementQuality, acceptanceEvidence, testCoverage, constraints, solutionTiming }`,
  falls back item by item, and returns a complete settings object.
- `analyze` returns `modelId`, `version`, `settings`, `checks`,
  `testCoverageGaps`, `missingConstraints`, `missingItems`, `warnings`, `rungs`,
  `reviewReady`, and `message`.
- Each `checks` entry is a boolean. `testCoverageGaps` and `missingConstraints`
  are arrays of `{ key, label }`. Each `rungs` entry has `key`, `label`, `state`
  (`stated`, `ready`, `gap`, `not-chosen`, `premature`, or `proposed`), and
  `detail`.

## Presets and the Figure 2.2 default

| Preset key | Label | Requirement | Evidence | Test coverage | Constraints | Solution timing |
|---|---|---|---|---|---|---|
| `figure` | Figure 2.2 | measurable | quantitative | all four | all three | not chosen |
| `vagueNeed` | Vague need | vague | qualitative | normal only | budget only | not chosen |
| `controllerFirst` | Controller first | vague | qualitative | normal only | budget only | proposed |
| `reviewReady` | Review-ready brief | measurable | quantitative | all four | all three | proposed |

- **Figure 2.2** is the default. It matches the static example: all four test
  conditions and all three constraints are present, and the candidate solution
  is unchosen. Both the prerequisite checks and `reviewReady` are true.
- **Vague need** fails the measurable-requirement and testable-evidence checks
  and has coverage and constraint gaps. The solution is still unchosen.
- **Controller first** proposes a solution while the ladder is incomplete. The
  result marks `prematureSolution` true and lists the premature-solution
  warning. The preset name is the anti-pattern, not a required step.
- **Review-ready brief** passes every requirement, evidence, coverage, and
  constraint check and proposes a candidate solution. `reviewReady` is true,
  `solutionProposed` is true, `prematureSolution` is false, and `missingItems`
  is empty. The candidate is not a required controller or gain; it remains a
  proposal, not a selection.
- The Figure 2.2 and Review-ready brief presets both pass every prerequisite
  check and are both review-ready; they differ only in solution timing. This
  demonstrates that a review-ready brief does not require a solution and that a
  mature proposal is not premature.

## Figure parity and deliberate differences

The Chapter 2 manuscript
(`chapters/02-the-control-design-cycle/chapter.md`) and static Figure 2.2
(`chapters/02-the-control-design-cycle/figures/requirement-ladder.svg`) now
exist. The static figure shows four rungs:

- **Need:** “Keep the crops warm.”
- **Requirement:** “18–22 °C during occupied hours.”
- **Test specification:** “≥95% of occupied minutes; five-minute records” plus
  normal, door-open, cold-start, and stuck-sensor tests.
- **Candidate solution:** “Not chosen yet.”

A side note says constraints and assumptions apply at every rung.

The lab keeps the four-rung structure, all four test conditions, and all three
constraints. Its Figure 2.2 preset matches the static example: measurable
requirement, quantitative evidence, all four test conditions, all three
constraints, and `solutionTiming: "not-chosen"`. The preset is review-ready.

Deliberate differences:

- The static figure uses the labels “door-open” and “stuck-sensor”; the lab uses
  the integration-requested labels “Disturbance or door opening” and “Sensor
  fault.”
- The static figure’s test specification includes the numeric detail “≥95% of
  occupied minutes; five-minute records.” The lab abstracts that detail into a
  qualitative/quantitative acceptance-evidence choice and a four-condition
  coverage checklist.
- The lab records the three constraints but does not have a separate assumptions
  checklist. The live diagram displays the static side note that constraints and
  assumptions apply at every rung; assumptions remain part of the chapter’s
  design brief.
- The live diagram builds upward from Need at the bottom to Candidate solution
  at the top, while the static figure places Need at the top. Both preserve the
  same need → requirement → test specification → candidate solution order.
- The lab uses the generic ladder structure rather than the static figure’s
  greenhouse-specific wording.
- The Review-ready brief preset keeps the complete ladder and proposes a
  candidate solution. That candidate is not a required controller or gain, and
  `prematureSolution` is false. This is a deliberate extension of the static
  example to teach the timing rule. The Figure 2.2 preset itself leaves the
  solution unchosen, matching the static example.

The “Controller first” preset is an anti-pattern demonstration. It never makes
choosing a controller or gain a required outcome.

## Accessibility and offline behaviour

- Requirement, evidence, and solution timing are native radio groups; test
  coverage and constraints are labelled checkboxes. Every control has a visible
  label.
- The live SVG has a title, a dynamic textual description, text rung statuses,
  glyphs, and a warnings list. The results panel states every check in text, so
  colour is never the only cue.
- `#diagram-caption` gives a visible text summary, and `#live-summary` is a
  debounced polite live region announcing the review status, checks, missing
  items, solution timing, and prematurity.
- The pin/unpin control is a keyboard-operable toggle with `aria-pressed`. The
  pinned image is the same live SVG, not a copy, and the pin control stays
  visible with it.
- On narrow screens the image appears before the controls; pinning keeps it at
  the top while the controls scroll underneath. The layout has no horizontal
  overflow at 320–390 CSS px.
- The page uses no network calls, remote fonts, remote scripts, `fetch`,
  storage, or AI.
- Without JavaScript it shows a no-script notice; the book’s static figure
  remains the fallback.

## Boundaries

This is an optional concept experiment, not an official practice item. It has
no scored variants or self-check marks. The book’s worked example and exercises
remain complete without it. The model does not simulate a greenhouse, choose a
controller or gain, or replace the chapter’s one-page design brief.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/02.2-specification-ladder/tests/model.test.js
```

The tests cover the Figure preset, all named presets, the all-four-test-
condition and all-three-constraint Figure settings, requirement and evidence
checks, coverage and constraint gaps, the prematurity rule, the review-ready
Figure and proposed-candidate presets, the “solution not chosen is not a gap”
rule, missing-item lists, invalid input fallbacks, offline/no-network/no-
storage/no-AI constraints, the pin/sticky structure, and accessible labelled
controls.
