# Figure Labs — Linked Experiments for Book Figures

These are small, static, offline experiments linked from figures in the book. They are exploratory models, not scored practice apps. Each one runs without AI, a network connection, a build step, or a package install.

Open a page directly:

- [Experiment 1.1 — Schedule versus thermostat](01.1-schedule-vs-thermostat/index.html)
- [Experiment 1.2 — Open loop versus feedback](01.2-open-vs-feedback/index.html)
- [Experiment 2.1 — The design cycle and its evidence](02.1-design-cycle/index.html)
- [Experiment 2.2 — The specification ladder](02.2-specification-ladder/index.html)
- [Experiment 3.1 — Motor loop signals](03.1-loop-signals/index.html)
- [Experiment 3.2 — Feedback and feedforward](03.2-feedforward/index.html)
- [Experiment 4.1 — Tank balance](04.1-tank-balance/index.html)
- [Experiment 4.2 — Heater balance](04.2-heater-balance/index.html)
- [Experiment 5.1 — Complex numbers as magnitude and phase](05.1-complex-plane/index.html)
- [Experiment 5.2 — First-order transfer functions](05.2-first-order-transfer-function/index.html)
- [Experiment 7.1 — KVL and KCL](07.1-kvl-kcl/index.html)
- [Experiment 7.2 — Series RLC network](07.2-series-rlc-network/index.html)
- [Experiment 7.3 — DC motor](07.3-dc-motor/index.html)
- [Experiment 12.1 — The first-order step response](12.1-first-order-step-response/index.html)

## Purpose

A reader who clicks a figure's experiment link can change the variables that matter in that figure and see the image update. The printed or static figure remains the primary resource; the experiment is an optional route to understanding it.

These pages do not replace App 12.1 or the book's exercises. No official variants, scores, or answer keys are stored here.

## Page structure

Each figure lab has:

```text
figure-labs/NN.N-slug/
  index.html       uses the shared stylesheet and the local scripts
  model.js         deterministic logic, safe to run in Node or the browser
  app.js           controls, SVG drawing, and live text
  spec.md          controls, model, parity and accessibility notes
  tests/model.test.js
```

The shared layer is deliberately small:

- [`shared/lab.css`](shared/lab.css) holds the visual tokens and page layout.
- [`shared/lab-ui.js`](shared/lab-ui.js) holds clamping, number formatting, debounced announcements and frame scheduling.

No external libraries, fonts, images, modules or network resources are used.

## Model and display rules

- Each model reports its ID and version; the Chapter 1, Chapter 2, Chapter 3, Chapter 4, Chapter 5, Chapter 7, and Chapter 12 labs use `fig-1.1` through `fig-12.1`.
- The Figure preset must reproduce the static figure's key reported behaviour. The page can show more detail than the static figure, but should not contradict it.
- Each live image must be pinnable to the top of the viewport while the controls scroll beneath it. The image itself and its pin/unpin control stay visible; on narrow screens the image is placed before the controls so pinning works in the same way.
- The page must work by opening `index.html` directly with `file://`.
- A browser with JavaScript disabled sees a no-script message; the book's static figure is unaffected.
- All controls have labels and visible outputs. Charts have text descriptions and readout tables; diagrams have textual status checks.
- No page sends data anywhere and no page calls an AI service.

## Adding a new figure lab

1. Create `figure-labs/NN.N-slug/` with the files above.
2. Put the figure's model and any assumptions in `spec.md`.
3. Add the page path to the book's `figure-links.json` and add the visible experiment link to the book figure caption.
4. Add the model test path to the learner workspace's `npm test` command.
5. Check the default presets, controls, pinned-image layout, narrow layout and no-network behaviour.

## Links, base URLs and QR codes

The book-side registry is the source of truth for mapping a figure to its experiment. The public base URL is not set yet. Until it is, the book uses a path that works in the shared workspace. A later publication step should generate absolute URLs and QR codes from the registry and image files; the page IDs and directory layout must stay stable for those printed links.

## AI mentor boundary

The current pilot AI mentor covers App 12.1. These figure labs are optional concept experiments and do not yet have mentor packs. They remain fully usable without AI. If the experiment pattern is retained, the next step is to add a short mentor pack and a read-only state-sharing route for each page.
