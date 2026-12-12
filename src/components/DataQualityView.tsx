import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { ParsedDataset, QualityCategory, QualitySeverity } from '../types/analytics';

interface DataQualityViewProps {
  dataset: ParsedDataset;
}

const CATEGORIES: Array<'all' | QualityCategory> = [
  'all',
  'Missing Values',
  'Duplicate Records',
  'Constant Column',
  'Incorrect Data Type',
  'Numeric Outliers (IQR)',
  'Invalid or Inconsistent Values',
];

export const DataQualityView: React.FC<DataQualityViewProps> = ({ dataset }) => {
  const { qualityIssues } = dataset.profile;
  const [severityFilter, setSeverityFilter] = useState<'all' | QualitySeverity>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | QualityCategory>('all');

  const countsBySeverity = useMemo(() => {
    return {
      high: qualityIssues.filter((q) => q.severity === 'high').length,
      medium: qualityIssues.filter((q) => q.severity === 'medium').length,
      low: qualityIssues.filter((q) => q.severity === 'low').length,
    };
  }, [qualityIssues]);

  const filteredIssues = useMemo(() => {
    return qualityIssues.filter((issue) => {
      const matchSev = severityFilter === 'all' || issue.severity === severityFilter;
      const matchCat = categoryFilter === 'all' || issue.category === categoryFilter;
      return matchSev && matchCat;
    });
  }, [qualityIssues, severityFilter, categoryFilter]);

  const renderSeverityLabel = (severity: QualitySeverity) => {
    if (severity === 'high') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
          <ShieldAlert className="h-3.5 w-3.5" />
          High Priority
        </span>
      );
    }
    if (severity === 'medium') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <AlertTriangle className="h-3.5 w-3.5" />
          Medium Priority
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
        <Info className="h-3.5 w-3.5" />
        Low Priority
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Quality Overview Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Issues Detected</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {qualityIssues.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Automated rule &amp; IQR scan</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">High Severity</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-rose-700">
            {countsBySeverity.high}
          </p>
          <p className="mt-1 text-xs text-slate-500">Fix before modeling</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Medium Severity</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-amber-700">
            {countsBySeverity.medium}
          </p>
          <p className="mt-1 text-xs text-slate-500">Outliers, duplicates, missingness</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Low Severity</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-blue-700">
            {countsBySeverity.low}
          </p>
          <p className="mt-1 text-xs text-slate-500">Minor normalization items</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['all', 'high', 'medium', 'low'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                severityFilter === sev ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sev === 'all' ? 'All Severities' : `${sev} (${countsBySeverity[sev]})`}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="quality-category-filter" className="sr-only">
            Filter by Issue Category
          </label>
          <select
            id="quality-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | QualityCategory)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-violet-600 focus:bg-white focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Issue Categories' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Issue Table / Cards */}
      {filteredIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
          <CheckCircle2 className="h-9 w-9 text-emerald-600" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            {qualityIssues.length === 0
              ? 'No Data Quality Issues Detected'
              : 'No Issues Match Current Filters'}
          </h3>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            {qualityIssues.length === 0
              ? 'All scanned columns passed missingness, duplicate, constant-variance, type consistency, and IQR outlier checks.'
              : 'Adjust the severity or category filters above to inspect other detected issues.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
          {filteredIssues.map((issue) => (
            <div key={issue.id} className="p-5 transition-colors hover:bg-slate-50/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {renderSeverityLabel(issue.severity)}
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-semibold text-slate-900">{issue.category}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-violet-800">{issue.column}</span>
                </div>

                <div className="font-mono text-xs tabular-nums text-slate-600">
                  {issue.affectedCount.toLocaleString()} affected ({issue.affectedPercentage.toFixed(1)}%)
                </div>
              </div>

              <p className="mt-2 text-sm text-slate-800">{issue.description}</p>

              {issue.examples && issue.examples.length > 0 && (
                <p className="mt-1.5 font-mono text-xs text-slate-500">
                  Observed samples: {issue.examples.join(' · ')}
                </p>
              )}

              <div className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Preprocessing Suggestion: </span>
                {issue.suggestion}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
