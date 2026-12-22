# Book Prompts — Chapter 12 and App 12.1

Pilot prompt cards for **Chapter 12, First-Order Dynamics** and **App 12.1 v0.1.0**. They are written for the reader and the AI mentor, but each has a no-AI route. The final book may reword them; they must stay consistent with [`mentor-pack.md`](mentor-pack.md).

## 1. Explore: what changes?

**Prompt**

> Open App 12.1 v0.1.0 in Explore mode. It starts at `K = 2.0`, `τ = 4.0 s`, `u = 1.5`. Before moving a slider, predict how doubling `τ` will change:
> 1. the **Final value K·u** readout (the app starts from zero, so this is the final change),
> 2. the time at which the output covers 63.2% of its change,
> 3. the output at `t = 4 s`.
>
> Write your three predictions and your reasons. Then test them in the app. If a result differs from your prediction, ask your AI mentor to ask you one question about the discrepancy. Do not ask for the answer yet.

**No-AI route.** Test the predictions with the app and compare them with the formula. The three comparisons are the feedback.

**What this trains:** separating the final change (`K u`) from the time scale (`τ`), and predicting before acting.

## 2. Practice: commit to a prediction

**Prompt**

> In App 12.1 v0.1.0, open Practice and choose variant V2. Read the variant, but do not submit yet. At the asked time, is the output closer to 50%, 63.2%, 95%, or 100% of the final change? Explain your estimate using `t / τ`. Then enter a prediction and press Check answer. If you are wrong, tell your mentor what you would change in the calculation.

**No-AI route.** Use the same four fractions. The app reveals the curve and accepted range after the first submission.

**What this trains:** selecting the right fraction before multiplying, rather than calculating blindly.

## 3. Audit the AI: “finished” at 3τ

**Prompt**

> This is a constructed AI-style explanation, not a quotation from a live system:
>
> > “A first-order response reaches its final change at `t = 3τ`. That is why the output at `3τ` is 100% of `K u`.”
>
> Use App 12.1 v0.1.0 and the formula `y(t) = K u (1 − e^(−t/τ))` to test the claim. Find the actual fraction at `3τ`, explain why the word “finished” is misleading, and state what the AI-style explanation got right, if anything.

**No-AI route.** Use the app's graph or compute with the formula.

**What this trains:** checking a plausible claim against a model rather than trusting its fluency. This is the Part III “Audit the AI” activity.

## 4. Transfer: everyday first-order examples

**Prompt**

> Ask your AI mentor for three everyday systems that might be modelled as first-order. For each, name one feature a real measurement might show that the simple first-order model would miss. Then use App 12.1 v0.1.0 to show what the single-time-constant curve predicts. Mark which real system is least plausible as a first-order model and why.

**No-AI route.** List three systems yourself and compare each with the model's assumptions. A second time constant, a delay, noise, and limits all matter.

**What this trains:** transferring a model beyond the displayed example and testing its assumptions.

## Sharing state with the mentor

The mentor cannot see the browser. To give it the current state, use **Copy session JSON** or download the file and tell the mentor where it is. A useful prompt is:

> Read the mentor pack for App 12.1 v0.1.0. Here is my session JSON: [paste it]. Do not give me the answer yet. Ask me one question that would expose an error in my reasoning.

A session snapshot records the settings and results visible in the app. It is not a live view.
