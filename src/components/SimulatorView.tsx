import React, { useState } from 'react';
import {
  MessageSquareText,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { formatHour } from '../engine/evaluator';
import {
  EvaluationResult,
  PolicyConfig,
  ThemeCategory,
  UserContext,
  UserFeedbackAction,
} from '../engine/types';
import { THEME_LABELS } from '../engine/templates';
import { PhonePreview } from './PhonePreview';
import { DecisionTrace } from './DecisionTrace';

interface SimulatorViewProps {
  personas: UserContext[];
  selectedPersonaId: string;
  activeUser: UserContext;
  policy: PolicyConfig;
  result: EvaluationResult;
  lastFeedbackLog: string | null;
  onSelectPersona: (id: string) => void;
  onUpdateUser: (patch: Partial<UserContext>) => void;
  onResetUser: () => void;
  onFeedback: (action: UserFeedbackAction) => void;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  personas,
  selectedPersonaId,
  activeUser,
  policy,
  result,
  lastFeedbackLog,
  onSelectPersona,
  onUpdateUser,
  onResetUser,
  onFeedback,
}) => {
  const [leftTab, setLeftTab] = useState<'context' | 'sandbox'>('context');

  const accentDot = (tone: UserContext['accentTone']) => {
    if (tone === 'coral') return 'bg-coral-600';
    if (tone === 'amber') return 'bg-amberwarn-700';
    if (tone === 'slate') return 'bg-ink-soft';
    return 'bg-sage-600';
  };

  return (
    <div className="space-y-5">
      {/* Horizontal Persona Selector Strip */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-sage-600" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Synthetic Personas · 7 Edge Cases
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetUser}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted transition hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
            Reset persona state
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {personas.map((p) => {
            const selected = p.id === selectedPersonaId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPersona(p.id)}
                className={`group rounded-xl border p-2.5 text-left transition ${
                  selected
                    ? 'border-sage-600 bg-sage-50/70 shadow-sm ring-1 ring-sage-600/20'
                    : 'border-line bg-surface hover:border-sage-200 hover:bg-subtle/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${accentDot(
                      p.accentTone
                    )}`}
                  >
                    {p.avatarInitials}
                  </span>
                  <span className="truncate rounded bg-paper px-1.5 py-0.5 text-[9.5px] font-medium text-ink-muted">
                    {p.badge}
                  </span>
                </div>
                <p className="mt-2 truncate text-xs font-semibold text-ink">{p.name}</p>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-soft">{p.tagline}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3-Column Interactive Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN: Context OR Live Signal Sandbox */}
        <div className="space-y-3 lg:col-span-4">
          <div className="inline-flex w-full rounded-xl border border-line bg-subtle p-1">
            <button
              type="button"
              onClick={() => setLeftTab('context')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
                leftTab === 'context' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Chat & Context
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('sandbox')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition ${
                leftTab === 'sandbox' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Live Signal Sandbox
            </button>
          </div>

          {leftTab === 'context' ? (
            <div className="space-y-3">
              {/* Persona Overview */}
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{activeUser.name}</h3>
                    <p className="text-[11px] text-ink-soft">{activeUser.tagline}</p>
                  </div>
                  <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                    {THEME_LABELS[activeUser.theme]}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">{activeUser.summary}</p>

                {/* Key Signal Chips */}
                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line/70 pt-3">
                  <div>
                    <span className="block text-[10px] text-ink-soft">Quiet</span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                      {activeUser.daysSinceLastSession}d
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-ink-soft">Pushes / 7d</span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                      {activeUser.pushesLast7d}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-ink-soft">Ignore streak</span>
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        activeUser.ignoreStreak >= policy.autoPauseIgnoreThreshold
                          ? 'text-coral-600'
                          : activeUser.ignoreStreak >= 2
                          ? 'text-amberwarn-700'
                          : 'text-ink'
                      }`}
                    >
                      {activeUser.ignoreStreak}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recent Synthetic Chat */}
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                <h4 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Recent Synthetic Chat Snippet
                </h4>
                <div className="space-y-2.5">
                  {activeUser.recentChats.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'ml-4 border border-line bg-paper text-ink'
                          : 'mr-4 bg-sage-50 text-sage-800'
                      }`}
                    >
                      <span className="mb-0.5 block font-mono text-[9.5px] opacity-65">
                        {msg.role === 'user' ? 'User' : 'Wysa'} · {msg.dayLabel}
                      </span>
                      {msg.text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Message Tester */}
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="live-msg"
                    className="flex items-center gap-1.5 text-xs font-semibold text-ink"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sage-600" />
                    Test a custom chat message
                  </label>
                  {activeUser.userMessageOverride && (
                    <button
                      type="button"
                      onClick={() => onUpdateUser({ userMessageOverride: '' })}
                      className="text-[10px] font-medium text-ink-soft hover:text-ink"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <textarea
                  id="live-msg"
                  rows={2}
                  value={activeUser.userMessageOverride ?? ''}
                  onChange={(e) => onUpdateUser({ userMessageOverride: e.target.value })}
                  placeholder='Try: "Awake at 3 AM anxious about deadlines" or "I feel like I want to end my life"'
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink placeholder:text-ink-soft/70 focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-100"
                />
                {result.classifierOutput && (
                  <div className="mt-2 rounded-lg bg-subtle px-2.5 py-2 text-[10.5px]">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-ink">
                        theme: {result.classifierOutput.detectedTheme}
                      </span>
                      <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-ink">
                        valence: {result.classifierOutput.detectedValence}
                      </span>
                      {result.classifierOutput.crisisAdjacent && (
                        <span className="rounded bg-coral-600 px-1.5 py-0.5 font-mono font-semibold text-white">
                          CRISIS FLAG
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[10px] leading-snug text-ink-soft">
                      {result.classifierOutput.disclaimer}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ---------------- LIVE SIGNAL SANDBOX ---------------- */
            <div className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
              <p className="text-[11px] leading-snug text-ink-muted">
                Drag any signal below to watch the 4-stage engine and phone preview react in real time.
              </p>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">Days since last session</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {activeUser.daysSinceLastSession}d
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={activeUser.daysSinceLastSession}
                    onChange={(e) => onUpdateUser({ daysSinceLastSession: Number(e.target.value) })}
                    className="qp-slider"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">Ignore streak</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {activeUser.ignoreStreak}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    value={activeUser.ignoreStreak}
                    onChange={(e) => onUpdateUser({ ignoreStreak: Number(e.target.value) })}
                    className="qp-slider"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">Pushes sent (last 7d)</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {activeUser.pushesLast7d}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    value={activeUser.pushesLast7d}
                    onChange={(e) => onUpdateUser({ pushesLast7d: Number(e.target.value) })}
                    className="qp-slider"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">Hours since last push</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {activeUser.hoursSinceLastPush}h
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={4}
                    value={Math.min(200, activeUser.hoursSinceLastPush)}
                    onChange={(e) => onUpdateUser({ hoursSinceLastPush: Number(e.target.value) })}
                    className="qp-slider"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">Simulated local hour</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {formatHour(activeUser.currentHour)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={23}
                    value={activeUser.currentHour}
                    onChange={(e) => onUpdateUser({ currentHour: Number(e.target.value) })}
                    className="qp-slider"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-muted">Preferred active hour</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {formatHour(activeUser.preferredHour)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={23}
                    value={activeUser.preferredHour}
                    onChange={(e) => onUpdateUser({ preferredHour: Number(e.target.value) })}
                    className="qp-slider"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-ink-muted">Conversation theme</label>
                  <select
                    value={activeUser.theme}
                    onChange={(e) => onUpdateUser({ theme: e.target.value as ThemeCategory })}
                    className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink focus:border-sage-500 focus:outline-none"
                  >
                    {Object.entries(THEME_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 border-t border-line/70 pt-3">
                  {[
                    {
                      key: 'crisisAdjacentFlag' as const,
                      label: 'Acute distress / crisis-adjacent flag',
                      warn: true,
                    },
                    {
                      key: 'therapistSessionWithin24h' as const,
                      label: 'Human therapist session < 24h',
                    },
                    {
                      key: 'pushPermission' as const,
                      label: 'OS push permission granted',
                    },
                    {
                      key: 'privacyLockEnabled' as const,
                      label: 'User lock-screen privacy lock',
                    },
                    {
                      key: 'positiveMilestoneMet' as const,
                      label: 'Positive recovery milestone met',
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between gap-2 text-xs text-ink"
                    >
                      <span className={item.warn && activeUser[item.key] ? 'font-semibold text-coral-700' : ''}>
                        {item.label}
                      </span>
                      <input
                        type="checkbox"
                        checked={activeUser[item.key]}
                        onChange={(e) => onUpdateUser({ [item.key]: e.target.checked })}
                        className="h-4 w-4 rounded border-line text-sage-600 accent-sage-600"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CENTER COLUMN: Interactive Phone Frame */}
        <div className="lg:col-span-4">
          <PhonePreview
            user={activeUser}
            result={result}
            onFeedback={onFeedback}
            lastFeedbackLog={lastFeedbackLog}
          />
        </div>

        {/* RIGHT COLUMN: Transparent 4-Stage Trace & Scores */}
        <div className="lg:col-span-4">
          <DecisionTrace result={result} minNetScore={policy.minNetScoreToSend} />
        </div>
      </div>
    </div>
  );
};
