# Figure Lab 2.1 — The design cycle and its evidence

| Field | Value |
|---|---|
| Model ID | `fig-2.1` |
| Version | `0.1.0` |
| Title | The design cycle and its evidence |
| Book figure | Chapter 2, Figure 2.1 |
| Book chapter | `control-systems-book/chapters/02-the-control-design-cycle/` |
| Page | `figure-labs/02.1-design-cycle/index.html` |

## Purpose

Let the reader inspect the five-stage design cycle
Frame → Model → Design → Test → Learn, turn each stage’s evidence on or off,
and see whether a complete review packet exists. The page is a
process/checklist concept model, not a greenhouse simulation. It records
evidence, not a plant, a controller, or a gain; it never asks the reader to
select a controller or a gain.

## Controls

- **Stage to review:** Overview, Frame, Model, Design, Test, or Learn.
- **Evidence checkboxes:** three or four labelled checkboxes for the selected stage.
  Overview hides the stage editor and summarizes all five stages.
- **Presets:** Figure 2.1, Frame gap, Model unvalidated, Failed test, Review ready.
- **Reset:** returns all controls to the Figure 2.1 preset.
- **Pin image to top:** toggles a sticky live cycle. While pinned, the live
  image remains at the top of the viewport as the controls scroll beneath it;
  the button becomes “Unpin image” and returns the image to normal flow.

The live SVG highlights the selected stage, marks each evidence item as present
or missing, and draws the two return paths: a failed test returns to Design or
Model, and learning can reopen the Frame.

## State model

| Stage | Evidence items |
|---|---|
| Frame | goal, measurable success, constraints, assumptions |
| Model | purpose, assumptions, validation |
| Design | candidate architectures, trade-offs, decision rationale |
| Test | protocol, records, acceptance rule |
| Learn | comparison, decision, next test |

A stage is ready when all of its evidence is present. A complete review packet
exists only when every stage is ready. Overview reports every stage’s
`present/total` count and all missing evidence across the cycle. A selected
stage reports its own missing evidence while still reporting the whole-packet
result.

The return paths are part of the method, not a one-way waterfall. A failed test
is a return point; later evidence does not repair a missing earlier stage.

## Model API

The UMD module exports `MODEL_ID`, `VERSION`, `TITLE`, `OVERVIEW_KEY`,
`STAGES`, `STAGE_KEYS`, `EVIDENCE_KEYS`, `DEFAULTS`, `PRESETS`,
`normalizeSettings(input)`, and `analyze(input)`.

- `STAGES` is an ordered array of five stage definitions. Each has `key`,
  `label`, `question`, and an `evidence` array of three or four
  `{ key, label, detail }`
  entries.
- `STAGE_KEYS` is `["overview", "frame", "model", "design", "test", "learn"]`.
- `normalizeSettings` accepts `{ stage, evidence: { stage: { evidenceKey: boolean } } }`,
  falls back stage-by-stage, and returns a complete settings object.
- `analyze` returns `modelId`, `version`, `settings`, `stages`,
  `selectedStage` (or `null` in Overview), `missingEvidence`,
  `missingAllEvidence`, `readyStageCount`, `stageCount`,
  `completeReviewPacket`, and `message`.
- Each `stages` entry has `key`, `label`, `question`, `ready`, `present`,
  `total`, and `missing` (`{ key, label, detail }` entries). Flat missing items
  also carry `stage` and `stageLabel`.

## Presets and the Figure 2.1 default

| Preset key | Label | Stage | Evidence changed from “all present” |
|---|---|---|---|
| `figure` | Figure 2.1 | `overview` | `learn.decision = false` |
| `frameGap` | Frame gap | `frame` | `frame.constraints = false` |
| `modelUnvalidated` | Model unvalidated | `model` | `model.validation = false` |
| `failedTest` | Failed test | `test` | `test.records = false`, `learn.comparison = false`, `learn.decision = false` |
| `reviewReady` | Review ready | `overview` | none |

`DEFAULTS` is the Figure 2.1 preset. It is a starting snapshot with the cyclic
structure complete through Test and the final Learn decision still open. The
Frame gap, Model unvalidated, and Failed test presets hold all other evidence
present so the named gap is isolated. Review ready is the complete packet.

## Figure parity and deliberate differences

The Chapter 2 manuscript
(`chapters/02-the-control-design-cycle/chapter.md`) and the static Figure 2.1
(`chapters/02-the-control-design-cycle/figures/design-cycle.svg`) now exist.
The static figure shows the five stages with these evidence labels:

| Stage | Static figure evidence |
|---|---|
| Frame | goal, measurable success, constraints, assumptions |
| Model | purpose, assumptions, validation |
| Design | candidates, trade-offs, rationale |
| Test | protocol, records, acceptance |
| Learn | comparison, decision, next test |

The lab keeps the same five stages and all of those evidence categories. Its
evidence keys are `goal`, `success`, `constraints`, `assumptions`, `purpose`,
`validation`, `architectures`, `tradeoffs`, `rationale`, `protocol`, `records`,
`acceptance`, `comparison`, `decision`, and `nextTest`; Frame and Model each
have an `assumptions` item. The lab uses the labels “Measurable success,”
“Assumptions” in both Frame and Model, “Candidate architectures,” “Decision
rationale,” “Acceptance rule,” and “Next test.” The static figure uses
“measurable success,” “assumptions,” “candidates,” “rationale,” “acceptance,”
and “next test.” The chapter prose also discusses stage outputs such as Model
parameter sources and limits; the figure and lab do not give every prose output
its own checkbox.

The static figure lists evidence categories without marking them present or
missing. The lab adds checkboxes and readiness checks, so its Figure 2.1 preset
is a starting snapshot: every item is present except `learn.decision`. That
keeps the Figure preset distinct from Review ready while preserving the static
structure. Both the static and live figures show a failed-test return to Model
or Design and a review return to Frame. These are deliberate simplifications;
the five stages and their evidence categories match.

No controller or gain appears in the state model or is required by any preset.

## Accessibility and offline behaviour

- The stage choice is a native radio group; all evidence checks and preset
  buttons have visible labels. The checkboxes for the selected stage are
  revealed by the stage selector.
- The live SVG has a title, a dynamic textual description, text counts, and
  present/missing glyphs. The results panel states every conclusion in text, so
  colour is never the only cue.
- `#diagram-caption` gives a visible text summary, and `#live-summary` is a
  debounced polite live region announcing the stage, readiness, missing
  evidence, and whether a complete review packet exists.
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
remain complete without it. The model does not simulate a greenhouse, does not
choose a controller or gain, and does not replace the chapter’s design brief.

## Tests

Run from the learner workspace root:

```powershell
node --test figure-labs/02.1-design-cycle/tests/model.test.js
```

The tests cover the Figure preset, the finalized evidence labels, all named
presets, stage readiness, Overview summaries, the complete-review-packet rule,
missing-evidence lists, invalid input fallbacks,
offline/no-network/no-storage/no-AI constraints, the pin/sticky structure, and
accessible labelled controls.
