# Submission Brief — QuietPulse (Wysa Problem 2 · Personalised Nudges)

**Applicant Deliverable:** Working interactive web prototype (`QuietPulse`) + unit-tested decision engine + this concise product brief.  
**Data Notice:** 100% synthetic personas, chats, and cohort simulation. Independent concept, not clinical advice or real Wysa data.

---

## 1. Problem Framing & Thesis

Wysa supports people during vulnerable moments—not just casual habit tracking. Yet most mobile notification systems optimize for **raw open rate (CTR)**, which fails mental-health users in four concrete ways:

1. **Guilt & avoidance spirals:** *"We miss you!"* and *"Don't break your streak!"* increase shame for drifting users and drive mutes/uninstalls.
2. **Lock-screen privacy exposure:** Referencing raw chats (*"Still stressed about your manager?"*) puts users at risk on shared phones, desks, or unsafe homes.
3. **Tone-deaf automation over distress:** Sending cheerful reminders after an acute-distress conversation feels robotic, invalidating, or dangerous.
4. **Treating recovery as churn:** Chasing users who improved and naturally need Wysa less misaligns retention with wellbeing.

**Product thesis:** *In mental health, a great nudge engine is a **restraint engine** first and a **re-engagement engine** second.*

---

## 2. How QuietPulse Works (4-Stage Deterministic Pipeline)

1. **Stage 1 · Safety & Privacy Gate (Hard Stops)**
   - Acute distress / crisis-adjacent flag → hard-stop automated push; surface calm support & helpline access only inside the app.
   - Human therapist/coach session `< 24h` (assumed for coached/B2B tiers) → hold AI nudges to avoid conflicting guidance.
   - OS push permission denied → downgrade gracefully to silent in-app card.
   - Quiet hours (`22:00–08:00` local, configurable) → defer cleanly (e.g., 1 AM sleep-user window shifts safely to 9 PM).
   - **Shared-device Privacy Lock (ON by default)** → enforces **two-layer copy**: generic, dignified lock screen preview; emotional context unlocks only inside the app.

2. **Stage 2 · Fatigue, Backoff & Healthy Graduation**
   - Minimum cooldown (`>= 20h`) + rolling 7-day push caps scaled by lifecycle state.
   - **Ignore-streak exponential backoff:** 1 ignore → 48h, 2 → 5d, 3 → 14d, **4+ → auto-pause** push channel until user opts back in.
   - **Healthy graduation detector:** Positive mood trend + natural session taper triggers one affirming closure card, then quiet optional mode.
   - Template deduplication (14-day cooldown).

3. **Stage 3 · Lifecycle State & Transparent Utility Scoring**
   - Six+ distinct states: `Daily Anchor`, `Situational Tool User`, `Early Drift (3–6d)`, `Deep Quiet (7–20d)`, `Dormant (21d+)`, `Sensitive / Safety-Gated`, `Healthy Graduation`, and `Cold Start (Low Data)`.
   - Inspectable score: `Relevance + Timing Fit + Tool Continuity − Fatigue Cost − Intrusion Risk`. Displays both the winner and **why runner-ups were rejected**.

4. **Stage 4 · Channel Ladder & Two-Layer Copy**
   - `PUSH` → `SILENT IN-APP CARD` → `OPTIONAL MONTHLY EMAIL` → `SUPPRESSED`.
   - Every card includes low-pressure autonomy controls (*Snooze 3d*, *I'm doing okay*, *Remind less often*).

---

## 3. Quiet vs. Daily Users (Direct Comparison)

| User State | Push Cap | Tone & Strategy | Channel |
|---|---|---|---|
| **Daily Anchor** | 3/wk | Light habit reinforcement; skip days they open organically | Push @ preferred hour |
| **Early Drift (3–6d)** | 2/wk | Warm, zero-guilt continuity; broad theme *inside app only* | Push (privacy-safe lock) |
| **Deep Quiet (7–20d)** | 1/wk | Explicit permission to step away; 30-sec fresh re-entry | Push → In-app card |
| **Dormant (21d+)** | 1/21d | Respectful rhythm-reset prompt; auto-pause on silence | Optional email / paused |
| **Safety-Gated** | **0/wk** | Automated push hard-stopped; calm support resources | In-app only |

---

## 4. Signals Used vs. Deliberately Excluded

- **Used (10 signals):** Days since last session, preferred active hour, tool completion rate, coarse theme bucket (redacted on lock screen), coarse valence/trend, ignore streak & quick-dismiss, snooze/"too often", crisis-adjacent flag, shared-device privacy mode, recent therapist session flag.
- **Explicitly Excluded:** Raw chat quotes on lock screens, inferred clinical diagnoses, streak/loss-aversion timers, raw time-in-app optimization, social graphs/GPS.

---

## 5. How We Measure Help vs. Annoyance

- **North Star:** *Helpful Re-engagement Rate* (% of delivered nudges followed within 24h by a completed chat/tool + positive or non-dismissed signal).
- **Guardrails (must not regress):** OS notification opt-out/mute %, 48h uninstall post-push, quick-dismiss (`<3s`), `"Too often"` taps, and **distress-flag push violations = 0**.
- **Anti-Metrics (deliberately not maximized):** Raw CTR alone, streak length, total chat duration.
- **A/B Test Plan:** 28-day user-level randomized test (+14d cooldown), stratified by lifecycle state & baseline distress tier, 50/50 Control vs. QuietPulse (+ optional 10% holdout), paired with 1-tap micro-feedback and 12 interviews with quiet/muting users.
- **Kill Switches:** ≥1 push sent after crisis flag, any sensitive keyword leaked in lock-screen logs, >15% relative spike in opt-outs over 72h, or clinical ops escalation.

---

## 6. Explicit Assumptions & V1 Trade-offs

### Assumptions
1. All personas, chats, and 1,000-user cohort numbers are **synthetic** to demonstrate logic and trade-offs.
2. Shared-device / privacy-stigma risk is high enough to default lock-screen redaction **ON**.
3. Production safety screening uses Wysa's clinically validated models (the prototype's keyword tagger is a demo-only stand-in).
4. B2B/coached tiers may have human therapist/coach sessions within 24h.
5. Tapering usage alongside positive trend indicates **healthy graduation**, not churn.

### What Was Cut from V1 (and Why)
- **No black-box LLM push copy generation:** Unaudited generative copy risks hallucinations, tone errors, and quote leaks. V1 ships clinically reviewable templates.
- **No RL / contextual bandits in V1:** Hard to debug and risky on cold-start users. Deterministic scoring ships safely first and generates clean training logs.
- **Accepted lower raw push volume & curiosity CTR:** Privacy-safe previews intentionally sacrifice sensational hooks for user trust and lower opt-out rates.
- **No SMS/WhatsApp:** Higher consent burden and intrusion; keep V1 within OS push → in-app card → optional email.

---

## 7. Honest AI Usage Log (As Requested in JD)

- **Where AI helped:** Brainstorming edge-case personas, scaffolding the React/TypeScript/Tailwind prototype and Vitest suite, drafting copy variations, and structuring the seeded cohort simulation.
- **What was checked & revised:**
  - Wrote automated unit tests verifying **all 63 `(template × theme)` lock-screen previews** contain zero forbidden sensitive, diagnostic, or guilt terms (caught and removed phrasing like *"anxious"*, *"streak"*, *"miss you"*).
  - Fixed midnight-wrapping quiet hours so a 1 AM sleep-trouble user is safely shifted to **9 PM** instead of receiving a midnight ping or 8 AM mismatch.
  - Added explicit `"Healthy Graduation"` and `"Human Therapist < 24h"` states after realizing standard churn logic misses both.
- **What was rejected:**
  - Rejected adding a live LLM API call to generate push text (unsuitable for unaudited mental-health notifications and breaks offline reviewer testing).
  - Rejected fabricated "Wysa conversion lift" claims — replaced with an explicitly labeled, reproducible synthetic cohort model with live assumption sliders.

---

## 8. Optional 75-Second Loom Walkthrough Script

- **0:00–0:15 (Hook):** *"I picked Problem 2 because in mental health, a great nudge engine is a restraint engine first. This is QuietPulse—a working 4-stage engine on synthetic data."*
- **0:15–0:35 (Privacy + Safety Aha):** Start on **Meera (Day 5 Quiet)** → toggle **Unsafe preview** vs. **Privacy safe** → tap **In-App Card** → switch to **Kabir (Safety-Gated)** and show the empty lock screen with hard push suppression.
- **0:35–0:50 (Closed-loop & Quiet vs. Daily):** Click **Dismiss** twice on Meera to show backoff rising, then open **Quiet vs. Daily (30d)** and click **Force 3 Ignores** to show auto-pause in action.
- **0:50–1:10 (Insights & Trade-offs):** Open **Insights & Experiment** → point out North Star vs. Anti-Metrics, drag fatigue sensitivity slider in the seeded 1,000-user model, mention zero distress violations and kill-switches.
- **1:10–1:15 (Close):** Open **PM Brief & AI Log** — note assumptions, what was cut from V1, and invite them to run the 16 unit tests.
