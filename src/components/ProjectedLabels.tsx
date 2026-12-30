import { ZONE_META } from '../data/campus';
import type { CampusZone, ProjectedLabel } from '../types/campus';

interface ProjectedLabelsProps {
  labels: ProjectedLabel[];
  selectedId: string | null;
  activeZone: CampusZone | null;
  isNight: boolean;
  onSelect: (id: string) => void;
}

export function ProjectedLabels({
  labels,
  selectedId,
  activeZone,
  isNight,
  onSelect,
}: ProjectedLabelsProps) {
  return (
    <div id="labels" className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {labels.map((label) => {
        if (!label.visible) return null;
        const isSelected = label.id === selectedId;
        const dimmed = activeZone !== null && label.zone !== activeZone && !isSelected;
        const dotColor = isNight ? ZONE_META[label.zone].hexNight : ZONE_META[label.zone].hexDay;

        return (
          <button
            key={label.id}
            type="button"
            onClick={() => onSelect(label.id)}
            style={{
              transform: `translate(${label.x}px, ${label.y}px) translate(-50%, -100%)`,
              backgroundColor: isSelected ? 'var(--action)' : 'var(--surface)',
              color: isSelected ? 'var(--on-action)' : 'var(--text)',
              opacity: dimmed ? 0.35 : 1,
            }}
            className="pointer-events-auto absolute top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[12px] font-semibold shadow-sm border ref-border whitespace-nowrap cursor-pointer transition-opacity hover:opacity-100"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: isSelected ? 'var(--on-action)' : dotColor,
              }}
            />
            <span>{label.shortName}</span>
          </button>
        );
      })}
    </div>
  );
}
