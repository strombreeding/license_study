import { BookOpen, CheckCircle2, Dices, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Chapter, ExamMode, ExamQuestion, ExamRecord, Question, WrongAnswer } from './types';
import { buildExam, createId, formatSeconds, isCorrectAnswer, isCorrectBlankAnswer } from './utils/exam';
import { chapterStore, initialQuestionStats, questionStore, recordStore } from './utils/storage';

type Page = '단원 별 이론' | '무작위';

function App() {
  const [page, setPage] = useState<Page>('단원 별 이론');
  const [chapters] = useState<Chapter[]>(chapterStore.list());
  const [questions, setQuestions] = useState<Question[]>(questionStore.list());
  const [records, setRecords] = useState<ExamRecord[]>(recordStore.list());

  const refreshQuestions = () => setQuestions(questionStore.list());
  const refreshRecords = () => setRecords(recordStore.list());

  const chapterMap = useMemo(
    () => new Map(chapters.map((chapter) => [chapter.id, chapter.title])),
    [chapters],
  );

  return (
    <main className="shell">
      <aside className="sidebar" aria-label="주요 메뉴">
        <div className="brand">HVAC</div>
        {(['단원 별 이론', '무작위'] as Page[]).map((item) => (
          <button
            className={page === item ? 'navButton active' : 'navButton'}
            key={item}
            onClick={() => setPage(item)}
            title={item}
          >
            {item === '단원 별 이론' && <BookOpen size={20} />}
            {item === '무작위' && <Dices size={20} />}
          </button>
        ))}
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">공조냉동기계기능사 필기</p>
            <h1>{page}</h1>
          </div>
          <div className="statusPill">문제 {questions.length}개</div>
        </header>

        {page === '단원 별 이론' && (
          <TheoryPage
            chapters={chapters}
            questions={questions}
            records={records}
            chapterMap={chapterMap}
            onQuestionsChange={refreshQuestions}
            onRecordsChange={refreshRecords}
          />
        )}
        {page === '무작위' && (
          <RandomPage
            questions={questions}
            records={records}
            chapterMap={chapterMap}
            onQuestionsChange={refreshQuestions}
            onRecordsChange={refreshRecords}
          />
        )}
      </section>
    </main>
  );
}

function TheoryPage({
  chapters,
  questions,
  records,
  chapterMap,
  onQuestionsChange,
  onRecordsChange,
}: {
  chapters: Chapter[];
  questions: Question[];
  records: ExamRecord[];
  chapterMap: Map<string, string>;
  onQuestionsChange: () => void;
  onRecordsChange: () => void;
}) {
  const [chapterId, setChapterId] = useState(chapters[0]?.id ?? '');
  const scopedQuestions = questions.filter((question) => question.chapterId === chapterId);

  return (
    <div className="grid">
      <section className="panel wide">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">CHAPTER</p>
            <h2>단원 선택</h2>
          </div>
          <select value={chapterId} onChange={(event) => setChapterId(event.target.value)}>
            {chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.title}
              </option>
            ))}
          </select>
        </div>
        <p className="muted">{chapters.find((chapter) => chapter.id === chapterId)?.summary}</p>
        <QuestionList questions={scopedQuestions} chapterMap={chapterMap} onQuestionsChange={onQuestionsChange} />
      </section>
      <ExamPanel
        scope="단원별"
        chapterId={chapterId}
        questions={scopedQuestions}
        onQuestionsChange={onQuestionsChange}
        onRecordsChange={onRecordsChange}
      />
      <RecordPanel records={records} chapterMap={chapterMap} />
    </div>
  );
}

function RandomPage({
  questions,
  records,
  chapterMap,
  onQuestionsChange,
  onRecordsChange,
}: {
  questions: Question[];
  records: ExamRecord[];
  chapterMap: Map<string, string>;
  onQuestionsChange: () => void;
  onRecordsChange: () => void;
}) {
  return (
    <div className="grid">
      <section className="panel wide">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">RANDOM 60</p>
            <h2>전 단원 랜덤 출제</h2>
          </div>
          <div className="statusPill">최대 60문항</div>
        </div>
        <QuestionList questions={questions} chapterMap={chapterMap} onQuestionsChange={onQuestionsChange} />
      </section>
      <ExamPanel
        scope="무작위"
        questions={questions}
        limit={60}
        onQuestionsChange={onQuestionsChange}
        onRecordsChange={onRecordsChange}
      />
      <RecordPanel records={records} chapterMap={chapterMap} />
    </div>
  );
}

function ExamPanel({
  scope,
  chapterId,
  questions,
  limit,
  onQuestionsChange,
  onRecordsChange,
}: {
  scope: '단원별' | '무작위';
  chapterId?: string;
  questions: Question[];
  limit?: number;
  onQuestionsChange: () => void;
  onRecordsChange: () => void;
}) {
  const [mode, setMode] = useState<ExamMode>('객관식');
  const [exam, setExam] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [result, setResult] = useState<ExamRecord | null>(null);

  const startExam = () => {
    setExam(buildExam(questions, mode, limit));
    setAnswers({});
    setResult(null);
    setStartedAt(Date.now());
  };

  const submitExam = () => {
    if (!startedAt) return;
    const solvedAt = new Date().toISOString();
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const wrongAnswers: WrongAnswer[] = [];

    exam.forEach((question) => {
      const submitted = answers[question.id] ?? '';
      const correct =
        mode === '주관식'
          ? isCorrectBlankAnswer(submitted, question.blankAnswers, question.answer)
          : isCorrectAnswer(submitted, question.answer);
      const nextBlankLevel = mode === '주관식' && correct ? question.blankLevel + 1 : question.blankLevel;

      questionStore.update(question.id, {
        blankLevel: nextBlankLevel,
        stats: {
          attempts: question.stats.attempts + 1,
          correct: question.stats.correct + (correct ? 1 : 0),
          wrong: question.stats.wrong + (correct ? 0 : 1),
          lastSolvedAt: solvedAt,
          lastDurationSeconds: durationSeconds,
        },
      });

      if (!correct) {
        wrongAnswers.push({
          questionId: question.id,
          title: question.title,
          answer: mode === '주관식' ? question.blankAnswers?.join(' ') || question.answer : question.answer,
          submitted,
        });
      }
    });

    const record: ExamRecord = {
      id: createId('record'),
      mode,
      scope,
      chapterId,
      solvedAt,
      total: exam.length,
      correct: exam.length - wrongAnswers.length,
      wrong: wrongAnswers.length,
      durationSeconds,
      wrongAnswers,
    };

    recordStore.create(record);
    setResult(record);
    onQuestionsChange();
    onRecordsChange();
  };

  return (
    <section className="panel">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">EXAM MODE</p>
          <h2>출제</h2>
        </div>
      </div>
      <div className="segmented">
        {(['객관식', '주관식'] as ExamMode[]).map((item) => (
          <button className={mode === item ? 'active' : ''} key={item} onClick={() => setMode(item)}>
            {item}
          </button>
        ))}
      </div>
      <button className="primaryButton" onClick={startExam} disabled={questions.length === 0}>
        <Dices size={18} /> 문제 출제
      </button>

      {exam.length > 0 && (
        <div className="examStack">
          {exam.map((question, index) => (
            <article className="questionBox" key={question.id}>
              <div className="questionMeta">
                <span>Q{index + 1}</span>
                <span>이전 풀이 {formatSeconds(question.stats.lastDurationSeconds)}</span>
                {question.stats.wrong > 0 && <span className="danger">오답 {question.stats.wrong}회</span>}
              </div>
              <h3>{question.title}</h3>
              <p>{mode === '주관식' ? question.blankPrompt : question.theory}</p>
              {mode === '객관식' ? (
                <div className="choiceGrid">
                  {question.choices?.map((choice) => (
                    <button
                      className={answers[question.id] === choice ? 'choice selected' : 'choice'}
                      key={choice}
                      onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: choice }))}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  value={answers[question.id] ?? ''}
                  onChange={(event) => setAnswers((prev) => ({ ...prev, [question.id]: event.target.value }))}
                  placeholder="빈칸 답만 입력"
                />
              )}
            </article>
          ))}
          <button className="primaryButton" onClick={submitExam}>
            <CheckCircle2 size={18} /> 채점하기
          </button>
        </div>
      )}

      {result && (
        <div className="resultBox">
          <strong>
            {result.total}문항 중 {result.correct}개 정답, {result.wrong}개 오답
          </strong>
          <span>풀이 시각 {new Date(result.solvedAt).toLocaleString('ko-KR')}</span>
        </div>
      )}
    </section>
  );
}

function QuestionList({
  questions,
  chapterMap,
  onQuestionsChange,
}: {
  questions: Question[];
  chapterMap: Map<string, string>;
  onQuestionsChange: () => void;
}) {
  const isInitialQuestion = (question: Question) =>
    question.blankLevel === 1 &&
    question.stats.attempts === initialQuestionStats.attempts &&
    question.stats.correct === initialQuestionStats.correct &&
    question.stats.wrong === initialQuestionStats.wrong &&
    question.stats.lastSolvedAt === initialQuestionStats.lastSolvedAt &&
    question.stats.lastDurationSeconds === initialQuestionStats.lastDurationSeconds;

  return (
    <div className="questionList">
      {questions.map((question) => {
        const isInitial = isInitialQuestion(question);

        return (
          <article className="listItem" key={question.id}>
            <div>
              <p className="eyebrow">{chapterMap.get(question.chapterId)}</p>
              <h3>{question.title}</h3>
              <p>{question.theory}</p>
            </div>
            {!isInitial && (
              <div className="itemActions">
                {question.stats.wrong > 0 && <span className="danger">오답 {question.stats.wrong}회</span>}
                <button
                  className="iconTextButton"
                  onClick={() => {
                    questionStore.resetProgress(question.id);
                    onQuestionsChange();
                  }}
                >
                  <RotateCcw size={16} /> 이 문제 초기화
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

function RecordPanel({ records, chapterMap }: { records: ExamRecord[]; chapterMap: Map<string, string> }) {
  return (
    <section className="panel">
      <div className="sectionHeader">
        <div>
          <p className="eyebrow">HISTORY</p>
          <h2>풀이 기록</h2>
        </div>
      </div>
      <div className="recordList">
        {records.slice(0, 8).map((record) => (
          <article className="recordItem" key={record.id}>
            <div>
              <strong>
                {record.scope} · {record.mode}
              </strong>
              <p>
                {record.chapterId ? `${chapterMap.get(record.chapterId)} · ` : ''}
                {new Date(record.solvedAt).toLocaleString('ko-KR')}
              </p>
            </div>
            <span>
              {record.correct}/{record.total}
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}

export default App;
