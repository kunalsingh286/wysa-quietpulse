# QuietPulse — Personalised Nudges for Wysa

**Role:** Product & Insights Intern (December 2026) · Problem 2  
**Live prototype:** https://wysa-quietpulse.vercel.app/  
**Code & tests:** https://github.com/kunalsingh286/wysa-quietpulse  

*Note: Everything here uses synthetic data. The 7 user personas, chat snippets, and cohort model are made up to test the logic. This is an independent concept project, not real Wysa data or clinical advice.*

---

## Why I built it this way

When I started thinking about notifications for a mental-health app, my first instinct was to write better re-engagement copy: friendlier reminders, smarter timing, a bit of chat context. Pretty quickly that felt like the wrong starting point.

Most consumer apps tune notifications to get more opens. In a mental-health app, chasing opens backfires in four pretty obvious ways:

1. **Guilt pushes people away.** Messages like *"We miss you!"* or *"Don't lose your streak"* add pressure on top of an already bad week. People don't come back because they feel bad; they mute the app.
2. **Lock screens aren't private.** If someone chats about a tough day with their manager, a push that says *"Still stressed about your manager?"* can be read by a parent, roommate, or coworker glancing at the phone.
3. **Automation after a rough chat feels cold.** Sending a cheerful daily check-in right after someone expresses acute distress is worse than sending nothing.
4. **People who improve look like churn.** If a user chats less because they're genuinely doing better, blasting them with "come back" reminders treats recovery as a failure.

So I flipped the main question. Instead of *"what nudge gets the click?"*, I built the system around *"should we send anything right now, and how little should we say on the lock screen?"*

**QuietPulse** is a working, browser-only decision engine and simulator that answers that question for any user state. I used plain deterministic rules instead of an LLM wrapper so anyone can see the exact reason a nudge fired, got delayed, or got blocked.

---

## Quick way to click through it (about a minute)

Since I didn't include a video, here's the fastest path through **https://wysa-quietpulse.vercel.app/**:

- Start on **Meera Nair** (5 days quiet after work stress). Click **Unsafe preview** on the phone frame to see what a naive personalized notification would expose, then switch back to **Privacy safe** and open the **In-App Card** tab.
- Click **Kabir Shah** in the top strip. He represents a recent acute-distress chat. Notice the lock screen stays empty and Stage 1 hard-blocks the push.
- Go back to **Meera** and click **Dismiss** twice below the phone. Watch the ignore streak go up and the backoff timer kick in.
- Open **Quiet vs. Daily (30d)** and hit **Force 3 Ignores** to see how the engine stops chasing people who aren't responding.
- Open **Policy & Signals Lab** and change a weekly cap or quiet-hour slider. Flip back to the simulator and the decision updates right away.
- Back on the main tab, type something into **"Test a custom chat message"** (for example, `"Awake at 3 AM anxious about deadlines"` or `"I want to end my life"`) to watch the rules react live.

---

## How the engine decides

Every nudge candidate goes through four stages in `src/engine/evaluator.ts`. If an earlier stage stops it, later stages don't override it.

### Stage 1: Safety and privacy checks
These are hard stops. No score or engagement target can bypass them.
- If a recent message looks like acute distress or crisis-adjacent, automated pushes stop completely. Support and helpline options only appear calmly if the user opens the app.
- If the user had a human therapist or coach session in the last 24 hours (relevant on coached/B2B plans), AI nudges pause so they don't clash with human guidance.
- If OS push permissions are off, it quietly falls back to an in-app card instead of nagging the user to turn notifications back on.
- Quiet hours default to 22:00 to 08:00 local time.
- Lock-screen privacy lock is **on by default**.

### Stage 2: Fatigue, backoff, and graduation
This stops the app from wearing users out.
- Active snoozes are respected immediately.
- Consecutive ignores back off exponentially: 1 ignore waits 48 hours, 2 waits 5 days, 3 waits 14 days, and 4 ignores auto-pause push notifications altogether until the user opens the app again or changes settings.
- Minimum cooldown between pushes is 20 hours.
- Rolling 7-day caps depend on how active the user is (3/wk for daily users, 2/wk for early drift, 1/wk for deep quiet, and 1 per 21 days for dormant users).
- If mood trends improve and usage tapers off naturally, it marks **Healthy Graduation**: one warm closure note saying it's good they need Wysa less, then light mode.
- The same template family won't repeat within 14 days.

### Stage 3: Picking the best candidate
Rather than a single "active vs. inactive" split, the engine assigns a lifecycle state (`Daily Anchor`, `Situational Tool User`, `Early Drift`, `Deep Quiet`, `Dormant`, `Healthy Graduation`, `Sensitive / Safety-Gated`, or `Cold Start`) and scores each candidate nudge:

`Net Score = Relevance + Timing Fit + Tool Continuity - Fatigue Cost - Intrusion Risk`

Anything below 35 gets held. The UI shows the winning nudge *and* the runners-up it rejected, plus a confidence label so new Day-2 users don't get over-personalized messages off a single chat.

### Stage 4: Channel and two-layer copy
Channels step down gracefully: `Push -> Silent in-app card -> Optional monthly email -> Suppressed`.

---

## Signals I chose (and what I left out)

| Signal | Privacy level | How it's used | Fallback for new users | Where it can go wrong |
|---|---|---|---|---|
| Days since last session | Low | Assigns lifecycle state and push cap | Onboarding date | Mistakes recovery for churn (handled by graduation check) |
| Preferred active hour | Low | Schedules near the user's usual open window | 19:00 local or onboarding pick | Late-night insomnia spikes (handled by quiet hours) |
| Tool completion rate | Low | Surfaces exercises the user actually finishes | Simple 30-sec check-in | Repeats one tool too often (handled by 14d rotation) |
| Coarse theme bucket | High (in-app only) | Shapes in-app card copy; never on lock screen | General check-in | Wrong tag feels weird (user can dismiss as not helpful) |
| Mood trend (coarse) | High (in-app only) | Spots improvement taper or tougher stretches | Neutral until 2+ chats | One bad day skews it (needs rolling smoothing) |
| Ignore streak / quick-dismiss | Low | Drives exponential backoff and auto-pause | Starts at 0 | OS Focus mode clears can look like ignores |
| Snooze / "Too often" tap | Low | Immediate 72h to 7d pause | Not needed | Hard to find inside long-press menus, so mirrored in-app |
| Crisis-adjacent flag | High (in-app only) | Hard-stops automated pushes | Always on from chat #1 | False negatives matter most; production needs clinical models |
| Privacy lock toggle | Low | Keeps lock-screen previews neutral | On by default | Slightly fewer curiosity clicks; worth the trust trade-off |
| Therapist session < 24h | Medium | Holds AI nudges after human care | Off for self-serve users | Stale calendar data fails safe to silence |

### Things I intentionally didn't use
- **Raw chat quotes on lock screens:** too risky on shared phones or at work.
- **Inferred diagnoses:** nudges aren't clinicians, and labeling people can backfire.
- **Streaks or countdown timers:** broken streaks punish people on rough weeks.
- **Raw time-in-app as a reward signal:** spending a long time in a mental-health chat can mean someone is spiraling, not having a great experience.
- **Location or contact graph data:** unnecessary for a check-in.

---

## Copy and timing

I split every notification into two layers:

1. **Lock screen (safe by default):** short, plain, no emotional labels, no guilt, no quotes. A unit test checks all 63 combinations (9 template families x 7 themes) to make sure none of them slip forbidden words like *anxious*, *depress*, *panic*, *lonely*, *manager*, *boss*, *miss you*, *streak*, *last chance*, or *crisis*.
2. **In-app card (after unlock):** gives the gentle context and drops the user straight into one useful small action (like 2-minute box breathing or a 3-word check-in), plus easy opt-out buttons (*"I'm doing okay"*, *"Not today"*, *"Snooze 3d"*, *"Remind less often"*).

Here's the difference for **Meera** (Day 5 quiet after talking about work stress):

- **What QuietPulse sends:** Lock screen reads `Wysa: A quiet minute is here if today calls for it. No rush.` After unlocking, the card reads: *"Work felt heavy earlier this week. Want a quiet two-minute reset before closing the day?"*
- **Generic baseline:** `Wysa check-in: How are you doing today? Tap to chat.` Safe, just not very useful or timed well.
- **What I wouldn't ship:** `We miss you! Haven't heard from you in 5 days — still stressed about your manager and deadlines?` Guilt plus a privacy leak.

On timing, nudges aim near the user's preferred active hour (+/- 1 hour). If someone usually opens the app at 1:00 AM because they can't sleep (like **Rohan** in the simulator), the engine doesn't ping them at 1:00 AM. It shifts the reminder to **9:00 PM**, before quiet hours start. If the user opens Wysa on their own first, the queued nudge gets canceled.

---

## How nudges change: daily users vs. quiet users

A simple "active vs. inactive" split misses too much. These are the main cases I modeled across the 7 personas:

| User state | Example persona | Cap | What changes | Channel |
|---|---|---|---|---|
| Daily Anchor | Aarav (6/7d active, finishes tools) | 3/wk | Light habit prompt; skip days he opens on his own | Push at 8 PM |
| Situational Tool User | Dynamic (high completion, fewer chats) | 3/wk | Points straight to their go-to exercise | Push at preferred hour |
| Early Drift (3-6d) | Meera (quiet after work stress) | 2/wk | Soft continuity, zero guilt; theme only inside app | Push (safe preview) |
| Deep Quiet (7-20d) | Rohan (18d quiet, 2 ignores, 1 AM user) | 1/wk | Gives permission to step away; 30s fresh start | Push moved to 9 PM |
| Auto-Paused | Ananya (4 ignored pushes in a row) | 0 | Stops chasing silence; waits for her to return | Paused / optional email |
| Dormant (21d+) | Dynamic | 1/21d | Simple "set my rhythm" preference check | Optional email / paused |
| Healthy Graduation | Priya (8 -> 3 chats, feeling steady) | 1 note | Congratulates progress, then drops to light mode | One card, then quiet |
| Safety-Gated | Kabir (acute distress flag) | 0 | Pauses all automated pushes; calm help in-app | In-app only |
| Cold Start | Sam (Day 2, 1 short chat) | 2/wk | Asks preferred rhythm instead of guessing | Push / in-app prompt |

---

## Measuring whether nudges help or annoy

If you only measure push open rate, you end up rewarding clickbait. Here's how I'd evaluate this instead:

- **Main metric:** **Helpful Re-engagement Rate.** Out of delivered nudges, how many lead within 24 hours to a completed chat or tool *without* a quick dismiss or negative feedback?
- **Supporting signals:** Tool completion after tapping, how many users keep their chosen reminder rhythm, and opens inside safe hours.
- **Guardrails (things that can't get worse):** OS notification mutes/opt-outs, 48-hour uninstalls right after a push, quick dismissals (< 3 seconds), `"Too often"` taps, and **distress-flag push violations = 0**.
- **Metrics I'd avoid optimizing:** raw CTR alone, streak length, and total chat minutes (longer chats aren't always healthier).

In the **Insights & Experiment** tab, I built a seeded 1,000-user, 30-day simulation comparing daily "growth-style" pushes, generic fixed-time check-ins, and QuietPulse. You can drag sliders for fatigue sensitivity, privacy sensitivity, distress share, and graduation share. The point isn't to pretend those numbers are real Wysa results (they aren't), but to make the trade-off visible: QuietPulse intentionally sends fewer pushes and skips flashy lock-screen hooks so it gets zero safety violations, fewer opt-outs, and more helpful sessions *per push*.

### How I'd test it for real
- **Hypothesis:** Compared with generic fixed-time check-ins, QuietPulse lifts helpful re-engagements per push by at least 15% relative and cuts notification opt-outs by at least 20%, with no safety regressions.
- **Setup:** User-level randomization, 50/50 split stratified by lifecycle state and baseline distress tier (plus a 10% holdout if volume allows). Run for **28 days** plus a 14-day cooldown lookback so novelty effects wash out.
- **Qualitative check:** Pair the numbers with a 1-tap micro-prompt (*"Helpful / Neutral / Too much"*) and about 12 short interviews, specifically including quiet users who muted or ignored reminders.
- **When to roll back immediately:**
  - Even 1 confirmed automated push sent after a crisis-flagged session.
  - Any sensitive keyword showing up in lock-screen payload logs.
  - Opt-outs rising more than 15% relative to control over 72 hours.
  - Any red flag raised by the clinical team.

---

## Assumptions, cuts, and next steps

### Assumptions I'm making
1. All personas, chats, and cohort numbers are synthetic.
2. Many users share phones or work around other people, so lock-screen privacy should start ON rather than being buried in settings.
3. The keyword tagger in `src/engine/classifier.ts` is just a stand-in so the demo runs offline without API keys. Production crisis detection must use Wysa's clinically validated models.
4. The 24-hour post-therapist hold applies to coached/B2B plans where Wysa knows a human session happened.
5. Lower usage paired with a steady positive trend often means the user is doing better, not churning.

### What I left out of V1 (on purpose)
- **LLM-generated push text:** too risky to send unaudited messages in mental health, and it breaks offline predictability. Reviewed templates are safer to ship first.
- **Reinforcement learning / bandits:** hard to inspect and shaky with cold-start data. Simple weighted rules let you see why everything happened and collect clean baseline logs first.
- **WhatsApp / SMS:** much higher intrusion and consent bar. V1 sticks to push, silent in-app cards, and optional email.
- **High raw push volume:** I accepted fewer total notifications and lower curiosity CTR in exchange for fewer mutes and better trust.

### Rollout path
1. **Weeks 1-2 (Shadow mode):** Run the rules alongside current notifications without changing what users receive. See how many live pushes would be blocked, delayed, or redacted, and review edge cases with clinical folks.
2. **Weeks 3-6 (Safe pilot):** Run the 50/50 test on non-crisis cohorts with live kill-switches and easy snooze/rhythm controls.
3. **Later:** Once guardrails hold, test lighter contextual timing tweaks *inside* the same hard safety rules, plus tone choices (*warm* vs. *brief*) and Hindi/Hinglish copy.

### Open questions I'd bring to clinical and engineering
- After a crisis-adjacent chat, how long should automated check-ins stay paused, and who clears re-entry (clinician sign-off or user opt-in)?
- How do iOS/Android AI notification summaries treat two-layer privacy-safe previews?
- Should an explicit "sleep help" mode let insomnia users opt into later evening prompts without loosening quiet hours for everyone else?
- Is there a reliable way to separate OS Focus-mode clears from a user genuinely ignoring a reminder?

---

## How I used AI (honest log)

- **Where it helped:** Brainstorming tricky user personas, scaffolding the React/TypeScript/Tailwind app and Vitest tests, drafting starting copy variations, and wiring up the seeded cohort simulator.
- **What I checked, fixed, or changed:**
  - Added a unit test checking all 63 lock-screen `(template x theme)` outputs against a forbidden-word list, and stripped words like *anxious*, *streak*, *miss you*, and chat references.
  - Caught a quiet-hours edge case where a 1:00 AM sleep user would get pushed at midnight or 8:00 AM, and shifted it safely to 9:00 PM instead.
  - Added the **Healthy Graduation** and **Therapist session < 24h** states after realizing standard retention rules miss both.
  - Set relative Vite paths (`base: './'`) for static hosting, spotted that GitHub Actions runs were stuck queued on my account via the API, and deployed straight to Vercel instead.
  - Rewrote this brief to be clearer, more direct, and stripped out filler.
- **What I rejected:**
  - Adding a live LLM API call to write notifications on the fly (unsafe without clinical review and breaks zero-key testing).
  - Using fake "Wysa uplift" stats. I kept the cohort simulator clearly marked synthetic with editable assumptions instead.
