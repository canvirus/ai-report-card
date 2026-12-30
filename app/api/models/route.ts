import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { getModels } from "@/lib/genrank/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, source } = await getModels();
    return NextResponse.json({
      models: data.models,
      retired: data.retired,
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
