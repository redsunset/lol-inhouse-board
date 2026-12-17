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
  User,
} from 'lucide-react';
import type { MatchCategory, ParsedMatch } from './types/rofl';
import { parseRoflFile } from './lib/roflParser';
import {
  clearAllMatches,
  deleteMatchById,
  exportMatchesToJson,
  loadAllMatches,
  parseImportedBundle,
  saveMatches,
} from './lib/storage';
import {
  generateSampleInhouseMatches,
  SAMPLE_DEFAULT_MY_ACCOUNTS,
} from './lib/sampleData';
import { aggregateInhouseStats } from './lib/analytics';
import { aggregatePersonalStats } from './lib/personalAnalytics';
import {
  loadMyAccountKeys,
  normalizeAccountKey,
  saveMyAccountKeys,
} from './lib/myAccounts';
import { DropZoneHeader } from './components/DropZoneHeader';
import {
  MyAccountsModal,
  type DiscoveredAccount,
} from './components/MyAccountsModal';
import { OverviewTab } from './components/OverviewTab';
import { EfficiencyTab } from './components/EfficiencyTab';
import { SynergyTab } from './components/SynergyTab';
import { ChampionsTab } from './components/ChampionsTab';
import { MatchDetailTab } from './components/MatchDetailTab';
import { PersonalTab } from './components/PersonalTab';

type InhouseTabId = 'overview' | 'efficiency' | 'synergy' | 'champions' | 'matches';
type PersonalTabId = 'personal-overview' | 'personal-matches';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

export const App: React.FC = () => {
  const [matches, setMatches] = useState<ParsedMatch[]>([]);
  const [mode, setMode] = useState<MatchCategory>('inhouse');
  const [inhouseTab, setInhouseTab] = useState<InhouseTabId>('overview');
  const [personalTab, setPersonalTab] = useState<PersonalTabId>('personal-overview');
  const [includeInhouseInPersonal, setIncludeInhouseInPersonal] = useState<boolean>(true);
  const [selectedMatchId, setSelectedMatchId] = useState<string | undefined>();
  const [selectedSynergyPlayer, setSelectedSynergyPlayer] = useState<string | undefined>();

  const [myAccountKeys, setMyAccountKeys] = useState<string[]>(() => loadMyAccountKeys());
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  const [isParsing, setIsParsing] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // 초기 로드: IndexedDB에서 저장된 경기 기록 불러오기
  useEffect(() => {
    (async () => {
      const saved = await loadAllMatches();
      setMatches(saved);
      setIsLoaded(true);
    })();
  }, []);

  const myAccountSet = useMemo(() => new Set(myAccountKeys), [myAccountKeys]);

  const inhouseMatches = useMemo(
    () => matches.filter((m) => (m.category ?? 'inhouse') === 'inhouse'),
    [matches]
  );

  const personalOnlyMatches = useMemo(
    () => matches.filter((m) => m.category === 'personal'),
    [matches]
  );

  const personalSourceMatches = useMemo(
    () => (includeInhouseInPersonal ? matches : personalOnlyMatches),
    [includeInhouseInPersonal, matches, personalOnlyMatches]
  );

  const inhouseSummary = useMemo(
    () => aggregateInhouseStats(inhouseMatches),
    [inhouseMatches]
  );

  const personalSummary = useMemo(
    () => aggregatePersonalStats(personalSourceMatches, myAccountSet),
    [personalSourceMatches, myAccountSet]
  );

  const discoveredAccounts = useMemo<DiscoveredAccount[]>(() => {
    const map = new Map<string, { name: string; games: number }>();
    for (const m of matches) {
      for (const p of m.players) {
        const cur = map.get(p.playerKey) ?? { name: p.name, games: 0 };
        cur.name = p.name;
        cur.games += 1;
        map.set(p.playerKey, cur);
      }
    }
    return [...map.entries()]
      .map(([playerKey, v]) => ({ playerKey, name: v.name, games: v.games }))
      .sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
  }, [matches]);

  const hasSample = useMemo(() => matches.some((m) => m.isSample), [matches]);

  const handleSaveMyAccounts = (keys: string[]) => {
    const normalized = [...new Set(keys.map(normalizeAccountKey).filter(Boolean))];
    setMyAccountKeys(normalized);
    saveMyAccountKeys(normalized);
    showToast('success', `내 계정 ${normalized.length}개가 저장되었습니다.`);
  };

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
          parsedNew.push({ ...parsed, category: mode });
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
      const label = mode === 'inhouse' ? '내전' : '개인 전적';
      if (parsedNew.length > 0) parts.push(`[${label}] ${parsedNew.length}판 추가 완료`);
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
    if (myAccountKeys.length === 0) {
      const defaultKeys = SAMPLE_DEFAULT_MY_ACCOUNTS.map(normalizeAccountKey);
      setMyAccountKeys(defaultKeys);
      saveMyAccountKeys(defaultKeys);
    }
    showToast('success', '샘플 내전 8판 + 개인 4판(본계·부계)을 불러왔습니다!');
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
    showToast('success', `${matches.length}판 데이터를 JSON으로 저장했습니다.`);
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
      showToast('success', `JSON에서 ${imported.length}판 기록을 병합했습니다.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'JSON 가져오기 실패');
    }
  };

  const handleDeleteMatch = async (id: string) => {
    await deleteMatchById(id);
    setMatches((prev) => prev.filter((m) => m.id !== id));
    showToast('success', '경기를 삭제했습니다.');
  };

  const handleChangeMatchCategory = async (id: string, nextCategory: MatchCategory) => {
    const target = matches.find((m) => m.id === id);
    if (!target) return;
    const updated: ParsedMatch = { ...target, category: nextCategory };
    await saveMatches([updated]);
    setMatches((prev) => prev.map((m) => (m.id === id ? updated : m)));
    showToast(
      'success',
      `경기를 [${nextCategory === 'personal' ? '개인 전적' : '내전'}] 칸으로 이동했습니다.`
    );
  };

  const handleClearAll = async () => {
    if (!window.confirm('저장된 모든 경기 기록을 초기화할까요?')) return;
    await clearAllMatches();
    setMatches([]);
    showToast('success', '모든 기록을 초기화했습니다.');
  };

  const inhouseTabs: { id: InhouseTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: '종합 랭킹', icon: <Trophy className="w-4 h-4" /> },
    { id: 'efficiency', label: '가성비 · 범인 리포트', icon: <Flame className="w-4 h-4" /> },
    { id: 'synergy', label: '듀오 · 천적 상성', icon: <HeartHandshake className="w-4 h-4" /> },
    { id: 'champions', label: '챔피언 메타', icon: <Swords className="w-4 h-4" /> },
    { id: 'matches', label: `경기 상세 (${inhouseMatches.length})`, icon: <LayoutList className="w-4 h-4" /> },
  ];

  const personalTabs: { id: PersonalTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'personal-overview', label: '내 통합 전적', icon: <User className="w-4 h-4" /> },
    {
      id: 'personal-matches',
      label: `경기 상세 (${personalSourceMatches.length})`,
      icon: <LayoutList className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <DropZoneHeader
        mode={mode}
        onChangeMode={(nextMode) => setMode(nextMode)}
        inhouseCount={inhouseMatches.length}
        personalCount={personalOnlyMatches.length}
        matchCount={matches.length}
        myAccountCount={myAccountKeys.length}
        hasSample={hasSample}
        isParsing={isParsing}
        onOpenMyAccounts={() => setIsAccountModalOpen(true)}
        onFilesSelected={handleFilesSelected}
        onLoadSample={handleLoadSample}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onClearAll={handleClearAll}
      />

      <MyAccountsModal
        isOpen={isAccountModalOpen}
        selectedKeys={myAccountKeys}
        discoveredAccounts={discoveredAccounts}
        onSave={handleSaveMyAccounts}
        onClose={() => setIsAccountModalOpen(false)}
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
              내전 리그 &amp; 내 멀티 계정 전적 분석
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              리플레이 파일(<code className="text-amber-300">.rofl</code>)을 드래그&amp;드롭하면{' '}
              <strong>내전 전용 ELO·듀오/천적·가성비 분석</strong>은 물론,{' '}
              <strong>본계정과 부계정을 묶은 개인 통합 전적</strong>까지 브라우저에서 즉시 분석합니다.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                샘플 데이터(내전 8판 + 개인 4판)로 체험하기
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs">
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="font-bold text-amber-300 mb-1">1. 내전 &amp; 개인 모드 분리</div>
                <p className="text-slate-400">
                  내전 리그 통계와 내 솔랭/일반 개인 전적을 깔끔하게 나눠 관리할 수 있습니다.
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="font-bold text-emerald-300 mb-1">2. 본계 · 부계 통합 (ME)</div>
                <p className="text-slate-400">
                  내 계정을 여러 개 체크해 두면 어떤 부계로 플레이해도 내 전적으로 자동 합산됩니다.
                </p>
              </div>
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5">
                <div className="font-bold text-sky-300 mb-1">3. 가성비 &amp; 범인 찾기</div>
                <p className="text-slate-400">
                  1k골드당 딜량, 회색화면 지분율, 맞라이너 1:1 성적표, 재미 뱃지로 팩트폭력!
                </p>
              </div>
            </div>
          </div>
        ) : mode === 'inhouse' ? (
          /* Inhouse Mode */
          <div className="space-y-6">
            <nav className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-3">
              {inhouseTabs.map((tab) => {
                const active = inhouseTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInhouseTab(tab.id)}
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

            {inhouseMatches.length === 0 ? (
              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center text-sm text-slate-400">
                내전 칸에 등록된 경기가 없습니다. 상단 드롭존에 `.rofl` 파일을 추가해 주세요.
              </div>
            ) : (
              <>
                {inhouseTab === 'overview' && (
                  <OverviewTab
                    summary={inhouseSummary}
                    myAccountSet={myAccountSet}
                    onSelectPlayer={(playerKey) => {
                      setSelectedSynergyPlayer(playerKey);
                      setInhouseTab('synergy');
                    }}
                  />
                )}
                {inhouseTab === 'efficiency' && <EfficiencyTab summary={inhouseSummary} />}
                {inhouseTab === 'synergy' && (
                  <SynergyTab
                    summary={inhouseSummary}
                    matches={inhouseMatches}
                    initialPlayerKey={selectedSynergyPlayer}
                  />
                )}
                {inhouseTab === 'champions' && <ChampionsTab summary={inhouseSummary} />}
                {inhouseTab === 'matches' && (
                  <MatchDetailTab
                    matches={inhouseMatches}
                    myAccountSet={myAccountSet}
                    initialMatchId={selectedMatchId}
                    onDeleteMatch={handleDeleteMatch}
                    onChangeMatchCategory={handleChangeMatchCategory}
                  />
                )}
              </>
            )}
          </div>
        ) : (
          /* Personal Mode */
          <div className="space-y-6">
            <nav className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-3">
              {personalTabs.map((tab) => {
                const active = personalTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPersonalTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {personalTab === 'personal-overview' && (
              <PersonalTab
                summary={personalSummary}
                myAccountKeys={myAccountKeys}
                includeInhouse={includeInhouseInPersonal}
                onToggleIncludeInhouse={setIncludeInhouseInPersonal}
                onOpenAccountModal={() => setIsAccountModalOpen(true)}
                onSelectMatch={(matchId) => {
                  setSelectedMatchId(matchId);
                  setPersonalTab('personal-matches');
                }}
              />
            )}

            {personalTab === 'personal-matches' && (
              <MatchDetailTab
                matches={personalSourceMatches}
                myAccountSet={myAccountSet}
                initialMatchId={selectedMatchId}
                onDeleteMatch={handleDeleteMatch}
                onChangeMatchCategory={handleChangeMatchCategory}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
