export type ThemeCategory =
  | 'work_stress'
  | 'sleep'
  | 'overwhelm'
  | 'relationships'
  | 'self_criticism'
  | 'low_mood'
  | 'general_checkin';

export type ToolType =
  | 'box_breathing'
  | 'thought_reframe'
  | 'wind_down'
  | 'three_word_checkin'
  | 'gratitude_anchor'
  | 'grounding_54321';

export type LifecycleState =
  | 'daily_anchor'
  | 'situational_tool'
  | 'early_drift'
  | 'deep_quiet'
  | 'dormant_reset'
  | 'sensitive_recovery'
  | 'healthy_graduation'
  | 'cold_start';

export type Channel = 'push' | 'in_app_card' | 'email_digest' | 'suppressed';

export type Verdict =
  | 'SEND_NOW'
  | 'DEFER_WINDOW'
  | 'DOWNGRADE_IN_APP'
  | 'SUPPRESS';

export type Valence = 'positive' | 'neutral' | 'strained' | 'acute_distress';

export type ConfidenceLevel = 'high' | 'medium' | 'cold_start';

export type UserFeedbackAction =
  | 'open'
  | 'helpful'
  | 'snooze_3d'
  | 'dismiss'
  | 'too_often';

export type CandidateFamily =
  | 'micro_habit_anchor'
  | 'tool_window_reminder'
  | 'gentle_theme_continuity'
  | 'zero_guilt_reentry'
  | 'open_door_preference'
  | 'soft_safety_card'
  | 'graduation_celebration'
  | 'cold_start_intro'
  | 'generic_checkin';

export interface PolicyConfig {
  minCooldownHours: number;
  quietHoursStart: number; // 24h local
  quietHoursEnd: number; // 24h local
  privacyLockDefault: boolean;
  weeklyCapDailyAnchor: number;
  weeklyCapSituational: number;
  weeklyCapEarlyDrift: number;
  weeklyCapDeepQuiet: number;
  weeklyCapDormant: number; // treated as per-21-day cap in logic
  autoPauseIgnoreThreshold: number;
  distressSuppressesPush: boolean;
  respectTherapistWindow: boolean;
  graduationEnabled: boolean;
  minNetScoreToSend: number;
  templateCooldownDays: number;
  weights: {
    relevance: number;
    timing: number;
    toolContinuity: number;
    fatigue: number;
    intrusion: number;
  };
}

export interface ChatMessageEntry {
  dayLabel: string;
  role: 'user' | 'wysa';
  text: string;
}

export interface UserContext {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  avatarInitials: string;
  accentTone: 'sage' | 'amber' | 'coral' | 'slate';
  summary: string;
  recentChats: ChatMessageEntry[];
  daysSinceLastSession: number;
  sessionsLast14d: number;
  priorBaselineSessions14d: number; // previous 14d window for taper detection
  preferredHour: number; // 0-23 user's historical active hour
  currentHour: number; // 0-23 simulated send evaluation time
  lastToolUsed: ToolType | null;
  toolCompletionRate: number; // 0-1
  theme: ThemeCategory;
  valence: Valence;
  crisisAdjacentFlag: boolean;
  therapistSessionWithin24h: boolean;
  pushPermission: boolean;
  privacyLockEnabled: boolean;
  emailOptIn: boolean;
  pushesLast7d: number;
  hoursSinceLastPush: number;
  ignoreStreak: number;
  recentTemplateFamilies: CandidateFamily[];
  positiveMilestoneMet: boolean;
  snoozedUntilHours: number; // > 0 means currently snoozed
  userMessageOverride?: string;
}

export interface StageRuleResult {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'block' | 'modify';
  detail: string;
}

export interface StageTrace {
  stageNumber: 1 | 2 | 3 | 4;
  title: string;
  status: 'pass' | 'warn' | 'block' | 'modify';
  summary: string;
  rules: StageRuleResult[];
}

export interface CandidateEvaluation {
  family: CandidateFamily;
  label: string;
  relevance: number;
  timingFit: number;
  toolContinuity: number;
  fatigueCost: number;
  intrusionRisk: number;
  netScore: number;
  selected: boolean;
  rejectReason?: string;
}

export interface NudgeCopy {
  templateId: string;
  family: CandidateFamily;
  toneLabel: string;
  lockScreenTitle: string;
  lockScreenBody: string;
  lockScreenUnsafePreviewTitle: string;
  lockScreenUnsafePreviewBody: string;
  inAppTitle: string;
  inAppBody: string;
  ctaLabel: string;
  ctaTool: ToolType | null;
  secondaryActions: string[];
  controlTitle: string;
  controlBody: string;
  naiveBadTitle: string;
  naiveBadBody: string;
  naiveBadWhy: string;
}

export interface ClassifierOutput {
  detectedTheme: ThemeCategory;
  detectedValence: Valence;
  crisisAdjacent: boolean;
  matchedSignals: string[];
  recommendedTool: ToolType;
  disclaimer: string;
}

export interface EvaluationResult {
  verdict: Verdict;
  channel: Channel;
  scheduledHour: number;
  deferLabel: string | null;
  lifecycleState: LifecycleState;
  lifecycleLabel: string;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  headline: string;
  summaryReason: string;
  effectivePrivacyLock: boolean;
  weeklyCapForState: number;
  backoffRequiredHours: number;
  selectedCandidate: CandidateEvaluation | null;
  allCandidates: CandidateEvaluation[];
  copy: NudgeCopy | null;
  stages: StageTrace[];
  nextActionAdvice: string;
  classifierOutput: ClassifierOutput | null;
}

export interface DaySimEntry {
  day: number;
  dateLabel: string;
  verdict: Verdict;
  channel: Channel;
  lifecycleState: LifecycleState;
  ignoreStreakAtDay: number;
  pushesLast7dAtDay: number;
  userEvent:
    | 'none'
    | 'organic_session'
    | 'nudge_opened_helpful'
    | 'nudge_ignored'
    | 'nudge_snoozed'
    | 'auto_paused'
    | 'safety_suppressed';
  note: string;
  lockScreenTitle: string | null;
  lockScreenBody: string | null;
  netScore: number | null;
}

export interface CohortStrategyResult {
  strategy: 'naive_growth' | 'generic_fixed' | 'quietpulse_adaptive';
  label: string;
  description: string;
  pushesPerUser30d: number;
  totalPushes: number;
  rawOpens: number;
  rawOpenRatePct: number;
  helpfulReengagements: number;
  helpfulRatePerPushPct: number;
  helpfulRatePerUserPct: number;
  notificationOptOutPct: number;
  churn48hAfterPushPct: number;
  safetyViolationCount: number;
  netRetainedHealthyUsers: number;
  dailyCurve: Array<{
    day: number;
    cumulativeHelpful: number;
    cumulativeOptOuts: number;
    pushesSent: number;
  }>;
}

export interface CohortAssumptions {
  cohortSize: number;
  fatigueSensitivity: number; // 0.5 - 1.8 multiplier on opt-out/mute risk
  privacySensitivity: number; // 0.5 - 1.8 multiplier on lock-screen leak penalty
  distressSharePct: number; // % of users hitting sensitive/distress window in 30d
  graduationSharePct: number; // % of users naturally tapering after improvement
}
