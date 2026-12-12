import React, { useCallback, useState } from 'react';
import {
  BarChart3,
  BrainCircuit,
  Database,
  FileDown,
  FileSpreadsheet,
  LayoutDashboard,
  Lightbulb,
  Menu,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { AIAnalysisResult, NavSection, ParsedDataset } from './types/analytics';
import { parseCsvString, parseUploadedFile } from './utils/datasetParser';
import { generateSyntheticSampleCSV, SAMPLE_DATASET_FILENAME } from './utils/sampleDataset';
import { OverviewView } from './components/OverviewView';
import { UploadDatasetView } from './components/UploadDatasetView';
import { DataProfilingView } from './components/DataProfilingView';
import { DataQualityView } from './components/DataQualityView';
import { VisualExplorerView } from './components/VisualExplorerView';
import { AIRecommendationsView } from './components/AIRecommendationsView';
import { BusinessInsightsView } from './components/BusinessInsightsView';
import { DownloadReportView } from './components/DownloadReportView';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Dataset', icon: Upload },
  { id: 'profiling', label: 'Data Profiling', icon: Database },
  { id: 'quality', label: 'Data Quality', icon: ShieldCheck },
  { id: 'explorer', label: 'Visual Explorer', icon: BarChart3 },
  { id: 'ai-recommendations', label: 'AI Recommendations', icon: BrainCircuit },
  { id: 'insights', label: 'Business Insights', icon: Lightbulb },
  { id: 'report', label: 'Download Report', icon: FileDown },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleFileSelected = useCallback(async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    setAiAnalysis(null);
    setAiError(null);

    try {
      const parsed = await parseUploadedFile(file);
      setDataset(parsed);
      setActiveNav('upload');
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleLoadSample = useCallback(() => {
    setIsParsing(true);
    setParseError(null);
    setAiAnalysis(null);
    setAiError(null);

    try {
      const csv = generateSyntheticSampleCSV();
      const parsed = parseCsvString(csv, SAMPLE_DATASET_FILENAME, new Blob([csv]).size, true);
      setDataset(parsed);
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Unable to load sample dataset.');
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleDownloadSample = useCallback(() => {
    const csv = generateSyntheticSampleCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = SAMPLE_DATASET_FILENAME;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  const handleResetDataset = useCallback(() => {
    setDataset(null);
    setParseError(null);
    setAiAnalysis(null);
    setAiError(null);
    setActiveNav('overview');
  }, []);

  const handleGenerateAI = useCallback(async () => {
    if (!dataset) return;
    setIsGeneratingAI(true);
    setAiError(null);

    try {
      const { profile, rows } = dataset;

      // Extract non-trivial numeric correlations to enrich Gemini context
      const correlationHighlights: Array<{ colA: string; colB: string; r: number }> = [];
      const corrCols = profile.correlationMatrix.columns;
      const corrVals = profile.correlationMatrix.values;
      for (let i = 0; i < corrCols.length; i++) {
        for (let j = i + 1; j < corrCols.length; j++) {
          const r = corrVals[i]?.[j];
          if (r !== null && r !== undefined) {
            correlationHighlights.push({ colA: corrCols[i], colB: corrCols[j], r });
          }
        }
      }
      correlationHighlights.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

      const payload = {
        fileName: profile.fileName,
        isSampleDataset: profile.isSampleDataset,
        totalRecords: profile.totalRecords,
        totalColumns: profile.totalColumns,
        totalMissingCells: profile.totalMissingCells,
        missingCellPercentage: profile.missingCellPercentage,
        duplicateRecordCount: profile.duplicateRecordCount,
        columns: profile.columns.map((c) => ({
          name: c.name,
          inferredType: c.inferredType,
          totalCount: c.totalCount,
          nonNullCount: c.nonNullCount,
          missingCount: c.missingCount,
          missingPercentage: Number(c.missingPercentage.toFixed(2)),
          uniqueCount: c.uniqueCount,
          sampleValues: c.sampleValues,
          isConstant: c.isConstant,
          hasMixedTypes: c.hasMixedTypes,
          numericStats: c.numericStats
            ? {
                mean: Number(c.numericStats.mean.toFixed(3)),
                median: Number(c.numericStats.median.toFixed(3)),
                min: Number(c.numericStats.min.toFixed(3)),
                max: Number(c.numericStats.max.toFixed(3)),
                stdDev: Number(c.numericStats.stdDev.toFixed(3)),
                q1: Number(c.numericStats.q1.toFixed(3)),
                q3: Number(c.numericStats.q3.toFixed(3)),
                iqr: Number(c.numericStats.iqr.toFixed(3)),
                outlierCount: c.numericStats.outlierCount,
              }
            : undefined,
          topCategories: c.topCategories?.slice(0, 6),
          dateRange: c.dateRange,
        })),
        qualityIssues: profile.qualityIssues.map((q) => ({
          category: q.category,
          severity: q.severity,
          column: q.column,
          affectedCount: q.affectedCount,
          description: q.description,
          suggestion: q.suggestion,
        })),
        correlationHighlights: correlationHighlights.slice(0, 15),
        retailSignals: profile.retailSignals,
        sampleRows: rows.slice(0, 15),
      };

      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = (await res.json()) as { analysis?: AIAnalysisResult; error?: string };
      if (!res.ok || !json.analysis) {
        throw new Error(json.error ?? `Server returned HTTP ${res.status}.`);
      }

      setAiAnalysis(json.analysis);
      if (activeNav === 'overview' || activeNav === 'upload') {
        setActiveNav('ai-recommendations');
      }
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unexpected error communicating with Gemini API.');
    } finally {
      setIsGeneratingAI(false);
    }
  }, [dataset, activeNav]);

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];

  const renderMissingDatasetPrompt = () => (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs">
      <FileSpreadsheet className="h-10 w-10 text-violet-700" />
      <h2 className="mt-3 text-base font-semibold text-slate-900">No Dataset Loaded Yet</h2>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
        Upload a CSV or Excel dataset, or load the built-in 120-record synthetic retail dataset to inspect{' '}
        {activeNavMeta.label.toLowerCase()}.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setActiveNav('upload')}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-800"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Dataset
        </button>
        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-violet-700" />
          Load Synthetic Sample
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FC] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (260px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-bold tracking-tight text-slate-900">
              Retail &amp; E-Commerce
            </h1>
            <p className="truncate text-xs font-medium text-violet-700">AI Analytics Advisor</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-violet-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span className="truncate">
                  {index + 1}. {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Active Dataset Footer Summary */}
        <div className="border-t border-slate-200 p-4">
          {dataset ? (
            <div className="space-y-2.5">
              <div className="text-xs">
                <p className="font-medium text-slate-900 truncate" title={dataset.fileName}>
                  {dataset.fileName}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500">
                  {dataset.profile.totalRecords.toLocaleString()} rows · {dataset.profile.totalColumns} cols
                </p>
                {dataset.isSampleDataset && (
                  <p className="mt-0.5 text-[11px] font-medium text-violet-700">Synthetic Sample Data</p>
                )}
              </div>
              <button
                type="button"
                onClick={handleResetDataset}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Dataset
              </button>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              <p className="font-medium text-slate-700">No dataset loaded</p>
              <p className="mt-0.5 text-[11px]">Upload CSV/Excel or load sample data to begin.</p>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, 1 Primary Action on Right */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate font-medium text-slate-700">
                  Retail &amp; E-Commerce AI Analytics Advisor
                </span>
                <span aria-hidden="true">/</span>
                <span className="truncate font-semibold text-violet-700">{activeNavMeta.label}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {dataset ? (
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={isGeneratingAI}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-800 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {isGeneratingAI ? 'Analyzing...' : 'Generate AI Analysis'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveNav('upload')}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-violet-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-800"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Dataset
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 p-4 sm:p-8">
          {activeNav === 'overview' && (
            <OverviewView
              dataset={dataset}
              aiAnalysis={aiAnalysis}
              isGeneratingAI={isGeneratingAI}
              onNavigate={setActiveNav}
              onGenerateAI={handleGenerateAI}
              onLoadSample={handleLoadSample}
              onDownloadSample={handleDownloadSample}
            />
          )}

          {activeNav === 'upload' && (
            <UploadDatasetView
              dataset={dataset}
              isParsing={isParsing}
              parseError={parseError}
              onFileSelected={handleFileSelected}
              onLoadSample={handleLoadSample}
              onDownloadSample={handleDownloadSample}
              onResetDataset={handleResetDataset}
            />
          )}

          {activeNav === 'profiling' &&
            (dataset ? <DataProfilingView dataset={dataset} /> : renderMissingDatasetPrompt())}

          {activeNav === 'quality' &&
            (dataset ? <DataQualityView dataset={dataset} /> : renderMissingDatasetPrompt())}

          {activeNav === 'explorer' &&
            (dataset ? <VisualExplorerView dataset={dataset} /> : renderMissingDatasetPrompt())}

          {activeNav === 'ai-recommendations' &&
            (dataset ? (
              <AIRecommendationsView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isGenerating={isGeneratingAI}
                error={aiError}
                onGenerateAI={handleGenerateAI}
              />
            ) : (
              renderMissingDatasetPrompt()
            ))}

          {activeNav === 'insights' &&
            (dataset ? (
              <BusinessInsightsView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isGenerating={isGeneratingAI}
                error={aiError}
                onGenerateAI={handleGenerateAI}
              />
            ) : (
              renderMissingDatasetPrompt()
            ))}

          {activeNav === 'report' &&
            (dataset ? (
              <DownloadReportView
                dataset={dataset}
                aiAnalysis={aiAnalysis}
                isGeneratingAI={isGeneratingAI}
                onGenerateAI={handleGenerateAI}
              />
            ) : (
              renderMissingDatasetPrompt()
            ))}
        </main>
      </div>
    </div>
  );
}
