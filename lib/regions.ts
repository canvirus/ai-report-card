import type { RegionsResponse } from "@/lib/genrank/types";

export interface RegionOption {
  id: string;
  slug: string;
  name: string;
  parentName: string;
  label: string;
  level: string;
  leavesCount: number;
  publishedLeavesCount: number;
  maxWeeksMeasured: number;
}

export function toRegionOptions(data: RegionsResponse): {
  regions: RegionOption[];
  defaultRegionSlug: string | null;
} {
  const byId = new Map(data.regions.map((r) => [r.id, r]));
  const regions: RegionOption[] = data.regions
    .map((region) => {
      const leaves = region.leaves ?? [];
      const parentName = region.parent_id ? (byId.get(region.parent_id)?.name_ko ?? "") : "";
      return {
        id: region.id,
        slug: region.slug,
        name: region.name_ko,
        parentName,
        label: parentName ? `${parentName} ${region.name_ko}` : region.name_ko,
        level: region.level,
        leavesCount: leaves.length,
        publishedLeavesCount: leaves.filter((leaf) => leaf.published).length,
        maxWeeksMeasured: leaves.reduce((max, leaf) => Math.max(max, leaf.weeks_measured ?? 0), 0),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "ko"));

  const defaultRegion = regions.find((r) => r.slug === "seoul-gangnam") ?? regions[0] ?? null;
  return { regions, defaultRegionSlug: defaultRegion?.slug ?? null };
}
