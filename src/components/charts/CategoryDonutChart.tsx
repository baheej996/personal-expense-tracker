"use client";

import { useState } from "react";
import { Award } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { Category } from "@/lib/types";
import { CategoryIcon } from "../CategoryIcon";

export interface CategoryBreakdownItem {
  category: Category;
  amount: number;
  percentage: number;
  count: number;
}

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalAmount: number;
}

export function CategoryDonutChart({
  items,
  totalAmount,
}: CategoryDonutChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (items.length === 0 || totalAmount <= 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
        <p className="text-sm font-medium text-slate-600">
          No category spending recorded for this month
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Add an expense to view your category distribution.
        </p>
      </div>
    );
  }

  const size = 196;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce<
    Array<
      CategoryBreakdownItem & {
        dashArray: string;
        dashOffset: number;
        endOffset: number;
      }
    >
  >((acc, item) => {
    const startOffset = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
    const fraction = item.amount / totalAmount;
    const dashLength = fraction * circumference;
    const gap = items.length > 1 ? 2 : 0;
    const visibleLength = Math.max(dashLength - gap, 1);
    acc.push({
      ...item,
      dashArray: `${visibleLength} ${circumference - visibleLength}`,
      dashOffset: -startOffset,
      endOffset: startOffset + dashLength,
    });
    return acc;
  }, []);

  const topCategory = items[0];
  const activeItem = items.find((i) => i.category.id === hoveredId) ?? null;

  return (
    <div className="space-y-4">
      {/* Highest Spending Category Highlight */}
      {topCategory && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-indigo-600 shadow-2xs">
              <Award className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-600">
                Highest Spending
              </p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {topCategory.category.name}
              </p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="tabular-nums text-sm font-semibold text-slate-900">
              {formatINR(topCategory.amount)}
            </p>
            <p className="tabular-nums text-xs text-indigo-600">
              {topCategory.percentage.toFixed(1)}% of total
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        {/* Donut SVG */}
        <div className="relative shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90 transform"
            role="img"
            aria-label="Category breakdown donut chart"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => {
              const isHovered = hoveredId === seg.category.id;
              const isDimmed = hoveredId !== null && !isHovered;
              return (
                <circle
                  key={seg.category.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.category.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  strokeLinecap="butt"
                  opacity={isDimmed ? 0.35 : 1}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredId(seg.category.id)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              );
            })}
          </svg>

          {/* Center Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="max-w-full truncate text-[11px] font-medium text-slate-500">
              {activeItem ? activeItem.category.name : "Total Spent"}
            </span>
            <span className="tabular-nums mt-0.5 text-base font-bold text-slate-900">
              {formatINR(activeItem ? activeItem.amount : totalAmount)}
            </span>
            {activeItem && (
              <span className="tabular-nums text-[11px] font-medium text-indigo-600">
                {activeItem.percentage.toFixed(1)}%
              </span>
            )}
          </div>
        </div>

        {/* Category Legend List */}
        <div className="w-full flex-1 space-y-2 max-h-60 overflow-y-auto pr-1">
          {items.map((item) => {
            const isHovered = hoveredId === item.category.id;
            return (
              <div
                key={item.category.id}
                onMouseEnter={() => setHoveredId(item.category.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                  isHovered ? "bg-slate-100" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white"
                    style={{ backgroundColor: item.category.color }}
                  >
                    <CategoryIcon
                      name={item.category.icon}
                      className="h-3.5 w-3.5"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {item.category.name}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular-nums text-sm font-semibold text-slate-900">
                    {formatINR(item.amount)}
                  </p>
                  <p className="tabular-nums text-xs text-slate-500">
                    {item.percentage.toFixed(1)}%
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
