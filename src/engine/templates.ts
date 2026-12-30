import { CandidateFamily, NudgeCopy, ThemeCategory, ToolType } from './types';

export const THEME_LABELS: Record<ThemeCategory, string> = {
  work_stress: 'Work & pressure',
  sleep: 'Rest & sleep',
  overwhelm: 'Feeling overwhelmed',
  relationships: 'Connections & boundaries',
  self_criticism: 'Self-kindness',
  low_mood: 'Energy & mood',
  general_checkin: 'Daily pause',
};

export const TOOL_LABELS: Record<ToolType, string> = {
  box_breathing: '2-min Box Breathing',
  thought_reframe: 'Quick Thought Reframe',
  wind_down: '5-min Sleep Wind-Down',
  three_word_checkin: '3-Word Check-In',
  gratitude_anchor: 'Small Win Anchor',
  grounding_54321: '5-4-3-2-1 Grounding',
};

/**
 * Words strictly forbidden on lock screens when Privacy Lock is ON.
 * Verified by unit tests to ensure no leaks, guilt, or diagnostic labels.
 */
export const FORBIDDEN_LOCK_SCREEN_TERMS = [
  'anxious',
  'anxiety',
  'depress',
  'panic',
  'suicid',
  'self-harm',
  'lonely',
  'worthless',
  'manager',
  'boss',
  'miss you',
  'missed you',
  'streak',
  'last chance',
  'don’t break',
  "don't break",
  'disappointed',
  'diagnosis',
  'disorder',
  'crisis',
];

const THEME_IN_APP_COPY: Record<
  ThemeCategory,
  { contextLine: string; unsafePreview: string; suggestedTool: ToolType }
> = {
  work_stress: {
    contextLine: 'Work felt heavy earlier this week. Want a quiet two-minute reset before closing the day?',
    unsafePreview: 'Still stressed about your manager and deadlines from Tuesday?',
    suggestedTool: 'box_breathing',
  },
  sleep: {
    contextLine: 'Nights have been a little restless lately. A gentle five-minute wind-down is ready if you want it.',
    unsafePreview: 'Awake at 3 AM with racing anxiety thoughts again?',
    suggestedTool: 'wind_down',
  },
  overwhelm: {
    contextLine: 'When a lot piles up at once, you do not have to untangle everything tonight. We can start with one breath.',
    unsafePreview: 'Checking in on your panic attack and overwhelm from yesterday',
    suggestedTool: 'grounding_54321',
  },
  relationships: {
    contextLine: 'Navigating people close to you takes energy. If you want a neutral space to sort through thoughts, it is here.',
    unsafePreview: 'How are things after that fight with your partner / family?',
    suggestedTool: 'three_word_checkin',
  },
  self_criticism: {
    contextLine: 'Inner critics get loud when you are tired. Want a quick reframe to test one softer perspective?',
    unsafePreview: 'Still feeling like a failure or not good enough?',
    suggestedTool: 'thought_reframe',
  },
  low_mood: {
    contextLine: 'On lower-energy days, even three words is plenty. No need to write a whole update.',
    unsafePreview: 'You seemed really depressed and lonely last time we chatted',
    suggestedTool: 'three_word_checkin',
  },
  general_checkin: {
    contextLine: 'Whenever you have a spare minute, a quick check-in is open—skip it anytime.',
    unsafePreview: 'You have not opened Wysa in a while—tell us what is wrong!',
    suggestedTool: 'three_word_checkin',
  },
};

export function composeNudgeCopy(params: {
  family: CandidateFamily;
  theme: ThemeCategory;
  preferredTool: ToolType | null;
  firstName: string;
}): NudgeCopy {
  const { family, theme, preferredTool } = params;
  const themeMeta = THEME_IN_APP_COPY[theme];
  const tool = preferredTool ?? themeMeta.suggestedTool;
  const toolName = TOOL_LABELS[tool];

  const baseControl = {
    controlTitle: 'Wysa check-in',
    controlBody: 'How are you doing today? Tap to chat.',
  };

  switch (family) {
    case 'micro_habit_anchor':
      return {
        templateId: `habit_${theme}`,
        family,
        toneLabel: 'Light & reinforcing',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'Your usual evening pause is ready whenever you are.',
        lockScreenUnsafePreviewTitle: 'Wysa · Daily mood check',
        lockScreenUnsafePreviewBody: themeMeta.unsafePreview,
        inAppTitle: 'Ready for your two-minute pause?',
        inAppBody: `You usually settle in around this time. Pick up ${toolName.toLowerCase()} or jot down one line about how today landed.`,
        ctaLabel: `Start ${toolName}`,
        ctaTool: tool,
        secondaryActions: ['Not today', 'Adjust timing'],
        ...baseControl,
        naiveBadTitle: '🔥 Don’t lose your 6-day streak!',
        naiveBadBody: 'Check in before midnight to keep your mental health streak alive.',
        naiveBadWhy: 'Weaponizes loss aversion; turns self-care into a stressful chore.',
      };

    case 'tool_window_reminder':
      return {
        templateId: `tool_${tool}`,
        family,
        toneLabel: 'Practical & concise',
        lockScreenTitle: 'Wysa',
        lockScreenBody: `Quick audio space ready: ${toolName.toLowerCase()}.`,
        lockScreenUnsafePreviewTitle: 'Wysa · Stress relief',
        lockScreenUnsafePreviewBody: themeMeta.unsafePreview,
        inAppTitle: `Want ${toolName.toLowerCase()} tonight?`,
        inAppBody: `This has been your most-finished exercise lately. Start in one tap, or skip—no tracking penalty either way.`,
        ctaLabel: `Open ${toolName}`,
        ctaTool: tool,
        secondaryActions: ['Snooze 3d', 'Switch tool'],
        ...baseControl,
        naiveBadTitle: 'You missed your relaxation window!',
        naiveBadBody: 'Users who skip daily tools report 2× higher stress. Open now.',
        naiveBadWhy: 'Fear-based messaging induces guilt and undermines autonomy.',
      };

    case 'gentle_theme_continuity':
      return {
        templateId: `drift_${theme}`,
        family,
        toneLabel: 'Warm, zero-guilt continuity',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'A quiet minute is here if today calls for it. No rush.',
        lockScreenUnsafePreviewTitle: 'Wysa · Follow-up',
        lockScreenUnsafePreviewBody: themeMeta.unsafePreview,
        inAppTitle: 'No catching up required',
        inAppBody: themeMeta.contextLine,
        ctaLabel: '3-word check-in',
        ctaTool: 'three_word_checkin',
        secondaryActions: ['I’m doing okay', 'Remind less often'],
        ...baseControl,
        naiveBadTitle: 'We miss you! Haven’t heard from you in 5 days',
        naiveBadBody: themeMeta.unsafePreview,
        naiveBadWhy: 'Combines guilt framing with an unsafe lock-screen quote about private chats.',
      };

    case 'zero_guilt_reentry':
      return {
        templateId: `deep_quiet_${theme}`,
        family,
        toneLabel: 'Autonomous & low-friction',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'Checking in gently—okay if you’re busy or feeling better.',
        lockScreenUnsafePreviewTitle: 'Wysa · Still there?',
        lockScreenUnsafePreviewBody: themeMeta.unsafePreview,
        inAppTitle: 'Step away whenever you need to',
        inAppBody:
          'Sometimes quiet weeks just mean life got full—or lighter. If you want a fresh starting point, we can begin in 30 seconds without revisiting old threads.',
        ctaLabel: 'Start fresh (30s)',
        ctaTool: 'three_word_checkin',
        secondaryActions: ['I’m doing better', 'Pause reminders'],
        ...baseControl,
        naiveBadTitle: 'Your therapist-AI is waiting for you 😔',
        naiveBadBody: 'Ignoring your wellbeing won’t make things better. Come back today.',
        naiveBadWhy: 'Shaming, falsely anthropomorphizing guilt, and clinically unsafe pressure.',
      };

    case 'open_door_preference':
      return {
        templateId: 'dormant_preference_v1',
        family,
        toneLabel: 'Respectful opt-in reset',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'Want us to keep check-ins paused, or set a lighter rhythm?',
        lockScreenUnsafePreviewTitle: 'Wysa · Account inactive',
        lockScreenUnsafePreviewBody: 'It has been 21+ days since you logged your mood and worries.',
        inAppTitle: 'You control the volume',
        inAppBody:
          'We’ve kept things quiet out of respect for your inbox. Tell us what fits best right now—we won’t send regular reminders unless you ask.',
        ctaLabel: 'Set my rhythm',
        ctaTool: null,
        secondaryActions: ['Monthly only', 'Keep paused'],
        ...baseControl,
        naiveBadTitle: 'Last chance before we close your plan!',
        naiveBadBody: 'Come back now to unlock your mood insights.',
        naiveBadWhy: 'Fake urgency damages trust with users who may return months later in need.',
      };

    case 'soft_safety_card':
      return {
        templateId: 'safety_in_app_v1',
        family,
        toneLabel: 'Calm, non-automated support',
        lockScreenTitle: 'No push sent',
        lockScreenBody: 'Automated nudges are paused. Support options are shown only inside the app.',
        lockScreenUnsafePreviewTitle: 'Wysa · Crisis alert',
        lockScreenUnsafePreviewBody: 'We noticed you sounded really hopeless yesterday. Are you safe?',
        inAppTitle: 'You don’t have to carry this alone',
        inAppBody:
          'Because your last conversation sounded especially heavy, we paused routine reminders. If you want to talk, explore calming support, or reach a human helpline right away, everything is one tap away—no pressure.',
        ctaLabel: 'View support options',
        ctaTool: 'grounding_54321',
        secondaryActions: ['Reach a human helpline', 'Pause all check-ins'],
        controlTitle: 'Nudge suppressed',
        controlBody: 'Routine automated nudges must never fire over acute distress.',
        naiveBadTitle: 'Hey! Ready for today’s positivity boost? ✨',
        naiveBadBody: 'Tell us 3 things you’re grateful for today!',
        naiveBadWhy: 'Severely invalidating and clinically tone-deaf after acute distress.',
      };

    case 'graduation_celebration':
      return {
        templateId: 'graduation_v1',
        family,
        toneLabel: 'Affirming closure',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'Glad things have felt steadier lately. Reminders are now lighter.',
        lockScreenUnsafePreviewTitle: 'Wysa · Usage drop detected',
        lockScreenUnsafePreviewBody: 'Your sessions dropped 70%—are you slipping back?',
        inAppTitle: 'Needing us less is a win',
        inAppBody:
          'Your recent sessions look noticeably steadier and you’ve built real momentum. We’re shifting check-ins to an optional light rhythm—drop back anytime life throws a curveball.',
        ctaLabel: 'Keep as optional',
        ctaTool: 'gratitude_anchor',
        secondaryActions: ['Monthly check-in', 'Pause reminders'],
        ...baseControl,
        naiveBadTitle: 'Your weekly activity fell 70%!',
        naiveBadBody: 'Don’t slip backward—log in to get back on track.',
        naiveBadWhy: 'Treats healthy recovery as churn and undermines user confidence.',
      };

    case 'cold_start_intro':
      return {
        templateId: 'cold_start_v1',
        family,
        toneLabel: 'Honest & low-assumption',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'Want a quiet rhythm for check-ins, or prefer opening on your own?',
        lockScreenUnsafePreviewTitle: 'Wysa · Personalized insight',
        lockScreenUnsafePreviewBody: 'Based on your first chat, it looks like you struggle with work anxiety.',
        inAppTitle: 'How should we check in?',
        inAppBody:
          'We only know a little about your routine so far—so we won’t guess. Pick when (or if) you’d like gentle prompts. Lock-screen previews stay private by default.',
        ctaLabel: 'Pick my preference',
        ctaTool: 'three_word_checkin',
        secondaryActions: ['No nudges for now'],
        ...baseControl,
        naiveBadTitle: 'We analyzed your personality!',
        naiveBadBody: 'Here’s your stress profile after 1 chat—open now.',
        naiveBadWhy: 'Over-personalizing on tiny data feels uncanny, inaccurate, and intrusive.',
      };

    case 'generic_checkin':
    default:
      return {
        templateId: 'generic_v1',
        family: 'generic_checkin',
        toneLabel: 'Simple & neutral',
        lockScreenTitle: 'Wysa',
        lockScreenBody: 'Whenever you want a quiet check-in, we’re here.',
        lockScreenUnsafePreviewTitle: 'Wysa · Mood check',
        lockScreenUnsafePreviewBody: themeMeta.unsafePreview,
        inAppTitle: 'A quiet space if you want one',
        inAppBody: 'Share a sentence, try a 2-minute tool, or close the app—all completely fine.',
        ctaLabel: 'Quick check-in',
        ctaTool: 'three_word_checkin',
        secondaryActions: ['Not today'],
        ...baseControl,
        naiveBadTitle: 'Quick! Log your mood right now',
        naiveBadBody: 'Tap immediately to update your daily chart.',
        naiveBadWhy: 'Demanding, mechanical tone with no user context or privacy value.',
      };
  }
}
