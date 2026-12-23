import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Server,
  Sparkles,
  Target,
} from 'lucide-react';
import { getAdjacentLessons, getLessonEntry } from '../data/curriculum';
import type { AppView, LessonBlock, UserProgress } from '../types';
import { InlineText } from '../utils/highlight';
import { CodeBlock } from './CodeBlock';
import { MCQCard } from './MCQCard';

interface LessonViewProps {
  lessonId: string;
  progress: UserProgress;
  onNavigate: (view: AppView) => void;
  onToggleComplete: (lessonId: string) => void;
  onMarkComplete: (lessonId: string) => void;
  onAnswer: (questionId: string, selectedIndex: number, correct: boolean) => void;
  onResetQuiz: (questionIds: string[]) => void;
}

function renderBlock(block: LessonBlock, idx: number) {
  switch (block.type) {
    case 'heading':
      return (
        <h2 key={idx}>
          <InlineText text={block.text} />
        </h2>
      );
    case 'text':
      return (
        <p key={idx}>
          <InlineText text={block.text} />
        </p>
      );
    case 'bullets':
      return (
        <ul key={idx}>
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineText text={item} />
            </li>
          ))}
        </ul>
      );
    case 'code':
      return (
        <CodeBlock
          key={idx}
          code={block.code}
          language={block.language}
          filename={block.filename}
          caption={block.caption}
        />
      );
    case 'table':
      return (
        <div className="table-wrap" key={idx}>
          <table className="lesson-table">
            <thead>
              <tr>
                {block.headers.map((h, i) => (
                  <th key={i}>
                    <InlineText text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>
                      <InlineText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'callout': {
      const Icon =
        block.variant === 'warning'
          ? AlertTriangle
          : block.variant === 'backend'
            ? Server
            : Lightbulb;
      return (
        <div className={`callout callout-${block.variant}`} key={idx}>
          <Icon size={18} className="callout-icon" />
          <div>
            <div className="callout-title">
              <InlineText text={block.title} />
            </div>
            <p>
              <InlineText text={block.text} />
            </p>
          </div>
        </div>
      );
    }
  }
}

export function LessonView({
  lessonId,
  progress,
  onNavigate,
  onToggleComplete,
  onMarkComplete,
  onAnswer,
  onResetQuiz,
}: LessonViewProps) {
  const entry = getLessonEntry(lessonId);
  if (!entry) {
    return (
      <div className="lesson-wrap">
        <div className="empty-state">
          <p>Lesson not found.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate({ type: 'home' })}
          >
            Back to Roadmap
          </button>
        </div>
      </div>
    );
  }

  const { lesson } = entry;
  const { prev, next } = getAdjacentLessons(lesson.id);
  const isCompleted = progress.completedLessons.includes(lesson.id);

  const mcqIds = lesson.mcqs.map((m) => m.id);
  const answeredInLesson = lesson.mcqs.filter((m) => progress.quizAttempts[m.id]);
  const correctInLesson = lesson.mcqs.filter((m) => progress.quizAttempts[m.id]?.correct);
  const allAnswered = answeredInLesson.length === lesson.mcqs.length;

  const handleAnswer = (mcqId: string, selectedIdx: number, isCorrect: boolean) => {
    onAnswer(mcqId, selectedIdx, isCorrect);
    // Automatically mark complete if user finishes all MCQs in this lesson
    const willHaveAll = lesson.mcqs.every(
      (m) => m.id === mcqId || progress.quizAttempts[m.id] !== undefined
    );
    if (willHaveAll) {
      onMarkComplete(lesson.id);
    }
  };

  return (
    <article className="lesson-wrap">
      <div className="lesson-meta-row">
        <span className="meta-chip accent">
          Module {String(entry.moduleNumber).padStart(2, '0')} · {entry.moduleTitle}
        </span>
        <span className="meta-chip">
          <Clock size={12} /> {lesson.readTimeMinutes} min read
        </span>
        <span className="meta-chip">
          <Target size={12} /> {lesson.mcqs.length} MCQs
        </span>
        {isCompleted ? (
          <span
            className="meta-chip"
            style={{ background: 'var(--correct-soft)', color: 'var(--correct)' }}
          >
            <Check size={12} strokeWidth={3} /> Completed
          </span>
        ) : null}
      </div>

      <h1 className="lesson-title">{lesson.title}</h1>

      <div className="tldr-box">
        <div className="tldr-label">TL;DR — Why it matters</div>
        <p>
          <InlineText text={lesson.summary} />
        </p>
      </div>

      <div className="lesson-body">{lesson.blocks.map((block, idx) => renderBlock(block, idx))}</div>

      <div className="takeaways-card">
        <h3>
          <Sparkles size={15} style={{ color: 'var(--accent)' }} />
          Key Takeaways
        </h3>
        <ul className="takeaways-list">
          {lesson.takeaways.map((t, i) => (
            <li key={i}>
              <InlineText text={t} />
            </li>
          ))}
        </ul>
      </div>

      <section className="quiz-section" id="quick-check">
        <div className="quiz-header">
          <h2>
            <Target size={19} style={{ color: 'var(--accent)' }} />
            Quick Check MCQs
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="quiz-score-pill">
              {correctInLesson.length}/{lesson.mcqs.length} correct
              {answeredInLesson.length < lesson.mcqs.length
                ? ` · ${answeredInLesson.length} answered`
                : ''}
            </span>
            {answeredInLesson.length > 0 ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onResetQuiz(mcqIds)}
              >
                <RotateCcw size={13} /> Reset Quiz
              </button>
            ) : null}
          </div>
        </div>

        <div className="mcq-list">
          {lesson.mcqs.map((mcq, idx) => (
            <MCQCard
              key={mcq.id}
              mcq={mcq}
              index={idx}
              attempt={progress.quizAttempts[mcq.id]}
              onSelect={(optIdx) => handleAnswer(mcq.id, optIdx, optIdx === mcq.correctIndex)}
              onRetry={() => onResetQuiz([mcq.id])}
            />
          ))}
        </div>
      </section>

      <footer className="lesson-footer">
        <div className="complete-bar">
          <p>
            {allAnswered
              ? `You finished all ${lesson.mcqs.length} MCQs (${correctInLesson.length}/${lesson.mcqs.length} correct).`
              : isCompleted
                ? 'This concept is marked complete.'
                : 'Done reading? Mark this concept complete or finish the MCQs above.'}
          </p>
          <button
            type="button"
            className={`btn ${isCompleted ? 'btn-done' : 'btn-primary'}`}
            onClick={() => onToggleComplete(lesson.id)}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 size={16} /> Completed
              </>
            ) : (
              <>
                <Check size={16} /> Mark Complete
              </>
            )}
          </button>
        </div>

        <div className="prev-next-row">
          {prev ? (
            <button
              type="button"
              className="nav-card"
              onClick={() =>
                onNavigate({
                  type: 'lesson',
                  moduleId: prev.moduleId,
                  lessonId: prev.lesson.id,
                })
              }
            >
              <span>
                <ArrowLeft size={12} /> Previous
              </span>
              <strong>{prev.lesson.title}</strong>
            </button>
          ) : (
            <div />
          )}

          {next ? (
            <button
              type="button"
              className="nav-card next"
              onClick={() =>
                onNavigate({
                  type: 'lesson',
                  moduleId: next.moduleId,
                  lessonId: next.lesson.id,
                })
              }
            >
              <span>
                Next <ArrowRight size={12} />
              </span>
              <strong>{next.lesson.title}</strong>
            </button>
          ) : (
            <button
              type="button"
              className="nav-card next"
              onClick={() => onNavigate({ type: 'drill' })}
            >
              <span>
                Finish <ArrowRight size={12} />
              </span>
              <strong>Try a Full MCQ Drill</strong>
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
