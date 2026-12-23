import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Home,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { ALL_LESSONS, MODULES, STAGES } from '../data/curriculum';
import type { AppView, UserProgress } from '../types';

interface SidebarProps {
  view: AppView;
  progress: UserProgress;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
}

export function Sidebar({ view, progress, isOpen, onClose, onNavigate }: SidebarProps) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const mod of MODULES) {
      initial[mod.id] = mod.number <= 3;
    }
    return initial;
  });

  const activeModuleId = view.type === 'lesson' ? view.moduleId : null;
  const completedSet = useMemo(() => new Set(progress.completedLessons), [progress.completedLessons]);

  const trimmed = query.trim().toLowerCase();

  const filteredModules = useMemo(() => {
    if (!trimmed) return MODULES;
    return MODULES.map((mod) => {
      const modMatches =
        mod.title.toLowerCase().includes(trimmed) ||
        mod.shortDescription.toLowerCase().includes(trimmed);
      if (modMatches) return mod;
      const lessons = mod.lessons.filter(
        (l) =>
          l.title.toLowerCase().includes(trimmed) ||
          l.summary.toLowerCase().includes(trimmed)
      );
      if (lessons.length === 0) return null;
      return { ...mod, lessons };
    }).filter((m): m is NonNullable<typeof m> => m !== null);
  }, [trimmed]);

  const overallPct = ALL_LESSONS.length
    ? Math.round((progress.completedLessons.length / ALL_LESSONS.length) * 100)
    : 0;

  const toggleModule = (modId: string) => {
    setExpanded((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const handleNav = (next: AppView) => {
    if (next.type === 'lesson') {
      setExpanded((prev) => ({ ...prev, [next.moduleId]: true }));
    }
    onNavigate(next);
    onClose();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Course curriculum">
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-btn"
            onClick={() => handleNav({ type: 'home' })}
          >
            <span className="brand-mark">Py</span>
            <span>
              <span className="brand-title">PyPath</span>
              <span className="brand-sub">Python → Backend Dev</span>
            </span>
          </button>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        <div className="sidebar-search">
          <div className="search-wrap">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search concepts (jwt, joins, git)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query ? (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            ) : null}
          </div>
        </div>

        <div className="sidebar-nav-quick">
          <button
            type="button"
            className={`quick-link ${view.type === 'home' ? 'active' : ''}`}
            onClick={() => handleNav({ type: 'home' })}
          >
            <Home size={15} />
            <span>Roadmap</span>
          </button>
          <button
            type="button"
            className={`quick-link ${view.type === 'drill' ? 'active' : ''}`}
            onClick={() => handleNav({ type: 'drill' })}
          >
            <Zap size={15} />
            <span>Quick MCQ Drill</span>
            {progress.missedQuestionIds.length > 0 ? (
              <span className="badge-count">{progress.missedQuestionIds.length} missed</span>
            ) : null}
          </button>
          <button
            type="button"
            className={`quick-link ${view.type === 'cheatsheet' ? 'active' : ''}`}
            onClick={() => handleNav({ type: 'cheatsheet' })}
          >
            <Sparkles size={15} />
            <span>Key Takeaways</span>
          </button>
        </div>

        <nav className="sidebar-scroll">
          {filteredModules.length === 0 ? (
            <div style={{ padding: '20px 12px', fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
              <BookOpen size={20} style={{ opacity: 0.5, marginBottom: 6 }} />
              <div>No concepts match “{query}”.</div>
            </div>
          ) : (
            STAGES.map((stage) => {
              const stageMods = filteredModules.filter((m) => m.stageId === stage.id);
              if (stageMods.length === 0) return null;

              return (
                <div className="stage-group" key={stage.id}>
                  <div className="stage-label">
                    Stage {stage.number} · {stage.title}
                  </div>
                  {stageMods.map((mod) => {
                    const origMod = MODULES.find((m) => m.id === mod.id) ?? mod;
                    const doneCount = origMod.lessons.filter((l) => completedSet.has(l.id)).length;
                    const isAllDone = doneCount === origMod.lessons.length;
                    const isModExpanded =
                      Boolean(trimmed) || expanded[mod.id] || activeModuleId === mod.id;

                    return (
                      <div className="module-item" key={mod.id}>
                        <button
                          type="button"
                          className={`module-btn ${activeModuleId === mod.id ? 'current-mod' : ''}`}
                          onClick={() => toggleModule(mod.id)}
                          aria-expanded={isModExpanded}
                        >
                          {isModExpanded ? (
                            <ChevronDown size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                          ) : (
                            <ChevronRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                          )}
                          <span className="module-num">{String(mod.number).padStart(2, '0')}</span>
                          <span className="module-title-txt">{mod.title}</span>
                          <span className={`module-frac ${isAllDone ? 'done' : ''}`}>
                            {doneCount}/{origMod.lessons.length}
                          </span>
                        </button>

                        {isModExpanded ? (
                          <div className="lesson-list">
                            {mod.lessons.map((lesson) => {
                              const isDone = completedSet.has(lesson.id);
                              const isActive =
                                view.type === 'lesson' && view.lessonId === lesson.id;
                              return (
                                <button
                                  key={lesson.id}
                                  type="button"
                                  className={`lesson-link ${isActive ? 'active' : ''}`}
                                  onClick={() =>
                                    handleNav({
                                      type: 'lesson',
                                      moduleId: mod.id,
                                      lessonId: lesson.id,
                                    })
                                  }
                                >
                                  <span className={`lesson-dot ${isDone ? 'done' : ''}`}>
                                    {isDone ? <Check size={9} strokeWidth={3} /> : null}
                                  </span>
                                  <span>{lesson.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-progress-row">
            <span>Overall progress</span>
            <strong>{overallPct}%</strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${overallPct}%` }} />
          </div>
        </div>
      </aside>
    </>
  );
}
