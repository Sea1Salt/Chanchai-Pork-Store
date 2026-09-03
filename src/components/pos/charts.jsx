import React from "react";
import { InfoBox } from "@/components/pos/common";

export function BarChart({
  data,
  valuePrefix = "",
  valueSuffix = "",
  color = "#96342F",
  subLabel = "",
  showKg = false,
}) {
  const maxValue = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="min-w-0 max-w-full space-y-2 overflow-hidden sm:space-y-4">
      {data.map((item) => {
        const width = Math.max(8, (item.value / maxValue) * 100);
        return (
          <div key={item.label} className="min-w-0 max-w-full">
            <div className="mb-1 flex min-w-0 items-center justify-between gap-2 sm:mb-2 sm:gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-black sm:text-base" title={item.label}>{item.label}</p>
                {showKg
                  ? <p className="truncate text-[9px] text-[#777] sm:text-xs">{item.kg.toFixed(3)} กก.</p>
                  : <p className="truncate text-[9px] text-[#777] sm:text-xs">{item.count || 0} {subLabel}</p>}
              </div>
              <b className="max-w-[48%] shrink-0 truncate text-right text-[10px] tabular-nums sm:text-base" title={`${valuePrefix}${item.value.toLocaleString()}${valueSuffix}`} style={{ color }}>{valuePrefix}{item.value.toLocaleString()}{valueSuffix}</b>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#F1F1F1] sm:h-4">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${width}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ data, centerLabel, centerValue, valuePrefix = "฿", valueSuffix = "" }) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  let current = 0;
  const segments = data.map((item) => {
    const start = current;
    const end = current + (item.value / total) * 100;
    current = end;
    return `${item.color} ${start}% ${end}%`;
  }).join(", ");

  return (
    <div className="grid gap-3 md:grid-cols-[140px_1fr] md:items-center lg:gap-5 lg:grid-cols-[180px_1fr]">
      <div
        className="relative mx-auto h-24 w-24 rounded-full sm:h-32 sm:w-32 lg:h-44 lg:w-44"
        style={{ background: `conic-gradient(${segments})` }}
      >
        <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white text-center shadow-inner sm:inset-5 lg:inset-6">
          <p className="text-[10px] font-bold text-[#777] lg:text-xs">{centerLabel}</p>
          <p className="mt-0.5 text-sm font-black text-[#96342F] sm:mt-1 sm:text-base lg:text-xl">{centerValue}</p>
        </div>
      </div>
      <div className="space-y-2 lg:space-y-3">
        {data.map((item) => {
          const percent = total ? Math.round((item.value / total) * 100) : 0;
          return (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-xl bg-[#F7F7F7] p-2 lg:rounded-2xl lg:p-3"
            >
              <div className="flex items-center gap-2 lg:gap-3">
                <span className="h-2.5 w-2.5 rounded-full lg:h-3 lg:w-3" style={{ backgroundColor: item.color }} />
                <b className="text-xs lg:text-base">{item.label}</b>
              </div>
              <div className="text-right">
                <p className="text-xs font-black lg:text-base">{valuePrefix}{item.value.toLocaleString()}{valueSuffix}</p>
                <p className="text-[10px] text-[#777] lg:text-xs">{percent}%</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalStatusChart({ data }) {
  const total = data.reduce((sum, item) => sum + item.value, 0) || 1;
  return (
    <div className="space-y-2 lg:space-y-4">
      {data.map((item) => {
        const width = Math.max(8, (item.value / total) * 100);
        return (
          <div key={item.label} className="rounded-lg bg-[#F7F7F7] p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-4">
            <div className="mb-1.5 flex items-center justify-between lg:mb-2">
              <div className="flex items-center gap-2 lg:gap-3">
                <span className="h-2.5 w-2.5 rounded-full lg:h-3 lg:w-3" style={{ backgroundColor: item.color }} />
                <b className="text-xs lg:text-base">{item.label}</b>
              </div>
              <b className="text-xs lg:text-base">{item.value} บิล</b>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white lg:h-3">
              <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: item.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MiniLineChart({
  data,
  ariaLabel = "กราฟยอดขาย",
  summaryItems,
  emptyText = "",
  accentColor = "#96342F",
  lineColor = "#C98984",
  accentBackground = "#F8ECEB",
  accentBorder = "#EFD4D1",
}) {
  const values = data.map((item) => Number(item.value || 0));
  const maxValue = Math.max(...values, 1);
  const roughStep = maxValue / 5;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep || 1));
  const normalizedStep = roughStep / magnitude;
  const stepFactor = normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10;
  const yStep = stepFactor * magnitude;
  const yMax = yStep * 5;
  const chartWidth = 760;
  const chartHeight = 292;
  const plotLeft = 58;
  const plotRight = 18;
  const plotTop = 26;
  const plotBottom = 205;
  const plotWidth = chartWidth - plotLeft - plotRight;
  const plotHeight = plotBottom - plotTop;
  const yTicks = Array.from({ length: 6 }, (_, index) => index * yStep);
  const points = data.map((item, index) => {
    const x = data.length === 1
      ? plotLeft + plotWidth / 2
      : plotLeft + (index / (data.length - 1)) * plotWidth;
    const y = plotBottom - (Number(item.value || 0) / yMax) * plotHeight;
    return { ...item, x, y };
  });
  const polyline = points.map((point) => `${point.x},${point.y}`).join(" ");
  const total = values.reduce((sum, value) => sum + value, 0);
  const average = data.length ? total / data.length : 0;
  const xLabelStep = Math.max(1, Math.ceil(data.length / 7));
  const best = data.reduce(
    (bestItem, item) => (item.value > bestItem.value ? item : bestItem),
    data[0] || { label: "-", value: 0 }
  );
  const formatAxisValue = (value) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
    return value.toLocaleString();
  };

  return (
    <div>
      <div className="rounded-lg border border-[#ECECEC] bg-white p-2 sm:rounded-xl sm:p-3 lg:rounded-2xl lg:p-5">
        {summaryItems ? (
          <div className="mb-2 grid min-w-0 grid-cols-2 gap-1.5 sm:mb-3 sm:gap-2 md:grid-cols-4 lg:mb-4 lg:gap-3">
            {summaryItems.map((item) => (
              <div
                key={item.label}
                className={`min-w-0 rounded-xl px-2.5 py-2 sm:px-3 sm:py-3 lg:rounded-2xl lg:px-4 ${item.accent ? "border" : "bg-[#F7F7F7]"}`}
                style={item.accent ? { backgroundColor: accentBackground, borderColor: accentBorder } : undefined}
              >
                <p className="truncate text-[9px] text-[#777] sm:text-[10px] lg:text-xs" title={item.label}>{item.label}</p>
                <b
                  className={`mt-0.5 block truncate text-xs font-black tabular-nums sm:text-sm lg:text-base ${item.accent ? "" : "text-[#222]"}`}
                  style={item.accent ? { color: accentColor } : undefined}
                  title={item.value}
                >
                  {item.value}
                </b>
              </div>
            ))}
          </div>
        ) : (
          <div className="mb-2 flex flex-col gap-1.5 sm:mb-3 sm:gap-2 lg:mb-4 lg:flex-row lg:items-stretch lg:justify-between lg:gap-3">
            <div className="grid flex-1 gap-2 sm:grid-cols-3 lg:gap-3">
              <InfoBox label="รวมช่วงนี้" value={`฿${total.toLocaleString()}`} />
              <InfoBox label="จุดสูงสุด" value={best.label} />
              <InfoBox label="ยอดสูงสุด" value={`฿${Number(best.value || 0).toLocaleString()}`} />
            </div>
            <div className="flex min-w-[140px] items-center justify-between rounded-xl border border-[#EFD4D1] bg-[#F8ECEB] px-3 py-2 lg:min-w-[160px] lg:rounded-2xl lg:px-4 lg:py-3 lg:flex-col lg:items-end lg:justify-center">
              <span className="text-[10px] font-black uppercase text-[#777] lg:text-xs">ยอดเฉลี่ย</span>
              <b className="text-base font-black text-[#96342F] lg:text-xl">฿{Math.round(average).toLocaleString()}</b>
            </div>
          </div>
        )}
        {emptyText && values.every((value) => value === 0) ? (
          <p className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-[#E2E2E2] px-4 text-center text-xs text-[#777] sm:min-h-[170px] lg:min-h-[220px]">
            {emptyText}
          </p>
        ) : (
          <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="h-auto max-h-[170px] w-full sm:max-h-[220px] lg:max-h-[292px]"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={ariaLabel}
          >
            {yTicks.map((tick) => {
              const y = plotBottom - (tick / yMax) * plotHeight;
              return (
                <g key={tick}>
                  <line x1={plotLeft} x2={chartWidth - plotRight} y1={y} y2={y} stroke="#E5E7EB" strokeWidth="1" />
                  <text x={plotLeft - 12} y={y + 4} textAnchor="end" fontSize="12" fontWeight="700" fill="#777">
                    {formatAxisValue(tick)}
                  </text>
                </g>
              );
            })}

            <line x1={plotLeft} x2={plotLeft} y1={plotTop} y2={plotBottom} stroke="#C9C9C9" strokeWidth="1.2" />
            <line x1={plotLeft} x2={chartWidth - plotRight} y1={plotBottom} y2={plotBottom} stroke="#C9C9C9" strokeWidth="1.2" />
            <polyline
              points={polyline}
              fill="none"
              stroke={lineColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {points.map((point, index) => {
              const showXAxisLabel = index === 0 || index === points.length - 1 || index % xLabelStep === 0;
              const showValueLabel = Number(point.value || 0) > 0;
              return (
                <g key={`${point.label}-${index}`}>
                  <circle cx={point.x} cy={point.y} r="4.5" fill="#FFFFFF" stroke={accentColor} strokeWidth="2.5" />
                  {showValueLabel && (
                    <text x={point.x} y={Math.max(point.y - 11, 16)} textAnchor="middle" fontSize="10" fontWeight="900" fill={accentColor}>
                      {formatAxisValue(Number(point.value || 0))}
                    </text>
                  )}
                  {showXAxisLabel && (
                    <>
                      <line x1={point.x} x2={point.x} y1={plotBottom} y2={plotBottom + 5} stroke="#BDBDBD" strokeWidth="1" />
                      <text
                        x={point.x}
                        y={plotBottom + 22}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#666"
                      >
                        {point.label}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>
          </div>
        )}
      </div>
    </div>
  );
}
