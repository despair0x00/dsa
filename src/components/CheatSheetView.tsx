import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { MODULES, STAGES } from '../data/curriculum';
import type { AppView, StageId } from '../types';
import { InlineText } from '../utils/highlight';

interface CheatSheetViewProps {
  onNavigate: (view: AppView) => void;
}

export function CheatSheetView({ onNavigate }: CheatSheetViewProps) {
  const [stageFilter, setStageFilter] = useState<'all' | StageId>('all');

  const visibleModules =
    stageFilter === 'all' ? MODULES : MODULES.filter((m) => m.stageId === stageFilter);

  return (
    <div className="page-wrap">
      <div className="lesson-meta-row">
        <span className="meta-chip accent">
          <Sparkles size={12} /> Quick Revision Sheet
        </span>
      </div>
      <h1 className="lesson-title">Key Takeaways Reference</h1>
      <p style={{ color: 'var(--text-secondary)', marginTop: -8, maxWidth: '62ch' }}>
        Every high-signal rule from all 14 modules distilled into scannable revision cards. Perfect
        before a coding interview or while building a backend project.
      </p>

      <div className="cheat-filters">
        <button
          type="button"
          className={`choice-pill ${stageFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStageFilter('all')}
        >
          All Stages
        </button>
        {STAGES.map((st) => (
          <button
            key={st.id}
            type="button"
            className={`choice-pill ${stageFilter === st.id ? 'active' : ''}`}
            onClick={() => setStageFilter(st.id)}
          >
            Stage {st.number}: {st.title}
          </button>
        ))}
      </div>

      <div className="cheat-grid">
        {visibleModules.map((mod) => (
          <div className="cheat-card" key={mod.id}>
            <div className="cheat-card-head">
              <h3>
                <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 12, marginRight: 6 }}>
                  {String(mod.number).padStart(2, '0')}
                </span>
                {mod.title}
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '3px 7px', color: 'var(--accent)', fontSize: 12 }}
                onClick={() =>
                  onNavigate({
                    type: 'lesson',
                    moduleId: mod.id,
                    lessonId: mod.lessons[0].id,
                  })
                }
              >
                Open <ArrowRight size={12} />
              </button>
            </div>
            <ul>
              {mod.lessons.flatMap((lesson) =>
                lesson.takeaways.slice(0, 2).map((item, i) => (
                  <li key={`${lesson.id}-${i}`}>
                    <InlineText text={item} />
                  </li>
                ))
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
