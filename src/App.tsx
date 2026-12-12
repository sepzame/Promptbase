/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { PromptItem, SortOption } from './types';
import { Header } from './components/Header';
import { FilterBar } from './components/FilterBar';
import { PromptCard } from './components/PromptCard';
import { CustomizeModal } from './components/CustomizeModal';
import { LLMPlaygroundModal } from './components/LLMPlaygroundModal';
import { SubmitPromptModal } from './components/SubmitPromptModal';
import {
  Sparkles,
  Layers,
  Plus,
  Compass,
  CheckCircle2,
  Terminal,
  Zap,
} from 'lucide-react';

const CATEGORIES = [
  'All',
  'Coding',
  'Image Gen',
  'Time Management',
  'Writing',
  'System Design',
  'Education',
  'Marketing',
];

const PLATFORMS = [
  'All',
  'Gemini',
  'Claude',
  'ChatGPT',
  'DeepSeek',
  'Midjourney',
];

export default function App() {
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [selectedTag, setSelectedTag] = useState<string | undefined>(undefined);
  const [currentSort, setCurrentSort] = useState<SortOption>('trending');

  // User votes tracking (stored in localStorage)
  const [userVotes, setUserVotes] = useState<Record<string, 1 | -1>>(() => {
    try {
      const saved = localStorage.getItem('prompt_votes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Modals state
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  const [customizePrompt, setCustomizePrompt] = useState<PromptItem | null>(null);
  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);

  const [playgroundPrompt, setPlaygroundPrompt] = useState<string>('');
  const [playgroundMeta, setPlaygroundMeta] = useState<PromptItem | null>(null);
  const [isPlaygroundModalOpen, setIsPlaygroundModalOpen] = useState(false);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Fetch prompts
  const fetchPrompts = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (selectedCategory && selectedCategory !== 'All') params.set('category', selectedCategory);
      if (selectedPlatform && selectedPlatform !== 'All') params.set('platform', selectedPlatform);
      if (selectedTag) params.set('tag', selectedTag);
      if (currentSort) params.set('sort', currentSort);

      const res = await fetch(`/api/prompts?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Failed to load prompts.');
      }
      const data = await res.json();
      setPrompts(data.prompts || []);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Could not fetch prompts.');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, selectedPlatform, selectedTag, currentSort]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  // Handle voting
  const handleVote = async (id: string, delta: 1 | -1) => {
    const currentVote = userVotes[id];

    // If user already voted the exact same, return
    if (currentVote === delta) return;

    try {
      // Optimistic update
      setPrompts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          if (delta === 1) {
            return {
              ...p,
              upvotes: p.upvotes + 1,
              downvotes: currentVote === -1 ? Math.max(0, p.downvotes - 1) : p.downvotes,
            };
          } else {
            return {
              ...p,
              downvotes: p.downvotes + 1,
              upvotes: currentVote === 1 ? Math.max(0, p.upvotes - 1) : p.upvotes,
            };
          }
        })
      );

      const updatedVotes = { ...userVotes, [id]: delta };
      setUserVotes(updatedVotes);
      localStorage.setItem('prompt_votes', JSON.stringify(updatedVotes));

      await fetch(`/api/prompts/${id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });

      showToast(delta === 1 ? 'Marked as helpful 👍' : 'Feedback recorded');
    } catch (err) {
      console.error('Failed to vote:', err);
    }
  };

  // Handle prompt creation
  const handleCreatedPrompt = (newPrompt: PromptItem) => {
    setPrompts((prev) => [newPrompt, ...prev]);
    showToast('Your prompt has been shared with the community!');
  };

  // Open Customize modal
  const handleOpenCustomize = (prompt: PromptItem) => {
    setCustomizePrompt(prompt);
    setIsCustomizeModalOpen(true);
  };

  // Launch LLM playground directly from card
  const handleOpenPlaygroundDirect = (prompt: PromptItem) => {
    // If prompt has variables with defaults, fill them; otherwise leave as is
    setPlaygroundPrompt(prompt.promptTemplate);
    setPlaygroundMeta(prompt);
    setIsPlaygroundModalOpen(true);
  };

  // Launch LLM playground from Customize modal with substituted values
  const handleRunFromCustomize = (customizedText: string, originalPrompt: PromptItem) => {
    setIsCustomizeModalOpen(false);
    setPlaygroundPrompt(customizedText);
    setPlaygroundMeta(originalPrompt);
    setIsPlaygroundModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#08090d] text-neutral-100 flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 bg-neutral-900 border border-neutral-700 text-neutral-100 text-xs rounded-xl shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenSubmitModal={() => setIsSubmitModalOpen(true)}
        totalPrompts={prompts.length}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Hero Banner with Restraint (Zero Slop) */}
        <section className="py-6 border-b border-neutral-900 mb-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs text-amber-400/90 font-mono">
                <span>The Community AI Prompt Exchange</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-display text-balance">
                High-leverage prompts. Customizable variables. Instant LLM testing.
              </h1>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                Discover production-grade prompts crafted for Gemini, Claude, ChatGPT, and Midjourney. Fill dynamic placeholders and test output quality live with zero login or paywalls.
              </p>
            </div>

            {/* Quick Metrics / Action */}
            <div className="flex items-center gap-4 text-xs text-neutral-400 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="font-mono tabular-nums text-white font-semibold">
                  {prompts.length}
                </span>
                <span>prompts curated</span>
              </div>
              <span aria-hidden="true" className="text-neutral-700">·</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono tabular-nums text-white font-semibold">
                  100%
                </span>
                <span>free & public</span>
              </div>
              <span aria-hidden="true" className="text-neutral-700">·</span>
              <button
                onClick={() => setIsSubmitModalOpen(true)}
                className="text-amber-400 hover:text-amber-300 font-medium transition-colors cursor-pointer"
              >
                + Add yours
              </button>
            </div>
          </div>
        </section>

        {/* Filter Navigation Bar */}
        <FilterBar
          categories={CATEGORIES}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setSelectedTag(undefined);
          }}
          platforms={PLATFORMS}
          selectedPlatform={selectedPlatform}
          onSelectPlatform={setSelectedPlatform}
          currentSort={currentSort}
          onSelectSort={setCurrentSort}
          activeTag={selectedTag}
          onClearTag={() => setSelectedTag(undefined)}
          resultsCount={prompts.length}
        />

        {/* Error State */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs mb-6 flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={fetchPrompts}
              className="px-3 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-lg"
            >
              Retry
            </button>
          </div>
        )}

        {/* Prompts Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-neutral-900/30 border border-neutral-800/50 animate-pulse p-5 space-y-4"
              >
                <div className="h-4 bg-neutral-800 rounded w-1/3" />
                <div className="h-6 bg-neutral-800 rounded w-4/5" />
                <div className="h-16 bg-neutral-950 rounded" />
                <div className="h-4 bg-neutral-800 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : prompts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {prompts.map((prompt) => (
              <PromptCard
                key={prompt.id}
                prompt={prompt}
                userVote={userVotes[prompt.id] || 0}
                onVote={handleVote}
                onCustomize={handleOpenCustomize}
                onRunLLM={handleOpenPlaygroundDirect}
                onTagClick={(tag) => setSelectedTag(tag)}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-16 px-4 rounded-2xl border border-neutral-800/60 bg-neutral-900/20 space-y-3">
            <Compass className="w-10 h-10 text-neutral-600 mx-auto" />
            <h3 className="text-sm font-semibold text-neutral-300">
              No prompts match your criteria
            </h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Try adjusting your search query, choosing a different category, or be the first to share a prompt in this category.
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSelectedPlatform('All');
                  setSelectedTag(undefined);
                }}
                className="px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs rounded-xl transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
              <button
                onClick={() => setIsSubmitModalOpen(true)}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-medium rounded-xl transition-colors cursor-pointer"
              >
                Submit New Prompt
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-900 mt-12 py-8 bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-neutral-300 font-display">PromptLoom</span>
            <span aria-hidden="true">·</span>
            <span>Open prompt engineering collective</span>
          </div>

          <div className="flex items-center gap-4 text-neutral-400">
            <span>Powered by Gemini 3.8 Flash</span>
            <span aria-hidden="true">·</span>
            <span>No authentication required</span>
          </div>
        </div>
      </footer>

      {/* Customize Variables Modal */}
      <CustomizeModal
        isOpen={isCustomizeModalOpen}
        onClose={() => {
          setIsCustomizeModalOpen(false);
          setCustomizePrompt(null);
        }}
        prompt={customizePrompt}
        onRunLLM={handleRunFromCustomize}
      />

      {/* LLM Instant Playground Modal */}
      <LLMPlaygroundModal
        isOpen={isPlaygroundModalOpen}
        onClose={() => {
          setIsPlaygroundModalOpen(false);
          setPlaygroundPrompt('');
          setPlaygroundMeta(null);
        }}
        initialPrompt={playgroundPrompt}
        promptMeta={playgroundMeta}
      />

      {/* Submit Prompt Modal */}
      <SubmitPromptModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        onCreated={handleCreatedPrompt}
        categories={CATEGORIES}
      />
    </div>
  );
}
