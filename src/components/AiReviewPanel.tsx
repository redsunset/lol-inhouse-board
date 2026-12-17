import React, { useState } from 'react';
import {
  Sparkles,
  KeyRound,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import type { ParsedMatch, PlayerEfficiencyMetrics } from '../types/rofl';
import {
  AI_TONE_OPTIONS,
  generateAiMatchReview,
  type AiReviewTone,
  type AiSettings,
} from '../lib/geminiClient';

interface AiReviewPanelProps {
  match: ParsedMatch;
  metrics: PlayerEfficiencyMetrics[];
  aiSettings: AiSettings;
  onOpenSettings: () => void;
}

/**
 * 간단한 마크다운(헤더, 볼드, 리스트)을 깔끔하게 렌더링하는 경량 컴포넌트
 */
const SimpleMarkdownView: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-bold text-amber-200">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2 text-xs sm:text-[13px] text-slate-200 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        if (trimmed.startsWith('## ')) {
          return (
            <h4
              key={i}
              className="text-sm font-bold text-amber-300 pt-2 first:pt-0 border-b border-slate-800/80 pb-1"
            >
              {trimmed.slice(3)}
            </h4>
          );
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h5 key={i} className="text-xs font-bold text-sky-300 pt-1.5">
              {trimmed.slice(4)}
            </h5>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-amber-400 mt-0.5">•</span>
              <span className="flex-1">{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
};

export const AiReviewPanel: React.FC<AiReviewPanelProps> = ({
  match,
  metrics,
  aiSettings,
  onOpenSettings,
}) => {
  const [tone, setTone] = useState<AiReviewTone>('roast');
  const [cache, setCache] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cacheKey = `${match.id}::${tone}`;
  const currentReport = cache[cacheKey];
  const hasKey = Boolean(aiSettings.apiKey.trim());

  const handleGenerate = async () => {
    if (!hasKey) {
      onOpenSettings();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await generateAiMatchReview(match, metrics, tone, aiSettings);
      setCache((prev) => ({ ...prev, [cacheKey]: result }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 분석 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReport = async () => {
    if (!currentReport) return;
    try {
      await navigator.clipboard.writeText(currentReport);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-indigo-950/40 via-slate-900/90 to-slate-900/90 border border-indigo-500/30 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-indigo-300" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              AI 경기 총평 &amp; 범인 재판서
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                {aiSettings.model}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              실제 경기 수치를 근거로 Gemini AI가 즉석에서 내전 리포트를 작성합니다.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
              hasKey
                ? 'bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/40'
            }`}
          >
            <KeyRound className="w-3 h-3" />
            {hasKey ? 'API 키 연결됨' : 'API 키 설정'}
          </button>

          {currentReport && (
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              {copied ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              {copied ? '복사됨' : '결과 복사'}
            </button>
          )}
        </div>
      </div>

      {/* Tone Selector + Generate Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {AI_TONE_OPTIONS.map((opt) => {
            const active = tone === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTone(opt.id);
                  setError(null);
                }}
                title={opt.desc}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50'
                    : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {opt.emoji} {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-indigo-500 hover:bg-indigo-400 text-white transition shadow-md shadow-indigo-500/20 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              AI 분석 생성 중...
            </>
          ) : currentReport ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              다시 생성하기
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              {hasKey ? 'AI 리포트 생성' : 'API 키 입력 후 생성'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {currentReport ? (
        <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-4">
          <SimpleMarkdownView content={currentReport} />
        </div>
      ) : (
        <div className="rounded-xl bg-slate-950/40 border border-dashed border-slate-800 px-4 py-3 text-xs text-slate-400">
          {hasKey
            ? '원하는 분석 스타일을 고른 뒤 [AI 리포트 생성] 버튼을 누르면 이 경기의 총평과 범인 재판서가 바로 생성됩니다.'
            : 'Google AI Studio에서 무료 Gemini API 키를 발급받아 [API 키 설정]에 입력하면, 서버 없이 브라우저에서 바로 AI 리포트를 생성할 수 있습니다.'}
        </div>
      )}
    </div>
  );
};
