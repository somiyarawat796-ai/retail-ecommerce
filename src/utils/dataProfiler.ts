import type {
  CategoryFrequency,
  ColumnProfile,
  DataQualityIssue,
  DatasetProfile,
  InferredColumnType,
  NumericStats,
  RawRow,
} from '../types/analytics';

export function tryParseNumeric(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'boolean') return null;

  const str = String(val).trim();
  if (!str) return null;

  // Allow common currency/percent/comma formatting like $1,249.50 or 18.5%
  const cleaned = str.replace(/^\$|€|£|¥|₹/g, '').replace(/%$/g, '').replace(/,/g, '').trim();
  if (!/^[-+]?(\d+(\.\d+)?|\.\d+)$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function tryParseDate(val: unknown): Date | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
  if (typeof val === 'number' || typeof val === 'boolean') return null;

  const str = String(val).trim();
  if (str.length < 6 || str.length > 32) return null;

  // Reject pure numbers or IDs like 10001
  if (/^[-+]?\d+(\.\d+)?$/.test(str)) return null;

  // Must include a date separator or month name
  if (!/[-/:\s]/.test(str)) return null;

  const parsed = Date.parse(str);
  if (Number.isNaN(parsed)) return null;

  const d = new Date(parsed);
  const year = d.getUTCFullYear();
  if (year < 1970 || year > 2100) return null;
  return d;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function computeNumericStats(numbers: number[]): NumericStats {
  const sorted = [...numbers].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = quantile(sorted, 0.5);
  const min = sorted[0];
  const max = sorted[n - 1];

  const variance =
    n > 1 ? sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);

  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;

  const outliers = iqr > 0 ? sorted.filter((v) => v < lowerBound || v > upperBound) : [];

  return {
    count: n,
    mean,
    median,
    min,
    max,
    stdDev,
    q1,
    q3,
    iqr,
    outlierCount: outliers.length,
    lowerBound,
    upperBound,
    outlierSamples: outliers.slice(0, 8),
  };
}

function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length < 3 || xs.length !== ys.length) return null;
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0;
  let denX = 0;
  let denY = 0;

  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return Number((num / denom).toFixed(4));
}

function inferColumnProfile(colName: string, rows: RawRow[]): {
  profile: ColumnProfile;
  parsedNumbers: number[];
  nonNumericStringsInNumericCol: string[];
  invalidDatesInDateCol: string[];
  whitespaceOrCaseVariants: { canonical: string; variants: string[] }[];
  negativeCount: number;
} {
  const totalCount = rows.length;
  const rawValues = rows.map((r) => r[colName]);

  const nonNullRaw: Array<string | number | boolean> = [];
  for (const v of rawValues) {
    if (v !== null && v !== undefined && String(v).trim() !== '') {
      nonNullRaw.push(v);
    }
  }

  const nonNullCount = nonNullRaw.length;
  const missingCount = totalCount - nonNullCount;
  const missingPercentage = totalCount > 0 ? (missingCount / totalCount) * 100 : 0;

  const trimmedStrings = nonNullRaw.map((v) => String(v).trim());
  const uniqueSet = new Set(trimmedStrings);
  const uniqueCount = uniqueSet.size;
  const sampleValues = Array.from(uniqueSet).slice(0, 5);
  const isConstant = nonNullCount > 0 && uniqueCount <= 1;

  // Test numeric, date, and text characteristics
  const parsedNumbers: number[] = [];
  const nonNumericStringsInNumericCol: string[] = [];
  const parsedDates: Date[] = [];
  const invalidDatesInDateCol: string[] = [];

  for (const val of nonNullRaw) {
    const num = tryParseNumeric(val);
    if (num !== null) {
      parsedNumbers.push(num);
    } else {
      nonNumericStringsInNumericCol.push(String(val).trim());
    }

    const dt = tryParseDate(val);
    if (dt !== null) {
      parsedDates.push(dt);
    } else {
      invalidDatesInDateCol.push(String(val).trim());
    }
  }

  const numericRatio = nonNullCount > 0 ? parsedNumbers.length / nonNullCount : 0;
  const dateRatio = nonNullCount > 0 ? parsedDates.length / nonNullCount : 0;
  const colLower = colName.toLowerCase();

  let inferredType: InferredColumnType = 'text';
  let hasMixedTypes = false;
  let mixedTypeDetail: string | undefined;

  if (nonNullCount === 0) {
    inferredType = 'text';
  } else if (dateRatio >= 0.75) {
    inferredType = 'date';
    if (invalidDatesInDateCol.length > 0) {
      hasMixedTypes = true;
      mixedTypeDetail = `${invalidDatesInDateCol.length} value(s) could not be parsed as valid dates.`;
    }
  } else if (numericRatio >= 0.75) {
    inferredType = 'numeric';
    if (nonNumericStringsInNumericCol.length > 0) {
      hasMixedTypes = true;
      mixedTypeDetail = `${nonNumericStringsInNumericCol.length} non-numeric entry/entries found in a numeric column.`;
    }
  } else {
    // Distinguish categorical vs free-text
    const avgLen =
      trimmedStrings.reduce((acc, s) => acc + s.length, 0) / Math.max(1, trimmedStrings.length);
    const uniqueRatio = nonNullCount > 0 ? uniqueCount / nonNullCount : 1;

    const looksLikeId =
      (colLower.endsWith('_id') || colLower === 'id' || colLower.includes('order_id') || colLower.includes('customer_id')) &&
      uniqueRatio > 0.75;

    if (!looksLikeId && (uniqueCount <= 35 || uniqueRatio <= 0.45) && avgLen <= 45) {
      inferredType = 'categorical';
    } else if (uniqueCount <= 25 && avgLen <= 55) {
      inferredType = 'categorical';
    } else {
      inferredType = 'text';
    }
  }

  // Case / trailing-whitespace inconsistency detection for categorical columns
  const variantGroups = new Map<string, Set<string>>();
  for (const raw of nonNullRaw) {
    const rawStr = String(raw);
    const canonical = rawStr.trim().toLowerCase();
    if (!variantGroups.has(canonical)) {
      variantGroups.set(canonical, new Set());
    }
    variantGroups.get(canonical)!.add(rawStr);
  }

  const whitespaceOrCaseVariants: { canonical: string; variants: string[] }[] = [];
  if (inferredType === 'categorical') {
    for (const [canonical, variants] of variantGroups.entries()) {
      if (variants.size > 1) {
        whitespaceOrCaseVariants.push({
          canonical,
          variants: Array.from(variants),
        });
      }
    }
  }

  let numericStats: NumericStats | undefined;
  let negativeCount = 0;
  if (inferredType === 'numeric' && parsedNumbers.length > 0) {
    numericStats = computeNumericStats(parsedNumbers);
    const shouldBeNonNegative =
      colLower.includes('price') ||
      colLower.includes('amount') ||
      colLower.includes('revenue') ||
      colLower.includes('sales') ||
      colLower.includes('qty') ||
      colLower.includes('quantity') ||
      colLower.includes('age') ||
      colLower.includes('rating');
    if (shouldBeNonNegative) {
      negativeCount = parsedNumbers.filter((v) => v < 0).length;
    }
  }

  let topCategories: CategoryFrequency[] | undefined;
  if (inferredType === 'categorical' || inferredType === 'text') {
    const counts = new Map<string, number>();
    for (const val of trimmedStrings) {
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }
    topCategories = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([value, count]) => ({
        value,
        count,
        percentage: nonNullCount > 0 ? (count / nonNullCount) * 100 : 0,
      }));
  }

  let dateRange: { minDate: string; maxDate: string; spanDays: number } | undefined;
  if (inferredType === 'date' && parsedDates.length > 0) {
    const times = parsedDates.map((d) => d.getTime());
    const minT = Math.min(...times);
    const maxT = Math.max(...times);
    dateRange = {
      minDate: new Date(minT).toISOString().slice(0, 10),
      maxDate: new Date(maxT).toISOString().slice(0, 10),
      spanDays: Math.round((maxT - minT) / 86400000),
    };
  }

  return {
    profile: {
      name: colName,
      inferredType,
      totalCount,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      sampleValues,
      numericStats,
      topCategories,
      dateRange,
      isConstant,
      hasMixedTypes,
      mixedTypeDetail,
    },
    parsedNumbers,
    nonNumericStringsInNumericCol,
    invalidDatesInDateCol,
    whitespaceOrCaseVariants,
    negativeCount,
  };
}

function findColumnByCandidates(columns: ColumnProfile[], candidates: string[], preferredType?: InferredColumnType): string | undefined {
  for (const cand of candidates) {
    const exact = columns.find(
      (c) => c.name.toLowerCase() === cand && (!preferredType || c.inferredType === preferredType)
    );
    if (exact) return exact.name;
  }
  for (const cand of candidates) {
    const partial = columns.find(
      (c) => c.name.toLowerCase().includes(cand) && (!preferredType || c.inferredType === preferredType)
    );
    if (partial) return partial.name;
  }
  return undefined;
}

export function profileDataset(
  fileName: string,
  fileSizeBytes: number,
  isSampleDataset: boolean,
  headers: string[],
  rows: RawRow[]
): DatasetProfile {
  const totalRecords = rows.length;
  const totalColumns = headers.length;

  const inferredResults = headers.map((h) => inferColumnProfile(h, rows));
  const columns = inferredResults.map((r) => r.profile);

  const numericColumnCount = columns.filter((c) => c.inferredType === 'numeric').length;
  const categoricalColumnCount = columns.filter((c) => c.inferredType === 'categorical').length;
  const dateColumnCount = columns.filter((c) => c.inferredType === 'date').length;
  const textColumnCount = columns.filter((c) => c.inferredType === 'text').length;
  const booleanColumnCount = columns.filter((c) => c.inferredType === 'boolean').length;

  const totalMissingCells = columns.reduce((acc, c) => acc + c.missingCount, 0);
  const totalCells = totalRecords * totalColumns;
  const missingCellPercentage = totalCells > 0 ? (totalMissingCells / totalCells) * 100 : 0;

  // Detect exact duplicate rows
  const rowSignatures = new Set<string>();
  let duplicateRecordCount = 0;
  for (const row of rows) {
    const sig = headers.map((h) => String(row[h] ?? '').trim()).join('\u0001');
    if (rowSignatures.has(sig)) {
      duplicateRecordCount++;
    } else {
      rowSignatures.add(sig);
    }
  }

  // Build Data Quality Issues & actionable suggestions
  const qualityIssues: DataQualityIssue[] = [];

  if (duplicateRecordCount > 0) {
    qualityIssues.push({
      id: 'dup-records',
      category: 'Duplicate Records',
      severity: duplicateRecordCount / totalRecords > 0.05 ? 'high' : 'medium',
      column: 'All Columns (Row Level)',
      affectedCount: duplicateRecordCount,
      affectedPercentage: (duplicateRecordCount / totalRecords) * 100,
      description: `Detected ${duplicateRecordCount} exact duplicate row(s) across all columns.`,
      suggestion:
        'Deduplicate records using exact row hashing or Order_ID uniqueness checks before aggregation, regression, or model training to prevent data leakage and inflated KPIs.',
    });
  }

  for (const res of inferredResults) {
    const col = res.profile;

    if (col.missingCount > 0) {
      const pct = col.missingPercentage;
      const suggestion =
        col.inferredType === 'numeric'
          ? `Impute missing values in "${col.name}" using median imputation (robust to skewness) or group-wise median by category; drop rows only if missingness is < 2% and random.`
          : col.inferredType === 'categorical'
          ? `Impute missing values in "${col.name}" with an explicit "Unknown" category or mode imputation depending on whether missingness carries business signal.`
          : `Inspect missing timestamps or text entries in "${col.name}" and apply forward-fill/exclusion rules before time-series or NLP feature extraction.`;

      qualityIssues.push({
        id: `missing-${col.name}`,
        category: 'Missing Values',
        severity: pct > 15 ? 'high' : pct > 3 ? 'medium' : 'low',
        column: col.name,
        affectedCount: col.missingCount,
        affectedPercentage: pct,
        description: `Column "${col.name}" has ${col.missingCount} missing value(s) (${pct.toFixed(1)}%).`,
        suggestion,
      });
    }

    if (col.isConstant) {
      qualityIssues.push({
        id: `constant-${col.name}`,
        category: 'Constant Column',
        severity: 'medium',
        column: col.name,
        affectedCount: col.nonNullCount,
        affectedPercentage: 100,
        description: `Column "${col.name}" contains only a single unique value (${col.sampleValues[0] ?? 'Empty'}) and offers zero variance.`,
        suggestion: `Drop "${col.name}" from predictive modeling feature sets, as zero-variance columns add noise without discriminative power.`,
      });
    }

    if (col.hasMixedTypes && col.mixedTypeDetail) {
      const badSamples =
        col.inferredType === 'numeric'
          ? res.nonNumericStringsInNumericCol.slice(0, 4)
          : res.invalidDatesInDateCol.slice(0, 4);
      qualityIssues.push({
        id: `dtype-${col.name}`,
        category: 'Incorrect Data Type',
        severity: 'high',
        column: col.name,
        affectedCount:
          col.inferredType === 'numeric'
            ? res.nonNumericStringsInNumericCol.length
            : res.invalidDatesInDateCol.length,
        affectedPercentage:
          ((col.inferredType === 'numeric'
            ? res.nonNumericStringsInNumericCol.length
            : res.invalidDatesInDateCol.length) /
            totalRecords) *
          100,
        description: `Column "${col.name}" (inferred ${col.inferredType}) contains inconsistent types: ${col.mixedTypeDetail}`,
        suggestion: `Coerce "${col.name}" to strict ${col.inferredType} format, strip currency/unit symbols, and quarantine or impute unparseable tokens.`,
        examples: badSamples,
      });
    }

    if (col.numericStats && col.numericStats.outlierCount > 0) {
      qualityIssues.push({
        id: `outliers-${col.name}`,
        category: 'Numeric Outliers (IQR)',
        severity: col.numericStats.outlierCount / totalRecords > 0.08 ? 'high' : 'medium',
        column: col.name,
        affectedCount: col.numericStats.outlierCount,
        affectedPercentage: (col.numericStats.outlierCount / col.numericStats.count) * 100,
        description: `Detected ${col.numericStats.outlierCount} statistical outlier(s) in "${col.name}" outside IQR bounds [${col.numericStats.lowerBound.toFixed(2)}, ${col.numericStats.upperBound.toFixed(2)}].`,
        suggestion: `Verify whether extreme values in "${col.name}" represent legitimate wholesale/VIP orders or entry errors; consider Winsorization (capping at 1st/99th percentile), log transformation, or tree-based models.`,
        examples: col.numericStats.outlierSamples.slice(0, 4).map((v) => String(v)),
      });
    }

    if (res.whitespaceOrCaseVariants.length > 0) {
      const affected = res.whitespaceOrCaseVariants.reduce((acc, g) => acc + g.variants.length, 0);
      qualityIssues.push({
        id: `inconsistent-${col.name}`,
        category: 'Invalid or Inconsistent Values',
        severity: 'low',
        column: col.name,
        affectedCount: affected,
        affectedPercentage: (affected / totalRecords) * 100,
        description: `Column "${col.name}" contains casing or trailing-whitespace inconsistencies across ${res.whitespaceOrCaseVariants.length} label group(s).`,
        suggestion: `Apply string trimming (.trim()) and canonical Title Case / lowercase normalization on "${col.name}" prior to one-hot encoding or groupby reporting.`,
        examples: res.whitespaceOrCaseVariants.flatMap((g) => g.variants).slice(0, 4),
      });
    }

    if (res.negativeCount > 0) {
      qualityIssues.push({
        id: `negative-${col.name}`,
        category: 'Invalid or Inconsistent Values',
        severity: 'high',
        column: col.name,
        affectedCount: res.negativeCount,
        affectedPercentage: (res.negativeCount / totalRecords) * 100,
        description: `Column "${col.name}" contains ${res.negativeCount} negative value(s), which may represent refunds or data-entry errors.`,
        suggestion: `Audit negative values in "${col.name}"—separate credit/return transactions from gross sales or clamp invalid negative entries.`,
      });
    }
  }

  // Compute Pearson correlation matrix across numeric columns (cap at 12 numeric cols for readability)
  const numericCols = columns.filter((c) => c.inferredType === 'numeric').slice(0, 12).map((c) => c.name);
  const correlationValues: (number | null)[][] = numericCols.map(() => numericCols.map(() => null));

  for (let i = 0; i < numericCols.length; i++) {
    for (let j = i; j < numericCols.length; j++) {
      if (i === j) {
        correlationValues[i][j] = 1;
        continue;
      }
      const colA = numericCols[i];
      const colB = numericCols[j];
      const xs: number[] = [];
      const ys: number[] = [];
      for (const row of rows) {
        const a = tryParseNumeric(row[colA]);
        const b = tryParseNumeric(row[colB]);
        if (a !== null && b !== null) {
          xs.push(a);
          ys.push(b);
        }
      }
      const r = pearsonCorrelation(xs, ys);
      correlationValues[i][j] = r;
      correlationValues[j][i] = r;
    }
  }

  // Compute genuine retail signals strictly from detected columns
  const revenueColumn = findColumnByCandidates(
    columns,
    ['purchase_amount', 'total_amount', 'revenue', 'sales', 'order_value', 'amount', 'total_price', 'gmv'],
    'numeric'
  );
  const quantityColumn = findColumnByCandidates(columns, ['quantity', 'qty', 'units', 'count'], 'numeric');
  const dateColumn = findColumnByCandidates(columns, ['order_date', 'date', 'purchase_date', 'created_at'], 'date');
  const categoryColumn = findColumnByCandidates(
    columns,
    ['product_category', 'category', 'department', 'segment', 'product_line'],
    'categorical'
  );
  const cityColumn = findColumnByCandidates(columns, ['city', 'region', 'state', 'country', 'location'], 'categorical');
  const customerColumn = findColumnByCandidates(columns, ['customer_id', 'client_id', 'user_id', 'buyer_id']);
  const repeatColumn = findColumnByCandidates(columns, ['repeat_customer', 'is_repeat', 'returning', 'retained']);
  const ratingColumn = findColumnByCandidates(columns, ['customer_rating', 'rating', 'score', 'review_score'], 'numeric');

  let totalRevenue: number | undefined;
  let avgOrderValue: number | undefined;
  if (revenueColumn) {
    const vals = rows.map((r) => tryParseNumeric(r[revenueColumn])).filter((v): v is number => v !== null);
    if (vals.length > 0) {
      totalRevenue = vals.reduce((a, b) => a + b, 0);
      avgOrderValue = totalRevenue / vals.length;
    }
  }

  let totalUnits: number | undefined;
  if (quantityColumn) {
    const vals = rows.map((r) => tryParseNumeric(r[quantityColumn])).filter((v): v is number => v !== null);
    if (vals.length > 0) {
      totalUnits = vals.reduce((a, b) => a + b, 0);
    }
  }

  let topCategories: { name: string; revenue?: number; count: number }[] | undefined;
  if (categoryColumn) {
    const map = new Map<string, { revenue: number; count: number }>();
    for (const row of rows) {
      const rawCat = row[categoryColumn];
      if (rawCat === null || rawCat === undefined || String(rawCat).trim() === '') continue;
      const key = String(rawCat).trim();
      const prev = map.get(key) ?? { revenue: 0, count: 0 };
      prev.count += 1;
      if (revenueColumn) {
        const rev = tryParseNumeric(row[revenueColumn]);
        if (rev !== null) prev.revenue += rev;
      }
      map.set(key, prev);
    }
    topCategories = Array.from(map.entries())
      .map(([name, info]) => ({
        name,
        count: info.count,
        revenue: revenueColumn ? info.revenue : undefined,
      }))
      .sort((a, b) => (b.revenue ?? b.count) - (a.revenue ?? a.count))
      .slice(0, 8);
  }

  let topCities: { name: string; revenue?: number; count: number }[] | undefined;
  if (cityColumn) {
    const map = new Map<string, { revenue: number; count: number }>();
    for (const row of rows) {
      const rawCity = row[cityColumn];
      if (rawCity === null || rawCity === undefined || String(rawCity).trim() === '') continue;
      const key = String(rawCity).trim();
      const prev = map.get(key) ?? { revenue: 0, count: 0 };
      prev.count += 1;
      if (revenueColumn) {
        const rev = tryParseNumeric(row[revenueColumn]);
        if (rev !== null) prev.revenue += rev;
      }
      map.set(key, prev);
    }
    topCities = Array.from(map.entries())
      .map(([name, info]) => ({
        name,
        count: info.count,
        revenue: revenueColumn ? info.revenue : undefined,
      }))
      .sort((a, b) => (b.revenue ?? b.count) - (a.revenue ?? a.count))
      .slice(0, 8);
  }

  let repeatRate: number | undefined;
  if (repeatColumn) {
    const nonNull = rows
      .map((r) => r[repeatColumn])
      .filter((v) => v !== null && v !== undefined && String(v).trim() !== '');
    if (nonNull.length > 0) {
      const positives = nonNull.filter((v) => {
        const s = String(v).trim().toLowerCase();
        return s === 'yes' || s === 'true' || s === '1' || s === 'repeat' || s === 'returning';
      }).length;
      repeatRate = (positives / nonNull.length) * 100;
    }
  }

  let avgRating: number | undefined;
  if (ratingColumn) {
    const vals = rows.map((r) => tryParseNumeric(r[ratingColumn])).filter((v): v is number => v !== null);
    if (vals.length > 0) {
      avgRating = vals.reduce((a, b) => a + b, 0) / vals.length;
    }
  }

  return {
    fileName,
    fileSizeBytes,
    isSampleDataset,
    totalRecords,
    totalColumns,
    numericColumnCount,
    categoricalColumnCount,
    dateColumnCount,
    textColumnCount,
    booleanColumnCount,
    totalMissingCells,
    missingCellPercentage,
    duplicateRecordCount,
    columns,
    qualityIssues,
    correlationMatrix: {
      columns: numericCols,
      values: correlationValues,
    },
    retailSignals: {
      totalRevenue,
      revenueColumn,
      quantityColumn,
      totalUnits,
      dateColumn,
      categoryColumn,
      cityColumn,
      customerColumn,
      repeatColumn,
      ratingColumn,
      topCategories,
      topCities,
      repeatRate,
      avgOrderValue,
      avgRating,
    },
  };
}
