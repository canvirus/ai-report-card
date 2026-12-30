import type { ReportData } from "@/lib/report/types";

interface TrendChartProps {
  trend: ReportData["trend"];
  modelsTotal: number;
}

interface TrendSvgProps extends TrendChartProps {
  width: number;
  height: number;
  compact?: boolean;
}

function TrendSvg({ trend, modelsTotal, width, height, compact = false }: TrendSvgProps) {
  const left = compact ? 23 : 34;
  const right = compact ? 8 : 16;
  const top = compact ? 28 : 32;
  const bottom = compact ? 31 : 40;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const n = Math.max(1, trend.length);
  const maxY = Math.max(1, modelsTotal);
  const x = (index: number) => (n === 1 ? left + plotW / 2 : left + (index * plotW) / (n - 1));
  const y = (value: number) => top + plotH * (1 - Math.min(maxY, Math.max(0, value)) / maxY);

  const points = trend.map((row, index) => ({
    ...row,
    x: x(index),
    y: row.spokenCount === null ? null : y(row.spokenCount),
  }));

  const stepPaths: string[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    if (prev.y !== null && curr.y !== null) {
      stepPaths.push(`M ${prev.x} ${prev.y} H ${curr.x} V ${curr.y}`);
    }
  }

  const pointFont = compact ? 12.5 : 13.5;
  const weekFont = compact ? 10.8 : 12.5;
  const axisFont = compact ? 9.5 : 11.5;
  const strokeWidth = compact ? 2.6 : 3;
  const ariaLabel = `최근 ${trend.length}주간 우리를 말한 AI 수. ${trend
    .map((row) => `${row.shortLabel} ${row.spokenCount === null ? "기록 없음" : `${row.spokenCount}곳`}`)
    .join(", ")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label={ariaLabel}
    >
      {[0, Math.round(maxY / 2), maxY].map((tick) => (
        <g key={tick}>
          <line
            x1={left}
            x2={width - right}
            y1={y(tick)}
            y2={y(tick)}
            stroke="#D8CEB9"
            strokeWidth="1"
            strokeDasharray={tick === 0 ? "0" : "4 7"}
          />
          <text x={left - (compact ? 7 : 10)} y={y(tick) + 3.5} textAnchor="end" fontSize={axisFont} fill="#7B857D">
            {tick}
          </text>
        </g>
      ))}

      {stepPaths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke="#1F5D46"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}

      {points.map((point, index) => {
        const isLatest = index === points.length - 1;
        if (point.y === null) {
          return (
            <g key={point.weekStart}>
              <circle
                cx={point.x}
                cy={top + plotH * 0.5}
                r={compact ? 2.6 : 3}
                fill="none"
                stroke="#B9B09F"
                strokeWidth="1.3"
                strokeDasharray="2 3"
              />
              <text
                x={point.x}
                y={top + plotH * 0.5 + 3.5}
                textAnchor="middle"
                fontSize={axisFont}
                fill="#B9B09F"
                aria-hidden="true"
              >
                –
              </text>
            </g>
          );
        }
        return (
          <g key={point.weekStart}>
            <circle
              cx={point.x}
              cy={point.y}
              r={isLatest ? (compact ? 5.6 : 6.2) : compact ? 4.4 : 5}
              fill={isLatest ? "#1F5D46" : "#FDFAF3"}
              stroke="#1F5D46"
              strokeWidth={strokeWidth}
            />
            <text
              x={point.x}
              y={point.y - (compact ? 11 : 13)}
              textAnchor="middle"
              fontSize={pointFont}
              fontWeight={isLatest ? 800 : 700}
              fill={isLatest ? "#164534" : "#1F2923"}
            >
              {point.spokenCount}
            </text>
          </g>
        );
      })}

      {points.map((point, index) => {
        const isLatest = index === points.length - 1;
        return (
          <text
            key={`label-${point.weekStart}`}
            x={point.x}
            y={height - (compact ? 7 : 9)}
            textAnchor="middle"
            fontSize={weekFont}
            fontWeight={isLatest ? 800 : 500}
            fill={isLatest ? "#1F2923" : "#6B756E"}
          >
            {point.shortLabel}
          </text>
        );
      })}
    </svg>
  );
}

export function TrendChart({ trend, modelsTotal }: TrendChartProps) {
  const latest = trend[trend.length - 1] ?? null;
  const previous = trend[trend.length - 2] ?? null;
  const recorded = trend.filter((t) => t.spokenCount !== null);
  const best = recorded.reduce<number | null>(
    (max, row) => (max === null || (row.spokenCount ?? 0) > max ? row.spokenCount : max),
    null,
  );

  return (
    <figure>
      <div className="rounded-2xl border border-rule bg-white/55 p-2 sm:p-4">
        <div className="sm:hidden">
          <TrendSvg trend={trend} modelsTotal={modelsTotal} width={360} height={224} compact />
        </div>
        <div className="hidden sm:block">
          <TrendSvg trend={trend} modelsTotal={modelsTotal} width={720} height={250} />
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:max-w-md">
        <div className="rounded-xl border border-rule bg-white/60 px-2 py-2.5">
          <dt className="text-[11px] font-semibold text-ink-soft">이번 주 ({latest?.shortLabel ?? "—"})</dt>
          <dd className="mt-1 text-lg font-extrabold text-ink">
            {latest === null || latest.spokenCount === null ? "—" : `${latest.spokenCount}곳`}
          </dd>
        </div>
        <div className="rounded-xl border border-rule bg-white/60 px-2 py-2.5">
          <dt className="text-[11px] font-semibold text-ink-soft">지난주 ({previous?.shortLabel ?? "—"})</dt>
          <dd className="mt-1 text-lg font-extrabold text-ink">
            {previous === null || previous.spokenCount === null ? "—" : `${previous.spokenCount}곳`}
          </dd>
        </div>
        <div className="rounded-xl border border-rule bg-white/60 px-2 py-2.5">
          <dt className="text-[11px] font-semibold text-ink-soft">8주 최고</dt>
          <dd className="mt-1 text-lg font-extrabold text-ink">{best === null ? "—" : `${best}곳`}</dd>
        </div>
      </dl>

      <figcaption className="mt-3 rounded-xl bg-paper-deep/45 px-3.5 py-3 text-[13px] leading-relaxed text-ink-soft">
        매주 같은 질문에 각 AI가 한 번씩 답한 기록에서, 우리 이름을 말한 AI 수를 우리가 센
        그래프입니다. <strong className="font-semibold text-ink">현재 패널 {modelsTotal}곳 기준</strong>
        이며, 기록이 없는 주는 빈칸(–)으로 둡니다.
        <span className="mt-1 block">
          위 과목별 &lsquo;3/4&rsquo;는 <strong className="font-semibold text-ink">최근 4주 합산</strong>,
          이 그래프는 <strong className="font-semibold text-ink">주간 1회</strong> 값이라 숫자가 다를 수 있어요.
        </span>
      </figcaption>
    </figure>
  );
}
