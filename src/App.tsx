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
import type { InhouseGroup, MatchCategory, ParsedMatch } from './types/rofl';
import { computeMatchFingerprint, enrichMatchMetadata, parseRoflFile } from './lib/roflParser';
import {
  clearAllMatches,
  deleteMatchById,
  exportMatchesToJson,
  loadAllMatches,
  parseImportedBundle,
  saveMatches,
} from './lib/storage';
import {
  createNextInhouseGroup,
  DEFAULT_INHOUSE_GROUP_ID,
  loadInhouseGroups,
  resolveMatchGroupId,
  SAMPLE_INHOUSE_GROUPS,
  saveInhouseGroups,
} from './lib/inhouseGroups';
import {
  generateSampleInhouseMatches,
  SAMPLE_DEFAULT_MY_ACCOUNTS,
} from './lib/sampleData';
import { aggregateInhouseStats } from './lib/analytics';
import { aggregatePersonalStats } from './lib/personalAnalytics';
import {
  loadMyAccountKeys,
  NO_MY_ACCOUNT_OVERRIDE,
  normalizeAccountKey,
  saveMyAccountKeys,
} from './lib/myAccounts';
import {
  parseHashToRoute,
  pushRouteHash,
  type InhouseTabId,
  type PersonalTabId,
  type RouteState,
} from './lib/router';
import { DropZoneHeader } from './components/DropZoneHeader';
import {
  MyAccountsModal,
  type DiscoveredAccount,
} from './components/MyAccountsModal';
import {
  JsonImportModal,
  type JsonImportTarget,
} from './components/JsonImportModal';
import { OverviewTab } from './components/OverviewTab';
import { EfficiencyTab } from './components/EfficiencyTab';
import { SynergyTab } from './components/SynergyTab';
import { ChampionsTab } from './components/ChampionsTab';
import { MatchDetailTab } from './components/MatchDetailTab';
import { PersonalTab } from './components/PersonalTab';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

interface PendingJsonImport {
  fileName: string;
  inhouseMatches: ParsedMatch[];
  personalMatches: ParsedMatch[];
}

export const App: React.FC = () => {
  const [realMatches, setRealMatches] = useState<ParsedMatch[]>([]);
  const [sampleMatches, setSampleMatches] = useState<ParsedMatch[] | null>(null);
  const [inhouseGroups, setInhouseGroups] = useState<InhouseGroup[]>(() => loadInhouseGroups());
  const [sampleGroups, setSampleGroups] = useState<InhouseGroup[]>(() =>
    SAMPLE_INHOUSE_GROUPS.map((g) => ({ ...g }))
  );

  const initialRoute = useMemo(() => parseHashToRoute(window.location.hash), []);
  const [mode, setMode] = useState<MatchCategory>(initialRoute.mode);
  const [inhouseTab, setInhouseTab] = useState<InhouseTabId>(initialRoute.inhouseTab);
  const [personalTab, setPersonalTab] = useState<PersonalTabId>(initialRoute.personalTab);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    initialRoute.groupId ?? DEFAULT_INHOUSE_GROUP_ID
  );
  const [includeInhouseInPersonal, setIncludeInhouseInPersonal] = useState<boolean>(true);
  const [selectedMatchId, setSelectedMatchId] = useState<string | undefined>(initialRoute.matchId);
  const [selectedSynergyPlayer, setSelectedSynergyPlayer] = useState<string | undefined>(
    initialRoute.playerKey
  );

  const isSampleSession = sampleMatches !== null;
  const activeGroups = isSampleSession ? sampleGroups : inhouseGroups;
  const activeGroupId = activeGroups.some((g) => g.id === selectedGroupId)
    ? selectedGroupId
    : (activeGroups[0]?.id ?? DEFAULT_INHOUSE_GROUP_ID);
  const activeGroup = activeGroups.find((g) => g.id === activeGroupId) ?? activeGroups[0];

  const navigateTo = (partial: Partial<RouteState>, replace = false) => {
    const next: RouteState = {
      mode: partial.mode ?? mode,
      inhouseTab: partial.inhouseTab ?? inhouseTab,
      personalTab: partial.personalTab ?? personalTab,
      groupId: 'groupId' in partial ? partial.groupId : activeGroupId,
      matchId: 'matchId' in partial ? partial.matchId : selectedMatchId,
      playerKey: 'playerKey' in partial ? partial.playerKey : selectedSynergyPlayer,
    };
    setMode(next.mode);
    setInhouseTab(next.inhouseTab);
    setPersonalTab(next.personalTab);
    if (next.groupId) {
      setSelectedGroupId(next.groupId);
    }
    setSelectedMatchId(next.matchId);
    setSelectedSynergyPlayer(next.playerKey);
    pushRouteHash(next, replace);
  };

  // 초기 해시 세팅 및 브라우저 뒤로가기/앞으로가기(popstate) 동기화
  useEffect(() => {
    if (!window.location.hash) {
      pushRouteHash(initialRoute, true);
    }
    const handlePopState = () => {
      const parsed = parseHashToRoute(window.location.hash);
      setMode(parsed.mode);
      setInhouseTab(parsed.inhouseTab);
      setPersonalTab(parsed.personalTab);
      setSelectedGroupId(parsed.groupId ?? DEFAULT_INHOUSE_GROUP_ID);
      setSelectedMatchId(parsed.matchId);
      setSelectedSynergyPlayer(parsed.playerKey);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [initialRoute]);

  const [myAccountKeys, setMyAccountKeys] = useState<string[]>(() => loadMyAccountKeys());
  const [sampleAccountKeys, setSampleAccountKeys] = useState<string[]>(() =>
    SAMPLE_DEFAULT_MY_ACCOUNTS.map(normalizeAccountKey)
  );
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [pendingJsonImport, setPendingJsonImport] = useState<PendingJsonImport | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const matches = sampleMatches ?? realMatches;
  const activeMyAccountKeys = isSampleSession ? sampleAccountKeys : myAccountKeys;

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // 초기 로드: IndexedDB에서 실제 경기 기록만 불러오기 (과거 저장된 샘플 잔여분 자동 정리)
  useEffect(() => {
    (async () => {
      const saved = await loadAllMatches();
      const legacySamples = saved.filter((m) => m.isSample);
      if (legacySamples.length > 0) {
        for (const s of legacySamples) {
          await deleteMatchById(s.id);
        }
      }
      setRealMatches(saved.filter((m) => !m.isSample));
      setIsLoaded(true);
    })();
  }, []);

  const myAccountSet = useMemo(() => new Set(activeMyAccountKeys), [activeMyAccountKeys]);

  const allInhouseMatches = useMemo(
    () => matches.filter((m) => (m.category ?? 'inhouse') === 'inhouse'),
    [matches]
  );

  const groupMatchCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of activeGroups) {
      counts[g.id] = 0;
    }
    for (const m of allInhouseMatches) {
      const gid = resolveMatchGroupId(m, activeGroups);
      counts[gid] = (counts[gid] ?? 0) + 1;
    }
    return counts;
  }, [activeGroups, allInhouseMatches]);

  const realGroupMatchCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of inhouseGroups) {
      counts[g.id] = 0;
    }
    for (const m of realMatches) {
      if ((m.category ?? 'inhouse') !== 'inhouse') continue;
      const gid = resolveMatchGroupId(m, inhouseGroups);
      counts[gid] = (counts[gid] ?? 0) + 1;
    }
    return counts;
  }, [inhouseGroups, realMatches]);

  const inhouseMatches = useMemo(
    () => allInhouseMatches.filter((m) => resolveMatchGroupId(m, activeGroups) === activeGroupId),
    [allInhouseMatches, activeGroups, activeGroupId]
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

  const handleSaveMyAccounts = (keys: string[]) => {
    const normalized = [...new Set(keys.map(normalizeAccountKey).filter(Boolean))];
    if (isSampleSession) {
      setSampleAccountKeys(normalized);
      showToast('success', `샘플 세션 내 계정 ${normalized.length}개가 적용되었습니다.`);
      return;
    }
    setMyAccountKeys(normalized);
    saveMyAccountKeys(normalized);
    showToast('success', `내 계정 ${normalized.length}개가 저장되었습니다.`);
  };

  const handleSelectGroup = (groupId: string) => {
    navigateTo({
      mode: 'inhouse',
      groupId,
      matchId: undefined,
      playerKey: undefined,
    });
  };

  const handleAddGroup = () => {
    const created = createNextInhouseGroup(activeGroups);
    if (isSampleSession) {
      setSampleGroups((prev) => [...prev, created]);
    } else {
      setInhouseGroups((prev) => {
        const next = [...prev, created];
        saveInhouseGroups(next);
        return next;
      });
    }
    navigateTo({
      mode: 'inhouse',
      groupId: created.id,
      matchId: undefined,
      playerKey: undefined,
    });
    showToast('success', `[${created.name}] 내전 세션을 추가했습니다.`);
  };

  const handleRenameGroup = (groupId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const updater = (prev: InhouseGroup[]) =>
      prev.map((g) => (g.id === groupId ? { ...g, name: trimmed } : g));

    if (isSampleSession) {
      setSampleGroups(updater);
    } else {
      setInhouseGroups((prev) => {
        const next = updater(prev);
        saveInhouseGroups(next);
        return next;
      });
    }
    showToast('success', `세션 이름을 [${trimmed}](으)로 변경했습니다.`);
  };

  const handleDeleteGroup = async (groupId: string) => {
    if (activeGroups.length <= 1) return;
    const target = activeGroups.find((g) => g.id === groupId);
    if (!target) return;

    const groupMatches = allInhouseMatches.filter(
      (m) => resolveMatchGroupId(m, activeGroups) === groupId
    );
    if (groupMatches.length > 0) {
      const ok = window.confirm(
        `[${target.name}] 세션과 포함된 ${groupMatches.length}판의 경기 기록을 함께 삭제할까요?`
      );
      if (!ok) return;
    }

    const remainingGroups = activeGroups.filter((g) => g.id !== groupId);
    const deleteIds = new Set(groupMatches.map((m) => m.id));

    if (isSampleSession) {
      setSampleGroups(remainingGroups);
      if (deleteIds.size > 0) {
        setSampleMatches((prev) => (prev ? prev.filter((m) => !deleteIds.has(m.id)) : null));
      }
    } else {
      setInhouseGroups(remainingGroups);
      saveInhouseGroups(remainingGroups);
      if (deleteIds.size > 0) {
        for (const id of deleteIds) {
          await deleteMatchById(id);
        }
        setRealMatches((prev) => prev.filter((m) => !deleteIds.has(m.id)));
      }
    }

    if (activeGroupId === groupId && remainingGroups[0]) {
      navigateTo(
        {
          mode: 'inhouse',
          groupId: remainingGroups[0].id,
          matchId: undefined,
          playerKey: undefined,
        },
        true
      );
    }
    showToast('success', `[${target.name}] 세션을 삭제했습니다.`);
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    // 샘플 체험 중 실제 .rofl 업로드 시 자동으로 체험 종료 후 실제 데이터에 추가
    const targetGroupId = isSampleSession
      ? (inhouseGroups.some((g) => g.id === selectedGroupId)
          ? selectedGroupId
          : (inhouseGroups[0]?.id ?? DEFAULT_INHOUSE_GROUP_ID))
      : activeGroupId;
    const targetGroupName =
      inhouseGroups.find((g) => g.id === targetGroupId)?.name ?? '내전';

    if (isSampleSession) {
      setSampleMatches(null);
    }

    setIsParsing(true);
    const existingById = new Map(realMatches.map((m) => [m.id, m]));
    const existingByFp = new Map(realMatches.map((m) => [computeMatchFingerprint(m), m]));
    const parsedNew: ParsedMatch[] = [];
    const enrichedMatches = new Map<string, ParsedMatch>();
    let duplicates = 0;
    const errors: string[] = [];

    for (const file of files) {
      try {
        const parsed = await parseRoflFile(file);
        const fingerprint = computeMatchFingerprint(parsed);
        const existingMatch = existingById.get(parsed.id) ?? existingByFp.get(fingerprint);

        if (existingMatch) {
          const base = enrichedMatches.get(existingMatch.id) ?? existingMatch;
          const updated = enrichMatchMetadata(base, parsed);
          if (updated) {
            enrichedMatches.set(updated.id, updated);
            existingById.set(updated.id, updated);
            existingByFp.set(fingerprint, updated);
          } else {
            duplicates++;
          }
        } else {
          const nextMatch: ParsedMatch = {
            ...parsed,
            category: mode,
            ...(mode === 'inhouse' ? { inhouseGroupId: targetGroupId } : {}),
          };
          existingById.set(nextMatch.id, nextMatch);
          existingByFp.set(fingerprint, nextMatch);
          parsedNew.push(nextMatch);
        }
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `${file.name} 파싱 실패`);
      }
    }

    const enrichedList = [...enrichedMatches.values()];
    if (parsedNew.length > 0 || enrichedList.length > 0) {
      await saveMatches([...parsedNew, ...enrichedList]);
      setRealMatches((prev) =>
        [
          ...parsedNew,
          ...prev.map((m) => enrichedMatches.get(m.id) ?? m),
        ].sort((a, b) => b.playedAt - a.playedAt)
      );
    }

    setIsParsing(false);

    if (errors.length > 0 && parsedNew.length === 0 && enrichedList.length === 0) {
      showToast('error', errors[0]);
    } else {
      const parts: string[] = [];
      const label = mode === 'inhouse' ? targetGroupName : '개인 전적';
      if (parsedNew.length > 0) parts.push(`[${label}] ${parsedNew.length}판 추가 완료`);
      if (enrichedList.length > 0) {
        parts.push(`기존 경기 ${enrichedList.length}판 룬·와드 정보 보강 완료`);
      }
      if (duplicates > 0) parts.push(`중복 ${duplicates}판 제외`);
      if (errors.length > 0) parts.push(`오류 ${errors.length}건`);
      showToast(errors.length > 0 ? 'error' : 'success', parts.join(' · '));
    }
  };

  const handleToggleSampleSession = () => {
    if (isSampleSession) {
      setSampleMatches(null);
      showToast('success', '샘플 체험을 종료하고 내 데이터로 돌아왔습니다.');
    } else {
      const generated = generateSampleInhouseMatches().map((m, idx) =>
        (m.category ?? 'inhouse') === 'inhouse'
          ? { ...m, inhouseGroupId: idx % 3 === 0 ? 'group-2' : 'group-1' }
          : m
      );
      setSampleGroups(SAMPLE_INHOUSE_GROUPS.map((g) => ({ ...g })));
      setSampleMatches(generated);
      setSampleAccountKeys(SAMPLE_DEFAULT_MY_ACCOUNTS.map(normalizeAccountKey));
      setSelectedGroupId('group-1');
      showToast('success', '임시 샘플 체험 세션을 열었습니다. (내 데이터와 분리됨)');
    }
  };

  const handleExportJson = () => {
    const json = exportMatchesToJson(realMatches, inhouseGroups);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rofl-inhouse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', `${realMatches.length}판 기록을 JSON 파일로 백업했습니다.`);
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const bundle = parseImportedBundle(text);
      const rawImported = bundle.matches.filter((m) => !m.isSample);
      if (rawImported.length === 0) {
        showToast('error', '가져올 경기 데이터가 없습니다.');
        return;
      }

      // 파일 내부 중복 제거 (ID + 내용 핑거프린트 기준)
      const deduped: ParsedMatch[] = [];
      const seenIds = new Set<string>();
      const seenFps = new Set<string>();
      for (const m of rawImported) {
        const fp = computeMatchFingerprint(m);
        if (seenIds.has(m.id) || seenFps.has(fp)) continue;
        seenIds.add(m.id);
        seenFps.add(fp);
        deduped.push(m);
      }

      const importedInhouse = deduped.filter((m) => (m.category ?? 'inhouse') === 'inhouse');
      const importedPersonal = deduped.filter((m) => m.category === 'personal');

      // 개인 전적만 포함된 JSON이면 바로 개인 전적에 병합
      if (importedInhouse.length === 0) {
        if (isSampleSession) {
          setSampleMatches(null);
        }
        const occupiedIds = new Set(realMatches.map((m) => m.id));
        const existingPersonalFps = new Set(
          realMatches
            .filter((m) => m.category === 'personal')
            .map((m) => computeMatchFingerprint(m))
        );
        const existingPersonalIds = new Set(
          realMatches.filter((m) => m.category === 'personal').map((m) => m.id)
        );
        const toAdd: ParsedMatch[] = [];
        let skipped = 0;

        for (const m of importedPersonal) {
          const fp = computeMatchFingerprint(m);
          if (existingPersonalIds.has(m.id) || existingPersonalFps.has(fp)) {
            skipped++;
            continue;
          }
          let nextId = m.id;
          let suffix = 1;
          while (occupiedIds.has(nextId)) {
            nextId = `${m.id}#personal${suffix > 1 ? `-${suffix}` : ''}`;
            suffix++;
          }
          occupiedIds.add(nextId);
          existingPersonalIds.add(nextId);
          existingPersonalFps.add(fp);
          toAdd.push({ ...m, id: nextId, category: 'personal', inhouseGroupId: undefined });
        }

        if (toAdd.length > 0) {
          await saveMatches(toAdd);
          setRealMatches((prev) =>
            [...toAdd, ...prev].sort((a, b) => b.playedAt - a.playedAt)
          );
        }
        navigateTo({ mode: 'personal', matchId: undefined, playerKey: undefined });
        const parts = [`[개인 전적] ${toAdd.length}판 불러오기 완료`];
        if (skipped > 0) parts.push(`중복 ${skipped}판 제외`);
        showToast('success', parts.join(' · '));
        return;
      }

      setPendingJsonImport({
        fileName: file.name,
        inhouseMatches: importedInhouse,
        personalMatches: importedPersonal,
      });
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'JSON 불러오기 실패');
    }
  };

  const handleConfirmJsonImport = async (target: JsonImportTarget) => {
    if (!pendingJsonImport) return;
    const { inhouseMatches: importedInhouse, personalMatches: importedPersonal } = pendingJsonImport;
    setPendingJsonImport(null);

    if (isSampleSession) {
      setSampleMatches(null);
    }

    let nextGroups = inhouseGroups;
    let targetGroupId: string;
    let targetGroupName: string;

    if (target.type === 'new') {
      const created = {
        ...createNextInhouseGroup(inhouseGroups),
        name: target.newGroupName,
      };
      nextGroups = [...inhouseGroups, created];
      setInhouseGroups(nextGroups);
      saveInhouseGroups(nextGroups);
      targetGroupId = created.id;
      targetGroupName = created.name;
    } else {
      targetGroupId = target.groupId;
      targetGroupName =
        inhouseGroups.find((g) => g.id === target.groupId)?.name ?? '내전';
    }

    const isOverwrite = target.type === 'existing' && target.strategy === 'overwrite';
    const isMerge = target.type === 'existing' && target.strategy === 'merge';

    const idsToDelete: string[] = [];
    const remainingRealMatches = isOverwrite
      ? realMatches.filter((m) => {
          const belongsToTarget =
            (m.category ?? 'inhouse') === 'inhouse' &&
            resolveMatchGroupId(m, inhouseGroups) === targetGroupId;
          if (belongsToTarget) {
            idsToDelete.push(m.id);
            return false;
          }
          return true;
        })
      : realMatches;

    const occupiedIds = new Set(remainingRealMatches.map((m) => m.id));
    const allocateUniqueId = (baseId: string, scope: string): string => {
      if (!occupiedIds.has(baseId)) {
        occupiedIds.add(baseId);
        return baseId;
      }
      let candidate = `${baseId}#${scope}`;
      let seq = 2;
      while (occupiedIds.has(candidate)) {
        candidate = `${baseId}#${scope}-${seq++}`;
      }
      occupiedIds.add(candidate);
      return candidate;
    };

    const existingTargetIds = new Set<string>();
    const existingTargetFps = new Set<string>();
    if (isMerge) {
      for (const m of remainingRealMatches) {
        if (
          (m.category ?? 'inhouse') === 'inhouse' &&
          resolveMatchGroupId(m, nextGroups) === targetGroupId
        ) {
          existingTargetIds.add(m.id);
          existingTargetFps.add(computeMatchFingerprint(m));
        }
      }
    }

    const toSave: ParsedMatch[] = [];
    let addedInhouse = 0;
    let skippedInhouse = 0;

    for (const m of importedInhouse) {
      const fp = computeMatchFingerprint(m);
      if (isMerge && (existingTargetIds.has(m.id) || existingTargetFps.has(fp))) {
        skippedInhouse++;
        continue;
      }
      const nextId = allocateUniqueId(m.id, targetGroupId);
      existingTargetIds.add(nextId);
      existingTargetFps.add(fp);
      toSave.push({
        ...m,
        id: nextId,
        category: 'inhouse',
        inhouseGroupId: targetGroupId,
      });
      addedInhouse++;
    }

    let addedPersonal = 0;
    let skippedPersonal = 0;
    if (importedPersonal.length > 0) {
      const existingPersonalIds = new Set(
        remainingRealMatches.filter((m) => m.category === 'personal').map((m) => m.id)
      );
      const existingPersonalFps = new Set(
        remainingRealMatches
          .filter((m) => m.category === 'personal')
          .map((m) => computeMatchFingerprint(m))
      );

      for (const m of importedPersonal) {
        const fp = computeMatchFingerprint(m);
        if (existingPersonalIds.has(m.id) || existingPersonalFps.has(fp)) {
          skippedPersonal++;
          continue;
        }
        const nextId = allocateUniqueId(m.id, 'personal');
        existingPersonalIds.add(nextId);
        existingPersonalFps.add(fp);
        toSave.push({
          ...m,
          id: nextId,
          category: 'personal',
          inhouseGroupId: undefined,
        });
        addedPersonal++;
      }
    }

    for (const id of idsToDelete) {
      await deleteMatchById(id);
    }
    if (toSave.length > 0) {
      await saveMatches(toSave);
    }

    setRealMatches(
      [...toSave, ...remainingRealMatches].sort((a, b) => b.playedAt - a.playedAt)
    );

    navigateTo({
      mode: 'inhouse',
      groupId: targetGroupId,
      matchId: undefined,
      playerKey: undefined,
    });

    const parts: string[] = [];
    if (target.type === 'new') {
      parts.push(`[${targetGroupName}] 새 세션에 ${addedInhouse}판 불러오기 완료`);
    } else if (isOverwrite) {
      parts.push(`[${targetGroupName}] ${addedInhouse}판으로 덮어쓰기 완료`);
    } else {
      parts.push(`[${targetGroupName}] ${addedInhouse}판 병합 완료`);
    }
    if (addedPersonal > 0) {
      parts.push(`개인 전적 ${addedPersonal}판 추가`);
    }
    const totalSkipped = skippedInhouse + skippedPersonal;
    if (totalSkipped > 0) {
      parts.push(`중복 ${totalSkipped}판 제외`);
    }
    showToast('success', parts.join(' · '));
  };

  const handleDeleteMatch = async (id: string) => {
    if (isSampleSession) {
      setSampleMatches((prev) => (prev ? prev.filter((m) => m.id !== id) : null));
      showToast('success', '샘플 세션에서 경기를 제거했습니다.');
      return;
    }
    await deleteMatchById(id);
    setRealMatches((prev) => prev.filter((m) => m.id !== id));
    showToast('success', '경기를 삭제했습니다.');
  };

  const handleMoveMatch = async (
    id: string,
    target: { category: MatchCategory; inhouseGroupId?: string }
  ) => {
    const nextGroupId =
      target.category === 'inhouse' ? (target.inhouseGroupId ?? activeGroupId) : undefined;
    const targetLabel =
      target.category === 'personal'
        ? '개인 전적'
        : (activeGroups.find((g) => g.id === nextGroupId)?.name ?? '내전');

    if (isSampleSession) {
      setSampleMatches((prev) =>
        prev
          ? prev.map((m) =>
              m.id === id ? { ...m, category: target.category, inhouseGroupId: nextGroupId } : m
            )
          : null
      );
      showToast('success', `샘플 경기를 [${targetLabel}](으)로 이동했습니다.`);
      return;
    }
    const existing = realMatches.find((m) => m.id === id);
    if (!existing) return;
    const updated: ParsedMatch = {
      ...existing,
      category: target.category,
      inhouseGroupId: nextGroupId,
    };
    await saveMatches([updated]);
    setRealMatches((prev) => prev.map((m) => (m.id === id ? updated : m)));
    showToast('success', `경기를 [${targetLabel}](으)로 이동했습니다.`);
  };

  const handleOverrideMatchAccount = async (id: string, playerKeyOverride?: string) => {
    const normalizedOverride =
      playerKeyOverride === NO_MY_ACCOUNT_OVERRIDE
        ? NO_MY_ACCOUNT_OVERRIDE
        : playerKeyOverride?.trim()
          ? playerKeyOverride.trim()
          : undefined;

    const currentList = isSampleSession ? (sampleMatches ?? []) : realMatches;
    const existing = currentList.find((m) => m.id === id);
    if (!existing) return;

    const updated: ParsedMatch = { ...existing };
    if (normalizedOverride) {
      updated.myPlayerKeyOverride = normalizedOverride;
    } else {
      delete updated.myPlayerKeyOverride;
    }

    if (isSampleSession) {
      setSampleMatches((prev) =>
        prev ? prev.map((m) => (m.id === id ? updated : m)) : null
      );
    } else {
      await saveMatches([updated]);
      setRealMatches((prev) => prev.map((m) => (m.id === id ? updated : m)));
    }

    if (!normalizedOverride) {
      showToast('success', '이 경기의 내 계정을 자동 감지로 되돌렸습니다.');
    } else if (normalizedOverride === NO_MY_ACCOUNT_OVERRIDE) {
      showToast('success', '이 경기를 내 전적 집계에서 제외했습니다.');
    } else {
      const targetPlayer = existing.players.find((p) => p.playerKey === normalizedOverride);
      showToast(
        'success',
        `이 경기의 내 계정을 [${targetPlayer?.name ?? normalizedOverride}](으)로 지정했습니다.`
      );
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('저장된 모든 경기 기록을 초기화할까요?')) return;
    await clearAllMatches();
    setRealMatches([]);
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
        onChangeMode={(nextMode) => navigateTo({ mode: nextMode })}
        inhouseGroups={activeGroups}
        activeGroupId={activeGroupId}
        groupMatchCounts={groupMatchCounts}
        onSelectGroup={handleSelectGroup}
        onAddGroup={handleAddGroup}
        onRenameGroup={handleRenameGroup}
        onDeleteGroup={handleDeleteGroup}
        inhouseCount={allInhouseMatches.length}
        personalCount={personalOnlyMatches.length}
        matchCount={matches.length}
        myAccountCount={activeMyAccountKeys.length}
        isSampleSession={isSampleSession}
        isParsing={isParsing}
        onOpenMyAccounts={() => setIsAccountModalOpen(true)}
        onFilesSelected={handleFilesSelected}
        onToggleSampleSession={handleToggleSampleSession}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onClearAll={handleClearAll}
      />

      <MyAccountsModal
        isOpen={isAccountModalOpen}
        selectedKeys={activeMyAccountKeys}
        discoveredAccounts={discoveredAccounts}
        onSave={handleSaveMyAccounts}
        onClose={() => setIsAccountModalOpen(false)}
      />

      <JsonImportModal
        isOpen={pendingJsonImport !== null}
        fileName={pendingJsonImport?.fileName ?? ''}
        inhouseMatchCount={pendingJsonImport?.inhouseMatches.length ?? 0}
        personalMatchCount={pendingJsonImport?.personalMatches.length ?? 0}
        inhouseGroups={inhouseGroups}
        groupMatchCounts={realGroupMatchCounts}
        defaultGroupId={
          inhouseGroups.some((g) => g.id === selectedGroupId)
            ? selectedGroupId
            : (inhouseGroups[0]?.id ?? DEFAULT_INHOUSE_GROUP_ID)
        }
        defaultNewGroupName={createNextInhouseGroup(inhouseGroups).name}
        onConfirm={handleConfirmJsonImport}
        onClose={() => setPendingJsonImport(null)}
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
                onClick={handleToggleSampleSession}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                임시 샘플 세션으로 체험하기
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
                    onClick={() => navigateTo({ mode: 'inhouse', inhouseTab: tab.id })}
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
                <strong className="text-amber-300">[{activeGroup?.name ?? '내전'}]</strong> 세션에
                등록된 경기가 없습니다. 상단 드롭존에 <code className="text-amber-300">.rofl</code>{' '}
                파일을 추가하거나 다른 내전 세션을 선택해 주세요.
              </div>
            ) : (
              <>
                {inhouseTab === 'overview' && (
                  <OverviewTab
                    summary={inhouseSummary}
                    myAccountSet={myAccountSet}
                    onSelectPlayer={(playerKey) => {
                      navigateTo({ mode: 'inhouse', inhouseTab: 'synergy', playerKey });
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
                    mode="inhouse"
                    matches={inhouseMatches}
                    inhouseGroups={activeGroups}
                    myAccountSet={myAccountSet}
                    selectedMatchId={selectedMatchId}
                    onSelectMatchId={(matchId) =>
                      navigateTo({ mode: 'inhouse', inhouseTab: 'matches', matchId })
                    }
                    onDeleteMatch={handleDeleteMatch}
                    onMoveMatch={handleMoveMatch}
                    onOverrideMatchAccount={handleOverrideMatchAccount}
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
                    onClick={() => navigateTo({ mode: 'personal', personalTab: tab.id })}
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
                myAccountKeys={activeMyAccountKeys}
                includeInhouse={includeInhouseInPersonal}
                onToggleIncludeInhouse={setIncludeInhouseInPersonal}
                onOpenAccountModal={() => setIsAccountModalOpen(true)}
                onSelectMatch={(matchId) => {
                  navigateTo({ mode: 'personal', personalTab: 'personal-matches', matchId });
                }}
              />
            )}

            {personalTab === 'personal-matches' && (
              <MatchDetailTab
                mode="personal"
                matches={personalSourceMatches}
                inhouseGroups={activeGroups}
                myAccountSet={myAccountSet}
                selectedMatchId={selectedMatchId}
                onSelectMatchId={(matchId) =>
                  navigateTo({ mode: 'personal', personalTab: 'personal-matches', matchId })
                }
                onDeleteMatch={handleDeleteMatch}
                onMoveMatch={handleMoveMatch}
                onOverrideMatchAccount={handleOverrideMatchAccount}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
