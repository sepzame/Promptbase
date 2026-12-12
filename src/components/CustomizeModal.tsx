import React, { useState, useEffect } from 'react';
import { PromptItem, PromptVariable } from '../types';
import { replaceVariables, extractVariables } from '../utils/promptParser';
import {
  X,
  Copy,
  Check,
  Play,
  RotateCcw,
  Sparkles,
  Sliders,
  Code2,
} from 'lucide-react';

interface CustomizeModalProps {
  prompt: PromptItem | null;
  isOpen: boolean;
  onClose: () => void;
  onRunLLM: (customizedPrompt: string, originalPrompt: PromptItem) => void;
}

export const CustomizeModal: React.FC<CustomizeModalProps> = ({
  prompt,
  isOpen,
  onClose,
  onRunLLM,
}) => {
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  // Initialize variable inputs with defaults if available
  useEffect(() => {
    if (prompt) {
      const vars = prompt.variables?.length > 0 ? prompt.variables : extractVariables(prompt.promptTemplate);
      const initial: Record<string, string> = {};
      vars.forEach((v) => {
        initial[v.name] = v.defaultValue || '';
      });
      setVariableValues(initial);
      setCopied(false);
    }
  }, [prompt]);

  if (!isOpen || !prompt) return null;

  const vars = prompt.variables?.length > 0 ? prompt.variables : extractVariables(prompt.promptTemplate);
  const compiledPrompt = replaceVariables(prompt.promptTemplate, variableValues, true);

  const handleInputChange = (varName: string, value: string) => {
    setVariableValues((prev) => ({
      ...prev,
      [varName]: value,
    }));
  };

  const handleFillDefaults = () => {
    const filled: Record<string, string> = {};
    vars.forEach((v) => {
      filled[v.name] = v.defaultValue || v.placeholder?.replace('Enter ', '').replace('...', '') || `Sample ${v.label}`;
    });
    setVariableValues(filled);
  };

  const handleClearAll = () => {
    const empty: Record<string, string> = {};
    vars.forEach((v) => {
      empty[v.name] = '';
    });
    setVariableValues(empty);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(compiledPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestInLLM = () => {
    onRunLLM(compiledPrompt, prompt);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800 bg-neutral-950/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Customize Variables
              </h2>
              <div className="flex items-center gap-2 text-xs text-neutral-400">
                <span>{prompt.title}</span>
                <span aria-hidden="true">·</span>
                <span>{prompt.category}</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - 2 Columns (Variables on Left, Live Compiled Output on Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-neutral-800">
          {/* Left: Dynamic Variable Form Fields */}
          <div className="lg:col-span-6 p-6 space-y-5 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-400">
                {vars.length} {vars.length === 1 ? 'Placeholder' : 'Placeholders'} Detected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFillDefaults}
                  className="text-xs text-amber-400 hover:text-amber-300 font-medium transition-colors cursor-pointer"
                >
                  Fill Sample Data
                </button>
                <span className="text-neutral-700">·</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {vars.length === 0 ? (
              <div className="text-center py-10 text-neutral-500 text-xs">
                This prompt has no dynamic placeholder tokens like <code className="text-amber-400">{'{{variable}}'}</code>. You can test it directly or edit it below.
              </div>
            ) : (
              <div className="space-y-4">
                {vars.map((v) => {
                  const currentValue = variableValues[v.name] || '';
                  const isLongText = v.name.includes('snippet') || v.name.includes('code') || v.name.includes('task') || v.name.includes('timeline') || (v.defaultValue && v.defaultValue.length > 50);

                  return (
                    <div key={v.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-medium text-neutral-200">
                          {v.label}
                        </label>
                        <span className="font-mono text-[11px] text-amber-400/70">
                          {`{{${v.name}}}`}
                        </span>
                      </div>

                      {isLongText ? (
                        <textarea
                          rows={4}
                          value={currentValue}
                          onChange={(e) => handleInputChange(v.name, e.target.value)}
                          placeholder={v.placeholder || `Enter ${v.label.toLowerCase()}...`}
                          className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 font-mono resize-y"
                        />
                      ) : (
                        <input
                          type="text"
                          value={currentValue}
                          onChange={(e) => handleInputChange(v.name, e.target.value)}
                          placeholder={v.placeholder || `Enter ${v.label.toLowerCase()}...`}
                          className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 font-mono"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Real-Time Compiled Prompt Preview */}
          <div className="lg:col-span-6 p-6 flex flex-col bg-neutral-950/40 overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-neutral-400 flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Live Compiled Prompt</span>
              </span>
              <span className="text-[11px] text-neutral-500 font-mono">
                {compiledPrompt.length} chars
              </span>
            </div>

            <div className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800/80 p-4 font-mono text-xs text-neutral-300 leading-relaxed whitespace-pre-wrap overflow-y-auto max-h-[360px] select-text">
              {compiledPrompt}
            </div>

            <p className="text-[11px] text-neutral-500 mt-2">
              Values entered in the fields on the left automatically replace all corresponding tags.
            </p>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-neutral-800 bg-neutral-950">
          <div className="text-xs text-neutral-400 flex items-center gap-2">
            <span>Ready to use across your favorite LLM or test right here.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={handleCopy}
              className={`flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer ${
                copied
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-750 hover:text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied Customized Prompt</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Prompt</span>
                </>
              )}
            </button>

            <button
              onClick={handleTestInLLM}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-medium text-xs rounded-xl shadow-sm transition-all cursor-pointer select-none whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Test in LLM Playground</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
