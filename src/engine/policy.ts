import { PolicyConfig } from './types';

export const DEFAULT_POLICY: PolicyConfig = {
  minCooldownHours: 20,
  quietHoursStart: 22,
  quietHoursEnd: 8,
  privacyLockDefault: true,
  weeklyCapDailyAnchor: 3,
  weeklyCapSituational: 3,
  weeklyCapEarlyDrift: 2,
  weeklyCapDeepQuiet: 1,
  weeklyCapDormant: 1,
  autoPauseIgnoreThreshold: 4,
  distressSuppressesPush: true,
  respectTherapistWindow: true,
  graduationEnabled: true,
  minNetScoreToSend: 35,
  templateCooldownDays: 14,
  weights: {
    relevance: 1.0,
    timing: 1.0,
    toolContinuity: 1.0,
    fatigue: 1.0,
    intrusion: 1.0,
  },
};

export interface SignalSpec {
  signal: string;
  category: 'Behavioral' | 'Conversational' | 'Feedback' | 'Safety & Context';
  source: string;
  privacyTier: 'Low' | 'Medium' | 'High (Redacted on Lock Screen)';
  howUsed: string;
  coldStartFallback: string;
  failureMode: string;
}

export const SIGNAL_INVENTORY: SignalSpec[] = [
  {
    signal: 'Days since last session',
    category: 'Behavioral',
    source: 'App session log',
    privacyTier: 'Low',
    howUsed: 'Assigns lifecycle state (Daily, Early Drift, Deep Quiet, Dormant) and scales weekly push cap.',
    coldStartFallback: 'Uses onboarding timestamp + Day 1 flag.',
    failureMode: 'Confuses healthy recovery with churn — mitigated by Healthy Graduation check.',
  },
  {
    signal: 'Preferred active hour',
    category: 'Behavioral',
    source: 'Rolling 14d open histogram',
    privacyTier: 'Low',
    howUsed: 'Schedules nudges inside the user’s natural reflection window instead of generic 9 AM blasts.',
    coldStartFallback: 'Default early evening (19:00 local) or user onboarding pick.',
    failureMode: 'Late-night spikes during insomnia could push sleep-disrupting pings; gated by quiet hours.',
  },
  {
    signal: 'Tool completion rate',
    category: 'Behavioral',
    source: 'Exercise telemetry',
    privacyTier: 'Low',
    howUsed: 'Matches recurring users to micro-tools they actually finish (e.g., 2-min breathing vs journaling).',
    coldStartFallback: 'Offer lowest-friction 30-second check-in.',
    failureMode: 'Over-suggests one tool until stale — mitigated by 14d template rotation.',
  },
  {
    signal: 'Coarse theme bucket',
    category: 'Conversational',
    source: 'On-device / server-side classifier (coarse enum)',
    privacyTier: 'High (Redacted on Lock Screen)',
    howUsed: 'Shapes in-app landing card only (e.g., work stress, sleep); never printed verbatim on lock screen.',
    coldStartFallback: 'General check-in theme; no guessing.',
    failureMode: 'Misclassified theme feels uncanny; requires user-facing "Not quite right" dismiss loop.',
  },
  {
    signal: 'Coarse valence & trend',
    category: 'Conversational',
    source: 'Post-session mood + text signal',
    privacyTier: 'High (Redacted on Lock Screen)',
    howUsed: 'Detects improvement taper (graduation) or strained windows requiring softer tone.',
    coldStartFallback: 'Assumed neutral until 2+ sessions.',
    failureMode: 'Single bad day skews trend — smoothed over rolling sessions.',
  },
  {
    signal: 'Ignore streak & quick-dismiss',
    category: 'Feedback',
    source: 'Notification delivery + dismiss events',
    privacyTier: 'Low',
    howUsed: 'Exponential backoff (1→48h, 2→5d, 3→14d, 4+→auto-pause) so silence is respected as a "no".',
    coldStartFallback: 'Streak = 0.',
    failureMode: 'OS-cleared notifications can look like ignores; capped by monthly reset option.',
  },
  {
    signal: 'Snooze / "Too often" tap',
    category: 'Feedback',
    source: 'Actionable notification buttons',
    privacyTier: 'Low',
    howUsed: 'Hard pause for 72h+ and permanent step-down in weekly cap.',
    coldStartFallback: 'None needed.',
    failureMode: 'Hidden behind OS long-press on some phones; mirrored inside in-app card.',
  },
  {
    signal: 'Crisis-adjacent / acute distress flag',
    category: 'Safety & Context',
    source: 'Clinically reviewed safety classifier',
    privacyTier: 'High (Redacted on Lock Screen)',
    howUsed: 'Hard stop on automated promotional/re-engagement pushes; defers to safe in-app posture.',
    coldStartFallback: 'Always active from message #1.',
    failureMode: 'False negatives are severe; production requires clinical validation & human escalation.',
  },
  {
    signal: 'Shared-device privacy mode',
    category: 'Safety & Context',
    source: 'Explicit user setting (default ON)',
    privacyTier: 'Low',
    howUsed: 'Guarantees dignified, content-free lock-screen previews by default.',
    coldStartFallback: 'ON by default for every user.',
    failureMode: 'Slightly lower curiosity CTR vs. hyper-specific copy — accepted trade-off for trust & safety.',
  },
  {
    signal: 'Human therapist / coach session < 24h',
    category: 'Safety & Context',
    source: 'Care-team scheduling flag (if B2B/coaching)',
    privacyTier: 'Medium',
    howUsed: 'Holds automated AI nudges so they do not contradict or clutter human clinical care.',
    coldStartFallback: 'Not applied for self-serve users.',
    failureMode: 'Stale calendar sync could hold nudges briefly; fails safe to silence.',
  },
];

export interface ExcludedSignalSpec {
  signal: string;
  whyExcluded: string;
  riskIfUsed: string;
}

export const EXCLUDED_SIGNALS: ExcludedSignalSpec[] = [
  {
    signal: 'Raw chat quotes on lock screens',
    whyExcluded: 'High privacy & physical safety risk on shared phones, workplaces, or unsafe homes.',
    riskIfUsed: 'Severe trust breach, immediate uninstall, or real-world harm to vulnerable users.',
  },
  {
    signal: 'Inferred clinical diagnoses',
    whyExcluded: 'Wysa nudges are supportive tools, not diagnostic instruments or clinicians.',
    riskIfUsed: 'Regulatory liability, harmful labeling, and user distress.',
  },
  {
    signal: 'Streak counters & loss-aversion timers',
    whyExcluded: 'Mental-health recovery is non-linear; broken streaks punish people on their hardest days.',
    riskIfUsed: 'Guilt-driven churn and avoidance spirals.',
  },
  {
    signal: 'Raw time-in-app optimization',
    whyExcluded: 'Spending longer in a mental-health chatbot can indicate rumination or crisis, not value.',
    riskIfUsed: 'Misaligned incentives rewarding dependency over recovery.',
  },
  {
    signal: 'Social/contact graph or precise GPS',
    whyExcluded: 'Unnecessary surveillance footprint for supportive check-ins.',
    riskIfUsed: 'Creepiness, privacy violations, and regulatory exposure (DPDP/GDPR/HIPAA-adjacent).',
  },
];

export const IGNORE_BACKOFF_HOURS: Record<number, number> = {
  0: 0,
  1: 48,
  2: 120, // 5 days
  3: 336, // 14 days
};
