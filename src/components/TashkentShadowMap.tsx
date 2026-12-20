import React, { useMemo, useRef, useState } from 'react';
import {
  Coffee,
  Droplets,
  LocateFixed,
  Minus,
  Plus,
  TrainFront,
  Trees,
  X,
} from 'lucide-react';
import {
  ANHOR_CANAL_POINTS,
  BUILDINGS,
  COOLING_SPOT_META,
  COOLING_SPOTS,
  CoolingSpot,
  CoolingSpotType,
  LANDMARK_NODES,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapNode,
  PARK_ZONES,
  Point,
  TREE_CLUSTERS,
} from '../data/tashkentData';
import {
  ComputedRoute,
  EvaluatedEdge,
  ProjectedShadow,
  formatDistance,
} from '../utils/routing';
import { SolarPosition } from '../utils/solar';

interface TashkentShadowMapProps {
  solar: SolarPosition;
  shadows: ProjectedShadow[];
  evaluatedEdges: EvaluatedEdge[];
  shadedRoute: ComputedRoute | null;
  fastestRoute: ComputedRoute | null;
  selectedRouteId: 'shaded' | 'fastest';
  activeStepIndex: number | null;
  fromId: string;
  toId: string;
  showCoolingSpots: boolean;
  activeSpotTypes: Record<CoolingSpotType, boolean>;
  showShadeOverlay: boolean;
  mapPickMode: 'none' | 'from' | 'to';
  selectedSpot: CoolingSpot | null;
  onSelectSpot: (spot: CoolingSpot | null) => void;
  onSelectNodeFromMap: (node: MapNode) => void;
  onRouteToSpot: (spot: CoolingSpot) => void;
  onSelectRouteId: (id: 'shaded' | 'fastest') => void;
}

function pointsToString(pts: Point[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function polylineToPath(pts: Point[]): string {
  if (pts.length === 0) return '';
  return pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

function routeToPath(route: ComputedRoute | null): string {
  if (!route || route.edges.length === 0) return '';
  const pts: Point[] = [];
  for (let i = 0; i < route.steps.length; i++) {
    const step = route.steps[i];
    if (i === 0) pts.push({ x: step.fromNode.x, y: step.fromNode.y });
    pts.push({ x: step.toNode.x, y: step.toNode.y });
  }
  return polylineToPath(pts);
}

function getSpotIcon(type: CoolingSpotType, className = 'w-3.5 h-3.5') {
  switch (type) {
    case 'park':
      return <Trees className={className} />;
    case 'fountain':
      return <Droplets className={className} />;
    case 'cafe':
      return <Coffee className={className} />;
    case 'metro':
      return <TrainFront className={className} />;
  }
}

export function TashkentShadowMap({
  solar,
  shadows,
  evaluatedEdges,
  shadedRoute,
  fastestRoute,
  selectedRouteId,
  activeStepIndex,
  fromId,
  toId,
  showCoolingSpots,
  activeSpotTypes,
  showShadeOverlay,
  mapPickMode,
  selectedSpot,
  onSelectSpot,
  onSelectNodeFromMap,
  onRouteToSpot,
  onSelectRouteId,
}: TashkentShadowMapProps) {
  const [zoom, setZoom] = useState(1.06);
  const [pan, setPan] = useState<Point>({ x: -12, y: 12 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const visibleSpots = useMemo(() => {
    if (!showCoolingSpots) return [];
    return COOLING_SPOTS.filter((s) => activeSpotTypes[s.type]);
  }, [showCoolingSpots, activeSpotTypes]);

  // Ambient lighting shifts subtly across solar altitude
  const mapTheme = useMemo(() => {
    if (!solar.isDaylight) {
      return {
        ground: '#1d2630',
        block: '#27323f',
        roadCasing: '#151c24',
        roadFill: '#2f3c4b',
        walkway: '#293e3c',
        shadowFill: 'rgba(10, 14, 20, 0)',
        buildingFill: '#3b4856',
        buildingStroke: '#4a5a6b',
        label: '#dce4ec',
        parkBg: '#1f3631',
        treeDeep: '#1a3c32',
        treeMid: '#244b3e',
        treeSoft: '#2e584a',
        water: '#1e3c52',
      };
    }
    if (solar.isGoldenHour) {
      return {
        ground: '#f3ede3',
        block: '#ebe2d4',
        roadCasing: '#dcd0bd',
        roadFill: '#fbf7f0',
        walkway: '#e3e8df',
        shadowFill: 'rgba(34, 44, 52, 0.28)',
        buildingFill: '#e6d8c5',
        buildingStroke: '#cab9a1',
        label: '#2c2924',
        parkBg: '#dce7d7',
        treeDeep: '#5b8a6b',
        treeMid: '#76a481',
        treeSoft: '#96bd99',
        water: '#9ec4d8',
      };
    }
    return {
      ground: '#f2f4f0',
      block: '#e8ebe5',
      roadCasing: '#d6dbd2',
      roadFill: '#ffffff',
      walkway: '#e2ede6',
      shadowFill: 'rgba(18, 38, 36, 0.22)',
      buildingFill: '#e2ded6',
      buildingStroke: '#cbc5ba',
      label: '#22312c',
      parkBg: '#dcebdd',
      treeDeep: '#548e6c',
      treeMid: '#73ab85',
      treeSoft: '#97c6a2',
      water: '#a3cde0',
    };
  }, [solar.isDaylight, solar.isGoldenHour]);

  // Compute SVG viewBox from pan & zoom
  const vbWidth = MAP_WIDTH / zoom;
  const vbHeight = MAP_HEIGHT / zoom;
  const vbX = (MAP_WIDTH - vbWidth) / 2 - pan.x;
  const vbY = (MAP_HEIGHT - vbHeight) / 2 - pan.y;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-map-interactive="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = vbWidth / Math.max(1, rect.width);
    const scaleY = vbHeight / Math.max(1, rect.height);
    const dx = (e.clientX - dragStartRef.current.x) * scaleX;
    const dy = (e.clientY - dragStartRef.current.y) * scaleY;
    setPan({
      x: Math.max(-340, Math.min(340, dragStartRef.current.panX + dx)),
      y: Math.max(-220, Math.min(220, dragStartRef.current.panY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    setZoom((z) => Math.max(0.85, Math.min(2.4, Number((z + delta).toFixed(2)))));
  };

  const resetView = () => {
    setZoom(1.06);
    setPan({ x: -12, y: 12 });
  };

  const activeRoute = selectedRouteId === 'shaded' ? shadedRoute : fastestRoute;
  const activeStep =
    activeStepIndex !== null && activeRoute?.steps[activeStepIndex]
      ? activeRoute.steps[activeStepIndex]
      : null;

  const shadedPathD = routeToPath(shadedRoute);
  const fastestPathD = routeToPath(fastestRoute);

  // Sun compass indicator math (points where sun sits on the ring)
  const sunAzRad = (solar.azimuthDeg * Math.PI) / 180;
  const sunDotX = 28 + Math.sin(sunAzRad) * 19;
  const sunDotY = 28 - Math.cos(sunAzRad) * 19;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: mapTheme.ground }}
    >
      {/* Subtle pick-mode helper ribbon */}
      {mapPickMode !== 'none' && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full bg-[#14201c] text-white text-xs font-medium shadow-md whitespace-nowrap">
          {mapPickMode === 'from'
            ? 'Boshlanish nuqtasini xaritadan tanlang'
            : 'Borish manzilini xaritadan tanlang'}
        </div>
      )}

      {/* Main Interactive Tashkent Vector Map */}
      <svg
        ref={svgRef}
        viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbWidth.toFixed(1)} ${vbHeight.toFixed(1)}`}
        preserveAspectRatio="xMidYMid slice"
        className={`w-full h-full block touch-none ${
          isDragging ? 'cursor-grabbing' : mapPickMode !== 'none' ? 'cursor-crosshair' : 'cursor-grab'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest('[data-map-interactive="true"]')) {
            onSelectSpot(null);
          }
        }}
      >
        <defs>
          <pattern id="cityGrid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke={solar.isDaylight ? 'rgba(20,32,28,0.035)' : 'rgba(255,255,255,0.03)'}
              strokeWidth="1"
            />
          </pattern>
          <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0d6e52" floodOpacity="0.32" />
          </filter>
        </defs>

        {/* Ground canvas & faint subtle cadastral grid */}
        <rect x={-500} y={-500} width={MAP_WIDTH + 1000} height={MAP_HEIGHT + 1000} fill={mapTheme.ground} />
        <rect x={-500} y={-500} width={MAP_WIDTH + 1000} height={MAP_HEIGHT + 1000} fill="url(#cityGrid)" />

        {/* Urban district subtle tone blocks */}
        <polygon points="40,40 290,40 275,280 40,280" fill={mapTheme.block} opacity={0.55} />
        <polygon points="365,45 960,45 950,235 375,235" fill={mapTheme.block} opacity={0.42} />
        <polygon points="990,50 1165,50 1165,730 980,730" fill={mapTheme.block} opacity={0.38} />
        <polygon points="420,575 960,575 960,770 420,770" fill={mapTheme.block} opacity={0.35} />

        {/* Parks (base lawns) */}
        {PARK_ZONES.map((park) => (
          <g key={park.id}>
            <polygon
              points={pointsToString(park.points)}
              fill={mapTheme.parkBg}
              stroke={solar.isDaylight ? 'rgba(84,142,108,0.28)' : 'rgba(84,142,108,0.18)'}
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
          </g>
        ))}

        {/* Anhor Canal */}
        <path
          d={polylineToPath(ANHOR_CANAL_POINTS)}
          fill="none"
          stroke={solar.isDaylight ? 'rgba(130,178,204,0.4)' : 'rgba(40,90,120,0.4)'}
          strokeWidth={24}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={polylineToPath(ANHOR_CANAL_POINTS)}
          fill="none"
          stroke={mapTheme.water}
          strokeWidth={16}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={polylineToPath(ANHOR_CANAL_POINTS)}
          fill="none"
          stroke="rgba(255,255,255,0.32)"
          strokeWidth={2}
          strokeDasharray="10 14"
          strokeLinecap="round"
        />
        <text
          x={292}
          y={180}
          transform="rotate(-84 292 180)"
          fill={solar.isDaylight ? '#3d6e87' : '#8cb8d0'}
          fontSize={10.5}
          fontWeight={600}
          letterSpacing="0.06em"
        >
          Anhor kanali
        </text>

        {/* Road network casing */}
        {evaluatedEdges.map((edge) => (
          <line
            key={`casing-${edge.id}`}
            x1={edge.fromNode.x}
            y1={edge.fromNode.y}
            x2={edge.toNode.x}
            y2={edge.toNode.y}
            stroke={mapTheme.roadCasing}
            strokeWidth={edge.width + 2.4}
            strokeLinecap="round"
          />
        ))}

        {/* Road network fill (optionally tinted by shade coverage when overlay is active!) */}
        {evaluatedEdges.map((edge) => {
          let stroke = edge.kind === 'walkway' ? mapTheme.walkway : mapTheme.roadFill;
          if (showShadeOverlay && solar.isDaylight) {
            if (edge.shadePercent >= 70) stroke = '#9fd9c4';
            else if (edge.shadePercent >= 45) stroke = '#d4ebd8';
            else stroke = '#fde6bc';
          }
          return (
            <line
              key={`road-${edge.id}`}
              x1={edge.fromNode.x}
              y1={edge.fromNode.y}
              x2={edge.toNode.x}
              y2={edge.toNode.y}
              stroke={stroke}
              strokeWidth={edge.width}
              strokeLinecap="round"
              strokeDasharray={edge.kind === 'walkway' ? '4 4' : undefined}
            />
          );
        })}

        {/* REAL-TIME DYNAMIC BUILDING SHADOWS */}
        <g pointerEvents="none">
          {shadows.map((shadow) => (
            <polygon
              key={`sh-${shadow.buildingId}`}
              points={pointsToString(shadow.polygon)}
              fill={mapTheme.shadowFill}
            />
          ))}
        </g>

        {/* Tree Canopies (soft organic layered foliage) */}
        <g pointerEvents="none" opacity={solar.isDaylight ? 0.85 : 0.72}>
          {TREE_CLUSTERS.map((tree, idx) => (
            <circle
              key={`tree-${idx}`}
              cx={tree.x}
              cy={tree.y}
              r={tree.r}
              fill={
                tree.tone === 'deep'
                  ? mapTheme.treeDeep
                  : tree.tone === 'soft'
                    ? mapTheme.treeSoft
                    : mapTheme.treeMid
              }
              opacity={0.42}
            />
          ))}
        </g>

        {/* Architectural Buildings */}
        {BUILDINGS.map((b) => (
          <g key={b.id}>
            <polygon
              points={pointsToString(b.points)}
              fill={
                b.tone === 'tower'
                  ? solar.isDaylight
                    ? '#d3d7d6'
                    : '#465666'
                  : b.tone === 'heritage'
                    ? solar.isDaylight
                      ? '#e8dfd1'
                      : '#4e4b45'
                    : mapTheme.buildingFill
              }
              stroke={mapTheme.buildingStroke}
              strokeWidth={1.1}
              strokeLinejoin="round"
            />
          </g>
        ))}

        {/* Quiet park name labels */}
        {PARK_ZONES.map((park) =>
          park.labelPos ? (
            <text
              key={`pl-${park.id}`}
              x={park.labelPos.x}
              y={park.labelPos.y}
              textAnchor="middle"
              fill={solar.isDaylight ? '#2f5f47' : '#8ec4a8'}
              fontSize={9.5}
              fontWeight={600}
              pointerEvents="none"
              opacity={0.85}
            >
              {park.name}
            </text>
          ) : null
        )}

        {/* Street labels along iconic avenues */}
        <g
          fontSize={9}
          fontWeight={500}
          fill={solar.isDaylight ? '#5e6b66' : '#96a5b2'}
          pointerEvents="none"
          opacity={0.9}
        >
          <text x={515} y={194} textAnchor="middle">Alisher Navoiy shoh ko‘chasi</text>
          <text x={456} y={536} textAnchor="middle" transform="rotate(-77 456 536)">Islom Karimov ko‘chasi</text>
          <text x={694} y={322} textAnchor="middle">Sailgoh (Brodvey)</text>
          <text x={818} y={666} textAnchor="middle" transform="rotate(-68 818 666)">Shahrisabz ko‘chasi</text>
        </g>

        {/* Fastest route (comparison line — amber dashed/clean) */}
        {fastestPathD && (
          <g
            data-map-interactive="true"
            className="cursor-pointer"
            onClick={() => onSelectRouteId('fastest')}
          >
            <path
              d={fastestPathD}
              fill="none"
              stroke="transparent"
              strokeWidth={16}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={fastestPathD}
              fill="none"
              stroke="#d97706"
              strokeWidth={selectedRouteId === 'fastest' ? 6 : 3.5}
              strokeDasharray={selectedRouteId === 'fastest' ? undefined : '8 7'}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={selectedRouteId === 'fastest' ? 0.96 : 0.72}
            />
          </g>
        )}

        {/* Most shaded route (primary canopy teal line) */}
        {shadedPathD && (
          <g
            data-map-interactive="true"
            className="cursor-pointer"
            onClick={() => onSelectRouteId('shaded')}
            filter={selectedRouteId === 'shaded' ? 'url(#routeGlow)' : undefined}
          >
            <path
              d={shadedPathD}
              fill="none"
              stroke="transparent"
              strokeWidth={18}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={shadedPathD}
              fill="none"
              stroke="#ffffff"
              strokeWidth={selectedRouteId === 'shaded' ? 10 : 7}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={selectedRouteId === 'shaded' ? 0.92 : 0.65}
            />
            <path
              d={shadedPathD}
              fill="none"
              stroke="#0d6e52"
              strokeWidth={selectedRouteId === 'shaded' ? 6.2 : 4}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={selectedRouteId === 'shaded' ? 1 : 0.78}
            />
          </g>
        )}

        {/* Active Navigation Step Highlight */}
        {activeStep && (
          <line
            x1={activeStep.fromNode.x}
            y1={activeStep.fromNode.y}
            x2={activeStep.toNode.x}
            y2={activeStep.toNode.y}
            stroke="#042f2e"
            strokeWidth={7.5}
            strokeLinecap="round"
            strokeDasharray="1 10"
            pointerEvents="none"
          />
        )}

        {/* Cooling spot clickable markers */}
        {visibleSpots.map((spot) => {
          const meta = COOLING_SPOT_META[spot.type];
          const isSelected = selectedSpot?.id === spot.id;
          return (
            <g
              key={spot.id}
              data-map-interactive="true"
              transform={`translate(${spot.x}, ${spot.y})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectSpot(isSelected ? null : spot);
              }}
            >
              <circle
                r={isSelected ? 15 : 11.5}
                fill={isSelected ? meta.color : '#ffffff'}
                stroke={meta.color}
                strokeWidth={isSelected ? 2.5 : 1.8}
              />
              <foreignObject x={-7} y={-7} width={14} height={14} pointerEvents="none">
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ color: isSelected ? '#ffffff' : meta.color }}
                >
                  {getSpotIcon(spot.type, 'w-3 h-3')}
                </div>
              </foreignObject>
            </g>
          );
        })}

        {/* Clickable Landmarks & Start/End Pins */}
        {LANDMARK_NODES.map((node) => {
          const isFrom = node.id === fromId;
          const isTo = node.id === toId;
          const isEndpoint = isFrom || isTo;
          return (
            <g
              key={node.id}
              data-map-interactive="true"
              transform={`translate(${node.x}, ${node.y})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNodeFromMap(node);
              }}
            >
              {isEndpoint ? (
                <>
                  <circle
                    r={14}
                    fill={isFrom ? '#0d6e52' : '#14201c'}
                    opacity={0.18}
                  />
                  <circle
                    r={9.5}
                    fill={isFrom ? '#0d6e52' : '#14201c'}
                    stroke="#ffffff"
                    strokeWidth={2.5}
                  />
                  <text
                    y={3.5}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={9.5}
                    fontWeight={700}
                  >
                    {isFrom ? 'A' : 'B'}
                  </text>
                </>
              ) : (
                <circle
                  r={mapPickMode !== 'none' ? 7 : 4.5}
                  fill="#ffffff"
                  stroke={mapPickMode !== 'none' ? '#0d6e52' : '#5e6d67'}
                  strokeWidth={2}
                />
              )}

              {/* Compact landmark label */}
              <g transform={`translate(0, ${isEndpoint ? -16 : -10})`} pointerEvents="none">
                <text
                  textAnchor="middle"
                  fontSize={isEndpoint ? 11.2 : 9.8}
                  fontWeight={isEndpoint ? 700 : 600}
                  fill={mapTheme.label}
                  stroke={solar.isDaylight ? 'rgba(255,255,255,0.9)' : 'rgba(20,28,36,0.9)'}
                  strokeWidth={3.2}
                  paintOrder="stroke"
                >
                  {node.shortName || node.name}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Top-Right Compact Sun Angle Compass & Zoom Controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2.5">
        {/* Sun Compass */}
        <div
          className="bg-white/94 backdrop-blur-md border border-[#e0e5de] rounded-2xl px-3 py-2.5 shadow-sm flex items-center gap-3"
          title="Hozirgi quyosh yo‘nalishi va balandligi"
        >
          <svg width={56} height={56} viewBox="0 0 56 56" className="shrink-0">
            <circle cx={28} cy={28} r={22} fill="#f4f6f3" stroke="#d8ded6" strokeWidth={1.2} />
            <text x={28} y={13} textAnchor="middle" fontSize={7} fontWeight={700} fill="#6b7772">
              Sh
            </text>
            <text x={28} y={48} textAnchor="middle" fontSize={7} fontWeight={600} fill="#939e99">
              J
            </text>
            <text x={46} y={30.5} textAnchor="middle" fontSize={7} fontWeight={600} fill="#939e99">
              Shq
            </text>
            <text x={10} y={30.5} textAnchor="middle" fontSize={7} fontWeight={600} fill="#939e99">
              G‘
            </text>
            {solar.isDaylight && (
              <>
                <line
                  x1={sunDotX}
                  y1={sunDotY}
                  x2={28}
                  y2={28}
                  stroke="#d97706"
                  strokeWidth={1.6}
                  strokeDasharray="2.5 2.5"
                />
                <circle cx={sunDotX} cy={sunDotY} r={4.5} fill="#f59e0b" stroke="#fff" strokeWidth={1.2} />
              </>
            )}
            <circle cx={28} cy={28} r={2.8} fill="#14201c" />
          </svg>
          <div className="text-right pr-1">
            <div className="text-[11px] font-medium text-[#5e6b66]">Quyosh burchagi</div>
            <div className="font-mono-tabular text-base font-semibold text-[#14201c] leading-tight">
              {solar.isDaylight ? `${Math.round(solar.altitudeDeg)}°` : 'Botgan'}
            </div>
            <div className="text-[11px] text-[#5e6b66]">
              {solar.isDaylight ? solar.compassUz : 'Tungi vaqt'}
            </div>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="bg-white/94 backdrop-blur-md border border-[#e0e5de] rounded-xl shadow-sm overflow-hidden flex flex-col">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.22).toFixed(2))))}
            className="w-10 h-10 flex items-center justify-center text-[#14201c] hover:bg-[#f2f4f0] transition-colors border-b border-[#e8ece7] cursor-pointer"
            aria-label="Yaqinlashtirish"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.22).toFixed(2))))}
            className="w-10 h-10 flex items-center justify-center text-[#14201c] hover:bg-[#f2f4f0] transition-colors border-b border-[#e8ece7] cursor-pointer"
            aria-label="Uzoqlashtirish"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="w-10 h-10 flex items-center justify-center text-[#14201c] hover:bg-[#f2f4f0] transition-colors cursor-pointer"
            aria-label="Markazga qaytarish"
            title="Toshkent markazi"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Map Legend (Desktop quiet bottom-right above time slider) */}
      <div className="hidden sm:flex items-center gap-4 absolute bottom-28 right-4 z-10 bg-white/92 backdrop-blur-md border border-[#e0e5de] rounded-xl px-3.5 py-2 text-[11px] font-medium text-[#3f4e48] shadow-sm">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-4 h-1 rounded-full bg-[#0d6e52]" />
          Soyali yo‘l
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-4 h-0.5 border-t-2 border-dashed border-[#d97706]" />
          Tez yo‘l
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-3 rounded-sm bg-[#122624]/25" />
          Bino soyasi
        </span>
        <span className="font-mono-tabular text-[#6b7772] pl-1 border-l border-[#e0e5de]">
          {formatDistance(Math.round(100 * 2.5 / zoom))}
        </span>
      </div>

      {/* Selected Cooling Spot Floating Card */}
      {selectedSpot && (
        <div
          data-map-interactive="true"
          className="absolute bottom-28 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-4 lg:bottom-40 z-30 w-[calc(100%-2rem)] max-w-xs bg-white border border-[#dfe5dd] rounded-2xl p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#5e6b66] flex items-center gap-1.5">
                <span style={{ color: COOLING_SPOT_META[selectedSpot.type].color }}>
                  {COOLING_SPOT_META[selectedSpot.type].label}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{selectedSpot.hours}</span>
              </div>
              <h3 className="font-display text-base font-bold text-[#14201c] mt-0.5 truncate">
                {selectedSpot.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectSpot(null)}
              className="w-8 h-8 -mt-1 -mr-1 rounded-lg flex items-center justify-center text-[#6b7772] hover:bg-[#f2f4f0] hover:text-[#14201c] cursor-pointer"
              aria-label="Yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#4b5a54] leading-relaxed mt-2">{selectedSpot.description}</p>
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#edf0eb] text-xs font-medium text-[#14201c] tabular-nums">
            <span>−{selectedSpot.tempDropC}°C salqinroq</span>
            <span className="text-[#c5ccc4]" aria-hidden="true">·</span>
            <span>{selectedSpot.shadePercent}% soya</span>
          </div>
          <button
            type="button"
            onClick={() => onRouteToSpot(selectedSpot)}
            className="mt-3 w-full h-10 rounded-xl bg-[#0d6e52] hover:bg-[#09553f] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Shu yerga marshrut qurish
          </button>
        </div>
      )}
    </div>
  );
}
