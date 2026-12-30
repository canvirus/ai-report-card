import { cached, type CachedResult } from "@/lib/genrank/cache";
import { apiUrl, GenRankError, genrankGet } from "@/lib/genrank/client";
import type {
  CategoryCitationsResponse,
  CategoryQuestionsResponse,
  EntityOverviewResponse,
  EntitySearchResponse,
  MethodologyResponse,
  ModelsResponse,
  QuestionHistoryResponse,
  QuestionResultsResponse,
  RegionsResponse,
  RunsResponse,
} from "@/lib/genrank/types";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Cache TTLs: the index changes weekly, so repeated visitors should cost zero calls. */
export const TTL = {
  regions: 7 * DAY,
  models: 7 * DAY,
  methodology: 7 * DAY,
  search: 6 * HOUR,
  overview: 12 * HOUR,
  categoryQuestions: 24 * HOUR,
  results: 12 * HOUR,
  history: 24 * HOUR,
  citations: 24 * HOUR,
  runs: 1 * HOUR,
} as const;

export type DataSource = CachedResult<unknown>["source"];

function get<T>(pathname: string, params?: Record<string, string | number | undefined | null>) {
  const url = apiUrl(pathname, params);
  return genrankGet<T>(url);
}

export function getRegions(): Promise<CachedResult<RegionsResponse>> {
  return cached("regions:ko", TTL.regions, async () => (await get<RegionsResponse>("/regions")).data);
}

export function getModels(): Promise<CachedResult<ModelsResponse>> {
  return cached("models:ko:regional", TTL.models, async () =>
    (await get<ModelsResponse>("/models", { scope: "regional" })).data,
  );
}

export function searchEntities(
  q: string,
  regionId: string,
): Promise<CachedResult<EntitySearchResponse>> {
  const key = `search:${regionId}:${q.trim().toLocaleLowerCase("ko")}`;
  return cached(key, TTL.search, async () =>
    (
      await get<EntitySearchResponse>("/entities/search", {
        q: q.trim(),
        region_id: regionId,
        limit: 10,
      })
    ).data,
  );
}

export function getOverview(
  entityId: string,
  regionId: string,
): Promise<CachedResult<EntityOverviewResponse>> {
  const fetchOverview = async (id: string) =>
    (
      await get<EntityOverviewResponse>(`/entities/${encodeURIComponent(id)}/overview`, {
        region_id: regionId,
      })
    ).data;

  const key = `overview:${entityId}:${regionId}`;
  return cached(key, TTL.overview, async () => {
    try {
      return await fetchOverview(entityId);
    } catch (error) {
      // 301: the entity was merged. Keep the new id and read it once.
      if (
        error instanceof GenRankError &&
        error.status === 301 &&
        error.redirectedTo?.id &&
        error.redirectedTo.id !== entityId
      ) {
        return fetchOverview(error.redirectedTo.id);
      }
      throw error;
    }
  }) as Promise<CachedResult<EntityOverviewResponse>>;
}

export function getCategoryQuestions(
  categoryKey: string,
  regionId: string,
): Promise<CachedResult<CategoryQuestionsResponse>> {
  return cached(`category-questions:${categoryKey}:${regionId}`, TTL.categoryQuestions, async () =>
    (
      await get<CategoryQuestionsResponse>(`/categories/${encodeURIComponent(categoryKey)}/questions`, {
        region_id: regionId,
      })
    ).data,
  );
}

export function getQuestionResults(
  questionSlug: string,
  regionId: string,
): Promise<CachedResult<QuestionResultsResponse>> {
  return cached(`question-results:${questionSlug}:${regionId}`, TTL.results, async () =>
    (
      await get<QuestionResultsResponse>(`/questions/${encodeURIComponent(questionSlug)}/results`, {
        region_id: regionId,
      })
    ).data,
  );
}

export function getQuestionHistory(
  questionSlug: string,
  entityId: string,
  regionId: string,
  weeks = 8,
): Promise<CachedResult<QuestionHistoryResponse>> {
  return cached(
    `question-history:${questionSlug}:${entityId}:${regionId}:${weeks}`,
    TTL.history,
    async () =>
      (
        await get<QuestionHistoryResponse>(`/questions/${encodeURIComponent(questionSlug)}/history`, {
          region_id: regionId,
          entity: entityId,
          weeks,
        })
      ).data,
  );
}

export function getCategoryCitations(
  categoryKey: string,
): Promise<CachedResult<CategoryCitationsResponse>> {
  return cached(`category-citations:${categoryKey}`, TTL.citations, async () =>
    (
      await get<CategoryCitationsResponse>(`/categories/${encodeURIComponent(categoryKey)}/citations`, {
        limit: 12,
        urls: 2,
      })
    ).data,
  );
}

export function getRuns(
  scope: "regional" | "national" = "regional",
  weeks = 2,
): Promise<CachedResult<RunsResponse>> {
  return cached(`runs:${scope}:${weeks}`, TTL.runs, async () =>
    (await get<RunsResponse>("/runs", { scope, weeks })).data,
  );
}

export function getMethodology(): Promise<CachedResult<MethodologyResponse>> {
  return cached("methodology:ko", TTL.methodology, async () =>
    (await get<MethodologyResponse>("/methodology")).data,
  );
}
