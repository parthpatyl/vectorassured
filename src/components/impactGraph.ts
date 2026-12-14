// Interactive radial SVG dependency graph visualizing propagated mechanical, thermal, and electrical edges per part.
import { PARTS, type PartId, type ScenarioData } from '../data/scenarios';

// Render clickable SVG hub-and-spoke graph linking the inspected part to its impacted neighbors.
export function renderImpactGraphSvg(
  scenario: ScenarioData,
  selectedPart: PartId,
  onSelect: (partId: PartId) => void,
): string {
  const assessment = scenario.assessments[selectedPart];
  const centerSpec = PARTS[selectedPart];
  const edges = assessment.edges;

  const w = 330;
  const h = 204;
  const cx = w / 2;
  const cy = h / 2;
  const rx = 116;
  const ry = 70;

  const riskVar = (risk: string): string => {
    if (risk === 'high') return 'var(--risk-high)';
    if (risk === 'medium') return 'var(--risk-med)';
    if (risk === 'low') return 'var(--risk-low)';
    return 'var(--risk-none)';
  };

  if (edges.length === 0) {
    return `
      <svg class="impact-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Impact graph for ${centerSpec.name}">
        <circle cx="${cx}" cy="${cy}" r="22" fill="none" stroke="${riskVar(assessment.risk)}" stroke-width="1.5" stroke-opacity="0.35"/>
        <circle cx="${cx}" cy="${cy}" r="11" fill="var(--panel-solid)" stroke="${riskVar(assessment.risk)}" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="3.5" fill="${riskVar(assessment.risk)}"/>
        <text x="${cx}" y="${cy - 28}" text-anchor="middle" class="ig-node-label">${centerSpec.shortLabel}</text>
        <text x="${cx}" y="${cy + 42}" text-anchor="middle" class="ig-empty-note">Isolated node · zero downstream impact paths</text>
      </svg>
    `;
  }

  const nodeMarkup: string[] = [];
  const edgeMarkup: string[] = [];

  edges.forEach((edge, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / edges.length;
    const nx = cx + Math.cos(angle) * rx;
    const ny = cy + Math.sin(angle) * ry;
    const targetSpec = PARTS[edge.target];
    const targetRisk = scenario.assessments[edge.target].risk;
    const col = riskVar(targetRisk);

    const lx = cx + (nx - cx) * 0.58;
    const ly = cy + (ny - cy) * 0.58;

    edgeMarkup.push(`
      <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="${col}" stroke-opacity="0.22" stroke-width="1.5" />
      <line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" class="ig-flow-line" stroke="${col}" stroke-width="1.6" stroke-dasharray="4 5" />
      <rect x="${lx - 31}" y="${ly - 7.5}" width="62" height="14" rx="4" fill="var(--panel-solid)" fill-opacity="0.95" />
      <text x="${lx}" y="${ly + 2.5}" text-anchor="middle" class="ig-edge-label">${edge.label}</text>
    `);

    nodeMarkup.push(`
      <g class="ig-node" data-part="${edge.target}" tabindex="0" role="button" aria-label="Inspect ${targetSpec.name}">
        <circle cx="${nx}" cy="${ny}" r="15" fill="transparent" />
        <circle cx="${nx}" cy="${ny}" r="8" fill="var(--panel-solid)" stroke="${col}" stroke-width="2" />
        <circle cx="${nx}" cy="${ny}" r="2.6" fill="${col}" />
        <text x="${nx}" y="${ny + (ny < cy ? -13 : 19)}" text-anchor="middle" class="ig-node-label">${targetSpec.shortLabel}</text>
      </g>
    `);
  });

  const centerCol = riskVar(assessment.risk);
  const svg = `
    <svg class="impact-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Impact graph for ${centerSpec.name}">
      ${edgeMarkup.join('')}
      ${nodeMarkup.join('')}
      <g class="ig-center">
        <circle cx="${cx}" cy="${cy}" r="21" fill="var(--panel-solid)" fill-opacity="0.88" stroke="${centerCol}" stroke-opacity="0.3" stroke-width="1.2" />
        <circle cx="${cx}" cy="${cy}" r="11" fill="var(--panel-solid)" stroke="${centerCol}" stroke-width="2.4" />
        <circle cx="${cx}" cy="${cy}" r="3.4" fill="${centerCol}" />
        <rect x="${cx - 26}" y="${cy + 14}" width="52" height="14" rx="4" fill="var(--panel-solid)" fill-opacity="0.96" />
        <text x="${cx}" y="${cy + 24}" text-anchor="middle" class="ig-center-label">${centerSpec.shortLabel}</text>
      </g>
    </svg>
  `;

  // Bind click events in caller after DOM injection via attachImpactGraphEvents
  void onSelect;
  return svg;
}

export function attachImpactGraphEvents(
  container: HTMLElement,
  onSelect: (partId: PartId) => void,
): void {
  container.querySelectorAll<SVGGElement>('.ig-node[data-part]').forEach((node) => {
    const partId = node.dataset.part as PartId | undefined;
    if (!partId) return;
    node.addEventListener('click', () => onSelect(partId));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect(partId);
      }
    });
  });
}
