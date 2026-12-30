import * as THREE from 'three';
import {
  CAMPUS_GREEN_POLYGON,
  CAMPUS_ROADS,
  NAV_EDGES,
  NAV_NODES,
} from '../data/navigation';
import type { CampusBuilding } from '../types/campus';
import type { CampusTextureSet } from './textures';

export interface HighwayCar {
  group: THREE.Group;
  t: number;
  direction: 1 | -1;
  laneOffset: number;
  speed: number;
}

export interface PedestrianAgent {
  group: THREE.Group;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  phase: number;
  speed: number;
}

export interface EnvironmentRig {
  group: THREE.Group;
  streetLampEmissives: THREE.MeshStandardMaterial[];
  shuttleGroup: THREE.Group;
  trainGroup: THREE.Group;
  highwayCars: HighwayCar[];
  pedestrians: PedestrianAgent[];
  rainLines: THREE.LineSegments;
  mountainMat: THREE.MeshStandardMaterial;
  disposables: { dispose: () => void }[];
}

function addRoadPlane(
  parent: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  width: number,
  y: number,
  mat: THREE.Material,
  stripeMat: THREE.Material,
  isHighway: boolean,
  disposables: { dispose: () => void }[],
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.hypot(dx, dz) + width * 0.45;
  const angle = Math.atan2(dx, dz);

  const geo = new THREE.PlaneGeometry(width, length);
  geo.rotateX(-Math.PI / 2);
  disposables.push(geo);

  const road = new THREE.Mesh(geo, mat);
  road.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  road.rotation.y = angle;
  road.receiveShadow = true;
  parent.add(road);

  const dashCount = Math.max(2, Math.floor(length / (isHighway ? 8 : 7)));
  const dashGeo = new THREE.PlaneGeometry(isHighway ? 0.3 : 0.16, isHighway ? 3.5 : 2.3);
  dashGeo.rotateX(-Math.PI / 2);
  disposables.push(dashGeo);

  const dirX = dx / (Math.hypot(dx, dz) || 1);
  const dirZ = dz / (Math.hypot(dx, dz) || 1);
  for (let i = 0; i < dashCount; i++) {
    const t = (i + 0.5) / dashCount - 0.5;
    const dist = t * (length - 4);
    const dash = new THREE.Mesh(dashGeo, stripeMat);
    dash.position.set(
      (x1 + x2) / 2 + dirX * dist,
      y + 0.015,
      (z1 + z2) / 2 + dirZ * dist,
    );
    dash.rotation.y = angle;
    parent.add(dash);
  }
}

export function buildCampusEnvironment(
  textures: CampusTextureSet,
  buildings: CampusBuilding[],
): EnvironmentRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const streetLampEmissives: THREE.MeshStandardMaterial[] = [];

  // 1. Warm outer Coimbatore ground plane (subtle sandy-olive tone echoing Page 1 scale model)
  const outerGeo = new THREE.PlaneGeometry(620, 620);
  outerGeo.rotateX(-Math.PI / 2);
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xbcb08a,
    roughness: 0.98,
    metalness: 0.0,
  });
  disposables.push(outerGeo, outerMat);
  const outerGround = new THREE.Mesh(outerGeo, outerMat);
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // 2. Exact Rathinam Techzone green campus footprint polygon (matching Page 1 & Page 6!)
  const shape = new THREE.Shape();
  CAMPUS_GREEN_POLYGON.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const campusPolyGeo = new THREE.ShapeGeometry(shape);
  campusPolyGeo.rotateX(-Math.PI / 2);
  // Tile grass UV neatly
  const uv = campusPolyGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 0.02, uv.getY(i) * 0.02);
  }
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xd0e3b8,
    map: textures.grassMap,
    roughness: 0.96,
    metalness: 0.0,
  });
  disposables.push(campusPolyGeo, grassMat);
  const campusLawn = new THREE.Mesh(campusPolyGeo, grassMat);
  campusLawn.position.y = 0.01;
  campusLawn.receiveShadow = true;
  group.add(campusLawn);

  // Large central IT Park & Hostel paved plaza pads (matching Page 1 mid-right grey courtyard)
  const paverMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.paverMap,
    roughness: 0.86,
    metalness: 0.04,
  });
  disposables.push(paverMat);
  const northPlazaGeo = new THREE.BoxGeometry(74, 0.05, 34);
  disposables.push(northPlazaGeo);
  const northPlaza = new THREE.Mesh(northPlazaGeo, paverMat);
  northPlaza.position.set(52, 0.02, -32);
  northPlaza.receiveShadow = true;
  group.add(northPlaza);

  const itPlazaGeo = new THREE.BoxGeometry(40, 0.05, 20);
  disposables.push(itPlazaGeo);
  const itPlaza = new THREE.Mesh(itPlazaGeo, paverMat);
  itPlaza.position.set(-10, 0.02, -14);
  itPlaza.rotation.y = -0.42;
  itPlaza.receiveShadow = true;
  group.add(itPlaza);

  const eastItPlazaGeo = new THREE.BoxGeometry(42, 0.05, 24);
  disposables.push(eastItPlazaGeo);
  const eastItPlaza = new THREE.Mesh(eastItPlazaGeo, paverMat);
  eastItPlaza.position.set(74, 0.02, 22);
  eastItPlaza.rotation.y = 0.24;
  eastItPlaza.receiveShadow = true;
  group.add(eastItPlaza);

  const audiPlazaGeo = new THREE.BoxGeometry(27, 0.05, 19);
  disposables.push(audiPlazaGeo);
  const audiPlaza = new THREE.Mesh(audiPlazaGeo, paverMat);
  audiPlaza.position.set(-9, 0.02, -50);
  audiPlaza.receiveShadow = true;
  group.add(audiPlaza);

  const grandHallPlazaGeo = new THREE.BoxGeometry(28, 0.05, 22);
  disposables.push(grandHallPlazaGeo);
  const grandHallPlaza = new THREE.Mesh(grandHallPlazaGeo, paverMat);
  grandHallPlaza.position.set(-21, 0.02, 59);
  grandHallPlaza.rotation.y = 2.72;
  grandHallPlaza.receiveShadow = true;
  group.add(grandHallPlaza);

  // Paved concrete arrival apron bridging NH-209 edge seamlessly underneath Rathinam Main Gate
  const apronGeo = new THREE.BoxGeometry(19, 0.05, 13.5);
  disposables.push(apronGeo);
  const gateApron = new THREE.Mesh(apronGeo, paverMat);
  gateApron.position.set(91.6, 0.042, 58.6);
  gateApron.rotation.y = 0.524;
  gateApron.receiveShadow = true;
  group.add(gateApron);

  // 3. Road Network + Pollachi Main Road (NH-209)
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.asphaltMap,
    roughness: 0.9,
    metalness: 0.04,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(asphaltMat, stripeMat);

  for (const r of CAMPUS_ROADS) {
    addRoadPlane(
      group,
      r.x1,
      r.z1,
      r.x2,
      r.z2,
      r.width,
      r.isHighway ? 0.04 : 0.055,
      asphaltMat,
      stripeMat,
      Boolean(r.isHighway),
      disposables,
    );
  }

  // Pedestrian walkways from nav graph
  const nodeMap = new Map(NAV_NODES.map((n) => [n.id, n]));
  const walkMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8cc,
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  disposables.push(walkMat);
  for (const edge of NAV_EDGES) {
    if (edge.type !== 'walkway') continue;
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) + 0.8;
    const wg = new THREE.PlaneGeometry(2.2, len);
    wg.rotateX(-Math.PI / 2);
    disposables.push(wg);
    const mesh = new THREE.Mesh(wg, walkMat);
    mesh.position.set((a.x + b.x) / 2, 0.072, (a.z + b.z) / 2);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // 4. Northern Double-Track Railway Line & Iconic Passenger Train (Exact Page 1 Top & Page 3 Bottom-Right!)
  const ballastGeo = new THREE.BoxGeometry(400, 0.22, 6.2);
  const railGeo = new THREE.BoxGeometry(400, 0.14, 0.16);
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.95 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x8b929a, roughness: 0.45, metalness: 0.8 });
  disposables.push(ballastGeo, railGeo, ballastMat, railMat);
  const ballast = new THREE.Mesh(ballastGeo, ballastMat);
  ballast.position.set(0, 0.1, -72);
  group.add(ballast);
  for (const rz of [-73.6, -72.4, -71.2, -70.0]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(0, 0.25, rz);
    group.add(rail);
  }

  // Boundary compound wall right beside the northern railway track (Page 3!)
  const wallGeo = new THREE.BoxGeometry(176, 2.0, 0.45);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.82 });
  disposables.push(wallGeo, wallMat);
  const northWall = new THREE.Mesh(wallGeo, wallMat);
  northWall.position.set(36, 1.0, -64.5);
  group.add(northWall);

  // Indian Railways-style blue/orange/silver passenger train (echoing Page 1 top!)
  const trainGroup = new THREE.Group();
  const coachGeo = new THREE.BoxGeometry(11.0, 2.7, 2.6);
  const coachStripeGeo = new THREE.BoxGeometry(11.08, 0.55, 2.66);
  const coachWinGeo = new THREE.BoxGeometry(9.8, 0.8, 2.68);
  const locoOrangeMat = new THREE.MeshStandardMaterial({ color: 0xc95a2b, roughness: 0.4 });
  const coachBlueMat = new THREE.MeshStandardMaterial({ color: 0x266c9e, roughness: 0.45 });
  const coachSilverMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.45 });
  const trainGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.2, metalness: 0.5 });
  disposables.push(coachGeo, coachStripeGeo, coachWinGeo, locoOrangeMat, coachBlueMat, coachSilverMat, trainGlassMat);

  for (let c = 0; c < 6; c++) {
    const cx = -c * 11.9;
    const bodyMat = c === 0 ? locoOrangeMat : c % 2 === 1 ? coachBlueMat : coachSilverMat;
    const car = new THREE.Mesh(coachGeo, bodyMat);
    car.position.set(cx, 1.65, 0);
    trainGroup.add(car);
    const stripe = new THREE.Mesh(coachStripeGeo, c === 0 ? coachSilverMat : locoOrangeMat);
    stripe.position.set(cx, 1.0, 0);
    trainGroup.add(stripe);
    const win = new THREE.Mesh(coachWinGeo, trainGlassMat);
    win.position.set(cx, 1.95, 0);
    trainGroup.add(win);
  }
  trainGroup.position.set(-40, 0.25, -72.8);
  group.add(trainGroup);

  // 5. Traditional South Indian Campus Temple Gopuram beside Hostel A (seen in Page 3 bottom-left!)
  const temple = new THREE.Group();
  temple.position.set(16, 0.02, -59);
  const tBaseGeo = new THREE.BoxGeometry(4.4, 2.6, 4.4);
  const tTier1Geo = new THREE.BoxGeometry(3.2, 1.3, 3.2);
  const tTier2Geo = new THREE.BoxGeometry(2.0, 1.1, 2.0);
  const tTopGeo = new THREE.CylinderGeometry(0.18, 0.9, 1.4, 8);
  const tMat = new THREE.MeshStandardMaterial({ color: 0xf4eee1, roughness: 0.78 });
  const tGoldMat = new THREE.MeshStandardMaterial({ color: 0xf2b319, roughness: 0.35, metalness: 0.6 });
  disposables.push(tBaseGeo, tTier1Geo, tTier2Geo, tTopGeo, tMat, tGoldMat);
  const tb = new THREE.Mesh(tBaseGeo, tMat);
  tb.position.y = 1.3;
  temple.add(tb);
  const t1 = new THREE.Mesh(tTier1Geo, tMat);
  t1.position.y = 3.25;
  temple.add(t1);
  const t2 = new THREE.Mesh(tTier2Geo, tMat);
  t2.position.y = 4.45;
  temple.add(t2);
  const tTop = new THREE.Mesh(tTopGeo, tGoldMat);
  tTop.position.y = 5.65;
  temple.add(tTop);
  group.add(temple);

  // 6. Distant rolling Western Ghats low mountain silhouette ring
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x62786e,
    roughness: 0.98,
    metalness: 0.0,
  });
  const mtnGeo = new THREE.ConeGeometry(46, 30, 7);
  disposables.push(mountainMat, mtnGeo);
  const ridgeAngles = [-2.9, -2.4, -1.9, -1.45, -1.0, -0.55, -0.1, 0.35, 2.55];
  ridgeAngles.forEach((ang, idx) => {
    const dist = 230 + (idx % 3) * 28;
    const peak = new THREE.Mesh(mtnGeo, mountainMat);
    const sx = 2.0 + (idx % 4) * 0.55;
    const sy = 0.38 + ((idx * 7) % 5) * 0.1;
    peak.scale.set(sx, sy, 1.4);
    peak.position.set(Math.cos(ang) * dist, sy * 12, Math.sin(ang) * dist);
    peak.rotation.y = ang * 1.3;
    group.add(peak);
  });

  // 7. Instanced Coimbatore Rain Trees & Coconut Palms clearing all roads, rails, & buildings
  const treePositions: { x: number; z: number; isPalm: boolean; scale: number }[] = [];
  const isClear = (x: number, z: number) => {
    if (z < -62 && z > -80) return false; // Railway corridor
    // Keep arrival apron in front of Rathinam Main Gate completely clear of trees
    if (x > 76 && x < 108 && z > 48 && z < 74) return false;
    // Keep Grand Hall forecourt & plaza clear of trees
    if (x > -36 && x < -4 && z > 44 && z < 72) return false;
    for (const r of CAMPUS_ROADS) {
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const lenSq = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - r.x1) * dx + (z - r.z1) * dz) / lenSq));
      const px = r.x1 + t * dx;
      const pz = r.z1 + t * dz;
      if (Math.hypot(x - px, z - pz) < r.width * 0.5 + 3.2) return false;
    }
    for (const b of buildings) {
      const theta = b.transform.rotationY ?? 0;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const dx = x - b.transform.x;
      const dz = z - b.transform.z;
      const lx = dx * cosT - dz * sinT;
      const lz = dx * sinT + dz * cosT;
      const extraFront =
        b.style === 'eng-block-a' ? 12.0 : b.style === 'india-land' ? 10.5 : 4.0;
      if (
        Math.abs(lx) < b.transform.width / 2 + 4.0 &&
        lz > -b.transform.depth / 2 - 4.0 &&
        lz < b.transform.depth / 2 + extraFront
      ) {
        return false;
      }
    }
    return true;
  };

  let s = 2026;
  const rng = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Perimeter tree grove & campus pockets
  for (let i = 0; i < 340; i++) {
    const x = (rng() - 0.5) * 260;
    const z = (rng() - 0.5) * 165 + 4;
    if (isClear(x, z)) {
      treePositions.push({
        x,
        z,
        isPalm: rng() > 0.65,
        scale: 0.8 + rng() * 0.35,
      });
    }
  }

  const rainTrees = treePositions.filter((t) => !t.isPalm);
  const palms = treePositions.filter((t) => t.isPalm);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523b26, roughness: 0.96 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0.0 });
  const rainTrunkGeo = new THREE.CylinderGeometry(0.28, 0.45, 3.2, 7);
  rainTrunkGeo.translate(0, 1.6, 0);
  const rainCrownGeo = new THREE.IcosahedronGeometry(2.65, 1);
  rainCrownGeo.scale(1.25, 0.68, 1.2);
  rainCrownGeo.translate(0, 4.1, 0);
  const rainLobeGeo = new THREE.IcosahedronGeometry(1.75, 1);
  rainLobeGeo.scale(1.1, 0.72, 1.1);
  rainLobeGeo.translate(1.45, 3.7, 0.8);
  disposables.push(trunkMat, canopyMat, rainTrunkGeo, rainCrownGeo, rainLobeGeo);

  const rainTrunks = new THREE.InstancedMesh(rainTrunkGeo, trunkMat, rainTrees.length);
  const rainCrowns = new THREE.InstancedMesh(rainCrownGeo, canopyMat, rainTrees.length);
  const rainLobes = new THREE.InstancedMesh(rainLobeGeo, canopyMat, rainTrees.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  rainTrees.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(t.scale, t.scale * (0.9 + rng() * 0.2), t.scale);
    dummy.updateMatrix();
    rainTrunks.setMatrixAt(i, dummy.matrix);
    rainCrowns.setMatrixAt(i, dummy.matrix);
    rainLobes.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.28 + (rng() - 0.5) * 0.05, 0.42 + rng() * 0.14, 0.19 + rng() * 0.08);
    rainCrowns.setColorAt(i, tint);
    tint.offsetHSL(0.01, -0.04, 0.04);
    rainLobes.setColorAt(i, tint);
  });
  rainTrunks.computeBoundingSphere();
  rainCrowns.computeBoundingSphere();
  rainLobes.computeBoundingSphere();
  group.add(rainTrunks, rainCrowns, rainLobes);

  // Realistic radiating coconut palm fronds (no upside-down cones!)
  const palmTrunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 7.6, 6);
  palmTrunkGeo.translate(0, 3.8, 0);
  const frondGeo = new THREE.BoxGeometry(0.62, 0.12, 3.2);
  frondGeo.translate(0, 0, 1.5);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 });
  disposables.push(palmTrunkGeo, frondGeo, frondMat);

  const frondsPerPalm = 6;
  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, palms.length);
  const palmFronds = new THREE.InstancedMesh(frondGeo, frondMat, palms.length * frondsPerPalm);
  let fIdx = 0;
  palms.forEach((t, i) => {
    const tiltX = (rng() - 0.5) * 0.06;
    const tiltZ = (rng() - 0.5) * 0.06;
    const baseRotY = rng() * Math.PI * 2;
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(tiltX, baseRotY, tiltZ);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.28 + (rng() - 0.5) * 0.04, 0.48, 0.22 + rng() * 0.08);
    for (let f = 0; f < frondsPerPalm; f++) {
      const ang = baseRotY + (f / frondsPerPalm) * Math.PI * 2;
      const pitch = 0.28 + (f % 2) * 0.16;
      dummy.position.set(t.x, 7.45 * t.scale, t.z);
      dummy.rotation.set(pitch, ang, 0, 'YXZ');
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      palmFronds.setMatrixAt(fIdx, dummy.matrix);
      palmFronds.setColorAt(fIdx, tint);
      fIdx++;
    }
  });
  palmTrunks.computeBoundingSphere();
  palmFronds.computeBoundingSphere();
  group.add(palmTrunks, palmFronds);

  // 8. Streetlights along main avenues (with emissive night bulbs)
  const lampPositions: [number, number][] = [
    [80, 52], [62, 48], [45, 45], [22, 46], [-2, 48], [-26, 40],
    [48, 20], [56, 4], [82, -12], [82, -28], [28, 0], [8, -10], [-10, -20], [-28, -32],
    [60, -32], [36, -32], [14, -32],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.2, 6);
  poleGeo.translate(0, 2.6, 0);
  const lampGeo = new THREE.BoxGeometry(0.7, 0.22, 0.36);
  lampGeo.translate(0.28, 5.2, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.8 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.12,
    roughness: 0.2,
  });
  streetLampEmissives.push(lampBulbMat);
  disposables.push(poleGeo, lampGeo, poleMat, lampBulbMat);

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const lamps = new THREE.InstancedMesh(lampGeo, lampBulbMat, lampPositions.length);
  lampPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    lamps.setMatrixAt(i, dummy.matrix);
  });
  poles.computeBoundingSphere();
  lamps.computeBoundingSphere();
  group.add(poles, lamps);

  // 9. Animated Campus Shuttle Bus
  const shuttleGroup = new THREE.Group();
  const bodyGeo = new THREE.BoxGeometry(2.2, 1.9, 5.8);
  const stripeGeo = new THREE.BoxGeometry(2.26, 0.42, 5.84);
  const glassGeo = new THREE.BoxGeometry(2.28, 0.7, 4.9);
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const sBodyMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.38, metalness: 0.12 });
  const sStripeMat = new THREE.MeshStandardMaterial({ color: 0x6d2077, roughness: 0.35, metalness: 0.2 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x19131e, roughness: 0.9 });
  disposables.push(bodyGeo, stripeGeo, glassGeo, wheelGeo, sBodyMat, sStripeMat, wheelMat);

  const sBody = new THREE.Mesh(bodyGeo, sBodyMat);
  sBody.position.y = 1.4;
  shuttleGroup.add(sBody);
  const sStripe = new THREE.Mesh(stripeGeo, sStripeMat);
  sStripe.position.y = 1.05;
  shuttleGroup.add(sStripe);
  const sGlass = new THREE.Mesh(glassGeo, trainGlassMat);
  sGlass.position.y = 1.8;
  shuttleGroup.add(sGlass);
  for (const [wx, wz] of [[-1.02, -1.6], [1.02, -1.6], [-1.02, 1.6], [1.02, 1.6]]) {
    const wh = new THREE.Mesh(wheelGeo, wheelMat);
    wh.position.set(wx, 0.42, wz);
    shuttleGroup.add(wh);
  }
  shuttleGroup.position.set(52, 0.06, 12);
  group.add(shuttleGroup);

  // 10. Highway Cars traveling along Pollachi Main Road (NH-209)
  const highwayCars: HighwayCar[] = [];
  const carBodyGeo = new THREE.BoxGeometry(3.8, 0.9, 1.8);
  const carTopGeo = new THREE.BoxGeometry(2.0, 0.65, 1.55);
  disposables.push(carBodyGeo, carTopGeo);
  const carSpecs: { color: number; t: number; direction: 1 | -1; laneOffset: number; speed: number }[] = [
    { color: 0xf2b319, t: 0.15, direction: 1, laneOffset: 2.2, speed: 0.12 },
    { color: 0xd9483b, t: 0.65, direction: 1, laneOffset: 2.2, speed: 0.14 },
    { color: 0xfbf9f4, t: 0.4, direction: -1, laneOffset: -2.2, speed: 0.13 },
    { color: 0x3b6fa6, t: 0.85, direction: -1, laneOffset: -2.2, speed: 0.11 },
  ];
  for (const spec of carSpecs) {
    const cg = new THREE.Group();
    const cm = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.35, metalness: 0.35 });
    disposables.push(cm);
    const cb = new THREE.Mesh(carBodyGeo, cm);
    cb.position.y = 0.62;
    cg.add(cb);
    const ct = new THREE.Mesh(carTopGeo, trainGlassMat);
    ct.position.y = 1.32;
    cg.add(ct);
    group.add(cg);
    highwayCars.push({ group: cg, ...spec });
  }

  // 11. Subtle walking student figures around College & IT Avenue
  const pedestrians: PedestrianAgent[] = [];
  const pedBodyGeo = new THREE.CylinderGeometry(0.22, 0.28, 1.05, 6);
  const pedHeadGeo = new THREE.SphereGeometry(0.2, 6, 6);
  const pedHeadMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3e, roughness: 0.8 });
  disposables.push(pedBodyGeo, pedHeadGeo, pedHeadMat);

  const pedConfigs: { color: number; x1: number; z1: number; x2: number; z2: number; phase: number; speed: number }[] = [
    { color: 0x6d2077, x1: 52, z1: 24, x2: 40, z2: 36, phase: 0.1, speed: 0.11 },
    { color: 0x3c7d2c, x1: 30, z1: 0, x2: 8, z2: -10, phase: 0.45, speed: 0.09 },
    { color: 0xb85a10, x1: 42, z1: -36, x2: 64, z2: -36, phase: 0.72, speed: 0.1 },
    { color: 0x1c6fa8, x1: 18, z1: 32, x2: 14, z2: 12, phase: 0.28, speed: 0.12 },
  ];
  for (const cfg of pedConfigs) {
    const pg = new THREE.Group();
    const pm = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.7 });
    disposables.push(pm);
    const torso = new THREE.Mesh(pedBodyGeo, pm);
    torso.position.y = 0.72;
    pg.add(torso);
    const head = new THREE.Mesh(pedHeadGeo, pedHeadMat);
    head.position.y = 1.44;
    pg.add(head);
    pg.position.set(cfg.x1, 0.08, cfg.z1);
    group.add(pg);
    pedestrians.push({ group: pg, ...cfg });
  }

  // 12. Subtle weather rain streaks
  const rainCount = 360;
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (rng() - 0.5) * 240;
    const ry = rng() * 62 + 2;
    const rz = (rng() - 0.5) * 165;
    const idx = i * 6;
    rainPositions[idx] = rx;
    rainPositions[idx + 1] = ry;
    rainPositions[idx + 2] = rz;
    rainPositions[idx + 3] = rx - 0.35;
    rainPositions[idx + 4] = ry - 2.6;
    rainPositions[idx + 5] = rz;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.48,
  });
  disposables.push(rainGeo, rainMat);
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  group.add(rainLines);

  return {
    group,
    streetLampEmissives,
    shuttleGroup,
    trainGroup,
    highwayCars,
    pedestrians,
    rainLines,
    mountainMat,
    disposables,
  };
}
