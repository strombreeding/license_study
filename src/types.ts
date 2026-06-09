export type ExamMode = '객관식' | '주관식';

export type Chapter = {
  id: string;
  title: string;
  order: number;
  summary: string;
};

export type Question = {
  id: string;
  chapterId: string;
  title: string;
  theory: string;
  answer: string;
  distractors: string[];
  keywords: string[];
  blankLevel: number;
  stats: {
    attempts: number;
    correct: number;
    wrong: number;
    lastSolvedAt: string | null;
    lastDurationSeconds: number | null;
  };
};

export type ExamQuestion = Question & {
  choices?: string[];
  blankPrompt?: string;
  blankAnswers?: string[];
};

export type WrongAnswer = {
  questionId: string;
  title: string;
  answer: string;
  submitted: string;
};

export type ExamRecord = {
  id: string;
  mode: ExamMode;
  scope: '단원별' | '무작위';
  chapterId?: string;
  solvedAt: string;
  total: number;
  correct: number;
  wrong: number;
  durationSeconds: number;
  wrongAnswers: WrongAnswer[];
};
