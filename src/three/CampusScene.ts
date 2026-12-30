import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraMode,
  CameraTelemetry,
  CampusBuilding,
  CampusEvent,
  CampusZone,
  ComputedRoute,
  DetailMode,
  ProjectedLabel,
  Vec3,
  WeatherMode,
} from '../types/campus';
import { buildCampusBuildings, type BuildingsCollection } from './CampusBuildings';
import { buildCampusEnvironment, type EnvironmentRig } from './CampusEnvironment';
import { NavigationPathVisual } from './NavigationPath';
import { createCampusTextures, type CampusTextureSet } from './textures';

export interface CampusSceneCallbacks {
  onSelectBuilding: (buildingId: string | null) => void;
  onHoverBuilding: (buildingId: string | null) => void;
  onCameraChange: (telemetry: CameraTelemetry) => void;
  onLabelsUpdate: (labels: ProjectedLabel[]) => void;
  onLoadProgress?: (pct: number, stage: string) => void;
  onReady: () => void;
  onContextLost: () => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

// Shuttle route waypoints along real internal campus spine
const SHUTTLE_LOOP: [number, number][] = [
  [52, 12],
  [40, 2],
  [-24, -34],
  [-32, 18],
  [-6, 44],
  [40, 38],
];

// Color stops for smooth 24-hour sky interpolation
const SKY_STOPS = {
  nightTop: new THREE.Color('#110d21'),
  nightBot: new THREE.Color('#2c1f3c'),
  dawnTop: new THREE.Color('#5a4e8c'),
  dawnBot: new THREE.Color('#f0c29e'),
  dayTop: new THREE.Color('#5e9ecb'),
  dayBot: new THREE.Color('#dcebf2'),
  duskTop: new THREE.Color('#473b6e'),
  duskBot: new THREE.Color('#e8a378'),
  overcastTop: new THREE.Color('#7f8d98'),
  overcastBot: new THREE.Color('#c8d2d9'),
  rainTop: new THREE.Color('#4b5a68'),
  rainBot: new THREE.Color('#8c9aa6'),
  mistBot: new THREE.Color('#d7dfd9'),
};

export class CampusSceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private callbacks: CampusSceneCallbacks;

  private textures: CampusTextureSet;
  private envRig: EnvironmentRig;
  private buildingsCol: BuildingsCollection;
  private navVisual: NavigationPathVisual;
  private buildingsData: CampusBuilding[];

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private skyMesh: THREE.Mesh;
  private skyUniforms: {
    topColor: { value: THREE.Color };
    bottomColor: { value: THREE.Color };
  };

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private isDisposed = false;

  // Smooth camera transition state
  private transitionActive = false;
  private targetCamPos = new THREE.Vector3(66, 54, 98);
  private targetLookAt = new THREE.Vector3(-2, 2, 8);

  // First-person walking mode
  private cameraMode: CameraMode = 'orbit';
  private walkYaw = 0;
  private walkPitch = 0;
  private keysPressed = new Set<string>();
  private virtualMove = { dx: 0, dy: 0 };
  private isDraggingWalk = false;
  private lastDrag = { x: 0, y: 0 };
  private lastFrameTime = performance.now();
  private lastTelemetryEmit = 0;
  private lastLabelEmit = 0;
  private shuttleT = 0;
  private trainX = -140;
  private animClock = 0;

  private skyHour = 10.5;
  private weather: WeatherMode = 'clear';
  private detail: DetailMode = 'auto';

  constructor(
    container: HTMLElement,
    buildings: CampusBuilding[],
    events: CampusEvent[],
    callbacks: CampusSceneCallbacks,
  ) {
    this.container = container;
    this.buildingsData = buildings;
    this.callbacks = callbacks;
    callbacks.onLoadProgress?.(22, 'Drawing the plan');

    // Detect software WebGL strictly from renderer string (never user agent)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    container.appendChild(this.renderer.domElement);

    // Scene & Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#dcebf2');
    this.scene.fog = new THREE.FogExp2('#dcebf2', 0.0038);

    // Procedural Studio Reflection Environment (RoomEnvironment) on EVERY device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Sky Dome gradient shader
    this.skyUniforms = {
      topColor: { value: new THREE.Color('#5e9ecb') },
      bottomColor: { value: new THREE.Color('#dcebf2') },
    };
    const skyGeo = new THREE.SphereGeometry(290, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = smoothstep(-0.08, 0.56, h);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // Camera (slightly wider FOV on narrow portrait viewports so campus breathes)
    const cw = container.clientWidth || window.innerWidth;
    const ch = Math.max(1, container.clientHeight || window.innerHeight);
    const aspect = cw / ch;
    this.camera = new THREE.PerspectiveCamera(aspect < 0.85 ? 60 : 46, aspect, 0.5, 560);
    this.camera.position.set(36, 108, 146);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 14;
    this.controls.maxDistance = 300;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.target.set(24, 0, -2);
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitionActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.emitTelemetry();
      this.emitProjectedLabels();
      this.requestRender();
    });

    // Warm/cool 3-point lighting rig (<= 1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight('#d4eaf7', '#718564', 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff3db', 2.05);
    this.keyLight.position.set(62, 78, 54);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 92;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 230;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#a7d4f2', 0.62);
    this.rimLight.position.set(-60, 42, -55);
    this.scene.add(this.rimLight);

    callbacks.onLoadProgress?.(58, 'Raising the buildings');

    // Textures & Scene Construction
    this.textures = createCampusTextures(this.renderer);
    this.envRig = buildCampusEnvironment(this.textures, buildings);
    this.scene.add(this.envRig.group);

    this.buildingsCol = buildCampusBuildings(buildings, events, this.textures);
    this.scene.add(this.buildingsCol.root);

    this.navVisual = new NavigationPathVisual();
    this.scene.add(this.navVisual.group);

    this.applySkyState();

    // Pre-warm shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitTelemetry(true);
    this.emitProjectedLabels(true);
    this.requestRender();
    callbacks.onLoadProgress?.(100, 'Ready');
    this.callbacks.onReady();
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private handleResize = () => {
    if (this.isDisposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.85 ? 60 : 46;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.emitProjectedLabels(true);
    this.requestRender();
  };

  private updatePointerNDC(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    if (this.cameraMode === 'walk') {
      this.isDraggingWalk = true;
      this.lastDrag = { x: e.clientX, y: e.clientY };
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.cameraMode === 'walk' && this.isDraggingWalk) {
      const dx = e.clientX - this.lastDrag.x;
      const dy = e.clientY - this.lastDrag.y;
      this.lastDrag = { x: e.clientX, y: e.clientY };
      this.walkYaw -= dx * 0.0045;
      this.walkPitch = THREE.MathUtils.clamp(this.walkPitch - dy * 0.0035, -0.55, 0.55);
      this.applyWalkCameraOrientation();
      this.emitTelemetry();
      this.emitProjectedLabels();
      this.requestRender();
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.buildingsCol.proxyMeshes, false);
    const id = hits.length > 0 ? (hits[0].object.userData.buildingId as string) : null;
    this.buildingsCol.setHovered(id);
    this.renderer.domElement.style.cursor = id ? 'pointer' : this.cameraMode === 'walk' ? 'grab' : 'default';
    this.callbacks.onHoverBuilding(id);
    this.requestRender();
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.isDraggingWalk = false;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return;

    this.updatePointerNDC(e);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.buildingsCol.proxyMeshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.buildingId as string;
      this.callbacks.onSelectBuilding(id);
    }
  };

  private handlePointerLeave = () => {
    this.isDraggingWalk = false;
    this.buildingsCol.setHovered(null);
    this.callbacks.onHoverBuilding(null);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    ) {
      this.keysPressed.add(e.code);
      if (this.cameraMode === 'walk') {
        e.preventDefault();
        this.requestRender();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  public setVirtualMove(dx: number, dy: number) {
    this.virtualMove.dx = dx;
    this.virtualMove.dy = dy;
    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
      this.requestRender();
    }
  }

  private applyWalkCameraOrientation() {
    const lookX = this.camera.position.x - Math.sin(this.walkYaw) * Math.cos(this.walkPitch) * 10;
    const lookY = this.camera.position.y + Math.sin(this.walkPitch) * 10;
    const lookZ = this.camera.position.z - Math.cos(this.walkYaw) * Math.cos(this.walkPitch) * 10;
    this.controls.target.set(lookX, lookY, lookZ);
    this.camera.lookAt(lookX, lookY, lookZ);
  }

  public setCameraMode(mode: CameraMode, presetPos?: Vec3, presetTarget?: Vec3) {
    this.cameraMode = mode;
    if (mode === 'walk') {
      this.controls.enabled = false;
      this.transitionActive = false;
      this.camera.position.set(presetPos?.x ?? 84, presetPos?.y ?? 2.6, presetPos?.z ?? 48);
      this.walkYaw = 1.32; // Looking straight along main entry boulevard toward College Gate
      this.walkPitch = 0.05;
      this.applyWalkCameraOrientation();
      this.emitTelemetry(true);
      this.emitProjectedLabels(true);
      this.requestRender();
      return;
    }

    this.controls.enabled = true;
    if (presetPos && presetTarget) {
      this.flyTo(presetPos, presetTarget);
    }
  }

  public faceNorth() {
    if (this.cameraMode === 'walk') {
      this.walkYaw = 0;
      this.applyWalkCameraOrientation();
      this.emitTelemetry(true);
      this.emitProjectedLabels(true);
      this.requestRender();
      return;
    }
    const offset = _vec3A.copy(this.camera.position).sub(this.controls.target);
    const distXZ = Math.max(20, Math.hypot(offset.x, offset.z));
    this.flyTo(
      { x: this.controls.target.x, y: this.camera.position.y, z: this.controls.target.z + distXZ },
      { x: this.controls.target.x, y: this.controls.target.y, z: this.controls.target.z },
    );
  }

  public flyTo(pos: Vec3, target: Vec3, instant = false) {
    if (this.cameraMode === 'walk') {
      this.cameraMode = 'orbit';
      this.controls.enabled = true;
    }
    this.targetCamPos.set(pos.x, pos.y, pos.z);
    this.targetLookAt.set(target.x, target.y, target.z);
    if (instant || this.isSoftwareGl) {
      this.camera.position.copy(this.targetCamPos);
      this.controls.target.copy(this.targetLookAt);
      this.controls.update();
      this.transitionActive = false;
    } else {
      this.transitionActive = true;
    }
    this.emitTelemetry(true);
    this.emitProjectedLabels(true);
    this.requestRender();
  }

  public focusBuilding(building: CampusBuilding) {
    const pos: Vec3 = {
      x: building.transform.x + building.cameraOffset.x,
      y: building.cameraOffset.y,
      z: building.transform.z + building.cameraOffset.z,
    };
    const target: Vec3 = {
      x: building.transform.x,
      y: Math.max(2.5, building.transform.height * 0.35),
      z: building.transform.z,
    };
    this.flyTo(pos, target);
  }

  public setSelectedBuilding(id: string | null) {
    this.buildingsCol.setSelected(id);
    this.requestRender();
  }

  public setHighlightedZone(zone: CampusZone | null) {
    this.buildingsCol.setHighlightedZone(zone);
    this.requestRender();
  }

  public setRoute(route: ComputedRoute | null) {
    this.navVisual.updateRoute(route);
    this.requestRender();
  }

  public setSkyState(hour: number, weather: WeatherMode, detail: DetailMode) {
    this.skyHour = ((hour % 24) + 24) % 24;
    this.weather = weather;
    this.detail = detail;
    this.applySkyState();
    this.requestRender();
  }

  private applySkyState() {
    const h = this.skyHour;

    // Detail mode (always safe on software WebGL)
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (this.detail === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (this.detail === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.shadowMap.enabled = true;
    }

    // Compute smooth sun factor (0 = full night, 1 = full bright day)
    let dayFactor = 1;
    let duskFactor = 0;
    let dawnFactor = 0;
    if (h < 5.5 || h >= 19.5) {
      dayFactor = 0;
    } else if (h >= 5.5 && h < 8.0) {
      const t = (h - 5.5) / 2.5;
      dayFactor = THREE.MathUtils.smoothstep(t, 0, 1);
      dawnFactor = Math.sin(t * Math.PI);
    } else if (h >= 17.0 && h < 19.5) {
      const t = (h - 17.0) / 2.5;
      dayFactor = 1 - THREE.MathUtils.smoothstep(t, 0, 1);
      duskFactor = Math.sin(t * Math.PI);
    }
    const nightLevel = 1 - dayFactor;

    // Sun arc East (+X) -> Zenith -> West (-X)
    const sunProgress = THREE.MathUtils.clamp((h - 6) / 12, -0.1, 1.1);
    const sunAngle = sunProgress * Math.PI;
    const sunX = Math.cos(sunAngle) * 95;
    const sunY = Math.max(24, Math.sin(sunAngle) * 95 + 12);
    const sunZ = 48;
    if (dayFactor > 0.08) {
      this.keyLight.position.set(sunX, sunY, sunZ);
    } else {
      this.keyLight.position.set(-55, 68, 45);
    }

    // Sky colors blended by time of day
    const top = SKY_STOPS.nightTop.clone().lerp(SKY_STOPS.dayTop, dayFactor);
    const bot = SKY_STOPS.nightBot.clone().lerp(SKY_STOPS.dayBot, dayFactor);
    if (dawnFactor > 0) {
      top.lerp(SKY_STOPS.dawnTop, dawnFactor * 0.55);
      bot.lerp(SKY_STOPS.dawnBot, dawnFactor * 0.72);
    }
    if (duskFactor > 0) {
      top.lerp(SKY_STOPS.duskTop, duskFactor * 0.6);
      bot.lerp(SKY_STOPS.duskBot, duskFactor * 0.78);
    }

    // Weather adjustments (lighter daytime fog keeps sunlit campus lush & crisp)
    let fogDensity = THREE.MathUtils.lerp(0.0046, 0.0018, dayFactor);
    let sunMul = 1;
    if (this.weather === 'cloudy') {
      top.lerp(SKY_STOPS.overcastTop, 0.68 * dayFactor + 0.15);
      bot.lerp(SKY_STOPS.overcastBot, 0.68 * dayFactor + 0.15);
      fogDensity += 0.0012;
      sunMul = 0.65;
    } else if (this.weather === 'rain') {
      top.lerp(SKY_STOPS.rainTop, 0.75 * dayFactor + 0.2);
      bot.lerp(SKY_STOPS.rainBot, 0.75 * dayFactor + 0.2);
      fogDensity += 0.0022;
      sunMul = 0.48;
    } else if (this.weather === 'mist') {
      bot.lerp(SKY_STOPS.mistBot, 0.7 * dayFactor + 0.2);
      top.lerp(SKY_STOPS.mistBot, 0.35 * dayFactor + 0.1);
      fogDensity += 0.0052;
      sunMul = 0.75;
    }

    this.skyUniforms.topColor.value.copy(top);
    this.skyUniforms.bottomColor.value.copy(bot);
    this.scene.background = bot.clone();
    this.scene.fog = new THREE.FogExp2(bot.getHex(), fogDensity);

    // Lighting intensities & colors
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.16, 0.58, dayFactor) * (this.weather === 'rain' ? 0.78 : 1);
    this.hemiLight.color.set('#d4eaf7').lerp(new THREE.Color('#4a3c6b'), nightLevel);
    this.hemiLight.groundColor.set('#5e7050').lerp(new THREE.Color('#130f1a'), nightLevel);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.32, 0.76, dayFactor);

    const keyDayColor = new THREE.Color('#fff3db').lerp(
      new THREE.Color('#ffc288'),
      Math.max(dawnFactor, duskFactor) * 0.85,
    );
    this.keyLight.color.copy(keyDayColor).lerp(new THREE.Color('#a4b9e6'), nightLevel);
    this.keyLight.intensity = THREE.MathUtils.lerp(0.52, 2.08, dayFactor) * sunMul;

    this.rimLight.color.set('#a7d4f2').lerp(new THREE.Color('#8f5ca8'), nightLevel);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.38, 0.62, dayFactor);

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.07, dayFactor);

    // Distant Western Ghats tint with fog/time
    this.envRig.mountainMat.color.set('#5c736b').lerp(bot, 0.45);

    // Rain visibility
    this.envRig.rainLines.visible = this.weather === 'rain';

    // Windows & streetlights smoothly glow as dusk arrives
    this.buildingsCol.setNightLevel(nightLevel);
    for (const lamp of this.envRig.streetLampEmissives) {
      lamp.emissiveIntensity = THREE.MathUtils.lerp(0.12, 2.7, nightLevel);
    }
  }

  public setEventsVisible(visible: boolean) {
    this.buildingsCol.setEventsVisible(visible);
    this.requestRender();
  }

  public updateBuildings(buildings: CampusBuilding[]) {
    this.buildingsData = buildings;
    for (const b of buildings) {
      this.buildingsCol.applyBuildingTransform(b);
    }
    this.emitProjectedLabels(true);
    this.requestRender();
  }

  private emitTelemetry(force = false) {
    const now = performance.now();
    if (!force && now - this.lastTelemetryEmit < 100) return;
    this.lastTelemetryEmit = now;

    const dx = this.camera.position.x - this.controls.target.x;
    const dz = this.camera.position.z - this.controls.target.z;
    const azimuthRad = Math.atan2(dx, dz);

    this.callbacks.onCameraChange({
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
      targetX: this.controls.target.x,
      targetZ: this.controls.target.z,
      azimuthRad,
    });
  }

  private emitProjectedLabels(force = false) {
    const now = performance.now();
    if (!force && now - this.lastLabelEmit < 60) return;
    this.lastLabelEmit = now;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const labels: ProjectedLabel[] = [];

    for (const b of this.buildingsData) {
      _proj.set(b.transform.x, b.transform.height + 3.2, b.transform.z);
      _proj.project(this.camera);
      const behind = _proj.z > 1 || _proj.z < -1;
      const sx = (_proj.x * 0.5 + 0.5) * width;
      const sy = (-_proj.y * 0.5 + 0.5) * height;
      const onScreen = !behind && sx > 32 && sx < width - 32 && sy > 24 && sy < height - 24;
      labels.push({
        id: b.id,
        shortName: b.shortName,
        zone: b.zone,
        x: Math.round(sx),
        y: Math.round(sy),
        visible: onScreen,
      });
    }
    this.callbacks.onLabelsUpdate(labels);
  }

  private isWalkPositionClear(nx: number, nz: number): boolean {
    if (Math.abs(nx) > 125 || Math.abs(nz) > 95) return false;
    for (const b of this.buildingsData) {
      if (b.style === 'sports' || b.style === 'parking' || b.style === 'gate' || b.style === 'college-gate') continue;
      if (
        Math.abs(nx - b.transform.x) < b.transform.width / 2 + 1.2 &&
        Math.abs(nz - b.transform.z) < b.transform.depth / 2 + 1.2
      ) {
        return false;
      }
    }
    return true;
  }

  private stepAnimations(dt: number): boolean {
    let needsMoreFrames = false;
    this.animClock += dt;

    // Atmospheric campus motion on GPU
    if (!this.isSoftwareGl) {
      // Shuttle bus loop
      this.shuttleT = (this.shuttleT + dt * 0.022) % 1;
      const segs = SHUTTLE_LOOP.length;
      const scaled = this.shuttleT * segs;
      const i0 = Math.floor(scaled) % segs;
      const i1 = (i0 + 1) % segs;
      const lt = scaled - Math.floor(scaled);
      const sx = THREE.MathUtils.lerp(SHUTTLE_LOOP[i0][0], SHUTTLE_LOOP[i1][0], lt);
      const sz = THREE.MathUtils.lerp(SHUTTLE_LOOP[i0][1], SHUTTLE_LOOP[i1][1], lt);
      this.envRig.shuttleGroup.position.set(sx, 0.06, sz);
      this.envRig.shuttleGroup.rotation.y = Math.atan2(
        SHUTTLE_LOOP[i1][0] - SHUTTLE_LOOP[i0][0],
        SHUTTLE_LOOP[i1][1] - SHUTTLE_LOOP[i0][1],
      );

      // Distant northern commuter train along z = -72.8
      this.trainX += dt * 16;
      if (this.trainX > 200) this.trainX = -165;
      this.envRig.trainGroup.position.x = this.trainX;

      // Pollachi Main Road (NH-209) diagonal cars from (48,94) -> (152,34)
      const hDx = 152 - 48;
      const hDz = 34 - 94;
      const hLen = Math.hypot(hDx, hDz);
      const nx = -hDz / hLen;
      const nz = hDx / hLen;
      const hAngle = -Math.atan2(hDz, hDx);
      for (const car of this.envRig.highwayCars) {
        car.t = (car.t + car.direction * car.speed * dt + 1) % 1;
        const px = THREE.MathUtils.lerp(48, 152, car.t) + nx * car.laneOffset;
        const pz = THREE.MathUtils.lerp(94, 34, car.t) + nz * car.laneOffset;
        car.group.position.set(px, 0.08, pz);
        car.group.rotation.y = hAngle;
      }

      // Walking student figures
      for (const ped of this.envRig.pedestrians) {
        const t = (Math.sin(this.animClock * ped.speed * Math.PI * 2 + ped.phase * 6.28) + 1) / 2;
        ped.group.position.x = THREE.MathUtils.lerp(ped.x1, ped.x2, t);
        ped.group.position.z = THREE.MathUtils.lerp(ped.z1, ped.z2, t);
        ped.group.position.y = 0.08 + Math.abs(Math.sin(this.animClock * 6.5 + ped.phase * 10)) * 0.06;
      }

      // Rain animation when active
      if (this.envRig.rainLines.visible) {
        const pos = this.envRig.rainLines.geometry.attributes.position as THREE.BufferAttribute;
        const arr = pos.array as Float32Array;
        const fall = dt * 42;
        for (let i = 0; i < arr.length; i += 6) {
          arr[i + 1] -= fall;
          arr[i + 4] -= fall;
          if (arr[i + 1] < 0) {
            arr[i + 1] += 62;
            arr[i + 4] += 62;
          }
        }
        pos.needsUpdate = true;
      }
      needsMoreFrames = true;
    }

    // Smooth exponential camera fly-to
    if (this.transitionActive) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.targetCamPos, alpha);
      this.controls.target.lerp(this.targetLookAt, alpha);
      this.controls.update();
      this.emitTelemetry();
      this.emitProjectedLabels();
      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.25 &&
        this.controls.target.distanceTo(this.targetLookAt) < 0.25
      ) {
        this.transitionActive = false;
      } else {
        needsMoreFrames = true;
      }
    }

    // First-person walking movement (keyboard + mobile virtual joystick + Shift sprint)
    if (
      this.cameraMode === 'walk' &&
      (this.keysPressed.size > 0 ||
        Math.abs(this.virtualMove.dx) > 0.05 ||
        Math.abs(this.virtualMove.dy) > 0.05)
    ) {
      let moveF = -this.virtualMove.dy;
      let moveR = this.virtualMove.dx;
      if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) moveF += 1;
      if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) moveF -= 1;
      if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) moveR += 1;
      if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) moveR -= 1;
      if (Math.hypot(moveF, moveR) > 0.05) {
        const sprinting =
          this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight');
        const speed = (sprinting ? 28 : 16) * dt;
        _forward.set(-Math.sin(this.walkYaw), 0, -Math.cos(this.walkYaw));
        _right.crossVectors(_forward, _up).normalize();
        _vec3A
          .set(0, 0, 0)
          .addScaledVector(_forward, moveF)
          .addScaledVector(_right, moveR)
          .normalize();
        const nx = this.camera.position.x + _vec3A.x * speed;
        const nz = this.camera.position.z + _vec3A.z * speed;
        if (this.isWalkPositionClear(nx, this.camera.position.z)) {
          this.camera.position.x = nx;
        }
        if (this.isWalkPositionClear(this.camera.position.x, nz)) {
          this.camera.position.z = nz;
        }
        this.applyWalkCameraOrientation();
        this.emitTelemetry();
        this.emitProjectedLabels();
        needsMoreFrames = true;
      }
    }

    // Subtle event marker rotation on GPU
    if (this.buildingsCol.eventMarkersGroup.visible && !this.isSoftwareGl) {
      for (const child of this.buildingsCol.eventMarkersGroup.children) {
        child.children[0].rotation.y += dt * 1.4;
      }
      needsMoreFrames = true;
    }

    return needsMoreFrames;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public requestRender() {
    if (this.isDisposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.isDisposed) return;
      this.renderDirty = false;
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      if (this.cameraMode !== 'walk') {
        this.controls.update();
      }
      const keepGoing = this.stepAnimations(dt);

      this.renderer.render(this.scene, this.camera);

      const done = () => {
        this.renderBusy = false;
        if (!this.isDisposed && (this.renderDirty || keepGoing)) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public getSnapshotTarget(): Vec3 {
    return _vec3B.copy(this.controls.target);
  }

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    this.controls.dispose();
    this.navVisual.dispose();
    this.buildingsCol.dispose();
    this.textures.dispose();
    for (const d of this.envRig.disposables) d.dispose();
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
