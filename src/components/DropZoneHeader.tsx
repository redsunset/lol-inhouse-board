import React, { useRef, useState } from 'react';
import {
  Upload,
  Download,
  FolderInput,
  Sparkles,
  Trash2,
  Trophy,
  FileArchive,
  KeyRound,
} from 'lucide-react';

interface DropZoneHeaderProps {
  matchCount: number;
  hasSample: boolean;
  isParsing: boolean;
  hasAiKey: boolean;
  onOpenAiSettings: () => void;
  onFilesSelected: (files: FileList | File[]) => void;
  onLoadSample: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onClearAll: () => void;
}

export const DropZoneHeader: React.FC<DropZoneHeaderProps> = ({
  matchCount,
  hasSample,
  isParsing,
  hasAiKey,
  onOpenAiSettings,
  onFilesSelected,
  onLoadSample,
  onExportJson,
  onImportJson,
  onClearAll,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const roflInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <header className="border-b border-slate-800/80 bg-[#0b1120]/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Trophy className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  ROFL 내전 보드
                </h1>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  100% 브라우저 로컬 분석
                </span>
              </div>
              <p className="text-xs text-slate-400">
                사설 내전 리플레이(.rofl) 리그 랭킹 · 듀오/천적 · 골드 가성비 &amp; 범인 찾기
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={roflInputRef}
              type="file"
              accept=".rofl"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onFilesSelected(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                }
              }}
            />

            <button
              type="button"
              onClick={() => roflInputRef.current?.click()}
              disabled={isParsing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-sm shadow-amber-500/20 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              {isParsing ? '파싱 중...' : '.rofl 파일 추가'}
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
              title="샘플 내전 8판 데이터 불러오기"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {hasSample ? '샘플 재로드' : '샘플 내전 8판'}
            </button>

            <button
              type="button"
              onClick={onOpenAiSettings}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                hasAiKey
                  ? 'bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 border-indigo-400/40'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border-slate-700/80'
              }`}
              title="Gemini AI API 키 및 모델 설정"
            >
              <KeyRound className={`w-3.5 h-3.5 ${hasAiKey ? 'text-emerald-400' : 'text-indigo-400'}`} />
              {hasAiKey ? 'AI 연결됨' : 'AI 설정'}
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition cursor-pointer"
              title="팀원이 공유한 내전 JSON 불러오기"
            >
              <FolderInput className="w-3.5 h-3.5" />
              JSON 불러오기
            </button>

            {matchCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition cursor-pointer"
                  title="현재 내전 기록을 JSON 파일로 저장하여 디스코드 등에 공유"
                >
                  <Download className="w-3.5 h-3.5" />
                  공유용 저장
                </button>
                <button
                  type="button"
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 transition cursor-pointer"
                  title="저장된 모든 내전 기록 초기화"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Compact Drag & Drop Strip */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => roflInputRef.current?.click()}
          className={`mt-3 rounded-xl border border-dashed px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition ${
            isDragging
              ? 'border-amber-400 bg-amber-500/10 text-amber-200'
              : 'border-slate-700/80 bg-slate-900/60 hover:border-slate-600 text-slate-400'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs">
            <FileArchive className={`w-4 h-4 ${isDragging ? 'text-amber-400' : 'text-slate-500'}`} />
            <span>
              <strong className="text-slate-200">내 PC의 .rofl 리플레이 파일</strong>을 여기에 여러 개 드래그&amp;드롭하세요.
              <span className="hidden sm:inline text-slate-500">
                {' '}
                (보통 내 문서 \ League of Legends \ Replays 폴더 · 서버 업로드 없이 즉시 파싱)
              </span>
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 shrink-0">
            누적 {matchCount}판
          </span>
        </div>
      </div>
    </header>
  );
};
