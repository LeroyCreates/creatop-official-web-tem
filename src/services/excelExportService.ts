/**
 * Excel Export Service
 * Exports analysis results and scripts to .xlsx format
 */
import * as XLSX from 'xlsx';
import type { VideoAnalysisResult } from './videoAnalyzerService';
import type { ScriptGenerationResult } from './scriptGeneratorService';

export function exportAnalysisToExcel(result: VideoAnalysisResult, filename?: string): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Overview
  const overviewData = [
    ['Title', result.videoOverview.title],
    ['Tags', result.videoOverview.contentTags.join(', ')],
    ['Summary', result.videoOverview.contentSummary],
    ['Core Hotspots', result.videoOverview.coreHotspots],
    ['Popular Factors', result.videoOverview.popularFactors],
    [''],
    ['Performance Metrics'],
    ['Views', result.videoOverview.performance?.views || 'N/A'],
    ['Likes', result.videoOverview.performance?.likes || 'N/A'],
    ['Comments', result.videoOverview.performance?.comments || 'N/A'],
    ['Shares', result.videoOverview.performance?.shares || 'N/A'],
  ];
  const wsOverview = XLSX.utils.aoa_to_sheet(overviewData);
  XLSX.utils.book_append_sheet(wb, wsOverview, 'Overview');

  // Sheet 2: Scene Breakdown
  const sceneHeaders = ['Time Range', 'Duration', 'Scene Description', 'Actions', 'Dialogue', 'Translation', 'Subtitles', 'Production Tips', 'Key Frame'];
  const sceneRows = result.sceneBreakdown.map(s => [
    s.timeRange, `${s.duration}s`, s.sceneDescription, s.characterActions || '',
    s.originalDialogue || '', s.chineseDialogue || '', s.subtitleText || '',
    s.productionTips || '', s.keyFrame || '',
  ]);
  const wsScenes = XLSX.utils.aoa_to_sheet([sceneHeaders, ...sceneRows]);
  XLSX.utils.book_append_sheet(wb, wsScenes, 'Scene Breakdown');

  // Sheet 3: Suggestions
  const sugData = [
    ['Strengths'],
    ...result.videoSuggestions.strengths.map(s => [s]),
    [''],
    ['Product Highlights'],
    ...result.videoSuggestions.productHighlights.map(s => [s]),
    [''],
    ['Optimization Advice'],
    ['Title', 'Description', 'Implementation'],
    ...result.videoSuggestions.optimizationAdvice.map(a => [a.title, a.description, a.implementation]),
  ];
  const wsSuggestions = XLSX.utils.aoa_to_sheet(sugData);
  XLSX.utils.book_append_sheet(wb, wsSuggestions, 'Suggestions');

  // Sheet 4: Deep Insights
  if (result.deepInsights?.comprehensiveAnalysis) {
    const insightData = [
      ['Comprehensive Analysis'],
      [result.deepInsights.comprehensiveAnalysis],
      [''],
      ...(result.deepInsights.competitiveAnalysis ? [['Competitive Analysis'], [result.deepInsights.competitiveAnalysis], ['']] : []),
      ...(result.deepInsights.audiencePsychology ? [['Audience Psychology'], [result.deepInsights.audiencePsychology], ['']] : []),
      ...(result.deepInsights.creativeMethodology ? [['Creative Methodology'], [result.deepInsights.creativeMethodology]] : []),
    ];
    const wsInsights = XLSX.utils.aoa_to_sheet(insightData);
    XLSX.utils.book_append_sheet(wb, wsInsights, 'Deep Insights');
  }

  const name = filename || `video-analysis-${Date.now()}.xlsx`;
  XLSX.writeFile(wb, name);
}

export function exportScriptToExcel(result: ScriptGenerationResult, filename?: string): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Metadata
  const meta = result.scriptContent.metadata;
  const metaData = [
    ['Title', meta.title],
    ['Duration', `${meta.duration}s`],
    ['Framework', meta.framework],
    ['Product', meta.productName],
    ['Viral Score', `${meta.viralScore}/10`],
    ['Conversion Score', `${meta.conversionScore}/10`],
    ['Quality Score', meta.qualityScore !== undefined ? `${meta.qualityScore}/100` : 'N/A'],
    [''],
    ['Product Integration'],
    ['Strategy', result.scriptAnalysis.productIntegration.strategy],
    ['Naturalness', `${result.scriptAnalysis.productIntegration.naturalness}%`],
    ['Key Moments', result.scriptAnalysis.productIntegration.keyMoments.join(', ')],
  ];
  const wsMeta = XLSX.utils.aoa_to_sheet(metaData);
  XLSX.utils.book_append_sheet(wb, wsMeta, 'Metadata');

  // Sheet 2: Scenes
  const sceneHeaders = ['Time', 'Duration', 'Type', 'Visuals', 'Actions', 'Dialogue', 'Direction', 'Product Integration', 'Tone', 'Production Notes'];
  const sceneRows = result.scriptContent.scenes.map(s => [
    s.timeRange, `${s.duration}s`, s.sceneType, s.visualDescription,
    s.characterActions, s.originalDialogue, s.visualDirection,
    s.productIntegration, s.emotionalTone, s.productionNotes,
  ]);
  const wsScenes = XLSX.utils.aoa_to_sheet([sceneHeaders, ...sceneRows]);
  XLSX.utils.book_append_sheet(wb, wsScenes, 'Scenes');

  // Sheet 3: Execution Guidance
  const execData = [
    ['Shooting Tips'],
    ...result.executionGuidance.shootingTips.map(t => [t]),
    [''],
    ['Editing Advice'],
    ...result.executionGuidance.editingAdvice.map(t => [t]),
    [''],
    ['Publish Strategy'],
    ['Best Time', result.executionGuidance.publishStrategy.bestTime],
    ['Caption', result.executionGuidance.publishStrategy.caption],
    ['Hashtags', result.executionGuidance.publishStrategy.hashtags.join(', ')],
  ];
  const wsExec = XLSX.utils.aoa_to_sheet(execData);
  XLSX.utils.book_append_sheet(wb, wsExec, 'Execution');

  // Sheet 4: CTA & Predictions
  const ctaData = [
    ['CTA Design'],
    ['Primary CTA', result.scriptContent.ctaDesign.primary],
    ['Timing', result.scriptContent.ctaDesign.timing],
    ['Style', result.scriptContent.ctaDesign.style],
    [''],
    ['Performance Prediction'],
    ['Expected View Rate', result.performancePrediction.expectedViewRate],
    ['Expected Engagement', result.performancePrediction.expectedEngagement],
    ['Conversion Potential', result.performancePrediction.conversionPotential],
    [''],
    ['A/B Test Suggestions'],
    ...result.performancePrediction.abTestSuggestions.map(s => [s]),
  ];
  const wsCta = XLSX.utils.aoa_to_sheet(ctaData);
  XLSX.utils.book_append_sheet(wb, wsCta, 'CTA & Predictions');

  const name = filename || `script-${Date.now()}.xlsx`;
  XLSX.writeFile(wb, name);
}
