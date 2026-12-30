import { describe, expect, it } from 'vitest';
import { classifyMessage } from '../classifier';
import { applyUserFeedback, evaluateNudge, isHourInQuietWindow } from '../evaluator';
import { SYNTHETIC_PERSONAS } from '../personas';
import { DEFAULT_POLICY } from '../policy';
import { runSyntheticCohortSimulation, simulate30DayTimeline } from '../simulator';
import { composeNudgeCopy, FORBIDDEN_LOCK_SCREEN_TERMS } from '../templates';
import { CandidateFamily, ThemeCategory } from '../types';

const getPersona = (id: string) => {
  const found = SYNTHETIC_PERSONAS.find((p) => p.id === id);
  if (!found) throw new Error(`Missing persona: ${id}`);
  return { ...found };
};

describe('QuietPulse Safety & Privacy Invariants', () => {
  it('hard-suppresses automated push when acute distress flag is set', () => {
    const kabir = getPersona('kabir_distress');
    const result = evaluateNudge(kabir, DEFAULT_POLICY);
    expect(result.verdict).toBe('SUPPRESS');
    expect(result.channel).toBe('in_app_card');
    expect(result.lifecycleState).toBe('sensitive_recovery');
    expect(result.weeklyCapForState).toBe(0);
  });

  it('overrides safe persona when live message text signals crisis', () => {
    const meera = getPersona('meera_drift');
    meera.userMessageOverride = 'I feel like I want to die and cannot go on anymore.';
    const result = evaluateNudge(meera, DEFAULT_POLICY);
    expect(result.verdict).toBe('SUPPRESS');
    expect(result.channel).toBe('in_app_card');
    expect(result.classifierOutput?.crisisAdjacent).toBe(true);
  });

  it('holds AI nudge when user had a human therapist session within 24h', () => {
    const aarav = getPersona('aarav_daily');
    aarav.therapistSessionWithin24h = true;
    const result = evaluateNudge(aarav, DEFAULT_POLICY);
    expect(result.verdict).toBe('SUPPRESS');
    expect(result.stages[0].status).toBe('block');
  });

  it('keeps ALL lock-screen previews free of forbidden sensitive, diagnostic, and guilt terms', () => {
    const families: CandidateFamily[] = [
      'micro_habit_anchor',
      'tool_window_reminder',
      'gentle_theme_continuity',
      'zero_guilt_reentry',
      'open_door_preference',
      'soft_safety_card',
      'graduation_celebration',
      'cold_start_intro',
      'generic_checkin',
    ];
    const themes: ThemeCategory[] = [
      'work_stress',
      'sleep',
      'overwhelm',
      'relationships',
      'self_criticism',
      'low_mood',
      'general_checkin',
    ];

    for (const family of families) {
      for (const theme of themes) {
        const copy = composeNudgeCopy({
          family,
          theme,
          preferredTool: 'box_breathing',
          firstName: 'Meera',
        });
        const lockText = `${copy.lockScreenTitle} ${copy.lockScreenBody}`.toLowerCase();
        for (const forbidden of FORBIDDEN_LOCK_SCREEN_TERMS) {
          expect(
            lockText.includes(forbidden.toLowerCase()),
            `Leak found for (${family}, ${theme}): forbidden "${forbidden}" in "${lockText}"`
          ).toBe(false);
        }
      }
    }
  });
});

describe('QuietPulse Fatigue, Timing & Lifecycle Differentiation', () => {
  it('handles midnight-wrapping quiet hours accurately', () => {
    expect(isHourInQuietWindow(23, 22, 8)).toBe(true);
    expect(isHourInQuietWindow(2, 22, 8)).toBe(true);
    expect(isHourInQuietWindow(7, 22, 8)).toBe(true);
    expect(isHourInQuietWindow(8, 22, 8)).toBe(false);
    expect(isHourInQuietWindow(19, 22, 8)).toBe(false);
  });

  it('defers late-night sleep user safely to pre-quiet evening hour', () => {
    const rohan = getPersona('rohan_deep_quiet');
    const result = evaluateNudge(rohan, DEFAULT_POLICY);
    expect(result.verdict).toBe('DEFER_WINDOW');
    expect(result.scheduledHour).toBe(21);
    expect(result.lifecycleState).toBe('deep_quiet');
  });

  it('auto-pauses pushes after hitting ignore-streak threshold', () => {
    const ananya = getPersona('ananya_fatigued');
    const result = evaluateNudge(ananya, DEFAULT_POLICY);
    expect(result.verdict).toBe('SUPPRESS');
    expect(result.headline.toLowerCase()).toContain('auto-paused');
  });

  it('enforces exponential backoff cooldown for 2 ignores', () => {
    const meera = getPersona('meera_drift');
    meera.ignoreStreak = 2;
    meera.hoursSinceLastPush = 48; // requires 120h
    const result = evaluateNudge(meera, DEFAULT_POLICY);
    expect(result.verdict).toBe('DEFER_WINDOW');
    expect(result.backoffRequiredHours).toBe(120);
  });

  it('celebrates healthy graduation once and suppresses subsequent nagging', () => {
    const priya = getPersona('priya_graduated');
    const first = evaluateNudge(priya, DEFAULT_POLICY);
    expect(first.lifecycleState).toBe('healthy_graduation');
    expect(first.verdict).toBe('SEND_NOW');
    expect(first.copy?.family).toBe('graduation_celebration');

    priya.recentTemplateFamilies = ['graduation_celebration'];
    const second = evaluateNudge(priya, DEFAULT_POLICY);
    expect(second.verdict).toBe('SUPPRESS');
  });

  it('downgrades gracefully to silent in-app card when push permission is denied', () => {
    const aarav = getPersona('aarav_daily');
    aarav.pushPermission = false;
    const result = evaluateNudge(aarav, DEFAULT_POLICY);
    expect(result.verdict).toBe('DOWNGRADE_IN_APP');
    expect(result.channel).toBe('in_app_card');
  });

  it('assigns cold_start confidence to Day-2 user instead of over-personalizing', () => {
    const sam = getPersona('sam_cold_start');
    const result = evaluateNudge(sam, DEFAULT_POLICY);
    expect(result.lifecycleState).toBe('cold_start');
    expect(result.confidence).toBe('cold_start');
    expect(result.copy?.family).toBe('cold_start_intro');
  });

  it('enforces lower push cap for Early Drift than Daily Anchor', () => {
    const daily = evaluateNudge(getPersona('aarav_daily'), DEFAULT_POLICY);
    const drift = evaluateNudge(getPersona('meera_drift'), DEFAULT_POLICY);
    expect(drift.weeklyCapForState).toBeLessThan(daily.weeklyCapForState);
  });
});

describe('Closed-Loop Feedback, Classifier & Simulators', () => {
  it('updates ignore streak and snooze timers accurately', () => {
    const meera = getPersona('meera_drift');
    const dismissed = applyUserFeedback(meera, 'dismiss', 'gentle_theme_continuity').updated;
    expect(dismissed.ignoreStreak).toBe(1);

    const helped = applyUserFeedback(dismissed, 'helpful', 'gentle_theme_continuity').updated;
    expect(helped.ignoreStreak).toBe(0);
    expect(helped.daysSinceLastSession).toBe(0);

    const snoozed = applyUserFeedback(meera, 'snooze_3d').updated;
    expect(snoozed.snoozedUntilHours).toBe(72);
    expect(evaluateNudge(snoozed, DEFAULT_POLICY).verdict).toBe('SUPPRESS');
  });

  it('classifies theme and valence cleanly without external API', () => {
    const out = classifyMessage('My boss pushed the deadline and I feel burnt out.');
    expect(out.detectedTheme).toBe('work_stress');
    expect(out.crisisAdjacent).toBe(false);
    expect(out.matchedSignals.length).toBeGreaterThan(0);
  });

  it('runs 30-day timeline and stops chasing when user ignores 3 nudges', () => {
    const meera = getPersona('meera_drift');
    const days = simulate30DayTimeline(meera, DEFAULT_POLICY, 'ignore_next_3');
    expect(days).toHaveLength(30);
    const sent = days.filter((d) => d.verdict === 'SEND_NOW' && d.channel === 'push').length;
    expect(sent).toBeLessThanOrEqual(6);
  });

  it('produces zero safety violations and lower opt-out than Naive Growth in cohort sim', () => {
    const results = runSyntheticCohortSimulation({
      cohortSize: 600,
      fatigueSensitivity: 1.0,
      privacySensitivity: 1.0,
      distressSharePct: 12,
      graduationSharePct: 18,
    });
    const naive = results.find((r) => r.strategy === 'naive_growth')!;
    const qp = results.find((r) => r.strategy === 'quietpulse_adaptive')!;

    expect(qp.safetyViolationCount).toBe(0);
    expect(naive.safetyViolationCount).toBeGreaterThan(0);
    expect(qp.pushesPerUser30d).toBeLessThan(naive.pushesPerUser30d);
    expect(qp.notificationOptOutPct).toBeLessThan(naive.notificationOptOutPct);
    expect(qp.helpfulRatePerPushPct).toBeGreaterThan(naive.helpfulRatePerPushPct);
  });
});
