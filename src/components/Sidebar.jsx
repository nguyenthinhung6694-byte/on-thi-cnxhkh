import React from 'react';
import {
  BookOpen,
  ListChecks,
  Timer,
  NotebookPen,
  GraduationCap,
  X,
} from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';

export const NAV_ITEMS = [
  {
    id: 'theory',
    label: 'Ôn Lý thuyết & Mẹo giải',
    shortDesc: 'Chương 1 – 7 • 3 tab học nhanh',
    icon: BookOpen,
  },
  {
    id: 'practice',
    label: 'Luyện đề theo chương',
    shortDesc: 'Chấm điểm ngay sau mỗi câu',
    icon: ListChecks,
  },
  {
    id: 'exam',
    label: 'Thi thử 40 câu',
    shortDesc: '45 phút • Xáo trộn • Thang 10',
    icon: Timer,
  },
  {
    id: 'mistakes',
    label: 'Sổ tay câu sai & Thống kê',
    shortDesc: 'Ôn lại câu sai • Tỷ lệ đúng/sai',
    icon: NotebookPen,
  },
];

export default function Sidebar({
  activeModule,
  onSelectModule,
  theme,
  onChangeTheme,
  wrongCount,
  totalAnswered,
  mobileOpen,
  onCloseMobile,
}) {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-ink">
                Ôn thi CNXHKH
              </h1>
              <p className="text-xs text-muted">Chủ nghĩa xã hội khoa học</p>
            </div>
          </div>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink lg:hidden"
              aria-label="Đóng menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5 p-3.5" aria-label="Điều hướng chính">
          <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
            4 Module ôn luyện
          </p>
          {NAV_ITEMS.map(({ id, label, shortDesc, icon: Icon }) => {
            const active = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectModule(id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'bg-accent-soft text-accent ring-1 ring-accent/25'
                    : 'text-ink/85 hover:bg-subtle hover:text-ink'
                }`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    active ? 'text-accent' : 'text-muted group-hover:text-ink'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{label}</span>
                    {id === 'mistakes' && wrongCount > 0 && (
                      <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 py-0.5 text-[11px] font-bold text-white">
                        {wrongCount}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">{shortDesc}</p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer: Study summary + Theme Switcher */}
      <div className="space-y-3 border-t border-line p-4">
        <div className="flex items-center justify-between rounded-xl bg-subtle/80 px-3.5 py-2.5 text-xs">
          <span className="text-muted">Đã luyện</span>
          <span className="font-semibold text-ink">{totalAnswered} lượt câu</span>
        </div>

        <div>
          <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Chế độ dịu mắt
          </p>
          <ThemeSwitcher theme={theme} onChangeTheme={onChangeTheme} />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-72 shrink-0 border-r border-line lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarBody}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-line shadow-xl">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
}
