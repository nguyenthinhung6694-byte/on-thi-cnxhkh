import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, GraduationCap } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ThemeSwitcher from './components/ThemeSwitcher';
import TheoryModule from './modules/TheoryModule';
import PracticeModule from './modules/PracticeModule';
import MockExamModule from './modules/MockExamModule';
import MistakesModule from './modules/MistakesModule';
import {
  createInitialChapterStats,
  loadStudyData,
  loadTheme,
  persistStudyData,
  resetStoredStudyData,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [activeModule, setActiveModule] = useState('theory');
  const [practiceChapterId, setPracticeChapterId] = useState(1);
  const [theme, setTheme] = useState(() => loadTheme());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [studyData, setStudyData] = useState(() => loadStudyData());

  // Apply data-theme attribute to document root & save to localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  // Persist studyData changes to localStorage
  useEffect(() => {
    persistStudyData(studyData);
  }, [studyData]);

  // Record a single question attempt (from Practice or Wrong-question Review)
  const handleRecordAnswer = useCallback((question, isCorrect, selectedOptionText) => {
    setStudyData((prev) => {
      const chId = question.chapterId;
      const prevCh = prev.chapterStats[chId] || { correct: 0, wrong: 0 };
      const nextChapterStats = {
        ...prev.chapterStats,
        [chId]: {
          correct: prevCh.correct + (isCorrect ? 1 : 0),
          wrong: prevCh.wrong + (isCorrect ? 0 : 1),
        },
      };

      let nextWrongBook = prev.wrongBook;
      if (!isCorrect) {
        const existing = prev.wrongBook[question.id];
        nextWrongBook = {
          ...prev.wrongBook,
          [question.id]: {
            questionId: question.id,
            chapterId: chId,
            wrongCount: (existing?.wrongCount || 0) + 1,
            lastWrongOptionText: selectedOptionText,
            updatedAt: Date.now(),
          },
        };
      }

      return {
        ...prev,
        chapterStats: nextChapterStats,
        wrongBook: nextWrongBook,
      };
    });
  }, []);

  // Batch record results when submitting a 40-question Mock Exam
  const handleSubmitExamResults = useCallback(({ outcomes, historyEntry }) => {
    setStudyData((prev) => {
      const nextChapterStats = { ...prev.chapterStats };
      const nextWrongBook = { ...prev.wrongBook };

      outcomes.forEach(({ question, isCorrect, selectedOptionText }) => {
        const chId = question.chapterId;
        const curr = nextChapterStats[chId] || { correct: 0, wrong: 0 };
        nextChapterStats[chId] = {
          correct: curr.correct + (isCorrect ? 1 : 0),
          wrong: curr.wrong + (isCorrect ? 0 : 1),
        };

        if (!isCorrect) {
          const existing = nextWrongBook[question.id];
          nextWrongBook[question.id] = {
            questionId: question.id,
            chapterId: chId,
            wrongCount: (existing?.wrongCount || 0) + 1,
            lastWrongOptionText: selectedOptionText,
            updatedAt: Date.now(),
          };
        }
      });

      const nextHistory = [historyEntry, ...prev.examHistory].slice(0, 20);

      return {
        chapterStats: nextChapterStats,
        wrongBook: nextWrongBook,
        examHistory: nextHistory,
      };
    });
  }, []);

  const handleRemoveWrongQuestion = useCallback((questionId) => {
    setStudyData((prev) => {
      const nextWrongBook = { ...prev.wrongBook };
      delete nextWrongBook[questionId];
      return { ...prev, wrongBook: nextWrongBook };
    });
  }, []);

  const handleClearAllWrong = useCallback(() => {
    setStudyData((prev) => ({ ...prev, wrongBook: {} }));
  }, []);

  const handleResetAllStats = useCallback(() => {
    resetStoredStudyData();
    setStudyData({
      chapterStats: createInitialChapterStats(),
      wrongBook: {},
      examHistory: [],
    });
  }, []);

  const handleGoToPractice = useCallback((chapterId) => {
    setPracticeChapterId(chapterId);
    setActiveModule('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const wrongCount = useMemo(
    () => Object.keys(studyData.wrongBook).length,
    [studyData.wrongBook]
  );

  const totalAnswered = useMemo(
    () =>
      Object.values(studyData.chapterStats).reduce(
        (acc, st) => acc + (st.correct || 0) + (st.wrong || 0),
        0
      ),
    [studyData.chapterStats]
  );

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={(mod) => {
          setActiveModule(mod);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        theme={theme}
        onChangeTheme={setTheme}
        wrongCount={wrongCount}
        totalAnswered={totalAnswered}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-line bg-canvas p-2 text-ink"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-accent" />
              <span className="text-sm font-bold text-ink">Ôn thi CNXHKH</span>
            </div>
          </div>

          <div className="w-32">
            <ThemeSwitcher theme={theme} onChangeTheme={setTheme} compact />
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {activeModule === 'theory' && (
            <TheoryModule onGoToPractice={handleGoToPractice} />
          )}

          {activeModule === 'practice' && (
            <PracticeModule
              initialChapterId={practiceChapterId}
              chapterStats={studyData.chapterStats}
              onRecordAnswer={handleRecordAnswer}
            />
          )}

          {activeModule === 'exam' && (
            <MockExamModule
              onSubmitExamResults={handleSubmitExamResults}
              onGoToMistakes={() => {
                setActiveModule('mistakes');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeModule === 'mistakes' && (
            <MistakesModule
              chapterStats={studyData.chapterStats}
              wrongBook={studyData.wrongBook}
              examHistory={studyData.examHistory}
              onRecordAnswer={handleRecordAnswer}
              onRemoveWrongQuestion={handleRemoveWrongQuestion}
              onClearAllWrong={handleClearAllWrong}
              onResetAllStats={handleResetAllStats}
              onGoToPractice={handleGoToPractice}
            />
          )}
        </main>
      </div>
    </div>
  );
}
