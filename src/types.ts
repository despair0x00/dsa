export type StageId = 'foundations' | 'building-blocks' | 'backend-core' | 'production';

export type CodeLanguage =
  | 'python'
  | 'sql'
  | 'bash'
  | 'http'
  | 'json'
  | 'yaml'
  | 'ini'
  | 'markdown'
  | 'text'
  | 'gitignore';

export interface Stage {
  id: StageId;
  number: number;
  title: string;
  subtitle: string;
}

export interface MCQOption {
  label: string;
  code?: string;
}

export interface MCQ {
  id: string;
  question: string;
  codeSnippet?: {
    language: CodeLanguage;
    code: string;
  };
  options: (string | MCQOption)[];
  correctIndex: number;
  explanation: string;
}

export type LessonBlock =
  | {
      type: 'heading';
      text: string;
    }
  | {
      type: 'text';
      text: string;
    }
  | {
      type: 'bullets';
      items: string[];
    }
  | {
      type: 'code';
      language: CodeLanguage;
      filename?: string;
      code: string;
      caption?: string;
    }
  | {
      type: 'table';
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'callout';
      variant: 'tip' | 'warning' | 'backend';
      title: string;
      text: string;
    };

export interface Lesson {
  id: string;
  title: string;
  readTimeMinutes: number;
  summary: string;
  blocks: LessonBlock[];
  takeaways: string[];
  mcqs: MCQ[];
}

export interface Module {
  id: string;
  stageId: StageId;
  number: number;
  title: string;
  shortDescription: string;
  lessons: Lesson[];
}

export interface QuizAttempt {
  selectedIndex: number;
  correct: boolean;
  attempts: number;
  answeredAt: string;
}

export interface DrillRecord {
  id: string;
  date: string;
  scopeLabel: string;
  score: number;
  total: number;
}

export interface UserProgress {
  version: 1;
  updatedAt: string | null;
  completedLessons: string[];
  quizAttempts: Record<string, QuizAttempt>;
  missedQuestionIds: string[];
  streakDays: number;
  lastActiveDate: string | null;
  drillHistory: DrillRecord[];
  theme: 'light' | 'dark';
}

export type AppView =
  | { type: 'home' }
  | { type: 'lesson'; moduleId: string; lessonId: string }
  | { type: 'drill' }
  | { type: 'cheatsheet' };
