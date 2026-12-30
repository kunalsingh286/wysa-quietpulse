import React from 'react';
import { Bot, CheckCircle2, FileText, HelpCircle, Layers, ShieldAlert } from 'lucide-react';

export const BriefView: React.FC = () => {
  return (
    <div className="space-y-5">
      {/* Executive Summary Banner */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sage-700">
            <FileText className="h-4 w-4" />
            90-Second PM Submission Brief
          </div>
          <span className="font-mono text-[10px] text-ink-soft">
            Problem 2 · Personalised Nudges · Independent Concept
          </span>
        </div>

        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          QuietPulse: A restraint-first nudge engine for Wysa
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Most notification systems optimize for open rate (CTR). In mental health, that creates real harm: guilt-trip copy deepens avoidance, naive personalization leaks private worries on shared lock screens, and automated pings over acute distress feel robotic or unsafe. <strong>QuietPulse flips the default:</strong> every nudge candidate must clear a 4-stage pipeline—Safety & Privacy Gate, Fatigue & Graduation Budget, Lifecycle & Utility Scoring, and Two-Layer Copy Composer—before reaching a user.
        </p>
      </div>

      {/* Assumptions & Trade-offs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amberwarn-700" />
            <h3 className="text-sm font-semibold text-ink">Explicit Assumptions</h3>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-ink-muted">
            <li>
              <strong className="text-ink">1. Synthetic data only:</strong> All 7 personas, chat snippets, and the 1,000-user cohort model are synthetic placeholders created to demonstrate system behavior—not real Wysa data.
            </li>
            <li>
              <strong className="text-ink">2. Shared-device risk is common:</strong> Lock-screen privacy defaults ON for all users, especially relevant in households/workplaces where privacy stigma matters.
            </li>
            <li>
              <strong className="text-ink">3. Clinical screening lives upstream:</strong> This prototype uses a transparent keyword classifier as a demo stand-in. In production, crisis-adjacent flags must come from Wysa’s clinically validated safety models with human review.
            </li>
            <li>
              <strong className="text-ink">4. Care-team window (B2B/EAP):</strong> Assumed a 24h hold after human therapist/coach sessions applies to coached tiers; self-serve users simply skip that check.
            </li>
            <li>
              <strong className="text-ink">5. Healthy graduation is real:</strong> A tapering drop from frequent chats to rare opens after positive mood trends should be treated as progress, not failure.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <Layers className="h-4 w-4 text-sage-600" />
            <h3 className="text-sm font-semibold text-ink">Key Trade-offs (What We Cut from V1 & Why)</h3>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-ink-muted">
            <li>
              <strong className="text-ink">Cut: Black-box LLM copy generation.</strong> Why? Unaudited generative push copy risks hallucinated advice, tone slips, or leaking quotes. V1 uses clinically reviewable two-layer templates.
            </li>
            <li>
              <strong className="text-ink">Cut: Multi-armed bandits / deep RL in V1.</strong> Why? Cold-start risk and hard-to-audit reward loops. Deterministic weighted scoring ships faster, debugs cleanly, and establishes reliable baseline data first.
            </li>
            <li>
              <strong className="text-ink">Accepted: Lower raw push volume & curiosity CTR.</strong> Why? Privacy-safe previews sacrifice sensational hooks (“Still anxious about your boss?”) in exchange for trust, lower mutes, and safer long-term retention.
            </li>
            <li>
              <strong className="text-ink">Cut: WhatsApp/SMS outreach.</strong> Why? Higher intrusion and consent burden; keep V1 strictly inside OS push → silent in-app card → optional monthly email.
            </li>
          </ul>
        </div>
      </div>

      {/* 3-Phase Rollout Plan */}
      <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="mb-3 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-sage-600" />
          <h3 className="text-sm font-semibold text-ink">3-Phase Rollout Plan</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[
            {
              phase: 'Phase 1 · Weeks 1–2',
              title: 'Shadow Mode & Safety Audit',
              body: 'Run the 4-stage engine alongside existing notifications without changing delivery. Measure % of current pushes that QuietPulse would have suppressed/redacted and audit flagged edge cases with clinical team.',
            },
            {
              phase: 'Phase 2 · Weeks 3–6',
              title: 'Safe Pilot & A/B Experiment',
              body: 'Launch 50/50 stratified test (excluding acute crisis tiers from experimental copy) with live kill-switches, opt-in rhythm controls, and 1-tap helpfulness micro-feedback.',
            },
            {
              phase: 'Phase 3 · Post-Validation',
              title: 'Smarter Timing & Controlled Copy',
              body: 'Only after guardrails hold: optimize send-hour windows with lightweight contextual bandits inside the same hard safety gates, plus localization for Hindi/Hinglish/regional preferences.',
            },
          ].map((p) => (
            <div key={p.phase} className="rounded-xl border border-line/80 bg-paper p-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sage-700">
                {p.phase}
              </span>
              <h4 className="mt-1 text-sm font-semibold text-ink">{p.title}</h4>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Open Questions + Honest AI Usage Log */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold text-ink">Open Questions for Clinical & Eng Teams</h3>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-ink-muted">
            <li>• What exact cool-off duration after a crisis-adjacent chat should trigger re-entry—and should it require clinician sign-off or user opt-in?</li>
            <li>• How do Android/iOS OS-level notification summaries interact with Wysa’s two-layer privacy lock?</li>
            <li>• For users with insomnia, should an opted-in <em>sleep-aid mode</em> override quiet hours cleanly without risking broader late-night anxiety pings?</li>
            <li>• How should we detect when an “ignore” is just an OS Focus Mode batch-clear versus true disengagement?</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-sage-200 bg-sage-50/50 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Bot className="h-4 w-4 text-sage-700" />
            <h3 className="text-sm font-semibold text-ink">AI Usage Log (As Requested in JD)</h3>
          </div>
          <div className="space-y-2 text-xs leading-relaxed text-ink-muted">
            <p>
              <strong className="text-ink">Where AI helped:</strong> Brainstorming edge-case personas, scaffolding the React/TypeScript/Tailwind app and Vitest suite, drafting initial template variations, and organizing the seeded simulation model.
            </p>
            <p>
              <strong className="text-ink">What was checked & revised:</strong> Audited every lock-screen template via an automated unit test against a forbidden-term list (removing words like <em>anxious</em>, <em>streak</em>, <em>miss you</em>, and raw chat references). Tuned quiet-hours wrap-around logic for late-night sleep users (1 AM → shifted safely to 9 PM).
            </p>
            <p>
              <strong className="text-ink">What was rejected:</strong> Rejected adding a live LLM API call to generate push copy (unsafe to ship unaudited, breaks offline demo reliability, adds latency/cost) and rejected presenting fake “Wysa benchmark metrics” — replaced with an explicitly labeled, reproducible synthetic model with adjustable assumptions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
