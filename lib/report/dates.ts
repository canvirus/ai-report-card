const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function dateOnlyFromUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function addDays(value: string, days: number): string {
  return dateOnlyFromUtc(new Date(parseDateOnly(value).getTime() + days * DAY_MS));
}

export function kstDateString(now = new Date()): string {
  return dateOnlyFromUtc(new Date(now.getTime() + KST_OFFSET_MS));
}

/** ISO week number of the Sunday that starts a GenRank week. */
export function editionLabel(weekStart: string): string {
  const d = parseDateOnly(weekStart);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${d.getUTCFullYear()}-${String(week).padStart(2, "0")}주`;
}

export function formatKoreanDate(value: string): string {
  const d = parseDateOnly(value);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${
    WEEKDAYS[d.getUTCDay()]
  })`;
}

export function formatShortDate(value: string): string {
  const d = parseDateOnly(value);
  return `${d.getUTCMonth() + 1}.${d.getUTCDate()}`;
}

export function formatKstTimestamp(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const kst = new Date(d.getTime() + KST_OFFSET_MS);
  const yyyy = kst.getUTCFullYear();
  const mm = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(kst.getUTCDate()).padStart(2, "0");
  const hh = String(kst.getUTCHours()).padStart(2, "0");
  const mi = String(kst.getUTCMinutes()).padStart(2, "0");
  return `${yyyy}.${mm}.${dd}. ${hh}:${mi} KST`;
}

export interface NextEdition {
  nextWeekStart: string;
  nextDateLabel: string;
  countdownLabel: string;
  dDayLabel: string;
}

export function nextEditionFromWeek(weekStart: string, now = new Date()): NextEdition {
  const nextWeekStart = addDays(weekStart, 7);
  const target = Date.parse(`${nextWeekStart}T00:00:00+09:00`);
  const diffMs = Math.max(0, target - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  let countdownLabel: string;
  if (diffMs <= 0) countdownLabel = "새 에디션 집계 중";
  else if (days > 0) countdownLabel = `${days}일 ${hours}시간 후`;
  else if (hours > 0) countdownLabel = `${hours}시간 ${minutes}분 후`;
  else countdownLabel = `${Math.max(1, minutes)}분 후`;

  return {
    nextWeekStart,
    nextDateLabel: `${formatKoreanDate(nextWeekStart)} 00:00 KST`,
    countdownLabel,
    dDayLabel: days === 0 ? "D-DAY" : `D-${days}`,
  };
}

/** Last N Sundays ending at `endWeek`, oldest first. */
export function buildWeekSeries(endWeek: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(endWeek, -(count - 1 - i) * 7));
}
