import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { MCQ, QuizAttempt } from '../types';
import { InlineText } from '../utils/highlight';
import { CodeBlock } from './CodeBlock';

interface MCQCardProps {
  mcq: MCQ;
  index: number;
  attempt?: QuizAttempt;
  onSelect: (optionIndex: number) => void;
  onRetry?: () => void;
  showSource?: string;
}

const KEYS = ['A', 'B', 'C', 'D', 'E'];

export function MCQCard({ mcq, index, attempt, onSelect, onRetry, showSource }: MCQCardProps) {
  const answered = attempt !== undefined;

  return (
    <article className="mcq-card">
      <div className="mcq-top">
        <span className="mcq-num">
          Q{index + 1}
          {showSource ? ` · ${showSource}` : ''}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {answered ? (
            <span className={`mcq-status ${attempt.correct ? 'correct' : 'wrong'}`}>
              {attempt.correct ? 'Correct' : 'Try again'}
            </span>
          ) : null}
          {answered && onRetry ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onRetry}
              title="Reset this question"
              style={{ padding: '3px 7px' }}
            >
              <RotateCcw size={13} />
            </button>
          ) : null}
        </div>
      </div>

      <p className="mcq-question">
        <InlineText text={mcq.question} />
      </p>

      {mcq.codeSnippet ? (
        <CodeBlock code={mcq.codeSnippet.code} language={mcq.codeSnippet.language} />
      ) : null}

      <div className="mcq-options">
        {mcq.options.map((opt, optIdx) => {
          const isObject = typeof opt !== 'string';
          const label = isObject ? opt.label : opt;
          const optCode = isObject ? opt.code : undefined;

          let cls = 'mcq-option';
          if (answered) {
            if (optIdx === mcq.correctIndex) {
              cls += ' correct';
            } else if (optIdx === attempt.selectedIndex && !attempt.correct) {
              cls += ' wrong';
            } else {
              cls += ' dim';
            }
          }

          return (
            <button
              key={optIdx}
              type="button"
              className={cls}
              disabled={answered}
              onClick={() => onSelect(optIdx)}
            >
              <span className="opt-key">{KEYS[optIdx] ?? optIdx + 1}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <InlineText text={label} />
                {optCode ? <code className="opt-code">{optCode}</code> : null}
              </span>
              {answered && optIdx === mcq.correctIndex ? (
                <CheckCircle2 size={18} style={{ color: 'var(--correct)', flexShrink: 0, marginTop: 2 }} />
              ) : null}
              {answered && optIdx === attempt.selectedIndex && !attempt.correct ? (
                <XCircle size={18} style={{ color: 'var(--wrong)', flexShrink: 0, marginTop: 2 }} />
              ) : null}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className={`mcq-explanation ${attempt.correct ? 'correct' : 'wrong'}`}>
          <strong>{attempt.correct ? 'Spot on!' : `Correct answer: ${KEYS[mcq.correctIndex]}`}</strong>
          <InlineText text={mcq.explanation} />
        </div>
      ) : null}
    </article>
  );
}
