"use client";

import { useState } from "react";
import { MONTH_NAMES, MONTH_SHORT_NAMES } from "@/lib/constants";
import { formatINR } from "@/lib/format";

export interface MonthlyBarDatum {
  year: number;
  month: number; // 1..12
  total: number; // expenses
  income?: number;
  count: number;
}

interface MonthlyBarChartProps {
  data: MonthlyBarDatum[];
  selectedMonth: number;
  onSelectMonth?: (month: number) => void;
}

export function MonthlyBarChart({
  data,
  selectedMonth,
  onSelectMonth,
}: MonthlyBarChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const hasIncome = data.some((d) => (d.income ?? 0) > 0);
  const maxTotal = Math.max(
    ...data.map((d) => Math.max(d.total, d.income ?? 0)),
    1
  );
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxTotal)));
  const niceMax = Math.ceil(maxTotal / magnitude) * magnitude || 1000;

  const chartHeight = 236;
  const chartWidth = 640;
  const padLeft = 56;
  const padRight = 16;
  const padTop = 36;
  const padBottom = 32;
  const innerWidth = chartWidth - padLeft - padRight;
  const innerHeight = chartHeight - padTop - padBottom;
  const barSlot = innerWidth / Math.max(data.length, 1);
  const singleBarWidth = Math.min(28, barSlot * 0.56);
  const groupedBarWidth = Math.min(14, barSlot * 0.32);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const activeMonth = hoveredMonth ?? selectedMonth;
  const activeDatum = data.find((d) => d.month === activeMonth);
  const activeIndex = data.findIndex((d) => d.month === activeMonth);

  return (
    <div className="w-full">
      <div className="mb-2 flex min-h-[24px] flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {activeDatum ? (
            <>
              <strong className="font-semibold text-slate-800">
                {MONTH_NAMES[activeDatum.month - 1]} {activeDatum.year}:
              </strong>{" "}
              {hasIncome && (
                <>
                  <span className="tabular-nums font-medium text-emerald-700">
                    In {formatINR(activeDatum.income ?? 0)}
                  </span>{" "}
                  •{" "}
                </>
              )}
              <span className="tabular-nums font-medium text-slate-900">
                Out {formatINR(activeDatum.total)}
              </span>{" "}
              ({activeDatum.count}{" "}
              {activeDatum.count === 1 ? "expense" : "expenses"})
            </>
          ) : (
            "Click any month bar to inspect its breakdown"
          )}
        </span>
        {hasIncome ? (
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" />
              Expenses
            </span>
          </div>
        ) : (
          <span className="hidden text-slate-400 sm:inline">
            Click a bar to select month
          </span>
        )}
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-48 w-full select-none sm:h-56"
          role="img"
          aria-label="Monthly income and expense overview bar chart"
        >
          {/* Horizontal gridlines */}
          {ticks.map((t) => {
            const y = padTop + innerHeight * (1 - t);
            const val = niceMax * t;
            const label =
              val === 0
                ? "₹0"
                : val >= 100000
                  ? `₹${(val / 100000).toFixed(1)}L`
                  : val >= 1000
                    ? `₹${Math.round(val / 1000)}k`
                    : `₹${Math.round(val)}`;
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={t === 0 ? undefined : "3 3"}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] tabular-nums"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((d, idx) => {
            const xCenter = padLeft + barSlot * idx + barSlot / 2;
            const isSelected = d.month === selectedMonth;
            const isHovered = d.month === hoveredMonth;

            const expHeight = d.total > 0 ? Math.max((d.total / niceMax) * innerHeight, 4) : 0;
            const expY = padTop + innerHeight - expHeight;

            const incVal = d.income ?? 0;
            const incHeight = incVal > 0 ? Math.max((incVal / niceMax) * innerHeight, 4) : 0;
            const incY = padTop + innerHeight - incHeight;

            const expFill = isSelected
              ? "#4F46E5"
              : isHovered
                ? "#818CF8"
                : hasIncome
                  ? "#A5B4FC"
                  : "#E0E7FF";

            const incFill = isSelected
              ? "#059669"
              : isHovered
                ? "#34D399"
                : "#A7F3D0";

            return (
              <g
                key={d.month}
                className={onSelectMonth ? "cursor-pointer" : undefined}
                onMouseEnter={() => setHoveredMonth(d.month)}
                onMouseLeave={() => setHoveredMonth(null)}
                onClick={() => onSelectMonth?.(d.month)}
              >
                <rect
                  x={padLeft + barSlot * idx}
                  y={padTop}
                  width={barSlot}
                  height={innerHeight + padBottom}
                  fill="transparent"
                />

                {hasIncome ? (
                  <>
                    {incHeight > 0 ? (
                      <rect
                        x={xCenter - groupedBarWidth - 1.5}
                        y={incY}
                        width={groupedBarWidth}
                        height={incHeight}
                        rx={4}
                        fill={incFill}
                        className="transition-colors duration-150"
                      />
                    ) : (
                      <rect
                        x={xCenter - groupedBarWidth - 1.5}
                        y={padTop + innerHeight - 2}
                        width={groupedBarWidth}
                        height={2}
                        rx={1}
                        fill="#E2E8F0"
                      />
                    )}
                    {expHeight > 0 ? (
                      <rect
                        x={xCenter + 1.5}
                        y={expY}
                        width={groupedBarWidth}
                        height={expHeight}
                        rx={4}
                        fill={expFill}
                        className="transition-colors duration-150"
                      />
                    ) : (
                      <rect
                        x={xCenter + 1.5}
                        y={padTop + innerHeight - 2}
                        width={groupedBarWidth}
                        height={2}
                        rx={1}
                        fill="#E2E8F0"
                      />
                    )}
                  </>
                ) : expHeight > 0 ? (
                  <rect
                    x={xCenter - singleBarWidth / 2}
                    y={expY}
                    width={singleBarWidth}
                    height={expHeight}
                    rx={6}
                    ry={6}
                    fill={expFill}
                    className="transition-colors duration-150"
                  />
                ) : (
                  <rect
                    x={xCenter - singleBarWidth / 2}
                    y={padTop + innerHeight - 2}
                    width={singleBarWidth}
                    height={2}
                    rx={1}
                    fill="#E2E8F0"
                  />
                )}

                <text
                  x={xCenter}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    isSelected ? "fill-indigo-600 font-semibold" : "fill-slate-500"
                  }`}
                >
                  {MONTH_SHORT_NAMES[d.month - 1]}
                </text>
              </g>
            );
          })}

          {/* Floating callout pill above the active bar */}
          {activeDatum && activeIndex >= 0 && (activeDatum.total > 0 || (activeDatum.income ?? 0) > 0) && (() => {
            const xCenter = padLeft + barSlot * activeIndex + barSlot / 2;
            const peakVal = Math.max(activeDatum.total, hasIncome ? (activeDatum.income ?? 0) : 0);
            const rawHeight = (peakVal / niceMax) * innerHeight;
            const barHeight = Math.max(rawHeight, 4);
            const barTopY = padTop + innerHeight - barHeight;
            const label = hasIncome
              ? `${formatINR(activeDatum.income ?? 0)} / ${formatINR(activeDatum.total)}`
              : formatINR(activeDatum.total);
            const pillW = Math.max(64, label.length * 6.5 + 18);
            const pillH = 22;
            const pillX = Math.min(
              Math.max(xCenter - pillW / 2, padLeft),
              chartWidth - padRight - pillW
            );
            const pillY = Math.max(4, barTopY - pillH - 8);

            return (
              <g className="pointer-events-none">
                <line
                  x1={padLeft}
                  y1={barTopY}
                  x2={xCenter}
                  y2={barTopY}
                  stroke="#A5B4FC"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <circle
                  cx={xCenter}
                  cy={barTopY}
                  r={3.5}
                  fill="#FFFFFF"
                  stroke="#4F46E5"
                  strokeWidth={2}
                />
                <rect
                  x={pillX}
                  y={pillY}
                  width={pillW}
                  height={pillH}
                  rx={pillH / 2}
                  fill="#4F46E5"
                />
                <text
                  x={pillX + pillW / 2}
                  y={pillY + 14.5}
                  textAnchor="middle"
                  className="fill-white text-[10.5px] font-semibold tabular-nums"
                >
                  {label}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}
