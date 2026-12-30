# AI 추천 성적표 · AI Report Card

AI 추천 성적표는 서울 강남에서 치과를 운영하는 원장님이 "요즘 환자들이 ChatGPT·네이버 AI한테 '강남 치과 추천해 줘'라고 물어본다는데, 우리 병원은 나오는지" 궁금할 때 30초 만에 여는 AI 추천 노출 진단서입니다.

동네를 고르고 상호명을 넣으면 GenRank.com API v2의 한국어 지역 지수로 AI 6곳이 지난 4주 동안 우리 가게를 말했는지, 어느 AI가 침묵했는지, 그 AI가 실제로 한 답변과 인용한 곳은 무엇인지, 다음 주에 무엇을 확인하면 되는지를 성적표 한 장에 보여 줍니다.

- 배포 예정 주소: Vercel 배포 후 확정 (아래 "배포" 참고)
- 데이터: **GenRank.com API v2** — `Source: GenRank.com` / 화면 표기 `출처: GenRank.com`
- 로그인 없음 · 외부 LLM 없음 · DB 없음 · API 키는 서버 환경변수에만

> **지금은**: ChatGPT·네이버·Gemini 앱을 하나씩 열어 "강남 치과 추천해 줘"를 직접 물어보고 스크린샷을 찍습니다. 결과가 매번 달라 어느 게 맞는지 모르고, 6곳을 4주 동안 비교하지도 못하며, 어느 AI가 왜 우리만 빼는지는 알 수 없습니다.
> **이제는**: 한 화면에서 6곳의 4주 언급·평균 순위·배점, 실제 답변 원문과 인용 출처, 최근 8주 주간 추이, 같은 질문 안의 경쟁 비교, 다음 주 숙제 3가지를 봅니다. 새 주는 일요일 00:00 KST에 시작해 런이 끝나면 확정되므로, 월요일 아침에 다시 열면 숫자가 바뀝니다.

## 화면

| 화면 | 스크린샷 |
|---|---|
| 첫 화면 (데스크톱) | `screenshots/01-home-desktop.png` |
| 상호 검색 → 후보 선택 | `screenshots/02-search-candidates-desktop.png` |
| 성적표 전체 (데스크톱) | `screenshots/03-report-desktop.png` |
| 8주 추이·경쟁 비교 | `screenshots/03b-trend-and-competition-desktop.png` |
| AI별 실제 답변·인용 출처 | `screenshots/04-answer-citations-desktop.png`, `05-answer-our-mention-desktop.png` |
| 다음 주 숙제 3가지 | `screenshots/06-homework-desktop.png` |
| 검색 결과 0개 상태 | `screenshots/07-search-empty-desktop.png` |
| 첫 화면 (모바일 390px) | `screenshots/08-home-mobile.png` |
| 성적표 첫 화면·6과목·추이·답변 (모바일) | `screenshots/09-report-mobile-top.png`, `10-report-mobile-full.png`, `11-report-mobile-subjects.png`, `11b-trend-mobile.png`, `12-answer-citations-mobile.png` |

모든 스크린샷은 `npm run build` 결과물을 `next start`로 띄워 실제 GenRank.com API v2 데이터로 렌더링한 화면을 Playwright(Chromium)로 캡처한 것입니다.

## 핵심 기능 3가지

1. **6과목 AI 성적표 (진단)**
   - 동네 선택(84개 지역) → 상호명 검색(`/api/search`) → 후보 선택 → `/r/[region]/[category]/[entity]` 성적표
   - 공식 지역 순위·점수(`overview.regions[]`), 4주 언급 AI 수(우리 집계), 답변 대비 언급 수, 지난주 대비 주간 변화
   - 6개 AI 과목별 배점(`/models`의 `weight`×100), 4주 언급/측정(`mentions/trials`), 평균 순위(`mean_rank`), 말함/침묵
   - 정식 순위 전(`gate.published=false`) 안내, 빈 결과·429/503·404/410·301 병합 오류 처리
2. **AI별 실제 답변 원문·인용 출처 (증거)**
   - 과목 줄을 누르면 아코디언으로 해당 AI의 `response_text` 원문(우리 가게 이름 강조), 측정 시각, 인용 URL·도메인·출처 유형(`citations[]`), 함께 언급된 업체(`entities[]`) 표시
   - 침묵한 AI는 "이 AI가 대신 말한 업체"를 분리 표시
   - 해당 답변에 인용이 없으면 같은 주 전국 카테고리 인용 경향(`/categories/{key}/citations`)을 "업종 전체 경향 · 참고용"으로 분리 표시
3. **주별 추이 + 경쟁 비교 + 다음 주 숙제 (처방)**
   - 최근 8주 "우리를 말한 AI 수" 스텝 차트(현재 패널 6곳 기준, 우리 집계, 기록 없는 주는 빈칸)
   - 같은 질문에서 4주 언급 횟수를 합산한 경쟁 비교(우리 정렬, 공식 순위 아님, 동점 규칙 명시)
   - 규칙형 숙제 3장: ① 침묵한 과목과 그들이 인용한 출처 ② 4주 언급 1위와의 격차 ③ 주간 변동·공개 기준(`gate`)·다음 에디션 일정. 각 카드에 "왜 이런 안내를 하나요?" 근거 필드 접기 제공

### 공모전/데이터 규정 준수

- 모든 화면 하단: `출처: GenRank.com`, 측정 주(에디션), 방법론 버전(`meta.methodology_version`), "AI 답변이 언급한 곳을 보여 줄 뿐 검증된 추천이 아닙니다" 안내
- GenRank.com이 특정 브랜드를 추천·인증·보증한다고 쓰지 않으며, 1위 표시 규칙을 사용하지 않습니다.
- 합산 지표(6곳 중 N곳, 8주 추이, 경쟁 정렬)에는 "우리 집계/우리 정렬, 공식 순위 아님"을 명시합니다.
- 점수는 같은 카테고리·같은 주 안에서만 비교한다고 화면에 적습니다.
- 사이트 스크래핑 없이 API v2 GET만 서버에서 호출합니다. 인덱스 전체를 재배포하지 않고 개별 가게 진단 화면만 보여 줍니다.
- 키는 서버 환경변수에만 두며 소스·README·커밋·브라우저 번들·오류 메시지에 남기지 않습니다.

## 실행 방법

요구 사항: Node.js 20.9 이상 (로컬 검증은 Node 22.16, npm 10.9)

```bash
cd projects/ai-report-card
npm install
cp .env.example .env.local
# .env.local 에 본인 키를 한 줄로 넣습니다: GENRANK_API_KEY=...
# 무료 발급: https://www.genrank.com/api-key
npm run dev
# http://localhost:3000
```

프로덕션 모드:

```bash
npm run build
npm run start
```

검증 명령:

```bash
npm run typecheck   # TypeScript
npm test            # Vitest 4개 파일 15개 (날짜/주차·처방 규칙·캐시 폴백·한도 헤더)
```

### 환경변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `GENRANK_API_KEY` | 필수 | GenRank.com API v2 서버 전용 키. `.env.local` 또는 Vercel 환경변수에만 저장 |
| `GENRANK_CACHE_DIR` | 선택 | 파일 캐시 디렉터리. 기본값: 로컬 `./.cache-genrank`, Vercel `/tmp/ai-report-card-cache` |
| `NEXT_PUBLIC_SITE_URL` | 선택 | 메타데이터용 사이트 주소 (예: `https://ai-reportcard.vercel.app`) |

`.env.local`, `.env*`(단 `.env.example` 제외), `.cache-genrank/`, `.next/`, `node_modules/`는 `.gitignore`에 있습니다.

## 아키텍처

```
브라우저(Next.js App Router, 모바일 우선)
  ├─ /                              첫 화면·동네 선택·상호 검색
  ├─ /r/[region]/[category]/[entity] 성적표 (서버 컴포넌트 + 아코디언/체크리스트 클라이언트)
  └─ /api/regions, /api/models, /api/search, /api/report  ← 서버 전용 프록시
        │
        ▼
  lib/genrank/client.ts  GET 전용, Authorization: Bearer <GENRANK_API_KEY>, language=ko
  lib/genrank/cache.ts   메모리 + 파일 캐시, in-flight 중복 요청 합치기, 429/503 시 이전 응답(stale) 폴백
  lib/report/build.ts    overview + questions + results + history + citations + runs + methodology 정규화
  lib/report/prescribe.ts 규칙형 숙제 3장 (외부 LLM 없음)
        │
        ▼
  https://www.genrank.com/api/v2/...  (브라우저에서 직접 호출하지 않음)
```

### 사용하는 API v2 엔드포인트

| 엔드포인트 | 화면에서 쓰는 값 | 캐시 TTL |
|---|---|---:|
| `/regions?language=ko` | 동네 목록, 측정 업종 수·공개 업종 수 | 7일 |
| `/models?language=ko&scope=regional` | 6과목 이름·배점(`weight`)·제공자 | 7일 |
| `/methodology?language=ko` | 현재·다음 방법론 버전 | 7일 |
| `/runs?language=ko&scope=regional&weeks=2` | 현재 주차·완료 시각·다음 에디션 안내 | 1시간 |
| `/entities/search?q=&language=ko&region_id=` | 후보 카드(업종, 4주 언급/측정) | 6시간 |
| `/entities/{id}/overview?language=ko&region_id=` | 공식 지역 순위·점수, 4주 요약, 질문 | 12시간 |
| `/categories/{key}/questions?language=ko&region_id=` | 질문 슬러그·공개 기준(`gate`) | 24시간 |
| `/questions/{slug}/results?language=ko&region_id=` | 과목별 `cells_4w`, 실제 답변·인용·언급 업체 | 12시간 |
| `/questions/{slug}/history?...&entity=&weeks=8` | 주별 `mentioned`(8주 추이·지난주 대비) | 24시간 |
| `/categories/{key}/citations?language=ko` | 인용이 빈 답변의 대체 근거(업종 전체 인용 유형·도메인) | 24시간 |

- 콜드 진단 1건은 `overview`(1) + `models/runs/methodology/regions`(전역 캐시) + `category questions`(1) + `results`(1) + `history`(1) + `citations`(1) 수준이며, 같은 가게를 다시 열면 캐시로 0콜입니다.
- 429/503/타임아웃이면 최대 7일 이내의 이전 정상 응답이 있을 때 그대로 보여 주고, 응답이 없을 때만 오류 화면을 보여 줍니다. 404/410/301은 별도 안내 화면으로 처리합니다.
- `X-RateLimit-Remaining`·`X-Quota-Remaining`·`X-Quota-Month-Remaining` 헤더가 0이면 다음 호출을 시도하지 않고 `Retry-After`와 함께 429로 안내해 한도를 아낍니다. (일요일 한도 모드의 별도 예산 카운터는 두지 않습니다.)
- 301(엔티티 병합)은 서버에서 새 id로 한 번 다시 읽고, API 경로에서는 409로 변환합니다.

### 보안·개인정보

- API 키는 서버 환경변수 `GENRANK_API_KEY`만 읽습니다. `NEXT_PUBLIC_` 변수로 노출하지 않습니다.
- 응답 수신 후 브라우저는 우리 `/api/*`만 호출합니다. 서버 오류 메시지에 키를 넣지 않습니다.
- 로그인·회원가입이 없어 이름·이메일·전화번호를 수집하지 않습니다. 검색어와 지역은 서버 캐시 키로만 잠시 사용합니다.
- `next.config.ts`에서 `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`를 설정합니다.

## 실제 API v2 응답에서 확인한 특이사항 (2026-12-30 조회)

| 항목 | 실제 확인값 / 조치 |
|---|---|
| API·방법론 버전 | API v2, `methodology_version: "7.3"` (2026-12-27 주차 기준) |
| 현재 지역 에디션 | `week_start: "2026-12-27"` (2026-52주), 지역 런 `completed_at: 2026-12-27T20:35:44Z` = 2026.12.27 05:35 KST |
| 다음 에디션·방법론 | 다음 주 `2027-01-03` 00:00 KST, `/methodology`의 `next`는 v7.5 (`effective_from: 2027-01-03`) → 화면에 예정 표시 |
| 지역 수 | `/regions` 응답 **84개** (기획서 작성 시 공개 페이지 기준 75개에서 늘어남). 첫 화면 동네 선택기에 API 응답을 그대로 사용 |
| 지역 leaves | 강남구(`slug: seoul-gangnam`, `id: befffe4d-52bd-4197-83cc-1cb24b6e9884`)에 측정 업종 59개·정식 공개 59개 확인 |
| 모델 이름·배점 | `/models?scope=regional` 응답은 영문 이름(`Naver AI Briefing`, `GPT-6 Luna`, `Claude Haiku 5.5`, `Google AI Overviews`, `Gemini 3.5 Flash-Lite`, `Naver AI Tab`)과 가중치 0.33/0.18/0.13/0.13/0.12/0.11. 화면은 `model_id` 기준 한국어 표시명을 쓰되, 배점·제공자·순서는 응답을 그대로 씁니다. `retired`에는 Google AI Mode·Microsoft Copilot |
| 강남 치과 질문 | `services-health-dental--seoul-gangnam`, 질문 "강남 치과 추천해 줘", `gate: {published: true, entities: 68, models_agreeing: 5, weeks: 4}` |
| 강남레옹치과 (2026-12-27 기준) | 지역 순위 **1위**, 점수 **31.8831**. 4주 셀: 네이버 AI 브리핑 3/4(평균 #1), GPT-6 Luna 1/4(#2), 구글 AI 개요 2/4(#6), Claude Haiku 5.5 0/4, Gemini 3.5 Flash-Lite 0/4, 네이버 AI탭 0/4 → 합계 **6/24, 3곳/6곳** |
| `cells_4w`와 `history`의 차이 | `cells_4w`는 4주 합산(3곳/6곳 언급), `history.weeks=8`은 매주 1회 측정값(주간 합산). 강남레옹치과의 최신 주(12.27)는 네이버 AI 브리핑 1곳만 `mentioned=true`, 지난주(12.20)는 2곳 → "지난주 2곳 → 이번 주 1곳". 화면은 두 창을 섞지 않고 각각 "4주 합산"/"주간 1회"라고 표기합니다. |
| history의 과거 패널 | 과거 주에는 `serpapi/bing-copilot`, `serpapi/google-ai-mode` 같은 retired 모델 포인트가 남아 있어, 8주 추이를 셀 때 **현재 패널 6곳의 model_id만** 세도록 필터링했습니다. |
| `overview`의 비어 있는 필드 | 지역 엔티티에서 `overview.categories`는 `[]`, `co_mentions`·`sources`는 `null`, `trend`는 `[]`로 내려옴(문서의 배열 설명과 다름). 경쟁 비교는 `/questions/{slug}/results`의 `cells_4w`·`entities`로, 4개 에디션 공식 순위 추이는 별도 엔드포인트가 없어 만들지 않고, 주간 추이는 `history`로 구성했습니다. |
| `response_text` | 원문에 `**`, `###`, 마크다운 링크가 그대로 포함됨. 원문성을 유지하기 위해 마크다운을 렌더링하지 않고 그대로 보여 주며, 화면에 "마크다운 기호도 그대로 보입니다"라고 안내합니다. |
| 인용 통계 | 같은 주 전국 치과 인용 유형 합계(by_model 합): 기타 27, 포털·블로그 11, 디렉토리·예약 9, 소셜 5, 미디어 4, 공공 3, 커뮤니티 1. 네이버 AI탭 응답은 `map.naver.com`·`m.place.naver.com` 등 20건 인용 |
| 공식 순위 vs 언급 횟수 | 강남레옹치과는 공식 지역 1위이지만 4주 언급 횟수 합계는 6회로, 7회인 4곳(강남새로치과·라이브치과병원·워싱턴치과교정과치과의원·GBC치과의원)보다 적습니다. 공식 점수는 가중치 반영, 경쟁 정렬은 단순 합산이므로 화면에서 성격을 분리해 표기합니다. |

## 배포 (Vercel) 및 GitHub

1. GitHub에 공개 저장소 `ai-report-card`를 만들고 이 프로젝트 폴더를 푸시합니다. (`.env.local`이 커밋되지 않았는지 먼저 확인)
2. Vercel에서 **Add New → Project → Import Git Repository**로 저장소를 연결합니다.
3. Environment Variables에 `GENRANK_API_KEY`를 Production/Preview 각각에 넣습니다. (선택: `NEXT_PUBLIC_SITE_URL`을 배포 주소로)
4. Framework Preset: Next.js, Build Command: `npm run build`, Install Command: `npm install`, Node.js 22.x.
5. 배포 후 `/`, `/api/models`, 대표 성적표 URL을 열어 `출처: GenRank.com`과 실제 데이터가 보이는지 확인합니다.
6. 대회 제출물에는 배포 URL과 최종 커밋 주소를 냅니다. 최종 커밋과 배포된 커밋을 일치시키세요.

참고:
- 파일 캐시는 로컬에서는 `./.cache-genrank`, Vercel에서는 `/tmp/ai-report-card-cache`를 씁니다. 서버리스 인스턴스마다 캐시가 따로 있고 재시작 시 비워지므로, 콜드 요청은 몇 콜을 더 쓸 수 있습니다. 지속 공유 캐시(Redis)나 주간 스냅샷 워밍은 이번 MVP 범위에서 구현하지 않았습니다.
- Vercel Hobby의 실행 시간 제한을 고려해 API 호출은 각 20초 타임아웃이며, 가능한 병렬로 묶었습니다.

## 검증 결과 (2026-12-30)

- `npm run typecheck`: 통과
- `npm test`: 4개 파일 15개 테스트 통과 (주차/시각 계산, 처방 규칙 3장, 캐시 stale 폴백, 한도 헤더 사전 차단)
- `npm run build`: 통과 (Next.js 16.5.3, App Router)
- 프로덕션 서버 + Playwright 실동작:
  - 첫 화면 → "강남레옹치과" 검색 → 후보 선택 → 성적표 이동 성공
  - 성적표에 강남레옹치과·6과목·순위 1위·3/6곳·6/24·8주 추이·경쟁 비교·숙제 3장·출처/방법론/측정 주 렌더링
  - "네이버 AI탭" 침묵 과목 클릭 → 실제 답변 원문·인용 20건·대신 말한 업체 표시
  - "네이버 AI 브리핑" 클릭 → 실제 답변에서 우리 가게 이름 강조 표시 1건 확인
  - 빈 검색 결과 상태·숙제 체크박스 동작 확인
  - 모바일 390px에서 가로 넘침 없음(`scrollWidth=390`), 콘솔 오류 0, 실패 요청 0
  - 페이지 텍스트에 API 키 문자열 미포함 확인

## 사용한 AI 도구와 범위 / AI tools and scope

이 작품은 AI 코딩 도구를 사용해 제작했으며, 규정에 따라 도구와 범위를 밝힙니다.

| 도구 | 어디에 썼나 | 범위 |
|---|---|---|
| Pickle AI 어시스턴트 (채팅형 AI 개발 보조) | 앱 코드·문서·테스트 초안 작성 | GenRank API v2 응답 스키마 확인 및 요구사항 정리 보조, Next.js/TypeScript/Tailwind 코드 작성, 규칙형 처방 로직, README·테스트 초안 작성, Playwright 검증 스크립트 실행 보조. 최종 결과물은 빌드·테스트·브라우저 화면으로 직접 검증 |
| Playwright(Chromium) | 자동화 검증 | 스크린샷 캡처·링크/버튼 흐름·모바일 넘침 확인 (생성형 AI 아님, 오픈소스) |

- 사람이 직접 한 일: 문제 정의, 공모전 기획서·사용자 설정, API 키 발급·관리, 화면 설계 방향 결정, 최종 검토·배포·제출, 키 보관.
- 직접 쓰지 않은 것: 다른 공모전 수상작·의뢰·협찬 작품의 코드·디자인·카피 (사용하지 않음).
- 오픈소스: Next.js (MIT), React (MIT), Tailwind CSS (MIT), zod (MIT), Vitest (MIT), Playwright (Apache-2.0, 검증 도구로만 사용) — 각 라이선스 고지에 따릅니다.
- 데이터: 모든 순위·점수·언급 수·답변 원문·인용 출처는 GenRank.com API v2의 실측 응답이며, AI가 만들어 낸 가짜 수치가 없습니다. **출처: GenRank.com**

### How AI was used (English)

Built with an AI coding assistant (Pickle): it helped inspect the GenRank API v2 responses, draft the Next.js/TypeScript/Tailwind code, rule-based homework logic, tests, README, and verification script. The final build, tests, and screenshots were executed and checked locally. All ranking, mention, response text, and citation data comes from the GenRank.com API v2 (Source: GenRank.com); no synthetic numbers are used.

## 데이터·라이선스

- API 문서: https://www.genrank.com/api/v2/docs.md (API 2.11.1)
- 방법론: https://www.genrank.com/methodology
- 이용약관 §3(데이터 라이선스): https://www.genrank.com/terms
- GenRank.com 데이터는 출처를 표시하면 조회·연구·교육·비즈니스 분석·자체 제품/서비스에 무료로 쓸 수 있습니다. 이 앱은 출처를 화면마다 `출처: GenRank.com`으로 표시하고, 변형·재가중하거나 구버전 데이터를 GenRank.com의 공식 결과인 것처럼 표시하지 않으며, 특정 업체를 GenRank.com이 보증한다고 암시하지 않습니다. 인덱스 전체나 상당 부분을 다시 배포·판매하지 않습니다.
- GenRank.com은 순위를 팔지 않습니다. 이 서비스는 무료이며 어떤 업체도 순위를 바꿀 수 없습니다.

## 범위와 한계

- 이번 MVP는 **한국어 지역 지수(`language=ko`, `scope=regional`)** 만 다룹니다. 전국 지수·영어·일본어 지수, 로그인, 알림, 지도, 챗봇, 외부 LLM 조언은 범위 밖입니다.
- 공유 성적표 이미지(`/card`)·짧은 공유 링크(`/s`)·주간 스냅샷 Cron·Upstash Redis·IP 레이트리밋은 기획서의 확장 항목으로 남겨 두었습니다. 현재는 서버 메모리/파일 캐시와 요청 검증·오류 처리를 제공합니다.
- 일부 지역·업종은 아직 측정 전이거나 공개 기준 미달일 수 있습니다. 그 경우 화면은 가짜 숫자를 만들지 않고 "집계 전/정식 순위 전"으로 안내합니다.
- API 한도는 응답 헤더(`X-RateLimit-*`, `X-Quota-*`, `Retry-After`)를 따르되, 일요일 한도 모드의 예산 카운터는 구현하지 않았습니다. 캐시 TTL과 stale 폴백으로 호출 수를 줄이고 있습니다.

## 다음 단계 (배포·제출 전)

- [ ] GitHub 공개 저장소 생성·푸시, `git grep`으로 키 미포함 재확인
- [ ] Vercel 연결·환경변수 `GENRANK_API_KEY` 설정·배포 URL 확인
- [ ] 최종 커밋 SHA와 배포 커밋 일치 확인 후 제출
- [ ] (선택) `/card` 공유 이미지, `/s` 공유 링크, 주간 스냅샷 워밍 추가
- [ ] 도움이 됐다면 GitHub Star — 다음 업데이트의 우선순위가 됩니다.
