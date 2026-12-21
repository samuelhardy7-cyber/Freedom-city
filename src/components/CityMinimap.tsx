import type { FC } from 'react';
import { Compass, Maximize2 } from 'lucide-react';
import {
  AUTO_EXPANSION_TERRACES,
  BALI_PARADISE_ISLAND,
  CENDEKIA_ZOO_CONNECTOR,
  getBaliIslandCoastRadiusAtAngle,
  GOLDEN_ZOO_JUNCTION_PIER,
  NEW_CIVIC_MILITARY_ISLAND,
  UNINHABITED_ISLANDS,
  WEST_ZOO_BRIDGE_BOUNDS,
  ZOO_OCEANARIUM_PLAZA,
  ZOO_RESERVE_BOUNDS,
} from '../game/islandExpansion';
import {
  ARCTIC_POLAR_ISLAND,
  getArcticIslandCoastRadiusAtAngle,
  getSaharaIslandCoastRadiusAtAngle,
  SAHARA_DESERT_ISLAND,
} from '../game/polarDesertIslands';
import {
  getSacredRomanCoastRadiusAtAngle,
  SACRED_ROMAN_ISLAND,
} from '../game/sacredRomanIslands';
import { RAIL_LINES, RAIL_STATIONS, ROAD_TUNNELS } from '../game/transitNetwork';
import type { HudSnapshot } from '../game/types';
import {
  getMallFloorIndexAtY,
  isInsideUndergroundMall3D,
  UNDERGROUND_MALL_BOUNDS,
} from '../game/undergroundMall';
import {
  GEO_SURFACE_PORTAL_PLAZA,
  UNDERGROUND_CITY_BOUNDS,
  UNDERGROUND_CITY_BUILDINGS,
  UNDERGROUND_CITY_PORTALS,
  UNDERGROUND_INTERCITY_TUNNELS,
  UNDERGROUND_MARKET_STALLS,
  UNDERGROUND_OUTPOST_PLAZAS,
  UNDERGROUND_PLANTATIONS,
  UNDERGROUND_RICE_TERRACES,
  UNDERGROUND_TOURIST_LOST_CITY_SITE,
  UNDERGROUND_VILLAGE_GARDENS,
} from '../game/undergroundCity';
import {
  KOSMODROM_PAD_BOUNDS,
  SPACE_CITY_BUILDINGS,
  SPACE_CITY_BOUNDS,
} from '../game/spaceCity';
import {
  AQUA_SUB_DOCK_PORTAL,
  AQUA_SURFACE_PORTAL_PLAZA,
  UNDERWATER_CITY_BOUNDS,
  UNDERWATER_CITY_BUILDINGS,
} from '../game/underwaterCity';
import { CITY_LAYOUT } from '../game/worldData';

interface CityMinimapProps {
  playerX: number;
  playerY?: number;
  playerZ: number;
  worldRealm?: HudSnapshot['worldRealm'];
  cameraYaw: number;
  wantedLevel: number;
  districtName?: string;
  activeMission: HudSnapshot['activeMission'];
  availableMissions: HudSnapshot['availableMissions'];
  trafficMarkers: HudSnapshot['trafficMarkers'];
  remotePlayerMarkers?: HudSnapshot['remotePlayerMarkers'];
  selfGroupId?: string | null;
  showGroupMarkers?: boolean;
  compact?: boolean;
  onOpenAtlas?: () => void;
}

export const CityMinimap: FC<CityMinimapProps> = ({
  playerX,
  playerY = 0,
  playerZ,
  worldRealm = 'surface',
  cameraYaw,
  wantedLevel,
  activeMission,
  availableMissions,
  trafficMarkers,
  remotePlayerMarkers = [],
  selfGroupId = null,
  showGroupMarkers = true,
  compact = false,
  onOpenAtlas,
}) => {
  // Player-centered 230m x 230m tactical open-world radar
  const mapSpan = 230;
  const halfSpan = mapSpan * 0.5;
  const minX = playerX - halfSpan;
  const minZ = playerZ - halfSpan;
  const toSvgX = (x: number) => ((x - minX) / mapSpan) * 100;
  const toSvgZ = (z: number) => ((z - minZ) / mapSpan) * 100;
  const toSvgLen = (len: number) => (len / mapSpan) * 100;

  const px = 50;
  const pz = 50;
  const deg = (-cameraYaw * 180) / Math.PI;

  const isInRadar = (sx: number, sy: number, pad = 2) =>
    sx >= -pad && sx <= 100 + pad && sy >= -pad && sy <= 100 + pad;

  const insideMall = isInsideUndergroundMall3D(playerX, playerY, playerZ);
  const mallFloor = insideMall ? getMallFloorIndexAtY(playerY) : null;
  const activeRealm: 'surface' | 'underground' | 'underwater' | 'space' | 'earth_core' | 'solomon_temple' | 'bible_archive' =
    worldRealm !== 'surface'
      ? worldRealm
      : playerY <= -290
        ? 'earth_core'
        : playerY <= -185
          ? 'underwater'
          : playerY <= -120
            ? 'underground'
            : playerY >= 120
              ? 'space'
              : 'surface';
  const isSubterranean = playerY <= -3.5 && activeRealm === 'surface';

  const activeTargetSvg = activeMission
    ? {
        x: toSvgX(activeMission.targetX),
        y: toSvgZ(activeMission.targetZ),
      }
    : null;

  const offRadarMissionEdge = (() => {
    if (!activeTargetSvg || isInRadar(activeTargetSvg.x, activeTargetSvg.y, -4)) {
      return null;
    }
    const dx = activeTargetSvg.x - px;
    const dy = activeTargetSvg.y - pz;
    const dist = Math.hypot(dx, dy) || 1;
    const edgeRadius = 44.5;
    return {
      x: px + (dx / dist) * edgeRadius,
      y: pz + (dy / dist) * edgeRadius,
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI + 90,
    };
  })();

  const mallHubX = toSvgX((UNDERGROUND_MALL_BOUNDS.minX + UNDERGROUND_MALL_BOUNDS.maxX) * 0.5);
  const mallHubZ = toSvgZ((UNDERGROUND_MALL_BOUNDS.minZ + UNDERGROUND_MALL_BOUNDS.maxZ) * 0.5);

  return (
    <div
      className="pointer-events-auto w-[134px] sm:w-[178px] rounded-xl border border-sky-400/35 shadow-2xl overflow-hidden"
      style={{ backgroundColor: 'rgba(8, 14, 28, 0.94)' }}
      aria-label="Console tactical minimap with open-world atlas trigger"
    >
      {/* Instrument Header Bar */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="minimap-atlas-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenAtlas?.();
        }}
        title="Buka Peta Konsol Dunia & Direktori Mall 30 Lantai (N)"
        className="w-full flex items-center justify-between gap-1 px-2 py-1 border-b border-sky-400/20 text-[9px] sm:text-[10px] font-semibold tracking-wide text-slate-200 hover:bg-slate-800/80 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-1 min-w-0 truncate">
          <Compass className="w-3 h-3 text-sky-400 shrink-0" />
          <span className="truncate font-mono uppercase">
            {activeRealm === 'earth_core'
              ? 'GOA DASAR BUMI'
              : activeRealm === 'underground'
                ? 'DESA BAWAH TANAH'
                : activeRealm === 'underwater'
                  ? 'SAMUDRA (-232M)'
                  : activeRealm === 'space'
                    ? 'ORBIT ANTARIKSA'
                    : mallFloor
                      ? `MALL B${mallFloor}`
                      : isSubterranean
                        ? 'BAWAH TANAH'
                        : 'PETA KONSOL'}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 text-sky-300 font-mono shrink-0">
          <span>[N]</span>
          <Maximize2 className="w-2.5 h-2.5" />
        </span>
      </button>

      {/* Main High-Graphic Cartography Viewport */}
      <div className="p-1 sm:p-1.5">
        <svg
          viewBox="0 0 100 100"
          className={`${compact ? 'w-full h-[94px]' : 'w-full aspect-square'} rounded-lg border border-sky-300/25 block`}
        >
          <defs>
            <clipPath id="openworld-radar-clip">
              <rect x="0" y="0" width="100" height="100" rx="2.5" />
            </clipPath>
            <linearGradient id="radar-ocean-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#071a2d" />
              <stop offset="55%" stopColor="#0b2942" />
              <stop offset="100%" stopColor="#123d5e" />
            </linearGradient>
            <linearGradient id="radar-fov-beam" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g clipPath="url(#openworld-radar-clip)">
            {activeRealm === 'earth_core' ? (
              <>
                <rect x="0" y="0" width="100" height="100" fill="#170d08" />
                <circle
                  cx={toSvgX(BALI_PARADISE_ISLAND.cx)}
                  cy={toSvgZ(BALI_PARADISE_ISLAND.cz)}
                  r={toSvgLen(72)}
                  fill="#291911"
                  stroke="#f59e0b"
                  strokeOpacity="0.85"
                  strokeWidth="0.9"
                />
                <circle
                  cx={toSvgX(BALI_PARADISE_ISLAND.cx)}
                  cy={toSvgZ(BALI_PARADISE_ISLAND.cz)}
                  r={toSvgLen(18.5)}
                  fill="none"
                  stroke="#f97316"
                  strokeOpacity="0.85"
                  strokeWidth="2.2"
                />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
                  const ang = ((idx + 0.5) * Math.PI) / 4;
                  const rx = BALI_PARADISE_ISLAND.cx + Math.cos(ang) * 42;
                  const rz = BALI_PARADISE_ISLAND.cz + Math.sin(ang) * 42;
                  return (
                    <circle
                      key={`ec_pav_${idx}`}
                      cx={toSvgX(rx)}
                      cy={toSvgZ(rz)}
                      r={toSvgLen(5.5)}
                      fill="#78350f"
                      stroke="#fbbf24"
                      strokeWidth="0.5"
                    />
                  );
                })}
                <circle
                  cx={toSvgX(BALI_PARADISE_ISLAND.cx)}
                  cy={toSvgZ(BALI_PARADISE_ISLAND.cz)}
                  r={toSvgLen(4.2)}
                  fill="#fbbf24"
                />
                <circle
                  cx={toSvgX(BALI_PARADISE_ISLAND.cx)}
                  cy={toSvgZ(BALI_PARADISE_ISLAND.cz - 56.5)}
                  r={toSvgLen(3.6)}
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="0.45"
                />
              </>
            ) : activeRealm === 'underground' ? (
              <>
                <rect x="0" y="0" width="100" height="100" fill="#140d0a" />
                {[-25, 0, 25, 50, 75, 100, 125].map((offset) => {
                  const worldStep = 50;
                  const gx = toSvgX(Math.floor(playerX / worldStep) * worldStep + (offset - 50) * 2);
                  const gz = toSvgZ(Math.floor(playerZ / worldStep) * worldStep + (offset - 50) * 2);
                  return (
                    <g key={`ugrid_${offset}`} opacity="0.2">
                      <line x1={gx} y1="0" x2={gx} y2="100" stroke="#f59e0b" strokeWidth="0.3" />
                      <line x1="0" y1={gz} x2="100" y2={gz} stroke="#f59e0b" strokeWidth="0.3" />
                    </g>
                  );
                })}
                {/* 9 Intercity Subterranean Tunnels (-168m) */}
                {UNDERGROUND_INTERCITY_TUNNELS.map((t) => (
                  <rect
                    key={t.id}
                    x={toSvgX(t.axis === 'x' ? t.start : t.crossCenter - t.roadWidth * 0.5)}
                    y={toSvgZ(t.axis === 'x' ? t.crossCenter - t.roadWidth * 0.5 : t.start)}
                    width={toSvgLen(t.axis === 'x' ? t.end - t.start : t.roadWidth)}
                    height={toSvgLen(t.axis === 'x' ? t.roadWidth : t.end - t.start)}
                    fill="#3a281d"
                    stroke="#d97706"
                    strokeOpacity="0.6"
                    strokeWidth="0.45"
                  />
                ))}
                {/* 7 Subterranean Outpost Courtyards */}
                {UNDERGROUND_OUTPOST_PLAZAS.map((o) => (
                  <rect
                    key={o.id}
                    x={toSvgX(o.minX)}
                    y={toSvgZ(o.minZ)}
                    width={toSvgLen(o.maxX - o.minX)}
                    height={toSvgLen(o.maxZ - o.minZ)}
                    rx="2"
                    fill="#2b1b12"
                    stroke="#f59e0b"
                    strokeWidth="0.6"
                  />
                ))}
                <rect
                  x={toSvgX(UNDERGROUND_CITY_BOUNDS.minX)}
                  y={toSvgZ(UNDERGROUND_CITY_BOUNDS.minZ)}
                  width={toSvgLen(UNDERGROUND_CITY_BOUNDS.maxX - UNDERGROUND_CITY_BOUNDS.minX)}
                  height={toSvgLen(UNDERGROUND_CITY_BOUNDS.maxZ - UNDERGROUND_CITY_BOUNDS.minZ)}
                  rx="4"
                  fill="#241913"
                  stroke="#d97706"
                  strokeOpacity="0.65"
                  strokeWidth="0.8"
                />
                {/* Central Jade Lotus Pond */}
                <circle
                  cx={toSvgX(UNDERGROUND_CITY_BOUNDS.cx)}
                  cy={toSvgZ(UNDERGROUND_CITY_BOUNDS.cz)}
                  r={toSvgLen(18)}
                  fill="#0f766e"
                  fillOpacity="0.72"
                  stroke="#fbbf24"
                  strokeWidth="0.6"
                />
                {/* Cross bridges & cobblestone village loop */}
                <rect
                  x={toSvgX(UNDERGROUND_CITY_BOUNDS.cx - 4)}
                  y={toSvgZ(UNDERGROUND_CITY_BOUNDS.minZ + 8)}
                  width={toSvgLen(8)}
                  height={toSvgLen(UNDERGROUND_CITY_BOUNDS.maxZ - UNDERGROUND_CITY_BOUNDS.minZ - 16)}
                  fill="#443328"
                  opacity="0.85"
                />
                <rect
                  x={toSvgX(UNDERGROUND_CITY_BOUNDS.minX + 8)}
                  y={toSvgZ(UNDERGROUND_CITY_BOUNDS.cz - 4)}
                  width={toSvgLen(UNDERGROUND_CITY_BOUNDS.maxX - UNDERGROUND_CITY_BOUNDS.minX - 16)}
                  height={toSvgLen(8)}
                  fill="#443328"
                  opacity="0.85"
                />
                {/* 4 Sawah Terasering (Rice Terraces) */}
                {UNDERGROUND_RICE_TERRACES.map((sw) => (
                  <rect
                    key={sw.id}
                    x={toSvgX(sw.cx - sw.width * 0.5)}
                    y={toSvgZ(sw.cz - sw.depth * 0.5)}
                    width={toSvgLen(sw.width)}
                    height={toSvgLen(sw.depth)}
                    rx="1"
                    fill="#365314"
                    fillOpacity="0.82"
                    stroke="#84cc16"
                    strokeWidth="0.45"
                  />
                ))}
                {/* 4 Perkebunan Plots */}
                {UNDERGROUND_PLANTATIONS.map((kb) => (
                  <rect
                    key={kb.id}
                    x={toSvgX(kb.cx - kb.width * 0.5)}
                    y={toSvgZ(kb.cz - kb.depth * 0.5)}
                    width={toSvgLen(kb.width)}
                    height={toSvgLen(kb.depth)}
                    rx="1"
                    fill="#14532d"
                    fillOpacity="0.82"
                    stroke="#4ade80"
                    strokeWidth="0.4"
                  />
                ))}
                {/* Market Stalls */}
                {UNDERGROUND_MARKET_STALLS.map((ms) => (
                  <circle
                    key={ms.id}
                    cx={toSvgX(ms.x)}
                    cy={toSvgZ(ms.z)}
                    r={toSvgLen(1.5)}
                    fill="#dc2626"
                    stroke="#fef3c7"
                    strokeWidth="0.25"
                  />
                ))}
                {/* Village Gardens (Waterwheels, Peach Pavilion, Bamboo) */}
                {UNDERGROUND_VILLAGE_GARDENS.map((vg) => (
                  <circle
                    key={vg.id}
                    cx={toSvgX(vg.x)}
                    cy={toSvgZ(vg.z)}
                    r={toSvgLen(vg.radius)}
                    fill={vg.kind === 'peach_pavilion' ? '#f472b6' : '#3f6212'}
                    fillOpacity="0.78"
                    stroke="#fef3c7"
                    strokeWidth="0.35"
                  />
                ))}
                {/* Tourist Attraction: Miniature Lost City of China & Terracotta Warriors */}
                <rect
                  x={toSvgX(UNDERGROUND_TOURIST_LOST_CITY_SITE.cx - UNDERGROUND_TOURIST_LOST_CITY_SITE.width * 0.5)}
                  y={toSvgZ(UNDERGROUND_TOURIST_LOST_CITY_SITE.cz - UNDERGROUND_TOURIST_LOST_CITY_SITE.depth * 0.5)}
                  width={toSvgLen(UNDERGROUND_TOURIST_LOST_CITY_SITE.width)}
                  height={toSvgLen(UNDERGROUND_TOURIST_LOST_CITY_SITE.depth)}
                  rx="1.2"
                  fill="#92400e"
                  fillOpacity="0.88"
                  stroke="#fbbf24"
                  strokeWidth="0.7"
                />
                {/* Underground Village Buildings */}
                {UNDERGROUND_CITY_BUILDINGS.map(({ spec: ub }) => (
                  <rect
                    key={ub.id}
                    x={toSvgX(ub.x - ub.width * 0.5)}
                    y={toSvgZ(ub.z - ub.depth * 0.5)}
                    width={toSvgLen(ub.width)}
                    height={toSvgLen(ub.depth)}
                    rx="1"
                    fill="#7c2d12"
                    stroke="#fbbf24"
                    strokeWidth="0.65"
                  />
                ))}
                {/* All 8 Subterranean Stone Gate Portals */}
                {UNDERGROUND_CITY_PORTALS.map((pt) => (
                  <polygon
                    key={`ug_pt_${pt.id}`}
                    points={`${toSvgX(pt.ugX)},${toSvgZ(pt.ugZ) - 3} ${toSvgX(pt.ugX) + 3},${toSvgZ(pt.ugZ)} ${toSvgX(pt.ugX)},${toSvgZ(pt.ugZ) + 3} ${toSvgX(pt.ugX) - 3},${toSvgZ(pt.ugZ)}`}
                    fill="#dc2626"
                    stroke="#fde68a"
                    strokeWidth="0.7"
                  />
                ))}
              </>
            ) : activeRealm === 'underwater' ? (
              <>
                <rect x="0" y="0" width="100" height="100" fill="#031322" />
                {[-25, 0, 25, 50, 75, 100, 125].map((offset) => {
                  const worldStep = 50;
                  const gx = toSvgX(Math.floor(playerX / worldStep) * worldStep + (offset - 50) * 2);
                  const gz = toSvgZ(Math.floor(playerZ / worldStep) * worldStep + (offset - 50) * 2);
                  return (
                    <g key={`aqgrid_${offset}`} opacity="0.22">
                      <line x1={gx} y1="0" x2={gx} y2="100" stroke="#22d3ee" strokeWidth="0.3" />
                      <line x1="0" y1={gz} x2="100" y2={gz} stroke="#22d3ee" strokeWidth="0.3" />
                    </g>
                  );
                })}
                {/* Pressure Glass Biodome Floor & Outer Dome Rim */}
                <circle
                  cx={toSvgX(UNDERWATER_CITY_BOUNDS.cx)}
                  cy={toSvgZ(UNDERWATER_CITY_BOUNDS.cz)}
                  r={toSvgLen(74)}
                  fill="#08243b"
                  stroke="#22d3ee"
                  strokeOpacity="0.65"
                  strokeWidth="0.9"
                />
                {/* Aqua-Canal Ring */}
                <circle
                  cx={toSvgX(UNDERWATER_CITY_BOUNDS.cx)}
                  cy={toSvgZ(UNDERWATER_CITY_BOUNDS.cz)}
                  r={toSvgLen(UNDERWATER_CITY_BOUNDS.canalRadius)}
                  fill="#0284c7"
                  fillOpacity="0.6"
                  stroke="#67e8f9"
                  strokeWidth="0.65"
                />
                {/* Hub Island & 4 Causeways */}
                <circle
                  cx={toSvgX(UNDERWATER_CITY_BOUNDS.cx)}
                  cy={toSvgZ(UNDERWATER_CITY_BOUNDS.cz)}
                  r={toSvgLen(UNDERWATER_CITY_BOUNDS.hubIslandRadius)}
                  fill="#0f324d"
                  stroke="#38bdf8"
                  strokeWidth="0.45"
                />
                <rect
                  x={toSvgX(UNDERWATER_CITY_BOUNDS.cx - 4.4)}
                  y={toSvgZ(UNDERWATER_CITY_BOUNDS.minZ + 10)}
                  width={toSvgLen(8.8)}
                  height={toSvgLen(UNDERWATER_CITY_BOUNDS.maxZ - UNDERWATER_CITY_BOUNDS.minZ - 20)}
                  fill="#164e63"
                  opacity="0.88"
                />
                <rect
                  x={toSvgX(UNDERWATER_CITY_BOUNDS.minX + 10)}
                  y={toSvgZ(UNDERWATER_CITY_BOUNDS.cz - 4.4)}
                  width={toSvgLen(UNDERWATER_CITY_BOUNDS.maxX - UNDERWATER_CITY_BOUNDS.minX - 20)}
                  height={toSvgLen(8.8)}
                  fill="#164e63"
                  opacity="0.88"
                />
                {/* Underwater Buildings */}
                {UNDERWATER_CITY_BUILDINGS.map(({ spec: ab }) => (
                  <rect
                    key={ab.id}
                    x={toSvgX(ab.x - ab.width * 0.5)}
                    y={toSvgZ(ab.z - ab.depth * 0.5)}
                    width={toSvgLen(ab.width)}
                    height={toSvgLen(ab.depth)}
                    rx="1.2"
                    fill="#0c4a6e"
                    stroke={`#${ab.accentColor.toString(16).padStart(6, '0')}`}
                    strokeWidth="0.75"
                  />
                ))}
                {/* Bathysphere Lift Diamond */}
                <polygon
                  points={`${toSvgX(UNDERWATER_CITY_BOUNDS.portalX)},${toSvgZ(UNDERWATER_CITY_BOUNDS.portalZ) - 3.2} ${toSvgX(UNDERWATER_CITY_BOUNDS.portalX) + 3.2},${toSvgZ(UNDERWATER_CITY_BOUNDS.portalZ)} ${toSvgX(UNDERWATER_CITY_BOUNDS.portalX)},${toSvgZ(UNDERWATER_CITY_BOUNDS.portalZ) + 3.2} ${toSvgX(UNDERWATER_CITY_BOUNDS.portalX) - 3.2},${toSvgZ(UNDERWATER_CITY_BOUNDS.portalZ)}`}
                  fill="#06b6d4"
                  stroke="#cffafe"
                  strokeWidth="0.7"
                />
                {/* Submarine Canal Lock Marker */}
                <circle
                  cx={toSvgX(UNDERWATER_CITY_BOUNDS.subCanalSpawnX)}
                  cy={toSvgZ(UNDERWATER_CITY_BOUNDS.subCanalSpawnZ)}
                  r={toSvgLen(5)}
                  fill="#f59e0b"
                  fillOpacity="0.45"
                  stroke="#fde68a"
                  strokeWidth="0.65"
                />
              </>
            ) : activeRealm === 'space' ? (
              <>
                <rect x="0" y="0" width="100" height="100" fill="#030712" />
                {[-25, 0, 25, 50, 75, 100, 125].map((offset) => {
                  const worldStep = 50;
                  const gx = toSvgX(Math.floor(playerX / worldStep) * worldStep + (offset - 50) * 2);
                  const gz = toSvgZ(Math.floor(playerZ / worldStep) * worldStep + (offset - 50) * 2);
                  return (
                    <g key={`sgrid_${offset}`} opacity="0.18">
                      <line x1={gx} y1="0" x2={gx} y2="100" stroke="#38bdf8" strokeWidth="0.3" />
                      <line x1="0" y1={gz} x2="100" y2={gz} stroke="#38bdf8" strokeWidth="0.3" />
                    </g>
                  );
                })}
                {/* Solar Array Wings */}
                <rect
                  x={toSvgX(SPACE_CITY_BOUNDS.minX - 24)}
                  y={toSvgZ(SPACE_CITY_BOUNDS.cz - 10)}
                  width={toSvgLen(24)}
                  height={toSvgLen(20)}
                  fill="#1e3a8a"
                  stroke="#60a5fa"
                  strokeWidth="0.5"
                />
                <rect
                  x={toSvgX(SPACE_CITY_BOUNDS.maxX)}
                  y={toSvgZ(SPACE_CITY_BOUNDS.cz - 10)}
                  width={toSvgLen(24)}
                  height={toSvgLen(20)}
                  fill="#1e3a8a"
                  stroke="#60a5fa"
                  strokeWidth="0.5"
                />
                {/* Orbital Titanium Colony Deck */}
                <rect
                  x={toSvgX(SPACE_CITY_BOUNDS.minX)}
                  y={toSvgZ(SPACE_CITY_BOUNDS.minZ)}
                  width={toSvgLen(SPACE_CITY_BOUNDS.maxX - SPACE_CITY_BOUNDS.minX)}
                  height={toSvgLen(SPACE_CITY_BOUNDS.maxZ - SPACE_CITY_BOUNDS.minZ)}
                  rx="3"
                  fill="#1e293b"
                  stroke="#38bdf8"
                  strokeOpacity="0.65"
                  strokeWidth="0.8"
                />
                {/* Geodesic Domes */}
                {SPACE_CITY_BUILDINGS.map(({ spec: sb }) => (
                  <circle
                    key={sb.id}
                    cx={toSvgX(sb.x)}
                    cy={toSvgZ(sb.z)}
                    r={toSvgLen(sb.width * 0.52)}
                    fill="#0f172a"
                    stroke={`#${sb.accentColor.toString(16).padStart(6, '0')}`}
                    strokeWidth="0.85"
                  />
                ))}
                {/* Shuttle Return Pad */}
                <circle
                  cx={toSvgX(190)}
                  cy={toSvgZ(522)}
                  r={toSvgLen(9)}
                  fill="#f59e0b"
                  fillOpacity="0.32"
                  stroke="#fbbf24"
                  strokeWidth="0.8"
                />
              </>
            ) : (
              <>
            {/* Deep Ocean Bathymetry Backdrop */}
            <rect x="0" y="0" width="100" height="100" fill="url(#radar-ocean-grad)" />

            {/* Subtle Nautical Latitude / Longitude Grid (every 50m world space) */}
            {[-25, 0, 25, 50, 75, 100, 125].map((offset) => {
              const worldStep = 50;
              const gx = toSvgX(Math.floor(playerX / worldStep) * worldStep + (offset - 50) * 2);
              const gz = toSvgZ(Math.floor(playerZ / worldStep) * worldStep + (offset - 50) * 2);
              return (
                <g key={`grid_${offset}`} opacity="0.18">
                  <line x1={gx} y1="0" x2={gx} y2="100" stroke="#38bdf8" strokeWidth="0.3" />
                  <line x1="0" y1={gz} x2="100" y2={gz} stroke="#38bdf8" strokeWidth="0.3" />
                </g>
              );
            })}

            {/* Coastal Reef Glow Halos under Islands & Cities */}
            {CITY_LAYOUT.cities.map((city) => (
              <rect
                key={`reef_${city.id}`}
                x={toSvgX(city.landMinX) - 1.6}
                y={toSvgZ(city.landMinZ) - 1.6}
                width={toSvgLen(city.landMaxX - city.landMinX) + 3.2}
                height={toSvgLen(city.landMaxZ - city.landMinZ) + 3.2}
                rx="3"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.22"
                strokeWidth="1.2"
              />
            ))}

            {/* City Island Foundations, Rim Highlights & Multi-Lane Road Grids */}
            {CITY_LAYOUT.cities.map((city) => {
              const x1 = toSvgX(city.landMinX);
              const z1 = toSvgZ(city.landMinZ);
              const w = toSvgLen(city.landMaxX - city.landMinX);
              const h = toSvgLen(city.landMaxZ - city.landMinZ);
              const roadW = toSvgLen(CITY_LAYOUT.roadWidth);
              return (
                <g key={city.id}>
                  <rect
                    x={x1}
                    y={z1}
                    width={w}
                    height={h}
                    rx="1.8"
                    fill="#1f2c3f"
                    stroke="#7dd3fc"
                    strokeOpacity="0.45"
                    strokeWidth="0.55"
                  />
                  {city.roadCentersX.map((rx) => {
                    const roadX = toSvgX(rx);
                    return (
                      <g key={`rx_${city.id}_${rx}`}>
                        <rect
                          x={roadX - roadW * 0.5}
                          y={z1}
                          width={roadW}
                          height={h}
                          fill="#0f172a"
                        />
                        <line
                          x1={roadX}
                          y1={z1}
                          x2={roadX}
                          y2={z1 + h}
                          stroke="#64748b"
                          strokeWidth="0.26"
                          strokeDasharray="1.1 1.1"
                        />
                      </g>
                    );
                  })}
                  {city.roadCentersZ.map((rz) => {
                    const roadZ = toSvgZ(rz);
                    return (
                      <g key={`rz_${city.id}_${rz}`}>
                        <rect
                          x={x1}
                          y={roadZ - roadW * 0.5}
                          width={w}
                          height={roadW}
                          fill="#0f172a"
                        />
                        <line
                          x1={x1}
                          y1={roadZ}
                          x2={x1 + w}
                          y2={roadZ}
                          stroke="#64748b"
                          strokeWidth="0.26"
                          strokeDasharray="1.1 1.1"
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {/* Airports: aprons, connector roads, runways & centerlines */}
            {CITY_LAYOUT.airports.map((ap) => {
              const ax = toSvgX(ap.apronMinX);
              const az = toSvgZ(ap.apronMinZ);
              const aw = toSvgLen(ap.apronMaxX - ap.apronMinX);
              const ah = toSvgLen(ap.apronMaxZ - ap.apronMinZ);
              const r1x = toSvgX(ap.runwayStartX);
              const r2x = toSvgX(ap.runwayEndX);
              const rz = toSvgZ(ap.runwayZ);
              return (
                <g key={ap.id}>
                  {ap.connectorRects.map((rect, idx) => (
                    <rect
                      key={`conn_${ap.id}_${idx}`}
                      x={toSvgX(rect.minX)}
                      y={toSvgZ(rect.minZ)}
                      width={toSvgLen(rect.maxX - rect.minX)}
                      height={toSvgLen(rect.maxZ - rect.minZ)}
                      fill="#253247"
                    />
                  ))}
                  <rect
                    x={ax}
                    y={az}
                    width={aw}
                    height={ah}
                    rx="1.2"
                    fill="#2b394f"
                    stroke="#94a3b8"
                    strokeWidth="0.5"
                  />
                  <line x1={r1x} y1={rz} x2={r2x} y2={rz} stroke="#090d16" strokeWidth="3.0" />
                  <line
                    x1={r1x}
                    y1={rz}
                    x2={r2x}
                    y2={rz}
                    stroke="#f8fafc"
                    strokeWidth="0.55"
                    strokeDasharray="2.2 1.5"
                  />
                </g>
              );
            })}

            {/* Intercity Suspension Bridges */}
            {CITY_LAYOUT.bridges.map((br) => {
              const totalW = br.roadWidth + br.sidewalkWidth * 2;
              if (br.axis === 'x') {
                return (
                  <g key={br.id}>
                    <rect
                      x={toSvgX(br.start)}
                      y={toSvgZ(br.crossCenter - totalW * 0.5)}
                      width={toSvgLen(br.end - br.start)}
                      height={toSvgLen(totalW)}
                      fill="#334155"
                      stroke="#cbd5e1"
                      strokeWidth="0.45"
                    />
                    {br.towerPositions.map((tx) => (
                      <circle
                        key={`bt_${br.id}_${tx}`}
                        cx={toSvgX(tx)}
                        cy={toSvgZ(br.crossCenter)}
                        r="1.35"
                        fill="#f59e0b"
                        stroke="#0f172a"
                        strokeWidth="0.4"
                      />
                    ))}
                  </g>
                );
              }
              return (
                <g key={br.id}>
                  <rect
                    x={toSvgX(br.crossCenter - totalW * 0.5)}
                    y={toSvgZ(br.start)}
                    width={toSvgLen(totalW)}
                    height={toSvgLen(br.end - br.start)}
                    fill="#334155"
                    stroke="#cbd5e1"
                    strokeWidth="0.45"
                  />
                  {br.towerPositions.map((tz) => (
                    <circle
                      key={`bt_${br.id}_${tz}`}
                      cx={toSvgX(br.crossCenter)}
                      cy={toSvgZ(tz)}
                      r="1.35"
                      fill="#f59e0b"
                      stroke="#0f172a"
                      strokeWidth="0.4"
                    />
                  ))}
                </g>
              );
            })}

            {/* City 1 East Coast Wharf, Beach & Tourist Pier */}
            <rect x={toSvgX(89)} y={toSvgZ(-86)} width={toSvgLen(14.5)} height={toSvgLen(72)} fill="#475569" />
            <rect x={toSvgX(95)} y={toSvgZ(8)} width={toSvgLen(13.5)} height={toSvgLen(86)} rx="1.2" fill="#d9be82" />
            <rect x={toSvgX(95)} y={toSvgZ(39)} width={toSvgLen(23.5)} height={toSvgLen(6)} fill="#b87b48" />

            {/* Uninhabited Tropical Islands & Boat Piers */}
            {UNINHABITED_ISLANDS.map((isl) => (
              <g key={isl.id}>
                <circle
                  cx={toSvgX(isl.cx)}
                  cy={toSvgZ(isl.cz)}
                  r={toSvgLen(isl.radius + 3)}
                  fill="#0ea5e9"
                  fillOpacity="0.16"
                />
                <circle
                  cx={toSvgX(isl.cx)}
                  cy={toSvgZ(isl.cz)}
                  r={toSvgLen(isl.radius)}
                  fill="#d9be82"
                  stroke="#94a3b8"
                  strokeWidth="0.4"
                />
                <circle
                  cx={toSvgX(isl.cx)}
                  cy={toSvgZ(isl.cz)}
                  r={toSvgLen(isl.plateauRadius)}
                  fill="#2f7046"
                />
                <rect
                  x={toSvgX(isl.pier.minX)}
                  y={toSvgZ(isl.pier.minZ)}
                  width={toSvgLen(isl.pier.maxX - isl.pier.minX)}
                  height={toSvgLen(isl.pier.maxZ - isl.pier.minZ)}
                  fill="#b87b48"
                />
              </g>
            ))}

            {/* Pulau Bali Baru (Ekspansi: Gunung Agung, Tirta Gangga, Puri Ubud, Kecak & Uluwatu) */}
            <g key="minimap_bali_island">
              {(() => {
                const segs = 48;
                const makePoly = (scale: number, pad = 0) =>
                  Array.from({ length: segs }, (_, idx) => {
                    const a = (idx / segs) * Math.PI * 2;
                    const r = getBaliIslandCoastRadiusAtAngle(a) * scale + pad;
                    return `${toSvgX(BALI_PARADISE_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${toSvgZ(BALI_PARADISE_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                  }).join(' ');
                return (
                  <>
                    <polygon points={makePoly(1, 5.5)} fill="#0ea5e9" fillOpacity="0.18" />
                    <polygon
                      points={makePoly(1)}
                      fill="#ead49a"
                      stroke="#fcd34d"
                      strokeWidth="0.45"
                    />
                    <polygon points={makePoly(0.8)} fill="#2f7d43" />
                  </>
                );
              })()}
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.gunungAgungPeak.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.gunungAgungPeak.z)}
                r={toSvgLen(18)}
                fill="#57534e"
                stroke="#f59e0b"
                strokeWidth="0.45"
              />
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.gunungAgungPeak.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.gunungAgungPeak.z)}
                r={toSvgLen(5)}
                fill="#1f2937"
              />
              <rect
                x={toSvgX(BALI_PARADISE_ISLAND.pier.minX)}
                y={toSvgZ(BALI_PARADISE_ISLAND.pier.minZ)}
                width={toSvgLen(BALI_PARADISE_ISLAND.pier.maxX - BALI_PARADISE_ISLAND.pier.minX)}
                height={toSvgLen(BALI_PARADISE_ISLAND.pier.maxZ - BALI_PARADISE_ISLAND.pier.minZ)}
                fill="#b87b48"
              />
              {/* Tirta Gangga Water Palace */}
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.tirtaGanggaPos.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.tirtaGanggaPos.z)}
                r={toSvgLen(5.5)}
                fill="#06b6d4"
                fillOpacity="0.72"
                stroke="#bae6fd"
                strokeWidth="0.4"
              />
              {/* Air Terjun Sekumpul */}
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.waterfallPos.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.waterfallPos.z)}
                r={toSvgLen(3.6)}
                fill="#38bdf8"
                stroke="#e0f2fe"
                strokeWidth="0.35"
              />
              {/* Puri Ubud */}
              <rect
                x={toSvgX(BALI_PARADISE_ISLAND.puriUbudPos.x - 4.5)}
                y={toSvgZ(BALI_PARADISE_ISLAND.puriUbudPos.z - 4.5)}
                width={toSvgLen(9)}
                height={toSvgLen(9)}
                rx="0.6"
                fill="#b91c1c"
                stroke="#fcd34d"
                strokeWidth="0.4"
              />
              {/* Panggung Tari Kecak */}
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.kecakStagePos.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.kecakStagePos.z)}
                r={toSvgLen(4.4)}
                fill="#ea580c"
                stroke="#fed7aa"
                strokeWidth="0.4"
              />
              {/* Pura Luhur Uluwatu & Tanah Lot */}
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.uluwatuPos.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.uluwatuPos.z)}
                r={toSvgLen(3.8)}
                fill="#a855f7"
                stroke="#f3e8ff"
                strokeWidth="0.4"
              />
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.tanahLotPos.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.tanahLotPos.z)}
                r={toSvgLen(3.6)}
                fill="#92400e"
                stroke="#fde68a"
                strokeWidth="0.4"
              />
              {/* Goa Agung */}
              <circle
                cx={toSvgX(BALI_PARADISE_ISLAND.cavePos.x)}
                cy={toSvgZ(BALI_PARADISE_ISLAND.cavePos.z)}
                r={toSvgLen(4.2)}
                fill="#d97706"
                stroke="#fef3c7"
                strokeWidth="0.45"
              />
            </g>

            {/* Pulau Gurun Sahara & Oasis */}
            <g key="minimap_sahara_island">
              {(() => {
                const segs = 40;
                const makePoly = (scale: number, pad = 0) =>
                  Array.from({ length: segs }, (_, idx) => {
                    const a = (idx / segs) * Math.PI * 2;
                    const r = getSaharaIslandCoastRadiusAtAngle(a) * scale + pad;
                    return `${toSvgX(SAHARA_DESERT_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${toSvgZ(SAHARA_DESERT_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                  }).join(' ');
                return (
                  <>
                    <polygon points={makePoly(1, 5)} fill="#0ea5e9" fillOpacity="0.16" />
                    <polygon points={makePoly(1)} fill="#eab354" stroke="#fde68a" strokeWidth="0.45" />
                    <polygon points={makePoly(0.76)} fill="#d99a3e" fillOpacity="0.65" />
                  </>
                );
              })()}
              <circle
                cx={toSvgX(SAHARA_DESERT_ISLAND.oasisPos.x)}
                cy={toSvgZ(SAHARA_DESERT_ISLAND.oasisPos.z)}
                r={toSvgLen(SAHARA_DESERT_ISLAND.oasisPos.radius)}
                fill="#14b8a6"
                stroke="#4ade80"
                strokeWidth="0.55"
              />
              <circle
                cx={toSvgX(SAHARA_DESERT_ISLAND.campPos.x)}
                cy={toSvgZ(SAHARA_DESERT_ISLAND.campPos.z)}
                r={toSvgLen(3.6)}
                fill="#dc2626"
                stroke="#fef3c7"
                strokeWidth="0.4"
              />
              <circle
                cx={toSvgX(SAHARA_DESERT_ISLAND.ruinsPos.x)}
                cy={toSvgZ(SAHARA_DESERT_ISLAND.ruinsPos.z)}
                r={toSvgLen(3.2)}
                fill="#b45309"
                stroke="#fcd34d"
                strokeWidth="0.35"
              />
              <rect
                x={toSvgX(SAHARA_DESERT_ISLAND.pier.minX)}
                y={toSvgZ(SAHARA_DESERT_ISLAND.pier.minZ)}
                width={toSvgLen(SAHARA_DESERT_ISLAND.pier.maxX - SAHARA_DESERT_ISLAND.pier.minX)}
                height={toSvgLen(SAHARA_DESERT_ISLAND.pier.maxZ - SAHARA_DESERT_ISLAND.pier.minZ)}
                fill="#9c6533"
              />
            </g>

            {/* Pulau Kutub Utara (Salju & Aurora) */}
            <g key="minimap_arctic_island">
              {(() => {
                const segs = 40;
                const makePoly = (scale: number, pad = 0) =>
                  Array.from({ length: segs }, (_, idx) => {
                    const a = (idx / segs) * Math.PI * 2;
                    const r = getArcticIslandCoastRadiusAtAngle(a) * scale + pad;
                    return `${toSvgX(ARCTIC_POLAR_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${toSvgZ(ARCTIC_POLAR_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                  }).join(' ');
                return (
                  <>
                    <polygon points={makePoly(1, 5.5)} fill="#38bdf8" fillOpacity="0.24" />
                    <polygon points={makePoly(1)} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="0.45" />
                    <polygon points={makePoly(0.8)} fill="#f8fafc" />
                  </>
                );
              })()}
              <circle
                cx={toSvgX(ARCTIC_POLAR_ISLAND.icePondPos.x)}
                cy={toSvgZ(ARCTIC_POLAR_ISLAND.icePondPos.z)}
                r={toSvgLen(ARCTIC_POLAR_ISLAND.icePondPos.radius)}
                fill="#38bdf8"
                stroke="#bae6fd"
                strokeWidth="0.45"
              />
              <circle
                cx={toSvgX(ARCTIC_POLAR_ISLAND.iglooVillagePos.x)}
                cy={toSvgZ(ARCTIC_POLAR_ISLAND.iglooVillagePos.z)}
                r={toSvgLen(4.5)}
                fill="#cbd5e1"
                stroke="#f97316"
                strokeWidth="0.4"
              />
              <rect
                x={toSvgX(ARCTIC_POLAR_ISLAND.pier.minX)}
                y={toSvgZ(ARCTIC_POLAR_ISLAND.pier.minZ)}
                width={toSvgLen(ARCTIC_POLAR_ISLAND.pier.maxX - ARCTIC_POLAR_ISLAND.pier.minX)}
                height={toSvgLen(ARCTIC_POLAR_ISLAND.pier.maxZ - ARCTIC_POLAR_ISLAND.pier.minZ)}
                fill="#5c4738"
              />
            </g>

            {/* Pulau Ziarah & Sejarah Romawi (Perjalanan Yesus & Tersorium) */}
            <g key="minimap_sacred_island">
              {(() => {
                const segs = 40;
                const makePoly = (scale: number, pad = 0) =>
                  Array.from({ length: segs }, (_, idx) => {
                    const a = (idx / segs) * Math.PI * 2;
                    const r = getSacredRomanCoastRadiusAtAngle(a) * scale + pad;
                    return `${toSvgX(SACRED_ROMAN_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${toSvgZ(SACRED_ROMAN_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                  }).join(' ');
                return (
                  <>
                    <polygon points={makePoly(1, 5)} fill="#38bdf8" fillOpacity="0.18" />
                    <polygon points={makePoly(1)} fill="#dfd1b1" stroke="#fde68a" strokeWidth="0.45" />
                    <polygon points={makePoly(0.76)} fill="#7d9254" fillOpacity="0.72" />
                  </>
                );
              })()}
              <circle
                cx={toSvgX(SACRED_ROMAN_ISLAND.jordanPoolPos.x)}
                cy={toSvgZ(SACRED_ROMAN_ISLAND.jordanPoolPos.z)}
                r={toSvgLen(SACRED_ROMAN_ISLAND.jordanPoolPos.radius)}
                fill="#14b8a6"
                stroke="#bae6fd"
                strokeWidth="0.4"
              />
              <circle
                cx={toSvgX(SACRED_ROMAN_ISLAND.golgotaPos.x)}
                cy={toSvgZ(SACRED_ROMAN_ISLAND.golgotaPos.z)}
                r={toSvgLen(4.8)}
                fill="#bcae98"
                stroke="#f59e0b"
                strokeWidth="0.4"
              />
              <circle
                cx={toSvgX(SACRED_ROMAN_ISLAND.tersoriumPos.x)}
                cy={toSvgZ(SACRED_ROMAN_ISLAND.tersoriumPos.z)}
                r={toSvgLen(4.5)}
                fill="#e11d48"
                stroke="#fde68a"
                strokeWidth="0.4"
              />
              <rect
                x={toSvgX(SACRED_ROMAN_ISLAND.pier.minX)}
                y={toSvgZ(SACRED_ROMAN_ISLAND.pier.minZ)}
                width={toSvgLen(SACRED_ROMAN_ISLAND.pier.maxX - SACRED_ROMAN_ISLAND.pier.minX)}
                height={toSvgLen(SACRED_ROMAN_ISLAND.pier.maxZ - SACRED_ROMAN_ISLAND.pier.minZ)}
                fill="#9c7238"
              />
            </g>

            {/* Auto-Expansion Coastal Terraces */}
            {AUTO_EXPANSION_TERRACES.map((ter) => (
              <rect
                key={ter.id}
                x={toSvgX(ter.minX)}
                y={toSvgZ(ter.minZ)}
                width={toSvgLen(ter.maxX - ter.minX)}
                height={toSvgLen(ter.maxZ - ter.minZ)}
                rx="1"
                fill="#26364c"
                stroke="#38bdf8"
                strokeWidth="0.45"
              />
            ))}

            {/* City Zoo Reserve & Oceanarium Plaza */}
            <g>
              <rect
                x={toSvgX(ZOO_RESERVE_BOUNDS.minX)}
                y={toSvgZ(ZOO_RESERVE_BOUNDS.minZ)}
                width={toSvgLen(ZOO_RESERVE_BOUNDS.maxX - ZOO_RESERVE_BOUNDS.minX)}
                height={toSvgLen(ZOO_RESERVE_BOUNDS.maxZ - ZOO_RESERVE_BOUNDS.minZ)}
                rx="2"
                fill="#225e3b"
                stroke="#4ade80"
                strokeOpacity="0.65"
                strokeWidth="0.55"
              />
              {/* Oceanarium South Plaza + Dome */}
              <rect
                x={toSvgX(ZOO_OCEANARIUM_PLAZA.minX)}
                y={toSvgZ(ZOO_OCEANARIUM_PLAZA.minZ)}
                width={toSvgLen(ZOO_OCEANARIUM_PLAZA.maxX - ZOO_OCEANARIUM_PLAZA.minX)}
                height={toSvgLen(ZOO_OCEANARIUM_PLAZA.maxZ - ZOO_OCEANARIUM_PLAZA.minZ)}
                rx="1.5"
                fill="#0c4a6e"
                stroke="#38bdf8"
                strokeWidth="0.5"
              />
              <circle
                cx={toSvgX(-189)}
                cy={toSvgZ(183)}
                r={toSvgLen(7.5)}
                fill="#0ea5e9"
                fillOpacity="0.55"
                stroke="#7dd3fc"
                strokeWidth="0.45"
              />
              {/* Liberty SW Overpass (startX=-89.2), Golden-Zoo Junction Pier & West Cendekia Connector + Bridge */}
              <rect x={toSvgX(-113.8)} y={toSvgZ(79.2)} width={toSvgLen(24.6)} height={toSvgLen(5.6)} fill="#475569" />
              <rect x={toSvgX(-113.8)} y={toSvgZ(82)} width={toSvgLen(5.6)} height={toSvgLen(40)} fill="#475569" />
              <rect
                x={toSvgX(GOLDEN_ZOO_JUNCTION_PIER.minX)}
                y={toSvgZ(GOLDEN_ZOO_JUNCTION_PIER.minZ)}
                width={toSvgLen(GOLDEN_ZOO_JUNCTION_PIER.maxX - GOLDEN_ZOO_JUNCTION_PIER.minX)}
                height={toSvgLen(GOLDEN_ZOO_JUNCTION_PIER.maxZ - GOLDEN_ZOO_JUNCTION_PIER.minZ)}
                rx="0.8"
                fill="#334155"
                stroke="#cbd5e1"
                strokeWidth="0.35"
              />
              <rect
                x={toSvgX(CENDEKIA_ZOO_CONNECTOR.minX)}
                y={toSvgZ(CENDEKIA_ZOO_CONNECTOR.minZ)}
                width={toSvgLen(CENDEKIA_ZOO_CONNECTOR.maxX - CENDEKIA_ZOO_CONNECTOR.minX)}
                height={toSvgLen(CENDEKIA_ZOO_CONNECTOR.maxZ - CENDEKIA_ZOO_CONNECTOR.minZ)}
                fill="#0f172a"
              />
              <rect
                x={toSvgX(WEST_ZOO_BRIDGE_BOUNDS.minX)}
                y={toSvgZ(WEST_ZOO_BRIDGE_BOUNDS.minZ)}
                width={toSvgLen(WEST_ZOO_BRIDGE_BOUNDS.maxX - WEST_ZOO_BRIDGE_BOUNDS.minX)}
                height={toSvgLen(WEST_ZOO_BRIDGE_BOUNDS.maxZ - WEST_ZOO_BRIDGE_BOUNDS.minZ)}
                fill="#b87b48"
                stroke="#fde68a"
                strokeWidth="0.35"
              />
              <rect
                x={toSvgX(ZOO_RESERVE_BOUNDS.pier.minX)}
                y={toSvgZ(ZOO_RESERVE_BOUNDS.pier.minZ)}
                width={toSvgLen(ZOO_RESERVE_BOUNDS.pier.maxX - ZOO_RESERVE_BOUNDS.pier.minX)}
                height={toSvgLen(ZOO_RESERVE_BOUNDS.pier.maxZ - ZOO_RESERVE_BOUNDS.pier.minZ)}
                fill="#b87b48"
              />
            </g>

            {/* Pulau Cendekia & Pertahanan */}
            <g>
              <rect
                x={toSvgX(NEW_CIVIC_MILITARY_ISLAND.minX)}
                y={toSvgZ(NEW_CIVIC_MILITARY_ISLAND.minZ)}
                width={toSvgLen(NEW_CIVIC_MILITARY_ISLAND.maxX - NEW_CIVIC_MILITARY_ISLAND.minX)}
                height={toSvgLen(NEW_CIVIC_MILITARY_ISLAND.maxZ - NEW_CIVIC_MILITARY_ISLAND.minZ)}
                rx="1.6"
                fill="#243347"
                stroke="#10b981"
                strokeWidth="0.55"
              />
              <rect x={toSvgX(-360)} y={toSvgZ(160)} width={toSvgLen(29)} height={toSvgLen(60)} rx="0.8" fill="#2f4a32" />
              <rect x={toSvgX(-321)} y={toSvgZ(160)} width={toSvgLen(28)} height={toSvgLen(60)} rx="0.8" fill="#1e4068" />
              {NEW_CIVIC_MILITARY_ISLAND.roadCentersX.map((rx) => (
                <rect
                  key={`ncm_rx_${rx}`}
                  x={toSvgX(rx - NEW_CIVIC_MILITARY_ISLAND.roadWidth * 0.5)}
                  y={toSvgZ(NEW_CIVIC_MILITARY_ISLAND.minZ)}
                  width={toSvgLen(NEW_CIVIC_MILITARY_ISLAND.roadWidth)}
                  height={toSvgLen(NEW_CIVIC_MILITARY_ISLAND.maxZ - NEW_CIVIC_MILITARY_ISLAND.minZ)}
                  fill="#0f172a"
                />
              ))}
              {NEW_CIVIC_MILITARY_ISLAND.roadCentersZ.map((rz) => (
                <rect
                  key={`ncm_rz_${rz}`}
                  x={toSvgX(NEW_CIVIC_MILITARY_ISLAND.minX)}
                  y={toSvgZ(rz - NEW_CIVIC_MILITARY_ISLAND.roadWidth * 0.5)}
                  width={toSvgLen(NEW_CIVIC_MILITARY_ISLAND.maxX - NEW_CIVIC_MILITARY_ISLAND.minX)}
                  height={toSvgLen(NEW_CIVIC_MILITARY_ISLAND.roadWidth)}
                  fill="#0f172a"
                />
              ))}
            </g>

            {/* District Blocks */}
            {CITY_LAYOUT.blocks.map((b) => {
              const sizeSvg = toSvgLen(b.size);
              const xSvg = toSvgX(b.cx) - sizeSvg * 0.5;
              const zSvg = toSvgZ(b.cz) - sizeSvg * 0.5;
              let fill = '#334155';
              if (b.type === 'residential_park' || b.type === 'highland_campus') fill = '#22593a';
              else if (b.type === 'downtown_tower' || b.type === 'downtown_mall') fill = '#273549';
              else if (b.type === 'downtown_parking') fill = '#364152';
              else if (b.type === 'industrial_factory' || b.type === 'industrial_port') fill = '#474038';
              else if (b.type === 'coastal_resort' || b.type === 'coastal_restaurants') fill = '#575043';
              else if (b.type === 'bay_marina') fill = '#1a495c';
              else if (b.type === 'golden_promenade') fill = '#634b30';
              return <rect key={b.id} x={xSvg} y={zSvg} width={sizeSvg} height={sizeSvg} rx="0.9" fill={fill} />;
            })}

            {/* Building Footprints */}
            {CITY_LAYOUT.buildings.map((bld) => {
              const w = toSvgLen(bld.width);
              const d = toSvgLen(bld.depth);
              const isMajorTower =
                bld.id === 'burj_nusantara' ||
                bld.id === 'taipei_101' ||
                bld.id === 'petronas_twin_towers' ||
                bld.id === 'candi_borobudur' ||
                bld.id === 'freedom_tower' ||
                bld.id === 'c2_emerald_tower' ||
                bld.id === 'c3_aero_observatory' ||
                bld.id === 'c4_golden_spire' ||
                bld.id === 'c5_jayakarta_tower' ||
                bld.id === 'c6_mataram_keraton' ||
                bld.id === 'c7_dewata_resort_grand' ||
                bld.id === 'c8_minang_plaza';
              const isTerminal = bld.id.startsWith('airport_');
              return (
                <rect
                  key={bld.id}
                  x={toSvgX(bld.x) - w * 0.5}
                  y={toSvgZ(bld.z) - d * 0.5}
                  width={w}
                  height={d}
                  rx={isMajorTower ? '0.6' : '0.25'}
                  fill={isMajorTower ? '#f59e0b' : isTerminal ? '#38bdf8' : '#64748b'}
                  stroke={isMajorTower ? '#fef3c7' : undefined}
                  strokeWidth={isMajorTower ? '0.25' : undefined}
                  opacity={isMajorTower || isTerminal ? 0.95 : 0.72}
                />
              );
            })}

            {/* Residential houses */}
            {CITY_LAYOUT.houses.map((house) => {
              const w = toSvgLen(house.width);
              const d = toSvgLen(house.depth);
              return (
                <rect
                  key={house.id}
                  x={toSvgX(house.x) - w * 0.5}
                  y={toSvgZ(house.z) - d * 0.5}
                  width={w}
                  height={d}
                  fill="#6e6862"
                  opacity={0.72}
                />
              );
            })}

            {/* Underground Intercity Road Tunnels */}
            {ROAD_TUNNELS.map((t) => {
              const x1 = toSvgX(t.axis === 'x' ? t.start : t.crossCenter);
              const z1 = toSvgZ(t.axis === 'x' ? t.crossCenter : t.start);
              const x2 = toSvgX(t.axis === 'x' ? t.end : t.crossCenter);
              const z2 = toSvgZ(t.axis === 'x' ? t.crossCenter : t.end);
              return (
                <line
                  key={t.id}
                  x1={x1}
                  y1={z1}
                  x2={x2}
                  y2={z2}
                  stroke="#22d3ee"
                  strokeWidth="1.25"
                  strokeDasharray="1.8 1.2"
                  opacity="0.72"
                />
              );
            })}

            {/* Glowing Rail Lines: MRT / LRT / Kereta Api */}
            {RAIL_LINES.map((line) => {
              const pts = line.waypoints
                .map((wp) => `${toSvgX(wp.x).toFixed(1)},${toSvgZ(wp.z).toFixed(1)}`)
                .join(' ');
              return (
                <g key={line.id}>
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={line.colorHex}
                    strokeWidth={line.mode === 'train' ? '2.2' : '1.9'}
                    opacity="0.22"
                  />
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={line.colorHex}
                    strokeWidth={line.mode === 'train' ? '1.1' : '0.95'}
                    strokeDasharray={line.mode === 'mrt' ? '1.7 1.0' : undefined}
                    opacity="0.92"
                  />
                </g>
              );
            })}

            {/* Chengdu 30-Floor Underground Mall Hub Diamond Emblem */}
            {isInRadar(mallHubX, mallHubZ, 8) && (
              <g>
                <polygon
                  points={`${mallHubX},${mallHubZ - 3.6} ${mallHubX + 3.6},${mallHubZ} ${mallHubX},${mallHubZ + 3.6} ${mallHubX - 3.6},${mallHubZ}`}
                  fill="#064e3b"
                  stroke="#34d399"
                  strokeWidth="0.85"
                />
                <text
                  x={mallHubX}
                  y={mallHubZ + 1.25}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="3.2"
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  30L
                </text>
              </g>
            )}

            {/* Transit Station Dots */}
            {RAIL_STATIONS.map((st) => {
              const sx = toSvgX(st.entranceX);
              const sz = toSvgZ(st.entranceZ);
              if (!isInRadar(sx, sz, 4)) return null;
              const fill =
                st.mode === 'mrt' ? '#ef4444' : st.mode === 'lrt' ? '#10b981' : '#f59e0b';
              return (
                <g key={st.id} data-minimap-station={st.id}>
                  <title>{st.name}</title>
                  <circle cx={sx} cy={sz} r="1.8" fill={fill} stroke="#090d16" strokeWidth="0.65" />
                </g>
              );
            })}

            {/* Traditional Village Surface Courtyard Plaza, Bridge & All 8 City Lift Portals */}
            <rect
              x={toSvgX(103.5)}
              y={toSvgZ(-85)}
              width={toSvgLen(26.5)}
              height={toSvgLen(10)}
              fill="#57534e"
              stroke="#d97706"
              strokeWidth="0.4"
            />
            <rect
              x={toSvgX(GEO_SURFACE_PORTAL_PLAZA.minX)}
              y={toSvgZ(GEO_SURFACE_PORTAL_PLAZA.minZ)}
              width={toSvgLen(GEO_SURFACE_PORTAL_PLAZA.maxX - GEO_SURFACE_PORTAL_PLAZA.minX)}
              height={toSvgLen(GEO_SURFACE_PORTAL_PLAZA.maxZ - GEO_SURFACE_PORTAL_PLAZA.minZ)}
              rx="1.8"
              fill="#7c2d12"
              stroke="#f59e0b"
              strokeWidth="0.6"
            />
            {UNDERGROUND_CITY_PORTALS.slice(1).map((pt) => (
              <circle
                key={`surf_ug_${pt.id}`}
                cx={toSvgX(pt.surfaceX)}
                cy={toSvgZ(pt.surfaceZ)}
                r={toSvgLen(4.4)}
                fill="#991b1b"
                stroke="#fde68a"
                strokeWidth="0.6"
              />
            ))}

            {/* Samudra Terminal, Liberty South Overpass & Submarine Dive Portal */}
            <rect
              x={toSvgX(37)}
              y={toSvgZ(86)}
              width={toSvgLen(10)}
              height={toSvgLen(44)}
              fill="#334155"
              stroke="#22d3ee"
              strokeWidth="0.4"
            />
            <rect
              x={toSvgX(AQUA_SURFACE_PORTAL_PLAZA.minX)}
              y={toSvgZ(AQUA_SURFACE_PORTAL_PLAZA.minZ)}
              width={toSvgLen(AQUA_SURFACE_PORTAL_PLAZA.maxX - AQUA_SURFACE_PORTAL_PLAZA.minX)}
              height={toSvgLen(AQUA_SURFACE_PORTAL_PLAZA.maxZ - AQUA_SURFACE_PORTAL_PLAZA.minZ)}
              rx="1.8"
              fill="#0c4a6e"
              stroke="#22d3ee"
              strokeWidth="0.6"
            />
            <circle
              cx={toSvgX(AQUA_SUB_DOCK_PORTAL.x)}
              cy={toSvgZ(AQUA_SUB_DOCK_PORTAL.z)}
              r={toSvgLen(AQUA_SUB_DOCK_PORTAL.surfaceRadius)}
              fill="#06b6d4"
              fillOpacity="0.25"
              stroke="#67e8f9"
              strokeWidth="0.6"
              strokeDasharray="1.5 1.1"
            />

            {/* Kosmodrom Nusantara Rocket Launchpad & Minang East Bridge */}
            <rect
              x={toSvgX(95)}
              y={toSvgZ(517)}
              width={toSvgLen(50)}
              height={toSvgLen(10)}
              fill="#334155"
              stroke="#fbbf24"
              strokeWidth="0.4"
            />
            <rect
              x={toSvgX(KOSMODROM_PAD_BOUNDS.minX)}
              y={toSvgZ(KOSMODROM_PAD_BOUNDS.minZ)}
              width={toSvgLen(KOSMODROM_PAD_BOUNDS.maxX - KOSMODROM_PAD_BOUNDS.minX)}
              height={toSvgLen(KOSMODROM_PAD_BOUNDS.maxZ - KOSMODROM_PAD_BOUNDS.minZ)}
              rx="2"
              fill="#1e293b"
              stroke="#f59e0b"
              strokeWidth="0.7"
            />
            <circle
              cx={toSvgX(KOSMODROM_PAD_BOUNDS.launchPadX)}
              cy={toSvgZ(KOSMODROM_PAD_BOUNDS.launchPadZ)}
              r={toSvgLen(11)}
              fill="#f59e0b"
              fillOpacity="0.28"
              stroke="#fde68a"
              strokeWidth="0.65"
            />

            {/* Important Location Landmarks */}
            {CITY_LAYOUT.landmarks.map((lm) => {
              const lx = toSvgX(lm.x);
              const lz = toSvgZ(lm.z);
              if (!isInRadar(lx, lz, 8)) return null;
              return (
                <g key={lm.id} data-landmark={lm.id}>
                  <title>{lm.label}</title>
                  <circle cx={lx} cy={lz} r="3.9" fill="#09101f" stroke={lm.color} strokeWidth="1.05" />
                  <text
                    x={lx}
                    y={lz + 1.5}
                    textAnchor="middle"
                    fill={lm.color}
                    fontSize="4.2"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {lm.shortCode}
                  </text>
                </g>
              );
            })}
              </>
            )}

            {/* Available Mission Start Diamonds */}
            {availableMissions.map((m) => {
              const mx = toSvgX(m.x);
              const mz = toSvgZ(m.z);
              if (!isInRadar(mx, mz, 6)) return null;
              return (
                <g key={m.id} data-minimap-mission={m.id}>
                  <title>{m.title}</title>
                  <polygon
                    points={`${mx},${mz - 3.3} ${mx + 3.3},${mz} ${mx},${mz + 3.3} ${mx - 3.3},${mz}`}
                    fill={m.color}
                    stroke="#090d16"
                    strokeWidth="0.9"
                  />
                </g>
              );
            })}

            {/* Active Mission Target + Guidance Line */}
            {activeMission && activeTargetSvg && (
              <g data-minimap-target="true">
                <line
                  x1={px}
                  y1={pz}
                  x2={activeTargetSvg.x}
                  y2={activeTargetSvg.y}
                  stroke="#38bdf8"
                  strokeWidth="1.15"
                  strokeDasharray="2.3 1.8"
                  opacity="0.9"
                />
                {isInRadar(activeTargetSvg.x, activeTargetSvg.y, 4) && (
                  <circle
                    cx={activeTargetSvg.x}
                    cy={activeTargetSvg.y}
                    r="4.3"
                    fill="#facc15"
                    stroke="#090d16"
                    strokeWidth="1.1"
                  />
                )}
              </g>
            )}

            {/* Police Cruisers */}
            {wantedLevel > 0 &&
              trafficMarkers
                .filter((t) => t.isPolice)
                .map((t, idx) => {
                  const tx = toSvgX(t.x);
                  const tz = toSvgZ(t.z);
                  if (!isInRadar(tx, tz, 4)) return null;
                  return (
                    <circle
                      key={`pol_${idx}`}
                      cx={tx}
                      cy={tz}
                      r="2.2"
                      fill="#ef4444"
                      stroke="#38bdf8"
                      strokeWidth="1"
                    />
                  );
                })}

            {/* Remote Players */}
            {remotePlayerMarkers.map((rp) => {
              const rx = toSvgX(rp.x);
              const rz = toSvgZ(rp.z);
              if (!isInRadar(rx, rz, 4)) return null;
              const isGroupMate = Boolean(showGroupMarkers && selfGroupId && rp.groupId === selfGroupId);
              return (
                <g key={rp.playerId} data-minimap-remote={rp.playerId}>
                  <title>
                    {rp.displayName}
                    {isGroupMate ? ' (Group)' : ''}
                  </title>
                  <circle
                    cx={rx}
                    cy={rz}
                    r={isGroupMate ? '3.1' : '2.5'}
                    fill={isGroupMate ? '#10b981' : '#22d3ee'}
                    stroke={isGroupMate ? '#fbbf24' : '#090d16'}
                    strokeWidth={isGroupMate ? '1.2' : '0.9'}
                  />
                </g>
              );
            })}

            {/* Player Gradient FOV Beam + Crisp Directional Arrow */}
            <g transform={`translate(${px}, ${pz}) rotate(${deg.toFixed(1)})`}>
              <path d="M 0 0 L -7.5 -16 A 17 17 0 0 1 7.5 -16 Z" fill="url(#radar-fov-beam)" />
              <polygon points="0,-4.4 3.1,2.6 0,1.2 -3.1,2.6" fill="#fbbf24" stroke="#090d16" strokeWidth="0.9" />
            </g>
          </g>

          {/* Top North Bezel Tick + Scale Bar */}
          <rect x="44.5" y="1" width="11" height="5.2" rx="1.4" fill="rgba(8, 14, 28, 0.88)" stroke="rgba(56, 189, 248, 0.4)" strokeWidth="0.35" />
          <text x="50" y="4.7" textAnchor="middle" fill="#7dd3fc" fontSize="3.6" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            U
          </text>

          {/* Scale Bar (~50m = 21.7 SVG units) */}
          <g opacity="0.88">
            <rect x="3" y="90.5" width="25" height="7" rx="1.4" fill="rgba(8, 14, 28, 0.86)" />
            <path d="M 5.5 93.8 L 5.5 95.3 L 26 95.3 L 26 93.8" fill="none" stroke="#94a3b8" strokeWidth="0.6" />
            <text x="15.8" y="93.3" textAnchor="middle" fill="#cbd5e1" fontSize="3.1" fontFamily="JetBrains Mono, monospace">
              50m
            </text>
          </g>

          {/* Off-radar active mission edge arrow */}
          {offRadarMissionEdge && (
            <g
              transform={`translate(${offRadarMissionEdge.x.toFixed(1)}, ${offRadarMissionEdge.y.toFixed(1)}) rotate(${offRadarMissionEdge.angleDeg.toFixed(1)})`}
            >
              <polygon points="0,-3.8 3,2.6 -3,2.6" fill="#facc15" stroke="#090d16" strokeWidth="0.8" />
            </g>
          )}
        </svg>
      </div>

      {/* Crisp Tabular Telemetry Footer */}
      <div className="px-2 pb-1 flex items-center justify-between text-[9px] font-mono tabular-nums text-slate-400">
        <span>
          X:{Math.round(playerX)} Z:{Math.round(playerZ)}
        </span>
        <span className={mallFloor ? 'text-emerald-300 font-semibold' : 'text-sky-300'}>
          {mallFloor ? `B${mallFloor}/30` : `${Math.round(playerY)}m`}
        </span>
      </div>
    </div>
  );
};
