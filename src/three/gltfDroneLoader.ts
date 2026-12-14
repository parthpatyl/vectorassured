// Optional runtime glTF/DRACO/Meshopt loader that upgrades procedural sub-assemblies when a manifest model is enabled.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { PartId } from '../data/scenarios';

export interface DroneManifest {
  enabled: boolean;
  modelUrl: string;
  partMap?: Record<string, PartId>;
}

const KEYWORD_RULES: Array<{ pattern: RegExp; partId: PartId }> = [
  { pattern: /bracket|mount|clamp|collar/i, partId: 'bracket' },
  { pattern: /motor|stator|bell|coil/i, partId: 'motor' },
  { pattern: /prop|blade|rotor/i, partId: 'propeller' },
  { pattern: /gimbal|camera|lens|payload/i, partId: 'gimbal' },
  { pattern: /battery|lipo|pack|cell/i, partId: 'battery' },
  { pattern: /controller|fc|imu|esc|pcb|avionics/i, partId: 'controller' },
  { pattern: /arm|spar|boom|tube/i, partId: 'arm' },
  { pattern: /frame|plate|chassis|deck/i, partId: 'frame' },
  { pattern: /canopy|shell|hood|shroud/i, partId: 'canopy' },
  { pattern: /landing|skid|gear|foot/i, partId: 'landing' },
];

/**
 * Resolves a mesh or node name from an imported .glb CAD assembly to one of the
 * 10 interactive VectorAssured PartIds using manifest overrides first, then fuzzy matching.
 */
export function mapNodeNameToPartId(
  nodeName: string,
  overrides?: Record<string, PartId>,
): PartId | null {
  const trimmed = nodeName.trim();
  if (!trimmed) return null;

  if (overrides && overrides[trimmed]) {
    return overrides[trimmed];
  }

  for (const rule of KEYWORD_RULES) {
    if (rule.pattern.test(trimmed)) {
      return rule.partId;
    }
  }
  return null;
}

// Fetch and validate optional external glTF assembly manifest; returns null only when explicitly disabled.
export async function fetchDroneManifest(url = '/models/manifest.json'): Promise<DroneManifest | null> {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Failed to load 3D model manifest (${res.status} ${res.statusText})`);
  }

  const data = (await res.json()) as Partial<DroneManifest>;
  if (typeof data?.enabled !== 'boolean') {
    throw new Error('Invalid 3D model manifest: missing boolean "enabled" flag');
  }
  if (!data.enabled) {
    return null;
  }
  if (typeof data.modelUrl !== 'string' || !data.modelUrl.trim()) {
    throw new Error('Invalid 3D model manifest: "modelUrl" is required when enabled');
  }

  return {
    enabled: true,
    modelUrl: data.modelUrl.trim(),
    partMap: data.partMap ?? {},
  };
}

export interface LoadedGltfParts {
  byPart: Map<PartId, THREE.Object3D[]>;
  unmapped: THREE.Object3D[];
}

export async function loadGltfDroneParts(manifest: DroneManifest): Promise<LoadedGltfParts> {
  const loader = new GLTFLoader()
    .setDRACOLoader(new DRACOLoader())
    .setMeshoptDecoder(MeshoptDecoder);

  const gltf = await loader.loadAsync(manifest.modelUrl);
  const byPart = new Map<PartId, THREE.Object3D[]>();
  const unmapped: THREE.Object3D[] = [];

  // Normalize loaded model scale to ~3.4m visual span matching our stage
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scaleFactor = 3.4 / maxDim;
  gltf.scene.scale.setScalar(scaleFactor);
  gltf.scene.updateMatrixWorld(true);

  gltf.scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const mapped =
      mapNodeNameToPartId(mesh.name, manifest.partMap) ??
      (mesh.parent ? mapNodeNameToPartId(mesh.parent.name, manifest.partMap) : null);

    if (mapped) {
      const list = byPart.get(mapped) ?? [];
      list.push(mesh);
      byPart.set(mapped, list);
    } else {
      unmapped.push(mesh);
    }
  });

  return { byPart, unmapped };
}
