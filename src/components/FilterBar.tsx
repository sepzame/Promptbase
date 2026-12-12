import React from 'react';
import { SortOption } from '../types';
import { Flame, Star, Clock, ThumbsUp, X, Filter } from 'lucide-react';

interface FilterBarProps {
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  platforms: string[];
  selectedPlatform: string;
  onSelectPlatform: (platform: string) => void;
  currentSort: SortOption;
  onSelectSort: (sort: SortOption) => void;
  activeTag?: string;
  onClearTag?: () => void;
  resultsCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
  platforms,
  selectedPlatform,
  onSelectPlatform,
  currentSort,
  onSelectSort,
  activeTag,
  onClearTag,
  resultsCount,
}) => {
  return (
    <div className="space-y-4 pt-2 pb-6">
      {/* Categories Row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none no-scrollbar">
          {categories.map((cat) => {
            const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                onClick={() => onSelectCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-neutral-100 text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Platform Quick Dropdown */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-neutral-400 shrink-0">
          <span className="text-neutral-500">Platform:</span>
          <select
            value={selectedPlatform}
            onChange={(e) => onSelectPlatform(e.target.value)}
            aria-label="Filter by target platform"
            className="bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-500/50 cursor-pointer"
          >
            {platforms.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Secondary Bar: Active Filters, Platform Mobile, and Sort Options */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-900">
        <div className="flex items-center gap-3 text-xs text-neutral-400">
          <span>{resultsCount} {resultsCount === 1 ? 'prompt' : 'prompts'}</span>

          {activeTag && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-neutral-800">
              <span className="text-neutral-500">tag:</span>
              <span className="text-amber-400 font-mono">#{activeTag}</span>
              <button
                onClick={onClearTag}
                className="hover:text-white p-0.5"
                title="Clear tag filter"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Mobile Platform Selector */}
          <div className="lg:hidden flex items-center gap-1">
            <span className="text-neutral-500">LLM:</span>
            <select
              value={selectedPlatform}
              onChange={(e) => onSelectPlatform(e.target.value)}
              aria-label="Filter by target platform (mobile)"
              className="bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-0.5 text-xs text-neutral-200 focus:outline-none"
            >
              {platforms.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-1 p-1 bg-neutral-900/80 border border-neutral-800/80 rounded-xl">
          <button
            onClick={() => onSelectSort('trending')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              currentSort === 'trending'
                ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>Trending</span>
          </button>

          <button
            onClick={() => onSelectSort('top_rated')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              currentSort === 'top_rated'
                ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Star className="w-3.5 h-3.5 text-amber-400" />
            <span>Top Rated</span>
          </button>

          <button
            onClick={() => onSelectSort('most_useful')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              currentSort === 'most_useful'
                ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Most Useful</span>
          </button>

          <button
            onClick={() => onSelectSort('newest')}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              currentSort === 'newest'
                ? 'bg-neutral-800 text-neutral-100 shadow-xs'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-neutral-400" />
            <span>Newest</span>
          </button>
        </div>
      </div>
    </div>
  );
};
