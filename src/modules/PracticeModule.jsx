import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Shuffle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Zap,
  ClipboardCheck,
  Clock,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import {
  OPTION_LABELS,
  shuffleArray,
  shuffleQuestionOptions,
  calculateScale10,
} from '../utils/examUtils';
import ExplanationCard from '../components/ExplanationCard';

export default function PracticeModule({
  initialChapterId = 1,
  chapterStats,
  onRecordAnswer,
}) {
  const [selectedChapterId, setSelectedChapterId] = useState(initialChapterId);
  const [instantGrading, setInstantGrading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [qId]: selectedIndex }
  const [submittedBatch, setSubmittedBatch] = useState(false);

  const chapter = CHAPTERS.find((c) => c.id === selectedChapterId) || CHAPTERS[0];

  useEffect(() => {
    setSelectedChapterId(initialChapterId);
  }, [initialChapterId]);

  // Initialize question deck whenever chapter changes
  useEffect(() => {
    const base = chapter.questions || [];
    setQuestions(base.map((q) => ({ ...q })));
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedBatch(false);
  }, [chapter.id]);

  const currentQuestion = questions[currentIndex];

  const handleShuffleDeck = () => {
    const shuffled = shuffleArray(chapter.questions).map((q) =>
      shuffleQuestionOptions(q)
    );
    setQuestions(shuffled);
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedBatch(false);
  };

  const handleReset = () => {
    setQuestions((chapter.questions || []).map((q) => ({ ...q })));
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedBatch(false);
  };

  const handleToggleMode = (nextInstant) => {
    setInstantGrading(nextInstant);
    setAnswers({});
    setSubmittedBatch(false);
    setCurrentIndex(0);
  };

  const handleSelectOption = (question, optionIndex) => {
    const alreadyAnswered = answers[question.id] !== undefined;

    if (instantGrading) {
      // Lock choice in instant mode so user studies the ExplanationCard cleanly
      if (alreadyAnswered) return;
      const isCorrect = optionIndex === question.correctIndex;
      setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }));
      onRecordAnswer(question, isCorrect, question.options[optionIndex]);
    } else {
      if (submittedBatch) return;
      setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }));
    }
  };

  const handleSubmitBatch = () => {
    if (submittedBatch) return;
    questions.forEach((q) => {
      const selected = answers[q.id];
      if (selected !== undefined) {
        onRecordAnswer(q, selected === q.correctIndex, q.options[selected]);
      }
    });
    setSubmittedBatch(true);
  };

  const sessionSummary = useMemo(() => {
    let answered = 0;
    let correct = 0;
    questions.forEach((q) => {
      if (answers[q.id] !== undefined) {
        answered += 1;
        if (answers[q.id] === q.correctIndex) correct += 1;
      }
    });
    return { answered, correct, total: questions.length };
  }, [questions, answers]);

  const showExplanation =
    currentQuestion &&
    ((instantGrading && answers[currentQuestion.id] !== undefined) ||
      (!instantGrading && submittedBatch));

  const selectedOptionForCurrent = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;

  const isCurrentCorrect =
    currentQuestion && selectedOptionForCurrent === currentQuestion.correctIndex;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Module 2 • Ghi nhớ chủ động từng chương
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-ink">
          Luyện đề theo chương
        </h2>
        <p className="text-sm text-muted">
          Chọn từng chương cụ thể để luyện trắc nghiệm. Bật chế độ <strong>Chấm điểm ngay</strong> để học thuộc đáp án và đọc phân tích 3 phần ngay sau mỗi câu.
        </p>
      </header>

      {/* Chapter Selector */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {CHAPTERS.map((ch) => {
          const active = ch.id === selectedChapterId;
          const st = chapterStats[ch.id] || { correct: 0, wrong: 0 };
          const totalDone = st.correct + st.wrong;
          const rate = totalDone > 0 ? Math.round((st.correct / totalDone) * 100) : null;

          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedChapterId(ch.id)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                active
                  ? 'border-accent bg-accent text-accent-ink shadow-sm'
                  : 'border-line bg-surface text-ink hover:border-accent/40 hover:bg-subtle/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{ch.shortLabel}</span>
                {rate !== null && (
                  <span
                    className={`text-[10px] font-bold ${
                      active ? 'text-accent-ink/90' : 'text-muted'
                    }`}
                  >
                    {rate}%
                  </span>
                )}
              </div>
              <p
                className={`mt-1 text-[11px] ${
                  active ? 'text-accent-ink/85' : 'text-muted'
                }`}
              >
                {ch.hasData ? `${ch.questions.length} câu` : 'Chưa có'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Empty state for Chapters 3-7 */}
      {!chapter.hasData ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <Clock className="mx-auto h-9 w-9 text-muted" />
          <h4 className="mt-3 text-base font-bold text-ink">
            Ngân hàng câu hỏi {chapter.shortLabel} đang được cập nhật
          </h4>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
            Hiện tại bạn có thể luyện tập đầy đủ 22 câu hỏi mẫu của <strong>Chương 1</strong> và 22 câu hỏi mẫu của <strong>Chương 2</strong>.
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedChapterId(1)}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink"
            >
              Luyện Chương 1
            </button>
            <button
              type="button"
              onClick={() => setSelectedChapterId(2)}
              className="rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink"
            >
              Luyện Chương 2
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Controls Bar */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleMode(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  instantGrading
                    ? 'bg-accent-soft text-accent ring-1 ring-accent/30'
                    : 'bg-subtle/70 text-muted hover:text-ink'
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>Chấm ngay sau mỗi câu (Học thuộc)</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleMode(false)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  !instantGrading
                    ? 'bg-accent-soft text-accent ring-1 ring-accent/30'
                    : 'bg-subtle/70 text-muted hover:text-ink'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>Làm hết rồi nộp</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShuffleDeck}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle"
                title="Xáo trộn thứ tự câu hỏi và đáp án A/B/C/D"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Xáo trộn</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Làm lại</span>
              </button>
            </div>
          </div>

          {/* Progress & Compact Question Strip */}
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink">
                {chapter.shortLabel}: {chapter.title}
              </span>
              <div className="flex items-center gap-3 text-muted">
                <span>
                  Đã làm:{' '}
                  <strong className="text-ink">
                    {sessionSummary.answered}/{sessionSummary.total}
                  </strong>
                </span>
                {(instantGrading || submittedBatch) && sessionSummary.answered > 0 && (
                  <span>
                    Đúng:{' '}
                    <strong className="text-success">
                      {sessionSummary.correct}/{sessionSummary.answered}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {/* Question number chips */}
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, idx) => {
                const ans = answers[q.id];
                const isCurrent = idx === currentIndex;
                const graded = instantGrading ? ans !== undefined : submittedBatch;
                let style = 'border-line bg-canvas text-muted hover:text-ink';

                if (graded && ans !== undefined) {
                  style =
                    ans === q.correctIndex
                      ? 'border-success/40 bg-success-soft text-success font-bold'
                      : 'border-danger/40 bg-danger-soft text-danger font-bold';
                } else if (ans !== undefined) {
                  style = 'border-accent/40 bg-accent-soft text-accent font-semibold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs transition ${style} ${
                      isCurrent ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Batch Submission Result Banner */}
          {!instantGrading && submittedBatch && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/30 bg-accent-soft/60 p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  Kết quả luyện tập {chapter.shortLabel}
                </p>
                <p className="mt-1 text-lg font-bold text-ink">
                  Đúng {sessionSummary.correct}/{sessionSummary.total} câu — Điểm quy đổi:{' '}
                  <span className="text-accent">
                    {calculateScale10(sessionSummary.correct, sessionSummary.total)} / 10
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleShuffleDeck}
                className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:opacity-90"
              >
                Luyện lại (Xáo trộn)
              </button>
            </div>
          )}

          {/* Active Question Card */}
          {currentQuestion && (
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-bold text-ink">
                  Câu {currentIndex + 1} / {questions.length}
                </span>
                <span className="text-xs text-muted">{chapter.shortLabel}</span>
              </div>

              <h3 className="text-base font-semibold leading-relaxed text-ink sm:text-lg">
                {currentQuestion.question}
              </h3>

              {/* Options */}
              <div className="mt-5 space-y-2.5">
                {currentQuestion.options.map((optText, optIdx) => {
                  const isSelected = selectedOptionForCurrent === optIdx;
                  const isCorrectOpt = optIdx === currentQuestion.correctIndex;

                  let cardClasses =
                    'border-line bg-canvas hover:border-accent/50 hover:bg-subtle/60 text-ink';
                  let badgeClasses = 'border-line bg-surface text-muted';

                  if (showExplanation) {
                    if (isCorrectOpt) {
                      cardClasses =
                        'border-success bg-success-soft/75 text-ink font-medium';
                      badgeClasses = 'border-success bg-success text-white';
                    } else if (isSelected && !isCorrectOpt) {
                      cardClasses = 'border-danger bg-danger-soft/75 text-ink';
                      badgeClasses = 'border-danger bg-danger text-white';
                    } else {
                      cardClasses = 'border-line/70 bg-canvas/50 text-muted';
                    }
                  } else if (isSelected) {
                    cardClasses = 'border-accent bg-accent-soft/70 text-ink font-medium';
                    badgeClasses = 'border-accent bg-accent text-accent-ink';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={showExplanation}
                      onClick={() => handleSelectOption(currentQuestion, optIdx)}
                      className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left text-sm leading-relaxed transition-all sm:text-[15px] ${cardClasses}`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${badgeClasses}`}
                      >
                        {OPTION_LABELS[optIdx]}
                      </span>
                      <span className="flex-1">{optText}</span>
                      {showExplanation && isCorrectOpt && (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                      )}
                      {showExplanation && isSelected && !isCorrectOpt && (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* 3-part ExplanationCard */}
              {showExplanation && (
                <ExplanationCard
                  explanation={currentQuestion.explanation}
                  isCorrect={
                    selectedOptionForCurrent !== undefined ? isCurrentCorrect : undefined
                  }
                />
              )}

              {/* Footer navigation */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Câu trước</span>
                </button>

                <div className="flex items-center gap-2">
                  {!instantGrading && !submittedBatch && (
                    <button
                      type="button"
                      onClick={handleSubmitBatch}
                      className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:opacity-90"
                    >
                      Nộp bài chấm điểm ({sessionSummary.answered}/{questions.length})
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={currentIndex === questions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-surface transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Câu tiếp</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
