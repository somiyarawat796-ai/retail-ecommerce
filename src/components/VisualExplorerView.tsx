import React, { useEffect, useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip as ChartTooltip,
  Legend,
  type ChartOptions,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut, Scatter } from 'react-chartjs-2';
import { AlertCircle, BarChart3, Info } from 'lucide-react';
import type { ParsedDataset } from '../types/analytics';
import { tryParseDate, tryParseNumeric } from '../utils/dataProfiler';
import { BoxPlotChart } from './charts/BoxPlotChart';
import { CorrelationHeatmap } from './charts/CorrelationHeatmap';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  ChartTooltip,
  Legend
);

export type ChartKind =
  | 'bar'
  | 'line'
  | 'area'
  | 'pie'
  | 'doughnut'
  | 'histogram'
  | 'scatter'
  | 'boxplot'
  | 'heatmap';

type AggMode = 'sum' | 'avg' | 'count';

const CHART_TYPES: { id: ChartKind; label: string; requirement: string }[] = [
  { id: 'bar', label: 'Bar Chart', requirement: 'Categorical/Date X + Optional Numeric Y' },
  { id: 'line', label: 'Line Chart', requirement: 'Date/Categorical X + Numeric Y' },
  { id: 'area', label: 'Area Chart', requirement: 'Date/Categorical X + Numeric Y' },
  { id: 'pie', label: 'Pie Chart', requirement: 'Categorical X + Optional Numeric Y' },
  { id: 'doughnut', label: 'Doughnut Chart', requirement: 'Categorical X + Optional Numeric Y' },
  { id: 'histogram', label: 'Histogram', requirement: '1 Numeric Column (Frequency Distribution)' },
  { id: 'scatter', label: 'Scatter Plot', requirement: '2 Numeric Columns (X vs Y)' },
  { id: 'boxplot', label: 'Box Plot', requirement: 'Numeric Y + Optional Categorical Grouping' },
  { id: 'heatmap', label: 'Correlation Heatmap', requirement: '2+ Numeric Columns' },
];

const PALETTE = [
  '#5b21b6', // deep purple
  '#7c3aed', // violet
  '#2563eb', // blue
  '#4f46e5', // indigo
  '#8b5cf6', // light violet
  '#0ea5e9', // sky blue
  '#6366f1', // soft indigo
  '#a855f7', // orchid
  '#1d4ed8', // royal blue
  '#9333ea', // amethyst
];

interface VisualExplorerViewProps {
  dataset: ParsedDataset;
}

export const VisualExplorerView: React.FC<VisualExplorerViewProps> = ({ dataset }) => {
  const { columns } = dataset.profile;

  const numericCols = useMemo(
    () => columns.filter((c) => c.inferredType === 'numeric').map((c) => c.name),
    [columns]
  );
  const categoricalCols = useMemo(
    () => columns.filter((c) => c.inferredType === 'categorical').map((c) => c.name),
    [columns]
  );
  const dateCols = useMemo(
    () => columns.filter((c) => c.inferredType === 'date').map((c) => c.name),
    [columns]
  );

  const [chartType, setChartType] = useState<ChartKind>('bar');
  const [xAxis, setXAxis] = useState<string>('');
  const [yAxis, setYAxis] = useState<string>('');
  const [aggMode, setAggMode] = useState<AggMode>('sum');

  // Auto-select sensible default columns whenever chartType or dataset changes
  useEffect(() => {
    const preferredCat =
      dataset.profile.retailSignals.categoryColumn ?? categoricalCols[0] ?? dateCols[0] ?? columns[0]?.name ?? '';
    const preferredDate = dataset.profile.retailSignals.dateColumn ?? dateCols[0] ?? categoricalCols[0] ?? '';
    const preferredRev =
      dataset.profile.retailSignals.revenueColumn ?? numericCols[0] ?? '';
    const secondNum = numericCols.find((n) => n !== preferredRev) ?? numericCols[0] ?? '';

    if (chartType === 'bar' || chartType === 'pie' || chartType === 'doughnut') {
      setXAxis(preferredCat);
      setYAxis(preferredRev);
      setAggMode(preferredRev ? 'sum' : 'count');
    } else if (chartType === 'line' || chartType === 'area') {
      setXAxis(preferredDate);
      setYAxis(preferredRev);
      setAggMode(preferredRev ? 'sum' : 'count');
    } else if (chartType === 'histogram') {
      setXAxis(preferredRev);
      setYAxis('');
    } else if (chartType === 'scatter') {
      setXAxis(secondNum);
      setYAxis(preferredRev);
    } else if (chartType === 'boxplot') {
      setXAxis(preferredCat);
      setYAxis(preferredRev);
    }
  }, [chartType, dataset, categoricalCols, dateCols, numericCols, columns]);

  // Suitability assessment based on actual dataset columns
  const suitability = useMemo((): { valid: boolean; reason?: string } => {
    if (chartType === 'heatmap') {
      if (numericCols.length < 2) {
        return {
          valid: false,
          reason: `Correlation Heatmap requires at least 2 numeric columns. This dataset currently has ${numericCols.length} numeric column(s).`,
        };
      }
      return { valid: true };
    }
    if (chartType === 'histogram') {
      if (numericCols.length === 0) {
        return {
          valid: false,
          reason: 'Histogram requires at least 1 numeric column to compute frequency bins, but none were detected in this dataset.',
        };
      }
      return { valid: true };
    }
    if (chartType === 'scatter') {
      if (numericCols.length < 2) {
        return {
          valid: false,
          reason: `Scatter Plot requires at least 2 numeric columns (X and Y). Found only ${numericCols.length} numeric column(s).`,
        };
      }
      return { valid: true };
    }
    if (chartType === 'boxplot') {
      if (numericCols.length === 0) {
        return {
          valid: false,
          reason: 'Box Plot requires at least 1 numeric column to compute quartiles, median, and IQR fences.',
        };
      }
      return { valid: true };
    }
    if (chartType === 'line' || chartType === 'area') {
      if (dateCols.length === 0 && categoricalCols.length === 0) {
        return {
          valid: false,
          reason: `${chartType === 'line' ? 'Line' : 'Area'} Chart requires a date or ordered categorical column on the X-axis.`,
        };
      }
      if (numericCols.length === 0 && aggMode !== 'count') {
        return {
          valid: false,
          reason: 'No numeric columns detected for Y-axis aggregation. Switch aggregation to Record Count.',
        };
      }
      return { valid: true };
    }
    // bar, pie, doughnut
    if (categoricalCols.length === 0 && dateCols.length === 0) {
      return {
        valid: false,
        reason: `${chartType.toUpperCase()} Chart requires at least 1 categorical or date column with distinct groups.`,
      };
    }
    return { valid: true };
  }, [chartType, numericCols, categoricalCols, dateCols, aggMode]);

  // Compute aggregated series for Bar, Line, Area, Pie, Doughnut
  const aggregatedSeries = useMemo(() => {
    if (!suitability.valid || !xAxis) return { labels: [], values: [], totalObs: 0 };

    const xColProfile = columns.find((c) => c.name === xAxis);
    const isDateX = xColProfile?.inferredType === 'date';

    const groups = new Map<string, { sum: number; count: number; sortKey: number }>();
    let totalObs = 0;

    for (const row of dataset.rows) {
      const rawX = row[xAxis];
      if (rawX === null || rawX === undefined || String(rawX).trim() === '') continue;

      let groupKey = String(rawX).trim();
      let sortKey = 0;

      if (isDateX) {
        const dt = tryParseDate(rawX);
        if (!dt) continue;
        // Group by YYYY-MM if span > 45 days for readable time-series trend, else YYYY-MM-DD
        const span = xColProfile?.dateRange?.spanDays ?? 0;
        groupKey = span > 45 ? dt.toISOString().slice(0, 7) : dt.toISOString().slice(0, 10);
        sortKey = dt.getTime();
      }

      const yNum = yAxis && aggMode !== 'count' ? tryParseNumeric(row[yAxis]) : 1;
      if (aggMode !== 'count' && yAxis && yNum === null) continue;

      const prev = groups.get(groupKey) ?? { sum: 0, count: 0, sortKey };
      prev.sum += yNum ?? 0;
      prev.count += 1;
      if (isDateX && prev.sortKey === 0) prev.sortKey = sortKey;
      groups.set(groupKey, prev);
      totalObs++;
    }

    let entries = Array.from(groups.entries()).map(([label, g]) => ({
      label,
      value: aggMode === 'count' ? g.count : aggMode === 'avg' ? g.sum / g.count : g.sum,
      sortKey: g.sortKey,
    }));

    if (isDateX) {
      entries.sort((a, b) => a.label.localeCompare(b.label));
    } else {
      entries.sort((a, b) => b.value - a.value);
      const maxSlices = chartType === 'pie' || chartType === 'doughnut' ? 8 : 15;
      entries = entries.slice(0, maxSlices);
    }

    return {
      labels: entries.map((e) => e.label),
      values: entries.map((e) => Number(e.value.toFixed(2))),
      totalObs,
    };
  }, [suitability.valid, xAxis, yAxis, aggMode, dataset.rows, columns, chartType]);

  // Histogram bins
  const histogramData = useMemo(() => {
    if (chartType !== 'histogram' || !xAxis) return { labels: [], counts: [], totalObs: 0 };
    const nums = dataset.rows
      .map((r) => tryParseNumeric(r[xAxis]))
      .filter((v): v is number => v !== null);
    if (nums.length === 0) return { labels: [], counts: [], totalObs: 0 };

    const min = Math.min(...nums);
    const max = Math.max(...nums);
    if (min === max) {
      return { labels: [`${min}`], counts: [nums.length], totalObs: nums.length };
    }

    const binCount = Math.min(16, Math.max(6, Math.ceil(Math.log2(nums.length) + 1)));
    const step = (max - min) / binCount;
    const counts = new Array<number>(binCount).fill(0);

    for (const v of nums) {
      const idx = Math.min(binCount - 1, Math.floor((v - min) / step));
      counts[idx]++;
    }

    const labels = counts.map((_, i) => {
      const lo = min + i * step;
      const hi = lo + step;
      const fmt = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(1));
      return `${fmt(lo)}–${fmt(hi)}`;
    });

    return { labels, counts, totalObs: nums.length };
  }, [chartType, xAxis, dataset.rows]);

  // Scatter points
  const scatterData = useMemo(() => {
    if (chartType !== 'scatter' || !xAxis || !yAxis) return [];
    const pts: { x: number; y: number }[] = [];
    for (const row of dataset.rows) {
      const x = tryParseNumeric(row[xAxis]);
      const y = tryParseNumeric(row[yAxis]);
      if (x !== null && y !== null) {
        pts.push({ x, y });
      }
    }
    return pts.slice(0, 1500); // Safety cap for canvas rendering responsiveness
  }, [chartType, xAxis, yAxis, dataset.rows]);

  // Box Plot groups
  const boxPlotGroups = useMemo(() => {
    if (chartType !== 'boxplot' || !yAxis) return [];
    if (!xAxis || xAxis === '__none__') {
      const vals = dataset.rows
        .map((r) => tryParseNumeric(r[yAxis]))
        .filter((v): v is number => v !== null);
      return [{ label: yAxis, values: vals }];
    }
    const map = new Map<string, number[]>();
    for (const row of dataset.rows) {
      const grp = row[xAxis];
      const num = tryParseNumeric(row[yAxis]);
      if (grp === null || grp === undefined || String(grp).trim() === '' || num === null) continue;
      const key = String(grp).trim();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(num);
    }
    return Array.from(map.entries())
      .map(([label, values]) => ({ label, values }))
      .sort((a, b) => b.values.length - a.values.length)
      .slice(0, 10);
  }, [chartType, xAxis, yAxis, dataset.rows]);

  const commonCartesianOptions: ChartOptions<'bar' | 'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        titleFont: { family: 'Plus Jakarta Sans', size: 12 },
        bodyFont: { family: 'JetBrains Mono', size: 12 },
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#475569', font: { family: 'DM Sans', size: 11 } },
      },
      y: {
        grid: { color: '#f1f5f9' },
        ticks: { color: '#475569', font: { family: 'JetBrains Mono', size: 11 } },
      },
    },
  };

  // Determine suitable options per dropdown
  const xAxisOptions = useMemo(() => {
    if (chartType === 'histogram' || chartType === 'scatter') return numericCols;
    if (chartType === 'line' || chartType === 'area') return [...dateCols, ...categoricalCols];
    if (chartType === 'boxplot') return ['__none__', ...categoricalCols];
    return [...categoricalCols, ...dateCols];
  }, [chartType, numericCols, dateCols, categoricalCols]);

  const yAxisOptions = useMemo(() => {
    if (chartType === 'histogram' || chartType === 'heatmap') return [];
    return numericCols;
  }, [chartType, numericCols]);

  const yLabelText =
    aggMode === 'count' ? 'Record Count' : yAxis ? `${aggMode === 'avg' ? 'Avg' : 'Total'} ${yAxis}` : 'Count';

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* Chart Type */}
          <div>
            <label htmlFor="chart-type-select" className="mb-1.5 block text-xs font-medium text-slate-600">
              Visualization Type
            </label>
            <select
              id="chart-type-select"
              value={chartType}
              onChange={(e) => setChartType(e.target.value as ChartKind)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
            >
              {CHART_TYPES.map((ct) => (
                <option key={ct.id} value={ct.id}>
                  {ct.label}
                </option>
              ))}
            </select>
          </div>

          {/* X-Axis */}
          {chartType !== 'heatmap' && (
            <div>
              <label htmlFor="x-axis-select" className="mb-1.5 block text-xs font-medium text-slate-600">
                {chartType === 'histogram'
                  ? 'Numeric Column'
                  : chartType === 'boxplot'
                  ? 'Group By (Optional Category)'
                  : chartType === 'pie' || chartType === 'doughnut'
                  ? 'Category Column'
                  : 'X-Axis Column'}
              </label>
              <select
                id="x-axis-select"
                value={xAxis}
                onChange={(e) => setXAxis(e.target.value)}
                disabled={xAxisOptions.length === 0}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none disabled:opacity-50"
              >
                {xAxisOptions.length === 0 && <option value="">No compatible column</option>}
                {xAxisOptions.map((col) => (
                  <option key={col} value={col}>
                    {col === '__none__' ? 'Overall (No Grouping)' : col}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Y-Axis */}
          {chartType !== 'heatmap' && chartType !== 'histogram' && (
            <div>
              <label htmlFor="y-axis-select" className="mb-1.5 block text-xs font-medium text-slate-600">
                {chartType === 'boxplot' ? 'Numeric Distribution Column' : 'Y-Axis Metric'}
              </label>
              <select
                id="y-axis-select"
                value={yAxis}
                onChange={(e) => setYAxis(e.target.value)}
                disabled={yAxisOptions.length === 0 || (aggMode === 'count' && chartType !== 'scatter' && chartType !== 'boxplot')}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none disabled:opacity-50"
              >
                {yAxisOptions.length === 0 && <option value="">No numeric column</option>}
                {yAxisOptions.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Aggregation selector for aggregated charts */}
          {(chartType === 'bar' ||
            chartType === 'line' ||
            chartType === 'area' ||
            chartType === 'pie' ||
            chartType === 'doughnut') && (
            <div>
              <label htmlFor="agg-select" className="mb-1.5 block text-xs font-medium text-slate-600">
                Aggregation Method
              </label>
              <select
                id="agg-select"
                value={aggMode}
                onChange={(e) => setAggMode(e.target.value as AggMode)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
              >
                {numericCols.length > 0 && <option value="sum">Sum of Metric</option>}
                {numericCols.length > 0 && <option value="avg">Average of Metric</option>}
                <option value="count">Record Count</option>
              </select>
            </div>
          )}
        </div>

        {/* Chart Type Quick Selector Strip */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {CHART_TYPES.map((ct) => {
            const active = chartType === ct.id;
            return (
              <button
                key={ct.id}
                type="button"
                onClick={() => setChartType(ct.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-violet-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {ct.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chart Viewport */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {CHART_TYPES.find((c) => c.id === chartType)?.label}
              {chartType === 'heatmap'
                ? ' · Numeric Feature Correlations'
                : chartType === 'histogram' && xAxis
                ? ` · ${xAxis}`
                : chartType === 'boxplot' && yAxis
                ? ` · ${yAxis}${xAxis && xAxis !== '__none__' ? ` by ${xAxis}` : ''}`
                : xAxis
                ? ` · ${yLabelText} by ${xAxis}`
                : ''}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Rendered live from {dataset.fileName} ({dataset.profile.totalRecords.toLocaleString()} records)
            </p>
          </div>
          <div className="text-xs text-slate-500">
            {CHART_TYPES.find((c) => c.id === chartType)?.requirement}
          </div>
        </div>

        {!suitability.valid ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-amber-200 bg-amber-50/70 px-6 py-12 text-center">
            <AlertCircle className="mb-3 h-8 w-8 text-amber-600" />
            <h4 className="text-sm font-semibold text-slate-900">Chart Not Suitable for Current Dataset</h4>
            <p className="mt-1.5 max-w-lg text-sm text-slate-600">{suitability.reason}</p>
          </div>
        ) : (
          <div className="min-h-[380px]">
            {chartType === 'bar' && (
              <div className="h-[380px]">
                <Bar
                  data={{
                    labels: aggregatedSeries.labels,
                    datasets: [
                      {
                        label: yLabelText,
                        data: aggregatedSeries.values,
                        backgroundColor: '#6d28d9',
                        hoverBackgroundColor: '#4c1d95',
                        borderRadius: 6,
                        maxBarThickness: 48,
                      },
                    ],
                  }}
                  options={commonCartesianOptions as ChartOptions<'bar'>}
                />
              </div>
            )}

            {(chartType === 'line' || chartType === 'area') && (
              <div className="h-[380px]">
                <Line
                  data={{
                    labels: aggregatedSeries.labels,
                    datasets: [
                      {
                        label: yLabelText,
                        data: aggregatedSeries.values,
                        borderColor: '#5b21b6',
                        backgroundColor:
                          chartType === 'area' ? 'rgba(124, 58, 237, 0.16)' : 'rgba(91, 33, 182, 0.9)',
                        fill: chartType === 'area',
                        tension: 0.28,
                        pointRadius: 4,
                        pointBackgroundColor: '#2563eb',
                        pointBorderColor: '#ffffff',
                        pointBorderWidth: 1.5,
                      },
                    ],
                  }}
                  options={commonCartesianOptions as ChartOptions<'line'>}
                />
              </div>
            )}

            {chartType === 'pie' && (
              <div className="mx-auto h-[380px] max-w-xl">
                <Pie
                  data={{
                    labels: aggregatedSeries.labels,
                    datasets: [
                      {
                        label: yLabelText,
                        data: aggregatedSeries.values,
                        backgroundColor: aggregatedSeries.labels.map((_, i) => PALETTE[i % PALETTE.length]),
                        borderColor: '#ffffff',
                        borderWidth: 2,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { position: 'right', labels: { font: { family: 'DM Sans', size: 12 }, boxWidth: 12 } },
                    },
                  }}
                />
              </div>
            )}

            {chartType === 'doughnut' && (
              <div className="mx-auto h-[380px] max-w-xl">
                <Doughnut
                  data={{
                    labels: aggregatedSeries.labels,
                    datasets: [
                      {
                        label: yLabelText,
                        data: aggregatedSeries.values,
                        backgroundColor: aggregatedSeries.labels.map((_, i) => PALETTE[i % PALETTE.length]),
                        borderColor: '#ffffff',
                        borderWidth: 2,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '62%',
                    plugins: {
                      legend: { position: 'right', labels: { font: { family: 'DM Sans', size: 12 }, boxWidth: 12 } },
                    },
                  }}
                />
              </div>
            )}

            {chartType === 'histogram' && (
              <div className="h-[380px]">
                <Bar
                  data={{
                    labels: histogramData.labels,
                    datasets: [
                      {
                        label: 'Frequency',
                        data: histogramData.counts,
                        backgroundColor: '#2563eb',
                        hoverBackgroundColor: '#1d4ed8',
                        borderRadius: 4,
                        barPercentage: 0.96,
                        categoryPercentage: 0.96,
                      },
                    ],
                  }}
                  options={commonCartesianOptions as ChartOptions<'bar'>}
                />
              </div>
            )}

            {chartType === 'scatter' && (
              <div className="h-[380px]">
                <Scatter
                  data={{
                    datasets: [
                      {
                        label: `${xAxis} vs ${yAxis}`,
                        data: scatterData,
                        backgroundColor: 'rgba(109, 40, 217, 0.72)',
                        borderColor: '#4c1d95',
                        pointRadius: 5,
                        pointHoverRadius: 7,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                    },
                    scales: {
                      x: {
                        title: { display: true, text: xAxis, color: '#334155', font: { family: 'DM Sans', size: 12 } },
                        grid: { color: '#f1f5f9' },
                        ticks: { font: { family: 'JetBrains Mono', size: 11 } },
                      },
                      y: {
                        title: { display: true, text: yAxis, color: '#334155', font: { family: 'DM Sans', size: 12 } },
                        grid: { color: '#f1f5f9' },
                        ticks: { font: { family: 'JetBrains Mono', size: 11 } },
                      },
                    },
                  }}
                />
              </div>
            )}

            {chartType === 'boxplot' && <BoxPlotChart groups={boxPlotGroups} metricLabel={yAxis} />}

            {chartType === 'heatmap' && (
              <CorrelationHeatmap
                columns={dataset.profile.correlationMatrix.columns}
                values={dataset.profile.correlationMatrix.values}
              />
            )}
          </div>
        )}

        {/* Live Data Grounding Note */}
        {suitability.valid && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-violet-600" />
              <span>
                {chartType === 'heatmap'
                  ? `Showing Pearson correlation across ${dataset.profile.correlationMatrix.columns.length} numeric columns.`
                  : chartType === 'scatter'
                  ? `Plotted ${scatterData.length.toLocaleString()} paired numeric records.`
                  : chartType === 'histogram'
                  ? `Binned ${histogramData.totalObs.toLocaleString()} valid numeric values.`
                  : chartType === 'boxplot'
                  ? `Showing quartiles, median, whiskers (1.5×IQR), and statistical outliers.`
                  : `Aggregated ${aggregatedSeries.totalObs.toLocaleString()} non-null records across ${aggregatedSeries.labels.length} group(s).`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <BarChart3 className="h-3.5 w-3.5 text-slate-400" />
              <span>{dataset.isSampleDataset ? 'Synthetic Sample Dataset' : 'Uploaded Dataset'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
