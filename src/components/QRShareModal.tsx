import { Check, Copy, Download, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CampusBuilding } from '../types/campus';
import { generateQRMatrix } from '../utils/qr';

interface QRShareModalProps {
  building: CampusBuilding;
  onClose: () => void;
}

export function QRShareModal({ building, onClose }: QRShareModalProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    const base = window.location.origin + window.location.pathname;
    return `${base}?building=${encodeURIComponent(building.id)}`;
  }, [building.id]);

  const qr = useMemo(() => generateQRMatrix(shareUrl), [shareUrl]);
  const quiet = 3;
  const viewSize = qr.size + quiet * 2;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSvg = () => {
    const rects: string[] = [];
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          rects.push(
            `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#251a2b"/>`,
          );
        }
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewSize} ${viewSize}" width="512" height="512"><rect width="${viewSize}" height="${viewSize}" fill="#ffffff"/>${rects.join('')}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rathinam-${building.id}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`QR location share for ${building.name}`}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="ref-card w-full max-w-sm p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold leading-tight">QR location link</h2>
            <p className="text-[12.5px] ref-muted mt-0.5">
              Scan to open {building.shortName} directly in 3D
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR share dialog"
            className="ref-quiet-btn w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white rounded-[10px] p-4 flex items-center justify-center border ref-border">
          <svg
            viewBox={`0 0 ${viewSize} ${viewSize}`}
            className="w-48 h-48"
            shapeRendering="crispEdges"
            role="img"
            aria-label={`QR code linking to ${building.name}`}
          >
            <rect width={viewSize} height={viewSize} fill="#ffffff" />
            {qr.modules.map((row, r) =>
              row.map((dark, c) =>
                dark ? (
                  <rect
                    key={`${r}-${c}`}
                    x={c + quiet}
                    y={r + quiet}
                    width={1}
                    height={1}
                    fill="#251a2b"
                  />
                ) : null,
              ),
            )}
          </svg>
        </div>

        <div className="ref-surface-2 text-[12px] tabular-nums rounded-[9px] px-3 py-2 border ref-border truncate">
          {shareUrl}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="ref-action-btn h-9 rounded-[9px] font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="ref-quiet-btn h-9 rounded-[9px] font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Save SVG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
