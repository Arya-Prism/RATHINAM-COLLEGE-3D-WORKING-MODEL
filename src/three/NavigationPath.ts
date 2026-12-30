import * as THREE from 'three';
import type { ComputedRoute } from '../types/campus';

export class NavigationPathVisual {
  public readonly group = new THREE.Group();
  private disposables: { dispose: () => void }[] = [];

  public updateRoute(route: ComputedRoute | null) {
    this.clear();
    if (!route || route.points.length < 2) return;

    const curvePoints = route.points.map((p) => new THREE.Vector3(p.x, 0.55, p.z));
    const curve = new THREE.CatmullRomCurve3(curvePoints, false, 'catmullrom', 0.12);

    // Main glowing elevated Rathinam plum route ribbon
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(24, route.points.length * 14), 0.56, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x8f2c9c,
      emissive: 0x6d2077,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.15,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.group.add(tubeMesh);
    this.disposables.push(tubeGeo, tubeMat);

    // Ground soft glow strip beneath ribbon
    const shadowTubeGeo = new THREE.TubeGeometry(curve, Math.max(24, route.points.length * 10), 1.0, 6, false);
    shadowTubeGeo.scale(1, 0.12, 1);
    const shadowTubeMat = new THREE.MeshBasicMaterial({
      color: 0xd9a7e0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const glowStrip = new THREE.Mesh(shadowTubeGeo, shadowTubeMat);
    glowStrip.position.y = 0.12;
    this.group.add(glowStrip);
    this.disposables.push(shadowTubeGeo, shadowTubeMat);

    // Directional gold chevron cones spaced along the route
    const arrowCount = Math.max(3, Math.floor(route.totalDistanceMeters / 12));
    const arrowGeo = new THREE.ConeGeometry(0.82, 1.9, 4);
    arrowGeo.rotateX(Math.PI / 2);
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfbf9f4,
      emissive: 0xf2b319,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    this.disposables.push(arrowGeo, arrowMat);

    for (let i = 1; i < arrowCount; i++) {
      const t = i / arrowCount;
      const pos = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const arrow = new THREE.Mesh(arrowGeo, arrowMat);
      arrow.position.set(pos.x, 1.38, pos.z);
      arrow.lookAt(pos.x + tan.x, 1.38, pos.z + tan.z);
      this.group.add(arrow);
    }

    // Start Marker Pin (Green - Learn/Start)
    const startPt = route.points[0];
    const startGeo = new THREE.OctahedronGeometry(1.45, 0);
    const startMat = new THREE.MeshStandardMaterial({
      color: 0x3c7d2c,
      emissive: 0x2e6422,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const startPin = new THREE.Mesh(startGeo, startMat);
    startPin.position.set(startPt.x, 4.1, startPt.z);
    this.group.add(startPin);

    const poleGeo = new THREE.CylinderGeometry(0.18, 0.18, 3.5, 8);
    const startPole = new THREE.Mesh(poleGeo, startMat);
    startPole.position.set(startPt.x, 1.75, startPt.z);
    this.group.add(startPole);

    // Destination Marker Pin (Rathinam Gold)
    const endPt = route.points[route.points.length - 1];
    const endMat = new THREE.MeshStandardMaterial({
      color: 0xf2b319,
      emissive: 0xc98908,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    });
    const endPin = new THREE.Mesh(startGeo, endMat);
    endPin.position.set(endPt.x, 5.2, endPt.z);
    this.group.add(endPin);

    const endPoleGeo = new THREE.CylinderGeometry(0.22, 0.22, 4.5, 8);
    const endPole = new THREE.Mesh(endPoleGeo, endMat);
    endPole.position.set(endPt.x, 2.25, endPt.z);
    this.group.add(endPole);

    // Destination ground ring
    const ringGeo = new THREE.RingGeometry(2.4, 3.4, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf2b319,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const endRing = new THREE.Mesh(ringGeo, ringMat);
    endRing.position.set(endPt.x, 0.22, endPt.z);
    this.group.add(endRing);

    this.disposables.push(startGeo, startMat, poleGeo, endMat, endPoleGeo, ringGeo, ringMat);
  }

  public clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables = [];
  }

  public dispose() {
    this.clear();
  }
}
