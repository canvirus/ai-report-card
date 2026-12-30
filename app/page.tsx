import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { HomeClient } from "@/components/HomeClient";
import { getModels, getRegions, getRuns } from "@/lib/genrank/service";
import { addDays } from "@/lib/report/dates";
import type { EditionInfo } from "@/lib/report/types";
import { toRegionOptions, type RegionOption } from "@/lib/regions";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [regionsResult, modelsResult, runsResult] = await Promise.allSettled([
    getRegions(),
    getModels(),
    getRuns("regional", 2),
  ]);

  let regions: RegionOption[] = [];
  let defaultRegionSlug: string | null = null;
  if (regionsResult.status === "fulfilled") {
    const options = toRegionOptions(regionsResult.value.data);
    regions = options.regions;
    defaultRegionSlug = options.defaultRegionSlug;
  }

  const modelCount =
    modelsResult.status === "fulfilled" && modelsResult.value.data.models.length > 0
      ? modelsResult.value.data.models.length
      : 6;

  let weekStart: string | null = null;
  let methodologyVersion: string | null = null;
  if (modelsResult.status === "fulfilled") {
    methodologyVersion = modelsResult.value.data.meta.methodology_version;
  }
  if (runsResult.status === "fulfilled") {
    const runs = runsResult.value.data.runs
      .filter((run) => run.scope === "regional" && run.status === "completed" && run.language !== "en")
      .sort((a, b) => b.week_start.localeCompare(a.week_start));
    weekStart = runs[0]?.week_start ?? null;
    methodologyVersion = methodologyVersion ?? runsResult.value.data.meta.methodology_version;
  }

  const editionInfo: EditionInfo = {
    weekStart,
    methodologyVersion,
    nextWeekStart: weekStart ? addDays(weekStart, 7) : null,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <HomeClient
          initialRegions={regions}
          initialDefaultRegionSlug={defaultRegionSlug}
          modelCount={modelCount}
          editionInfo={editionInfo}
        />
      </main>
      <SiteFooter edition={editionInfo} />
    </div>
  );
}
