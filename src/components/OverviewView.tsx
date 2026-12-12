import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Database,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { AIAnalysisResult, NavSection, ParsedDataset } from '../types/analytics';

interface OverviewViewProps {
  dataset: ParsedDataset | null;
  aiAnalysis: AIAnalysisResult | null;
  isGeneratingAI: boolean;
  onNavigate: (section: NavSection) => void;
  onGenerateAI: () => void;
  onLoadSample: () => void;
  onDownloadSample: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  dataset,
  aiAnalysis,
  isGeneratingAI,
  onNavigate,
  onGenerateAI,
  onLoadSample,
  onDownloadSample,
}) => {
  if (!dataset) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wide text-violet-700">
              MBA Entrepreneurship &amp; Innovation Analytics Workbench
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Turn raw retail &amp; e-commerce datasets into validated analytical strategy
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Upload any CSV or Excel workbook to run automated schema profiling, IQR outlier and quality diagnostics,
              nine interactive data visualizations, and Gemini-powered machine learning and business intelligence
              recommendations grounded strictly in your uploaded records.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-800"
              >
                <Upload className="h-4 w-4" />
                Upload CSV or Excel
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <FileSpreadsheet className="h-4 w-4 text-violet-700" />
                Load Synthetic Sample (120 Rows)
              </button>
              <button
                type="button"
                onClick={onDownloadSample}
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <Download className="h-4 w-4" />
                Download Sample CSV
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <Database className="h-5 w-5 text-violet-700" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">1. Automatic Data Profiling</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Infers numeric, categorical, date, and text columns alongside mean, median, standard deviation, and
              missing-value distributions.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">2. Quality &amp; IQR Outlier Audits</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Detects duplicates, constant columns, mixed data types, casing inconsistencies, and 1.5×IQR outliers
              with practical preprocessing advice.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <BrainCircuit className="h-5 w-5 text-purple-800" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">3. Dynamic Gemini ML Advisory</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Evaluates your actual schema to recommend feasible business objectives, ranked ML algorithms, statistical
              methods, and retail insights.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { profile } = dataset;
  const completeness = (100 - profile.missingCellPercentage).toFixed(1);
  const { retailSignals } = profile;

  return (
    <div className="space-y-6">
      {/* Context Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-violet-700">
              {dataset.isSampleDataset ? 'Synthetic Sample Dataset' : 'Uploaded Dataset'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{profile.fileName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{(profile.fileSizeBytes / 1024).toFixed(1)} KB</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">Executive Dataset Summary</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <BarChart3 className="h-3.5 w-3.5 text-blue-600" />
            Open Visual Explorer
          </button>
          <button
            type="button"
            onClick={onGenerateAI}
            disabled={isGeneratingAI}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isGeneratingAI ? 'Running AI Analysis...' : aiAnalysis ? 'Refresh AI Analysis' : 'Generate AI Analysis'}
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Records</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {profile.totalRecords.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{profile.duplicateRecordCount}</span> duplicate row(s)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Columns</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {profile.totalColumns}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {profile.numericColumnCount} num · {profile.categoricalColumnCount} cat · {profile.dateColumnCount} date
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Data Completeness</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">{completeness}%</p>
          <p className="mt-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{profile.totalMissingCells}</span> missing cells
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Quality Observations</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {profile.qualityIssues.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => onNavigate('quality')}
              className="font-medium text-violet-700 hover:underline"
            >
              Inspect preprocessing plan
            </button>
          </p>
        </div>
      </div>

      {/* Retail Signals Row (only rendered when matching columns exist in uploaded file) */}
      {(retailSignals.totalRevenue !== undefined ||
        retailSignals.totalUnits !== undefined ||
        retailSignals.repeatRate !== undefined ||
        retailSignals.avgRating !== undefined) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {retailSignals.totalRevenue !== undefined && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">
                Sum of {retailSignals.revenueColumn}
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-violet-900">
                {retailSignals.totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </p>
              {retailSignals.avgOrderValue !== undefined && (
                <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
                  Avg per row: {retailSignals.avgOrderValue.toFixed(2)}
                </p>
              )}
            </div>
          )}

          {retailSignals.totalUnits !== undefined && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">
                Total {retailSignals.quantityColumn}
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {retailSignals.totalUnits.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-500">Aggregated across valid rows</p>
            </div>
          )}

          {retailSignals.repeatRate !== undefined && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">
                Repeat Rate ({retailSignals.repeatColumn})
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-blue-700">
                {retailSignals.repeatRate.toFixed(1)}%
              </p>
              <p className="mt-1 text-xs text-slate-500">Observed repeat share</p>
            </div>
          )}

          {retailSignals.avgRating !== undefined && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-medium text-slate-500">
                Mean {retailSignals.ratingColumn}
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {retailSignals.avgRating.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Customer rating average</p>
            </div>
          )}
        </div>
      )}

      {/* Two-Column Detail: Top Categories / Schema + AI Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category or Column Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              {retailSignals.topCategories && retailSignals.topCategories.length > 0
                ? `Top Groups · ${retailSignals.categoryColumn}`
                : 'Column Inventory'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('profiling')}
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
            >
              Full Profiling <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {retailSignals.topCategories && retailSignals.topCategories.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 font-medium">{retailSignals.categoryColumn}</th>
                    <th className="py-2 text-right font-medium">Records</th>
                    {retailSignals.revenueColumn && (
                      <th className="py-2 text-right font-medium">{retailSignals.revenueColumn}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {retailSignals.topCategories.slice(0, 6).map((cat) => (
                    <tr key={cat.name} className="hover:bg-slate-50/70">
                      <td className="py-2.5 font-medium text-slate-800">{cat.name}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {cat.count.toLocaleString()}
                      </td>
                      {retailSignals.revenueColumn && (
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                          {cat.revenue !== undefined
                            ? cat.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })
                            : '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {profile.columns.slice(0, 7).map((col) => (
                <div key={col.name} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-medium text-slate-800">{col.name}</span>
                  <span className="font-mono text-slate-500">
                    {col.inferredType} · {col.uniqueCount} unique
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Advisory Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Gemini AI Advisory Status</h3>
            {aiAnalysis && (
              <button
                type="button"
                onClick={() => onNavigate('ai-recommendations')}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
              >
                View Objectives <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {aiAnalysis ? (
            <div className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-slate-600">{aiAnalysis.executiveSummary}</p>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-slate-500">
                  Identified Objectives ({aiAnalysis.objectives.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {aiAnalysis.objectives.slice(0, 4).map((obj) => (
                    <li key={obj.businessObjective} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{obj.businessObjective}</span>
                      <span className="font-mono text-violet-700">{obj.bestSuitedAlgorithm}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-5">
              <p className="text-xs leading-relaxed text-slate-600">
                Run <strong>Generate AI Analysis</strong> to have Gemini evaluate your exact column schema, statistical
                summaries, and data quality alerts to recommend suitable ML objectives, ranked algorithms, and retail
                strategy insights.
              </p>
              <button
                type="button"
                onClick={onGenerateAI}
                disabled={isGeneratingAI}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isGeneratingAI ? 'Analyzing Dataset...' : 'Generate AI Analysis'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
