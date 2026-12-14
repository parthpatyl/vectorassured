import { describe, expect, it } from 'vitest';
import {
  computeStepFromProgress,
  computeScrollTargetY,
  getActiveSectionId,
  createInitialConsoleUiState,
  setInspectorTab,
  setMobileConsolePane,
  TELEMETRY_SECTIONS,
} from '../src/state/consoleState';

describe('consoleState', () => {
  it('maps normalized scroll progress deterministically to steps 0..5 and clamps out-of-range values', () => {
    expect(computeStepFromProgress(-0.2, 6)).toBe(0);
    expect(computeStepFromProgress(0, 6)).toBe(0);
    expect(computeStepFromProgress(0.18, 6)).toBe(1);
    expect(computeStepFromProgress(0.51, 6)).toBe(3);
    expect(computeStepFromProgress(0.85, 6)).toBe(5);
    expect(computeStepFromProgress(1.0, 6)).toBe(5);
    expect(computeStepFromProgress(1.4, 6)).toBe(5);
  });

  it('computes scroll target Y for a step inside the sticky runway', () => {
    const y0 = computeScrollTargetY({
      stepIndex: 0,
      totalSteps: 6,
      runwayTopDoc: 700,
      runwayHeight: 4000,
      viewportHeight: 900,
      headerOffset: 68,
    });
    const y5 = computeScrollTargetY({
      stepIndex: 5,
      totalSteps: 6,
      runwayTopDoc: 700,
      runwayHeight: 4000,
      viewportHeight: 900,
      headerOffset: 68,
    });
    expect(y0).toBeGreaterThan(600);
    expect(y5).toBeGreaterThan(y0);
  });

  it('manages inspector tabs (overview vs checks) and mobile pane selection cleanly', () => {
    let state = createInitialConsoleUiState();
    expect(state.inspectorTab).toBe('overview');
    expect(state.mobilePane).toBe('stage');

    state = setInspectorTab(state, 'checks');
    expect(state.inspectorTab).toBe('checks');

    state = setMobileConsolePane(state, 'inspector');
    expect(state.mobilePane).toBe('inspector');
  });

  it('tracks the active section from viewport positions', () => {
    expect(TELEMETRY_SECTIONS.length).toBeGreaterThanOrEqual(6);
    const active = getActiveSectionId(
      [
        { id: 'top', top: -1200 },
        { id: 'console', top: -400 },
        { id: 'risk', top: 140 },
        { id: 'how', top: 920 },
      ],
      220,
    );
    expect(active).toBe('risk');
  });
});
