import React from 'react';
import { Lightbulb, AlertTriangle, BookOpenCheck } from 'lucide-react';

export default function ExplanationCard({ explanation, isCorrect, compact = false }) {
  if (!explanation) return null;

  return (
    <div
      className={`mt-4 rounded-xl border border-line bg-subtle/60 ${
        compact ? 'p-4' : 'p-5'
      } transition-all`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">
          Phân tích chi tiết câu hỏi
        </span>
        {typeof isCorrect === 'boolean' && (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isCorrect
                ? 'bg-success-soft text-success border border-success/25'
                : 'bg-danger-soft text-danger border border-danger/25'
            }`}
          >
            {isCorrect ? 'Chính xác' : 'Cần ôn lại — Đã lưu Sổ tay câu sai'}
          </span>
        )}
      </div>

      <div className="space-y-3.5 text-sm leading-relaxed">
        {/* 1. Giải thích logic */}
        <div className="rounded-lg border border-line/80 bg-surface p-3.5 border-l-4 border-l-success">
          <div className="mb-1 flex items-center gap-2 font-semibold text-ink">
            <Lightbulb className="h-4 w-4 shrink-0 text-success" />
            <span>Giải thích logic</span>
          </div>
          <p className="text-ink/90">{explanation.logic}</p>
        </div>

        {/* 2. Cảnh báo bẫy đề thi */}
        <div className="rounded-lg border border-line/80 bg-surface p-3.5 border-l-4 border-l-warn">
          <div className="mb-1 flex items-center gap-2 font-semibold text-ink">
            <AlertTriangle className="h-4 w-4 shrink-0 text-warn" />
            <span>Cảnh báo bẫy đề thi</span>
          </div>
          <p className="text-ink/90">{explanation.examTrap}</p>
        </div>

        {/* 3. Kiến thức mở rộng */}
        <div className="rounded-lg border border-line/80 bg-surface p-3.5 border-l-4 border-l-accent">
          <div className="mb-1 flex items-center gap-2 font-semibold text-ink">
            <BookOpenCheck className="h-4 w-4 shrink-0 text-accent" />
            <span>Kiến thức mở rộng</span>
          </div>
          <p className="text-ink/90">{explanation.extendedKnowledge}</p>
        </div>
      </div>
    </div>
  );
}
