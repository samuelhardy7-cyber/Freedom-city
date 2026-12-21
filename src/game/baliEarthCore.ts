import type { BuildingEntranceSpec, ColliderBox, LandmarkPin } from './types.ts';
import { BALI_PARADISE_ISLAND, getBaliIslandHeightAndZoneAt } from './islandExpansion.ts';

export type EarthCoreCultureRegionId =
  | 'jawa_yogya'
  | 'bali_nusra'
  | 'sunda_betawi'
  | 'sumatra'
  | 'kalimantan'
  | 'sulawesi'
  | 'maluku'
  | 'papua';

export interface EarthCoreCulturalPavilionSpec {
  id: EarthCoreCultureRegionId;
  regionLabel: string;
  pavilionName: string;
  traditionSummary: string;
  x: number;
  z: number;
  angle: number;
  facingYaw: number;
  accentColor: number;
  roofColor: number;
}

export interface EarthCoreCulturalDancerSpec {
  id: string;
  regionId: EarthCoreCultureRegionId;
  x: number;
  z: number;
  facingYaw: number;
  tunicColor: number;
  sashColor: number;
  headpieceColor: number;
  phase: number;
}

/**
 * Goa Bawah Pulau Bali -> Dasar Bumi Kebudayaan Nusantara (-340m)
 * Positioned strictly deeper than Underwater Biodome canalBedY (-237.6m)
 * with >66m bedrock isolation, centered directly beneath Pulau Bali Baru (340, 495).
 */
export const EARTH_CORE_NUSANTARA_BOUNDS = {
  id: 'earth_core_nusantara',
  name: 'Dasar Bumi · Taman Kebudayaan Seluruh Indonesia',
  cx: BALI_PARADISE_ISLAND.cx,
  cz: BALI_PARADISE_ISLAND.cz,
  radius: 76.0,
  walkRadius: 71.0,
  minX: BALI_PARADISE_ISLAND.cx - 76,
  maxX: BALI_PARADISE_ISLAND.cx + 76,
  minZ: BALI_PARADISE_ISLAND.cz - 76,
  maxZ: BALI_PARADISE_ISLAND.cz + 76,
  floorY: -340.0,
  ceilingY: -299.5,
  moatInnerR: 15.0,
  moatOuterR: 21.5,
  moatFloorY: -340.35,
  surfaceCaveX: BALI_PARADISE_ISLAND.cavePos.x,
  surfaceCaveY: 5.15,
  surfaceCaveZ: BALI_PARADISE_ISLAND.cavePos.z,
  surfaceSpawnX: 342.4,
  surfaceSpawnY: 5.15,
  surfaceSpawnZ: 496.5,
  surfaceSpawnYaw: Math.PI * 0.5,
  corePortalX: BALI_PARADISE_ISLAND.cx,
  corePortalY: -340.0,
  corePortalZ: BALI_PARADISE_ISLAND.cz - 59.5,
  spawnX: BALI_PARADISE_ISLAND.cx,
  spawnY: -340.0,
  spawnZ: BALI_PARADISE_ISLAND.cz - 49.0,
  spawnYaw: Math.PI,
} as const;

export const EARTH_CORE_HARMONY_TOWER = {
  buildingId: 'earth_core_menara_bhinneka',
  entranceId: 'ent_earth_core_menara_bhinneka',
  name: 'Menara Kerukunan 6 Agama & Budaya Nusantara (10 Lantai)',
  cx: BALI_PARADISE_ISLAND.cx,
  cz: BALI_PARADISE_ISLAND.cz + 53.0,
  baseY: -340.0,
  width: 13.6,
  depth: 11.4,
  height: 29.8,
  doorX: BALI_PARADISE_ISLAND.cx,
  doorY: -340.0,
  doorZ: BALI_PARADISE_ISLAND.cz + 53.0 - 5.7,
  doorYaw: Math.PI,
} as const;

export const EARTH_CORE_HARMONY_ENTRANCE: BuildingEntranceSpec = {
  id: EARTH_CORE_HARMONY_TOWER.entranceId,
  buildingId: EARTH_CORE_HARMONY_TOWER.buildingId,
  name: EARTH_CORE_HARMONY_TOWER.name,
  category: 'business',
  subtype: 'nusantara_harmony',
  doorX: EARTH_CORE_HARMONY_TOWER.doorX,
  doorY: EARTH_CORE_HARMONY_TOWER.doorY,
  doorZ: EARTH_CORE_HARMONY_TOWER.doorZ,
  yaw: EARTH_CORE_HARMONY_TOWER.doorYaw,
  width: 3.0,
  height: 3.1,
  doorStyle: 'wood',
  accentColor: 0xf59e0b,
};

const REGION_DEFS: Array<{
  id: EarthCoreCultureRegionId;
  regionLabel: string;
  pavilionName: string;
  traditionSummary: string;
  accentColor: number;
  roofColor: number;
}> = [
  {
    id: 'jawa_yogya',
    regionLabel: 'Jawa Tengah & Yogyakarta',
    pavilionName: 'Pendopo Joglo & Stupa Borobudur',
    traditionSummary: 'Wayang Kulit, Gamelan, Batik Keraton & Candi Agung',
    accentColor: 0xf59e0b,
    roofColor: 0x7c2d12,
  },
  {
    id: 'bali_nusra',
    regionLabel: 'Bali, NTB & NTT',
    pavilionName: 'Pura Padmasana & Sasando',
    traditionSummary: 'Tari Pendet, Tenun Ikat Sumba & Musik Sasando Rote',
    accentColor: 0xef4444,
    roofColor: 0x1e2024,
  },
  {
    id: 'sunda_betawi',
    regionLabel: 'Jawa Barat & DKI Jakarta',
    pavilionName: 'Rumah Kebaya, Ondel-Ondel & Angklung',
    traditionSummary: 'Angklung Bambu Sunda, Tari Jaipong & Kesenian Betawi',
    accentColor: 0xeab308,
    roofColor: 0x92400e,
  },
  {
    id: 'sumatra',
    regionLabel: 'Sumatra (Aceh, Minang & Melayu)',
    pavilionName: 'Rumah Gadang Bagonjong & Saman',
    traditionSummary: 'Atap Gonjong Minangkabau, Tari Saman Aceh & Tanjak Melayu',
    accentColor: 0xdc2626,
    roofColor: 0x27272a,
  },
  {
    id: 'kalimantan',
    regionLabel: 'Kalimantan (Dayak & Banjar)',
    pavilionName: 'Rumah Betang Lamin & Enggang',
    traditionSummary: 'Ukiran Perisai Talawang, Mandau & Burung Enggang',
    accentColor: 0x10b981,
    roofColor: 0x5c361a,
  },
  {
    id: 'sulawesi',
    regionLabel: 'Sulawesi (Toraja, Bugis & Minahasa)',
    pavilionName: 'Tongkonan Toraja & Kapal Phinisi',
    traditionSummary: 'Rumah Adat Tongkonan & Layar Phinisi Pelaut Nusantara',
    accentColor: 0x38bdf8,
    roofColor: 0x3f2e21,
  },
  {
    id: 'maluku',
    regionLabel: 'Maluku & Maluku Utara',
    pavilionName: 'Baileo Adat & Perahu Kora-Kora',
    traditionSummary: 'Tari Cakalele, Tifa Totobuang & Pulau Rempah Pala',
    accentColor: 0x14b8a6,
    roofColor: 0x6b4423,
  },
  {
    id: 'papua',
    regionLabel: 'Papua (Asmat & Pegunungan Tengah)',
    pavilionName: 'Rumah Honai, Totem Asmat & Cenderawasih',
    traditionSummary: 'Arsitektur Honai, Ukiran Asmat, Tifa & Tari Yospan',
    accentColor: 0xf97316,
    roofColor: 0x9a7b4f,
  },
];

export const EARTH_CORE_PAVILIONS: EarthCoreCulturalPavilionSpec[] = REGION_DEFS.map((def, idx) => {
  const angle = (idx + 0.5) * (Math.PI * 0.25);
  const r = 42.0;
  const x = EARTH_CORE_NUSANTARA_BOUNDS.cx + Math.cos(angle) * r;
  const z = EARTH_CORE_NUSANTARA_BOUNDS.cz + Math.sin(angle) * r;
  // Face inward toward central Bhinneka Mandala (cx, cz)
  const facingYaw = Math.atan2(
    -(EARTH_CORE_NUSANTARA_BOUNDS.cx - x),
    -(EARTH_CORE_NUSANTARA_BOUNDS.cz - z),
  );
  return {
    ...def,
    x,
    z,
    angle,
    facingYaw,
  };
});

export const EARTH_CORE_CULTURAL_DANCERS: EarthCoreCulturalDancerSpec[] = EARTH_CORE_PAVILIONS.map(
  (pav, idx) => {
    const r = 32.5;
    return {
      id: `core_dancer_${pav.id}`,
      regionId: pav.id,
      x: EARTH_CORE_NUSANTARA_BOUNDS.cx + Math.cos(pav.angle) * r,
      z: EARTH_CORE_NUSANTARA_BOUNDS.cz + Math.sin(pav.angle) * r,
      facingYaw: pav.facingYaw,
      tunicColor: pav.accentColor,
      sashColor: idx % 2 === 0 ? 0xfbbf24 : 0xf8fafc,
      headpieceColor: 0xfde047,
      phase: idx * 0.78,
    };
  },
);

export const EARTH_CORE_LANDMARKS: LandmarkPin[] = [
  {
    id: 'lm_bali_goa_dasar_bumi',
    label: 'Goa Dasar Bumi · Kebudayaan Indonesia',
    shortCode: 'GB',
    district: 'earth_core_nusantara',
    x: BALI_PARADISE_ISLAND.cavePos.x,
    z: BALI_PARADISE_ISLAND.cavePos.z,
    color: '#f59e0b',
  },
];

export function isInsideEarthCore(x: number, y: number, z: number): boolean {
  if (y > -290) return false;
  const dist = Math.hypot(x - EARTH_CORE_NUSANTARA_BOUNDS.cx, z - EARTH_CORE_NUSANTARA_BOUNDS.cz);
  return dist <= EARTH_CORE_NUSANTARA_BOUNDS.radius + 3.0;
}

function isOnEarthCoreBridgeAngle(dx: number, dz: number): boolean {
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-4) return true;
  const ang = Math.atan2(dz, dx);
  // 4 cardinal stone avenues (0, ±PI/2, PI) + 8 radial pavilion walkways ((k+0.5)*PI/4)
  for (let c = 0; c < 4; c++) {
    const target = c * Math.PI * 0.5 - Math.PI * 0.5;
    let diff = ang - target;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) * dist <= 3.4) return true;
  }
  for (let k = 0; k < 8; k++) {
    const target = (k + 0.5) * Math.PI * 0.25;
    let diff = ang - target;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) * dist <= 2.9) return true;
  }
  return false;
}

export function getEarthCoreGroundAt(
  x: number,
  z: number,
  referenceY?: number,
): { onCoreGround: boolean; y: number } {
  if (referenceY === undefined || referenceY > -290) {
    return { onCoreGround: false, y: 0 };
  }
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const dx = x - b.cx;
  const dz = z - b.cz;
  const dist = Math.hypot(dx, dz);
  if (dist > b.radius + 3.0) {
    return { onCoreGround: false, y: 0 };
  }

  // Central Bhinneka Garuda plinth gentle step
  if (dist <= 3.1) {
    return { onCoreGround: true, y: b.floorY + 0.36 };
  }

  // Shallow decorative geothermal gold-emerald crystal ring channel (bridges stay flush at floorY)
  if (dist > b.moatInnerR && dist < b.moatOuterR && !isOnEarthCoreBridgeAngle(dx, dz)) {
    return { onCoreGround: true, y: b.moatFloorY };
  }

  return { onCoreGround: true, y: b.floorY };
}

export function resolveEarthCoreCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (y > -290) {
    return { x, z, collided: false };
  }
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const dx = x - b.cx;
  const dz = z - b.cz;
  const dist = Math.hypot(dx, dz);
  if (dist > b.radius + 35) {
    return { x, z, collided: false };
  }
  const maxR = b.walkRadius - radius;
  if (dist > maxR && dist > 1e-5) {
    const ratio = maxR / dist;
    return {
      x: b.cx + dx * ratio,
      z: b.cz + dz * ratio,
      collided: true,
    };
  }
  return { x, z, collided: false };
}

export function clampEarthCoreCamera(
  _ox: number,
  _oy: number,
  _oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;

  if (y < b.floorY + 0.55) {
    y = b.floorY + 0.55;
    clamped = true;
  }
  if (y > b.ceilingY - 0.85) {
    y = b.ceilingY - 0.85;
    clamped = true;
  }
  const dx = x - b.cx;
  const dz = z - b.cz;
  const dist = Math.hypot(dx, dz);
  const maxR = b.walkRadius + 1.5;
  if (dist > maxR && dist > 1e-5) {
    const ratio = maxR / dist;
    x = b.cx + dx * ratio;
    z = b.cz + dz * ratio;
    clamped = true;
  }

  return { x, y, z, clamped };
}

export function getEarthCoreDistrictLabelAt(x: number, z: number): string {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const t = EARTH_CORE_HARMONY_TOWER;
  if (Math.hypot(x - t.cx, z - t.cz) <= 13.5) {
    return 'Dasar Bumi · Menara 6 Agama & Budaya (10 Lantai)';
  }
  const distCenter = Math.hypot(x - b.cx, z - b.cz);
  if (distCenter <= 16.5) {
    return 'Dasar Bumi · Monumen Bhinneka Tunggal Ika';
  }
  if (Math.hypot(x - b.corePortalX, z - b.corePortalZ) <= 11.0) {
    return 'Dasar Bumi · Gerbang Goa Pulau Bali';
  }
  let closest: EarthCoreCulturalPavilionSpec | null = null;
  let bestD = 18.0;
  for (const pav of EARTH_CORE_PAVILIONS) {
    const d = Math.hypot(x - pav.x, z - pav.z);
    if (d < bestD) {
      bestD = d;
      closest = pav;
    }
  }
  if (closest) {
    return `Dasar Bumi · ${closest.regionLabel}`;
  }
  return 'Dasar Bumi · Taman Kebudayaan Nusantara';
}

export interface BaliCavePortalHit {
  mode: 'descend' | 'ascend';
  label: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  distance: number;
}

export function findNearestBaliCavePortal(
  x: number,
  y: number,
  z: number,
  maxDist = 5.4,
): BaliCavePortalHit | null {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;

  // Inside Dasar Bumi cavern -> ascend back up through Goa Pulau Bali
  if (y <= -290) {
    const dCore = Math.hypot(x - b.corePortalX, z - b.corePortalZ);
    if (dCore <= maxDist && Math.abs(y - b.corePortalY) <= 4.5) {
      const surfY = getBaliIslandHeightAndZoneAt(b.surfaceSpawnX, b.surfaceSpawnZ, undefined, false).y;
      return {
        mode: 'ascend',
        label: 'Naik Goa Suci Bali kembali ke Pulau Bali Baru',
        targetX: b.surfaceSpawnX,
        targetY: Math.max(4.8, surfY),
        targetZ: b.surfaceSpawnZ,
        targetYaw: b.surfaceSpawnYaw,
        distance: dCore,
      };
    }
    return null;
  }

  // On Pulau Bali Baru -> descend through Goa Agung Bali to Dasar Bumi (-340m)
  if (y > -20) {
    const surfPortalY = getBaliIslandHeightAndZoneAt(b.surfaceCaveX, b.surfaceCaveZ, undefined, false).y;
    const dSurf = Math.hypot(x - b.surfaceCaveX, z - b.surfaceCaveZ);
    if (dSurf <= maxDist && Math.abs(y - surfPortalY) <= 4.2) {
      return {
        mode: 'descend',
        label: 'Masuk Goa Dasar Bumi · Kebudayaan Seluruh Indonesia (-340m)',
        targetX: b.spawnX,
        targetY: b.spawnY,
        targetZ: b.spawnZ,
        targetYaw: b.spawnYaw,
        distance: dSurf,
      };
    }
  }

  return null;
}

export function getEarthCoreColliders(): ColliderBox[] {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const out: ColliderBox[] = [];

  // Central Inti Bumi Bhinneka Mandala plinth core
  out.push({
    id: 'earth_core_center_garuda_col',
    minX: b.cx - 2.35,
    maxX: b.cx + 2.35,
    minZ: b.cz - 2.35,
    maxZ: b.cz + 2.35,
    minY: b.floorY,
    maxY: b.floorY + 12.0,
    kind: 'building',
    blocksCamera: true,
  });

  // 8 Nusantara cultural pavilions (compact interior pillar core so player can walk right up onto every veranda)
  for (const pav of EARTH_CORE_PAVILIONS) {
    out.push({
      id: `earth_core_pav_${pav.id}_col`,
      minX: pav.x - 2.4,
      maxX: pav.x + 2.4,
      minZ: pav.z - 2.4,
      maxZ: pav.z + 2.4,
      minY: b.floorY,
      maxY: b.floorY + 9.0,
      kind: 'building',
      blocksCamera: true,
    });
  }

  // 10-Floor Menara Kerukunan 6 Agama & Budaya Nusantara exterior tower collider
  const ht = EARTH_CORE_HARMONY_TOWER;
  out.push({
    id: `${ht.buildingId}_col`,
    minX: ht.cx - ht.width * 0.5,
    maxX: ht.cx + ht.width * 0.5,
    minZ: ht.cz - ht.depth * 0.5,
    maxZ: ht.cz + ht.depth * 0.5,
    minY: ht.baseY,
    maxY: ht.baseY + ht.height,
    kind: 'building',
    blocksCamera: true,
  });

  // Flanking stone piers at Dasar Bumi return cave arch (leaving center portal mouth clear)
  for (const side of [-1, 1]) {
    out.push({
      id: `earth_core_return_arch_pier_${side > 0 ? 'e' : 'w'}`,
      minX: b.corePortalX + side * 3.1 - 1.0,
      maxX: b.corePortalX + side * 3.1 + 1.0,
      minZ: b.corePortalZ - 1.3,
      maxZ: b.corePortalZ + 1.3,
      minY: b.floorY,
      maxY: b.floorY + 7.2,
      kind: 'building',
      blocksCamera: true,
    });
  }

  // Surface Goa cliff pillars flanking the cave entrance on Pulau Bali Baru (center walk-in remains open)
  const surfCaveY = getBaliIslandHeightAndZoneAt(b.surfaceCaveX, b.surfaceCaveZ, undefined, false).y;
  for (const side of [-1, 1]) {
    out.push({
      id: `bali_surface_cave_pier_${side > 0 ? 's' : 'n'}`,
      minX: b.surfaceCaveX - 1.4,
      maxX: b.surfaceCaveX + 1.4,
      minZ: b.surfaceCaveZ + side * 2.85 - 0.95,
      maxZ: b.surfaceCaveZ + side * 2.85 + 0.95,
      minY: surfCaveY - 1.0,
      maxY: surfCaveY + 6.5,
      kind: 'building',
      blocksCamera: true,
    });
  }

  return out;
}
