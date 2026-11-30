import React, { useState, useMemo } from 'react';
import { Novel } from '../types/novel';
import {
  Plus,
  BookOpen,
  ArrowRight,
  Trash2,
  Search,
  Sparkles,
  BookMarked,
  Layers,
  X
} from 'lucide-react';

interface LibraryViewProps {
  novels: Novel[];
  currentNovel: Novel | null;
  onSelectNovel: (novelId: string) => void;
  onOpenImport: () => void;
  onDeleteNovel?: (novelId: string) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  novels,
  currentNovel,
  onSelectNovel,
  onOpenImport,
  onDeleteNovel
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');

  // Compute unique genres
  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    novels.forEach((n) => {
      if (n.genre) set.add(n.genre.toLowerCase());
    });
    return Array.from(set);
  }, [novels]);

  // Filter novels by search and genre
  const filteredNovels = useMemo(() => {
    return novels.filter((n) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        (n.translatedTitle && n.translatedTitle.toLowerCase().includes(q)) ||
        (n.author && n.author.toLowerCase().includes(q));

      const matchesGenre =
        selectedGenre === 'all' ||
        (n.genre && n.genre.toLowerCase() === selectedGenre);

      return matchesSearch && matchesGenre;
    });
  }, [novels, searchQuery, selectedGenre]);

  const totalChapters = useMemo(() => {
    return novels.reduce((acc, n) => acc + (n.chapterIds?.length || 0), 0);
  }, [novels]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-36 text-slate-100 select-none">
      
      {/* ── Top Header & Stats ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-slate-100 via-slate-200 to-amber-200 bg-clip-text text-transparent">
              Your Library
            </h1>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {novels.length} {novels.length === 1 ? 'Book' : 'Books'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {totalChapters.toLocaleString()} total chapters translated & indexed
          </p>
        </div>

        <button
          onClick={onOpenImport}
          className="self-start sm:self-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs sm:text-sm shadow-xl shadow-amber-500/20 flex items-center gap-2 transition touch-active transform active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add New Novel</span>
        </button>
      </div>

      {/* ── Search & Filter Bar ── */}
      {novels.length > 0 && (
        <div className="mb-8 space-y-3">
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search titles, author, or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-[#14161f]/80 backdrop-blur-md border border-white/[0.08] text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 transition"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Genre Filter Pills */}
          {availableGenres.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => setSelectedGenre('all')}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition whitespace-nowrap touch-active ${
                  selectedGenre === 'all'
                    ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                    : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 hover:bg-white/[0.08] border border-white/[0.06]'
                }`}
              >
                All Genres
              </button>
              {availableGenres.map((g) => (
                <button
                  key={g}
                  onClick={() => setSelectedGenre(g)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold capitalize transition whitespace-nowrap touch-active ${
                    selectedGenre === g
                      ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20'
                      : 'bg-white/[0.04] text-slate-400 hover:text-slate-200 hover:bg-white/[0.08] border border-white/[0.06]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Empty State ── */}
      {novels.length === 0 ? (
        <div className="text-center py-24 max-w-md mx-auto animate-in fade-in zoom-in-95">
          <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-5 shadow-2xl shadow-amber-500/10">
            <BookOpen className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-100">Your library is currently empty</h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-2 mb-6 leading-relaxed">
            Import any web novel by pasting a chapter URL from Chinese mirror sites or upload raw text files.
          </p>
          <button
            onClick={onOpenImport}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs sm:text-sm transition shadow-xl shadow-amber-500/25 touch-active"
          >
            + Add Your First Novel
          </button>
        </div>
      ) : filteredNovels.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-sm">No novels match "{searchQuery}"</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedGenre('all');
            }}
            className="mt-3 text-xs text-amber-400 font-bold hover:underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6 animate-in fade-in">
          {filteredNovels.map((n) => {
            const isSelected = currentNovel?.id === n.id;
            return (
              <div
                key={n.id}
                onClick={() => onSelectNovel(n.id)}
                className={`group relative rounded-3xl bg-[#12141c] border overflow-hidden cursor-pointer transition-all duration-300 flex flex-col justify-between hover:shadow-2xl hover:shadow-amber-500/10 hover:border-amber-500/50 hover:-translate-y-1.5 touch-active ${
                  isSelected
                    ? 'border-amber-500 ring-2 ring-amber-500/30 shadow-lg shadow-amber-500/10'
                    : 'border-white/[0.08]'
                }`}
              >
                {/* ── Book Cover Art Box ── */}
                <div className="aspect-[3/4] w-full bg-gradient-to-br from-[#1a1d28] via-[#12141c] to-[#0c0d12] flex flex-col justify-between p-3.5 relative overflow-hidden">
                  {/* Subtle Book Spine Highlight */}
                  <div className="absolute top-0 bottom-0 left-0 w-2.5 bg-gradient-to-r from-black/40 via-white/5 to-transparent pointer-events-none" />

                  {/* Ambient Lighting Glow */}
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/15 via-transparent to-transparent pointer-events-none" />

                  {/* Top Header Tag */}
                  <div className="flex items-center justify-between z-10">
                    <span className="text-[9px] uppercase tracking-widest font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25">
                      {n.genre || 'Novel'}
                    </span>
                    {isSelected && (
                      <span className="flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                      </span>
                    )}
                  </div>

                  {/* Embossed Chinese Title Centerpiece */}
                  <div className="my-auto py-2 text-center z-10 px-1">
                    <span className="font-chinese text-2xl sm:text-3xl font-black text-amber-400 block tracking-wider drop-shadow-[0_2px_10px_rgba(245,158,11,0.35)] transform group-hover:scale-105 transition-transform duration-300">
                      {n.title.slice(0, 4)}
                    </span>
                    <p className="text-[11px] sm:text-xs font-bold text-slate-100 mt-1.5 line-clamp-2 leading-snug drop-shadow-sm">
                      {n.translatedTitle || n.title}
                    </p>
                  </div>

                  {/* Bottom Stats */}
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono z-10 pt-1 border-t border-white/[0.06]">
                    <span>{n.chapterIds?.length || 0} Chs</span>
                    <span className="text-amber-400/90 font-sans font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Read</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </span>
                  </div>
                </div>

                {/* ── Card Body Info ── */}
                <div className="p-3 sm:p-3.5 bg-[#0e1017] border-t border-white/[0.06] flex flex-col justify-between flex-1">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-slate-200 truncate group-hover:text-amber-300 transition-colors">
                      {n.translatedTitle || n.title}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 font-chinese truncate mt-0.5">
                      {n.title} · {n.author || 'Author Unknown'}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.04]">
                    <span className="text-[10px] text-emerald-400/90 font-medium">
                      Indexed
                    </span>

                    {onDeleteNovel && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Remove novel "${n.translatedTitle || n.title}" from library?`)) {
                            onDeleteNovel(n.id);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 rounded-lg hover:bg-white/[0.06] transition"
                        title="Delete novel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
