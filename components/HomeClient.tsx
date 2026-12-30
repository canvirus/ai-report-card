"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import type { EntitySearchItem } from "@/lib/genrank/types";
import type { EditionInfo } from "@/lib/report/types";
import type { RegionOption } from "@/lib/regions";

interface HomeClientProps {
  initialRegions: RegionOption[];
  initialDefaultRegionSlug: string | null;
  modelCount: number;
  editionInfo: EditionInfo;
}

interface ExampleCard {
  name: string;
  note: string;
  regionSlug: string;
  category: string;
  entityId: string;
}

// GenRank.com API v2로 실제 확인한 강남 치과 지역 지수 예시 (2026-12-30 조회).
const EXAMPLES: ExampleCard[] = [
  {
    name: "강남레옹치과",
    note: "강남구 치과 1위",
    regionSlug: "seoul-gangnam",
    category: "services-health-dental",
    entityId: "6730b5a1-1904-492f-a94b-cb34c976ca1a",
  },
  {
    name: "강남새로치과",
    note: "4주 언급 7회",
    regionSlug: "seoul-gangnam",
    category: "services-health-dental",
    entityId: "b01d12d5-9861-443b-ae7a-8e49bfd09eea",
  },
  {
    name: "라이브치과병원",
    note: "4주 언급 7회",
    regionSlug: "seoul-gangnam",
    category: "services-health-dental",
    entityId: "ad8f7356-11b8-4505-aed7-ade3b9822bae",
  },
];

type SearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; local: EntitySearchItem[]; otherCount: number }
  | { status: "empty"; other: EntitySearchItem[] }
  | { status: "error"; message: string; retryAfterSeconds: number | null };

function matchLabel(kind: EntitySearchItem["match"]["kind"]): string {
  if (kind === "exact") return "정확히 일치";
  if (kind === "name") return "이름 비슷";
  if (kind === "alias") return "다른 이름";
  if (kind === "sound") return "발음 비슷";
  return "관련 후보";
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HomeClient({
  initialRegions,
  initialDefaultRegionSlug,
  modelCount,
  editionInfo,
}: HomeClientProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [regions, setRegions] = useState(initialRegions);
  const initialRegionId = useMemo(() => {
    const preferred = initialRegions.find((r) => r.slug === initialDefaultRegionSlug) ?? initialRegions[0];
    return preferred?.id ?? "";
  }, [initialRegions, initialDefaultRegionSlug]);

  const [regionId, setRegionId] = useState(initialRegionId);
  const [query, setQuery] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [lastQuery, setLastQuery] = useState("");
  const [regionsLoading, setRegionsLoading] = useState(false);

  const selectedRegion = regions.find((r) => r.id === regionId) ?? regions[0] ?? null;

  async function reloadRegions() {
    setRegionsLoading(true);
    try {
      const response = await fetch("/api/regions", { cache: "no-store" });
      if (!response.ok) throw new Error("regions");
      const data = (await response.json()) as {
        regions: RegionOption[];
        defaultRegionSlug: string | null;
      };
      setRegions(data.regions);
      const preferred =
        data.regions.find((r) => r.slug === data.defaultRegionSlug) ?? data.regions[0];
      if (preferred) setRegionId(preferred.id);
    } catch {
      setSearch({
        status: "error",
        message: "동네 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
        retryAfterSeconds: null,
      });
    } finally {
      setRegionsLoading(false);
    }
  }

  async function runSearch(raw: string) {
    const q = raw.trim();
    if (q.length < 2) {
      setInputError("상호명을 2글자 이상 입력해 주세요.");
      inputRef.current?.focus();
      return;
    }
    if (!selectedRegion) {
      setInputError("동네를 먼저 선택해 주세요.");
      return;
    }
    setInputError(null);
    setLastQuery(q);
    setSearch({ status: "loading" });

    try {
      const response = await fetch(
        `/api/search?q=${encodeURIComponent(q)}&region_id=${encodeURIComponent(selectedRegion.id)}`,
        { cache: "no-store" },
      );
      const body = (await response.json().catch(() => null)) as
        | { entities?: EntitySearchItem[]; error?: { message?: string; retryAfterSeconds?: number } }
        | null;

      if (!response.ok) {
        setSearch({
          status: "error",
          message:
            body?.error?.message ??
            (response.status === 429
              ? "지금 요청이 잠시 몰렸어요. 잠시 후 다시 시도해 주세요."
              : "검색 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."),
          retryAfterSeconds: body?.error?.retryAfterSeconds ?? null,
        });
        return;
      }

      const entities = body?.entities ?? [];
      const local = entities.filter((e) => e.region_id === selectedRegion.id);
      const nonLocal = entities.filter((e) => e.region_id !== selectedRegion.id);

      if (local.length > 0) {
        setSearch({ status: "success", local, otherCount: nonLocal.length });
      } else {
        setSearch({ status: "empty", other: nonLocal.slice(0, 5) });
      }
    } catch {
      setSearch({
        status: "error",
        message: "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
        retryAfterSeconds: null,
      });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSearch(query);
  }

  function goToEntity(entity: EntitySearchItem) {
    if (!selectedRegion) return;
    const category = entity.categories?.[0]?.key ?? "services-health-dental";
    router.push(
      `/r/${encodeURIComponent(selectedRegion.slug)}/${encodeURIComponent(category)}/${encodeURIComponent(entity.id)}`,
    );
  }

  const editionLine = editionInfo.weekStart
    ? `${editionInfo.weekStart}주 에디션${editionInfo.methodologyVersion ? ` · 방법론 v${editionInfo.methodologyVersion}` : ""}`
    : "GenRank.com 지역 지수";

  return (
    <div className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute -right-20 top-10 select-none font-serif text-[220px] font-black leading-none text-forest/[0.035] sm:text-[320px]"
        aria-hidden="true"
      >
        A+
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 pb-8 pt-8 sm:px-8 sm:pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-14 lg:pb-14 lg:pt-16">
        <section className="lg:sticky lg:top-10">
          <p className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" />
            AI {modelCount}곳 · 지난 4주 · 무료 진단
          </p>
          <h1 className="mt-5 font-serif text-[38px] font-extrabold leading-[1.2] tracking-[-0.045em] text-ink sm:text-[52px] lg:text-[58px]">
            우리 가게가
            <br />
            <span className="ink-underline text-forest">AI {modelCount}곳</span>에서
            <br />
            추천받고 있나요?
          </h1>
          <p className="mt-6 max-w-xl text-[16px] leading-[1.75] text-ink-soft sm:text-[17px]">
            환자가 AI에게 &lsquo;강남 치과 추천해 줘&rsquo;라고 묻는 시대. 우리 가게 이름이
            AI 답변에 나오는지, 어느 AI가 우리만 빼는지 30초 만에 확인해 보세요.
          </p>

          <ol className="mt-8 space-y-5">
            {[
              {
                no: "01",
                title: "6과목 성적표",
                body: "말한 AI와 침묵한 AI, 평균 순위와 배점까지 한 장에.",
              },
              {
                no: "02",
                title: "실제 답변과 인용 출처",
                body: "왜 그 AI가 우리를 말했거나 빼먹었는지 원문 그대로.",
              },
              {
                no: "03",
                title: "다음 주 숙제 3가지",
                body: "주별 변화와 경쟁 비교, 공개 기준을 바탕으로 한 체크리스트.",
              },
            ].map((item) => (
              <li key={item.no} className="flex gap-4">
                <span className="mt-0.5 w-6 shrink-0 whitespace-nowrap font-serif text-sm font-bold tracking-[0.08em] text-gold">
                  {item.no}
                </span>
                <div>
                  <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">{item.title}</h2>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{item.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-8 hidden border-l-2 border-rule pl-4 text-sm leading-relaxed text-ink-soft lg:block">
            회원가입도, 카드 등록도 없습니다.
            <br />
            상호명과 동네만 고르면 됩니다.
          </p>
        </section>

        <section aria-label="상호명 검색" className="space-y-4">
          <div className="paper-sheet relative rounded-sheet p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-rule pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Report Card</p>
                <h2 className="mt-1 font-serif text-[25px] font-bold tracking-[-0.03em] text-ink">
                  오늘의 성적표 받기
                </h2>
              </div>
              <span className="stamp shrink-0" aria-hidden="true">
                AI
                <br />
                {modelCount}과목
              </span>
            </div>

            <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
              <div>
                <label htmlFor="region" className="field-label">
                  동네 선택
                </label>
                {regions.length > 0 ? (
                  <>
                    <div className="relative">
                      <select
                        id="region"
                        name="region"
                        className="field-input appearance-none pr-11"
                        value={selectedRegion?.id ?? ""}
                        onChange={(e) => {
                          setRegionId(e.target.value);
                          setSearch({ status: "idle" });
                          setInputError(null);
                        }}
                      >
                        {regions.map((region) => (
                          <option key={region.id} value={region.id}>
                            {region.label}
                          </option>
                        ))}
                      </select>
                      <svg
                        viewBox="0 0 24 24"
                        className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    {selectedRegion ? (
                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-soft">
                        <span>측정 중인 업종 {selectedRegion.leavesCount}개</span>
                        <span aria-hidden="true">·</span>
                        <span>정식 공개 {selectedRegion.publishedLeavesCount}개</span>
                        <span aria-hidden="true">·</span>
                        <span>최근 {selectedRegion.maxWeeksMeasured}주 측정</span>
                      </p>
                    ) : null}
                  </>
                ) : (
                  <div className="rounded-2xl border border-rule bg-white/70 p-4 text-sm text-ink-soft">
                    동네 목록을 아직 불러오지 못했어요.
                    <button
                      type="button"
                      className="btn-secondary mt-3 w-full"
                      onClick={() => void reloadRegions()}
                      disabled={regionsLoading}
                    >
                      {regionsLoading ? "불러오는 중…" : "동네 목록 다시 불러오기"}
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="q" className="field-label">
                  상호명
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/65">
                    <SearchIcon />
                  </span>
                  <input
                    ref={inputRef}
                    id="q"
                    name="q"
                    type="search"
                    inputMode="search"
                    autoComplete="off"
                    enterKeyHint="search"
                    className="field-input pl-11"
                    placeholder="예: 강남레옹치과"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (inputError) setInputError(null);
                    }}
                    aria-invalid={Boolean(inputError)}
                    aria-describedby={inputError ? "q-error" : undefined}
                    maxLength={100}
                  />
                </div>
                {inputError ? (
                  <p id="q-error" className="mt-2 text-sm font-medium text-stamp" role="alert">
                    {inputError}
                  </p>
                ) : (
                  <p className="mt-2 text-[13px] text-ink-soft">
                    동네를 고르고 가게 이름을 2글자 이상 입력하세요.
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={search.status === "loading" || regions.length === 0}
              >
                {search.status === "loading" ? (
                  <>
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                      aria-hidden="true"
                    />
                    GenRank.com에서 찾는 중…
                  </>
                ) : (
                  <>
                    30초 만에 성적표 보기
                    <ArrowIcon />
                  </>
                )}
              </button>
            </form>

            <div id="examples" className="mt-6 border-t border-dashed border-rule pt-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-ink">예시 성적표 바로 보기</h3>
                <span className="text-xs text-ink-soft">강남 치과 · 실제 데이터</span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {EXAMPLES.map((example) => (
                  <Link
                    key={example.entityId}
                    href={`/r/${example.regionSlug}/${example.category}/${example.entityId}`}
                    className="group flex min-h-[44px] flex-col justify-center rounded-2xl border border-rule bg-white/70 px-3.5 py-2.5 transition hover:border-forest/45 hover:bg-white"
                  >
                    <span className="text-[14px] font-bold text-ink group-hover:text-forest">
                      {example.name}
                    </span>
                    <span className="mt-0.5 text-xs text-ink-soft">{example.note}</span>
                  </Link>
                ))}
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-ink-soft">{editionLine} 기준</p>
          </div>

          <div aria-live="polite" aria-atomic="true">
            {search.status === "loading" ? (
              <div className="paper-sheet rounded-sheet p-5" aria-label="검색 중">
                <p className="text-sm font-semibold text-ink">GenRank.com에서 상호를 찾고 있어요</p>
                <p className="mt-1 text-[13px] text-ink-soft">지난 4주 지역 지수와 대조하는 중입니다.</p>
                <div className="mt-4 space-y-2.5" aria-hidden="true">
                  <div className="h-16 animate-pulse rounded-2xl bg-paper-deep/70" />
                  <div className="h-16 animate-pulse rounded-2xl bg-paper-deep/50" />
                </div>
              </div>
            ) : null}

            {search.status === "success" ? (
              <div className="paper-sheet rounded-sheet p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-serif text-xl font-bold text-ink">이 중 어느 가게인가요?</h3>
                  <span className="text-xs text-ink-soft">{selectedRegion?.name ?? ""} 지역 지수</span>
                </div>
                <p className="mt-1 text-[13px] text-ink-soft">선택하면 바로 성적표가 열립니다.</p>
                <ul className="mt-4 space-y-2.5">
                  {search.local.map((entity) => {
                    const summary = entity.score_summary;
                    const categoryName = entity.categories?.[0]?.name_ko ?? "업종";
                    return (
                      <li key={entity.id}>
                        <button
                          type="button"
                          onClick={() => goToEntity(entity)}
                          className="group flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-rule bg-white/85 px-4 py-3 text-left transition hover:border-forest/50 hover:bg-white active:translate-y-px"
                        >
                          <span className="min-w-0">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-[16px] font-bold text-ink group-hover:text-forest">
                                {entity.name}
                              </span>
                              <span className="rounded-full bg-paper-deep/70 px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                                {categoryName}
                              </span>
                            </span>
                            <span className="mt-1 block text-[13px] text-ink-soft">
                              지난 4주 {summary.trials_4w}번 중 {summary.mentions_4w}번 언급
                              {summary.questions ? ` · 질문 ${summary.questions}개` : ""}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1">
                            <span className="rounded-full border border-forest/25 bg-forest/[0.06] px-2 py-0.5 text-[11px] font-semibold text-forest">
                              {matchLabel(entity.match.kind)}
                            </span>
                            <span className="text-xs font-semibold text-forest">성적표 보기 →</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {search.otherCount > 0 ? (
                  <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                    전국 지수의 비슷한 후보 {search.otherCount}개는 선택한 동네의 지역 성적표 대상이
                    아니어서 제외했어요.
                  </p>
                ) : null}
              </div>
            ) : null}

            {search.status === "empty" ? (
              <div className="paper-sheet rounded-sheet p-5">
                <p className="text-xs font-bold tracking-[0.08em] text-stamp">검색 결과 0곳</p>
                <h3 className="mt-2 font-serif text-xl font-bold text-ink">
                  아직 어떤 AI 답변에도 이 이름은 없어요
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                  상호명을 정확히 입력했는지 확인하거나, 다른 동네를 선택해 다시 찾아보세요.
                  AI가 쓰는 가게 이름이 사업자등록명과 다를 수 있습니다.
                </p>
                {search.other.length > 0 ? (
                  <div className="mt-4 rounded-2xl border border-rule bg-white/70 p-3.5">
                    <p className="text-xs font-semibold text-ink-soft">
                      전국 지수에는 비슷한 이름이 있어요 (선택한 동네 지역 지수에는 없음)
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm text-ink">
                      {search.other.map((entity) => (
                        <li key={entity.id}>
                          {entity.name}
                          <span className="ml-2 text-xs text-ink-soft">
                            {entity.categories?.[0]?.name_ko ?? "업종"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setQuery("");
                      setSearch({ status: "idle" });
                      inputRef.current?.focus();
                    }}
                  >
                    다시 검색하기
                  </button>
                  <a href="#examples" className="btn-secondary">
                    예시 성적표 보기
                  </a>
                </div>
              </div>
            ) : null}

            {search.status === "error" ? (
              <div className="paper-sheet rounded-sheet border-stamp/30 p-5" role="alert">
                <p className="text-xs font-bold tracking-[0.08em] text-stamp">잠시 멈췄어요</p>
                <h3 className="mt-2 font-serif text-xl font-bold text-ink">
                  성적표를 불러오지 못했어요
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{search.message}</p>
                {search.retryAfterSeconds ? (
                  <p className="mt-2 text-sm font-semibold text-ink">
                    약 {search.retryAfterSeconds}초 후 다시 시도해 주세요.
                  </p>
                ) : null}
                <button
                  type="button"
                  className="btn-secondary mt-4"
                  onClick={() => {
                    if (lastQuery) void runSearch(lastQuery);
                    else setSearch({ status: "idle" });
                  }}
                >
                  다시 시도
                </button>
              </div>
            ) : null}
          </div>

          <p className="px-1 text-center text-xs leading-relaxed text-ink-soft">
            동네·업종·상호 검색은 GenRank.com의 한국어 지역 지수만 사용합니다.
            <br />
            결과는 AI 답변에 이름이 나온 횟수를 보여 줄 뿐, 검증된 추천이 아닙니다.
          </p>
        </section>
      </div>
    </div>
  );
}
