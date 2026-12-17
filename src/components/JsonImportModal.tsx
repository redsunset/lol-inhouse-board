import React, { useEffect, useState } from 'react';
import {
  X,
  FolderInput,
  Layers,
  Plus,
  Replace,
  GitMerge,
  AlertTriangle,
  Check,
} from 'lucide-react';
import type { InhouseGroup } from '../types/rofl';

export type JsonImportTarget =
  | {
      type: 'existing';
      groupId: string;
      strategy: 'overwrite' | 'merge';
    }
  | {
      type: 'new';
      newGroupName: string;
    };

interface JsonImportModalProps {
  isOpen: boolean;
  fileName: string;
  inhouseMatchCount: number;
  personalMatchCount: number;
  inhouseGroups: InhouseGroup[];
  groupMatchCounts: Record<string, number>;
  defaultGroupId: string;
  defaultNewGroupName: string;
  onConfirm: (target: JsonImportTarget) => void;
  onClose: () => void;
}

export const JsonImportModal: React.FC<JsonImportModalProps> = ({
  isOpen,
  fileName,
  inhouseMatchCount,
  personalMatchCount,
  inhouseGroups,
  groupMatchCounts,
  defaultGroupId,
  defaultNewGroupName,
  onConfirm,
  onClose,
}) => {
  const [targetType, setTargetType] = useState<'existing' | 'new'>('existing');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(defaultGroupId);
  const [strategy, setStrategy] = useState<'overwrite' | 'merge'>('overwrite');
  const [newGroupName, setNewGroupName] = useState<string>(defaultNewGroupName);

  useEffect(() => {
    if (!isOpen) return;
    setTargetType('existing');
    setSelectedGroupId(
      inhouseGroups.some((g) => g.id === defaultGroupId)
        ? defaultGroupId
        : (inhouseGroups[0]?.id ?? '')
    );
    setStrategy('overwrite');
    setNewGroupName(defaultNewGroupName);
  }, [isOpen, defaultGroupId, defaultNewGroupName, inhouseGroups]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedGroup = inhouseGroups.find((g) => g.id === selectedGroupId) ?? inhouseGroups[0];
  const selectedGroupExistingCount = selectedGroup ? (groupMatchCounts[selectedGroup.id] ?? 0) : 0;

  const canConfirm =
    targetType === 'existing'
      ? Boolean(selectedGroup)
      : newGroupName.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    if (targetType === 'existing' && selectedGroup) {
      onConfirm({
        type: 'existing',
        groupId: selectedGroup.id,
        strategy,
      });
    } else {
      onConfirm({
        type: 'new',
        newGroupName: newGroupName.trim(),
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
              <FolderInput className="w-4 h-4 text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white">JSON 불러오기 위치 선택</h2>
              <p className="text-[11px] text-slate-400 truncate" title={fileName}>
                {fileName} · 내전 {inhouseMatchCount}판
                {personalMatchCount > 0 ? ` · 개인 전적 ${personalMatchCount}판` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto">
          {/* Option 1: Existing Session */}
          <div
            onClick={() => setTargetType('existing')}
            className={`rounded-xl border p-3.5 transition cursor-pointer ${
              targetType === 'existing'
                ? 'bg-amber-500/8 border-amber-500/50'
                : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  targetType === 'existing'
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-slate-600'
                }`}
              >
                {targetType === 'existing' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <Layers className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-bold text-slate-100">기존 내전 세션에 불러오기</span>
            </div>

            {targetType === 'existing' && (
              <div className="mt-3 space-y-3 pl-6">
                {/* Session list */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-0.5">
                  {inhouseGroups.map((group) => {
                    const isSelected = group.id === selectedGroup?.id;
                    const count = groupMatchCounts[group.id] ?? 0;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedGroupId(group.id);
                        }}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/20 border-amber-400/70 text-amber-100 font-bold'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="truncate">{group.name}</span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                            isSelected
                              ? 'bg-amber-500/30 text-amber-200'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {count}판
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Overwrite vs Merge toggle */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStrategy('overwrite');
                    }}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border font-semibold transition cursor-pointer ${
                      strategy === 'overwrite'
                        ? 'bg-rose-500/15 border-rose-400/60 text-rose-200'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Replace className="w-3.5 h-3.5" />
                    덮어쓰기 (교체)
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setStrategy('merge');
                    }}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border font-semibold transition cursor-pointer ${
                      strategy === 'merge'
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    병합 (중복 제외)
                  </button>
                </div>

                {strategy === 'overwrite' && selectedGroupExistingCount > 0 && (
                  <div className="flex items-start gap-2 rounded-lg bg-rose-950/50 border border-rose-500/30 px-3 py-2 text-[11px] text-rose-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>[{selectedGroup?.name}]</strong>에 들어있던 기존{' '}
                      <strong>{selectedGroupExistingCount}판</strong> 기록을 비우고 새로 불러온{' '}
                      <strong>{inhouseMatchCount}판</strong>으로 교체합니다.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Option 2: New Session */}
          <div
            onClick={() => setTargetType('new')}
            className={`rounded-xl border p-3.5 transition cursor-pointer ${
              targetType === 'new'
                ? 'bg-emerald-500/8 border-emerald-500/50'
                : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  targetType === 'new'
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                    : 'border-slate-600'
                }`}
              >
                {targetType === 'new' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <Plus className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-bold text-slate-100">새 내전 세션 만들어서 불러오기</span>
            </div>

            {targetType === 'new' && (
              <div className="mt-3 pl-6">
                <label className="block text-[11px] text-slate-400 mb-1.5">새 세션 이름</label>
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  maxLength={24}
                  autoFocus
                  placeholder="예: 금요 내전, 시즌 2"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-emerald-400 outline-none text-xs text-white font-semibold"
                />
              </div>
            )}
          </div>

          {personalMatchCount > 0 && (
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-3 py-2 text-[11px] text-slate-400">
              파일에 포함된 <strong className="text-emerald-300">개인 전적 {personalMatchCount}판</strong>은
              개인 전적 탭에 중복 제외 후 함께 추가됩니다.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition cursor-pointer"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!canConfirm}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {targetType === 'new'
              ? '새 세션으로 불러오기'
              : strategy === 'overwrite'
                ? '선택 세션에 덮어쓰기'
                : '선택 세션에 병합하기'}
          </button>
        </div>
      </form>
    </div>
  );
};
