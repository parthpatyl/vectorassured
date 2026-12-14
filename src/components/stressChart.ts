// SVG stress-strength interference plotter comparing baseline and revised load distributions against material strength.
import type { PartAssessment } from '../data/scenarios';

// Normal probability density helper used to sample smooth stress and strength distribution curves.
function gaussian(x: number, mean: number, std: number): number {
  const z = (x - mean) / std;
  return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
}

export function renderStressInterferenceSvg(assessment: PartAssessment): string {
  const { loadMeanBefore, loadMeanAfter, loadStd, strengthMean, strengthStd } = assessment.stressModel;

  const w = 520;
  const h = 190;
  const padL = 20;
  const padR = 20;
  const padT = 24;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const samples = 90;
  const maxPeak = Math.max(
    gaussian(loadMeanBefore, loadMeanBefore, loadStd),
    gaussian(loadMeanAfter, loadMeanAfter, loadStd),
    gaussian(strengthMean, strengthMean, strengthStd),
  );

  const toX = (val: number) => padL + (val / 110) * plotW;
  const toY = (pdf: number) => padT + plotH - (pdf / maxPeak) * (plotH - 8);

  const buildPath = (mean: number, std: number, closeArea = false): string => {
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const xVal = (i / samples) * 110;
      const yVal = toY(gaussian(xVal, mean, std));
      pts.push(`${i === 0 ? 'M' : 'L'}${toX(xVal).toFixed(1)},${yVal.toFixed(1)}`);
    }
    if (closeArea) {
      pts.push(`L${toX(110).toFixed(1)},${(padT + plotH).toFixed(1)}`);
      pts.push(`L${toX(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`);
    }
    return pts.join(' ');
  };

  // Overlap interference tail path (min of LoadAfter and Strength)
  const overlapPts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const xVal = (i / samples) * 110;
    const minPdf = Math.min(
      gaussian(xVal, loadMeanAfter, loadStd),
      gaussian(xVal, strengthMean, strengthStd),
    );
    overlapPts.push(`${i === 0 ? 'M' : 'L'}${toX(xVal).toFixed(1)},${toY(minPdf).toFixed(1)}`);
  }
  overlapPts.push(`L${toX(110).toFixed(1)},${(padT + plotH).toFixed(1)} L${toX(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`);

  const riskColor =
    assessment.risk === 'high'
      ? 'var(--risk-high)'
      : assessment.risk === 'medium'
        ? 'var(--risk-med)'
        : 'var(--risk-low)';

  return `
    <svg class="stress-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Stress-strength interference plot">
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--border)" stroke-width="1" />

      <!-- Pre-change load dashed curve -->
      <path d="${buildPath(loadMeanBefore, loadStd)}" fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.7" />

      <!-- Post-change load curve -->
      <path d="${buildPath(loadMeanAfter, loadStd, true)}" fill="${riskColor}" fill-opacity="0.12" stroke="none" />
      <path d="${buildPath(loadMeanAfter, loadStd)}" fill="none" stroke="${riskColor}" stroke-width="2.2" />

      <!-- Material strength curve -->
      <path d="${buildPath(strengthMean, strengthStd, true)}" fill="var(--accent)" fill-opacity="0.1" stroke="none" />
      <path d="${buildPath(strengthMean, strengthStd)}" fill="none" stroke="var(--accent)" stroke-width="2.2" />

      <!-- Failure tail interference overlap -->
      <path d="${overlapPts.join(' ')}" fill="${riskColor}" fill-opacity="0.45" />

      <!-- Labels -->
      <text x="${toX(loadMeanBefore).toFixed(1)}" y="${(padT + 8).toFixed(1)}" text-anchor="middle" class="sc-label sc-muted">Before</text>
      <text x="${toX(loadMeanAfter).toFixed(1)}" y="${(padT + 8).toFixed(1)}" text-anchor="middle" class="sc-label" fill="${riskColor}">Load (after)</text>
      <text x="${toX(strengthMean).toFixed(1)}" y="${(padT + 8).toFixed(1)}" text-anchor="middle" class="sc-label" fill="var(--accent)">Fatigue strength</text>
      <text x="${w / 2}" y="${h - 10}" text-anchor="middle" class="sc-axis">STRESS / STRENGTH SPECTRUM · OVERLAP SHADED = P(FAILURE) ${assessment.stressModel.pFailureAfter}</text>
    </svg>
  `;
}
