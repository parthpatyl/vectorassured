// Procedural canvas-backed PBR textures and physical materials for 3K carbon fiber, alloy, copper windings, and PCB.
import * as THREE from 'three';

interface PbrBundle {
  carbonAlbedo: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  carbonRoughness: THREE.CanvasTexture;
  alloyBump: THREE.CanvasTexture;
  alloyRoughness: THREE.CanvasTexture;
  copperMap: THREE.CanvasTexture;
  pcbMap: THREE.CanvasTexture;
}

let cachedBundle: PbrBundle | null = null;

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for procedural PBR generation');
  }
  return [canvas, ctx];
}

function getOrCreateBundle(): PbrBundle {
  if (cachedBundle) return cachedBundle;

  // 1. 3K Twill Carbon Fiber (128x128 repeating tile)
  const [cAlb, cAlbCtx] = makeCanvas(128);
  const [cBmp, cBmpCtx] = makeCanvas(128);
  const [cRgh, cRghCtx] = makeCanvas(128);
  const cell = 16;

  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const diag = ((x / cell + y / cell) % 4) < 2;
      cAlbCtx.fillStyle = diag ? '#1e242d' : '#12161d';
      cAlbCtx.fillRect(x, y, cell, cell);
      cAlbCtx.fillStyle = diag ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
      cAlbCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

      cBmpCtx.fillStyle = diag ? '#b8b8b8' : '#585858';
      cBmpCtx.fillRect(x, y, cell, cell);

      cRghCtx.fillStyle = diag ? '#5a5a5a' : '#8e8e8e';
      cRghCtx.fillRect(x, y, cell, cell);
    }
  }

  const configureRepeat = (tex: THREE.CanvasTexture, srgb: boolean, rx: number, ry: number) => {
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    return tex;
  };

  const carbonAlbedo = configureRepeat(new THREE.CanvasTexture(cAlb), true, 6, 6);
  const carbonBump = configureRepeat(new THREE.CanvasTexture(cBmp), false, 6, 6);
  const carbonRoughness = configureRepeat(new THREE.CanvasTexture(cRgh), false, 6, 6);

  // 2. Brushed 7075-T6 Aluminum (anisotropic horizontal micro-grooves)
  const [aBmp, aBmpCtx] = makeCanvas(128);
  const [aRgh, aRghCtx] = makeCanvas(128);
  aBmpCtx.fillStyle = '#808080';
  aBmpCtx.fillRect(0, 0, 128, 128);
  aRghCtx.fillStyle = '#484848';
  aRghCtx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 240; i++) {
    const y = (i * 19) % 128;
    const shade = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
    aBmpCtx.fillStyle = shade;
    aBmpCtx.fillRect(0, y, 128, 1);
    aRghCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)';
    aRghCtx.fillRect(0, y, 128, 1);
  }

  const alloyBump = configureRepeat(new THREE.CanvasTexture(aBmp), false, 2, 2);
  const alloyRoughness = configureRepeat(new THREE.CanvasTexture(aRgh), false, 2, 2);

  // 3. Copper Stator Windings
  const [cuCan, cuCtx] = makeCanvas(128);
  cuCtx.fillStyle = '#b45309';
  cuCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 6) {
    cuCtx.fillStyle = '#ea8c38';
    cuCtx.fillRect(x, 0, 3, 128);
    cuCtx.fillStyle = '#78350f';
    cuCtx.fillRect(x + 3, 0, 3, 128);
  }
  const copperMap = configureRepeat(new THREE.CanvasTexture(cuCan), true, 3, 1);

  // 4. Flight Controller Avionics PCB Silkscreen
  const [pCan, pCtx] = makeCanvas(256);
  pCtx.fillStyle = '#0f3f3a';
  pCtx.fillRect(0, 0, 256, 256);
  pCtx.strokeStyle = 'rgba(209, 250, 229, 0.28)';
  pCtx.lineWidth = 2;
  for (let i = 24; i < 236; i += 22) {
    pCtx.beginPath();
    pCtx.moveTo(16, i);
    pCtx.lineTo(100, i);
    pCtx.lineTo(124, i + 10);
    pCtx.lineTo(240, i + 10);
    pCtx.stroke();
  }
  pCtx.fillStyle = '#d4af37';
  for (const [px, py] of [
    [22, 22],
    [234, 22],
    [22, 234],
    [234, 234],
  ]) {
    pCtx.beginPath();
    pCtx.arc(px, py, 9, 0, Math.PI * 2);
    pCtx.fill();
  }
  const pcbMap = configureRepeat(new THREE.CanvasTexture(pCan), true, 1, 1);

  cachedBundle = {
    carbonAlbedo,
    carbonBump,
    carbonRoughness,
    alloyBump,
    alloyRoughness,
    copperMap,
    pcbMap,
  };
  return cachedBundle;
}

export function createCarbonFiberMaterial(): THREE.MeshPhysicalMaterial {
  const b = getOrCreateBundle();
  return new THREE.MeshPhysicalMaterial({
    map: b.carbonAlbedo,
    bumpMap: b.carbonBump,
    bumpScale: 0.008,
    roughnessMap: b.carbonRoughness,
    roughness: 0.42,
    metalness: 0.22,
    clearcoat: 0.48,
    clearcoatRoughness: 0.24,
  });
}

export function createBrushedAlloyMaterial(tint = 0x9aa9bc): THREE.MeshPhysicalMaterial {
  const b = getOrCreateBundle();
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    bumpMap: b.alloyBump,
    bumpScale: 0.005,
    roughnessMap: b.alloyRoughness,
    roughness: 0.28,
    metalness: 0.86,
    clearcoat: 0.15,
  });
}

export function createCopperStatorMaterial(): THREE.MeshPhysicalMaterial {
  const b = getOrCreateBundle();
  return new THREE.MeshPhysicalMaterial({
    map: b.copperMap,
    roughness: 0.3,
    metalness: 0.88,
  });
}

export function createPcbMaterial(): THREE.MeshPhysicalMaterial {
  const b = getOrCreateBundle();
  return new THREE.MeshPhysicalMaterial({
    map: b.pcbMap,
    roughness: 0.42,
    metalness: 0.28,
    clearcoat: 0.25,
  });
}

export function createAnodizedMatteMaterial(tint = 0x1e242d): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    roughness: 0.56,
    metalness: 0.35,
  });
}

export function createOpticalLensMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x0b162c,
    roughness: 0.06,
    metalness: 0.12,
    transmission: 0.72,
    ior: 1.52,
    thickness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
}

export function createCanopyMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x475569,
    roughness: 0.2,
    metalness: 0.15,
    transmission: 0.42,
    transparent: true,
    opacity: 0.76,
    ior: 1.46,
    clearcoat: 0.8,
  });
}

export function createContactShadowMesh(): THREE.Mesh {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -1.245;
  return mesh;
}
