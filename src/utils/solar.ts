export interface SolarPosition {
  /** Sun elevation above horizon in degrees (-90 to +90) */
  altitudeDeg: number;
  /** Sun azimuth clockwise from North in degrees (0=N, 90=E, 180=S, 270=W) */
  azimuthDeg: number;
  /** Sunrise time in minutes from midnight (local Tashkent time, UTC+5) */
  sunriseMin: number;
  /** Sunset time in minutes from midnight (local Tashkent time, UTC+5) */
  sunsetMin: number;
  /** Solar noon in minutes from midnight */
  solarNoonMin: number;
  /** True when sun is above the horizon */
  isDaylight: boolean;
  /** True during golden hour (0° < altitude <= 16°) */
  isGoldenHour: boolean;
  /** Estimated ambient air temperature in Celsius */
  airTempC: number;
  /** Estimated direct sun felt temperature in Celsius */
  sunFeltTempC: number;
  /** Estimated shade felt temperature in Celsius */
  shadeFeltTempC: number;
  /** Normalized UV intensity (0..11) */
  uvIndex: number;
  /** Shadow direction unit vector in map coordinates (+x east, +y south) */
  shadowDirX: number;
  shadowDirY: number;
  /** Shadow length multiplier (meters of shadow per meter of building height) */
  shadowFactor: number;
  /** Uzbek compass label for sun direction */
  compassUz: string;
}

export interface DatePreset {
  id: 'summer' | 'today';
  label: string;
  dateLabel: string;
  dayOfYear: number;
  tempMin: number;
  tempMax: number;
  peakUv: number;
}

export const TASHKENT_LAT = 41.3111;
export const TASHKENT_LNG = 69.2797;
export const TASHKENT_TZ_OFFSET = 5; // UTC+5

export const DATE_PRESETS: Record<'summer' | 'today', DatePreset> = {
  summer: {
    id: 'summer',
    label: 'Yozgi jazirama',
    dateLabel: '15-iyul',
    dayOfYear: 196,
    tempMin: 24,
    tempMax: 41,
    peakUv: 10.6,
  },
  today: {
    id: 'today',
    label: 'Bugun',
    dateLabel: '20-dekabr',
    dayOfYear: 354,
    tempMin: -1,
    tempMax: 8,
    peakUv: 2.1,
  },
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function getCompassUz(azimuthDeg: number): string {
  const dirs = ['Shimol', 'Shimoli-sharq', 'Sharq', 'Janubi-sharq', 'Janub', 'Janubi-g‘arb', 'G‘arb', 'Shimoli-g‘arb'];
  const idx = Math.round((((azimuthDeg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

function getSolarGeometryForDay(dayOfYear: number) {
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = TASHKENT_LAT * DEG2RAD;
  const zenithRad = 90.833 * DEG2RAD;

  const cosHa =
    Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl);
  const clampedCosHa = Math.max(-1, Math.min(1, cosHa));
  const haDeg = Math.acos(clampedCosHa) * RAD2DEG;

  const solarNoonMin = 720 - 4 * TASHKENT_LNG - eqTime + TASHKENT_TZ_OFFSET * 60;
  const sunriseMin = solarNoonMin - 4 * haDeg;
  const sunsetMin = solarNoonMin + 4 * haDeg;

  return { eqTime, decl, latRad, solarNoonMin, sunriseMin, sunsetMin };
}

export function calculateSolarPosition(
  minutesFromMidnight: number,
  presetId: 'summer' | 'today' = 'summer'
): SolarPosition {
  const preset = DATE_PRESETS[presetId];
  const { eqTime, decl, latRad, solarNoonMin, sunriseMin, sunsetMin } = getSolarGeometryForDay(
    preset.dayOfYear
  );

  const timeOffset = eqTime + 4 * TASHKENT_LNG - 60 * TASHKENT_TZ_OFFSET;
  const trueSolarTime = minutesFromMidnight + timeOffset;
  let hourAngleDeg = trueSolarTime / 4 - 180;
  if (hourAngleDeg < -180) hourAngleDeg += 360;
  if (hourAngleDeg > 180) hourAngleDeg -= 360;
  const haRad = hourAngleDeg * DEG2RAD;

  const cosZenith =
    Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad);
  const clampedCosZenith = Math.max(-1, Math.min(1, cosZenith));
  const zenithRad = Math.acos(clampedCosZenith);
  const altitudeDeg = 90 - zenithRad * RAD2DEG;

  const sinZenith = Math.sin(zenithRad);
  let azimuthDeg = 180;
  if (sinZenith > 0.0001) {
    const cosAz = (Math.sin(decl) - Math.sin(latRad) * Math.cos(zenithRad)) / (Math.cos(latRad) * sinZenith);
    const clampedCosAz = Math.max(-1, Math.min(1, cosAz));
    const azRad = Math.acos(clampedCosAz);
    azimuthDeg = hourAngleDeg > 0 ? 360 - azRad * RAD2DEG : azRad * RAD2DEG;
  }

  const isDaylight = altitudeDeg > 0;
  const isGoldenHour = altitudeDeg > 0 && altitudeDeg <= 16;

  // Sun vector in map coords (+x east, +y south) points FROM origin TOWARD sun:
  // East = sin(az), South = -cos(az)
  // Shadow points OPPOSITE the sun vector:
  const azRadMap = azimuthDeg * DEG2RAD;
  const shadowDirX = -Math.sin(azRadMap);
  const shadowDirY = Math.cos(azRadMap);

  // Cap shadow factor so sunset shadows stay readable and dramatic without filling the whole map
  const shadowFactor = isDaylight
    ? Math.min(4.2, 1 / Math.max(0.22, Math.tan(altitudeDeg * DEG2RAD)))
    : 0;

  // Diurnal temperature curve peaking ~15:30 local time
  const hour = minutesFromMidnight / 60;
  const tempPhase = Math.sin(((hour - 9.2) / 24) * Math.PI * 2);
  const normalizedTemp = Math.max(0, Math.min(1, (tempPhase + 1) / 2));
  const airTempC = Math.round(preset.tempMin + (preset.tempMax - preset.tempMin) * normalizedTemp);

  const sinAlt = Math.max(0, Math.sin(altitudeDeg * DEG2RAD));
  const solarHeatGain = isDaylight ? Math.round((presetId === 'summer' ? 7 : 3) * Math.pow(sinAlt, 0.7)) : 0;
  const shadeCooling = presetId === 'summer' ? 5 : 1;

  const sunFeltTempC = airTempC + solarHeatGain;
  const shadeFeltTempC = Math.max(preset.tempMin, airTempC - shadeCooling + Math.round(solarHeatGain * 0.15));
  const uvIndex = isDaylight ? Number((preset.peakUv * Math.pow(sinAlt, 1.35)).toFixed(1)) : 0;

  return {
    altitudeDeg,
    azimuthDeg,
    sunriseMin,
    sunsetMin,
    solarNoonMin,
    isDaylight,
    isGoldenHour,
    airTempC,
    sunFeltTempC,
    shadeFeltTempC,
    uvIndex,
    shadowDirX,
    shadowDirY,
    shadowFactor,
    compassUz: getCompassUz(azimuthDeg),
  };
}

export function formatMinutesHHMM(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
