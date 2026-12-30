import { MoveHorizontal, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useRef, useState } from 'react';
import type { CampusBuilding } from '../types/campus';

interface InteriorPreviewModalProps {
  building: CampusBuilding;
  onClose: () => void;
}

export function InteriorPreviewModal({
  building,
  onClose,
}: InteriorPreviewModalProps) {
  const [panX, setPanX] = useState(50);
  const [panY, setPanY] = useState(50);
  const [zoom, setZoom] = useState(1.25);
  const draggingRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    lastRef.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastRef.current.x;
    const dy = e.clientY - lastRef.current.y;
    lastRef.current = { x: e.clientX, y: e.clientY };
    setPanX((prev) => Math.max(0, Math.min(100, prev - dx * 0.14)));
    setPanY((prev) => Math.max(0, Math.min(100, prev - dy * 0.14)));
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Interior preview: ${building.interiorLabel || building.name}`}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="ref-card w-full max-w-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b ref-border">
          <div>
            <h2 className="text-[17px] font-bold leading-tight">
              {building.interiorLabel || building.name}
            </h2>
            <p className="text-[12px] ref-muted">
              Illustrative panoramic visualization · Drag to pan, zoom below
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interior preview"
            className="ref-quiet-btn w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full h-[54dvh] min-h-[280px] overflow-hidden cursor-grab active:cursor-grabbing bg-[#251a2b] select-none"
        >
          {building.image && (
            <img
              src={building.image}
              alt={building.interiorLabel || building.name}
              draggable={false}
              className="w-full h-full object-cover pointer-events-none transition-transform duration-75"
              style={{
                objectPosition: `${panX}% ${panY}%`,
                transform: `scale(${zoom})`,
              }}
            />
          )}
          <div className="ref-card absolute bottom-3 left-3 px-3 py-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium pointer-events-none">
            <MoveHorizontal className="w-3.5 h-3.5" style={{ color: 'var(--action)' }} />
            <span>Drag to inspect</span>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t ref-border flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1.0, +(z - 0.2).toFixed(2)))}
              aria-label="Zoom out preview"
              className="ref-quiet-btn h-8 px-2.5 rounded-[8px] inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
              <span>Out</span>
            </button>
            <span className="tabular-nums text-[12px] font-semibold ref-muted w-11 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))}
              aria-label="Zoom in preview"
              className="ref-quiet-btn h-8 px-2.5 rounded-[8px] inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPanX(50);
                setPanY(50);
                setZoom(1.25);
              }}
              aria-label="Reset preview pan and zoom"
              className="ref-quiet-btn h-8 px-2.5 rounded-[8px] inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer ml-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ref-action-btn h-8 px-4 rounded-[8px] font-semibold text-[12.5px] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
