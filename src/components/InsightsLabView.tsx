import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, FlaskConical, Target } from 'lucide-react';
import { runSyntheticCohortSimulation } from '../engine/simulator';
import { CohortAssumptions } from '../engine/types';

export const InsightsLabView: React.FC = () => {
  const [assumptions, setAssumptions] = useState<CohortAssumptions>({
    cohortSize: 1000,
    fatigueSensitivity: 1.0,
    privacySensitivity: 1.0,
    distressSharePct: 12,
    graduationSharePct: 18,
  });

  const results = useMemo(() => runSyntheticCohortSimulation(assumptions), [assumptions]);
  const naive = results.find((r) => r.strategy === 'naive_growth')!;
  const generic = results.find((r) => r.strategy === 'generic_fixed')!;
  const qp = results.find((r) => r.strategy === 'quietpulse_adaptive')!;

  const dailyChartData = useMemo(
    () =>
      Array.from({ length: 30 }, (_, idx) => ({
        day: `D${idx + 1}`,
        qpHelpful: qp.dailyCurve[idx].cumulativeHelpful,
        genericHelpful: generic.dailyCurve[idx].cumulativeHelpful,
        naiveHelpful: naive.dailyCurve[idx].cumulativeHelpful,
        qpOptOuts: qp.dailyCurve[idx].cumulativeOptOuts,
        naiveOptOuts: naive.dailyCurve[idx].cumulativeOptOuts,
      })),
    [qp, generic, naive]
  );

  const summaryBarData = results.map((r) => ({
    name:
      r.strategy === 'naive_growth'
        ? 'Naive Growth'
        : r.strategy === 'generic_fixed'
        ? 'Generic Fixed'
        : 'QuietPulse',
    'Helpful / Push %': r.helpfulRatePerPushPct,
    'Opt-Out Rate %': r.notificationOptOutPct,
    'Raw Open Rate %': r.rawOpenRatePct,
  }));

  const pushReductionPct = Math.round(
    ((naive.pushesPerUser30d - qp.pushesPerUser30d) / Math.max(0.1, naive.pushesPerUser30d)) * 100
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
              <FlaskConical className="h-4 w-4" />
              Insights, Metrics & Experimentation Lab
            </div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
              Measuring whether nudges actually help rather than annoy
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Raw open rate rewards clickbait and anxiety. Below is our metric hierarchy, a live reproducible synthetic cohort model (1,000 simulated users over 30 days), and a ship-ready A/B test specification with safety kill-switches.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amberwarn-200 bg-amberwarn-50 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wide text-amberwarn-700">
            <AlertTriangle className="h-3 w-3" />
            Synthetic · Seeded Model
          </span>
        </div>
      </div>

      {/* Metric Tree */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-sage-200 bg-sage-50/70 p-4">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sage-700">
            <Target className="h-3.5 w-3.5" />
            North Star
          </div>
          <h3 className="mt-1.5 text-sm font-semibold text-ink">
            Helpful Re-engagement Rate
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
            % of delivered nudges followed within 24h by a completed chat/tool <em>plus</em> positive micro-feedback (or non-dismissed completion).
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-soft">
            Leading Signals
          </span>
          <h3 className="mt-1.5 text-sm font-semibold text-ink">Relevance & Timing Fit</h3>
          <ul className="mt-1.5 space-y-1 text-[11px] text-ink-muted">
            <li>• Tool completion rate after tap</li>
            <li>• Opt-in preference retention</li>
            <li>• Time-to-open inside safe window</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-coral-200 bg-coral-50/40 p-4">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-coral-700">
            Safety & Annoyance Guardrails
          </span>
          <h3 className="mt-1.5 text-sm font-semibold text-ink">Must Not Regress</h3>
          <ul className="mt-1.5 space-y-1 text-[11px] text-ink-muted">
            <li>• OS notification mute / opt-out %</li>
            <li>• 48h uninstall after push</li>
            <li>• “Too often” & quick-dismiss (&lt;3s)</li>
            <li>• <strong>Distress push violations = 0</strong></li>
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-subtle/60 p-4">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-soft">
            Anti-Metrics (Do NOT Optimize)
          </span>
          <h3 className="mt-1.5 text-sm font-semibold text-ink">Perverse Incentives</h3>
          <ul className="mt-1.5 space-y-1 text-[11px] text-ink-muted">
            <li>• Raw open rate (CTR) in isolation</li>
            <li>• Streak length / DAU at all costs</li>
            <li>• Total time spent in chat (may reflect rumination)</li>
          </ul>
        </div>
      </div>

      {/* Interactive Cohort Assumption Sliders */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Interactive Synthetic Cohort Model ({assumptions.cohortSize} users × 30 days)
            </h3>
            <p className="text-[11px] text-ink-soft">
              Illustrative directional trade-off model (not empirical Wysa data). Adjust behavioral assumptions to stress-test where QuietPulse wins.
            </p>
          </div>
          <span className="rounded-lg bg-sage-50 px-2.5 py-1 font-mono text-xs font-semibold text-sage-700">
            QuietPulse sends {pushReductionPct}% fewer pushes than Naive Growth
          </span>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 rounded-xl border border-line/70 bg-paper p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-ink-muted">Fatigue sensitivity</span>
              <span className="font-mono font-semibold text-ink">
                {assumptions.fatigueSensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={assumptions.fatigueSensitivity}
              onChange={(e) =>
                setAssumptions({ ...assumptions, fatigueSensitivity: Number(e.target.value) })
              }
              className="qp-slider"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-ink-muted">Privacy leak sensitivity</span>
              <span className="font-mono font-semibold text-ink">
                {assumptions.privacySensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={assumptions.privacySensitivity}
              onChange={(e) =>
                setAssumptions({ ...assumptions, privacySensitivity: Number(e.target.value) })
              }
              className="qp-slider"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-ink-muted">Users hitting distress window</span>
              <span className="font-mono font-semibold text-ink">
                {assumptions.distressSharePct}%
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={25}
              step={1}
              value={assumptions.distressSharePct}
              onChange={(e) =>
                setAssumptions({ ...assumptions, distressSharePct: Number(e.target.value) })
              }
              className="qp-slider"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="text-ink-muted">Healthy graduation share</span>
              <span className="font-mono font-semibold text-ink">
                {assumptions.graduationSharePct}%
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={35}
              step={1}
              value={assumptions.graduationSharePct}
              onChange={(e) =>
                setAssumptions({ ...assumptions, graduationSharePct: Number(e.target.value) })
              }
              className="qp-slider"
            />
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <h4 className="mb-2 text-xs font-semibold text-ink">
              Quality vs. Annoyance (Rate Comparison %)
            </h4>
            <div className="h-[240px] w-full rounded-xl border border-line/70 bg-paper p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaryBarData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E1DA" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#526063' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#526063' }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E4E1DA',
                      borderRadius: '10px',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Helpful / Push %" fill="#1E6B64" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Raw Open Rate %" fill="#9CB8B3" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Opt-Out Rate %" fill="#B24333" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold text-ink">
              Cumulative Opt-Outs vs. Helpful Re-engagements (30d)
            </h4>
            <div className="h-[240px] w-full rounded-xl border border-line/70 bg-paper p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E1DA" />
                  <XAxis dataKey="day" interval={4} tick={{ fontSize: 11, fill: '#526063' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#526063' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E4E1DA',
                      borderRadius: '10px',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="qpHelpful"
                    name="QuietPulse Helpful"
                    stroke="#1E6B64"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="genericHelpful"
                    name="Generic Helpful"
                    stroke="#7A878A"
                    strokeWidth={1.8}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="naiveOptOuts"
                    name="Naive Opt-Outs"
                    stroke="#B24333"
                    strokeWidth={2.2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="qpOptOuts"
                    name="QuietPulse Opt-Outs"
                    stroke="#D99B52"
                    strokeWidth={1.8}
                    strokeDasharray="3 3"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="mt-5 overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-subtle/70 text-[10.5px] uppercase tracking-wide text-ink-soft">
              <tr>
                <th className="px-4 py-2.5">Strategy</th>
                <th className="px-4 py-2.5 text-right">Pushes / User</th>
                <th className="px-4 py-2.5 text-right">Raw Open %</th>
                <th className="px-4 py-2.5 text-right">Helpful / Push %</th>
                <th className="px-4 py-2.5 text-right">Opt-Out %</th>
                <th className="px-4 py-2.5 text-right">48h Churn %</th>
                <th className="px-4 py-2.5 text-right">Distress Violations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 tabular-nums">
              {results.map((r) => (
                <tr
                  key={r.strategy}
                  className={r.strategy === 'quietpulse_adaptive' ? 'bg-sage-50/60 font-medium' : ''}
                >
                  <td className="px-4 py-2.5">
                    <span className="block font-semibold text-ink">{r.label}</span>
                    <span className="text-[10.5px] font-normal text-ink-soft">{r.description}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.pushesPerUser30d}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.rawOpenRatePct}%</td>
                  <td className="px-4 py-2.5 text-right font-mono text-sage-700">
                    {r.helpfulRatePerPushPct}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-coral-700">
                    {r.notificationOptOutPct}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">{r.churn48hAfterPushPct}%</td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono font-bold ${
                      r.safetyViolationCount === 0 ? 'text-sage-700' : 'text-coral-600'
                    }`}
                  >
                    {r.safetyViolationCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Production A/B Experiment Spec */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card lg:col-span-2">
          <h3 className="text-sm font-semibold text-ink">Proposed Real-World A/B Experiment Plan</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-line/70 bg-paper p-3">
              <span className="font-mono text-[10px] uppercase text-ink-soft">Hypothesis</span>
              <p className="mt-1 leading-relaxed text-ink-muted">
                Privacy-safe, backoff-aware nudges will lift <strong>Helpful Re-engagement per Push</strong> by ≥15% relative and reduce <strong>OS notification opt-outs</strong> by ≥20% vs. fixed generic check-ins—without harming 30d healthy retention.
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-paper p-3">
              <span className="font-mono text-[10px] uppercase text-ink-soft">Randomization</span>
              <p className="mt-1 leading-relaxed text-ink-muted">
                <strong>User-level</strong> (avoid cross-push contamination), stratified by lifecycle state (Daily / Drift / Quiet) & baseline distress tier. 50/50 Control vs. QuietPulse (+ optional 10% holdout for incrementality).
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-paper p-3">
              <span className="font-mono text-[10px] uppercase text-ink-soft">Duration & Sizing</span>
              <p className="mt-1 leading-relaxed text-ink-muted">
                <strong>28 days minimum</strong> (+14d cooldown observation so short-term novelty fades). Size for 80% power (α=0.05) on ~2.5pp absolute lift in helpful rate and non-inferiority on opt-outs.
              </p>
            </div>
            <div className="rounded-xl border border-line/70 bg-paper p-3">
              <span className="font-mono text-[10px] uppercase text-ink-soft">Qualitative Pairing</span>
              <p className="mt-1 leading-relaxed text-ink-muted">
                Embed a 1-tap micro-survey (<em>“Felt helpful / Neutral / Too intrusive”</em>) + 12 short user interviews focusing specifically on quiet users who paused or muted reminders.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-coral-200 bg-coral-50/40 p-5">
          <h3 className="text-sm font-semibold text-coral-700">Automated Kill-Switch Triggers</h3>
          <p className="mt-1 text-[11px] text-ink-muted">
            Roll back to Control immediately if <em>any</em> guardrail trips:
          </p>
          <ul className="mt-3 space-y-2 text-xs text-ink">
            <li className="rounded-lg border border-coral-200/70 bg-surface px-3 py-2">
              <strong>Zero-tolerance safety:</strong> ≥1 confirmed automated push sent after a crisis-flagged session.
            </li>
            <li className="rounded-lg border border-coral-200/70 bg-surface px-3 py-2">
              <strong>Privacy leak:</strong> Any sensitive keyword detected in lock-screen payload logs.
            </li>
            <li className="rounded-lg border border-coral-200/70 bg-surface px-3 py-2">
              <strong>Annoyance spike:</strong> Notification opt-out rate &gt; +15% relative vs. Control for 72h.
            </li>
            <li className="rounded-lg border border-coral-200/70 bg-surface px-3 py-2">
              <strong>Clinical escalation:</strong> Any negative review flagged by Wysa clinical ops team.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
