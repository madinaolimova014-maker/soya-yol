import { Pause, Play, Sunset } from 'lucide-react';
import { DATE_PRESETS, SolarPosition, formatMinutesHHMM } from '../utils/solar';
import { SunDialArc } from './SunDialArc';

interface TimeSliderBarProps {
  currentMin: number;
  datePreset: 'summer' | 'today';
  solar: SolarPosition;
  isPlaying: boolean;
  onChangeTime: (minutes: number) => void;
  onTogglePlay: () => void;
  onChangeDatePreset: (preset: 'summer' | 'today') => void;
}

const SLIDER_MIN = 5 * 60; // 05:00
const SLIDER_MAX = 21 * 60; // 21:00

export function TimeSliderBar({
  currentMin,
  datePreset,
  solar,
  isPlaying,
  onChangeTime,
  onTogglePlay,
  onChangeDatePreset,
}: TimeSliderBarProps) {
  const pct = ((currentMin - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100;
  const sunsetPct = Math.max(
    0,
    Math.min(100, ((solar.sunsetMin - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100)
  );
  const sunrisePct = Math.max(
    0,
    Math.min(100, ((solar.sunriseMin - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100)
  );

  const trackBg = `linear-gradient(90deg, #dbe2db 0%, #dbe2db ${sunrisePct.toFixed(1)}%, #f59e0b ${pct.toFixed(1)}%, #efe3c8 ${sunsetPct.toFixed(1)}%, #cfd6d2 ${sunsetPct.toFixed(1)}%, #cfd6d2 100%)`;

  return (
    <div className="absolute bottom-[262px] lg:bottom-4 left-3 right-3 lg:left-4 lg:right-4 z-20 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-3xl bg-white/95 backdrop-blur-md border border-[#dde3db] rounded-2xl px-4 py-3 shadow-[0_8px_28px_rgba(20,32,28,0.10)] flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        {/* Left: Play + Clock + Solar Arc */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            className="w-10 h-10 rounded-xl bg-[#14201c] hover:bg-[#243630] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={isPlaying ? 'To‘xtatish' : 'Kun davomida quyosh harakatini ko‘rish'}
            title={isPlaying ? 'To‘xtatish' : 'Quyosh harakatini o‘ynatish'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <div>
            <div className="font-mono-tabular text-lg font-bold text-[#14201c] leading-none">
              {formatMinutesHHMM(currentMin)}
            </div>
            <div className="text-[11px] text-[#5c6a64] mt-1 tabular-nums whitespace-nowrap">
              {solar.airTempC}°C
              <span className="mx-1.5 text-[#c5ccc4]" aria-hidden="true">·</span>
              {solar.isDaylight ? `UV ${solar.uvIndex}` : 'Tun'}
            </div>
          </div>

          <div className="hidden md:block">
            <SunDialArc solar={solar} currentMin={currentMin} />
          </div>
        </div>

        {/* Center: Smooth Time Slider */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[11px] text-[#5c6a64] mb-1.5 tabular-nums">
            <span>Chiqishi {formatMinutesHHMM(solar.sunriseMin)}</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#b45309]">
              <Sunset className="w-3.5 h-3.5" />
              Botishi {formatMinutesHHMM(solar.sunsetMin)}
            </span>
          </div>
          <input
            type="range"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step={5}
            value={currentMin}
            onChange={(e) => onChangeTime(Number(e.target.value))}
            className="solar-slider"
            style={{ background: trackBg }}
            aria-label="Kun vaqtini tanlash"
          />
          <div className="hidden sm:flex justify-between text-[10px] font-mono-tabular text-[#7d8a84] mt-1">
            <span>05:00</span>
            <span>09:00</span>
            <span>12:30</span>
            <span>16:00</span>
            <span>19:00</span>
            <span>21:00</span>
          </div>
        </div>

        {/* Right: Season/Date switch (Yoz vs Bugun) */}
        <div className="flex sm:flex-col gap-1 shrink-0 bg-[#f2f4f0] p-1 rounded-xl">
          {(['summer', 'today'] as const).map((id) => {
            const preset = DATE_PRESETS[id];
            const active = datePreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeDatePreset(id)}
                className={`flex-1 sm:flex-none px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#14201c] shadow-sm'
                    : 'text-[#5b6963] hover:text-[#14201c]'
                }`}
              >
                {preset.dateLabel}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
