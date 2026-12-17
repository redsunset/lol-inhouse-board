import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Flame,
  HeartHandshake,
  Swords,
  LayoutList,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type { ParsedMatch } from './types/rofl';
import { parseRoflFile } from './lib/roflParser';
import {
  clearAllMatches,
  deleteMatchById,
  exportMatchesToJson,
  loadAllMatches,
  parseImportedBundle,
  saveMatches,
} from './lib/storage';
import { generateSampleInhouseMatches } from './lib/sampleData';
import { aggregateInhouseStats } from './lib/analytics';
import { loadAiSettings, saveAiSettings, type AiSettings } from './lib/geminiClient';
import { DropZoneHeader } from './components/DropZoneHeader';
import { AiSettingsModal } from './components/AiSettingsModal';
import { OverviewTab } from './components/OverviewTab';
import { EfficiencyTab } from './components/EfficiencyTab';
import { SynergyTab } from './components/SynergyTab';
import { ChampionsTab } from './components/ChampionsTab';
import { MatchDetailTab } from './components/MatchDetailTab';

type TabId = 'overview' | 'efficiency' | 'synergy' | 'champions' | 'matches';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export const App: React.FC = () => {
  const [matches, setMatches] = useState<ParsedMatch[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [selectedSynergyPlayer, setSelectedSynergyPlayer] = useState<string | undefined>();
  const [isParsing, setIsParsing] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const handleSaveAiSettings = (next: AiSettings) => {
    setAiSettings(next);
    saveAiSettings(next);
    showToast(
      'success',
      next.apiKey
        ? `Gemini AI 설정을 저장했습니다. (${next.model})`
        : 'Gemini API 키를 삭제했습니다.'
    );
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // 초기 로드: IndexedDB에서 저장된 내전 기록 불러오기
  useEffect(() => {
    (async () => {
      const saved = await loadAllMatches();
      setMatches(saved);
      setIsLoaded(true);
    })();
  }, []);

  const summary = useMemo(() => aggregateInhouseStats(matches), [matches]);
  const hasSample = useMemo(() => matches.some((m) => m.isSample), [matches]);

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setIsParsing(true);
    const existingIds = new Set(matches.map((m) => m.id));
    const parsedNew: ParsedMatch[] = [];
    let duplicates = 0;
    const errors: string[] = [];

    for (const file of files) {
      try {
        const parsed = await parseRoflFile(file);
        if (existingIds.has(parsed.id)) {
          duplicates++;
        } else {
          existingIds.add(parsed.id);
          parsedNew.push(parsed);
        }
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `${file.name} 파싱 실패`);
      }
    }

    if (parsedNew.length > 0) {
      await saveMatches(parsedNew);
      setMatches((prev) =>
        [...parsedNew, ...prev].sort((a, b) => b.playedAt - a.playedAt)
      );
    }

    setIsParsing(false);

    if (errors.length > 0 && parsedNew.length === 0) {
      showToast('error', errors[0]);
    } else {
      const parts: string[] = [];
      if (parsedNew.length > 0) parts.push(`${parsedNew.length}판 추가 완료`);
      if (duplicates > 0) parts.push(`중복 ${duplicates}판 제외`);
      if (errors.length > 0) parts.push(`오류 ${errors.length}건`);
      showToast(errors.length > 0 ? 'error' : 'success', parts.join(' · '));
    }
  };

  const handleLoadSample = async () => {
    const samples = generateSampleInhouseMatches();
    await saveMatches(samples);
    setMatches((prev) => {
      const nonSample = prev.filter((m) => !m.isSample);
      return [...samples, ...nonSample].sort((a, b) => b.playedAt - a.playedAt);
    });
    showToast('success', '샘플 내전 8판(12명 멤버)을 불러왔습니다!');
  };

  const handleExportJson = () => {
    const json = exportMatchesToJson(matches);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rofl-inhouse-board-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', `${matches.length}판 내전 데이터를 JSON으로 저장했습니다.`);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedBundle(text);
      if (imported.length === 0) {
        showToast('error', '가져올 경기 데이터가 없습니다.');
        return;
      }
      await saveMatches(imported);
      setMatches((prev) => {
        const map = new Map(prev.map((m) => [m.id, m]));
        for (const m of imported) map.set(m.id, m);
        return [...map.values()].sort((a, b) => b.playedAt - a.playedAt);
      });
      showToast('success', `JSON에서 ${imported.length}판 내전 기록을 병합했습니다.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'JSON 가져오기 실패');
    }
  };

  const handleDeleteMatch = async (id: string) => {
    await deleteMatchById(id);
    setMatches((prev) => prev.filter((m) => m.id !== id));
    showToast('success', '경기를 삭제했습니다.');
  };

  const handleClearAll = async () => {
    if (!window.confirm('저장된 모든 내전 기록을 초기화할까요?')) return;
    await clearAllMatches();
    setMatches([]);
    showToast('success', '모든 내전 기록을 초기화했습니다.');
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: '종합 랭킹', icon: <Trophy className="w-4 h-4" /> },
    { id: 'efficiency', label: '가성비 · 범인 리포트', icon: <Flame className="w-4 h-4" /> },
    { id: 'synergy', label: '듀오 · 천적 상성', icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'champions', label: '챔피언 메타', icon: <Swords className="w-4 h-4" /> },
    { id: 'matches', label: `경기 상세 (${matches.length})`, icon: <LayoutList className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <DropZoneHeader
        matchCount={matches.length}
        hasSample={hasSample}
        isParsing={isParsing}
        hasAiKey={Boolean(aiSettings.apiKey.trim())}
        onOpenAiSettings={() => setIsAiModalOpen(true)}
        onFilesSelected={handleFilesSelected}
        onLoadSample={handleLoadSample}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onClearAll={handleClearAll}
      />

      <AiSettingsModal
        isOpen={isAiModalOpen}
        settings={aiSettings}
        onSave={handleSaveAiSettings}
        onClose={() => setIsAiModalOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border shadow-xl text-xs font-semibold ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/95 border-rose-500/40 text-rose-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400" />
            )}
            {toast.message}
          </div>
        </div>
      )}

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        {!isLoaded ? (
          <div className="py-20 text-center text-sm text-slate-400">불러오는 중...</div>
        ) : matches.length === 0 ? (
          /* Empty Welcome State */
          <div className="max-w-2xl mx-auto my-12 rounded-3xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800 p-8 sm:p-10 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-5">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              OP.GG에 안 잡히는 우리만의 내전 리그
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              내전(커스텀 게임) 리플레이 파일(<code className="text-amber-300">.rofl</code>)을
              드래그&amp;드롭하면 <strong>자체 ELO 랭킹 · 황금 듀오/천적 상성 · 1,000골드당 딜량(가성비) · 맞라이너 1:1 비교 · 오늘의 범인</strong>을
              브라우저에서 즉시 분석합니다.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                샘플 내전 8판으로 바로 체험하기
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs">
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="font-bold text-amber-300 mb-1">1. 서버 업로드 없음</div>
                <p className="text-slate-400">
                  30MB 리플레이도 앞/뒤 메타데이터만 브라우저에서 0.1초 만에 읽습니다.
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="font-bold text-emerald-300 mb-1">2. 가성비 &amp; 범인 찾기</div>
                <p className="text-slate-400">
                  단순 딜량이 아닌 골드 대비 효율, 회색화면 지분율, 먹튀 뱃지로 팩트폭력!
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="font-bold text-sky-300 mb-1">3. 디스코드 간편 공유</div>
                <p className="text-slate-400">
                  집계된 데이터를 JSON 한 파일로 저장해 팀원들과 그대로 공유할 수 있습니다.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Navigation Tabs */}
            <nav className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-3">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {/* Tab Views */}
            {activeTab === 'overview' && (
              <OverviewTab
                summary={summary}
                onSelectPlayer={(playerKey) => {
                  setSelectedSynergyPlayer(playerKey);
                  setActiveTab('synergy');
                }}
              />
            )}
            {activeTab === 'efficiency' && <EfficiencyTab summary={summary} />}
            {activeTab === 'synergy' && (
              <SynergyTab
                summary={summary}
                matches={matches}
                initialPlayerKey={selectedSynergyPlayer}
              />
            )}
            {activeTab === 'champions' && <ChampionsTab summary={summary} />}
            {activeTab === 'matches' && (
              <MatchDetailTab
                matches={matches}
                aiSettings={aiSettings}
                onOpenAiSettings={() => setIsAiModalOpen(true)}
                onDeleteMatch={handleDeleteMatch}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
