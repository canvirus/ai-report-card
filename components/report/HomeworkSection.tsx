"use client";

import { useState } from "react";
import type { HomeworkItem } from "@/lib/report/types";

const ACCENTS: Record<HomeworkItem["id"], { kicker: string; number: string; border: string }> = {
  silent: { kicker: "text-stamp", number: "bg-stamp/10 text-stamp border-stamp/25", border: "border-stamp/25" },
  gap: { kicker: "text-gold", number: "bg-gold/10 text-gold border-gold/30", border: "border-gold/25" },
  week: { kicker: "text-forest", number: "bg-forest/[0.08] text-forest border-forest/25", border: "border-forest/20" },
};

export function HomeworkSection({ homework }: { homework: HomeworkItem[] }) {
  const [done, setDone] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-3.5">
      {homework.map((item) => {
        const accent = ACCENTS[item.id];
        const checked = Boolean(done[item.id]);
        return (
          <article
            key={item.id}
            className={`rounded-2xl border ${accent.border} bg-white/65 p-4 shadow-[0_10px_30px_-26px_rgba(31,41,35,0.55)] sm:p-5`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-serif text-sm font-extrabold ${accent.number}`}
                aria-hidden="true"
              >
                0{item.number}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[11px] font-extrabold tracking-[0.12em] ${accent.kicker}`}>
                  {item.kicker}
                </p>
                <h3 className="mt-1 font-serif text-[19px] font-bold leading-[1.42] tracking-[-0.025em] text-ink sm:text-[21px]">
                  {item.title}
                </h3>
                <ul className="mt-3 space-y-1.5">
                  {item.body.map((line, index) => (
                    <li key={index} className="flex gap-2 text-[14px] leading-[1.7] text-ink-soft">
                      <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-ink-soft/40" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => setDone((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                  className={`mt-4 flex min-h-[54px] w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                    checked
                      ? "border-forest/35 bg-forest/[0.07]"
                      : "border-rule bg-paper/70 hover:border-forest/35 hover:bg-white"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked
                        ? "border-forest bg-forest text-white"
                        : "border-ink-soft/40 bg-white text-transparent"
                    }`}
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M3.5 8.2l3 3 6-6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-extrabold tracking-[0.1em] text-forest">
                      이번 주 할 일
                    </span>
                    <span
                      className={`mt-0.5 block text-[14px] leading-[1.65] text-ink ${
                        checked ? "opacity-65" : ""
                      }`}
                    >
                      {item.action}
                    </span>
                  </span>
                </button>

                <details className="group mt-2 rounded-xl">
                  <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-ink-soft hover:text-forest [&::-webkit-details-marker]:hidden">
                    <span
                      className="inline-block text-[10px] transition-transform group-open:rotate-90"
                      aria-hidden="true"
                    >
                      ▶
                    </span>
                    왜 이런 안내를 하나요?
                  </summary>
                  <p className="mb-1 mt-1 rounded-lg bg-paper-deep/45 px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft">
                    {item.evidence}
                  </p>
                </details>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
