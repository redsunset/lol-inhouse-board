import type { ParsedMatch, PlayerEfficiencyMetrics, TeamId } from '../types/rofl';
import { formatDuration, POSITION_LABELS } from './analytics';

export type AiReviewTone = 'roast' | 'coach' | 'caster';

export interface AiSettings {
  apiKey: string;
  model: string;
}

const STORAGE_KEY = 'rofl-inhouse-ai-settings-v1';

export const DEFAULT_AI_MODEL = 'gemini-2.5-flash';

export const AVAILABLE_AI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (추천 · 빠름/무료 티어)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (심층 분석)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (경량)' },
];

export const AI_TONE_OPTIONS: {
  id: AiReviewTone;
  label: string;
  emoji: string;
  desc: string;
}[] = [
  {
    id: 'roast',
    label: '매운맛 범인 재판',
    emoji: '🔥',
    desc: '내전 끝나고 디스코드에 올리기 좋은 유쾌한 팩트폭력 & 범인 선고',
  },
  {
    id: 'coach',
    label: '진지한 프로 코칭',
    emoji: '🧠',
    desc: '자원 배분, 골드 효율, 시야, 라인별 개선점 중심의 분석',
  },
  {
    id: 'caster',
    label: 'LCK 해설위원 중계',
    emoji: '🎙️',
    desc: '캐리와 명승부 포인트를 살린 생동감 있는 경기 총평',
  },
];

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { apiKey: '', model: DEFAULT_AI_MODEL };
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' && parsed.model ? parsed.model : DEFAULT_AI_MODEL,
    };
  } catch {
    return { apiKey: '', model: DEFAULT_AI_MODEL };
  }
}

export function saveAiSettings(settings: AiSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function buildMatchStatsContext(
  match: ParsedMatch,
  metrics: PlayerEfficiencyMetrics[]
): string {
  const metricMap = new Map(metrics.map((m) => [`${m.team}:${m.playerKey}`, m]));

  const formatTeam = (team: TeamId, label: string) => {
    const list = match.players.filter((p) => p.team === team);
    const totalKills = list.reduce((s, p) => s + p.kills, 0);
    const totalGold = list.reduce((s, p) => s + p.goldEarned, 0);
    const lines = list.map((p) => {
      const m = metricMap.get(`${team}:${p.playerKey}`);
      const badges = m?.badges.map((b) => b.label).join(', ') || '없음';
      return `- [${POSITION_LABELS[p.position]}] ${p.name} (${p.champion}): KDA ${p.kills}/${p.deaths}/${p.assists} (KP ${(m?.killParticipation ?? 0).toFixed(0)}%), CS ${p.cs}, 골드 ${p.goldEarned}(팀비중 ${(m?.goldShare ?? 0).toFixed(1)}%), 챔피언딜 ${p.damageToChampions}(팀비중 ${(m?.damageShare ?? 0).toFixed(1)}%, 1k골드당 ${Math.round(m?.dmgPer1kGold ?? 0)}딜, 효율 ${(m?.efficiencyRatio ?? 1).toFixed(2)}x), 포탑딜 ${p.damageToTurrets}, 탱킹(피해+감소) ${p.damageTaken + p.damageMitigated}, 시야 ${p.visionScore}(핑와 ${p.controlWardsBought}개), 사망시간 ${formatDuration(p.totalTimeSpentDead)}(전체의 ${(m?.deadTimeRatio ?? 0).toFixed(1)}%), 물음표핑 ${p.enemyMissingPings}회 | 임팩트 ${m?.impactScore ?? 50}점 | 판정: ${m?.roleTag ?? '일반'} | 뱃지: ${badges}`;
    });
    return `### ${label} (${match.winningTeam === team ? '승리' : '패배'} | 총 ${totalKills}킬 | 총 ${(totalGold / 1000).toFixed(1)}k 골드)\n${lines.join('\n')}`;
  };

  return [
    `- 경기 ID: ${match.id} | 파일명: ${match.fileName}`,
    `- 경기 시간: ${formatDuration(match.gameDurationSec)} | 패치: ${match.gameVersion}`,
    '',
    formatTeam(100, '블루팀'),
    '',
    formatTeam(200, '레드팀'),
  ].join('\n');
}

function buildSystemInstruction(tone: AiReviewTone): string {
  if (tone === 'roast') {
    return `너는 리그 오브 레전드 친구들끼리의 5:5 내전 경기를 분석하는 '유쾌하고 날카로운 내전 범인 재판관'이야.
주어진 .rofl 통계 데이터를 근거로, 실제 수치를 정확히 인용하면서 한국어로 재밌고 찰진 팩트폭력 리포트를 작성해.
단, 선을 넘는 욕설이나 인신공격은 절대 금지하고 친구들끼리 웃고 떠들 수 있는 재치 있는 수위를 지켜.
아래 마크다운 섹션 구조로 깔끔하게 작성해:
## ⚖️ 한 줄 판결
## 🏆 오늘의 MVP & 통나무(ACE) 칭찬
## 🕵️ 오늘의 범인 재판 (증거 수치 기반)
## 🔥 가성비 괴물 vs 💸 먹튀 분석
## 💡 다음 판 밴픽/운영 한마디`;
  }

  if (tone === 'caster') {
    return `너는 LCK 베테랑 해설위원이야. 주어진 5:5 내전 경기(.rofl 통계)를 보고 생동감 있고 몰입감 있는 경기 총평을 한국어로 작성해.
실제 KDA, 딜량, 1k골드당 딜 효율, 시야, 사망 시간 비율 등 구체적 숫자를 자연스럽게 녹여서 해설해 줘.
아래 마크다운 섹션 구조로 작성해:
## 🎙️ 경기 총평 (하이라이트)
## 🌟 POG (Player of the Game) 선정 이유
## ⚔️ 승부를 가른 핵심 라인 차이
## 📊 숫자로 보는 숨은 주역 & 아쉬운 장면
## 🔮 다음 경기 관전 포인트`;
  }

  return `너는 프로 팀 데이터 분석가이자 코치야. 주어진 5:5 내전 경기(.rofl 통계)를 냉철하고 객관적으로 분석해 한국어로 피드백 리포트를 작성해.
골드 대비 딜량(1k골드당 딜량, 효율 배수), 시야(제어와드/시야점수), 오브젝트/포탑 기여도, 사망 시간 비율을 중심으로 실질적인 개선점을 제시해.
아래 마크다운 섹션 구조로 작성해:
## 📌 승패 핵심 요인 3가지
## 💰 자원 효율(가성비) 및 캐리 구조 분석
## 🗺️ 라인별 1:1 격차 진단
## 🎯 패배팀 개선 포인트 (플레이어별 1줄 피드백)`;
}

export async function generateAiMatchReview(
  match: ParsedMatch,
  metrics: PlayerEfficiencyMetrics[],
  tone: AiReviewTone,
  settings: AiSettings
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Gemini API 키가 설정되지 않았습니다. 우측 상단 [AI 설정]에서 키를 입력해 주세요.');
  }

  const model = settings.model || DEFAULT_AI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const statsContext = buildMatchStatsContext(match, metrics);
  const systemInstruction = buildSystemInstruction(tone);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `다음 리그 오브 레전드 5:5 내전 경기 통계를 분석해 줘.\n\n${statsContext}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: tone === 'coach' ? 0.45 : 0.8,
        maxOutputTokens: 2048,
      },
    }),
  });

  if (!response.ok) {
    let errDetail = `HTTP ${response.status}`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) errDetail = errJson.error.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(`Gemini API 호출 실패: ${errDetail}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('AI 응답이 비어 있습니다. 잠시 후 다시 시도해 주세요.');
  }

  return text;
}
