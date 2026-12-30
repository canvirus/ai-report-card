/** Presentation labels layered on top of API names; weights and verdicts always come from the API. */

const MODEL_NAMES_KO: Record<string, string> = {
  "serpapi/naver-ai-overview": "네이버 AI 브리핑",
  "openai/gpt-6-luna": "GPT-6 Luna",
  "anthropic/claude-haiku-5.5": "Claude Haiku 5.5",
  "serpapi/google-ai-overview": "구글 AI 개요",
  "google/gemini-3.5-flash-lite": "Gemini 3.5 Flash-Lite",
  "serpapi/naver-ai-mode": "네이버 AI탭",
};

const PROVIDERS_KO: Record<string, string> = {
  Naver: "네이버",
  OpenAI: "OpenAI",
  Anthropic: "Anthropic",
  Google: "구글",
};

export const SOURCE_TYPE_KO: Record<string, string> = {
  portal: "포털·블로그",
  social: "소셜",
  community: "커뮤니티",
  directory: "디렉토리·예약",
  shopping: "쇼핑",
  media: "미디어",
  reference: "레퍼런스",
  public: "공공기관",
  other: "기타",
};

export function modelDisplayName(modelId: string, apiName: string): string {
  return MODEL_NAMES_KO[modelId] ?? apiName;
}

export function providerLabel(provider: string): string {
  return PROVIDERS_KO[provider] ?? provider;
}

export function sourceTypeLabel(type: string | null | undefined): string {
  if (!type) return "유형 미분류";
  return SOURCE_TYPE_KO[type] ?? type;
}

export function formatScore(score: number): string {
  return score.toFixed(1).replace(/\.0$/, ".0");
}

export function formatMeanRank(rank: number | null | undefined): string {
  if (rank === null || rank === undefined) return "—";
  return Number.isInteger(rank) ? `#${rank}` : `#${rank.toFixed(1)}`;
}

export function cleanResponseText(text: string): string {
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
