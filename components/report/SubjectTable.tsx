"use client";

import { useState, type ReactNode } from "react";
import { formatMeanRank } from "@/lib/report/labels";
import type { ReportData, SubjectReport } from "@/lib/report/types";

interface SubjectTableProps {
  subjects: SubjectReport[];
  entityName: string;
  links: ReportData["genrankLinks"];
  citationsOverview: ReportData["citationsOverview"];
}

function highlightName(text: string, term: string): ReactNode[] {
  const needle = term.trim();
  if (!needle) return [text];
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, index) =>
    part.toLocaleLowerCase("ko") === needle.toLocaleLowerCase("ko") ? (
      <mark
        key={`${part}-${index}`}
        className="rounded-[3px] bg-gold/30 px-0.5 font-bold text-ink"
      >
        {part}
      </mark>
    ) : (
      <span key={`${part}-${index}`}>{part}</span>
    ),
  );
}

function VerdictPill({ spoken }: { spoken: boolean }) {
  return (
    <span
      className={`inline-flex min-w-[48px] items-center justify-center rounded-full border px-2.5 py-1 text-xs font-extrabold ${
        spoken
          ? "border-forest/30 bg-forest/[0.08] text-forest"
          : "border-stamp/40 bg-stamp/[0.07] text-stamp"
      }`}
    >
      {spoken ? "말함" : "침묵"}
    </span>
  );
}

function EvidencePanel({
  subject,
  entityName,
  links,
  citationsOverview,
}: {
  subject: SubjectReport;
  entityName: string;
  links: ReportData["genrankLinks"];
  citationsOverview: ReportData["citationsOverview"];
}) {
  const [expanded, setExpanded] = useState(false);
  const [showAllCitations, setShowAllCitations] = useState(false);
  const [showAllEntities, setShowAllEntities] = useState(false);

  const response = subject.response;
  const citations = response?.citations ?? [];
  const entities = response?.entities ?? [];
  const visibleCitations = showAllCitations ? citations : citations.slice(0, 5);
  const visibleEntities = showAllEntities ? entities : entities.slice(0, 8);
  const text = response?.text ?? "";
  const isLong = text.length > 480;

  return (
    <div
      id={`answer-${subject.modelId.replace(/[^a-z0-9]/gi, "-")}`}
      className="border-t border-rule bg-paper/65 px-4 pb-5 pt-4 sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-gold">
          실제 답변 원문 · {subject.displayName}
        </p>
        {response?.measuredAtKst ? (
          <p className="text-[11px] text-ink-soft">{response.measuredAtKst} 측정</p>
        ) : null}
      </div>

      {!response ? (
        <p className="mt-3 rounded-xl border border-dashed border-rule bg-white/60 p-4 text-sm leading-relaxed text-ink-soft">
          이 과목의 답변 원문은 이번 응답에 포함되지 않았어요. 과목별 언급 수와 평균 순위는
          GenRank.com의 4주 집계에서 가져왔습니다.
        </p>
      ) : (
        <>
          {text ? (
            <div className="mt-3">
              <div className="relative">
                <blockquote
                  className={`prose-response rounded-r-xl border-l-[3px] border-forest/55 bg-white/65 px-4 py-3 ${
                    expanded || !isLong ? "" : "max-h-[300px] overflow-hidden"
                  }`}
                >
                  {highlightName(text, entityName)}
                </blockquote>
                {isLong && !expanded ? (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 rounded-br-xl bg-gradient-to-t from-[#fbf7ee] via-[#fbf7ee]/85 to-transparent" />
                ) : null}
              </div>
              {isLong ? (
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-forest/25 bg-forest/[0.06] px-4 text-sm font-bold text-forest transition hover:border-forest/45 hover:bg-forest/[0.1] sm:w-auto"
                  aria-expanded={expanded}
                >
                  {expanded ? "답변 원문 접기 ↑" : `답변 원문 전체 펼치기 (${text.length.toLocaleString("ko")}자) ↓`}
                </button>
              ) : null}
              <p className="mt-1 text-[11px] leading-relaxed text-ink-soft/80">
                GenRank.com이 저장한 답변 원문을 그대로 표시합니다. 원문에 포함된 마크다운 기호(**, ### 등)도
                그대로 보입니다.
              </p>
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed border-rule bg-white/60 p-4 text-sm text-ink-soft">
              이번 측정에서 AI 답변 원문이 비어 있었어요 (상태: {response.status}).
            </p>
          )}

          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[15px] font-extrabold text-ink">
                이 답변이 인용한 곳{" "}
                <span className="ml-0.5 text-forest">{citations.length}</span>
              </h4>
              {citations.length > 0 ? (
                <span className="text-[11px] text-ink-soft">도메인 · 출처 유형 · 링크</span>
              ) : null}
            </div>

            {citations.length > 0 ? (
              <>
                <ul className="mt-2.5 space-y-2">
                  {visibleCitations.map((citation, index) => (
                    <li key={`${citation.url}-${index}`}>
                      <a
                        href={citation.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="block rounded-xl border border-rule bg-white/70 px-3.5 py-2.5 transition hover:border-forest/40 hover:bg-white"
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-ink">{citation.domain}</span>
                          <span className="rounded-full bg-paper-deep/70 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                            {citation.typeLabel}
                          </span>
                          <span className="ml-auto text-[11px] font-semibold text-forest" aria-hidden="true">
                            열기 ↗
                          </span>
                        </span>
                        {citation.title ? (
                          <span className="mt-1 line-clamp-2 block text-[13px] leading-relaxed text-ink-soft">
                            {citation.title}
                          </span>
                        ) : null}
                        <span className="mt-1 block break-all text-[11px] leading-relaxed text-ink-soft/70">
                          {citation.url}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                {citations.length > 5 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllCitations((v) => !v)}
                    className="mt-2 inline-flex min-h-[44px] items-center text-sm font-bold text-forest underline decoration-forest/30 underline-offset-4"
                    aria-expanded={showAllCitations}
                  >
                    {showAllCitations ? "인용 출처 접기 ↑" : `인용 출처 ${citations.length}곳 모두 보기 ↓`}
                  </button>
                ) : null}
              </>
            ) : (
              <div className="mt-2.5 rounded-xl border border-dashed border-rule bg-white/60 p-3.5">
                <p className="text-sm text-ink-soft">이 답변에는 인용 링크가 없었어요.</p>
                {citationsOverview.types.length > 0 ? (
                  <div className="mt-3 border-t border-rule pt-3">
                    <p className="text-xs font-bold text-ink">
                      대신, 이 업종 전체가 많이 인용한 출처 유형
                      {citationsOverview.weekStart ? ` (${citationsOverview.weekStart}주)` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {citationsOverview.types.slice(0, 4).map((type) => (
                        <span
                          key={type.type}
                          className="rounded-full border border-rule bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink"
                        >
                          {type.label} <span className="text-ink-soft">{type.responses}회</span>
                        </span>
                      ))}
                    </div>
                    {citationsOverview.domains.length > 0 ? (
                      <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
                        많이 인용된 도메인:{" "}
                        {citationsOverview.domains
                          .slice(0, 4)
                          .map((d) => d.domain)
                          .join(", ")}
                      </p>
                    ) : null}
                    <p className="mt-1.5 text-[11px] text-ink-soft/80">
                      같은 주 전국 업종 인용 통계 · 참고용
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 text-[12px] text-ink-soft">
                    업종 전체 인용 경향도 이번에는 불러오지 못했어요.
                  </p>
                )}
              </div>
            )}
          </div>

          {entities.length > 0 ? (
            <div className="mt-5">
              <h4 className="text-[15px] font-extrabold text-ink">
                {subject.spoken ? "이 답변에서 함께 언급된 업체" : "이 AI가 대신 말한 업체"}{" "}
                <span className="ml-0.5 text-ink-soft">{entities.length}</span>
              </h4>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {visibleEntities.map((entity, index) => {
                  const isUs = entity.name === entityName;
                  return (
                    <span
                      key={`${entity.id}-${index}`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold ${
                        isUs
                          ? "border-forest/40 bg-forest/[0.1] text-forest"
                          : "border-rule bg-white/70 text-ink"
                      }`}
                    >
                      {entity.rank ? <span className="text-[10px] text-ink-soft">#{entity.rank}</span> : null}
                      {entity.name}
                    </span>
                  );
                })}
              </div>
              {entities.length > 8 ? (
                <button
                  type="button"
                  onClick={() => setShowAllEntities((v) => !v)}
                  className="mt-2 inline-flex min-h-[44px] items-center text-sm font-bold text-forest underline decoration-forest/30 underline-offset-4"
                  aria-expanded={showAllEntities}
                >
                  {showAllEntities ? "업체 접기 ↑" : `업체 ${entities.length}곳 모두 보기 ↓`}
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-rule pt-3">
        <a
          href={links.regionalCategory}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center text-sm font-bold text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest"
        >
          GenRank.com에서 이 질문의 지역 지표 보기 ↗
        </a>
        <span className="text-[11px] font-semibold text-ink-soft">출처: GenRank.com</span>
      </div>
    </div>
  );
}

export function SubjectTable({
  subjects,
  entityName,
  links,
  citationsOverview,
}: SubjectTableProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="overflow-hidden rounded-2xl border border-rule bg-white/45">
      {subjects.map((subject) => {
        const open = openId === subject.modelId;
        const panelId = `answer-${subject.modelId.replace(/[^a-z0-9]/gi, "-")}`;
        const ratio = subject.trials > 0 ? subject.mentions / subject.trials : 0;
        return (
          <div key={subject.modelId} className={open ? "bg-forest/[0.025]" : ""}>
            <button
              type="button"
              onClick={() => setOpenId(open ? null : subject.modelId)}
              aria-expanded={open}
              aria-controls={panelId}
              className={`flex min-h-[84px] w-full items-center gap-3 px-3.5 py-3.5 text-left transition sm:px-4 ${
                open ? "bg-forest/[0.05]" : "hover:bg-white/70"
              }`}
            >
              <span
                className={`h-10 w-1 shrink-0 rounded-full ${
                  subject.spoken ? "bg-forest/65" : "bg-stamp/55"
                }`}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[16px] font-extrabold tracking-[-0.02em] text-ink">
                    {subject.displayName}
                  </span>
                  <span className="text-[11px] font-medium text-ink-soft">{subject.providerLabel}</span>
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-soft sm:text-[13px]">
                  <span>
                    배점 <strong className="font-bold text-ink">{subject.weightPercent}</strong>
                  </span>
                  <span>
                    지난 4주{" "}
                    <strong className={`font-bold ${subject.spoken ? "text-forest" : "text-stamp"}`}>
                      {subject.mentions}/{subject.trials}
                    </strong>
                  </span>
                  <span>
                    평균 순위{" "}
                    <strong className="font-bold text-ink">{formatMeanRank(subject.meanRank)}</strong>
                  </span>
                </span>
                <span className="mt-2 block h-1.5 w-full max-w-[190px] overflow-hidden rounded-full bg-paper-deep/90" aria-hidden="true">
                  <span
                    className={`block h-full rounded-full ${subject.spoken ? "bg-forest" : "bg-stamp/55"}`}
                    style={{ width: `${Math.round(ratio * 100)}%` }}
                  />
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1.5">
                <VerdictPill spoken={subject.spoken} />
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-forest">
                  {open ? "답변 접기" : "답변 보기"}
                  <svg
                    viewBox="0 0 20 20"
                    className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M5 7.5l5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
            </button>
            {open ? (
              <EvidencePanel
                subject={subject}
                entityName={entityName}
                links={links}
                citationsOverview={citationsOverview}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
