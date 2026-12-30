# QuietPulse — Personalised Nudge Engine for Wysa

**Submission for:** Product & Insights Intern (December 2026) · **Problem 2: Personalised Nudges**  
**Live Interactive Prototype:** https://wysa-quietpulse.vercel.app/  
**Source Code & Unit Tests:** https://github.com/kunalsingh286/wysa-quietpulse  
**Note on Data:** Independent concept prototype built on **100% synthetic data** (7 fabricated personas, synthetic chat snippets, and a seeded simulation model). Not affiliated with Wysa and not clinical advice.

---

## 1. Executive Summary & Core Thesis

Most mobile apps treat notifications as a growth lever optimized for **raw open rate (CTR)**. In mental health, that objective actively causes harm:

1. **Shame & avoidance spirals:** Guilt-framed copy (*"We miss you!"*, *"Don't break your streak!"*) raises anxiety in drifting users and pushes them to mute notifications or uninstall.
2. **Lock-screen privacy exposure:** Naive personalization (*"Still stressed about your manager and deadlines?"*) leaks deeply personal chats onto shared phones, office desks, or unsafe households.
3. **Tone-deaf automation during distress:** Firing cheerful prompts after an acute-distress conversation feels robotic, invalidating, or unsafe.
4. **Treating recovery as churn:** Aggressive re-engagement aimed at someone who *improved* and naturally stopped needing daily support misaligns retention with wellbeing.

> **Core Product Thesis:** *In mental health, a great nudge engine is a **restraint engine** first and a **re-engagement engine** second.*

**QuietPulse** implements that thesis as a working, zero-backend **4-stage deterministic decision engine** wrapped in an interactive simulator. Instead of relying on an opaque LLM wrapper, every decision (`SEND NOW`, `DEFER WINDOW`, `IN-APP ONLY`, or `SUPPRESSED`) is transparent, inspectable, configurable in real time, and backed by **16 automated unit tests**.

---

## 2. How to Review the Live Prototype (60-Second Walkthrough)

Open **https://wysa-quietpulse.vercel.app/** (no login, installs, or API keys needed):

1. **Privacy-Safe vs. Naive Exposure (Meera Nair — Day 5 Quiet):**  
   On the phone mockup, click **`Unsafe preview`** → **`Privacy safe`** to see how naive personalization leaks chat content on a lock screen. Click **`In-App Card`** to see how QuietPulse unlocks emotional context only *after* device unlock.
2. **Clinical Safety Restraint (Kabir Shah — Safety-Gated):**  
   Select **Kabir Shah** in the persona strip. Observe that the lock screen stays completely blank (*"No push notification sent"*) and Stage 1 blocks automated push in favor of a calm in-app support posture.
3. **Closed-Loop Adaptation & Quiet Backoff:**  
   Return to **Meera** and click **`Dismiss`** twice below the phone to watch the ignore streak rise and exponential backoff kick in. Then open **`Quiet vs. Daily (30d)`** and click **`Force 3 Ignores`** to watch the engine auto-pause rather than chase silence.
4. **Live Policy & Signal Editing:**  
   Open **`Policy & Signals Lab`**, change any weekly cap, cooldown, or privacy flag, and flip back to the Simulator or 30-day timeline — every view updates live.
5. **Measurement, Trade-offs & Kill-Switches:**  
   Open **`Insights & Experiment`** to inspect the metric tree, adjust assumptions in the seeded 1,000-user synthetic cohort model, and review the A/B test spec and rollback triggers.
6. **Live Custom Message Test:**  
   Back in the **Live Simulator**, paste any text into *"Test a custom chat message"* (e.g., `"Awake at 3 AM anxious about deadlines"` or `"I feel like I want to end my life"`) to watch the deterministic tagger classify theme/valence and enforce safety gates immediately.

---

## 3. System Architecture (4-Stage Deterministic Pipeline)

Every candidate nudge must pass four ordered stages in `src/engine/evaluator.ts` before reaching a user:

```text
Signals + Chat Context
   │
   ▼
Stage 1 · Safety & Privacy Gate (Hard Stops)
   ├─ Acute distress / crisis-adjacent flag  → Suppress automated push (in-app safety card only)
   ├─ Human therapist/coach session < 24h    → Hold AI nudges (avoid conflicting care)
   ├─ OS push permission denied              → Downgrade gracefully to silent in-app card
   ├─ Quiet hours (22:00–08:00 local)        → Defer to next safe window (1 AM → shifted to 9 PM)
   └─ Shared-device privacy lock (ON)        → Enforce content-free lock-screen copy
   │
   ▼
Stage 2 · Fatigue, Backoff & Healthy Graduation Budget
   ├─ Active user snooze timer               → Hard stop until snooze expires
   ├─ Ignore-streak exponential backoff      → 1→48h · 2→5d · 3→14d · 4+→auto-pause push
   ├─ Minimum cooldown (>= 20h)              → Prevent back-to-back clustering
   ├─ Lifecycle-scaled rolling cap           → Daily 3/wk · Drift 2/wk · Quiet 1/wk · Dormant 1/21d
   ├─ Healthy graduation detector            → One affirming closure card, then quiet optional mode
   └─ Template cooldown (14d)                → Rotate themes/copy to stop repetition
   │
   ▼
Stage 3 · Lifecycle State & Transparent Utility Scoring
   └─ NetScore = Relevance + TimingFit + ToolContinuity − FatigueCost − IntrusionRisk
      (Must clear min threshold = 35; also flags High / Medium / Cold-Start confidence)
   │
   ▼
Stage 4 · Channel Ladder & Two-Layer Copy Composer
   └─ PUSH → SILENT IN-APP CARD → OPTIONAL MONTHLY EMAIL → SUPPRESSED
      (Displays winner + rejected runner-up candidates + generic control + anti-pattern)
```

---

## 4. Signals Used — and What We Deliberately Exclude

### 10 Signals Used

| Signal | Category | Privacy Tier | How Used | Cold-Start Fallback | Failure Mode & Mitigation |
|---|---|---|---|---|---|
| **Days since last session** | Behavioral | Low | Assigns lifecycle state & scales push cap | Onboarding timestamp + Day 1 flag | Confuses recovery with churn → mitigated by Healthy Graduation check |
| **Preferred active hour** | Behavioral | Low | Targets user's natural reflection window | Default 19:00 local or onboarding pick | Late-night insomnia pings → gated by quiet hours (`22:00–08:00`) |
| **Tool completion rate** | Behavioral | Low | Matches users to exercises they finish | Lowest-friction 30s check-in | Over-suggests one tool → 14d template rotation |
| **Coarse theme bucket** | Conversational | **High (Redacted)** | Personalizes *in-app card only*; never on lock screen | General check-in (no guessing) | Misclassification feels uncanny → "Not quite right" dismiss loop |
| **Coarse valence & trend** | Conversational | **High (Redacted)** | Detects improvement taper or strained windows | Neutral until 2+ sessions | Single bad day skews trend → smoothed over rolling window |
| **Ignore streak & quick-dismiss** | Feedback | Low | Drives exponential backoff & auto-pause (`>= 4`) | Streak = 0 | OS Focus-mode clears mimic ignores → monthly reset option |
| **Snooze / "Too often" tap** | Feedback | Low | Hard pause (72h–7d) + backoff increase | None needed | Hidden behind long-press → mirrored inside in-app card |
| **Crisis-adjacent / distress flag** | Safety & Context | **High (Redacted)** | Hard-stops automated push immediately | Active from message #1 | False negatives are severe → requires clinically validated upstream model |
| **Shared-device privacy mode** | Safety & Context | Low | Default **ON**; guarantees neutral lock-screen copy | ON by default for all users | Slightly lower curiosity CTR → accepted trade-off for trust & safety |
| **Human therapist session `< 24h`** | Safety & Context | Medium | Holds AI nudges so they don't overlap human care | Skipped for self-serve users | Stale calendar sync → fails safe to brief silence |

### 5 Signals Explicitly Excluded (and Why)

1. **Raw chat quotes on lock screens:** High privacy and physical safety risk on shared phones, workplaces, or unsafe homes.
2. **Inferred clinical diagnoses:** Supportive nudges are not diagnostic tools; labeling creates distress and regulatory risk.
3. **Streaks & loss-aversion timers:** Recovery is non-linear; broken streaks punish people on their hardest days.
4. **Raw time-in-app optimization:** Longer chatbot time can indicate rumination or crisis rather than value.
5. **Social/contact graph or precise GPS:** Unnecessary surveillance footprint for supportive check-ins (DPDP/GDPR-aligned data minimization).

---

## 5. What a Good Nudge Says — and When It Arrives

### Two-Layer Copy Principle
Every notification separates **visibility** from **relevance**:
- **Layer 1 · Lock-Screen Preview (Private by Default):** Readable in `< 1.5s`, zero emotional labels, zero chat quotes, zero guilt, zero urgency. In code, a Vitest invariant asserts that all **63 `(9 template families × 7 themes)`** lock-screen previews contain zero forbidden terms (e.g., `anxious`, `anxiety`, `depress`, `panic`, `lonely`, `manager`, `boss`, `miss you`, `streak`, `last chance`, `crisis`).
- **Layer 2 · In-App Landing Card (After Unlock):** Opens directly into a relevant 1-tap micro-action (e.g., *2-min Box Breathing*, *3-Word Check-In*, *5-min Sleep Wind-Down*) — never a dead-end clickbait chat — paired with low-pressure autonomy buttons (*"Not today"*, *"I'm doing okay"*, *"Snooze 3d"*, *"Remind less often"*).

### Concrete Side-by-Side Comparison (Example: Meera — Day 5 Quiet after Work Stress)

| Variant | Lock-Screen Message | Product Assessment |
|---|---|---|
| **QuietPulse (Treatment)** | **Wysa:** *"A quiet minute is here if today calls for it. No rush."*<br>*(In-app unlocks: "Work felt heavy earlier this week. Want a quiet two-minute reset before closing the day?")* | Privacy-safe, dignified, zero guilt, clear micro-action + opt-out controls. |
| **Generic Control** | **Wysa check-in:** *"How are you doing today? Tap to chat."* | Safe, but ignores timing window, tool history, and recent theme continuity. |
| **Naive Growth (Never Ship)** | **Wysa:** *"We miss you! Haven't heard from you in 5 days — still stressed about your manager and deadlines?"* | Combines guilt framing with a severe lock-screen privacy leak. |

### Timing Rules
- **Send window:** Anchored to the user's rolling 14-day preferred active hour (`±1h` gets highest Timing Fit score).
- **Quiet hours:** `22:00–08:00` user-local by default. If a user typically opens Wysa late at night (e.g., **Rohan at 1:00 AM** with sleep struggles), QuietPulse shifts the nudge safely to **9:00 PM** (one hour before quiet hours start) instead of pinging at 1 AM.
- **Anti-clustering floor:** Minimum `20h` between pushes (configurable live in the Policy Lab).
- **Organic cancellation:** If the user opens Wysa organically before a queued push fires, cancel the push immediately.

---

## 6. How Nudges Avoid Feeling Intrusive or Repetitive

1. **Restraint by default (low caps):** Even daily users receive at most **3 pushes/week**, and only when net utility clears the minimum score threshold (`35`).
2. **Respecting silence as a "no":** Consecutive ignored pushes trigger exponential backoff (**1 ignore → 48h · 2 → 5d · 3 → 14d · 4+ → auto-pause**). The app stops chasing disengaged users instead of escalating volume.
3. **One-tap control & snooze:** Every card offers explicit escape hatches (*Snooze 3d*, *Pause reminders*, *Monthly only*, *I'm doing better*).
4. **Template rotation (14-day cooldown):** Prevents repeating the same wording or theme family back-to-back.
5. **Graceful channel downgrade:** If OS push permission is off or user hits fatigue limits, fall back to a silent in-app card (no nagging OS permission re-prompts) or optional monthly email reset.

---

## 7. Quiet vs. Daily Users (Full Lifecycle Matrix + 7 Personas)

Instead of a binary *"active vs. inactive"* split, QuietPulse assigns users to distinct states demonstrated by the 7 synthetic personas inside the prototype:

| Lifecycle State | Synthetic Persona | Cap | Copy Goal & Tone | Channel Strategy |
|---|---|---|---|---|
| **Daily Anchor** | **Aarav Menon** *(6/7d active, 85% tool completion)* | 3 / 7d | Light habit reinforcement; skip days he opens organically | Push @ preferred hour (`8 PM`) |
| **Situational / Tool User** | *(Dynamic state when tool completion `>= 70%`, `<= 8` sessions/14d)* | 3 / 7d | Anchor to recurring trigger window & favorite completed tool | Push (tool-specific safe lock screen) |
| **Early Drift (3–6d)** | **Meera Nair** *(Day 5 quiet after work stress)* | 2 / 7d | Warm continuity, zero guilt; broad theme revealed *in-app only* | Push (privacy-safe lock screen) |
| **Deep Quiet (7–20d)** | **Rohan Kulkarni** *(Day 18 quiet, 1 AM sleep logs, 2 ignores)* | 1 / 7d | Explicit permission to step away; 30s fresh re-entry; quiet-hour safe | Push shifted to `9 PM` → In-app |
| **Ignore-Exhausted** | **Ananya Verma** *(Ignored 4 consecutive pushes)* | Paused | Treat silence as "not right now"; stop push spam completely | Auto-paused (optional monthly email if opted in) |
| **Dormant (21d+)** | *(Dynamic state at `>= 21d` quiet)* | 1 / 21d | Respectful *"open door / set my rhythm"* check-in; zero urgency | Optional email / paused |
| **Healthy Graduation** | **Priya Deshmukh** *(Dropped 8 → 3 sessions, steady positive trend)* | 1 closure | Affirm progress (*"Needing us less is a win"*); then shift to light mode | Single affirming card, then quiet |
| **Sensitive / Safety-Gated** | **Kabir Shah** *(Recent acute-distress message)* | **0 / 7d** | Hard-stop automated pushes; calm support & helpline access | **In-app only** (empty lock screen) |
| **Cold Start (Low Data)** | **Sam Rao** *(Day 2, 1 short onboarding chat)* | 2 / 7d | Honest low-confidence prompt asking preferred rhythm — no guessing | Push / in-app onboarding pick |

---

## 8. Measuring Whether Nudges Help Rather Than Annoy

### Metric Hierarchy

- **North Star Metric:** **Helpful Re-engagement Rate** — % of delivered nudges followed within 24h by a completed chat or coping tool *and* positive/non-dismissed micro-feedback.
- **Leading Indicators:** Tool completion rate after tap · Opt-in rhythm retention · Open timing inside safe window.
- **Safety & Annoyance Guardrails (must not regress):**
  - OS notification mute / opt-out rate (%)
  - 48h app uninstall rate following a push
  - Quick-dismiss (`< 3s`) and `"Too often"` tap rate
  - **Distress-flag push violations = 0 (zero tolerance)**
- **Anti-Metrics (deliberately NOT optimized):**
  - **Raw push open rate (CTR) alone** — rewards curiosity bait and anxiety.
  - **Streak length / DAU at all costs** — penalizes non-linear recovery.
  - **Total time spent in chat** — longer sessions can reflect rumination rather than progress.

### Synthetic Cohort Model (Directional Trade-off Stress-Test)

The **`Insights & Experiment`** tab runs a reproducible (seeded PRNG) 1,000-user × 30-day simulation comparing:
1. **Naive Growth (CTR-Maximized):** Daily pushes, guilt streaks, raw chat-quote previews, no distress stop.
2. **Generic Fixed-Time:** Safe generic check-ins every 3 days at 9 AM local, no adaptation.
3. **QuietPulse Adaptive Engine:** Full 4-stage pipeline with backoff, safety stops, and privacy lock.

Sliders let reviewers stress-test *fatigue sensitivity*, *privacy-leak sensitivity*, *distress prevalence*, and *graduation share* — explicitly illustrating the core trade-off: **QuietPulse intentionally sends far fewer pushes and avoids sensational lock-screen hooks**, trading lower raw push volume for **zero distress violations**, lower opt-out/churn, and higher **helpful re-engagements per push**. *(All numbers in the cohort simulator are clearly labeled synthetic — not empirical Wysa benchmarks.)*

### Production A/B Experiment Plan

| Element | Specification |
|---|---|
| **Hypothesis** | Privacy-safe, backoff-aware nudges will lift **Helpful Re-engagement per Push** by `>= 15%` relative and cut **OS notification opt-outs** by `>= 20%` vs. fixed generic check-ins, with zero safety regressions. |
| **Randomization** | **User-level** (prevents cross-push contamination), stratified by lifecycle state (Daily / Drift / Quiet) and baseline distress tier. 50/50 Control vs. QuietPulse (+ optional 10% no-nudge holdout for incrementality). |
| **Duration & Power** | **28 days minimum** (+14d cooldown observation so novelty fades), sized for 80% power (`α = 0.05`) and non-inferiority on opt-out/churn guardrails. |
| **Qualitative Pairing** | 1-tap micro-survey (*"Felt helpful / Neutral / Too intrusive"*) plus **12 short interviews** specifically targeting quiet users who snoozed or muted reminders. |
| **Kill-Switch Triggers** | **Immediate rollback** if: (1) `>= 1` confirmed automated push fires after a crisis-flagged session; (2) any sensitive term appears in lock-screen payload logs; (3) notification opt-outs spike `> +15%` relative vs. Control for 72h; or (4) clinical ops raises a concern. |

---

## 9. Explicit Assumptions, V1 Trade-offs & Rollout Plan

### Explicit Assumptions
1. **Synthetic data only:** All 7 personas, chat snippets, and cohort simulations are fabricated to demonstrate logic and trade-offs.
2. **Shared-device privacy risk is widespread:** Especially across shared family devices and workplace stigma contexts, so lock-screen redaction defaults **ON**.
3. **Upstream clinical safety:** The client-side regex classifier in `src/engine/classifier.ts` is strictly a transparent demo stand-in. Production crisis-adjacent flags must come from Wysa's clinically validated safety models with human escalation.
4. **Coached/B2B care window:** Assumed a 24h post-session hold applies where users have human therapist/coaching sessions (self-serve users bypass this rule).
5. **Healthy graduation exists:** Reduced usage following positive mood trends represents success, not churn.

### V1 Scope Trade-offs (What Was Cut & Why)
- **Cut: Black-box LLM-generated push copy.** Unaudited generative notifications risk hallucinated advice, tone slips, or accidental chat-quote leaks. V1 uses clinically reviewable two-layer templates.
- **Cut: RL / contextual bandits in V1.** Hard to audit and fragile on cold-start users. Deterministic weighted scoring ships faster, debugs cleanly, and produces clean baseline data first.
- **Accepted: Lower raw push volume & curiosity CTR.** Privacy-safe previews sacrifice sensational hooks in exchange for user trust and lower opt-out rates.
- **Cut: SMS / WhatsApp outreach.** Higher consent burden and intrusion; V1 stays strictly within OS push → silent in-app card → optional monthly email.

### 3-Phase Rollout Plan
1. **Phase 1 · Weeks 1–2 (Shadow Mode & Clinical Audit):** Run the 4-stage engine silently alongside existing notifications. Measure what % of current pushes would have been suppressed, deferred, or redacted, and review flagged edge cases with Wysa's clinical team.
2. **Phase 2 · Weeks 3–6 (Safe Pilot & A/B Test):** Launch stratified 50/50 test (excluding acute-crisis tiers from experimental copy) with live kill-switches, opt-in rhythm controls, and 1-tap helpfulness feedback.
3. **Phase 3 · Post-Validation (Timing Optimization & Localization):** Only after safety and annoyance guardrails hold, test lightweight contextual bandits strictly *inside* the Stage 1–2 hard guardrails, plus Hindi/Hinglish and tone preferences (*warm & gentle* vs. *brief & practical*).

### Open Questions for Clinical, Design & Engineering Teams
- What exact cool-off period after a crisis-adjacent chat should trigger re-entry — and should it require clinician sign-off or explicit user opt-in?
- How do OS-level notification summaries (iOS Apple Intelligence / Android summaries) interact with two-layer privacy-safe previews?
- For insomnia users, should an opted-in *sleep-aid mode* cleanly allow evening wind-down prompts without loosening broader quiet-hour protections?
- How can we distinguish OS Focus Mode batch-clears from genuine user disengagement/ignores?

---

## 10. Honest AI Usage Log (Per JD Instructions)

- **Where AI helped:** Brainstorming edge-case personas, scaffolding the React/TypeScript/Tailwind prototype and Vitest test suite, drafting initial two-layer copy variations, and structuring the seeded synthetic cohort model.
- **What was checked & revised:**
  - Wrote automated unit tests (`src/engine/__tests__/evaluator.test.ts`, **16/16 passing**) verifying that **all 63 `(template × theme)` lock-screen previews** contain zero forbidden sensitive, diagnostic, or guilt terms — catching and removing words like *"anxious"*, *"streak"*, *"miss you"*, and raw chat cues.
  - Revised midnight-wrapping quiet-hours math so a **1:00 AM insomnia user** shifts safely to **9:00 PM** (before quiet hours) instead of triggering at midnight or 8:00 AM.
  - Added **Healthy Graduation** and **Human Therapist `< 24h`** states after checking where standard churn/retention logic breaks down in mental health.
  - Fixed Vite asset paths (`base: './'`) so static deployment works cleanly on any host or subpath.
  - Diagnosed GitHub Actions runner queue delays via the GitHub API and deployed the production bundle directly to Vercel (**HTTP 200 verified**).
- **What was rejected:**
  - Rejected wiring a live LLM API to generate notification text (unsafe to ship unaudited in mental health, adds latency/cost, and breaks zero-key reviewer testing).
  - Rejected inventing fake "Wysa uplift benchmarks" — replaced with an explicitly labeled, reproducible synthetic cohort model with adjustable assumption sliders.
