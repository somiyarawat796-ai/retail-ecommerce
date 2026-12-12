import React, { useMemo, useState } from 'react';
import { AlertCircle, Lightbulb, Loader2, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, ParsedDataset } from '../types/analytics';

interface BusinessInsightsViewProps {
  dataset: ParsedDataset;
  aiAnalysis: AIAnalysisResult | null;
  isGenerating: boolean;
  error: string | null;
  onGenerateAI: () => void;
}

export const BusinessInsightsView: React.FC<BusinessInsightsViewProps> = ({
  dataset,
  aiAnalysis,
  isGenerating,
  error,
  onGenerateAI,
}) => {
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'High' | 'Medium' | 'Low'>('all');
  const { retailSignals } = dataset.profile;

  const filteredInsights = useMemo(() => {
    if (!aiAnalysis) return [];
    if (priorityFilter === 'all') return aiAnalysis.businessInsights;
    return aiAnalysis.businessInsights.filter((ins) => ins.priority === priorityFilter);
  }, [aiAnalysis, priorityFilter]);

  return (
    <div className="space-y-6">
      {/* Grounded Empirical Retail Breakdown (Only computed from actual uploaded columns) */}
      {(retailSignals.topCategories || retailSignals.topCities) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {retailSignals.topCategories && retailSignals.topCategories.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Observed Category Performance ({retailSignals.categoryColumn})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Direct aggregation computed from {dataset.fileName}
              </p>

              <div className="mt-4 space-y-3">
                {(() => {
                  const maxMetric = Math.max(
                    ...retailSignals.topCategories!.map((c) => c.revenue ?? c.count),
                    1
                  );
                  return retailSignals.topCategories!.map((cat) => {
                    const metric = cat.revenue ?? cat.count;
                    const widthPct = Math.max(6, (metric / maxMetric) * 100);
                    return (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800">{cat.name}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {cat.count} orders
                            {cat.revenue !== undefined
                              ? ` · ${cat.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                              : ''}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-violet-700"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {retailSignals.topCities && retailSignals.topCities.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Regional Performance Breakdown ({retailSignals.cityColumn})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Top locations ranked by observed volume{retailSignals.revenueColumn ? ` & ${retailSignals.revenueColumn}` : ''}
              </p>

              <div className="mt-4 space-y-3">
                {(() => {
                  const maxMetric = Math.max(
                    ...retailSignals.topCities!.map((c) => c.revenue ?? c.count),
                    1
                  );
                  return retailSignals.topCities!.map((city) => {
                    const metric = city.revenue ?? city.count;
                    const widthPct = Math.max(6, (metric / maxMetric) * 100);
                    return (
                      <div key={city.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800">{city.name}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {city.count} orders
                            {city.revenue !== undefined
                              ? ` · ${city.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                              : ''}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Gemini Strategic Retail Insights */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              AI-Synthesized Retail &amp; E-Commerce Business Insights
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Evidence-backed findings across category performance, revenue drivers, repeat behavior, and regional
              demand supported by your uploaded data.
            </p>
          </div>

          <button
            type="button"
            onClick={onGenerateAI}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-60"
          >
            {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {isGenerating ? 'Analyzing...' : aiAnalysis ? 'Refresh Insights' : 'Generate AI Analysis'}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {!aiAnalysis && !isGenerating && !error && (
          <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
            <Lightbulb className="h-8 w-8 text-violet-700" />
            <h3 className="mt-2.5 text-sm font-semibold text-slate-900">Generate Dataset-Specific Business Insights</h3>
            <p className="mt-1 max-w-md text-xs text-slate-600">
              Run <strong>Generate AI Analysis</strong> to synthesize executive retail findings and strategic actions
              from {dataset.fileName}.
            </p>
          </div>
        )}

        {aiAnalysis && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['all', 'High', 'Medium', 'Low'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      priorityFilter === p ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p === 'all' ? 'All Priorities' : `${p} Priority`}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {filteredInsights.length} insight(s)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredInsights.map((ins, i) => (
                <div key={i} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-violet-700">{ins.dimension}</span>
                      <span
                        className={`font-semibold ${
                          ins.priority === 'High'
                            ? 'text-rose-700'
                            : ins.priority === 'Medium'
                            ? 'text-amber-700'
                            : 'text-blue-700'
                        }`}
                      >
                        {ins.priority} Priority
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-semibold text-slate-900">{ins.title}</h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">{ins.finding}</p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs">
                    <p className="text-slate-500">
                      <strong className="text-slate-700">Data Evidence:</strong> {ins.evidenceSummary}
                    </p>
                    <p className="rounded-md bg-slate-50 px-3 py-2 text-slate-800">
                      <strong className="text-violet-900">Recommended Action:</strong> {ins.recommendedAction}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
