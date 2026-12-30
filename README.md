# QuietPulse — Personalised Nudge Engine (Wysa Concept · Problem 2)

**Live Demo:** https://kunalsingh286.github.io/wysa-quietpulse/  
**PM Brief & AI Log:** [SUBMISSION_BRIEF.md](./SUBMISSION_BRIEF.md)

An independent **Product & Insights Intern** submission tackling **Problem 2: Personalised Nudges** from the Wysa Product & Insights Intern assignment.

> **Core thesis:** *In mental health, a great nudge engine is a **restraint engine** first and a **re-engagement engine** second.*

Built as a zero-backend, deterministic, unit-tested web prototype using **100% synthetic data** — no API keys required.

---

## Quick Start

```bash
npm install
npm test        # runs 16 safety, privacy, backoff & lifecycle unit tests
npm run dev     # starts local dev server (default http://localhost:5173)
npm run build   # type-checks and creates production bundle in dist/
```

---

## What's Inside (5 Interactive Views)

1. **Live Simulator** *(default view)*
   - 7 realistic synthetic personas covering key real-world and clinical edge cases (*Early Drift*, *Daily Anchor*, *Deep Quiet*, *Ignore-Streak Auto-Paused*, *Acute Distress / Safety-Gated*, *Healthy Graduation*, *Day-2 Cold Start*).
   - **Live Signal Sandbox** + **Custom Chat Message Tester** (transparent deterministic keyword/safety tagger; zero API keys).
   - **Interactive Phone Frame** with **Lock Screen vs. In-App Card**, a **Privacy-Safe vs. Naive Unsafe Preview** contrast toggle, and **closed-loop action buttons** (*Open*, *Helpful*, *Snooze*, *Dismiss*, *Mute*) that mutate user state live.
   - **4-Stage Decision Trace** showing exact rule outcomes, **Net Utility Score breakdown**, **rejected runner-up candidates**, and **3-way copy comparison** (QuietPulse vs. Generic Control vs. Naive Anti-Pattern).

2. **Quiet vs. Daily (30-Day Simulation)**
   - Runs the real 4-stage engine across 30 days comparing *Daily Anchor*, *Early Drift*, *Deep Quiet*, and *Safety-Gated* users.
   - Scenario toggles: **Realistic**, **Force 3 Ignores**, **Helpful Return**. Click any day to inspect its exact payload.

3. **Policy & Signals Lab**
   - Live-editable thresholds (quiet hours, cooldown, ignore auto-pause, weekly caps, score weights, safety/privacy flags) that immediately update the Simulator & 30-Day Timeline.
   - Full **10-signal inventory** (privacy tier, cold-start fallback, failure modes) + **5 deliberately excluded non-signals**.

4. **Insights & Experiment Lab**
   - **Metric tree** (North Star, Leading, Safety/Annoyance Guardrails, Anti-Metrics).
   - **Reproducible 1,000-user synthetic cohort model** (seeded PRNG) comparing *Naive Growth* vs. *Generic Fixed-Time* vs. *QuietPulse Adaptive* with live assumption sliders.
   - Production-ready **A/B Experiment Plan & Automated Kill-Switch Triggers**.

5. **PM Brief & AI Log**
   - 90-second executive summary, explicit assumptions, V1 scope trade-offs, 3-phase rollout, open clinical/eng questions, and an honest AI usage log.

---

## Architecture

```text
src/
├── engine/
│   ├── types.ts          # Domain & pipeline data models
│   ├── policy.ts         # Default thresholds, signal inventory & excluded signals
│   ├── classifier.ts     # Demo-only deterministic theme/distress tagger
│   ├── templates.ts      # Two-layer copy library (privacy-safe lock screen + in-app)
│   ├── evaluator.ts      # 4-stage decision engine + closed-loop feedback reducer
│   ├── personas.ts       # 7 synthetic edge-case personas
│   ├── simulator.ts      # 30-day timeline + seeded 1,000-user cohort model
│   └── __tests__/
│       └── evaluator.test.ts  # 16 invariant & behavior tests (Vitest)
└── components/
    ├── PhonePreview.tsx
    ├── DecisionTrace.tsx
    ├── SimulatorView.tsx
    ├── TimelineView.tsx
    ├── PolicyLabView.tsx
    ├── InsightsLabView.tsx
    └── BriefView.tsx
```

---

## Verification Summary

- **Safety & Privacy invariant:** Unit test verifies every `(template family × theme)` lock-screen preview contains zero sensitive, diagnostic, or guilt-inducing terms.
- **Zero-API reliability:** Runs completely offline in the browser after install/build and deploys statically to Vercel, Netlify, or GitHub Pages.
- **Important disclaimer:** All personas, chats, and cohort simulations are synthetic. Production crisis detection, copy approval, and opt-in policies must be clinically reviewed and validated.
