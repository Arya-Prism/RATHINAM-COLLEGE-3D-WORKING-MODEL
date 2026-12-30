import * as THREE from 'three';

export interface CampusTextureSet {
  grassMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  paverMap: THREE.CanvasTexture;
  turfMap: THREE.CanvasTexture;
  windowGridMap: THREE.CanvasTexture;
  windowEmissiveMap: THREE.CanvasTexture;
  concreteBumpMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  solarPanelMap: THREE.CanvasTexture;
  waterMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, anisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createSignboardTexture(
  title: string,
  subtitle?: string,
  bgHex = '#3c1e44',
  accentHex = '#6d2077',
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle architectural frame with gold trim
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 114, 512, 14);
  ctx.fillStyle = '#f2b319';
  ctx.fillRect(0, 108, 512, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 500, 96);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbf9f4';
  ctx.font = subtitle ? '700 34px "Figtree", sans-serif' : '700 40px "Figtree", sans-serif';
  ctx.fillText(title.toUpperCase(), 256, subtitle ? 42 : 56);

  if (subtitle) {
    ctx.fillStyle = '#f2d488';
    ctx.font = '600 18px "Figtree", sans-serif';
    ctx.fillText(subtitle.toUpperCase(), 256, 80);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createCampusTextures(renderer: THREE.WebGLRenderer): CampusTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Grass / sunlit South Indian campus lawn
  const [grassC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#628b4f';
  gCtx.fillRect(0, 0, 256, 256);
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const shade = rand();
    gCtx.fillStyle =
      shade < 0.33
        ? 'rgba(114, 152, 86, 0.45)'
        : shade < 0.66
          ? 'rgba(84, 122, 66, 0.45)'
          : 'rgba(138, 168, 96, 0.35)';
    gCtx.fillRect(x, y, 2 + rand() * 2, 2 + rand() * 3);
  }
  const grassMap = configureTexture(grassC, 28, 28, maxAniso, true);

  // 2. Asphalt road texture
  const [asphC, aCtx] = makeCanvas(256, 256);
  aCtx.fillStyle = '#2a3038';
  aCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = 32 + Math.floor(rand() * 26);
    aCtx.fillStyle = `rgba(${v},${v + 3},${v + 8},0.55)`;
    aCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  const asphaltMap = configureTexture(asphC, 12, 1, maxAniso, true);

  // 3. Stone paver plaza texture
  const [pavC, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#9aa3ac';
  pCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const tone = 166 + Math.floor(rand() * 24) - 12;
      const offset = row % 2 === 0 ? 0 : 16;
      pCtx.fillStyle = `rgb(${tone},${tone + 2},${tone + 3})`;
      pCtx.fillRect((col * 32 + offset) % 256 + 1, row * 32 + 1, 30, 30);
    }
  }
  const paverMap = configureTexture(pavC, 8, 8, maxAniso, true);

  // 4. Sports turf ground with subtle mowing stripes
  const [turfC, tCtx] = makeCanvas(256, 256);
  for (let i = 0; i < 8; i++) {
    tCtx.fillStyle = i % 2 === 0 ? '#2b7a4b' : '#246b41';
    tCtx.fillRect(i * 32, 0, 32, 256);
  }
  // White pitch markings
  tCtx.strokeStyle = 'rgba(255,255,255,0.85)';
  tCtx.lineWidth = 4;
  tCtx.strokeRect(14, 14, 228, 228);
  tCtx.beginPath();
  tCtx.moveTo(128, 14);
  tCtx.lineTo(128, 242);
  tCtx.stroke();
  tCtx.beginPath();
  tCtx.arc(128, 128, 28, 0, Math.PI * 2);
  tCtx.stroke();
  tCtx.strokeRect(14, 80, 30, 96);
  tCtx.strokeRect(212, 80, 30, 96);
  const turfMap = configureTexture(turfC, 1, 1, maxAniso, true);

  // 5. Window grid (albedo + night emissive)
  const [winC, wCtx] = makeCanvas(256, 256);
  const [winEmC, weCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#dde4ea';
  wCtx.fillRect(0, 0, 256, 256);
  weCtx.fillStyle = '#000000';
  weCtx.fillRect(0, 0, 256, 256);

  const cols = 4;
  const rows = 4;
  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 8;
      const y = r * rh + 12;
      const w = cw - 16;
      const h = rh - 24;
      // Glass pane gradient
      const grad = wCtx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#1e4d63');
      grad.addColorStop(0.55, '#2b6f8a');
      grad.addColorStop(1, '#1a3c4d');
      wCtx.fillStyle = grad;
      wCtx.fillRect(x, y, w, h);
      // Mullion cross
      wCtx.strokeStyle = '#9db2bf';
      wCtx.lineWidth = 2;
      wCtx.strokeRect(x, y, w, h);
      wCtx.beginPath();
      wCtx.moveTo(x + w / 2, y);
      wCtx.lineTo(x + w / 2, y + h);
      wCtx.stroke();

      // Night interior glow for ~55% of windows
      if (rand() > 0.42) {
        const warm = rand() > 0.35;
        weCtx.fillStyle = warm ? '#ffd89b' : '#9be7e1';
        weCtx.fillRect(x + 2, y + 2, w - 4, h - 4);
      }
    }
  }
  const windowGridMap = configureTexture(winC, 3, 2, maxAniso, true);
  const windowEmissiveMap = configureTexture(winEmC, 3, 2, maxAniso, true);

  // 6. Subtle concrete bump map (linear)
  const [bumpC, bCtx] = makeCanvas(128, 128);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2000; i++) {
    const v = 112 + Math.floor(rand() * 32);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  const concreteBumpMap = configureTexture(bumpC, 4, 4, maxAniso, false);

  // 7. Radial contact shadow disc
  const [shC, sCtx] = makeCanvas(128, 128);
  const sg = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sg.addColorStop(0, 'rgba(5, 10, 14, 0.55)');
  sg.addColorStop(0.55, 'rgba(5, 10, 14, 0.25)');
  sg.addColorStop(1, 'rgba(5, 10, 14, 0.0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shC);
  contactShadowMap.needsUpdate = true;

  // 8. Solar PV panel grid
  const [solC, solCtx] = makeCanvas(128, 128);
  solCtx.fillStyle = '#0f2238';
  solCtx.fillRect(0, 0, 128, 128);
  solCtx.strokeStyle = '#60a5fa';
  solCtx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    solCtx.beginPath();
    solCtx.moveTo(i * 32, 0);
    solCtx.lineTo(i * 32, 128);
    solCtx.stroke();
    solCtx.beginPath();
    solCtx.moveTo(0, i * 32);
    solCtx.lineTo(128, i * 32);
    solCtx.stroke();
  }
  const solarPanelMap = configureTexture(solC, 2, 1, maxAniso, true);

  // 9. Swimming pool tile water
  const [watC, waCtx] = makeCanvas(128, 128);
  waCtx.fillStyle = '#0ea5c6';
  waCtx.fillRect(0, 0, 128, 128);
  waCtx.strokeStyle = 'rgba(224,247,255,0.45)';
  waCtx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    waCtx.beginPath();
    waCtx.moveTo(i * 32 + 16, 0);
    waCtx.lineTo(i * 32 + 16, 128);
    waCtx.stroke();
  }
  const waterMap = configureTexture(watC, 1, 1, maxAniso, true);

  return {
    grassMap,
    asphaltMap,
    paverMap,
    turfMap,
    windowGridMap,
    windowEmissiveMap,
    concreteBumpMap,
    contactShadowMap,
    solarPanelMap,
    waterMap,
    dispose: () => {
      grassMap.dispose();
      asphaltMap.dispose();
      paverMap.dispose();
      turfMap.dispose();
      windowGridMap.dispose();
      windowEmissiveMap.dispose();
      concreteBumpMap.dispose();
      contactShadowMap.dispose();
      solarPanelMap.dispose();
      waterMap.dispose();
    },
  };
}
