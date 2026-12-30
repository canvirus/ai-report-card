import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiError, validationError } from "@/lib/api-response";
import { searchEntities } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().min(2, "상호명은 2글자 이상 입력해 주세요.").max(100),
  region_id: z.string().trim().min(1, "동네를 먼저 선택해 주세요."),
});

export async function GET(request: NextRequest) {
  try {
    const raw = {
      q: request.nextUrl.searchParams.get("q") ?? "",
      region_id: request.nextUrl.searchParams.get("region_id") ?? "",
    };
    const parsed = querySchema.safeParse(raw);
    if (!parsed.success) {
      return validationError(parsed.error.issues[0]?.message ?? "검색어를 확인해 주세요.");
    }

    const { data, source } = await searchEntities(parsed.data.q, parsed.data.region_id);
    return NextResponse.json({
      entities: data.entities.slice(0, 10),
      total: data.entities.length,
      meta: {
        methodologyVersion: data.meta.methodology_version,
        generatedAt: data.meta.generated_at,
      },
      source,
    });
  } catch (error) {
    return apiError(error);
  }
}
