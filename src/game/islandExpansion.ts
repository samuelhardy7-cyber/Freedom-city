import type { CityLayout } from './types.ts';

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
    if (dist <= isl.plateauRadius) {
      return { onIsland: true, onPier: false, isDry: true, y: isl.plateauY, island: isl };
    }
    if (dist <= isl.radius) {
      const t = (dist - isl.plateauRadius) / Math.max(0.01, isl.radius - isl.plateauRadius);
      const y = isl.plateauY - t * (isl.plateauY + 0.36);
      return {
        onIsland: true,
        onPier: false,
        isDry: y >= -0.05,
        y,
        island: isl,
      };
    }
  }
  return { onIsland: false, onPier: false, isDry: false, y: 0, island: null };
}

export function isPointOverExpandedDryLand(
  x: number,
  z: number,
  referenceY?: number,
): boolean {
  if (isOnZooDryLand(x, z, referenceY)) return true;
  if (isOnNewCivicMilitaryIsland(x, z, referenceY)) return true;
  if (getExpansionTerraceAt(x, z)) return true;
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
  const isl = getUninhabitedIslandAt(x, z, referenceY);
  if (isl.onIsland) {
    return { matched: true, y: isl.y };
  }
  return { matched: false, y: 0 };
}

export function getUninhabitedIslandForLayout(_layout?: CityLayout): UninhabitedIslandSpec[] {
  return UNINHABITED_ISLANDS;
}
