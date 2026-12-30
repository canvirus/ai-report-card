import { NextResponse } from "next/server";
import { GenRankError } from "@/lib/genrank/client";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    retryAfterSeconds?: number | null;
  };
}

export function apiError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof GenRankError) {
    let status = error.status;
    if (status === 301) status = 409;
    if (status === 0) status = 503;
    if (status < 400 || status > 599) status = 500;
    const headers: Record<string, string> = {};
    if (error.retryAfterSeconds !== null) {
      headers["Retry-After"] = String(error.retryAfterSeconds);
    }
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          retryAfterSeconds: error.retryAfterSeconds,
        },
      },
      { status, headers },
    );
  }

  console.error("[ai-report-card] unexpected API error", error instanceof Error ? error.message : "unknown");
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "요청을 처리하는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
      },
    },
    { status: 500 },
  );
}

export function validationError(message: string): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    { error: { code: "VALIDATION_ERROR", message } },
    { status: 400 },
  );
}
