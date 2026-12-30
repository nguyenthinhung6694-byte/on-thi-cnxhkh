import React, { useMemo, useState } from 'react';
import {
  Search,
  X,
  BookOpen,
  AlertTriangle,
  Quote,
  CheckCircle2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { CHAPTERS } from '../data/chapters';
import HighlightText from '../components/HighlightText';

const TABS = [
  { id: 'coreKnowledge', label: 'Kiến thức cốt lõi', icon: BookOpen },
  { id: 'keywordsAndTraps', label: 'Từ khóa & Bẫy trắc nghiệm', icon: AlertTriangle },
  { id: 'quotesAndWorks', label: 'Câu nói kinh điển & Tác phẩm', icon: Quote },
];

export default function TheoryModule({ onGoToPractice }) {
  const [selectedChapterId, setSelectedChapterId] = useState(1);
  const [activeTab, setActiveTab] = useState('coreKnowledge');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAllChapters, setSearchAllChapters] = useState(false);

  const chapter = CHAPTERS.find((c) => c.id === selectedChapterId) || CHAPTERS[0];
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Filter content inside the current chapter
  const filteredCurrent = useMemo(() => {
    if (!chapter.theory) {
      return { coreKnowledge: [], keywordsAndTraps: [], quotesAndWorks: [] };
    }
    if (!normalizedQuery) {
      return chapter.theory;
    }

    const matchStr = (str) => String(str || '').toLowerCase().includes(normalizedQuery);

    return {
      coreKnowledge: chapter.theory.coreKnowledge.filter(
        (item) =>
          matchStr(item.title) ||
          matchStr(item.summary) ||
          item.points.some((p) => matchStr(p))
      ),
      keywordsAndTraps: chapter.theory.keywordsAndTraps.filter(
        (item) =>
          matchStr(item.keyword) ||
          matchStr(item.correctHint) ||
          matchStr(item.trapWarning)
      ),
      quotesAndWorks: chapter.theory.quotesAndWorks.filter(
        (item) =>
          matchStr(item.work) ||
          matchStr(item.author) ||
          matchStr(item.quote) ||
          matchStr(item.significance)
      ),
    };
  }, [chapter, normalizedQuery]);

  // Global search across all chapters when searchAllChapters is enabled
  const globalMatches = useMemo(() => {
    if (!normalizedQuery || !searchAllChapters) return [];
    const results = [];
    const matchStr = (str) => String(str || '').toLowerCase().includes(normalizedQuery);

    CHAPTERS.forEach((ch) => {
      if (!ch.theory) return;

      ch.theory.coreKnowledge.forEach((item) => {
        if (
          matchStr(item.title) ||
          matchStr(item.summary) ||
          item.points.some((p) => matchStr(p))
        ) {
          results.push({
            id: `${ch.id}-${item.id}`,
            chapterId: ch.id,
            chapterLabel: ch.shortLabel,
            tabId: 'coreKnowledge',
            tabLabel: 'Kiến thức cốt lõi',
            title: item.title,
            snippet:
              item.points.find((p) => matchStr(p)) || item.summary,
          });
        }
      });

      ch.theory.keywordsAndTraps.forEach((item) => {
        if (
          matchStr(item.keyword) ||
          matchStr(item.correctHint) ||
          matchStr(item.trapWarning)
        ) {
          results.push({
            id: `${ch.id}-${item.id}`,
            chapterId: ch.id,
            chapterLabel: ch.shortLabel,
            tabId: 'keywordsAndTraps',
            tabLabel: 'Từ khóa & Bẫy',
            title: item.keyword,
            snippet: `${item.correctHint} — ${item.trapWarning}`,
          });
        }
      });

      ch.theory.quotesAndWorks.forEach((item) => {
        if (
          matchStr(item.work) ||
          matchStr(item.author) ||
          matchStr(item.quote) ||
          matchStr(item.significance)
        ) {
          results.push({
            id: `${ch.id}-${item.id}`,
            chapterId: ch.id,
            chapterLabel: ch.shortLabel,
            tabId: 'quotesAndWorks',
            tabLabel: 'Kinh điển & Tác phẩm',
            title: `${item.work} (${item.author})`,
            snippet: item.quote,
          });
        }
      });
    });

    return results;
  }, [normalizedQuery, searchAllChapters]);

  const handleJumpToResult = (res) => {
    setSelectedChapterId(res.chapterId);
    setActiveTab(res.tabId);
    setSearchAllChapters(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Module 1 • Học hiểu & Ghi nhớ nhanh
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-ink">
          Ôn Lý thuyết & Mẹo giải trắc nghiệm
        </h2>
        <p className="text-sm text-muted">
          Hệ thống hóa 7 chương CNXHKH theo 3 góc nhìn: kiến thức cốt lõi, từ khóa tránh bẫy đề thi và trích dẫn tác phẩm kinh điển.
        </p>
      </header>

      {/* Quick Keyword Search Bar */}
      <div className="rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh từ khóa (VD: 1848, phát kiến, Đảng Cộng sản, trung lưu hóa, Lênin...)"
              className="w-full rounded-xl border border-line bg-canvas py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-subtle hover:text-ink"
                aria-label="Xóa từ khóa"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSearchAllChapters((v) => !v)}
            className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all ${
              searchAllChapters
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-line bg-subtle/60 text-muted hover:text-ink'
            }`}
          >
            {searchAllChapters ? 'Đang tìm: Toàn bộ 7 chương' : 'Tìm trong chương này'}
          </button>
        </div>

        {/* Global Search Results Dropdown */}
        {normalizedQuery && searchAllChapters && (
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>
                Tìm thấy <strong className="text-ink">{globalMatches.length}</strong> kết quả trên toàn bộ dữ liệu hiện có
              </span>
            </div>
            {globalMatches.length === 0 ? (
              <p className="rounded-xl bg-subtle/60 p-4 text-center text-sm text-muted">
                Không tìm thấy nội dung chứa "{searchQuery}". Thử từ khóa ngắn hơn (ví dụ: "Lênin", "công nghiệp", "1848").
              </p>
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {globalMatches.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => handleJumpToResult(res)}
                    className="block w-full rounded-xl border border-line bg-canvas p-3 text-left transition hover:border-accent/50 hover:bg-subtle/50"
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="rounded-md bg-accent-soft px-2 py-0.5 text-accent">
                        {res.chapterLabel}
                      </span>
                      <span className="rounded-md bg-subtle px-2 py-0.5 text-muted">
                        {res.tabLabel}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      <HighlightText text={res.title} query={searchQuery} />
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">
                      <HighlightText text={res.snippet} query={searchQuery} />
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chapter Selector (Chương 1 -> Chương 7) */}
      <section aria-label="Chọn chương">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {CHAPTERS.map((ch) => {
            const active = ch.id === selectedChapterId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedChapterId(ch.id)}
                className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'border-accent bg-accent text-accent-ink shadow-sm'
                    : 'border-line bg-surface text-ink hover:border-accent/40 hover:bg-subtle/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-bold">{ch.shortLabel}</span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      ch.hasData
                        ? active
                          ? 'bg-accent-ink'
                          : 'bg-success'
                        : active
                        ? 'bg-accent-ink/40'
                        : 'bg-line'
                    }`}
                    title={ch.hasData ? 'Đã có dữ liệu đầy đủ' : 'Đang cập nhật dữ liệu'}
                  />
                </div>
                <span
                  className={`mt-1 line-clamp-1 text-[11px] ${
                    active ? 'text-accent-ink/85' : 'text-muted'
                  }`}
                >
                  {ch.title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Chapter Banner */}
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="rounded-md bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent">
                {chapter.shortLabel}
              </span>
              <span className="text-xs text-muted">
                {chapter.hasData
                  ? `${chapter.questions.length} câu trắc nghiệm đi kèm`
                  : 'Dữ liệu mẫu sẽ được bổ sung tiếp'}
              </span>
            </div>
            <h3 className="text-xl font-bold text-ink">{chapter.title}</h3>
            <p className="mt-1 text-sm text-muted">{chapter.subtitle}</p>
          </div>

          {chapter.hasData && (
            <button
              type="button"
              onClick={() => onGoToPractice(chapter.id)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-ink transition hover:opacity-90"
            >
              <span>Luyện đề {chapter.shortLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* 3 Tabs inside chapter */}
        {chapter.hasData && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              const count = filteredCurrent[id]?.length ?? 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    active
                      ? 'bg-accent-soft text-accent ring-1 ring-accent/30'
                      : 'bg-subtle/60 text-muted hover:bg-subtle hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      active ? 'bg-accent text-accent-ink' : 'bg-surface text-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Tab Content */}
      {!chapter.hasData ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <Clock className="mx-auto h-9 w-9 text-muted" />
          <h4 className="mt-3 text-base font-bold text-ink">
            {chapter.shortLabel}: {chapter.title} — Đang cập nhật dữ liệu
          </h4>
          <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
            Phiên bản kiểm thử hiện tại đã có đầy đủ dữ liệu mẫu cho <strong>Chương 1</strong> và <strong>Chương 2</strong> (lý thuyết 3 tab + 44 câu trắc nghiệm kèm giải thích chi tiết). Cấu trúc 7 chương đã sẵn sàng để nạp tiếp dữ liệu Chương 3 – 7.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedChapterId(1)}
              className="rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50"
            >
              Xem Chương 1
            </button>
            <button
              type="button"
              onClick={() => setSelectedChapterId(2)}
              className="rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:border-accent/50"
            >
              Xem Chương 2
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* TAB 1: Kiến thức cốt lõi */}
          {activeTab === 'coreKnowledge' &&
            (filteredCurrent.coreKnowledge.length === 0 ? (
              <EmptySearchState query={searchQuery} onClear={() => setSearchQuery('')} />
            ) : (
              filteredCurrent.coreKnowledge.map((section) => (
                <article
                  key={section.id}
                  className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
                >
                  <h4 className="text-base font-bold text-ink sm:text-lg">
                    <HighlightText text={section.title} query={searchQuery} />
                  </h4>
                  <p className="mt-1.5 text-sm italic text-muted">
                    <HighlightText text={section.summary} query={searchQuery} />
                  </p>
                  <ul className="mt-4 space-y-3 border-t border-line/70 pt-4">
                    {section.points.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-[15px] leading-7 text-ink/90"
                      >
                        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>
                          <HighlightText text={point} query={searchQuery} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))
            ))}

          {/* TAB 2: Từ khóa & Bẫy trắc nghiệm */}
          {activeTab === 'keywordsAndTraps' &&
            (filteredCurrent.keywordsAndTraps.length === 0 ? (
              <EmptySearchState query={searchQuery} onClear={() => setSearchQuery('')} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredCurrent.keywordsAndTraps.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5"
                  >
                    <div>
                      <span className="inline-block rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                        Từ khóa nhận diện
                      </span>
                      <h4 className="mt-2.5 text-base font-bold leading-snug text-ink">
                        <HighlightText text={item.keyword} query={searchQuery} />
                      </h4>

                      <div className="mt-3.5 rounded-xl border border-success/25 bg-success-soft/60 p-3.5">
                        <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-success">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Chốt đáp án đúng</span>
                        </div>
                        <p className="text-sm leading-relaxed text-ink/90">
                          <HighlightText text={item.correctHint} query={searchQuery} />
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-xl border border-warn/30 bg-warn-soft/60 p-3.5">
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-warn">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Cảnh báo bẫy đề thi</span>
                      </div>
                      <p className="text-sm leading-relaxed text-ink/90">
                        <HighlightText text={item.trapWarning} query={searchQuery} />
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {/* TAB 3: Câu nói kinh điển & Tác phẩm */}
          {activeTab === 'quotesAndWorks' &&
            (filteredCurrent.quotesAndWorks.length === 0 ? (
              <EmptySearchState query={searchQuery} onClear={() => setSearchQuery('')} />
            ) : (
              filteredCurrent.quotesAndWorks.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-bold text-ink">
                      <HighlightText text={item.work} query={searchQuery} />
                    </span>
                    <span className="text-xs font-semibold text-accent">
                      — <HighlightText text={item.author} query={searchQuery} />
                    </span>
                  </div>

                  <blockquote className="mt-4 border-l-4 border-accent pl-4 font-serif text-base italic leading-relaxed text-ink sm:text-lg">
                    “<HighlightText text={item.quote} query={searchQuery} />”
                  </blockquote>

                  <p className="mt-4 rounded-xl bg-subtle/60 p-3.5 text-sm leading-relaxed text-ink/85">
                    <strong className="font-semibold text-ink">Ý nghĩa & Góc ra đề: </strong>
                    <HighlightText text={item.significance} query={searchQuery} />
                  </p>
                </article>
              ))
            ))}
        </div>
      )}
    </div>
  );
}

function EmptySearchState({ query, onClear }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
      <p className="text-sm text-muted">
        Không tìm thấy mục nào khớp với từ khóa <strong className="text-ink">"{query}"</strong> trong tab này.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-3 rounded-xl bg-subtle px-4 py-2 text-xs font-semibold text-ink hover:bg-line/50"
      >
        Xóa bộ lọc tìm kiếm
      </button>
    </div>
  );
}
