import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Timer,
  Play,
  Flag,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Send,
  AlertCircle,
  NotebookPen,
  Shuffle,
  Award,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS } from '../data/chapters';
import {
  OPTION_LABELS,
  generateMockExam,
  formatTime,
  calculateScale10,
  getGradeLabel,
} from '../utils/examUtils';
import ExplanationCard from '../components/ExplanationCard';

const EXAM_DURATION_SECONDS = 45 * 60; // 45 phút
const EXAM_QUESTION_COUNT = 40;

export default function MockExamModule({
  onSubmitExamResults,
  onGoToMistakes,
}) {
  const [phase, setPhase] = useState('idle'); // 'idle' | 'running' | 'submitted'
  const [examQuestions, setExamQuestions] = useState([]);
  const [distribution, setDistribution] = useState({});
  const [answers, setAnswers] = useState({}); // { [qId]: selectedIndex }
  const [flagged, setFlagged] = useState({}); // { [qId]: true }
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(EXAM_DURATION_SECONDS);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'wrong' | 'correct'
  const [examResult, setExamResult] = useState(null);

  const submittedRef = useRef(false);

  const startNewExam = () => {
    const generated = generateMockExam(ALL_QUESTIONS, EXAM_QUESTION_COUNT);
    setExamQuestions(generated.questions);
    setDistribution(generated.distribution);
    setAnswers({});
    setFlagged({});
    setCurrentIndex(0);
    setSecondsLeft(EXAM_DURATION_SECONDS);
    setShowConfirmModal(false);
    setReviewFilter('all');
    setExamResult(null);
    submittedRef.current = false;
    setPhase('running');
  };

  const finalizeExam = useCallback(
    (finalAnswers, remainingSec) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      let correctCount = 0;
      let wrongCount = 0;
      let unansweredCount = 0;
      const chapterBreakdown = {};
      const detailedOutcomes = [];

      examQuestions.forEach((q) => {
        if (!chapterBreakdown[q.chapterId]) {
          chapterBreakdown[q.chapterId] = { correct: 0, total: 0 };
        }
        chapterBreakdown[q.chapterId].total += 1;

        const selected = finalAnswers[q.id];
        if (selected === undefined) {
          unansweredCount += 1;
          wrongCount += 1;
          detailedOutcomes.push({
            question: q,
            isCorrect: false,
            selectedOptionText: '(Chưa trả lời)',
          });
        } else if (selected === q.correctIndex) {
          correctCount += 1;
          chapterBreakdown[q.chapterId].correct += 1;
          detailedOutcomes.push({
            question: q,
            isCorrect: true,
            selectedOptionText: q.options[selected],
          });
        } else {
          wrongCount += 1;
          detailedOutcomes.push({
            question: q,
            isCorrect: false,
            selectedOptionText: q.options[selected],
          });
        }
      });

      const total = examQuestions.length;
      const score10 = calculateScale10(correctCount, total);
      const timeSpent = EXAM_DURATION_SECONDS - Math.max(0, remainingSec);

      const summary = {
        score10,
        correctCount,
        wrongCount,
        unansweredCount,
        total,
        timeSpent,
        chapterBreakdown,
        grade: getGradeLabel(score10),
      };

      setExamResult(summary);
      setShowConfirmModal(false);
      setPhase('submitted');

      onSubmitExamResults({
        outcomes: detailedOutcomes,
        historyEntry: {
          id: `exam-${Date.now()}`,
          date: new Date().toISOString(),
          score10,
          correctCount,
          total,
          timeSpent,
          chapterBreakdown,
        },
      });
    },
    [examQuestions, onSubmitExamResults]
  );

  // Countdown timer while exam is running
  useEffect(() => {
    if (phase !== 'running') return undefined;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  // Auto-submit on timeout
  useEffect(() => {
    if (phase === 'running' && secondsLeft === 0) {
      finalizeExam(answers, 0);
    }
  }, [phase, secondsLeft, answers, finalizeExam]);

  const answeredCount = useMemo(
    () => Object.keys(answers).length,
    [answers]
  );

  const toggleFlag = (qId) => {
    setFlagged((prev) => {
      const next = { ...prev };
      if (next[qId]) delete next[qId];
      else next[qId] = true;
      return next;
    });
  };

  const handleSelectOption = (qId, optIdx) => {
    if (phase !== 'running') return;
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
  };

  const handleRequestSubmit = () => {
    if (answeredCount < examQuestions.length) {
      setShowConfirmModal(true);
    } else {
      finalizeExam(answers, secondsLeft);
    }
  };

  // Filtered indices for post-submission review
  const reviewIndices = useMemo(() => {
    if (phase !== 'submitted') return [];
    return examQuestions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q }) => {
        const ans = answers[q.id];
        const isCorrect = ans === q.correctIndex;
        if (reviewFilter === 'wrong') return !isCorrect;
        if (reviewFilter === 'correct') return isCorrect;
        return true;
      })
      .map(({ idx }) => idx);
  }, [phase, examQuestions, answers, reviewFilter]);

  const populatedChapters = CHAPTERS.filter((c) => c.hasData);

  // ================= IDLE / INTRO SCREEN =================
  if (phase === 'idle') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Module 3 • Mô phỏng phòng thi thật
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            Thi thử 40 câu (Xáo trộn toàn diện)
          </h2>
          <p className="text-sm text-muted">
            Hệ thống tự động rút ngẫu nhiên 40 câu phân bổ đều giữa các chương, xáo trộn cả thứ tự câu hỏi lẫn thứ tự 4 đáp án A/B/C/D và bấm giờ 45 phút.
          </p>
        </header>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-7">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Shuffle className="h-4 w-4 text-accent" />
                <span>Cấu trúc đề</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">40 câu hỏi</p>
              <p className="mt-1 text-xs text-muted">
                Rút cân bằng theo chương, xáo trộn câu & đáp án A/B/C/D
              </p>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Timer className="h-4 w-4 text-accent" />
                <span>Thời gian làm bài</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">45 phút</p>
              <p className="mt-1 text-xs text-muted">
                Đồng hồ đếm ngược, tự động nộp bài khi hết giờ
              </p>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Award className="h-4 w-4 text-accent" />
                <span>Chấm điểm & Lưu lỗi</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-ink">Thang 10</p>
              <p className="mt-1 text-xs text-muted">
                Xem ExplanationCard 3 phần & tự lưu câu sai vào Sổ tay
              </p>
            </div>
          </div>

          {/* Bank coverage transparency */}
          <div className="mt-6 rounded-xl border border-line bg-subtle/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Phân bổ ngân hàng câu hỏi hiện có ({ALL_QUESTIONS.length} câu)
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {CHAPTERS.map((ch) => (
                <div
                  key={ch.id}
                  className={`rounded-lg border px-2.5 py-2 text-center ${
                    ch.hasData
                      ? 'border-accent/30 bg-surface'
                      : 'border-line bg-canvas/50 opacity-60'
                  }`}
                >
                  <p className="text-xs font-bold text-ink">{ch.shortLabel}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {ch.questions.length} câu
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Thuật toán rút đề tự động phân bổ đều 40 câu trên{' '}
              <strong className="text-ink">
                {populatedChapters.length} chương có dữ liệu
              </strong>{' '}
              ({populatedChapters.length === 7
                ? '5–6 câu mỗi chương'
                : populatedChapters.map((c) => c.shortLabel).join(', ')}
              ), đồng thời xáo trộn thứ tự câu hỏi và đáp án cho mỗi lượt thi.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <p className="text-xs text-muted">
              Mẹo: Dùng bảng <strong>Question Palette</strong> bên phải để nhảy nhanh đến bất kỳ câu nào hoặc đánh dấu câu cần xem lại.
            </p>
            <button
              type="button"
              onClick={startNewExam}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-ink shadow-sm transition hover:opacity-90"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Bắt đầu thi thử 40 câu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ================= RUNNING EXAM SCREEN =================
  if (phase === 'running') {
    const currentQ = examQuestions[currentIndex];
    const isLowTime = secondsLeft <= 5 * 60;
    const selectedOpt = currentQ ? answers[currentQ.id] : undefined;
    const isFlagged = currentQ ? Boolean(flagged[currentQ.id]) : false;

    return (
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Sticky Exam Top Bar */}
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-sm backdrop-blur">
          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-base font-bold ${
                isLowTime
                  ? 'border-danger/40 bg-danger-soft text-danger'
                  : 'border-line bg-subtle text-ink'
              }`}
            >
              <Timer className="h-4 w-4" />
              <span>{formatTime(secondsLeft)}</span>
            </div>
            <div className="text-xs text-muted sm:text-sm">
              Đã chọn:{' '}
              <strong className="text-ink">
                {answeredCount}/{examQuestions.length}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRequestSubmit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition hover:opacity-90 sm:text-sm"
            >
              <Send className="h-4 w-4" />
              <span>Nộp bài</span>
            </button>
          </div>
        </div>

        {/* Main 2-column exam layout */}
        <div className="grid gap-5 lg:grid-cols-[1fr_290px]">
          {/* Question Area */}
          {currentQ && (
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                    Câu {currentIndex + 1} / {examQuestions.length}
                  </span>
                  <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-medium text-muted">
                    Chương {currentQ.chapterId}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleFlag(currentQ.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isFlagged
                      ? 'border-warn bg-warn-soft text-warn'
                      : 'border-line bg-canvas text-muted hover:text-ink'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}</span>
                </button>
              </div>

              <h3 className="text-base font-semibold leading-relaxed text-ink sm:text-lg">
                {currentQ.question}
              </h3>

              <div className="mt-5 space-y-2.5">
                {currentQ.options.map((optText, optIdx) => {
                  const selected = selectedOpt === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(currentQ.id, optIdx)}
                      className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left text-sm leading-relaxed transition-all sm:text-[15px] ${
                        selected
                          ? 'border-accent bg-accent-soft/80 font-medium text-ink ring-1 ring-accent/30'
                          : 'border-line bg-canvas text-ink hover:border-accent/50 hover:bg-subtle/60'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                          selected
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-line bg-surface text-muted'
                        }`}
                      >
                        {OPTION_LABELS[optIdx]}
                      </span>
                      <span className="flex-1">{optText}</span>
                    </button>
                  );
                })}
              </div>

              {/* Prev / Next */}
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Câu trước</span>
                </button>

                {currentIndex < examQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(examQuestions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-surface hover:opacity-90"
                  >
                    <span>Câu tiếp</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestSubmit}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:opacity-90"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Hoàn tất & Nộp bài</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Question Palette (Bảng danh sách 40 câu) */}
          <aside className="h-fit rounded-2xl border border-line bg-surface p-4 lg:sticky lg:top-20">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink">
                Danh sách câu hỏi
              </h4>
              <span className="text-xs text-muted">
                {answeredCount}/{examQuestions.length}
              </span>
            </div>

            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
              {examQuestions.map((q, idx) => {
                const isDone = answers[q.id] !== undefined;
                const isMarked = Boolean(flagged[q.id]);
                const isCurrent = idx === currentIndex;

                let cellClass =
                  'border-line bg-canvas text-muted hover:border-accent/50 hover:text-ink';
                if (isDone) {
                  cellClass = 'border-accent/40 bg-accent-soft text-accent font-bold';
                }
                if (isMarked) {
                  cellClass = 'border-warn bg-warn-soft text-warn font-bold';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`relative flex h-9 items-center justify-center rounded-lg border text-xs transition ${cellClass} ${
                      isCurrent ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface' : ''
                    }`}
                  >
                    {idx + 1}
                    {isMarked && (
                      <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-warn" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[11px] text-muted">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-accent/40 bg-accent-soft" />
                <span>Đã chọn</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-warn bg-warn-soft" />
                <span>Đánh dấu</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-line bg-canvas" />
                <span>Chưa làm</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-accent bg-surface ring-1 ring-accent" />
                <span>Đang xem</span>
              </div>
            </div>
          </aside>
        </div>

        {/* Confirm Submit Modal */}
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
            <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-warn" />
                <div>
                  <h4 className="text-base font-bold text-ink">
                    Xác nhận nộp bài thi thử?
                  </h4>
                  <p className="mt-1.5 text-sm text-muted">
                    Bạn mới trả lời{' '}
                    <strong className="text-ink">
                      {answeredCount}/{examQuestions.length}
                    </strong>{' '}
                    câu hỏi (còn{' '}
                    <strong className="text-warn">
                      {examQuestions.length - answeredCount} câu bỏ trống
                    </strong>
                    ). Các câu chưa chọn sẽ được tính là sai và lưu vào Sổ tay câu sai.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle"
                >
                  Tiếp tục làm bài
                </button>
                <button
                  type="button"
                  onClick={() => finalizeExam(answers, secondsLeft)}
                  className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:opacity-90"
                >
                  Nộp bài ngay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= SUBMITTED / REVIEW SCREEN =================
  const reviewedQ = examQuestions[currentIndex];
  const reviewedAns = reviewedQ ? answers[reviewedQ.id] : undefined;
  const isReviewedCorrect = reviewedQ && reviewedAns === reviewedQ.correctIndex;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Score Summary Card */}
      {examResult && (
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="flex items-center gap-5">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-accent bg-accent-soft text-accent">
                <span className="text-2xl font-extrabold leading-none">
                  {examResult.score10}
                </span>
                <span className="mt-1 text-[11px] font-semibold">/ 10 điểm</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-subtle px-3 py-0.5 text-xs font-bold text-ink">
                    {examResult.grade.label}
                  </span>
                  <span className="text-xs text-muted">
                    Thời gian làm: {formatTime(examResult.timeSpent)}
                  </span>
                </div>
                <h2 className="mt-1.5 text-xl font-bold text-ink">
                  Hoàn thành bài thi thử {examResult.total} câu
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Đúng <strong className="text-success">{examResult.correctCount}</strong> câu • Sai / Bỏ trống{' '}
                  <strong className="text-danger">{examResult.wrongCount}</strong> câu (đã tự động lưu vào Sổ tay câu sai).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={startNewExam}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-ink hover:opacity-90"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Thi đề mới (Xáo trộn)</span>
              </button>
              <button
                type="button"
                onClick={onGoToMistakes}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2.5 text-xs font-semibold text-ink hover:bg-subtle"
              >
                <NotebookPen className="h-4 w-4" />
                <span>Mở Sổ tay câu sai</span>
              </button>
            </div>
          </div>

          {/* Per-chapter breakdown of this exam */}
          <div className="mt-5 grid gap-2.5 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(examResult.chapterBreakdown)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([chId, stat]) => {
                const pct = Math.round((stat.correct / stat.total) * 100);
                return (
                  <div
                    key={chId}
                    className="rounded-xl border border-line bg-canvas px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-ink">Chương {chId}</span>
                      <span className="font-semibold text-muted">
                        {stat.correct}/{stat.total} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Review Filter + Question Viewer + Palette */}
      <div className="grid gap-5 lg:grid-cols-[1fr_290px]">
        <div className="space-y-4">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3">
            <span className="text-xs font-semibold text-muted">
              Xem chi tiết & ExplanationCard:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: `Tất cả (${examQuestions.length})` },
                { id: 'wrong', label: `Câu sai (${examResult?.wrongCount ?? 0})` },
                { id: 'correct', label: `Câu đúng (${examResult?.correctCount ?? 0})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setReviewFilter(f.id);
                    const nextList = examQuestions
                      .map((q, idx) => ({ q, idx }))
                      .filter(({ q }) => {
                        const ok = answers[q.id] === q.correctIndex;
                        if (f.id === 'wrong') return !ok;
                        if (f.id === 'correct') return ok;
                        return true;
                      });
                    if (nextList.length > 0) setCurrentIndex(nextList[0].idx);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    reviewFilter === f.id
                      ? 'bg-accent text-accent-ink'
                      : 'bg-subtle text-muted hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {reviewIndices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm text-muted">
              Không có câu hỏi nào thuộc bộ lọc này.
            </div>
          ) : (
            reviewedQ && (
              <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-bold text-ink">
                      Câu {currentIndex + 1} / {examQuestions.length}
                    </span>
                    <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs text-muted">
                      Chương {reviewedQ.chapterId}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isReviewedCorrect
                        ? 'bg-success-soft text-success'
                        : 'bg-danger-soft text-danger'
                    }`}
                  >
                    {isReviewedCorrect
                      ? 'Bạn trả lời đúng'
                      : reviewedAns === undefined
                      ? 'Chưa trả lời'
                      : 'Bạn trả lời sai'}
                  </span>
                </div>

                <h3 className="text-base font-semibold leading-relaxed text-ink sm:text-lg">
                  {reviewedQ.question}
                </h3>

                <div className="mt-4 space-y-2.5">
                  {reviewedQ.options.map((optText, optIdx) => {
                    const isCorrectOpt = optIdx === reviewedQ.correctIndex;
                    const isSelected = reviewedAns === optIdx;

                    let cardCls = 'border-line/70 bg-canvas/50 text-muted';
                    let badgeCls = 'border-line bg-surface text-muted';
                    if (isCorrectOpt) {
                      cardCls = 'border-success bg-success-soft/75 font-medium text-ink';
                      badgeCls = 'border-success bg-success text-white';
                    } else if (isSelected && !isCorrectOpt) {
                      cardCls = 'border-danger bg-danger-soft/75 text-ink';
                      badgeCls = 'border-danger bg-danger text-white';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-start gap-3.5 rounded-xl border p-3.5 text-sm leading-relaxed ${cardCls}`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${badgeCls}`}
                        >
                          {OPTION_LABELS[optIdx]}
                        </span>
                        <span className="flex-1">{optText}</span>
                        {isCorrectOpt && (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                        )}
                        {isSelected && !isCorrectOpt && (
                          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <ExplanationCard
                  explanation={reviewedQ.explanation}
                  isCorrect={isReviewedCorrect}
                />

                {/* Prev/Next inside filtered review list */}
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  {(() => {
                    const pos = reviewIndices.indexOf(currentIndex);
                    const hasPrev = pos > 0;
                    const hasNext = pos >= 0 && pos < reviewIndices.length - 1;
                    return (
                      <>
                        <button
                          type="button"
                          disabled={!hasPrev}
                          onClick={() => hasPrev && setCurrentIndex(reviewIndices[pos - 1])}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          <span>Câu trước</span>
                        </button>
                        <span className="text-xs text-muted">
                          {pos + 1} / {reviewIndices.length} câu đang lọc
                        </span>
                        <button
                          type="button"
                          disabled={!hasNext}
                          onClick={() => hasNext && setCurrentIndex(reviewIndices[pos + 1])}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-surface hover:opacity-90 disabled:opacity-40"
                        >
                          <span>Câu tiếp</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
            )
          )}
        </div>

        {/* Review Question Palette */}
        <aside className="h-fit rounded-2xl border border-line bg-surface p-4 lg:sticky lg:top-6">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink">
            Bảng kết quả 40 câu
          </h4>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
            {examQuestions.map((q, idx) => {
              const ans = answers[q.id];
              const ok = ans === q.correctIndex;
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setReviewFilter('all');
                    setCurrentIndex(idx);
                  }}
                  className={`flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${
                    ok
                      ? 'border-success/40 bg-success-soft text-success'
                      : 'border-danger/40 bg-danger-soft text-danger'
                  } ${
                    isCurrent ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-success/40 bg-success-soft" />
              Đúng ({examResult?.correctCount})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded border border-danger/40 bg-danger-soft" />
              Sai ({examResult?.wrongCount})
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
