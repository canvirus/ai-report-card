/**
 * 서버 전용 GenRank.com API v2 HTTP 클라이언트.
 * - 브라우저에서 직접 호출하지 않는다 (GenRank API는 CORS 헤더를 주지 않는다).
 * - API 키는 Authorization 헤더에만 쓰고 로그·오류 메시지·응답에 남기지 않는다.
 */

const DEFAULT_BASE = "https://www.genrank.com/api/v2";
const USER_AGENT = "ai-report-card/1.0 (server-side GenRank API client)";

export class GenRankError extends Error {
  status: number;
  code: string;
  retryAfterSeconds: number | null;
  redirectedTo: { id: string; slug?: string } | null;
  staleAt: string | null;
  transient: boolean;

  constructor(input: {
    status: number;
    code: string;
    message: string;
    retryAfterSeconds?: number | null;
    redirectedTo?: { id: string; slug?: string } | null;
    staleAt?: string | null;
    transient?: boolean;
  }) {
    super(input.message);
    this.name = "GenRankError";
    this.status = input.status;
    this.code = input.code;
    this.retryAfterSeconds = input.retryAfterSeconds ?? null;
    this.redirectedTo = input.redirectedTo ?? null;
    this.staleAt = input.staleAt ?? null;
    this.transient =
      input.transient ??
      ([429, 500, 502, 503, 504].includes(input.status) || input.status === 0);
  }
}

export interface GenRankFetchResult<T> {
  data: T;
  status: number;
  staleAt: string | null;
}

export function apiUrl(pathname: string, params?: Record<string, string | number | undefined | null>): string {
  const base = (process.env.GENRANK_API_BASE_URL || DEFAULT_BASE).replace(/\/$/, "");
  const url = new URL(`${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`);
  url.searchParams.set("language", "ko");
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || key === "language") continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
  const date = Date.parse(value);
  if (Number.isFinite(date)) return Math.max(0, Math.ceil((date - Date.now()) / 1000));
  return null;
}

function errorFor(status: number, body: unknown, headers: Headers): GenRankError {
  const b = (body && typeof body === "object" ? body : {}) as {
    error?: unknown;
    code?: unknown;
    redirected_to?: { id?: unknown; slug?: unknown };
  };
  const code = typeof b.code === "string" ? b.code : status === 404 ? "NOT_FOUND" : "GENRANK_ERROR";
  const serverMessage = typeof b.error === "string" ? b.error : "";
  const retryAfterSeconds = parseRetryAfter(headers.get("retry-after"));
  const staleAt = headers.get("x-genrank-stale");

  if (status === 301) {
    const id = typeof b.redirected_to?.id === "string" ? b.redirected_to.id : null;
    const slug = typeof b.redirected_to?.slug === "string" ? b.redirected_to.slug : undefined;
    return new GenRankError({
      status,
      code: "ENTITY_MERGED",
      message: "이 업체는 통합된 엔티티로 이동되었습니다.",
      redirectedTo: id ? { id, slug } : null,
      transient: false,
    });
  }

  const friendly: Record<string, string> = {
    UNAUTHORIZED: "GenRank.com API 인증에 문제가 있습니다.",
    FORBIDDEN: "이 API 키로는 요청할 수 없는 경로입니다.",
    NOT_FOUND: "GenRank.com에서 해당 정보를 찾지 못했습니다.",
    WEEK_NOT_MEASURED: "아직 측정되지 않은 주차입니다.",
    GONE: "GenRank.com 지수에서 삭제된 업체입니다.",
    RATE_LIMITED: "GenRank.com 요청 한도를 잠시 넘었습니다.",
    QUOTA_EXCEEDED: "오늘의 GenRank.com 요청 한도를 모두 사용했습니다.",
    UNAVAILABLE: "GenRank.com이 지금 응답하지 않습니다.",
    VALIDATION_ERROR: "요청 값이 올바르지 않습니다.",
    UNKNOWN_REGION: "알 수 없는 지역입니다.",
  };

  return new GenRankError({
    status,
    code,
    message: friendly[code] ?? (serverMessage || `GenRank.com 요청이 실패했습니다 (${status}).`),
    retryAfterSeconds,
    staleAt,
    transient: [0, 429, 500, 502, 503, 504].includes(status),
  });
}

export async function genrankGet<T>(url: string): Promise<GenRankFetchResult<T>> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) {
    throw new GenRankError({
      status: 500,
      code: "MISSING_API_KEY",
      message: "서버 환경변수 GENRANK_API_KEY가 설정되지 않았습니다.",
      transient: false,
    });
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
        "User-Agent": USER_AGENT,
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    throw new GenRankError({
      status: 0,
      code: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      message: isTimeout
        ? "GenRank.com 응답이 오래 걸리고 있습니다."
        : "GenRank.com에 연결하지 못했습니다.",
      transient: true,
    });
  }

  let body: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    throw errorFor(response.status, body, response.headers);
  }

  if (!body || typeof body !== "object") {
    throw new GenRankError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "GenRank.com 응답 형식이 예상과 달랐습니다.",
      transient: true,
    });
  }

  return {
    data: body as T,
    status: response.status,
    staleAt: response.headers.get("x-genrank-stale"),
  };
}
