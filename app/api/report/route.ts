import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiError, validationError } from "@/lib/api-response";
import { getReport } from "@/lib/report/build";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  entity: z.string().trim().min(1, "업체 ID가 필요합니다."),
  region_id: z.string().trim().min(1, "동네 ID가 필요합니다."),
  category: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9-]*$/i, "업종 키 형식이 올바르지 않습니다.")
    .optional()
    .transform((value) => value || undefined),
});

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const parsed = querySchema.safeParse({
      entity: params.get("entity") ?? params.get("entity_id") ?? "",
      region_id: params.get("region_id") ?? "",
      category: params.get("category") ?? undefined,
    });
    if (!parsed.success) {
      return validationError(parsed.error.issues[0]?.message ?? "요청 값을 확인해 주세요.");
    }

    const report = await getReport({
      entityId: parsed.data.entity,
      regionId: parsed.data.region_id,
      categoryKey: parsed.data.category,
    });
    return NextResponse.json(report);
  } catch (error) {
    return apiError(error);
  }
}
