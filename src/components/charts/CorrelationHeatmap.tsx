import React, { useState } from 'react';

interface CorrelationHeatmapProps {
  columns: string[];
  values: (number | null)[][];
}

export const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({ columns, values }) => {
  const [hovered, setHovered] = useState<{ row: number; col: number; r: number | null } | null>(null);

  if (columns.length < 2) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        At least two numeric columns are required to compute a Pearson correlation matrix.
      </div>
    );
  }

  const getCellStyle = (r: number | null) => {
    if (r === null) return { backgroundColor: '#f1f5f9', color: '#64748b' };
    const abs = Math.abs(r);
    if (r >= 0) {
      // Purple/violet ramp for positive correlation
      const alpha = Math.max(0.08, Math.min(0.92, abs));
      return {
        backgroundColor: `rgba(109, 40, 217, ${alpha.toFixed(2)})`,
        color: abs >= 0.55 ? '#ffffff' : '#1e1b4b',
      };
    } else {
      // Blue/slate ramp for negative correlation
      const alpha = Math.max(0.08, Math.min(0.92, abs));
      return {
        backgroundColor: `rgba(37, 99, 235, ${alpha.toFixed(2)})`,
        color: abs >= 0.55 ? '#ffffff' : '#1e3a8a',
      };
    }
  };

  const describeStrength = (r: number | null) => {
    if (r === null) return 'Insufficient paired observations';
    const abs = Math.abs(r);
    const dir = r >= 0 ? 'Positive' : 'Negative';
    if (abs >= 0.8) return `Very Strong ${dir}`;
    if (abs >= 0.6) return `Strong ${dir}`;
    if (abs >= 0.4) return `Moderate ${dir}`;
    if (abs >= 0.2) return `Weak ${dir}`;
    return 'Negligible / Near Zero';
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-2">
        <div
          className="inline-grid gap-1"
          style={{
            gridTemplateColumns: `minmax(130px, auto) repeat(${columns.length}, minmax(74px, 1fr))`,
          }}
        >
          {/* Top-left blank corner */}
          <div className="p-2" />
          {/* Column headers */}
          {columns.map((col) => (
            <div
              key={`head-${col}`}
              className="flex items-end justify-center px-1.5 py-2 text-center text-xs font-medium text-slate-700"
              title={col}
            >
              <span className="max-w-[82px] truncate">{col}</span>
            </div>
          ))}

          {/* Matrix Rows */}
          {columns.map((rowCol, rIdx) => (
            <React.Fragment key={`row-${rowCol}`}>
              <div
                className="flex items-center justify-end pr-3 text-right text-xs font-medium text-slate-700"
                title={rowCol}
              >
                <span className="max-w-[140px] truncate">{rowCol}</span>
              </div>
              {columns.map((colName, cIdx) => {
                const r = values[rIdx]?.[cIdx] ?? null;
                const style = getCellStyle(r);
                const isSelected = hovered?.row === rIdx && hovered?.col === cIdx;
                return (
                  <button
                    type="button"
                    key={`cell-${rIdx}-${cIdx}`}
                    onMouseEnter={() => setHovered({ row: rIdx, col: cIdx, r })}
                    onFocus={() => setHovered({ row: rIdx, col: cIdx, r })}
                    onMouseLeave={() => setHovered(null)}
                    style={style}
                    className={`flex h-12 items-center justify-center rounded-md font-mono text-xs font-semibold tabular-nums transition-transform ${
                      isSelected ? 'ring-2 ring-slate-900 scale-[1.03]' : ''
                    }`}
                    title={`${rowCol} vs ${colName}: ${r !== null ? r.toFixed(2) : 'N/A'}`}
                  >
                    {r !== null ? r.toFixed(2) : '—'}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Legend & Live Readout */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span className="font-medium text-slate-700">Pearson Correlation (r):</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-blue-600" /> -1.0 Negative
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-slate-200" /> 0.0 Neutral
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-violet-700" /> +1.0 Positive
          </span>
        </div>

        {hovered && (
          <div className="font-mono tabular-nums text-slate-800">
            {columns[hovered.row]} × {columns[hovered.col]}:{' '}
            <span className="font-semibold text-violet-800">
              r = {hovered.r !== null ? hovered.r.toFixed(4) : 'N/A'}
            </span>{' '}
            · <span className="font-sans text-slate-600">{describeStrength(hovered.r)}</span>
          </div>
        )}
      </div>
    </div>
  );
};
