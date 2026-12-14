// Interactive Three.js WebGL stage with raycasting, exploded assembly tweening, bloom post-processing, and glTF hydration.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  PARTS,
  PART_ORDER,
  type PartId,
  type ScenarioData,
  type StepDefinition,
} from '../data/scenarios';
import {
  buildProceduralCadDrone,
  getPartHighlightPalette,
  type PartRig,
} from './buildCadDrone';
import { fetchDroneManifest, loadGltfDroneParts } from './gltfDroneLoader';
import { createContactShadowMesh } from './pbrMaterials';
import { evaluateScrollCamera } from './scrollCamera';
import { createLoadPathMaterial, createTelemetryGridMaterial } from './shaders';

interface DroneConsoleCallbacks {
  onSelectPart: (partId: PartId) => void;
  onHoverPart: (partId: PartId | null, screenPos?: { x: number; y: number }) => void;
}

export class DroneConsoleScene {
  private container: HTMLElement;
  private hudOverlay: HTMLElement;
  private callbacks: DroneConsoleCallbacks;

  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private timer: THREE.Timer;

  private rootGroup: THREE.Group;
  private linkGroup: THREE.Group;
  private rotorDiscs: THREE.Group[] = [];
  private gimbalYoke!: THREE.Group;
  private partRigs: Map<PartId, PartRig> = new Map();
  private pickables: THREE.Mesh[] = [];
  private loadPathMaterials: THREE.ShaderMaterial[] = [];

  private explodeMixer: THREE.AnimationMixer;
  private explodeAction!: THREE.AnimationAction;
  private explodeDuration = 2.0;

  private ambientMixer: THREE.AnimationMixer;

  private gridMaterial: THREE.ShaderMaterial;
  private contactShadow: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-99, -99);
  private hoveredPart: PartId | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  private currentScenario!: ScenarioData;
  private currentStep!: StepDefinition;
  private selectedPart: PartId = 'bracket';
  private affectedOnly = false;
  private forceAssembled = false;
  private targetExplode = 0.08;
  private currentExplode = 0.08;
  private isDark = false;
  private resizeObserver: ResizeObserver;
  private tmpVec = new THREE.Vector3();

  private cameraTargetPos = new THREE.Vector3(4.5, 3.2, 4.9);
  private controlsTargetGoal = new THREE.Vector3(0, 0.25, 0);
  private cameraPresetActive = false;
  private userOrbited = false;
  private scrollProgress = 0;

  constructor(
    container: HTMLElement,
    hudOverlay: HTMLElement,
    callbacks: DroneConsoleCallbacks,
    initialDark: boolean,
  ) {
    this.container = container;
    this.hudOverlay = hudOverlay;
    this.callbacks = callbacks;
    this.isDark = initialDark;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = initialDark ? 1.08 : 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environmentIntensity = initialDark ? 0.65 : 0.85;
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    this.camera.position.copy(this.cameraTargetPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enableZoom = false; // Pass wheel scroll to page runway
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 11.5;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.minPolarAngle = 0.18;
    this.controls.enablePan = false;
    this.controls.target.copy(this.controlsTargetGoal);
    this.controls.addEventListener('start', () => {
      this.cameraPresetActive = false;
      this.userOrbited = true;
    });

    const renderTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setSize(width, height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      initialDark ? 0.18 : 0.06,
      0.42,
      0.86,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Three-point studio lighting + soft contact shadow
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.normalBias = 0.02;

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.0);
    rimLight.position.set(-5, 4, -5);

    const fillHemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.78);
    this.scene.add(keyLight, rimLight, fillHemi);

    this.gridMaterial = createTelemetryGridMaterial(initialDark);
    const gridFloor = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), this.gridMaterial);
    gridFloor.rotation.x = -Math.PI / 2;
    gridFloor.position.y = -1.25;
    this.scene.add(gridFloor);

    this.contactShadow = createContactShadowMesh();
    this.scene.add(this.contactShadow);

    this.rootGroup = new THREE.Group();
    this.rootGroup.name = 'droneRoot';
    this.scene.add(this.rootGroup);

    this.linkGroup = new THREE.Group();
    this.rootGroup.add(this.linkGroup);

    const built = buildProceduralCadDrone(this.rootGroup, {
      withAura: true,
      defaultRiskHex: getPartHighlightPalette(initialDark).none,
    });
    this.partRigs = built.partRigs;
    this.pickables = built.pickables;
    this.rotorDiscs = built.rotorDiscs;
    this.gimbalYoke = built.gimbalYoke;

    this.explodeMixer = new THREE.AnimationMixer(this.rootGroup);
    this.buildExplodeClip();

    this.ambientMixer = new THREE.AnimationMixer(this.rootGroup);
    this.buildAmbientClips();

    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Optional external GLB override via manifest.json (0 network 404s when disabled)
    void this.tryUpgradeWithExternalGltf();

    this.renderer.setAnimationLoop(() => this.animate());
  }

  // Hydrate optional external glTF model while falling back visibly to the procedural CAD assembly on errors.
  private async tryUpgradeWithExternalGltf(): Promise<void> {
    try {
      const manifest = await fetchDroneManifest();
      if (!manifest) return;

      const loaded = await loadGltfDroneParts(manifest);
      if (loaded.byPart.size === 0) return;

      for (const [partId, meshes] of loaded.byPart.entries()) {
        const rig = this.partRigs.get(partId);
        if (!rig || meshes.length === 0) continue;

        // Swap procedural geometry for imported GLB meshes inside the PartRig group
        rig.meshes.forEach((m) => m.removeFromParent());
        rig.auraMeshes.forEach((a) => a.removeFromParent());
        rig.meshes = [];
        rig.materials = [];
        rig.auraMeshes = [];

        meshes.forEach((obj) => {
          const mesh = obj as THREE.Mesh;
          mesh.userData.partId = partId;
          rig.group.add(mesh);
          rig.meshes.push(mesh);
          this.pickables.push(mesh);

          if (mesh.material instanceof THREE.MeshStandardMaterial) {
            rig.materials.push(mesh.material as THREE.MeshPhysicalMaterial);
          }
        });
      }

      if (this.currentScenario && this.currentStep) {
        this.updateState(
          this.currentScenario,
          this.currentStep,
          this.selectedPart,
          this.affectedOnly,
          this.forceAssembled,
          this.scrollProgress,
        );
      }
    } catch (err) {
      this.container.dataset.modelFallback = 'true';
      console.warn('[VectorAssured] External glTF hydration unavailable; using procedural CAD assembly:', err);
    }
  }

  private buildExplodeClip(): void {
    const tracks: THREE.VectorKeyframeTrack[] = [];

    for (const rig of this.partRigs.values()) {
      const start = rig.basePos;
      const end = rig.basePos.clone().add(rig.explodeOffset);
      const track = new THREE.VectorKeyframeTrack(
        `${rig.group.name}.position`,
        [0, this.explodeDuration],
        [start.x, start.y, start.z, end.x, end.y, end.z],
      );
      track.setInterpolation(THREE.InterpolateSmooth);
      tracks.push(track);

      // True radial separation tracks for each arm spar
      if (rig.radialHolders) {
        rig.radialHolders.forEach((holder) => {
          const rStart = holder.basePos;
          const rEnd = holder.basePos.clone().add(holder.radialOffset);
          const rTrack = new THREE.VectorKeyframeTrack(
            `${holder.group.name}.position`,
            [0, this.explodeDuration],
            [rStart.x, rStart.y, rStart.z, rEnd.x, rEnd.y, rEnd.z],
          );
          rTrack.setInterpolation(THREE.InterpolateSmooth);
          tracks.push(rTrack);
        });
      }
    }

    const clip = new THREE.AnimationClip('explodeAssembly', this.explodeDuration, tracks);
    this.explodeAction = this.explodeMixer.clipAction(clip);
    this.explodeAction.play();
    this.explodeAction.paused = true;
  }

  private buildAmbientClips(): void {
    const tracks: THREE.KeyframeTrack[] = [];

    this.rotorDiscs.forEach((disc, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      const q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0);
      const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir * Math.PI * 0.66);
      const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir * Math.PI * 1.33);
      const q3 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dir * Math.PI * 2);

      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${disc.name}.quaternion`,
          [0, 0.25, 0.5, 0.75],
          [
            q0.x, q0.y, q0.z, q0.w,
            q1.x, q1.y, q1.z, q1.w,
            q2.x, q2.y, q2.z, q2.w,
            q3.x, q3.y, q3.z, q3.w,
          ],
        ),
      );
    });

    const hoverTrack = new THREE.NumberKeyframeTrack('.position[y]', [0, 1.5, 3.0], [0, 0.04, 0]);
    hoverTrack.setInterpolation(THREE.InterpolateSmooth);
    tracks.push(hoverTrack);

    const gimbalPitch = new THREE.NumberKeyframeTrack(
      `${this.gimbalYoke.name}.rotation[x]`,
      [0, 1.5, 3.0],
      [-0.08, 0.08, -0.08],
    );
    gimbalPitch.setInterpolation(THREE.InterpolateSmooth);
    tracks.push(gimbalPitch);

    const ambientClip = new THREE.AnimationClip('ambientTelemetry', 3.0, tracks);
    const action = this.ambientMixer.clipAction(ambientClip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
  }

  private rebuildLoadPaths(): void {
    while (this.linkGroup.children.length > 0) {
      const child = this.linkGroup.children[0] as THREE.Mesh;
      child.geometry?.dispose();
      this.linkGroup.remove(child);
    }
    this.loadPathMaterials.forEach((m) => m.dispose());
    this.loadPathMaterials = [];

    if (!this.currentScenario || !this.currentStep) return;
    if (this.currentStep.mode !== 'impact' && this.currentStep.mode !== 'checks') return;

    const palette = getPartHighlightPalette(this.isDark);
    const originId = this.currentScenario.changedPart;
    if (!this.partRigs.has(originId)) return;

    const originPos = this.getRigVisualAnchor(originId);
    const edges = this.currentScenario.assessments[originId].edges;

    edges.forEach((edge) => {
      if (!this.partRigs.has(edge.target)) return;
      const targetPos = this.getRigVisualAnchor(edge.target);
      const mid = originPos.clone().lerp(targetPos, 0.5);
      mid.y += 0.38;

      const curve = new THREE.QuadraticBezierCurve3(originPos, mid, targetPos);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.016, 8, false);
      const targetAssessment = this.currentScenario.assessments[edge.target];
      const mat = createLoadPathMaterial(palette[targetAssessment.risk], 1.15);
      this.loadPathMaterials.push(mat);

      this.linkGroup.add(new THREE.Mesh(tubeGeo, mat));
    });
  }

  private getRigVisualAnchor(partId: PartId): THREE.Vector3 {
    const rig = this.partRigs.get(partId);
    if (!rig) return new THREE.Vector3();
    if (partId === 'bracket' || partId === 'motor' || partId === 'propeller') {
      return rig.group.position.clone().add(new THREE.Vector3(1.1, 0, 1.1));
    }
    if (partId === 'arm') {
      return rig.group.position.clone().add(new THREE.Vector3(0.75, 0, 0.75));
    }
    return rig.group.position.clone();
  }

  public updateState(
    scenario: ScenarioData,
    step: StepDefinition,
    selectedPart: PartId,
    affectedOnly: boolean,
    forceAssembled: boolean,
    scrollProgress?: number,
  ): void {
    const scenarioChanged = this.currentScenario?.id !== scenario.id || this.currentStep?.num !== step.num;
    this.currentScenario = scenario;
    this.currentStep = step;
    this.selectedPart = selectedPart;
    this.affectedOnly = affectedOnly;
    this.forceAssembled = forceAssembled;

    if (typeof scrollProgress === 'number') {
      this.scrollProgress = THREE.MathUtils.clamp(scrollProgress, 0, 1);
      const scrollExplode =
        this.scrollProgress < 0.78
          ? THREE.MathUtils.smoothstep(this.scrollProgress, 0.04, 0.72)
          : 1.0 - THREE.MathUtils.smoothstep(this.scrollProgress, 0.78, 1.0) * 0.14;
      this.targetExplode = forceAssembled ? 0.0 : Math.max(0.04, scrollExplode);
    } else {
      this.targetExplode = forceAssembled ? 0.0 : step.explodeFactor;
    }

    const palette = getPartHighlightPalette(this.isDark);
    const showRiskColors =
      step.mode === 'baseline-risk' ||
      step.mode === 'change' ||
      step.mode === 'impact' ||
      step.mode === 'checks';

    for (const partId of PART_ORDER) {
      const rig = this.partRigs.get(partId);
      if (!rig) continue;
      const assessment = scenario.assessments[partId];
      const isChanged = partId === scenario.changedPart;
      const isSelected = partId === selectedPart;
      const isAffected = assessment.risk !== 'none' || isChanged;
      const opacity = affectedOnly && !isAffected ? 0.13 : 1.0;

      rig.materials.forEach((mat) => {
        mat.transparent = opacity < 1 || partId === 'canopy';
        mat.opacity = partId === 'canopy' ? Math.min(opacity, 0.76) : opacity;

        if (!showRiskColors) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        } else if (step.mode === 'baseline-risk') {
          mat.emissive.setHex(palette.low);
          mat.emissiveIntensity = isSelected ? 0.32 : 0.12;
        } else if (step.mode === 'change') {
          if (isChanged) {
            mat.emissive.setHex(palette[assessment.risk]);
            mat.emissiveIntensity = 0.56;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        } else {
          mat.emissive.setHex(palette[assessment.risk]);
          const baseIntensity =
            assessment.risk === 'high'
              ? 0.48
              : assessment.risk === 'medium'
                ? 0.3
                : assessment.risk === 'low'
                  ? 0.16
                  : 0.03;
          mat.emissiveIntensity = isSelected ? baseIntensity + 0.28 : baseIntensity;
        }
      });

      const showAura =
        showRiskColors &&
        (isSelected || (step.mode !== 'baseline-risk' && (assessment.risk === 'high' || isChanged))) &&
        (!affectedOnly || isAffected);
      rig.auraMaterial.uniforms.uColor.value.setHex(
        isSelected && assessment.risk === 'none' ? palette.low : palette[assessment.risk],
      );
      rig.auraMaterial.uniforms.uIntensity.value = isSelected ? 1.05 : 0.72;
      rig.auraMeshes.forEach((m) => {
        m.visible = showAura;
      });
    }

    const originAnchor = this.getRigVisualAnchor(scenario.changedPart);
    this.gridMaterial.uniforms.uWaveOrigin.value.set(originAnchor.x, originAnchor.z);
    this.gridMaterial.uniforms.uPulseStrength.value =
      step.mode === 'change' || step.mode === 'impact' || step.mode === 'checks' ? 1.0 : 0.25;
    this.gridMaterial.uniforms.uPulseColor.value.setHex(palette[scenario.overallRisk]);

    if (scenarioChanged || this.linkGroup.children.length > 0) {
      this.rebuildLoadPaths();
    }
  }

  public setTheme(isDark: boolean): void {
    this.isDark = isDark;
    this.renderer.toneMappingExposure = isDark ? 1.08 : 1.0;
    this.scene.environmentIntensity = isDark ? 0.65 : 0.85;
    this.bloomPass.strength = isDark ? 0.18 : 0.06;

    this.gridMaterial.uniforms.uBaseColor.value.setHex(isDark ? 0x12151a : 0xe9eef4);
    this.gridMaterial.uniforms.uGridColor.value.setHex(isDark ? 0x2b323d : 0x94a3b8);
    this.gridMaterial.uniforms.uAccentColor.value.setHex(isDark ? 0x60a5fa : 0x1d4ed8);
    this.gridMaterial.uniforms.uDarkMode.value = isDark ? 1.0 : 0.0;

    if (this.currentScenario && this.currentStep) {
      this.updateState(
        this.currentScenario,
        this.currentStep,
        this.selectedPart,
        this.affectedOnly,
        this.forceAssembled,
        this.scrollProgress,
      );
    }
  }

  public zoom(factor: number): void {
    const dir = this.camera.position.clone().sub(this.controls.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    dir.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(dir);
  }

  public resetCamera(): void {
    this.cameraTargetPos.set(4.5, 3.2, 4.9);
    this.controlsTargetGoal.set(0, 0.25, 0);
    this.cameraPresetActive = true;
    this.userOrbited = false;
  }

  private setPointerFromEvent(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointermove', (e) => {
      this.setPointerFromEvent(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      const hitPart = (hits[0]?.object.userData.partId as PartId | undefined) ?? null;

      if (hitPart !== this.hoveredPart) {
        this.hoveredPart = hitPart;
        dom.style.cursor = hitPart ? 'pointer' : 'grab';
      }

      if (hitPart) {
        const rect = dom.getBoundingClientRect();
        this.callbacks.onHoverPart(hitPart, {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else {
        this.callbacks.onHoverPart(null);
      }
    });

    dom.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved > 6) return;
      this.setPointerFromEvent(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      const hitPart = hits[0]?.object.userData.partId as PartId | undefined;
      if (hitPart) {
        this.callbacks.onSelectPart(hitPart);
      }
    });

    dom.addEventListener('pointerleave', () => {
      this.hoveredPart = null;
      this.callbacks.onHoverPart(null);
    });
  }

  private updateHudCallout(): void {
    if (!this.currentScenario || !this.hoveredPart) {
      this.hudOverlay.style.opacity = '0';
      return;
    }
    const targetId = this.hoveredPart;
    const assessment = this.currentScenario.assessments[targetId];
    const spec = PARTS[targetId];

    const worldAnchor = this.getRigVisualAnchor(targetId);
    worldAnchor.y += 0.24;
    this.tmpVec.copy(worldAnchor).project(this.camera);

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (this.tmpVec.z < -1 || this.tmpVec.z > 1 || w < 10 || h < 10) {
      this.hudOverlay.style.opacity = '0';
      return;
    }

    const padX = Math.min(132, w * 0.44);
    const sx = THREE.MathUtils.clamp(((this.tmpVec.x + 1) / 2) * w, padX, w - padX);
    const sy = THREE.MathUtils.clamp(((-this.tmpVec.y + 1) / 2) * h, 46, h - 46);

    const riskLabel =
      assessment.risk === 'high'
        ? 'High'
        : assessment.risk === 'medium'
          ? 'Medium'
          : assessment.risk === 'low'
            ? 'Low'
            : 'No impact';

    const changedTag = targetId === this.currentScenario.changedPart ? 'Changed · ' : '';

    this.hudOverlay.style.opacity = '1';
    this.hudOverlay.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -120%)`;
    this.hudOverlay.dataset.risk = assessment.risk;
    this.hudOverlay.innerHTML = `
      <span class="hud-dot"></span>
      <span>${spec.name}</span>
      <span class="hud-sep">·</span>
      <span class="hud-risk">${changedTag}${riskLabel} (${assessment.score})</span>
    `;
  }

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 280);
    const height = Math.max(this.container.clientHeight, 280);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  }

  private animate(): void {
    this.timer.update();
    const delta = Math.min(this.timer.getDelta(), 0.05);
    const elapsed = this.timer.getElapsed();

    const prevExplode = this.currentExplode;
    this.currentExplode = THREE.MathUtils.damp(this.currentExplode, this.targetExplode, 5.5, delta);
    this.explodeAction.time = this.currentExplode * this.explodeDuration;
    this.explodeMixer.update(0);

    // Contact shadow softens as assembly lifts/explodes
    const shadowMat = this.contactShadow.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = 1.0 - this.currentExplode * 0.45;

    if (Math.abs(this.currentExplode - prevExplode) > 0.0015 && this.linkGroup.children.length > 0) {
      this.rebuildLoadPaths();
    }

    this.ambientMixer.update(delta);

    this.gridMaterial.uniforms.uTime.value = elapsed;
    for (const rig of this.partRigs.values()) {
      rig.auraMaterial.uniforms.uTime.value = elapsed;
    }
    for (const mat of this.loadPathMaterials) {
      mat.uniforms.uTime.value = elapsed;
    }

    if (this.cameraPresetActive) {
      this.camera.position.lerp(this.cameraTargetPos, 1 - Math.exp(-5 * delta));
      this.controls.target.lerp(this.controlsTargetGoal, 1 - Math.exp(-5 * delta));
      if (this.camera.position.distanceTo(this.cameraTargetPos) < 0.02) {
        this.cameraPresetActive = false;
      }
    } else if (!this.userOrbited && this.currentScenario) {
      const focusAnchor = this.getRigVisualAnchor(this.currentScenario.changedPart);
      const pose = evaluateScrollCamera(this.scrollProgress, focusAnchor);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, pose.position.x, 4.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, pose.position.y, 4.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, pose.position.z, 4.5, delta);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, pose.target.x, 4.5, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, pose.target.y, 4.5, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, pose.target.z, 4.5, delta);
    }

    this.controls.update(delta);
    this.updateHudCallout();
    this.composer.render();
  }

  public dispose(): void {
    this.resizeObserver.disconnect();
    this.timer.dispose();
    this.controls.dispose();
    this.explodeMixer.stopAllAction();
    this.ambientMixer.stopAllAction();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
