import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader compact />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-8 pt-8 sm:px-6">
        <div className="report-paper rounded-sheet p-6 sm:p-8">
          <span className="stamp" aria-hidden="true">
            길
            <br />
            잃음
          </span>
          <p className="mt-5 text-xs font-extrabold tracking-[0.12em] text-gold">404 · 페이지 없음</p>
          <h1 className="mt-2 font-serif text-[28px] font-extrabold leading-[1.3] tracking-[-0.035em] text-ink">
            찾으시는 성적표가 없어요
          </h1>
          <p className="mt-3 text-[15px] leading-[1.75] text-ink-soft">
            주소가 바뀌었거나 정리된 페이지입니다. 첫 화면에서 동네를 고르고 상호명을 검색하면 바로
            새 성적표를 볼 수 있습니다.
          </p>
          <div className="mt-6">
            <Link href="/" className="btn-primary sm:w-auto sm:min-w-[170px]">
              상호명으로 찾기
            </Link>
          </div>
          <p className="mt-7 border-t border-rule pt-4 text-[12px] leading-relaxed text-ink-soft">
            AI 답변이 언급한 곳을 보여 줄 뿐, 검증된 추천이 아닙니다.
            <br />
            <span className="font-bold text-ink">출처: GenRank.com</span>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
