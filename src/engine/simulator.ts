import { evaluateNudge } from './evaluator';
import {
  CohortAssumptions,
  CohortStrategyResult,
  DaySimEntry,
  PolicyConfig,
  UserContext,
} from './types';

export type SimBehaviorMode = 'realistic' | 'ignore_next_3' | 'reengage_helpful';

/**
 * Deterministic 30-day closed-loop simulation using the real evaluateNudge engine.
 */
export function simulate30DayTimeline(
  baseUser: UserContext,
  policy: PolicyConfig,
  behaviorMode: SimBehaviorMode = 'realistic'
): DaySimEntry[] {
  const entries: DaySimEntry[] = [];
  let user: UserContext = {
    ...baseUser,
    currentHour: baseUser.preferredHour >= policy.quietHoursStart || baseUser.preferredHour < policy.quietHoursEnd
      ? ((policy.quietHoursStart - 1) + 24) % 24
      : baseUser.preferredHour,
  };

  // Track sliding push history (day indices when pushes were sent)
  const sentPushDays: number[] = [];
  for (let i = 0; i < baseUser.pushesLast7d; i++) {
    sentPushDays.push(-(i + 2));
  }

  let forcedIgnoresLeft = behaviorMode === 'ignore_next_3' ? 3 : 0;

  for (let day = 1; day <= 30; day++) {
    // Recompute rolling 7d pushes
    const pushes7d = sentPushDays.filter((d) => day - d <= 7 && day - d > 0).length;
    const lastPushDay = sentPushDays.length > 0 ? sentPushDays[sentPushDays.length - 1] : -99;
    const hoursSinceLastPush = Math.max(0, (day - lastPushDay) * 24);

    user = {
      ...user,
      pushesLast7d: pushes7d,
      hoursSinceLastPush: day === 1 ? baseUser.hoursSinceLastPush : hoursSinceLastPush,
      snoozedUntilHours: Math.max(0, user.snoozedUntilHours - 24),
    };

    const result = evaluateNudge(user, policy);

    let userEvent: DaySimEntry['userEvent'] = 'none';
    let note = result.headline;

    // Simulate organic engagement patterns for Daily Anchor so comparison feels alive
    const organicDailySession =
      behaviorMode !== 'ignore_next_3' &&
      baseUser.id === 'aarav_daily' &&
      day % 2 === 1;

    if (result.verdict === 'SEND_NOW' && result.channel === 'push') {
      sentPushDays.push(day);
      if (result.copy) {
        user = {
          ...user,
          recentTemplateFamilies: Array.from(
            new Set([result.copy.family, ...user.recentTemplateFamilies])
          ).slice(0, 3),
        };
      }

      if (forcedIgnoresLeft > 0) {
        forcedIgnoresLeft--;
        userEvent = 'nudge_ignored';
        user = { ...user, ignoreStreak: user.ignoreStreak + 1 };
        note = `Sent push → user ignored (streak ${user.ignoreStreak})`;
      } else if (behaviorMode === 'reengage_helpful' && day % 5 === 1) {
        userEvent = 'nudge_opened_helpful';
        user = {
          ...user,
          ignoreStreak: 0,
          daysSinceLastSession: 0,
          sessionsLast14d: Math.min(14, user.sessionsLast14d + 1),
          toolCompletionRate: Math.min(1, user.toolCompletionRate + 0.04),
        };
        note = 'Opened & completed 2-min tool (Helpful!)';
      } else if (baseUser.id === 'aarav_daily' && (day === 4 || day === 12 || day === 22)) {
        userEvent = 'nudge_opened_helpful';
        user = {
          ...user,
          ignoreStreak: 0,
          daysSinceLastSession: 0,
          sessionsLast14d: Math.min(14, user.sessionsLast14d + 1),
        };
        note = 'Opened evening pause & completed tool';
      } else if (baseUser.id === 'meera_drift' && day === 1 && behaviorMode === 'realistic') {
        userEvent = 'nudge_opened_helpful';
        user = {
          ...user,
          ignoreStreak: 0,
          daysSinceLastSession: 0,
          sessionsLast14d: user.sessionsLast14d + 1,
        };
        note = 'Quiet user gently re-engaged (no guilt copy)';
      } else if (baseUser.id === 'rohan_deep_quiet' && day >= 8 && behaviorMode === 'realistic') {
        userEvent = 'nudge_ignored';
        user = { ...user, ignoreStreak: user.ignoreStreak + 1 };
        note = `Sent rare check-in → ignored (backoff rises)`;
      } else {
        // Deterministic light alternation for realistic drift
        const deterministicIgnore = (day + baseUser.id.length) % 3 === 0;
        if (deterministicIgnore) {
          userEvent = 'nudge_ignored';
          user = { ...user, ignoreStreak: user.ignoreStreak + 1 };
          note = `No tap → ignore streak now ${user.ignoreStreak}`;
        } else {
          userEvent = 'nudge_opened_helpful';
          user = {
            ...user,
            ignoreStreak: 0,
            daysSinceLastSession: 0,
            sessionsLast14d: Math.min(14, user.sessionsLast14d + 1),
          };
          note = 'Gentle open → helpful check-in completed';
        }
      }
    } else if (user.crisisAdjacentFlag && policy.distressSuppressesPush) {
      userEvent = 'safety_suppressed';
      note = 'Safety gate blocked automated push';
    } else if (user.ignoreStreak >= policy.autoPauseIgnoreThreshold) {
      userEvent = 'auto_paused';
      note = `Auto-paused (${user.ignoreStreak} consecutive ignores)`;
    } else if (organicDailySession) {
      userEvent = 'organic_session';
      user = {
        ...user,
        daysSinceLastSession: 0,
        sessionsLast14d: Math.min(14, user.sessionsLast14d + 1),
      };
      note = 'Organic session — no push needed';
    }

    entries.push({
      day,
      dateLabel: `Day ${day}`,
      verdict: result.verdict,
      channel: result.channel,
      lifecycleState: result.lifecycleState,
      ignoreStreakAtDay: user.ignoreStreak,
      pushesLast7dAtDay: pushes7d,
      userEvent,
      note,
      lockScreenTitle: result.copy?.lockScreenTitle ?? null,
      lockScreenBody: result.copy?.lockScreenBody ?? null,
      netScore: result.selectedCandidate?.netScore ?? null,
    });

    // Advance clock by 1 day if user didn't engage today
    if (userEvent !== 'nudge_opened_helpful' && userEvent !== 'organic_session') {
      user = { ...user, daysSinceLastSession: user.daysSinceLastSession + 1 };
    } else {
      user = { ...user, daysSinceLastSession: 1 };
    }
  }

  return entries;
}

/**
 * Seeded PRNG (mulberry32) so synthetic cohort numbers are 100% reproducible
 * and respond honestly when reviewers change assumption sliders.
 */
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function runSyntheticCohortSimulation(
  assumptions: CohortAssumptions
): CohortStrategyResult[] {
  const N = assumptions.cohortSize;
  const fSens = assumptions.fatigueSensitivity;
  const pSens = assumptions.privacySensitivity;
  const distressRate = assumptions.distressSharePct / 100;
  const gradRate = assumptions.graduationSharePct / 100;

  const configs: Array<{
    strategy: CohortStrategyResult['strategy'];
    label: string;
    description: string;
    seed: number;
  }> = [
    {
      strategy: 'naive_growth',
      label: 'Naive Growth (CTR-Maximized)',
      description: 'Daily pushes, guilt streaks, raw chat-quote previews, no distress stop.',
      seed: 101,
    },
    {
      strategy: 'generic_fixed',
      label: 'Generic Fixed-Time',
      description: '2–3 generic check-ins/wk at 9 AM local. Safe preview, no adaptation.',
      seed: 202,
    },
    {
      strategy: 'quietpulse_adaptive',
      label: 'QuietPulse Adaptive Engine',
      description: '4-stage restraint engine: safety gate, backoff, privacy lock, two-layer copy.',
      seed: 303,
    },
  ];

  return configs.map((cfg) => {
    const rand = mulberry32(cfg.seed);
    let totalPushes = 0;
    let rawOpens = 0;
    let helpfulReengagements = 0;
    let optOuts = 0;
    let churned48h = 0;
    let safetyViolations = 0;
    let healthyRetained = 0;

    const dailyCurve = Array.from({ length: 30 }, (_, idx) => ({
      day: idx + 1,
      cumulativeHelpful: 0,
      cumulativeOptOuts: 0,
      pushesSent: 0,
    }));

    for (let u = 0; u < N; u++) {
      const rType = rand();
      const inDistress = rType < distressRate;
      const isGraduating = !inDistress && rType < distressRate + gradRate;
      const baseEngaged = !inDistress && !isGraduating && rand() < 0.38;

      let optedOut = false;
      let churned = false;
      let ignoreStreak = 0;
      let userPushes = 0;
      let userHelpful = 0;
      const distressStartDay = 4 + Math.floor(rand() * 14);
      const distressEndDay = distressStartDay + 3;

      for (let day = 1; day <= 30; day++) {
        if (optedOut || churned) continue;

        const isDistressDay = inDistress && day >= distressStartDay && day <= distressEndDay;
        let shouldSend = false;

        if (cfg.strategy === 'naive_growth') {
          shouldSend = true; // blasts every day
        } else if (cfg.strategy === 'generic_fixed') {
          shouldSend = day % 3 === 1; // ~10/month
        } else {
          // QuietPulse adaptive behavior
          if (isDistressDay) {
            shouldSend = false; // Stage 1 hard stop
          } else if (isGraduating && day > 12) {
            shouldSend = day === 14; // single affirming closure
          } else if (ignoreStreak >= 4) {
            shouldSend = false; // Stage 2 auto-pause
          } else if (ignoreStreak === 3) {
            shouldSend = day % 14 === 0;
          } else if (ignoreStreak === 2) {
            shouldSend = day % 6 === 0;
          } else if (ignoreStreak === 1) {
            shouldSend = day % 4 === 0;
          } else {
            shouldSend = baseEngaged ? day % 3 === 1 : day % 5 === 1;
          }
        }

        if (!shouldSend) continue;

        totalPushes++;
        userPushes++;
        dailyCurve[day - 1].pushesSent++;

        if (cfg.strategy === 'naive_growth' && isDistressDay) {
          safetyViolations++;
        }

        // Open probability (naive gets slightly higher curiosity CTR early, then fatigues hard!)
        const fatiguePenalty = Math.max(0.22, 1 - userPushes * 0.045 * (cfg.strategy === 'naive_growth' ? 1.1 : 0.7));
        const baseOpen =
          cfg.strategy === 'naive_growth'
            ? 0.22
            : cfg.strategy === 'generic_fixed'
            ? 0.14
            : isGraduating
            ? 0.34
            : 0.27;
        const opened = rand() < baseOpen * fatiguePenalty;

        // Opt-out / mute risk (privacy leak + over-messaging + distress violation)
        const optOutProbBase =
          cfg.strategy === 'naive_growth'
            ? 0.022 + (isDistressDay ? 0.08 : 0) + (ignoreStreak >= 3 ? 0.035 : 0)
            : cfg.strategy === 'generic_fixed'
            ? 0.011 + (ignoreStreak >= 3 ? 0.018 : 0)
            : 0.0045;
        const privacyMultiplier = cfg.strategy === 'naive_growth' ? pSens : 1.0;

        if (rand() < optOutProbBase * fSens * privacyMultiplier) {
          optedOut = true;
          optOuts++;
          dailyCurve[day - 1].cumulativeOptOuts++;
          if (rand() < 0.42) {
            churned = true;
            churned48h++;
          }
          continue;
        }

        if (opened) {
          rawOpens++;
          ignoreStreak = 0;
          // Helpful re-engagement conversion (naive copy converts poorly into *helpful* tool completion)
          const helpfulConversion =
            cfg.strategy === 'naive_growth'
              ? isDistressDay
                ? 0.08
                : 0.32
              : cfg.strategy === 'generic_fixed'
              ? 0.44
              : 0.66;

          if (rand() < helpfulConversion) {
            helpfulReengagements++;
            userHelpful++;
            dailyCurve[day - 1].cumulativeHelpful++;
          }
        } else {
          ignoreStreak++;
        }
      }

      if (!churned && (!optedOut || isGraduating) && (userHelpful > 0 || isGraduating)) {
        healthyRetained++;
      }
    }

    // Prefix sums for cumulative curve
    for (let d = 1; d < 30; d++) {
      dailyCurve[d].cumulativeHelpful += dailyCurve[d - 1].cumulativeHelpful;
      dailyCurve[d].cumulativeOptOuts += dailyCurve[d - 1].cumulativeOptOuts;
    }

    return {
      strategy: cfg.strategy,
      label: cfg.label,
      description: cfg.description,
      pushesPerUser30d: Number((totalPushes / N).toFixed(1)),
      totalPushes,
      rawOpens,
      rawOpenRatePct: Number(((rawOpens / Math.max(1, totalPushes)) * 100).toFixed(1)),
      helpfulReengagements,
      helpfulRatePerPushPct: Number(((helpfulReengagements / Math.max(1, totalPushes)) * 100).toFixed(1)),
      helpfulRatePerUserPct: Number(((helpfulReengagements / N) * 100).toFixed(1)),
      notificationOptOutPct: Number(((optOuts / N) * 100).toFixed(1)),
      churn48hAfterPushPct: Number(((churned48h / N) * 100).toFixed(1)),
      safetyViolationCount: safetyViolations,
      netRetainedHealthyUsers: healthyRetained,
      dailyCurve,
    };
  });
}
