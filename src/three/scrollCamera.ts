// Smooth scroll-driven Catmull-Rom camera path focusing the active engineering change part in step 04.
import * as THREE from 'three';

export interface ScrollCameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/**
 * Evaluates a curated CatmullRomCurve3 camera fly-through across scroll progress [0, 1].
 * Around step 04 (progress ~0.62), the camera glides toward a close-up bias of the
 * active changed part anchor before pulling out to the full isometric impact view.
 */
export function evaluateScrollCamera(
  progress: number,
  focusAnchor: THREE.Vector3,
): ScrollCameraPose {
  const p = THREE.MathUtils.clamp(progress, 0, 1);

  // Close-up offset relative to the changed part anchor
  const focusDir = focusAnchor.clone().setY(0);
  if (focusDir.lengthSq() < 0.01) {
    focusDir.set(1, 0, 1);
  }
  focusDir.normalize();

  const closeupPos = focusAnchor
    .clone()
    .addScaledVector(focusDir, 2.35)
    .add(new THREE.Vector3(0.65, 1.35, 0.65));

  const posCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(4.5, 2.1, 4.8),   // 01: Low 3/4 assembled profile
    new THREE.Vector3(5.3, 3.9, 2.7),   // 02-03: Elevated span revealing PCB & arms
    closeupPos,                          // 04: Close-up inspection of changed part
    new THREE.Vector3(4.45, 3.25, 4.85), // 05-06: Balanced isometric impact overview
  ]);

  const targetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0, 0.22, 0),
    focusAnchor.clone().multiplyScalar(0.55),
    new THREE.Vector3(0, 0.24, 0),
  ]);

  return {
    position: posCurve.getPoint(p),
    target: targetCurve.getPoint(p),
  };
}
