export type InferredColumnType = 'numeric' | 'categorical' | 'date' | 'text' | 'boolean';

export interface NumericStats {
  count: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  stdDev: number;
  q1: number;
  q3: number;
  iqr: number;
  outlierCount: number;
  lowerBound: number;
  upperBound: number;
  outlierSamples: number[];
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percentage: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: InferredColumnType;
  totalCount: number;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  sampleValues: string[];
  numericStats?: NumericStats;
  topCategories?: CategoryFrequency[];
  dateRange?: {
    minDate: string;
    maxDate: string;
    spanDays: number;
  };
  isConstant: boolean;
  hasMixedTypes: boolean;
  mixedTypeDetail?: string;
}

export type QualitySeverity = 'high' | 'medium' | 'low';

export type QualityCategory =
  | 'Missing Values'
  | 'Duplicate Records'
  | 'Constant Column'
  | 'Incorrect Data Type'
  | 'Numeric Outliers (IQR)'
  | 'Invalid or Inconsistent Values';

export interface DataQualityIssue {
  id: string;
  category: QualityCategory;
  severity: QualitySeverity;
  column: string;
  affectedCount: number;
  affectedPercentage: number;
  description: string;
  suggestion: string;
  examples?: string[];
}

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes: number;
  isSampleDataset: boolean;
  totalRecords: number;
  totalColumns: number;
  numericColumnCount: number;
  categoricalColumnCount: number;
  dateColumnCount: number;
  textColumnCount: number;
  booleanColumnCount: number;
  totalMissingCells: number;
  missingCellPercentage: number;
  duplicateRecordCount: number;
  columns: ColumnProfile[];
  qualityIssues: DataQualityIssue[];
  correlationMatrix: {
    columns: string[];
    values: (number | null)[][];
  };
  retailSignals: {
    totalRevenue?: number;
    revenueColumn?: string;
    quantityColumn?: string;
    totalUnits?: number;
    dateColumn?: string;
    categoryColumn?: string;
    cityColumn?: string;
    customerColumn?: string;
    repeatColumn?: string;
    ratingColumn?: string;
    topCategories?: { name: string; revenue?: number; count: number }[];
    topCities?: { name: string; revenue?: number; count: number }[];
    repeatRate?: number;
    avgOrderValue?: number;
    avgRating?: number;
  };
}

export type RawRow = Record<string, string | number | boolean | null | undefined>;

export interface ParsedDataset {
  fileName: string;
  fileSizeBytes: number;
  isSampleDataset: boolean;
  headers: string[];
  rows: RawRow[];
  profile: DatasetProfile;
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  algorithmFamily: string;
  suitabilityScore: number;
  reasonForRanking: string;
  pros: string[];
  cons: string[];
}

export interface AIObjectiveRecommendation {
  businessObjective: string;
  category: string;
  targetVariable: string;
  inputVariables: string[];
  analyticalApproach: string;
  rankedAlgorithms: RankedAlgorithm[];
  bestSuitedAlgorithm: string;
  bestAlgorithmJustification: string;
  preprocessingRequirements: string[];
  statisticalTechniques: string[];
  businessApplications: string[];
  expectedOutcomes: string[];
  limitations: string[];
}

export interface AIBusinessInsight {
  title: string;
  dimension: string;
  finding: string;
  evidenceSummary: string;
  recommendedAction: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface AIAnalysisResult {
  generatedAt: string;
  modelUsed: string;
  executiveSummary: string;
  scoreDisclaimer: string;
  objectives: AIObjectiveRecommendation[];
  businessInsights: AIBusinessInsight[];
  preprocessingRoadmap: string[];
}

export type NavSection =
  | 'overview'
  | 'upload'
  | 'profiling'
  | 'quality'
  | 'explorer'
  | 'ai-recommendations'
  | 'insights'
  | 'report';
