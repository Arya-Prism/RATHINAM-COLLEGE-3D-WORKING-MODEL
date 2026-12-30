import { Download, RotateCcw, X } from 'lucide-react';
import type { BuildingTransform, CampusBuilding } from '../types/campus';

interface CampusEditorModalProps {
  building: CampusBuilding;
  allBuildings: CampusBuilding[];
  onChangeTransform: (buildingId: string, next: BuildingTransform) => void;
  onResetAll: () => void;
  onClose: () => void;
}

export function CampusEditorModal({
  building,
  allBuildings,
  onChangeTransform,
  onResetAll,
  onClose,
}: CampusEditorModalProps) {
  const t = building.transform;

  const updateField = (key: keyof BuildingTransform, value: number) => {
    onChangeTransform(building.id, {
      ...t,
      [key]: value,
    });
  };

  const handleExportJson = () => {
    const payload = allBuildings.map((b) => ({
      id: b.id,
      name: b.name,
      transform: b.transform,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rathinam-campus-layout.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const slider = (
    key: 'x' | 'z' | 'width' | 'depth' | 'height',
    label: string,
    min: number,
    max: number,
    step = 0.5,
  ) => (
    <div key={key} className="space-y-1">
      <div className="flex items-center justify-between text-[12.5px]">
        <label htmlFor={`edit-${key}`} className="font-semibold">
          {label}
        </label>
        <span className="tabular-nums font-bold" style={{ color: 'var(--action)' }}>
          {t[key].toFixed(1)} m
        </span>
      </div>
      <input
        id={`edit-${key}`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={t[key]}
        onChange={(e) => updateField(key, parseFloat(e.target.value))}
        className="w-full cursor-pointer accent-[#6d2077]"
      />
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit approximate layout for ${building.shortName}`}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="ref-card w-full max-w-md p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold leading-tight">Edit building layout</h2>
            <p className="text-[12.5px] ref-muted mt-0.5">
              {building.shortName} · Changes update the 3D scene live
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close layout editor"
            className="ref-quiet-btn w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {slider('x', 'East–West Position (X)', -70, 70)}
          {slider('z', 'North–South Position (Z)', -60, 62)}
          {slider('width', 'Width', 6, 48)}
          {slider('depth', 'Depth', 6, 36)}
          {slider('height', 'Height', 4, 34)}
        </div>

        <p className="text-[12px] ref-muted leading-relaxed pt-2 border-t ref-border">
          Exact CAD survey measurements are not bundled, so you can tune building coordinates and dimensions interactively and export the JSON layout.
        </p>

        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
          <button
            type="button"
            onClick={onResetAll}
            className="ref-quiet-btn h-9 px-3 rounded-[9px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="ref-quiet-btn h-9 px-3 rounded-[9px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ref-action-btn h-9 px-4 rounded-[9px] font-semibold text-[12.5px] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
