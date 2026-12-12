import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import type { ParsedDataset } from '../types/analytics';

interface UploadDatasetViewProps {
  dataset: ParsedDataset | null;
  isParsing: boolean;
  parseError: string | null;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onDownloadSample: () => void;
  onResetDataset: () => void;
}

export const UploadDatasetView: React.FC<UploadDatasetViewProps> = ({
  dataset,
  isParsing,
  parseError,
  onFileSelected,
  onLoadSample,
  onDownloadSample,
  onResetDataset,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
    e.target.value = '';
  };

  const previewRows = dataset ? dataset.rows.slice(0, 10) : [];

  return (
    <div className="space-y-6">
      {/* Upload Dropzone + Sample Dataset Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Upload Retail or E-Commerce Dataset</h2>
          <p className="mt-1 text-xs text-slate-500">
            Supports CSV (.csv) and Excel (.xlsx, .xls) files up to 25 MB. Parsed locally in your browser.
          </p>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? 'border-violet-600 bg-violet-50/70'
                : 'border-slate-200 bg-slate-50/60 hover:border-violet-400 hover:bg-violet-50/30'
            }`}
          >
            <Upload className="h-8 w-8 text-violet-700" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              {isParsing ? 'Parsing and profiling dataset...' : 'Drag and drop your file here, or click to browse'}
            </p>
            <p className="mt-1 text-xs text-slate-500">Accepted formats: .csv, .xlsx, .xls</p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {parseError && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{parseError}</span>
            </div>
          )}

          {dataset && !parseError && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Loaded <strong>{dataset.fileName}</strong>
                  {dataset.isSampleDataset ? ' (Synthetic Sample Data)' : ''} ·{' '}
                  <span className="font-mono tabular-nums">{dataset.profile.totalRecords.toLocaleString()}</span> rows ×{' '}
                  <span className="font-mono tabular-nums">{dataset.profile.totalColumns}</span> columns
                </span>
              </div>
              <button
                type="button"
                onClick={onResetDataset}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Dataset
              </button>
            </div>
          )}
        </div>

        {/* Synthetic Sample Dataset Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <p className="text-xs font-semibold text-violet-700">Synthetic Sample Data</p>
            <h3 className="mt-1 text-base font-semibold text-slate-900">Retail &amp; E-Commerce Dataset</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Includes 120 realistic synthetic transactions across 14 fields (Order ID, Date, Customer Age, City, Product
              Category, Quantity, Unit Price, Purchase Amount, Rating, Repeat Customer) with intentional missing values,
              duplicates, and outliers for quality testing.
            </p>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={onLoadSample}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-800"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Load Synthetic Sample Dataset
            </button>
            <button
              type="button"
              onClick={onDownloadSample}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download Sample CSV
            </button>
          </div>
        </div>
      </div>

      {/* Automatic Schema Detection + First 10 Rows */}
      {dataset && (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Detected Schema &amp; Column Types</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {dataset.profile.numericColumnCount} Numerical · {dataset.profile.categoricalColumnCount} Categorical ·{' '}
                  {dataset.profile.dateColumnCount} Date · {dataset.profile.textColumnCount} Text
                </p>
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-600">
                {dataset.profile.totalRecords.toLocaleString()} rows × {dataset.profile.totalColumns} columns
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">Column Name</th>
                    <th className="py-2.5 pr-4 font-medium">Detected Type</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Unique Values</th>
                    <th className="py-2.5 pr-4 text-right font-medium">Missing</th>
                    <th className="py-2.5 font-medium">Sample Values</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dataset.profile.columns.map((col) => (
                    <tr key={col.name} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{col.name}</td>
                      <td className="py-2.5 pr-4 font-mono capitalize text-violet-800">{col.inferredType}</td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700">
                        {col.uniqueCount.toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-600">
                        {col.missingCount} ({col.missingPercentage.toFixed(1)}%)
                      </td>
                      <td className="py-2.5 font-mono text-slate-600">
                        {col.sampleValues.length > 0 ? col.sampleValues.slice(0, 3).join(' · ') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">First 10 Rows Preview</h3>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                Showing {previewRows.length} of {dataset.profile.totalRecords.toLocaleString()} records
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                    <th className="px-3 py-2.5 font-mono font-medium">#</th>
                    {dataset.headers.map((h) => (
                      <th key={h} className="whitespace-nowrap px-3 py-2.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-400">{idx + 1}</td>
                      {dataset.headers.map((h) => {
                        const val = row[h];
                        const isNull = val === null || val === undefined || String(val).trim() === '';
                        return (
                          <td
                            key={h}
                            className={`max-w-[200px] truncate whitespace-nowrap px-3 py-2 ${
                              isNull ? 'font-mono italic text-rose-500' : 'text-slate-700'
                            }`}
                            title={isNull ? 'Missing' : String(val)}
                          >
                            {isNull ? 'null' : String(val)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
