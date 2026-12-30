import Link from "next/link";

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className={compact ? "py-4" : "pb-2 pt-5 sm:pt-7"}>
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="group inline-flex min-h-[44px] items-center gap-2.5 rounded-xl"
          aria-label="AI 추천 성적표 홈"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-forest text-sm font-black text-white shadow-[0_6px_14px_-8px_rgba(31,93,70,0.9)] transition group-hover:-rotate-3"
            aria-hidden="true"
          >
            A+
          </span>
          <span className="font-serif text-[18px] font-bold tracking-[-0.02em] text-ink sm:text-[20px]">
            AI 추천 성적표
          </span>
        </Link>
        <span className="hidden items-center gap-2 text-xs font-medium text-ink-soft sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" />
          GenRank.com API v2
        </span>
      </div>
    </header>
  );
}
