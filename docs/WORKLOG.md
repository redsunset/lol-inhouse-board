# WORKLOG (`lol-inhouse-board`)

> 이 문서는 `lol-inhouse-board`의 주요 작업 이력, 아키텍처·UX 결정 요약, 다음 할 일을 누적 관리합니다.

---

## 2026-12-17 — 멀티 내전 세션(친구 그룹 분리) 추가

### 핵심 결론 & 설계 결정
1. **친구 그룹별 내전 세션 분리 (`inhouseGroupId`)**
   - 기본으로 `내전 1`, `내전 2` 2개 세션을 제공하고, `+` 버튼으로 원하는 만큼 새 세션을 동적 추가 가능.
   - 세션 탭 인라인 이름 변경(더블클릭/연필 버튼) 및 삭제(2개 이상일 때, 포함 경기 삭제 확인) 지원.
   - 기존 저장된 내전 경기(`inhouseGroupId` 미지정)는 첫 번째 세션(`group-1`)으로 자동 폴백하여 하위 호환 유지.
2. **라우팅 · 경기 이동 · JSON 백업 연동**
   - URL 해시 쿼리(`?group=...`)에 선택 세션을 반영해 새로고침·뒤로가기 상태 유지.
   - 경기 상세에서 드롭다운으로 다른 내전 세션 또는 `개인 전적`으로 소속 이동 가능.
   - `InhouseExportBundle`에 선택적 `inhouseGroups`를 포함해 JSON 백업/불러오기 시 세션 목록과 소속 보존.

### 주요 변경 파일
- 신규: `src/lib/inhouseGroups.ts`
- 수정: `src/types/rofl.ts`, `src/lib/router.ts`, `src/lib/storage.ts`, `src/components/DropZoneHeader.tsx`, `src/components/MatchDetailTab.tsx`, `src/App.tsx`

---

## 2026-12-17 — MVP 구축, GitHub Pages 배포 및 UX 고도화

### 핵심 결론 & 설계 결정
1. **웹 기반 서버리스 `.rofl` 분석기 채택**
   - `.rofl` 파일은 앞/뒤 메타데이터 JSON만 읽으면 되므로 `File.slice()`로 30MB 리플레이도 브라우저에서 즉시 파싱 (서버 비용 0원, 프라이버시 보장).
   - ROFL v1(헤더 오프셋) / ROFL v2(푸터 길이+JSON) / 텍스트 중괄호 스캔 폴백 3중 지원.
2. **차별화 컨셉: 내전 리그 보드 + 골드 가성비·범인 찾기**
   - OP.GG/LOL.PS가 수집하지 못하는 사설 내전(`.rofl`) 전용 리그 대시보드(ELO, 황금/재앙 듀오, 천적, 챔피언 장인)와 자원 효율(`1k골드당 딜량`, `딜 비중 ÷ 골드 비중`), 회색화면 지분율, 맞라이너 1:1 성적표, 재미 뱃지 결합.
3. **AI API(BYOK) 기능 롤백 결정 (`1e99bec` → `d351a89`)**
   - 사용자가 직접 Gemini API 키를 발급·입력하는 UX는 번거롭다고 판단해 제거.
   - 대신 API 키 없이 100% 로컬 수식 엔진 + **「AI 복기용 요약 복사」** 버튼 유지.
4. **Riot Data Dragon CDN 연동 & 한국어 줄바꿈 수정**
   - API 키 없이 `ddragon.leagueoflegends.com`에서 최신 버전을 1회 캐싱해 챔피언 초상화 및 아이템 아이콘 표시.
   - 전역 `word-break: keep-all`, 테이블 `whitespace-nowrap` + `min-w`로 좁은 화면 세로 꺾임 해결.
5. **내전 / 개인 전적 분리 + 멀티 계정(`ME`) 통합 + 임시 샘플 세션**
   - 내전 칸과 개인 전적 칸을 분리하고, 본계·부계 여러 계정을 체크해 통합 집계 및 `ME` 배지 하이라이트 지원.
   - 샘플 데이터는 `IndexedDB`에 섞이지 않도록 메모리상의 **임시 체험 세션**으로 완전 격리.
   - 내보내기 버튼을 **「JSON 백업」** / **「JSON 불러오기」**로 명칭 통일.
6. **브라우저 뒤로/앞으로 가기 지원**
   - URL 해시(`#/inhouse/...`, `#/personal/...?match=...`)와 `history.pushState`/`popstate`를 동기화해 GitHub Pages SPA 환경에서 뒤로 가기 시 이전 사이트로 이탈하지 않도록 수정.

### 주요 변경 파일
- 파서/엔진/저장소: `src/types/rofl.ts`, `src/lib/roflParser.ts`, `src/lib/analytics.ts`, `src/lib/personalAnalytics.ts`, `src/lib/storage.ts`, `src/lib/myAccounts.ts`, `src/lib/ddragon.ts`, `src/lib/router.ts`, `src/lib/sampleData.ts`
- UI 컴포넌트: `src/App.tsx`, `src/components/DropZoneHeader.tsx`, `src/components/OverviewTab.tsx`, `src/components/EfficiencyTab.tsx`, `src/components/SynergyTab.tsx`, `src/components/ChampionsTab.tsx`, `src/components/MatchDetailTab.tsx`, `src/components/PersonalTab.tsx`, `src/components/MyAccountsModal.tsx`, `src/components/LoLAssets.tsx`
- 배포/문서: `.github/workflows/deploy.yml`, `README.md`, `docs/CHANGELOG.md`, `AGENTS.md`

### 다음 할 일 (후보)
- [ ] 실제 최신 패치 `.rofl` 파일로 실전 파싱 테스트 및 누락 필드/예외 챔피언명 보강
- [ ] 디스코드 공유용 **경기 결과 카드 / 내전 랭킹 PNG 이미지 저장** 기능
- [ ] 시즌/기간 필터 (예: 최근 7일, 이번 달, 전체)
- [ ] 챔피언 한글명 매핑(Data Dragon `ko_KR` `champion.json` 캐싱) 및 검색 지원
