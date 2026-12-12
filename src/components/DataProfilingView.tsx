import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { InferredColumnType, ParsedDataset } from '../types/analytics';

interface DataProfilingViewProps {
  dataset: ParsedDataset;
}

export const DataProfilingView: React.FC<DataProfilingViewProps> = ({ dataset }) => {
  const { profile } = dataset;
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | InferredColumnType>('all');

  const filteredColumns = useMemo(() => {
    return profile.columns.filter((col) => {
      const matchesType = typeFilter === 'all' || col.inferredType === typeFilter;
      const matchesSearch = col.name.toLowerCase().includes(search.toLowerCase().trim());
      return matchesType && matchesSearch;
    });
  }, [profile.columns, search, typeFilter]);

  const numericColumns = useMemo(
    () => filteredColumns.filter((c) => c.inferredType === 'numeric' && c.numericStats),
    [filteredColumns]
  );

  const categoricalOrDateColumns = useMemo(
    () => filteredColumns.filter((c) => c.inferredType !== 'numeric'),
    [filteredColumns]
  );

  const fmt = (n: number) =>
    Math.abs(n) >= 1000
      ? n.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : n.toFixed(2).replace(/\.00$/, '');

  return (
    <div className="space-y-6">
      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Records</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
            {profile.totalRecords.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total Columns</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
            {profile.totalColumns}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Numeric</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-violet-800">
            {profile.numericColumnCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Categorical</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-blue-700">
            {profile.categoricalColumnCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Date Columns</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
            {profile.dateColumnCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Missing Values</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-amber-700">
            {profile.totalMissingCells.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Duplicates</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-rose-700">
            {profile.duplicateRecordCount.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter columns by name..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['all', 'numeric', 'categorical', 'date', 'text'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                typeFilter === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Descriptive Statistics for Numeric Columns */}
      {numericColumns.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Numeric Descriptive Statistics</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Computed across all non-null observations using sample standard deviation and Tukey IQR bounds.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Column</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Valid</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Missing</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Unique</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Mean</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Median</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Min</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Max</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Std Dev</th>
                  <th className="py-2.5 text-right font-medium">IQR Outliers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {numericColumns.map((col) => {
                  const s = col.numericStats!;
                  return (
                    <tr key={col.name} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{col.name}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-700">
                        {s.count.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">
                        {col.missingCount}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">
                        {col.uniqueCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-900">{fmt(s.mean)}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-violet-800">{fmt(s.median)}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">{fmt(s.min)}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">{fmt(s.max)}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-600">{fmt(s.stdDev)}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-800">{s.outlierCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Categorical, Date, and Text Columns Profile */}
      {categoricalOrDateColumns.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Categorical, Date &amp; Text Column Profiles</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Cardinality, missingness, date ranges, and top observed values.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Column</th>
                  <th className="py-2.5 pr-4 font-medium">Type</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Unique</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Missing</th>
                  <th className="py-2.5 font-medium">Distribution / Range Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoricalOrDateColumns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{col.name}</td>
                    <td className="py-2.5 pr-4 font-mono capitalize text-blue-700">{col.inferredType}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                      {col.uniqueCount.toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-600">
                      {col.missingCount} ({col.missingPercentage.toFixed(1)}%)
                    </td>
                    <td className="py-2.5 text-slate-600">
                      {col.dateRange ? (
                        <span className="font-mono tabular-nums">
                          {col.dateRange.minDate} to {col.dateRange.maxDate} ({col.dateRange.spanDays} days)
                        </span>
                      ) : col.topCategories && col.topCategories.length > 0 ? (
                        <span>
                          {col.topCategories
                            .slice(0, 3)
                            .map((tc) => `${tc.value} (${tc.percentage.toFixed(0)}%)`)
                            .join(' · ')}
                        </span>
                      ) : (
                        <span>{col.sampleValues.slice(0, 3).join(' · ') || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
