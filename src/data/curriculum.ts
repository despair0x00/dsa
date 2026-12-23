import type { Lesson, MCQ, Module, StageId } from '../types';
import { STAGES } from './stages';
import { STAGE_1_MODULES } from './stage1Foundations';
import { STAGE_2_MODULES } from './stage2BuildingBlocks';
import { STAGE_3_MODULES } from './stage3BackendCore';
import { STAGE_4_MODULES } from './stage4Production';

export { STAGES };

const UNSHUFFLED_IDS = new Set(['oop-3-q3']);

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically shuffles MCQ option order per question ID so answers are
 * balanced evenly across A/B/C/D while staying stable across reloads (localStorage).
 */
function balanceMcqOptions(mcq: MCQ): MCQ {
  if (UNSHUFFLED_IDS.has(mcq.id) || mcq.options.length < 2) {
    return mcq;
  }
  const indices = mcq.options.map((_, i) => i);
  let seed = hashSeed(mcq.id);
  for (let i = indices.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return {
    ...mcq,
    options: indices.map((i) => mcq.options[i]),
    correctIndex: indices.indexOf(mcq.correctIndex),
  };
}

const RAW_MODULES: Module[] = [
  ...STAGE_1_MODULES,
  ...STAGE_2_MODULES,
  ...STAGE_3_MODULES,
  ...STAGE_4_MODULES,
];

export const MODULES: Module[] = RAW_MODULES.map((mod) => ({
  ...mod,
  lessons: mod.lessons.map((lesson) => ({
    ...lesson,
    mcqs: lesson.mcqs.map(balanceMcqOptions),
  })),
}));

export interface FlatLesson {
  moduleId: string;
  moduleNumber: number;
  moduleTitle: string;
  stageId: StageId;
  stageTitle: string;
  lesson: Lesson;
}

export const ALL_LESSONS: FlatLesson[] = MODULES.flatMap((mod) => {
  const stage = STAGES.find((s) => s.id === mod.stageId)!;
  return mod.lessons.map((lesson) => ({
    moduleId: mod.id,
    moduleNumber: mod.number,
    moduleTitle: mod.title,
    stageId: mod.stageId,
    stageTitle: stage.title,
    lesson,
  }));
});

export interface FlatMCQ {
  mcq: MCQ;
  moduleId: string;
  moduleTitle: string;
  stageId: StageId;
  lessonId: string;
  lessonTitle: string;
}

export const ALL_MCQS: FlatMCQ[] = ALL_LESSONS.flatMap((entry) =>
  entry.lesson.mcqs.map((mcq) => ({
    mcq,
    moduleId: entry.moduleId,
    moduleTitle: entry.moduleTitle,
    stageId: entry.stageId,
    lessonId: entry.lesson.id,
    lessonTitle: entry.lesson.title,
  }))
);

export function getModuleById(moduleId: string): Module | undefined {
  return MODULES.find((m) => m.id === moduleId);
}

export function getLessonEntry(lessonId: string): FlatLesson | undefined {
  return ALL_LESSONS.find((entry) => entry.lesson.id === lessonId);
}

export function getAdjacentLessons(lessonId: string): {
  prev: FlatLesson | null;
  next: FlatLesson | null;
} {
  const idx = ALL_LESSONS.findIndex((e) => e.lesson.id === lessonId);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? ALL_LESSONS[idx - 1] : null,
    next: idx < ALL_LESSONS.length - 1 ? ALL_LESSONS[idx + 1] : null,
  };
}

export function getNextUncompletedLesson(completedLessons: string[]): FlatLesson {
  const set = new Set(completedLessons);
  return ALL_LESSONS.find((entry) => !set.has(entry.lesson.id)) ?? ALL_LESSONS[0];
}
