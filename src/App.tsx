import { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Trees, User } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { RoutePanel } from './components/RoutePanel';
import { TashkentShadowMap } from './components/TashkentShadowMap';
import { TimeSliderBar } from './components/TimeSliderBar';
import {
  CoolingSpot,
  CoolingSpotType,
  DemoPreset,
  MapNode,
} from './data/tashkentData';
import {
  AuthSession,
  trackCoolingSpotClick,
  trackRouteChoice,
  trackRouteSearch,
} from './utils/authStore';
import {
  TravelMode,
  computeAllShadows,
  computeRouteComparison,
  evaluateEdges,
  getNodeById,
} from './utils/routing';
import { calculateSolarPosition } from './utils/solar';

const DEFAULT_SPOT_TYPES: Record<CoolingSpotType, boolean> = {
  park: true,
  fountain: true,
  cafe: true,
  metro: true,
};

export default function App() {
  const [fromId, setFromId] = useState<string>('tashkent_city');
  const [toId, setToId] = useState<string>('amir_temur');
  const [mode, setMode] = useState<TravelMode>('walk');
  const [datePreset, setDatePreset] = useState<'summer' | 'today'>('summer');
  const [currentMin, setCurrentMin] = useState<number>(16 * 60); // 16:00 default afternoon heat
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [selectedRouteId, setSelectedRouteId] = useState<'shaded' | 'fastest'>('shaded');
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);

  const [showCoolingSpots, setShowCoolingSpots] = useState<boolean>(true);
  const [activeSpotTypes, setActiveSpotTypes] =
    useState<Record<CoolingSpotType, boolean>>(DEFAULT_SPOT_TYPES);
  const [showShadeOverlay, setShowShadeOverlay] = useState<boolean>(true);

  const [mapPickMode, setMapPickMode] = useState<'none' | 'from' | 'to'>('none');
  const [selectedSpot, setSelectedSpot] = useState<CoolingSpot | null>(null);

  // Auth session stays in React memory (never stores admin tokens in localStorage)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(false);

  // Smooth daylight playback animation for Demoday showcase
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentMin((prev) => {
        const next = prev + 10;
        if (next > 21 * 60) {
          return 5 * 60;
        }
        return next;
      });
    }, 110);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  // Real-time NOAA solar calculation + cast building shadows + evaluated street shade
  const solar = useMemo(
    () => calculateSolarPosition(currentMin, datePreset),
    [currentMin, datePreset]
  );

  const shadows = useMemo(() => computeAllShadows(solar), [solar]);

  const evaluatedEdges = useMemo(
    () => evaluateEdges(solar, shadows),
    [solar, shadows]
  );

  const { shaded: shadedRoute, fastest: fastestRoute } = useMemo(
    () => computeRouteComparison(fromId, toId, evaluatedEdges, mode, solar),
    [fromId, toId, evaluatedEdges, mode, solar]
  );

  const currentRouteLabel = `${getNodeById(fromId)?.shortName || fromId} → ${getNodeById(toId)?.shortName || toId}`;

  const handleSwap = () => {
    setFromId(toId);
    setToId(fromId);
    setActiveStepIndex(null);
  };

  const handleSelectPreset = (preset: DemoPreset) => {
    setFromId(preset.fromId);
    setToId(preset.toId);
    setCurrentMin(preset.suggestedTimeMin);
    setSelectedRouteId('shaded');
    setActiveStepIndex(null);
    setSelectedSpot(null);
    setIsPlaying(false);
    trackRouteSearch(preset.label, mode);
  };

  const handleToggleSpotType = (type: CoolingSpotType) => {
    setActiveSpotTypes((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const handleSelectNodeFromMap = (node: MapNode) => {
    if (mapPickMode === 'from') {
      setFromId(node.id);
      setMapPickMode('none');
      setActiveStepIndex(null);
      trackRouteSearch(`${node.shortName || node.name} → ${getNodeById(toId)?.shortName || toId}`, mode);
      return;
    }
    if (mapPickMode === 'to') {
      setToId(node.id);
      setMapPickMode('none');
      setActiveStepIndex(null);
      trackRouteSearch(`${getNodeById(fromId)?.shortName || fromId} → ${node.shortName || node.name}`, mode);
      return;
    }
    // Natural quick-pick behavior: clicking a non-endpoint sets destination B
    if (node.id !== fromId && node.id !== toId) {
      setToId(node.id);
      setActiveStepIndex(null);
      setSelectedSpot(null);
      trackRouteSearch(`${getNodeById(fromId)?.shortName || fromId} → ${node.shortName || node.name}`, mode);
    }
  };

  const handleRouteToSpot = (spot: CoolingSpot) => {
    if (spot.nodeId === fromId) {
      setFromId(toId);
    }
    setToId(spot.nodeId);
    setSelectedRouteId('shaded');
    setActiveStepIndex(null);
    setSelectedSpot(null);
    trackRouteSearch(`${getNodeById(fromId)?.shortName || fromId} → ${spot.name}`, mode);
  };

  const handleChangeTime = (minutes: number) => {
    setIsPlaying(false);
    setCurrentMin(minutes);
  };

  const handleStartNavigation = () => {
    setActiveStepIndex(0);
    setSelectedSpot(null);
    trackRouteChoice(selectedRouteId, currentRouteLabel);
  };

  const handleSelectSpot = (spot: CoolingSpot | null) => {
    setSelectedSpot(spot);
    if (spot) trackCoolingSpotClick(spot.name);
  };

  const handleLogout = () => {
    setSession(null);
    setAdminOpen(false);
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col lg:flex-row bg-[#f2f4f0] text-[#14201c]">
      {/* Compact Mobile Header (hidden on desktop where brand sits in left rail) */}
      <header className="lg:hidden h-12 px-4 bg-white border-b border-[#e0e5de] flex items-center justify-between shrink-0 z-30">
        <span className="font-display text-base font-extrabold tracking-tight text-[#14201c] flex items-center gap-2 whitespace-nowrap">
          <span className="w-6 h-6 rounded-lg bg-[#0d6e52] text-white flex items-center justify-center">
            <Trees className="w-3.5 h-3.5" />
          </span>
          Soya Yo‘l
        </span>
        {session?.role === 'admin' ? (
          <button
            type="button"
            onClick={() => setAdminOpen(true)}
            className="h-8 px-2.5 rounded-lg bg-[#0d6e52] text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin
          </button>
        ) : session?.role === 'customer' ? (
          <button
            type="button"
            onClick={handleLogout}
            className="h-8 px-2.5 rounded-lg bg-[#f2f4f0] text-xs font-semibold text-[#14201c] whitespace-nowrap cursor-pointer"
          >
            {session.name} · Chiqish
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="h-8 px-2.5 rounded-lg bg-[#f2f4f0] text-xs font-semibold text-[#14201c] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-[#0d6e52]" />
            Kirish
          </button>
        )}
      </header>

      {/* Route Planner & Shade Comparison Sidebar (Desktop) / Bottom Sheet (Mobile) */}
      <RoutePanel
        fromId={fromId}
        toId={toId}
        mode={mode}
        solar={solar}
        shadedRoute={shadedRoute}
        fastestRoute={fastestRoute}
        selectedRouteId={selectedRouteId}
        activeStepIndex={activeStepIndex}
        mapPickMode={mapPickMode}
        showCoolingSpots={showCoolingSpots}
        activeSpotTypes={activeSpotTypes}
        showShadeOverlay={showShadeOverlay}
        onChangeFrom={(id) => {
          setFromId(id);
          setActiveStepIndex(null);
          trackRouteSearch(`${getNodeById(id)?.shortName || id} → ${getNodeById(toId)?.shortName || toId}`, mode);
        }}
        onChangeTo={(id) => {
          setToId(id);
          setActiveStepIndex(null);
          trackRouteSearch(`${getNodeById(fromId)?.shortName || fromId} → ${getNodeById(id)?.shortName || id}`, mode);
        }}
        onSwap={handleSwap}
        onChangeMode={(nextMode) => {
          setMode(nextMode);
          trackRouteSearch(currentRouteLabel, nextMode);
        }}
        onSelectPreset={handleSelectPreset}
        onSelectRouteId={(id) => {
          setSelectedRouteId(id);
          trackRouteChoice(id, currentRouteLabel);
        }}
        onToggleMapPick={(target) =>
          setMapPickMode((prev) => (prev === target ? 'none' : target))
        }
        onToggleCoolingSpots={() => setShowCoolingSpots((v) => !v)}
        onToggleSpotType={handleToggleSpotType}
        onToggleShadeOverlay={() => setShowShadeOverlay((v) => !v)}
        onStartNavigation={handleStartNavigation}
        onStopNavigation={() => setActiveStepIndex(null)}
        onSelectStep={setActiveStepIndex}
        session={session}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onLogout={handleLogout}
      />

      {/* Full-Bleed Interactive Tashkent Solar Shadow Map Canvas */}
      <main className="relative flex-1 min-w-0 min-h-0">
        <TashkentShadowMap
          solar={solar}
          shadows={shadows}
          evaluatedEdges={evaluatedEdges}
          shadedRoute={shadedRoute}
          fastestRoute={fastestRoute}
          selectedRouteId={selectedRouteId}
          activeStepIndex={activeStepIndex}
          fromId={fromId}
          toId={toId}
          showCoolingSpots={showCoolingSpots}
          activeSpotTypes={activeSpotTypes}
          showShadeOverlay={showShadeOverlay}
          mapPickMode={mapPickMode}
          selectedSpot={selectedSpot}
          onSelectSpot={handleSelectSpot}
          onSelectNodeFromMap={handleSelectNodeFromMap}
          onRouteToSpot={handleRouteToSpot}
          onSelectRouteId={(id) => {
            setSelectedRouteId(id);
            trackRouteChoice(id, currentRouteLabel);
          }}
        />

        {/* Floating Bottom Solar Time Slider & Sunset Bar */}
        <TimeSliderBar
          currentMin={currentMin}
          datePreset={datePreset}
          solar={solar}
          isPlaying={isPlaying}
          onChangeTime={handleChangeTime}
          onTogglePlay={() => setIsPlaying((v) => !v)}
          onChangeDatePreset={(preset) => {
            setDatePreset(preset);
            setIsPlaying(false);
            if (preset === 'today' && currentMin > 17 * 60 + 30) {
              setCurrentMin(14 * 60 + 30);
            }
          }}
        />
      </main>

      {/* Kirish & Ro'yxatdan o'tish Modal */}
      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={(nextSession) => {
            setSession(nextSession);
            setAuthModalOpen(false);
            if (nextSession.role === 'admin') {
              setAdminOpen(true);
            }
          }}
        />
      )}

      {/* Protected Admin Panel (strictly visible when signed in as admin) */}
      {adminOpen && session?.role === 'admin' && (
        <AdminPanel
          onClose={() => setAdminOpen(false)}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}
