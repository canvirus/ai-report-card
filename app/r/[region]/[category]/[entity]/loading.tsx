import { SiteHeader } from "@/components/SiteHeader";

export default function ReportLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader compact />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pb-8 pt-2 sm:px-6">
        <div className="h-11 w-28 animate-pulse rounded-xl bg-paper-deep/70" />
        <div className="mt-6 space-y-3 px-1">
          <div className="h-6 w-44 animate-pulse rounded-full bg-paper-deep/70" />
          <div className="h-11 w-64 animate-pulse rounded-xl bg-paper-deep/60" />
          <div className="h-5 w-52 animate-pulse rounded-lg bg-paper-deep/50" />
        </div>
        <div className="report-paper mt-6 rounded-sheet p-5 sm:p-8" aria-live="polite">
          <p className="text-sm font-bold text-ink">GenRank.com에서 성적표를 받아오는 중</p>
          <p className="mt-1 text-[13px] text-ink-soft">
            지역 순위·6과목 답변·최근 8주 기록을 대조하고 있어요.
          </p>
          <div className="mt-5 space-y-3" aria-hidden="true">
            <div className="h-28 animate-pulse rounded-2xl bg-paper-deep/65" />
            <div className="h-16 animate-pulse rounded-2xl bg-paper-deep/55" />
            <div className="h-16 animate-pulse rounded-2xl bg-paper-deep/55" />
            <div className="h-16 animate-pulse rounded-2xl bg-paper-deep/45" />
            <div className="h-40 animate-pulse rounded-2xl bg-paper-deep/45" />
          </div>
          <p className="mt-5 text-[11px] font-semibold text-ink-soft">출처: GenRank.com</p>
        </div>
      </main>
    </div>
  );
}
