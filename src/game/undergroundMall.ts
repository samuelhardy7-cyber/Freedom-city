export const UNDERGROUND_MALL_FLOOR_Y = -11.05; // MRT_TRACK_Y (-11.4) + 0.35

export interface MallBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
}

export interface MallArchwaySpec {
  id: string;
  stationId: string;
  stationCode: string;
  label: string;
  wall: 'north' | 'south';
  /** Walkable clear opening range along X */
  minX: number;
  maxX: number;
  /** Threshold plane Z */
  thresholdZ: number;
  /** Depth band along Z where player can pass cleanly through the threshold */
  minPassZ: number;
  maxPassZ: number;
}

export interface MallColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  blocksCamera: boolean;
}

export interface MallStoreSpec {
  id: string;
  name: string;
  subtitle: string;
  category: 'cafe' | 'boutique' | 'arcade' | 'tech' | 'foodcourt' | 'minimarket';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Facing direction of storefront opening */
  facing: 'north' | 'south' | 'east' | 'west';
  accentColor: number;
  accentHex: string;
}

export interface MallTransitGateSpec {
  stationId: string;
  stationCode: string;
  stationName: string;
  lineColor: number;
  lineHex: string;
  /** Position inside Grand Mall Bawah Tanah */
  mallGateX: number;
  mallGateY: number;
  mallGateZ: number;
  mallGateYaw: number;
  /** Spawn point inside Grand Mall when arriving from that MRT station */
  mallSpawnX: number;
  mallSpawnZ: number;
  mallSpawnYaw: number;
  /** Kiosk/portal position on that MRT station's underground platform */
  platformKioskX: number;
  platformKioskY: number;
  platformKioskZ: number;
  platformKioskYaw: number;
  /** Spawn point on that MRT station's waiting platform when arriving from Mall */
  platformSpawnX: number;
  platformSpawnZ: number;
  platformSpawnYaw: number;
}

export interface MallNpcSpec {
  id: string;
  name: string;
  role: 'barista' | 'shopper' | 'staff' | 'commuter' | 'diner';
  x: number;
  y: number;
  z: number;
  yaw: number;
  shirtColor: number;
  skirtOrPantsColor: number;
  hairColor: number;
  isFemale: boolean;
  seated?: boolean;
  phaseOffset: number;
}

export interface MallEscalatorUpSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  buildingId: string;
}

export const UNDERGROUND_MALL_BOUNDS: MallBounds = {
  minX: -8.5,
  maxX: 13.55,
  minZ: -9.45,
  maxZ: 6.0,
  floorY: UNDERGROUND_MALL_FLOOR_Y,
  ceilingY: -6.85,
};

/**
 * Physical walk-through archways linking Grand Mall Bawah Tanah directly to BOTH central MRT stations
 * (no loading screen needed — players can walk seamlessly between MRT-LB, the Mall, and MRT-BM).
 */
export const UNDERGROUND_MALL_ARCHWAYS: MallArchwaySpec[] = [
  {
    id: 'arch_mrt_liberty_ew',
    stationId: 'st_mrt_liberty_ew',
    stationCode: 'MRT-LB',
    label: 'Akses Peron MRT Sentral Liberty',
    wall: 'north',
    minX: -4.2,
    maxX: 2.2,
    thresholdZ: -9.45,
    minPassZ: -12.6,
    maxPassZ: -8.4,
  },
  {
    id: 'arch_mrt_liberty_ns',
    stationId: 'st_mrt_liberty_ns',
    stationCode: 'MRT-BM',
    label: 'Akses Peron MRT Bundaran Metro',
    wall: 'south',
    minX: 9.6,
    maxX: 13.45,
    thresholdZ: 6.0,
    minPassZ: 4.8,
    maxPassZ: 9.2,
  },
];

/**
 * Escalator / glass lift alcove connecting Grand Mall Bawah Tanah directly up into Freedom Grand Mall.
 */
export const UNDERGROUND_MALL_ESCALATOR_UP: MallEscalatorUpSpec = {
  id: 'ug_mall_to_freedom_mall',
  label: 'Naik ke Freedom Grand Mall (Atas Tanah)',
  x: 3.9,
  y: UNDERGROUND_MALL_BOUNDS.floorY,
  z: -8.65,
  yaw: 0,
  buildingId: 'freedom_mall',
};

/**
 * 6 Full-Interior Boutique & Service Zones lining the West and South Mall Wings.
 */
export const UNDERGROUND_MALL_STORES: MallStoreSpec[] = [
  {
    id: 'store_kafe_nusantara',
    name: 'KAFE NUSANTARA',
    subtitle: 'Kopi Tubruk & Roti Hangat',
    category: 'cafe',
    minX: -8.45,
    maxX: -5.05,
    minZ: -8.9,
    maxZ: -4.2,
    facing: 'east',
    accentColor: 0xd97706,
    accentHex: '#f59e0b',
  },
  {
    id: 'store_butik_urban',
    name: 'BUTIK MODE URBAN',
    subtitle: 'Busana Modern & Batik Eksklusif',
    category: 'boutique',
    minX: -8.45,
    maxX: -5.05,
    minZ: -3.6,
    maxZ: 1.2,
    facing: 'east',
    accentColor: 0xec4899,
    accentHex: '#f472b6',
  },
  {
    id: 'store_lounge_arcade',
    name: 'LOUNGE VIP & ARCADE',
    subtitle: 'Zona Santai & Hiburan MRT',
    category: 'arcade',
    minX: -8.45,
    maxX: -5.05,
    minZ: 1.8,
    maxZ: 5.85,
    facing: 'east',
    accentColor: 0x8b5cf6,
    accentHex: '#a78bfa',
  },
  {
    id: 'store_galeri_tech',
    name: 'GALERI TEKNOLOGI UHD',
    subtitle: 'Laptop, Audio & Smart Gadget',
    category: 'tech',
    minX: -4.4,
    maxX: 0.4,
    minZ: 2.85,
    maxZ: 5.9,
    facing: 'north',
    accentColor: 0x06b6d4,
    accentHex: '#22d3ee',
  },
  {
    id: 'store_food_court',
    name: 'FOOD COURT KULINER',
    subtitle: 'Ramen, Gelato & Sajian Nusantara',
    category: 'foodcourt',
    minX: 1.0,
    maxX: 5.6,
    minZ: 2.85,
    maxZ: 5.9,
    facing: 'north',
    accentColor: 0xf97316,
    accentHex: '#fb923c',
  },
  {
    id: 'store_minimarket_24j',
    name: 'MINIMARKET TRANSIT 24J',
    subtitle: 'Minuman Dingin & Kebutuhan Cepat',
    category: 'minimarket',
    minX: 6.1,
    maxX: 9.15,
    minZ: 2.85,
    maxZ: 5.9,
    facing: 'north',
    accentColor: 0x10b981,
    accentHex: '#34d399',
  },
];

/**
 * Interior props & store counters that collide cleanly without narrowing main walkways.
 */
export const UNDERGROUND_MALL_COLLIDERS: MallColliderBox[] = [
  // Central Octagonal Fountain & Directory Pylon Island (centered around x=1.6, z=-2.2)
  { id: 'col_fountain_center', minX: 0.25, maxX: 2.95, minZ: -3.55, maxZ: -0.85, blocksCamera: false },
  { id: 'col_directory_totem', minX: -2.05, maxX: -0.95, minZ: -2.75, maxZ: -1.65, blocksCamera: true },
  // Kafe Nusantara counter (flush against West wall)
  { id: 'col_kafe_counter', minX: -8.55, maxX: -6.75, minZ: -8.2, maxZ: -4.9, blocksCamera: false },
  // Butik Mode Urban display & checkout island (flush against West wall)
  { id: 'col_butik_rack', minX: -8.55, maxX: -6.85, minZ: -3.0, maxZ: 0.4, blocksCamera: false },
  // Lounge VIP sofas & arcade cabinets (flush against West wall)
  { id: 'col_arcade_cabs', minX: -8.55, maxX: -7.1, minZ: 2.2, maxZ: 5.3, blocksCamera: false },
  // Galeri Tech table & rear wall counter (flush against South wall)
  { id: 'col_tech_counter', minX: -4.1, maxX: 0.1, minZ: 4.55, maxZ: 6.05, blocksCamera: false },
  { id: 'col_tech_demo', minX: -2.9, maxX: -1.1, minZ: 3.15, maxZ: 3.95, blocksCamera: false },
  // Food Court counter (flush against South wall)
  { id: 'col_fc_counter', minX: 1.3, maxX: 5.3, minZ: 4.55, maxZ: 6.05, blocksCamera: false },
  // Minimarket chillers & counter (flush against South wall)
  { id: 'col_mini_chillers', minX: 6.3, maxX: 8.9, minZ: 4.55, maxZ: 6.05, blocksCamera: false },
];

interface MrtPlatformDescriptor {
  id: string;
  shortCode: string;
  name: string;
  axis: 'x' | 'z';
  platformX: number;
  platformY: number;
  platformZ: number;
  accentColor: number;
}

const MRT_STATIONS: MrtPlatformDescriptor[] = [
  { id: 'st_mrt_jayakarta', shortCode: 'MRT-JK', name: 'Stasiun MRT Jayakarta', axis: 'x', platformX: -292.0, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: -12.5, accentColor: 0xef4444 },
  { id: 'st_mrt_liberty_ew', shortCode: 'MRT-LB', name: 'Stasiun MRT Sentral Liberty', axis: 'x', platformX: -10.0, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: -12.5, accentColor: 0xef4444 },
  { id: 'st_mrt_emerald', shortCode: 'MRT-EB', name: 'Stasiun MRT Emerald Bay', axis: 'x', platformX: 292.0, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: -12.5, accentColor: 0xef4444 },
  { id: 'st_mrt_highland', shortCode: 'MRT-AH', name: 'Stasiun MRT Aero Highland', axis: 'z', platformX: 12.5, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: -272.0, accentColor: 0x3b82f6 },
  { id: 'st_mrt_liberty_ns', shortCode: 'MRT-BM', name: 'Stasiun MRT Bundaran Metro', axis: 'z', platformX: 12.5, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: 21.0, accentColor: 0x3b82f6 },
  { id: 'st_mrt_golden', shortCode: 'MRT-GH', name: 'Stasiun MRT Golden Horizon', axis: 'z', platformX: 12.5, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: 272.0, accentColor: 0x3b82f6 },
  { id: 'st_mrt_minang', shortCode: 'MRT-MR', name: 'Stasiun MRT Minang Raya', axis: 'z', platformX: 12.5, platformY: UNDERGROUND_MALL_FLOOR_Y, platformZ: 536.0, accentColor: 0x3b82f6 },
];

// Mall-side layout for all 7 Express MRT Transfer Portals (L-shaped wing in NE & East Mall)
const MALL_GATE_POSITIONS: Record<
  string,
  { gx: number; gz: number; gyaw: number; sx: number; sz: number; syaw: number }
> = {
  st_mrt_jayakarta: { gx: 6.4, gz: -8.85, gyaw: 0, sx: 6.4, sz: -7.1, syaw: 0 },
  st_mrt_liberty_ew: { gx: 8.8, gz: -8.85, gyaw: 0, sx: 8.8, sz: -7.1, syaw: 0 },
  st_mrt_emerald: { gx: 11.2, gz: -8.85, gyaw: 0, sx: 11.2, sz: -7.1, syaw: 0 },
  st_mrt_highland: { gx: 12.95, gz: -6.2, gyaw: -Math.PI * 0.5, sx: 11.1, sz: -6.2, syaw: -Math.PI * 0.5 },
  st_mrt_liberty_ns: { gx: 12.95, gz: -3.8, gyaw: -Math.PI * 0.5, sx: 11.1, sz: -3.8, syaw: -Math.PI * 0.5 },
  st_mrt_golden: { gx: 12.95, gz: -1.4, gyaw: -Math.PI * 0.5, sx: 11.1, sz: -1.4, syaw: -Math.PI * 0.5 },
  st_mrt_minang: { gx: 12.95, gz: 1.0, gyaw: -Math.PI * 0.5, sx: 11.1, sz: 1.0, syaw: -Math.PI * 0.5 },
};

function computePlatformKioskPlacement(st: MrtPlatformDescriptor): {
  kx: number;
  kz: number;
  kyaw: number;
  sx: number;
  sz: number;
  syaw: number;
} {
  // Place cleanly at localX = +12.4 along each MRT station's back concourse wall,
  // avoiding ticket vending machines (+9.0, +10.1), turnstiles, elevator bays, and benches.
  const lx = 12.4;
  const lz = 0.72;
  const spawnLz = 2.05;
  if (st.axis === 'x') {
    const backSide = 2.85; // dirToTrack = -1
    return {
      kx: st.platformX - lx,
      kz: st.platformZ + backSide - lz,
      kyaw: Math.PI,
      sx: st.platformX - lx,
      sz: st.platformZ + backSide - spawnLz,
      syaw: 0,
    };
  }
  const backSide = -2.85; // dirToTrack = +1
  return {
    kx: st.platformX + backSide + lz,
    kz: st.platformZ - lx,
    kyaw: Math.PI * 0.5,
    sx: st.platformX + backSide + spawnLz,
    sz: st.platformZ - lx,
    syaw: -Math.PI * 0.5,
  };
}

export const UNDERGROUND_MALL_GATES: MallTransitGateSpec[] = MRT_STATIONS.map((st) => {
  const mallPos = MALL_GATE_POSITIONS[st.id] ?? {
    gx: 10.5,
    gz: -4.0,
    gyaw: -Math.PI * 0.5,
    sx: 9.0,
    sz: -4.0,
    syaw: -Math.PI * 0.5,
  };
  const platPos = computePlatformKioskPlacement(st);
  const lineHex = `#${st.accentColor.toString(16).padStart(6, '0')}`;
  return {
    stationId: st.id,
    stationCode: st.shortCode,
    stationName: st.name,
    lineColor: st.accentColor,
    lineHex,
    mallGateX: mallPos.gx,
    mallGateY: UNDERGROUND_MALL_BOUNDS.floorY,
    mallGateZ: mallPos.gz,
    mallGateYaw: mallPos.gyaw,
    mallSpawnX: mallPos.sx,
    mallSpawnZ: mallPos.sz,
    mallSpawnYaw: mallPos.syaw,
    platformKioskX: platPos.kx,
    platformKioskY: st.platformY,
    platformKioskZ: platPos.kz,
    platformKioskYaw: platPos.kyaw,
    platformSpawnX: platPos.sx,
    platformSpawnZ: platPos.sz,
    platformSpawnYaw: platPos.syaw,
  };
});

export const UNDERGROUND_MALL_NPCS: MallNpcSpec[] = [
  {
    id: 'ug_npc_barista',
    name: 'Sari (Barista Kafe)',
    role: 'barista',
    x: -7.65,
    y: UNDERGROUND_MALL_BOUNDS.floorY,
    z: -6.5,
    yaw: Math.PI * 0.5,
    shirtColor: 0x78350f,
    skirtOrPantsColor: 0x1e293b,
    hairColor: 0x1c1917,
    isFemale: true,
    phaseOffset: 0.2,
  },
  {
    id: 'ug_npc_boutique_stylist',
    name: 'Nadia (Stylist Butik)',
    role: 'staff',
    x: -6.0,
    y: UNDERGROUND_MALL_BOUNDS.floorY,
    z: -1.4,
    yaw: Math.PI * 0.4,
    shirtColor: 0xf43f5e,
    skirtOrPantsColor: 0xfef2f2,
    hairColor: 0x292524,
    isFemale: true,
    phaseOffset: 1.4,
  },
  {
    id: 'ug_npc_shopper_west',
    name: 'Rina (Pengunjung)',
    role: 'shopper',
    x: -3.6,
    y: UNDERGROUND_MALL_BOUNDS.floorY,
    z: -1.8,
    yaw: -Math.PI * 0.45,
    shirtColor: 0x38bdf8,
    skirtOrPantsColor: 0x1e3a8a,
    hairColor: 0x3f2e21,
    isFemale: true,
    phaseOffset: 2.3,
  },
  {
    id: 'ug_npc_diner_chef',
    name: 'Budi (Chef Kuliner)',
    role: 'diner',
    x: 3.3,
    y: UNDERGROUND_MALL_BOUNDS.floorY,
    z: 5.05,
    yaw: Math.PI,
    shirtColor: 0xf8fafc,
    skirtOrPantsColor: 0x334155,
    hairColor: 0x0f172a,
    isFemale: false,
    phaseOffset: 3.1,
  },
  {
    id: 'ug_npc_commuter_hub',
    name: 'Dina (Komuter MRT)',
    role: 'commuter',
    x: 8.6,
    y: UNDERGROUND_MALL_BOUNDS.floorY,
    z: -4.2,
    yaw: Math.PI * 0.5,
    shirtColor: 0x10b981,
    skirtOrPantsColor: 0x0f172a,
    hairColor: 0x1c1917,
    isFemale: true,
    phaseOffset: 4.5,
  },
  {
    id: 'ug_npc_tech_advisor',
    name: 'Arif (Galeri Tech)',
    role: 'staff',
    x: -2.0,
    y: UNDERGROUND_MALL_BOUNDS.floorY,
    z: 4.15,
    yaw: Math.PI,
    shirtColor: 0x0ea5e9,
    skirtOrPantsColor: 0x0f172a,
    hairColor: 0x1e293b,
    isFemale: false,
    phaseOffset: 5.2,
  },
];

export function isPointInUndergroundMall(x: number, z: number): boolean {
  if (
    x >= UNDERGROUND_MALL_BOUNDS.minX &&
    x <= UNDERGROUND_MALL_BOUNDS.maxX &&
    z >= UNDERGROUND_MALL_BOUNDS.minZ &&
    z <= UNDERGROUND_MALL_BOUNDS.maxZ
  ) {
    return true;
  }
  for (let i = 0; i < UNDERGROUND_MALL_ARCHWAYS.length; i++) {
    const a = UNDERGROUND_MALL_ARCHWAYS[i];
    if (x >= a.minX && x <= a.maxX && z >= a.minPassZ && z <= a.maxPassZ) {
      return true;
    }
  }
  return false;
}

export function isInsideUndergroundMall3D(x: number, y: number, z: number): boolean {
  if (y < UNDERGROUND_MALL_BOUNDS.floorY - 1.2 || y > UNDERGROUND_MALL_BOUNDS.ceilingY + 1.0) {
    return false;
  }
  return isPointInUndergroundMall(x, z);
}

export function getUndergroundMallGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onMallFloor: boolean; y: number } {
  if (typeof currentY !== 'number' || currentY > -3.5) {
    return { onMallFloor: false, y: 0 };
  }
  if (isPointInUndergroundMall(x, z)) {
    return { onMallFloor: true, y: UNDERGROUND_MALL_BOUNDS.floorY };
  }
  return { onMallFloor: false, y: 0 };
}

export function isPassingUndergroundMallArchway(x: number, z: number, radius = 0.35): boolean {
  for (let i = 0; i < UNDERGROUND_MALL_ARCHWAYS.length; i++) {
    const a = UNDERGROUND_MALL_ARCHWAYS[i];
    if (
      x >= a.minX + radius * 0.45 &&
      x <= a.maxX - radius * 0.45 &&
      z >= a.minPassZ &&
      z <= a.maxPassZ
    ) {
      return true;
    }
  }
  return false;
}

export function resolveUndergroundMallCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (y < UNDERGROUND_MALL_BOUNDS.floorY - 1.5 || y > UNDERGROUND_MALL_BOUNDS.ceilingY + 0.5) {
    return { x, z, collided: false };
  }
  // Only clamp if inside the mall footprint (and NOT over on the adjacent MRT platforms far away)
  if (
    x < UNDERGROUND_MALL_BOUNDS.minX - 0.8 ||
    x > UNDERGROUND_MALL_BOUNDS.maxX + 0.8 ||
    z < UNDERGROUND_MALL_BOUNDS.minZ - 0.8 ||
    z > UNDERGROUND_MALL_BOUNDS.maxZ + 0.8
  ) {
    return { x, z, collided: false };
  }

  let nx = x;
  let nz = z;
  let collided = false;

  const minWallX = UNDERGROUND_MALL_BOUNDS.minX + radius;
  const maxWallX = UNDERGROUND_MALL_BOUNDS.maxX - radius;
  const minWallZ = UNDERGROUND_MALL_BOUNDS.minZ + radius;
  const maxWallZ = UNDERGROUND_MALL_BOUNDS.maxZ - radius;

  // Resolve interior island / counter colliders cleanly first
  for (let i = 0; i < UNDERGROUND_MALL_COLLIDERS.length; i++) {
    const c = UNDERGROUND_MALL_COLLIDERS[i];
    const exMinX = c.minX - radius;
    const exMaxX = c.maxX + radius;
    const exMinZ = c.minZ - radius;
    const exMaxZ = c.maxZ + radius;
    if (nx > exMinX && nx < exMaxX && nz > exMinZ && nz < exMaxZ) {
      const dLeft = nx - exMinX;
      const dRight = exMaxX - nx;
      const dTop = nz - exMinZ;
      const dBottom = exMaxZ - nz;
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      if (minD === dLeft) nx = exMinX;
      else if (minD === dRight) nx = exMaxX;
      else if (minD === dTop) nz = exMinZ;
      else nz = exMaxZ;
      collided = true;
    }
  }

  // Enforce outer perimeter walls after interior colliders (leaving walk-through MRT archways open)
  if (nx < minWallX) {
    nx = minWallX;
    collided = true;
  } else if (nx > maxWallX) {
    nx = maxWallX;
    collided = true;
  }

  // North wall has walk-through Archway 1 -> MRT-LB
  const northArch = UNDERGROUND_MALL_ARCHWAYS[0];
  const inNorthGap =
    northArch && nx >= northArch.minX + radius * 0.5 && nx <= northArch.maxX - radius * 0.5;
  if (!inNorthGap && nz < minWallZ && z >= UNDERGROUND_MALL_BOUNDS.minZ - 0.8) {
    nz = minWallZ;
    collided = true;
  }

  // South wall has walk-through Archway 2 -> MRT-BM
  const southArch = UNDERGROUND_MALL_ARCHWAYS[1];
  const inSouthGap =
    southArch && nx >= southArch.minX + radius * 0.5 && nx <= southArch.maxX - radius * 0.5;
  if (!inSouthGap && nz > maxWallZ && z <= UNDERGROUND_MALL_BOUNDS.maxZ + 0.8) {
    nz = maxWallZ;
    collided = true;
  }

  return { x: nx, z: nz, collided };
}

export function clampUndergroundMallCamera(
  ox: number,
  oy: number,
  oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  if (!isInsideUndergroundMall3D(ox, oy, oz)) {
    return { x: tx, y: ty, z: tz, clamped: false };
  }
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;

  if (y > UNDERGROUND_MALL_BOUNDS.ceilingY - 0.38) {
    y = UNDERGROUND_MALL_BOUNDS.ceilingY - 0.38;
    clamped = true;
  }
  if (y < UNDERGROUND_MALL_BOUNDS.floorY + 0.45) {
    y = UNDERGROUND_MALL_BOUNDS.floorY + 0.45;
    clamped = true;
  }
  const margin = 0.42;
  if (x < UNDERGROUND_MALL_BOUNDS.minX + margin) {
    x = UNDERGROUND_MALL_BOUNDS.minX + margin;
    clamped = true;
  } else if (x > UNDERGROUND_MALL_BOUNDS.maxX - margin) {
    x = UNDERGROUND_MALL_BOUNDS.maxX - margin;
    clamped = true;
  }

  // Only clamp North/South Z camera if not looking through open archways
  const northArch = UNDERGROUND_MALL_ARCHWAYS[0];
  const southArch = UNDERGROUND_MALL_ARCHWAYS[1];
  const inNorth = northArch && x >= northArch.minX + 0.3 && x <= northArch.maxX - 0.3;
  const inSouth = southArch && x >= southArch.minX + 0.3 && x <= southArch.maxX - 0.3;
  if (!inNorth && z < UNDERGROUND_MALL_BOUNDS.minZ + margin) {
    z = UNDERGROUND_MALL_BOUNDS.minZ + margin;
    clamped = true;
  }
  if (!inSouth && z > UNDERGROUND_MALL_BOUNDS.maxZ - margin) {
    z = UNDERGROUND_MALL_BOUNDS.maxZ - margin;
    clamped = true;
  }

  return { x, y, z, clamped };
}

export type MallPortalMatch =
  | {
      kind: 'mall_to_station';
      gate: MallTransitGateSpec;
      distance: number;
    }
  | {
      kind: 'station_to_mall';
      gate: MallTransitGateSpec;
      distance: number;
    }
  | {
      kind: 'mall_to_freedom_up';
      escalator: MallEscalatorUpSpec;
      distance: number;
    };

export function findNearestMallTransitPortal(
  x: number,
  y: number,
  z: number,
  maxDist = 1.95,
): MallPortalMatch | null {
  if (y > -3.5 || y < UNDERGROUND_MALL_BOUNDS.floorY - 2.2) {
    return null;
  }

  let best: MallPortalMatch | null = null;
  let bestDist = maxDist;

  // 1. Inside Grand Mall -> Escalator Up into Freedom Grand Mall
  if (isPointInUndergroundMall(x, z)) {
    const dEsc = Math.hypot(x - UNDERGROUND_MALL_ESCALATOR_UP.x, z - UNDERGROUND_MALL_ESCALATOR_UP.z);
    if (dEsc < bestDist) {
      bestDist = dEsc;
      best = {
        kind: 'mall_to_freedom_up',
        escalator: UNDERGROUND_MALL_ESCALATOR_UP,
        distance: dEsc,
      };
    }

    // 2. Inside Grand Mall -> Any of the 7 MRT Express Transfer Gates
    for (let i = 0; i < UNDERGROUND_MALL_GATES.length; i++) {
      const g = UNDERGROUND_MALL_GATES[i];
      const d = Math.hypot(x - g.mallGateX, z - g.mallGateZ);
      if (d < bestDist) {
        bestDist = d;
        best = {
          kind: 'mall_to_station',
          gate: g,
          distance: d,
        };
      }
    }
  }

  // 3. On ANY of the 7 MRT underground platforms -> Platform Mall Access Kiosk back to Grand Mall
  const kioskMaxDist = maxDist + 0.45;
  let bestKioskDist = best ? Math.min(bestDist, kioskMaxDist) : kioskMaxDist;
  for (let i = 0; i < UNDERGROUND_MALL_GATES.length; i++) {
    const g = UNDERGROUND_MALL_GATES[i];
    const d = Math.hypot(x - g.platformKioskX, z - g.platformKioskZ);
    if (d < bestKioskDist) {
      bestKioskDist = d;
      best = {
        kind: 'station_to_mall',
        gate: g,
        distance: d,
      };
    }
  }

  return best;
}
