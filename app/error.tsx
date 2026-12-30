"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ai-report-card] page error", error.digest ?? error.name);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader compact />
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 pb-8 pt-8 sm:px-6">
        <div className="report-paper rounded-sheet p-6 sm:p-8">
          <span className="stamp" aria-hidden="true">
            예상
            <br />
            밖
          </span>
          <p className="mt-5 text-xs font-extrabold tracking-[0.12em] text-stamp">
            {error.digest ? `오류 번호 · ${error.digest}` : "성적표 안내"}
          </p>
          <h1 className="mt-2 font-serif text-[28px] font-extrabold leading-[1.3] tracking-[-0.035em] text-ink">
            성적표를 그리는 중 문제가 생겼어요
          </h1>
          <p className="mt-3 text-[15px] leading-[1.75] text-ink-soft">
            화면을 다시 그리거나 첫 화면으로 돌아가 다시 검색해 주세요. 입력하신 상호명과 검색
            기록은 저장하지 않습니다.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn-primary sm:w-auto sm:min-w-[170px]" onClick={() => reset()}>
              화면 다시 그리기
            </button>
            <Link href="/" className="btn-secondary">
              첫 화면으로
            </Link>
          </div>
          <p className="mt-7 border-t border-rule pt-4 text-[12px] leading-relaxed text-ink-soft">
            문제가 계속되면 잠시 후 다시 시도해 주세요.
            <br />
            <span className="font-bold text-ink">출처: GenRank.com</span>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
