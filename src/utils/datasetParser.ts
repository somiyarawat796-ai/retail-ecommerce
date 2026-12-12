import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { ParsedDataset, RawRow } from '../types/analytics';
import { profileDataset } from './dataProfiler';

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB safety cap

function sanitizeHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((h, idx) => {
    const base = String(h ?? '').trim() || `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function normalizeCellValue(val: unknown): string | number | boolean | null {
  if (val === undefined || val === null) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'na' || trimmed.toLowerCase() === 'n/a') {
      return null;
    }
    // Preserve original string (with outer whitespace noted only if needed? Wait: keep raw string for consistency check!)
    return val;
  }
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'boolean') {
    return val;
  }
  return String(val);
}

export function parseCsvString(
  csvText: string,
  fileName: string,
  fileSizeBytes: number,
  isSampleDataset = false
): ParsedDataset {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`CSV parsing failed: ${parsed.errors[0]?.message ?? 'Malformed CSV file.'}`);
  }

  const rawHeaders = parsed.meta.fields ?? [];
  if (rawHeaders.length === 0) {
    throw new Error('No header columns detected in the CSV file.');
  }

  const headers = sanitizeHeaders(rawHeaders);
  const rows: RawRow[] = parsed.data
    .map((raw) => {
      const clean: RawRow = {};
      rawHeaders.forEach((origKey, idx) => {
        const cleanKey = headers[idx];
        clean[cleanKey] = normalizeCellValue(raw[origKey]);
      });
      return clean;
    })
    .filter((row) => Object.values(row).some((v) => v !== null && String(v).trim() !== ''));

  if (rows.length === 0) {
    throw new Error('The uploaded CSV file contains headers but no data rows.');
  }

  const profile = profileDataset(fileName, fileSizeBytes, isSampleDataset, headers, rows);
  return { fileName, fileSizeBytes, isSampleDataset, headers, rows, profile };
}

export async function parseUploadedFile(file: File): Promise<ParsedDataset> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 25 MB browser analysis limit. Please upload a smaller CSV or Excel file.');
  }

  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv')) {
    const text = await file.text();
    return parseCsvString(text, file.name, file.size, false);
  }

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('The Excel workbook contains no readable sheets.');
    }

    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: null,
      raw: true,
    });

    if (matrix.length < 2) {
      throw new Error('The Excel sheet must include a header row and at least one data row.');
    }

    const headerRow = (matrix[0] ?? []).map((cell, idx) =>
      cell === null || cell === undefined ? `Column_${idx + 1}` : String(cell)
    );
    const headers = sanitizeHeaders(headerRow);

    const rows: RawRow[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const sourceRow = matrix[r];
      if (!Array.isArray(sourceRow)) continue;
      const obj: RawRow = {};
      let hasAnyValue = false;

      headers.forEach((h, cIdx) => {
        const val = normalizeCellValue(sourceRow[cIdx]);
        if (val !== null && String(val).trim() !== '') {
          hasAnyValue = true;
        }
        obj[h] = val;
      });

      if (hasAnyValue) {
        rows.push(obj);
      }
    }

    if (rows.length === 0) {
      throw new Error('The Excel sheet contains no non-empty data rows.');
    }

    const profile = profileDataset(file.name, file.size, false, headers, rows);
    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      isSampleDataset: false,
      headers,
      rows,
      profile,
    };
  }

  throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
}
