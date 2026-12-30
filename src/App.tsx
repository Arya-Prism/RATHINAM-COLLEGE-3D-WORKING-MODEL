import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { BootSplash } from './components/BootSplash';
import { CampusEditorModal } from './components/CampusEditorModal';
import { GuideBanner } from './components/GuideBanner';
import { InteriorPreviewModal } from './components/InteriorPreviewModal';
import { LeftCampusPanel } from './components/LeftCampusPanel';
import { MiniMap } from './components/MiniMap';
import { ModeSwitcher } from './components/ModeSwitcher';
import { ProjectedLabels } from './components/ProjectedLabels';
import { QRShareModal } from './components/QRShareModal';
import { SkyControls } from './components/SkyControls';
import { VirtualStick } from './components/VirtualStick';
import {
  CAMERA_PRESETS,
  CAMPUS_EVENTS,
  DEFAULT_BUILDINGS,
  GUIDED_TOUR_STOPS,
  isNightHour,
} from './data/campus';
import { NAV_EDGES, NAV_NODES } from './data/navigation';
import { CampusSceneEngine } from './three/CampusScene';
import type {
  BuildingTransform,
  CameraTelemetry,
  CampusBuilding,
  CampusZone,
  ComputedRoute,
  ProjectedLabel,
  SkyState,
  TourViewMode,
} from './types/campus';
import { findRouteAStar } from './utils/pathfinding';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CampusSceneEngine | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [buildings, setBuildings] = useState<CampusBuilding[]>(DEFAULT_BUILDINGS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeZone, setActiveZone] = useState<CampusZone | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  // Boot state
  const [loadProgress, setLoadProgress] = useState(12);
  const [loadStage, setLoadStage] = useState('Drawing the plan');
  const [bootVisible, setBootVisible] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  // Explore modes: Overview | Walk | Tour
  const [viewMode, setViewMode] = useState<TourViewMode>('overview');
  const [tourIndex, setTourIndex] = useState(0);
  const [tourPaused, setTourPaused] = useState(false);

  // Sky & weather state (defaults to bright sunlit mid-morning Coimbatore sky)
  const [sky, setSky] = useState<SkyState>({
    hour: 10.5,
    weather: 'clear',
    detail: 'auto',
  });
  const isNight = isNightHour(sky.hour);

  // Route state
  const [routeFromId, setRouteFromId] = useState('main-gate');
  const [activeRoute, setActiveRoute] = useState<ComputedRoute | null>(null);
  const [routeStepIndex, setRouteStepIndex] = useState(0);

  // Telemetry for mini-map
  const [telemetry, setTelemetry] = useState<CameraTelemetry>({
    x: CAMERA_PRESETS.orbit.position.x,
    y: CAMERA_PRESETS.orbit.position.y,
    z: CAMERA_PRESETS.orbit.position.z,
    targetX: CAMERA_PRESETS.orbit.target.x,
    targetZ: CAMERA_PRESETS.orbit.target.z,
    azimuthRad: 0.56,
  });

  // Modals
  const [showAbout, setShowAbout] = useState(false);
  const [interiorBuilding, setInteriorBuilding] = useState<CampusBuilding | null>(null);
  const [qrBuilding, setQrBuilding] = useState<CampusBuilding | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedId) ?? null,
    [buildings, selectedId],
  );

  // Sync :root[data-night] with time-of-day
  useEffect(() => {
    if (isNight) {
      document.documentElement.dataset.night = 'true';
    } else {
      delete document.documentElement.dataset.night;
    }
  }, [isNight]);

  // Initialize Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new CampusSceneEngine(container, DEFAULT_BUILDINGS, CAMPUS_EVENTS, {
      onSelectBuilding: (id) => {
        if (id) {
          setSelectedId(id);
          const b = DEFAULT_BUILDINGS.find((x) => x.id === id);
          if (b) engine.focusBuilding(b);
        }
      },
      onHoverBuilding: () => {
        // Cursor handled in engine
      },
      onCameraChange: (t) => setTelemetry(t),
      onLabelsUpdate: (next) => setLabels(next),
      onLoadProgress: (pct, stage) => {
        setLoadProgress(pct);
        setLoadStage(stage);
      },
      onReady: () => {
        window.setTimeout(() => setBootVisible(false), 260);
      },
      onContextLost: () => setContextLost(true),
    });

    engineRef.current = engine;

    // Deep-link building focus (?building=...)
    const params = new URLSearchParams(window.location.search);
    const linked = params.get('building');
    if (linked) {
      const target = DEFAULT_BUILDINGS.find((b) => b.id === linked);
      if (target) {
        setSelectedId(target.id);
        engine.setSelectedBuilding(target.id);
        engine.focusBuilding(target);
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Push sky & weather changes to 3D engine
  useEffect(() => {
    engineRef.current?.setSkyState(sky.hour, sky.weather, sky.detail);
  }, [sky]);

  // Push building selection highlight
  useEffect(() => {
    engineRef.current?.setSelectedBuilding(selectedId);
  }, [selectedId]);

  // Push zone highlight
  useEffect(() => {
    engineRef.current?.setHighlightedZone(activeZone);
  }, [activeZone]);

  // Push active route to 3D ribbon
  useEffect(() => {
    engineRef.current?.setRoute(activeRoute);
  }, [activeRoute]);

  // Auto-advance guided tour when unpaused
  useEffect(() => {
    if (viewMode !== 'tour' || tourPaused) return;
    const id = window.setInterval(() => {
      setTourIndex((prev) => (prev + 1) % GUIDED_TOUR_STOPS.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [viewMode, tourPaused]);

  // Fly camera to current guided tour stop
  useEffect(() => {
    if (viewMode !== 'tour') return;
    const stop = GUIDED_TOUR_STOPS[tourIndex];
    if (!stop) return;
    setSelectedId(stop.buildingId);
    engineRef.current?.flyTo(stop.cameraPosition, stop.cameraTarget);
  }, [viewMode, tourIndex]);

  const handleSelectBuilding = useCallback(
    (building: CampusBuilding) => {
      setSelectedId(building.id);
      if (viewMode === 'tour') setViewMode('overview');
      engineRef.current?.focusBuilding(building);
    },
    [viewMode],
  );

  const handleSelectBuildingById = useCallback(
    (id: string) => {
      const b = buildings.find((item) => item.id === id);
      if (b) handleSelectBuilding(b);
    },
    [buildings, handleSelectBuilding],
  );

  const handleToggleZone = useCallback((zone: CampusZone) => {
    setActiveZone((prev) => (prev === zone ? null : zone));
  }, []);

  const handleModeChange = useCallback((mode: TourViewMode) => {
    setViewMode(mode);
    if (mode === 'overview') {
      setTourPaused(false);
      engineRef.current?.setCameraMode(
        'orbit',
        CAMERA_PRESETS.orbit.position,
        CAMERA_PRESETS.orbit.target,
      );
    } else if (mode === 'walk') {
      setSelectedId(null);
      engineRef.current?.setCameraMode(
        'walk',
        CAMERA_PRESETS.walk.position,
        CAMERA_PRESETS.walk.target,
      );
    } else if (mode === 'tour') {
      setTourPaused(false);
      setTourIndex(0);
      const first = GUIDED_TOUR_STOPS[0];
      setSelectedId(first.buildingId);
      engineRef.current?.flyTo(first.cameraPosition, first.cameraTarget);
    }
  }, []);

  const handleComputeRoute = useCallback(
    (fromId: string, toId: string) => {
      const route = findRouteAStar(fromId, toId, buildings, NAV_NODES, NAV_EDGES);
      if (!route) return;
      setActiveRoute(route);
      setRouteStepIndex(0);
      setRouteFromId(fromId);
      if (viewMode === 'tour') setViewMode('overview');
      // Frame the route cleanly from above-south
      const mid = route.points[Math.floor(route.points.length / 2)];
      engineRef.current?.flyTo(
        { x: mid.x + 36, y: 54, z: mid.z + 52 },
        { x: mid.x, y: 1, z: mid.z },
      );
    },
    [buildings, viewMode],
  );

  const handleClearRoute = useCallback(() => {
    setActiveRoute(null);
    setRouteStepIndex(0);
  }, []);

  const handleUpdateTransform = useCallback(
    (buildingId: string, next: BuildingTransform) => {
      setBuildings((prev) => {
        const updated = prev.map((b) =>
          b.id === buildingId ? { ...b, transform: next } : b,
        );
        engineRef.current?.updateBuildings(updated);
        return updated;
      });
    },
    [],
  );

  const handleResetLayout = useCallback(() => {
    setBuildings(DEFAULT_BUILDINGS);
    engineRef.current?.updateBuildings(DEFAULT_BUILDINGS);
  }, []);

  // Global keyboard shortcuts: / search, R reset overview, Esc close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
        }
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'r') {
        handleModeChange('overview');
      } else if (e.key === 'Escape') {
        if (showAbout) setShowAbout(false);
        else if (interiorBuilding) setInteriorBuilding(null);
        else if (qrBuilding) setQrBuilding(null);
        else if (showEditor) setShowEditor(false);
        else if (viewMode === 'tour') handleModeChange('overview');
        else if (selectedId) setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showAbout,
    interiorBuilding,
    qrBuilding,
    showEditor,
    viewMode,
    selectedId,
    handleModeChange,
  ]);

  const activeEditorBuilding = selectedBuilding ?? buildings[0];

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      {/* Live 3D WebGL Campus */}
      <div ref={mountRef} className="absolute inset-0 z-0" />

      {/* Projected 3D Building Labels */}
      {!contextLost && (
        <ProjectedLabels
          labels={labels}
          selectedId={selectedId}
          activeZone={activeZone}
          isNight={isNight}
          onSelect={handleSelectBuildingById}
        />
      )}

      {/* Top-Left Floating Campus Explorer Card (#panel) */}
      <LeftCampusPanel
        buildings={buildings}
        selectedBuilding={selectedBuilding}
        activeZone={activeZone}
        searchQuery={searchQuery}
        routeFromId={routeFromId}
        activeRoute={activeRoute}
        onSearchChange={setSearchQuery}
        onToggleZone={handleToggleZone}
        onSelectBuilding={handleSelectBuilding}
        onClearSelection={() => setSelectedId(null)}
        onRouteFromChange={setRouteFromId}
        onComputeRoute={handleComputeRoute}
        onClearRoute={handleClearRoute}
        onOpenAbout={() => setShowAbout(true)}
        onOpenInterior={(b) => setInteriorBuilding(b)}
        onOpenQR={(b) => setQrBuilding(b)}
        onOpenEditor={() => setShowEditor(true)}
        searchInputRef={searchInputRef}
        isNight={isNight}
      />

      {/* Top-Center Active Tour or Route Guide (#guide) */}
      {viewMode === 'tour' ? (
        <GuideBanner
          mode="tour"
          tourStop={GUIDED_TOUR_STOPS[tourIndex]}
          tourIndex={tourIndex}
          tourCount={GUIDED_TOUR_STOPS.length}
          tourPaused={tourPaused}
          onPrev={() =>
            setTourIndex(
              (prev) => (prev - 1 + GUIDED_TOUR_STOPS.length) % GUIDED_TOUR_STOPS.length,
            )
          }
          onNext={() =>
            setTourIndex((prev) => (prev + 1) % GUIDED_TOUR_STOPS.length)
          }
          onTogglePause={() => setTourPaused((p) => !p)}
          onEnd={() => handleModeChange('overview')}
        />
      ) : activeRoute ? (
        <GuideBanner
          mode="route"
          route={activeRoute}
          routeStepIndex={routeStepIndex}
          onPrev={() => setRouteStepIndex((i) => Math.max(0, i - 1))}
          onNext={() =>
            setRouteStepIndex((i) => Math.min(activeRoute.steps.length - 1, i + 1))
          }
          onEnd={handleClearRoute}
        />
      ) : null}

      {/* Side Stack (#side): Top-right on desktop; Sky pill bottom-right on mobile so top header stays clean */}
      <div
        id="side"
        className="fixed z-20 flex flex-col items-end gap-2.5 right-3 bottom-20 sm:right-4 sm:top-4 sm:bottom-auto"
      >
        <MiniMap
          buildings={buildings}
          selectedBuildingId={selectedId}
          activeZone={activeZone}
          activeRoute={activeRoute}
          telemetry={telemetry}
          isNight={isNight}
          onSelectBuilding={handleSelectBuildingById}
          onFaceNorth={() => engineRef.current?.faceNorth()}
        />
        <SkyControls sky={sky} onChange={setSky} />
      </div>

      {/* Bottom-Center Mode Switcher (#modes) */}
      <ModeSwitcher mode={viewMode} onChange={handleModeChange} />

      {/* Virtual Walk Stick (Walk mode only) */}
      {viewMode === 'walk' && (
        <VirtualStick
          onMove={(dx, dy) => engineRef.current?.setVirtualMove(dx, dy)}
        />
      )}

      {/* Subtle Bottom-Right Attribution */}
      <div
        className="hidden sm:block fixed bottom-3 right-4 z-10 text-[11px] font-medium pointer-events-none"
        style={{
          color: isNight ? 'rgba(246,241,247,0.72)' : 'rgba(37,26,43,0.76)',
          textShadow: isNight
            ? '0 1px 2px rgba(0,0,0,0.65)'
            : '0 1px 2px rgba(255,255,255,0.8)',
        }}
      >
        Approximate 3D model · Eachanari, Coimbatore
      </div>

      {/* WebGL context-lost fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-black/75">
          <div className="ref-card p-6 max-w-sm text-center space-y-3">
            <h2 className="text-[18px] font-bold">Graphics context interrupted</h2>
            <p className="text-[13.5px] ref-muted">
              Your browser reset the 3D view. Reload the page to restore the campus map.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ref-action-btn px-4 py-2 rounded-[9px] text-[13.5px] font-semibold cursor-pointer"
            >
              Reload campus
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showAbout && <AboutModal onClose={() => setShowAbout(false)} />}
      {interiorBuilding && (
        <InteriorPreviewModal
          building={interiorBuilding}
          onClose={() => setInteriorBuilding(null)}
        />
      )}
      {qrBuilding && (
        <QRShareModal building={qrBuilding} onClose={() => setQrBuilding(null)} />
      )}
      {showEditor && activeEditorBuilding && (
        <CampusEditorModal
          building={activeEditorBuilding}
          allBuildings={buildings}
          onChangeTransform={handleUpdateTransform}
          onResetAll={handleResetLayout}
          onClose={() => setShowEditor(false)}
        />
      )}

      {/* Royal Plum Boot Splash Screen */}
      <BootSplash progress={loadProgress} stage={loadStage} visible={bootVisible} />
    </div>
  );
}
