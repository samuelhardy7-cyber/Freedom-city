export const UNDERGROUND_MALL_FLOOR_Y = -11.05; // MRT_TRACK_Y (-11.4) + 0.35
export const UNDERGROUND_MALL_FLOOR_COUNT = 30;
export const UNDERGROUND_MALL_FLOOR_HEIGHT = 4.0; // B1 at -11.05 down to B30 at -127.05
export const UNDERGROUND_MALL_MIN_Y =
  UNDERGROUND_MALL_FLOOR_Y - (UNDERGROUND_MALL_FLOOR_COUNT - 1) * UNDERGROUND_MALL_FLOOR_HEIGHT;

export interface MallBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  ceilingY: number;
}

export interface MallVoidBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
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

export type MallStoreCategory =
  | 'cafe'
  | 'boutique'
  | 'arcade'
  | 'tech'
  | 'foodcourt'
  | 'minimarket'
  | 'hotpot'
  | 'teahouse'
  | 'cinema'
  | 'aquarium'
  | 'bookstore'
  | 'icerink';

export interface MallStoreSpec {
  id: string;
  name: string;
  subtitle: string;
  category: MallStoreCategory;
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
  /** Position inside Grand Mall Bawah Tanah (B1) */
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

export interface MallNpcWaypoint {
  x: number;
  z: number;
}

export interface MallNpcSpec {
  id: string;
  name: string;
  role: 'barista' | 'shopper' | 'staff' | 'commuter' | 'diner';
  floorNumber: number; // 1..30 (B1..B30)
  x: number;
  y: number;
  z: number;
  yaw: number;
  shirtColor: number;
  skirtOrPantsColor: number;
  hairColor: number;
  isFemale: boolean;
  phaseOffset: number;
  /** Optional closed walking patrol loop around the floor's promenade */
  patrolLoop?: MallNpcWaypoint[];
  walkSpeed?: number;
}

export interface MallNpcRuntime {
  spec: MallNpcSpec;
  x: number;
  y: number;
  z: number;
  yaw: number;
  waypointIndex: number;
  walkPhase: number;
  moving: boolean;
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

export interface MallZoneDescriptor {
  id: 'transit_luxury' | 'silk_fashion' | 'sichuan_culinary' | 'cyber_cinema' | 'bamboo_oceanarium' | 'crystal_vip';
  name: string;
  shortLabel: string;
  minFloor: number;
  maxFloor: number;
  accentColor: number;
  accentHex: string;
  lanternColor: number;
  description: string;
}

export interface MallFloorInfo {
  floorNumber: number; // 1..30 (B1..B30)
  code: string; // 'B1'..'B30'
  floorY: number;
  ceilingY: number;
  zone: MallZoneDescriptor;
  highlightStore: string;
}

export interface MallInterFloorEscalator {
  upperFloor: number; // 1..29
  lowerFloor: number; // 2..30
  lane: 'north_lane' | 'south_lane';
  minZ: number;
  maxZ: number;
  topX: number;
  bottomX: number;
  topY: number;
  bottomY: number;
}

/**
 * B1 Footprint (strictly clear of mrt_ew at z <= -9.5 and mrt_ns at x >= 13.8,
 * and strictly clear of all surface buildings & expressway road tunnels).
 */
export const UNDERGROUND_MALL_BOUNDS: MallBounds = {
  minX: -8.5,
  maxX: 13.55,
  minZ: -9.45,
  maxZ: 6.0,
  floorY: UNDERGROUND_MALL_FLOOR_Y,
  ceilingY: -6.85,
};

/**
 * B2..B30 Expanded Chengdu Sunken Atrium Gallery Bounds (y <= -14.85, strictly below ALL
 * city MRT tracks and road tunnels so the 29m x 22m gallery never overlaps anything).
 */
export const UNDERGROUND_MALL_DEEP_BOUNDS = {
  minX: -13.5,
  maxX: 15.5,
  minZ: -12.5,
  maxZ: 9.5,
};

/**
 * Central Open Chengdu Atrium Lightwell Void on B2..B29 (ringed by tempered glass railings
 * and solid collision boxes so players look dramatically 30 stories up/down without falling).
 */
export const UNDERGROUND_MALL_ATRIUM_VOID: MallVoidBounds = {
  minX: -4.6,
  maxX: 5.4,
  minZ: -5.4,
  maxZ: 0.75,
};

/**
 * 30-Floor Express Panoramic Elevator Lobby position (accessible on EVERY floor B1..B30).
 * Shaft sits at x=5.4..6.8, z=-3.6..-0.8; boarding pad sits cleanly at x=7.55, z=-2.2.
 */
export const UNDERGROUND_MALL_ELEVATOR_LOBBY = {
  x: 7.55,
  z: -2.2,
  shaftMinX: 5.35,
  shaftMaxX: 6.85,
  shaftMinZ: -3.65,
  shaftMaxZ: -0.75,
};

export const CHENGDU_MALL_ZONES: MallZoneDescriptor[] = [
  {
    id: 'transit_luxury',
    name: 'Atrium Hub 7 MRT & Plaza Utama',
    shortLabel: 'Hub MRT & Atrium',
    minFloor: 1,
    maxFloor: 1,
    accentColor: 0x10b981,
    accentHex: '#10b981',
    lanternColor: 0xf59e0b,
    description: 'Koneksi langsung peron 7 stasiun MRT, Kafe Nusantara, Butik & Freedom Mall.',
  },
  {
    id: 'silk_fashion',
    name: 'Distrik Sutra Chengdu & Mode Global',
    shortLabel: 'Sutra & Fashion',
    minFloor: 2,
    maxFloor: 6,
    accentColor: 0xf43f5e,
    accentHex: '#fb7185',
    lanternColor: 0xfbbf24,
    description: 'Galeri adibusana, butik batik-sutra modern, jam tangan mewah & parfum.',
  },
  {
    id: 'sichuan_culinary',
    name: 'Jalan Kuliner Sichuan & Nusantara',
    shortLabel: 'Kuliner & Lampion',
    minFloor: 7,
    maxFloor: 12,
    accentColor: 0xf97316,
    accentHex: '#fb923c',
    lanternColor: 0xef4444,
    description: 'Pasar malam lampion bawah tanah, kedai teh oolong, hotpot & ramen artisan.',
  },
  {
    id: 'cyber_cinema',
    name: 'Distrik Cyber Tech, IMAX & Esports',
    shortLabel: 'Tech & IMAX 8K',
    minFloor: 13,
    maxFloor: 18,
    accentColor: 0x06b6d4,
    accentHex: '#22d3ee',
    lanternColor: 0x38bdf8,
    description: 'Showroom gawai flagship 8K, arena VR arcade & bioskop IMAX bawah tanah.',
  },
  {
    id: 'bamboo_oceanarium',
    name: 'Taman Bambu & Oseanarium Bawah Tanah',
    shortLabel: 'Bambu & Akuarium',
    minFloor: 19,
    maxFloor: 24,
    accentColor: 0x14b8a6,
    accentHex: '#2dd4bf',
    lanternColor: 0x34d399,
    description: 'Hutan bambu indoor, lorong akuarium terumbu karang & katedral buku Chengdu.',
  },
  {
    id: 'crystal_vip',
    name: 'Grand Crystal Ice & Paviliun Air Terjun',
    shortLabel: 'Crystal & VIP',
    minFloor: 25,
    maxFloor: 30,
    accentColor: 0x8b5cf6,
    accentHex: '#a78bfa',
    lanternColor: 0xe879f9,
    description: 'Arena es kristal, lounge VIP sky-well & halaman Air Terjun Giok B30.',
  },
];

export function getMallFloorY(floorNumber: number): number {
  const clamped = Math.max(1, Math.min(UNDERGROUND_MALL_FLOOR_COUNT, Math.round(floorNumber)));
  return Number((UNDERGROUND_MALL_FLOOR_Y - (clamped - 1) * UNDERGROUND_MALL_FLOOR_HEIGHT).toFixed(3));
}

export function getMallFloorCeilingY(floorNumber: number): number {
  const clamped = Math.max(1, Math.min(UNDERGROUND_MALL_FLOOR_COUNT, Math.round(floorNumber)));
  if (clamped === 1) return UNDERGROUND_MALL_BOUNDS.ceilingY;
  return Number((getMallFloorY(clamped) + 3.6).toFixed(3));
}

export function getMallZoneForFloor(floorNumber: number): MallZoneDescriptor {
  const clamped = Math.max(1, Math.min(UNDERGROUND_MALL_FLOOR_COUNT, Math.round(floorNumber)));
  for (let i = 0; i < CHENGDU_MALL_ZONES.length; i++) {
    const z = CHENGDU_MALL_ZONES[i];
    if (clamped >= z.minFloor && clamped <= z.maxFloor) return z;
  }
  return CHENGDU_MALL_ZONES[0];
}

export function getMallFloorBounds(floorNumber: number): MallBounds {
  const clamped = Math.max(1, Math.min(UNDERGROUND_MALL_FLOOR_COUNT, Math.round(floorNumber)));
  const floorY = getMallFloorY(clamped);
  const ceilingY = getMallFloorCeilingY(clamped);
  if (clamped === 1) {
    return { ...UNDERGROUND_MALL_BOUNDS };
  }
  return {
    ...UNDERGROUND_MALL_DEEP_BOUNDS,
    floorY,
    ceilingY,
  };
}

const HIGHLIGHT_STORES_BY_FLOOR: string[] = [
  'Hub 7 MRT & Kafe Nusantara',
  'Galeri Sutra Chengdu Premiere',
  'Butik Batik & Adibusana Asia',
  'Salon Perhiasan & Jam Mewah',
  'Atrium Parfum & Kosmetik',
  'VIP Fashion Runway Gallery',
  'Lampion Hotpot Chongqing',
  'Rumah Teh Oolong Bambu',
  'Kedai Mie Sichuan & Ramen',
  'Pasar Jajanan Nusantara',
  'Gelato & Patisserie Chengdu',
  'Grand Food Hall Lampion Emas',
  'Flagship Teknologi UHD 8K',
  'Arena Esports & Sim Racing',
  'Studio Audio Hi-Fi & Kamera',
  'Arcade Neon Cyber Drift',
  'Lobi Bioskop IMAX 3D',
  'Smart Mobility & Drone Lab',
  'Taman Bambu Panda Sanctuary',
  'Galeri Terumbu Karang Biru',
  'Lorong Hiu & Pari Oseanarium',
  'Katedral Buku Zhongshuge',
  'Kebun Teh & Bunga Tropis',
  'Observatorium Cahaya Atrium',
  'Arena Seluncur Es Kristal',
  'Spa Wellness & Terapi Giok',
  'Lounge Anggota Platinum',
  'Galeri Seni Cahaya Digital',
  'Balkon Panorama Skylight',
  'Halaman Air Terjun Giok B30',
];

export const UNDERGROUND_MALL_FLOORS: MallFloorInfo[] = Array.from(
  { length: UNDERGROUND_MALL_FLOOR_COUNT },
  (_, idx) => {
    const floorNumber = idx + 1;
    return {
      floorNumber,
      code: `B${floorNumber}`,
      floorY: getMallFloorY(floorNumber),
      ceilingY: getMallFloorCeilingY(floorNumber),
      zone: getMallZoneForFloor(floorNumber),
      highlightStore: HIGHLIGHT_STORES_BY_FLOOR[idx] ?? `Galeri Lantai B${floorNumber}`,
    };
  },
);

/**
 * Returns 1..30 for a given world Y inside the underground mall.
 */
export function getMallFloorIndexAtY(y: number): number {
  if (y > UNDERGROUND_MALL_FLOOR_Y + 1.5) return 1;
  const raw = Math.round((UNDERGROUND_MALL_FLOOR_Y - y) / UNDERGROUND_MALL_FLOOR_HEIGHT) + 1;
  return Math.max(1, Math.min(UNDERGROUND_MALL_FLOOR_COUNT, raw));
}

/**
 * 29 Criss-Cross Sloped Escalator Ramps linking B1 <-> B2 <-> ... <-> B30 cleanly on foot
 * along the South Atrium Promenade edge (x in [-3.6, +1.6], z in [0.85, 2.35]).
 */
export const UNDERGROUND_MALL_INTERFLOOR_ESCALATORS: MallInterFloorEscalator[] = Array.from(
  { length: UNDERGROUND_MALL_FLOOR_COUNT - 1 },
  (_, idx) => {
    const upperFloor = idx + 1;
    const lowerFloor = upperFloor + 1;
    const isOdd = upperFloor % 2 === 1;
    return {
      upperFloor,
      lowerFloor,
      lane: isOdd ? 'north_lane' : 'south_lane',
      minZ: isOdd ? 0.85 : 1.68,
      maxZ: isOdd ? 1.58 : 2.42,
      topX: isOdd ? 1.6 : -3.6,
      bottomX: isOdd ? -3.6 : 1.6,
      topY: getMallFloorY(upperFloor),
      bottomY: getMallFloorY(lowerFloor),
    };
  },
);

/**
 * Physical walk-through archways linking Grand Mall B1 directly to BOTH central MRT stations.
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
 * Escalator / glass lift alcove on B1 connecting Grand Mall Bawah Tanah up into Freedom Grand Mall.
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
 * B1's 6 Complete Storefronts (kept intact for seamless B1 MRT concourse integration).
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
 * Generates themed storefronts for deep Chengdu gallery floors B2..B30 along the expanded outer walls.
 */
export function getDeepFloorStores(floorNumber: number): MallStoreSpec[] {
  const zone = getMallZoneForFloor(floorNumber);
  const f = floorNumber;

  const westCat: MallStoreCategory =
    zone.id === 'silk_fashion'
      ? 'boutique'
      : zone.id === 'sichuan_culinary'
        ? 'hotpot'
        : zone.id === 'cyber_cinema'
          ? 'tech'
          : zone.id === 'bamboo_oceanarium'
            ? 'aquarium'
            : 'icerink';

  const northCat: MallStoreCategory =
    zone.id === 'silk_fashion'
      ? 'cafe'
      : zone.id === 'sichuan_culinary'
        ? 'teahouse'
        : zone.id === 'cyber_cinema'
          ? 'cinema'
          : zone.id === 'bamboo_oceanarium'
            ? 'bookstore'
            : 'teahouse';

  const eastCat: MallStoreCategory =
    zone.id === 'silk_fashion'
      ? 'boutique'
      : zone.id === 'sichuan_culinary'
        ? 'foodcourt'
        : zone.id === 'cyber_cinema'
          ? 'arcade'
          : zone.id === 'bamboo_oceanarium'
            ? 'cafe'
            : 'boutique';

  const southCat: MallStoreCategory =
    zone.id === 'silk_fashion'
      ? 'minimarket'
      : zone.id === 'sichuan_culinary'
        ? 'foodcourt'
        : zone.id === 'cyber_cinema'
          ? 'tech'
          : zone.id === 'bamboo_oceanarium'
            ? 'aquarium'
            : 'cafe';

  return [
    {
      id: `b${f}_west_flagship`,
      name: `${zone.shortLabel.toUpperCase()} B${f}`,
      subtitle: HIGHLIGHT_STORES_BY_FLOOR[f - 1] ?? zone.name,
      category: westCat,
      minX: -13.4,
      maxX: -8.6,
      minZ: -5.2,
      maxZ: 2.2,
      facing: 'east',
      accentColor: zone.accentColor,
      accentHex: zone.accentHex,
    },
    {
      id: `b${f}_north_gallery`,
      name: `PAVILIUN UTARA B${f}`,
      subtitle: zone.name,
      category: northCat,
      minX: -4.2,
      maxX: 4.8,
      minZ: -12.4,
      maxZ: -8.4,
      facing: 'south',
      accentColor: zone.lanternColor,
      accentHex: `#${zone.lanternColor.toString(16).padStart(6, '0')}`,
    },
    {
      id: `b${f}_east_salon`,
      name: `GALERI TIMUR B${f}`,
      subtitle: `Akses Lift Ekspres & Lounge B${f}`,
      category: eastCat,
      minX: 11.2,
      maxX: 15.4,
      minZ: -6.2,
      maxZ: 2.4,
      facing: 'west',
      accentColor: zone.accentColor,
      accentHex: zone.accentHex,
    },
    {
      id: `b${f}_south_bazaar`,
      name: `BAZAR SELATAN B${f}`,
      subtitle: `Kuliner & Oleh-Oleh B${f}`,
      category: southCat,
      minX: -5.6,
      maxX: 5.2,
      minZ: 5.6,
      maxZ: 9.4,
      facing: 'north',
      accentColor: zone.lanternColor,
      accentHex: `#${zone.lanternColor.toString(16).padStart(6, '0')}`,
    },
  ];
}

/**
 * Interior props & store counters on B1 that collide cleanly without narrowing main walkways.
 */
export const UNDERGROUND_MALL_COLLIDERS: MallColliderBox[] = [
  // Central Octagonal Fountain & Directory Pylon Island (centered around x=1.6, z=-2.2)
  { id: 'col_fountain_center', minX: 0.25, maxX: 2.95, minZ: -3.55, maxZ: -0.85, blocksCamera: false },
  { id: 'col_directory_totem', minX: -2.05, maxX: -0.95, minZ: -2.75, maxZ: -1.65, blocksCamera: true },
  // Express Elevator twin shaft core (x: 5.35..6.85, z: -3.65..-0.75)
  {
    id: 'col_mall_elevator_shaft',
    minX: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMinX,
    maxX: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMaxX,
    minZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMinZ,
    maxZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMaxZ,
    blocksCamera: true,
  },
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

/**
 * Colliders active on B2..B29 (Central Atrium Void glass rail + Express Lift Shaft + Flush Shop Counters).
 */
export const UNDERGROUND_MALL_DEEP_COLLIDERS: MallColliderBox[] = [
  // Open Central Atrium Glass Railing (keeps players on the wide surrounding promenades)
  {
    id: 'col_atrium_void_railing',
    minX: UNDERGROUND_MALL_ATRIUM_VOID.minX,
    maxX: UNDERGROUND_MALL_ATRIUM_VOID.maxX,
    minZ: UNDERGROUND_MALL_ATRIUM_VOID.minZ,
    maxZ: UNDERGROUND_MALL_ATRIUM_VOID.maxZ,
    blocksCamera: false,
  },
  // Express Elevator twin shaft core
  {
    id: 'col_mall_elevator_shaft_deep',
    minX: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMinX,
    maxX: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMaxX,
    minZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMinZ,
    maxZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMaxZ,
    blocksCamera: true,
  },
  // Flush West / North / East / South gallery counters
  { id: 'col_deep_west_back', minX: -13.5, maxX: -11.3, minZ: -4.6, maxZ: 1.8, blocksCamera: false },
  { id: 'col_deep_north_back', minX: -3.6, maxX: 4.2, minZ: -12.5, maxZ: -10.2, blocksCamera: false },
  { id: 'col_deep_east_back', minX: 13.1, maxX: 15.5, minZ: -5.6, maxZ: 1.8, blocksCamera: false },
  { id: 'col_deep_south_back', minX: -5.0, maxX: 4.6, minZ: 7.4, maxZ: 9.5, blocksCamera: false },
];

/**
 * Colliders for B30 (solid bottom crystal courtyard with central Jade Waterfall Pavilion).
 */
export const UNDERGROUND_MALL_B30_COLLIDERS: MallColliderBox[] = [
  { id: 'col_b30_waterfall_basin', minX: -1.8, maxX: 2.6, minZ: -4.2, maxZ: -0.2, blocksCamera: false },
  {
    id: 'col_mall_elevator_shaft_b30',
    minX: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMinX,
    maxX: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMaxX,
    minZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMinZ,
    maxZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.shaftMaxZ,
    blocksCamera: true,
  },
  { id: 'col_b30_west_back', minX: -13.5, maxX: -11.3, minZ: -4.6, maxZ: 1.8, blocksCamera: false },
  { id: 'col_b30_north_back', minX: -3.6, maxX: 4.2, minZ: -12.5, maxZ: -10.2, blocksCamera: false },
  { id: 'col_b30_east_back', minX: 13.1, maxX: 15.5, minZ: -5.6, maxZ: 1.8, blocksCamera: false },
  { id: 'col_b30_south_back', minX: -5.0, maxX: 4.6, minZ: 7.4, maxZ: 9.5, blocksCamera: false },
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
  const lx = 12.4;
  const lz = 0.72;
  const spawnLz = 2.05;
  if (st.axis === 'x') {
    const backSide = 2.85;
    return {
      kx: st.platformX - lx,
      kz: st.platformZ + backSide - lz,
      kyaw: Math.PI,
      sx: st.platformX - lx,
      sz: st.platformZ + backSide - spawnLz,
      syaw: 0,
    };
  }
  const backSide = -2.85;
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

const NPC_PALETTE = [
  { shirt: 0xf43f5e, pants: 0x0f172a, hair: 0x1c1917 },
  { shirt: 0x38bdf8, pants: 0x1e3a8a, hair: 0x292524 },
  { shirt: 0xf59e0b, pants: 0x334155, hair: 0x0f172a },
  { shirt: 0x10b981, pants: 0x1e293b, hair: 0x3f2e21 },
  { shirt: 0xa855f7, pants: 0xf8fafc, hair: 0x1c1917 },
  { shirt: 0xfb923c, pants: 0x312e81, hair: 0x27272a },
];

function createDeepFloorNpcs(): MallNpcSpec[] {
  const list: MallNpcSpec[] = [
    {
      id: 'ug_npc_barista',
      name: 'Sari (Barista Kafe)',
      role: 'barista',
      floorNumber: 1,
      x: -6.2,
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
      floorNumber: 1,
      x: -5.6,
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
      floorNumber: 1,
      x: -3.6,
      y: UNDERGROUND_MALL_BOUNDS.floorY,
      z: -3.2,
      yaw: 0,
      shirtColor: 0x38bdf8,
      skirtOrPantsColor: 0x1e3a8a,
      hairColor: 0x3f2e21,
      isFemale: true,
      phaseOffset: 2.3,
      walkSpeed: 1.25,
      patrolLoop: [
        { x: -3.6, z: -5.4 },
        { x: 4.2, z: -5.4 },
        { x: 4.2, z: -0.2 },
        { x: -3.6, z: -0.2 },
      ],
    },
    {
      id: 'ug_npc_diner_chef',
      name: 'Budi (Chef Kuliner)',
      role: 'diner',
      floorNumber: 1,
      x: 3.3,
      y: UNDERGROUND_MALL_BOUNDS.floorY,
      z: 3.85,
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
      floorNumber: 1,
      x: 9.8,
      y: UNDERGROUND_MALL_BOUNDS.floorY,
      z: -5.4,
      yaw: 0,
      shirtColor: 0x10b981,
      skirtOrPantsColor: 0x0f172a,
      hairColor: 0x1c1917,
      isFemale: true,
      phaseOffset: 4.5,
      walkSpeed: 1.35,
      patrolLoop: [
        { x: 9.8, z: -6.2 },
        { x: 9.8, z: 2.0 },
        { x: 7.4, z: 2.0 },
        { x: 7.4, z: -6.2 },
      ],
    },
    {
      id: 'ug_npc_tech_advisor',
      name: 'Arif (Galeri Tech)',
      role: 'staff',
      floorNumber: 1,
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

  // Add moving promenade shoppers on every floor B2..B30 (2 per floor = 58 active walkers across 30 floors)
  for (let floor = 2; floor <= UNDERGROUND_MALL_FLOOR_COUNT; floor++) {
    const fy = getMallFloorY(floor);
    const pA = NPC_PALETTE[(floor * 3) % NPC_PALETTE.length];
    const pB = NPC_PALETTE[(floor * 5 + 1) % NPC_PALETTE.length];
    const loopA: MallNpcWaypoint[] = [
      { x: -6.8, z: -6.8 },
      { x: 9.2, z: -6.8 },
      { x: 9.2, z: 4.0 },
      { x: -6.8, z: 4.0 },
    ];
    const loopB: MallNpcWaypoint[] = [
      { x: 8.6, z: 3.4 },
      { x: -6.2, z: 3.4 },
      { x: -6.2, z: -6.2 },
      { x: 8.6, z: -6.2 },
    ];
    list.push({
      id: `ug_npc_b${floor}_a`,
      name: floor % 2 === 0 ? `Mei (Pengunjung B${floor})` : `Tari (Staf B${floor})`,
      role: 'shopper',
      floorNumber: floor,
      x: loopA[0].x,
      y: fy,
      z: loopA[0].z,
      yaw: Math.PI * 0.5,
      shirtColor: pA.shirt,
      skirtOrPantsColor: pA.pants,
      hairColor: pA.hair,
      isFemale: true,
      phaseOffset: (floor * 0.7) % (Math.PI * 2),
      walkSpeed: 1.15 + (floor % 4) * 0.12,
      patrolLoop: loopA,
    });
    list.push({
      id: `ug_npc_b${floor}_b`,
      name: floor % 2 === 0 ? `Chen (Komuter B${floor})` : `Raka (Pengunjung B${floor})`,
      role: floor % 3 === 0 ? 'staff' : 'shopper',
      floorNumber: floor,
      x: loopB[0].x,
      y: fy,
      z: loopB[0].z,
      yaw: -Math.PI * 0.5,
      shirtColor: pB.shirt,
      skirtOrPantsColor: pB.pants,
      hairColor: pB.hair,
      isFemale: floor % 3 === 0,
      phaseOffset: (floor * 1.3 + 1.5) % (Math.PI * 2),
      walkSpeed: 1.05 + (floor % 3) * 0.15,
      patrolLoop: loopB,
    });
  }
  return list;
}

export const UNDERGROUND_MALL_NPCS: MallNpcSpec[] = createDeepFloorNpcs();

export function createInitialMallNpcRuntimes(): MallNpcRuntime[] {
  return UNDERGROUND_MALL_NPCS.map((spec) => ({
    spec,
    x: spec.x,
    y: spec.y,
    z: spec.z,
    yaw: spec.yaw,
    waypointIndex: 1,
    walkPhase: spec.phaseOffset,
    moving: Boolean(spec.patrolLoop && spec.patrolLoop.length >= 2),
  }));
}

export function stepUndergroundMallNpcs(
  runtimes: MallNpcRuntime[],
  dt: number,
  activeFloorNumber?: number,
): void {
  const safeDt = Math.min(0.08, Math.max(0, dt));
  for (let i = 0; i < runtimes.length; i++) {
    const npc = runtimes[i];
    if (
      typeof activeFloorNumber === 'number' &&
      Math.abs(npc.spec.floorNumber - activeFloorNumber) > 2
    ) {
      continue;
    }
    const loop = npc.spec.patrolLoop;
    if (!loop || loop.length < 2) {
      npc.moving = false;
      continue;
    }
    const target = loop[npc.waypointIndex % loop.length];
    const dx = target.x - npc.x;
    const dz = target.z - npc.z;
    const dist = Math.hypot(dx, dz);
    const speed = npc.spec.walkSpeed ?? 1.25;
    if (dist < 0.22) {
      npc.waypointIndex = (npc.waypointIndex + 1) % loop.length;
    } else {
      const step = Math.min(dist, speed * safeDt);
      npc.x += (dx / dist) * step;
      npc.z += (dz / dist) * step;
      npc.yaw = Math.atan2(dx, dz);
    }
    npc.moving = true;
    npc.walkPhase += safeDt * speed * 4.4;
  }
}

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

export function isPointInUndergroundMallFloor(x: number, z: number, floorNumber: number): boolean {
  if (floorNumber <= 1) {
    return isPointInUndergroundMall(x, z);
  }
  const b = UNDERGROUND_MALL_DEEP_BOUNDS;
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
}

export function isInsideUndergroundMall3D(x: number, y: number, z: number): boolean {
  if (y < UNDERGROUND_MALL_MIN_Y - 1.5 || y > UNDERGROUND_MALL_BOUNDS.ceilingY + 1.0) {
    return false;
  }
  const floorNum = getMallFloorIndexAtY(y);
  return isPointInUndergroundMallFloor(x, z, floorNum);
}

export function getUndergroundMallGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onMallFloor: boolean; y: number; floorNumber?: number } {
  if (typeof currentY !== 'number' || currentY > -3.5 || currentY < UNDERGROUND_MALL_MIN_Y - 2.5) {
    return { onMallFloor: false, y: 0 };
  }

  // 1. Check sloped inter-floor escalators first if walking along the South Atrium Escalator Terrace
  if (x >= -3.95 && x <= 1.95 && z >= 0.78 && z <= 2.48) {
    let bestEsc: MallInterFloorEscalator | null = null;
    let bestErr = 2.25;
    let bestRampY = 0;

    for (let i = 0; i < UNDERGROUND_MALL_INTERFLOOR_ESCALATORS.length; i++) {
      const esc = UNDERGROUND_MALL_INTERFLOOR_ESCALATORS[i];
      if (z < esc.minZ - 0.08 || z > esc.maxZ + 0.08) continue;
      const span = esc.bottomX - esc.topX;
      const t = Math.max(0, Math.min(1, (x - esc.topX) / span));
      const rampY = esc.topY + (esc.bottomY - esc.topY) * t;
      const err = Math.abs(currentY - rampY);
      if (err < bestErr) {
        bestErr = err;
        bestEsc = esc;
        bestRampY = rampY;
      }
    }

    if (bestEsc) {
      return {
        onMallFloor: true,
        y: Number(bestRampY.toFixed(3)),
        floorNumber: getMallFloorIndexAtY(bestRampY),
      };
    }
  }

  // 2. Determine active floor deck from currentY (exclude B2..B29 open atrium void hole)
  const floorNumber = getMallFloorIndexAtY(currentY);
  if (isPointInUndergroundMallFloor(x, z, floorNumber)) {
    const isVoidFloor = floorNumber >= 2 && floorNumber < UNDERGROUND_MALL_FLOOR_COUNT;
    const inAtriumVoid =
      isVoidFloor &&
      x > UNDERGROUND_MALL_ATRIUM_VOID.minX + 0.05 &&
      x < UNDERGROUND_MALL_ATRIUM_VOID.maxX - 0.05 &&
      z > UNDERGROUND_MALL_ATRIUM_VOID.minZ + 0.05 &&
      z < UNDERGROUND_MALL_ATRIUM_VOID.maxZ - 0.05;
    if (!inAtriumVoid) {
      return {
        onMallFloor: true,
        y: getMallFloorY(floorNumber),
        floorNumber,
      };
    }
  }
  return { onMallFloor: false, y: 0 };
}

export function isPassingUndergroundMallArchway(
  x: number,
  z: number,
  radius = 0.35,
  y?: number,
): boolean {
  if (typeof y === 'number' && y < UNDERGROUND_MALL_FLOOR_Y - 1.5) {
    return false;
  }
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
  if (y < UNDERGROUND_MALL_MIN_Y - 1.8 || y > UNDERGROUND_MALL_BOUNDS.ceilingY + 0.5) {
    return { x, z, collided: false };
  }

  const floorNum = getMallFloorIndexAtY(y);
  const bounds = getMallFloorBounds(floorNum);

  if (
    x < bounds.minX - 0.8 ||
    x > bounds.maxX + 0.8 ||
    z < bounds.minZ - 0.8 ||
    z > bounds.maxZ + 0.8
  ) {
    return { x, z, collided: false };
  }

  let nx = x;
  let nz = z;
  let collided = false;

  const minWallX = bounds.minX + radius;
  const maxWallX = bounds.maxX - radius;
  const minWallZ = bounds.minZ + radius;
  const maxWallZ = bounds.maxZ - radius;

  const activeColliders =
    floorNum === 1
      ? UNDERGROUND_MALL_COLLIDERS
      : floorNum === UNDERGROUND_MALL_FLOOR_COUNT
        ? UNDERGROUND_MALL_B30_COLLIDERS
        : UNDERGROUND_MALL_DEEP_COLLIDERS;

  // Resolve interior island / void railing / counter colliders cleanly first
  for (let i = 0; i < activeColliders.length; i++) {
    const c = activeColliders[i];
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

  // Enforce outer perimeter walls after interior colliders
  if (nx < minWallX) {
    nx = minWallX;
    collided = true;
  } else if (nx > maxWallX) {
    nx = maxWallX;
    collided = true;
  }

  if (floorNum === 1) {
    // B1 North wall has walk-through Archway 1 -> MRT-LB
    const northArch = UNDERGROUND_MALL_ARCHWAYS[0];
    const inNorthGap =
      northArch && nx >= northArch.minX + radius * 0.5 && nx <= northArch.maxX - radius * 0.5;
    if (!inNorthGap && nz < minWallZ && z >= bounds.minZ - 0.8) {
      nz = minWallZ;
      collided = true;
    }

    // B1 South wall has walk-through Archway 2 -> MRT-BM
    const southArch = UNDERGROUND_MALL_ARCHWAYS[1];
    const inSouthGap =
      southArch && nx >= southArch.minX + radius * 0.5 && nx <= southArch.maxX - radius * 0.5;
    if (!inSouthGap && nz > maxWallZ && z <= bounds.maxZ + 0.8) {
      nz = maxWallZ;
      collided = true;
    }
  } else {
    // B2..B30 closed outer gallery walls
    if (nz < minWallZ) {
      nz = minWallZ;
      collided = true;
    } else if (nz > maxWallZ) {
      nz = maxWallZ;
      collided = true;
    }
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
  const floorNum = getMallFloorIndexAtY(oy);
  const bounds = getMallFloorBounds(floorNum);

  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;

  if (y > bounds.ceilingY - 0.38) {
    y = bounds.ceilingY - 0.38;
    clamped = true;
  }
  if (y < bounds.floorY + 0.45) {
    y = bounds.floorY + 0.45;
    clamped = true;
  }
  const margin = 0.42;
  if (x < bounds.minX + margin) {
    x = bounds.minX + margin;
    clamped = true;
  } else if (x > bounds.maxX - margin) {
    x = bounds.maxX - margin;
    clamped = true;
  }

  if (floorNum === 1) {
    const northArch = UNDERGROUND_MALL_ARCHWAYS[0];
    const southArch = UNDERGROUND_MALL_ARCHWAYS[1];
    const inNorth = northArch && x >= northArch.minX + 0.3 && x <= northArch.maxX - 0.3;
    const inSouth = southArch && x >= southArch.minX + 0.3 && x <= southArch.maxX - 0.3;
    if (!inNorth && z < bounds.minZ + margin) {
      z = bounds.minZ + margin;
      clamped = true;
    }
    if (!inSouth && z > bounds.maxZ - margin) {
      z = bounds.maxZ - margin;
      clamped = true;
    }
  } else {
    if (z < bounds.minZ + margin) {
      z = bounds.minZ + margin;
      clamped = true;
    } else if (z > bounds.maxZ - margin) {
      z = bounds.maxZ - margin;
      clamped = true;
    }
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
    }
  | {
      kind: 'mall_elevator';
      floorNumber: number;
      distance: number;
    };

export function findNearestMallTransitPortal(
  x: number,
  y: number,
  z: number,
  maxDist = 1.95,
): MallPortalMatch | null {
  if (y > -3.5 || y < UNDERGROUND_MALL_MIN_Y - 2.2) {
    return null;
  }

  const floorNum = getMallFloorIndexAtY(y);
  let best: MallPortalMatch | null = null;
  let bestDist = maxDist;

  // 1. Inside Grand Mall (any floor B1..B30) -> Express Panoramic Elevator Lobby (B1..B30)
  if (isPointInUndergroundMallFloor(x, z, floorNum)) {
    const dElev = Math.hypot(
      x - UNDERGROUND_MALL_ELEVATOR_LOBBY.x,
      z - UNDERGROUND_MALL_ELEVATOR_LOBBY.z,
    );
    if (dElev < bestDist + 0.35 && Math.abs(y - getMallFloorY(floorNum)) < 1.8) {
      bestDist = dElev;
      best = {
        kind: 'mall_elevator',
        floorNumber: floorNum,
        distance: dElev,
      };
    }
  }

  // 2. On B1 only -> Escalator Up to Freedom Grand Mall + 7 MRT Express Portals
  if (floorNum === 1 && isPointInUndergroundMall(x, z)) {
    const dEsc = Math.hypot(x - UNDERGROUND_MALL_ESCALATOR_UP.x, z - UNDERGROUND_MALL_ESCALATOR_UP.z);
    if (dEsc < bestDist) {
      bestDist = dEsc;
      best = {
        kind: 'mall_to_freedom_up',
        escalator: UNDERGROUND_MALL_ESCALATOR_UP,
        distance: dEsc,
      };
    }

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

  // 3. On ANY of the 7 MRT underground platforms (y ~ -11.05) -> Platform Mall Access Kiosk back to B1
  if (Math.abs(y - UNDERGROUND_MALL_FLOOR_Y) < 1.9) {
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
  }

  return best;
}
