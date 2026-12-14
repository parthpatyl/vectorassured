// Pure state helpers mapping scroll runway progress, inspector tabs, mobile panes, and telemetry rail focus.
export type InspectorTab = 'overview' | 'checks';
export type MobileConsolePane = 'steps' | 'stage' | 'inspector';

export interface ConsoleUiState {
  inspectorTab: InspectorTab;
  mobilePane: MobileConsolePane;
}

export interface TelemetrySectionDef {
  id: string;
  label: string;
  code: string;
}

export const TELEMETRY_SECTIONS: TelemetrySectionDef[] = [
  { id: 'top', label: 'Overview', code: '00' },
  { id: 'console', label: 'Live model', code: '01' },
  { id: 'risk', label: 'Risk model', code: '02' },
  { id: 'how', label: 'Workflow', code: '03' },
  { id: 'why', label: 'PLM boundary', code: '04' },
  { id: 'industries', label: 'Industries', code: '05' },
  { id: 'security', label: 'Security', code: '06' },
];

export function createInitialConsoleUiState(): ConsoleUiState {
  return {
    inspectorTab: 'overview',
    mobilePane: 'stage',
  };
}

export function setInspectorTab(state: ConsoleUiState, tab: InspectorTab): ConsoleUiState {
  return { ...state, inspectorTab: tab };
}

export function setMobileConsolePane(
  state: ConsoleUiState,
  pane: MobileConsolePane,
): ConsoleUiState {
  return { ...state, mobilePane: pane };
}

export function computeStepFromProgress(progress: number, totalSteps: number): number {
  if (totalSteps <= 1) return 0;
  const clamped = Math.min(1, Math.max(0, progress));
  return Math.min(totalSteps - 1, Math.floor(clamped * totalSteps));
}

export interface ScrollTargetParams {
  stepIndex: number;
  totalSteps: number;
  runwayTopDoc: number;
  runwayHeight: number;
  viewportHeight: number;
  headerOffset: number;
}

export function computeScrollTargetY(params: ScrollTargetParams): number {
  const { stepIndex, totalSteps, runwayTopDoc, runwayHeight, viewportHeight, headerOffset } = params;
  const clampedStep = Math.max(0, Math.min(totalSteps - 1, stepIndex));
  const maxTravel = Math.max(1, runwayHeight - (viewportHeight - headerOffset));
  const targetRatio = (clampedStep + 0.45) / Math.max(1, totalSteps);
  return runwayTopDoc - headerOffset + targetRatio * maxTravel;
}

export function getActiveSectionId(
  positions: Array<{ id: string; top: number }>,
  thresholdY: number,
): string {
  if (positions.length === 0) return 'top';
  let active = positions[0].id;
  for (const pos of positions) {
    if (pos.top <= thresholdY) {
      active = pos.id;
    }
  }
  return active;
}
