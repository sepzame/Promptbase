import React, { useState, useEffect } from 'react';
import { PromptItem } from '../types';
import {
  X,
  Play,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Zap,
  Terminal,
  Cpu,
  Clock,
  Gauge,
  SlidersHorizontal,
} from 'lucide-react';

interface LLMPlaygroundModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt: string;
  promptMeta?: PromptItem | null;
}

export const LLMPlaygroundModal: React.FC<LLMPlaygroundModalProps> = ({
  isOpen,
  onClose,
  initialPrompt,
  promptMeta,
}) => {
  const [promptText, setPromptText] = useState(initialPrompt);
  const [platformPersona, setPlatformPersona] = useState<string>('Gemini 3.8 Flash');
  const [temperature, setTemperature] = useState<number>(0.7);
  const [loading, setLoading] = useState(false);
  const [responseOutput, setResponseOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{
    durationMs: number;
    tokensEstimate?: number;
    modelUsed: string;
  } | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    setPromptText(initialPrompt);
    setResponseOutput(null);
    setError(null);
    setMetrics(null);

    // If prompt metadata has a preferred primary platform, preselect it
    if (promptMeta && promptMeta.platforms && promptMeta.platforms.length > 0) {
      const primary = promptMeta.platforms[0];
      if (primary.toLowerCase().includes('midjourney')) {
        setPlatformPersona('Midjourney v6 Synthesizer');
      } else if (primary.toLowerCase().includes('claude')) {
        setPlatformPersona('Claude 3.7 Sonnet Mode');
      } else if (primary.toLowerCase().includes('chatgpt')) {
        setPlatformPersona('GPT-4o Mode');
      } else if (primary.toLowerCase().includes('deepseek')) {
        setPlatformPersona('DeepSeek R1 Mode');
      } else {
        setPlatformPersona('Gemini 3.8 Flash');
      }
    }
  }, [initialPrompt, promptMeta, isOpen]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!promptText.trim()) return;

    setLoading(true);
    setError(null);
    setResponseOutput(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: promptText,
          platformPersona,
          temperature,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate output from model.');
      }

      setResponseOutput(data.result);
      setMetrics({
        durationMs: data.durationMs,
        tokensEstimate: data.tokensEstimate,
        modelUsed: data.modelUsed,
      });
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred while running the prompt.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyOutput = () => {
    if (!responseOutput) return;
    navigator.clipboard.writeText(responseOutput);
    setCopiedOutput(true);
    setTimeout(() => setCopiedOutput(false), 2000);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-neutral-800 bg-neutral-950/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">
                  LLM Instant Playground
                </h2>
                <span className="text-[11px] text-emerald-400 font-mono">
                  Online
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                {promptMeta ? promptMeta.title : 'Live Prompt Execution & Benchmarking'}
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

        {/* Configuration Bar */}
        <div className="px-6 py-2.5 bg-neutral-950/40 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {/* Model / Persona Selector */}
            <div className="flex items-center gap-2">
              <span className="text-neutral-400 flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-neutral-500" />
                <span>Target Engine:</span>
              </span>
              <select
                value={platformPersona}
                onChange={(e) => setPlatformPersona(e.target.value)}
                className="bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-neutral-200 focus:outline-none focus:border-amber-500/60 cursor-pointer"
              >
                <option value="Gemini 3.8 Flash">Gemini 3.8 Flash (Official)</option>
                <option value="Claude 3.7 Sonnet Mode">Claude 3.7 Sonnet Persona</option>
                <option value="GPT-4o Mode">ChatGPT GPT-4o Persona</option>
                <option value="DeepSeek R1 Mode">DeepSeek R1 Reasoning</option>
                <option value="Midjourney v6 Synthesizer">Midjourney v6 Prompt Synthesizer</option>
              </select>
            </div>

            {/* Temperature Slider */}
            <div className="flex items-center gap-2">
              <span className="text-neutral-400 flex items-center gap-1">
                <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500" />
                <span>Temp:</span>
              </span>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-20 accent-amber-500 cursor-pointer"
              />
              <span className="font-mono text-neutral-300 tabular-nums w-6">
                {temperature.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyPrompt}
              className="text-neutral-400 hover:text-neutral-200 text-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedPrompt ? 'Prompt Copied' : 'Copy Prompt'}</span>
            </button>
          </div>
        </div>

        {/* Content: 2 Panes (Prompt on Left, LLM Output on Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-neutral-800">
          {/* Left: Prompt Input */}
          <div className="lg:col-span-5 p-5 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-neutral-300">
                Input Prompt
              </label>
              <span className="text-[11px] text-neutral-500 font-mono">
                {promptText.length} characters
              </span>
            </div>

            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              placeholder="Enter or customize prompt to test..."
              rows={14}
              className="w-full flex-1 min-h-[220px] p-3.5 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/40 font-mono resize-none leading-relaxed"
            />

            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPromptText(initialPrompt)}
                className="text-xs text-neutral-500 hover:text-neutral-300 flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to original</span>
              </button>

              <button
                onClick={handleRun}
                disabled={loading || !promptText.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-950 font-medium text-xs rounded-xl shadow-sm transition-all cursor-pointer select-none"
              >
                {loading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-neutral-950 border-t-transparent rounded-full animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Run Prompt</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: LLM Response Output */}
          <div className="lg:col-span-7 p-5 flex flex-col bg-neutral-950/50 overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Model Output</span>
                </span>
                {metrics && (
                  <span className="text-[11px] text-neutral-500 font-mono">
                    ({metrics.durationMs}ms · ~{metrics.tokensEstimate} tokens)
                  </span>
                )}
              </div>

              {responseOutput && (
                <button
                  onClick={handleCopyOutput}
                  className="flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  {copiedOutput ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Output</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Output Display Container */}
            <div className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800/90 p-4 font-sans text-xs text-neutral-200 leading-relaxed overflow-y-auto min-h-[300px] select-text">
              {loading && (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center gap-3 text-neutral-400">
                  <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-neutral-400 font-mono">
                    Sending prompt to {platformPersona}...
                  </p>
                </div>
              )}

              {error && (
                <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                  <p className="font-semibold mb-1">Execution Failed</p>
                  <p className="text-rose-400/90">{error}</p>
                </div>
              )}

              {!loading && !error && responseOutput && (
                <div className="whitespace-pre-wrap font-sans text-neutral-100 text-xs sm:text-sm leading-relaxed">
                  {responseOutput}
                </div>
              )}

              {!loading && !error && !responseOutput && (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center p-6 text-neutral-500 space-y-2">
                  <Zap className="w-8 h-8 text-neutral-600 mb-1" />
                  <p className="text-xs font-medium text-neutral-400">
                    Ready to test this prompt
                  </p>
                  <p className="text-[11px] text-neutral-600 max-w-xs">
                    Click "Run Prompt" to generate instant outputs with real AI models. You can adjust the prompt text on the left anytime.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="px-6 py-3 border-t border-neutral-800 bg-neutral-950 flex items-center justify-between text-[11px] text-neutral-500">
          <span>
            Powered by server-side Gemini 3.8 Flash · No API keys or login required
          </span>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
