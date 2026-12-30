import React, { useMemo, useState } from 'react';
import { CalendarDays, MousePointerClick, Play, ShieldAlert, TrendingDown, UserMinus } from 'lucide-react';
import { LIFECYCLE_LABELS } from '../engine/evaluator';
import { SimBehaviorMode, simulate30DayTimeline } from '../engine/simulator';
import { DaySimEntry, PolicyConfig, UserContext } from '../engine/types';
import { VerdictBadge } from './ui/Badges';

interface TimelineViewProps {
  personas: UserContext[];
  policy: PolicyConfig;
}

const DAY_STYLE = (entry: DaySimEntry) => {
  if (entry.userEvent === 'nudge_opened_helpful') {
    return 'bg-sage-600 text-white border-sage-700';
  }
  if (entry.userEvent === 'nudge_ignored') {
    return 'bg-amberwarn-50 text-amberwarn-700 border-amberwarn-200';
  }
  if (entry.userEvent === 'organic_session') {
    return 'bg-sage-100 text-sage-800 border-sage-200';
  }
  if (entry.userEvent === 'safety_suppressed' || entry.userEvent === 'auto_paused') {
    return 'bg-coral-50 text-coral-700 border-coral-200';
  }
  if (entry.verdict === 'DEFER_WINDOW') {
    return 'bg-subtle text-ink-muted border-line';
  }
  return 'bg-paper text-ink-soft/60 border-line/70';
};

export const TimelineView: React.FC<TimelineViewProps> = ({ personas, policy }) => {
  const [behaviorMode, setBehaviorMode] = useState<SimBehaviorMode>('realistic');
  const [selectedCell, setSelectedCell] = useState<{ personaId: string; entry: DaySimEntry } | null>(
    null
  );

  // Focus side-by-side comparison on Daily vs Early Drift vs Deep Quiet (+ optional safety-gated)
  const featured = useMemo(() => {
    const ids = ['aarav_daily', 'meera_drift', 'rohan_deep_quiet', 'kabir_distress'];
    return ids.map((id) => personas.find((p) => p.id === id)!).filter(Boolean);
  }, [personas]);

  const rows = useMemo(
    () =>
      featured.map((persona) => {
        const timeline = simulate30DayTimeline(persona, policy, behaviorMode);
        const pushes = timeline.filter((d) => d.verdict === 'SEND_NOW' && d.channel === 'push').length;
        const helpful = timeline.filter((d) => d.userEvent === 'nudge_opened_helpful').length;
        const ignored = timeline.filter((d) => d.userEvent === 'nudge_ignored').length;
        const suppressed = timeline.filter((d) => d.verdict === 'SUPPRESS').length;
        const pausedDay = timeline.find((d) => d.userEvent === 'auto_paused')?.day ?? null;
        return { persona, timeline, pushes, helpful, ignored, suppressed, pausedDay };
      }),
    [featured, policy, behaviorMode]
  );

  const activeInspection =
    selectedCell ??
    (rows[1] ? { personaId: rows[1].persona.id, entry: rows[1].timeline[0] } : null);

  return (
    <div className="space-y-5">
      {/* Header + Behavior Scenario Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
            <CalendarDays className="h-4 w-4" />
            Quiet vs. Daily · 30-Day Closed-Loop Simulation
          </div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
            How nudges adapt when someone goes quiet vs. uses Wysa daily
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Every cell below calls the actual 4-stage decision engine across 30 simulated days. Toggle behaviors to watch exponential backoff, auto-pause, and live policy edits take effect immediately.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-subtle p-1">
          {[
            { id: 'realistic' as const, label: 'Realistic', icon: <Play className="h-3 w-3" /> },
            {
              id: 'ignore_next_3' as const,
              label: 'Force 3 Ignores',
              icon: <UserMinus className="h-3 w-3" />,
            },
            {
              id: 'reengage_helpful' as const,
              label: 'Helpful Return',
              icon: <TrendingDown className="h-3 w-3 rotate-180" />,
            },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setBehaviorMode(m.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                behaviorMode === m.id
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
        <span className="font-semibold text-ink">Legend:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-sage-700 bg-sage-600" />
          Push → Helpful open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-amberwarn-200 bg-amberwarn-50" />
          Push → Ignored
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-sage-200 bg-sage-100" />
          Organic session (no push)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-coral-200 bg-coral-50" />
          Safety-suppressed / Auto-paused
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-line bg-subtle" />
          Deferred (cooldown/quiet)
        </span>
        <span className="ml-auto inline-flex items-center gap-1 text-ink-soft">
          <MousePointerClick className="h-3.5 w-3.5" />
          Click any day to inspect
        </span>
      </div>

      {/* 30-Day Rows */}
      <div className="space-y-3">
        {rows.map(({ persona, timeline, pushes, helpful, ignored, suppressed, pausedDay }) => (
          <div
            key={persona.id}
            className="rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                  {persona.avatarInitials}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">{persona.name}</h3>
                    <span className="rounded-md bg-subtle px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                      {persona.badge}
                    </span>
                    {pausedDay && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-coral-50 px-2 py-0.5 text-[10px] font-medium text-coral-700">
                        <ShieldAlert className="h-3 w-3" />
                        Auto-paused Day {pausedDay}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-soft">{persona.tagline}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-right font-mono text-[11px] tabular-nums">
                <div>
                  <span className="block text-[9.5px] uppercase text-ink-soft">Pushes</span>
                  <span className="font-semibold text-ink">{pushes}</span>
                </div>
                <div>
                  <span className="block text-[9.5px] uppercase text-ink-soft">Helpful</span>
                  <span className="font-semibold text-sage-700">{helpful}</span>
                </div>
                <div>
                  <span className="block text-[9.5px] uppercase text-ink-soft">Ignored</span>
                  <span className="font-semibold text-amberwarn-700">{ignored}</span>
                </div>
                <div>
                  <span className="block text-[9.5px] uppercase text-ink-soft">Suppressed</span>
                  <span className="font-semibold text-coral-700">{suppressed}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 lg:grid-cols-[repeat(15,minmax(0,1fr))]">
              {timeline.map((entry) => {
                const isSelected =
                  activeInspection?.personaId === persona.id &&
                  activeInspection?.entry.day === entry.day;
                return (
                  <button
                    key={entry.day}
                    type="button"
                    onClick={() => setSelectedCell({ personaId: persona.id, entry })}
                    title={`Day ${entry.day}: ${entry.note}`}
                    className={`flex h-7 items-center justify-center rounded-md border font-mono text-[10px] font-medium tabular-nums transition hover:scale-105 ${DAY_STYLE(
                      entry
                    )} ${isSelected ? 'ring-2 ring-ink ring-offset-1' : ''}`}
                  >
                    {entry.day}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Day Inspector + Quiet vs Daily Summary Matrix */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Selected Day Inspector */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card lg:col-span-5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sage-700">
            Selected Day Payload
          </span>
          {activeInspection ? (
            <div className="mt-2 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-semibold text-ink">
                  {featured.find((f) => f.id === activeInspection.personaId)?.name} · Day{' '}
                  {activeInspection.entry.day}
                </h4>
                <VerdictBadge verdict={activeInspection.entry.verdict} size="sm" />
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-ink-muted">
                <span className="rounded bg-subtle px-2 py-0.5 font-mono">
                  {LIFECYCLE_LABELS[activeInspection.entry.lifecycleState]}
                </span>
                <span className="rounded bg-subtle px-2 py-0.5 font-mono">
                  7d used: {activeInspection.entry.pushesLast7dAtDay}
                </span>
                <span className="rounded bg-subtle px-2 py-0.5 font-mono">
                  ignore streak: {activeInspection.entry.ignoreStreakAtDay}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-ink-muted">{activeInspection.entry.note}</p>

              {activeInspection.entry.lockScreenBody && (
                <div className="rounded-xl border border-line bg-paper p-3">
                  <span className="font-mono text-[9.5px] uppercase tracking-wider text-ink-soft">
                    Lock-screen preview (privacy-safe)
                  </span>
                  <p className="mt-1 text-xs font-semibold text-ink">
                    {activeInspection.entry.lockScreenTitle}
                  </p>
                  <p className="text-xs text-ink-muted">{activeInspection.entry.lockScreenBody}</p>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Strategy Comparison Table */}
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card lg:col-span-7">
          <div className="border-b border-line px-5 py-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Design Matrix · How Nudges Differ by Engagement State
            </h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-subtle/60 text-[10.5px] uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-2.5">State</th>
                  <th className="px-4 py-2.5">Cap</th>
                  <th className="px-4 py-2.5">Tone & Goal</th>
                  <th className="px-4 py-2.5">Channel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink">Daily Anchor</td>
                  <td className="px-4 py-2.5 font-mono">{policy.weeklyCapDailyAnchor}/wk</td>
                  <td className="px-4 py-2.5 text-ink-muted">Light habit reinforcement; skip days they open organically.</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">Push @ habit hr</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink">Early Drift (3–6d)</td>
                  <td className="px-4 py-2.5 font-mono">{policy.weeklyCapEarlyDrift}/wk</td>
                  <td className="px-4 py-2.5 text-ink-muted">Warm continuity, zero guilt, broad theme in-app only.</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">Push (safe lock)</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink">Deep Quiet (7–20d)</td>
                  <td className="px-4 py-2.5 font-mono">{policy.weeklyCapDeepQuiet}/wk</td>
                  <td className="px-4 py-2.5 text-ink-muted">Permission to step away; 30-sec fresh re-entry.</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">Push → In-app</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-ink">Dormant (21d+)</td>
                  <td className="px-4 py-2.5 font-mono">{policy.weeklyCapDormant}/21d</td>
                  <td className="px-4 py-2.5 text-ink-muted">Open-door rhythm reset; stop chasing after opt-out.</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">Optional email</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-coral-700">Safety-Gated</td>
                  <td className="px-4 py-2.5 font-mono text-coral-700">0/wk</td>
                  <td className="px-4 py-2.5 text-ink-muted">Calm support & helpline access; zero automated nagging.</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">In-app only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
