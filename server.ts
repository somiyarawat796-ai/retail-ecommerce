import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

interface IncomingColumnSummary {
  name: string;
  inferredType: string;
  totalCount: number;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  sampleValues: string[];
  isConstant: boolean;
  hasMixedTypes: boolean;
  numericStats?: {
    mean: number;
    median: number;
    min: number;
    max: number;
    stdDev: number;
    q1: number;
    q3: number;
    iqr: number;
    outlierCount: number;
  };
  topCategories?: Array<{ value: string; count: number; percentage: number }>;
  dateRange?: { minDate: string; maxDate: string; spanDays: number };
}

interface IncomingAnalyzePayload {
  fileName: string;
  isSampleDataset: boolean;
  totalRecords: number;
  totalColumns: number;
  totalMissingCells: number;
  missingCellPercentage: number;
  duplicateRecordCount: number;
  columns: IncomingColumnSummary[];
  qualityIssues: Array<{
    category: string;
    severity: string;
    column: string;
    affectedCount: number;
    description: string;
    suggestion: string;
  }>;
  correlationHighlights: Array<{ colA: string; colB: string; r: number }>;
  retailSignals: Record<string, unknown>;
  sampleRows: Array<Record<string, unknown>>;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function validateAnalyzePayload(body: unknown): { ok: true; data: IncomingAnalyzePayload } | { ok: false; error: string } {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  if (typeof body.fileName !== 'string' || body.fileName.trim().length === 0) {
    return { ok: false, error: 'Missing or invalid fileName.' };
  }
  if (typeof body.totalRecords !== 'number' || body.totalRecords <= 0) {
    return { ok: false, error: 'Dataset must contain at least 1 record.' };
  }
  if (!Array.isArray(body.columns) || body.columns.length === 0) {
    return { ok: false, error: 'Dataset must contain column profile metadata.' };
  }
  if (!Array.isArray(body.sampleRows)) {
    return { ok: false, error: 'sampleRows must be an array.' };
  }

  return {
    ok: true,
    data: {
      fileName: body.fileName.slice(0, 200),
      isSampleDataset: Boolean(body.isSampleDataset),
      totalRecords: body.totalRecords,
      totalColumns: typeof body.totalColumns === 'number' ? body.totalColumns : body.columns.length,
      totalMissingCells: typeof body.totalMissingCells === 'number' ? body.totalMissingCells : 0,
      missingCellPercentage: typeof body.missingCellPercentage === 'number' ? body.missingCellPercentage : 0,
      duplicateRecordCount: typeof body.duplicateRecordCount === 'number' ? body.duplicateRecordCount : 0,
      columns: (body.columns as IncomingColumnSummary[]).slice(0, 80),
      qualityIssues: Array.isArray(body.qualityIssues)
        ? (body.qualityIssues as IncomingAnalyzePayload['qualityIssues']).slice(0, 50)
        : [],
      correlationHighlights: Array.isArray(body.correlationHighlights)
        ? (body.correlationHighlights as IncomingAnalyzePayload['correlationHighlights']).slice(0, 25)
        : [],
      retailSignals: isPlainObject(body.retailSignals) ? body.retailSignals : {},
      sampleRows: (body.sampleRows as Array<Record<string, unknown>>).slice(0, 15),
    },
  };
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.STRING,
      description:
        'A concise 2-4 sentence executive assessment of the uploaded dataset, its retail/e-commerce domain coverage, analytical readiness, and strategic value.',
    },
    scoreDisclaimer: {
      type: Type.STRING,
      description:
        'Explicit advisory disclaimer stating that suitability scores are AI heuristic recommendations based on schema, column types, sample size, and data quality—not actual model accuracy—and that no machine learning models have been trained.',
    },
    preprocessingRoadmap: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Ordered list of 3-7 concrete data preprocessing actions directly referencing actual column names and detected quality issues in this dataset.',
    },
    objectives: {
      type: Type.ARRAY,
      description:
        'Only retail/e-commerce business objectives that are genuinely supported by the actual columns and data present in the uploaded dataset. Do NOT force unsupported objectives.',
      items: {
        type: Type.OBJECT,
        properties: {
          businessObjective: {
            type: Type.STRING,
            description:
              'Clear business objective name (e.g., Sales Forecasting, Revenue Prediction, Customer Segmentation, Customer Retention Analysis, Product Demand Forecasting, Purchase Behaviour Analysis, Customer Lifetime Value Prediction, Market Basket Analysis, Sales Performance Analysis, Product Performance Analysis, or another domain objective supported by the columns).',
          },
          category: {
            type: Type.STRING,
            description:
              'Analytical paradigm such as Regression, Classification, Clustering, Time-Series Forecasting, Association-Rule Mining, or Dimensionality Reduction / Exploratory.',
          },
          targetVariable: {
            type: Type.STRING,
            description:
              'Exact target column name from the dataset, or explicit unsupervised objective description if clustering/association rules.',
          },
          inputVariables: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exact column names from the uploaded dataset used as features/inputs.',
          },
          analyticalApproach: {
            type: Type.STRING,
            description: 'Clear explanation of how to frame and solve this objective with the given data.',
          },
          rankedAlgorithms: {
            type: Type.ARRAY,
            description:
              '3 to 4 dynamically selected ML/statistical algorithms ranked from best to fourth-best for this specific dataset and objective. Do not restrict to a fixed list.',
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                algorithmName: { type: Type.STRING },
                algorithmFamily: { type: Type.STRING },
                suitabilityScore: {
                  type: Type.INTEGER,
                  description: 'Advisory suitability score from 1 to 100 (NOT model accuracy).',
                },
                reasonForRanking: { type: Type.STRING },
                pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                cons: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['rank', 'algorithmName', 'algorithmFamily', 'suitabilityScore', 'reasonForRanking', 'pros', 'cons'],
            },
          },
          bestSuitedAlgorithm: {
            type: Type.STRING,
            description: 'Name of the #1 recommended algorithm.',
          },
          bestAlgorithmJustification: {
            type: Type.STRING,
            description: 'Detailed justification referencing dataset size, feature types, outliers, missingness, or collinearity.',
          },
          preprocessingRequirements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          statisticalTechniques: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Relevant statistical tests, diagnostics, and evaluation metrics.',
          },
          businessApplications: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          expectedOutcomes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          limitations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'businessObjective',
          'category',
          'targetVariable',
          'inputVariables',
          'analyticalApproach',
          'rankedAlgorithms',
          'bestSuitedAlgorithm',
          'bestAlgorithmJustification',
          'preprocessingRequirements',
          'statisticalTechniques',
          'businessApplications',
          'expectedOutcomes',
          'limitations',
        ],
      },
    },
    businessInsights: {
      type: Type.ARRAY,
      description:
        'Dataset-specific retail business insights strictly grounded in the provided statistical summaries, category/city distributions, correlations, and sample records.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          dimension: {
            type: Type.STRING,
            description:
              'Insight category such as Category Performance, Revenue Pattern, Customer Behaviour, Sales Trend, Repeat Purchase, Regional Performance, or Demand Opportunity.',
          },
          finding: { type: Type.STRING },
          evidenceSummary: {
            type: Type.STRING,
            description: 'Specific numbers, column names, or distributions from the dataset profile supporting this insight.',
          },
          recommendedAction: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            description: 'One of: High, Medium, Low',
          },
        },
        required: ['title', 'dimension', 'finding', 'evidenceSummary', 'recommendedAction', 'priority'],
      },
    },
  },
  required: ['executiveSummary', 'scoreDisclaimer', 'preprocessingRoadmap', 'objectives', 'businessInsights'],
};

async function callGeminiWithRetry(ai: GoogleGenAI, promptText: string): Promise<string> {
  const maxAttempts = 3;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: promptText,
        config: {
          systemInstruction: [
            'You are a Principal Retail & E-Commerce Data Scientist and MBA Analytics Advisor.',
            'Your task is to inspect the ACTUAL dataset profile, column types, statistical distributions, detected data quality issues, correlations, retail aggregates, and sample records provided in the prompt.',
            'CRITICAL RULES:',
            '1. Recommend ONLY business objectives that are genuinely supported by the exact columns present in this dataset. Never force an objective if the required columns (e.g., dates for time-series, customer IDs for retention/CLV, multi-item order baskets for market basket analysis) are absent or insufficient.',
            '2. Reference ONLY exact column names and real numbers observed in the provided profile. Never invent columns or fabricate statistics.',
            '3. Dynamically select machine learning and statistical algorithms across regression, classification, clustering, time-series forecasting, association-rule mining, and dimensionality reduction as appropriate for each objective. Never restrict yourself to a canned list.',
            '4. Clearly note in scoreDisclaimer that suitability scores (1-100) are heuristic advisory recommendations based on data structure and quality, NOT trained model accuracy metrics, and confirm no models have been trained.',
            '5. Keep insights grounded, crisp, and actionable for retail & e-commerce leadership.',
          ].join('\n'),
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Gemini returned an empty response.');
      }
      return text;
    } catch (err: unknown) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTransient =
        errMsg.includes('503') ||
        errMsg.includes('500') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('ECONNRESET') ||
        errMsg.includes('ETIMEDOUT');

      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }

      const backoffMs = 800 * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
    res.json({
      ok: true,
      geminiConfigured: apiKey.length > 0 && apiKey !== 'MY_GEMINI_API_KEY',
    });
  });

  app.post('/api/ai/analyze', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini API key is missing on the server. Configure GEMINI_API_KEY in the Settings > Secrets panel before running AI Analysis.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const validation = validateAnalyzePayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error, code: 'INVALID_PAYLOAD' });
      return;
    }

    const payload = validation.data;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const promptText = [
        'Analyze the following uploaded dataset and generate tailored Retail & E-Commerce ML/Analytics recommendations and grounded business insights.',
        '',
        '=== DATASET OVERVIEW ===',
        `File Name: ${payload.fileName}`,
        `Synthetic Sample Dataset: ${payload.isSampleDataset ? 'Yes' : 'No (User Uploaded)'}`,
        `Total Records: ${payload.totalRecords}`,
        `Total Columns: ${payload.totalColumns}`,
        `Missing Cells: ${payload.totalMissingCells} (${payload.missingCellPercentage.toFixed(2)}%)`,
        `Duplicate Rows: ${payload.duplicateRecordCount}`,
        '',
        '=== COLUMN PROFILES & DESCRIPTIVE STATISTICS ===',
        JSON.stringify(payload.columns, null, 2),
        '',
        '=== DETECTED DATA QUALITY ISSUES ===',
        JSON.stringify(payload.qualityIssues, null, 2),
        '',
        '=== NUMERIC CORRELATIONS ===',
        JSON.stringify(payload.correlationHighlights, null, 2),
        '',
        '=== COMPUTED RETAIL SIGNALS ===',
        JSON.stringify(payload.retailSignals, null, 2),
        '',
        '=== SAMPLE RECORDS (UP TO 15 ROWS) ===',
        JSON.stringify(payload.sampleRows, null, 2),
      ].join('\n');

      const rawJson = await callGeminiWithRetry(ai, promptText);
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;

      res.json({
        analysis: {
          generatedAt: new Date().toISOString(),
          modelUsed: 'Gemini 4 Hydrogen',
          ...parsed,
        },
      });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : 'Unknown error calling Gemini API.';
      console.error('[Gemini Analyze Error]:', rawMessage);

      let status = 502;
      let userMessage = `Gemini API request failed: ${rawMessage}`;

      if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('400')) {
        status = 400;
        userMessage =
          'The configured GEMINI_API_KEY appears invalid or the request was rejected. Please verify your key in Settings > Secrets.';
      } else if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
        status = 403;
        userMessage =
          'Permission denied by the Gemini API. Please check that your GEMINI_API_KEY in Settings > Secrets is active and authorized.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        status = 429;
        userMessage =
          'Gemini API rate limit or quota exceeded. Please wait a moment and try again, or verify your quota in Settings > Secrets.';
      } else if (rawMessage.includes('NOT_FOUND') || rawMessage.includes('404')) {
        status = 404;
        userMessage = 'The configured Gemini model was not found or is unavailable.';
      }

      res.status(status).json({ error: userMessage, code: 'GEMINI_API_ERROR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
