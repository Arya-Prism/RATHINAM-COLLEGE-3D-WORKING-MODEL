import { Cloud, CloudFog, CloudRain, MapPin, Moon, Sun, Thermometer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  estimateCoimbatoreTemp,
  formatHour,
  getCoimbatoreDateLabel,
  getCoimbatoreHour,
  isNightHour,
} from '../data/campus';
import type { DetailMode, SkyState, WeatherMode } from '../types/campus';

interface SkyControlsProps {
  sky: SkyState;
  onChange: (next: SkyState) => void;
}

const WEATHER_LABELS: Record<WeatherMode, string> = {
  clear: 'Clear',
  cloudy: 'Cloudy',
  rain: 'Rain',
  mist: 'Mist',
};

const OPEN_METEO_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=10.9317&longitude=76.9749&current=temperature_2m,weather_code&timezone=Asia%2FKolkata';

function mapWmoToWeather(code: number): WeatherMode {
  if (code >= 51) return 'rain';
  if (code === 45 || code === 48) return 'mist';
  if (code >= 2) return 'cloudy';
  return 'clear';
}

export function SkyControls({ sky, onChange }: SkyControlsProps) {
  const [open, setOpen] = useState(false);
  const [dateLabel, setDateLabel] = useState(() => getCoimbatoreDateLabel());
  const [liveTempC, setLiveTempC] = useState<number | null>(null);
  const [liveCondition, setLiveCondition] = useState<WeatherMode | null>(null);
  const [useLiveTime, setUseLiveTime] = useState(false);
  const night = isNightHour(sky.hour);

  // Fetch current live temperature for Eachanari, Coimbatore (no API key needed)
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    fetch(OPEN_METEO_URL, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.current) return;
        const temp = Number(data.current.temperature_2m);
        if (Number.isFinite(temp)) setLiveTempC(Math.round(temp));
        const code = Number(data.current.weather_code);
        if (Number.isFinite(code)) setLiveCondition(mapWmoToWeather(code));
      })
      .catch(() => {
        // Offline or blocked: fall back smoothly to Coimbatore diurnal temperature model
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // Keep date label fresh (and tick time if following live Coimbatore clock)
  useEffect(() => {
    const id = window.setInterval(() => {
      setDateLabel(getCoimbatoreDateLabel());
      if (useLiveTime) {
        onChange({ ...sky, hour: getCoimbatoreHour() });
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, [useLiveTime, sky, onChange]);

  const displayedTempC =
    liveTempC !== null && !useLiveTime && sky.weather === (liveCondition ?? sky.weather)
      ? liveTempC
      : liveTempC !== null && useLiveTime
        ? liveTempC
        : estimateCoimbatoreTemp(sky.hour, sky.weather);

  const WeatherIcon =
    sky.weather === 'rain'
      ? CloudRain
      : sky.weather === 'cloudy'
        ? Cloud
        : sky.weather === 'mist'
          ? CloudFog
          : night
            ? Moon
            : Sun;

  return (
    <div className="flex flex-col-reverse sm:flex-col items-end gap-2">
      {/* Google Maps-style Date, Time & Temperature Pill */}
      <button
        id="sky"
        type="button"
        aria-expanded={open}
        aria-label={`Coimbatore weather ${displayedTempC} degrees Celsius, ${dateLabel}, ${formatHour(sky.hour)}, ${WEATHER_LABELS[sky.weather]}`}
        onClick={() => setOpen((v) => !v)}
        className="ref-card flex items-center gap-2 px-3 py-2 text-[12.5px] font-semibold cursor-pointer hover:opacity-95 tabular-nums whitespace-nowrap"
      >
        <span className="flex items-center gap-1.5">
          <WeatherIcon className="w-4 h-4 shrink-0" style={{ color: 'var(--action)' }} />
          <span className="font-bold">{displayedTempC}°C</span>
        </span>
        <span className="h-3.5 w-px opacity-25" style={{ backgroundColor: 'currentColor' }} />
        <span className="ref-muted font-medium">{dateLabel}</span>
        <span className="opacity-40">·</span>
        <span className="font-bold">{formatHour(sky.hour)}</span>
      </button>

      {/* Expanded Date, Time, Temperature & Sky Control Card */}
      {open && (
        <div
          id="skybox"
          className="ref-card w-[238px] p-3.5 space-y-3 text-[13px]"
          role="dialog"
          aria-label="Time of day and weather"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-[13.5px]">Weather & time</span>
            <button
              type="button"
              aria-label="Close sky controls"
              onClick={() => setOpen(false)}
              className="ref-quiet-btn w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Live Location Summary Header */}
          <div className="ref-surface-2 rounded-[10px] px-2.5 py-2 border ref-border flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-semibold ref-muted">
                <MapPin className="w-3 h-3 shrink-0" style={{ color: 'var(--action)' }} />
                <span className="truncate">Eachanari, Coimbatore</span>
              </div>
              <div className="text-[12px] font-semibold mt-0.5 tabular-nums">
                {dateLabel} · {WEATHER_LABELS[sky.weather]}
              </div>
            </div>
            <div className="flex items-center gap-0.5 font-bold text-[16px] tabular-nums shrink-0">
              <Thermometer className="w-3.5 h-3.5 ref-muted" />
              <span>{displayedTempC}°</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <label htmlFor="sky-hour" className="font-semibold ref-muted">
                Time of day
              </label>
              <span className="font-bold tabular-nums">{formatHour(sky.hour)}</span>
            </div>
            <input
              id="sky-hour"
              type="range"
              min={0}
              max={24}
              step={0.25}
              value={sky.hour}
              onChange={(e) => {
                setUseLiveTime(false);
                onChange({ ...sky, hour: Number(e.target.value) });
              }}
              className="w-full cursor-pointer accent-[#6d2077]"
            />
            <button
              type="button"
              onClick={() => {
                setUseLiveTime(true);
                setDateLabel(getCoimbatoreDateLabel());
                onChange({
                  ...sky,
                  hour: getCoimbatoreHour(),
                  weather: liveCondition ?? sky.weather,
                });
              }}
              className="ref-quiet-btn w-full py-1.5 px-2 rounded-[8px] text-[12px] font-semibold cursor-pointer"
            >
              Use live Coimbatore time & weather
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="sky-weather" className="text-[12px] font-semibold ref-muted block">
              Weather
            </label>
            <select
              id="sky-weather"
              value={sky.weather}
              onChange={(e) => {
                setUseLiveTime(false);
                onChange({ ...sky, weather: e.target.value as WeatherMode });
              }}
              className="ref-surface-2 w-full rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium border ref-border cursor-pointer"
            >
              <option value="clear">Clear</option>
              <option value="cloudy">Cloudy</option>
              <option value="rain">Rain</option>
              <option value="mist">Mist</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="sky-detail" className="text-[12px] font-semibold ref-muted block">
              Detail
            </label>
            <select
              id="sky-detail"
              value={sky.detail}
              onChange={(e) =>
                onChange({ ...sky, detail: e.target.value as DetailMode })
              }
              className="ref-surface-2 w-full rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium border ref-border cursor-pointer"
            >
              <option value="auto">Automatic</option>
              <option value="high">High</option>
              <option value="low">Low</option>
            </select>
          </div>
          <p className="text-[10.5px] ref-muted text-center">
            {liveTempC !== null ? 'Live Open-Meteo reading' : 'Estimated Coimbatore weather'}
          </p>
        </div>
      )}
    </div>
  );
}
