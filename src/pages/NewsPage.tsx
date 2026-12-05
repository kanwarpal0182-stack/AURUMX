import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';
import type { NewsArticle } from '../shared/types.ts';

const CATEGORIES = [
  'All',
  'Gold News',
  'Silver News',
  'Commodity News',
  'Global Economy',
  'RBI Updates',
  'Inflation Updates',
  'International Market News',
  'Precious Metals Analysis',
] as const;

export const NewsPage: React.FC = () => {
  const { news } = useAurum();
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return news.filter((a) => {
      const catMatch = category === 'All' || a.category === category;
      const textMatch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [news, category, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Precious Metals News &amp; Macro Updates
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Curated bullion research, RBI policy coverage, inflation data, and global commodity dispatches.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search news headlines or sources..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-[#D4AF37] text-[#080B12]'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#111827]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-xs text-slate-500">
          No news articles match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((article) => (
            <article
              key={article.id}
              onClick={() => setActiveArticle(article)}
              className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden flex flex-col hover:border-[#D4AF37]/60 transition-colors"
            >
              <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {article.category} · {article.source} ·{' '}
                    {new Date(article.publishedAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-1.5 leading-snug">
                    {article.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#B48C17] dark:text-[#D4AF37]">
                  Read Full Dispatch
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeArticle.category} · {activeArticle.source} ·{' '}
                {new Date(activeArticle.publishedAt).toLocaleString('en-IN')}
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {activeArticle.title}
            </h2>
            <img
              src={activeArticle.imageUrl}
              alt={activeArticle.title}
              referrerPolicy="no-referrer"
              className="w-full h-56 object-cover rounded-lg"
            />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeArticle.summary}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
              {activeArticle.content}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
