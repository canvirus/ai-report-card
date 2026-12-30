import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import type { EditionInfo } from "@/lib/report/types";

interface ReportErrorStateProps {
  code?: string;
  title: string;
  message: string;
  detail?: string | null;
  retryAfterSeconds?: number | null;
  edition?: EditionInfo;
}

export function ReportErrorState({
  code,
  title,
  message,
  detail,
  retryAfterSeconds,
  edition,
}: ReportErrorStateProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader compact />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-8 pt-8 sm:px-6">
        <div className="report-paper rounded-sheet p-6 sm:p-8">
          <span className="stamp" aria-hidden="true">
            잠시
            <br />
            멈춤
          </span>
          <p className="mt-5 text-xs font-extrabold tracking-[0.12em] text-stamp">
            {code ? `오류 코드 · ${code}` : "성적표 안내"}
          </p>
          <h1 className="mt-2 font-serif text-[28px] font-extrabold leading-[1.3] tracking-[-0.035em] text-ink sm:text-[32px]">
            {title}
          </h1>
          <p className="mt-3 text-[15px] leading-[1.75] text-ink-soft">{message}</p>
          {retryAfterSeconds ? (
            <p className="mt-3 rounded-xl border border-gold/30 bg-gold/[0.08] px-3.5 py-3 text-sm font-semibold text-ink">
              약 {retryAfterSeconds}초 후에 다시 시도해 주세요.
            </p>
          ) : null}
          {detail ? (
            <p className="mt-3 break-words text-[12px] leading-relaxed text-ink-soft/80">{detail}</p>
          ) : null}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link href="/" className="btn-primary sm:w-auto sm:min-w-[170px]">
              상호명으로 다시 찾기
            </Link>
            <a href="" className="btn-secondary">
              이 페이지 새로고침
            </a>
          </div>

          <div className="mt-7 border-t border-rule pt-4 text-[12px] leading-relaxed text-ink-soft">
            <p>
              이 화면은 저장해 둔 이전 성적표가 없을 때 GenRank.com이 응답하지 않으면 표시됩니다.
              잠시 뒤 다시 열면 대부분 이어서 볼 수 있습니다.
            </p>
            <p className="mt-2 font-bold text-ink">출처: GenRank.com</p>
          </div>
        </div>
      </main>
      <SiteFooter edition={edition} />
    </div>
  );
}
