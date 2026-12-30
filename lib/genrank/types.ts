/**
 * GenRank.com API v2 응답 타입 (GET 전용).
 * 기준 문서: https://www.genrank.com/api/v2/docs.md (API 2.11.1, 2026-12-30 확인)
 * 실제 응답에서 null/빈 배열로 내려오는 필드는 nullable로 둔다.
 */

export interface ApiMeta {
  api_version: string;
  language: "ko" | "en";
  scope: "national" | "regional";
  region_id: string | null;
  methodology_version: string;
  week_start: string | null;
  measured_at: string | null;
  generated_at: string;
}

export interface RegionLeaf {
  key: string;
  published: boolean;
  weeks_measured: number;
}

export interface Region {
  id: string;
  slug: string;
  level: "sido" | "sigungu" | "district";
  parent_id: string | null;
  name_ko: string;
  name_en: string;
  aliases: string[] | null;
  leaves: RegionLeaf[] | null;
}

export interface RegionsResponse {
  meta: ApiMeta;
  regions: Region[];
}

export interface ModelInfo {
  model_id: string;
  name: string;
  provider: string;
  weight: number;
  effective_from: string;
  web_search: boolean;
  collection: "api" | "serp";
}

export interface RetiredModel {
  model_id: string;
  name: string;
  provider: string;
  retired_at: string;
}

export interface ModelsResponse {
  meta: ApiMeta;
  models: ModelInfo[];
  retired: RetiredModel[];
}

export interface CategoryRef {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  geo_mode: string | null;
}

export interface EntitySearchItem {
  id: string;
  slug: string;
  name: string;
  type: string;
  aliases: string[] | null;
  website: string | null;
  region_id: string | null;
  parent_entity_id: string | null;
  categories: CategoryRef[];
  score_summary: {
    inclusion_rate_4w: number | null;
    trials_4w: number;
    mentions_4w: number;
    questions: number;
  };
  match: {
    kind: "exact" | "name" | "alias" | "sound" | "semantic" | "website" | "domain";
    score: number;
  };
}

export interface EntitySearchResponse {
  meta: ApiMeta;
  entities: EntitySearchItem[];
}

export interface QuestionGate {
  published: boolean;
  entities: number;
  models_agreeing: number;
  weeks: number;
}

export interface CategoryQuestion {
  id: string;
  slug: string;
  text: string;
  intent: "best" | "compare" | "choose" | "transactional" | string;
  topic: string | null;
  region_id: string | null;
  status: "active" | "retired";
  retired_at?: string | null;
  replaced_by?: string | null;
  first_measured_week?: string | null;
  weeks_measured?: number;
  gate?: QuestionGate | null;
}

export interface CategoryQuestionsResponse {
  meta: ApiMeta;
  category: CategoryRef & { priority?: string | null; t?: string | null };
  questions: CategoryQuestion[];
  total: number;
}

export interface QuestionModelNumber {
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number | null;
}

export interface OverviewQuestion {
  slug: string;
  text: string;
  status: "active" | "retired";
  from_week: string | null;
  to_week: string | null;
  inclusion_rate_4w: number | null;
  mean_rank: number | null;
  models: QuestionModelNumber[];
}

export interface EntityRegionRank {
  region_id: string;
  region_slug: string;
  category_key: string;
  question_id: string;
  rank: number;
  score: number;
  week_start: string;
}

export interface EntityOverviewResponse {
  meta: ApiMeta;
  entity: {
    id: string;
    slug: string;
    name: string;
    type: string;
    aliases: string[] | null;
    website: string | null;
    region_id: string | null;
    parent_entity_id: string | null;
    categories: CategoryRef[];
    description: string | null;
    region: {
      id: string;
      slug: string;
      level: "sido" | "sigungu" | "district";
      parent_id: string | null;
      name_ko: string;
      name_en: string;
    } | null;
    parent: { id: string; slug: string; name: string } | null;
    score_summary: {
      inclusion_rate_4w: number | null;
      trials_4w: number;
      mentions_4w: number;
      questions: number;
    } | null;
  };
  categories: Array<
    CategoryRef & {
      rank: number | null;
      total: number | null;
      score: number | null;
      mentions_4w: number | null;
      questions: number | null;
    }
  >;
  questions: OverviewQuestion[] | null;
  co_mentions: Array<{
    id: string;
    slug: string;
    name: string;
    answers: number;
    questions: number;
    surfaces: number;
  }> | null;
  sources: Array<{
    domain: string;
    type: string | null;
    answers: number;
    questions: number;
    surfaces: number;
  }> | null;
  regions: EntityRegionRank[] | null;
  trend: Array<{
    category: CategoryRef;
    points: Array<{
      week_start: string;
      methodology_version: string;
      rank: number | null;
      total: number | null;
    }>;
  }> | null;
  runs: RunRecord[] | null;
  partial: string[] | null;
}

export interface ResponseEntity {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  role?: string;
}

export interface Citation {
  url: string;
  domain: string;
  title: string | null;
  type: string | null;
}

export interface QuestionResponse {
  model_id: string;
  measured_at: string;
  week_start: string;
  route: string;
  response_text: string;
  entities: ResponseEntity[];
  citations: Citation[];
  status: "ok" | "empty" | "failed";
}

export interface Cell4w {
  entity_id: string;
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number | null;
}

export interface QuestionResultsResponse {
  meta: ApiMeta;
  question: {
    id: string;
    slug: string;
    text: string;
    status: "active" | "retired";
    replaced_by: string | null;
    region_id: string | null;
    intent: string | null;
    topic: string | null;
    categories: string[];
  };
  week_start: string;
  methodology_version: string;
  models: ModelInfo[];
  responses: QuestionResponse[];
  cells_4w: {
    from_week: string;
    to_week: string;
    cells: Cell4w[];
  };
  entities: Array<{ id: string; slug: string; name: string }>;
}

export interface HistoryPoint {
  week_start: string;
  entity_id: string;
  model_id: string | null;
  mentioned: boolean;
  rank: number | null;
}

export interface QuestionHistoryResponse {
  meta: ApiMeta;
  question: { slug: string; status: "active" | "retired" };
  entities: Array<{ id: string; slug: string; name: string }>;
  points: HistoryPoint[];
}

export interface RunRecord {
  id: string;
  week_start: string;
  scope: "national" | "regional";
  language: "ko" | "en" | null;
  trigger_type: string;
  status: "running" | "completed" | "failed";
  questions_total: number;
  questions_completed: number;
  started_at: string | null;
  completed_at: string | null;
  routes: { batch: number; direct: number; openrouter: number } | null;
}

export interface RunsResponse {
  meta: ApiMeta;
  runs: RunRecord[];
}

export interface CitationTypeRow {
  type: string;
  by_model: Array<{
    model_id: string;
    responses: number;
    questions: number;
    answers: number;
  }>;
}

export interface CitationDomainRow {
  domain: string;
  type: string;
  responses: number;
  questions: number;
  models: number;
  urls?: Array<{ url: string; title: string | null; responses: number }>;
}

export interface CategoryCitationsResponse {
  meta: ApiMeta;
  category: CategoryRef;
  week_start: string | null;
  weeks: string[];
  answers: Array<{
    model_id: string;
    asked: number;
    answers: number;
    cited_answers: number;
  }>;
  types: CitationTypeRow[];
  domains: CitationDomainRow[];
}

export interface MethodologyResponse {
  meta: ApiMeta;
  current: { version: string; effective_from: string };
  next: { version: string; effective_from: string; announced?: string } | null;
  changelog: Array<{ version: string; date: string; summary: string }>;
  question_rank_formula?: string | null;
  publish_gate?: string | null;
  url: string;
}
