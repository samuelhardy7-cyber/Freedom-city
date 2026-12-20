import type { BuildingEntranceSpec, BuildingSpec, ColliderBox, LandmarkPin } from './types.ts';
import type { RealmNpcPatrol } from './undergroundCity.ts';

export const AQUA_SURFACE_PORTAL_PLAZA = {
  minX: 20,
  maxX: 64,
  minZ: 128,
  maxZ: 172,
  cx: 42,
  cz: 150,
  groundY: 0.2,
  portalX: 42,
  portalY: 0.2,
  portalZ: 150,
  spawnX: 42,
  spawnY: 0.2,
  spawnZ: 136.5,
  spawnYaw: Math.PI,
} as const;

export const AQUA_SUB_DOCK_PORTAL = {
  x: 78,
  y: -0.38,
  z: 150,
  surfaceRadius: 10.5,
  returnSpawnX: 78,
  returnSpawnY: -1.65,
  returnSpawnZ: 150,
  returnSpawnYaw: -Math.PI * 0.5,
} as const;

export const UNDERWATER_CITY_BOUNDS = {
  minX: -36,
  maxX: 120,
  minZ: 74,
  maxZ: 226,
  cx: 42,
  cz: 150,
  floorY: -232.0,
  ceilingY: -188.0,
  canalRadius: 24.5,
  hubIslandRadius: 11.5,
  canalWaterY: -232.38,
  canalBedY: -237.6,
  portalX: 42,
  portalY: -232.0,
  portalZ: 150,
  spawnX: 42,
  spawnY: -232.0,
  spawnZ: 158.0,
  spawnYaw: 0,
  subCanalSpawnX: 55.0,
  subCanalSpawnY: -233.2,
  subCanalSpawnZ: 137.0,
  subCanalSpawnYaw: Math.PI * 0.25,
} as const;

export interface CoralReefSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  color: number;
  emissive: number;
  kind: 'brain_coral' | 'staghorn' | 'vent_spire' | 'sea_anemone';
}

export const UNDERWATER_CORAL_REEFS: CoralReefSpec[] = [
  // Interior plaza bioluminescent garden reefs (clear of avenues & causeways)
  { id: 'aqua_reef_nw', x: 8, z: 116, radius: 4.2, height: 8.5, color: 0x06b6d4, emissive: 0x0891b2, kind: 'staghorn' },
  { id: 'aqua_reef_ne', x: 76, z: 116, radius: 4.2, height: 9.0, color: 0xf472b6, emissive: 0xdb2777, kind: 'sea_anemone' },
  { id: 'aqua_reef_sw', x: 8, z: 184, radius: 4.2, height: 8.8, color: 0x38bdf8, emissive: 0x0284c7, kind: 'brain_coral' },
  { id: 'aqua_reef_se', x: 76, z: 184, radius: 4.2, height: 9.2, color: 0x2dd4bf, emissive: 0x0d9488, kind: 'staghorn' },
  // Outer abyssal dome perimeter rocks & vents (visual + outer wall landmarks)
  { id: 'aqua_outer_nw', x: -24, z: 86, radius: 4.5, height: 14.5, color: 0x0ea5e9, emissive: 0x0369a1, kind: 'vent_spire' },
  { id: 'aqua_outer_ne', x: 108, z: 86, radius: 4.5, height: 15.0, color: 0x22d3ee, emissive: 0x0e7490, kind: 'vent_spire' },
  { id: 'aqua_outer_sw', x: -24, z: 214, radius: 4.5, height: 14.2, color: 0x38bdf8, emissive: 0x0284c7, kind: 'vent_spire' },
  { id: 'aqua_outer_se', x: 108, z: 214, radius: 4.5, height: 14.8, color: 0x2dd4bf, emissive: 0x0f766e, kind: 'vent_spire' },
];

export const UNDERWATER_CITY_BUILDINGS: Array<{
  spec: BuildingSpec;
  entrance: BuildingEntranceSpec;
}> = [
  {
    spec: {
      id: 'aqua_istana_samudra',
      x: -4,
      z: 150,
      width: 15,
      depth: 19,
      height: 13.5,
      style: 'aqua_palace',
      primaryColor: 0x0c4a6e,
      accentColor: 0x22d3ee,
    },
    entrance: {
      id: 'ent_aqua_istana_samudra',
      buildingId: 'aqua_istana_samudra',
      name: 'Istana Samudra Nusantara',
      category: 'business',
      subtype: 'aqua_palace',
      doorX: 3.7,
      doorY: UNDERWATER_CITY_BOUNDS.floorY,
      doorZ: 150,
      yaw: Math.PI * 0.5,
      width: 2.4,
      height: 2.9,
      doorStyle: 'glass_double',
      accentColor: 0x22d3ee,
    },
  },
  {
    spec: {
      id: 'aqua_coral_tower',
      x: 42,
      z: 102,
      width: 18,
      depth: 14,
      height: 14.2,
      style: 'aqua_palace',
      primaryColor: 0x134e4a,
      accentColor: 0x2dd4bf,
    },
    entrance: {
      id: 'ent_aqua_coral_tower',
      buildingId: 'aqua_coral_tower',
      name: 'Menara Bio-Terumbu & Oseanografi',
      category: 'business',
      subtype: 'aqua_palace',
      doorX: 42,
      doorY: UNDERWATER_CITY_BOUNDS.floorY,
      doorZ: 109.2,
      yaw: 0,
      width: 2.4,
      height: 2.9,
      doorStyle: 'glass_double',
      accentColor: 0x2dd4bf,
    },
  },
  {
    spec: {
      id: 'aqua_sub_gallery',
      x: 88,
      z: 150,
      width: 15,
      depth: 19,
      height: 12.2,
      style: 'aqua_palace',
      primaryColor: 0x1e293b,
      accentColor: 0x38bdf8,
    },
    entrance: {
      id: 'ent_aqua_sub_gallery',
      buildingId: 'aqua_sub_gallery',
      name: 'Galeri Kapal Selam & Hidro-Teknologi',
      category: 'industrial',
      subtype: 'aqua_palace',
      doorX: 80.3,
      doorY: UNDERWATER_CITY_BOUNDS.floorY,
      doorZ: 150,
      yaw: -Math.PI * 0.5,
      width: 2.4,
      height: 2.9,
      doorStyle: 'glass_double',
      accentColor: 0x38bdf8,
    },
  },
  {
    spec: {
      id: 'aqua_pearl_bazaar',
      x: 42,
      z: 198,
      width: 18,
      depth: 14,
      height: 11.4,
      style: 'aqua_palace',
      primaryColor: 0x1e1b4b,
      accentColor: 0xf472b6,
    },
    entrance: {
      id: 'ent_aqua_pearl_bazaar',
      buildingId: 'aqua_pearl_bazaar',
      name: 'Pasar Mutiara Bawah Laut',
      category: 'commercial',
      subtype: 'aqua_palace',
      doorX: 42,
      doorY: UNDERWATER_CITY_BOUNDS.floorY,
      doorZ: 190.8,
      yaw: Math.PI,
      width: 2.4,
      height: 2.9,
      doorStyle: 'storefront',
      accentColor: 0xf472b6,
    },
  },
];

export const UNDERWATER_CITY_VEHICLE_SPAWNS = [
  { id: 'aqua_car_offroad', kind: 'offroad' as const, x: 16, y: UNDERWATER_CITY_BOUNDS.floorY, z: 92, yaw: Math.PI * 0.5, color: 0x06b6d4 },
  { id: 'aqua_car_sports', kind: 'sports' as const, x: 68, y: UNDERWATER_CITY_BOUNDS.floorY, z: 208, yaw: -Math.PI * 0.5, color: 0x38bdf8 },
  { id: 'aqua_canal_sub', kind: 'submarine' as const, x: 55, y: UNDERWATER_CITY_BOUNDS.subCanalSpawnY, z: 137, yaw: Math.PI * 0.25, color: 0xf59e0b },
  { id: 'aqua_surface_sub', kind: 'submarine' as const, x: 78, y: -1.65, z: 150, yaw: -Math.PI * 0.5, color: 0x0ea5e9 },
];

export const UNDERWATER_CITY_NPC_PATROLS: RealmNpcPatrol[] = [
  {
    id: 'aqua_diver_n',
    speed: 1.55,
    shirtColor: 0x0ea5e9,
    pantsColor: 0x0f172a,
    skinColor: 0xd99b72,
    visorColor: 0x22d3ee,
    waypoints: [
      { x: 14, y: UNDERWATER_CITY_BOUNDS.floorY, z: 120 },
      { x: 70, y: UNDERWATER_CITY_BOUNDS.floorY, z: 120 },
      { x: 70, y: UNDERWATER_CITY_BOUNDS.floorY, z: 180 },
      { x: 14, y: UNDERWATER_CITY_BOUNDS.floorY, z: 180 },
    ],
  },
  {
    id: 'aqua_diver_s',
    speed: 1.45,
    shirtColor: 0x14b8a6,
    pantsColor: 0x1e293b,
    skinColor: 0xe6b896,
    visorColor: 0xf472b6,
    waypoints: [
      { x: 70, y: UNDERWATER_CITY_BOUNDS.floorY, z: 180 },
      { x: 14, y: UNDERWATER_CITY_BOUNDS.floorY, z: 180 },
      { x: 14, y: UNDERWATER_CITY_BOUNDS.floorY, z: 120 },
      { x: 70, y: UNDERWATER_CITY_BOUNDS.floorY, z: 120 },
    ],
  },
  {
    id: 'aqua_npc_w',
    speed: 1.4,
    shirtColor: 0x38bdf8,
    pantsColor: 0x1f2937,
    skinColor: 0xc68a63,
    visorColor: 0x22d3ee,
    waypoints: [
      { x: 10, y: UNDERWATER_CITY_BOUNDS.floorY, z: 150 },
      { x: 29, y: UNDERWATER_CITY_BOUNDS.floorY, z: 150 },
      { x: 10, y: UNDERWATER_CITY_BOUNDS.floorY, z: 150 },
    ],
  },
  {
    id: 'aqua_npc_e',
    speed: 1.4,
    shirtColor: 0xf472b6,
    pantsColor: 0x0f172a,
    skinColor: 0xf0c7a4,
    visorColor: 0x38bdf8,
    waypoints: [
      { x: 74, y: UNDERWATER_CITY_BOUNDS.floorY, z: 150 },
      { x: 55, y: UNDERWATER_CITY_BOUNDS.floorY, z: 150 },
      { x: 74, y: UNDERWATER_CITY_BOUNDS.floorY, z: 150 },
    ],
  },
];

export const UNDERWATER_CITY_LANDMARKS: LandmarkPin[] = [
  {
    id: 'lm_aqua_portal_surface',
    label: 'Terminal Samudra & Gerbang Selam Bawah Laut',
    shortCode: 'AQUA',
    district: 'underwater_city',
    x: AQUA_SURFACE_PORTAL_PLAZA.cx,
    z: AQUA_SURFACE_PORTAL_PLAZA.cz,
    color: '#06b6d4',
  },
  {
    id: 'lm_aqua_dome_center',
    label: 'Kota Bawah Laut Samudra Nusantara (-232m)',
    shortCode: 'DOME',
    district: 'underwater_city',
    x: UNDERWATER_CITY_BOUNDS.cx,
    z: UNDERWATER_CITY_BOUNDS.cz,
    color: '#22d3ee',
  },
];

export function isOnAquaSurfacePortalPlaza(x: number, z: number, referenceY = 0): boolean {
  if (referenceY < -1.2 || referenceY > 40) return false;
  return (
    x >= AQUA_SURFACE_PORTAL_PLAZA.minX - 1.5 &&
    x <= AQUA_SURFACE_PORTAL_PLAZA.maxX + 1.5 &&
    z >= AQUA_SURFACE_PORTAL_PLAZA.minZ - 1.5 &&
    z <= AQUA_SURFACE_PORTAL_PLAZA.maxZ + 1.5
  );
}

export function isInsideUnderwaterCity(x: number, y: number, z: number): boolean {
  return (
    y <= UNDERWATER_CITY_BOUNDS.ceilingY + 2.5 &&
    y >= UNDERWATER_CITY_BOUNDS.canalBedY - 4.0 &&
    x >= UNDERWATER_CITY_BOUNDS.minX - 2 &&
    x <= UNDERWATER_CITY_BOUNDS.maxX + 2 &&
    z >= UNDERWATER_CITY_BOUNDS.minZ - 2 &&
    z <= UNDERWATER_CITY_BOUNDS.maxZ + 2
  );
}

export function isInUnderwaterCityCanalWater(
  x: number,
  z: number,
  currentY?: number,
): boolean {
  if (
    typeof currentY === 'number' &&
    (currentY > UNDERWATER_CITY_BOUNDS.ceilingY + 4 || currentY < UNDERWATER_CITY_BOUNDS.canalBedY - 12)
  ) {
    return false;
  }
  const dx = x - UNDERWATER_CITY_BOUNDS.cx;
  const dz = z - UNDERWATER_CITY_BOUNDS.cz;
  const r = Math.hypot(dx, dz);
  const onCauseway = Math.abs(dx) <= 4.6 || Math.abs(dz) <= 4.6;
  return (
    r > UNDERWATER_CITY_BOUNDS.hubIslandRadius &&
    r < UNDERWATER_CITY_BOUNDS.canalRadius &&
    !onCauseway
  );
}

export function getUnderwaterCityGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onAquaGround: boolean; y: number } {
  if (
    typeof currentY === 'number' &&
    currentY <= UNDERWATER_CITY_BOUNDS.ceilingY + 4 &&
    currentY >= UNDERWATER_CITY_BOUNDS.canalBedY - 12
  ) {
    if (
      x >= UNDERWATER_CITY_BOUNDS.minX - 2 &&
      x <= UNDERWATER_CITY_BOUNDS.maxX + 2 &&
      z >= UNDERWATER_CITY_BOUNDS.minZ - 2 &&
      z <= UNDERWATER_CITY_BOUNDS.maxZ + 2
    ) {
      if (isInUnderwaterCityCanalWater(x, z, currentY)) {
        return { onAquaGround: true, y: UNDERWATER_CITY_BOUNDS.canalBedY };
      }
      return { onAquaGround: true, y: UNDERWATER_CITY_BOUNDS.floorY };
    }
  }
  if (currentY === undefined || currentY >= -0.4) {
    if (
      x >= AQUA_SURFACE_PORTAL_PLAZA.minX &&
      x <= AQUA_SURFACE_PORTAL_PLAZA.maxX &&
      z >= AQUA_SURFACE_PORTAL_PLAZA.minZ &&
      z <= AQUA_SURFACE_PORTAL_PLAZA.maxZ
    ) {
      return { onAquaGround: true, y: AQUA_SURFACE_PORTAL_PLAZA.groundY };
    }
  }
  return { onAquaGround: false, y: 0 };
}

export function getUnderwaterCityColliders(): ColliderBox[] {
  const boxes: ColliderBox[] = [];
  const p = AQUA_SURFACE_PORTAL_PLAZA;
  // Surface terminal plaza seawall barriers with wide north bridge opening (x: 36..48)
  boxes.push(
    { id: 'aqua_surf_sea_n_w', minX: p.minX, maxX: 36.2, minY: 0, maxY: 3.5, minZ: p.minZ - 0.4, maxZ: p.minZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'aqua_surf_sea_n_e', minX: 47.8, maxX: p.maxX, minY: 0, maxY: 3.5, minZ: p.minZ - 0.4, maxZ: p.minZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'aqua_surf_sea_s', minX: p.minX, maxX: p.maxX, minY: 0, maxY: 3.5, minZ: p.maxZ - 0.4, maxZ: p.maxZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'aqua_surf_sea_w', minX: p.minX - 0.4, maxX: p.minX + 0.4, minY: 0, maxY: 3.5, minZ: p.minZ, maxZ: p.maxZ, kind: 'barrier', blocksCamera: false },
    { id: 'aqua_surf_sea_e', minX: p.maxX - 0.4, maxX: p.maxX + 0.4, minY: 0, maxY: 3.5, minZ: p.minZ, maxZ: p.maxZ, kind: 'barrier', blocksCamera: false },
    // Control pylon pushed south-west of the lift ring so cars roll straight onto (42, 150)
    { id: 'aqua_surf_kiosk_pillar', minX: p.portalX - 9.2, maxX: p.portalX - 6.8, minY: 0.2, maxY: 5.5, minZ: p.portalZ + 5.8, maxZ: p.portalZ + 8.0, kind: 'prop', blocksCamera: true },
  );

  for (const b of UNDERWATER_CITY_BUILDINGS) {
    const s = b.spec;
    boxes.push({
      id: `col_${s.id}`,
      minX: s.x - s.width * 0.5,
      maxX: s.x + s.width * 0.5,
      minY: UNDERWATER_CITY_BOUNDS.floorY,
      maxY: UNDERWATER_CITY_BOUNDS.floorY + s.height,
      minZ: s.z - s.depth * 0.5,
      maxZ: s.z + s.depth * 0.5,
      kind: 'building',
      blocksCamera: true,
    });
  }

  for (const r of UNDERWATER_CORAL_REEFS) {
    boxes.push({
      id: `col_${r.id}`,
      minX: r.x - r.radius * 0.72,
      maxX: r.x + r.radius * 0.72,
      minY: UNDERWATER_CITY_BOUNDS.floorY,
      maxY: UNDERWATER_CITY_BOUNDS.floorY + r.height,
      minZ: r.z - r.radius * 0.72,
      maxZ: r.z + r.radius * 0.72,
      kind: 'prop',
      blocksCamera: true,
    });
  }

  boxes.push({
    id: 'col_aqua_dome_kiosk_pillar',
    minX: UNDERWATER_CITY_BOUNDS.portalX - 9.2,
    maxX: UNDERWATER_CITY_BOUNDS.portalX - 6.8,
    minY: UNDERWATER_CITY_BOUNDS.floorY,
    maxY: UNDERWATER_CITY_BOUNDS.floorY + 5.5,
    minZ: UNDERWATER_CITY_BOUNDS.portalZ + 5.8,
    maxZ: UNDERWATER_CITY_BOUNDS.portalZ + 8.0,
    kind: 'prop',
    blocksCamera: true,
  });

  return boxes;
}

export function resolveUnderwaterCityCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (y > UNDERWATER_CITY_BOUNDS.ceilingY + 2 || y < UNDERWATER_CITY_BOUNDS.canalBedY - 12) {
    return { x, z, collided: false };
  }
  let nx = x;
  let nz = z;
  let collided = false;
  const wallPad = 1.4 + radius;
  const minX = UNDERWATER_CITY_BOUNDS.minX + wallPad;
  const maxX = UNDERWATER_CITY_BOUNDS.maxX - wallPad;
  const minZ = UNDERWATER_CITY_BOUNDS.minZ + wallPad;
  const maxZ = UNDERWATER_CITY_BOUNDS.maxZ - wallPad;
  if (nx < minX) { nx = minX; collided = true; }
  if (nx > maxX) { nx = maxX; collided = true; }
  if (nz < minZ) { nz = minZ; collided = true; }
  if (nz > maxZ) { nz = maxZ; collided = true; }
  return { x: nx, z: nz, collided };
}

export function clampUnderwaterCityCamera(
  ox: number,
  oy: number,
  oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  if (!isInsideUnderwaterCity(ox, oy, oz)) {
    return { x: tx, y: ty, z: tz, clamped: false };
  }
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;
  const pad = 1.5;
  if (x < UNDERWATER_CITY_BOUNDS.minX + pad) { x = UNDERWATER_CITY_BOUNDS.minX + pad; clamped = true; }
  if (x > UNDERWATER_CITY_BOUNDS.maxX - pad) { x = UNDERWATER_CITY_BOUNDS.maxX - pad; clamped = true; }
  if (z < UNDERWATER_CITY_BOUNDS.minZ + pad) { z = UNDERWATER_CITY_BOUNDS.minZ + pad; clamped = true; }
  if (z > UNDERWATER_CITY_BOUNDS.maxZ - pad) { z = UNDERWATER_CITY_BOUNDS.maxZ - pad; clamped = true; }
  if (y < UNDERWATER_CITY_BOUNDS.canalBedY + 0.65) { y = UNDERWATER_CITY_BOUNDS.canalBedY + 0.65; clamped = true; }
  if (y > UNDERWATER_CITY_BOUNDS.ceilingY - 2.2) { y = UNDERWATER_CITY_BOUNDS.ceilingY - 2.2; clamped = true; }
  return { x, y, z, clamped };
}

export function findNearestUnderwaterPortal(
  x: number,
  y: number,
  z: number,
  maxDist = 4.6,
  isMarineCraft = false,
): { mode: 'descend' | 'ascend'; channel: 'lift' | 'sub_lock'; label: string; distance: number } | null {
  // 1. Marine craft underwater dive lock on surface bay -> into dome Aqua-Canal (-233m)
  if (isMarineCraft && y <= 1.2 && y >= -16.0) {
    const dSub = Math.hypot(x - AQUA_SUB_DOCK_PORTAL.x, z - AQUA_SUB_DOCK_PORTAL.z);
    if (dSub <= Math.max(maxDist, AQUA_SUB_DOCK_PORTAL.surfaceRadius)) {
      return {
        mode: 'descend',
        channel: 'sub_lock',
        label: 'Selam Gerbang Samudra → Kanal Kota Bawah Laut (-232m)',
        distance: dSub,
      };
    }
  }
  // 2. Marine craft inside dome Aqua-Canal -> ascend back to surface bay
  if (isMarineCraft && y <= UNDERWATER_CITY_BOUNDS.ceilingY + 2 && y >= UNDERWATER_CITY_BOUNDS.canalBedY - 2) {
    const r = Math.hypot(x - UNDERWATER_CITY_BOUNDS.cx, z - UNDERWATER_CITY_BOUNDS.cz);
    if (r >= UNDERWATER_CITY_BOUNDS.hubIslandRadius - 2 && r <= UNDERWATER_CITY_BOUNDS.canalRadius + 3) {
      const dDock = Math.hypot(x - UNDERWATER_CITY_BOUNDS.subCanalSpawnX, z - UNDERWATER_CITY_BOUNDS.subCanalSpawnZ);
      if (dDock <= Math.max(maxDist, 10.5)) {
        return {
          mode: 'ascend',
          channel: 'sub_lock',
          label: 'Naik Gerbang Selam → Kembali ke Teluk Liberty Permukaan',
          distance: dDock,
        };
      }
    }
  }
  // 3. Surface Bathysphere Lift Pad (for pedestrians & land vehicles arriving via Jembatan Samudra)
  if (!isMarineCraft && Math.abs(y - AQUA_SURFACE_PORTAL_PLAZA.portalY) <= 2.4) {
    const d = Math.hypot(x - AQUA_SURFACE_PORTAL_PLAZA.portalX, z - AQUA_SURFACE_PORTAL_PLAZA.portalZ);
    if (d <= maxDist) {
      return {
        mode: 'descend',
        channel: 'lift',
        label: 'Turun Lift Batisfer → Kota Bawah Laut Samudra (-232m)',
        distance: d,
      };
    }
  }
  // 4. Inside Biodome Hub Lift Pad (for pedestrians & land vehicles returning to surface)
  if (!isMarineCraft && Math.abs(y - UNDERWATER_CITY_BOUNDS.portalY) <= 2.4) {
    const d = Math.hypot(x - UNDERWATER_CITY_BOUNDS.portalX, z - UNDERWATER_CITY_BOUNDS.portalZ);
    if (d <= maxDist) {
      return {
        mode: 'ascend',
        channel: 'lift',
        label: 'Naik Lift Batisfer → Kembali ke Terminal Samudra',
        distance: d,
      };
    }
  }
  return null;
}
