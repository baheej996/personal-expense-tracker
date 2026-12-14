"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format";

export interface DailySpendingDatum {
  day: number;
  total: number;
  count: number;
}

export function DailySpendingChart({ data }: { data: DailySpendingDatum[] }) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const maxTotal = Math.max(...data.map((d) => d.total), 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxTotal)));
  const niceMax = Math.ceil(maxTotal / magnitude) * magnitude || 500;

  const width = 680;
  const height = 200;
  const padLeft = 52;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 28;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const slot = innerW / Math.max(data.length, 1);
  const barW = Math.max(6, Math.min(16, slot * 0.65));

  const hovered = data.find((d) => d.day === hoveredDay);

  return (
    <div className="w-full">
      <div className="mb-2 min-h-[20px] text-xs text-slate-500">
        {hovered ? (
          <span>
            <strong className="text-slate-800">Day {hovered.day}:</strong>{" "}
            <span className="tabular-nums font-semibold text-slate-900">
              {formatINR(hovered.total)}
            </span>{" "}
            ({hovered.count} {hovered.count === 1 ? "expense" : "expenses"})
          </span>
        ) : (
          <span>Hover any day to inspect daily spending</span>
        )}
      </div>
      <div className="w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full select-none sm:h-52"
          role="img"
          aria-label="Daily spending chart for selected month"
        >
          {[0, 0.5, 1].map((t) => {
            const y = padTop + innerH * (1 - t);
            const val = niceMax * t;
            const label =
              val === 0
                ? "₹0"
                : val >= 1000
                  ? `₹${Math.round(val / 1000)}k`
                  : `₹${Math.round(val)}`;
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={t === 0 ? undefined : "3 3"}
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

          {data.map((d, idx) => {
            const xCenter = padLeft + idx * slot + slot / 2;
            const x = xCenter - barW / 2;
            const h = d.total > 0 ? Math.max((d.total / niceMax) * innerH, 3) : 0;
            const y = padTop + innerH - h;
            const isHovered = hoveredDay === d.day;

            return (
              <g
                key={d.day}
                onMouseEnter={() => setHoveredDay(d.day)}
                onMouseLeave={() => setHoveredDay(null)}
              >
                <rect
                  x={padLeft + idx * slot}
                  y={padTop}
                  width={slot}
                  height={innerH + padBottom}
                  fill="transparent"
                />
                {h > 0 && (
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={3}
                    fill={isHovered ? "#4338CA" : "#4F46E5"}
                    opacity={isHovered ? 1 : 0.85}
                  />
                )}
                {(d.day === 1 || d.day % 5 === 0 || d.day === data.length) && (
                  <text
                    x={xCenter}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] tabular-nums"
                  >
                    {d.day}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
