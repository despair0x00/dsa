import { ArrowRight, BookOpen, CheckCircle2, Flame, Zap } from 'lucide-react';
import { ALL_LESSONS, ALL_MCQS, MODULES, STAGES, getNextUncompletedLesson } from '../data/curriculum';
import type { AppView, UserProgress } from '../types';

interface HomeViewProps {
  progress: UserProgress;
  onNavigate: (view: AppView) => void;
}

export function HomeView({ progress, onNavigate }: HomeViewProps) {
  const completedSet = new Set(progress.completedLessons);
  const completedCount = progress.completedLessons.length;
  const totalLessons = ALL_LESSONS.length;
  const overallPct = Math.round((completedCount / totalLessons) * 100);

  const attemptValues = Object.values(progress.quizAttempts);
  const answeredCount = attemptValues.length;
  const correctCount = attemptValues.filter((a) => a.correct).length;
  const accuracyPct = answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0;

  const nextLesson = getNextUncompletedLesson(progress.completedLessons);
  const allDone = completedCount === totalLessons;

  return (
    <div className="page-wrap">
      <section className="hero">
        <span className="hero-eyebrow">
          <BookOpen size={13} /> Short-form concepts · Zero sandbox · Pure recall
        </span>
        <h1>Learn Python from zero to backend engineer.</h1>
        <p>
          Bite-sized 2–3 minute concepts paired with focused MCQ exercises — covering core Python,
          Git, SQL, FastAPI, PostgreSQL, SQLAlchemy, Pydantic, Alembic, Auth, Testing, and
          Deployment. Read fast, test recall, build real understanding.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              onNavigate({
                type: 'lesson',
                moduleId: nextLesson.moduleId,
                lessonId: nextLesson.lesson.id,
              })
            }
          >
            {completedCount === 0 ? 'Start Learning' : allDone ? 'Revisit First Lesson' : 'Continue Learning'}
            <ArrowRight size={16} />
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate({ type: 'drill' })}
          >
            <Zap size={15} /> Quick MCQ Drill
          </button>
        </div>
      </section>

      <section className="stats-grid" aria-label="Learning progress stats">
        <div className="stat-card">
          <div className="stat-label">Concepts Read</div>
          <div className="stat-value">
            {completedCount}
            <span style={{ fontSize: 15, color: 'var(--text-muted)', fontWeight: 500 }}>
              {' '}/ {totalLessons}
            </span>
          </div>
          <div className="stat-sub">{overallPct}% of roadmap</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">MCQs Answered</div>
          <div className="stat-value">
            {answeredCount}
            <span style={{ fontSize: 15, color: 'var(--text-muted)', fontWeight: 500 }}>
              {' '}/ {ALL_MCQS.length}
            </span>
          </div>
          <div className="stat-sub">
            {progress.missedQuestionIds.length > 0
              ? `${progress.missedQuestionIds.length} to review`
              : 'All clear so far'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Quiz Accuracy</div>
          <div className="stat-value">{answeredCount ? `${accuracyPct}%` : '—'}</div>
          <div className="stat-sub">
            {answeredCount ? `${correctCount} correct` : 'Answer a quiz to track'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Study Streak</div>
          <div className="stat-value" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Flame size={20} style={{ color: 'var(--warm)' }} />
            {progress.streakDays}d
          </div>
          <div className="stat-sub">{progress.streakDays > 0 ? 'Keep it rolling!' : 'Start today'}</div>
        </div>
      </section>

      <section className="continue-card">
        <div style={{ minWidth: 0 }}>
          <div className="continue-kicker">
            {allDone
              ? 'Roadmap Complete'
              : `Up Next · Module ${String(nextLesson.moduleNumber).padStart(2, '0')} · ${nextLesson.moduleTitle}`}
          </div>
          <h2 className="continue-title">{nextLesson.lesson.title}</h2>
          <p className="continue-desc">{nextLesson.lesson.summary}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ flexShrink: 0 }}
          onClick={() =>
            onNavigate({
              type: 'lesson',
              moduleId: nextLesson.moduleId,
              lessonId: nextLesson.lesson.id,
            })
          }
        >
          Open Lesson ({nextLesson.lesson.readTimeMinutes}m)
          <ArrowRight size={15} />
        </button>
      </section>

      {STAGES.map((stage) => {
        const stageModules = MODULES.filter((m) => m.stageId === stage.id);
        return (
          <section className="stage-section" key={stage.id}>
            <div className="stage-header">
              <h2>
                Stage {stage.number}: {stage.title}
              </h2>
              <span>{stage.subtitle}</span>
            </div>
            <div className="module-grid">
              {stageModules.map((mod) => {
                const done = mod.lessons.filter((l) => completedSet.has(l.id)).length;
                const total = mod.lessons.length;
                const pct = Math.round((done / total) * 100);
                const mcqCount = mod.lessons.reduce((sum, l) => sum + l.mcqs.length, 0);
                const targetLesson =
                  mod.lessons.find((l) => !completedSet.has(l.id)) ?? mod.lessons[0];

                return (
                  <button
                    key={mod.id}
                    type="button"
                    className="module-card"
                    onClick={() =>
                      onNavigate({
                        type: 'lesson',
                        moduleId: mod.id,
                        lessonId: targetLesson.id,
                      })
                    }
                  >
                    <div className="module-card-top">
                      <span className={`mod-pill ${done === total ? 'complete' : ''}`}>
                        {done === total ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CheckCircle2 size={12} /> Complete
                          </span>
                        ) : (
                          `Module ${String(mod.number).padStart(2, '0')}`
                        )}
                      </span>
                      <span className="mod-meta">
                        {total} lessons · {mcqCount} MCQs
                      </span>
                    </div>
                    <h3>{mod.title}</h3>
                    <p>{mod.shortDescription}</p>
                    <div className="progress-track" style={{ marginTop: 4 }}>
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>
                        {done}/{total} completed
                      </span>
                      <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                        {done === 0 ? 'Start →' : done === total ? 'Review →' : 'Continue →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
