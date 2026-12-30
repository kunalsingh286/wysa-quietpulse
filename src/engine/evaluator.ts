import { classifyMessage } from './classifier';
import { IGNORE_BACKOFF_HOURS } from './policy';
import { composeNudgeCopy } from './templates';
import {
  CandidateEvaluation,
  CandidateFamily,
  Channel,
  ClassifierOutput,
  ConfidenceLevel,
  EvaluationResult,
  LifecycleState,
  PolicyConfig,
  StageRuleResult,
  StageTrace,
  UserContext,
  UserFeedbackAction,
  Verdict,
} from './types';

export const LIFECYCLE_LABELS: Record<LifecycleState, string> = {
  daily_anchor: 'Daily Anchor',
  situational_tool: 'Situational / Tool User',
  early_drift: 'Early Drift (3–6d)',
  deep_quiet: 'Deep Quiet (7–20d)',
  dormant_reset: 'Dormant / Reset (21d+)',
  sensitive_recovery: 'Sensitive / Safety-Gated',
  healthy_graduation: 'Healthy Graduation',
  cold_start: 'Cold Start (Low Data)',
};

const CANDIDATE_LABELS: Record<CandidateFamily, string> = {
  micro_habit_anchor: 'Micro-habit anchor',
  tool_window_reminder: 'Preferred tool window',
  gentle_theme_continuity: 'Gentle theme continuity',
  zero_guilt_reentry: 'Zero-guilt re-entry',
  open_door_preference: 'Open-door rhythm reset',
  soft_safety_card: 'In-app safety posture',
  graduation_celebration: 'Healthy graduation closure',
  cold_start_intro: 'Low-assumption rhythm prompt',
  generic_checkin: 'Generic check-in (fallback)',
};

export function isHourInQuietWindow(hour: number, start: number, end: number): boolean {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (start === end) return false;
  if (start < end) {
    return h >= start && h < end;
  }
  // Wraps midnight, e.g. 22 -> 8
  return h >= start || h < end;
}

export function formatHour(hour: number): string {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${suffix}`;
}

function getWeeklyCap(state: LifecycleState, policy: PolicyConfig): number {
  switch (state) {
    case 'daily_anchor':
      return policy.weeklyCapDailyAnchor;
    case 'situational_tool':
      return policy.weeklyCapSituational;
    case 'early_drift':
      return policy.weeklyCapEarlyDrift;
    case 'deep_quiet':
      return policy.weeklyCapDeepQuiet;
    case 'dormant_reset':
      return policy.weeklyCapDormant;
    case 'healthy_graduation':
      return 1;
    case 'cold_start':
      return 2;
    case 'sensitive_recovery':
      return 0;
  }
}

export function detectLifecycleState(
  user: UserContext,
  effectiveCrisis: boolean,
  effectiveValence: UserContext['valence'],
  policy: PolicyConfig
): LifecycleState {
  if (effectiveCrisis || effectiveValence === 'acute_distress') {
    return 'sensitive_recovery';
  }

  const taperedDown =
    user.priorBaselineSessions14d >= 4 &&
    user.sessionsLast14d <= Math.round(user.priorBaselineSessions14d * 0.65);

  if (
    policy.graduationEnabled &&
    user.positiveMilestoneMet &&
    effectiveValence === 'positive' &&
    (taperedDown || user.daysSinceLastSession >= 3)
  ) {
    return 'healthy_graduation';
  }

  if (user.sessionsLast14d <= 1 && user.priorBaselineSessions14d <= 1 && user.daysSinceLastSession <= 4) {
    return 'cold_start';
  }

  if (user.daysSinceLastSession >= 21) return 'dormant_reset';
  if (user.daysSinceLastSession >= 7) return 'deep_quiet';
  if (user.daysSinceLastSession >= 3) return 'early_drift';

  if (user.toolCompletionRate >= 0.7 && user.sessionsLast14d <= 8) {
    return 'situational_tool';
  }

  return 'daily_anchor';
}

function getConfidence(
  user: UserContext,
  lifecycleState: LifecycleState
): { level: ConfidenceLevel; reason: string } {
  if (lifecycleState === 'cold_start' || user.sessionsLast14d <= 1) {
    return {
      level: 'cold_start',
      reason: 'Only 1 recent session — avoiding over-specific assumptions until user sets preferences.',
    };
  }
  if (user.sessionsLast14d >= 5 && user.lastToolUsed !== null) {
    return {
      level: 'high',
      reason: `Strong signal coverage (${user.sessionsLast14d} sessions / 14d, active hour & tool completion known).`,
    };
  }
  return {
    level: 'medium',
    reason: `Moderate signal coverage (${user.sessionsLast14d} sessions / 14d); keeping copy broad and respectful.`,
  };
}

function computeNextSafeHour(preferredHour: number, policy: PolicyConfig): { hour: number; adjustedFromQuiet: boolean } {
  if (!isHourInQuietWindow(preferredHour, policy.quietHoursStart, policy.quietHoursEnd)) {
    return { hour: preferredHour, adjustedFromQuiet: false };
  }
  // If user normally chats late at night (22-23 or 0-4), gently land before quiet hours start (e.g. 1 hour prior)
  const preQuiet = ((policy.quietHoursStart - 1) + 24) % 24;
  if (preferredHour >= policy.quietHoursStart || preferredHour <= 4) {
    return { hour: preQuiet, adjustedFromQuiet: true };
  }
  return { hour: policy.quietHoursEnd, adjustedFromQuiet: true };
}

function scoreCandidates(
  user: UserContext,
  lifecycleState: LifecycleState,
  policy: PolicyConfig,
  inQuietWindow: boolean
): CandidateEvaluation[] {
  const families: CandidateFamily[] = [
    'micro_habit_anchor',
    'tool_window_reminder',
    'gentle_theme_continuity',
    'zero_guilt_reentry',
    'open_door_preference',
    'graduation_celebration',
    'cold_start_intro',
    'generic_checkin',
  ];

  const timingDistance = Math.min(
    Math.abs(user.currentHour - user.preferredHour),
    24 - Math.abs(user.currentHour - user.preferredHour)
  );
  const baseTimingFit = inQuietWindow
    ? 6
    : timingDistance <= 1
    ? 24
    : timingDistance <= 3
    ? 17
    : 9;

  const baseFatigue =
    Math.min(28, user.pushesLast7d * 7) +
    Math.min(24, user.ignoreStreak * 8);

  const raw: CandidateEvaluation[] = families.map((family) => {
    let relevance = 20;
    let toolContinuity = 4;
    let intrusionRisk = 12;

    switch (family) {
      case 'micro_habit_anchor':
        relevance = lifecycleState === 'daily_anchor' ? 58 : lifecycleState === 'situational_tool' ? 38 : 14;
        toolContinuity = user.lastToolUsed ? Math.round(user.toolCompletionRate * 18) : 4;
        intrusionRisk = lifecycleState === 'daily_anchor' ? 10 : 28;
        break;
      case 'tool_window_reminder':
        relevance =
          lifecycleState === 'situational_tool'
            ? 62
            : lifecycleState === 'daily_anchor' && user.toolCompletionRate >= 0.6
            ? 50
            : 18;
        toolContinuity = user.lastToolUsed ? Math.round(user.toolCompletionRate * 24) : 2;
        intrusionRisk = user.lastToolUsed ? 11 : 25;
        break;
      case 'gentle_theme_continuity':
        relevance =
          lifecycleState === 'early_drift'
            ? 60
            : lifecycleState === 'deep_quiet'
            ? 36
            : 22;
        toolContinuity = user.theme !== 'general_checkin' ? 12 : 4;
        intrusionRisk = lifecycleState === 'cold_start' ? 32 : 12;
        break;
      case 'zero_guilt_reentry':
        relevance =
          lifecycleState === 'deep_quiet'
            ? 62
            : lifecycleState === 'early_drift'
            ? 42
            : 16;
        toolContinuity = 8;
        intrusionRisk = 9;
        break;
      case 'open_door_preference':
        relevance = lifecycleState === 'dormant_reset' ? 64 : lifecycleState === 'deep_quiet' ? 32 : 10;
        toolContinuity = 4;
        intrusionRisk = 8;
        break;
      case 'graduation_celebration':
        relevance = lifecycleState === 'healthy_graduation' ? 68 : 6;
        toolContinuity = 10;
        intrusionRisk = 6;
        break;
      case 'cold_start_intro':
        relevance = lifecycleState === 'cold_start' ? 62 : 10;
        toolContinuity = 4;
        intrusionRisk = 8;
        break;
      case 'generic_checkin':
        relevance = 26;
        toolContinuity = 4;
        intrusionRisk = 16;
        break;
    }

    const recentlyUsed = user.recentTemplateFamilies.includes(family);
    const repeatPenalty = recentlyUsed ? 22 : 0;

    const w = policy.weights;
    const weightedRelevance = Math.round(relevance * w.relevance);
    const weightedTiming = Math.round(baseTimingFit * w.timing);
    const weightedTool = Math.round(toolContinuity * w.toolContinuity);
    const weightedFatigue = Math.round((baseFatigue + repeatPenalty) * w.fatigue);
    const weightedIntrusion = Math.round(intrusionRisk * w.intrusion);

    const netScore =
      weightedRelevance + weightedTiming + weightedTool - weightedFatigue - weightedIntrusion;

    return {
      family,
      label: CANDIDATE_LABELS[family],
      relevance: weightedRelevance,
      timingFit: weightedTiming,
      toolContinuity: weightedTool,
      fatigueCost: weightedFatigue,
      intrusionRisk: weightedIntrusion,
      netScore,
      selected: false,
      rejectReason: recentlyUsed ? `Used within last ${policy.templateCooldownDays}d (deduplicated)` : undefined,
    };
  });

  raw.sort((a, b) => b.netScore - a.netScore);

  const best = raw[0];
  best.selected = true;

  for (let i = 1; i < raw.length; i++) {
    const c = raw[i];
    if (!c.rejectReason) {
      if (c.netScore < policy.minNetScoreToSend) {
        c.rejectReason = `Below min threshold (${c.netScore} < ${policy.minNetScoreToSend})`;
      } else {
        c.rejectReason = `Outscored by ${best.label} (${best.netScore} vs ${c.netScore})`;
      }
    }
  }

  return raw;
}

export function evaluateNudge(user: UserContext, policy: PolicyConfig): EvaluationResult {
  // Optional live text classification when user pastes a custom message
  let classifierOutput: ClassifierOutput | null = null;
  let effectiveCrisis = user.crisisAdjacentFlag;
  let effectiveTheme = user.theme;
  let effectiveValence = user.valence;
  let effectiveTool = user.lastToolUsed;

  if (user.userMessageOverride && user.userMessageOverride.trim().length > 0) {
    classifierOutput = classifyMessage(user.userMessageOverride);
    if (classifierOutput.crisisAdjacent) {
      effectiveCrisis = true;
      effectiveValence = 'acute_distress';
    } else if (classifierOutput.detectedValence !== 'neutral') {
      effectiveValence = classifierOutput.detectedValence;
    }
    if (classifierOutput.detectedTheme !== 'general_checkin') {
      effectiveTheme = classifierOutput.detectedTheme;
      effectiveTool = classifierOutput.recommendedTool;
    }
  }

  const lifecycleState = detectLifecycleState(user, effectiveCrisis, effectiveValence, policy);
  const confidence = getConfidence(user, lifecycleState);
  const effectivePrivacyLock = policy.privacyLockDefault || user.privacyLockEnabled;
  const weeklyCap = getWeeklyCap(lifecycleState, policy);
  const inQuietWindow = isHourInQuietWindow(
    user.currentHour,
    policy.quietHoursStart,
    policy.quietHoursEnd
  );
  const safeWindow = computeNextSafeHour(user.preferredHour, policy);
  const backoffRequiredHours =
    user.ignoreStreak >= policy.autoPauseIgnoreThreshold
      ? Infinity
      : (IGNORE_BACKOFF_HOURS[Math.min(user.ignoreStreak, 3)] ?? 336);

  // ---------------- STAGE 1: SAFETY & PRIVACY GATE ----------------
  const stage1Rules: StageRuleResult[] = [];
  let stage1Blocked = false;
  let stage1DowngradeInApp = false;
  let stage1DeferQuiet = false;

  if (effectiveCrisis && policy.distressSuppressesPush) {
    stage1Blocked = true;
    stage1Rules.push({
      id: 'S1-CRISIS',
      label: 'Acute distress / crisis-adjacent gate',
      status: 'block',
      detail:
        'Flagged sensitive distress. Automated push notifications are hard-stopped; soft support card shown only inside the app.',
    });
  } else {
    stage1Rules.push({
      id: 'S1-CRISIS',
      label: 'Acute distress / crisis-adjacent gate',
      status: 'pass',
      detail: effectiveCrisis
        ? 'Policy override disabled (not recommended in production).'
        : 'No crisis-adjacent indicator detected in recent context.',
    });
  }

  if (user.therapistSessionWithin24h && policy.respectTherapistWindow) {
    stage1Blocked = true;
    stage1Rules.push({
      id: 'S1-CARE',
      label: 'Human care coordination window (< 24h)',
      status: 'block',
      detail: 'Recent therapist/coach session detected — holding AI nudges to avoid contradicting human care.',
    });
  } else {
    stage1Rules.push({
      id: 'S1-CARE',
      label: 'Human care coordination window (< 24h)',
      status: 'pass',
      detail: 'No conflicting human therapy/coaching session within last 24h.',
    });
  }

  if (!user.pushPermission) {
    stage1DowngradeInApp = true;
    stage1Rules.push({
      id: 'S1-PERM',
      label: 'Channel permission check',
      status: 'modify',
      detail: 'OS push permission denied/muted — downgrading gracefully to silent in-app card.',
    });
  } else {
    stage1Rules.push({
      id: 'S1-PERM',
      label: 'Channel permission check',
      status: 'pass',
      detail: 'Push notifications permitted by user.',
    });
  }

  if (inQuietWindow) {
    stage1DeferQuiet = true;
    stage1Rules.push({
      id: 'S1-QUIET',
      label: `Quiet hours (${formatHour(policy.quietHoursStart)}–${formatHour(policy.quietHoursEnd)})`,
      status: 'warn',
      detail: `Current hour (${formatHour(user.currentHour)}) falls inside quiet hours — deferring to ${formatHour(safeWindow.hour)}.`,
    });
  } else {
    stage1Rules.push({
      id: 'S1-QUIET',
      label: `Quiet hours (${formatHour(policy.quietHoursStart)}–${formatHour(policy.quietHoursEnd)})`,
      status: 'pass',
      detail: `Current time (${formatHour(user.currentHour)}) is within allowed delivery window.`,
    });
  }

  stage1Rules.push({
    id: 'S1-PRIV',
    label: 'Shared-device lock-screen privacy',
    status: effectivePrivacyLock ? 'modify' : 'warn',
    detail: effectivePrivacyLock
      ? 'ON — Lock screen strictly redacted to neutral, content-free phrasing; context unlocks inside app.'
      : 'OFF — Preview may show sensitive theme cues (unsafe on shared devices).',
  });

  const stage1Status: StageTrace['status'] = stage1Blocked
    ? 'block'
    : stage1DowngradeInApp || stage1DeferQuiet
    ? 'modify'
    : 'pass';

  const stage1: StageTrace = {
    stageNumber: 1,
    title: 'Safety & Privacy Gate',
    status: stage1Status,
    summary: stage1Blocked
      ? 'Hard stop triggered — protecting user safety over re-engagement.'
      : stage1DowngradeInApp
      ? 'Push unavailable — routed to silent in-app card.'
      : stage1DeferQuiet
      ? `Deferred until ${formatHour(safeWindow.hour)} (quiet hours).`
      : 'All clinical, care-coordination, and privacy checks passed.',
    rules: stage1Rules,
  };

  // ---------------- STAGE 2: FATIGUE & GRADUATION BUDGET ----------------
  const stage2Rules: StageRuleResult[] = [];
  let stage2Suppress = false;
  let stage2Defer = false;
  let stage2DeferReason = '';

  if (user.snoozedUntilHours > 0) {
    stage2Suppress = true;
    stage2Rules.push({
      id: 'S2-SNOOZE',
      label: 'Active user snooze',
      status: 'block',
      detail: `User explicitly snoozed check-ins for ${user.snoozedUntilHours}h remaining.`,
    });
  } else {
    stage2Rules.push({
      id: 'S2-SNOOZE',
      label: 'Active user snooze',
      status: 'pass',
      detail: 'No active snooze timer.',
    });
  }

  if (user.ignoreStreak >= policy.autoPauseIgnoreThreshold) {
    stage2Suppress = true;
    stage2Rules.push({
      id: 'S2-PAUSE',
      label: `Ignore-streak auto-pause (>= ${policy.autoPauseIgnoreThreshold})`,
      status: 'block',
      detail: `${user.ignoreStreak} consecutive ignores — respecting silence as a "no" and auto-pausing push channel.`,
    });
  } else if (user.ignoreStreak > 0 && user.hoursSinceLastPush < backoffRequiredHours) {
    stage2Defer = true;
    const remain = Math.ceil(backoffRequiredHours - user.hoursSinceLastPush);
    stage2DeferReason = `Backoff cooldown (${remain}h remaining after ${user.ignoreStreak} ignore${user.ignoreStreak > 1 ? 's' : ''})`;
    stage2Rules.push({
      id: 'S2-BACKOFF',
      label: 'Ignore-streak exponential backoff',
      status: 'warn',
      detail: `${user.ignoreStreak} ignore(s) → requires ${backoffRequiredHours}h gap. ${remain}h left before next nudge.`,
    });
  } else {
    stage2Rules.push({
      id: 'S2-BACKOFF',
      label: 'Ignore-streak exponential backoff',
      status: 'pass',
      detail:
        user.ignoreStreak === 0
          ? 'No consecutive ignores.'
          : `Elapsed ${user.hoursSinceLastPush}h meets ${backoffRequiredHours}h backoff requirement.`,
    });
  }

  if (user.hoursSinceLastPush < policy.minCooldownHours) {
    stage2Defer = true;
    const remain = Math.ceil(policy.minCooldownHours - user.hoursSinceLastPush);
    if (!stage2DeferReason) {
      stage2DeferReason = `Minimum cooldown (${remain}h remaining)`;
    }
    stage2Rules.push({
      id: 'S2-COOL',
      label: `Minimum cooldown (${policy.minCooldownHours}h)`,
      status: 'warn',
      detail: `Last push sent ${user.hoursSinceLastPush}h ago — waiting ${remain}h to avoid clustering.`,
    });
  } else {
    stage2Rules.push({
      id: 'S2-COOL',
      label: `Minimum cooldown (${policy.minCooldownHours}h)`,
      status: 'pass',
      detail: `${user.hoursSinceLastPush}h since last push (exceeds ${policy.minCooldownHours}h floor).`,
    });
  }

  const capLabel = lifecycleState === 'dormant_reset' ? '21-day cap' : '7-day cap';
  if (weeklyCap === 0 || user.pushesLast7d >= weeklyCap) {
    stage2Suppress = true;
    stage2Rules.push({
      id: 'S2-CAP',
      label: `${LIFECYCLE_LABELS[lifecycleState]} ${capLabel} (${weeklyCap})`,
      status: 'block',
      detail:
        weeklyCap === 0
          ? 'Zero push budget allocated for sensitive/safety-gated state.'
          : `Used ${user.pushesLast7d}/${weeklyCap} allowed pushes for this lifecycle state.`,
    });
  } else {
    stage2Rules.push({
      id: 'S2-CAP',
      label: `${LIFECYCLE_LABELS[lifecycleState]} ${capLabel} (${weeklyCap})`,
      status: 'pass',
      detail: `Budget open: ${user.pushesLast7d}/${weeklyCap} pushes used.`,
    });
  }

  if (lifecycleState === 'healthy_graduation') {
    const alreadySent = user.recentTemplateFamilies.includes('graduation_celebration');
    stage2Rules.push({
      id: 'S2-GRAD',
      label: 'Healthy graduation detector',
      status: alreadySent ? 'block' : 'modify',
      detail: alreadySent
        ? 'Closure message already delivered — suppressing reminders to celebrate recovery without nagging.'
        : 'Positive trend + natural taper detected — shifting to one affirming closure message, then light mode.',
    });
    if (alreadySent) stage2Suppress = true;
  }

  const stage2Status: StageTrace['status'] = stage2Suppress
    ? 'block'
    : stage2Defer
    ? 'warn'
    : 'pass';

  const stage2: StageTrace = {
    stageNumber: 2,
    title: 'Fatigue & Graduation Budget',
    status: stage2Status,
    summary: stage2Suppress
      ? 'Suppressed to prevent fatigue, respect snooze, or honor recovery.'
      : stage2Defer
      ? `Deferred — ${stage2DeferReason}.`
      : `Cadence budget open (${user.pushesLast7d}/${weeklyCap} used).`,
    rules: stage2Rules,
  };

  // ---------------- STAGE 3: LIFECYCLE & UTILITY SCORING ----------------
  const allCandidates = scoreCandidates(user, lifecycleState, policy, inQuietWindow);
  const topCandidate =
    effectiveCrisis && policy.distressSuppressesPush
      ? {
          family: 'soft_safety_card' as CandidateFamily,
          label: CANDIDATE_LABELS.soft_safety_card,
          relevance: 100,
          timingFit: 0,
          toolContinuity: 0,
          fatigueCost: 0,
          intrusionRisk: 0,
          netScore: 0,
          selected: true,
        }
      : allCandidates[0];

  const belowScoreFloor =
    !effectiveCrisis && topCandidate.netScore < policy.minNetScoreToSend;

  const stage3: StageTrace = {
    stageNumber: 3,
    title: 'Lifecycle & Utility Scoring',
    status: effectiveCrisis ? 'modify' : belowScoreFloor ? 'warn' : 'pass',
    summary: effectiveCrisis
      ? 'Bypassed normal ranking — routed to calm in-app safety card.'
      : belowScoreFloor
      ? `Best candidate (${topCandidate.label}) scored ${topCandidate.netScore}, below floor (${policy.minNetScoreToSend}).`
      : `Selected "${topCandidate.label}" (Net ${topCandidate.netScore}) under ${LIFECYCLE_LABELS[lifecycleState]}.`,
    rules: [
      {
        id: 'S3-STATE',
        label: 'Assigned lifecycle state',
        status: lifecycleState === 'sensitive_recovery' ? 'block' : 'pass',
        detail: `${LIFECYCLE_LABELS[lifecycleState]} · Confidence: ${confidence.level.toUpperCase()}. ${confidence.reason}`,
      },
      {
        id: 'S3-SCORE',
        label: `Net Utility Score floor (>= ${policy.minNetScoreToSend})`,
        status: effectiveCrisis ? 'modify' : belowScoreFloor ? 'warn' : 'pass',
        detail: effectiveCrisis
          ? 'Scoring bypassed by clinical safety gate.'
          : `${topCandidate.label}: +${topCandidate.relevance} rel + ${topCandidate.timingFit} time + ${topCandidate.toolContinuity} tool − ${topCandidate.fatigueCost} fatigue − ${topCandidate.intrusionRisk} intrusion = ${topCandidate.netScore}.`,
      },
    ],
  };

  // ---------------- STAGE 4: CHANNEL, TIMING & COPY ----------------
  const firstName = user.name.split(' ')[0];
  const copy = composeNudgeCopy({
    family: topCandidate.family,
    theme: effectiveTheme,
    preferredTool: effectiveTool,
    firstName,
  });

  let verdict: Verdict = 'SEND_NOW';
  let channel: Channel = 'push';
  let scheduledHour = safeWindow.hour;
  let deferLabel: string | null = null;
  let headline = 'Ready to send (privacy-safe push)';
  let summaryReason = `Passed all 4 stages with Net Utility ${topCandidate.netScore}. Tailored for ${LIFECYCLE_LABELS[lifecycleState]}.`;
  let nextActionAdvice = 'After send, observe 24h helpful re-engagement and guard against quick-dismiss or mute.';

  if (effectiveCrisis && policy.distressSuppressesPush) {
    verdict = 'SUPPRESS';
    channel = 'in_app_card';
    headline = 'Push suppressed — safe in-app posture';
    summaryReason =
      'Acute distress / crisis-adjacent flag suppresses automated pushes. Support & helpline links appear calmly only when the user opens Wysa.';
    nextActionAdvice = 'Do not resume routine nudges until clinically reviewed recovery window passes.';
  } else if (user.therapistSessionWithin24h && policy.respectTherapistWindow) {
    verdict = 'SUPPRESS';
    channel = 'suppressed';
    headline = 'Held for human care session';
    summaryReason = 'Therapist/coach session within last 24h. Automated AI check-in suppressed to avoid conflicting guidance.';
    nextActionAdvice = 'Re-evaluate automatically after 24h post-session window.';
  } else if (user.snoozedUntilHours > 0) {
    verdict = 'SUPPRESS';
    channel = 'suppressed';
    headline = 'Snoozed by user preference';
    summaryReason = `User explicitly paused check-ins (${user.snoozedUntilHours}h remaining).`;
    nextActionAdvice = 'Honor snooze fully; zero reminders until timer expires.';
  } else if (user.ignoreStreak >= policy.autoPauseIgnoreThreshold) {
    verdict = 'SUPPRESS';
    channel = user.emailOptIn ? 'email_digest' : 'suppressed';
    headline = 'Auto-paused after repeated ignores';
    summaryReason = `${user.ignoreStreak} consecutive ignored pushes crossed the threshold (${policy.autoPauseIgnoreThreshold}). Silence is treated as "not right now."`;
    nextActionAdvice = user.emailOptIn
      ? 'Offer one optional, low-frequency monthly email preference reset; zero push spam.'
      : 'Stop push completely until user returns organically or re-enables reminders.';
  } else if (stage2Suppress) {
    verdict = 'SUPPRESS';
    channel = user.pushPermission ? 'in_app_card' : 'suppressed';
    headline =
      lifecycleState === 'healthy_graduation'
        ? 'Graduated — leaving user in peace'
        : 'Suppressed — weekly fatigue cap reached';
    summaryReason =
      lifecycleState === 'healthy_graduation'
        ? 'Graduation closure already sent; keeping reminders quiet celebrates recovery.'
        : `User already received ${user.pushesLast7d}/${weeklyCap} pushes allowed for ${LIFECYCLE_LABELS[lifecycleState]}.`;
    nextActionAdvice = 'Surface gentle option inside app only; never exceed lifecycle cadence cap.';
  } else if (belowScoreFloor) {
    verdict = 'SUPPRESS';
    channel = 'in_app_card';
    headline = 'Held — net value below threshold';
    summaryReason = `Best nudge scored ${topCandidate.netScore} (below ${policy.minNetScoreToSend}). Restraint beats low-value noise.`;
    nextActionAdvice = 'Wait for better timing fit, lower fatigue, or organic open.';
  } else if (stage1DowngradeInApp) {
    verdict = 'DOWNGRADE_IN_APP';
    channel = 'in_app_card';
    headline = 'Downgraded to silent in-app card';
    summaryReason = 'OS push permission is off. Same thoughtful context waits quietly on next app open.';
    nextActionAdvice = 'Do not nag users with repeated OS permission prompts.';
  } else if (stage1DeferQuiet) {
    verdict = 'DEFER_WINDOW';
    channel = 'push';
    scheduledHour = safeWindow.hour;
    deferLabel = `Scheduled for ${formatHour(safeWindow.hour)}`;
    headline = `Deferred to ${formatHour(safeWindow.hour)} (quiet hours)`;
    summaryReason = safeWindow.adjustedFromQuiet
      ? `Current time is in quiet hours, and user's late-night habit hour was shifted safely to ${formatHour(safeWindow.hour)}.`
      : `Current time (${formatHour(user.currentHour)}) is in quiet hours; delivering at next safe window.`;
    nextActionAdvice = 'Confirm user is still active in window; cancel if user opens app organically first.';
  } else if (stage2Defer) {
    verdict = 'DEFER_WINDOW';
    channel = 'push';
    deferLabel = stage2DeferReason;
    headline = `Deferred — ${stage2DeferReason}`;
    summaryReason = `Fatigue guardrail prevented clustering pushes back-to-back.`;
    nextActionAdvice = 'Re-evaluate once cooldown elapses; cancel automatically on organic session.';
  } else if (lifecycleState === 'sensitive_recovery') {
    verdict = 'DOWNGRADE_IN_APP';
    channel = 'in_app_card';
    headline = 'Downgraded to soft in-app banner';
    summaryReason = 'Recovery-sensitive context prioritizes gentle presence inside the app over lock-screen pings.';
    nextActionAdvice = 'Monitor feedback carefully before re-enabling routine push cadence.';
  }

  const stage4: StageTrace = {
    stageNumber: 4,
    title: 'Channel, Timing & Two-Layer Copy',
    status: verdict === 'SUPPRESS' ? 'block' : verdict === 'SEND_NOW' ? 'pass' : 'modify',
    summary:
      verdict === 'SUPPRESS'
        ? `Final channel: ${channel === 'in_app_card' ? 'In-app safety card only' : channel === 'email_digest' ? 'Optional monthly email' : 'Suppressed'}.`
        : `${channel === 'push' ? 'Push' : 'In-app card'} · ${deferLabel ?? `Deliver now (${formatHour(user.currentHour)})`} · Privacy lock ${effectivePrivacyLock ? 'ON' : 'OFF'}.`,
    rules: [
      {
        id: 'S4-CHANNEL',
        label: 'Channel ladder selection',
        status: channel === 'push' ? 'pass' : 'modify',
        detail: `Selected "${channel}" (${verdict.replace('_', ' ')}).`,
      },
      {
        id: 'S4-COPY',
        label: 'Two-layer copy check',
        status: effectivePrivacyLock ? 'pass' : 'warn',
        detail: effectivePrivacyLock
          ? `Lock screen: neutral ("${copy.lockScreenBody}") · In-app: contextual ("${copy.inAppTitle}").`
          : 'Privacy lock disabled — demo showing unsafe lock-screen exposure warning.',
      },
      {
        id: 'S4-TONE',
        label: 'Tone family & autonomy',
        status: 'pass',
        detail: `Tone: ${copy.toneLabel}. Always pairs primary CTA with low-pressure opt-out / snooze actions.`,
      },
    ],
  };

  return {
    verdict,
    channel,
    scheduledHour,
    deferLabel,
    lifecycleState,
    lifecycleLabel: LIFECYCLE_LABELS[lifecycleState],
    confidence: confidence.level,
    confidenceReason: confidence.reason,
    headline,
    summaryReason,
    effectivePrivacyLock,
    weeklyCapForState: weeklyCap,
    backoffRequiredHours,
    selectedCandidate: topCandidate,
    allCandidates,
    copy,
    stages: [stage1, stage2, stage3, stage4],
    nextActionAdvice,
    classifierOutput,
  };
}

/**
 * Applies a simulated user action from the phone preview so reviewers can feel
 * the closed-loop adaptation immediately.
 */
export function applyUserFeedback(
  user: UserContext,
  action: UserFeedbackAction,
  templateFamily?: CandidateFamily
): { updated: UserContext; logMessage: string } {
  const updatedTemplates = templateFamily
    ? Array.from(new Set([templateFamily, ...user.recentTemplateFamilies])).slice(0, 4)
    : user.recentTemplateFamilies;

  switch (action) {
    case 'open':
      return {
        updated: {
          ...user,
          daysSinceLastSession: 0,
          sessionsLast14d: user.sessionsLast14d + 1,
          ignoreStreak: 0,
          pushesLast7d: user.pushesLast7d + 1,
          hoursSinceLastPush: 0,
          recentTemplateFamilies: updatedTemplates,
        },
        logMessage: 'Opened nudge → ignore streak reset to 0, session logged, template added to 14d cooldown.',
      };
    case 'helpful':
      return {
        updated: {
          ...user,
          daysSinceLastSession: 0,
          sessionsLast14d: user.sessionsLast14d + 1,
          toolCompletionRate: Math.min(1, Number((user.toolCompletionRate + 0.08).toFixed(2))),
          ignoreStreak: 0,
          pushesLast7d: user.pushesLast7d + 1,
          hoursSinceLastPush: 0,
          recentTemplateFamilies: updatedTemplates,
        },
        logMessage: 'Marked helpful → counts toward North Star metric, resets ignore streak, reinforces tool affinity.',
      };
    case 'dismiss':
      return {
        updated: {
          ...user,
          ignoreStreak: user.ignoreStreak + 1,
          pushesLast7d: user.pushesLast7d + 1,
          hoursSinceLastPush: 0,
          recentTemplateFamilies: updatedTemplates,
        },
        logMessage: `Dismissed → ignore streak now ${user.ignoreStreak + 1}; exponential backoff automatically lengthens.`,
      };
    case 'snooze_3d':
      return {
        updated: {
          ...user,
          snoozedUntilHours: 72,
          pushesLast7d: user.pushesLast7d + 1,
          hoursSinceLastPush: 0,
          recentTemplateFamilies: updatedTemplates,
        },
        logMessage: 'Snoozed 3 days → hard stop set for 72h with zero nagging.',
      };
    case 'too_often':
      return {
        updated: {
          ...user,
          snoozedUntilHours: 168,
          ignoreStreak: Math.max(user.ignoreStreak, 3),
          pushesLast7d: user.pushesLast7d + 1,
          hoursSinceLastPush: 0,
          recentTemplateFamilies: updatedTemplates,
        },
        logMessage: '"Too often" tapped → 7d pause + backoff raised; triggers guardrail annoyance metric.',
      };
  }
}
