import React, { useMemo, useState } from 'react';
import {
  RotateCcw,
  Trash2,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  BarChart3,
  BookMarked,
  Award,
  ArrowLeft,
} from 'lucide-react';
import { CHAPTERS, QUESTION_BY_ID } from '../data/chapters';
import {
  OPTION_LABELS,
  shuffleArray,
  shuffleQuestionOptions,
  formatTime,
} from '../utils/examUtils';
import ExplanationCard from '../components/ExplanationCard';

export default function MistakesModule({
  chapterStats,
  wrongBook,
  examHistory,
  onRecordAnswer,
  onRemoveWrongQuestion,
  onClearAllWrong,
  onResetAllStats,
  onGoToPractice,
}) {
  const [filterChapter, setFilterChapter] = useState('all');
  const [expandedId, setExpandedId] = useState(null);

  // Interactive "Ôn lại riêng các câu sai" state
  const [reviewDeck, setReviewDeck] = useState(null); // null when browsing notebook
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewAnswers, setReviewAnswers] = useState({});
  const [autoRemoveOnCorrect, setAutoRemoveOnCorrect] = useState(true);

  const wrongItems = useMemo(() => {
    return Object.values(wrongBook)
      .map((entry) => ({
        ...entry,
        questionData: QUESTION_BY_ID[entry.questionId],
      }))
      .filter((item) => Boolean(item.questionData))
      .sort((a, b) => b.wrongCount - a.wrongCount || b.updatedAt - a.updatedAt);
  }, [wrongBook]);

  const filteredWrongItems = useMemo(() => {
    if (filterChapter === 'all') return wrongItems;
    return wrongItems.filter((item) => item.chapterId === Number(filterChapter));
  }, [wrongItems, filterChapter]);

  const overallStats = useMemo(() => {
    let totalCorrect = 0;
    let totalWrong = 0;
    Object.values(chapterStats).forEach((st) => {
      totalCorrect += st.correct || 0;
      totalWrong += st.wrong || 0;
    });
    const total = totalCorrect + totalWrong;
    const accuracy = total > 0 ? Math.round((totalCorrect / total) * 100) : 0;
    return { totalCorrect, totalWrong, total, accuracy };
  }, [chapterStats]);

  const startWrongReview = (itemsToReview) => {
    if (!itemsToReview.length) return;
    const deck = shuffleArray(itemsToReview).map((item) =>
      shuffleQuestionOptions(item.questionData)
    );
    setReviewDeck(deck);
    setReviewIdx(0);
    setReviewAnswers({});
  };

  const handleReviewSelect = (question, optIdx) => {
    if (reviewAnswers[question.id] !== undefined) return;
    const isCorrect = optIdx === question.correctIndex;
    setReviewAnswers((prev) => ({ ...prev, [question.id]: optIdx }));
    onRecordAnswer(question, isCorrect, question.options[optIdx]);
    if (isCorrect && autoRemoveOnCorrect) {
      onRemoveWrongQuestion(question.id);
    }
  };

  // ================= ACTIVE WRONG-QUESTION REVIEW MODE =================
  if (reviewDeck) {
    const q = reviewDeck[reviewIdx];
    const selected = q ? reviewAnswers[q.id] : undefined;
    const answered = selected !== undefined;
    const isCorrect = answered && selected === q.correctIndex;
    const doneCount = Object.keys(reviewAnswers).length;
    const correctInSession = reviewDeck.filter(
      (item) => reviewAnswers[item.id] === item.correctIndex
    ).length;

    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setReviewDeck(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại Sổ tay & Thống kê</span>
          </button>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={autoRemoveOnCorrect}
              onChange={(e) => setAutoRemoveOnCorrect(e.target.checked)}
              className="h-3.5 w-3.5 accent-accent"
            />
            <span>Tự xóa khỏi Sổ tay khi làm đúng</span>
          </label>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-accent">
                Ôn lại riêng các câu sai
              </span>
              <p className="mt-0.5 text-xs text-muted">
                Câu {reviewIdx + 1} / {reviewDeck.length} • Đã làm {doneCount}/{reviewDeck.length} (Đúng {correctInSession})
              </p>
            </div>
            <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-semibold text-muted">
              Chương {q.chapterId}
            </span>
          </div>

          <h3 className="text-base font-semibold leading-relaxed text-ink sm:text-lg">
            {q.question}
          </h3>

          <div className="mt-5 space-y-2.5">
            {q.options.map((optText, optIdx) => {
              const isSelected = selected === optIdx;
              const isCorrectOpt = optIdx === q.correctIndex;

              let cardCls =
                'border-line bg-canvas text-ink hover:border-accent/50 hover:bg-subtle/60';
              let badgeCls = 'border-line bg-surface text-muted';

              if (answered) {
                if (isCorrectOpt) {
                  cardCls = 'border-success bg-success-soft/75 font-medium text-ink';
                  badgeCls = 'border-success bg-success text-white';
                } else if (isSelected) {
                  cardCls = 'border-danger bg-danger-soft/75 text-ink';
                  badgeCls = 'border-danger bg-danger text-white';
                } else {
                  cardCls = 'border-line/70 bg-canvas/50 text-muted';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleReviewSelect(q, optIdx)}
                  className={`flex w-full items-start gap-3.5 rounded-xl border p-3.5 text-left text-sm leading-relaxed transition sm:text-[15px] ${cardCls}`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${badgeCls}`}
                  >
                    {OPTION_LABELS[optIdx]}
                  </span>
                  <span className="flex-1">{optText}</span>
                  {answered && isCorrectOpt && (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                  )}
                  {answered && isSelected && !isCorrectOpt && (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <>
              {isCorrect && autoRemoveOnCorrect && (
                <div className="mt-3 rounded-xl border border-success/30 bg-success-soft/70 px-3.5 py-2 text-xs font-medium text-success">
                  Tuyệt vời! Câu này đã được đánh dấu đã thuộc và gỡ khỏi Sổ tay câu sai.
                </div>
              )}
              <ExplanationCard explanation={q.explanation} isCorrect={isCorrect} />
            </>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
            <button
              type="button"
              disabled={reviewIdx === 0}
              onClick={() => setReviewIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Câu trước</span>
            </button>

            {reviewIdx < reviewDeck.length - 1 ? (
              <button
                type="button"
                onClick={() => setReviewIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-surface hover:opacity-90"
              >
                <span>Câu tiếp</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setReviewDeck(null)}
                className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink hover:opacity-90"
              >
                Hoàn tất phiên ôn tập
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ================= MAIN NOTEBOOK & ANALYTICS VIEW =================
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Module 4 • Khắc phục lỗ hổng kiến thức
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-ink">
            Sổ tay câu sai & Thống kê tiến độ
          </h2>
          <p className="text-sm text-muted">
            Mọi câu làm sai trong Luyện đề và Thi thử được tự động lưu vào trình duyệt (localStorage) để bạn tập trung ôn kỹ lại.
          </p>
        </div>

        {(overallStats.total > 0 || wrongItems.length > 0 || examHistory.length > 0) && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Đặt lại toàn bộ thống kê, lịch sử thi và sổ tay câu sai?')) {
                onResetAllStats();
              }
            }}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-muted hover:border-danger/40 hover:text-danger sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Xóa toàn bộ dữ liệu học</span>
          </button>
        )}
      </header>

      {/* Top KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Tổng lượt câu đã làm</p>
          <p className="mt-1.5 text-2xl font-bold text-ink">{overallStats.total}</p>
          <p className="mt-1 text-xs text-muted">
            Đúng {overallStats.totalCorrect} • Sai {overallStats.totalWrong}
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Tỷ lệ chính xác chung</p>
          <p className="mt-1.5 text-2xl font-bold text-accent">
            {overallStats.total > 0 ? `${overallStats.accuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-muted">Tính trên tất cả các chương</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Câu đang lưu trong Sổ tay</p>
          <p className="mt-1.5 text-2xl font-bold text-danger">{wrongItems.length}</p>
          <p className="mt-1 text-xs text-muted">Sẵn sàng để ôn lại riêng</p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs font-medium text-muted">Số đề thi thử đã nộp</p>
          <p className="mt-1.5 text-2xl font-bold text-ink">{examHistory.length}</p>
          <p className="mt-1 text-xs text-muted">
            {examHistory.length > 0
              ? `Cao nhất: ${Math.max(...examHistory.map((e) => e.score10))} / 10`
              : 'Chưa có bài thi thử'}
          </p>
        </div>
      </div>

      {/* Per-Chapter Accuracy Stats */}
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-accent" />
          <h3 className="text-base font-bold text-ink">
            Tỷ lệ đúng / sai theo từng chương (Chương 1 – 7)
          </h3>
        </div>

        <div className="space-y-3.5">
          {CHAPTERS.map((ch) => {
            const st = chapterStats[ch.id] || { correct: 0, wrong: 0 };
            const total = st.correct + st.wrong;
            const correctPct = total > 0 ? Math.round((st.correct / total) * 100) : 0;
            const wrongPct = total > 0 ? 100 - correctPct : 0;

            return (
              <div
                key={ch.id}
                className="rounded-xl border border-line/80 bg-canvas p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink">{ch.shortLabel}</span>
                    <span className="text-muted">{ch.title}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {total > 0 ? (
                      <span className="font-semibold text-ink">
                        <span className="text-success">{st.correct} đúng</span> /{' '}
                        <span className="text-danger">{st.wrong} sai</span> ({correctPct}%)
                      </span>
                    ) : (
                      <span className="text-muted">
                        {ch.hasData ? 'Chưa làm câu nào' : 'Đang cập nhật'}
                      </span>
                    )}
                    {ch.hasData && (
                      <button
                        type="button"
                        onClick={() => onGoToPractice(ch.id)}
                        className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-accent hover:bg-accent-soft"
                      >
                        Luyện tập
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-subtle">
                  {total > 0 && (
                    <>
                      <div
                        className="h-full bg-success transition-all"
                        style={{ width: `${correctPct}%` }}
                      />
                      <div
                        className="h-full bg-danger/80 transition-all"
                        style={{ width: `${wrongPct}%` }}
                      />
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Mock Exam History */}
      {examHistory.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="mb-3.5 flex items-center gap-2">
            <Award className="h-4 w-4 text-accent" />
            <h3 className="text-base font-bold text-ink">Lịch sử thi thử gần đây</h3>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {examHistory.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3"
              >
                <div>
                  <p className="text-xs text-muted">
                    {new Date(item.date).toLocaleString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink">
                    Đúng {item.correctCount}/{item.total} • {formatTime(item.timeSpent)}
                  </p>
                </div>
                <span className="rounded-xl bg-accent-soft px-3 py-1.5 text-sm font-bold text-accent">
                  {item.score10}đ
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Wrong Questions Notebook */}
      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-danger" />
            <h3 className="text-base font-bold text-ink">
              Sổ tay câu sai ({wrongItems.length} câu)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {wrongItems.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => startWrongReview(filteredWrongItems)}
                  disabled={filteredWrongItems.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-ink shadow-sm transition hover:opacity-90 disabled:opacity-45"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>
                    Ôn lại riêng các câu sai ({filteredWrongItems.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Xóa toàn bộ câu hỏi trong Sổ tay câu sai?')) {
                      onClearAllWrong();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3 py-2.5 text-xs font-semibold text-muted hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa hết</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Filter by chapter */}
        {wrongItems.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterChapter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterChapter === 'all'
                  ? 'bg-ink text-surface'
                  : 'bg-subtle text-muted hover:text-ink'
              }`}
            >
              Tất cả ({wrongItems.length})
            </button>
            {CHAPTERS.filter((c) => c.hasData).map((ch) => {
              const count = wrongItems.filter((w) => w.chapterId === ch.id).length;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setFilterChapter(String(ch.id))}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filterChapter === String(ch.id)
                      ? 'bg-ink text-surface'
                      : 'bg-subtle text-muted hover:text-ink'
                  }`}
                >
                  {ch.shortLabel} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* List of wrong questions */}
        {filteredWrongItems.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-canvas p-8 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-success" />
            <h4 className="mt-3 text-sm font-bold text-ink">
              {wrongItems.length === 0
                ? 'Sổ tay câu sai hiện đang trống!'
                : 'Không có câu sai nào trong chương này.'}
            </h4>
            <p className="mx-auto mt-1 max-w-md text-xs text-muted">
              Khi bạn làm sai bất kỳ câu nào ở mục Luyện đề theo chương hoặc Thi thử 40 câu, câu đó sẽ tự động xuất hiện tại đây kèm đầy đủ giải thích.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredWrongItems.map((item) => {
              const q = item.questionData;
              const isOpen = expandedId === q.id;
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-line bg-canvas transition"
                >
                  <div className="flex items-start justify-between gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : q.id)}
                      className="flex-1 text-left"
                    >
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="rounded-md bg-subtle px-2 py-0.5 text-ink">
                          Chương {q.chapterId}
                        </span>
                        <span className="rounded-md bg-danger-soft px-2 py-0.5 text-danger">
                          Sai {item.wrongCount} lần
                        </span>
                      </div>
                      <p className="text-sm font-semibold leading-relaxed text-ink">
                        {q.question}
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onRemoveWrongQuestion(q.id)}
                        title="Đánh dấu đã thuộc và xóa khỏi sổ tay"
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-muted hover:border-success/40 hover:text-success"
                      >
                        Đã thuộc
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : q.id)}
                        className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink"
                        aria-label="Mở rộng giải thích"
                      >
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-line bg-surface/60 px-4 pb-4 pt-3">
                      <div className="space-y-2 text-xs">
                        <div className="rounded-lg border border-success/30 bg-success-soft/70 p-2.5 text-ink">
                          <strong className="text-success">Đáp án đúng: </strong>
                          {q.options[q.correctIndex]}
                        </div>
                        {item.lastWrongOptionText && (
                          <div className="rounded-lg border border-danger/25 bg-danger-soft/60 p-2.5 text-ink">
                            <strong className="text-danger">Lần sai gần nhất chọn: </strong>
                            {item.lastWrongOptionText}
                          </div>
                        )}
                      </div>
                      <ExplanationCard explanation={q.explanation} compact />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
