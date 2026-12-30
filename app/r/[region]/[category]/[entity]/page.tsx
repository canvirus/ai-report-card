import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportErrorState } from "@/components/report/ReportErrorState";
import { ReportView } from "@/components/report/ReportView";
import { GenRankError } from "@/lib/genrank/client";
import { getRegions } from "@/lib/genrank/service";
import { getReport } from "@/lib/report/build";

export const dynamic = "force-dynamic";

interface ReportPageProps {
  params: Promise<{ region: string; category: string; entity: string }>;
}

async function resolveRegionId(regionSlug: string): Promise<string | null> {
  const { data } = await getRegions();
  const region = data.regions.find((r) => r.slug === regionSlug);
  return region?.id ?? null;
}

export async function generateMetadata({ params }: ReportPageProps): Promise<Metadata> {
  const { region, category, entity } = await params;
  try {
    const regionId = await resolveRegionId(region);
    if (!regionId) return { title: "AI 추천 성적표" };
    const report = await getReport({ entityId: entity, regionId, categoryKey: category });
    const title = `${report.entity.name} — ${report.entity.regionName} ${report.entity.categoryName} AI 추천 성적표`;
    const description = `AI ${report.summary.modelsTotal}곳 중 ${report.summary.modelsSpoken}곳이 지난 4주 동안 ${report.entity.name}을(를) 언급했습니다. ${report.edition.label} · 출처: GenRank.com`;
    return {
      title,
      description,
      openGraph: { title, description },
      twitter: { card: "summary_large_image", title, description },
    };
  } catch {
    return { title: "AI 추천 성적표" };
  }
}

function editionFallback() {
  return {
    weekStart: null,
    methodologyVersion: null,
    nextWeekStart: null,
  };
}

export default async function ReportPage({ params }: ReportPageProps) {
  const { region: regionSlug, category: categoryKey, entity: entityId } = await params;

  try {
    const regionId = await resolveRegionId(regionSlug);
    if (!regionId) notFound();

    const report = await getReport({
      entityId,
      regionId,
      categoryKey,
    });

    return <ReportView report={report} />;
  } catch (error) {
    if (!(error instanceof GenRankError)) throw error;

    if (error.code === "GONE" || error.status === 410) {
      return (
        <ReportErrorState
          code="ENTITY_REMOVED"
          title="이 업체는 지수에서 삭제됐어요"
          message="GenRank.com이 이 업체의 지수 항목을 삭제했다고 알려 왔습니다. 다른 상호명으로 다시 검색해 주세요."
          edition={editionFallback()}
        />
      );
    }

    if (error.code === "NO_CATEGORY" || error.status === 404) {
      return (
        <ReportErrorState
          code={error.code}
          title="이 업체의 성적표를 찾지 못했어요"
          message="선택한 동네와 업종에 맞는 측정 질문이 아직 없거나, 주소가 바뀌었을 수 있습니다. 첫 화면에서 상호명을 다시 검색해 주세요."
          edition={editionFallback()}
        />
      );
    }

    if (error.code === "ENTITY_MERGED" || error.status === 301) {
      return (
        <ReportErrorState
          code="ENTITY_MERGED"
          title="업체 정보가 하나로 합쳐졌어요"
          message="GenRank.com이 이 업체를 다른 항목과 통합했습니다. 첫 화면에서 상호명을 다시 검색하면 최신 성적표를 볼 수 있습니다."
          edition={editionFallback()}
        />
      );
    }

    if ([429, 500, 503].includes(error.status) || error.status === 0) {
      return (
        <ReportErrorState
          code={error.code}
          title="지금 GenRank.com 응답이 원활하지 않아요"
          message={`${error.message} 저장해 둔 성적표가 아직 없어서 이번에는 열지 못했습니다. 잠시 후 다시 시도해 주세요.`}
          retryAfterSeconds={error.retryAfterSeconds}
          edition={editionFallback()}
        />
      );
    }

    if ([401, 403].includes(error.status) || error.code === "MISSING_API_KEY") {
      return (
        <ReportErrorState
          code="DATA_CONNECTION"
          title="GenRank.com 데이터 연결에 문제가 있어요"
          message="서비스 설정을 확인하는 중입니다. 잠시 후 다시 시도해 주세요."
          edition={editionFallback()}
        />
      );
    }

    throw error;
  }
}
