# Control Systems Lab — Reader Workspace

This repository is the reader-facing companion for *Control Systems: From Beginner to Expert*. It is a **git repository intended to be opened as the workspace of DeepSeek Harness (DSH)**.

It is not the book manuscript, and its root `AGENTS.md` is written for the reader's AI mentor, not for book authors.

The first pilot is **App 12.1 — First-Order Time Constant** for Chapter 12, “First-Order Dynamics.”

## Quick start without AI

1. Open `apps/12.1-first-order-time-constant/index.html` in a modern browser. No server, installation, or network connection is required.
2. In **Explore**, vary `K`, `τ`, `u`, and the observation time `t`. Watch the 63.2% point at `t = τ`, the final-value line, and the selected time marker.
3. In **Practice**, choose a fixed variant, predict the output at the asked time, and check your answer. The response curve remains hidden until you submit.
4. For a mentor session, use **Session data** to copy or download a JSON snapshot of the current settings and results.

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

The suite verifies the closed-form model, the 63.2% point, the 95% time, scaling, prediction tolerance, the frozen variants, the absence of network or AI dependencies in the browser app, and the read-only mentor overlay.

## Boundaries of this pilot

- The app models a **linear first-order step response with zero initial output**. It does not include noise, delay, saturation, nonlinearity, or a second time scale.
- It is a teaching model, not a design for a real plant.
- The practice variants are frozen publication artifacts. The app does not generate official variants at runtime.
- The pilot is a technical and pedagogical starting point. The book's full chapter, answers, and additional practice material remain to be written.

## Rights

This is an internal pilot. No public licence has been chosen yet. The app and documents are original to the project; do not redistribute them until the book owner sets the licence.
