import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PART_ORDER } from '../src/data/scenarios';
import { CAD_PART_SPECS } from '../src/three/cadGeometry';
import { mapNodeNameToPartId } from '../src/three/gltfDroneLoader';
import { evaluateScrollCamera } from '../src/three/scrollCamera';

describe('Realistic 3D Drone Upgrade', () => {
  it('maps external GLTF node names via manifest overrides and fuzzy keywords', () => {
    expect(mapNodeNameToPartId('Custom_Node_01', { Custom_Node_01: 'gimbal' })).toBe('gimbal');
    expect(mapNodeNameToPartId('M_Bracket_FR')).toBe('bracket');
    expect(mapNodeNameToPartId('Outrunner_Motor_Bell')).toBe('motor');
    expect(mapNodeNameToPartId('Prop_Blade_01')).toBe('propeller');
    expect(mapNodeNameToPartId('Gimbal_Yaw_Assy')).toBe('gimbal');
    expect(mapNodeNameToPartId('LiPo_6S_Battery')).toBe('battery');
    expect(mapNodeNameToPartId('Avionics_FC_PCB')).toBe('controller');
    expect(mapNodeNameToPartId('Carbon_Arm_Spar')).toBe('arm');
    expect(mapNodeNameToPartId('Chassis_Top_Frame')).toBe('frame');
    expect(mapNodeNameToPartId('Top_Canopy_Shell')).toBe('canopy');
    expect(mapNodeNameToPartId('Landing_Skid_Left')).toBe('landing');
    expect(mapNodeNameToPartId('Ambient_Ground_Plane')).toBeNull();
    expect(mapNodeNameToPartId('   ')).toBeNull();
  });

  it('evaluates CatmullRomCurve3 scroll camera poses cleanly with clamping and focus bias', () => {
    const bracketAnchor = new THREE.Vector3(1.1, 0.3, 1.1);
    const batteryAnchor = new THREE.Vector3(0, -0.4, -0.3);

    const pNeg = evaluateScrollCamera(-0.2, bracketAnchor);
    const pZero = evaluateScrollCamera(0, bracketAnchor);
    const pOne = evaluateScrollCamera(1, bracketAnchor);
    const pOver = evaluateScrollCamera(1.5, bracketAnchor);

    expect(pNeg.position.distanceTo(pZero.position)).toBeCloseTo(0, 5);
    expect(pOver.position.distanceTo(pOne.position)).toBeCloseTo(0, 5);

    // At step 04 (progress ~0.66), camera pose responds to the active changed part anchor
    const poseBracket = evaluateScrollCamera(0.66, bracketAnchor);
    const poseBattery = evaluateScrollCamera(0.66, batteryAnchor);
    expect(poseBracket.position.distanceTo(poseBattery.position)).toBeGreaterThan(0.5);
    expect(poseBracket.target.distanceTo(poseBattery.target)).toBeGreaterThan(0.3);
  });

  it('defines CAD geometry & mechanical vector specs for all 10 interactive parts', () => {
    for (const partId of PART_ORDER) {
      const spec = CAD_PART_SPECS[partId];
      expect(spec).toBeDefined();
      expect(spec.id).toBe(partId);
      expect(spec.basePos).toHaveLength(3);
      expect(spec.explodeOffset).toHaveLength(3);
      expect(spec.detailSummary.length).toBeGreaterThan(10);
    }
  });
});
