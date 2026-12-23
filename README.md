# Control Systems Lab — Reader Workspace

This repository is the reader-facing companion for *Control Systems: From Beginner to Expert*. It is a **git repository intended to be opened as the workspace of DeepSeek Harness (DSH)**.

It is not the book manuscript, and its root `AGENTS.md` is written for the reader's AI mentor, not for book authors.

The first practice pilot is **App 12.1 — First-Order Time Constant** for Chapter 12, “First-Order Dynamics.” Chapters 1, 2, 3, 4, 5, 7, and 12 also have linked figure experiments in [`figure-labs/`](figure-labs/).

## Quick start without AI

1. Open `apps/12.1-first-order-time-constant/index.html` in a modern browser. No server, installation, or network connection is required.
2. In **Explore**, vary `K`, `τ`, `u`, and the observation time `t`. Watch the 63.2% point at `t = τ`, the final-value line, and the selected time marker.
3. In **Practice**, choose a fixed variant, predict the output at the asked time, and check your answer. The response curve remains hidden until you submit.
4. For a mentor session, use **Session data** to copy or download a JSON snapshot of the current settings and results.

For Chapters 1, 2, 3, 4, 5, 7, and 12, open the fourteen optional experiments directly:

- [Experiment 1.1 — Schedule versus thermostat](figure-labs/01.1-schedule-vs-thermostat/index.html)
- [Experiment 1.2 — Open loop versus feedback](figure-labs/01.2-open-vs-feedback/index.html)
- [Experiment 2.1 — The design cycle and its evidence](figure-labs/02.1-design-cycle/index.html)
- [Experiment 2.2 — The specification ladder](figure-labs/02.2-specification-ladder/index.html)
- [Experiment 3.1 — Motor loop signals](figure-labs/03.1-loop-signals/index.html)
- [Experiment 3.2 — Feedback and feedforward](figure-labs/03.2-feedforward/index.html)
- [Experiment 4.1 — Tank balance](figure-labs/04.1-tank-balance/index.html)
- [Experiment 4.2 — Heater balance](figure-labs/04.2-heater-balance/index.html)
- [Experiment 5.1 — Complex numbers as magnitude and phase](figure-labs/05.1-complex-plane/index.html)
- [Experiment 5.2 — First-order transfer functions](figure-labs/05.2-first-order-transfer-function/index.html)
- [Experiment 7.1 — KVL and KCL](figure-labs/07.1-kvl-kcl/index.html)
- [Experiment 7.2 — Series RLC network](figure-labs/07.2-series-rlc-network/index.html)
- [Experiment 7.3 — DC motor](figure-labs/07.3-dc-motor/index.html)
- [Experiment 12.1 — The first-order step response](figure-labs/12.1-first-order-step-response/index.html)

All fourteen pages let you pin the live image to the top of the viewport while adjusting the controls. They need no AI, server, or network connection and are not scored practice items.

## Using the AI mentor

1. Open this repository at its root as a DSH workspace. DSH reads `AGENTS.md`, which places it in the **AI mentor** role.
2. Open the app in your browser and work on it as usual.
3. DSH cannot see the browser page. To let it see the current state, use **Copy session JSON** and paste it into the conversation, or download the file, save it in [`exports/`](exports/), and tell the mentor the filename.
4. Start with a prompt from [`apps/12.1-first-order-time-constant/book-prompts.md`](apps/12.1-first-order-time-constant/book-prompts.md).

The mentor is optional. The app's self-checks and help text remain the primary feedback, and the app works completely without AI.

For a reader session, use the read-only launcher below where available. `AGENTS.md` states the role rules, but instructions alone are not a security boundary.

## Read-only mentor launch (Windows)

From this folder:

```powershell
.\start-mentor.ps1
```

This starts a DSH web session on port 3088 from this workspace and applies [`mentor-readonly.patch.yml`](mentor-readonly.patch.yml). The overlay:

- sets the DSH file sandbox to `read-only`;
- disables approval prompts, so a file-write attempt is denied rather than escalated;
- replaces the permission presets with a single read-only choice.

The launcher uses a dedicated DSH profile named `mentor`, created from the clean web template on first use. It does not load the authoring profile's local Blender or other authoring plugins. It does not change the normal authoring profile. Use `-Port 3090` to choose another port, or `-DryRun` to print the command without starting DSH.

This is a file-safety guardrail, not an operating-system account boundary, and it does not itself restrict every possible tool or network action. The mentor role instructions and the selected agent preset still apply. For a stricter separation, use a separate operating-system account or a narrower dedicated DSH agent preset.

The equivalent commands for other shells are:

```text
dsh --profile mentor --from-default-profile web --dump-config
DSH_PERMISSION_MODE=read-only dsh --profile mentor --patch mentor-readonly.patch.yml --host 127.0.0.1 --port 3088
```

Run them from the repository root. The clean mentor profile defaults to loopback, and the launcher also passes `--host 127.0.0.1`.

## Repository map

- [`AGENTS.md`](AGENTS.md) — reader-facing mentor instructions for DSH.
- [`start-mentor.ps1`](start-mentor.ps1) — Windows launcher for a read-only mentor session.
- [`mentor-readonly.patch.yml`](mentor-readonly.patch.yml) — the read-only permission overlay.
- [`figure-labs/`](figure-labs/) — optional offline experiments linked from Chapter 1, Chapter 2, Chapter 3, Chapter 4, Chapter 5, Chapter 7, and Chapter 12 figures; shared styles, models, specs, and tests.
- [`apps/12.1-first-order-time-constant/`](apps/12.1-first-order-time-constant/) — pilot app, reference model, variants, tests, specification, mentor pack, and book prompts.
- [`exports/example-session.json`](exports/example-session.json) — example of the data the app exports for a mentor.
- [`package.json`](package.json) — test command only; the browser app has no package dependencies.

## App 12.1 files

- [`index.html`](apps/12.1-first-order-time-constant/index.html) — the static app.
- [`spec.md`](apps/12.1-first-order-time-constant/spec.md) — model, behaviour, ranges, variant fixtures, and acceptance criteria.
- [`mentor-pack.md`](apps/12.1-first-order-time-constant/mentor-pack.md) — the app-specific guide the mentor must use.
- [`book-prompts.md`](apps/12.1-first-order-time-constant/book-prompts.md) — pilot prompt cards for the book.
- [`tests/model.test.js`](apps/12.1-first-order-time-constant/tests/model.test.js) — model, variant, and offline checks.

## Tests

Node.js 20 or newer is recommended. No package installation is needed.

```powershell
npm test
```

The suite verifies the closed-form model, the 63.2% point, the 95% time, scaling, prediction tolerance, the frozen variants, the absence of network or AI dependencies in the browser app, the Chapter 1, Chapter 2, Chapter 3, Chapter 4, Chapter 5, Chapter 7, and Chapter 12 figure models, and the pinned-image and read-only mentor structure.

## Boundaries of this pilot

- The app models a **linear first-order step response with zero initial output**. It does not include noise, delay, saturation, nonlinearity, or a second time scale.
- It is a teaching model, not a design for a real plant.
- The practice variants are frozen publication artifacts. The app does not generate official variants at runtime.
- The figure labs are exploratory models of the illustrative figures, not measured greenhouse data and not scored practice items. The Chapter 2 labs model the design process and requirements rather than a plant; the Chapter 4 labs model a linear tank leak and a lumped heater balance; the Chapter 5 labs model a complex-plane representation and first-order LTI transfer functions; the Chapter 7 labs model a KVL/KCL resistive network, a series RLC network, and an ideal DC motor. Their assumptions are documented in each lab's `spec.md`.
- The pilot is a technical and pedagogical starting point. The book's full chapter, answers, and additional practice material remain to be written.

## Rights

This is an internal pilot. No public licence has been chosen yet. The app and documents are original to the project; do not redistribute them until the book owner sets the licence.
