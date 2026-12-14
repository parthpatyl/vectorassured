// Assembles the 10-part procedural CAD quadrotor hierarchy with PBR materials and volumetric stress aura shells.
import * as THREE from 'three';
import { type PartId, type RiskLevel } from '../data/scenarios';
import {
  CAD_PART_SPECS,
  createAirfoilBladeGeometry,
  createBatteryLeadGeometry,
  createCanopyDomeGeometry,
  createFramePlateGeometry,
  createMotorBellGeometry,
  createMountBracketGeometry,
} from './cadGeometry';
import {
  createAnodizedMatteMaterial,
  createBrushedAlloyMaterial,
  createCanopyMaterial,
  createCarbonFiberMaterial,
  createCopperStatorMaterial,
  createOpticalLensMaterial,
  createPcbMaterial,
} from './pbrMaterials';
import { createStressAuraMaterial } from './shaders';

export interface PartRig {
  id: PartId;
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  meshes: THREE.Mesh[];
  materials: THREE.MeshPhysicalMaterial[];
  auraMeshes: THREE.Mesh[];
  auraMaterial: THREE.ShaderMaterial;
  radialHolders?: Array<{ group: THREE.Group; basePos: THREE.Vector3; radialOffset: THREE.Vector3 }>;
}

export interface BuiltDroneAssembly {
  partRigs: Map<PartId, PartRig>;
  pickables: THREE.Mesh[];
  rotorDiscs: THREE.Group[];
  gimbalYoke: THREE.Group;
}

const ARM_ANGLES = [
  Math.PI * 0.25,
  Math.PI * 0.75,
  Math.PI * 1.25,
  Math.PI * 1.75,
];
const ARM_REACH = 1.56;

export function buildProceduralCadDrone(
  rootGroup: THREE.Group,
  options: { withAura?: boolean; defaultRiskHex?: number } = {},
): BuiltDroneAssembly {
  const { withAura = true, defaultRiskHex = 0x64748b } = options;
  const partRigs = new Map<PartId, PartRig>();
  const pickables: THREE.Mesh[] = [];
  const rotorDiscs: THREE.Group[] = [];

  const createRig = (id: PartId): PartRig => {
    const spec = CAD_PART_SPECS[id];
    const group = new THREE.Group();
    group.name = `${id}Group`;
    group.position.set(...spec.basePos);
    rootGroup.add(group);

    const rig: PartRig = {
      id,
      group,
      basePos: new THREE.Vector3(...spec.basePos),
      explodeOffset: new THREE.Vector3(...spec.explodeOffset),
      meshes: [],
      materials: [],
      auraMeshes: [],
      auraMaterial: createStressAuraMaterial(defaultRiskHex, 0.0),
    };
    partRigs.set(id, rig);
    return rig;
  };

  const addMesh = (
    rig: PartRig,
    geometry: THREE.BufferGeometry,
    material: THREE.MeshPhysicalMaterial,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0],
    addAura = true,
    parent: THREE.Object3D = rig.group,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.partId = rig.id;
    parent.add(mesh);
    rig.meshes.push(mesh);
    if (!rig.materials.includes(material)) {
      rig.materials.push(material);
    }
    pickables.push(mesh);

    if (withAura && addAura) {
      const aura = new THREE.Mesh(geometry, rig.auraMaterial);
      aura.position.set(...pos);
      aura.rotation.set(...rot);
      aura.scale.setScalar(1.06);
      aura.visible = false;
      parent.add(aura);
      rig.auraMeshes.push(aura);
    }

    return mesh;
  };

  // 1. Centre Frame Plates + Knurled Alloy Standoffs
  const frameRig = createRig('frame');
  const carbonMat = createCarbonFiberMaterial();
  const alloyMat = createBrushedAlloyMaterial();
  const darkAnodized = createAnodizedMatteMaterial(0x1b212b);

  const topPlateGeo = createFramePlateGeometry(1.0);
  const botPlateGeo = createFramePlateGeometry(0.94);
  addMesh(frameRig, topPlateGeo, carbonMat, [0, 0.09, 0]);
  addMesh(frameRig, botPlateGeo, carbonMat, [0, -0.09, 0]);

  const standoffGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.175, 10);
  for (const [sx, sz] of [
    [-0.42, -0.52],
    [0.42, -0.52],
    [-0.42, 0.52],
    [0.42, 0.52],
    [-0.28, -0.18],
    [0.28, -0.18],
  ]) {
    addMesh(frameRig, standoffGeo, alloyMat, [sx, 0, sz], [0, 0, 0], false);
  }

  // 2. Tapered Carbon Arm Tubes + Root Clevis Clamps (with radial explosion vectors!)
  const armRig = createRig('arm');
  armRig.radialHolders = [];
  const armCarbonMat = createCarbonFiberMaterial();
  const armTubeGeo = new THREE.CylinderGeometry(0.044, 0.052, 1.32, 18);
  const clevisGeo = new THREE.BoxGeometry(0.18, 0.09, 0.14);

  ARM_ANGLES.forEach((angle, idx) => {
    const midR = 0.92;
    const baseVec = new THREE.Vector3(Math.cos(angle) * midR, 0, Math.sin(angle) * midR);
    const holder = new THREE.Group();
    holder.name = `armSub${idx}`;
    holder.position.copy(baseVec);
    holder.rotation.y = -angle;
    armRig.group.add(holder);

    armRig.radialHolders!.push({
      group: holder,
      basePos: baseVec,
      radialOffset: new THREE.Vector3(Math.cos(angle) * 0.34, 0, Math.sin(angle) * 0.34),
    });

    addMesh(armRig, armTubeGeo, armCarbonMat, [0, 0, 0], [0, 0, Math.PI / 2], true, holder);
    addMesh(armRig, clevisGeo, alloyMat, [-0.52, 0, 0], [0, 0, 0], false, holder);
  });

  // 3. Motor Mount Brackets (Slotted CNC 7075-T6 Rings + M3 Socket Cap Screws)
  const bracketRig = createRig('bracket');
  const bracketAlloy = createBrushedAlloyMaterial(0xa4b3c6);
  const clampGeo = createMountBracketGeometry();
  const gussetGeo = new THREE.BoxGeometry(0.24, 0.062, 0.15);
  const boltGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8);

  ARM_ANGLES.forEach((angle) => {
    const bx = Math.cos(angle) * ARM_REACH;
    const bz = Math.sin(angle) * ARM_REACH;
    addMesh(bracketRig, clampGeo, bracketAlloy, [bx, 0, bz]);
    addMesh(
      bracketRig,
      gussetGeo,
      bracketAlloy,
      [Math.cos(angle) * (ARM_REACH - 0.14), -0.018, Math.sin(angle) * (ARM_REACH - 0.14)],
      [0, -angle, 0],
      false,
    );
    // M3 fasteners
    for (const side of [-0.06, 0.06]) {
      const fx = Math.cos(angle) * (ARM_REACH - 0.16) - Math.sin(angle) * side;
      const fz = Math.sin(angle) * (ARM_REACH - 0.16) + Math.cos(angle) * side;
      addMesh(bracketRig, boltGeo, darkAnodized, [fx, 0.025, fz], [0, 0, 0], false);
    }
  });

  // 4. Brushless Motors (Lathed Bell + Visible Copper Stator Coils + Titanium Shaft)
  const motorRig = createRig('motor');
  const bellMat = createBrushedAlloyMaterial(0x7c8aa1);
  const copperMat = createCopperStatorMaterial();
  const bellGeo = createMotorBellGeometry();
  const statorGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.09, 18);
  const shaftGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 12);

  ARM_ANGLES.forEach((angle) => {
    const mx = Math.cos(angle) * ARM_REACH;
    const mz = Math.sin(angle) * ARM_REACH;
    addMesh(motorRig, bellGeo, bellMat, [mx, 0.02, mz]);
    addMesh(motorRig, statorGeo, copperMat, [mx, -0.02, mz], [0, 0, 0], false);
    addMesh(motorRig, shaftGeo, alloyMat, [mx, 0.12, mz], [0, 0, 0], false);
  });

  // 5. Propellers (Lofted Airfoil Tri-Blades + CNC Spinner Nut + Swept Tip Ring)
  const propRig = createRig('propeller');
  const propMat = createAnodizedMatteMaterial(0x28313e);
  const hubGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.05, 16);
  const nutGeo = new THREE.ConeGeometry(0.036, 0.055, 12);
  const bladeGeoCW = createAirfoilBladeGeometry(0.62, 1);
  const bladeGeoCCW = createAirfoilBladeGeometry(0.62, -1);

  ARM_ANGLES.forEach((angle, idx) => {
    const px = Math.cos(angle) * ARM_REACH;
    const pz = Math.sin(angle) * ARM_REACH;
    const spinner = new THREE.Group();
    spinner.name = `rotor${idx}`;
    spinner.position.set(px, 0, pz);

    addMesh(propRig, hubGeo, propMat, [0, 0, 0], [0, 0, 0], false, spinner);
    addMesh(propRig, nutGeo, alloyMat, [0, 0.048, 0], [0, 0, 0], false, spinner);

    const bladeGeo = idx % 2 === 0 ? bladeGeoCW : bladeGeoCCW;
    for (let b = 0; b < 3; b++) {
      const bAngle = (b * Math.PI * 2) / 3;
      addMesh(propRig, bladeGeo, propMat, [0, 0, 0], [0, -bAngle, 0], true, spinner);
    }

    const ringGeo = new THREE.RingGeometry(0.6, 0.625, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1d4ed8,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    spinner.add(ring);

    propRig.group.add(spinner);
    rotorDiscs.push(spinner);
  });

  // 6. Flight Controller PCB Stack (Dual IMU + SMD Chips + Header Blocks)
  const fcRig = createRig('controller');
  const pcbMat = createPcbMaterial();
  addMesh(fcRig, new THREE.BoxGeometry(0.56, 0.038, 0.56), pcbMat, [0, 0, 0]);
  addMesh(fcRig, new THREE.BoxGeometry(0.18, 0.025, 0.18), darkAnodized, [0, 0.03, 0], [0, 0, 0], false);
  addMesh(fcRig, new THREE.BoxGeometry(0.09, 0.024, 0.09), alloyMat, [-0.15, 0.028, 0.12], [0, 0, 0], false);
  addMesh(fcRig, new THREE.BoxGeometry(0.1, 0.04, 0.08), darkAnodized, [0.16, 0.035, -0.18], [0, 0, 0], false);

  // 7. Canopy Aerodynamic Composite Shell
  const canopyRig = createRig('canopy');
  const canopyMat = createCanopyMaterial();
  addMesh(canopyRig, createCanopyDomeGeometry(), canopyMat, [0, 0.02, 0]);

  // 8. 6S LiPo Battery Pack + Retention Straps + XT90 Pigtail Lead
  const batteryRig = createRig('battery');
  const batMat = createAnodizedMatteMaterial(0x1a202c);
  const strapMat = createAnodizedMatteMaterial(0x334155);
  addMesh(batteryRig, new THREE.BoxGeometry(0.5, 0.22, 0.86), batMat, [0, 0, 0]);
  addMesh(batteryRig, new THREE.BoxGeometry(0.525, 0.235, 0.08), strapMat, [0, 0, -0.22], [0, 0, 0], false);
  addMesh(batteryRig, new THREE.BoxGeometry(0.525, 0.235, 0.08), strapMat, [0, 0, 0.22], [0, 0, 0], false);
  addMesh(batteryRig, createBatteryLeadGeometry(), createAnodizedMatteMaterial(0xb91c1c), [0, 0, 0], [0, 0, 0], false);

  // 9. 3-Axis Optical Camera Gimbal (Damper Plate + Yoke + Lens Housing + Coated Glass)
  const gimbalRig = createRig('gimbal');
  const gimbalYoke = new THREE.Group();
  gimbalYoke.name = 'gimbalYoke';
  gimbalRig.group.add(gimbalYoke);

  const gimbalAlloy = createBrushedAlloyMaterial(0x64748b);
  const lensGlass = createOpticalLensMaterial();
  // Top damper plate + 4 silicone isolation balls
  addMesh(gimbalRig, new THREE.BoxGeometry(0.32, 0.03, 0.28), darkAnodized, [0, 0.14, 0], [0, 0, 0], false);
  const ballGeo = new THREE.SphereGeometry(0.028, 10, 10);
  for (const [dx, dz] of [
    [-0.12, -0.1],
    [0.12, -0.1],
    [-0.12, 0.1],
    [0.12, 0.1],
  ]) {
    addMesh(gimbalRig, ballGeo, darkAnodized, [dx, 0.105, dz], [0, 0, 0], false);
  }
  // Yoke & optical payload
  addMesh(gimbalRig, new THREE.BoxGeometry(0.3, 0.22, 0.26), gimbalAlloy, [0, -0.02, 0], [0, 0, 0], true, gimbalYoke);
  addMesh(
    gimbalRig,
    new THREE.CylinderGeometry(0.115, 0.115, 0.16, 22),
    darkAnodized,
    [0, -0.03, 0.16],
    [Math.PI / 2, 0, 0],
    false,
    gimbalYoke,
  );
  addMesh(
    gimbalRig,
    new THREE.SphereGeometry(0.09, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    lensGlass,
    [0, -0.03, 0.22],
    [Math.PI / 2, 0, 0],
    false,
    gimbalYoke,
  );

  // 10. Tubular Carbon Landing Gear Skids + T-Gussets + Rubber Foot Caps
  const landingRig = createRig('landing');
  const skidMat = createCarbonFiberMaterial();
  const skidBar = new THREE.CylinderGeometry(0.026, 0.026, 1.56, 12);
  const strut = new THREE.CylinderGeometry(0.022, 0.022, 0.54, 12);
  const footCap = new THREE.CylinderGeometry(0.036, 0.04, 0.06, 12);
  const gusset = new THREE.BoxGeometry(0.07, 0.07, 0.09);

  for (const sx of [-0.52, 0.52]) {
    addMesh(landingRig, skidBar, skidMat, [sx, -0.22, 0], [Math.PI / 2, 0, 0]);
    addMesh(landingRig, strut, skidMat, [sx * 0.88, 0.04, 0.36], [0, 0, sx > 0 ? 0.18 : -0.18], false);
    addMesh(landingRig, strut, skidMat, [sx * 0.88, 0.04, -0.36], [0, 0, sx > 0 ? 0.18 : -0.18], false);
    addMesh(landingRig, gusset, alloyMat, [sx, -0.21, 0.36], [0, 0, 0], false);
    addMesh(landingRig, gusset, alloyMat, [sx, -0.21, -0.36], [0, 0, 0], false);
    addMesh(landingRig, footCap, darkAnodized, [sx, -0.22, 0.78], [Math.PI / 2, 0, 0], false);
    addMesh(landingRig, footCap, darkAnodized, [sx, -0.22, -0.78], [Math.PI / 2, 0, 0], false);
  }

  return { partRigs, pickables, rotorDiscs, gimbalYoke };
}

export function getPartHighlightPalette(isDark: boolean): Record<RiskLevel, number> {
  return isDark
    ? {
        high: 0xef4444,
        medium: 0xf59e0b,
        low: 0x3b82f6,
        none: 0x64748b,
      }
    : {
        high: 0xdc2626,
        medium: 0xd97706,
        low: 0x1d4ed8,
        none: 0x94a3b8,
      };
}
