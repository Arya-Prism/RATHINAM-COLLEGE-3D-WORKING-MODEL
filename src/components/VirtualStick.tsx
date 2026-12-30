import { useRef, useState } from 'react';

interface VirtualStickProps {
  onMove: (dx: number, dy: number) => void;
}

export function VirtualStick({ onMove }: VirtualStickProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / maxR, dy / maxR);
  };

  const reset = () => {
    activeRef.current = false;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <>
      {/* Desktop concise walk hint */}
      <div className="ref-card hidden sm:flex items-center gap-2 fixed bottom-4 left-4 z-20 px-3 py-2 text-[12px] font-medium">
        <span className="font-bold">Walk:</span>
        <span className="ref-muted">WASD / Arrows · Shift run · Drag look</span>
      </div>

      {/* Mobile touch joystick */}
      <div
        id="stick"
        ref={padRef}
        aria-label="Walk movement joystick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          activeRef.current = true;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!activeRef.current) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        className="sm:hidden fixed bottom-20 left-4 z-20 w-24 h-24 rounded-full ref-card flex items-center justify-center touch-none select-none"
      >
        <div
          className="w-10 h-10 rounded-full shadow-md"
          style={{
            backgroundColor: 'var(--action)',
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>
    </>
  );
}
