import React, { useState } from 'react';
import { AlertCircle, BrainCircuit, CheckCircle2, Info, Loader2, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, ParsedDataset } from '../types/analytics';

interface AIRecommendationsViewProps {
  dataset: ParsedDataset;
  aiAnalysis: AIAnalysisResult | null;
  isGenerating: boolean;
  error: string | null;
  onGenerateAI: () => void;
}

export const AIRecommendationsView: React.FC<AIRecommendationsViewProps> = ({
  dataset,
  aiAnalysis,
  isGenerating,
  error,
  onGenerateAI,
}) => {
  const [selectedObjectiveIdx, setSelectedObjectiveIdx] = useState(0);

  const activeObjective =
    aiAnalysis && aiAnalysis.objectives.length > 0
      ? aiAnalysis.objectives[Math.min(selectedObjectiveIdx, aiAnalysis.objectives.length - 1)]
      : null;

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            AI-Powered Machine Learning &amp; Analytics Advisor
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Evaluates {dataset.fileName} ({dataset.profile.totalRecords.toLocaleString()} records ×{' '}
            {dataset.profile.totalColumns} columns) via Google Gemini API to identify feasible analytical objectives
            and rank algorithms dynamically.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerateAI}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-60"
        >
          {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {isGenerating ? 'Generating AI Analysis...' : 'Generate AI Analysis'}
        </button>
      </div>

      {/* Real API Error Display (Never masked with fake outputs) */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <h3 className="font-semibold">AI Analysis Request Failed</h3>
            <p className="mt-1 text-xs leading-relaxed text-rose-800">{error}</p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isGenerating && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-violet-700" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Inspecting dataset schema, descriptive stats, and sample records...
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Sending profiled metadata securely to the server-side Gemini endpoint.
              </p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      )}

      {/* Empty State before running */}
      {!isGenerating && !aiAnalysis && !error && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-xs">
          <BrainCircuit className="h-10 w-10 text-violet-700" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">Ready to Analyze {dataset.fileName}</h3>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-slate-600">
            Click <strong>Generate AI Analysis</strong> above to send your dataset&apos;s column types, descriptive
            statistics, detected quality issues, correlations, and 15 sample rows to Gemini for dynamic objective
            scoping, algorithm ranking, and retail strategy insights.
          </p>
          <button
            type="button"
            onClick={onGenerateAI}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-800"
          >
            <Sparkles className="h-4 w-4" />
            Generate AI Analysis
          </button>
        </div>
      )}

      {/* Populated Gemini Recommendations */}
      {!isGenerating && aiAnalysis && (
        <>
          {/* Explicit Advisory Disclaimer */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4 text-xs text-slate-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <div>
              <span className="font-semibold text-slate-900">Advisory Notice: </span>
              {aiAnalysis.scoreDisclaimer}
            </div>
          </div>

          {/* Executive Summary & Preprocessing Roadmap */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-900">Executive Assessment</span>
                <span className="font-mono">
                  {aiAnalysis.modelUsed} · {new Date(aiAnalysis.generatedAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{aiAnalysis.executiveSummary}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="text-xs font-semibold text-slate-900">Recommended Preprocessing Roadmap</h3>
              <ol className="mt-3 space-y-2 text-xs text-slate-700">
                {aiAnalysis.preprocessingRoadmap.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono font-semibold text-violet-700">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Objective Selector Tabs */}
          {aiAnalysis.objectives.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {aiAnalysis.objectives.map((obj, idx) => {
                  const isActive = idx === Math.min(selectedObjectiveIdx, aiAnalysis.objectives.length - 1);
                  return (
                    <button
                      key={obj.businessObjective}
                      type="button"
                      onClick={() => setSelectedObjectiveIdx(idx)}
                      className={`rounded-lg border px-4 py-2 text-left text-xs transition-colors ${
                        isActive
                          ? 'border-violet-700 bg-violet-700 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-semibold">{obj.businessObjective}</div>
                      <div className={`mt-0.5 text-[11px] ${isActive ? 'text-violet-100' : 'text-slate-500'}`}>
                        {obj.category}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeObjective && (
                <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                  {/* Objective Header */}
                  <div className="border-b border-slate-100 pb-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-violet-700">{activeObjective.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>Best Suited: {activeObjective.bestSuitedAlgorithm}</span>
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">{activeObjective.businessObjective}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {activeObjective.analyticalApproach}
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg bg-slate-50 p-4 text-xs md:grid-cols-2">
                      <div>
                        <p className="font-medium text-slate-500">Target Variable</p>
                        <p className="mt-1 font-mono font-semibold text-slate-900">
                          {activeObjective.targetVariable}
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-slate-500">Input Variables ({activeObjective.inputVariables.length})</p>
                        <p className="mt-1 font-mono text-slate-800">
                          {activeObjective.inputVariables.join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Ranked Algorithms Table */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">
                        Ranked Machine Learning &amp; Statistical Algorithms
                      </h4>
                      <span className="text-xs text-slate-500">
                        Suitability Score (1–100 Advisory Index, Not Model Accuracy)
                      </span>
                    </div>

                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pr-3 font-medium">Rank</th>
                            <th className="py-2.5 pr-4 font-medium">Algorithm</th>
                            <th className="py-2.5 pr-4 font-medium">Family</th>
                            <th className="py-2.5 pr-4 text-right font-medium">Suitability</th>
                            <th className="py-2.5 font-medium">Reason for Ranking &amp; Trade-offs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeObjective.rankedAlgorithms
                            .slice()
                            .sort((a, b) => a.rank - b.rank)
                            .map((alg) => (
                              <tr key={`${alg.rank}-${alg.algorithmName}`} className="align-top hover:bg-slate-50/60">
                                <td className="py-3 pr-3 font-mono font-semibold text-violet-700">#{alg.rank}</td>
                                <td className="py-3 pr-4 font-semibold text-slate-900">{alg.algorithmName}</td>
                                <td className="py-3 pr-4 text-slate-600">{alg.algorithmFamily}</td>
                                <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums text-blue-700">
                                  {alg.suitabilityScore}/100
                                </td>
                                <td className="py-3 text-slate-700">
                                  <p>{alg.reasonForRanking}</p>
                                  <p className="mt-1.5 text-[11px] text-slate-500">
                                    <strong className="text-emerald-700">Strengths:</strong> {alg.pros.join('; ')}
                                    {' · '}
                                    <strong className="text-amber-700">Watchouts:</strong> {alg.cons.join('; ')}
                                  </p>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Best-Suited Algorithm Justification */}
                  <div className="rounded-lg border border-violet-200 bg-violet-50/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-violet-900">
                      <CheckCircle2 className="h-4 w-4 text-violet-700" />
                      Best-Suited Algorithm: {activeObjective.bestSuitedAlgorithm}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {activeObjective.bestAlgorithmJustification}
                    </p>
                  </div>

                  {/* Details Grid: Preprocessing, Statistical Techniques, Applications, Outcomes, Limitations */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Preprocessing Requirements</h4>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                        {activeObjective.preprocessingRequirements.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Statistical Techniques &amp; Tests</h4>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                        {activeObjective.statisticalTechniques.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Business Applications</h4>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                        {activeObjective.businessApplications.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Expected Outcomes</h4>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                        {activeObjective.expectedOutcomes.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="md:col-span-2">
                      <h4 className="text-xs font-semibold text-slate-900">Limitations &amp; Analytical Risks</h4>
                      <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                        {activeObjective.limitations.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
