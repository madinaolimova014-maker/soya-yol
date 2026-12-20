import {
  BUILDINGS,
  Building,
  METERS_PER_UNIT,
  NODES,
  MapNode,
  PARK_ZONES,
  Point,
  ROADS,
  RoadEdge,
} from '../data/tashkentData';
import { SolarPosition } from './solar';

export type TravelMode = 'walk' | 'bike';

export interface ProjectedShadow {
  buildingId: string;
  polygon: Point[];
}

export interface EvaluatedEdge extends RoadEdge {
  fromNode: MapNode;
  toNode: MapNode;
  lengthM: number;
  /** 0..1 shade fraction along this segment at the selected time */
  shadeFraction: number;
  /** Percent shaded (0..100) */
  shadePercent: number;
  /** Reason for primary shade */
  shadeSource: 'daraxt' | 'bino' | 'aralash' | 'quyosh';
}

export interface RouteStep {
  edgeId: string;
  streetName: string;
  fromNode: MapNode;
  toNode: MapNode;
  distanceM: number;
  durationMin: number;
  shadePercent: number;
  shadeSource: EvaluatedEdge['shadeSource'];
}

export interface ComputedRoute {
  id: 'shaded' | 'fastest';
  label: string;
  subtitle: string;
  nodeIds: string[];
  edges: EvaluatedEdge[];
  steps: RouteStep[];
  distanceM: number;
  durationMin: number;
  shadePercent: number;
  sunExposureMin: number;
  feltTempC: number;
}

const NODE_MAP = new Map<string, MapNode>(NODES.map((n) => [n.id, n]));

export function getNodeById(id: string): MapNode | undefined {
  return NODE_MAP.get(id);
}

/** Ray-casting point-in-polygon check */
export function isPointInPolygon(pt: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Compute convex hull (Andrew's monotone chain) for extruded building shadow polygon */
function convexHull(points: Point[]): Point[] {
  if (points.length <= 3) return points;
  const pts = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o: Point, a: Point, b: Point) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Point[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Point[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** Project a building footprint along the current solar shadow vector */
export function projectBuildingShadow(
  building: Building,
  solar: SolarPosition
): ProjectedShadow | null {
  if (!solar.isDaylight || solar.shadowFactor <= 0.01) return null;

  // Convert building height (m) -> map units of shadow length
  const shadowLenUnits = (building.heightM * solar.shadowFactor) / METERS_PER_UNIT;
  const dx = solar.shadowDirX * shadowLenUnits;
  const dy = solar.shadowDirY * shadowLenUnits;

  const shifted = building.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  return {
    buildingId: building.id,
    polygon: convexHull([...building.points, ...shifted]),
  };
}

export function computeAllShadows(solar: SolarPosition): ProjectedShadow[] {
  if (!solar.isDaylight) return [];
  const results: ProjectedShadow[] = [];
  for (const b of BUILDINGS) {
    const s = projectBuildingShadow(b, solar);
    if (s) results.push(s);
  }
  return results;
}

/** Evaluate every street edge's real-time shade percentage at the current solar angle */
export function evaluateEdges(
  solar: SolarPosition,
  shadows: ProjectedShadow[]
): EvaluatedEdge[] {
  return ROADS.map((edge) => {
    const fromNode = NODE_MAP.get(edge.from)!;
    const toNode = NODE_MAP.get(edge.to)!;
    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
    const lengthM = Math.round(Math.hypot(dx, dy) * METERS_PER_UNIT);

    if (!solar.isDaylight) {
      return {
        ...edge,
        fromNode,
        toNode,
        lengthM,
        shadeFraction: 1,
        shadePercent: 100,
        shadeSource: 'bino',
      };
    }

    const samples = 7;
    let buildingShadowHits = 0;
    let parkHits = 0;
    let combinedShadeSum = 0;

    for (let i = 1; i <= samples; i++) {
      const t = i / (samples + 1);
      const pt: Point = { x: fromNode.x + dx * t, y: fromNode.y + dy * t };

      let inBuildingShadow = false;
      for (const s of shadows) {
        if (isPointInPolygon(pt, s.polygon)) {
          inBuildingShadow = true;
          break;
        }
      }

      let parkCanopy = 0;
      for (const park of PARK_ZONES) {
        if (isPointInPolygon(pt, park.points)) {
          parkCanopy = Math.max(parkCanopy, park.canopyDensity);
        }
      }

      if (inBuildingShadow) buildingShadowHits++;
      if (parkCanopy > 0) parkHits++;

      const sampleShade = inBuildingShadow
        ? Math.max(0.86, edge.baseShade)
        : Math.min(0.95, Math.max(edge.baseShade, parkCanopy));

      combinedShadeSum += sampleShade;
    }

    // Slight bonus for low golden-hour sun (less intense direct heat)
    const goldenBonus = solar.isGoldenHour ? 0.14 : 0;
    const shadeFraction = Math.min(0.98, combinedShadeSum / samples + goldenBonus);
    const shadePercent = Math.round(shadeFraction * 100);

    let shadeSource: EvaluatedEdge['shadeSource'] = 'quyosh';
    if (shadePercent >= 50) {
      if (buildingShadowHits >= 3 && (parkHits >= 3 || edge.baseShade >= 0.5)) {
        shadeSource = 'aralash';
      } else if (buildingShadowHits >= 3) {
        shadeSource = 'bino';
      } else {
        shadeSource = 'daraxt';
      }
    }

    return {
      ...edge,
      fromNode,
      toNode,
      lengthM,
      shadeFraction,
      shadePercent,
      shadeSource,
    };
  });
}

function runDijkstra(
  startId: string,
  endId: string,
  evaluatedEdges: EvaluatedEdge[],
  heatWeight: number
): { nodeIds: string[]; edges: EvaluatedEdge[] } | null {
  if (startId === endId) return null;

  // Build adjacency list
  const adj = new Map<string, Array<{ neighbor: string; edge: EvaluatedEdge }>>();
  for (const e of evaluatedEdges) {
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!adj.has(e.to)) adj.set(e.to, []);
    adj.get(e.from)!.push({ neighbor: e.to, edge: e });
    adj.get(e.to)!.push({ neighbor: e.from, edge: e });
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: EvaluatedEdge }>();
  const visited = new Set<string>();

  for (const n of NODES) dist.set(n.id, Infinity);
  dist.set(startId, 0);

  while (true) {
    let curr: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < best) {
        best = d;
        curr = id;
      }
    }
    if (!curr || curr === endId) break;
    visited.add(curr);

    const neighbors = adj.get(curr) || [];
    for (const { neighbor, edge } of neighbors) {
      if (visited.has(neighbor)) continue;
      // Penalize sunny exposure strongly for the shaded route
      const sunFraction = 1 - edge.shadeFraction;
      const cost = edge.lengthM * (1 + heatWeight * sunFraction * (0.4 + sunFraction * 0.8));
      const nextDist = best + cost;
      if (nextDist < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, nextDist);
        prev.set(neighbor, { nodeId: curr, edge });
      }
    }
  }

  if (!prev.has(endId)) return null;

  const nodeIds: string[] = [endId];
  const edges: EvaluatedEdge[] = [];
  let cursor = endId;
  while (cursor !== startId) {
    const step = prev.get(cursor);
    if (!step) break;
    edges.unshift(step.edge);
    nodeIds.unshift(step.nodeId);
    cursor = step.nodeId;
  }

  return { nodeIds, edges };
}

function summarizeRoute(
  id: 'shaded' | 'fastest',
  label: string,
  subtitle: string,
  path: { nodeIds: string[]; edges: EvaluatedEdge[] },
  mode: TravelMode,
  solar: SolarPosition
): ComputedRoute {
  // Average speeds: walking 4.8 km/h (80 m/min), bike 15 km/h (250 m/min)
  const speedMPerMin = mode === 'walk' ? 78 : 240;

  let distanceM = 0;
  let weightedShade = 0;
  const steps: RouteStep[] = [];

  for (let i = 0; i < path.edges.length; i++) {
    const e = path.edges[i];
    const fromId = path.nodeIds[i];
    const toId = path.nodeIds[i + 1];
    const fromNode = NODE_MAP.get(fromId)!;
    const toNode = NODE_MAP.get(toId)!;
    distanceM += e.lengthM;
    weightedShade += e.lengthM * e.shadeFraction;

    steps.push({
      edgeId: e.id,
      streetName: e.streetName,
      fromNode,
      toNode,
      distanceM: e.lengthM,
      durationMin: Math.max(1, Math.round(e.lengthM / speedMPerMin)),
      shadePercent: e.shadePercent,
      shadeSource: e.shadeSource,
    });
  }

  const durationMin = Math.max(1, Math.round(distanceM / speedMPerMin));
  const shadeFraction = distanceM > 0 ? weightedShade / distanceM : 0;
  const shadePercent = Math.round(shadeFraction * 100);
  const sunExposureMin = solar.isDaylight
    ? Number((durationMin * (1 - shadeFraction)).toFixed(1))
    : 0;
  const feltTempC = Math.round(
    solar.shadeFeltTempC * shadeFraction + solar.sunFeltTempC * (1 - shadeFraction)
  );

  return {
    id,
    label,
    subtitle,
    nodeIds: path.nodeIds,
    edges: path.edges,
    steps,
    distanceM,
    durationMin,
    shadePercent,
    sunExposureMin,
    feltTempC,
  };
}

export function computeRouteComparison(
  fromId: string,
  toId: string,
  evaluatedEdges: EvaluatedEdge[],
  mode: TravelMode,
  solar: SolarPosition
): { shaded: ComputedRoute | null; fastest: ComputedRoute | null } {
  const fastestPath = runDijkstra(fromId, toId, evaluatedEdges, 0);
  // Heavy heat penalty encourages cutting through parks, canal embankments, and building shadows
  const shadedPath = runDijkstra(fromId, toId, evaluatedEdges, solar.isDaylight ? 3.8 : 0.4);

  return {
    shaded: shadedPath
      ? summarizeRoute(
          'shaded',
          'Eng soyali yo‘l',
          'Daraxtzor va binolar soyasi bo‘ylab',
          shadedPath,
          mode,
          solar
        )
      : null,
    fastest: fastestPath
      ? summarizeRoute(
          'fastest',
          'Eng tez yo‘l',
          'Eng qisqa masofa bo‘yicha',
          fastestPath,
          mode,
          solar
        )
      : null,
  };
}

export function formatDistance(distanceM: number): string {
  if (distanceM < 1000) return `${distanceM} m`;
  return `${(distanceM / 1000).toFixed(1)} km`;
}
