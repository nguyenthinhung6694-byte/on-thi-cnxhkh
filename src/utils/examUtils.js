/**
 * Fisher-Yates shuffle returning a new array without mutating input.
 */
export function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const META_OPTION_RE =
  /^(?:cả\s+(?:a|b|c|d|hai|ba|bốn|2|3|4)|tất\s+cả|không\s+có\s+phương\s+án|các\s+phương\s+án\s+trên|cả\s+\d)/i;

const EXPLICIT_LETTER_REF_RE = /\b(?:a\s*,\s*b|a\s+và\s+b|b\s+và\s+c|a\s*,\s*b\s*,\s*c)\b/i;

/**
 * Shuffles the answer options of a question while accurately tracking the new
 * correctIndex. Safely handles True/False (2-option) questions and pins
 * meta-options like "Tất cả đều đúng" / "Cả a, b và c" so shuffling never
 * breaks letter references.
 */
export function shuffleQuestionOptions(question) {
  const opts = question.options || [];

  // Keep 2-option Đúng/Sai questions in natural order
  if (opts.length <= 2) {
    return { ...question, options: [...opts] };
  }

  // If any option explicitly references letters like "Cả a, b và c" or "a và b",
  // keep original order so letter references stay valid.
  if (opts.some((o) => EXPLICIT_LETTER_REF_RE.test(o))) {
    return { ...question, options: [...opts] };
  }

  const indexed = opts.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
    isMeta: META_OPTION_RE.test(text.trim()),
  }));

  const normalOpts = shuffleArray(indexed.filter((item) => !item.isMeta));
  const metaOpts = indexed.filter((item) => item.isMeta);
  const combined = [...normalOpts, ...metaOpts];

  return {
    ...question,
    options: combined.map((item) => item.text),
    correctIndex: combined.findIndex((item) => item.isCorrect),
  };
}

/**
 * Generates a balanced mock exam of `totalCount` questions distributed evenly
 * across all 7 chapters (or across all currently populated chapters when only
 * mock data for Chapters 1 & 2 exists).
 * Also shuffles both question order and option order (A/B/C/D).
 */
export function generateMockExam(allQuestions, totalCount = 40) {
  const byChapter = {};
  for (let ch = 1; ch <= 7; ch += 1) {
    byChapter[ch] = shuffleArray(allQuestions.filter((q) => q.chapterId === ch));
  }

  const activeChapters = Object.keys(byChapter)
    .map(Number)
    .filter((ch) => byChapter[ch].length > 0);

  const selected = [];
  const usedIds = new Set();
  const distribution = {};
  activeChapters.forEach((ch) => {
    distribution[ch] = 0;
  });

  if (activeChapters.length === 0) {
    return { questions: [], distribution, activeChapters };
  }

  const targetTotal = Math.min(totalCount, allQuestions.length);

  // Round-robin balanced pick across all active chapters (randomizing chapter order per round)
  let remaining = targetTotal;
  while (remaining > 0) {
    let pickedInRound = false;
    const roundChapters = shuffleArray(activeChapters);

    for (const ch of roundChapters) {
      if (remaining === 0) break;
      const pool = byChapter[ch];
      const nextQ = pool.find((q) => !usedIds.has(q.id));
      if (nextQ) {
        usedIds.add(nextQ.id);
        selected.push(shuffleQuestionOptions(nextQ));
        distribution[ch] = (distribution[ch] || 0) + 1;
        remaining -= 1;
        pickedInRound = true;
      }
    }

    if (!pickedInRound) break;
  }

  return {
    questions: shuffleArray(selected),
    distribution,
    activeChapters,
  };
}

export function formatTime(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function calculateScale10(correct, total) {
  if (!total) return 0;
  return Number(((correct / total) * 10).toFixed(2));
}

export function getGradeLabel(score10) {
  if (score10 >= 9.0) return { label: 'Xuất sắc (A+)', tone: 'success' };
  if (score10 >= 8.5) return { label: 'Giỏi (A)', tone: 'success' };
  if (score10 >= 7.0) return { label: 'Khá (B)', tone: 'accent' };
  if (score10 >= 5.5) return { label: 'Trung bình khá (C)', tone: 'warn' };
  if (score10 >= 4.0) return { label: 'Trung bình (D)', tone: 'warn' };
  return { label: 'Cần ôn lại (F)', tone: 'danger' };
}

export const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];
