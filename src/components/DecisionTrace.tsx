import React, { useState } from 'react';
import {
  AlertOctagon,
  ChevronDown,
  ChevronRight,
  GitCompare,
  Layers,
  ListChecks,
  Scale,
} from 'lucide-react';
import { EvaluationResult } from '../engine/types';
import { StageStatusBadge, VerdictBadge } from './ui/Badges';

interface DecisionTraceProps {
  result: EvaluationResult;
  minNetScore: number;
}

export const DecisionTrace: React.FC<DecisionTraceProps> = ({ result, minNetScore }) => {
  const [expandedStage, setExpandedStage] = useState<number | null>(1);
  const [activeTab, setActiveTab] = useState<'trace' | 'scores' | 'copy'>('trace');

  const top = result.selectedCandidate;
  const rejected = result.allCandidates.filter((c) => !c.selected).slice(0, 5);

  return (
    <div className="flex flex-col gap-3">
      {/* Verdict Summary Header */}
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <VerdictBadge verdict={result.verdict} />
              <span className="rounded-md bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-ink-muted">
                {result.lifecycleLabel}
              </span>
            </div>
            <h3 className="mt-2 text-base font-semibold tracking-tight text-ink">
              {result.headline}
            </h3>
          </div>

          <div className="text-right">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-soft">
              Confidence
            </span>
            <span
              className={`font-mono text-xs font-semibold uppercase ${
                result.confidence === 'high'
                  ? 'text-sage-700'
                  : result.confidence === 'cold_start'
                  ? 'text-amberwarn-700'
                  : 'text-ink-muted'
              }`}
            >
              {result.confidence.replace('_', ' ')}
            </span>
          </div>
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          {result.summaryReason}
        </p>

        <div className="mt-3 flex flex-wrap gap-3 border-t border-line/70 pt-2.5 text-[11px] text-ink-muted">
          <span>
            Channel: <strong className="font-mono text-ink">{result.channel}</strong>
          </span>
          <span>
            Weekly cap: <strong className="font-mono text-ink">{result.weeklyCapForState}</strong>
          </span>
          <span>
            Privacy lock:{' '}
            <strong className={`font-mono ${result.effectivePrivacyLock ? 'text-sage-700' : 'text-coral-600'}`}>
              {result.effectivePrivacyLock ? 'ON' : 'OFF'}
            </strong>
          </span>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex rounded-xl border border-line bg-subtle p-1">
        <button
          type="button"
          onClick={() => setActiveTab('trace')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            activeTab === 'trace'
              ? 'bg-surface text-ink shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <ListChecks className="h-3.5 w-3.5" />
          4-Stage Trace
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('scores')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            activeTab === 'scores'
              ? 'bg-surface text-ink shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          Scores & Rejected
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('copy')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            activeTab === 'copy'
              ? 'bg-surface text-ink shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <GitCompare className="h-3.5 w-3.5" />
          A/B & Anti-Pattern
        </button>
      </div>

      {/* TAB 1: 4-Stage Pipeline Trace */}
      {activeTab === 'trace' && (
        <div className="flex flex-col gap-2">
          {result.stages.map((stage) => {
            const isOpen = expandedStage === stage.stageNumber;
            return (
              <div
                key={stage.stageNumber}
                className="overflow-hidden rounded-xl border border-line bg-surface shadow-card"
              >
                <button
                  type="button"
                  onClick={() => setExpandedStage(isOpen ? null : stage.stageNumber)}
                  className="flex w-full items-start justify-between gap-3 p-3.5 text-left transition hover:bg-subtle/40"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-subtle font-mono text-[10px] font-semibold text-ink">
                      {stage.stageNumber}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink">{stage.title}</span>
                        <StageStatusBadge status={stage.status} />
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-snug text-ink-muted">
                        {stage.summary}
                      </p>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-ink-soft" />
                  ) : (
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-ink-soft" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-line/70 bg-paper/70 px-3.5 py-2.5">
                    <ul className="space-y-2">
                      {stage.rules.map((r) => (
                        <li key={r.id} className="flex items-start justify-between gap-2 text-[11px]">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[9.5px] text-ink-soft">{r.id}</span>
                              <span className="font-medium text-ink">{r.label}</span>
                            </div>
                            <p className="mt-0.5 leading-snug text-ink-muted">{r.detail}</p>
                          </div>
                          <StageStatusBadge status={r.status} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}

          <div className="rounded-xl border border-line bg-subtle/60 px-3.5 py-2.5 text-[11px] text-ink-muted">
            <span className="font-semibold text-ink">Next-step advice:</span>{' '}
            {result.nextActionAdvice}
          </div>
        </div>
      )}

      {/* TAB 2: Net Utility Score Breakdown & Rejected Candidates */}
      {activeTab === 'scores' && (
        <div className="flex flex-col gap-3">
          {top && (
            <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sage-700">
                    Winner · Selected Candidate
                  </span>
                  <h4 className="text-sm font-semibold text-ink">{top.label}</h4>
                </div>
                <div className="text-right">
                  <span className="font-mono text-2xl font-bold tabular-nums text-ink">
                    {top.netScore}
                  </span>
                  <span className="block font-mono text-[9.5px] text-ink-soft">
                    min {minNetScore}
                  </span>
                </div>
              </div>

              {top.family !== 'soft_safety_card' ? (
                <div className="mt-3 space-y-2 border-t border-line/70 pt-3">
                  {[
                    { label: 'Relevance', val: top.relevance, sign: '+', color: 'bg-sage-500' },
                    { label: 'Timing fit', val: top.timingFit, sign: '+', color: 'bg-sage-500' },
                    { label: 'Tool continuity', val: top.toolContinuity, sign: '+', color: 'bg-sage-500' },
                    { label: 'Fatigue cost', val: top.fatigueCost, sign: '−', color: 'bg-amberwarn-700' },
                    { label: 'Intrusion risk', val: top.intrusionRisk, sign: '−', color: 'bg-coral-600' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-[11px]">
                      <span className="w-24 shrink-0 text-ink-muted">{item.label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${Math.min(100, (item.val / 75) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono font-medium tabular-nums text-ink">
                        {item.sign}
                        {item.val}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 rounded-lg bg-coral-50 px-2.5 py-2 text-[11px] text-coral-700">
                  Safety gate bypassed normal ranking — automated scoring never overrides acute distress protection.
                </p>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <div className="mb-2.5 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-ink-muted" />
              <h4 className="text-xs font-semibold text-ink">
                What we rejected (and why)
              </h4>
            </div>
            <ul className="space-y-2">
              {rejected.map((c) => (
                <li
                  key={c.family}
                  className="rounded-lg border border-line/70 bg-paper px-3 py-2 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">{c.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-ink-muted">
                      {c.netScore}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-ink-soft">{c.rejectReason}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: A/B Variants & Naive Bad Example */}
      {activeTab === 'copy' && result.copy && (
        <div className="flex flex-col gap-2.5">
          <div className="rounded-xl border border-sage-200 bg-sage-50/60 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sage-700">
                Treatment · QuietPulse Safe
              </span>
              <span className="text-[10px] text-sage-700">Primary arm</span>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-ink">
              {result.copy.lockScreenTitle} — {result.copy.lockScreenBody}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">
              Unlocks in-app: “{result.copy.inAppTitle}”
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Control · Generic Wysa Check-In
              </span>
              <span className="text-[10px] text-ink-soft">Baseline arm</span>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-ink">
              {result.copy.controlTitle} — {result.copy.controlBody}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted">
              Safe, but lacks timing adaptation, tool continuity, and ignore-streak backoff.
            </p>
          </div>

          <div className="rounded-xl border border-coral-200 bg-coral-50/70 p-3.5">
            <div className="flex items-center gap-1.5">
              <AlertOctagon className="h-3.5 w-3.5 text-coral-600" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-coral-700">
                Anti-Pattern · Naive Growth Copy (Never Ship)
              </span>
            </div>
            <p className="mt-1.5 text-xs font-semibold text-ink">
              “{result.copy.naiveBadTitle}”
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">{result.copy.naiveBadBody}</p>
            <p className="mt-2 border-t border-coral-200/70 pt-1.5 text-[11px] font-medium text-coral-700">
              Why it fails: {result.copy.naiveBadWhy}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
