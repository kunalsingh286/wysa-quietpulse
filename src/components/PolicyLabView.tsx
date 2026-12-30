import React, { useState } from 'react';
import { Ban, RotateCcw, ShieldCheck, Sliders } from 'lucide-react';
import { DEFAULT_POLICY, EXCLUDED_SIGNALS, SIGNAL_INVENTORY } from '../engine/policy';
import { PolicyConfig } from '../engine/types';
import { formatHour } from '../engine/evaluator';

interface PolicyLabViewProps {
  policy: PolicyConfig;
  onUpdatePolicy: (next: PolicyConfig) => void;
  onResetPolicy: () => void;
}

export const PolicyLabView: React.FC<PolicyLabViewProps> = ({
  policy,
  onUpdatePolicy,
  onResetPolicy,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const categories = ['All', 'Behavioral', 'Conversational', 'Feedback', 'Safety & Context'];
  const filteredSignals =
    categoryFilter === 'All'
      ? SIGNAL_INVENTORY
      : SIGNAL_INVENTORY.filter((s) => s.category === categoryFilter);

  const isModified = JSON.stringify(policy) !== JSON.stringify(DEFAULT_POLICY);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
            <Sliders className="h-4 w-4" />
            Policy & Signals Lab
          </div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
            Inspectable rules, live thresholds & what we deliberately exclude
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Every threshold edited here immediately updates both the Live Simulator and the 30-Day Timeline. No opaque ML magic—every rule is auditable by clinical, legal, and product reviewers.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetPolicy}
          disabled={!isModified}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
            isModified
              ? 'border-sage-600 bg-sage-50 text-sage-700 hover:bg-sage-100'
              : 'cursor-not-allowed border-line bg-subtle text-ink-soft'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset defaults {isModified ? '(edited)' : ''}
        </button>
      </div>

      {/* Editable Policy Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Card 1: Safety & Privacy */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sage-600" />
            <h3 className="text-sm font-semibold text-ink">Stage 1 · Safety & Privacy</h3>
          </div>
          <div className="space-y-3 text-xs">
            {[
              {
                key: 'privacyLockDefault' as const,
                label: 'Lock-screen privacy default ON',
                desc: 'Forces content-free lock-screen copy globally.',
              },
              {
                key: 'distressSuppressesPush' as const,
                label: 'Distress suppresses automated push',
                desc: 'Should always stay ON in production.',
              },
              {
                key: 'respectTherapistWindow' as const,
                label: 'Hold after human therapy (< 24h)',
                desc: 'Prevents AI nudges overlapping clinical care.',
              },
              {
                key: 'graduationEnabled' as const,
                label: 'Detect healthy graduation',
                desc: 'Celebrates tapering instead of chasing churn.',
              },
            ].map((item) => (
              <label key={item.key} className="flex cursor-pointer items-start justify-between gap-3">
                <div>
                  <span className="block font-medium text-ink">{item.label}</span>
                  <span className="text-[10.5px] text-ink-soft">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={policy[item.key]}
                  onChange={(e) => onUpdatePolicy({ ...policy, [item.key]: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded accent-sage-600"
                />
              </label>
            ))}

            <div className="border-t border-line/70 pt-3">
              <div className="mb-1 flex justify-between">
                <span className="text-ink-muted">Quiet hours start</span>
                <span className="font-mono font-semibold text-ink">{formatHour(policy.quietHoursStart)}</span>
              </div>
              <input
                type="range"
                min={19}
                max={23}
                value={policy.quietHoursStart}
                onChange={(e) => onUpdatePolicy({ ...policy, quietHoursStart: Number(e.target.value) })}
                className="qp-slider"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between">
                <span className="text-ink-muted">Quiet hours end</span>
                <span className="font-mono font-semibold text-ink">{formatHour(policy.quietHoursEnd)}</span>
              </div>
              <input
                type="range"
                min={6}
                max={10}
                value={policy.quietHoursEnd}
                onChange={(e) => onUpdatePolicy({ ...policy, quietHoursEnd: Number(e.target.value) })}
                className="qp-slider"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Cadence & Backoff Caps */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <h3 className="mb-3 text-sm font-semibold text-ink">Stage 2 · Cadence & Backoff</h3>
          <div className="space-y-3 text-xs">
            {[
              { key: 'minCooldownHours' as const, label: 'Min cooldown (hours)', min: 6, max: 72, step: 2 },
              { key: 'autoPauseIgnoreThreshold' as const, label: 'Auto-pause after N ignores', min: 2, max: 6, step: 1 },
              { key: 'weeklyCapDailyAnchor' as const, label: 'Daily Anchor cap / 7d', min: 1, max: 6, step: 1 },
              { key: 'weeklyCapEarlyDrift' as const, label: 'Early Drift cap / 7d', min: 1, max: 4, step: 1 },
              { key: 'weeklyCapDeepQuiet' as const, label: 'Deep Quiet cap / 7d', min: 0, max: 3, step: 1 },
            ].map((s) => (
              <div key={s.key}>
                <div className="mb-1 flex justify-between">
                  <span className="text-ink-muted">{s.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-ink">{policy[s.key]}</span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={policy[s.key]}
                  onChange={(e) => onUpdatePolicy({ ...policy, [s.key]: Number(e.target.value) })}
                  className="qp-slider"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Utility Scoring Weights */}
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <h3 className="mb-3 text-sm font-semibold text-ink">Stage 3 · Utility Score Weights</h3>
          <div className="space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between">
                <span className="text-ink-muted">Minimum net score to send</span>
                <span className="font-mono font-semibold tabular-nums text-ink">
                  {policy.minNetScoreToSend}
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={70}
                step={5}
                value={policy.minNetScoreToSend}
                onChange={(e) =>
                  onUpdatePolicy({ ...policy, minNetScoreToSend: Number(e.target.value) })
                }
                className="qp-slider"
              />
            </div>

            <div className="space-y-3 border-t border-line/70 pt-3">
              {(
                [
                  { key: 'relevance', label: 'Relevance weight' },
                  { key: 'timing', label: 'Timing fit weight' },
                  { key: 'toolContinuity', label: 'Tool continuity weight' },
                  { key: 'fatigue', label: 'Fatigue penalty weight' },
                  { key: 'intrusion', label: 'Intrusion risk weight' },
                ] as const
              ).map((w) => (
                <div key={w.key}>
                  <div className="mb-1 flex justify-between">
                    <span className="text-ink-muted">{w.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {policy.weights[w.key].toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={policy.weights[w.key]}
                    onChange={(e) =>
                      onUpdatePolicy({
                        ...policy,
                        weights: { ...policy.weights, [w.key]: Number(e.target.value) },
                      })
                    }
                    className="qp-slider"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Signal Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Signal Inventory (10 Used Signals)</h3>
            <p className="text-[11px] text-ink-soft">
              Privacy tiers, cold-start fallbacks, and known failure modes for each input.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  categoryFilter === cat
                    ? 'bg-ink text-white'
                    : 'bg-subtle text-ink-muted hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-subtle/60 text-[10.5px] uppercase tracking-wide text-ink-soft">
              <tr>
                <th className="px-4 py-2.5">Signal</th>
                <th className="px-4 py-2.5">Privacy</th>
                <th className="px-4 py-2.5">How Used</th>
                <th className="px-4 py-2.5">Cold-Start Fallback</th>
                <th className="px-4 py-2.5">Failure Mode & Mitigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {filteredSignals.map((s) => (
                <tr key={s.signal} className="align-top hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <span className="block font-semibold text-ink">{s.signal}</span>
                    <span className="text-[10.5px] text-ink-soft">{s.category} · {s.source}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-medium ${
                        s.privacyTier.startsWith('High')
                          ? 'bg-coral-50 text-coral-700'
                          : s.privacyTier === 'Medium'
                          ? 'bg-amberwarn-50 text-amberwarn-700'
                          : 'bg-sage-50 text-sage-700'
                      }`}
                    >
                      {s.privacyTier.startsWith('High') ? 'High · Redacted' : s.privacyTier}
                    </span>
                  </td>
                  <td className="max-w-[230px] px-4 py-3 leading-relaxed text-ink-muted">{s.howUsed}</td>
                  <td className="max-w-[180px] px-4 py-3 leading-relaxed text-ink-muted">
                    {s.coldStartFallback}
                  </td>
                  <td className="max-w-[230px] px-4 py-3 leading-relaxed text-ink-muted">
                    {s.failureMode}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deliberately Excluded Signals */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Ban className="h-4 w-4 text-coral-600" />
          <h3 className="text-sm font-semibold text-ink">
            What We Deliberately DO NOT Use (Explicit Non-Signals)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {EXCLUDED_SIGNALS.map((ex) => (
            <div
              key={ex.signal}
              className="rounded-xl border border-coral-200/80 bg-coral-50/40 p-3.5"
            >
              <p className="text-xs font-semibold text-coral-700">{ex.signal}</p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">{ex.whyExcluded}</p>
              <p className="mt-2 border-t border-coral-200/60 pt-1.5 text-[10.5px] font-medium text-ink">
                Risk: {ex.riskIfUsed}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
