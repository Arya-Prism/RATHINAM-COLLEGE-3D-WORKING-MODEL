import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { ComputedRoute, TourStop } from '../types/campus';

interface GuideBannerProps {
  mode: 'tour' | 'route';
  tourStop?: TourStop;
  tourIndex?: number;
  tourCount?: number;
  tourPaused?: boolean;
  route?: ComputedRoute;
  routeStepIndex?: number;
  onPrev: () => void;
  onNext: () => void;
  onTogglePause?: () => void;
  onEnd: () => void;
}

export function GuideBanner({
  mode,
  tourStop,
  tourIndex = 0,
  tourCount = 1,
  tourPaused = false,
  route,
  routeStepIndex = 0,
  onPrev,
  onNext,
  onTogglePause,
  onEnd,
}: GuideBannerProps) {
  const isTour = mode === 'tour' && tourStop;
  const activeStep = route?.steps[routeStepIndex];

  if (!isTour && (!route || !activeStep)) return null;

  const title = isTour ? tourStop.title : activeStep!.instruction;
  const subtitle = isTour
    ? `Stop ${tourIndex + 1} of ${tourCount} · ${tourStop.narration}`
    : `${activeStep!.distanceMeters}m step · Total ${route!.totalDistanceMeters}m (~${route!.estimatedWalkMinutes} min)`;

  return (
    <div
      id="guide"
      role="status"
      aria-live="polite"
      className="ref-card fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100vw-24px)] sm:w-[440px] max-w-[calc(100vw-24px)] px-3.5 py-2.5 flex items-center gap-3"
    >
      {/* Directional badge */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: 'var(--action)', color: 'var(--on-action)' }}
      >
        {isTour ? (
          <span className="text-[13px] font-bold tabular-nums">{tourIndex + 1}</span>
        ) : (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        )}
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <div id="guide1" className="text-[14px] font-bold leading-snug truncate">
          {title}
        </div>
        <div id="guide2" className="ref-muted text-[12px] leading-snug line-clamp-2">
          {subtitle}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          aria-label="Previous step"
          onClick={onPrev}
          className="ref-quiet-btn w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {isTour && onTogglePause && (
          <button
            type="button"
            aria-label={tourPaused ? 'Resume tour' : 'Pause tour'}
            onClick={onTogglePause}
            className="ref-quiet-btn w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
          >
            {tourPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        )}
        <button
          type="button"
          aria-label="Next step"
          onClick={onNext}
          className="ref-quiet-btn w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="End guide"
          onClick={onEnd}
          className="ref-quiet-btn w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
