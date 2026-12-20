import { useMemo, useState, type FC } from 'react';
import {
  Compass,
  Layers,
  MapPin,
  Plane,
  TrainFront,
  X,
  ZoomIn,
} from 'lucide-react';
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
  CHENGDU_MALL_ZONES,
  getMallFloorIndexAtY,
  isInsideUndergroundMall3D,
  UNDERGROUND_MALL_BOUNDS,
  UNDERGROUND_MALL_FLOORS,
  UNDERGROUND_MALL_GATES,
} from '../game/undergroundMall';
import {
  GEO_SURFACE_PORTAL_PLAZA,
  UNDERGROUND_CITY_BOUNDS,
  UNDERGROUND_CITY_PORTALS,
  UNDERGROUND_INTERCITY_TUNNELS,
} from '../game/undergroundCity';
import {
  KOSMODROM_PAD_BOUNDS,
  SPACE_CITY_BOUNDS,
} from '../game/spaceCity';
import {
  AQUA_SUB_DOCK_PORTAL,
  AQUA_SURFACE_PORTAL_PLAZA,
  UNDERWATER_CITY_BOUNDS,
} from '../game/underwaterCity';
import { CITY_LAYOUT } from '../game/worldData';

interface WorldAtlasModalProps {
  snapshot: HudSnapshot;
  onClose: () => void;
}

type AtlasTab = 'world' | 'chengdu_mall';
type MapPreset = 'world' | 'player' | 'liberty';

export const WorldAtlasModal: FC<WorldAtlasModalProps> = ({ snapshot, onClose }) => {
  const playerX = snapshot.playerX;
  const playerY = snapshot.playerY ?? 0;
  const playerZ = snapshot.playerZ;
  const insideMall = isInsideUndergroundMall3D(playerX, playerY, playerZ);
  const activeMallFloor = insideMall ? getMallFloorIndexAtY(playerY) : null;

  const [activeTab, setActiveTab] = useState<AtlasTab>(insideMall ? 'chengdu_mall' : 'world');
  const [preset, setPreset] = useState<MapPreset>('world');
  const [focusCoord, setFocusCoord] = useState<{ x: number; z: number; label: string } | null>(null);

  // Full world coordinate extent: X [-500..500] (1000m), Z [-400..650] (1050m)
  const viewBox = useMemo(() => {
    if (focusCoord) {
      const span = 280;
      return `${focusCoord.x - span * 0.5} ${focusCoord.z - span * 0.5} ${span} ${span}`;
    }
    if (preset === 'player') {
      const span = 290;
      return `${playerX - span * 0.5} ${playerZ - span * 0.5} ${span} ${span}`;
    }
    if (preset === 'liberty') {
      return `-145 -135 290 270`;
    }
    return `-505 -565 1030 1230`;
  }, [focusCoord, preset, playerX, playerZ]);

  const deg = (-snapshot.cameraYaw * 180) / Math.PI;
  const mallHubX = (UNDERGROUND_MALL_BOUNDS.minX + UNDERGROUND_MALL_BOUNDS.maxX) * 0.5;
  const mallHubZ = (UNDERGROUND_MALL_BOUNDS.minZ + UNDERGROUND_MALL_BOUNDS.maxZ) * 0.5;

  const majorDirectories = useMemo(() => {
    const cityEntries = CITY_LAYOUT.cities.map((c) => ({
      id: `city_${c.id}`,
      name: c.name,
      sub: c.tagline,
      x: c.centerX,
      z: c.centerZ,
      kind: 'Kota',
      accent: c.accentColor || '#38bdf8',
    }));

    const specialPlaces = [
      {
        id: 'hub_chengdu_mall',
        name: 'Grand Mall Chengdu 30 Lantai',
        sub: 'B1–B30 · Atrium Terbuka 110m & Hub 7 MRT',
        x: mallHubX,
        z: mallHubZ,
        kind: 'Mall 30L',
        accent: '#10b981',
      },
      {
        id: 'zoo_park',
        name: 'Taman Margasatwa Kota',
        sub: 'Kebun Binatang 12 Zona Satwa & Dermaga',
        x: ZOO_RESERVE_BOUNDS.cx,
        z: ZOO_RESERVE_BOUNDS.cz,
        kind: 'Wisata',
        accent: '#4ade80',
      },
      {
        id: 'civic_military_island',
        name: 'Pulau Cendekia & Pertahanan',
        sub: 'Pangkalan Militer Garuda & Universitas',
        x: -326,
        z: 190,
        kind: 'Pulau Baru',
        accent: '#f59e0b',
      },
      {
        id: 'geo_portal_plaza',
        name: 'Desa Bawah Tanah Kuno Higayon (8 Kota)',
        sub: `Terhubung ke seluruh 8 kota di kedalaman ${UNDERGROUND_CITY_BOUNDS.floorY}m via Gerbang Tangga Batu & Terowongan Kuno`,
        x: 152,
        z: -80,
        kind: 'Bawah Tanah',
        accent: '#f59e0b',
      },
      {
        id: 'aqua_portal_plaza',
        name: 'Terminal Samudra & Gerbang Kapal Selam',
        sub: `Jembatan Selatan Liberty / Gerbang Selam → Kota Bawah Laut (${UNDERWATER_CITY_BOUNDS.floorY}m)`,
        x: AQUA_SURFACE_PORTAL_PLAZA.cx,
        z: AQUA_SURFACE_PORTAL_PLAZA.cz,
        kind: 'Bawah Laut',
        accent: '#22d3ee',
      },
      {
        id: 'kosmodrom_pad',
        name: 'Kosmodrom Nusantara & Roket Antariksa',
        sub: `Landasan Peluncuran Roket → Koloni Orbit (+${SPACE_CITY_BOUNDS.floorY}m)`,
        x: KOSMODROM_PAD_BOUNDS.launchPadX,
        z: KOSMODROM_PAD_BOUNDS.launchPadZ,
        kind: 'Luar Angkasa',
        accent: '#f59e0b',
      },
      {
        id: BALI_PARADISE_ISLAND.id,
        name: 'Pulau Bali Baru (Gunung Agung & Pantai)',
        sub: 'Gunung Agung · Terasering Sawah · Pantai Pasir Putih & Pura Tanah Lot',
        x: BALI_PARADISE_ISLAND.cx,
        z: BALI_PARADISE_ISLAND.cz,
        kind: 'Pulau Bali',
        accent: '#f59e0b',
      },
      {
        id: 'bali_earth_core',
        name: 'Goa Dasar Bumi · Kebudayaan Seluruh Indonesia',
        sub: 'Di bawah Pulau Bali Baru (-340m) · 8 Paviliun Budaya Nusantara',
        x: BALI_PARADISE_ISLAND.cavePos.x,
        z: BALI_PARADISE_ISLAND.cavePos.z,
        kind: 'Dasar Bumi',
        accent: '#f97316',
      },
      {
        id: SAHARA_DESERT_ISLAND.id,
        name: 'Pulau Gurun Sahara & Oasis',
        sub: 'Gumuk Pasir Emas · Laguna Oasis Palem · Tenda Bedouin & Unta',
        x: SAHARA_DESERT_ISLAND.cx,
        z: SAHARA_DESERT_ISLAND.cz,
        kind: 'Gurun Sahara',
        accent: '#eab308',
      },
      {
        id: ARCTIC_POLAR_ISLAND.id,
        name: 'Pulau Kutub Utara (Salju & Aurora)',
        sub: 'Desa Igloo · Danau Es · Gletser · Beruang Kutub & Aurora Borealis',
        x: ARCTIC_POLAR_ISLAND.cx,
        z: ARCTIC_POLAR_ISLAND.cz,
        kind: 'Kutub Utara',
        accent: '#38bdf8',
      },
      {
        id: SACRED_ROMAN_ISLAND.id,
        name: 'Pulau Ziarah & Sejarah Romawi',
        sub: 'Perjalanan Yesus (6 Stasiun) · Paviliun Roman Tersorium',
        x: SACRED_ROMAN_ISLAND.cx,
        z: SACRED_ROMAN_ISLAND.cz,
        kind: 'Sejarah',
        accent: '#e11d48',
      },
      ...UNINHABITED_ISLANDS.map((isl) => ({
        id: isl.id,
        name: isl.name,
        sub: 'Pulau Tropis, Pantai & Bukit Hijau',
        x: isl.cx,
        z: isl.cz,
        kind: 'Pulau',
        accent: '#34d399',
      })),
    ];

    const landmarkEntries = CITY_LAYOUT.landmarks.slice(0, 14).map((lm) => ({
      id: `lm_${lm.id}`,
      name: lm.label,
      sub: `Kode ${lm.shortCode}`,
      x: lm.x,
      z: lm.z,
      kind: 'Landmark',
      accent: lm.color,
    }));

    return [...specialPlaces, ...cityEntries, ...landmarkEntries].map((item) => ({
      ...item,
      dist: Math.round(Math.hypot(item.x - playerX, item.z - playerZ)),
    }));
  }, [mallHubX, mallHubZ, playerX, playerZ]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Peta Konsol Dunia & Direktori Mall 30 Lantai"
      data-testid="world-atlas-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
      style={{ backgroundColor: 'rgba(2, 6, 17, 0.84)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] rounded-2xl border border-sky-400/35 shadow-2xl flex flex-col overflow-hidden text-slate-100"
        style={{ backgroundColor: 'rgba(8, 13, 25, 0.97)' }}
      >
        {/* Top Console Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-sky-400/20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl border border-sky-400/40 bg-sky-500/15 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-sky-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
                Peta Konsol Open-World &amp; Arsitektur Chengdu 30 Lantai
              </h2>
              <p className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
                Posisi: ({Math.round(playerX)}, {Math.round(playerZ)}) · Elevasi {playerY.toFixed(1)}m ·{' '}
                {snapshot.worldRealm === 'earth_core'
                  ? 'Goa Dasar Bumi · Taman Kebudayaan Seluruh Indonesia'
                  : snapshot.worldRealm === 'underground'
                    ? 'Desa Kuno Higayon · Cina & Nusantara'
                    : snapshot.worldRealm === 'underwater'
                      ? 'Kota Bawah Laut Samudra Nusantara'
                      : snapshot.worldRealm === 'space'
                        ? 'Koloni Orbit Antariksa'
                        : activeMallFloor
                          ? `Mall Chengdu B${activeMallFloor}`
                          : snapshot.cityName || 'Liberty Metro'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/15 p-0.5 bg-slate-900/90">
              <button
                type="button"
                data-testid="atlas-tab-world"
                onClick={() => setActiveTab('world')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'world'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Peta Dunia Terbuka
              </button>
              <button
                type="button"
                data-testid="atlas-tab-mall"
                onClick={() => setActiveTab('chengdu_mall')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'chengdu_mall'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Mall Chengdu 30 Lantai
              </button>
            </div>

            <button
              type="button"
              data-testid="world-atlas-close"
              onClick={onClose}
              aria-label="Tutup Peta Konsol"
              className="w-8 h-8 rounded-lg border border-white/15 bg-slate-900/90 flex items-center justify-center text-slate-300 hover:text-white hover:border-sky-400 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab 1: Full Interactive World Atlas */}
        {activeTab === 'world' && (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Map Viewport */}
            <div className="lg:col-span-8 flex flex-col min-h-[320px] border-b lg:border-b-0 lg:border-r border-sky-400/15 bg-[#061526]">
              {/* Viewport Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-sky-400/15 bg-slate-950/75">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusCoord(null);
                      setPreset('world');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      !focusCoord && preset === 'world'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    Seluruh Dunia (8 Kota)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusCoord(null);
                      setPreset('liberty');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      !focusCoord && preset === 'liberty'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    Liberty &amp; Chengdu 30L
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusCoord(null);
                      setPreset('player');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      !focusCoord && preset === 'player'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <ZoomIn className="w-3 h-3" />
                    Fokus Pemain
                  </button>
                  {focusCoord && (
                    <span className="text-[11px] font-mono text-sky-300 px-2">
                      Sorotan: {focusCoord.label}
                    </span>
                  )}
                </div>

                {/* Compact Legend */}
                <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-300 font-mono">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-1 rounded bg-red-500 inline-block" /> MRT
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-1 rounded bg-emerald-400 inline-block" /> LRT
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-1 rounded bg-amber-400 inline-block" /> Kereta Api
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-1 rounded bg-cyan-400 inline-block" /> Terowongan
                  </span>
                </div>
              </div>

              {/* Vector Cartography Canvas */}
              <div className="flex-1 min-h-0 p-2 sm:p-3 flex items-center justify-center">
                <svg
                  viewBox={viewBox}
                  preserveAspectRatio="xMidYMid meet"
                  className="w-full h-full max-h-[64vh] rounded-xl border border-sky-400/25 bg-[#071a2d] shadow-inner"
                >
                  <defs>
                    <linearGradient id="atlas-ocean" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#061626" />
                      <stop offset="50%" stopColor="#0b2842" />
                      <stop offset="100%" stopColor="#123f63" />
                    </linearGradient>
                  </defs>

                  {/* Bathymetry backdrop */}
                  <rect x="-1000" y="-1000" width="2400" height="2400" fill="url(#atlas-ocean)" />

                  {/* Coordinate Grid Lines (every 100m) */}
                  {[-400, -300, -200, -100, 0, 100, 200, 300, 400].map((gx) => (
                    <line
                      key={`agx_${gx}`}
                      x1={gx}
                      y1="-580"
                      x2={gx}
                      y2="700"
                      stroke="#38bdf8"
                      strokeOpacity="0.1"
                      strokeWidth="0.9"
                    />
                  ))}
                  {[-500, -400, -300, -200, -100, 0, 100, 200, 300, 400, 500, 600].map((gz) => (
                    <line
                      key={`agz_${gz}`}
                      x1="-520"
                      y1={gz}
                      x2="520"
                      y2={gz}
                      stroke="#38bdf8"
                      strokeOpacity="0.1"
                      strokeWidth="0.9"
                    />
                  ))}

                  {/* 8 Cities: Coastal Reef Halo + Island + Road Grid + Name Label */}
                  {CITY_LAYOUT.cities.map((city) => {
                    const w = city.landMaxX - city.landMinX;
                    const h = city.landMaxZ - city.landMinZ;
                    return (
                      <g key={`atlas_city_${city.id}`}>
                        <rect
                          x={city.landMinX - 5}
                          y={city.landMinZ - 5}
                          width={w + 10}
                          height={h + 10}
                          rx="8"
                          fill="none"
                          stroke="#38bdf8"
                          strokeOpacity="0.22"
                          strokeWidth="3.5"
                        />
                        <rect
                          x={city.landMinX}
                          y={city.landMinZ}
                          width={w}
                          height={h}
                          rx="5"
                          fill="#1e2b3e"
                          stroke="#7dd3fc"
                          strokeOpacity="0.45"
                          strokeWidth="1.6"
                        />
                        {city.roadCentersX.map((rx) => (
                          <rect
                            key={`arx_${city.id}_${rx}`}
                            x={rx - CITY_LAYOUT.roadWidth * 0.5}
                            y={city.landMinZ}
                            width={CITY_LAYOUT.roadWidth}
                            height={h}
                            fill="#0f172a"
                          />
                        ))}
                        {city.roadCentersZ.map((rz) => (
                          <rect
                            key={`arz_${city.id}_${rz}`}
                            x={city.landMinX}
                            y={rz - CITY_LAYOUT.roadWidth * 0.5}
                            width={w}
                            height={CITY_LAYOUT.roadWidth}
                            fill="#0f172a"
                          />
                        ))}
                      </g>
                    );
                  })}

                  {/* Airports & Runways */}
                  {CITY_LAYOUT.airports.map((ap) => (
                    <g key={`atlas_ap_${ap.id}`}>
                      {ap.connectorRects.map((rect, idx) => (
                        <rect
                          key={`ac_${ap.id}_${idx}`}
                          x={rect.minX}
                          y={rect.minZ}
                          width={rect.maxX - rect.minX}
                          height={rect.maxZ - rect.minZ}
                          fill="#273549"
                        />
                      ))}
                      <rect
                        x={ap.apronMinX}
                        y={ap.apronMinZ}
                        width={ap.apronMaxX - ap.apronMinX}
                        height={ap.apronMaxZ - ap.apronMinZ}
                        rx="4"
                        fill="#2d3d54"
                        stroke="#94a3b8"
                        strokeWidth="1.5"
                      />
                      <line
                        x1={ap.runwayStartX}
                        y1={ap.runwayZ}
                        x2={ap.runwayEndX}
                        y2={ap.runwayZ}
                        stroke="#090e1a"
                        strokeWidth="9"
                      />
                      <line
                        x1={ap.runwayStartX}
                        y1={ap.runwayZ}
                        x2={ap.runwayEndX}
                        y2={ap.runwayZ}
                        stroke="#f8fafc"
                        strokeWidth="1.6"
                        strokeDasharray="6 4"
                      />
                      <text
                        x={ap.centerX}
                        y={ap.runwayZ - 11}
                        textAnchor="middle"
                        fill="#7dd3fc"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        ✈ {ap.code}
                      </text>
                    </g>
                  ))}

                  {/* Zoo Reserve & Oceanarium Plaza */}
                  <rect
                    x={ZOO_RESERVE_BOUNDS.minX}
                    y={ZOO_RESERVE_BOUNDS.minZ}
                    width={ZOO_RESERVE_BOUNDS.maxX - ZOO_RESERVE_BOUNDS.minX}
                    height={ZOO_RESERVE_BOUNDS.maxZ - ZOO_RESERVE_BOUNDS.minZ}
                    rx="6"
                    fill="#1f5838"
                    stroke="#4ade80"
                    strokeWidth="2"
                  />
                  <rect
                    x={ZOO_OCEANARIUM_PLAZA.minX}
                    y={ZOO_OCEANARIUM_PLAZA.minZ}
                    width={ZOO_OCEANARIUM_PLAZA.maxX - ZOO_OCEANARIUM_PLAZA.minX}
                    height={ZOO_OCEANARIUM_PLAZA.maxZ - ZOO_OCEANARIUM_PLAZA.minZ}
                    rx="4"
                    fill="#0c4a6e"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />
                  <circle cx="-189" cy="183" r="8" fill="#0ea5e9" fillOpacity="0.6" stroke="#7dd3fc" strokeWidth="1.4" />
                  <rect x="-113.8" y="79.2" width="24.6" height="5.6" fill="#475569" />
                  <rect x="-113.8" y="82" width="5.6" height="40" fill="#475569" />
                  <rect
                    x={GOLDEN_ZOO_JUNCTION_PIER.minX}
                    y={GOLDEN_ZOO_JUNCTION_PIER.minZ}
                    width={GOLDEN_ZOO_JUNCTION_PIER.maxX - GOLDEN_ZOO_JUNCTION_PIER.minX}
                    height={GOLDEN_ZOO_JUNCTION_PIER.maxZ - GOLDEN_ZOO_JUNCTION_PIER.minZ}
                    rx="2"
                    fill="#334155"
                    stroke="#cbd5e1"
                    strokeWidth="1.2"
                  />
                  <rect
                    x={CENDEKIA_ZOO_CONNECTOR.minX}
                    y={CENDEKIA_ZOO_CONNECTOR.minZ}
                    width={CENDEKIA_ZOO_CONNECTOR.maxX - CENDEKIA_ZOO_CONNECTOR.minX}
                    height={CENDEKIA_ZOO_CONNECTOR.maxZ - CENDEKIA_ZOO_CONNECTOR.minZ}
                    fill="#0f172a"
                  />
                  <rect
                    x={WEST_ZOO_BRIDGE_BOUNDS.minX}
                    y={WEST_ZOO_BRIDGE_BOUNDS.minZ}
                    width={WEST_ZOO_BRIDGE_BOUNDS.maxX - WEST_ZOO_BRIDGE_BOUNDS.minX}
                    height={WEST_ZOO_BRIDGE_BOUNDS.maxZ - WEST_ZOO_BRIDGE_BOUNDS.minZ}
                    fill="#b87b48"
                    stroke="#fde68a"
                    strokeWidth="1.2"
                  />

                  {/* Pulau Cendekia & Pertahanan */}
                  <rect
                    x={NEW_CIVIC_MILITARY_ISLAND.minX}
                    y={NEW_CIVIC_MILITARY_ISLAND.minZ}
                    width={NEW_CIVIC_MILITARY_ISLAND.maxX - NEW_CIVIC_MILITARY_ISLAND.minX}
                    height={NEW_CIVIC_MILITARY_ISLAND.maxZ - NEW_CIVIC_MILITARY_ISLAND.minZ}
                    rx="5"
                    fill="#243347"
                    stroke="#10b981"
                    strokeWidth="2"
                  />
                  <rect x="-360" y="160" width="29" height="60" rx="2" fill="#2d4930" />
                  <rect x="-321" y="160" width="28" height="60" rx="2" fill="#1e4068" />

                  {/* 8-City Subterranean Village Tunnel Network (-168m dashed amber overlay) */}
                  {UNDERGROUND_INTERCITY_TUNNELS.map((t) => (
                    <rect
                      key={`atlas_${t.id}`}
                      x={t.axis === 'x' ? t.start : t.crossCenter - t.roadWidth * 0.45}
                      y={t.axis === 'x' ? t.crossCenter - t.roadWidth * 0.45 : t.start}
                      width={t.axis === 'x' ? t.end - t.start : t.roadWidth * 0.9}
                      height={t.axis === 'x' ? t.roadWidth * 0.9 : t.end - t.start}
                      fill="#78350f"
                      fillOpacity="0.45"
                      stroke="#f59e0b"
                      strokeWidth="1.2"
                      strokeDasharray="6 3"
                    />
                  ))}

                  {/* Traditional Village Surface Courtyard Plaza & All 8 City Pulley Portals */}
                  <rect x="103.5" y="-85" width="26.5" height="10" fill="#57534e" stroke="#f59e0b" strokeWidth="1" />
                  <rect
                    x={GEO_SURFACE_PORTAL_PLAZA.minX}
                    y={GEO_SURFACE_PORTAL_PLAZA.minZ}
                    width={GEO_SURFACE_PORTAL_PLAZA.maxX - GEO_SURFACE_PORTAL_PLAZA.minX}
                    height={GEO_SURFACE_PORTAL_PLAZA.maxZ - GEO_SURFACE_PORTAL_PLAZA.minZ}
                    rx="5"
                    fill="#7c2d12"
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />
                  {UNDERGROUND_CITY_PORTALS.map((pt) => (
                    <circle
                      key={`atlas_ugpt_${pt.id}`}
                      cx={pt.surfaceX}
                      cy={pt.surfaceZ}
                      r={pt.isSurfaceIsland ? 7 : 5.5}
                      fill="#dc2626"
                      stroke="#fde68a"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Samudra Terminal, Liberty South Bridge & Submarine Dive Lock */}
                  <rect x="37" y="86" width="10" height="44" fill="#334155" stroke="#22d3ee" strokeWidth="1" />
                  <rect
                    x={AQUA_SURFACE_PORTAL_PLAZA.minX}
                    y={AQUA_SURFACE_PORTAL_PLAZA.minZ}
                    width={AQUA_SURFACE_PORTAL_PLAZA.maxX - AQUA_SURFACE_PORTAL_PLAZA.minX}
                    height={AQUA_SURFACE_PORTAL_PLAZA.maxZ - AQUA_SURFACE_PORTAL_PLAZA.minZ}
                    rx="5"
                    fill="#0c4a6e"
                    stroke="#22d3ee"
                    strokeWidth="2"
                  />
                  <circle
                    cx={AQUA_SUB_DOCK_PORTAL.x}
                    cy={AQUA_SUB_DOCK_PORTAL.z}
                    r={AQUA_SUB_DOCK_PORTAL.surfaceRadius}
                    fill="#06b6d4"
                    fillOpacity="0.28"
                    stroke="#67e8f9"
                    strokeWidth="1.6"
                    strokeDasharray="4 2"
                  />

                  {/* Kosmodrom Rocket Launchpad & Minang East Bridge */}
                  <rect x="95" y="517" width="50" height="10" fill="#334155" stroke="#fbbf24" strokeWidth="1" />
                  <rect
                    x={KOSMODROM_PAD_BOUNDS.minX}
                    y={KOSMODROM_PAD_BOUNDS.minZ}
                    width={KOSMODROM_PAD_BOUNDS.maxX - KOSMODROM_PAD_BOUNDS.minX}
                    height={KOSMODROM_PAD_BOUNDS.maxZ - KOSMODROM_PAD_BOUNDS.minZ}
                    rx="6"
                    fill="#1e293b"
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />
                  <circle
                    cx={KOSMODROM_PAD_BOUNDS.launchPadX}
                    cy={KOSMODROM_PAD_BOUNDS.launchPadZ}
                    r="14"
                    fill="#f59e0b"
                    fillOpacity="0.28"
                    stroke="#fde68a"
                    strokeWidth="1.6"
                  />

                  {/* Uninhabited Islands */}
                  {UNINHABITED_ISLANDS.map((isl) => (
                    <g key={`atlas_isl_${isl.id}`}>
                      <circle cx={isl.cx} cy={isl.cz} r={isl.radius + 5} fill="#0ea5e9" fillOpacity="0.16" />
                      <circle cx={isl.cx} cy={isl.cz} r={isl.radius} fill="#d9be82" />
                      <circle cx={isl.cx} cy={isl.cz} r={isl.plateauRadius} fill="#2f7046" />
                      <rect
                        x={isl.pier.minX}
                        y={isl.pier.minZ}
                        width={isl.pier.maxX - isl.pier.minX}
                        height={isl.pier.maxZ - isl.pier.minZ}
                        fill="#b87b48"
                      />
                    </g>
                  ))}

                  {/* Pulau Bali Baru (Ekspansi: Gunung Agung, Tirta Gangga, Puri Ubud, Kecak & Uluwatu) */}
                  <g key="atlas_bali_island">
                    {(() => {
                      const segs = 56;
                      const makePoly = (scale: number, pad = 0) =>
                        Array.from({ length: segs }, (_, idx) => {
                          const a = (idx / segs) * Math.PI * 2;
                          const r = getBaliIslandCoastRadiusAtAngle(a) * scale + pad;
                          return `${(BALI_PARADISE_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${(BALI_PARADISE_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                        }).join(' ');
                      return (
                        <>
                          <polygon points={makePoly(1, 7)} fill="#0ea5e9" fillOpacity="0.18" />
                          <polygon
                            points={makePoly(1)}
                            fill="#ead49a"
                            stroke="#fcd34d"
                            strokeWidth="1.2"
                          />
                          <polygon points={makePoly(0.8)} fill="#2f7d43" />
                        </>
                      );
                    })()}
                    <circle
                      cx={BALI_PARADISE_ISLAND.gunungAgungPeak.x}
                      cy={BALI_PARADISE_ISLAND.gunungAgungPeak.z}
                      r={19}
                      fill="#57534e"
                      stroke="#f59e0b"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx={BALI_PARADISE_ISLAND.gunungAgungPeak.x}
                      cy={BALI_PARADISE_ISLAND.gunungAgungPeak.z}
                      r={5}
                      fill="#1f2937"
                    />
                    <rect
                      x={BALI_PARADISE_ISLAND.pier.minX}
                      y={BALI_PARADISE_ISLAND.pier.minZ}
                      width={BALI_PARADISE_ISLAND.pier.maxX - BALI_PARADISE_ISLAND.pier.minX}
                      height={BALI_PARADISE_ISLAND.pier.maxZ - BALI_PARADISE_ISLAND.pier.minZ}
                      fill="#b87b48"
                    />
                    {/* Tirta Gangga Water Palace */}
                    <circle
                      cx={BALI_PARADISE_ISLAND.tirtaGanggaPos.x}
                      cy={BALI_PARADISE_ISLAND.tirtaGanggaPos.z}
                      r={7.5}
                      fill="#06b6d4"
                      fillOpacity="0.72"
                      stroke="#bae6fd"
                      strokeWidth="1.1"
                    />
                    {/* Air Terjun Sekumpul */}
                    <circle
                      cx={BALI_PARADISE_ISLAND.waterfallPos.x}
                      cy={BALI_PARADISE_ISLAND.waterfallPos.z}
                      r={4.2}
                      fill="#38bdf8"
                      stroke="#e0f2fe"
                      strokeWidth="1"
                    />
                    {/* Puri Ubud */}
                    <rect
                      x={BALI_PARADISE_ISLAND.puriUbudPos.x - 5}
                      y={BALI_PARADISE_ISLAND.puriUbudPos.z - 5}
                      width={10}
                      height={10}
                      rx="1.5"
                      fill="#b91c1c"
                      stroke="#fcd34d"
                      strokeWidth="1.1"
                    />
                    {/* Panggung Tari Kecak */}
                    <circle
                      cx={BALI_PARADISE_ISLAND.kecakStagePos.x}
                      cy={BALI_PARADISE_ISLAND.kecakStagePos.z}
                      r={5.2}
                      fill="#ea580c"
                      stroke="#fed7aa"
                      strokeWidth="1"
                    />
                    {/* Pura Luhur Uluwatu */}
                    <circle
                      cx={BALI_PARADISE_ISLAND.uluwatuPos.x}
                      cy={BALI_PARADISE_ISLAND.uluwatuPos.z}
                      r={4.5}
                      fill="#a855f7"
                      stroke="#f3e8ff"
                      strokeWidth="1"
                    />
                    {/* Pura Segara Tanah Lot */}
                    <circle
                      cx={BALI_PARADISE_ISLAND.tanahLotPos.x}
                      cy={BALI_PARADISE_ISLAND.tanahLotPos.z}
                      r={4.2}
                      fill="#92400e"
                      stroke="#fde68a"
                      strokeWidth="1"
                    />
                    {/* Goa Agung */}
                    <circle
                      cx={BALI_PARADISE_ISLAND.cavePos.x}
                      cy={BALI_PARADISE_ISLAND.cavePos.z}
                      r={4.2}
                      fill="#f59e0b"
                      stroke="#fef3c7"
                      strokeWidth="1.2"
                    />
                  </g>

                  {/* Pulau Gurun Sahara & Oasis */}
                  <g key="atlas_sahara_island">
                    {(() => {
                      const segs = 48;
                      const makePoly = (scale: number, pad = 0) =>
                        Array.from({ length: segs }, (_, idx) => {
                          const a = (idx / segs) * Math.PI * 2;
                          const r = getSaharaIslandCoastRadiusAtAngle(a) * scale + pad;
                          return `${(SAHARA_DESERT_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${(SAHARA_DESERT_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                        }).join(' ');
                      return (
                        <>
                          <polygon points={makePoly(1, 7)} fill="#0ea5e9" fillOpacity="0.16" />
                          <polygon points={makePoly(1)} fill="#eab354" stroke="#fde68a" strokeWidth="1.2" />
                          <polygon points={makePoly(0.76)} fill="#d99a3e" fillOpacity="0.65" />
                        </>
                      );
                    })()}
                    <circle
                      cx={SAHARA_DESERT_ISLAND.oasisPos.x}
                      cy={SAHARA_DESERT_ISLAND.oasisPos.z}
                      r={SAHARA_DESERT_ISLAND.oasisPos.radius}
                      fill="#14b8a6"
                      stroke="#4ade80"
                      strokeWidth="1.3"
                    />
                    <circle
                      cx={SAHARA_DESERT_ISLAND.campPos.x}
                      cy={SAHARA_DESERT_ISLAND.campPos.z}
                      r={4.2}
                      fill="#dc2626"
                      stroke="#fef3c7"
                      strokeWidth="1"
                    />
                    <circle
                      cx={SAHARA_DESERT_ISLAND.ruinsPos.x}
                      cy={SAHARA_DESERT_ISLAND.ruinsPos.z}
                      r={3.8}
                      fill="#b45309"
                      stroke="#fcd34d"
                      strokeWidth="1"
                    />
                    <rect
                      x={SAHARA_DESERT_ISLAND.pier.minX}
                      y={SAHARA_DESERT_ISLAND.pier.minZ}
                      width={SAHARA_DESERT_ISLAND.pier.maxX - SAHARA_DESERT_ISLAND.pier.minX}
                      height={SAHARA_DESERT_ISLAND.pier.maxZ - SAHARA_DESERT_ISLAND.pier.minZ}
                      fill="#9c6533"
                    />
                    <text
                      x={SAHARA_DESERT_ISLAND.cx}
                      y={SAHARA_DESERT_ISLAND.cz + 76}
                      textAnchor="middle"
                      fill="#fef3c7"
                      fontSize="13"
                      fontWeight="700"
                    >
                      Gurun Sahara & Oasis
                    </text>
                  </g>

                  {/* Pulau Kutub Utara (Salju & Aurora) */}
                  <g key="atlas_arctic_island">
                    {(() => {
                      const segs = 48;
                      const makePoly = (scale: number, pad = 0) =>
                        Array.from({ length: segs }, (_, idx) => {
                          const a = (idx / segs) * Math.PI * 2;
                          const r = getArcticIslandCoastRadiusAtAngle(a) * scale + pad;
                          return `${(ARCTIC_POLAR_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${(ARCTIC_POLAR_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                        }).join(' ');
                      return (
                        <>
                          <polygon points={makePoly(1, 7)} fill="#38bdf8" fillOpacity="0.22" />
                          <polygon points={makePoly(1)} fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.2" />
                          <polygon points={makePoly(0.8)} fill="#f8fafc" />
                        </>
                      );
                    })()}
                    <circle
                      cx={ARCTIC_POLAR_ISLAND.icePondPos.x}
                      cy={ARCTIC_POLAR_ISLAND.icePondPos.z}
                      r={ARCTIC_POLAR_ISLAND.icePondPos.radius}
                      fill="#38bdf8"
                      stroke="#bae6fd"
                      strokeWidth="1.1"
                    />
                    <circle
                      cx={ARCTIC_POLAR_ISLAND.iglooVillagePos.x}
                      cy={ARCTIC_POLAR_ISLAND.iglooVillagePos.z}
                      r={5.2}
                      fill="#cbd5e1"
                      stroke="#f97316"
                      strokeWidth="1.1"
                    />
                    <rect
                      x={ARCTIC_POLAR_ISLAND.pier.minX}
                      y={ARCTIC_POLAR_ISLAND.pier.minZ}
                      width={ARCTIC_POLAR_ISLAND.pier.maxX - ARCTIC_POLAR_ISLAND.pier.minX}
                      height={ARCTIC_POLAR_ISLAND.pier.maxZ - ARCTIC_POLAR_ISLAND.pier.minZ}
                      fill="#5c4738"
                    />
                    <text
                      x={ARCTIC_POLAR_ISLAND.cx}
                      y={ARCTIC_POLAR_ISLAND.cz - 72}
                      textAnchor="middle"
                      fill="#e0f2fe"
                      fontSize="13"
                      fontWeight="700"
                    >
                      Kutub Utara · Salju & Aurora
                    </text>
                  </g>

                  {/* Pulau Ziarah & Sejarah Romawi (Perjalanan Yesus & Tersorium) */}
                  <g key="atlas_sacred_island">
                    {(() => {
                      const segs = 48;
                      const makePoly = (scale: number, pad = 0) =>
                        Array.from({ length: segs }, (_, idx) => {
                          const a = (idx / segs) * Math.PI * 2;
                          const r = getSacredRomanCoastRadiusAtAngle(a) * scale + pad;
                          return `${(SACRED_ROMAN_ISLAND.cx + Math.cos(a) * r).toFixed(2)},${(SACRED_ROMAN_ISLAND.cz + Math.sin(a) * r).toFixed(2)}`;
                        }).join(' ');
                      return (
                        <>
                          <polygon points={makePoly(1, 7)} fill="#38bdf8" fillOpacity="0.18" />
                          <polygon points={makePoly(1)} fill="#dfd1b1" stroke="#fde68a" strokeWidth="1.2" />
                          <polygon points={makePoly(0.76)} fill="#7d9254" fillOpacity="0.72" />
                        </>
                      );
                    })()}
                    <circle
                      cx={SACRED_ROMAN_ISLAND.jordanPoolPos.x}
                      cy={SACRED_ROMAN_ISLAND.jordanPoolPos.z}
                      r={SACRED_ROMAN_ISLAND.jordanPoolPos.radius}
                      fill="#14b8a6"
                      stroke="#bae6fd"
                      strokeWidth="1.1"
                    />
                    <circle
                      cx={SACRED_ROMAN_ISLAND.golgotaPos.x}
                      cy={SACRED_ROMAN_ISLAND.golgotaPos.z}
                      r={5.4}
                      fill="#bcae98"
                      stroke="#f59e0b"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx={SACRED_ROMAN_ISLAND.tersoriumPos.x}
                      cy={SACRED_ROMAN_ISLAND.tersoriumPos.z}
                      r={5.4}
                      fill="#e11d48"
                      stroke="#fde68a"
                      strokeWidth="1.1"
                    />
                    <rect
                      x={SACRED_ROMAN_ISLAND.pier.minX}
                      y={SACRED_ROMAN_ISLAND.pier.minZ}
                      width={SACRED_ROMAN_ISLAND.pier.maxX - SACRED_ROMAN_ISLAND.pier.minX}
                      height={SACRED_ROMAN_ISLAND.pier.maxZ - SACRED_ROMAN_ISLAND.pier.minZ}
                      fill="#9c7238"
                    />
                    <text
                      x={SACRED_ROMAN_ISLAND.cx}
                      y={SACRED_ROMAN_ISLAND.cz - 72}
                      textAnchor="middle"
                      fill="#fde68a"
                      fontSize="12.5"
                      fontWeight="700"
                    >
                      Ziarah & Roman Tersorium
                    </text>
                  </g>

                  {/* Auto-Expansion Coastal Terraces */}
                  {AUTO_EXPANSION_TERRACES.map((ter) => (
                    <rect
                      key={`atlas_ter_${ter.id}`}
                      x={ter.minX}
                      y={ter.minZ}
                      width={ter.maxX - ter.minX}
                      height={ter.maxZ - ter.minZ}
                      rx="3"
                      fill="#27364c"
                      stroke="#38bdf8"
                      strokeWidth="1.4"
                    />
                  ))}

                  {/* Intercity Suspension Bridges */}
                  {CITY_LAYOUT.bridges.map((br) => {
                    const totalW = br.roadWidth + br.sidewalkWidth * 2;
                    return br.axis === 'x' ? (
                      <rect
                        key={`atlas_br_${br.id}`}
                        x={br.start}
                        y={br.crossCenter - totalW * 0.5}
                        width={br.end - br.start}
                        height={totalW}
                        fill="#334155"
                        stroke="#cbd5e1"
                        strokeWidth="1.2"
                      />
                    ) : (
                      <rect
                        key={`atlas_br_${br.id}`}
                        x={br.crossCenter - totalW * 0.5}
                        y={br.start}
                        width={totalW}
                        height={br.end - br.start}
                        fill="#334155"
                        stroke="#cbd5e1"
                        strokeWidth="1.2"
                      />
                    );
                  })}

                  {/* Building Footprints */}
                  {CITY_LAYOUT.buildings.map((bld) => {
                    const isMajor =
                      bld.id === 'burj_nusantara' ||
                      bld.id === 'taipei_101' ||
                      bld.id === 'petronas_twin_towers' ||
                      bld.id === 'candi_borobudur' ||
                      bld.id === 'freedom_tower';
                    return (
                      <rect
                        key={`atlas_bld_${bld.id}`}
                        x={bld.x - bld.width * 0.5}
                        y={bld.z - bld.depth * 0.5}
                        width={bld.width}
                        height={bld.depth}
                        fill={isMajor ? '#f59e0b' : '#64748b'}
                        opacity={isMajor ? 0.96 : 0.72}
                      />
                    );
                  })}

                  {/* Road Tunnels */}
                  {ROAD_TUNNELS.map((t) => (
                    <line
                      key={`atlas_tun_${t.id}`}
                      x1={t.axis === 'x' ? t.start : t.crossCenter}
                      y1={t.axis === 'x' ? t.crossCenter : t.start}
                      x2={t.axis === 'x' ? t.end : t.crossCenter}
                      y2={t.axis === 'x' ? t.crossCenter : t.end}
                      stroke="#22d3ee"
                      strokeWidth="3.2"
                      strokeDasharray="5 3"
                      opacity="0.75"
                    />
                  ))}

                  {/* Rail Lines */}
                  {RAIL_LINES.map((line) => (
                    <polyline
                      key={`atlas_rail_${line.id}`}
                      points={line.waypoints.map((w) => `${w.x},${w.z}`).join(' ')}
                      fill="none"
                      stroke={line.colorHex}
                      strokeWidth={line.mode === 'train' ? '3.5' : '2.8'}
                      strokeDasharray={line.mode === 'mrt' ? '5 3' : undefined}
                      opacity="0.9"
                    />
                  ))}

                  {/* Transit Stations */}
                  {RAIL_STATIONS.map((st) => (
                    <circle
                      key={`atlas_st_${st.id}`}
                      cx={st.entranceX}
                      cy={st.entranceZ}
                      r="4.2"
                      fill={st.mode === 'mrt' ? '#ef4444' : st.mode === 'lrt' ? '#10b981' : '#f59e0b'}
                      stroke="#061526"
                      strokeWidth="1.4"
                    />
                  ))}

                  {/* Chengdu 30L Mall Diamond Emblem */}
                  <g>
                    <polygon
                      points={`${mallHubX},${mallHubZ - 11} ${mallHubX + 11},${mallHubZ} ${mallHubX},${mallHubZ + 11} ${mallHubX - 11},${mallHubZ}`}
                      fill="#064e3b"
                      stroke="#34d399"
                      strokeWidth="2.4"
                    />
                    <text
                      x={mallHubX}
                      y={mallHubZ + 3.5}
                      textAnchor="middle"
                      fill="#a7f3d0"
                      fontSize="9"
                      fontWeight="800"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      30L
                    </text>
                  </g>

                  {/* City Name Plates */}
                  {CITY_LAYOUT.cities.map((city) => (
                    <g key={`atlas_lbl_${city.id}`}>
                      <rect
                        x={city.centerX - 54}
                        y={city.landMinZ - 20}
                        width="108"
                        height="17"
                        rx="4"
                        fill="rgba(6, 12, 24, 0.94)"
                        stroke={city.accentColor || '#38bdf8'}
                        strokeWidth="1.2"
                      />
                      <text
                        x={city.centerX}
                        y={city.landMinZ - 8.5}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="11.5"
                        fontWeight="700"
                        fontFamily="Inter, sans-serif"
                      >
                        {city.name}
                      </text>
                    </g>
                  ))}

                  {/* Focus Pin if selected */}
                  {focusCoord && (
                    <circle
                      cx={focusCoord.x}
                      cy={focusCoord.z}
                      r="15"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Active Mission Pin */}
                  {snapshot.activeMission && (
                    <circle
                      cx={snapshot.activeMission.targetX}
                      cy={snapshot.activeMission.targetZ}
                      r="9"
                      fill="#facc15"
                      stroke="#090e1a"
                      strokeWidth="2.5"
                    />
                  )}

                  {/* Player Position Arrow */}
                  <g transform={`translate(${playerX}, ${playerZ}) rotate(${deg.toFixed(1)})`}>
                    <circle cx="0" cy="0" r="14" fill="rgba(251, 191, 36, 0.22)" />
                    <polygon
                      points="0,-11 8,7 0,3 -8,7"
                      fill="#fbbf24"
                      stroke="#090e1a"
                      strokeWidth="2"
                    />
                  </g>
                </svg>
              </div>
            </div>

            {/* Right Directory Sidebar */}
            <div className="lg:col-span-4 flex flex-col min-h-0 overflow-hidden bg-slate-950/60">
              <div className="px-4 py-2.5 border-b border-sky-400/15 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Direktori Wilayah &amp; Landmark
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {majorDirectories.length} Titik
                </span>
              </div>
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                {majorDirectories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFocusCoord({ x: item.x, z: item.z, label: item.name })}
                    className="w-full text-left px-3 py-2 rounded-xl border border-white/10 bg-slate-900/75 hover:border-sky-400/50 hover:bg-slate-800/80 transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.accent }}
                        />
                        <span className="text-xs font-semibold text-white truncate">{item.name}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.sub}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-semibold text-sky-300">{item.kind}</div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-300">
                        {item.dist}m
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <div className="px-4 py-2.5 border-t border-sky-400/15 text-[11px] text-slate-400 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5 text-sky-400" />
                  {CITY_LAYOUT.airports.length} Bandara Aktif
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TrainFront className="w-3.5 h-3.5 text-emerald-400" />
                  {RAIL_STATIONS.length} Stasiun Rel
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 30-Floor Chengdu Underground Mall Directory & Cross-Section */}
        {activeTab === 'chengdu_mall' && (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Architectural Overview */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-sky-400/15 p-4 overflow-y-auto space-y-4 bg-slate-950/60">
              <div>
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                  <Layers className="w-4 h-4" />
                  Grand Mall Chengdu 30 Lantai
                </div>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Atrium bawah tanah 30 tingkat (<span className="font-mono">B1–B30</span>) dengan sumur cahaya vertikal
                  110m, lift kaca panorama ekspres, 29 eskalator silang, NPC pejalan kaki, dan koneksi langsung ke 7
                  peron MRT.
                </p>
              </div>

              {/* Zones Summary */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  6 Distrik Tematik Chengdu
                </h3>
                {CHENGDU_MALL_ZONES.map((z) => (
                  <div
                    key={z.id}
                    className="rounded-xl border border-white/10 bg-slate-900/80 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: z.accentHex }}
                        />
                        {z.shortLabel}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-300">
                        B{z.minFloor}–B{z.maxFloor}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{z.description}</p>
                  </div>
                ))}
              </div>

              {/* 7 MRT Gate Links */}
              <div className="space-y-1.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Koneksi 7 Stasiun MRT (Lantai B1)
                </h3>
                <div className="grid grid-cols-1 gap-1">
                  {UNDERGROUND_MALL_GATES.map((g) => (
                    <div
                      key={g.stationId}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-white/10 bg-slate-900/65 text-[11px]"
                    >
                      <span className="font-semibold text-slate-200 truncate">{g.stationName}</span>
                      <span
                        className="font-mono font-bold px-1.5 py-0.5 rounded text-[10px]"
                        style={{ color: g.lineHex, backgroundColor: 'rgba(15,23,42,0.9)' }}
                      >
                        {g.stationCode}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 30-Floor Cross Section Grid (B1 -> B30) */}
            <div className="lg:col-span-8 p-4 overflow-y-auto bg-[#070f1d]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Penampang Vertikal Lantai B1 – B30
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {activeMallFloor ? `Lantai Aktif: B${activeMallFloor}` : 'Di Luar Mall Bawah Tanah'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                {UNDERGROUND_MALL_FLOORS.map((fl) => {
                  const isCurrent = activeMallFloor === fl.floorNumber;
                  return (
                    <div
                      key={fl.code}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        isCurrent
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-white/10 bg-slate-900/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded-md text-xs font-mono font-bold tabular-nums text-slate-950"
                            style={{ backgroundColor: fl.zone.accentHex }}
                          >
                            {fl.code}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400">
                            {fl.floorY.toFixed(1)}m
                          </span>
                        </div>
                        {isCurrent && (
                          <span className="text-[10px] font-bold uppercase text-emerald-300 font-mono">
                            Posisi Anda
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 text-xs font-semibold text-white truncate">
                        {fl.highlightStore}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{fl.zone.shortLabel}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
