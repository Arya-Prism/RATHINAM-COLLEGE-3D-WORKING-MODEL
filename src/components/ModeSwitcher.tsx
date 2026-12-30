import { Footprints, Globe2, Route } from 'lucide-react';
import type { TourViewMode } from '../types/campus';

interface ModeSwitcherProps {
  mode: TourViewMode;
  onChange: (mode: TourViewMode) => void;
}

export function ModeSwitcher({ mode, onChange }: ModeSwitcherProps) {
  const items: { id: TourViewMode; label: string; Icon: typeof Globe2 }[] = [
    { id: 'overview', label: 'Overview', Icon: Globe2 },
    { id: 'walk', label: 'Walk', Icon: Footprints },
    { id: 'tour', label: 'Tour', Icon: Route },
  ];

  return (
    <nav
      id="modes"
      aria-label="Explore mode"
      className="ref-card fixed bottom-4 left-1/2 -translate-x-1/2 z-20 p-1 flex items-center gap-1"
    >
      {items.map(({ id, label, Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            style={
              active
                ? { backgroundColor: 'var(--action)', color: 'var(--on-action)' }
                : undefined
            }
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-[13.5px] font-semibold cursor-pointer transition-colors ${
              active ? '' : 'hover:bg-[var(--surface-2)]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
