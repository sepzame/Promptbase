import React, { useState } from 'react';
import { PromptItem } from '../types';
import { parseTemplateParts } from '../utils/promptParser';
import {
  Copy,
  Check,
  Play,
  Sliders,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface PromptCardProps {
  prompt: PromptItem;
  userVote?: 1 | -1 | 0;
  onVote: (id: string, delta: 1 | -1) => void;
  onCustomize: (prompt: PromptItem) => void;
  onRunLLM: (prompt: PromptItem) => void;
  onTagClick: (tag: string) => void;
}

export const PromptCard: React.FC<PromptCardProps> = ({
  prompt,
  userVote = 0,
  onVote,
  onCustomize,
  onRunLLM,
  onTagClick,
}) => {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const totalVotes = prompt.upvotes + prompt.downvotes;
  const helpfulPercentage = totalVotes > 0 ? Math.round((prompt.upvotes / totalVotes) * 100) : 100;
  const netScore = prompt.upvotes - prompt.downvotes;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(prompt.promptTemplate);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedDate = new Date(prompt.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const templateParts = parseTemplateParts(prompt.promptTemplate);
  const variableCount = prompt.variables.length;

  return (
    <div className="group rounded-2xl bg-neutral-900/60 border border-neutral-800/80 hover:border-neutral-700/80 transition-all p-5 flex flex-col justify-between hover:shadow-lg hover:shadow-black/40">
      {/* Header & Unboxed Metadata */}
      <div>
        {/* Unboxed Metadata Line (Zero-Pill Compliance) */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400 mb-2">
          <span className="text-amber-400 font-medium">{prompt.category}</span>
          <span aria-hidden="true" className="text-neutral-600">·</span>
          <span>by {prompt.author}</span>
          <span aria-hidden="true" className="text-neutral-600">·</span>
          <span>{formattedDate}</span>
          {variableCount > 0 && (
            <>
              <span aria-hidden="true" className="text-neutral-600">·</span>
              <span className="text-amber-300/80 font-mono text-[11px]">
                {variableCount} {variableCount === 1 ? 'variable' : 'variables'}
              </span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="text-base font-semibold text-white tracking-tight leading-snug group-hover:text-amber-200 transition-colors mb-2">
          {prompt.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-neutral-400 leading-relaxed line-clamp-2 mb-4">
          {prompt.description}
        </p>

        {/* Prompt Preview with Highlighting */}
        <div className="relative rounded-xl bg-neutral-950/70 border border-neutral-800/60 p-3.5 mb-4 text-xs font-mono text-neutral-300 leading-relaxed overflow-hidden">
          <div className={isExpanded ? 'max-h-none' : 'max-h-24 overflow-hidden'}>
            {templateParts.map((part, idx) => {
              if (part.isVariable) {
                return (
                  <span
                    key={idx}
                    className="inline-block px-1.5 py-0.5 my-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold"
                    title={`Variable placeholder: ${part.varName}`}
                  >
                    {part.text}
                  </span>
                );
              }
              return <span key={idx}>{part.text}</span>;
            })}
          </div>

          {prompt.promptTemplate.length > 200 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-2 flex items-center gap-1 text-[11px] text-amber-400/90 hover:text-amber-300 transition-colors font-sans cursor-pointer"
            >
              {isExpanded ? (
                <>
                  <ChevronUp className="w-3 h-3" />
                  <span>Show less</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" />
                  <span>View full template</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Platforms & Tags Row (Unboxed) */}
        <div className="space-y-2 mb-4">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-400">
            <span className="text-neutral-500 text-[11px]">Optimized for:</span>
            {prompt.platforms.map((p, i) => (
              <React.Fragment key={p}>
                <span className="text-neutral-300 font-medium">{p}</span>
                {i < prompt.platforms.length - 1 && (
                  <span className="text-neutral-600">/</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            {prompt.tags.map((tag) => (
              <button
                key={tag}
                onClick={() => onTagClick(tag)}
                className="hover:text-amber-400 transition-colors cursor-pointer"
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Footer: Feedback Rating (+ / -) & Action Buttons */}
      <div className="pt-3 border-t border-neutral-800/80 flex flex-wrap items-center justify-between gap-2">
        {/* Useful / Not useful feedback (+/-) */}
        <div className="flex items-center gap-1 min-w-0">
          <div className="flex items-center bg-neutral-950/80 border border-neutral-800 rounded-lg p-0.5">
            <button
              onClick={() => onVote(prompt.id, 1)}
              className={`px-1.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                userVote === 1
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
              title="Helpful / Worked as intended"
            >
              <ThumbsUp className="w-3 h-3 shrink-0" />
              <span className="font-mono tabular-nums font-medium">
                {prompt.upvotes}
              </span>
            </button>

            <button
              onClick={() => onVote(prompt.id, -1)}
              className={`px-1.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                userVote === -1
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
              title="Not working as intended"
            >
              <ThumbsDown className="w-3 h-3 shrink-0" />
              <span className="font-mono tabular-nums font-medium">
                {prompt.downvotes}
              </span>
            </button>
          </div>

          <span
            className="text-[11px] text-neutral-500 hidden sm:inline ml-0.5 font-mono shrink-0"
            title={`${helpfulPercentage}% positive usefulness rating`}
          >
            {helpfulPercentage}%
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Copy Prompt */}
          <button
            onClick={handleCopy}
            className={`flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
              copied
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-neutral-800/80 border-neutral-700/80 text-neutral-200 hover:bg-neutral-700'
            }`}
            title="Copy raw template"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>

          {/* Customize Variables */}
          <button
            onClick={() => onCustomize(prompt)}
            className="flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg bg-neutral-800/80 border border-neutral-700/80 text-neutral-200 hover:bg-neutral-700 hover:text-white transition-all cursor-pointer whitespace-nowrap"
            title="Fill in placeholders and customize"
          >
            <Sliders className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Customize</span>
          </button>

          {/* Try on LLM */}
          <button
            onClick={() => onRunLLM(prompt)}
            className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-sans shadow-sm transition-all cursor-pointer select-none whitespace-nowrap"
            title="Test prompt instantly with AI model"
          >
            <Play className="w-3 h-3 fill-current shrink-0" />
            <span>Try</span>
          </button>
        </div>
      </div>
    </div>
  );
};
