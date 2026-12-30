import { GenRankError } from "@/lib/genrank/client";
import {
  getCategoryCitations,
  getCategoryQuestions,
  getMethodology,
  getModels,
  getOverview,
  getQuestionHistory,
  getQuestionResults,
  getRegions,
  getRuns,
} from "@/lib/genrank/service";
import type {
  CategoryCitationsResponse,
  CategoryQuestionsResponse,
  EntityOverviewResponse,
  MethodologyResponse,
  ModelInfo,
  ModelsResponse,
  QuestionHistoryResponse,
  QuestionResultsResponse,
  RegionsResponse,
  RunsResponse,
} from "@/lib/genrank/types";
import {
  addDays,
  buildWeekSeries,
  editionLabel,
  formatKstTimestamp,
  formatKoreanDate,
  formatShortDate,
  nextEditionFromWeek,
} from "@/lib/report/dates";
import {
  cleanResponseText,
  formatScore,
  modelDisplayName,
  providerLabel,
  sourceTypeLabel,
} from "@/lib/report/labels";
import { prescribe } from "@/lib/report/prescribe";
import type {
  CitationDomainSummary,
  CitationTypeSummary,
  Competitor,
  HomeworkItem,
  ReportData,
  SubjectReport,
  SubjectResponse,
} from "@/lib/report/types";

export interface GetReportInput {
  entityId: string;
  regionId: string;
  categoryKey?: string | null;
}

export interface GetReportOptions {
  now?: Date;
}

async function optionalData<T>(promise: Promise<{ data: T }>): Promise<T | null> {
  try {
    return (await promise).data;
  } catch {
    return null;
  }
}

function chooseCategory(
  requested: string | null | undefined,
  overview: EntityOverviewResponse,
): string | null {
  const regional = overview.regions ?? [];
  const known = new Set<string>([
    ...regional.map((r) => r.category_key),
    ...(overview.entity.categories ?? []).map((c) => c.key),
    ...(overview.questions ?? [])
      .map((q) => q.slug.split("--")[0])
      .filter((key): key is string => Boolean(key)),
  ]);
  if (requested && known.has(requested)) return requested;
  if (regional[0]?.category_key) return regional[0].category_key;
  if (overview.entity.categories?.[0]?.key) return overview.entity.categories[0].key;
  return overview.questions?.[0]?.slug.split("--")[0] ?? null;
}

function buildSubjects(
  panel: ModelInfo[],
  results: QuestionResultsResponse,
  entityId: string,
): SubjectReport[] {
  const cells = results.cells_4w.cells;
  const responsesByModel = new Map(results.responses.map((r) => [r.model_id, r]));
  const trialsByModel = new Map<string, number>();
  for (const cell of cells) {
    if (!trialsByModel.has(cell.model_id)) trialsByModel.set(cell.model_id, cell.trials);
  }

  return panel.map((model) => {
    const cell = cells.find((c) => c.entity_id === entityId && c.model_id === model.model_id);
    const trials = cell?.trials ?? trialsByModel.get(model.model_id) ?? 0;
    const mentions = cell?.mentions ?? 0;
    const rawResponse = responsesByModel.get(model.model_id);
    let response: SubjectResponse | null = null;

    if (rawResponse) {
      response = {
        status: rawResponse.status,
        measuredAt: rawResponse.measured_at,
        measuredAtKst: formatKstTimestamp(rawResponse.measured_at),
        text: cleanResponseText(rawResponse.response_text ?? ""),
        route: rawResponse.route,
        citations: (rawResponse.citations ?? []).map((citation) => ({
          url: citation.url,
          domain: citation.domain,
          title: citation.title,
          type: citation.type,
          typeLabel: sourceTypeLabel(citation.type),
        })),
        entities: (rawResponse.entities ?? []).map((e) => ({
          id: e.id,
          slug: e.slug,
          name: e.name,
          rank: e.rank ?? null,
        })),
      };
    }

    return {
      modelId: model.model_id,
      apiName: model.name,
      displayName: modelDisplayName(model.model_id, model.name),
      provider: model.provider,
      providerLabel: providerLabel(model.provider),
      weight: model.weight,
      weightPercent: Math.round(model.weight * 100),
      effectiveFrom: model.effective_from,
      collection: model.collection,
      webSearch: model.web_search,
      trials,
      mentions,
      meanRank: cell?.mean_rank ?? null,
      cited: cell?.cited ?? null,
      spoken: mentions > 0,
      response,
    };
  });
}

function buildTrend(
  weekStart: string,
  activeModels: ModelInfo[],
  history: QuestionHistoryResponse | null,
): Array<{ weekStart: string; shortLabel: string; spokenCount: number | null }> {
  const weeks = buildWeekSeries(weekStart, 8);
  const activeIds = new Set(activeModels.map((m) => m.model_id));
  const byWeek = new Map<string, Map<string, boolean>>();

  for (const point of history?.points ?? []) {
    if (!point.model_id || !activeIds.has(point.model_id)) continue;
    const inner = byWeek.get(point.week_start) ?? new Map<string, boolean>();
    inner.set(point.model_id, Boolean(point.mentioned));
    byWeek.set(point.week_start, inner);
  }

  return weeks.map((week) => {
    const inner = byWeek.get(week);
    if (!inner || inner.size === 0) {
      return { weekStart: week, shortLabel: formatShortDate(week), spokenCount: null };
    }
    let count = 0;
    for (const mentioned of inner.values()) if (mentioned) count += 1;
    return { weekStart: week, shortLabel: formatShortDate(week), spokenCount: count };
  });
}

function weeklyMentionedSet(
  history: QuestionHistoryResponse | null,
  week: string | undefined,
  activeIds: Set<string>,
): Set<string> {
  const set = new Set<string>();
  if (!week || !history) return set;
  for (const point of history.points) {
    if (point.week_start !== week || !point.model_id || !activeIds.has(point.model_id)) continue;
    if (point.mentioned) set.add(point.model_id);
  }
  return set;
}

function buildCompetition(
  results: QuestionResultsResponse,
  panel: ModelInfo[],
  selfId: string,
): { rows: Competitor[]; total: number } {
  const names = new Map(results.entities.map((e) => [e.id, e.name]));
  const order = new Map(panel.map((m, i) => [m.model_id, i]));
  const byEntity = new Map<
    string,
    { mentions: number; trials: number; models: Map<string, number> }
  >();

  const ensure = (id: string) => {
    let entry = byEntity.get(id);
    if (!entry) {
      entry = { mentions: 0, trials: 0, models: new Map() };
      byEntity.set(id, entry);
    }
    return entry;
  };

  for (const cell of results.cells_4w.cells) {
    const entry = ensure(cell.entity_id);
    entry.mentions += cell.mentions;
    entry.trials += cell.trials;
    entry.models.set(cell.model_id, cell.mentions);
  }
  // Keep the searched entity visible even if the question did not rank it.
  ensure(selfId);

  const sorted = [...byEntity.entries()]
    .map(([id, entry]) => {
      let modelsSpoken = 0;
      for (const mentioned of entry.models.values()) if (mentioned > 0) modelsSpoken += 1;
      return {
        entityId: id,
        name: names.get(id) ?? "이름 미상 업체",
        totalMentions: entry.mentions,
        modelsSpoken,
        trials: entry.trials,
        models: entry.models,
      };
    })
    .sort(
      (a, b) =>
        b.totalMentions - a.totalMentions ||
        b.modelsSpoken - a.modelsSpoken ||
        a.name.localeCompare(b.name, "ko"),
    );

  const orderedModels = [...panel].sort(
    (a, b) => (order.get(a.model_id) ?? 99) - (order.get(b.model_id) ?? 99),
  );

  const rows: Competitor[] = sorted.map((entry, index) => ({
    entityId: entry.entityId,
    name: entry.name,
    totalMentions: entry.totalMentions,
    modelsSpoken: entry.modelsSpoken,
    trials: entry.trials,
    position: index + 1,
    isSelf: entry.entityId === selfId,
    modelMentions: orderedModels.map((m) => ({
      modelId: m.model_id,
      displayName: modelDisplayName(m.model_id, m.name),
      mentions: entry.models.get(m.model_id) ?? 0,
    })),
  }));

  const top = rows.slice(0, 5);
  const selfRow = rows.find((r) => r.isSelf);
  if (selfRow && !top.some((r) => r.isSelf)) top.push(selfRow);

  return { rows: top, total: rows.length };
}

function buildCitationOverview(
  citations: CategoryCitationsResponse | null,
): ReportData["citationsOverview"] {
  if (!citations) return { weekStart: null, types: [], domains: [] };

  const types: CitationTypeSummary[] = (citations.types ?? [])
    .map((t) => ({
      type: t.type,
      label: sourceTypeLabel(t.type),
      responses: (t.by_model ?? []).reduce((sum, row) => sum + (row.responses ?? 0), 0),
    }))
    .filter((t) => t.responses > 0)
    .sort((a, b) => b.responses - a.responses || a.label.localeCompare(b.label, "ko"))
    .slice(0, 5);

  const domains: CitationDomainSummary[] = (citations.domains ?? [])
    .slice(0, 6)
    .map((d) => ({
      domain: d.domain,
      type: d.type,
      typeLabel: sourceTypeLabel(d.type),
      responses: d.responses,
    }));

  return { weekStart: citations.week_start, types, domains };
}

export async function getReport(
  input: GetReportInput,
  options: GetReportOptions = {},
): Promise<ReportData> {
  const now = options.now ?? new Date();

  const overviewRes = await getOverview(input.entityId, input.regionId);
  const overview = overviewRes.data;
  const canonicalId = overview.entity.id;

  const requestedCategory = chooseCategory(input.categoryKey, overview);
  if (!requestedCategory) {
    throw new GenRankError({
      status: 404,
      code: "NO_CATEGORY",
      message: "이 업체가 속한 측정 업종을 찾지 못했습니다.",
      transient: false,
    });
  }

  const [modelsData, runsData, methodologyData, regionsData, categoryQuestionsData] =
    await Promise.all([
      optionalData<ModelsResponse>(getModels()),
      optionalData<RunsResponse>(getRuns("regional", 2)),
      optionalData<MethodologyResponse>(getMethodology()),
      optionalData<RegionsResponse>(getRegions()),
      optionalData<CategoryQuestionsResponse>(getCategoryQuestions(requestedCategory, input.regionId)),
    ]);

  const regionFromList =
    regionsData?.regions.find((r) => r.id === (overview.entity.region?.id ?? input.regionId)) ?? null;
  const regionSlug = overview.entity.region?.slug ?? regionFromList?.slug ?? input.regionId;
  const regionName = overview.entity.region?.name_ko ?? regionFromList?.name_ko ?? "선택한 동네";
  const regionParentName =
    regionsData?.regions.find((r) => r.id === (overview.entity.region?.parent_id ?? regionFromList?.parent_id))
      ?.name_ko ?? "";

  const regionalQuestions = overview.questions ?? [];
  const overviewQuestion =
    regionalQuestions.find((q) => q.slug.startsWith(`${requestedCategory}--`)) ?? null;
  const categoryQuestion =
    (categoryQuestionsData?.questions ?? []).find(
      (q) => q.slug === overviewQuestion?.slug && q.status === "active",
    ) ??
    (categoryQuestionsData?.questions ?? []).find((q) => q.status === "active") ??
    categoryQuestionsData?.questions?.[0] ??
    null;

  const questionSlug =
    overviewQuestion?.slug ?? categoryQuestion?.slug ?? `${requestedCategory}--${regionSlug}`;
  const questionText =
    overviewQuestion?.text ?? categoryQuestion?.text ?? `${regionName} ${requestedCategory} 추천해 줘`;

  const [resultsRes, history, citations] = await Promise.all([
    getQuestionResults(questionSlug, input.regionId),
    optionalData<QuestionHistoryResponse>(
      getQuestionHistory(questionSlug, canonicalId, input.regionId, 8),
    ),
    optionalData<CategoryCitationsResponse>(getCategoryCitations(requestedCategory)),
  ]);

  const results = resultsRes.data;
  const panel: ModelInfo[] =
    modelsData?.models?.length
      ? modelsData.models
      : results.models?.length
        ? results.models
        : [];
  if (panel.length === 0) {
    throw new GenRankError({
      status: 503,
      code: "NO_PANEL",
      message: "GenRank.com에서 AI 서비스 패널 정보를 읽지 못했습니다.",
      transient: true,
    });
  }

  const weekStart =
    results.week_start ||
    overview.meta.week_start ||
    runsData?.runs.find((r) => r.scope === "regional" && r.status === "completed")?.week_start ||
    results.cells_4w.to_week;

  const completedRegionalRuns = (runsData?.runs ?? [])
    .filter((r) => r.scope === "regional" && r.status === "completed" && r.language !== "en")
    .sort((a, b) => b.week_start.localeCompare(a.week_start));
  const latestCompletedRun = completedRegionalRuns[0] ?? null;

  const subjects = buildSubjects(panel, results, canonicalId);
  const trend = buildTrend(weekStart, panel, history);

  const activeIds = new Set(panel.map((m) => m.model_id));
  const latestSet = weeklyMentionedSet(history, trend[trend.length - 1]?.weekStart, activeIds);
  const prevSet = weeklyMentionedSet(history, trend[trend.length - 2]?.weekStart, activeIds);
  const hasPreviousWeek = Boolean(
    history && trend[trend.length - 2] && trend[trend.length - 2]?.spokenCount !== null,
  );
  const latestWeeklyCount = trend[trend.length - 1]?.spokenCount ?? null;
  const previousWeeklyCount = hasPreviousWeek ? (trend[trend.length - 2]?.spokenCount ?? null) : null;
  const deltaSpoken =
    latestWeeklyCount !== null && previousWeeklyCount !== null
      ? latestWeeklyCount - previousWeeklyCount
      : null;
  const nameById = new Map(subjects.map((s) => [s.modelId, s.displayName]));
  const gainedModels = hasPreviousWeek
    ? [...latestSet].filter((id) => !prevSet.has(id)).map((id) => nameById.get(id) ?? id)
    : [];
  const lostModels = hasPreviousWeek
    ? [...prevSet].filter((id) => !latestSet.has(id)).map((id) => nameById.get(id) ?? id)
    : [];

  const trials = subjects.reduce((sum, s) => sum + s.trials, 0);
  const mentions = subjects.reduce((sum, s) => sum + s.mentions, 0);
  const modelsSpoken = subjects.filter((s) => s.spoken).length;
  const inclusionRate =
    trials > 0
      ? mentions / trials
      : (overview.entity.score_summary?.inclusion_rate_4w ?? null);

  const rawRegionalRank =
    (overview.regions ?? []).find((r) => r.category_key === requestedCategory) ?? null;
  const gate = categoryQuestion?.gate ?? null;
  const rank =
    rawRegionalRank && (!gate || gate.published)
      ? {
          rank: rawRegionalRank.rank,
          score: rawRegionalRank.score,
          weekStart: rawRegionalRank.week_start,
        }
      : null;

  const categoryName =
    categoryQuestionsData?.category?.name_ko ??
    overview.entity.categories?.find((c) => c.key === requestedCategory)?.name_ko ??
    (overview.questions ?? [])
      .find((q) => q.slug.startsWith(`${requestedCategory}--`))
      ?.slug.split("--")[0] ??
    requestedCategory;

  const { rows: competition, total: competitionTotalCount } = buildCompetition(
    results,
    panel,
    canonicalId,
  );

  const next = nextEditionFromWeek(weekStart, now);
  const nextMethodologyRaw = methodologyData?.next ?? null;
  const nextMethodology =
    nextMethodologyRaw &&
    nextMethodologyRaw.version !== (overview.meta.methodology_version || results.methodology_version) &&
    nextMethodologyRaw.effective_from >= weekStart
      ? { version: nextMethodologyRaw.version, effectiveFrom: nextMethodologyRaw.effective_from }
      : null;

  const partial: string[] = [...(overview.partial ?? [])];
  if (!history) partial.push("history: 주별 추이를 이번에 읽지 못했어요.");
  if (!citations) partial.push("citations: 업종 전체 인용 경향을 이번에 읽지 못했어요.");
  if (!categoryQuestionsData && !categoryQuestion) {
    partial.push("gate: 공개 기준 정보를 이번에 읽지 못했어요.");
  }

  const methodologyVersion = overview.meta.methodology_version || results.methodology_version;
  const edition: ReportData["edition"] = {
    weekStart,
    label: `${editionLabel(weekStart)} 에디션`,
    dateLabel: formatKoreanDate(weekStart),
    windowFrom: results.cells_4w.from_week,
    windowTo: results.cells_4w.to_week,
    methodologyVersion,
    generatedAt: overview.meta.generated_at,
    nextWeekStart: next.nextWeekStart,
    nextDateLabel: next.nextDateLabel,
    countdownLabel: next.countdownLabel,
    dDayLabel: next.dDayLabel,
    lastRunCompletedLabel: latestCompletedRun?.completed_at
      ? formatKstTimestamp(latestCompletedRun.completed_at)
      : null,
    nextMethodology,
  };

  const base: Omit<ReportData, "homework"> = {
    entity: {
      id: canonicalId,
      slug: overview.entity.slug,
      name: overview.entity.name,
      regionId: overview.entity.region?.id ?? input.regionId,
      regionSlug,
      regionName,
      regionParentName,
      categoryKey: requestedCategory,
      categoryName,
    },
    question: {
      slug: questionSlug,
      text: questionText,
      gate,
    },
    edition,
    rank,
    summary: {
      modelsTotal: subjects.length,
      modelsSpoken,
      trials,
      mentions,
      inclusionRate,
      previousWeekSpoken: previousWeeklyCount,
      deltaSpoken,
      gainedModels,
      lostModels,
    },
    subjects,
    trend,
    competition,
    competitionTotalCount,
    citationsOverview: buildCitationOverview(citations),
    partial,
    genrankLinks: {
      entity: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(overview.entity.slug)}`,
      regionalCategory: `https://www.genrank.com/ko-kr/c/${encodeURIComponent(
        requestedCategory,
      )}/r/${encodeURIComponent(regionSlug)}`,
      questionAnchor: `https://www.genrank.com/ko-kr/c/${encodeURIComponent(
        requestedCategory,
      )}/r/${encodeURIComponent(regionSlug)}`,
    },
  };

  const homework: HomeworkItem[] = prescribe(base);
  return { ...base, homework };
}

/** Small helper used by the report footer and API clients. */
export function reportEditionLine(edition: ReportData["edition"]): string {
  return `${edition.weekStart}주 에디션 (${edition.dateLabel}) · 방법론 v${edition.methodologyVersion}`;
}

export function nextWeekStartFrom(weekStart: string): string {
  return addDays(weekStart, 7);
}

export function formatRankScore(score: number): string {
  return formatScore(score);
}
