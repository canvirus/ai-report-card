import { describe, expect, it } from "vitest";
import {
  addDays,
  buildWeekSeries,
  editionLabel,
  formatKstTimestamp,
  nextEditionFromWeek,
} from "@/lib/report/dates";

describe("report date helpers", () => {
  it("labels a Sunday week start as its ISO week edition", () => {
    expect(editionLabel("2026-12-27")).toBe("2026-52주");
    // 2027-01-03 is the Sunday that closes ISO week 53 of 2026.
    expect(editionLabel("2027-01-03")).toBe("2026-53주");
  });

  it("rolls the week across the year boundary", () => {
    expect(addDays("2026-12-27", 7)).toBe("2027-01-03");
  });

  it("computes the next edition countdown in KST", () => {
    const now = new Date("2026-12-30T10:40:00.000Z"); // 2026-12-30 19:40 KST
    const next = nextEditionFromWeek("2026-12-27", now);
    expect(next.nextWeekStart).toBe("2027-01-03");
    expect(next.dDayLabel).toBe("D-3");
    expect(next.countdownLabel).toBe("3일 4시간 후");
    expect(next.nextDateLabel).toBe("2027년 1월 3일 (일) 00:00 KST");
  });

  it("builds eight consecutive Sunday buckets ending at the edition week", () => {
    const weeks = buildWeekSeries("2026-12-27", 8);
    expect(weeks).toHaveLength(8);
    expect(weeks[0]).toBe("2026-11-08");
    expect(weeks[7]).toBe("2026-12-27");
    expect(new Set(weeks).size).toBe(8);
  });

  it("formats UTC timestamps as KST", () => {
    expect(formatKstTimestamp("2026-12-26T19:19:25.985+00:00")).toBe("2026.12.27. 04:19 KST");
    expect(formatKstTimestamp(null)).toBe("");
  });
});
