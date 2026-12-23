import { useCallback, useEffect, useState } from 'react';
import type { DrillRecord, QuizAttempt, UserProgress } from './types';

const STORAGE_KEY = 'pypath-progress-v1';

const DEFAULT_PROGRESS: UserProgress = {
  version: 1,
  updatedAt: null,
  completedLessons: [],
  quizAttempts: {},
  missedQuestionIds: [],
  streakDays: 0,
  lastActiveDate: null,
  drillHistory: [],
  theme: 'light',
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function bumpStreak(prev: UserProgress): Pick<UserProgress, 'streakDays' | 'lastActiveDate'> {
  const today = getTodayIso();
  if (prev.lastActiveDate === today) {
    return {
      streakDays: Math.max(1, prev.streakDays),
      lastActiveDate: today,
    };
  }
  if (prev.lastActiveDate === getYesterdayIso()) {
    return {
      streakDays: prev.streakDays + 1,
      lastActiveDate: today,
    };
  }
  return {
    streakDays: 1,
    lastActiveDate: today,
  };
}

export function normalizeProgress(raw: unknown, fallbackTheme: 'light' | 'dark' = 'light'): UserProgress {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROGRESS, theme: fallbackTheme };
  }
  const p = raw as Partial<UserProgress>;
  const completedLessons = Array.isArray(p.completedLessons)
    ? Array.from(new Set(p.completedLessons.filter((x): x is string => typeof x === 'string'))).sort()
    : [];

  const quizAttempts: Record<string, QuizAttempt> = {};
  if (p.quizAttempts && typeof p.quizAttempts === 'object') {
    for (const [key, val] of Object.entries(p.quizAttempts)) {
      if (
        val &&
        typeof val === 'object' &&
        typeof val.selectedIndex === 'number' &&
        typeof val.correct === 'boolean'
      ) {
        quizAttempts[key] = {
          selectedIndex: val.selectedIndex,
          correct: val.correct,
          attempts: typeof val.attempts === 'number' ? val.attempts : 1,
          answeredAt: typeof val.answeredAt === 'string' ? val.answeredAt : '',
        };
      }
    }
  }

  const missedQuestionIds = Array.isArray(p.missedQuestionIds)
    ? Array.from(new Set(p.missedQuestionIds.filter((x): x is string => typeof x === 'string'))).sort()
    : Object.entries(quizAttempts)
        .filter(([, a]) => !a.correct)
        .map(([id]) => id)
        .sort();

  const drillHistory: DrillRecord[] = Array.isArray(p.drillHistory)
    ? p.drillHistory
        .filter(
          (r): r is DrillRecord =>
            Boolean(r) &&
            typeof r === 'object' &&
            typeof r.id === 'string' &&
            typeof r.date === 'string' &&
            typeof r.scopeLabel === 'string' &&
            typeof r.score === 'number' &&
            typeof r.total === 'number'
        )
        .slice(0, 20)
    : [];

  return {
    version: 1,
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : null,
    completedLessons,
    quizAttempts,
    missedQuestionIds,
    streakDays: typeof p.streakDays === 'number' ? p.streakDays : 0,
    lastActiveDate: typeof p.lastActiveDate === 'string' ? p.lastActiveDate : null,
    drillHistory,
    theme: p.theme === 'dark' ? 'dark' : p.theme === 'light' ? 'light' : fallbackTheme,
  };
}

/**
 * Deterministic JSON output so Git diffs on public/progress.json stay clean and minimal.
 */
export function serializeProgress(progress: UserProgress): string {
  const sortedAttempts: Record<string, QuizAttempt> = {};
  for (const key of Object.keys(progress.quizAttempts).sort()) {
    sortedAttempts[key] = progress.quizAttempts[key];
  }
  const canonical: UserProgress = {
    version: 1,
    updatedAt: progress.updatedAt,
    completedLessons: [...new Set(progress.completedLessons)].sort(),
    quizAttempts: sortedAttempts,
    missedQuestionIds: [...new Set(progress.missedQuestionIds)].sort(),
    streakDays: progress.streakDays,
    lastActiveDate: progress.lastActiveDate,
    drillHistory: progress.drillHistory.slice(0, 20),
    theme: progress.theme,
  };
  return JSON.stringify(canonical, null, 2) + '\n';
}

/**
 * Non-destructive merge combining progress across two devices.
 */
export function mergeProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const completedLessons = Array.from(
    new Set([...local.completedLessons, ...remote.completedLessons])
  ).sort();

  const quizAttempts: Record<string, QuizAttempt> = { ...local.quizAttempts };
  for (const [id, remoteAttempt] of Object.entries(remote.quizAttempts)) {
    const localAttempt = quizAttempts[id];
    if (!localAttempt) {
      quizAttempts[id] = remoteAttempt;
      continue;
    }
    const localTime = localAttempt.answeredAt ? Date.parse(localAttempt.answeredAt) : 0;
    const remoteTime = remoteAttempt.answeredAt ? Date.parse(remoteAttempt.answeredAt) : 0;
    quizAttempts[id] =
      remoteTime >= localTime
        ? { ...remoteAttempt, attempts: Math.max(localAttempt.attempts, remoteAttempt.attempts) }
        : { ...localAttempt, attempts: Math.max(localAttempt.attempts, remoteAttempt.attempts) };
  }

  const missedSet = new Set<string>([...local.missedQuestionIds, ...remote.missedQuestionIds]);
  for (const [id, attempt] of Object.entries(quizAttempts)) {
    if (attempt.correct) {
      missedSet.delete(id);
    } else {
      missedSet.add(id);
    }
  }

  const drillMap = new Map<string, DrillRecord>();
  for (const rec of [...local.drillHistory, ...remote.drillHistory]) {
    drillMap.set(rec.id, rec);
  }
  const drillHistory = Array.from(drillMap.values())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 20);

  let lastActiveDate = local.lastActiveDate;
  let streakDays = local.streakDays;
  if (remote.lastActiveDate && (!lastActiveDate || remote.lastActiveDate > lastActiveDate)) {
    lastActiveDate = remote.lastActiveDate;
    streakDays = remote.streakDays;
  } else if (remote.lastActiveDate && remote.lastActiveDate === lastActiveDate) {
    streakDays = Math.max(local.streakDays, remote.streakDays);
  }

  const localTs = local.updatedAt ? Date.parse(local.updatedAt) : 0;
  const remoteTs = remote.updatedAt ? Date.parse(remote.updatedAt) : 0;
  const updatedAt =
    remoteTs > localTs ? remote.updatedAt : local.updatedAt ?? remote.updatedAt;
  const theme = remoteTs > localTs ? remote.theme : local.theme;

  return {
    version: 1,
    updatedAt,
    completedLessons,
    quizAttempts,
    missedQuestionIds: Array.from(missedSet).sort(),
    streakDays,
    lastActiveDate,
    drillHistory,
    theme,
  };
}

function loadLocalProgress(): UserProgress {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const fallbackTheme: 'light' | 'dark' = prefersDark ? 'dark' : 'light';

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PROGRESS, theme: fallbackTheme };
    }
    return normalizeProgress(JSON.parse(raw), fallbackTheme);
  } catch {
    return { ...DEFAULT_PROGRESS, theme: fallbackTheme };
  }
}

export type SyncStatus = 'idle' | 'checking' | 'synced' | 'unsaved' | 'saving' | 'error';

export function useProgress() {
  const [progress, setProgress] = useState<UserProgress>(loadLocalProgress);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string>('Connect a GitHub repo token to sync.');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', progress.theme);
  }, [progress.theme]);

  const markDirty = useCallback(() => {
    setSyncStatus('unsaved');
    setSyncMessage('Unsaved changes — push to GitHub to sync.');
  }, []);

  const toggleTheme = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const toggleLessonComplete = useCallback(
    (lessonId: string) => {
      setProgress((prev) => {
        const exists = prev.completedLessons.includes(lessonId);
        const completedLessons = exists
          ? prev.completedLessons.filter((id) => id !== lessonId)
          : [...prev.completedLessons, lessonId].sort();
        const streakUpdate = exists ? {} : bumpStreak(prev);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          completedLessons,
          ...streakUpdate,
        };
      });
      markDirty();
    },
    [markDirty]
  );

  const markLessonComplete = useCallback(
    (lessonId: string) => {
      setProgress((prev) => {
        if (prev.completedLessons.includes(lessonId)) return prev;
        markDirty();
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          completedLessons: [...prev.completedLessons, lessonId].sort(),
          ...bumpStreak(prev),
        };
      });
    },
    [markDirty]
  );

  const recordAnswer = useCallback(
    (questionId: string, selectedIndex: number, correct: boolean) => {
      setProgress((prev) => {
        const existing = prev.quizAttempts[questionId];
        const nextAttempts = (existing?.attempts ?? 0) + 1;
        const missedSet = new Set(prev.missedQuestionIds);
        if (correct) {
          missedSet.delete(questionId);
        } else {
          missedSet.add(questionId);
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          quizAttempts: {
            ...prev.quizAttempts,
            [questionId]: {
              selectedIndex,
              correct,
              attempts: nextAttempts,
              answeredAt: new Date().toISOString(),
            },
          },
          missedQuestionIds: Array.from(missedSet).sort(),
          ...bumpStreak(prev),
        };
      });
      markDirty();
    },
    [markDirty]
  );

  const resetLessonQuiz = useCallback(
    (questionIds: string[]) => {
      setProgress((prev) => {
        const nextAttempts = { ...prev.quizAttempts };
        for (const id of questionIds) {
          delete nextAttempts[id];
        }
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          quizAttempts: nextAttempts,
        };
      });
      markDirty();
    },
    [markDirty]
  );

  const recordDrill = useCallback(
    (scopeLabel: string, score: number, total: number) => {
      setProgress((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        drillHistory: [
          {
            id: `${Date.now()}`,
            date: new Date().toISOString(),
            scopeLabel,
            score,
            total,
          },
          ...prev.drillHistory,
        ].slice(0, 20),
        ...bumpStreak(prev),
      }));
      markDirty();
    },
    [markDirty]
  );

  const resetAllProgress = useCallback(() => {
    setProgress((prev) => ({
      ...DEFAULT_PROGRESS,
      updatedAt: new Date().toISOString(),
      theme: prev.theme,
    }));
    markDirty();
  }, [markDirty]);

  const applySyncedProgress = useCallback((next: UserProgress, message: string) => {
    setProgress(next);
    setSyncStatus('synced');
    setSyncMessage(message);
  }, []);

  const setExternalSyncState = useCallback((status: SyncStatus, message: string) => {
    setSyncStatus(status);
    setSyncMessage(message);
  }, []);

  const activeStreak =
    progress.lastActiveDate === getTodayIso() || progress.lastActiveDate === getYesterdayIso()
      ? progress.streakDays
      : 0;

  return {
    progress: { ...progress, streakDays: activeStreak },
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
  };
}
