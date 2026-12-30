const KEYS = {
  THEME: 'cnxhkh_theme_v1',
  WRONG_BOOK: 'cnxhkh_wrong_questions_v1',
  CHAPTER_STATS: 'cnxhkh_chapter_stats_v1',
  EXAM_HISTORY: 'cnxhkh_exam_history_v1',
};

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function loadTheme() {
  const saved = localStorage.getItem(KEYS.THEME);
  if (saved === 'light' || saved === 'dark' || saved === 'grayscale') {
    return saved;
  }
  return 'light';
}

export function saveTheme(theme) {
  localStorage.setItem(KEYS.THEME, theme);
}

export function createInitialChapterStats() {
  const stats = {};
  for (let i = 1; i <= 7; i += 1) {
    stats[i] = { correct: 0, wrong: 0 };
  }
  return stats;
}

export function loadStudyData() {
  const rawStats = safeParse(localStorage.getItem(KEYS.CHAPTER_STATS), null);
  const chapterStats = { ...createInitialChapterStats(), ...(rawStats || {}) };
  const wrongBook = safeParse(localStorage.getItem(KEYS.WRONG_BOOK), {});
  const examHistory = safeParse(localStorage.getItem(KEYS.EXAM_HISTORY), []);

  return {
    chapterStats,
    wrongBook,
    examHistory,
  };
}

export function persistStudyData({ chapterStats, wrongBook, examHistory }) {
  localStorage.setItem(KEYS.CHAPTER_STATS, JSON.stringify(chapterStats));
  localStorage.setItem(KEYS.WRONG_BOOK, JSON.stringify(wrongBook));
  localStorage.setItem(KEYS.EXAM_HISTORY, JSON.stringify(examHistory));
}

export function resetStoredStudyData() {
  localStorage.removeItem(KEYS.CHAPTER_STATS);
  localStorage.removeItem(KEYS.WRONG_BOOK);
  localStorage.removeItem(KEYS.EXAM_HISTORY);
}
