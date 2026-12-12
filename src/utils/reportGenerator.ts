import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AIAnalysisResult, ParsedDataset } from '../types/analytics';

export function buildMarkdownReport(dataset: ParsedDataset, aiAnalysis: AIAnalysisResult | null): string {
  const { profile } = dataset;
  const lines: string[] = [];

  lines.push('# Retail & E-Commerce AI Analytics Advisor — Executive Report');
  lines.push('');
  lines.push(`- **Generated:** ${new Date().toLocaleString()}`);
  lines.push(`- **Dataset:** ${profile.fileName}${dataset.isSampleDataset ? ' (Synthetic Sample Data)' : ''}`);
  lines.push(`- **Records × Columns:** ${profile.totalRecords.toLocaleString()} × ${profile.totalColumns}`);
  lines.push('');

  lines.push('## 1. Dataset Overview');
  lines.push(`- **Numerical Columns:** ${profile.numericColumnCount}`);
  lines.push(`- **Categorical Columns:** ${profile.categoricalColumnCount}`);
  lines.push(`- **Date Columns:** ${profile.dateColumnCount}`);
  lines.push(`- **Text Columns:** ${profile.textColumnCount}`);
  lines.push(`- **Missing Cells:** ${profile.totalMissingCells} (${profile.missingCellPercentage.toFixed(2)}%)`);
  lines.push(`- **Duplicate Rows:** ${profile.duplicateRecordCount}`);
  lines.push('');

  lines.push('## 2. Data Profiling & Descriptive Statistics');
  const numericCols = profile.columns.filter((c) => c.numericStats);
  if (numericCols.length > 0) {
    lines.push('| Column | Valid | Missing | Unique | Mean | Median | Min | Max | Std Dev | IQR Outliers |');
    lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const c of numericCols) {
      const s = c.numericStats!;
      lines.push(
        `| ${c.name} | ${s.count} | ${c.missingCount} | ${c.uniqueCount} | ${s.mean.toFixed(2)} | ${s.median.toFixed(2)} | ${s.min.toFixed(2)} | ${s.max.toFixed(2)} | ${s.stdDev.toFixed(2)} | ${s.outlierCount} |`
      );
    }
    lines.push('');
  }

  lines.push('## 3. Data-Quality Observations & Preprocessing Recommendations');
  if (profile.qualityIssues.length === 0) {
    lines.push('No major data quality issues detected across automated checks.');
  } else {
    for (const issue of profile.qualityIssues) {
      lines.push(
        `- **[${issue.severity.toUpperCase()}] ${issue.category} (${issue.column})**: ${issue.description}`
      );
      lines.push(`  - *Preprocessing Recommendation:* ${issue.suggestion}`);
    }
  }
  lines.push('');

  if (aiAnalysis) {
    lines.push('## 4. AI Executive Assessment & Preprocessing Roadmap');
    lines.push(aiAnalysis.executiveSummary);
    lines.push('');
    lines.push(`> **Advisory Disclaimer:** ${aiAnalysis.scoreDisclaimer}`);
    lines.push('');
    lines.push('### Preprocessing Roadmap');
    aiAnalysis.preprocessingRoadmap.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
    lines.push('');

    lines.push('## 5. Analytical Objectives & Ranked Algorithms');
    aiAnalysis.objectives.forEach((obj, idx) => {
      lines.push(`### 5.${idx + 1} ${obj.businessObjective} (${obj.category})`);
      lines.push(`- **Target Variable:** ${obj.targetVariable}`);
      lines.push(`- **Input Variables:** ${obj.inputVariables.join(', ')}`);
      lines.push(`- **Analytical Approach:** ${obj.analyticalApproach}`);
      lines.push(`- **Best-Suited Algorithm:** ${obj.bestSuitedAlgorithm} — ${obj.bestAlgorithmJustification}`);
      lines.push('');
      lines.push('**Ranked Algorithms (Suitability Score = Advisory Index, Not Accuracy):**');
      obj.rankedAlgorithms.forEach((alg) => {
        lines.push(
          `1. **#${alg.rank} ${alg.algorithmName}** (${alg.algorithmFamily}) — Suitability: ${alg.suitabilityScore}/100. ${alg.reasonForRanking}`
        );
      });
      lines.push('');
      lines.push(`- **Preprocessing Requirements:** ${obj.preprocessingRequirements.join('; ')}`);
      lines.push(`- **Statistical Techniques:** ${obj.statisticalTechniques.join('; ')}`);
      lines.push(`- **Business Applications:** ${obj.businessApplications.join('; ')}`);
      lines.push(`- **Expected Outcomes:** ${obj.expectedOutcomes.join('; ')}`);
      lines.push(`- **Limitations:** ${obj.limitations.join('; ')}`);
      lines.push('');
    });

    lines.push('## 6. Retail & E-Commerce Business Insights');
    aiAnalysis.businessInsights.forEach((ins) => {
      lines.push(`- **[${ins.priority}] ${ins.dimension} — ${ins.title}**: ${ins.finding}`);
      lines.push(`  - *Evidence:* ${ins.evidenceSummary}`);
      lines.push(`  - *Recommended Action:* ${ins.recommendedAction}`);
    });
  } else {
    lines.push('## 4. AI Recommendations & Business Insights');
    lines.push('AI Analysis has not been generated for this dataset yet. Run "Generate AI Analysis" to populate ML objectives, ranked algorithms, and retail insights.');
  }

  return lines.join('\n');
}

export function downloadPdfReport(dataset: ParsedDataset, aiAnalysis: AIAnalysisResult | null): void {
  const { profile } = dataset;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;
  let y = 44;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 48) {
      doc.addPage();
      y = 44;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(76, 29, 149); // Deep purple
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addWrappedText = (text: string, fontSize = 9.5, bold = false, color: [number, number, number] = [30, 41, 59]) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const wrapped = doc.splitTextToSize(text, pageWidth - margin * 2);
    ensureSpace(wrapped.length * (fontSize + 3.5) + 6);
    doc.text(wrapped, margin, y);
    y += wrapped.length * (fontSize + 3.5) + 4;
  };

  // Header Banner
  doc.setFillColor(76, 29, 149);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text('Retail & E-Commerce AI Analytics Advisor', margin, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(221, 214, 254);
  doc.text(
    `Dataset: ${profile.fileName}${dataset.isSampleDataset ? ' (Synthetic Sample)' : ''}  |  Generated: ${new Date().toLocaleDateString()}`,
    margin,
    56
  );
  y = 104;

  // 1. Dataset Overview
  addSectionTitle('1. Dataset Overview');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: [
      ['Total Records', profile.totalRecords.toLocaleString(), 'Total Columns', String(profile.totalColumns)],
      ['Numeric Columns', String(profile.numericColumnCount), 'Categorical Columns', String(profile.categoricalColumnCount)],
      ['Date Columns', String(profile.dateColumnCount), 'Text Columns', String(profile.textColumnCount)],
      [
        'Missing Cells',
        `${profile.totalMissingCells} (${profile.missingCellPercentage.toFixed(2)}%)`,
        'Duplicate Rows',
        String(profile.duplicateRecordCount),
      ],
    ],
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [109, 40, 217] },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // 2. Data Profiling
  const numericCols = profile.columns.filter((c) => c.numericStats);
  if (numericCols.length > 0) {
    addSectionTitle('2. Data Profiling — Numeric Descriptive Statistics');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Column', 'Valid', 'Missing', 'Mean', 'Median', 'Min', 'Max', 'Std Dev', 'Outliers']],
      body: numericCols.map((c) => {
        const s = c.numericStats!;
        return [
          c.name,
          String(s.count),
          String(c.missingCount),
          s.mean.toFixed(2),
          s.median.toFixed(2),
          s.min.toFixed(2),
          s.max.toFixed(2),
          s.stdDev.toFixed(2),
          String(s.outlierCount),
        ];
      }),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [37, 99, 235] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // 3. Data Quality Observations
  addSectionTitle('3. Data-Quality Observations & Preprocessing Recommendations');
  if (profile.qualityIssues.length === 0) {
    addWrappedText('No major data quality issues detected across automated checks.');
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Severity', 'Category', 'Column', 'Observation & Preprocessing Suggestion']],
      body: profile.qualityIssues.map((q) => [
        q.severity.toUpperCase(),
        q.category,
        q.column,
        `${q.description}\nSuggestion: ${q.suggestion}`,
      ]),
      styles: { fontSize: 8, cellPadding: 5 },
      columnStyles: { 0: { cellWidth: 52 }, 1: { cellWidth: 85 }, 2: { cellWidth: 85 } },
      headStyles: { fillColor: [76, 29, 149] },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // 4 & 5. AI Objectives & Insights
  if (aiAnalysis) {
    addSectionTitle('4. Executive AI Summary & Preprocessing Roadmap');
    addWrappedText(aiAnalysis.executiveSummary, 9.5);
    addWrappedText(`Advisory Notice: ${aiAnalysis.scoreDisclaimer}`, 8.5, true, [37, 99, 235]);
    aiAnalysis.preprocessingRoadmap.forEach((step, idx) => {
      addWrappedText(`${idx + 1}. ${step}`, 9);
    });
    y += 6;

    addSectionTitle('5. Analytical Objectives & Ranked ML Algorithms');
    aiAnalysis.objectives.forEach((obj, idx) => {
      addWrappedText(`${idx + 1}. ${obj.businessObjective} (${obj.category})`, 11, true, [76, 29, 149]);
      addWrappedText(`Target Variable: ${obj.targetVariable} | Input Variables: ${obj.inputVariables.join(', ')}`, 8.5, true);
      addWrappedText(`Analytical Approach: ${obj.analyticalApproach}`, 9);
      addWrappedText(`Best-Suited Algorithm: ${obj.bestSuitedAlgorithm} — ${obj.bestAlgorithmJustification}`, 9);

      autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['Rank', 'Algorithm', 'Family', 'Suitability*', 'Rationale']],
        body: obj.rankedAlgorithms.map((alg) => [
          `#${alg.rank}`,
          alg.algorithmName,
          alg.algorithmFamily,
          `${alg.suitabilityScore}/100`,
          alg.reasonForRanking,
        ]),
        styles: { fontSize: 8, cellPadding: 4 },
        columnStyles: { 0: { cellWidth: 34 }, 3: { cellWidth: 58 } },
        headStyles: { fillColor: [109, 40, 217] },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

      addWrappedText(`Preprocessing: ${obj.preprocessingRequirements.join('; ')}`, 8.5);
      addWrappedText(`Statistical Techniques: ${obj.statisticalTechniques.join('; ')}`, 8.5);
      addWrappedText(`Business Applications: ${obj.businessApplications.join('; ')}`, 8.5);
      addWrappedText(`Expected Outcomes: ${obj.expectedOutcomes.join('; ')}`, 8.5);
      addWrappedText(`Limitations: ${obj.limitations.join('; ')}`, 8.5);
      y += 8;
    });

    addSectionTitle('6. Dataset-Grounded Business Insights');
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Priority', 'Dimension', 'Finding & Evidence', 'Recommended Action']],
      body: aiAnalysis.businessInsights.map((ins) => [
        ins.priority,
        ins.dimension,
        `${ins.title}: ${ins.finding}\nEvidence: ${ins.evidenceSummary}`,
        ins.recommendedAction,
      ]),
      styles: { fontSize: 8, cellPadding: 5 },
      columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 85 } },
      headStyles: { fillColor: [37, 99, 235] },
    });
  }

  const safeName = profile.fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`${safeName}_AI_Analytics_Report.pdf`);
}
