import { Keyboard, MapPin, X } from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/campus';

interface AboutModalProps {
  onClose: () => void;
}

export function AboutModal({ onClose }: AboutModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About Rathinam campus map"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="ref-card w-full max-w-xl max-h-[88dvh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b ref-border">
          <div>
            <h2 className="text-[19px] font-bold leading-tight">
              About Rathinam campus in 3D
            </h2>
            <p className="text-[12.5px] ref-muted flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--action)' }} />
              <span>Pollachi Main Road (NH-209), Eachanari, Coimbatore</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="ref-quiet-btn w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto campus-scroll space-y-4 text-[14px] leading-relaxed">
          <div className="rounded-[10px] overflow-hidden aspect-[16/9] border ref-border">
            <img
              src={CAMPUS_IMAGES.aerial}
              alt="Illustrative aerial concept of Rathinam Technical Campus"
              className="w-full h-full object-cover block"
            />
          </div>

          <section className="space-y-1.5">
            <h3 className="text-[14px] font-bold">Campus context</h3>
            <p className="ref-muted text-[13.5px]">
              Rathinam Technical Campus sits inside the integrated 70+ acre Rathinam Techzone Campus in Eachanari, Coimbatore. Publicly documented areas are grouped into four colour-coded zones: <strong style={{ color: 'var(--learn)' }}>Learn</strong> (academic blocks, administration, central library), <strong style={{ color: 'var(--work)' }}>Work</strong> (AICTE IDEA Lab, workshops, IT Park / SEZ), <strong style={{ color: 'var(--live)' }}>Live</strong> (hostels and food court), and <strong style={{ color: 'var(--play)' }}>Play</strong> (auditorium, sports turf &amp; pool, arrival plazas).
            </p>
          </section>

          <section className="space-y-1.5 pt-3 border-t ref-border">
            <h3 className="text-[14px] font-bold">Approximate 3D model</h3>
            <p className="ref-muted text-[13.5px]">
              Exact CAD survey drawings and measured elevations are not published. Building footprints, heights, road distances, and interior preview images are editable approximations compressed for comfortable interactive exploration. Click any building and choose <em>Edit layout</em> to adjust its dimensions or export JSON.
            </p>
          </section>

          <section className="space-y-2 pt-3 border-t ref-border">
            <h3 className="text-[14px] font-bold flex items-center gap-1.5">
              <Keyboard className="w-4 h-4" style={{ color: 'var(--action)' }} />
              <span>Shortcuts</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12.5px]">
              {[
                ['/', 'Focus search'],
                ['Drag / Scroll', 'Orbit, pan, and zoom'],
                ['WASD / Arrows', 'Walk in Walk mode'],
                ['Shift', 'Run faster in Walk mode'],
                ['R', 'Reset Overview camera'],
                ['Esc', 'Close card or modal'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="ref-surface-2 rounded-[9px] px-3 py-2 flex items-center justify-between gap-2 border ref-border"
                >
                  <kbd className="font-bold tabular-nums" style={{ color: 'var(--action)' }}>
                    {key}
                  </kbd>
                  <span className="ref-muted text-right">{desc}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
