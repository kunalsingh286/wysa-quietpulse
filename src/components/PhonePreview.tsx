import React, { useState } from 'react';
import {
  AlertTriangle,
  BellOff,
  Check,
  Clock,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  ThumbsUp,
  VolumeX,
  X,
} from 'lucide-react';
import { formatHour } from '../engine/evaluator';
import { EvaluationResult, UserContext, UserFeedbackAction } from '../engine/types';
import { TOOL_LABELS } from '../engine/templates';

interface PhonePreviewProps {
  user: UserContext;
  result: EvaluationResult;
  onFeedback: (action: UserFeedbackAction) => void;
  lastFeedbackLog: string | null;
}

export const PhonePreview: React.FC<PhonePreviewProps> = ({
  user,
  result,
  onFeedback,
  lastFeedbackLog,
}) => {
  const [surface, setSurface] = useState<'lock' | 'inapp'>('lock');
  const [showUnsafeDemo, setShowUnsafeDemo] = useState(false);

  const displayHour = result.verdict === 'DEFER_WINDOW' ? result.scheduledHour : user.currentHour;
  const copy = result.copy;
  const isSuppressed = result.verdict === 'SUPPRESS' && result.channel !== 'push';
  const isInAppOnly = result.channel === 'in_app_card' && result.verdict !== 'SEND_NOW' && result.verdict !== 'DEFER_WINDOW';
  const isUnsafeActive = showUnsafeDemo || !result.effectivePrivacyLock;

  const lockTitle = copy
    ? isUnsafeActive
      ? copy.lockScreenUnsafePreviewTitle
      : copy.lockScreenTitle
    : 'Wysa';
  const lockBody = copy
    ? isUnsafeActive
      ? copy.lockScreenUnsafePreviewBody
      : copy.lockScreenBody
    : '';

  return (
    <div className="flex flex-col items-center">
      {/* Surface + Privacy Contrast Controls */}
      <div className="mb-3 flex w-full max-w-[330px] flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
          <button
            type="button"
            onClick={() => setSurface('lock')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              surface === 'lock'
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Lock Screen
          </button>
          <button
            type="button"
            onClick={() => setSurface('inapp')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              surface === 'inapp'
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            In-App Card
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowUnsafeDemo((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
            isUnsafeActive
              ? 'border-coral-200 bg-coral-50 text-coral-700'
              : 'border-sage-200 bg-sage-50 text-sage-700 hover:bg-sage-100'
          }`}
          title="Compare privacy-safe copy vs. naive personalization"
        >
          {isUnsafeActive ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5" />
              Unsafe preview
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5" />
              Privacy safe
            </>
          )}
        </button>
      </div>

      {/* Realistic Phone Frame */}
      <div className="relative w-full max-w-[330px] rounded-[40px] border-[7px] border-[#1F2729] bg-[#161D1F] p-1 shadow-phone">
        {/* Dynamic Island Notch */}
        <div className="pointer-events-none absolute left-1/2 top-2.5 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-[#0E1314]" />

        <div
          className={`relative flex min-h-[540px] flex-col justify-between overflow-hidden rounded-[32px] px-4 pb-5 pt-10 transition-colors ${
            surface === 'lock'
              ? 'bg-gradient-to-b from-[#233235] via-[#2C4244] to-[#1D2A2C] text-white'
              : 'bg-paper text-ink'
          }`}
        >
          {/* Status bar */}
          <div
            className={`absolute left-5 right-5 top-3 flex items-center justify-between text-[10px] font-semibold ${
              surface === 'lock' ? 'text-white/80' : 'text-ink-muted'
            }`}
          >
            <span className="tabular-nums">{formatHour(displayHour).replace(':00', ':12')}</span>
            <span className="font-mono text-[9px] uppercase tracking-wider opacity-80">
              {result.channel === 'push'
                ? 'PUSH'
                : result.channel === 'in_app_card'
                ? 'IN-APP'
                : result.channel === 'email_digest'
                ? 'EMAIL'
                : 'SILENT'}
            </span>
          </div>

          {surface === 'lock' ? (
            <>
              {/* Lock screen time */}
              <div className="mt-5 text-center">
                <p className="text-[11px] font-medium tracking-wide text-white/70">
                  {result.verdict === 'DEFER_WINDOW' ? 'Next safe window · Preview' : 'Simulated local time'}
                </p>
                <p className="mt-0.5 text-5xl font-light tracking-tight tabular-nums text-white/95">
                  {formatHour(displayHour).replace(' AM', '').replace(' PM', '')}
                </p>
                <p className="text-xs font-medium text-white/65">
                  {formatHour(displayHour).slice(-2)} · {user.name.split(' ')[0]}’s device
                </p>
              </div>

              {/* Lock screen content */}
              <div className="my-auto pt-4">
                {isSuppressed ? (
                  <div className="rounded-2xl border border-dashed border-white/25 bg-white/[0.06] p-4 text-center backdrop-blur-md">
                    <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
                      <BellOff className="h-4 w-4 text-white/80" />
                    </div>
                    <p className="text-sm font-semibold text-white">No push notification sent</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                      {result.headline}
                    </p>
                    {result.channel === 'in_app_card' && (
                      <button
                        type="button"
                        onClick={() => setSurface('inapp')}
                        className="mt-3 rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-white/25"
                      >
                        Peek at in-app card →
                      </button>
                    )}
                    {isUnsafeActive && copy && (
                      <div className="mt-3 rounded-xl border border-coral-200/40 bg-coral-600/30 p-2.5 text-left">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-coral-200">
                          What a naive app would leak:
                        </p>
                        <p className="mt-0.5 text-[11px] text-white/95">
                          “{copy.naiveBadTitle} — {copy.naiveBadBody}”
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div
                      onClick={() => setSurface('inapp')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setSurface('inapp')}
                      className={`cursor-pointer rounded-2xl border p-3.5 shadow-lg backdrop-blur-xl transition hover:scale-[1.01] ${
                        isUnsafeActive
                          ? 'border-coral-200/60 bg-coral-700/35'
                          : 'border-white/20 bg-white/15'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold ${
                              isUnsafeActive
                                ? 'bg-coral-600 text-white'
                                : 'bg-sage-500 text-white'
                            }`}
                          >
                            W
                          </div>
                          <div>
                            <p className="text-xs font-semibold leading-none text-white">
                              {lockTitle}
                            </p>
                            <p className="mt-0.5 text-[10px] text-white/65">
                              {result.verdict === 'DEFER_WINDOW'
                                ? `Queued for ${formatHour(result.scheduledHour)}`
                                : isInAppOnly
                                ? 'Shown quietly on next open'
                                : 'now'}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-1.5 py-0.5 text-[9px] font-medium text-white/85">
                          <Lock className="h-2.5 w-2.5" />
                          {isUnsafeActive ? 'Exposed' : 'Private'}
                        </span>
                      </div>

                      <p className="mt-2.5 text-[13px] leading-snug text-white/95">
                        {lockBody}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[10px] text-white/65">
                        <span>Tap to open in-app context</span>
                        {result.effectivePrivacyLock && !showUnsafeDemo && (
                          <span>Zero sensitive cues</span>
                        )}
                      </div>
                    </div>

                    {isUnsafeActive && copy && (
                      <p className="mt-2.5 rounded-xl bg-coral-700/40 px-3 py-2 text-[11px] leading-snug text-coral-50">
                        <strong>Privacy risk:</strong> Anyone glancing at a shared phone or office desk can read the user’s emotional context. Toggle back to <em>Privacy safe</em> to inspect QuietPulse’s two-layer design.
                      </p>
                    )}

                    {result.verdict === 'DEFER_WINDOW' && result.deferLabel && (
                      <div className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-amberwarn-700/35 px-3 py-2 text-[11px] text-amber-100">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{result.deferLabel} — held right now.</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lock screen home indicator */}
              <div className="pt-2 text-center">
                <p className="text-[10px] text-white/50">
                  {isSuppressed
                    ? 'Silence is a first-class feature.'
                    : 'Context unlocks only after device unlock.'}
                </p>
                <div className="mx-auto mt-2.5 h-1 w-24 rounded-full bg-white/35" />
              </div>
            </>
          ) : (
            /* ---------------- IN-APP LANDING CARD ---------------- */
            <div className="flex flex-1 flex-col pt-3">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white">
                    W
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-ink">Wysa</p>
                    <p className="text-[10px] text-ink-soft">
                      {result.effectivePrivacyLock ? 'Unlocked · safe context' : 'Unlocked view'}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                  {result.lifecycleLabel}
                </span>
              </div>

              {copy ? (
                <div
                  className={`rounded-2xl border p-4 shadow-card ${
                    result.lifecycleState === 'sensitive_recovery'
                      ? 'border-coral-200 bg-coral-50/70'
                      : 'border-sage-200 bg-surface'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-sage-700">
                      <Sparkles className="h-3 w-3" />
                      {copy.toneLabel}
                    </span>
                    <span className="font-mono text-[9px] text-ink-soft">{copy.templateId}</span>
                  </div>

                  <h4 className="text-base font-semibold leading-snug text-ink">
                    {copy.inAppTitle}
                  </h4>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-muted">
                    {copy.inAppBody}
                  </p>

                  <button
                    type="button"
                    onClick={() => onFeedback('helpful')}
                    className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition ${
                      result.lifecycleState === 'sensitive_recovery'
                        ? 'bg-coral-600 hover:bg-coral-700'
                        : 'bg-sage-600 hover:bg-sage-700'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {copy.ctaLabel}
                  </button>

                  {copy.ctaTool && (
                    <p className="mt-1.5 text-center text-[10px] text-ink-soft">
                      Opens: {TOOL_LABELS[copy.ctaTool]} (no dead-end clickbait)
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/70 pt-3">
                    {copy.secondaryActions.map((act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={() =>
                          onFeedback(
                            act.toLowerCase().includes('snooze') || act.toLowerCase().includes('pause')
                              ? 'snooze_3d'
                              : 'too_often'
                          )
                        }
                        className="rounded-lg border border-line bg-paper px-2.5 py-1 text-[10.5px] font-medium text-ink-muted transition hover:border-sage-200 hover:text-ink"
                      >
                        {act}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Quick feedback simulator hint */}
              <div className="mt-auto pt-4">
                <div className="rounded-xl border border-dashed border-line bg-subtle/70 p-3 text-[11px] text-ink-muted">
                  <p className="font-medium text-ink">Why two layers?</p>
                  <p className="mt-1 leading-relaxed">
                    The lock screen stays dignified and generic; emotional relevance lives safely <em>after</em> unlock, paired with one-tap controls.
                  </p>
                </div>
                <div className="mx-auto mt-3 h-1 w-24 rounded-full bg-ink/20" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Closed-Loop Simulated User Response Controls */}
      <div className="mt-4 w-full max-w-[330px] rounded-xl border border-line bg-surface p-3 shadow-card">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
            <Smartphone className="h-3.5 w-3.5 text-sage-600" />
            Simulate user response
          </span>
          <span className="font-mono text-[10px] text-ink-soft">Updates live state</span>
        </div>

        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => onFeedback('open')}
            className="flex flex-col items-center gap-1 rounded-lg border border-line bg-paper px-1 py-1.5 text-[10px] font-medium text-ink-muted transition hover:border-sage-200 hover:bg-sage-50 hover:text-sage-700"
          >
            <Check className="h-3.5 w-3.5" />
            Open
          </button>
          <button
            type="button"
            onClick={() => onFeedback('helpful')}
            className="flex flex-col items-center gap-1 rounded-lg border border-sage-200 bg-sage-50 px-1 py-1.5 text-[10px] font-medium text-sage-700 transition hover:bg-sage-100"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            Helpful
          </button>
          <button
            type="button"
            onClick={() => onFeedback('snooze_3d')}
            className="flex flex-col items-center gap-1 rounded-lg border border-line bg-paper px-1 py-1.5 text-[10px] font-medium text-ink-muted transition hover:border-amberwarn-200 hover:bg-amberwarn-50 hover:text-amberwarn-700"
          >
            <Clock className="h-3.5 w-3.5" />
            Snooze
          </button>
          <button
            type="button"
            onClick={() => onFeedback('dismiss')}
            className="flex flex-col items-center gap-1 rounded-lg border border-line bg-paper px-1 py-1.5 text-[10px] font-medium text-ink-muted transition hover:border-coral-200 hover:bg-coral-50 hover:text-coral-700"
          >
            <X className="h-3.5 w-3.5" />
            Dismiss
          </button>
          <button
            type="button"
            onClick={() => onFeedback('too_often')}
            className="flex flex-col items-center gap-1 rounded-lg border border-line bg-paper px-1 py-1.5 text-[10px] font-medium text-ink-muted transition hover:border-coral-200 hover:bg-coral-50 hover:text-coral-700"
          >
            <VolumeX className="h-3.5 w-3.5" />
            Mute
          </button>
        </div>

        {lastFeedbackLog && (
          <p className="mt-2.5 rounded-lg bg-sage-50 px-2.5 py-1.5 text-[11px] leading-snug text-sage-800">
            {lastFeedbackLog}
          </p>
        )}
      </div>
    </div>
  );
};
