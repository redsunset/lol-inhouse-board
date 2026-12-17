import React, { useRef, useState } from 'react';
import {
  Upload,
  Download,
  FolderInput,
  Sparkles,
  Trash2,
  Trophy,
  FileArchive,
  UserCheck,
  Users,
  User,
  LogOut,
  Plus,
  Pencil,
  X,
  Check,
  Layers,
} from 'lucide-react';
import type { InhouseGroup, MatchCategory } from '../types/rofl';

interface DropZoneHeaderProps {
  mode: MatchCategory;
  onChangeMode: (mode: MatchCategory) => void;
  inhouseGroups: InhouseGroup[];
  activeGroupId: string;
  groupMatchCounts: Record<string, number>;
  onSelectGroup: (groupId: string) => void;
  onAddGroup: () => void;
  onRenameGroup: (groupId: string, newName: string) => void;
  onDeleteGroup: (groupId: string) => void;
  inhouseCount: number;
  personalCount: number;
  matchCount: number;
  myAccountCount: number;
  isSampleSession: boolean;
  isParsing: boolean;
  onOpenMyAccounts: () => void;
  onFilesSelected: (files: FileList | File[]) => void;
  onToggleSampleSession: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onClearAll: () => void;
}

export const DropZoneHeader: React.FC<DropZoneHeaderProps> = ({
  mode,
  onChangeMode,
  inhouseGroups,
  activeGroupId,
  groupMatchCounts,
  onSelectGroup,
  onAddGroup,
  onRenameGroup,
  onDeleteGroup,
  inhouseCount,
  personalCount,
  matchCount,
  myAccountCount,
  isSampleSession,
  isParsing,
  onOpenMyAccounts,
  onFilesSelected,
  onToggleSampleSession,
  onExportJson,
  onImportJson,
  onClearAll,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const roflInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const activeGroup = inhouseGroups.find((g) => g.id === activeGroupId) ?? inhouseGroups[0];

  const startRename = (group: InhouseGroup) => {
    setEditingGroupId(group.id);
    setEditingName(group.name);
  };

  const commitRename = () => {
    if (!editingGroupId) return;
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameGroup(editingGroupId, trimmed);
    }
    setEditingGroupId(null);
    setEditingName('');
  };

  const cancelRename = () => {
    setEditingGroupId(null);
    setEditingName('');
  };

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
    <>
      <header className="border-b border-slate-800/80 bg-[#0b1120]/92 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
                <Trophy className="w-4 h-4 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap">
                    ROFL 내전 보드
                  </h1>
                  <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                    100% 브라우저 로컬 분석
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                  사설 내전 리플레이(.rofl) 리그 랭킹 · 듀오/천적 · 1k골드당 딜 &amp; 범인 찾기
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
              onClick={onOpenMyAccounts}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                myAccountCount > 0
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="내 계정(본계·부계) 여러 개를 체크해 내 전적으로 통합"
            >
              <UserCheck className="w-3.5 h-3.5" />
              내 계정 {myAccountCount > 0 ? `(${myAccountCount})` : '설정'}
            </button>

            <button
              type="button"
              onClick={onToggleSampleSession}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer ${
                isSampleSession
                  ? 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border-purple-400/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="내 데이터와 분리된 임시 세션에서 샘플로 기능 체험"
            >
              {isSampleSession ? (
                <>
                  <LogOut className="w-3.5 h-3.5 text-purple-300" />
                  체험 종료
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  샘플 체험
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition cursor-pointer"
              title="백업해 둔 JSON 또는 팀원이 공유한 JSON 파일 불러오기"
            >
              <FolderInput className="w-3.5 h-3.5" />
              JSON 불러오기
            </button>

            {matchCount > 0 && !isSampleSession && (
              <>
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition cursor-pointer"
                  title="내 기록을 JSON 파일로 백업하거나 팀원에게 공유"
                >
                  <Download className="w-3.5 h-3.5" />
                  JSON 백업
                </button>
                <button
                  type="button"
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 transition cursor-pointer"
                  title="저장된 모든 기록 초기화"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </header>

      {/* Non-sticky Workspace Bar: Sample Banner + Mode Switcher + Drop Zone + Inhouse Sessions */}
      <div className="border-b border-slate-800/70 bg-[#0b1120]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-2.5">
          {/* Sample Session Banner */}
          {isSampleSession && (
            <div className="rounded-xl bg-purple-500/15 border border-purple-400/35 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-purple-200">
              <Sparkles className="w-4 h-4 text-purple-300 shrink-0" />
              <span>
                <strong>임시 샘플 체험 모드</strong>입니다. 실제 저장된 내 데이터와 완전히 분리되어
                있으며 저장되지 않습니다.
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleSampleSession}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-500 hover:bg-purple-400 text-slate-950 transition cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              체험 종료하고 내 데이터로 돌아가기
            </button>
          </div>
        )}

        {/* Mode Switcher (내전 칸 vs 개인 칸) + Compact Drop Strip */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-950/90 border border-slate-800 p-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeMode('inhouse')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'inhouse'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              내전 분석
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  mode === 'inhouse' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {inhouseCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('personal')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'personal'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              개인 전적
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  mode === 'personal' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {personalCount}
              </span>
            </button>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => roflInputRef.current?.click()}
            className={`flex-1 rounded-xl border border-dashed px-4 py-2 flex items-center justify-between gap-3 cursor-pointer transition ${
              isDragging
                ? 'border-amber-400 bg-amber-500/10 text-amber-200'
                : 'border-slate-700/80 bg-slate-900/60 hover:border-slate-600 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs min-w-0">
              <FileArchive className={`w-4 h-4 shrink-0 ${isDragging ? 'text-amber-400' : 'text-slate-500'}`} />
              <span className="truncate">
                <strong className="text-slate-200">
                  [{mode === 'inhouse' ? (activeGroup?.name ?? '내전') : '개인 전적'}]
                </strong>{' '}
                {mode === 'inhouse' ? '세션으로' : '칸으로'}{' '}
                <strong className="text-slate-200">.rofl 파일</strong> 드래그&amp;드롭
                <span className="hidden lg:inline text-slate-500">
                  {' '}
                  (내 문서 \ League of Legends \ Replays)
                </span>
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-500 shrink-0 whitespace-nowrap">
              전체 {matchCount}판
            </span>
          </div>
        </div>

        {/* Inhouse Session Switcher (내전 그룹 1, 2, ... +) */}
        {mode === 'inhouse' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 shrink-0 mr-1">
              <Layers className="w-3.5 h-3.5" />
              내전 세션
            </span>

            {inhouseGroups.map((group) => {
              const isActive = group.id === activeGroup?.id;
              const isEditing = editingGroupId === group.id;
              const count = groupMatchCounts[group.id] ?? 0;

              if (isEditing) {
                return (
                  <div
                    key={group.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-amber-500/60 shrink-0"
                  >
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') cancelRename();
                      }}
                      onBlur={commitRename}
                      maxLength={24}
                      autoFocus
                      className="w-28 bg-transparent text-xs font-semibold text-white outline-none"
                      placeholder="세션 이름"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={commitRename}
                      className="p-0.5 rounded text-emerald-400 hover:bg-emerald-500/15 cursor-pointer"
                      title="저장"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={group.id}
                  onClick={() => onSelectGroup(group.id)}
                  onDoubleClick={() => startRename(group)}
                  className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer shrink-0 select-none ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-200 border-amber-500/45 shadow-sm shadow-amber-500/10'
                      : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                  }`}
                  title="클릭하여 세션 전환 · 더블클릭으로 이름 변경"
                >
                  <span className="max-w-[140px] truncate">{group.name}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                      isActive
                        ? 'bg-amber-500/25 text-amber-200'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(group);
                    }}
                    className={`p-0.5 rounded transition cursor-pointer ${
                      isActive
                        ? 'text-amber-300/70 hover:text-amber-200 hover:bg-amber-500/20'
                        : 'opacity-0 group-hover:opacity-100 text-slate-500 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                    title="세션 이름 변경"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>

                  {inhouseGroups.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteGroup(group.id);
                      }}
                      className={`p-0.5 rounded transition cursor-pointer ${
                        isActive
                          ? 'text-amber-300/60 hover:text-rose-300 hover:bg-rose-500/20'
                          : 'opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-300 hover:bg-rose-500/20'
                      }`}
                      title="세션 삭제"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={onAddGroup}
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold bg-slate-900/80 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 border border-dashed border-slate-700 hover:border-amber-500/50 transition cursor-pointer shrink-0"
              title="새 내전 세션 추가"
              aria-label="새 내전 세션 추가"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        </div>
      </div>
    </>
  );
};
