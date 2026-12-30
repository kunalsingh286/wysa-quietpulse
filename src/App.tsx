import React, { useMemo, useState } from 'react';
import {
  Activity,
  CalendarDays,
  FileText,
  FlaskConical,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { applyUserFeedback, evaluateNudge } from './engine/evaluator';
import { SYNTHETIC_PERSONAS } from './engine/personas';
import { DEFAULT_POLICY } from './engine/policy';
import { PolicyConfig, UserContext, UserFeedbackAction } from './engine/types';
import { SimulatorView } from './components/SimulatorView';
import { TimelineView } from './components/TimelineView';
import { PolicyLabView } from './components/PolicyLabView';
import { InsightsLabView } from './components/InsightsLabView';
import { BriefView } from './components/BriefView';

type TabId = 'simulator' | 'timeline' | 'policy' | 'insights' | 'brief';

const NAV_ITEMS: Array<{ id: TabId; label: string; short: string; icon: React.ReactNode }> = [
  { id: 'simulator', label: 'Live Simulator', short: 'Simulator', icon: <Activity className="h-3.5 w-3.5" /> },
  { id: 'timeline', label: 'Quiet vs. Daily (30d)', short: '30d Sim', icon: <CalendarDays className="h-3.5 w-3.5" /> },
  { id: 'policy', label: 'Policy & Signals Lab', short: 'Policy', icon: <Sliders className="h-3.5 w-3.5" /> },
  { id: 'insights', label: 'Insights & Experiment', short: 'Insights', icon: <FlaskConical className="h-3.5 w-3.5" /> },
  { id: 'brief', label: 'PM Brief & AI Log', short: 'PM Brief', icon: <FileText className="h-3.5 w-3.5" /> },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('simulator');
  const [policy, setPolicy] = useState<PolicyConfig>(DEFAULT_POLICY);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(SYNTHETIC_PERSONAS[0].id);
  const [personaOverrides, setPersonaOverrides] = useState<Record<string, UserContext>>({});
  const [lastFeedbackLog, setLastFeedbackLog] = useState<string | null>(null);

  const activeUser = useMemo<UserContext>(() => {
    const base =
      SYNTHETIC_PERSONAS.find((p) => p.id === selectedPersonaId) ?? SYNTHETIC_PERSONAS[0];
    return personaOverrides[selectedPersonaId] ?? base;
  }, [selectedPersonaId, personaOverrides]);

  const evalResult = useMemo(() => evaluateNudge(activeUser, policy), [activeUser, policy]);

  const isPolicyEdited = useMemo(
    () => JSON.stringify(policy) !== JSON.stringify(DEFAULT_POLICY),
    [policy]
  );

  const handleSelectPersona = (id: string) => {
    setSelectedPersonaId(id);
    setLastFeedbackLog(null);
  };

  const handleUpdateUser = (patch: Partial<UserContext>) => {
    setPersonaOverrides((prev) => ({
      ...prev,
      [selectedPersonaId]: {
        ...activeUser,
        ...patch,
      },
    }));
  };

  const handleResetUser = () => {
    setPersonaOverrides((prev) => {
      const next = { ...prev };
      delete next[selectedPersonaId];
      return next;
    });
    setLastFeedbackLog('Persona reset to default synthetic state.');
  };

  const handleFeedback = (action: UserFeedbackAction) => {
    const { updated, logMessage } = applyUserFeedback(
      activeUser,
      action,
      evalResult.copy?.family
    );
    setPersonaOverrides((prev) => ({
      ...prev,
      [selectedPersonaId]: updated,
    }));
    setLastFeedbackLog(logMessage);
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      {/* Top Product Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-600 text-white shadow-sm">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-ink">QuietPulse</h1>
                <span className="hidden rounded-md border border-sage-200 bg-sage-50 px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wide text-sage-700 sm:inline">
                  Wysa Concept · Problem 2
                </span>
              </div>
              <p className="text-[11px] text-ink-soft">
                Restraint-first personalised nudge engine · synthetic prototype
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-subtle p-1">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.icon}
                  <span className="hidden md:inline">{item.label}</span>
                  <span className="md:hidden">{item.short}</span>
                  {item.id === 'policy' && isPolicyEdited && (
                    <span className="h-1.5 w-1.5 rounded-full bg-sage-600" title="Custom policy active" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'simulator' && (
          <SimulatorView
            personas={SYNTHETIC_PERSONAS}
            selectedPersonaId={selectedPersonaId}
            activeUser={activeUser}
            policy={policy}
            result={evalResult}
            lastFeedbackLog={lastFeedbackLog}
            onSelectPersona={handleSelectPersona}
            onUpdateUser={handleUpdateUser}
            onResetUser={handleResetUser}
            onFeedback={handleFeedback}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineView personas={SYNTHETIC_PERSONAS} policy={policy} />
        )}

        {activeTab === 'policy' && (
          <PolicyLabView
            policy={policy}
            onUpdatePolicy={setPolicy}
            onResetPolicy={() => setPolicy(DEFAULT_POLICY)}
          />
        )}

        {activeTab === 'insights' && <InsightsLabView />}

        {activeTab === 'brief' && <BriefView />}
      </main>

      {/* Calm Footer */}
      <footer className="border-t border-line bg-surface/60">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[11px] text-ink-soft sm:px-6">
          <span>
            Independent Product &amp; Insights Intern concept built on 100% synthetic data. Not affiliated with or clinical advice from Wysa.
          </span>
          <span className="font-mono text-[10px]">
            4-Stage Deterministic Engine · Zero External API Keys · 16 Unit Tests
          </span>
        </div>
      </footer>
    </div>
  );
}
