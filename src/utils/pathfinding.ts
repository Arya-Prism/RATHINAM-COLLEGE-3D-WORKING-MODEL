import type { CampusBuilding, ComputedRoute, NavEdge, NavNode, RouteStep } from '../types/campus';

const AVERAGE_WALK_SPEED_MPS = 1.35;

function euclidean(a: { x: number; z: number }, b: { x: number; z: number }): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return Math.sqrt(dx * dx + dz * dz);
}

function compassDirection(dx: number, dz: number): string {
  // +Z is South, -Z is North, +X is East, -X is West
  const angle = Math.atan2(dx, -dz) * (180 / Math.PI); // 0 = North, 90 = East, 180 = South, -90 = West
  const norm = (angle + 360) % 360;
  if (norm < 22.5 || norm >= 337.5) return 'north';
  if (norm < 67.5) return 'north-east';
  if (norm < 112.5) return 'east';
  if (norm < 157.5) return 'south-east';
  if (norm < 202.5) return 'south';
  if (norm < 247.5) return 'south-west';
  if (norm < 292.5) return 'west';
  return 'north-west';
}

function turnInstruction(prevDx: number, prevDz: number, nextDx: number, nextDz: number): string {
  const prevLen = Math.hypot(prevDx, prevDz);
  const nextLen = Math.hypot(nextDx, nextDz);
  if (prevLen < 0.01 || nextLen < 0.01) return 'Continue straight';
  const dot = (prevDx * nextDx + prevDz * nextDz) / (prevLen * nextLen);
  if (dot > 0.86) return 'Continue straight';
  // Cross product in XZ plane (with +Z down / South): y = prevZ*nextX - prevX*nextZ
  const cross = prevDx * nextDz - prevDz * nextDx;
  if (dot < -0.5) return 'Turn around';
  return cross > 0 ? 'Turn right' : 'Turn left';
}

export function findRouteAStar(
  fromBuildingId: string,
  toBuildingId: string,
  buildings: CampusBuilding[],
  nodes: NavNode[],
  edges: NavEdge[],
): ComputedRoute | null {
  if (fromBuildingId === toBuildingId) return null;

  const buildingMap = new Map(buildings.map((b) => [b.id, b]));
  const startBuilding = buildingMap.get(fromBuildingId);
  const endBuilding = buildingMap.get(toBuildingId);
  if (!startBuilding || !endBuilding) return null;

  const startId = startBuilding.navNodeId;
  const goalId = endBuilding.navNodeId;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const startNode = nodeMap.get(startId);
  const goalNode = nodeMap.get(goalId);
  if (!startNode || !goalNode) return null;

  // Build undirected adjacency list
  const adj = new Map<string, { to: string; weight: number }[]>();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    const a = nodeMap.get(edge.from);
    const b = nodeMap.get(edge.to);
    if (!a || !b) continue;
    const dist = euclidean(a, b);
    // Slight preference for pedestrian walkways when distances tie
    const cost = edge.type === 'walkway' ? dist * 0.96 : dist;
    adj.get(edge.from)?.push({ to: edge.to, weight: cost });
    adj.get(edge.to)?.push({ to: edge.from, weight: cost });
  }

  const openSet = new Set<string>([startId]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([[startId, euclidean(startNode, goalNode)]]);

  while (openSet.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const candidate of openSet) {
      const f = fScore.get(candidate) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = candidate;
      }
    }

    if (current === goalId) {
      // Reconstruct path
      const pathIds: string[] = [current];
      while (cameFrom.has(current)) {
        current = cameFrom.get(current)!;
        pathIds.unshift(current);
      }

      const pathNodes = pathIds.map((id) => nodeMap.get(id)!);
      const points = pathNodes.map((n) => ({ x: n.x, z: n.z }));

      let totalDistance = 0;
      const landmarks: string[] = [];
      const steps: RouteStep[] = [];

      for (let i = 0; i < pathNodes.length; i++) {
        const node = pathNodes[i];
        if (i > 0 && i < pathNodes.length - 1 && node.landmarkBuildingId) {
          const lm = buildingMap.get(node.landmarkBuildingId);
          if (lm && lm.id !== fromBuildingId && lm.id !== toBuildingId && !landmarks.includes(lm.shortName)) {
            landmarks.push(lm.shortName);
          }
        }
      }

      for (let i = 0; i < pathNodes.length - 1; i++) {
        const a = pathNodes[i];
        const b = pathNodes[i + 1];
        const segDist = Math.round(euclidean(a, b));
        totalDistance += euclidean(a, b);
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dir = compassDirection(dx, dz);

        let phrase: string;
        if (i === 0) {
          phrase = `Start from ${startBuilding.shortName} and head ${dir}`;
        } else {
          const prev = pathNodes[i - 1];
          const turn = turnInstruction(a.x - prev.x, a.z - prev.z, dx, dz);
          phrase = `${turn} heading ${dir}`;
        }

        const landmarkLabel = b.label
          ? b.label
          : b.landmarkBuildingId
            ? buildingMap.get(b.landmarkBuildingId)?.shortName
            : undefined;

        if (i === pathNodes.length - 2) {
          phrase += ` to arrive at ${endBuilding.shortName}`;
        } else if (landmarkLabel) {
          phrase += ` toward ${landmarkLabel}`;
        }

        steps.push({
          instruction: phrase,
          distanceMeters: Math.max(1, segDist),
          landmark: landmarkLabel,
          nodeId: b.id,
        });
      }

      const roundedTotal = Math.round(totalDistance);
      return {
        fromId: fromBuildingId,
        toId: toBuildingId,
        nodeIds: pathIds,
        points,
        totalDistanceMeters: roundedTotal,
        estimatedWalkMinutes: Math.max(1, Math.round(roundedTotal / (AVERAGE_WALK_SPEED_MPS * 60))),
        landmarks,
        steps,
      };
    }

    openSet.delete(current);
    const currentNode = nodeMap.get(current)!;
    const neighbors = adj.get(current) ?? [];

    for (const neighbor of neighbors) {
      const tentativeG = (gScore.get(current) ?? Infinity) + neighbor.weight;
      if (tentativeG < (gScore.get(neighbor.to) ?? Infinity)) {
        const neighborNode = nodeMap.get(neighbor.to)!;
        cameFrom.set(neighbor.to, current);
        gScore.set(neighbor.to, tentativeG);
        fScore.set(neighbor.to, tentativeG + euclidean(neighborNode, goalNode));
        openSet.add(neighbor.to);
      }
    }
  }

  return null;
}

/**
 * Checks whether any line segment along a computed route penetrates the interior
 * footprint of any building (with an optional safety shrink margin).
 */
export function routeClearsBuildings(
  route: ComputedRoute,
  buildings: CampusBuilding[],
  margin = 1.0,
): boolean {
  for (let i = 0; i < route.points.length - 1; i++) {
    const a = route.points[i];
    const b = route.points[i + 1];
    const samples = 10;
    for (let s = 1; s < samples; s++) {
      const t = s / samples;
      const px = a.x + (b.x - a.x) * t;
      const pz = a.z + (b.z - a.z) * t;
      for (const bld of buildings) {
        const hw = Math.max(0.5, bld.transform.width / 2 - margin);
        const hd = Math.max(0.5, bld.transform.depth / 2 - margin);
        if (
          Math.abs(px - bld.transform.x) < hw &&
          Math.abs(pz - bld.transform.z) < hd
        ) {
          return false;
        }
      }
    }
  }
  return true;
}
