/**
 * Excel Export Service — Professional styled export using ExcelJS
 * Aligned with Chrome extension's AnalysisView export (single-sheet, colored, with thumbnails)
 */
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import type { VideoAnalysisResult } from './videoAnalyzerService';
import type { ScriptGenerationResult } from './scriptGeneratorService';

// ─── Style Definitions (matching extension) ───

const FONT = 'Microsoft YaHei';

const STYLES = {
  mainTitle: {
    font: { name: FONT, size: 18, bold: true, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF4A90E2' } },
    alignment: { vertical: 'middle' as const, horizontal: 'center' as const, wrapText: true },
  },
  sectionTitle: {
    font: { name: FONT, size: 13, bold: true, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF7B68EE' } },
    alignment: { vertical: 'middle' as const, horizontal: 'center' as const, wrapText: true },
  },
  fieldName: {
    font: { name: FONT, size: 11, bold: true, color: { argb: 'FF2C3E50' } },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF5F7FA' } },
    alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
  },
  dataValue: {
    font: { name: FONT, size: 11 },
    alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
  },
  highlightNumber: {
    font: { name: FONT, size: 11, bold: true },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFFF3CD' } },
    alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
  },
  tagValue: {
    font: { name: FONT, size: 11 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFE3F2FD' } },
    alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
  },
  suggestionValue: {
    font: { name: FONT, size: 11 },
    fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF1F8E9' } },
    alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
  },
};

const BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCCCCCC' } },
  left: { style: 'thin', color: { argb: 'FFCCCCCC' } },
  bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } },
  right: { style: 'thin', color: { argb: 'FFCCCCCC' } },
};

const BORDER_DARK: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
};

// ─── Helpers ───

interface SectionRow {
  field: string;
  value: string | number;
  isHighlight?: boolean;
  isTag?: boolean;
  isSuggestion?: boolean;
  customHeight?: number;
}

function applyStyle(cell: ExcelJS.Cell, style: typeof STYLES.dataValue, border = BORDER) {
  if ('font' in style) cell.font = style.font as ExcelJS.Font;
  if ('fill' in style && (style as any).fill) cell.fill = (style as any).fill;
  if ('alignment' in style) cell.alignment = style.alignment as Partial<ExcelJS.Alignment>;
  cell.border = border;
}

function addSection(
  ws: ExcelJS.Worksheet,
  title: string,
  rows: SectionRow[],
  startRow: number
): number {
  if (rows.length === 0) return startRow;
  const endRow = startRow + rows.length - 1;

  // Merge A column for section title
  ws.mergeCells(startRow, 1, endRow, 1);
  const titleCell = ws.getCell(startRow, 1);
  titleCell.value = title;
  applyStyle(titleCell, STYLES.sectionTitle, BORDER_DARK);

  rows.forEach((row, i) => {
    const r = startRow + i;
    const fieldCell = ws.getCell(r, 2);
    const valueCell = ws.getCell(r, 3);

    fieldCell.value = row.field;
    applyStyle(fieldCell, STYLES.fieldName);

    valueCell.value = row.value;
    if (row.isHighlight) {
      applyStyle(valueCell, STYLES.highlightNumber);
    } else if (row.isTag) {
      applyStyle(valueCell, STYLES.tagValue);
    } else if (row.isSuggestion) {
      applyStyle(valueCell, STYLES.suggestionValue);
    } else {
      applyStyle(valueCell, STYLES.dataValue);
    }

    ws.getRow(r).height = row.customHeight || 25;
  });

  return endRow + 1;
}

/**
 * Capture a video frame at a specific time and return base64 JPEG.
 * Returns null if capture fails (CORS, timeout, etc).
 */
async function captureVideoFrame(videoUrl: string, timeSeconds: number): Promise<string | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';
    video.muted = true;

    const timeout = setTimeout(() => {
      cleanup();
      resolve(null);
    }, 10000);

    function cleanup() {
      clearTimeout(timeout);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      video.src = '';
      video.load();
    }

    function onSeeked() {
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        // Scale to max 210px wide (2x the Excel cell width for retina)
        const scale = Math.min(210 / w, 374 / h, 1);
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        cleanup();
        resolve(dataUrl);
      } catch {
        cleanup();
        resolve(null);
      }
    }

    function onError() {
      cleanup();
      resolve(null);
    }

    video.addEventListener('seeked', onSeeked, { once: true });
    video.addEventListener('error', onError, { once: true });
    video.src = videoUrl;
    video.load();

    video.addEventListener('loadedmetadata', () => {
      video.currentTime = Math.min(timeSeconds, video.duration - 0.1);
    }, { once: true });
  });
}

// ─── Analysis Export ───

export async function exportAnalysisToExcel(
  result: VideoAnalysisResult,
  filename?: string,
  sceneLabels?: { sceneDescription?: string; characterActions?: string; originalDialogue?: string; translatedDialogue?: string; subtitleText?: string; productionTips?: string; keyFrame?: string }
): Promise<void> {
  const timestamp = new Date();
  const reportId = `R-${timestamp.getFullYear()}${String(timestamp.getMonth() + 1).padStart(2, '0')}${String(timestamp.getDate()).padStart(2, '0')}-${String(timestamp.getHours()).padStart(2, '0')}${String(timestamp.getMinutes()).padStart(2, '0')}`;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Creatop';
  workbook.created = timestamp;

  const ws = workbook.addWorksheet('Analysis Report', {
    properties: { defaultRowHeight: 20 },
  });

  ws.columns = [
    { width: 20 },  // A: section title / thumbnail
    { width: 20 },  // B: field name
    { width: 120 }, // C: value
  ];

  let row = 1;

  // ── Title Row ──
  ws.mergeCells(row, 1, row, 3);
  const titleCell = ws.getCell(row, 1);
  titleCell.value = `TikTok Video Analysis Report — ${reportId}`;
  applyStyle(titleCell, STYLES.mainTitle, BORDER_DARK);
  ws.getRow(row).height = 40;
  row += 2; // skip a blank row

  // ── 1. Basic Info ──
  row = addSection(ws, 'Basic Info', [
    { field: 'Title', value: result.videoOverview.title || 'N/A' },
    { field: 'Duration', value: result.videoDuration ? `${result.videoDuration}s` : 'N/A' },
    { field: 'Summary', value: result.videoOverview.contentSummary || '', customHeight: 50 },
  ], row);
  row++;

  // ── 2. Data Performance ──
  const perf = result.videoOverview.performance;
  if (perf) {
    row = addSection(ws, 'Data Performance', [
      { field: 'Views', value: perf.views || 'N/A', isHighlight: true },
      { field: 'Likes', value: perf.likes || 'N/A', isHighlight: true },
      { field: 'Comments', value: perf.comments || 'N/A', isHighlight: true },
      { field: 'Shares', value: perf.shares || 'N/A', isHighlight: true },
    ], row);
    row++;
  }

  // ── 3. Content Tags ──
  if (result.videoOverview.contentTags?.length) {
    row = addSection(ws, 'Content Tags', [
      { field: 'Tags', value: result.videoOverview.contentTags.join(', '), isTag: true },
    ], row);
    row++;
  }

  // ── 4. Core Analysis ──
  const coreRows: SectionRow[] = [];
  if (result.videoOverview.contentFormat) coreRows.push({ field: 'Content Format', value: result.videoOverview.contentFormat, customHeight: 50 });
  if (result.videoOverview.narrativeFramework) coreRows.push({ field: 'Narrative Framework', value: result.videoOverview.narrativeFramework, customHeight: 50 });
  if (result.videoOverview.coreHotspots) coreRows.push({ field: 'Key Highlights', value: result.videoOverview.coreHotspots, customHeight: 50 });
  if (result.videoOverview.popularFactors) coreRows.push({ field: 'Popular Factors', value: result.videoOverview.popularFactors, customHeight: 50 });
  if (coreRows.length > 0) {
    row = addSection(ws, 'Core Analysis', coreRows, row);
    row++;
  }

  // ── 5. Scene Breakdown ──
  if (result.sceneBreakdown.length > 0) {
    // Capture thumbnails in parallel (non-blocking)
    let thumbnails: (string | null)[] = [];
    if (result.videoPlayUrl) {
      try {
        thumbnails = await Promise.all(
          result.sceneBreakdown.map(scene =>
            captureVideoFrame(result.videoPlayUrl!, scene.startTime ?? 0)
          )
        );
      } catch {
        // thumbnails remain empty — no blocking
      }
    }

    for (let si = 0; si < result.sceneBreakdown.length; si++) {
      const scene = result.sceneBreakdown[si];

      // Scene header row (title | timeRange label | timeRange value)
      const headerCell = ws.getCell(row, 1);
      headerCell.value = `Scene ${si + 1}`;
      applyStyle(headerCell, STYLES.sectionTitle, BORDER_DARK);

      const timeLabelCell = ws.getCell(row, 2);
      timeLabelCell.value = 'Time Range';
      applyStyle(timeLabelCell, STYLES.fieldName);

      const timeValueCell = ws.getCell(row, 3);
      timeValueCell.value = scene.timeRange;
      applyStyle(timeValueCell, STYLES.dataValue);
      ws.getRow(row).height = 25;
      row++;

      // Dimension rows
      const dimStartRow = row;
      const dimensions: [string, string | undefined][] = [
        [sceneLabels?.sceneDescription || 'Scene Description', scene.sceneDescription],
        [sceneLabels?.characterActions || 'Character Actions', scene.characterActions],
        [sceneLabels?.originalDialogue || 'Original Dialogue', scene.originalDialogue],
        [sceneLabels?.translatedDialogue || 'Translated Dialogue', scene.translatedDialogue || scene.chineseDialogue],
        [sceneLabels?.subtitleText || 'Subtitle Text', scene.subtitleText],
        [sceneLabels?.productionTips || 'Production Tips', scene.productionTips],
        [sceneLabels?.keyFrame || 'Key Frame', scene.keyFrame],
      ];

      for (const [label, content] of dimensions) {
        if (!content) continue;
        const cellA = ws.getCell(row, 1);
        cellA.value = '';
        cellA.border = BORDER;

        const cellB = ws.getCell(row, 2);
        cellB.value = label;
        applyStyle(cellB, STYLES.fieldName);

        const cellC = ws.getCell(row, 3);
        cellC.value = content;
        applyStyle(cellC, STYLES.dataValue);

        const isLong = label === (sceneLabels?.sceneDescription || 'Scene Description') || label === (sceneLabels?.characterActions || 'Character Actions');
        ws.getRow(row).height = isLong ? 50 : 25;
        row++;
      }

      const dimEndRow = row - 1;

      // Merge A column for thumbnail area
      if (dimEndRow >= dimStartRow) {
        ws.mergeCells(dimStartRow, 1, dimEndRow, 1);

        // Insert thumbnail if available
        const thumb = thumbnails[si];
        if (thumb) {
          try {
            const base64Data = thumb.includes(',') ? thumb.split(',')[1] : thumb;
            const imageId = workbook.addImage({ base64: base64Data, extension: 'jpeg' });
            ws.addImage(imageId, {
              tl: { col: 0, row: dimStartRow - 1 },
              ext: { width: 105, height: 187 },
              editAs: 'oneCell',
            });
          } catch {
            // skip thumbnail on error
          }
        }
      }

      row++; // gap between scenes
    }
  }

  // ── 6. Video Highlights ──
  if (result.videoSuggestions.strengths.length > 0) {
    row = addSection(ws, 'Video Highlights', result.videoSuggestions.strengths.slice(0, 3).map((s, i) => ({
      field: `Highlight ${i + 1}`, value: s, isSuggestion: true,
    })), row);
    row++;
  }

  // ── 7. Product Selling Points ──
  if (result.videoSuggestions.productHighlights.length > 0) {
    row = addSection(ws, 'Product Selling Points', result.videoSuggestions.productHighlights.slice(0, 3).map((s, i) => ({
      field: `Point ${i + 1}`, value: s, isSuggestion: true,
    })), row);
    row++;
  }

  // ── 8. Optimization Advice ──
  if (result.videoSuggestions.optimizationAdvice.length > 0) {
    row = addSection(ws, 'Optimization Advice', result.videoSuggestions.optimizationAdvice.slice(0, 3).map(a => ({
      field: a.title, value: `${a.description} | ${a.implementation}`, isSuggestion: true, customHeight: 35,
    })), row);
    row++;
  }

  // ── 9. Deep Insights ──
  if (result.deepInsights?.comprehensiveAnalysis) {
    const insightRows: SectionRow[] = [
      { field: 'Comprehensive Analysis', value: result.deepInsights.comprehensiveAnalysis, customHeight: 60 },
    ];
    if (result.deepInsights.competitiveAnalysis) insightRows.push({ field: 'Competitive Analysis', value: result.deepInsights.competitiveAnalysis, customHeight: 50 });
    if (result.deepInsights.audiencePsychology) insightRows.push({ field: 'Audience Psychology', value: result.deepInsights.audiencePsychology, customHeight: 50 });
    if (result.deepInsights.creativeMethodology) insightRows.push({ field: 'Creative Methodology', value: result.deepInsights.creativeMethodology, customHeight: 50 });
    row = addSection(ws, 'Deep Insights', insightRows, row);
  }

  // ── Write & Download ──
  const dateStr = `${timestamp.getFullYear()}-${String(timestamp.getMonth() + 1).padStart(2, '0')}-${String(timestamp.getDate()).padStart(2, '0')}`;
  const name = filename || `creatop_video_analysis_${dateStr}.xlsx`;
  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
}

// ─── Script Export ───

export async function exportScriptToExcel(
  result: ScriptGenerationResult,
  filename?: string
): Promise<void> {
  const timestamp = new Date();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Creatop';
  workbook.created = timestamp;

  const ws = workbook.addWorksheet('Script Report', {
    properties: { defaultRowHeight: 20 },
  });

  ws.columns = [
    { width: 15 },
    { width: 18 },
    { width: 120 },
  ];

  let row = 1;

  // Title
  ws.mergeCells(row, 1, row, 3);
  const titleCell = ws.getCell(row, 1);
  titleCell.value = `TikTok Script Report — ${result.scriptContent.metadata.title}`;
  applyStyle(titleCell, STYLES.mainTitle, BORDER_DARK);
  ws.getRow(row).height = 40;
  row += 2;

  // Metadata
  const meta = result.scriptContent.metadata;
  row = addSection(ws, 'Metadata', [
    { field: 'Title', value: meta.title },
    { field: 'Duration', value: `${meta.duration}s` },
    { field: 'Framework', value: meta.framework },
    { field: 'Product', value: meta.productName },
    { field: 'Viral Score', value: `${meta.viralScore}/10`, isHighlight: true },
    { field: 'Conversion Score', value: `${meta.conversionScore}/10`, isHighlight: true },
    ...(meta.qualityScore !== undefined ? [{ field: 'Quality Score', value: `${meta.qualityScore}/100`, isHighlight: true }] : []),
  ], row);
  row++;

  // Scenes
  for (let si = 0; si < result.scriptContent.scenes.length; si++) {
    const scene = result.scriptContent.scenes[si];
    const sceneRows: SectionRow[] = [
      { field: 'Time Range', value: scene.timeRange },
      { field: 'Type', value: scene.sceneType },
      { field: 'Visuals', value: scene.visualDescription, customHeight: 50 },
      { field: 'Actions', value: scene.characterActions || '' },
      { field: 'Dialogue', value: scene.originalDialogue },
    ];
    if (scene.visualDirection) sceneRows.push({ field: 'Direction', value: scene.visualDirection });
    if (scene.productIntegration) sceneRows.push({ field: 'Product Integration', value: scene.productIntegration });
    if (scene.emotionalTone) sceneRows.push({ field: 'Tone', value: scene.emotionalTone });
    if (scene.productionNotes) sceneRows.push({ field: 'Production Notes', value: scene.productionNotes });

    row = addSection(ws, `Scene ${si + 1}`, sceneRows, row);
    row++;
  }

  // Product Integration
  row = addSection(ws, 'Product Integration', [
    { field: 'Strategy', value: result.scriptAnalysis.productIntegration.strategy, customHeight: 40 },
    { field: 'Naturalness', value: `${result.scriptAnalysis.productIntegration.naturalness}%`, isHighlight: true },
    { field: 'Key Moments', value: result.scriptAnalysis.productIntegration.keyMoments.join(', ') },
  ], row);
  row++;

  // Execution Guidance
  const execRows: SectionRow[] = [];
  result.executionGuidance.shootingTips.forEach((t, i) => execRows.push({ field: `Shooting Tip ${i + 1}`, value: t }));
  result.executionGuidance.editingAdvice.forEach((t, i) => execRows.push({ field: `Editing ${i + 1}`, value: t }));
  execRows.push({ field: 'Best Time', value: result.executionGuidance.publishStrategy.bestTime });
  execRows.push({ field: 'Caption', value: result.executionGuidance.publishStrategy.caption, customHeight: 40 });
  execRows.push({ field: 'Hashtags', value: result.executionGuidance.publishStrategy.hashtags.join(', '), isTag: true });
  row = addSection(ws, 'Execution Guide', execRows, row);
  row++;

  // CTA & Predictions
  row = addSection(ws, 'CTA & Predictions', [
    { field: 'Primary CTA', value: result.scriptContent.ctaDesign.primary },
    { field: 'CTA Timing', value: result.scriptContent.ctaDesign.timing },
    { field: 'CTA Style', value: result.scriptContent.ctaDesign.style },
    { field: 'Expected View Rate', value: result.performancePrediction.expectedViewRate, isHighlight: true },
    { field: 'Expected Engagement', value: result.performancePrediction.expectedEngagement, isHighlight: true },
    { field: 'Conversion Potential', value: result.performancePrediction.conversionPotential, isHighlight: true },
  ], row);
  row++;

  // A/B Test
  if (result.performancePrediction.abTestSuggestions.length > 0) {
    row = addSection(ws, 'A/B Test Suggestions', result.performancePrediction.abTestSuggestions.map((s, i) => ({
      field: `Test ${i + 1}`, value: s, isSuggestion: true,
    })), row);
  }

  // Write & Download
  const dateStr = `${timestamp.getFullYear()}-${String(timestamp.getMonth() + 1).padStart(2, '0')}-${String(timestamp.getDate()).padStart(2, '0')}`;
  const name = filename || `creatop_script_${dateStr}.xlsx`;
  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
}
