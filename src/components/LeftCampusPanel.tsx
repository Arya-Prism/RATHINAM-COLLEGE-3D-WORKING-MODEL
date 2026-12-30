import {
  Box,
  Compass,
  Info,
  Navigation,
  QrCode,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ZONE_META, ZONE_OPTIONS } from '../data/campus';
import type {
  CampusBuilding,
  CampusZone,
  ComputedRoute,
} from '../types/campus';
import { filterAndSearchBuildings } from '../utils/search';

interface LeftCampusPanelProps {
  buildings: CampusBuilding[];
  selectedBuilding: CampusBuilding | null;
  activeZone: CampusZone | null;
  searchQuery: string;
  routeFromId: string;
  activeRoute: ComputedRoute | null;
  onSearchChange: (q: string) => void;
  onToggleZone: (zone: CampusZone) => void;
  onSelectBuilding: (building: CampusBuilding) => void;
  onClearSelection: () => void;
  onRouteFromChange: (fromId: string) => void;
  onComputeRoute: (fromId: string, toId: string) => void;
  onClearRoute: () => void;
  onOpenAbout: () => void;
  onOpenInterior: (building: CampusBuilding) => void;
  onOpenQR: (building: CampusBuilding) => void;
  onOpenEditor: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  isNight: boolean;
}

export function LeftCampusPanel({
  buildings,
  selectedBuilding,
  activeZone,
  searchQuery,
  routeFromId,
  activeRoute,
  onSearchChange,
  onToggleZone,
  onSelectBuilding,
  onClearSelection,
  onRouteFromChange,
  onComputeRoute,
  onClearRoute,
  onOpenAbout,
  onOpenInterior,
  onOpenQR,
  onOpenEditor,
  searchInputRef,
  isNight,
}: LeftCampusPanelProps) {
  const [resultsOpen, setResultsOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(
    () => filterAndSearchBuildings(buildings, searchQuery, 'all', activeZone),
    [buildings, searchQuery, activeZone],
  );

  // Auto-open results when searching or filtering by zone; auto-expand on mobile when a building is selected
  useEffect(() => {
    if (searchQuery.trim().length > 0 || activeZone !== null) {
      setResultsOpen(true);
    }
  }, [searchQuery, activeZone]);

  useEffect(() => {
    if (selectedBuilding) {
      setMobileExpanded(true);
    }
  }, [selectedBuilding]);

  const showList =
    !selectedBuilding &&
    (resultsOpen || searchQuery.trim().length > 0 || activeZone !== null);

  const zoneHex = (z: CampusZone) =>
    isNight ? ZONE_META[z].hexNight : ZONE_META[z].hexDay;

  return (
    <aside
      id="panel"
      aria-label="Campus explorer"
      className="ref-card fixed top-3 left-3 sm:top-4 sm:left-4 z-20 flex flex-col w-[calc(100vw-24px)] sm:w-[336px] max-h-[calc(100dvh-24px)] sm:max-h-[calc(100dvh-32px)] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5">
        <div className="min-w-0">
          <h1 className="text-[20px] font-bold leading-tight tracking-[-0.02em] truncate">
            Rathinam campus
          </h1>
          <p className="ref-muted text-[12px] font-medium leading-tight mt-0.5">
            Eachanari, Coimbatore · Interactive 3D
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAbout}
            title="About this map"
            aria-label="About this map"
            className="ref-quiet-btn flex items-center justify-center w-8 h-8 rounded-full cursor-pointer"
          >
            <Info className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            aria-label={mobileExpanded ? 'Collapse panel' : 'Expand panel'}
            className="ref-quiet-btn sm:hidden flex items-center justify-center w-8 h-8 rounded-full cursor-pointer"
          >
            {mobileExpanded ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Collapsible body on mobile (always open on sm+) */}
      <div
        className={`${
          mobileExpanded || selectedBuilding ? 'flex' : 'hidden sm:flex'
        } flex-col min-h-0 overflow-hidden`}
      >
        {/* Search combobox */}
        <div className="px-4 pb-2.5">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 ref-muted absolute left-3 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              role="combobox"
              aria-expanded={showList}
              aria-label="Find a building or place"
              placeholder="Find a building or place"
              value={searchQuery}
              onFocus={() => setResultsOpen(true)}
              onChange={(e) => {
                if (selectedBuilding) onClearSelection();
                onSearchChange(e.target.value);
              }}
              className="ref-surface-2 w-full rounded-[10px] pl-9 pr-9 py-2 text-[14px] font-medium border ref-border placeholder:opacity-70 focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onSearchChange('');
                  searchInputRef.current?.focus();
                }}
                className="absolute right-2.5 p-1 rounded-full ref-muted hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-block absolute right-2.5 px-1.5 py-0.5 text-[11px] font-semibold ref-muted rounded border ref-border leading-none pointer-events-none">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* 4-Column Zone Highlight Grid: Learn | Work | Live | Play */}
        <div
          id="groups"
          role="group"
          aria-label="Highlight campus zone"
          className="grid grid-cols-4 gap-1.5 px-4 pb-2.5"
        >
          {ZONE_OPTIONS.map((z) => {
            const active = activeZone === z.id;
            const color = zoneHex(z.id);
            return (
              <button
                key={z.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (selectedBuilding) onClearSelection();
                  onToggleZone(z.id);
                }}
                style={
                  active
                    ? {
                        backgroundColor: color,
                        color: isNight ? '#1f1526' : '#ffffff',
                        borderColor: color,
                      }
                    : undefined
                }
                className={`flex items-center justify-center gap-1.5 py-1.5 px-1.5 rounded-[9px] text-[13px] font-semibold border cursor-pointer transition-colors ${
                  active ? '' : 'ref-surface-2 ref-border hover:opacity-90'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: active ? (isNight ? '#1f1526' : '#ffffff') : color,
                  }}
                />
                <span>{z.label}</span>
              </button>
            );
          })}
        </div>

        {/* Status count / browse toggle */}
        {!selectedBuilding && (
          <div className="flex items-center justify-between px-4 pb-2 text-[12px] ref-muted">
            <span id="found" className="tabular-nums">
              {activeZone
                ? `${results.length} in ${ZONE_META[activeZone].label}`
                : searchQuery.trim()
                  ? `${results.length} matching places`
                  : `${buildings.length} places on campus`}
            </span>
            <button
              type="button"
              onClick={() => setResultsOpen((v) => !v)}
              className="font-semibold underline underline-offset-2 cursor-pointer"
              style={{ color: 'var(--action)' }}
            >
              {showList ? 'Hide list' : 'Browse all'}
            </button>
          </div>
        )}

        {/* Search Results Listbox */}
        {showList && (
          <div
            ref={listRef}
            id="results"
            role="listbox"
            aria-label="Campus locations"
            className="campus-scroll overflow-y-auto border-t ref-border px-2 py-2 max-h-[42dvh]"
          >
            {results.length === 0 ? (
              <p className="ref-muted text-[13px] px-2.5 py-4 text-center">
                No matching buildings or facilities found.
              </p>
            ) : (
              results.map((r) => (
                <button
                  key={r.building.id}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => onSelectBuilding(r.building)}
                  className="w-full text-left flex items-start gap-2.5 px-2.5 py-2 rounded-[10px] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                    style={{ backgroundColor: zoneHex(r.building.zone) }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold leading-snug truncate">
                      {r.building.name}
                    </div>
                    <div className="ref-muted text-[12px] truncate">
                      {r.matchedField} · {r.building.floors}F
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {/* Inline Place Detail Section (#place) */}
        {selectedBuilding && (
          <section
            id="place"
            aria-label={selectedBuilding.name}
            className="campus-scroll overflow-y-auto border-t ref-border px-4 py-2.5 flex flex-col gap-2.5 max-h-[calc(100dvh-205px)]"
          >
            <div className="flex items-start justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: zoneHex(selectedBuilding.zone) }}
                  />
                  <span style={{ color: zoneHex(selectedBuilding.zone) }}>
                    {ZONE_META[selectedBuilding.zone].label}
                  </span>
                  <span className="ref-muted">
                    · {selectedBuilding.categoryLabel} · {selectedBuilding.floors}{' '}
                    {selectedBuilding.floors === 1 ? 'floor' : 'floors'}
                  </span>
                </div>
                <h2 className="text-[16.5px] font-bold leading-snug mt-0.5">
                  {selectedBuilding.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close building details"
                onClick={onClearSelection}
                className="ref-quiet-btn flex items-center justify-center w-7 h-7 rounded-full shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedBuilding.image && (
              <div className="relative rounded-[10px] overflow-hidden border ref-border shrink-0">
                <img
                  src={selectedBuilding.image}
                  alt={selectedBuilding.name}
                  className="w-full h-28 object-cover block"
                />
                {selectedBuilding.hasInteriorPreview && (
                  <button
                    type="button"
                    onClick={() => onOpenInterior(selectedBuilding)}
                    className="ref-action-btn absolute bottom-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[12px] font-semibold cursor-pointer shadow"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    360° preview
                  </button>
                )}
              </div>
            )}

            <p className="text-[13px] leading-relaxed shrink-0">
              {selectedBuilding.description}
            </p>

            {/* Facilities */}
            <div className="shrink-0">
              <h3 className="text-[11px] font-bold uppercase tracking-wider ref-muted mb-1">
                Key facilities
              </h3>
              <ul className="space-y-0.5 text-[12.5px]">
                {selectedBuilding.facilities.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: zoneHex(selectedBuilding.zone) }}
                    />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Walk here from... (A* Wayfinding) */}
            <div className="pt-2.5 border-t ref-border space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[12px] font-bold flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5" style={{ color: 'var(--action)' }} />
                  Walk here from
                </h3>
                {activeRoute && activeRoute.toId === selectedBuilding.id && (
                  <span className="text-[12px] font-semibold tabular-nums" style={{ color: 'var(--action)' }}>
                    {activeRoute.totalDistanceMeters}m · ~{activeRoute.estimatedWalkMinutes} min
                  </span>
                )}
              </div>

              <div className="flex gap-1.5">
                <select
                  aria-label="Starting location"
                  value={routeFromId === selectedBuilding.id ? 'main-gate' : routeFromId}
                  onChange={(e) => onRouteFromChange(e.target.value)}
                  className="ref-surface-2 flex-1 min-w-0 rounded-[9px] px-2.5 py-1.5 text-[13px] font-medium border ref-border cursor-pointer"
                >
                  {buildings
                    .filter((b) => b.id !== selectedBuilding.id)
                    .map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.shortName}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const start =
                      routeFromId === selectedBuilding.id
                        ? buildings.find((b) => b.id !== selectedBuilding.id)?.id ?? 'main-gate'
                        : routeFromId;
                    onComputeRoute(start, selectedBuilding.id);
                  }}
                  className="ref-action-btn px-3 py-1.5 rounded-[9px] text-[13px] font-semibold shrink-0 cursor-pointer"
                >
                  Route
                </button>
                {activeRoute && (
                  <button
                    type="button"
                    onClick={onClearRoute}
                    className="ref-quiet-btn px-2.5 py-1.5 rounded-[9px] text-[12px] font-semibold shrink-0 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Compact action row: QR Share & Edit Layout */}
            <div className="flex items-center gap-2 pt-2 border-t ref-border">
              <button
                type="button"
                onClick={() => onOpenQR(selectedBuilding)}
                className="ref-quiet-btn flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-[9px] text-[12.5px] font-semibold cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                QR share
              </button>
              <button
                type="button"
                onClick={onOpenEditor}
                className="ref-quiet-btn flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-[9px] text-[12.5px] font-semibold cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Edit layout
              </button>
            </div>

            <p className="text-[11px] ref-muted flex items-start gap-1.5 pt-1">
              <Box className="w-3 h-3 mt-0.5 shrink-0" />
              <span>{selectedBuilding.approximationNote}</span>
            </p>
          </section>
        )}

        {/* Footer quick utility bar when no building is open */}
        {!selectedBuilding && (
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-t ref-border text-[12px]">
            <button
              type="button"
              onClick={() => onComputeRoute('main-gate', 'auditorium')}
              className="font-semibold flex items-center gap-1 cursor-pointer hover:underline"
              style={{ color: 'var(--action)' }}
            >
              <Navigation className="w-3.5 h-3.5" />
              Gate → Auditorium
            </button>
            <button
              type="button"
              onClick={onOpenEditor}
              className="ref-muted font-semibold flex items-center gap-1 cursor-pointer hover:opacity-100"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Edit layout
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
