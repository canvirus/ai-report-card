import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CompetitionList } from "@/components/report/CompetitionList";
import { HomeworkSection } from "@/components/report/HomeworkSection";
import { SubjectTable } from "@/components/report/SubjectTable";
import { TrendChart } from "@/components/report/TrendChart";
import { formatKstTimestamp } from "@/lib/report/dates";
import { formatScore } from "@/lib/report/labels";
import type { EditionInfo, ReportData } from "@/lib/report/types";

interface ReportViewProps {
  report: ReportData;
}

function SectionHeading({
  step,
  title,
  description,
  id,
}: {
  step: string;
  title: string;
  description: string;
  id?: string;
}) {
  return (
    <div className="mb-4" id={id}>
      <p className="text-[11px] font-extrabold tracking-[0.14em] text-gold">{step}</p>
      <h2 className="mt-1.5 font-serif text-[24px] font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[28px]">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-[1.7] text-ink-soft">{description}</p>
    </div>
  );
}

export function ReportView({ report }: ReportViewProps) {
  const r = report;
  const silent = r.subjects.filter((s) => !s.spoken);
  const gate = r.question.gate;
  const gateUnpublished = Boolean(gate && !gate.published);
  const regionFull = [r.entity.regionParentName, r.entity.regionName].filter(Boolean).join(" ");
  const latestWeekly = r.trend[r.trend.length - 1]?.spokenCount ?? null;
  const previousWeekly = r.summary.previousWeekSpoken;
  const delta = r.summary.deltaSpoken;

  const editionInfo: EditionInfo = {
    weekStart: r.edition.weekStart,
    methodologyVersion: r.edition.methodologyVersion,
    nextWeekStart: r.edition.nextWeekStart,
  };

  const deltaSymbol =
    delta === null ? "—" : delta > 0 ? `▲ ${delta}곳` : delta < 0 ? `▼ ${Math.abs(delta)}곳` : "± 0곳";
  const deltaTone =
    delta === null || delta === 0 ? "text-ink" : delta > 0 ? "text-forest" : "text-stamp";
  const deltaNote =
    previousWeekly === null || latestWeekly === null
      ? "비교할 지난주 기록 없음"
      : `주간 ${previousWeekly}곳 → ${latestWeekly}곳`;

  const comment =
    silent.length > 0
      ? `6과목 중 ${r.summary.modelsSpoken}과목이 말했고, ${silent.length}과목은 침묵했습니다. 이번 주에는 ${silent[0].displayName}의 실제 답변부터 열어 보세요.`
      : `6과목 모두가 지난 4주 동안 우리를 말했습니다. 가장 적게 언급된 과목의 답변 원문으로 다음 주를 준비하세요.`;

  const partialMessages = r.partial
    .map((item) => {
      if (item.startsWith("history:")) return "주별 추이를 이번에 읽지 못했어요.";
      if (item.startsWith("citations:")) return "업종 전체 인용 경향을 이번에 읽지 못했어요.";
      if (item.startsWith("gate:")) return "공개 기준 정보를 이번에 읽지 못했어요.";
      return "일부 세부 자료를 이번에 읽지 못했어요.";
    })
    .filter((v, i, arr) => arr.indexOf(v) === i);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader compact />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pb-4 pt-2 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/" className="btn-secondary">
            <span aria-hidden="true">←</span> 다시 찾기
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex min-h-[36px] items-center rounded-full border border-forest/25 bg-forest/[0.07] px-3 py-1.5 text-xs font-extrabold text-forest">
              새 에디션 {r.edition.dDayLabel}
            </span>
            <span className="text-[11px] font-medium text-ink-soft sm:text-xs">
              {r.edition.countdownLabel}
            </span>
          </div>
        </div>

        <header className="mt-6 px-1">
          <p className="eyebrow">
            AI 추천 성적표 · {r.edition.label}
          </p>
          <h1 className="mt-4 font-serif text-[34px] font-extrabold leading-[1.15] tracking-[-0.045em] text-ink sm:text-[44px]">
            {r.entity.name}
          </h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-ink-soft">
            <span>{regionFull}</span>
            <span aria-hidden="true">·</span>
            <span>{r.entity.categoryName}</span>
          </p>
          <p className="mt-1.5 text-[14px] text-ink-soft">
            실제 질문 <span className="font-semibold text-ink">&ldquo;{r.question.text}&rdquo;</span>
          </p>
        </header>

        <article className="report-paper mt-5 rounded-sheet p-5 sm:mt-6 sm:p-8">
          <div className="relative flex items-start justify-between gap-4 border-b border-ink/15 pb-4">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-gold">
                AI Report Card
              </p>
              <p className="mt-1.5 font-serif text-[21px] font-bold tracking-[-0.03em] text-ink sm:text-[24px]">
                {r.entity.regionName} {r.entity.categoryName}{" "}
                {r.rank
                  ? `${r.rank.rank}위`
                  : gateUnpublished
                    ? "정식 순위 전"
                    : "지역 순위 집계 전"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                측정 주 {r.edition.weekStart} ({r.edition.dateLabel}) · 4주 집계 {r.edition.windowFrom} ~{" "}
                {r.edition.windowTo}
              </p>
            </div>
            <span className="stamp shrink-0" aria-hidden="true">
              {r.rank ? (
                <>
                  {r.rank.rank}위
                  <br />
                  진단
                </>
              ) : (
                <>
                  AI
                  <br />
                  진단
                </>
              )}
            </span>
          </div>

          <section className="mt-6" aria-labelledby="headline-title">
            <h2
              id="headline-title"
              className="font-serif text-[28px] font-extrabold leading-[1.36] tracking-[-0.04em] text-ink sm:text-[36px]"
            >
              AI {r.summary.modelsTotal}곳 중{" "}
              <span className="text-forest">{r.summary.modelsSpoken}곳</span>이
              <br className="hidden sm:block" /> 지난 4주 동안 우리를 말했습니다
            </h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
              전체 답변 {r.summary.trials}개 중{" "}
              <strong className="font-bold text-ink">{r.summary.mentions}개</strong>에서{" "}
              {r.entity.name} 이름이 나왔습니다.
              {r.summary.inclusionRate !== null ? (
                <> 4주 언급률은 {(r.summary.inclusionRate * 100).toFixed(1)}%입니다.</>
              ) : null}
            </p>

            <dl className="mt-5 grid grid-cols-3 divide-x divide-rule overflow-hidden rounded-2xl border border-rule bg-white/50">
              <div className="px-2.5 py-3.5 sm:px-4">
                <dt className="text-[11px] font-bold text-ink-soft sm:text-xs">지난 4주 언급</dt>
                <dd className="mt-1.5 text-[22px] font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
                  {r.summary.modelsSpoken}
                  <span className="text-[14px] font-bold text-ink-soft"> / {r.summary.modelsTotal}곳</span>
                </dd>
                <dd className="mt-1 text-[11px] leading-snug text-ink-soft">
                  답변 {r.summary.trials}개 중 {r.summary.mentions}개
                </dd>
              </div>
              <div className="px-2.5 py-3.5 sm:px-4">
                <dt className="text-[11px] font-bold text-ink-soft sm:text-xs">공식 지역 순위</dt>
                <dd className="mt-1.5 text-[22px] font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
                  {r.rank ? `${r.rank.rank}위` : gateUnpublished ? "순위 전" : "집계 전"}
                </dd>
                <dd className="mt-1 text-[11px] leading-snug text-ink-soft">
                  {r.rank
                    ? `지역 지수 ${formatScore(r.rank.score)}점`
                    : gate
                      ? `업체 ${gate.entities}곳 · AI ${gate.models_agreeing}곳 일치`
                      : "측정 대기"}
                </dd>
              </div>
              <div className="px-2.5 py-3.5 sm:px-4">
                <dt className="text-[11px] font-bold text-ink-soft sm:text-xs">지난주 대비</dt>
                <dd className={`mt-1.5 text-[22px] font-extrabold tracking-[-0.03em] sm:text-[28px] ${deltaTone}`}>
                  {deltaSymbol}
                </dd>
                <dd className="mt-1 text-[11px] leading-snug text-ink-soft">{deltaNote}</dd>
              </div>
            </dl>

            <p className="mt-4 border-l-[3px] border-gold/55 pl-3.5 text-[14px] leading-[1.7] text-ink-soft">
              <span className="mb-0.5 block text-[11px] font-extrabold tracking-[0.08em] text-gold">
                성적표 한 줄 평
              </span>
              {comment}
            </p>
          </section>

          {gateUnpublished ? (
            <div className="mt-5 rounded-2xl border border-gold/35 bg-gold/[0.08] p-4 text-[13px] leading-[1.7] text-ink">
              <p className="font-extrabold">아직 정식 순위 전이에요</p>
              <p className="mt-1 text-ink-soft">
                현재 이 질문에는 업체 {gate?.entities ?? 0}곳, AI {gate?.models_agreeing ?? 0}곳이
                일치했고 {gate?.weeks ?? 0}주가 쌓였습니다. 의료·법률 업종은 8곳, 그 외 업종은 5곳
                이상이 언급되고 AI 두 곳 이상이 같은 업체를 말하면(4주 기준) 정식 순위로 공개됩니다.
              </p>
            </div>
          ) : null}

          {partialMessages.length > 0 ? (
            <div className="mt-5 rounded-2xl border border-gold/30 bg-gold/[0.06] p-3.5 text-[12px] leading-relaxed text-ink-soft">
              <strong className="font-bold text-ink">참고:</strong> {partialMessages.join(" ")}
            </div>
          ) : null}

          <section className="mt-9">
            <SectionHeading
              step="01 · 진단"
              title="6과목 성적표"
              description="과목은 AI 서비스, 배점은 GenRank 지역 패널의 가중치입니다. 과목 줄을 누르면 그 AI가 실제로 한 답변과 인용한 곳이 열립니다."
            />
            <SubjectTable
              subjects={r.subjects}
              entityName={r.entity.name}
              links={r.genrankLinks}
              citationsOverview={r.citationsOverview}
            />
            <p className="mt-3 text-[12px] leading-[1.75] text-ink-soft">
              &lsquo;지난 4주 3/4&rsquo;는 4번 측정 중 3번 언급됐다는 뜻입니다. 평균 순위는 언급된
              답변에서의 순위(API mean_rank)이고, 언급이 없으면 —로 표시합니다. 배점은{" "}
              <code className="rounded bg-paper-deep/60 px-1 py-0.5 text-[11px]">
                /models?scope=regional
              </code>
              의 weight×100이며, API 값이 바뀌면 배점도 함께 바뀝니다.
            </p>
          </section>

          <div className="mt-10 space-y-10">
            <section id="trend" aria-label="최근 8주 추이">
              <SectionHeading
                step="02 · 변화"
                title="최근 8주, 우리를 말한 AI 수"
                description="매주 월요일이 아니라 일요일 00:00 KST에 새 주가 시작됩니다. 지난주와 달라졌는지 흐름부터 보세요."
              />
              <TrendChart trend={r.trend} modelsTotal={r.summary.modelsTotal} />
            </section>

            <section id="competition" aria-label="경쟁 비교">
              <SectionHeading
                step="02 · 비교"
                title="같은 질문, 경쟁은?"
                description="우리가 공식 지역 1위여도, 4주 동안 이름이 더 자주 나온 곳이 있을 수 있습니다. 같은 질문 안에서 나란히 비교해 보세요."
              />
              <CompetitionList
                competition={r.competition}
                selfName={r.entity.name}
                totalCount={r.competitionTotalCount}
                modelsTotal={r.summary.modelsTotal}
              />
            </section>
          </div>

          <section className="mt-11" id="homework">
            <SectionHeading
              step="03 · 처방"
              title="다음 주 숙제 3가지"
              description="침묵한 AI, 경쟁 비교, 주간 변동과 공개 기준을 바탕으로 한 규칙형 체크리스트입니다. 외부 LLM이 쓴 조언이 아닙니다."
            />
            <HomeworkSection homework={r.homework} />
            <div className="mt-4 rounded-2xl border border-forest/20 bg-forest/[0.05] px-4 py-3.5 text-[13px] leading-[1.7] text-ink-soft">
              <strong className="font-bold text-ink">GenRank.com은 순위를 팔지 않습니다.</strong>{" "}
              이 성적표는 무료이며, 어떤 업체도 순위를 바꿀 수 없습니다. 우리가 할 수 있는 일은 AI가
              답할 때 인용하는 출처와 정보를 정돈하는 것뿐입니다.
            </div>
          </section>

          <footer className="mt-10 border-t-2 border-ink/15 pt-6 text-center">
            <p className="font-serif text-[19px] font-bold leading-snug tracking-[-0.025em] text-ink sm:text-[21px]">
              AI 답변이 언급한 곳을 보여 줄 뿐,
              <br className="sm:hidden" /> 검증된 추천이 아닙니다.
            </p>
            <p className="mx-auto mt-2.5 max-w-2xl text-[12px] leading-[1.75] text-ink-soft">
              공식 순위·점수·과목별 언급 수·답변 원문·인용 출처는 GenRank.com API v2의 실측
              응답입니다. &lsquo;6곳 중 N곳&rsquo;, 최근 8주 언급 AI 수, 경쟁 업체 정렬은 공개된
              수치를 우리가 센 것이며 GenRank.com의 공식 점수·순위와 다릅니다.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] font-medium text-ink-soft">
              <span className="font-extrabold text-ink">출처: GenRank.com</span>
              <span aria-hidden="true">·</span>
              <span>{r.edition.label}</span>
              <span aria-hidden="true">·</span>
              <span>측정 주 {r.edition.weekStart}</span>
              <span aria-hidden="true">·</span>
              <span>방법론 v{r.edition.methodologyVersion}</span>
            </div>
            <p className="mt-1.5 text-[11px] text-ink-soft/85">
              4주 집계 {r.edition.windowFrom} ~ {r.edition.windowTo} · 데이터 생성{" "}
              {formatKstTimestamp(r.edition.generatedAt)}
              {r.edition.nextMethodology
                ? ` · 다음 에디션부터 방법론 v${r.edition.nextMethodology.version} 예정`
                : ""}
            </p>
            {r.rank?.weekStart ? (
              <p className="mt-1 text-[11px] text-ink-soft/85">
                공식 지역 순위 기준 주 {r.rank.weekStart} · 점수 {formatScore(r.rank.score)} (같은 업종·같은
                주 안에서만 비교)
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <a
                href={r.genrankLinks.entity}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                GenRank.com에서 이 업체 보기 ↗
              </a>
              <a
                href={r.genrankLinks.regionalCategory}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                이 동네·업종 지표 보기 ↗
              </a>
            </div>
          </footer>
        </article>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-sheet border border-rule bg-white/45 px-5 py-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-serif text-[17px] font-bold text-ink">다른 가게도 진단해 볼까요?</p>
            <p className="mt-0.5 text-[13px] text-ink-soft">
              다음 에디션은 {r.edition.nextDateLabel} 측정을 시작해 런이 끝나면 확정됩니다.
            </p>
          </div>
          <Link href="/" className="btn-primary w-full sm:w-auto sm:min-w-[170px]">
            상호명으로 찾기
          </Link>
        </div>
      </main>
      <SiteFooter edition={editionInfo} />
    </div>
  );
}
