# WORKLOG (`lol-inhouse-board`)

> 이 문서는 `lol-inhouse-board`의 주요 작업 이력, 아키텍처·UX 결정 요약, 다음 할 일을 누적 관리합니다.

---

## 2026-12-17 — 5차 최종 점검 마감: 모달 ESC/스크롤 대응 & 필터 빈 상태 처리

### 핵심 결론 & 설계 결정
1. **모달 UX 마감 (`MyAccountsModal.tsx`, `JsonImportModal.tsx`)**
   - `ESC` 키 닫기 이벤트 추가 및 작은 화면에서 모달이 잘리지 않도록 `max-h-[90vh]` + 내부 본문 스크롤 적용.
2. **필터·검색 빈 상태(Empty State) 보강 (`OverviewTab.tsx`, `EfficiencyTab.tsx`, `ChampionsTab.tsx`)**
   - 최소 판수 필터나 검색 결과가 0건일 때 빈 테이블 대신 안내 문구와 1클릭 필터 초기화 버튼 제공.
3. **1~5차 정기 UI/UX 개선 완료**
   - `tsc -b && vite build` 무오류 검증 완료, 추가 긴급 개선사항 없음.

### 주요 변경 파일
- 수정: `src/components/MyAccountsModal.tsx`, `src/components/JsonImportModal.tsx`, `src/components/OverviewTab.tsx`, `src/components/EfficiencyTab.tsx`, `src/components/ChampionsTab.tsx`

---

## 2026-12-17 — 4차 UI/UX 개선: 스코어보드 포지션 정렬 · 팀 비교 요약 바 · 최소 판수 필터

### 핵심 결론 & 설계 결정
1. **스코어보드 포지션 고정 & 팀 비교 요약 바 (`MatchDetailTab.tsx`)**
   - 블루·레드 팀 테이블 행을 항상 `탑→정글→미드→원딜→서폿` 순서로 자동 정렬.
   - 스코어보드 상단에 블루 vs 레드 **총 킬 · 총 골드 · 총 챔피언 딜량** 비율 비교 바 추가.
2. **최소 판수 필터 토글 (`OverviewTab.tsx`, `EfficiencyTab.tsx`)**
   - `전체 / 2판+ / 3판+ / 5판+` 세그먼트 필터를 추가해 1판 게스트로 인한 랭킹 왜곡 방지.

### 주요 변경 파일
- 수정: `src/components/MatchDetailTab.tsx`, `src/components/OverviewTab.tsx`, `src/components/EfficiencyTab.tsx`

---

## 2026-12-17 — 3차 UI/UX 개선: 통합 전적·경기 목록 필터/페이지네이션 & 챔피언 메타 정렬

### 핵심 결론 & 설계 결정
1. **통합 전적 경기 필터 & 더보기 (`PersonalTab.tsx`)**
   - 승패(`전체`/`승리`/`패배`) · 라인(`전 라인`/탑~서폿) · 챔피언/계정 검색 필터 바 추가, 필터 활성 시 필터링된 승패·승률 요약 및 초기화 버튼 제공.
   - 15판 단위 더보기 페이지네이션으로 다수 경기 누적 시 스크롤 부담 완화.
2. **경기 상세 좌측 목록 검색·필터·더보기 (`MatchDetailTab.tsx`)**
   - 플레이어명·챔피언명(한글/영문)·파일명 검색, 승패/진영 필터, 20판 단위 더보기 지원.
3. **챔피언 메타 정렬 & 검색 (`ChampionsTab.tsx`)**
   - 픽 수·승률·평균 KDA·평균 딜량·1k골드당 딜 컬럼 클릭 정렬 및 챔피언/장인 검색 추가.

### 주요 변경 파일
- 수정: `src/components/PersonalTab.tsx`, `src/components/MatchDetailTab.tsx`, `src/components/ChampionsTab.tsx`

---

## 2026-12-17 — 2차 UI/UX 개선: Data Dragon `ko_KR` 챔피언 한글명 & 아이템 한글 툴팁

### 핵심 결론 & 설계 결정
1. **Data Dragon `ko_KR` 정적 데이터 캐싱 (`ddragon.ts`)**
   - `champion.json` / `item.json`을 세션당 1회 조회·`sessionStorage` 캐싱해 영문 내부명(`MonkeyKing`, `KSante`, `Item #3078`) 대신 한글 챔피언명과 한글 아이템명·가격(`삼위일체 (3,333G)`) 표시.
2. **전역 탭 한글명 적용 및 검색 확장**
   - `LoLAssets.tsx`, `OverviewTab.tsx`, `ChampionsTab.tsx`, `MatchDetailTab.tsx`, `PersonalTab.tsx` 전체에 챔피언 한글명 적용.
   - `OverviewTab` 멤버 검색창에서 플레이어명뿐 아니라 주력 챔피언 한글명·영문명으로도 필터링 가능하도록 확장.

### 주요 변경 파일
- 수정: `src/lib/ddragon.ts`, `src/components/LoLAssets.tsx`, `src/components/OverviewTab.tsx`, `src/components/ChampionsTab.tsx`, `src/components/MatchDetailTab.tsx`, `src/components/PersonalTab.tsx`

---

## 2026-12-17 — 1차 UI/UX 개선: Sticky 헤더 분리, 상성 탭 세션 전환 버그 수정, 숫자 정렬 통일

### 핵심 결론 & 설계 결정
1. **Sticky 헤더 슬림화 (`DropZoneHeader.tsx`)**
   - 상단 브랜드·액션 바만 `sticky top-0`으로 유지하고, 샘플 배너·모드 스위처·드롭존·내전 세션 바는 일반 스크롤 영역으로 분리해 스크롤 시 세로 가시 영역 대폭 확보.
2. **상성 조회기 세션 전환 버그 및 오버플로우 수정 (`SynergyTab.tsx`)**
   - 세션 전환 시 이전 세션의 `selectedKey`가 남아 빈 화면이 되던 버그를 현재 세션 첫 플레이어로 자동 복구되도록 수정.
   - 황금/재앙 듀오·천적 카드에 `min-w-0` + `truncate` 및 `shrink-0` 적용해 긴 닉네임 레이아웃 깨짐 방지.
3. **숫자 열 정렬 통일 (`index.css`, `PersonalTab.tsx`)**
   - `.font-mono`, `table td`에 `tabular-nums` 전역 적용 + 모바일 통합 전적 카드 하단 영역 구분선/정렬 보강.

### 주요 변경 파일
- 수정: `src/components/DropZoneHeader.tsx`, `src/components/SynergyTab.tsx`, `src/components/PersonalTab.tsx`, `src/index.css`

---

## 2026-12-17 — 세부 룬 팝오버, 빈 스펠 슬롯 숨김 & 기존 경기 재업로드 자동 보강

### 핵심 결론 & 설계 결정
1. **세부 룬 전체 파싱 & Portal 팝오버 (`SpellAndRuneStack`)**
   - `roflParser.ts`에서 `PERK0~5`(핵심 + 주 3 + 보조 2)와 `STAT_PERK_0~2`(능력치 파편 3개)를 모두 추출.
   - `ddragon.ts`에 능력치 파편 아이콘·한글명 매핑 추가.
   - 테이블 `overflow-x-auto`에 잘리지 않도록 `createPortal` 기반 호버/탭 팝오버로 전체 룬 구성을 표시.
   - 실제 `.rofl`에 소환사 주문 ID가 없는 경우 불필요한 `-` 빈칸을 숨겨 레이아웃을 깔끔하게 정리.
2. **기존 경기 메타데이터 자동 보강 (`enrichMatchMetadata`)**
   - 이미 저장된 경기의 `.rofl` 파일을 다시 드래그&드롭하면 중복으로 무시하지 않고, 누락된 룬·와드·세부 파편 정보만 기존 경기에 안전하게 병합·저장(세션·내 계정 지정 등 기존 설정 보존).

### 주요 변경 파일
- 수정: `src/types/rofl.ts`, `src/lib/roflParser.ts`, `src/lib/ddragon.ts`, `src/lib/sampleData.ts`, `src/components/LoLAssets.tsx`, `src/components/MatchDetailTab.tsx`, `src/components/PersonalTab.tsx`, `src/App.tsx`

---

## 2026-12-17 — 효율 배수 제거, 아이템 6+와드·스펠·룬 표시 및 통합 전적 정렬 수정

### 핵심 결론 & 설계 결정
1. **효율 배수(`efficiencyRatio`) 제거 · `1k골드당 딜량` 단일화**
   - 팀 5인 기준 `딜 비중 ÷ 골드 비중` 배수는 서폿 포함 편향과 포지션 차이로 `1.0x = 보통` 직관과 어긋나므로 전면 제거하고 `1,000골드당 딜량`만 유지.
2. **전적 칸 확장: 아이템 6칸 + 장신구(와드) + 스펠 & 룬**
   - `roflParser.ts`에서 `ITEM0~5`(일반 6칸)와 `ITEM6`(`trinket`), `KEYSTONE_ID`/`PERK0`, `PERK_PRIMARY_STYLE`, `PERK_SUB_STYLE`, 소환사 주문 ID를 분리 추출.
   - `ddragon.ts`에 스펠 아이콘·한글명 매핑, `runesReforged.json` 캐싱(+기본 폴백 맵), 장신구(와드) 이름 매핑 추가.
   - `LoLAssets.tsx`에 `SpellAndRuneStack`과 6+1 고정 슬롯 `ItemIconRow`(기존 저장 데이터 장신구 자동 분리 호환 포함) 구현.
3. **통합 전적 오른쪽 밀림 버그 해결**
   - `ItemIconRow`의 빈 슬롯 고정 폭 렌더링 + `PersonalTab.tsx` 경기 카드 KDA/1kG 열 고정 폭(`w-[124px]`, `w-[104px]`)으로 아이템 개수와 무관하게 세로 정렬 유지.

### 주요 변경 파일
- 수정: `src/types/rofl.ts`, `src/lib/roflParser.ts`, `src/lib/ddragon.ts`, `src/lib/analytics.ts`, `src/lib/personalAnalytics.ts`, `src/lib/sampleData.ts`, `src/components/LoLAssets.tsx`, `src/components/OverviewTab.tsx`, `src/components/EfficiencyTab.tsx`, `src/components/MatchDetailTab.tsx`, `src/components/PersonalTab.tsx`

---

## 2026-12-17 — 리플레이 내용 기반 중복 차단 보강 & JSON 불러오기 대상 세션 선택 모달

### 핵심 결론 & 설계 결정
1. **`.rofl` 내용 기반 핑거프린트 중복 차단 (`computeMatchFingerprint`)**
   - `roflParser.ts`에 `computeMatchFingerprint`를 분리하고 파일명 매치 ID 구분자(`_`→`-`)를 정규화.
   - `.rofl` 업로드 시 기존 경기의 `id`와 내용 핑거프린트를 함께 비교해, 파일명을 바꿔서 다시 올려도 즉시 중복 차단.
2. **JSON 불러오기 대상 세션 선택 모달 (`JsonImportModal`)**
   - `JSON 불러오기` 시 기존 내전 세션(`내전 1`, `내전 2`, ...) 중 선택해 **덮어쓰기(교체)** 또는 **병합(중복 제외)**하거나, **새 내전 세션**을 생성해 불러올 수 있도록 구현.
   - 다른 세션과 경기 `id`가 충돌할 경우 세션 스코프 ID를 부여해 다른 세션 데이터가 덮어써지지 않도록 격리.

### 주요 변경 파일
- 신규: `src/components/JsonImportModal.tsx`
- 수정: `src/lib/roflParser.ts`, `src/App.tsx`

---

## 2026-12-17 — 경기별 내 계정 직접 지정 & 개인 전적 승패 표기 개선

### 핵심 결론 & 설계 결정
1. **경기별 내 계정 오버라이드 (`myPlayerKeyOverride`)**
   - `ParsedMatch.myPlayerKeyOverride` 필드를 추가해, 특정 경기에서 전역 내 계정(예: A 계정) 대신 실제로 플레이한 다른 계정(예: B 계정)을 직접 지정하거나 개인 전적 집계에서 제외(`__NONE__`)할 수 있도록 구현.
   - `resolveMyPlayersInMatch` / `isMyPlayerInMatch` 헬퍼를 개인 전적 집계(`personalAnalytics.ts`)와 경기 상세(`MatchDetailTab.tsx`)에 공통 적용.
   - 경기 상세 상단의 `내 계정:` 드롭다운과 스코어보드 각 행의 `나로 지정` 버튼으로 1클릭 지정 지원, `IndexedDB` 및 JSON 백업/불러오기에 자동 보존.
2. **개인 전적 경기 상세 승패 표기 개선**
   - 개인 전적 모드(`mode="personal"`)의 경기 상세 목록·헤더·스코어보드에서 `블루팀 승`/`레드팀 승` 대신 내 계정 기준 **`승리` / `패배`**(미지정·제외됨·계정 중복 포함)와 `내 팀` 배지를 표시하도록 개선. (내전 모드는 기존 팀 승리 표기 유지)

### 주요 변경 파일
- 수정: `src/types/rofl.ts`, `src/lib/myAccounts.ts`, `src/lib/personalAnalytics.ts`, `src/components/MatchDetailTab.tsx`, `src/components/PersonalTab.tsx`, `src/App.tsx`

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
