import React, { useMemo, useState } from 'react';
import { X, UserCheck, Plus, Check, Search } from 'lucide-react';
import { normalizeAccountKey } from '../lib/myAccounts';

export interface DiscoveredAccount {
  playerKey: string;
  name: string;
  games: number;
}

interface MyAccountsModalProps {
  isOpen: boolean;
  selectedKeys: string[];
  discoveredAccounts: DiscoveredAccount[];
  onSave: (keys: string[]) => void;
  onClose: () => void;
}

export const MyAccountsModal: React.FC<MyAccountsModalProps> = ({
  isOpen,
  selectedKeys,
  discoveredAccounts,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<string[]>(selectedKeys);
  const [manualInput, setManualInput] = useState('');
  const [search, setSearch] = useState('');

  React.useEffect(() => {
    if (!isOpen) return;
    setDraft(selectedKeys);
    setManualInput('');
    setSearch('');
  }, [isOpen, selectedKeys]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const draftSet = useMemo(() => new Set(draft), [draft]);

  const filteredDiscovered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return discoveredAccounts.filter((a) =>
      q ? a.name.toLowerCase().includes(q) : true
    );
  }, [discoveredAccounts, search]);

  if (!isOpen) return null;

  const toggleKey = (key: string) => {
    setDraft((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const key = normalizeAccountKey(manualInput);
    if (!key) return;
    if (!draft.includes(key)) {
      setDraft((prev) => [...prev, key]);
    }
    setManualInput('');
  };

  const nameByKey = new Map(discoveredAccounts.map((a) => [a.playerKey, a.name]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white">내 계정 관리 (본계 · 부계 통합)</h2>
              <p className="text-[11px] text-slate-400">
                여러 계정을 체크하면 모두 &lsquo;내 전적(ME)&rsquo;으로 합산·표시됩니다.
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

        <div className="p-5 space-y-4 text-xs overflow-y-auto">
          {/* Selected Chips */}
          <div>
            <div className="text-[11px] font-semibold text-slate-400 mb-2">
              선택된 내 계정 ({draft.length}개)
            </div>
            {draft.length === 0 ? (
              <div className="rounded-xl bg-slate-950/60 border border-dashed border-slate-800 px-3 py-2.5 text-slate-500">
                아직 선택된 계정이 없습니다. 아래 목록에서 체크하거나 닉네임을 직접 추가하세요.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {draft.map((key) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-semibold"
                  >
                    <span className="text-[10px] px-1 rounded bg-emerald-500 text-slate-950 font-extrabold">
                      ME
                    </span>
                    {nameByKey.get(key) || key}
                    <button
                      type="button"
                      onClick={() => toggleKey(key)}
                      className="text-emerald-300/70 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Manual Input */}
          <form onSubmit={handleAddManual} className="flex items-center gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="소환사명 직접 추가 (태그 제외, 예: 민수부계정)"
              className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              추가
            </button>
          </form>

          {/* Discovered Accounts List */}
          {discoveredAccounts.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-400">
                  리플레이에서 발견된 계정 ({discoveredAccounts.length}명)
                </span>
                <div className="relative">
                  <Search className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="닉네임 필터..."
                    className="pl-7 pr-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                {filteredDiscovered.map((acc) => {
                  const checked = draftSet.has(acc.playerKey);
                  return (
                    <button
                      key={acc.playerKey}
                      type="button"
                      onClick={() => toggleKey(acc.playerKey)}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                        checked
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                            checked
                              ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                              : 'border-slate-600 bg-slate-900'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="font-semibold truncate">{acc.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {acc.games}판
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              저장 ({draft.length}개 계정)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
