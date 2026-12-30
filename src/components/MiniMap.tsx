import { ZONE_META } from '../data/campus';
import { CAMPUS_GREEN_POLYGON, CAMPUS_ROADS } from '../data/navigation';
import type {
  CameraTelemetry,
  CampusBuilding,
  CampusZone,
  ComputedRoute,
} from '../types/campus';

interface MiniMapProps {
  buildings: CampusBuilding[];
  selectedBuildingId: string | null;
  activeZone: CampusZone | null;
  activeRoute: ComputedRoute | null;
  telemetry: CameraTelemetry;
  isNight: boolean;
  onSelectBuilding: (buildingId: string) => void;
  onFaceNorth: () => void;
}

const WORLD_MIN_X = -58;
const WORLD_MAX_X = 136;
const WORLD_MIN_Z = -80;
const WORLD_MAX_Z = 88;

function toMap(x: number, z: number) {
  const mx = ((x - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X)) * 100;
  const my = ((z - WORLD_MIN_Z) / (WORLD_MAX_Z - WORLD_MIN_Z)) * 100;
  return { x: mx, y: my };
}

export function MiniMap({
  buildings,
  selectedBuildingId,
  activeZone,
  activeRoute,
  telemetry,
  isNight,
  onSelectBuilding,
  onFaceNorth,
}: MiniMapProps) {
  const camPos = toMap(telemetry.x, telemetry.z);
  const tgtPos = toMap(telemetry.targetX, telemetry.targetZ);
  const rotDeg = (-telemetry.azimuthRad * 180) / Math.PI;

  const campusPolyPoints = CAMPUS_GREEN_POLYGON.map(([x, z]) => {
    const pt = toMap(x, z);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const railLeft = toMap(-58, -72);
  const railRight = toMap(136, -72);

  const routePath =
    activeRoute && activeRoute.points.length >= 2
      ? activeRoute.points
          .map((p, idx) => {
            const mp = toMap(p.x, p.z);
            return `${idx === 0 ? 'M' : 'L'} ${mp.x.toFixed(1)} ${mp.y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  const zoneFill = (z: CampusZone) =>
    isNight ? ZONE_META[z].hexNight : ZONE_META[z].hexDay;

  return (
    <div id="mapbox" className="ref-card relative p-2 w-[212px] hidden sm:block">
      <div
        className="relative w-full aspect-[100/72] rounded-[10px] overflow-hidden border ref-border"
        style={{
          backgroundColor: isNight ? '#211829' : '#d8d0b2',
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full block">
          {/* Exact green campus polygon */}
          <polygon
            points={campusPolyPoints}
            fill={isNight ? '#2a342c' : '#8cb36c'}
            fillOpacity={0.92}
          />

          {/* Northern railway line */}
          <line
            x1={railLeft.x}
            y1={railLeft.y}
            x2={railRight.x}
            y2={railRight.y}
            stroke={isNight ? '#82766b' : '#574a3e'}
            strokeWidth={1.6}
            strokeDasharray="3 1.5"
          />

          {/* Campus road network */}
          {CAMPUS_ROADS.map((r, i) => {
            const a = toMap(r.x1, r.z1);
            const b = toMap(r.x2, r.z2);
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isNight ? '#443554' : '#787b7e'}
                strokeWidth={r.isHighway ? 3.2 : 1.7}
                strokeLinecap="round"
              />
            );
          })}

          {/* Building footprints colored by zone */}
          {buildings.map((b) => {
            const center = toMap(b.transform.x, b.transform.z);
            const tl = toMap(
              b.transform.x - b.transform.width / 2,
              b.transform.z - b.transform.depth / 2,
            );
            const br = toMap(
              b.transform.x + b.transform.width / 2,
              b.transform.z + b.transform.depth / 2,
            );
            const rw = Math.max(2.2, br.x - tl.x);
            const rh = Math.max(2.2, br.y - tl.y);
            const svgRot = b.transform.rotationY ? (-b.transform.rotationY * 180) / Math.PI : 0;
            const isSel = b.id === selectedBuildingId;
            const dimmed = activeZone !== null && b.zone !== activeZone && !isSel;
            return (
              <g
                key={b.id}
                transform={svgRot ? `rotate(${svgRot.toFixed(1)} ${center.x.toFixed(1)} ${center.y.toFixed(1)})` : undefined}
                className="cursor-pointer"
                onClick={() => onSelectBuilding(b.id)}
              >
                <rect
                  x={tl.x}
                  y={tl.y}
                  width={rw}
                  height={rh}
                  rx={1.0}
                  fill={zoneFill(b.zone)}
                  fillOpacity={dimmed ? 0.28 : isSel ? 1 : 0.88}
                  stroke={isSel ? (isNight ? '#fbf9f4' : '#251a2b') : 'none'}
                  strokeWidth={isSel ? 1.5 : 0}
                >
                  <title>{b.name}</title>
                </rect>
              </g>
            );
          })}

          {/* Active A* Route */}
          {routePath && (
            <path
              d={routePath}
              fill="none"
              stroke={isNight ? '#d9a7e0' : '#6d2077'}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="3 1.5"
            />
          )}

          {/* Camera sightline */}
          <line
            x1={Math.max(3, Math.min(97, camPos.x))}
            y1={Math.max(3, Math.min(97, camPos.y))}
            x2={Math.max(3, Math.min(97, tgtPos.x))}
            y2={Math.max(3, Math.min(97, tgtPos.y))}
            stroke={isNight ? '#d9a7e0' : '#6d2077'}
            strokeWidth={1.1}
            strokeOpacity={0.6}
          />
          <circle
            cx={Math.max(3, Math.min(97, tgtPos.x))}
            cy={Math.max(3, Math.min(97, tgtPos.y))}
            r={2.4}
            fill={isNight ? '#d9a7e0' : '#6d2077'}
            stroke={isNight ? '#211929' : '#fbf9f4'}
            strokeWidth={1.1}
          />
        </svg>

        {/* Circular North Compass Button */}
        <button
          type="button"
          onClick={onFaceNorth}
          title="Turn the view to face north"
          aria-label="Turn the view to face north"
          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shadow border ref-border cursor-pointer transition-transform hover:scale-105"
          style={{
            backgroundColor: 'var(--surface)',
            color: 'var(--text)',
            transform: `rotate(${rotDeg}deg)`,
          }}
        >
          <span style={{ transform: `rotate(${-rotDeg}deg)` }}>N</span>
        </button>
      </div>
    </div>
  );
}
