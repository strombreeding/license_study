import chaptersSeed from '../data/chapters.json';
import questionsSeed from '../data/questions.json';
import type { Chapter, ExamRecord, Question } from '../types';

const QUESTIONS_KEY = 'hvac-study.questions';
const CHAPTERS_KEY = 'hvac-study.chapters';
const RECORDS_KEY = 'hvac-study.examRecords';

export const initialQuestionStats: Question['stats'] = {
  attempts: 0,
  correct: 0,
  wrong: 0,
  lastSolvedAt: null,
  lastDurationSeconds: null,
};

const read = <T>(key: string, fallback: T): T => {
  const raw = localStorage.getItem(key);
  if (!raw) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
};

const write = <T>(key: string, value: T): T => {
  localStorage.setItem(key, JSON.stringify(value));
  return value;
};

export const chapterStore = {
  list: () => read<Chapter[]>(CHAPTERS_KEY, chaptersSeed),
  create: (chapter: Chapter) => write(CHAPTERS_KEY, [...chapterStore.list(), chapter]),
  update: (id: string, patch: Partial<Chapter>) =>
    write(
      CHAPTERS_KEY,
      chapterStore.list().map((chapter) => (chapter.id === id ? { ...chapter, ...patch } : chapter)),
    ),
  remove: (id: string) => write(CHAPTERS_KEY, chapterStore.list().filter((chapter) => chapter.id !== id)),
};

export const questionStore = {
  list: () => read<Question[]>(QUESTIONS_KEY, questionsSeed),
  create: (question: Question) => write(QUESTIONS_KEY, [...questionStore.list(), question]),
  update: (id: string, patch: Partial<Question>) =>
    write(
      QUESTIONS_KEY,
      questionStore.list().map((question) => (question.id === id ? { ...question, ...patch } : question)),
    ),
  remove: (id: string) => write(QUESTIONS_KEY, questionStore.list().filter((question) => question.id !== id)),
  resetProgress: (id: string) => questionStore.update(id, { blankLevel: 1, stats: initialQuestionStats }),
};

export const recordStore = {
  list: () => read<ExamRecord[]>(RECORDS_KEY, []),
  create: (record: ExamRecord) => write(RECORDS_KEY, [record, ...recordStore.list()]),
  clear: () => write<ExamRecord[]>(RECORDS_KEY, []),
};
