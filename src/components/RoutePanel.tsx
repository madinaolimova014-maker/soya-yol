import { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Bike,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Coffee,
  Droplets,
  Footprints,
  Layers,
  MapPin,
  Navigation,
  ShieldCheck,
  Sun,
  TrainFront,
  Trees,
  User,
} from 'lucide-react';
import { AuthSession } from '../utils/authStore';
import {
  COOLING_SPOT_META,
  CoolingSpotType,
  DEMO_PRESETS,
  DemoPreset,
  LANDMARK_NODES,
} from '../data/tashkentData';
import {
  ComputedRoute,
  TravelMode,
  formatDistance,
} from '../utils/routing';
import { SolarPosition } from '../utils/solar';

interface RoutePanelProps {
  fromId: string;
  toId: string;
  mode: TravelMode;
  solar: SolarPosition;
  shadedRoute: ComputedRoute | null;
  fastestRoute: ComputedRoute | null;
  selectedRouteId: 'shaded' | 'fastest';
  activeStepIndex: number | null;
  mapPickMode: 'none' | 'from' | 'to';
  showCoolingSpots: boolean;
  activeSpotTypes: Record<CoolingSpotType, boolean>;
  showShadeOverlay: boolean;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onSwap: () => void;
  onChangeMode: (mode: TravelMode) => void;
  onSelectPreset: (preset: DemoPreset) => void;
  onSelectRouteId: (id: 'shaded' | 'fastest') => void;
  onToggleMapPick: (target: 'from' | 'to') => void;
  onToggleCoolingSpots: () => void;
  onToggleSpotType: (type: CoolingSpotType) => void;
  onToggleShadeOverlay: () => void;
  onStartNavigation: () => void;
  onStopNavigation: () => void;
  onSelectStep: (idx: number) => void;
  session: AuthSession | null;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

function shadeSourceLabel(source: 'daraxt' | 'bino' | 'aralash' | 'quyosh') {
  switch (source) {
    case 'daraxt':
      return 'Daraxt soyasi';
    case 'bino':
      return 'Bino soyasi';
    case 'aralash':
      return 'Bino va daraxt soyasi';
    default:
      return 'Ochiq quyosh';
  }
}

function getSpotMiniIcon(type: CoolingSpotType) {
  switch (type) {
    case 'park':
      return <Trees className="w-3.5 h-3.5" />;
    case 'fountain':
      return <Droplets className="w-3.5 h-3.5" />;
    case 'cafe':
      return <Coffee className="w-3.5 h-3.5" />;
    case 'metro':
      return <TrainFront className="w-3.5 h-3.5" />;
  }
}

export function RoutePanel({
  fromId,
  toId,
  mode,
  solar,
  shadedRoute,
  fastestRoute,
  selectedRouteId,
  activeStepIndex,
  mapPickMode,
  showCoolingSpots,
  activeSpotTypes,
  showShadeOverlay,
  onChangeFrom,
  onChangeTo,
  onSwap,
  onChangeMode,
  onSelectPreset,
  onSelectRouteId,
  onToggleMapPick,
  onToggleCoolingSpots,
  onToggleSpotType,
  onToggleShadeOverlay,
  onStartNavigation,
  onStopNavigation,
  onSelectStep,
  session,
  onOpenAuth,
  onOpenAdmin,
  onLogout,
}: RoutePanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const activeRoute = selectedRouteId === 'shaded' ? shadedRoute : fastestRoute;
  const routesDiffer =
    shadedRoute &&
    fastestRoute &&
    shadedRoute.nodeIds.join(',') !== fastestRoute.nodeIds.join(',');

  const extraMinutes =
    shadedRoute && fastestRoute ? Math.max(0, shadedRoute.durationMin - fastestRoute.durationMin) : 0;
  const shadeGain =
    shadedRoute && fastestRoute ? Math.max(0, shadedRoute.shadePercent - fastestRoute.shadePercent) : 0;
  const tempGain =
    shadedRoute && fastestRoute ? Math.max(0, fastestRoute.feltTempC - shadedRoute.feltTempC) : 0;

  const isNavigating = activeStepIndex !== null && activeRoute !== null;

  return (
    <aside
      className={`
        fixed lg:static z-30 left-0 right-0 bottom-0
        lg:w-[392px] lg:shrink-0 lg:h-full
        bg-white border-t lg:border-t-0 lg:border-r border-[#e0e5de]
        rounded-t-3xl lg:rounded-none shadow-[0_-8px_28px_rgba(20,32,28,0.08)] lg:shadow-none
        flex flex-col transition-transform duration-200 ease-out
        ${mobileExpanded ? 'max-h-[82vh]' : 'max-h-[250px] lg:max-h-full'}
      `}
    >
      {/* Mobile sheet grabber */}
      <button
        type="button"
        onClick={() => setMobileExpanded((v) => !v)}
        className="lg:hidden flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium text-[#5e6b66] border-b border-[#eff2ee] cursor-pointer"
        aria-label={mobileExpanded ? 'Panelni yig‘ish' : 'Panelni ochish'}
      >
        <span className="w-9 h-1 rounded-full bg-[#cfd6cf] absolute top-2" />
        <span className="mt-2 flex items-center gap-1">
          {mobileExpanded ? 'Xaritani ko‘rish' : 'Marshrut va salqin nuqtalar'}
          {mobileExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </span>
      </button>

      {/* Desktop brand header (Single-line clean top zone) */}
      <div className="hidden lg:flex items-center justify-between px-6 py-4 border-b border-[#eaeee9]">
        <a
          href="#top"
          onClick={(e) => e.preventDefault()}
          className="font-display text-xl font-extrabold tracking-tight text-[#14201c] whitespace-nowrap shrink-0 flex items-center gap-2.5"
        >
          <span className="w-8 h-8 rounded-xl bg-[#0d6e52] text-white flex items-center justify-center shrink-0">
            <Trees className="w-4 h-4" />
          </span>
          Soya Yo‘l
        </a>
        {session?.role === 'admin' ? (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="h-8 px-3 rounded-lg bg-[#0d6e52] hover:bg-[#09553f] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin panel
          </button>
        ) : session?.role === 'customer' ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-[#2f3f39] max-w-[96px] truncate">
              {session.name}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="h-8 px-2.5 rounded-lg bg-[#f2f4f0] hover:bg-[#e6eae4] text-xs font-medium text-[#4a5953] cursor-pointer whitespace-nowrap"
            >
              Chiqish
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="h-8 px-3 rounded-lg bg-[#f2f4f0] hover:bg-[#e6f3ee] text-xs font-semibold text-[#14201c] hover:text-[#0d6e52] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            Kirish
          </button>
        )}
      </div>

      {/* Main scrollable body */}
      <div className="flex-1 overflow-y-auto panel-scroll px-5 lg:px-6 py-4 lg:py-5 space-y-5">
        {isNavigating && activeRoute ? (
          /* Turn-by-turn active shade navigation view */
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onStopNavigation}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d6e52] hover:text-[#09553f] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Solishtirishga qaytish
              </button>
              <span className="text-xs text-[#5e6b66] font-mono-tabular">
                {activeStepIndex + 1} / {activeRoute.steps.length}
              </span>
            </div>

            <div className="bg-[#f4f7f5] rounded-2xl p-4">
              <div className="text-xs font-medium text-[#4a5c55]">{activeRoute.label}</div>
              <div className="font-display text-2xl font-bold text-[#14201c] tabular-nums mt-0.5">
                {activeRoute.durationMin} daqiqa
              </div>
              <div className="text-xs text-[#4a5c55] mt-1 tabular-nums flex items-center gap-1.5">
                <span>{formatDistance(activeRoute.distanceM)}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#0d6e52] font-semibold">{activeRoute.shadePercent}% soya</span>
                <span aria-hidden="true">·</span>
                <span>~{activeRoute.feltTempC}°C</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#3f4e48] mb-2">Yo‘l bosqichlari</div>
              {activeRoute.steps.map((step, idx) => {
                const isCurrent = idx === activeStepIndex;
                const isShaded = step.shadePercent >= 50;
                return (
                  <button
                    key={`${step.edgeId}-${idx}`}
                    type="button"
                    onClick={() => onSelectStep(idx)}
                    className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                      isCurrent
                        ? 'bg-[#e8f3ee] text-[#14201c]'
                        : 'hover:bg-[#f6f8f5] text-[#35443e]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{step.streetName}</div>
                      <div className="text-xs text-[#5b6963] mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap">
                        <span>{formatDistance(step.distanceM)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{step.durationMin} daq</span>
                        <span aria-hidden="true">·</span>
                        <span className={isShaded ? 'text-[#0d6e52] font-medium' : 'text-[#b45309] font-medium'}>
                          {shadeSourceLabel(step.shadeSource)}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-xs font-semibold shrink-0 mt-0.5 ${
                        isShaded ? 'text-[#0d6e52]' : 'text-[#b45309]'
                      }`}
                    >
                      {step.shadePercent}%
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={activeStepIndex === 0}
                onClick={() => onSelectStep(Math.max(0, activeStepIndex - 1))}
                className="flex-1 h-11 rounded-xl border border-[#dce2da] text-sm font-semibold text-[#14201c] hover:bg-[#f4f6f3] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Oldingi
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeStepIndex + 1 < activeRoute.steps.length) {
                    onSelectStep(activeStepIndex + 1);
                  } else {
                    onStopNavigation();
                  }
                }}
                className="flex-1 h-11 rounded-xl bg-[#0d6e52] hover:bg-[#09553f] text-white text-sm font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {activeStepIndex + 1 < activeRoute.steps.length ? (
                  <>
                    Keyingi qadam
                    <ChevronRight className="w-4 h-4" />
                  </>
                ) : (
                  'Manzilga yetdik'
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Standard Yandex Go–style route planning & comparison view */
          <>
            {/* Travel mode segmented switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#f2f4f0] rounded-xl">
              <button
                type="button"
                onClick={() => onChangeMode('walk')}
                className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'walk'
                    ? 'bg-white text-[#14201c] shadow-sm'
                    : 'text-[#5b6963] hover:text-[#14201c]'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                Piyoda
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('bike')}
                className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'bike'
                    ? 'bg-white text-[#14201c] shadow-sm'
                    : 'text-[#5b6963] hover:text-[#14201c]'
                }`}
              >
                <Bike className="w-3.5 h-3.5" />
                Velosiped
              </button>
            </div>

            {/* A -> B Yandex Go style input stack */}
            <div className="relative space-y-2.5">
              {/* From */}
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2.5 bg-[#f4f6f3] rounded-xl px-3.5 h-12 border border-transparent focus-within:border-[#0d6e52] focus-within:bg-white transition-colors">
                  <span className="w-5 h-5 rounded-full bg-[#0d6e52] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    A
                  </span>
                  <div className="flex-1 min-w-0">
                    <label htmlFor="from-select" className="sr-only">
                      Qayerdan
                    </label>
                    <select
                      id="from-select"
                      value={fromId}
                      onChange={(e) => onChangeFrom(e.target.value)}
                      className="w-full bg-transparent text-sm font-medium text-[#14201c] outline-none truncate cursor-pointer"
                    >
                      {LANDMARK_NODES.map((node) => (
                        <option key={node.id} value={node.id}>
                          {node.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleMapPick('from')}
                  title="Xaritadan tanlash"
                  className={`w-10 h-12 rounded-xl flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                    mapPickMode === 'from'
                      ? 'bg-[#0d6e52] text-white border-[#0d6e52]'
                      : 'bg-[#f4f6f3] text-[#4c5b55] border-transparent hover:bg-[#e8ede7]'
                  }`}
                  aria-label="Boshlanish nuqtasini xaritadan tanlash"
                >
                  <MapPin className="w-4 h-4" />
                </button>
              </div>

              {/* Swap button */}
              <button
                type="button"
                onClick={onSwap}
                className="absolute right-[52px] top-[38px] z-10 w-8 h-8 rounded-full bg-white border border-[#dce2da] shadow-sm flex items-center justify-center text-[#3f4e48] hover:text-[#0d6e52] hover:border-[#0d6e52] transition-colors cursor-pointer"
                aria-label="Manzillarni almashtirish"
                title="A va B ni almashtirish"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>

              {/* To */}
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2.5 bg-[#f4f6f3] rounded-xl px-3.5 h-12 border border-transparent focus-within:border-[#14201c] focus-within:bg-white transition-colors">
                  <span className="w-5 h-5 rounded-full bg-[#14201c] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    B
                  </span>
                  <div className="flex-1 min-w-0">
                    <label htmlFor="to-select" className="sr-only">
                      Qayerga
                    </label>
                    <select
                      id="to-select"
                      value={toId}
                      onChange={(e) => onChangeTo(e.target.value)}
                      className="w-full bg-transparent text-sm font-medium text-[#14201c] outline-none truncate cursor-pointer"
                    >
                      {LANDMARK_NODES.map((node) => (
                        <option key={node.id} value={node.id}>
                          {node.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleMapPick('to')}
                  title="Xaritadan tanlash"
                  className={`w-10 h-12 rounded-xl flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                    mapPickMode === 'to'
                      ? 'bg-[#14201c] text-white border-[#14201c]'
                      : 'bg-[#f4f6f3] text-[#4c5b55] border-transparent hover:bg-[#e8ede7]'
                  }`}
                  aria-label="Borish manzilini xaritadan tanlash"
                >
                  <MapPin className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Demoday Scenarios */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#64726c]">Tayyor marshrutlar</div>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_PRESETS.map((preset) => {
                  const isActive = preset.fromId === fromId && preset.toId === toId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#e8f3ee] text-[#0d6e52]'
                          : 'bg-[#f4f6f3] text-[#475650] hover:bg-[#e9ede7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Route comparison cards */}
            {shadedRoute && fastestRoute ? (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-bold text-[#14201c]">
                    Marshrut solishtiruvi
                  </h2>
                  {solar.isDaylight && routesDiffer && shadeGain > 0 && (
                    <span className="text-xs font-semibold text-[#0d6e52] tabular-nums">
                      +{shadeGain}% soya
                    </span>
                  )}
                </div>

                {/* Shaded Route Card */}
                <button
                  type="button"
                  onClick={() => onSelectRouteId('shaded')}
                  className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                    selectedRouteId === 'shaded'
                      ? 'bg-[#f0f7f4] border-[#0d6e52]'
                      : 'bg-white border-[#e2e7e0] hover:border-[#b7cbc2]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0d6e52] shrink-0" />
                      <span className="font-display text-sm font-bold text-[#14201c] truncate">
                        Eng soyali yo‘l
                      </span>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#14201c] shrink-0">
                      {shadedRoute.durationMin} daq
                    </span>
                  </div>

                  {/* Shade progress bar */}
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#dce5e0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0d6e52] transition-[width] duration-200"
                      style={{ width: `${shadedRoute.shadePercent}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#42524c] tabular-nums">
                    <span className="font-semibold text-[#0d6e52]">{shadedRoute.shadePercent}% soya</span>
                    <span className="text-[#bcc4be]" aria-hidden="true">·</span>
                    <span>{formatDistance(shadedRoute.distanceM)}</span>
                    <span className="text-[#bcc4be]" aria-hidden="true">·</span>
                    <span>~{shadedRoute.feltTempC}°C</span>
                    {solar.isDaylight && (
                      <>
                        <span className="text-[#bcc4be]" aria-hidden="true">·</span>
                        <span>{shadedRoute.sunExposureMin} daq quyoshda</span>
                      </>
                    )}
                  </div>
                </button>

                {/* Fastest Route Card */}
                <button
                  type="button"
                  onClick={() => onSelectRouteId('fastest')}
                  className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                    selectedRouteId === 'fastest'
                      ? 'bg-[#fef9ef] border-[#d97706]'
                      : 'bg-white border-[#e2e7e0] hover:border-[#dfc89c]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#d97706] shrink-0" />
                      <span className="font-display text-sm font-bold text-[#14201c] truncate">
                        Eng tez yo‘l
                      </span>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#14201c] shrink-0">
                      {fastestRoute.durationMin} daq
                    </span>
                  </div>

                  {/* Shade progress bar */}
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#eee7d8] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#d97706] transition-[width] duration-200"
                      style={{ width: `${fastestRoute.shadePercent}%` }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#4f5955] tabular-nums">
                    <span className="font-semibold text-[#b45309]">{fastestRoute.shadePercent}% soya</span>
                    <span className="text-[#c5c7c4]" aria-hidden="true">·</span>
                    <span>{formatDistance(fastestRoute.distanceM)}</span>
                    <span className="text-[#c5c7c4]" aria-hidden="true">·</span>
                    <span>~{fastestRoute.feltTempC}°C</span>
                    {solar.isDaylight && (
                      <>
                        <span className="text-[#c5c7c4]" aria-hidden="true">·</span>
                        <span>{fastestRoute.sunExposureMin} daq quyoshda</span>
                      </>
                    )}
                  </div>
                </button>

                {/* Crisp human takeaway sentence */}
                <p className="text-xs text-[#495952] leading-relaxed px-1">
                  {!solar.isDaylight ? (
                    'Quyosh botgan — barcha ko‘chalar soyada va salqin.'
                  ) : routesDiffer ? (
                    <>
                      Soyali yo‘l{' '}
                      <span className="font-semibold text-[#14201c]">
                        {extraMinutes > 0 ? `+${extraMinutes} daqiqa uzoqroq` : 'xuddi shu vaqtda'}
                      </span>
                      , lekin{' '}
                      <span className="font-semibold text-[#0d6e52]">
                        {shadeGain}% ko‘proq soya
                      </span>
                      {tempGain > 0 ? ` va ~${tempGain}°C salqinroq.` : '.'}
                    </>
                  ) : (
                    'Hozirgi soatda eng qisqa yo‘lning o‘zi ham yetarlicha soyali.'
                  )}
                </p>

                {/* Primary CTA */}
                <button
                  type="button"
                  onClick={onStartNavigation}
                  className="w-full h-12 rounded-xl bg-[#0d6e52] hover:bg-[#09553f] active:scale-[0.99] text-white text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <Navigation className="w-4 h-4" />
                  {selectedRouteId === 'shaded'
                    ? 'Soyali yo‘lni boshlash'
                    : 'Tez yo‘lni boshlash'}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#f4f6f3] p-4 text-xs text-[#4f5d57]">
                Ikkita turli nuqtani tanlang — tizim shu soatdagi quyosh burchagiga qarab eng soyali yo‘lni hisoblaydi.
              </div>
            )}

            {/* Map Layers & Cooling Spots Filters */}
            <div className="pt-4 border-t border-[#eaeee9] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14201c] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#5e6b66]" />
                  Xarita qatlamlari
                </span>
                <button
                  type="button"
                  onClick={onToggleShadeOverlay}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    showShadeOverlay
                      ? 'bg-[#e8f3ee] text-[#0d6e52]'
                      : 'bg-[#f4f6f3] text-[#56645e] hover:bg-[#e8ede7]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <Sun className="w-3 h-3" />
                    Ko‘chalar soyasi
                  </span>
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#4a5853]">Salqin nuqtalar</span>
                  <button
                    type="button"
                    onClick={onToggleCoolingSpots}
                    className="text-[11px] font-semibold text-[#0d6e52] hover:underline cursor-pointer"
                  >
                    {showCoolingSpots ? 'Yashirish' : 'Ko‘rsatish'}
                  </button>
                </div>
                {showCoolingSpots && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['park', 'fountain', 'cafe', 'metro'] as CoolingSpotType[]).map((type) => {
                      const meta = COOLING_SPOT_META[type];
                      const active = activeSpotTypes[type];
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => onToggleSpotType(type)}
                          className={`h-9 px-2.5 rounded-xl border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-white border-[#cfd8d2] text-[#14201c]'
                              : 'bg-[#f6f8f5] border-transparent text-[#85928c]'
                          }`}
                        >
                          <span style={{ color: active ? meta.color : '#9aa49e' }}>
                            {getSpotMiniIcon(type)}
                          </span>
                          <span className="truncate">{meta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
