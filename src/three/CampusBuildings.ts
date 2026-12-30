import * as THREE from 'three';
import { ZONE_META } from '../data/campus';
import type { CampusBuilding, CampusEvent, CampusZone } from '../types/campus';
import { createSignboardTexture, type CampusTextureSet } from './textures';

export interface BuiltBuildingEntry {
  id: string;
  zone: CampusZone;
  group: THREE.Group;
  proxyMesh: THREE.Mesh;
  highlightRing: THREE.Mesh;
  windowMaterials: THREE.MeshStandardMaterial[];
  accentMaterials: THREE.MeshStandardMaterial[];
  baseTransform: { width: number; depth: number; height: number };
}

export interface BuildingsCollection {
  root: THREE.Group;
  entries: Map<string, BuiltBuildingEntry>;
  proxyMeshes: THREE.Mesh[];
  eventMarkersGroup: THREE.Group;
  setSelected: (id: string | null) => void;
  setHovered: (id: string | null) => void;
  setHighlightedZone: (zone: CampusZone | null) => void;
  setNightLevel: (level: number) => void;
  setEventsVisible: (visible: boolean) => void;
  applyBuildingTransform: (building: CampusBuilding) => void;
  dispose: () => void;
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  disposables: { dispose: () => void }[],
  cast = true,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  disposables.push(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSign(
  parent: THREE.Group,
  text: string,
  sub: string | undefined,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
  bgHex: string,
  accentHex: string,
  disposables: { dispose: () => void }[],
) {
  const tex = createSignboardTexture(text, sub, bgHex, accentHex);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    metalness: 0.12,
    emissive: new THREE.Color('#4d2457'),
    emissiveIntensity: 0.12,
  });
  const geo = new THREE.PlaneGeometry(w, h);
  disposables.push(tex, mat, geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  parent.add(mesh);
}

export function buildCampusBuildings(
  buildings: CampusBuilding[],
  events: CampusEvent[],
  textures: CampusTextureSet,
): BuildingsCollection {
  const root = new THREE.Group();
  const entries = new Map<string, BuiltBuildingEntry>();
  const proxyMeshes: THREE.Mesh[] = [];
  const disposables: { dispose: () => void }[] = [];

  const solarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.solarPanelMap,
    roughness: 0.22,
    metalness: 0.65,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x2a313a,
    roughness: 0.78,
    metalness: 0.1,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x76808a,
    roughness: 0.36,
    metalness: 0.78,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0x9b4f34,
    roughness: 0.85,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb96844,
    roughness: 0.8,
  });
  const ochreCourtMat = new THREE.MeshStandardMaterial({
    color: 0xc99c62,
    roughness: 0.92,
  });
  const pillarOrangeMat = new THREE.MeshStandardMaterial({ color: 0xe07a2c, roughness: 0.36 });
  const pillarBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e73be, roughness: 0.36 });
  const pillarGreenMat = new THREE.MeshStandardMaterial({ color: 0x55a630, roughness: 0.36 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.72 });
  const shadowPlaneMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  disposables.push(
    solarMat,
    darkSlateMat,
    metalMat,
    brickMat,
    terracottaMat,
    ochreCourtMat,
    pillarOrangeMat,
    pillarBlueMat,
    pillarGreenMat,
    whiteMat,
    shadowPlaneMat,
  );

  for (const b of buildings) {
    const group = new THREE.Group();
    group.name = `building-${b.id}`;
    group.position.set(b.transform.x, 0, b.transform.z);
    if (b.transform.rotationY) {
      group.rotation.y = b.transform.rotationY;
    }

    const w = b.transform.width;
    const d = b.transform.depth;
    const h = b.transform.height;

    const wallMat = new THREE.MeshStandardMaterial({
      color: b.colors.primary,
      bumpMap: textures.concreteBumpMap,
      bumpScale: 0.04,
      roughness: 0.76,
      metalness: 0.05,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: b.colors.secondary,
      roughness: 0.56,
      metalness: 0.18,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: b.colors.accent,
      roughness: 0.38,
      metalness: 0.22,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: b.colors.glass,
      roughness: 0.14,
      metalness: 0.6,
      emissive: new THREE.Color('#27475e'),
      emissiveIntensity: 0.06,
    });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.windowGridMap,
      emissiveMap: textures.windowEmissiveMap,
      emissive: new THREE.Color('#ffe0a8'),
      emissiveIntensity: 0.04,
      roughness: 0.28,
      metalness: 0.35,
    });
    disposables.push(wallMat, trimMat, accentMat, glassMat, windowMat);

    const windowMaterials = [windowMat, glassMat];
    const accentMaterials = [accentMat];

    const shGeo = new THREE.PlaneGeometry(w * 1.24, d * 1.24);
    shGeo.rotateX(-Math.PI / 2);
    disposables.push(shGeo);
    const shadowDisc = new THREE.Mesh(shGeo, shadowPlaneMat);
    shadowDisc.position.y = 0.025;
    group.add(shadowDisc);

    switch (b.style) {
      case 'gate': {
        // Exact Pages 8, 9, 11, 13: Dark slate asymmetric monument walls, white louvered pergola, orange/blue/green pillars
        addBox(group, 6.2, h, 3.0, -9.2, h / 2, 0, darkSlateMat, disposables);
        addBox(group, 3.2, h, 3.0, 9.8, h / 2, 0, darkSlateMat, disposables);
        // Sweeping angled white louvered overhead canopy
        const roofBeam = addBox(group, 25.0, 0.72, 4.4, 0.3, h - 0.3, 0, whiteMat, disposables);
        roofBeam.rotation.z = -0.03;
        for (let lx = -10.5; lx <= 10.5; lx += 1.6) {
          addBox(group, 0.22, 0.35, 3.9, lx, h - 0.8, 0, darkSlateMat, disposables);
        }
        // Signature 3 tall colored tubular pillars (orange, blue, green)
        const cylGeo = new THREE.CylinderGeometry(0.42, 0.42, h - 0.8, 12);
        disposables.push(cylGeo);
        const colors: [number, THREE.Material][] = [
          [-5.0, pillarOrangeMat],
          [-3.8, pillarBlueMat],
          [-2.6, pillarGreenMat],
        ];
        for (const [px, mat] of colors) {
          const p = new THREE.Mesh(cylGeo, mat);
          p.position.set(px, (h - 0.8) / 2, 1.35);
          p.castShadow = true;
          group.add(p);
        }
        // Crossbeam dark signboard with colorful RATHINAM branding
        addBox(group, 13.8, 2.2, 0.45, 2.4, h - 2.3, 0.55, darkSlateMat, disposables);
        addSign(group, 'RATHINAM', 'Techzone · Coimbatore', 11.4, 1.8, 2.4, h - 2.3, 0.84, 0, '#262d36', '#e07a2c', disposables);
        // Institution list placard on left slate wall
        addSign(group, 'TECH · MGMT', 'ARCH · ARTS · SEZ', 5.0, 3.0, -9.2, h * 0.46, 1.54, 0, '#262d36', '#1e73be', disposables);
        // Security booth tucked behind lane edge & boom barrier
        addBox(group, 1.7, 2.2, 1.7, 7.2, 1.1, -0.6, whiteMat, disposables);
        addBox(group, 3.2, 0.14, 0.14, 4.6, 1.0, 0.8, pillarOrangeMat, disposables);
        break;
      }

      case 'college-gate': {
        // Exact Page 12: White concrete twin-pillar RATHINAM COLLEGE gate
        addBox(group, 1.6, h, 1.8, -5.2, h / 2, 0, wallMat, disposables);
        addBox(group, 1.6, h, 1.8, 5.2, h / 2, 0, wallMat, disposables);
        addBox(group, 12.6, 1.4, 1.9, 0, h - 0.7, 0, wallMat, disposables);
        addSign(group, 'RATHINAM COLLEGE', undefined, 10.6, 1.1, 0, h - 0.7, 0.98, 0, '#3c434d', '#1c6fa8', disposables);
        addBox(group, 2.2, 2.5, 1.8, -3.5, 1.25, -0.5, trimMat, disposables);
        break;
      }

      case 'admin': {
        // Real Page 1 & 14 H-shaped Arts & Science complex with brick-column porch
        // Main spine
        addBox(group, w - 4, h, 7.6, 0, h / 2, 0, wallMat, disposables);
        addBox(group, w - 4.4, h - 2.4, 7.8, 0, h / 2 + 0.5, 0, windowMat, disposables);
        // West & East cross wings forming H footprint
        addBox(group, 7.6, h + 0.3, d, -w / 2 + 4.4, (h + 0.3) / 2, 0, wallMat, disposables);
        addBox(group, 7.8, h - 2.2, d - 2.2, -w / 2 + 4.4, h / 2 + 0.4, 0, windowMat, disposables);
        addBox(group, 7.6, h + 0.3, d, w / 2 - 4.4, (h + 0.3) / 2, 0, wallMat, disposables);
        addBox(group, 7.8, h - 2.2, d - 2.2, w / 2 - 4.4, h / 2 + 0.4, 0, windowMat, disposables);
        // Charcoal parapet trim
        addBox(group, w - 3.6, 0.75, 8.2, 0, h + 0.25, 0, trimMat, disposables);
        // Signature brick-column entrance porch (Page 14: RATHINAM @ TIPS GLOBAL)
        addBox(group, 9.6, 0.65, 4.2, 0, 4.0, d / 2 - 0.6, darkSlateMat, disposables);
        for (const bx of [-3.8, 3.8]) {
          addBox(group, 0.9, 4.0, 0.9, bx, 2.0, d / 2 + 0.9, brickMat, disposables);
        }
        addSign(group, 'RATHINAM @ TIPS', 'Arts · Mgmt · Architecture', 8.8, 1.3, 0, 4.15, d / 2 + 1.54, 0, '#262d36', '#e07a2c', disposables);
        break;
      }

      case 'eng-block-a': {
        // Exact Pages 7 & 10: Signature Tilted Dark-Blue Glass Curtain Wall + White V-Stilt Roof + Clay Volleyball Court!
        // Rear solid concrete body
        addBox(group, w - 1.2, h, d - 2.5, 0, h / 2, -1.5, wallMat, disposables);
        // Sweeping tilted dark-blue reflective glass curtain wall on south face
        const tiltedGlass = addBox(group, w - 1.0, h - 0.8, 0.55, 0, h / 2, d / 2 - 1.4, glassMat, disposables);
        tiltedGlass.rotation.x = -0.14;
        // Protruding awning hopper window panels across glass wall
        for (const row of [2.8, 5.4, 8.0]) {
          for (let wx = -w / 2 + 3.0; wx <= w / 2 - 3.0; wx += 4.2) {
            const hop = addBox(group, 2.4, 1.0, 0.9, wx, row, d / 2 - 0.7, darkSlateMat, disposables);
            hop.rotation.x = -0.48;
          }
        }
        // Dramatic cantilevered corrugated overhang roof
        const overhang = addBox(group, w + 3.2, 0.55, d + 4.8, 0, h + 0.55, 1.2, trimMat, disposables);
        overhang.rotation.x = 0.06;
        // Crisp curtain-wall vertical mullions across tilted glass facade
        for (let mx = -w / 2 + 2.4; mx <= w / 2 - 2.4; mx += 2.6) {
          const mul = addBox(group, 0.1, h - 1.0, 0.62, mx, h / 2, d / 2 - 1.38, metalMat, disposables, false);
          mul.rotation.x = -0.14;
        }
        // Iconic white V-shaped angled steel stilts terminating cleanly UNDER the roof slab
        const strutLen = h + 0.15;
        const strutGeo = new THREE.CylinderGeometry(0.16, 0.2, strutLen, 8);
        disposables.push(strutGeo);
        for (const sx of [-w / 2 + 1.8, 0, w / 2 - 1.8]) {
          const leftLeg = new THREE.Mesh(strutGeo, whiteMat);
          leftLeg.position.set(sx - 0.85, strutLen / 2 - 0.1, d / 2 + 1.45);
          leftLeg.rotation.z = -0.16;
          group.add(leftLeg);
          const rightLeg = new THREE.Mesh(strutGeo, whiteMat);
          rightLeg.position.set(sx + 0.85, strutLen / 2 - 0.1, d / 2 + 1.45);
          rightLeg.rotation.z = 0.16;
          group.add(rightLeg);
        }
        // Ochre clay volleyball court directly in front (Pages 7 & 10!)
        const court = addBox(group, w - 2, 0.12, 8.5, 0, 0.06, d / 2 + 5.2, ochreCourtMat, disposables, false);
        court.receiveShadow = true;
        addBox(group, w - 4, 0.13, 0.12, 0, 0.065, d / 2 + 2.2, whiteMat, disposables, false);
        addBox(group, w - 4, 0.13, 0.12, 0, 0.065, d / 2 + 8.2, whiteMat, disposables, false);
        addBox(group, 0.12, 0.13, 6.1, -w / 2 + 2, 0.065, d / 2 + 5.2, whiteMat, disposables, false);
        addBox(group, 0.12, 0.13, 6.1, w / 2 - 2, 0.065, d / 2 + 5.2, whiteMat, disposables, false);
        addBox(group, 0.14, 2.2, 0.14, -6.5, 1.1, d / 2 + 5.2, whiteMat, disposables);
        addBox(group, 0.14, 2.2, 0.14, 6.5, 1.1, d / 2 + 5.2, whiteMat, disposables);
        const netMat = new THREE.MeshBasicMaterial({ color: 0x26292e, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
        disposables.push(netMat);
        addBox(group, 13.0, 0.55, 0.04, 0, 1.82, d / 2 + 5.2, netMat, disposables, false);
        addBox(group, 13.0, 0.1, 0.06, 0, 2.1, d / 2 + 5.2, whiteMat, disposables, false);
        break;
      }

      case 'eng-block-b': {
        // Contemporary 4-story academic wing opposite Glass Wing with recessed glass atrium, louver fins, arrival canopy & rooftop pergola
        // Twin solid precast bays flanking a tall recessed central glass atrium
        const sideW = w * 0.36;
        addBox(group, sideW, h, d, -w * 0.32, h / 2, 0, wallMat, disposables);
        addBox(group, sideW, h, d, w * 0.32, h / 2, 0, wallMat, disposables);
        // Window strips on both side wings
        addBox(group, sideW - 1.2, h - 2.4, d + 0.14, -w * 0.32, h / 2 + 0.3, 0, windowMat, disposables);
        addBox(group, sideW - 1.2, h - 2.4, d + 0.14, w * 0.32, h / 2 + 0.3, 0, windowMat, disposables);
        // Recessed central glass atrium stairwell core
        addBox(group, w * 0.28, h - 0.8, d - 1.4, 0, (h - 0.8) / 2, -0.35, glassMat, disposables);
        // Horizontal spandrel bands & vertical shading fins on front/rear facades
        for (const fy of [3.2, 6.2, 9.2]) {
          addBox(group, w + 0.2, 0.32, d + 0.24, 0, fy, 0, trimMat, disposables);
        }
        for (const fx of [-w * 0.44, -w * 0.32, -w * 0.2, w * 0.2, w * 0.32, w * 0.44]) {
          addBox(group, 0.22, h - 1.6, d + 0.65, fx, h / 2, 0, accentMat, disposables, false);
        }
        // Charcoal parapet cap & rooftop pergola terrace
        addBox(group, w + 0.5, 0.72, d + 0.5, 0, h + 0.2, 0, trimMat, disposables);
        for (const px of [-w * 0.26, 0, w * 0.26]) {
          addBox(group, 0.4, 1.8, 0.4, px, h + 1.2, d * 0.22, trimMat, disposables);
          addBox(group, 0.4, 1.8, 0.4, px, h + 1.2, -d * 0.22, trimMat, disposables);
        }
        addBox(group, w * 0.58, 0.3, d * 0.52, 0, h + 2.1, 0, accentMat, disposables);
        for (let bx = -w * 0.22; bx <= w * 0.22; bx += 2.2) {
          addBox(group, 0.25, 0.2, d * 0.56, bx, h + 2.28, 0, whiteMat, disposables, false);
        }
        // Cantilevered arrival canopy & steps facing south toward the Glass Wing
        addBox(group, 9.4, 0.48, 3.6, 0, 3.6, d / 2 + 1.6, accentMat, disposables);
        for (const cx of [-3.9, 3.9]) {
          addBox(group, 0.42, 3.6, 0.42, cx, 1.8, d / 2 + 2.9, whiteMat, disposables);
        }
        addBox(group, 7.6, 0.28, 2.2, 0, 0.14, d / 2 + 1.1, darkSlateMat, disposables, false);
        addSign(group, 'TOWER C', 'Academic & Innovation', 8.6, 1.35, 0, h - 0.9, d / 2 + 0.45, 0, '#343c47', '#1f6c9a', disposables);
        break;
      }

      case 'grand-hall': {
        // Stately classical South Indian institutional Grand Hall opposite Glass Wing
        // Raised charcoal plinth & warm ivory sandstone body
        addBox(group, w + 1.0, 1.2, d + 1.0, 0, 0.6, 0, trimMat, disposables);
        addBox(group, w, h - 1.6, d, 0, 1.2 + (h - 1.6) / 2, 0, wallMat, disposables);
        // Tall recessed blue clerestory glass windows framed along front & back walls
        for (const wx of [-8.2, -5.0, -1.8, 1.8, 5.0, 8.2]) {
          addBox(group, 2.0, h - 4.0, d + 0.16, wx, 1.2 + (h - 2.6) / 2, 0, glassMat, disposables, false);
          // Classical pilaster rib piers between window bays
          addBox(group, 0.55, h - 1.4, d + 0.34, wx + 1.35, 1.2 + (h - 1.4) / 2, 0, whiteMat, disposables, false);
        }
        // Cornice molding & dark slate stepped roof slab
        addBox(group, w + 1.4, 0.72, d + 1.4, 0, h - 0.25, 0, accentMat, disposables);
        addBox(group, w + 1.0, 0.95, d + 1.0, 0, h + 0.55, 0, trimMat, disposables);
        // Raised hipped upper roof tier
        const hipGeo = new THREE.ConeGeometry(Math.max(w, d) * 0.46, 3.0, 4);
        hipGeo.rotateY(Math.PI / 4);
        disposables.push(hipGeo);
        const hip = new THREE.Mesh(hipGeo, trimMat);
        hip.scale.set(1.22, 1.0, 0.72);
        hip.position.set(0, h + 2.4, 0);
        hip.castShadow = true;
        group.add(hip);
        // Central octagonal cupola lantern skylight dome with gold finial
        const drumGeo = new THREE.CylinderGeometry(2.3, 2.5, 1.9, 8);
        const domeGeo = new THREE.SphereGeometry(2.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
        const finialGeo = new THREE.ConeGeometry(0.28, 1.4, 8);
        disposables.push(drumGeo, domeGeo, finialGeo);
        const drum = new THREE.Mesh(drumGeo, whiteMat);
        drum.position.set(0, h + 3.6, 0);
        group.add(drum);
        const cupola = new THREE.Mesh(domeGeo, glassMat);
        cupola.position.set(0, h + 4.5, 0);
        group.add(cupola);
        const finial = new THREE.Mesh(finialGeo, accentMat);
        finial.position.set(0, h + 7.2, 0);
        group.add(finial);
        // Grand classical six-column entrance portico facing +Z (straight toward Glass Wing!)
        addBox(group, 13.6, 0.9, 4.4, 0, 0.45, d / 2 + 2.2, trimMat, disposables);
        addBox(group, 11.4, 0.42, 2.6, 0, 0.21, d / 2 + 4.6, darkSlateMat, disposables, false);
        const colGeo = new THREE.CylinderGeometry(0.36, 0.42, h - 2.2, 12);
        disposables.push(colGeo);
        for (const cx of [-5.2, -3.1, -1.0, 1.0, 3.1, 5.2]) {
          const col = new THREE.Mesh(colGeo, whiteMat);
          col.position.set(cx, 0.9 + (h - 2.2) / 2, d / 2 + 3.5);
          col.castShadow = true;
          group.add(col);
        }
        // Portico entablature & exact extruded triangular classical pediment facing +Z
        addBox(group, 13.6, 0.95, 4.2, 0, h - 1.0, d / 2 + 2.1, whiteMat, disposables);
        const pedShape = new THREE.Shape();
        pedShape.moveTo(-6.9, 0);
        pedShape.lineTo(6.9, 0);
        pedShape.lineTo(0, 2.5);
        pedShape.closePath();
        const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
          depth: 3.8,
          bevelEnabled: false,
        });
        disposables.push(pedGeo);
        const ped = new THREE.Mesh(pedGeo, accentMat);
        ped.position.set(0, h - 0.52, d / 2 + 0.3);
        ped.castShadow = true;
        group.add(ped);
        // Double-sided GRAND HALL signage (front portico toward Glass Wing + rear toward Overview camera)
        addSign(group, 'GRAND HALL', 'Ceremonial Pavilion', 8.4, 1.25, 0, h - 1.0, d / 2 + 4.3, 0, '#363c45', '#b8732a', disposables);
        addSign(group, 'GRAND HALL', 'Ceremonial Pavilion', 8.4, 1.25, 0, h - 1.45, -d / 2 - 0.55, Math.PI, '#363c45', '#b8732a', disposables);
        break;
      }

      case 'nous': {
        // Exact Pages 16 & 21: Off-white 4-story facade, charcoal plinth, recessed angled blue-glass atrium, vertical monolith sign
        addBox(group, w, 2.8, d, 0, 1.4, 0, darkSlateMat, disposables);
        addBox(group, w, h - 2.8, d, 0, 2.8 + (h - 2.8) / 2, 0, wallMat, disposables);
        // Side window bays
        addBox(group, 3.6, h - 4.2, d + 0.14, -w / 2 + 2.8, 3.4 + (h - 4.2) / 2, 0, windowMat, disposables);
        addBox(group, 3.6, h - 4.2, d + 0.14, w / 2 - 2.8, 3.4 + (h - 4.2) / 2, 0, windowMat, disposables);
        // Central angled blue-glass recessed bay
        addBox(group, 4.4, h - 1.6, d + 0.35, 0, h / 2 + 0.8, 0.3, glassMat, disposables);
        addBox(group, 0.45, h - 1.6, d + 0.45, -1.3, h / 2 + 0.8, 0.35, wallMat, disposables);
        addBox(group, 0.45, h - 1.6, d + 0.45, 1.3, h / 2 + 0.8, 0.35, wallMat, disposables);
        // White parapet fins at rooftop
        for (const fx of [-2.4, 0, 2.4]) {
          addBox(group, 1.4, 1.8, 1.8, fx, h + 0.9, 1.2, whiteMat, disposables);
        }
        // Entrance canopy & vertical monolith sign
        addBox(group, 5.6, 0.4, 2.2, 0, 3.2, d / 2 + 1.0, darkSlateMat, disposables);
        addBox(group, 1.1, 4.8, 0.45, 3.6, 2.4, d / 2 + 1.6, wallMat, disposables);
        addSign(group, 'NOUS', 'Rathinam Technopark', 5.2, 1.1, w / 2 - 3.2, h - 0.8, d / 2 + 0.25, 0, '#1e73be', '#f3f1ec', disposables);
        break;
      }

      case 'augusta': {
        // Exact Pages 17 & 22: Tall sandstone-tiled tower on left + 4-story dark-grey & ribbon-glass office block on right
        addBox(group, w * 0.42, h, d, -w * 0.29, h / 2, 0, wallMat, disposables);
        // Dark narrow vertical shaft windows
        for (const wy of [4.2, 7.6, 11.0]) {
          addBox(group, 1.4, 1.4, 0.2, -w * 0.17, wy, d / 2 + 0.08, darkSlateMat, disposables);
        }
        // Lower right dark-grey ribbon-glass wing
        const rightH = h * 0.78;
        addBox(group, w * 0.58, rightH, d - 0.6, w * 0.21, rightH / 2, -0.3, trimMat, disposables);
        addBox(group, w * 0.56, 2.3, d - 0.2, w * 0.21, 4.4, -0.1, glassMat, disposables);
        addBox(group, w * 0.56, 2.3, d - 0.2, w * 0.21, 8.2, -0.1, glassMat, disposables);
        // White mid-band fascia
        addBox(group, w * 0.59, 1.3, d + 0.05, w * 0.21, 6.3, -0.1, whiteMat, disposables);
        addSign(group, 'AUGUSTA · PRANAS', 'SEZ Office Wing', 5.4, 0.9, w * 0.21, rightH - 0.32, d / 2 - 0.1, 0, '#52565c', '#c9bba0', disposables);
        break;
      }

      case 'bently': {
        // Exact Page 18: White 4-story window wing linked to taller metallic-grey blade wall with bold burnt-orange rooftop frame
        const leftW = w * 0.68;
        const rightW = w * 0.32;
        addBox(group, leftW, h * 0.82, d, -rightW / 2, h * 0.41, 0, wallMat, disposables);
        addBox(group, leftW - 1.2, h * 0.68, d + 0.15, -rightW / 2, h * 0.42, 0, windowMat, disposables);
        // Tall metallic-grey blade tower on right
        addBox(group, rightW, h, d + 0.6, leftW / 2, h / 2, 0, trimMat, disposables);
        // Iconic burnt-orange rooftop overhead frame linking white wing to grey tower
        addBox(group, leftW + 0.6, 0.65, 0.85, -rightW / 2, h * 0.93, d / 2 - 0.6, accentMat, disposables);
        for (const ox of [-w / 2 + 1.0, -w / 2 + 4.0, -w / 2 + 7.0]) {
          addBox(group, 0.55, 1.8, 0.55, ox, h * 0.85, d / 2 - 0.6, accentMat, disposables);
        }
        addSign(group, 'BENTLY · KGiSL', 'Tech Block', 4.0, 1.2, leftW / 2, h * 0.78, d / 2 + 0.36, 0, '#7a8088', '#c96f44', disposables);
        break;
      }

      case 'cube-it': {
        // Exact Page 19: Symmetrical precast light-grey 4-story block with 3 wide vertical blue-glass curtain bays
        addBox(group, w, h, d, 0, h / 2, 0, wallMat, disposables);
        for (const gx of [-3.9, 0, 3.9]) {
          addBox(group, 2.8, h - 2.6, d + 0.18, gx, h / 2 + 0.2, 0, glassMat, disposables);
        }
        // Horizontal architectural fins along edges
        for (const fy of [3.4, 6.2, 9.0]) {
          addBox(group, w + 0.8, 0.3, d - 1.2, 0, fy, 0, trimMat, disposables);
        }
        addBox(group, w + 0.4, 0.7, d + 0.4, 0, h + 0.2, 0, wallMat, disposables);
        break;
      }

      case 'india-land': {
        // Exact Page 15: Landmark dark emerald-blue reflective glass twin wings + central pale stone core + sweeping blue curved SEZ gate canopy!
        addBox(group, w, h, d, 0, h / 2, 0, glassMat, disposables);
        // Tall central vertical light-grey textured stone core
        addBox(group, w * 0.28, h + 0.5, d + 0.45, 0, (h + 0.5) / 2, 0.15, wallMat, disposables);
        // Subtle floor spandrels & vertical mullions across emerald glass wings
        for (let fy = 3.2; fy < h - 0.5; fy += 2.9) {
          addBox(group, w + 0.22, 0.32, d + 0.22, 0, fy, 0, trimMat, disposables);
        }
        for (const mx of [-w * 0.4, -w * 0.26, w * 0.26, w * 0.4]) {
          addBox(group, 0.18, h, d + 0.2, mx, h / 2, 0, metalMat, disposables, false);
        }
        addSign(group, 'INDIA LAND SEZ', 'Rathinam Techzone', 7.2, 1.4, 0, h + 1.2, d / 2 - 1.2, 0, '#1d363a', '#e07a2c', disposables);
        // Iconic elevated horizontal curved blue SEZ entrance canopy hovering above guardhouse (Page 15 foreground!)
        const canopyGeo = new THREE.CylinderGeometry(5.8, 5.8, 4.6, 22, 1, true, -0.6, 1.2);
        canopyGeo.rotateZ(Math.PI / 2); // Barrel axis along X
        canopyGeo.rotateX(-Math.PI / 2); // Swing curved arch from +Z straight up to +Y!
        const canopyMat = accentMat.clone();
        canopyMat.side = THREE.DoubleSide;
        disposables.push(canopyGeo, canopyMat);
        const canopy = new THREE.Mesh(canopyGeo, canopyMat);
        canopy.position.set(w * 0.12, -1.65, d / 2 + 4.2);
        canopy.scale.set(1.4, 0.9, 1.15);
        canopy.castShadow = true;
        group.add(canopy);
        // Guardhouse kiosk & slender white steel struts terminating cleanly under the curved blue canopy
        addBox(group, 2.8, 2.5, 2.4, w * 0.12, 1.25, d / 2 + 4.2, whiteMat, disposables);
        addBox(group, 2.9, 0.9, 1.8, w * 0.12, 1.6, d / 2 + 4.2, darkSlateMat, disposables, false);
        for (const px of [w * 0.12 - 2.4, w * 0.12 + 2.4]) {
          addBox(group, 0.2, 2.8, 0.2, px, 1.4, d / 2 + 4.2, metalMat, disposables);
        }
        break;
      }

      case 'aic-raise': {
        // Exact Page 20: Modern white & dark-slate curved glass atrium, charcoal stone relief wall, white colonnade terrace w/ terracotta deck, colorful balcony accents
        addBox(group, w, h, d, 0, h / 2, 0, wallMat, disposables);
        addBox(group, w * 0.72, h - 2.6, d + 0.15, w * 0.12, h / 2 + 0.4, 0, windowMat, disposables);
        // Left corner dark curved glass atrium
        addBox(group, w * 0.42, h - 0.6, d * 0.72, -w * 0.28, (h - 0.6) / 2, d * 0.18, glassMat, disposables);
        // Sculpted charcoal stone relief wall feature
        addBox(group, 2.8, h - 1.8, 1.4, -w * 0.16, h / 2 - 0.2, d / 2 + 0.65, darkSlateMat, disposables);
        // White colonnade front terrace porch with warm terracotta deck
        addBox(group, w * 0.78, 0.55, 4.2, -0.8, 4.2, d / 2 + 1.8, terracottaMat, disposables);
        for (const cx of [-6.0, -3.0, 0, 3.0, 5.2]) {
          addBox(group, 0.48, 4.2, 0.48, cx, 2.1, d / 2 + 3.4, whiteMat, disposables);
        }
        // Colorful orange/magenta/blue upper balcony soffits
        const accentCols = [pillarOrangeMat, pillarBlueMat, pillarGreenMat];
        accentCols.forEach((cm, idx) => {
          addBox(group, 2.2, 1.1, 0.5, -2.5 + idx * 3.4, h - 1.4, d / 2 + 0.25, cm, disposables);
        });
        addSign(group, 'AIC RAISE', 'Innovation & Incubation', 6.4, 1.2, 1.0, 5.8, d / 2 + 0.38, 0, '#3c424b', '#d97834', disposables);
        break;
      }

      case 'library': {
        // Crisp circular-rotunda central library pavilion
        const r = Math.min(w, d) / 2;
        const mainGeo = new THREE.CylinderGeometry(r - 0.2, r - 0.2, h - 2.2, 28);
        const glassBandGeo = new THREE.CylinderGeometry(r + 0.08, r + 0.08, 2.8, 28);
        const domeGeo = new THREE.SphereGeometry(r * 0.58, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        disposables.push(mainGeo, glassBandGeo, domeGeo);
        const main = new THREE.Mesh(mainGeo, wallMat);
        main.position.y = (h - 2.2) / 2;
        main.castShadow = true;
        group.add(main);
        const band = new THREE.Mesh(glassBandGeo, glassMat);
        band.position.y = 3.8;
        group.add(band);
        const dome = new THREE.Mesh(domeGeo, glassMat);
        dome.position.y = h - 2.1;
        group.add(dome);
        addBox(group, 5.0, 3.2, 2.6, 0, 1.6, r + 0.8, trimMat, disposables);
        addSign(group, 'Central Library', 'RFID Digital Hub', 5.2, 1.1, 0, 2.8, r + 2.15, 0, '#3c434d', '#3c7d2c', disposables);
        break;
      }

      case 'idea-lab': {
        // Industrial prototyping annex hall behind AIC RAISE (Page 20 background)
        addBox(group, w, h - 1.2, d, 0, (h - 1.2) / 2, 0, wallMat, disposables);
        addBox(group, w + 0.5, 0.85, d + 0.5, 0, h - 0.8, 0, trimMat, disposables);
        for (const sx of [-4.2, 0, 4.2]) {
          addBox(group, 2.8, 0.36, d - 1.4, sx, h - 0.25, 0, brickMat, disposables);
        }
        addBox(group, 4.2, 3.6, 0.2, 0, 1.8, d / 2 + 0.08, darkSlateMat, disposables);
        addSign(group, 'AICTE IDEA LAB', 'Workshops & Prototyping', 6.4, 1.2, 0, h - 2.2, d / 2 + 0.14, 0, '#39414a', '#b85a10', disposables);
        break;
      }

      case 'auditorium': {
        // Large flat-roofed wide-span convention hall matching Page 1 center landmark
        addBox(group, w, h - 1.0, d, 0, (h - 1.0) / 2, 0, wallMat, disposables);
        addBox(group, w + 0.8, 1.2, d + 0.8, 0, h - 0.5, 0, trimMat, disposables);
        // Subtle raised acoustic roof deck
        addBox(group, w - 5, 1.1, d - 4, 0, h + 0.5, 0, wallMat, disposables);
        // Glass foyer entrance facing south-east
        addBox(group, w * 0.56, 4.6, 0.4, 0, 2.3, d / 2 + 0.16, glassMat, disposables);
        addBox(group, w * 0.6, 0.5, 2.6, 0, 4.7, d / 2 + 1.2, accentMat, disposables);
        addSign(group, 'Main Auditorium', 'Convention & Events Hall', 8.8, 1.5, 0, h - 1.6, d / 2 + 0.45, 0, '#4a525e', '#6d2077', disposables);
        break;
      }

      case 'canteen': {
        addBox(group, w, h - 0.8, d, 0, (h - 0.8) / 2, 0, wallMat, disposables);
        addBox(group, w + 1.0, 0.55, d + 1.0, 0, h - 0.4, 0, trimMat, disposables);
        addBox(group, w - 2.0, 2.8, d + 0.12, 0, 1.8, 0, glassMat, disposables);
        addSign(group, 'Food Court', 'Cafeteria & Snacks', 5.2, 1.0, 0, h - 0.3, d / 2 + 0.55, 0, '#3c434d', '#1c6fa8', disposables);
        break;
      }

      case 'sports': {
        const turfGeo = new THREE.PlaneGeometry(w - 1, d - 1);
        turfGeo.rotateX(-Math.PI / 2);
        const turfMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: textures.turfMap,
          roughness: 0.9,
        });
        disposables.push(turfGeo, turfMat);
        const turf = new THREE.Mesh(turfGeo, turfMat);
        turf.position.y = 0.08;
        turf.receiveShadow = true;
        group.add(turf);
        for (const gx of [-w / 2 + 2, w / 2 - 2]) {
          addBox(group, 0.2, 2.0, 3.8, gx, 1.0, 0, whiteMat, disposables);
        }
        for (const [fx, fz] of [[-w / 2 + 1, -d / 2 + 1], [w / 2 - 1, -d / 2 + 1], [-w / 2 + 1, d / 2 - 1], [w / 2 - 1, d / 2 - 1]]) {
          addBox(group, 0.32, 8.5, 0.32, fx, 4.25, fz, metalMat, disposables);
        }
        break;
      }

      case 'hostel-boys':
      case 'hostel-girls': {
        // Exact Pages 2, 3, 4, 5: Twin L-shaped beige/tan & charcoal-trimmed 4-story blocks with solar roof array on Block A
        // Horizontal main wing
        addBox(group, w, h, d * 0.48, 0, h / 2, -d * 0.26, wallMat, disposables);
        addBox(group, w - 1.2, h - 2.0, d * 0.48 + 0.14, 0, h / 2 + 0.2, -d * 0.26, windowMat, disposables);
        addBox(group, w + 0.4, 0.75, d * 0.5, 0, h + 0.2, -d * 0.26, trimMat, disposables);
        // Perpendicular L-return wing
        const sideX = b.style === 'hostel-boys' ? -w * 0.31 : w * 0.31;
        addBox(group, w * 0.38, h, d * 0.52, sideX, h / 2, d * 0.24, wallMat, disposables);
        addBox(group, w * 0.38 - 1.2, h - 2.0, d * 0.52 + 0.14, sideX, h / 2 + 0.2, d * 0.24, windowMat, disposables);
        addBox(group, w * 0.4, 0.75, d * 0.54, sideX, h + 0.2, d * 0.24, trimMat, disposables);
        // Charcoal corner stair bands (Pages 2 & 3!)
        addBox(group, 2.2, h + 0.4, d * 0.52, b.style === 'hostel-boys' ? w / 2 - 1.0 : -w / 2 + 1.0, h / 2, -d * 0.26, trimMat, disposables);
        // Full rooftop solar PV array on Block A (exact Page 3!)
        if (b.style === 'hostel-boys') {
          for (const sx of [-6.5, -2.0, 2.5, 7.0]) {
            const sol = addBox(group, 3.8, 0.18, 5.2, sx, h + 0.72, -d * 0.26, solarMat, disposables);
            sol.rotation.x = 0.12;
          }
        }
        // Ochre badminton courtyard pad with painted court lines in front of Hostel A (exact Pages 3, 4, 5!)
        if (b.style === 'hostel-boys') {
          addBox(group, 10.5, 0.1, 7.2, 4.5, 0.05, d * 0.25, ochreCourtMat, disposables, false);
          addBox(group, 9.0, 0.12, 0.1, 4.5, 0.06, d * 0.25 - 2.6, whiteMat, disposables, false);
          addBox(group, 9.0, 0.12, 0.1, 4.5, 0.06, d * 0.25 + 2.6, whiteMat, disposables, false);
          addBox(group, 0.1, 0.12, 5.3, 0.0, 0.06, d * 0.25, whiteMat, disposables, false);
          addBox(group, 0.1, 0.12, 5.3, 9.0, 0.06, d * 0.25, whiteMat, disposables, false);
          addBox(group, 0.08, 0.12, 5.3, 4.5, 0.06, d * 0.25, whiteMat, disposables, false);
        }
        addSign(
          group,
          b.style === 'hostel-boys' ? 'TOWER A' : 'TOWER B',
          'Student Residence',
          7.2,
          1.25,
          b.style === 'hostel-boys' ? w * 0.18 : -w * 0.18,
          h + 0.25,
          0.14,
          0,
          '#3d3f44',
          b.colors.accent,
          disposables,
        );
        break;
      }

      default: {
        addBox(group, w, h, d, 0, h / 2, 0, wallMat, disposables);
        addBox(group, w - 1.2, h - 2.2, d + 0.14, 0, h / 2, 0, windowMat, disposables);
        break;
      }
    }

    // Selection / zone / hover perimeter ring
    const ringGeo = new THREE.RingGeometry(
      Math.hypot(w, d) * 0.48,
      Math.hypot(w, d) * 0.48 + 1.0,
      48,
    );
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6d2077,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(ringGeo, ringMat);
    const highlightRing = new THREE.Mesh(ringGeo, ringMat);
    highlightRing.position.y = 0.18;
    group.add(highlightRing);

    // Invisible simplified raycast bounding box
    const proxyGeo = new THREE.BoxGeometry(w + 1.0, Math.max(4, h + 1.5), d + 1.0);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(proxyGeo, proxyMat);
    const proxyMesh = new THREE.Mesh(proxyGeo, proxyMat);
    proxyMesh.position.y = Math.max(2, (h + 1.5) / 2);
    proxyMesh.userData.buildingId = b.id;
    group.add(proxyMesh);
    proxyMeshes.push(proxyMesh);

    root.add(group);
    entries.set(b.id, {
      id: b.id,
      zone: b.zone,
      group,
      proxyMesh,
      highlightRing,
      windowMaterials,
      accentMaterials,
      baseTransform: { width: w, depth: d, height: h },
    });
  }

  // Event floating beacons
  const eventMarkersGroup = new THREE.Group();
  const markerGeo = new THREE.OctahedronGeometry(1.4, 0);
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xf2b319,
    emissive: 0xc98908,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.3,
  });
  const stemGeo = new THREE.CylinderGeometry(0.1, 0.1, 6.5, 6);
  const stemMat = new THREE.MeshBasicMaterial({
    color: 0xf2b319,
    transparent: true,
    opacity: 0.55,
  });
  disposables.push(markerGeo, markerMat, stemGeo, stemMat);

  for (const ev of events) {
    const b = buildings.find((item) => item.id === ev.buildingId);
    if (!b) continue;
    const evG = new THREE.Group();
    evG.position.set(b.transform.x, b.transform.height + 2.5, b.transform.z);
    const gem = new THREE.Mesh(markerGeo, markerMat);
    gem.position.y = 6.5;
    evG.add(gem);
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 3.25;
    evG.add(stem);
    eventMarkersGroup.add(evG);
  }
  eventMarkersGroup.visible = false;
  root.add(eventMarkersGroup);

  let selectedId: string | null = null;
  let hoveredId: string | null = null;
  let highlightedZone: CampusZone | null = null;
  let nightLevel = 0;

  const updateHighlights = () => {
    for (const [id, entry] of entries) {
      const mat = entry.highlightRing.material as THREE.MeshBasicMaterial;
      if (id === selectedId) {
        mat.color.setHex(nightLevel > 0.5 ? 0xd9a7e0 : 0x6d2077);
        mat.opacity = 0.92;
      } else if (id === hoveredId) {
        mat.color.setHex(0xfbf9f4);
        mat.opacity = 0.65;
      } else if (highlightedZone && entry.zone === highlightedZone) {
        mat.color.setHex(ZONE_META[entry.zone].ringHex);
        mat.opacity = 0.78;
      } else {
        mat.opacity = 0;
      }
    }
  };

  return {
    root,
    entries,
    proxyMeshes,
    eventMarkersGroup,
    setSelected: (id) => {
      selectedId = id;
      updateHighlights();
    },
    setHovered: (id) => {
      hoveredId = id;
      updateHighlights();
    },
    setHighlightedZone: (zone) => {
      highlightedZone = zone;
      updateHighlights();
    },
    setNightLevel: (level) => {
      nightLevel = THREE.MathUtils.clamp(level, 0, 1);
      for (const entry of entries.values()) {
        for (const wm of entry.windowMaterials) {
          wm.emissiveIntensity = THREE.MathUtils.lerp(0.04, 1.85, nightLevel);
        }
        for (const am of entry.accentMaterials) {
          am.emissive.set(nightLevel > 0.25 ? '#6d2077' : '#000000');
          am.emissiveIntensity = nightLevel * 0.22;
        }
      }
      updateHighlights();
    },
    setEventsVisible: (visible) => {
      eventMarkersGroup.visible = visible;
    },
    applyBuildingTransform: (building) => {
      const entry = entries.get(building.id);
      if (!entry) return;
      entry.group.position.set(building.transform.x, 0, building.transform.z);
      entry.group.rotation.y = building.transform.rotationY ?? 0;
      const sx = building.transform.width / entry.baseTransform.width;
      const sy = building.transform.height / entry.baseTransform.height;
      const sz = building.transform.depth / entry.baseTransform.depth;
      entry.group.scale.set(sx, sy, sz);
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
