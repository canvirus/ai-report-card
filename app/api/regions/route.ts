import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { getRegions } from "@/lib/genrank/service";
import { toRegionOptions } from "@/lib/regions";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, source } = await getRegions();
    const { regions, defaultRegionSlug } = toRegionOptions(data);
    return NextResponse.json({
      regions,
      defaultRegionSlug,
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
