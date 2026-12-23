import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Cloud, Flame, Menu, Moon, RotateCcw, Sun } from 'lucide-react';
import { CheatSheetView } from './components/CheatSheetView';
import { DrillView } from './components/DrillView';
import { HomeView } from './components/HomeView';
import { LessonView } from './components/LessonView';
import { Sidebar } from './components/Sidebar';
import { SyncModal } from './components/SyncModal';
import { getLessonEntry } from './data/curriculum';
import type { AppView } from './types';
import { mergeProgress, useProgress } from './useProgress';
import {
  clearGitHubConfig,
  isGitHubReady,
  loadGitHubConfig,
  pullProgressFromGitHub,
  pushProgressToGitHub,
  saveGitHubConfig,
  type DiscoveredRepo,
  type GitHubSyncConfig,
} from './utils/githubSync';

function parseHashView(): AppView {
  if (typeof window === 'undefined') return { type: 'home' };
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash === 'drill') return { type: 'drill' };
  if (hash === 'cheatsheet') return { type: 'cheatsheet' };
  if (hash.startsWith('lesson/')) {
    const lessonId = hash.slice('lesson/'.length);
    const entry = getLessonEntry(lessonId);
    if (entry) {
      return { type: 'lesson', moduleId: entry.moduleId, lessonId: entry.lesson.id };
    }
  }
  return { type: 'home' };
}

function viewToHash(view: AppView): string {
  switch (view.type) {
    case 'home':
      return '#/';
    case 'drill':
      return '#/drill';
    case 'cheatsheet':
      return '#/cheatsheet';
    case 'lesson':
      return `#/lesson/${view.lessonId}`;
  }
}

export function App() {
  const {
    progress,
    syncStatus,
    syncMessage,
    toggleTheme,
    toggleLessonComplete,
    markLessonComplete,
    recordAnswer,
    resetLessonQuiz,
    recordDrill,
    resetAllProgress,
    applySyncedProgress,
    setExternalSyncState,
  } = useProgress();

  const [view, setView] = useState<AppView>(parseHashView);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [ghConfig, setGhConfig] = useState<GitHubSyncConfig>(loadGitHubConfig);
  const [ghBusy, setGhBusy] = useState(false);
  const [lastCommitUrl, setLastCommitUrl] = useState<string | null>(null);
  const didAutoPullGh = useRef(false);
  const progressRef = useRef(progress);
  const ghConfigRef = useRef(ghConfig);
  const lastPushedUpdatedAt = useRef<string | null>(ghConfig.lastSyncedAt);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    ghConfigRef.current = ghConfig;
  }, [ghConfig]);

  const updateGhConfig = useCallback((next: GitHubSyncConfig) => {
    setGhConfig(next);
    saveGitHubConfig(next);
  }, []);

  const disconnectGh = useCallback(() => {
    const cleared = clearGitHubConfig();
    setGhConfig(cleared);
    setLastCommitUrl(null);
    setExternalSyncState('idle', 'Disconnected — paste a GitHub repo token to sync.');
  }, [setExternalSyncState]);

  const handleConnectAndPull = useCallback(
    async (
      token: string,
      target: DiscoveredRepo
    ): Promise<{ ok: boolean; message: string }> => {
      const nextCfg: GitHubSyncConfig = {
        ...ghConfigRef.current,
        token,
        target,
      };
      setGhBusy(true);
      setExternalSyncState('checking', `Connecting to ${target.fullName}…`);
      try {
        const res = await pullProgressFromGitHub(nextCfg, progressRef.current.theme);
        if (res.progress) {
          const merged = mergeProgress(progressRef.current, res.progress);
          lastPushedUpdatedAt.current = merged.updatedAt;
          applySyncedProgress(merged, res.message);
        } else {
          setExternalSyncState('unsaved', res.message);
        }
        updateGhConfig({ ...nextCfg, lastSyncedAt: res.syncedAt });
        return { ok: true, message: res.message };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not connect to repository.';
        setExternalSyncState('error', msg);
        return { ok: false, message: msg };
      } finally {
        setGhBusy(false);
      }
    },
    [applySyncedProgress, setExternalSyncState, updateGhConfig]
  );

  const handleGhPull = useCallback(
    async (mode: 'merge' | 'replace' = 'merge'): Promise<{ ok: boolean; message: string }> => {
      const cfg = ghConfigRef.current;
      if (!isGitHubReady(cfg)) {
        return { ok: false, message: 'Connect your GitHub repo token first.' };
      }
      setGhBusy(true);
      setExternalSyncState('checking', 'Pulling latest progress from GitHub…');
      try {
        const res = await pullProgressFromGitHub(cfg, progressRef.current.theme);
        if (res.progress) {
          const next =
            mode === 'replace' ? res.progress : mergeProgress(progressRef.current, res.progress);
          lastPushedUpdatedAt.current = next.updatedAt;
          applySyncedProgress(next, res.message);
        } else {
          setExternalSyncState('unsaved', res.message);
        }
        updateGhConfig({ ...cfg, lastSyncedAt: res.syncedAt });
        return { ok: true, message: res.message };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'GitHub pull failed.';
        setExternalSyncState('error', msg);
        return { ok: false, message: msg };
      } finally {
        setGhBusy(false);
      }
    },
    [applySyncedProgress, setExternalSyncState, updateGhConfig]
  );

  const handleGhPush = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    const cfg = ghConfigRef.current;
    if (!isGitHubReady(cfg)) {
      return { ok: false, message: 'Connect your GitHub repo token first.' };
    }
    setGhBusy(true);
    setExternalSyncState('saving', 'Pushing progress to GitHub…');
    try {
      const res = await pushProgressToGitHub(cfg, progressRef.current);
      lastPushedUpdatedAt.current = res.progress.updatedAt;
      applySyncedProgress(res.progress, res.message);
      if (res.commitUrl) setLastCommitUrl(res.commitUrl);
      updateGhConfig({ ...cfg, lastSyncedAt: res.syncedAt });
      return { ok: true, message: res.message };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GitHub push failed.';
      setExternalSyncState('error', msg);
      return { ok: false, message: msg };
    } finally {
      setGhBusy(false);
    }
  }, [applySyncedProgress, setExternalSyncState, updateGhConfig]);

  // Auto-pull directly from GitHub API on load when connected
  useEffect(() => {
    if (didAutoPullGh.current) return;
    didAutoPullGh.current = true;
    if (isGitHubReady(ghConfigRef.current) && ghConfigRef.current.autoSyncOnLoad) {
      void handleGhPull('merge');
    }
  }, [handleGhPull]);

  // Optional debounced auto-push after completing lessons or answering MCQs
  useEffect(() => {
    if (!ghConfig.autoPush || !isGitHubReady(ghConfig)) return;
    if (syncStatus !== 'unsaved') return;
    if (!progress.updatedAt || progress.updatedAt === lastPushedUpdatedAt.current) return;
    const timer = window.setTimeout(() => {
      void handleGhPush();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [progress.updatedAt, syncStatus, ghConfig, handleGhPush]);

  const navigate = (next: AppView) => {
    setView(next);
    const targetHash = viewToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashChange = () => {
      setView(parseHashView());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const currentLesson = view.type === 'lesson' ? getLessonEntry(view.lessonId) : undefined;

  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        progress={progress}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={navigate}
      />

      <div className="main-col">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open curriculum menu"
            >
              <Menu size={18} />
            </button>
            <div className="breadcrumb">
              {view.type === 'home' ? (
                <strong>Backend Roadmap</strong>
              ) : view.type === 'drill' ? (
                <>
                  Practice / <strong>Quick MCQ Drill</strong>
                </>
              ) : view.type === 'cheatsheet' ? (
                <>
                  Reference / <strong>Key Takeaways</strong>
                </>
              ) : currentLesson ? (
                <>
                  {currentLesson.moduleTitle} / <strong>{currentLesson.lesson.title}</strong>
                </>
              ) : (
                <strong>PyPath</strong>
              )}
            </div>
          </div>

          <div className="topbar-right">
            <span className="no-sandbox-badge" title="Pure reading + MCQ recall — no code execution sandbox">
              <BookOpenCheck size={12} /> Read & MCQ Mode
            </span>
            {progress.streakDays > 0 ? (
              <span className="streak-pill" title="Active study streak">
                <Flame size={13} /> {progress.streakDays}d
              </span>
            ) : null}
            <button
              type="button"
              className="sync-trigger-btn"
              onClick={() => setSyncOpen(true)}
              aria-label="Sync progress file"
              title={syncMessage}
            >
              <Cloud size={15} />
              <span className="sync-trigger-lbl">Sync</span>
              {syncStatus === 'unsaved' ? <span className="unsaved-dot" /> : null}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${progress.theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${progress.theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {progress.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setConfirmResetOpen(true)}
              aria-label="Reset progress"
              title="Reset saved progress"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </header>

        <main style={{ flex: 1 }}>
          {view.type === 'home' ? <HomeView progress={progress} onNavigate={navigate} /> : null}

          {view.type === 'lesson' ? (
            <LessonView
              lessonId={view.lessonId}
              progress={progress}
              onNavigate={navigate}
              onToggleComplete={toggleLessonComplete}
              onMarkComplete={markLessonComplete}
              onAnswer={recordAnswer}
              onResetQuiz={resetLessonQuiz}
            />
          ) : null}

          {view.type === 'drill' ? (
            <DrillView
              progress={progress}
              onNavigate={navigate}
              onAnswer={recordAnswer}
              onRecordDrill={recordDrill}
            />
          ) : null}

          {view.type === 'cheatsheet' ? <CheatSheetView onNavigate={navigate} /> : null}
        </main>
      </div>

      {syncOpen ? (
        <SyncModal
          progress={progress}
          syncStatus={syncStatus}
          syncMessage={syncMessage}
          ghConfig={ghConfig}
          ghBusy={ghBusy}
          lastCommitUrl={lastCommitUrl}
          onClose={() => setSyncOpen(false)}
          onUpdateGhConfig={updateGhConfig}
          onDisconnectGh={disconnectGh}
          onConnectAndPull={handleConnectAndPull}
          onGhPull={handleGhPull}
          onGhPush={handleGhPush}
        />
      ) : null}

      {confirmResetOpen ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 id="reset-dialog-title">Reset all learning progress?</h3>
            <p>
              This clears completed concepts, MCQ attempts, missed questions, drill history, and
              your streak saved in this browser. Your theme preference stays the same.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  resetAllProgress();
                  setConfirmResetOpen(false);
                }}
              >
                Reset Progress
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;
