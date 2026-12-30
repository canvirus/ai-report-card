import type { QuestionGate } from "@/lib/genrank/types";

export interface ReportCitation {
  url: string;
  domain: string;
  title: string | null;
  type: string | null;
  typeLabel: string;
}

export interface SubjectResponse {
  status: "ok" | "empty" | "failed";
  measuredAt: string;
  measuredAtKst: string;
  text: string;
  route: string;
  citations: ReportCitation[];
  entities: Array<{ id: string; slug: string; name: string; rank: number | null }>;
}

export interface SubjectReport {
  modelId: string;
  apiName: string;
  displayName: string;
  provider: string;
  providerLabel: string;
  weight: number;
  weightPercent: number;
  effectiveFrom: string;
  collection: string;
  webSearch: boolean;
  trials: number;
  mentions: number;
  meanRank: number | null;
  cited: number | null;
  spoken: boolean;
  response: SubjectResponse | null;
}

export interface Competitor {
  entityId: string;
  name: string;
  totalMentions: number;
  modelsSpoken: number;
  trials: number;
  position: number;
  isSelf: boolean;
  modelMentions: Array<{ modelId: string; displayName: string; mentions: number }>;
}

export interface CitationTypeSummary {
  type: string;
  label: string;
  responses: number;
}

export interface CitationDomainSummary {
  domain: string;
  type: string;
  typeLabel: string;
  responses: number;
}

export interface HomeworkItem {
  id: "silent" | "gap" | "week";
  number: 1 | 2 | 3;
  kicker: string;
  title: string;
  body: string[];
  action: string;
  evidence: string;
}

export interface ReportData {
  entity: {
    id: string;
    slug: string;
    name: string;
    regionId: string;
    regionSlug: string;
    regionName: string;
    regionParentName: string;
    categoryKey: string;
    categoryName: string;
  };
  question: {
    slug: string;
    text: string;
    gate: QuestionGate | null;
  };
  edition: {
    weekStart: string;
    label: string;
    dateLabel: string;
    windowFrom: string;
    windowTo: string;
    methodologyVersion: string;
    generatedAt: string;
    nextWeekStart: string;
    nextDateLabel: string;
    countdownLabel: string;
    dDayLabel: string;
    lastRunCompletedLabel: string | null;
    nextMethodology: { version: string; effectiveFrom: string } | null;
  };
  rank: { rank: number; score: number; weekStart: string } | null;
  summary: {
    modelsTotal: number;
    modelsSpoken: number;
    trials: number;
    mentions: number;
    inclusionRate: number | null;
    previousWeekSpoken: number | null;
    deltaSpoken: number | null;
    gainedModels: string[];
    lostModels: string[];
  };
  subjects: SubjectReport[];
  trend: Array<{ weekStart: string; shortLabel: string; spokenCount: number | null }>;
  competition: Competitor[];
  competitionTotalCount: number;
  citationsOverview: {
    weekStart: string | null;
    types: CitationTypeSummary[];
    domains: CitationDomainSummary[];
  };
  homework: HomeworkItem[];
  partial: string[];
  genrankLinks: {
    entity: string;
    regionalCategory: string;
    questionAnchor: string;
  };
}

export interface EditionInfo {
  weekStart: string | null;
  methodologyVersion: string | null;
  nextWeekStart: string | null;
}
