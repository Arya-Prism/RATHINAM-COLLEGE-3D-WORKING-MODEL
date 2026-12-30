interface BootSplashProps {
  progress: number;
  stage: string;
  visible: boolean;
}

export function BootSplash({ progress, stage, visible }: BootSplashProps) {
  return (
    <div
      id="boot"
      aria-hidden={!visible}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center transition-opacity duration-500 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      style={{ backgroundColor: '#57175f', color: '#fbf9f4' }}
    >
      <div className="max-w-sm w-full space-y-5">
        <div className="space-y-1">
          <h1 className="text-[32px] font-extrabold tracking-[-0.03em] leading-tight">
            Rathinam campus
          </h1>
          <p className="text-[15px] font-medium" style={{ color: '#e6cfe9' }}>
            Eachanari, Coimbatore
          </p>
        </div>

        <div className="space-y-2">
          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(8, progress))}%`,
                backgroundColor: '#f2b319',
              }}
            />
          </div>
          <p className="text-[13px] font-medium" style={{ color: '#ecd9ef' }}>
            {stage}
          </p>
        </div>
      </div>
    </div>
  );
}
