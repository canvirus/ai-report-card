import type { ReportData } from "@/lib/report/types";

interface CompetitionListProps {
  competition: ReportData["competition"];
  selfName: string;
  totalCount: number;
  modelsTotal: number;
}

export function CompetitionList({
  competition,
  selfName,
  totalCount,
  modelsTotal,
}: CompetitionListProps) {
  const maxMentions = Math.max(1, ...competition.map((c) => c.totalMentions));

  return (
    <div>
      <ol className="space-y-1.5">
        {competition.map((row, index) => {
          const prev = index > 0 ? competition[index - 1] : null;
          const showGap = prev !== null && row.position > prev.position + 1;
          return (
            <li key={row.entityId}>
              {showGap ? (
                <div className="flex items-center justify-center gap-2 py-1 text-xs text-ink-soft" aria-label="순위 밖">
                  <span className="h-px w-6 bg-rule" aria-hidden="true" />
                  ⋯
                  <span className="h-px w-6 bg-rule" aria-hidden="true" />
                </div>
              ) : null}
              <div
                className={`rounded-2xl border px-3.5 py-3 ${
                  row.isSelf
                    ? "border-forest/35 bg-forest/[0.07]"
                    : "border-rule/80 bg-white/55"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        row.isSelf
                          ? "bg-forest text-white"
                          : "bg-paper-deep text-ink-soft"
                      }`}
                      aria-label={`우리 정렬 ${row.position}번째`}
                    >
                      {row.position}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-bold leading-snug text-ink">
                        <span className={row.isSelf ? "text-forest" : ""}>{row.name}</span>
                        {row.isSelf ? (
                          <span className="rounded-full bg-forest px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
                            우리
                          </span>
                        ) : null}
                      </p>
                      {row.isSelf ? (
                        <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
                          {row.modelMentions
                            .filter((m) => m.mentions > 0)
                            .map((m) => `${m.displayName} ${m.mentions}`)
                            .join(" · ") || "4주간 언급 없음"}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[15px] font-extrabold text-ink">{row.totalMentions}회</p>
                    <p className="mt-0.5 text-[11px] font-medium text-ink-soft">
                      AI {row.modelsSpoken}/{modelsTotal}곳
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-paper-deep/90" aria-hidden="true">
                  <div
                    className={`h-full rounded-full ${row.isSelf ? "bg-forest" : "bg-gold/70"}`}
                    style={{ width: `${Math.max(4, (row.totalMentions / maxMentions) * 100)}%` }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[12px] leading-relaxed text-ink-soft">
        같은 질문의 답변에서 지난 4주간 이름이 나온 횟수 합계입니다.{" "}
        <strong className="font-semibold text-ink">우리 정렬이며 GenRank.com 공식 순위가 아닙니다.</strong>{" "}
        동점은 말한 AI 수 → 이름순. 이 질문에 이름이 오른 업체는 {totalCount}곳입니다.
        {selfName ? ` 강조된 줄이 ${selfName}입니다.` : ""}
      </p>
    </div>
  );
}
