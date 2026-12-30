import { describe, expect, it } from "vitest";
import { prescribe, type PrescribeInput } from "@/lib/report/prescribe";
import type { SubjectReport } from "@/lib/report/types";

function subject(
  modelId: string,
  displayName: string,
  mentions: number,
  options: { silentEntities?: string[]; silentDomains?: string[] } = {},
): SubjectReport {
  const spoken = mentions > 0;
  return {
    modelId,
    apiName: displayName,
    displayName,
    provider: "Test",
    providerLabel: "테스트",
    weight: 0.16,
    weightPercent: 16,
    effectiveFrom: "2026-12-06T00:00:00Z",
    collection: "api",
    webSearch: true,
    trials: 4,
    mentions,
    meanRank: spoken ? 2 : null,
    cited: null,
    spoken,
    response: {
      status: "ok",
      measuredAt: "2026-12-26T19:00:00Z",
      measuredAtKst: "2026.12.27. 04:00 KST",
      text: "test answer",
      route: "direct",
      citations: (options.silentDomains ?? []).map((domain) => ({
        url: `https://${domain}/page`,
        domain,
        title: "page",
        type: "other",
        typeLabel: "기타",
      })),
      entities: (options.silentEntities ?? []).map((name, i) => ({
        id: `entity-${i}`,
        slug: `slug-${i}`,
        name,
        rank: i + 1,
      })),
    },
  };
}

const base: PrescribeInput = {
  entity: {
    id: "self",
    slug: "self",
    name: "테스트가게",
    regionId: "region",
    regionSlug: "seoul-gangnam",
    regionName: "강남구",
    regionParentName: "서울특별시",
    categoryKey: "services-health-dental",
    categoryName: "치과",
  },
  question: {
    slug: "services-health-dental--seoul-gangnam",
    text: "강남 치과 추천해 줘",
    gate: { published: true, entities: 68, models_agreeing: 5, weeks: 4 },
  },
  edition: {
    weekStart: "2026-12-27",
    label: "2026-52주 에디션",
    dateLabel: "2026년 12월 27일 (일)",
    windowFrom: "2026-12-06",
    windowTo: "2026-12-27",
    methodologyVersion: "7.3",
    generatedAt: "2026-12-30T10:00:00Z",
    nextWeekStart: "2027-01-03",
    nextDateLabel: "2027년 1월 3일 (일) 00:00 KST",
    countdownLabel: "3일 4시간 후",
    dDayLabel: "D-3",
    lastRunCompletedLabel: "2026.12.27. 05:35 KST",
    nextMethodology: { version: "7.5", effectiveFrom: "2027-01-03" },
  },
  summary: {
    modelsTotal: 6,
    modelsSpoken: 3,
    trials: 24,
    mentions: 6,
    inclusionRate: 0.25,
    previousWeekSpoken: 2,
    deltaSpoken: -1,
    gainedModels: [],
    lostModels: ["구글 AI 개요"],
  },
  subjects: [
    subject("a", "네이버 AI 브리핑", 3),
    subject("b", "GPT-6 Luna", 1),
    subject("c", "구글 AI 개요", 2),
    subject("d", "Claude Haiku 5.5", 0, { silentEntities: ["다른가게"], silentDomains: ["dentalroad.kr"] }),
    subject("e", "Gemini 3.5 Flash-Lite", 0, { silentEntities: ["또다른가게"], silentDomains: ["example.com"] }),
    subject("f", "네이버 AI탭", 0, { silentEntities: ["네이버가게"], silentDomains: ["map.naver.com"] }),
  ],
  competition: [
    {
      entityId: "leader",
      name: "앞선가게",
      totalMentions: 7,
      modelsSpoken: 5,
      trials: 24,
      position: 1,
      isSelf: false,
      modelMentions: [
        { modelId: "a", displayName: "네이버 AI 브리핑", mentions: 1 },
        { modelId: "b", displayName: "GPT-6 Luna", mentions: 1 },
        { modelId: "c", displayName: "구글 AI 개요", mentions: 0 },
        { modelId: "d", displayName: "Claude Haiku 5.5", mentions: 1 },
        { modelId: "e", displayName: "Gemini 3.5 Flash-Lite", mentions: 3 },
        { modelId: "f", displayName: "네이버 AI탭", mentions: 1 },
      ],
    },
    {
      entityId: "self",
      name: "테스트가게",
      totalMentions: 6,
      modelsSpoken: 3,
      trials: 24,
      position: 5,
      isSelf: true,
      modelMentions: [
        { modelId: "a", displayName: "네이버 AI 브리핑", mentions: 3 },
        { modelId: "b", displayName: "GPT-6 Luna", mentions: 1 },
        { modelId: "c", displayName: "구글 AI 개요", mentions: 2 },
        { modelId: "d", displayName: "Claude Haiku 5.5", mentions: 0 },
        { modelId: "e", displayName: "Gemini 3.5 Flash-Lite", mentions: 0 },
        { modelId: "f", displayName: "네이버 AI탭", mentions: 0 },
      ],
    },
  ],
  trend: [],
  citationsOverview: {
    weekStart: "2026-12-27",
    types: [
      { type: "other", label: "기타", responses: 27 },
      { type: "portal", label: "포털·블로그", responses: 11 },
    ],
    domains: [{ domain: "blog.naver.com", type: "portal", typeLabel: "포털·블로그", responses: 11 }],
  },
};

describe("prescribe rules", () => {
  it("returns exactly three rule-based homework cards", () => {
    const items = prescribe(base);
    expect(items.map((i) => i.id)).toEqual(["silent", "gap", "week"]);
    expect(items.map((i) => i.number)).toEqual([1, 2, 3]);
  });

  it("names silent subjects and their citation domains", () => {
    const [silent] = prescribe(base);
    expect(silent.title).toContain("Claude Haiku 5.5");
    expect(silent.title).toContain("3과목");
    expect(silent.body.join(" ")).toContain("다른가게");
    expect(silent.action).toContain("dentalroad.kr");
  });

  it("compares against the mention leader and lists the missing subjects", () => {
    const [, gap] = prescribe(base);
    expect(gap.title).toContain("앞선가게");
    expect(gap.title).toContain("우리는 3곳");
    expect(gap.body.join(" ")).toContain("네이버 AI탭");
    expect(gap.body.join(" ")).toContain("우리가 앞서는 과목: 구글 AI 개요");
  });

  it("explains weekly movement, gate and next edition", () => {
    const [, , week] = prescribe(base);
    expect(week.title).toContain("지난주 2곳 → 이번 주 1곳");
    expect(week.body.join(" ")).toContain("이번 주 말하지 않은 과목: 구글 AI 개요");
    expect(week.body.join(" ")).toContain("공개 기준: 정식 순위 공개 중");
    expect(week.body.join(" ")).toContain("방법론 v7.5");
  });

  it("handles a not-yet-published gate", () => {
    const unpublished: PrescribeInput = {
      ...base,
      question: { ...base.question, gate: { published: false, entities: 2, models_agreeing: 1, weeks: 4 } },
      summary: { ...base.summary, previousWeekSpoken: null, deltaSpoken: null, lostModels: [] },
    };
    const items = prescribe(unpublished);
    expect(items[2].body.join(" ")).toContain("공개 기준: 정식 순위 전");
    expect(items[2].action).toContain("의료·법률 8곳");
  });
});
