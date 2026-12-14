// Procedural CAD geometry primitives (plates, slotted motor brackets, airfoil blades, domes) and explode offsets.
import * as THREE from 'three';
import type { PartId } from '../data/scenarios';

export interface CadPartSpec {
  id: PartId;
  basePos: [number, number, number];
  explodeOffset: [number, number, number];
  detailSummary: string;
}

export const CAD_PART_SPECS: Record<PartId, CadPartSpec> = {
  frame: {
    id: 'frame',
    basePos: [0, 0, 0],
    explodeOffset: [0, 0, 0],
    detailSummary: 'Beveled 3K carbon X-plates with lightening pockets & knurled standoffs',
  },
  arm: {
    id: 'arm',
    basePos: [0, 0.02, 0],
    explodeOffset: [0, 0.08, 0],
    detailSummary: 'Tapered carbon spars with CNC clevis clamps & radial separation',
  },
  bracket: {
    id: 'bracket',
    basePos: [0, 0.06, 0],
    explodeOffset: [0, 0.34, 0],
    detailSummary: 'Slotted CNC 7075-T6 motor clamp rings with M3 socket cap screws',
  },
  motor: {
    id: 'motor',
    basePos: [0, 0.2, 0],
    explodeOffset: [0, 0.72, 0],
    detailSummary: 'Lathed vented outrunner bells with visible copper stator coils',
  },
  propeller: {
    id: 'propeller',
    basePos: [0, 0.36, 0],
    explodeOffset: [0, 1.15, 0],
    detailSummary: 'Lofted pitch-twisted airfoil tri-blades with CNC spinner nuts',
  },
  controller: {
    id: 'controller',
    basePos: [0, 0.21, 0],
    explodeOffset: [0, 0.54, 0],
    detailSummary: 'Dual-IMU PCB stack on silicone grommets with SMD chips & headers',
  },
  canopy: {
    id: 'canopy',
    basePos: [0, 0.4, 0],
    explodeOffset: [0, 1.18, 0],
    detailSummary: 'Aerodynamic composite shroud with forward pitot cooling scoop',
  },
  battery: {
    id: 'battery',
    basePos: [0, -0.27, -0.06],
    explodeOffset: [0, -0.44, -0.46],
    detailSummary: '6S LiPo hardcase pack with retention straps & XT90 pigtail lead',
  },
  gimbal: {
    id: 'gimbal',
    basePos: [0, -0.23, 0.7],
    explodeOffset: [0, -0.34, 0.56],
    detailSummary: '3-axis stabilized yoke with damper balls, hood & multi-coat optical lens',
  },
  landing: {
    id: 'landing',
    basePos: [0, -0.61, 0],
    explodeOffset: [0, -0.92, 0],
    detailSummary: 'Angled tubular carbon skids with T-gussets & rubber touchdown caps',
  },
};

/**
 * Chamfered X-frame deck using ExtrudeGeometry + lightening holes.
 */
export function createFramePlateGeometry(scale = 1): THREE.BufferGeometry {
  const hw = 0.56 * scale;
  const hl = 0.7 * scale;
  const waist = 0.36 * scale;
  const ch = 0.1 * scale;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + ch, -hl);
  shape.lineTo(hw - ch, -hl);
  shape.lineTo(hw, -hl + ch);
  shape.lineTo(hw, -hl * 0.42);
  shape.lineTo(waist, -hl * 0.18);
  shape.lineTo(waist, hl * 0.18);
  shape.lineTo(hw, hl * 0.42);
  shape.lineTo(hw, hl - ch);
  shape.lineTo(hw - ch, hl);
  shape.lineTo(-hw + ch, hl);
  shape.lineTo(-hw, hl - ch);
  shape.lineTo(-hw, hl * 0.42);
  shape.lineTo(-waist, hl * 0.18);
  shape.lineTo(-waist, -hl * 0.18);
  shape.lineTo(-hw, -hl * 0.42);
  shape.lineTo(-hw, -hl + ch);
  shape.closePath();

  // Central avionics weight-relief pocket
  const hole = new THREE.Path();
  const rw = 0.14 * scale;
  const rl = 0.24 * scale;
  hole.moveTo(-rw, -rl);
  hole.lineTo(rw, -rl);
  hole.lineTo(rw, rl);
  hole.lineTo(-rw, rl);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

/**
 * Lathed slotted motor bell profile with chamfered top shoulder.
 */
export function createMotorBellGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.02, -0.085),
    new THREE.Vector2(0.15, -0.085),
    new THREE.Vector2(0.162, -0.072),
    new THREE.Vector2(0.162, 0.048),
    new THREE.Vector2(0.138, 0.078),
    new THREE.Vector2(0.055, 0.085),
    new THREE.Vector2(0.022, 0.085),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

/**
 * CNC motor mount clamp ring with chamfered flange.
 */
export function createMountBracketGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.08, -0.045),
    new THREE.Vector2(0.165, -0.045),
    new THREE.Vector2(0.17, -0.02),
    new THREE.Vector2(0.15, 0.025),
    new THREE.Vector2(0.14, 0.045),
    new THREE.Vector2(0.08, 0.045),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

/**
 * Twisted-airfoil propeller blade BufferGeometry (root-to-tip chord taper & pitch washout).
 */
export function createAirfoilBladeGeometry(length = 0.62, pitchSign = 1): THREE.BufferGeometry {
  const segments = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments; // 0 = hub root, 1 = blade tip
    const x = 0.04 + t * (length - 0.04);
    const chord = (0.042 + Math.sin(t * Math.PI * 0.85) * 0.062) * (1 - t * 0.35);
    const thickness = 0.011 * (1 - t * 0.62);
    const pitchAngle = pitchSign * (0.34 - t * 0.21);

    const cosP = Math.cos(pitchAngle);
    const sinP = Math.sin(pitchAngle);

    // 4-point diamond airfoil cross-section: LE, upper, TE, lower
    const profile: Array<[number, number]> = [
      [-chord * 0.5, 0],
      [0, thickness],
      [chord * 0.5, 0],
      [0, -thickness * 0.6],
    ];

    for (let k = 0; k < 4; k++) {
      const [localZ, localY] = profile[k];
      const ry = localY * cosP - localZ * sinP;
      const rz = localY * sinP + localZ * cosP;
      positions.push(x, ry, rz);
      uvs.push(t, k / 4);
    }
  }

  for (let i = 0; i < segments; i++) {
    const base = i * 4;
    const next = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kNext = (k + 1) % 4;
      indices.push(base + k, next + k, next + kNext);
      indices.push(base + k, next + kNext, base + kNext);
    }
  }

  // Cap blade tip
  const tipBase = segments * 4;
  indices.push(tipBase, tipBase + 1, tipBase + 2);
  indices.push(tipBase, tipBase + 2, tipBase + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Faceted aerodynamic canopy shell via LatheGeometry scaled along Z.
 */
export function createCanopyDomeGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = (t * Math.PI) / 2;
    const r = Math.sin(angle) * 0.58;
    const y = Math.cos(angle) * 0.34 - 0.08;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.scale(0.95, 1, 1.32);
  return geo;
}

/**
 * XT90 power pigtail TubeGeometry curving from battery pack toward PCB rear.
 */
export function createBatteryLeadGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.14, 0.06, -0.36),
    new THREE.Vector3(0.24, 0.14, -0.44),
    new THREE.Vector3(0.18, 0.25, -0.34),
    new THREE.Vector3(0.08, 0.31, -0.22),
  ]);
  return new THREE.TubeGeometry(curve, 16, 0.022, 8, false);
}
