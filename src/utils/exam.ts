import type { ExamMode, ExamQuestion, Question } from '../types';

export const createId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

export const shuffle = <T,>(items: T[]): T[] => {
  const copied = [...items];
  for (let i = copied.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copied[i], copied[j]] = [copied[j], copied[i]];
  }
  return copied;
};

export const weightedQuestions = (questions: Question[]) =>
  shuffle(
    questions.flatMap((question) => {
      const wrongWeight = Math.min(question.stats.wrong, 5);
      return Array.from({ length: 1 + wrongWeight }, () => question);
    }),
  ).filter((question, index, arr) => arr.findIndex((item) => item.id === question.id) === index);

export const makeBlankQuestion = (answer: string, level: number) => {
  const parts = answer.split(/\s+/);
  const blankCount = Math.min(parts.length, Math.max(1, level));
  const blankIndexes = new Set<number>();

  while (blankIndexes.size < blankCount) {
    blankIndexes.add(Math.floor(Math.random() * parts.length));
  }

  return {
    prompt: parts.map((part, index) => (blankIndexes.has(index) ? '_'.repeat(part.length) : part)).join(' '),
    answers: parts.filter((_, index) => blankIndexes.has(index)),
  };
};

export const buildExam = (questions: Question[], mode: ExamMode, limit?: number): ExamQuestion[] => {
  const selected = weightedQuestions(questions).slice(0, limit ?? questions.length);

  if (mode === '객관식') {
    return selected.map((question) => ({
      ...question,
      choices: shuffle([question.answer, ...question.distractors]).slice(0, 4),
    }));
  }

  return selected.map((question) => {
    const blankQuestion = makeBlankQuestion(question.answer, question.blankLevel);

    return {
      ...question,
      blankPrompt: blankQuestion.prompt,
      blankAnswers: blankQuestion.answers,
    };
  });
};

export const normalizeAnswer = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

export const isCorrectAnswer = (submitted: string, answer: string) =>
  normalizeAnswer(submitted) === normalizeAnswer(answer);

export const isCorrectBlankAnswer = (submitted: string, blankAnswers: string[] | undefined, fallbackAnswer: string) =>
  isCorrectAnswer(submitted, blankAnswers?.join(' ') ?? fallbackAnswer);

export const formatSeconds = (seconds: number | null) => {
  if (seconds === null) return '기록 없음';
  const minute = Math.floor(seconds / 60);
  const second = seconds % 60;
  return `${minute}분 ${second}초`;
};
