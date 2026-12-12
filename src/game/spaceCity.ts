import type { BuildingEntranceSpec, BuildingSpec, ColliderBox, LandmarkPin } from './types.ts';

export const KOSMODROM_PAD_BOUNDS = {
  minX: 145,
  maxX: 235,
  minZ: 477,
  maxZ: 567,
  cx: 190,
  cz: 522,
  groundY: 0.2,
  launchPadX: 190,
  launchPadY: 0.2,
  launchPadZ: 522,
  spawnX: 162,
  spawnY: 0.2,
  spawnZ: 522,
  spawnYaw: -Math.PI * 0.5,
} as const;

export const SPACE_CITY_BOUNDS = {
  minX: 118,
  maxX: 262,
  minZ: 450,
  maxZ: 594,
  cx: 190,
  cz: 522,
  floorY: 440.0,
  returnPadX: 190,
  returnPadY: 440.0,
  returnPadZ: 522,
  spawnX: 190,
  spawnY: 440.0,
  spawnZ: 540,
  spawnYaw: 0,
} as const;

export interface SpaceAstronautPatrol {
  id: string;
  speed: number;
  suitColor: number;
  trimColor: number;
  waypoints: Array<{ x: number; y: number; z: number }>;
}

export const KOSMODROM_BUILDINGS: Array<{
  spec: BuildingSpec;
  entrance: BuildingEntranceSpec;
}> = [
  {
    spec: {
      id: 'kosmodrom_control_hq',
      x: 162,
      z: 494,
      width: 16,
      depth: 12,
      height: 10.5,
      style: 'space_station',
      primaryColor: 0xe2e8f0,
      accentColor: 0xef4444,
    },
    entrance: {
      id: 'ent_kosmodrom_control_hq',
      buildingId: 'kosmodrom_control_hq',
      name: 'Pusat Kendali Misi Kosmodrom Nusantara',
      category: 'business',
      subtype: 'space_station',
      doorX: 162,
      doorY: KOSMODROM_PAD_BOUNDS.groundY,
      doorZ: 500.2,
      yaw: 0,
      width: 2.2,
      height: 2.8,
      doorStyle: 'glass_double',
      accentColor: 0xef4444,
    },
  },
];

export const SPACE_CITY_BUILDINGS: Array<{
  spec: BuildingSpec;
  entrance: BuildingEntranceSpec;
}> = [
  {
    spec: {
      id: 'space_command_center',
      x: 146,
      z: 522,
      width: 16,
      depth: 18,
      height: 12.0,
      style: 'space_station',
      primaryColor: 0xf1f5f9,
      accentColor: 0x38bdf8,
    },
    entrance: {
      id: 'ent_space_command_center',
      buildingId: 'space_command_center',
      name: 'Pusat Komando Koloni Orbit Nusantara',
      category: 'business',
      subtype: 'space_station',
      doorX: 154.2,
      doorY: SPACE_CITY_BOUNDS.floorY,
      doorZ: 522,
      yaw: Math.PI * 0.5,
      width: 2.2,
      height: 2.8,
      doorStyle: 'glass_double',
      accentColor: 0x38bdf8,
    },
  },
  {
    spec: {
      id: 'space_biosphere_dome',
      x: 190,
      z: 478,
      width: 20,
      depth: 16,
      height: 12.8,
      style: 'space_station',
      primaryColor: 0xe0f2fe,
      accentColor: 0x22d3ee,
    },
    entrance: {
      id: 'ent_space_biosphere_dome',
      buildingId: 'space_biosphere_dome',
      name: 'Kubah Biosfer & Taman Gravitasi Nol',
      category: 'commercial',
      subtype: 'space_station',
      doorX: 190,
      doorY: SPACE_CITY_BOUNDS.floorY,
      doorZ: 486.2,
      yaw: 0,
      width: 2.4,
      height: 2.8,
      doorStyle: 'glass_double',
      accentColor: 0x22d3ee,
    },
  },
  {
    spec: {
      id: 'space_observatory_lab',
      x: 234,
      z: 522,
      width: 16,
      depth: 18,
      height: 11.8,
      style: 'space_station',
      primaryColor: 0xf8fafc,
      accentColor: 0x818cf8,
    },
    entrance: {
      id: 'ent_space_observatory_lab',
      buildingId: 'space_observatory_lab',
      name: 'Observatorium Bintang & Lab Antariksa',
      category: 'business',
      subtype: 'space_station',
      doorX: 225.8,
      doorY: SPACE_CITY_BOUNDS.floorY,
      doorZ: 522,
      yaw: -Math.PI * 0.5,
      width: 2.2,
      height: 2.8,
      doorStyle: 'glass_double',
      accentColor: 0x818cf8,
    },
  },
  {
    spec: {
      id: 'space_fusion_dock',
      x: 190,
      z: 566,
      width: 20,
      depth: 16,
      height: 11.4,
      style: 'space_station',
      primaryColor: 0xe2e8f0,
      accentColor: 0xfbbf24,
    },
    entrance: {
      id: 'ent_space_fusion_dock',
      buildingId: 'space_fusion_dock',
      name: 'Hanggar Fusi & Logistik Orbit',
      category: 'industrial',
      subtype: 'space_station',
      doorX: 190,
      doorY: SPACE_CITY_BOUNDS.floorY,
      doorZ: 557.8,
      yaw: Math.PI,
      width: 2.4,
      height: 2.8,
      doorStyle: 'industrial',
      accentColor: 0xfbbf24,
    },
  },
];

export const SPACE_CITY_ROVER_SPAWNS = [
  { id: 'space_rover_1', x: 160, y: SPACE_CITY_BOUNDS.floorY, z: 472, yaw: Math.PI * 0.5, color: 0xf8fafc },
  { id: 'space_rover_2', x: 220, y: SPACE_CITY_BOUNDS.floorY, z: 572, yaw: -Math.PI * 0.5, color: 0x38bdf8 },
];

export const SPACE_CITY_ASTRONAUT_PATROLS: SpaceAstronautPatrol[] = [
  {
    id: 'space_astro_orbit_n',
    speed: 1.35,
    suitColor: 0xf8fafc,
    trimColor: 0x38bdf8,
    waypoints: [
      { x: 164, y: SPACE_CITY_BOUNDS.floorY, z: 496 },
      { x: 216, y: SPACE_CITY_BOUNDS.floorY, z: 496 },
      { x: 216, y: SPACE_CITY_BOUNDS.floorY, z: 548 },
      { x: 164, y: SPACE_CITY_BOUNDS.floorY, z: 548 },
    ],
  },
  {
    id: 'space_astro_orbit_s',
    speed: 1.3,
    suitColor: 0xe2e8f0,
    trimColor: 0xf97316,
    waypoints: [
      { x: 216, y: SPACE_CITY_BOUNDS.floorY, z: 548 },
      { x: 164, y: SPACE_CITY_BOUNDS.floorY, z: 548 },
      { x: 164, y: SPACE_CITY_BOUNDS.floorY, z: 496 },
      { x: 216, y: SPACE_CITY_BOUNDS.floorY, z: 496 },
    ],
  },
  {
    id: 'space_astro_dock_w',
    speed: 1.25,
    suitColor: 0xf1f5f9,
    trimColor: 0x22d3ee,
    waypoints: [
      { x: 158, y: SPACE_CITY_BOUNDS.floorY, z: 522 },
      { x: 176, y: SPACE_CITY_BOUNDS.floorY, z: 522 },
      { x: 158, y: SPACE_CITY_BOUNDS.floorY, z: 522 },
    ],
  },
  {
    id: 'space_astro_dock_e',
    speed: 1.25,
    suitColor: 0xf8fafc,
    trimColor: 0xfbbf24,
    waypoints: [
      { x: 222, y: SPACE_CITY_BOUNDS.floorY, z: 522 },
      { x: 204, y: SPACE_CITY_BOUNDS.floorY, z: 522 },
      { x: 222, y: SPACE_CITY_BOUNDS.floorY, z: 522 },
    ],
  },
];

export const SPACE_CITY_LANDMARKS: LandmarkPin[] = [
  {
    id: 'lm_kosmodrom_pad',
    label: 'Kosmodrom Nusantara & Landasan Roket',
    shortCode: 'RKT',
    district: 'spaceport',
    x: KOSMODROM_PAD_BOUNDS.launchPadX,
    z: KOSMODROM_PAD_BOUNDS.launchPadZ,
    color: '#ef4444',
  },
  {
    id: 'lm_space_city',
    label: 'Koloni Orbit Antariksa Nusantara (440m)',
    shortCode: 'SPC',
    district: 'space_city',
    x: SPACE_CITY_BOUNDS.cx,
    z: SPACE_CITY_BOUNDS.cz,
    color: '#38bdf8',
  },
];

export function isOnKosmodromPad(x: number, z: number, referenceY = 0): boolean {
  if (referenceY < -1.2 || referenceY > 120) return false;
  return (
    x >= KOSMODROM_PAD_BOUNDS.minX - 1.5 &&
    x <= KOSMODROM_PAD_BOUNDS.maxX + 1.5 &&
    z >= KOSMODROM_PAD_BOUNDS.minZ - 1.5 &&
    z <= KOSMODROM_PAD_BOUNDS.maxZ + 1.5
  );
}

export function isInsideSpaceCity(x: number, y: number, z: number): boolean {
  return (
    y >= SPACE_CITY_BOUNDS.floorY - 12 &&
    x >= SPACE_CITY_BOUNDS.minX - 4 &&
    x <= SPACE_CITY_BOUNDS.maxX + 4 &&
    z >= SPACE_CITY_BOUNDS.minZ - 4 &&
    z <= SPACE_CITY_BOUNDS.maxZ + 4
  );
}

export function getSpaceCityGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onSpaceGround: boolean; y: number } {
  if (typeof currentY === 'number' && currentY >= SPACE_CITY_BOUNDS.floorY - 15) {
    if (
      x >= SPACE_CITY_BOUNDS.minX - 1 &&
      x <= SPACE_CITY_BOUNDS.maxX + 1 &&
      z >= SPACE_CITY_BOUNDS.minZ - 1 &&
      z <= SPACE_CITY_BOUNDS.maxZ + 1
    ) {
      return { onSpaceGround: true, y: SPACE_CITY_BOUNDS.floorY };
    }
  }
  if (currentY === undefined || currentY >= -0.5) {
    if (
      x >= KOSMODROM_PAD_BOUNDS.minX &&
      x <= KOSMODROM_PAD_BOUNDS.maxX &&
      z >= KOSMODROM_PAD_BOUNDS.minZ &&
      z <= KOSMODROM_PAD_BOUNDS.maxZ
    ) {
      return { onSpaceGround: true, y: KOSMODROM_PAD_BOUNDS.groundY };
    }
  }
  return { onSpaceGround: false, y: 0 };
}

export function getSpaceCityColliders(): ColliderBox[] {
  const boxes: ColliderBox[] = [];
  const k = KOSMODROM_PAD_BOUNDS;
  const s = SPACE_CITY_BOUNDS;

  boxes.push(
    { id: 'kosmo_sea_n', minX: k.minX, maxX: k.maxX, minY: 0, maxY: 3.5, minZ: k.minZ - 0.4, maxZ: k.minZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'kosmo_sea_s', minX: k.minX, maxX: k.maxX, minY: 0, maxY: 3.5, minZ: k.maxZ - 0.4, maxZ: k.maxZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'kosmo_sea_e', minX: k.maxX - 0.4, maxX: k.maxX + 0.4, minY: 0, maxY: 3.5, minZ: k.minZ, maxZ: k.maxZ, kind: 'barrier', blocksCamera: false },
    { id: 'kosmo_sea_w_n', minX: k.minX - 0.4, maxX: k.minX + 0.4, minY: 0, maxY: 3.5, minZ: k.minZ, maxZ: 515.0, kind: 'barrier', blocksCamera: false },
    { id: 'kosmo_sea_w_s', minX: k.minX - 0.4, maxX: k.minX + 0.4, minY: 0, maxY: 3.5, minZ: 529.0, maxZ: k.maxZ, kind: 'barrier', blocksCamera: false },
    { id: 'kosmo_launch_tower', minX: 187.4, maxX: 192.6, minY: 0.2, maxY: 38.0, minZ: 508.5, maxZ: 513.5, kind: 'building', blocksCamera: true },
  );

  for (const item of KOSMODROM_BUILDINGS) {
    const b = item.spec;
    boxes.push({
      id: `col_${b.id}`,
      minX: b.x - b.width * 0.5,
      maxX: b.x + b.width * 0.5,
      minY: k.groundY,
      maxY: k.groundY + b.height,
      minZ: b.z - b.depth * 0.5,
      maxZ: b.z + b.depth * 0.5,
      kind: 'building',
      blocksCamera: true,
    });
  }

  for (const item of SPACE_CITY_BUILDINGS) {
    const b = item.spec;
    boxes.push({
      id: `col_${b.id}`,
      minX: b.x - b.width * 0.5,
      maxX: b.x + b.width * 0.5,
      minY: s.floorY,
      maxY: s.floorY + b.height,
      minZ: b.z - b.depth * 0.5,
      maxZ: b.z + b.depth * 0.5,
      kind: 'building',
      blocksCamera: true,
    });
  }

  boxes.push(
    {
      id: 'col_space_return_gantry',
      minX: 187.5,
      maxX: 192.5,
      minY: s.floorY,
      maxY: s.floorY + 9.0,
      minZ: 511.5,
      maxZ: 514.5,
      kind: 'prop',
      blocksCamera: true,
    },
    // Tall 18m orbital perimeter barriers prevent low-G jumps or rovers from leaving the Space Colony platform
    {
      id: 'col_space_edge_n',
      minX: s.minX,
      maxX: s.maxX,
      minY: s.floorY,
      maxY: s.floorY + 18.0,
      minZ: s.minZ,
      maxZ: s.minZ + 1.2,
      kind: 'barrier',
      blocksCamera: false,
    },
    {
      id: 'col_space_edge_s',
      minX: s.minX,
      maxX: s.maxX,
      minY: s.floorY,
      maxY: s.floorY + 18.0,
      minZ: s.maxZ - 1.2,
      maxZ: s.maxZ,
      kind: 'barrier',
      blocksCamera: false,
    },
    {
      id: 'col_space_edge_w',
      minX: s.minX,
      maxX: s.minX + 1.2,
      minY: s.floorY,
      maxY: s.floorY + 18.0,
      minZ: s.minZ,
      maxZ: s.maxZ,
      kind: 'barrier',
      blocksCamera: false,
    },
    {
      id: 'col_space_edge_e',
      minX: s.maxX - 1.2,
      maxX: s.maxX,
      minY: s.floorY,
      maxY: s.floorY + 18.0,
      minZ: s.minZ,
      maxZ: s.maxZ,
      kind: 'barrier',
      blocksCamera: false,
    },
  );

  return boxes;
}

export function resolveSpaceCityCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (y < SPACE_CITY_BOUNDS.floorY - 12) {
    return { x, z, collided: false };
  }
  let nx = x;
  let nz = z;
  let collided = false;
  const pad = 1.4 + radius;
  const minX = SPACE_CITY_BOUNDS.minX + pad;
  const maxX = SPACE_CITY_BOUNDS.maxX - pad;
  const minZ = SPACE_CITY_BOUNDS.minZ + pad;
  const maxZ = SPACE_CITY_BOUNDS.maxZ - pad;
  if (nx < minX) { nx = minX; collided = true; }
  if (nx > maxX) { nx = maxX; collided = true; }
  if (nz < minZ) { nz = minZ; collided = true; }
  if (nz > maxZ) { nz = maxZ; collided = true; }
  return { x: nx, z: nz, collided };
}

export function findNearestRocketOrShuttle(
  x: number,
  y: number,
  z: number,
  maxDist = 8.8,
): { mode: 'launch_to_space' | 'return_to_earth'; label: string; distance: number } | null {
  if (Math.abs(y - KOSMODROM_PAD_BOUNDS.launchPadY) <= 3.0) {
    const d = Math.hypot(x - KOSMODROM_PAD_BOUNDS.launchPadX, z - KOSMODROM_PAD_BOUNDS.launchPadZ);
    if (d <= maxDist) {
      return {
        mode: 'launch_to_space',
        label: 'Luncurkan Roket Nusantara-1 → Kota Antariksa (440m)',
        distance: d,
      };
    }
  }
  if (Math.abs(y - SPACE_CITY_BOUNDS.returnPadY) <= 3.0) {
    const d = Math.hypot(x - SPACE_CITY_BOUNDS.returnPadX, z - SPACE_CITY_BOUNDS.returnPadZ);
    if (d <= maxDist) {
      return {
        mode: 'return_to_earth',
        label: 'Kembali dengan Shuttle Orbit → Kosmodrom Bumi',
        distance: d,
      };
    }
  }
  return null;
}
