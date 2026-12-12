import React from 'react';
import { CheckCircle2, FileDown, FileText, Sparkles } from 'lucide-react';
import type { AIAnalysisResult, ParsedDataset } from '../types/analytics';
import { buildMarkdownReport, downloadPdfReport } from '../utils/reportGenerator';

interface DownloadReportViewProps {
  dataset: ParsedDataset;
  aiAnalysis: AIAnalysisResult | null;
  isGeneratingAI: boolean;
  onGenerateAI: () => void;
}

export const DownloadReportView: React.FC<DownloadReportViewProps> = ({
  dataset,
  aiAnalysis,
  isGeneratingAI,
  onGenerateAI,
}) => {
  const handleDownloadMarkdown = () => {
    const md = buildMarkdownReport(dataset, aiAnalysis);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = dataset.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_');
    a.href = url;
    a.download = `${safeName}_AI_Analytics_Report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const includedSections = [
    { label: 'Dataset Overview & Schema Inventory', ready: true },
    { label: 'Descriptive Statistics & Numeric Profiling', ready: true },
    { label: 'Data-Quality Observations & Preprocessing Guidance', ready: true },
    { label: 'AI Analytical Objectives, Target & Input Variables', ready: Boolean(aiAnalysis) },
    { label: 'Ranked ML Algorithms, Best Algorithm & Justification', ready: Boolean(aiAnalysis) },
    { label: 'Statistical Techniques, Business Applications, Outcomes & Limitations', ready: Boolean(aiAnalysis) },
    { label: 'Retail & E-Commerce Business Insights', ready: Boolean(aiAnalysis) },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-base font-semibold text-slate-900">Export Complete AI Analytics Advisory Report</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Download a presentation-ready PDF or structured Markdown report summarizing{' '}
              <strong>{dataset.fileName}</strong>, including descriptive statistics, quality diagnostics, machine
              learning recommendations, and retail business insights.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => downloadPdfReport(dataset, aiAnalysis)}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-800"
            >
              <FileDown className="h-4 w-4" />
              Download PDF Report
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <FileText className="h-4 w-4 text-blue-600" />
              Download Markdown (.md)
            </button>
          </div>
        </div>

        {!aiAnalysis && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            <span>
              AI Recommendations have not been generated yet. You can export profiling &amp; quality findings now, or
              run Gemini AI Analysis first to include ML algorithms and insights.
            </span>
            <button
              type="button"
              onClick={onGenerateAI}
              disabled={isGeneratingAI}
              className="inline-flex items-center gap-1.5 rounded-md bg-violet-700 px-3 py-1.5 font-semibold text-white hover:bg-violet-800 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isGeneratingAI ? 'Running AI Analysis...' : 'Generate AI Analysis First'}
            </button>
          </div>
        )}
      </div>

      {/* Report Contents Checklist */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Included Report Sections</h3>
        <div className="mt-4 divide-y divide-slate-100">
          {includedSections.map((sec) => (
            <div key={sec.label} className="flex items-center justify-between py-3 text-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2
                  className={`h-4 w-4 ${sec.ready ? 'text-emerald-600' : 'text-slate-300'}`}
                />
                <span className={sec.ready ? 'font-medium text-slate-800' : 'text-slate-400'}>{sec.label}</span>
              </div>
              <span className={`font-mono ${sec.ready ? 'text-emerald-700' : 'text-amber-600'}`}>
                {sec.ready ? 'Ready' : 'Requires AI Analysis'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
