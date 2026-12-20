import type { CityLayout } from './types.ts';
import {
  getArcticIslandHeightAndZoneAt,
  getSaharaIslandHeightAndZoneAt,
  isOnArcticIsland,
  isOnSaharaIsland,
} from './polarDesertIslands.ts';
import {
  getSacredRomanHeightAndZoneAt,
  isOnSacredRomanIsland,
} from './sacredRomanIslands.ts';

export interface UninhabitedIslandSpec {
  id: string;
  name: string;
  cx: number;
  cz: number;
  radius: number;
  plateauRadius: number;
  plateauY: number;
  pier: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    y: number;
  };
  sandColor: number;
  grassColor: number;
}

export interface ExpansionTerraceSpec {
  id: string;
  name: string;
  cityName: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  surfaceY: number;
  accentColor: number;
}

/**
 * 4 Uninhabited Tropical Islands in open bay waters.
 * Verified clear of all 8 cities, 9 bridges, 7 road tunnels, all rail lines, and all ship lanes.
 */
export const UNINHABITED_ISLANDS: UninhabitedIslandSpec[] = [
  {
    id: 'island_karang_timur',
    name: 'Pulau Landmark Nusantara',
    cx: 168,
    cz: 140,
    radius: 40,
    plateauRadius: 35.0,
    plateauY: 0.28,
    pier: { minX: 115, maxX: 136, minZ: 137.5, maxZ: 142.5, y: 0.24 },
    sandColor: 0xe3cb8f,
    grassColor: 0x3b7a4a,
  },
  {
    id: 'island_nusa_hijau',
    name: 'Pulau Nusa Hijau',
    cx: 166,
    cz: -142,
    radius: 23,
    plateauRadius: 17.5,
    plateauY: 0.28,
    pier: { minX: 136, maxX: 147, minZ: -144.5, maxZ: -139.5, y: 0.24 },
    sandColor: 0xe6cf94,
    grassColor: 0x358255,
  },
  {
    id: 'island_cendana_selatan',
    name: 'Pulau Cendana Selatan',
    cx: 168,
    cz: 336,
    radius: 23,
    plateauRadius: 17.5,
    plateauY: 0.28,
    pier: { minX: 138, maxX: 149, minZ: 333.5, maxZ: 338.5, y: 0.24 },
    sandColor: 0xe1c689,
    grassColor: 0x3f7d47,
  },
  {
    id: 'island_samudra_barat',
    name: 'Pulau Samudra Barat',
    cx: -296,
    cz: -218,
    radius: 23,
    plateauRadius: 17.5,
    plateauY: 0.28,
    pier: { minX: -276, maxX: -265, minZ: -220.5, maxZ: -215.5, y: 0.24 },
    sandColor: 0xe4cd92,
    grassColor: 0x387c58,
  },
];

/**
 * Connected Coastal Auto-Expansion Terraces attached cleanly to mainland seawalls.
 */
export const AUTO_EXPANSION_TERRACES: ExpansionTerraceSpec[] = [
  {
    id: 'terrace_liberty_southeast',
    name: 'Ekspansi Pesisir Liberty',
    cityName: 'Liberty Metro',
    minX: 95,
    maxX: 126,
    minZ: 60,
    maxZ: 82,
    surfaceY: 0.2,
    accentColor: 0x0ea5e9,
  },
  {
    id: 'terrace_emerald_northwest',
    name: 'Ekspansi Teluk Emerald',
    cityName: 'Emerald Bay',
    minX: 213,
    maxX: 233,
    minZ: -74,
    maxZ: -52,
    surfaceY: 0.2,
    accentColor: 0x10b981,
  },
];

/**
 * Expanded City Zoo Reserve ("Taman Margasatwa Kota") southwest of Liberty Metro,
 * connected via an elevated overpass crossing safely above KA_NS and KA_EW at y = 4.95m,
 * plus an eastern boat landing pier. Spans 152m x 64m (12 animated animal zones).
 */
export const ZOO_RESERVE_BOUNDS = {
  id: 'city_zoo_reserve',
  name: 'Taman Margasatwa Kota (Kebun Binatang)',
  minX: -268,
  maxX: -116,
  minZ: 108,
  maxZ: 172,
  cx: -192,
  cz: 140,
  groundY: 0.2,
  pier: { minX: -116, maxX: -106, minZ: 147, maxZ: 153, y: 0.2 },
};

/**
 * South Oceanarium Plaza Wing extending south of the Zoo central promenade (walkNS x = -186).
 * Clear of bay_zoo_lagoon marine center (-158, 205).
 */
export const ZOO_OCEANARIUM_PLAZA = {
  id: 'zoo_oceanarium_plaza',
  minX: -204,
  maxX: -174,
  minZ: 172,
  maxZ: 193,
  groundY: 0.2,
};

/**
 * Pedestrian/Cycling Timber Bridge connecting Pulau Cendekia east shore (-274)
 * directly to Taman Margasatwa Kota main promenade walkEW (-268, z = 139).
 */
export const WEST_ZOO_BRIDGE_BOUNDS = {
  minX: -274.2,
  maxX: -267.8,
  minZ: 135.5,
  maxZ: 142.5,
  y: 0.2,
};

/**
 * Junction Pier connecting Golden Horizon West bridge (x=-135..-84, z=220)
 * cleanly to Zoo South-East gate bridge (x=-135, z=171..220).
 */
export const GOLDEN_ZOO_JUNCTION_PIER = {
  minX: -142,
  maxX: -128,
  minZ: 213,
  maxZ: 227,
  y: 0,
};

/**
 * Road connector linking Pulau Cendekia east N-S road (x = -288) directly
 * to the West Zoo Bridge approach (x = -274, z = 135.5..142.5).
 */
export const CENDEKIA_ZOO_CONNECTOR = {
  minX: -288,
  maxX: -274,
  minZ: 135.5,
  maxZ: 142.5,
};

/**
 * Pulau Cendekia & Pertahanan (Southwest Civic, Military & Campus Island)
 * Connected to Kota Jayakarta via Jembatan Jayakarta–Cendekia at x = -326.
 * West sector: Pangkalan Militer Garuda; East sector: Sekolah SD-SMP-SMA & Universitas Cendekia.
 */
export const NEW_CIVIC_MILITARY_ISLAND = {
  id: 'island_cendekia_pertahanan',
  name: 'Pulau Cendekia & Pertahanan',
  minX: -392,
  maxX: -274,
  minZ: 135,
  maxZ: 245,
  cx: -333,
  cz: 190,
  groundY: 0.14,
  roadCentersX: [-364, -326, -288] as readonly number[],
  roadCentersZ: [155, 190, 225] as readonly number[],
  roadWidth: 10,
};

export function isOnNewCivicMilitaryIsland(
  x: number,
  z: number,
  referenceY?: number,
): boolean {
  if (typeof referenceY === 'number' && referenceY < -0.25) return false;
  const isl = NEW_CIVIC_MILITARY_ISLAND;
  return x >= isl.minX && x <= isl.maxX && z >= isl.minZ && z <= isl.maxZ;
}

export function isOnNewCivicMilitaryRoad(
  x: number,
  z: number,
  margin = 0,
): boolean {
  const cz = CENDEKIA_ZOO_CONNECTOR;
  if (
    x >= cz.minX - margin &&
    x <= cz.maxX + margin &&
    z >= cz.minZ - margin &&
    z <= cz.maxZ + margin
  ) {
    return true;
  }
  const isl = NEW_CIVIC_MILITARY_ISLAND;
  if (x < isl.minX - 2 || x > isl.maxX + 2 || z < isl.minZ - 2 || z > isl.maxZ + 2) {
    return false;
  }
  const halfRoad = isl.roadWidth * 0.5 + margin;
  for (let i = 0; i < isl.roadCentersX.length; i++) {
    if (Math.abs(x - isl.roadCentersX[i]) < halfRoad) return true;
  }
  for (let i = 0; i < isl.roadCentersZ.length; i++) {
    if (Math.abs(z - isl.roadCentersZ[i]) < halfRoad) return true;
  }
  return false;
}

export interface IslandTerrainHit {
  onIsland: boolean;
  onPier: boolean;
  isDry: boolean;
  y: number;
  island: UninhabitedIslandSpec | null;
}

export function getZooOverpassHeightAt(
  x: number,
  z: number,
  referenceY?: number,
): { onOverpass: boolean; y: number } {
  if (typeof referenceY === 'number' && referenceY < 0.05) {
    return { onOverpass: false, y: 0 };
  }
  // Segment A: East-West pedestrian/shuttle overpass starting West of Liberty's x=-84 road edge (-89.2, 82)
  // over KA_NS railway (x = -98) at y = 4.95m to (-111, 82), keeping the (-84, 84) intersection completely flat.
  if (z >= 79.2 && z <= 84.8 && x >= -113.8 && x <= -89.2) {
    const startX = -89.2;
    const crestX = -96.5;
    if (x >= crestX) {
      const t = Math.max(0, Math.min(1, (startX - x) / (startX - crestX)));
      const smooth = t * t * (3 - 2 * t);
      return { onOverpass: true, y: 0.14 + smooth * (4.95 - 0.14) };
    }
    return { onOverpass: true, y: 4.95 };
  }

  // Segment B: North-South overpass along x in [-113.8 .. -108.2], clearing KA_EW (z = 98)
  // at y = 4.95m through z = 103, then descending smoothly onto Zoo Entry Plaza at z = 122 (y = 0.20).
  if (x >= -113.8 && x <= -108.2 && z >= 82 && z <= 122) {
    if (z <= 103) {
      return { onOverpass: true, y: 4.95 };
    }
    const t = Math.max(0, Math.min(1, (z - 103) / (122 - 103)));
    const smooth = t * t * (3 - 2 * t);
    return { onOverpass: true, y: 4.95 + smooth * (ZOO_RESERVE_BOUNDS.groundY - 4.95) };
  }

  // East entry apron linking ramp landing (-113.8..-108.2, z 110..124) directly into Zoo grounds (-116)
  if (x >= -116 && x <= -108.2 && z >= 114 && z <= 124) {
    return { onOverpass: true, y: ZOO_RESERVE_BOUNDS.groundY };
  }

  return { onOverpass: false, y: 0 };
}

export function isOnZooDryLand(x: number, z: number, referenceY?: number): boolean {
  const ov = getZooOverpassHeightAt(x, z, referenceY);
  if (ov.onOverpass) return true;
  const zb = ZOO_RESERVE_BOUNDS;
  if (x >= zb.minX && x <= zb.maxX && z >= zb.minZ && z <= zb.maxZ) return true;
  const op = ZOO_OCEANARIUM_PLAZA;
  if (x >= op.minX && x <= op.maxX && z >= op.minZ && z <= op.maxZ) return true;
  const jp = GOLDEN_ZOO_JUNCTION_PIER;
  if (
    x >= jp.minX &&
    x <= jp.maxX &&
    z >= jp.minZ &&
    z <= jp.maxZ &&
    (referenceY === undefined || referenceY >= -0.25)
  ) {
    return true;
  }
  const wb = WEST_ZOO_BRIDGE_BOUNDS;
  if (
    x >= wb.minX &&
    x <= wb.maxX &&
    z >= wb.minZ &&
    z <= wb.maxZ &&
    (referenceY === undefined || referenceY >= -0.25)
  ) {
    return true;
  }
  if (
    x >= zb.pier.minX &&
    x <= zb.pier.maxX &&
    z >= zb.pier.minZ &&
    z <= zb.pier.maxZ &&
    (referenceY === undefined || referenceY >= -0.2)
  ) {
    return true;
  }
  return false;
}

export function getExpansionTerraceAt(x: number, z: number): ExpansionTerraceSpec | null {
  for (let i = 0; i < AUTO_EXPANSION_TERRACES.length; i++) {
    const t = AUTO_EXPANSION_TERRACES[i];
    if (x >= t.minX && x <= t.maxX && z >= t.minZ && z <= t.maxZ) {
      return t;
    }
  }
  return null;
}

export function getEmptyIslandElevationAt(
  x: number,
  z: number,
  isl: UninhabitedIslandSpec,
): { height: number; zone: 'pad' | 'beach' | 'hill' | 'mountain' } {
  // Keep Pulau Landmark Nusantara (3 monuments) flat on its central plateau
  if (isl.id === 'island_karang_timur') {
    const dist = Math.hypot(x - isl.cx, z - isl.cz);
    if (dist <= isl.plateauRadius) {
      return { height: isl.plateauY, zone: 'pad' };
    }
    const t = Math.max(0, Math.min(1, (dist - isl.plateauRadius) / Math.max(0.01, isl.radius - isl.plateauRadius)));
    return { height: isl.plateauY - t * (isl.plateauY + 0.36), zone: 'beach' };
  }

  const dx = x - isl.cx;
  const dz = z - isl.cz;
  const dist = Math.hypot(dx, dz);
  // Pier direction: -1 = West pier (Nusa Hijau, Cendana), +1 = East pier (Samudra)
  const pierCx = (isl.pier.minX + isl.pier.maxX) * 0.5;
  const pierSideSign = pierCx < isl.cx ? -1 : 1;

  // Inner flat pad (r <= 8.2m) so autonomous NPC construction sites never clip
  if (dist <= 8.2) {
    return { height: isl.plateauY, zone: 'pad' };
  }

  // Smooth transition out of center pad & down to coastal beach
  const padT = Math.max(0, Math.min(1, (dist - 8.2) / 3.8));
  const padBlend = padT * padT * (3 - 2 * padT);

  const beachStart = 15.8;
  const rimT = Math.max(0, Math.min(1, (dist - beachStart) / (isl.radius - beachStart)));
  const landMask = 1 - Math.min(1, Math.max(0, (dist - 13.8) / 4.8));
  const landSmooth = landMask * landMask * (3 - 2 * landMask);

  // Far-side rocky volcanic mountain peak (opposite boat pier)
  const mtnX = -12.6 * pierSideSign;
  const mtnZ = -2.8;
  const dMtn = Math.hypot(dx - mtnX, dz - mtnZ);
  const mountainBoost = 8.4 * Math.exp(-(dMtn * dMtn) / 34.0);

  // Two lush flanking hills on north/south flanks away from pier corridor
  const hill1X = -4.2 * pierSideSign;
  const hill1Z = 11.4;
  const dH1 = Math.hypot(dx - hill1X, dz - hill1Z);
  const hill1Boost = 4.1 * Math.exp(-(dH1 * dH1) / 26.0);

  const hill2X = -5.4 * pierSideSign;
  const hill2Z = -11.2;
  const dH2 = Math.hypot(dx - hill2X, dz - hill2Z);
  const hill2Boost = 3.5 * Math.exp(-(dH2 * dH2) / 24.0);

  // Keep pier approach corridor along pierSideSign gently flat so walking off pier is effortless
  const onPierCorridor = dx * pierSideSign > 3.0 && Math.abs(dz) < 5.5;
  const corridorFade = onPierCorridor
    ? Math.max(0.15, Math.min(1, (Math.abs(dz) - 2.4) / 3.1))
    : 1;

  const relief = (mountainBoost + hill1Boost + hill2Boost) * padBlend * landSmooth * corridorFade;

  // Gently sloped tropical beach rim from +0.28m down into -0.38m water & -0.68m shallow seabed
  const coastalBeachDrop = rimT > 0 ? rimT * rimT * (isl.plateauY + 0.68) : 0;
  const height = isl.plateauY + relief - coastalBeachDrop;

  let zone: 'pad' | 'beach' | 'hill' | 'mountain' = 'beach';
  if (mountainBoost * padBlend * landSmooth > 3.6 && height >= 4.2) {
    zone = 'mountain';
  } else if (relief >= 1.1 && height >= 1.35) {
    zone = 'hill';
  } else if (dist <= 10.0) {
    zone = 'pad';
  }

  return { height, zone };
}

export function getUninhabitedIslandAt(
  x: number,
  z: number,
  referenceY?: number,
): IslandTerrainHit {
  for (let i = 0; i < UNINHABITED_ISLANDS.length; i++) {
    const isl = UNINHABITED_ISLANDS[i];
    if (
      x >= isl.pier.minX &&
      x <= isl.pier.maxX &&
      z >= isl.pier.minZ &&
      z <= isl.pier.maxZ &&
      (referenceY === undefined || referenceY >= -0.2)
    ) {
      return { onIsland: true, onPier: true, isDry: true, y: isl.pier.y, island: isl };
    }
    const dist = Math.hypot(x - isl.cx, z - isl.cz);
    if (dist <= isl.radius) {
      const { height } = getEmptyIslandElevationAt(x, z, isl);
      return {
        onIsland: true,
        onPier: false,
        isDry: height >= -0.05,
        y: height,
        island: isl,
      };
    }
  }
  return { onIsland: false, onPier: false, isDry: false, y: 0, island: null };
}

/**
 * Pulau Bali Baru — Dedicated Balinese Scenic Paradise Island (Gunung Agung, Pantai Pasir Putih,
 * Terasering Sawah Ubud, Perbukitan Kintamani, Candi Bentar, Pura Meru & Pura Tanah Lot).
 * Placed in verified open ocean southeast/south of Dewata Bali & east of Kosmodrom Nusantara.
 */
export const BALI_PARADISE_ISLAND = {
  id: 'island_bali_paradise',
  name: 'Pulau Bali Baru (Gunung Agung, Tirta Gangga & Puri Ubud)',
  cx: 340,
  cz: 495,
  radius: 92,
  maxScanRadius: 99,
  pier: {
    minX: 263,
    maxX: 284,
    minZ: 491.5,
    maxZ: 498.5,
    y: 0.28,
  },
  candiBentarPos: { x: 312, z: 495 },
  puraAgungPos: { x: 332, z: 499 },
  cavePos: { x: 347.5, z: 496.5 },
  tanahLotPos: { x: 313, z: 536 },
  gunungAgungPeak: { x: 364, z: 489, height: 24.8 },
  subakHillPos: { x: 356, z: 521 },
  beachCenter: { x: 292, z: 495 },
  tirtaGanggaPos: { x: 342, z: 444 },
  waterfallPos: { x: 374, z: 456 },
  puriUbudPos: { x: 404, z: 492 },
  kecakStagePos: { x: 396, z: 530 },
  uluwatuPos: { x: 382, z: 562 },
} as const;

export type BaliIslandZone =
  | 'ocean'
  | 'pier'
  | 'beach'
  | 'village_plaza'
  | 'rice_terraces'
  | 'hills'
  | 'mountain'
  | 'sea_temple'
  | 'water_palace'
  | 'royal_palace'
  | 'kecak_stage';

export interface BaliIslandTerrainHit {
  onIsland: boolean;
  onPier: boolean;
  isDry: boolean;
  y: number;
  zone: BaliIslandZone;
  coastRadius: number;
  radialT: number;
}

export function getBaliIslandCoastRadiusAtAngle(angle: number): number {
  // Preserve West Sunset Cove (angle ≈ π) near 60.5m for the Sunset Pier & Kosmodrom clearance,
  // while expanding the North, East, and South coastlines richly out to ~92-104m.
  const eastSweep = 1 - Math.exp(-Math.pow(Math.sin((angle - Math.PI) * 0.5), 2) * 2.8);
  const bayCarve = -2.2 * Math.exp(-Math.pow(Math.sin((angle - Math.PI) * 0.5), 2) * 4.2);
  const tanahLotHeadland = 4.6 * Math.exp(-Math.pow(angle - 2.18, 2) / 0.14);
  const uluwatuPromontory = 8.4 * Math.exp(-Math.pow(angle - 1.02, 2) / 0.16);
  const eastPeninsula = 6.2 * Math.exp(-Math.pow(Math.sin(angle * 0.5), 2) * 3.0) * eastSweep;
  const organic =
    2.4 * Math.cos(angle * 2 - 0.45) +
    1.8 * Math.sin(angle * 3 + 0.75) +
    1.0 * Math.cos(angle * 5 - 1.1);
  return 60.5 + eastSweep * 31.5 + organic + bayCarve + tanahLotHeadland + uluwatuPromontory + eastPeninsula;
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getBaliIslandHeightAndZoneAt(
  x: number,
  z: number,
  referenceY?: number,
  includePier = true,
): BaliIslandTerrainHit {
  const bali = BALI_PARADISE_ISLAND;
  const dx = x - bali.cx;
  const dz = z - bali.cz;
  const dist = Math.hypot(dx, dz);

  if (dist > bali.maxScanRadius + 12) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      y: 0,
      zone: 'ocean',
      coastRadius: bali.radius,
      radialT: 2,
    };
  }

  // Timber Sunset Pier on West Cove
  if (
    includePier &&
    x >= bali.pier.minX &&
    x <= bali.pier.maxX &&
    z >= bali.pier.minZ &&
    z <= bali.pier.maxZ &&
    (referenceY === undefined || referenceY >= -0.22)
  ) {
    return {
      onIsland: true,
      onPier: true,
      isDry: true,
      y: bali.pier.y,
      zone: 'pier',
      coastRadius: bali.radius,
      radialT: 0.9,
    };
  }

  const angle = Math.atan2(dz, dx);
  const coastR = getBaliIslandCoastRadiusAtAngle(angle);
  const shoreOuterR = coastR + 4.8;

  if (dist > shoreOuterR) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      y: 0,
      zone: 'ocean',
      coastRadius: coastR,
      radialT: dist / coastR,
    };
  }

  const radialT = dist / coastR;

  // Base island sand-to-upland coastal shelf
  let y = 0;
  if (radialT >= 0.92) {
    // Wet beach & shallow turquoise surf shelf (+0.14m -> -0.52m)
    const st = smoothstep01(0.92, 1.07, radialT);
    y = 0.14 - st * 0.66;
  } else if (radialT >= 0.72) {
    // Dry white sand sunset beach rising smoothly inland (+0.14m -> +1.55m)
    const bt = smoothstep01(0.92, 0.72, radialT);
    y = 0.14 + bt * 1.41;
  } else {
    y = 1.55;
  }

  const uplandMask = 1 - smoothstep01(0.66, 0.90, radialT);

  // 1. Pura Segara Tanah Lot Coastal Cliff Promontory (dx = -27, dz = +41 -> world 313, 536)
  const dLot = Math.hypot(dx + 27, dz - 41);
  const cliffBoost = 3.15 * Math.exp(-(dLot * dLot) / 56.0);
  if (cliffBoost > 0.15) {
    y = Math.max(y, 0.6 + cliffBoost);
  }

  // 2. Ubud / Tegalalang Rolling Hills & Stepped Subak Rice Terraces (North/Center-West & Center-North)
  const terraceCenterDist = Math.hypot((dx + 6) * 0.85, (dz + 22) * 0.8);
  const terraceEnvelope = Math.exp(-(terraceCenterDist * terraceCenterDist) / 580.0);
  const rawHillSlope =
    6.8 * Math.exp(-((dx + 4) * (dx + 4) + (dz + 18) * (dz + 18)) / 560.0) +
    1.8 * Math.sin(dx * 0.085 + 0.4) * Math.cos(dz * 0.085 - 0.3);
  const steppedLevels = Math.floor(Math.max(0, rawHillSlope) / 1.25) * 1.25;
  const subakBlend = smoothstep01(0.18, 0.72, terraceEnvelope);
  const hillElevation = rawHillSlope * (1 - 0.62 * subakBlend) + steppedLevels * (0.62 * subakBlend);

  // 3. Kintamani Southern & Eastern Green Ridges
  const dKintamani = Math.hypot(dx - 16, dz - 26);
  const kintamaniBoost = 10.6 * Math.exp(-(dKintamani * dKintamani) / 310.0);
  const dEastRidge = Math.hypot(dx - 44, dz + 24);
  const eastRidgeBoost = 7.4 * Math.exp(-(dEastRidge * dEastRidge) / 380.0);

  // 4. Gunung Agung Sacred Volcano Mountain + Caldera Rim & Crater (dx = +24, dz = -6 -> world 364, 489)
  const dAgung = Math.hypot(dx - 24, dz + 6);
  const volcanoAngleVar = 1 + 0.08 * Math.cos(Math.atan2(dz + 6, dx - 24) * 5 + 0.4);
  const ridgeArm = 4.6 * Math.exp(-Math.pow((dx - 8) * 0.45 + (dz + 22) * 0.85, 2) / 220.0) * Math.exp(-dAgung * 0.028);
  const outerCone = 22.8 * Math.exp(-(dAgung * dAgung) / (390.0 * volcanoAngleVar));
  const calderaRim = 2.6 * Math.exp(-Math.pow(dAgung - 5.4, 2) / 7.2);
  const craterBowl = 7.4 * Math.exp(-(dAgung * dAgung) / 14.5);
  const agungElevation = Math.max(0, outerCone + ridgeArm + calderaRim - craterBowl);

  // 5. Sekumpul Waterfall Cliff Ridge & Plunge Pool Terrace North-East of Gunung Agung (374, 456)
  const dWfBackdrop = Math.hypot(x - (bali.waterfallPos.x + 2.8), z - (bali.waterfallPos.z + 2.8));
  const waterfallBoost = 5.8 * Math.exp(-(dWfBackdrop * dWfBackdrop) / 110.0);

  // Sum upland relief
  y += uplandMask * Math.max(0, hillElevation + kintamaniBoost + eastRidgeBoost + agungElevation + waterfallBoost);

  // Flatten Sunset Beach Pavilion & Candi Bentar Entrance Gate Plaza (dx = -28, dz = 0)
  const dGatePlaza = Math.hypot(dx + 28, dz);
  if (dGatePlaza < 11.5) {
    const flatT = 1 - smoothstep01(5.5, 11.5, dGatePlaza);
    y = y * (1 - flatT) + 1.45 * flatT;
  }

  // Flatten Pura Agung Meru Sanctuary Courtyard Terrace (dx = -8, dz = +4 -> world 332, 499)
  const dPura = Math.hypot(dx + 8, dz - 4);
  if (dPura < 13.5) {
    const flatT = 1 - smoothstep01(8.0, 13.5, dPura);
    y = y * (1 - flatT) + 4.55 * flatT;
  }

  // Sculpt walkable Goa Pura Bali Volcanic Grotto Forecourt at foothills (345.0, 496.5 -> cavePos 347.5, 496.5)
  const dCaveCourt = Math.hypot(x - 344.2, z - 496.5);
  if (dCaveCourt < 7.2) {
    const caveFlatT = 1 - smoothstep01(3.2, 7.2, dCaveCourt);
    y = y * (1 - caveFlatT) + 5.15 * caveFlatT;
  }

  // Flatten Taman Air Tirta Gangga Royal Water Palace Terrace (North: 342, 444)
  const dTirta = Math.hypot(x - bali.tirtaGanggaPos.x, z - bali.tirtaGanggaPos.z);
  if (dTirta < 16.5) {
    const flatT = 1 - smoothstep01(10.5, 16.5, dTirta);
    y = y * (1 - flatT) + 3.25 * flatT;
  }

  // Flatten Sekumpul Waterfall Plunge-Pool Terrace (front/west side of 374, 456)
  const dWaterfallBasin = Math.hypot(x - (bali.waterfallPos.x - 1.5), z - (bali.waterfallPos.z - 1.5));
  if (dWaterfallBasin < 11.0) {
    const flatT = 1 - smoothstep01(5.5, 11.0, dWaterfallBasin);
    y = y * (1 - flatT) + 5.2 * flatT;
  }

  // Flatten Puri Ubud Royal Wantilan & Kori Agung Courtyard (East: 404, 492)
  const dUbud = Math.hypot(x - bali.puriUbudPos.x, z - bali.puriUbudPos.z);
  if (dUbud < 20.5) {
    const flatT = 1 - smoothstep01(14.0, 20.5, dUbud);
    y = y * (1 - flatT) + 3.6 * flatT;
  }

  // Flatten Panggung Tari Kecak Stone Amphitheater (East-South: 396, 530)
  const dKecak = Math.hypot(x - bali.kecakStagePos.x, z - bali.kecakStagePos.z);
  if (dKecak < 14.5) {
    const flatT = 1 - smoothstep01(9.0, 14.5, dKecak);
    y = y * (1 - flatT) + 4.2 * flatT;
  }

  // Sculpt Pura Luhur Uluwatu Sea-Cliff Headland (Southeast: 382, 562)
  const dUluwatu = Math.hypot(x - bali.uluwatuPos.x, z - bali.uluwatuPos.z);
  if (dUluwatu < 14.0) {
    const flatT = 1 - smoothstep01(8.0, 14.0, dUluwatu);
    y = y * (1 - flatT) + 4.8 * flatT;
  }

  // Classify Balinese terrain zone
  let zone: BaliIslandZone = 'hills';
  if (y < -0.05) {
    zone = 'ocean';
  } else if (dLot < 10.5 || dUluwatu < 11.5) {
    zone = 'sea_temple';
  } else if (dTirta < 13.5) {
    zone = 'water_palace';
  } else if (dUbud < 14.5) {
    zone = 'royal_palace';
  } else if (dKecak < 11.5) {
    zone = 'kecak_stage';
  } else if (dCaveCourt < 5.2 || dPura < 11.0 || dGatePlaza < 8.5) {
    zone = 'village_plaza';
  } else if (dAgung < 25.0 && y >= 10.2) {
    zone = 'mountain';
  } else if (radialT >= 0.72 && y < 2.25) {
    zone = 'beach';
  } else if (subakBlend > 0.36 && y >= 1.8 && y <= 9.8 && dx < 22) {
    zone = 'rice_terraces';
  }

  return {
    onIsland: true,
    onPier: false,
    isDry: y >= -0.05,
    y,
    zone,
    coastRadius: coastR,
    radialT,
  };
}

export function isOnBaliIsland(x: number, z: number, referenceY?: number): boolean {
  const hit = getBaliIslandHeightAndZoneAt(x, z, referenceY);
  return hit.onIsland && hit.isDry;
}

export function getBaliIslandColliders(): Array<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  kind: 'building' | 'prop';
  blocksCamera: boolean;
}> {
  const out: Array<{
    id: string;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    minY: number;
    maxY: number;
    kind: 'building' | 'prop';
    blocksCamera: boolean;
  }> = [];

  // Twin Candi Bentar split gate pillars (wide central walkway at z = 495 remains completely open!)
  const gateX = BALI_PARADISE_ISLAND.candiBentarPos.x;
  const gateZ = BALI_PARADISE_ISLAND.candiBentarPos.z;
  for (const side of [-1, 1]) {
    out.push({
      id: `bali_candi_gate_${side > 0 ? 's' : 'n'}`,
      minX: gateX - 1.4,
      maxX: gateX + 1.4,
      minZ: gateZ + side * 2.85 - 1.3,
      maxZ: gateZ + side * 2.85 + 1.3,
      minY: 1.0,
      maxY: 7.8,
      kind: 'building',
      blocksCamera: true,
    });
  }

  // Pura Agung 5-tier Meru Shrine Sanctuary core
  const puraX = BALI_PARADISE_ISLAND.puraAgungPos.x;
  const puraZ = BALI_PARADISE_ISLAND.puraAgungPos.z;
  out.push({
    id: 'bali_pura_agung_meru',
    minX: puraX - 3.2,
    maxX: puraX + 3.2,
    minZ: puraZ - 3.2,
    maxZ: puraZ + 3.2,
    minY: 4.0,
    maxY: 16.5,
    kind: 'building',
    blocksCamera: true,
  });

  // Pura Segara Tanah Lot Coastal Shrine core
  const lotX = BALI_PARADISE_ISLAND.tanahLotPos.x;
  const lotZ = BALI_PARADISE_ISLAND.tanahLotPos.z;
  out.push({
    id: 'bali_pura_tanah_lot',
    minX: lotX - 2.3,
    maxX: lotX + 2.3,
    minZ: lotZ - 2.3,
    maxZ: lotZ + 2.3,
    minY: 3.0,
    maxY: 11.0,
    kind: 'building',
    blocksCamera: true,
  });

  // Taman Air Tirta Gangga Central Fountain Spire
  const tg = BALI_PARADISE_ISLAND.tirtaGanggaPos;
  out.push({
    id: 'bali_tirta_gangga_fountain',
    minX: tg.x - 1.65,
    maxX: tg.x + 1.65,
    minZ: tg.z - 1.65,
    maxZ: tg.z + 1.65,
    minY: 2.8,
    maxY: 10.5,
    kind: 'building',
    blocksCamera: true,
  });

  // Puri Ubud Wantilan Grand Pavilion (east side of courtyard, open archway at west)
  const ubud = BALI_PARADISE_ISLAND.puriUbudPos;
  out.push({
    id: 'bali_puri_ubud_wantilan',
    minX: ubud.x + 1.4,
    maxX: ubud.x + 8.6,
    minZ: ubud.z - 4.4,
    maxZ: ubud.z + 4.4,
    minY: 3.2,
    maxY: 12.2,
    kind: 'building',
    blocksCamera: true,
  });
  out.push({
    id: 'bali_bale_kulkul_tower',
    minX: ubud.x - 7.8,
    maxX: ubud.x - 5.4,
    minZ: ubud.z - 8.2,
    maxZ: ubud.z - 5.8,
    minY: 3.2,
    maxY: 12.5,
    kind: 'building',
    blocksCamera: true,
  });

  // Kecak Central Brass Torch Pedestal
  const kecak = BALI_PARADISE_ISLAND.kecakStagePos;
  out.push({
    id: 'bali_kecak_torch_stand',
    minX: kecak.x - 1.0,
    maxX: kecak.x + 1.0,
    minZ: kecak.z - 1.0,
    maxZ: kecak.z + 1.0,
    minY: 3.8,
    maxY: 7.4,
    kind: 'prop',
    blocksCamera: false,
  });

  // Pura Luhur Uluwatu Cliff Padmasana Sanctuary
  const ulu = BALI_PARADISE_ISLAND.uluwatuPos;
  out.push({
    id: 'bali_pura_uluwatu_shrine',
    minX: ulu.x - 2.4,
    maxX: ulu.x + 2.4,
    minZ: ulu.z + 0.6,
    maxZ: ulu.z + 5.2,
    minY: 4.2,
    maxY: 13.0,
    kind: 'building',
    blocksCamera: true,
  });

  return out;
}

export function isPointOverExpandedDryLand(
  x: number,
  z: number,
  referenceY?: number,
): boolean {
  if (isOnZooDryLand(x, z, referenceY)) return true;
  if (isOnNewCivicMilitaryIsland(x, z, referenceY)) return true;
  if (getExpansionTerraceAt(x, z)) return true;
  if (isOnBaliIsland(x, z, referenceY)) return true;
  if (isOnSaharaIsland(x, z, referenceY)) return true;
  if (isOnArcticIsland(x, z, referenceY)) return true;
  if (isOnSacredRomanIsland(x, z, referenceY)) return true;
  const isl = getUninhabitedIslandAt(x, z, referenceY);
  return isl.isDry;
}

export function getExpandedLandGroundHeight(
  x: number,
  z: number,
  referenceY?: number,
): { matched: boolean; y: number } {
  if (isOnNewCivicMilitaryIsland(x, z, referenceY)) {
    if (isOnNewCivicMilitaryRoad(x, z, 0)) {
      return { matched: true, y: 0 };
    }
    return { matched: true, y: NEW_CIVIC_MILITARY_ISLAND.groundY };
  }
  const ov = getZooOverpassHeightAt(x, z, referenceY);
  if (ov.onOverpass) {
    return { matched: true, y: ov.y };
  }
  const zb = ZOO_RESERVE_BOUNDS;
  if (x >= zb.minX && x <= zb.maxX && z >= zb.minZ && z <= zb.maxZ) {
    return { matched: true, y: zb.groundY };
  }
  const op = ZOO_OCEANARIUM_PLAZA;
  if (x >= op.minX && x <= op.maxX && z >= op.minZ && z <= op.maxZ) {
    return { matched: true, y: op.groundY };
  }
  const jp = GOLDEN_ZOO_JUNCTION_PIER;
  if (
    x >= jp.minX &&
    x <= jp.maxX &&
    z >= jp.minZ &&
    z <= jp.maxZ &&
    (referenceY === undefined || referenceY >= -0.25)
  ) {
    return { matched: true, y: jp.y };
  }
  const wb = WEST_ZOO_BRIDGE_BOUNDS;
  if (
    x >= wb.minX &&
    x <= wb.maxX &&
    z >= wb.minZ &&
    z <= wb.maxZ &&
    (referenceY === undefined || referenceY >= -0.25)
  ) {
    return { matched: true, y: wb.y };
  }
  if (
    x >= zb.pier.minX &&
    x <= zb.pier.maxX &&
    z >= zb.pier.minZ &&
    z <= zb.pier.maxZ &&
    (referenceY === undefined || referenceY >= -0.25)
  ) {
    return { matched: true, y: zb.pier.y };
  }
  const terrace = getExpansionTerraceAt(x, z);
  if (terrace) {
    return { matched: true, y: terrace.surfaceY };
  }
  const baliHit = getBaliIslandHeightAndZoneAt(x, z, referenceY);
  if (baliHit.onIsland) {
    return { matched: true, y: baliHit.y };
  }
  const saharaHit = getSaharaIslandHeightAndZoneAt(x, z, referenceY);
  if (saharaHit.onIsland) {
    return { matched: true, y: saharaHit.y };
  }
  const arcticHit = getArcticIslandHeightAndZoneAt(x, z, referenceY);
  if (arcticHit.onIsland) {
    return { matched: true, y: arcticHit.y };
  }
  const sacredHit = getSacredRomanHeightAndZoneAt(x, z, referenceY);
  if (sacredHit.onIsland) {
    return { matched: true, y: sacredHit.y };
  }
  const isl = getUninhabitedIslandAt(x, z, referenceY);
  if (isl.onIsland) {
    return { matched: true, y: isl.y };
  }
  return { matched: false, y: 0 };
}

export function getUninhabitedIslandForLayout(_layout?: CityLayout): UninhabitedIslandSpec[] {
  return UNINHABITED_ISLANDS;
}
