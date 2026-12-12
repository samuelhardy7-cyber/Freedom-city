import type { BuildingEntranceSpec, BuildingSpec, ColliderBox, LandmarkPin } from './types.ts';

export const GEO_SURFACE_PORTAL_PLAZA = {
  minX: 130,
  maxX: 174,
  minZ: -102,
  maxZ: -58,
  cx: 152,
  cz: -80,
  groundY: 0.2,
  portalX: 152,
  portalY: 0.2,
  portalZ: -80,
  spawnX: 140.5,
  spawnY: 0.2,
  spawnZ: -80,
  spawnYaw: -Math.PI * 0.5,
} as const;

export const UNDERGROUND_CITY_BOUNDS = {
  minX: 84,
  maxX: 220,
  minZ: -148,
  maxZ: -12,
  cx: 152,
  cz: -80,
  floorY: -168.0,
  ceilingY: -136.0,
  lagoonRadius: 23.0,
  hubIslandRadius: 10.5,
  portalX: 152,
  portalY: -168.0,
  portalZ: -80,
  spawnX: 152,
  spawnY: -168.0,
  spawnZ: -73.0,
  spawnYaw: 0,
} as const;

export interface CrystalClusterSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
  color: number;
  emissive: number;
}

export interface RealmNpcPatrol {
  id: string;
  speed: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  visorColor?: number;
  waypoints: Array<{ x: number; y: number; z: number }>;
}

export const UNDERGROUND_CRYSTAL_CLUSTERS: CrystalClusterSpec[] = [
  { id: 'crys_nw', x: 118, z: -114, radius: 4.0, height: 14.5, color: 0xf59e0b, emissive: 0xd97706 },
  { id: 'crys_ne', x: 186, z: -114, radius: 4.0, height: 15.2, color: 0x10b981, emissive: 0x059669 },
  { id: 'crys_sw', x: 118, z: -46, radius: 4.0, height: 13.8, color: 0x14b8a6, emissive: 0x0d9488 },
  { id: 'crys_se', x: 186, z: -46, radius: 4.0, height: 14.8, color: 0xfbbf24, emissive: 0xb45309 },
  { id: 'crys_outer_nw', x: 94, z: -138, radius: 3.4, height: 16.5, color: 0x2dd4bf, emissive: 0x0f766e },
  { id: 'crys_outer_ne', x: 210, z: -138, radius: 3.4, height: 17.0, color: 0xf59e0b, emissive: 0xb45309 },
  { id: 'crys_outer_sw', x: 94, z: -22, radius: 3.4, height: 16.2, color: 0x34d399, emissive: 0x047857 },
  { id: 'crys_outer_se', x: 210, z: -22, radius: 3.4, height: 16.8, color: 0xfbbf24, emissive: 0xd97706 },
];

export const UNDERGROUND_CITY_BUILDINGS: Array<{
  spec: BuildingSpec;
  entrance: BuildingEntranceSpec;
}> = [
  {
    spec: {
      id: 'geo_research_hq',
      x: 108,
      z: -80,
      width: 14,
      depth: 18,
      height: 11.5,
      style: 'geo_lab',
      primaryColor: 0x27272a,
      accentColor: 0x10b981,
    },
    entrance: {
      id: 'ent_geo_research_hq',
      buildingId: 'geo_research_hq',
      name: 'Pusat Riset Geo-Kristal Nusantara',
      category: 'business',
      subtype: 'geo_lab',
      doorX: 115.2,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -80,
      yaw: Math.PI * 0.5,
      width: 2.2,
      height: 2.8,
      doorStyle: 'glass_double',
      accentColor: 0x10b981,
    },
  },
  {
    spec: {
      id: 'geo_crystal_bazaar',
      x: 152,
      z: -124,
      width: 18,
      depth: 14,
      height: 9.8,
      style: 'geo_lab',
      primaryColor: 0x3f2e21,
      accentColor: 0xf59e0b,
    },
    entrance: {
      id: 'ent_geo_crystal_bazaar',
      buildingId: 'geo_crystal_bazaar',
      name: 'Pasar Kristal & Kuliner Subterrania',
      category: 'commercial',
      subtype: 'geo_lab',
      doorX: 152,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -116.8,
      yaw: 0,
      width: 2.4,
      height: 2.8,
      doorStyle: 'storefront',
      accentColor: 0xf59e0b,
    },
  },
  {
    spec: {
      id: 'geo_hydro_dome',
      x: 196,
      z: -80,
      width: 14,
      depth: 18,
      height: 10.6,
      style: 'geo_lab',
      primaryColor: 0x1e293b,
      accentColor: 0x2dd4bf,
    },
    entrance: {
      id: 'ent_geo_hydro_dome',
      buildingId: 'geo_hydro_dome',
      name: 'Kubah Hidroponik Bioluminesensi',
      category: 'business',
      subtype: 'geo_lab',
      doorX: 188.8,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -80,
      yaw: -Math.PI * 0.5,
      width: 2.2,
      height: 2.8,
      doorStyle: 'glass_double',
      accentColor: 0x2dd4bf,
    },
  },
  {
    spec: {
      id: 'geo_reactor_hall',
      x: 152,
      z: -36,
      width: 18,
      depth: 14,
      height: 11.2,
      style: 'geo_lab',
      primaryColor: 0x292524,
      accentColor: 0xfbbf24,
    },
    entrance: {
      id: 'ent_geo_reactor_hall',
      buildingId: 'geo_reactor_hall',
      name: 'Stasiun Energi Geotermal Nusantara',
      category: 'industrial',
      subtype: 'geo_lab',
      doorX: 152,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -43.2,
      yaw: Math.PI,
      width: 2.4,
      height: 2.8,
      doorStyle: 'industrial',
      accentColor: 0xfbbf24,
    },
  },
];

export const UNDERGROUND_CITY_ROVER_SPAWNS = [
  { id: 'geo_rover_1', x: 126, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -135, yaw: Math.PI * 0.5, color: 0xf59e0b },
  { id: 'geo_rover_2', x: 178, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -25, yaw: -Math.PI * 0.5, color: 0x10b981 },
];

export const UNDERGROUND_CITY_NPC_PATROLS: RealmNpcPatrol[] = [
  {
    id: 'geo_npc_walk_n',
    speed: 1.5,
    shirtColor: 0xf59e0b,
    pantsColor: 0x1e293b,
    skinColor: 0xd99b72,
    visorColor: 0x34d399,
    waypoints: [
      { x: 124, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110 },
      { x: 180, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110 },
      { x: 180, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
      { x: 124, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
    ],
  },
  {
    id: 'geo_npc_walk_s',
    speed: 1.45,
    shirtColor: 0x10b981,
    pantsColor: 0x334155,
    skinColor: 0xe6b896,
    visorColor: 0xfbbf24,
    waypoints: [
      { x: 180, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
      { x: 124, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
      { x: 124, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110 },
      { x: 180, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110 },
    ],
  },
  {
    id: 'geo_npc_cross_w',
    speed: 1.4,
    shirtColor: 0x14b8a6,
    pantsColor: 0x1f2937,
    skinColor: 0xc68a63,
    visorColor: 0x2dd4bf,
    waypoints: [
      { x: 122, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 140, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 122, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
    ],
  },
  {
    id: 'geo_npc_cross_e',
    speed: 1.4,
    shirtColor: 0xfbbf24,
    pantsColor: 0x1e293b,
    skinColor: 0xf0c7a4,
    visorColor: 0x10b981,
    waypoints: [
      { x: 182, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 164, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 182, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
    ],
  },
];

export const UNDERGROUND_CITY_LANDMARKS: LandmarkPin[] = [
  {
    id: 'lm_geo_portal_surface',
    label: 'Terminal Kota Bawah Tanah Geo-Kristal',
    shortCode: 'GEO',
    district: 'underground_city',
    x: GEO_SURFACE_PORTAL_PLAZA.cx,
    z: GEO_SURFACE_PORTAL_PLAZA.cz,
    color: '#10b981',
  },
  {
    id: 'lm_geo_cavern_center',
    label: 'Kota Bawah Tanah Geo-Kristal (-168m)',
    shortCode: 'GEO',
    district: 'underground_city',
    x: UNDERGROUND_CITY_BOUNDS.cx,
    z: UNDERGROUND_CITY_BOUNDS.cz,
    color: '#f59e0b',
  },
];

export function isOnGeoSurfacePortalPlaza(x: number, z: number, referenceY = 0): boolean {
  if (referenceY < -1.2 || referenceY > 40) return false;
  return (
    x >= GEO_SURFACE_PORTAL_PLAZA.minX - 1.5 &&
    x <= GEO_SURFACE_PORTAL_PLAZA.maxX + 1.5 &&
    z >= GEO_SURFACE_PORTAL_PLAZA.minZ - 1.5 &&
    z <= GEO_SURFACE_PORTAL_PLAZA.maxZ + 1.5
  );
}

export function isInsideUndergroundCity(x: number, y: number, z: number): boolean {
  return (
    y <= UNDERGROUND_CITY_BOUNDS.ceilingY + 2.5 &&
    y >= UNDERGROUND_CITY_BOUNDS.floorY - 6.0 &&
    x >= UNDERGROUND_CITY_BOUNDS.minX - 2 &&
    x <= UNDERGROUND_CITY_BOUNDS.maxX + 2 &&
    z >= UNDERGROUND_CITY_BOUNDS.minZ - 2 &&
    z <= UNDERGROUND_CITY_BOUNDS.maxZ + 2
  );
}

export function getUndergroundCityGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onGeoGround: boolean; y: number } {
  if (typeof currentY === 'number' && currentY <= UNDERGROUND_CITY_BOUNDS.ceilingY + 4) {
    if (
      x >= UNDERGROUND_CITY_BOUNDS.minX - 2 &&
      x <= UNDERGROUND_CITY_BOUNDS.maxX + 2 &&
      z >= UNDERGROUND_CITY_BOUNDS.minZ - 2 &&
      z <= UNDERGROUND_CITY_BOUNDS.maxZ + 2
    ) {
      const dx = x - UNDERGROUND_CITY_BOUNDS.cx;
      const dz = z - UNDERGROUND_CITY_BOUNDS.cz;
      const r = Math.hypot(dx, dz);
      const onCauseway = Math.abs(dx) <= 4.0 || Math.abs(dz) <= 4.0;
      if (
        r > UNDERGROUND_CITY_BOUNDS.hubIslandRadius &&
        r < UNDERGROUND_CITY_BOUNDS.lagoonRadius &&
        !onCauseway
      ) {
        return { onGeoGround: true, y: UNDERGROUND_CITY_BOUNDS.floorY - 0.16 };
      }
      return { onGeoGround: true, y: UNDERGROUND_CITY_BOUNDS.floorY };
    }
  }
  if (currentY === undefined || currentY >= -0.4) {
    if (
      x >= GEO_SURFACE_PORTAL_PLAZA.minX &&
      x <= GEO_SURFACE_PORTAL_PLAZA.maxX &&
      z >= GEO_SURFACE_PORTAL_PLAZA.minZ &&
      z <= GEO_SURFACE_PORTAL_PLAZA.maxZ
    ) {
      return { onGeoGround: true, y: GEO_SURFACE_PORTAL_PLAZA.groundY };
    }
  }
  return { onGeoGround: false, y: 0 };
}

export function getUndergroundCityColliders(): ColliderBox[] {
  const boxes: ColliderBox[] = [];
  const p = GEO_SURFACE_PORTAL_PLAZA;
  boxes.push(
    { id: 'geo_surf_sea_n', minX: p.minX, maxX: p.maxX, minY: 0, maxY: 3.5, minZ: p.minZ - 0.4, maxZ: p.minZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_sea_s', minX: p.minX, maxX: p.maxX, minY: 0, maxY: 3.5, minZ: p.maxZ - 0.4, maxZ: p.maxZ + 0.4, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_sea_e', minX: p.maxX - 0.4, maxX: p.maxX + 0.4, minY: 0, maxY: 3.5, minZ: p.minZ, maxZ: p.maxZ, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_sea_w_n', minX: p.minX - 0.4, maxX: p.minX + 0.4, minY: 0, maxY: 3.5, minZ: p.minZ, maxZ: -84.6, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_sea_w_s', minX: p.minX - 0.4, maxX: p.minX + 0.4, minY: 0, maxY: 3.5, minZ: -75.4, maxZ: p.maxZ, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_kiosk_pillar', minX: p.portalX - 2.2, maxX: p.portalX + 2.2, minY: 0.2, maxY: 5.5, minZ: p.portalZ - 3.6, maxZ: p.portalZ - 2.0, kind: 'prop', blocksCamera: true },
  );

  for (const b of UNDERGROUND_CITY_BUILDINGS) {
    const s = b.spec;
    boxes.push({
      id: `col_${s.id}`,
      minX: s.x - s.width * 0.5,
      maxX: s.x + s.width * 0.5,
      minY: UNDERGROUND_CITY_BOUNDS.floorY,
      maxY: UNDERGROUND_CITY_BOUNDS.floorY + s.height,
      minZ: s.z - s.depth * 0.5,
      maxZ: s.z + s.depth * 0.5,
      kind: 'building',
      blocksCamera: true,
    });
  }
  for (const c of UNDERGROUND_CRYSTAL_CLUSTERS) {
    boxes.push({
      id: `col_${c.id}`,
      minX: c.x - c.radius * 0.72,
      maxX: c.x + c.radius * 0.72,
      minY: UNDERGROUND_CITY_BOUNDS.floorY,
      maxY: UNDERGROUND_CITY_BOUNDS.floorY + c.height,
      minZ: c.z - c.radius * 0.72,
      maxZ: c.z + c.radius * 0.72,
      kind: 'prop',
      blocksCamera: true,
    });
  }
  boxes.push({
    id: 'col_geo_cavern_kiosk_pillar',
    minX: UNDERGROUND_CITY_BOUNDS.portalX - 2.2,
    maxX: UNDERGROUND_CITY_BOUNDS.portalX + 2.2,
    minY: UNDERGROUND_CITY_BOUNDS.floorY,
    maxY: UNDERGROUND_CITY_BOUNDS.floorY + 5.5,
    minZ: UNDERGROUND_CITY_BOUNDS.portalZ - 3.6,
    maxZ: UNDERGROUND_CITY_BOUNDS.portalZ - 2.0,
    kind: 'prop',
    blocksCamera: true,
  });

  return boxes;
}

export function resolveUndergroundCityCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (y > UNDERGROUND_CITY_BOUNDS.ceilingY + 2) {
    return { x, z, collided: false };
  }
  let nx = x;
  let nz = z;
  let collided = false;
  const wallPad = 1.2 + radius;
  const minX = UNDERGROUND_CITY_BOUNDS.minX + wallPad;
  const maxX = UNDERGROUND_CITY_BOUNDS.maxX - wallPad;
  const minZ = UNDERGROUND_CITY_BOUNDS.minZ + wallPad;
  const maxZ = UNDERGROUND_CITY_BOUNDS.maxZ - wallPad;
  if (nx < minX) { nx = minX; collided = true; }
  if (nx > maxX) { nx = maxX; collided = true; }
  if (nz < minZ) { nz = minZ; collided = true; }
  if (nz > maxZ) { nz = maxZ; collided = true; }
  return { x: nx, z: nz, collided };
}

export function clampUndergroundCityCamera(
  ox: number,
  oy: number,
  oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  if (!isInsideUndergroundCity(ox, oy, oz)) {
    return { x: tx, y: ty, z: tz, clamped: false };
  }
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;
  const pad = 1.4;
  if (x < UNDERGROUND_CITY_BOUNDS.minX + pad) { x = UNDERGROUND_CITY_BOUNDS.minX + pad; clamped = true; }
  if (x > UNDERGROUND_CITY_BOUNDS.maxX - pad) { x = UNDERGROUND_CITY_BOUNDS.maxX - pad; clamped = true; }
  if (z < UNDERGROUND_CITY_BOUNDS.minZ + pad) { z = UNDERGROUND_CITY_BOUNDS.minZ + pad; clamped = true; }
  if (z > UNDERGROUND_CITY_BOUNDS.maxZ - pad) { z = UNDERGROUND_CITY_BOUNDS.maxZ - pad; clamped = true; }
  if (y < UNDERGROUND_CITY_BOUNDS.floorY + 0.55) { y = UNDERGROUND_CITY_BOUNDS.floorY + 0.55; clamped = true; }
  if (y > UNDERGROUND_CITY_BOUNDS.ceilingY - 1.8) { y = UNDERGROUND_CITY_BOUNDS.ceilingY - 1.8; clamped = true; }
  return { x, y, z, clamped };
}

export function findNearestUndergroundPortal(
  x: number,
  y: number,
  z: number,
  maxDist = 4.2,
): { mode: 'descend' | 'ascend'; label: string; distance: number } | null {
  if (Math.abs(y - GEO_SURFACE_PORTAL_PLAZA.portalY) <= 2.4) {
    const d = Math.hypot(x - GEO_SURFACE_PORTAL_PLAZA.portalX, z - GEO_SURFACE_PORTAL_PLAZA.portalZ);
    if (d <= maxDist) {
      return {
        mode: 'descend',
        label: 'Masuk Kapsul Ekspres → Kota Bawah Tanah Geo-Kristal (-168m)',
        distance: d,
      };
    }
  }
  if (Math.abs(y - UNDERGROUND_CITY_BOUNDS.portalY) <= 2.4) {
    const d = Math.hypot(x - UNDERGROUND_CITY_BOUNDS.portalX, z - UNDERGROUND_CITY_BOUNDS.portalZ);
    if (d <= maxDist) {
      return {
        mode: 'ascend',
        label: 'Naik Kapsul Ekspres → Kembali ke Pulau Terminal Permukaan',
        distance: d,
      };
    }
  }
  return null;
}
