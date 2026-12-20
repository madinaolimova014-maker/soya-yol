import { SolarPosition } from '../utils/solar';

interface SunDialArcProps {
  solar: SolarPosition;
  currentMin: number;
}

export function SunDialArc({ solar, currentMin }: SunDialArcProps) {
  const width = 92;
  const height = 42;
  const cx = width / 2;
  const cy = 36;
  const r = 30;

  const daySpan = Math.max(1, solar.sunsetMin - solar.sunriseMin);
  const progress = Math.max(0, Math.min(1, (currentMin - solar.sunriseMin) / daySpan));
  const angleRad = Math.PI - progress * Math.PI; // PI (left/sunrise) -> 0 (right/sunset)

  const sunX = cx + r * Math.cos(angleRad);
  const sunY = cy - r * Math.sin(angleRad);

  const pathFull = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
  const pathElapsed = solar.isDaylight
    ? `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}`
    : currentMin >= solar.sunsetMin
      ? pathFull
      : '';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-label="Quyosh yo'nalishi yoyi"
    >
      {/* Horizon line */}
      <line x1={8} y1={cy} x2={width - 8} y2={cy} stroke="#d4dad3" strokeWidth={1.5} strokeLinecap="round" />

      {/* Future path dashed */}
      <path d={pathFull} fill="none" stroke="#dce1db" strokeWidth={2} strokeDasharray="3 3" />

      {/* Elapsed solar arc */}
      {pathElapsed && (
        <path
          d={pathElapsed}
          fill="none"
          stroke={solar.isGoldenHour ? '#d97706' : '#0d6e52'}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      )}

      {/* Horizon sunrise/sunset ticks */}
      <circle cx={cx - r} cy={cy} r={2} fill="#9aa49e" />
      <circle cx={cx + r} cy={cy} r={2} fill="#9aa49e" />

      {/* Sun marker */}
      {solar.isDaylight ? (
        <g transform={`translate(${sunX.toFixed(1)}, ${sunY.toFixed(1)})`}>
          <circle
            r={8}
            fill={solar.isGoldenHour ? 'rgba(217, 119, 6, 0.24)' : 'rgba(245, 158, 11, 0.22)'}
          />
          <circle r={4.5} fill={solar.isGoldenHour ? '#d97706' : '#f59e0b'} stroke="#fff" strokeWidth={1.4} />
        </g>
      ) : (
        <g transform={`translate(${cx}, ${cy + 2})`}>
          <circle r={3.5} fill="#475569" stroke="#fff" strokeWidth={1.2} />
        </g>
      )}
    </svg>
  );
}
