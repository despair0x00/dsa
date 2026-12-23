import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, RotateCcw, XCircle, Zap } from 'lucide-react';
import { ALL_MCQS, MODULES, STAGES, type FlatMCQ } from '../data/curriculum';
import type { AppView, UserProgress } from '../types';
import { InlineText } from '../utils/highlight';
import { MCQCard } from './MCQCard';

interface DrillViewProps {
  progress: UserProgress;
  onNavigate: (view: AppView) => void;
  onAnswer: (questionId: string, selectedIndex: number, correct: boolean) => void;
  onRecordDrill: (scopeLabel: string, score: number, total: number) => void;
}

type ScopeMode = 'all' | 'stage' | 'module' | 'missed';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function DrillView({ progress, onNavigate, onAnswer, onRecordDrill }: DrillViewProps) {
  const [scope, setScope] = useState<ScopeMode>('all');
  const [stageId, setStageId] = useState(STAGES[0].id);
  const [moduleId, setModuleId] = useState(MODULES[0].id);
  const [length, setLength] = useState(10);

  const [session, setSession] = useState<{
    questions: FlatMCQ[];
    scopeLabel: string;
    index: number;
    answers: Record<string, { selectedIndex: number; correct: boolean }>;
    finished: boolean;
  } | null>(null);

  const getPool = (): { pool: FlatMCQ[]; label: string } => {
    if (scope === 'missed') {
      const missedSet = new Set(progress.missedQuestionIds);
      return {
        pool: ALL_MCQS.filter((q) => missedSet.has(q.mcq.id)),
        label: 'Missed Questions Review',
      };
    }
    if (scope === 'stage') {
      const st = STAGES.find((s) => s.id === stageId)!;
      return {
        pool: ALL_MCQS.filter((q) => q.stageId === stageId),
        label: `Stage ${st.number}: ${st.title}`,
      };
    }
    if (scope === 'module') {
      const mod = MODULES.find((m) => m.id === moduleId)!;
      return {
        pool: ALL_MCQS.filter((q) => q.moduleId === moduleId),
        label: mod.title,
      };
    }
    return {
      pool: ALL_MCQS,
      label: 'All Topics Mix',
    };
  };

  const { pool, label } = getPool();

  const startSession = () => {
    if (pool.length === 0) return;
    const picked = shuffle(pool).slice(0, Math.min(length, pool.length));
    setSession({
      questions: picked,
      scopeLabel: label,
      index: 0,
      answers: {},
      finished: false,
    });
  };

  const handleSelect = useCallback(
    (selectedIndex: number) => {
      if (!session || session.finished) return;
      const current = session.questions[session.index];
      if (session.answers[current.mcq.id]) return;
      const correct = selectedIndex === current.mcq.correctIndex;
      onAnswer(current.mcq.id, selectedIndex, correct);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              answers: {
                ...prev.answers,
                [current.mcq.id]: { selectedIndex, correct },
              },
            }
          : prev
      );
    },
    [session, onAnswer]
  );

  const handleNext = useCallback(() => {
    if (!session || session.finished) return;
    if (session.index + 1 >= session.questions.length) {
      const score = Object.values(session.answers).filter((a) => a.correct).length;
      onRecordDrill(session.scopeLabel, score, session.questions.length);
      setSession((prev) => (prev ? { ...prev, finished: true } : prev));
    } else {
      setSession((prev) => (prev ? { ...prev, index: prev.index + 1 } : prev));
    }
  }, [session, onRecordDrill]);

  // Keyboard shortcuts during active drill (1-4 to pick, Enter/ArrowRight to advance)
  useEffect(() => {
    if (!session || session.finished) return;
    const current = session.questions[session.index];
    const hasAnswered = Boolean(session.answers[current.mcq.id]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (!hasAnswered && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < current.mcq.options.length) {
          handleSelect(idx);
        }
      } else if (hasAnswered && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, handleSelect, handleNext]);

  // Active drill view
  if (session && !session.finished) {
    const current = session.questions[session.index];
    const localAns = session.answers[current.mcq.id];
    const pct = Math.round(((session.index + (localAns ? 1 : 0)) / session.questions.length) * 100);

    return (
      <div className="lesson-wrap">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSession(null)}>
            ← End Drill
          </button>
          <span className="meta-chip">{session.scopeLabel}</span>
        </div>

        <div className="drill-progress-bar">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
            {session.index + 1} / {session.questions.length}
          </span>
        </div>

        <MCQCard
          mcq={current.mcq}
          index={session.index}
          showSource={`${current.moduleTitle} · ${current.lessonTitle}`}
          attempt={
            localAns
              ? {
                  selectedIndex: localAns.selectedIndex,
                  correct: localAns.correct,
                  attempts: 1,
                  answeredAt: '',
                }
              : undefined
          }
          onSelect={handleSelect}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 18,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Tip: press <span className="kbd-hint">1</span>–<span className="kbd-hint">4</span> to
            answer, <span className="kbd-hint">Enter</span> for next
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!localAns}
            style={{ opacity: localAns ? 1 : 0.45 }}
            onClick={handleNext}
          >
            {session.index + 1 >= session.questions.length ? 'Finish & See Results' : 'Next Question'}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  // Summary screen
  if (session && session.finished) {
    const total = session.questions.length;
    const score = Object.values(session.answers).filter((a) => a.correct).length;
    const pct = Math.round((score / total) * 100);

    return (
      <div className="lesson-wrap">
        <div className="drill-summary-score">
          <div className="continue-kicker" style={{ marginBottom: 6 }}>
            Drill Complete · {session.scopeLabel}
          </div>
          <div className="drill-score-big">
            {score} / {total}
          </div>
          <p style={{ margin: '6px 0 18px', color: 'var(--text-secondary)' }}>
            {pct >= 80
              ? 'Strong retention! Ready for the next module.'
              : pct >= 50
                ? 'Good progress — skim the explanations below for the tricky ones.'
                : 'Great diagnostic run! Revisit the linked short-form lessons and try again.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={startSession}>
              <RotateCcw size={15} /> Run Again
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setSession(null)}>
              New Drill Settings
            </button>
          </div>
        </div>

        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 12 }}>
          Review Answers
        </h2>
        <div className="mcq-list">
          {session.questions.map((item, idx) => {
            const ans = session.answers[item.mcq.id];
            const ok = ans?.correct;
            return (
              <div className="mcq-card" key={item.mcq.id} style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  {ok ? (
                    <CheckCircle2 size={18} style={{ color: 'var(--correct)', flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <XCircle size={18} style={{ color: 'var(--wrong)', flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 4 }}>
                      {idx + 1}. <InlineText text={item.mcq.question} />
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                      <InlineText text={item.mcq.explanation} />
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '3px 8px', color: 'var(--accent)' }}
                      onClick={() =>
                        onNavigate({
                          type: 'lesson',
                          moduleId: item.moduleId,
                          lessonId: item.lessonId,
                        })
                      }
                    >
                      <BookOpen size={13} /> Open lesson: {item.lessonTitle}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Setup screen
  return (
    <div className="lesson-wrap">
      <div className="lesson-meta-row">
        <span className="meta-chip accent">
          <Zap size={12} /> Active Recall Practice
        </span>
        <span className="meta-chip">{ALL_MCQS.length} total questions</span>
      </div>
      <h1 className="lesson-title">Quick MCQ Drill</h1>
      <p style={{ color: 'var(--text-secondary)', marginTop: -8, marginBottom: 24 }}>
        Test your Python & backend knowledge in a fast, shuffled quiz session. No code sandbox —
        just sharp concepts and instant explanations.
      </p>

      <div className="drill-setup-card">
        <div className="drill-field">
          <label>Choose Scope</label>
          <div className="pill-group">
            {(
              [
                ['all', 'All Topics'],
                ['stage', 'By Stage'],
                ['module', 'By Module'],
                ['missed', `Missed (${progress.missedQuestionIds.length})`],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                className={`choice-pill ${scope === val ? 'active' : ''}`}
                onClick={() => setScope(val)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {scope === 'stage' ? (
          <div className="drill-field">
            <label htmlFor="stage-select">Stage</label>
            <select
              id="stage-select"
              className="drill-select"
              value={stageId}
              onChange={(e) => setStageId(e.target.value as typeof stageId)}
            >
              {STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  Stage {st.number}: {st.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {scope === 'module' ? (
          <div className="drill-field">
            <label htmlFor="mod-select">Module</label>
            <select
              id="mod-select"
              className="drill-select"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
            >
              {MODULES.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {String(mod.number).padStart(2, '0')} · {mod.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="drill-field">
          <label>Number of Questions</label>
          <div className="pill-group">
            {[5, 10, 15].map((n) => (
              <button
                key={n}
                type="button"
                className={`choice-pill ${length === n ? 'active' : ''}`}
                onClick={() => setLength(n)}
              >
                {n} questions
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {pool.length > 0
              ? `${pool.length} matching question${pool.length === 1 ? '' : 's'} available`
              : 'No missed questions right now — nice work!'}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pool.length === 0}
            style={{ opacity: pool.length > 0 ? 1 : 0.45 }}
            onClick={startSession}
          >
            <Zap size={15} /> Start Drill
          </button>
        </div>
      </div>

      {progress.drillHistory.length > 0 ? (
        <section style={{ marginTop: 32 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 16, marginBottom: 8 }}>
            Recent Drills
          </h2>
          <div className="history-list">
            {progress.drillHistory.slice(0, 6).map((rec) => {
              const pct = Math.round((rec.score / rec.total) * 100);
              return (
                <div className="history-row" key={rec.id}>
                  <div>
                    <strong style={{ fontWeight: 600 }}>{rec.scopeLabel}</strong>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {new Date(rec.date).toLocaleDateString()}
                    </div>
                  </div>
                  <span
                    className={`mcq-status ${pct >= 70 ? 'correct' : 'wrong'}`}
                    style={{ fontSize: 12 }}
                  >
                    {rec.score}/{rec.total} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
