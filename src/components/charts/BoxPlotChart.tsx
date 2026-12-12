import React, { useState } from 'react';
import { computeNumericStats } from '../../utils/dataProfiler';
import type { NumericStats } from '../../types/analytics';

export interface BoxPlotGroup {
  label: string;
  values: number[];
}

interface BoxPlotChartProps {
  groups: BoxPlotGroup[];
  metricLabel: string;
}

interface ComputedGroup {
  label: string;
  stats: NumericStats;
  whiskerLow: number;
  whiskerHigh: number;
  outliers: number[];
}

export const BoxPlotChart: React.FC<BoxPlotChartProps> = ({ groups, metricLabel }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const computed: ComputedGroup[] = groups
    .filter((g) => g.values.length > 0)
    .map((g) => {
      const stats = computeNumericStats(g.values);
      const nonOutliers = g.values.filter((v) => v >= stats.lowerBound && v <= stats.upperBound);
      const whiskerLow = nonOutliers.length > 0 ? Math.min(...nonOutliers) : stats.min;
      const whiskerHigh = nonOutliers.length > 0 ? Math.max(...nonOutliers) : stats.max;
      const outliers = stats.iqr > 0 ? g.values.filter((v) => v < stats.lowerBound || v > stats.upperBound) : [];
      return {
        label: g.label,
        stats,
        whiskerLow,
        whiskerHigh,
        outliers,
      };
    });

  if (computed.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center text-sm text-slate-500">
        No valid numeric observations available for Box Plot rendering.
      </div>
    );
  }

  const globalMin = Math.min(...computed.map((c) => c.stats.min));
  const globalMax = Math.max(...computed.map((c) => c.stats.max));
  const range = globalMax - globalMin || 1;
  const pad = range * 0.08;
  const domainMin = globalMin - pad;
  const domainMax = globalMax + pad;
  const domainSpan = domainMax - domainMin || 1;

  const width = 860;
  const height = 380;
  const margin = { top: 24, right: 28, bottom: 68, left: 76 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const yToPx = (val: number) => margin.top + plotH - ((val - domainMin) / domainSpan) * plotH;

  const tickCount = 6;
  const ticks = Array.from({ length: tickCount }, (_, i) => domainMin + (domainSpan * i) / (tickCount - 1));

  const formatNum = (n: number) => {
    if (Math.abs(n) >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 1 });
    return n.toFixed(2).replace(/\.00$/, '');
  };

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[380px] w-full select-none overflow-visible"
        role="img"
        aria-label={`Box plot distribution of ${metricLabel}`}
      >
        {/* Horizontal gridlines & Y ticks */}
        {ticks.map((tick, i) => {
          const y = yToPx(tick);
          return (
            <g key={i}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={margin.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[11px]"
              >
                {formatNum(tick)}
              </text>
            </g>
          );
        })}

        {/* Y-axis label */}
        <text
          x={18}
          y={margin.top + plotH / 2}
          transform={`rotate(-90, 18, ${margin.top + plotH / 2})`}
          textAnchor="middle"
          className="fill-slate-600 text-[12px] font-medium"
        >
          {metricLabel}
        </text>

        {/* Groups */}
        {computed.map((grp, idx) => {
          const bandWidth = plotW / computed.length;
          const cx = margin.left + bandWidth * idx + bandWidth / 2;
          const boxWidth = Math.min(64, Math.max(24, bandWidth * 0.44));

          const yQ1 = yToPx(grp.stats.q1);
          const yQ3 = yToPx(grp.stats.q3);
          const yMedian = yToPx(grp.stats.median);
          const yLow = yToPx(grp.whiskerLow);
          const yHigh = yToPx(grp.whiskerHigh);
          const isHovered = hoveredIdx === idx;

          const truncatedLabel = grp.label.length > 16 ? `${grp.label.slice(0, 15)}…` : grp.label;

          return (
            <g
              key={grp.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {/* Invisible hover hitbox */}
              <rect
                x={margin.left + bandWidth * idx}
                y={margin.top}
                width={bandWidth}
                height={plotH}
                fill={isHovered ? 'rgba(124, 58, 237, 0.04)' : 'transparent'}
              />

              {/* Whisker vertical line */}
              <line
                x1={cx}
                x2={cx}
                y1={yHigh}
                y2={yLow}
                stroke="#4c1d95"
                strokeWidth={1.75}
              />

              {/* Upper & lower whisker caps */}
              <line
                x1={cx - boxWidth * 0.32}
                x2={cx + boxWidth * 0.32}
                y1={yHigh}
                y2={yHigh}
                stroke="#4c1d95"
                strokeWidth={1.75}
              />
              <line
                x1={cx - boxWidth * 0.32}
                x2={cx + boxWidth * 0.32}
                y1={yLow}
                y2={yLow}
                stroke="#4c1d95"
                strokeWidth={1.75}
              />

              {/* IQR Box */}
              <rect
                x={cx - boxWidth / 2}
                y={yQ3}
                width={boxWidth}
                height={Math.max(2, yQ1 - yQ3)}
                rx={4}
                fill={isHovered ? '#6d28d9' : '#7c3aed'}
                fillOpacity={isHovered ? 0.28 : 0.18}
                stroke="#5b21b6"
                strokeWidth={2}
              />

              {/* Median Line */}
              <line
                x1={cx - boxWidth / 2}
                x2={cx + boxWidth / 2}
                y1={yMedian}
                y2={yMedian}
                stroke="#2563eb"
                strokeWidth={2.5}
              />

              {/* Outliers */}
              {grp.outliers.slice(0, 30).map((outVal, oIdx) => (
                <circle
                  key={oIdx}
                  cx={cx + ((oIdx % 3) - 1) * 4}
                  cy={yToPx(outVal)}
                  r={3.5}
                  fill="#dc2626"
                  fillOpacity={0.85}
                  stroke="#ffffff"
                  strokeWidth={1}
                />
              ))}

              {/* X-Axis Label */}
              <text
                x={cx}
                y={height - margin.bottom + 22}
                textAnchor="middle"
                className="fill-slate-700 text-[11px] font-medium"
              >
                {truncatedLabel}
              </text>
              <text
                x={cx}
                y={height - margin.bottom + 38}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                n={grp.stats.count}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Interactive Tooltip Banner */}
      {hoveredIdx !== null && computed[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-violet-200 bg-violet-50/70 px-4 py-2.5 text-xs text-slate-800">
          <div className="font-semibold text-violet-950">{computed[hoveredIdx].label}</div>
          <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-slate-700">
            <span>Min: {formatNum(computed[hoveredIdx].stats.min)}</span>
            <span>Q1: {formatNum(computed[hoveredIdx].stats.q1)}</span>
            <span className="font-semibold text-blue-700">Median: {formatNum(computed[hoveredIdx].stats.median)}</span>
            <span>Q3: {formatNum(computed[hoveredIdx].stats.q3)}</span>
            <span>Max: {formatNum(computed[hoveredIdx].stats.max)}</span>
            <span className="text-rose-700">Outliers: {computed[hoveredIdx].outliers.length}</span>
          </div>
        </div>
      )}
    </div>
  );
};
