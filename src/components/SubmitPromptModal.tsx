import React, { useState } from 'react';
import { PromptItem } from '../types';
import { extractVariables } from '../utils/promptParser';
import {
  X,
  Plus,
  Sparkles,
  Tag,
  Cpu,
  User,
  Folder,
  Sliders,
  Check,
} from 'lucide-react';

interface SubmitPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (newPrompt: PromptItem) => void;
  categories: string[];
}

const AVAILABLE_PLATFORMS = [
  'Gemini',
  'Claude',
  'ChatGPT',
  'DeepSeek',
  'Midjourney',
  'Llama',
];

export const SubmitPromptModal: React.FC<SubmitPromptModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  categories,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [promptTemplate, setPromptTemplate] = useState('');
  const [category, setCategory] = useState('Coding');
  const [customCategory, setCustomCategory] = useState('');
  const [author, setAuthor] = useState('');
  const [platforms, setPlatforms] = useState<string[]>(['Gemini', 'Claude']);
  const [tagsInput, setTagsInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New variable helper dialog/state
  const [variableNameInput, setVariableNameInput] = useState('');

  if (!isOpen) return null;

  const detectedVariables = extractVariables(promptTemplate);

  const togglePlatform = (p: string) => {
    if (platforms.includes(p)) {
      if (platforms.length > 1) {
        setPlatforms(platforms.filter((item) => item !== p));
      }
    } else {
      setPlatforms([...platforms, p]);
    }
  };

  const handleInsertVariable = () => {
    if (!variableNameInput.trim()) return;
    const cleanVar = variableNameInput.trim().replace(/[\{\}\<\>\[\]]/g, '').replace(/\s+/g, '_').toLowerCase();
    const token = `{{${cleanVar}}}`;
    setPromptTemplate((prev) => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + token);
    setVariableNameInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !promptTemplate.trim()) {
      setError('Please provide a title, description, and the prompt text.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const finalCategory = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
    const finalTags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^[#\s]+/, ''))
      .filter(Boolean);

    try {
      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          description,
          promptTemplate,
          category: finalCategory,
          author: author.trim() || 'Community Contributor',
          platforms,
          tags: finalTags,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit prompt');
      }

      onCreated(data.prompt);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save prompt.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-950/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Share a Prompt
              </h2>
              <p className="text-xs text-neutral-400">
                No account or sign-up needed · Instantly shared with the community
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[78vh]">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-200">
              Prompt Title <span className="text-amber-400">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Senior Code Refactorer & Vulnerability Auditor"
              className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-200">
              Description <span className="text-amber-400">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this prompt achieve? What makes it effective?"
              className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 resize-none"
            />
          </div>

          {/* Prompt Template & Dynamic Variables */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-neutral-200">
                Prompt Template <span className="text-amber-400">*</span>
              </label>
              <span className="text-[11px] text-neutral-400">
                Use <code className="text-amber-400 font-mono">{'{{variable}}'}</code> for placeholders
              </span>
            </div>

            <textarea
              rows={6}
              required
              value={promptTemplate}
              onChange={(e) => setPromptTemplate(e.target.value)}
              placeholder="You are an expert in {{domain}}... Analyze the following {{language}} snippet: {{code_snippet}}..."
              className="w-full p-3.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder-neutral-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 font-mono resize-y leading-relaxed"
            />

            {/* Quick Variable Inserter */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={variableNameInput}
                onChange={(e) => setVariableNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleInsertVariable();
                  }
                }}
                placeholder="variable_name"
                className="w-40 px-2.5 py-1 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 font-mono"
              />
              <button
                type="button"
                onClick={handleInsertVariable}
                className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs rounded-lg transition-colors cursor-pointer"
              >
                + Insert Placeholder
              </button>

              {detectedVariables.length > 0 && (
                <div className="ml-auto text-[11px] text-amber-400/80 font-mono">
                  {detectedVariables.length} {detectedVariables.length === 1 ? 'variable' : 'variables'} detected
                </div>
              )}
            </div>
          </div>

          {/* Category & Preferred Name Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Category */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-200">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-amber-500/60 cursor-pointer"
              >
                {categories.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Other">Other (Custom)</option>
              </select>

              {category === 'Other' && (
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category..."
                  className="w-full mt-2 px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none"
                />
              )}
            </div>

            {/* Author / Preferred Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-200">
                Your Preferred Name
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Alex, PromptMaster, DevNinja"
                className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40"
              />
            </div>
          </div>

          {/* Platforms Supported */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-200">
              Compatible Platforms / LLMs
            </label>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_PLATFORMS.map((p) => {
                const selected = platforms.includes(p);
                return (
                  <button
                    type="button"
                    key={p}
                    onClick={() => togglePlatform(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-neutral-950 text-neutral-400 border border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-200">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g. coding, typescript, security, automation"
              className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 font-mono"
            />
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-4 border-t border-neutral-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-medium text-xs rounded-xl shadow-sm transition-all cursor-pointer select-none"
            >
              {submitting ? 'Submitting...' : 'Publish Prompt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
