import { editionLabel } from "@/lib/report/dates";
import type { EditionInfo } from "@/lib/report/types";

export function SiteFooter({ edition }: { edition?: EditionInfo }) {
  return (
    <footer className="mt-16 border-t border-rule/80 bg-paper-deep/35">
      <div className="mx-auto w-full max-w-6xl px-5 py-8 text-sm leading-relaxed text-ink-soft sm:px-8">
        <p className="font-semibold text-ink">
          AI 답변이 언급한 곳을 보여 줄 뿐, 검증된 추천이 아닙니다.
        </p>
        <p className="mt-1.5">
          순위·점수·언급 수·답변 원문·인용 출처는 모두 GenRank.com API v2의 실측 응답입니다.
          GenRank.com은 순위를 팔지 않으며, 어떤 업체도 순위를 바꿀 수 없습니다.
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
          {edition?.weekStart ? (
            <span>
              측정 주 {edition.weekStart} · {editionLabel(edition.weekStart)} 에디션
            </span>
          ) : (
            <span>측정 주차·방법론은 성적표에서 확인</span>
          )}
          {edition?.methodologyVersion ? <span aria-hidden="true">·</span> : null}
          {edition?.methodologyVersion ? <span>방법론 v{edition.methodologyVersion}</span> : null}
          <span aria-hidden="true">·</span>
          <span className="font-bold text-ink">출처: GenRank.com</span>
        </p>
        <p className="mt-2 text-xs text-ink-soft/80">
          AI 추천 성적표 · 로그인 없음 · 외부 LLM 없음 · 데이터 출처{" "}
          <a
            href="https://www.genrank.com"
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium underline decoration-rule underline-offset-4 hover:text-forest"
          >
            GenRank.com
          </a>
        </p>
      </div>
    </footer>
  );
}
