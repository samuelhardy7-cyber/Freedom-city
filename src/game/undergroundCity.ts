import type { BuildingEntranceSpec, BuildingSpec, ColliderBox, LandmarkPin, VehicleKind } from './types.ts';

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
  minX: 56,
  maxX: 248,
  minZ: -176,
  maxZ: 16,
  cx: 152,
  cz: -80,
  floorY: -168.0,
  ceilingY: -136.0,
  outpostCeilingY: -152.0,
  tunnelCeilingY: -157.5,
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

export interface UndergroundPortalPair {
  id: string;
  cityId: string;
  cityName: string;
  shortCode: string;
  outpostName: string;
  surfaceX: number;
  surfaceY: number;
  surfaceZ: number;
  surfaceSpawnX: number;
  surfaceSpawnZ: number;
  surfaceSpawnYaw: number;
  isSurfaceIsland: boolean;
  ugX: number;
  ugY: number;
  ugZ: number;
  ugSpawnX: number;
  ugSpawnZ: number;
  ugSpawnYaw: number;
  archYaw: number;
}

/**
 * 8 surface <-> subterranean ancient stone staircase gateways connecting ALL 8 cities
 * into the -168m Traditional Chinese-Nusantara Village & Intercity Tunnel Settlements.
 * Zero elevators / lifts or modern machinery anywhere in the underground realm.
 */
export const UNDERGROUND_CITY_PORTALS: UndergroundPortalPair[] = [
  {
    id: 'portal_liberty',
    cityId: 'liberty_metro',
    cityName: 'Liberty Metro',
    shortCode: 'LBY',
    outpostName: 'Desa Kuno Higayon · Pusat Lembah',
    surfaceX: 152,
    surfaceY: 0.2,
    surfaceZ: -80,
    surfaceSpawnX: 140.5,
    surfaceSpawnZ: -80,
    surfaceSpawnYaw: -Math.PI * 0.5,
    isSurfaceIsland: true,
    ugX: 152,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: -80,
    ugSpawnX: 152,
    ugSpawnZ: -73.0,
    ugSpawnYaw: 0,
    archYaw: 0,
  },
  {
    id: 'portal_emerald',
    cityId: 'emerald_bay',
    cityName: 'Emerald Bay',
    shortCode: 'EMB',
    outpostName: 'Pos Desa Giok Timur (Emerald Bay)',
    surfaceX: 301,
    surfaceY: 0.14,
    surfaceZ: -11,
    surfaceSpawnX: 295.2,
    surfaceSpawnZ: -11,
    surfaceSpawnYaw: Math.PI * 0.5,
    isSurfaceIsland: false,
    ugX: 301,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: -11,
    ugSpawnX: 301,
    ugSpawnZ: -3.5,
    ugSpawnYaw: 0,
    archYaw: 0,
  },
  {
    id: 'portal_highland',
    cityId: 'aero_highland',
    cityName: 'Aero Highland',
    shortCode: 'HLD',
    outpostName: 'Pos Desa Lembah Bambu (Aero Highland)',
    surfaceX: -23,
    surfaceY: 0.14,
    surfaceZ: -274,
    surfaceSpawnX: -29.0,
    surfaceSpawnZ: -274,
    surfaceSpawnYaw: Math.PI * 0.5,
    isSurfaceIsland: false,
    ugX: -23,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: -274,
    ugSpawnX: -23,
    ugSpawnZ: -266.5,
    ugSpawnYaw: 0,
    archYaw: 0,
  },
  {
    id: 'portal_golden',
    cityId: 'golden_horizon',
    cityName: 'Golden Horizon',
    shortCode: 'GZH',
    outpostName: 'Pos Desa Teratai Emas (Golden Horizon)',
    surfaceX: -23,
    surfaceY: 0.14,
    surfaceZ: 292,
    surfaceSpawnX: -29.0,
    surfaceSpawnZ: 292,
    surfaceSpawnYaw: Math.PI * 0.5,
    isSurfaceIsland: false,
    ugX: -23,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: 292,
    ugSpawnX: -23,
    ugSpawnZ: 284.5,
    ugSpawnYaw: Math.PI,
    archYaw: 0,
  },
  {
    id: 'portal_jayakarta',
    cityId: 'jayakarta',
    cityName: 'Kota Jayakarta',
    shortCode: 'JKT',
    outpostName: 'Pos Desa Batu Hijau (Jayakarta)',
    surfaceX: -296,
    surfaceY: 0.14,
    surfaceZ: 11,
    surfaceSpawnX: -296,
    surfaceSpawnZ: 17.0,
    surfaceSpawnYaw: Math.PI,
    isSurfaceIsland: false,
    ugX: -296,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: 11,
    ugSpawnX: -288.5,
    ugSpawnZ: 11,
    ugSpawnYaw: -Math.PI * 0.5,
    archYaw: Math.PI * 0.5,
  },
  {
    id: 'portal_mataram',
    cityId: 'mataram_heritage',
    cityName: 'Kota Mataram',
    shortCode: 'MTR',
    outpostName: 'Pos Desa Terakota (Mataram)',
    surfaceX: 313,
    surfaceY: 0.14,
    surfaceZ: -250,
    surfaceSpawnX: 313,
    surfaceSpawnZ: -256.0,
    surfaceSpawnYaw: 0,
    isSurfaceIsland: false,
    ugX: 313,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: -250,
    ugSpawnX: 305.5,
    ugSpawnZ: -250,
    ugSpawnYaw: Math.PI * 0.5,
    archYaw: Math.PI * 0.5,
  },
  {
    id: 'portal_dewata',
    cityId: 'dewata_bali',
    cityName: 'Kota Dewata',
    shortCode: 'DWT',
    outpostName: 'Pos Desa Subak & Koi (Dewata)',
    surfaceX: 301,
    surfaceY: 0.14,
    surfaceZ: 250,
    surfaceSpawnX: 301,
    surfaceSpawnZ: 256.0,
    surfaceSpawnYaw: Math.PI,
    isSurfaceIsland: false,
    ugX: 301,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: 250,
    ugSpawnX: 293.5,
    ugSpawnZ: 250,
    ugSpawnYaw: Math.PI * 0.5,
    archYaw: 0,
  },
  {
    id: 'portal_minang',
    cityId: 'minang_raya',
    cityName: 'Kota Minang',
    shortCode: 'MNG',
    outpostName: 'Pos Desa Kincir Selatan (Minang)',
    surfaceX: 11,
    surfaceY: 0.14,
    surfaceZ: 510,
    surfaceSpawnX: 11,
    surfaceSpawnZ: 516.0,
    surfaceSpawnYaw: Math.PI,
    isSurfaceIsland: false,
    ugX: 11,
    ugY: UNDERGROUND_CITY_BOUNDS.floorY,
    ugZ: 510,
    ugSpawnX: 11,
    ugSpawnZ: 502.5,
    ugSpawnYaw: Math.PI,
    archYaw: 0,
  },
];

export interface UndergroundOutpostSpec {
  id: string;
  portalId: string;
  cityId: string;
  cityName: string;
  cx: number;
  cz: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  ceilingY: number;
}

export const UNDERGROUND_OUTPOST_PLAZAS: UndergroundOutpostSpec[] = UNDERGROUND_CITY_PORTALS
  .filter((p) => p.id !== 'portal_liberty')
  .map((p) => ({
    id: `outpost_${p.cityId}`,
    portalId: p.id,
    cityId: p.cityId,
    cityName: p.cityName,
    cx: p.ugX,
    cz: p.ugZ,
    minX: p.ugX - 14,
    maxX: p.ugX + 14,
    minZ: p.ugZ - 14,
    maxZ: p.ugZ + 14,
    ceilingY: UNDERGROUND_CITY_BOUNDS.outpostCeilingY,
  }));

export interface UndergroundTunnelSpec {
  id: string;
  label: string;
  axis: 'x' | 'z';
  start: number;
  end: number;
  crossCenter: number;
  roadWidth: number;
  ceilingY: number;
}

export const UNDERGROUND_INTERCITY_TUNNELS: UndergroundTunnelSpec[] = [
  {
    id: 'tun_ug_hub_west',
    label: 'Pemukiman Lorong Barat (Poros Pusat → Desa Higayon)',
    axis: 'x',
    start: -29,
    end: 62,
    crossCenter: -110,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_hub_east',
    label: 'Pemukiman Lorong Timur (Desa Higayon → Emerald Bay)',
    axis: 'x',
    start: 242,
    end: 307,
    crossCenter: -110,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_central_ns',
    label: 'Pemukiman Lorong Utara–Selatan (Aero Highland ↔ Golden Horizon)',
    axis: 'z',
    start: -280,
    end: 298,
    crossCenter: -23,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_west_jkt',
    label: 'Pemukiman Lorong Jayakarta (Poros Pusat ↔ Kota Jayakarta)',
    axis: 'x',
    start: -302,
    end: -17,
    crossCenter: 11,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_north_cross',
    label: 'Pemukiman Lorong Utara Mataram (Aero Highland ↔ Kota Mataram)',
    axis: 'x',
    start: -29,
    end: 319,
    crossCenter: -250,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_east_ns',
    label: 'Pemukiman Lorong Timur (Mataram ↔ Emerald Bay ↔ Dewata)',
    axis: 'z',
    start: -256,
    end: 256,
    crossCenter: 301,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_south_cross',
    label: 'Pemukiman Lorong Selatan Dewata (Golden Horizon ↔ Kota Dewata)',
    axis: 'x',
    start: -29,
    end: 307,
    crossCenter: 250,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_minang_ew',
    label: 'Pemukiman Lorong Penghubung Minang (Golden Horizon → Poros Minang)',
    axis: 'x',
    start: -29,
    end: 17,
    crossCenter: 292,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
  {
    id: 'tun_ug_minang_ns',
    label: 'Pemukiman Lorong Selatan Minang (Golden Horizon ↔ Kota Minang)',
    axis: 'z',
    start: 286,
    end: 516,
    crossCenter: 11,
    roadWidth: 12,
    ceilingY: UNDERGROUND_CITY_BOUNDS.tunnelCeilingY,
  },
];

export interface VillageGardenSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: 'waterwheel_grove' | 'peach_pavilion' | 'bamboo_rockery';
}

export const UNDERGROUND_VILLAGE_GARDENS: VillageGardenSpec[] = [
  { id: 'v_garden_nw', x: 108, z: -134, radius: 4.2, kind: 'waterwheel_grove' },
  { id: 'v_garden_ne', x: 196, z: -134, radius: 4.2, kind: 'peach_pavilion' },
  { id: 'v_garden_sw', x: 108, z: -26, radius: 4.2, kind: 'bamboo_rockery' },
  { id: 'v_garden_se', x: 196, z: -26, radius: 4.2, kind: 'waterwheel_grove' },
];

export interface RiceTerraceSpec {
  id: string;
  label: string;
  cx: number;
  cz: number;
  width: number;
  depth: number;
}

export const UNDERGROUND_RICE_TERRACES: RiceTerraceSpec[] = [
  { id: 'sawah_nw', label: 'Sawah Terasering Subak Barat Laut', cx: 80, cz: -136, width: 26, depth: 22 },
  { id: 'sawah_ne', label: 'Sawah Terasering Longji Timur Laut', cx: 224, cz: -136, width: 26, depth: 22 },
  { id: 'sawah_sw', label: 'Sawah Terasering Padi Emas Barat Daya', cx: 80, cz: -28, width: 26, depth: 22 },
  { id: 'sawah_se', label: 'Sawah Terasering Nusantara Tenggara', cx: 224, cz: -28, width: 26, depth: 22 },
];

export interface PlantationPlotSpec {
  id: string;
  label: string;
  cx: number;
  cz: number;
  width: number;
  depth: number;
  cropKind: 'tea_herb' | 'taro_banana' | 'corn_spice';
}

export const UNDERGROUND_PLANTATIONS: PlantationPlotSpec[] = [
  { id: 'kebun_wn', label: 'Kebun Teh & Jamu Kuno Barat', cx: 74, cz: -93, width: 18, depth: 14, cropKind: 'tea_herb' },
  { id: 'kebun_ws', label: 'Kebun Talas, Pisang & Rempah Barat', cx: 74, cz: -65, width: 18, depth: 14, cropKind: 'taro_banana' },
  { id: 'kebun_en', label: 'Kebun Teh & Rebung Bambu Timur', cx: 230, cz: -93, width: 18, depth: 14, cropKind: 'tea_herb' },
  { id: 'kebun_es', label: 'Kebun Jagung, Cabai & Sayur Timur', cx: 230, cz: -65, width: 18, depth: 14, cropKind: 'corn_spice' },
];

export interface MarketStallSpec {
  id: string;
  x: number;
  z: number;
  yaw: number;
  clothColor: number;
  goodsKind: 'rice_spices' | 'tea_herbs' | 'pottery_batik' | 'fruits_baskets';
}

export const UNDERGROUND_MARKET_STALLS: MarketStallSpec[] = [
  { id: 'stall_n1', x: 129, z: -124, yaw: 0, clothColor: 0xb91c1c, goodsKind: 'rice_spices' },
  { id: 'stall_n2', x: 137, z: -124, yaw: 0, clothColor: 0xd97706, goodsKind: 'pottery_batik' },
  { id: 'stall_n3', x: 167, z: -124, yaw: 0, clothColor: 0x15803d, goodsKind: 'tea_herbs' },
  { id: 'stall_n4', x: 175, z: -124, yaw: 0, clothColor: 0x991b1b, goodsKind: 'fruits_baskets' },
  { id: 'stall_n5', x: 129, z: -135, yaw: Math.PI * 0.5, clothColor: 0xb45309, goodsKind: 'tea_herbs' },
  { id: 'stall_n6', x: 137, z: -135, yaw: 0, clothColor: 0x0f766e, goodsKind: 'pottery_batik' },
  { id: 'stall_n7', x: 167, z: -135, yaw: 0, clothColor: 0x9a3412, goodsKind: 'rice_spices' },
  { id: 'stall_n8', x: 175, z: -135, yaw: -Math.PI * 0.5, clothColor: 0xd97706, goodsKind: 'fruits_baskets' },
  { id: 'stall_s1', x: 131, z: -38, yaw: Math.PI, clothColor: 0x991b1b, goodsKind: 'tea_herbs' },
  { id: 'stall_s2', x: 173, z: -38, yaw: Math.PI, clothColor: 0xb45309, goodsKind: 'pottery_batik' },
];

export interface OpenCaveDwellingSpec {
  id: string;
  x: number;
  z: number;
  yaw: number;
  styleVariant: 'yaodong_north' | 'nusantara_south';
}

export const UNDERGROUND_OPEN_CAVE_DWELLINGS: OpenCaveDwellingSpec[] = [
  { id: 'cave_n1', x: 76, z: -173.4, yaw: 0, styleVariant: 'yaodong_north' },
  { id: 'cave_n2', x: 128, z: -173.4, yaw: 0, styleVariant: 'yaodong_north' },
  { id: 'cave_n3', x: 152, z: -173.4, yaw: 0, styleVariant: 'yaodong_north' },
  { id: 'cave_n4', x: 176, z: -173.4, yaw: 0, styleVariant: 'yaodong_north' },
  { id: 'cave_n5', x: 228, z: -173.4, yaw: 0, styleVariant: 'yaodong_north' },
  { id: 'cave_s1', x: 76, z: 13.4, yaw: Math.PI, styleVariant: 'nusantara_south' },
  { id: 'cave_s2', x: 128, z: 13.4, yaw: Math.PI, styleVariant: 'nusantara_south' },
  { id: 'cave_s3', x: 152, z: 13.4, yaw: Math.PI, styleVariant: 'nusantara_south' },
  { id: 'cave_s4', x: 176, z: 13.4, yaw: Math.PI, styleVariant: 'nusantara_south' },
  { id: 'cave_s5', x: 228, z: 13.4, yaw: Math.PI, styleVariant: 'nusantara_south' },
];

export const UNDERGROUND_TOURIST_LOST_CITY_SITE = {
  id: 'wisata_kota_hilang_cina',
  name: 'Wisata Miniatur Kota Hilang Cina & Pasukan Prajurit Terakota',
  cx: 152,
  cz: -1.5,
  width: 28,
  depth: 12,
} as const;

export interface UndergroundOrnamentSpec {
  id: string;
  kind: 'moon_gate' | 'shishi_pair' | 'stone_stele';
  x: number;
  z: number;
  yaw: number;
}

export const UNDERGROUND_ORNAMENT_MONUMENTS: UndergroundOrnamentSpec[] = [
  { id: 'moongate_nw', kind: 'moon_gate', x: 108, z: -146, yaw: 0 },
  { id: 'moongate_ne', kind: 'moon_gate', x: 196, z: -146, yaw: 0 },
  { id: 'moongate_sw', kind: 'moon_gate', x: 108, z: -16, yaw: 0 },
  { id: 'moongate_se', kind: 'moon_gate', x: 196, z: -16, yaw: 0 },
  { id: 'shishi_temple', kind: 'shishi_pair', x: 152, z: -40.5, yaw: Math.PI },
  { id: 'shishi_wisata', kind: 'shishi_pair', x: 152, z: -8.6, yaw: Math.PI },
  { id: 'shishi_museum', kind: 'shishi_pair', x: 152, z: -154.5, yaw: 0 },
  { id: 'stele_w', kind: 'stone_stele', x: 118, z: -67, yaw: Math.PI * 0.5 },
  { id: 'stele_e', kind: 'stone_stele', x: 186, z: -67, yaw: -Math.PI * 0.5 },
];

export interface TunnelSettlementSpec {
  id: string;
  tunnelId: string;
  axis: 'x' | 'z';
  x: number;
  z: number;
  side: -1 | 1;
}

/**
 * Generates furnished roadside settlement alcoves (Pemukiman Lorong) along every open
 * subterranean intercity tunnel corridor while keeping the central 9.6m carriage road wide open.
 */
export function getTunnelSettlementPositions(): TunnelSettlementSpec[] {
  const result: TunnelSettlementSpec[] = [];
  const b = UNDERGROUND_CITY_BOUNDS;

  for (const t of UNDERGROUND_INTERCITY_TUNNELS) {
    const blocked: Array<[number, number]> = [];
    const halfW = t.roadWidth * 0.5 + 1.5;

    if (t.axis === 'x' && t.crossCenter >= b.minZ - halfW && t.crossCenter <= b.maxZ + halfW) {
      blocked.push([b.minX - 4, b.maxX + 4]);
    } else if (t.axis === 'z' && t.crossCenter >= b.minX - halfW && t.crossCenter <= b.maxX + halfW) {
      blocked.push([b.minZ - 4, b.maxZ + 4]);
    }
    for (const o of UNDERGROUND_OUTPOST_PLAZAS) {
      if (t.axis === 'x' && t.crossCenter >= o.minZ - halfW && t.crossCenter <= o.maxZ + halfW) {
        blocked.push([o.minX - 4, o.maxX + 4]);
      } else if (t.axis === 'z' && t.crossCenter >= o.minX - halfW && t.crossCenter <= o.maxX + halfW) {
        blocked.push([o.minZ - 4, o.maxZ + 4]);
      }
    }
    for (const other of UNDERGROUND_INTERCITY_TUNNELS) {
      if (other.axis === t.axis) continue;
      if (t.crossCenter >= other.start - 4 && t.crossCenter <= other.end + 4) {
        const oHalf = other.roadWidth * 0.5 + 6;
        blocked.push([other.crossCenter - oHalf, other.crossCenter + oHalf]);
      }
    }
    blocked.sort((a, c) => a[0] - c[0]);

    let cursor = t.start + 16;
    const endLimit = t.end - 16;
    let idx = 0;

    for (const [bs, be] of blocked) {
      while (cursor + 12 < bs && cursor <= endLimit) {
        const side: -1 | 1 = idx % 2 === 0 ? -1 : 1;
        const wallOffset = side * (t.roadWidth * 0.5 - 0.35);
        result.push({
          id: `${t.id}_settle_${idx}`,
          tunnelId: t.id,
          axis: t.axis,
          x: t.axis === 'x' ? cursor : t.crossCenter + wallOffset,
          z: t.axis === 'x' ? t.crossCenter + wallOffset : cursor,
          side,
        });
        idx++;
        cursor += 46;
      }
      cursor = Math.max(cursor, be + 16);
    }
    while (cursor <= endLimit) {
      const side: -1 | 1 = idx % 2 === 0 ? -1 : 1;
      const wallOffset = side * (t.roadWidth * 0.5 - 0.35);
      result.push({
        id: `${t.id}_settle_${idx}`,
        tunnelId: t.id,
        axis: t.axis,
        x: t.axis === 'x' ? cursor : t.crossCenter + wallOffset,
        z: t.axis === 'x' ? t.crossCenter + wallOffset : cursor,
        side,
      });
      idx++;
      cursor += 46;
    }
  }

  return result;
}

export interface RealmNpcPatrol {
  id: string;
  speed: number;
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  visorColor?: number;
  hatColor?: number;
  waypoints: Array<{ x: number; y: number; z: number }>;
}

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
      height: 10.5,
      style: 'geo_lab',
      primaryColor: 0x7c2d12,
      accentColor: 0xd97706,
    },
    entrance: {
      id: 'ent_geo_research_hq',
      buildingId: 'geo_research_hq',
      name: 'Balai Teh, Jamu & Tabib Kuno',
      category: 'commercial',
      subtype: 'geo_lab',
      doorX: 115.2,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -80,
      yaw: Math.PI * 0.5,
      width: 2.4,
      height: 2.8,
      doorStyle: 'wood',
      accentColor: 0xd97706,
    },
  },
  {
    spec: {
      id: 'geo_crystal_bazaar',
      x: 152,
      z: -134,
      width: 18,
      depth: 14,
      height: 9.8,
      style: 'geo_lab',
      primaryColor: 0x573b26,
      accentColor: 0xdc2626,
    },
    entrance: {
      id: 'ent_geo_crystal_bazaar',
      buildingId: 'geo_crystal_bazaar',
      name: 'Pasar Tradisional & Gerabah Cina–Nusantara',
      category: 'commercial',
      subtype: 'geo_lab',
      doorX: 152,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -126.8,
      yaw: 0,
      width: 2.6,
      height: 2.8,
      doorStyle: 'wood',
      accentColor: 0xdc2626,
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
      primaryColor: 0x78553a,
      accentColor: 0x16a34a,
    },
    entrance: {
      id: 'ent_geo_hydro_dome',
      buildingId: 'geo_hydro_dome',
      name: 'Lumbung Padi Tulou & Penggilingan Kuno',
      category: 'residential',
      subtype: 'geo_lab',
      doorX: 188.8,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -80,
      yaw: -Math.PI * 0.5,
      width: 2.4,
      height: 2.8,
      doorStyle: 'wood',
      accentColor: 0x16a34a,
    },
  },
  {
    spec: {
      id: 'geo_reactor_hall',
      x: 152,
      z: -30,
      width: 18,
      depth: 14,
      height: 11.2,
      style: 'geo_lab',
      primaryColor: 0x57261f,
      accentColor: 0xf59e0b,
    },
    entrance: {
      id: 'ent_geo_reactor_hall',
      buildingId: 'geo_reactor_hall',
      name: 'Kelenteng & Candi Pendopo Leluhur',
      category: 'business',
      subtype: 'geo_lab',
      doorX: 152,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -37.2,
      yaw: Math.PI,
      width: 2.6,
      height: 2.8,
      doorStyle: 'wood',
      accentColor: 0xf59e0b,
    },
  },
  {
    spec: {
      id: 'geo_rumah_gua_barat',
      x: 102,
      z: -162,
      width: 14,
      depth: 10,
      height: 7.4,
      style: 'geo_lab',
      primaryColor: 0x6b4f35,
      accentColor: 0xb45309,
    },
    entrance: {
      id: 'ent_geo_rumah_gua_barat',
      buildingId: 'geo_rumah_gua_barat',
      name: 'Rumah Gua Tetua Yaodong–Jawa',
      category: 'residential',
      subtype: 'geo_lab',
      doorX: 102,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -156.8,
      yaw: 0,
      width: 2.4,
      height: 2.7,
      doorStyle: 'wood',
      accentColor: 0xb45309,
    },
  },
  {
    spec: {
      id: 'geo_rumah_gua_timur',
      x: 202,
      z: -162,
      width: 14,
      depth: 10,
      height: 7.4,
      style: 'geo_lab',
      primaryColor: 0x6b4f35,
      accentColor: 0x991b1b,
    },
    entrance: {
      id: 'ent_geo_rumah_gua_timur',
      buildingId: 'geo_rumah_gua_timur',
      name: 'Rumah Gua Pengrajin Batik & Tenun',
      category: 'residential',
      subtype: 'geo_lab',
      doorX: 202,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -156.8,
      yaw: 0,
      width: 2.4,
      height: 2.7,
      doorStyle: 'wood',
      accentColor: 0x991b1b,
    },
  },
  {
    spec: {
      id: 'geo_warung_makan_s',
      x: 102,
      z: 2,
      width: 14,
      depth: 10,
      height: 8.2,
      style: 'geo_lab',
      primaryColor: 0x7c2d12,
      accentColor: 0xd97706,
    },
    entrance: {
      id: 'ent_geo_warung_makan_s',
      buildingId: 'geo_warung_makan_s',
      name: 'Kedai Mie, Tumpeng & Teh Hangat',
      category: 'commercial',
      subtype: 'geo_lab',
      doorX: 102,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -3.2,
      yaw: Math.PI,
      width: 2.4,
      height: 2.7,
      doorStyle: 'wood',
      accentColor: 0xd97706,
    },
  },
  {
    spec: {
      id: 'geo_balai_tani_s',
      x: 202,
      z: 2,
      width: 14,
      depth: 10,
      height: 8.4,
      style: 'geo_lab',
      primaryColor: 0x451a03,
      accentColor: 0x15803d,
    },
    entrance: {
      id: 'ent_geo_balai_tani_s',
      buildingId: 'geo_balai_tani_s',
      name: 'Balai Subak & Lumbung Rempah Desa',
      category: 'commercial',
      subtype: 'geo_lab',
      doorX: 202,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -3.2,
      yaw: Math.PI,
      width: 2.4,
      height: 2.7,
      doorStyle: 'wood',
      accentColor: 0x15803d,
    },
  },
  {
    spec: {
      id: 'geo_museum_kota_hilang',
      x: 152,
      z: -161,
      width: 16,
      depth: 9,
      height: 9.2,
      style: 'geo_lab',
      primaryColor: 0x7c2d12,
      accentColor: 0xd97706,
    },
    entrance: {
      id: 'ent_geo_museum_kota_hilang',
      buildingId: 'geo_museum_kota_hilang',
      name: 'Balai Wisata Miniatur Kota Hilang Cina & Terakota',
      category: 'commercial',
      subtype: 'geo_lab',
      doorX: 152,
      doorY: UNDERGROUND_CITY_BOUNDS.floorY,
      doorZ: -156.3,
      yaw: 0,
      width: 2.6,
      height: 2.8,
      doorStyle: 'wood',
      accentColor: 0xd97706,
    },
  },
];

export interface UndergroundVehicleSpawnSpec {
  id: string;
  kind: VehicleKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  color: number;
}

export const UNDERGROUND_CITY_ROVER_SPAWNS: UndergroundVehicleSpawnSpec[] = [
  { id: 'geo_rover_1', kind: 'carriage', x: 126, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110, yaw: Math.PI * 0.5, color: 0x991b1b },
  { id: 'geo_rover_2', kind: 'rickshaw', x: 178, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50, yaw: -Math.PI * 0.5, color: 0xb45309 },
  { id: 'geo_cart_hub_w', kind: 'oxcart', x: 92, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110, yaw: Math.PI * 0.5, color: 0x78350f },
  { id: 'geo_carriage_hub_e', kind: 'carriage', x: 212, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -110, yaw: -Math.PI * 0.5, color: 0x7c2d12 },
  { id: 'geo_veh_emerald', kind: 'carriage', x: 309, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -18, yaw: 0, color: 0x991b1b },
  { id: 'geo_veh_highland', kind: 'rickshaw', x: -15, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -281, yaw: Math.PI, color: 0x15803d },
  { id: 'geo_veh_golden', kind: 'carriage', x: -15, y: UNDERGROUND_CITY_BOUNDS.floorY, z: 282, yaw: 0, color: 0xb45309 },
  { id: 'geo_veh_jayakarta', kind: 'oxcart', x: -303, y: UNDERGROUND_CITY_BOUNDS.floorY, z: 18, yaw: Math.PI * 0.5, color: 0x78350f },
  { id: 'geo_veh_mataram', kind: 'carriage', x: 306, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -242, yaw: -Math.PI * 0.5, color: 0x991b1b },
  { id: 'geo_veh_dewata', kind: 'rickshaw', x: 309, y: UNDERGROUND_CITY_BOUNDS.floorY, z: 242, yaw: -Math.PI * 0.5, color: 0xd97706 },
  { id: 'geo_veh_minang', kind: 'oxcart', x: 19, y: UNDERGROUND_CITY_BOUNDS.floorY, z: 502, yaw: 0, color: 0x7c2d12 },
];

export const UNDERGROUND_CITY_NPC_PATROLS: RealmNpcPatrol[] = [
  {
    id: 'village_npc_n',
    speed: 1.35,
    shirtColor: 0x991b1b,
    pantsColor: 0x292524,
    skinColor: 0xe6b896,
    hatColor: 0xd6b370,
    waypoints: [
      { x: 122, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -116 },
      { x: 182, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -116 },
      { x: 182, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
      { x: 122, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
    ],
  },
  {
    id: 'village_npc_s',
    speed: 1.3,
    shirtColor: 0x3f6212,
    pantsColor: 0x1c1917,
    skinColor: 0xd99b72,
    hatColor: 0xc29b59,
    waypoints: [
      { x: 182, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
      { x: 122, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -50 },
      { x: 122, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -116 },
      { x: 182, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -116 },
    ],
  },
  {
    id: 'village_npc_w',
    speed: 1.25,
    shirtColor: 0xb45309,
    pantsColor: 0x292524,
    skinColor: 0xe2ae86,
    hatColor: 0xd6b370,
    waypoints: [
      { x: 120, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 141, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 120, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
    ],
  },
  {
    id: 'village_npc_e',
    speed: 1.25,
    shirtColor: 0x1e40af,
    pantsColor: 0x1c1917,
    skinColor: 0xf0c7a4,
    hatColor: 0xc8a464,
    waypoints: [
      { x: 184, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 163, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
      { x: 184, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -80 },
    ],
  },
  {
    id: 'village_farmer_nw',
    speed: 1.15,
    shirtColor: 0x4d7c0f,
    pantsColor: 0x292524,
    skinColor: 0xd69a6f,
    hatColor: 0xd6b370,
    waypoints: [
      { x: 64, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -151 },
      { x: 118, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -151 },
      { x: 118, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -120 },
      { x: 64, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -120 },
    ],
  },
  {
    id: 'village_farmer_se',
    speed: 1.18,
    shirtColor: 0x9a3412,
    pantsColor: 0x1c1917,
    skinColor: 0xe2ae86,
    hatColor: 0xc29b59,
    waypoints: [
      { x: 186, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -14 },
      { x: 240, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -14 },
      { x: 240, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -44 },
      { x: 186, y: UNDERGROUND_CITY_BOUNDS.floorY, z: -44 },
    ],
  },
];

export const UNDERGROUND_CITY_LANDMARKS: LandmarkPin[] = [
  {
    id: 'lm_geo_portal_surface',
    label: 'Gerbang Tangga Batu Kuno (Liberty)',
    shortCode: 'DESA',
    district: 'underground_city',
    x: GEO_SURFACE_PORTAL_PLAZA.cx,
    z: GEO_SURFACE_PORTAL_PLAZA.cz,
    color: '#d97706',
  },
  {
    id: 'lm_geo_cavern_center',
    label: 'Desa Kuno Higayon (-168m · Cina–Nusantara)',
    shortCode: '希伽詠',
    district: 'underground_city',
    x: UNDERGROUND_CITY_BOUNDS.cx,
    z: UNDERGROUND_CITY_BOUNDS.cz,
    color: '#dc2626',
  },
];

interface WalkableRect {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  ceilingY: number;
}

const UNDERGROUND_WALKABLE_RECTS: WalkableRect[] = [
  {
    id: 'hub_desa',
    minX: UNDERGROUND_CITY_BOUNDS.minX,
    maxX: UNDERGROUND_CITY_BOUNDS.maxX,
    minZ: UNDERGROUND_CITY_BOUNDS.minZ,
    maxZ: UNDERGROUND_CITY_BOUNDS.maxZ,
    ceilingY: UNDERGROUND_CITY_BOUNDS.ceilingY,
  },
  ...UNDERGROUND_OUTPOST_PLAZAS.map((o) => ({
    id: o.id,
    minX: o.minX,
    maxX: o.maxX,
    minZ: o.minZ,
    maxZ: o.maxZ,
    ceilingY: o.ceilingY,
  })),
  ...UNDERGROUND_INTERCITY_TUNNELS.map((t) => ({
    id: t.id,
    minX: t.axis === 'x' ? t.start : t.crossCenter - t.roadWidth * 0.5,
    maxX: t.axis === 'x' ? t.end : t.crossCenter + t.roadWidth * 0.5,
    minZ: t.axis === 'x' ? t.crossCenter - t.roadWidth * 0.5 : t.start,
    maxZ: t.axis === 'x' ? t.crossCenter + t.roadWidth * 0.5 : t.end,
    ceilingY: t.ceilingY,
  })),
];

export function isOnGeoSurfacePortalPlaza(x: number, z: number, referenceY = 0): boolean {
  if (referenceY < -1.2 || referenceY > 40) return false;
  if (
    x >= GEO_SURFACE_PORTAL_PLAZA.minX - 1.5 &&
    x <= GEO_SURFACE_PORTAL_PLAZA.maxX + 1.5 &&
    z >= GEO_SURFACE_PORTAL_PLAZA.minZ - 1.5 &&
    z <= GEO_SURFACE_PORTAL_PLAZA.maxZ + 1.5
  ) {
    return true;
  }
  for (let i = 1; i < UNDERGROUND_CITY_PORTALS.length; i++) {
    const p = UNDERGROUND_CITY_PORTALS[i];
    if (Math.abs(x - p.surfaceX) <= 5.4 && Math.abs(z - p.surfaceZ) <= 5.4) {
      return true;
    }
  }
  return false;
}

export function isInsideUndergroundCity(x: number, y: number, z: number): boolean {
  if (y > UNDERGROUND_CITY_BOUNDS.ceilingY + 2.5 || y < UNDERGROUND_CITY_BOUNDS.floorY - 6.0) {
    return false;
  }
  for (let i = 0; i < UNDERGROUND_WALKABLE_RECTS.length; i++) {
    const r = UNDERGROUND_WALKABLE_RECTS[i];
    if (x >= r.minX - 2 && x <= r.maxX + 2 && z >= r.minZ - 2 && z <= r.maxZ + 2) {
      return true;
    }
  }
  return false;
}

export function getUndergroundZoneLabelAt(x: number, z: number): string {
  if (
    x >= UNDERGROUND_CITY_BOUNDS.minX - 2 &&
    x <= UNDERGROUND_CITY_BOUNDS.maxX + 2 &&
    z >= UNDERGROUND_CITY_BOUNDS.minZ - 2 &&
    z <= UNDERGROUND_CITY_BOUNDS.maxZ + 2
  ) {
    for (const s of UNDERGROUND_RICE_TERRACES) {
      if (Math.abs(x - s.cx) <= s.width * 0.5 + 2 && Math.abs(z - s.cz) <= s.depth * 0.5 + 2) {
        return s.label;
      }
    }
    for (const k of UNDERGROUND_PLANTATIONS) {
      if (Math.abs(x - k.cx) <= k.width * 0.5 + 2 && Math.abs(z - k.cz) <= k.depth * 0.5 + 2) {
        return k.label;
      }
    }
    const lc = UNDERGROUND_TOURIST_LOST_CITY_SITE;
    if (Math.abs(x - lc.cx) <= lc.width * 0.5 + 4 && Math.abs(z - lc.cz) <= lc.depth * 0.5 + 4) {
      return 'Wisata Miniatur Kota Hilang Cina & Prajurit Terakota';
    }
    if (Math.abs(x - 152) <= 28 && z >= -142 && z <= -118) {
      return 'Pasar Pagi Kuno · Higayon (希伽詠)';
    }
    return 'Desa Bawah Tanah Kuno · Higayon (希伽詠)';
  }
  for (let i = 0; i < UNDERGROUND_OUTPOST_PLAZAS.length; i++) {
    const o = UNDERGROUND_OUTPOST_PLAZAS[i];
    if (x >= o.minX - 1 && x <= o.maxX + 1 && z >= o.minZ - 1 && z <= o.maxZ + 1) {
      return `Pos Desa Kuno · ${o.cityName}`;
    }
  }
  for (let i = 0; i < UNDERGROUND_INTERCITY_TUNNELS.length; i++) {
    const t = UNDERGROUND_INTERCITY_TUNNELS[i];
    const along = t.axis === 'x' ? x : z;
    const cross = t.axis === 'x' ? z : x;
    if (along >= t.start && along <= t.end && Math.abs(cross - t.crossCenter) <= t.roadWidth * 0.5 + 1.5) {
      return t.label;
    }
  }
  return 'Pemukiman Lorong Desa Kuno';
}

export function getUndergroundCityGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onGeoGround: boolean; y: number } {
  if (typeof currentY === 'number' && currentY <= UNDERGROUND_CITY_BOUNDS.ceilingY + 4 && currentY >= UNDERGROUND_CITY_BOUNDS.floorY - 8) {
    for (let i = 0; i < UNDERGROUND_WALKABLE_RECTS.length; i++) {
      const r = UNDERGROUND_WALKABLE_RECTS[i];
      if (x >= r.minX - 2 && x <= r.maxX + 2 && z >= r.minZ - 2 && z <= r.maxZ + 2) {
        if (r.id === 'hub_desa') {
          const dx = x - UNDERGROUND_CITY_BOUNDS.cx;
          const dz = z - UNDERGROUND_CITY_BOUNDS.cz;
          const dist = Math.hypot(dx, dz);
          const onCauseway = Math.abs(dx) <= 4.2 || Math.abs(dz) <= 4.2;
          if (
            dist > UNDERGROUND_CITY_BOUNDS.hubIslandRadius &&
            dist < UNDERGROUND_CITY_BOUNDS.lagoonRadius &&
            !onCauseway
          ) {
            return { onGeoGround: true, y: UNDERGROUND_CITY_BOUNDS.floorY - 0.16 };
          }
        }
        return { onGeoGround: true, y: UNDERGROUND_CITY_BOUNDS.floorY };
      }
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
    { id: 'geo_surf_sea_w_n', minX: p.minX - 0.4, maxX: p.minX + 0.4, minY: 0, maxY: 3.5, minZ: p.minZ, maxZ: -85.8, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_sea_w_s', minX: p.minX - 0.4, maxX: p.minX + 0.4, minY: 0, maxY: 3.5, minZ: -74.2, maxZ: p.maxZ, kind: 'barrier', blocksCamera: false },
    { id: 'geo_surf_kiosk_pillar', minX: p.portalX - 2.2, maxX: p.portalX + 2.2, minY: 0.2, maxY: 5.5, minZ: p.portalZ - 6.8, maxZ: p.portalZ - 5.2, kind: 'prop', blocksCamera: true },
  );

  // Side carved stone gate pillars on surface city portals (leave center drive pad wide open)
  for (let i = 1; i < UNDERGROUND_CITY_PORTALS.length; i++) {
    const pt = UNDERGROUND_CITY_PORTALS[i];
    const cos = Math.cos(pt.archYaw);
    const sin = Math.sin(pt.archYaw);
    for (const sx of [-4.6, 4.6]) {
      const px = pt.surfaceX + sx * cos;
      const pz = pt.surfaceZ - sx * sin;
      boxes.push({
        id: `ug_surf_pillar_${pt.cityId}_${sx < 0 ? 'a' : 'b'}`,
        minX: px - 0.45,
        maxX: px + 0.45,
        minY: 0.14,
        maxY: 5.8,
        minZ: pz - 0.45,
        maxZ: pz + 0.45,
        kind: 'prop',
        blocksCamera: true,
      });
    }
  }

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
  for (const g of UNDERGROUND_VILLAGE_GARDENS) {
    boxes.push({
      id: `col_${g.id}`,
      minX: g.x - g.radius * 0.72,
      maxX: g.x + g.radius * 0.72,
      minY: UNDERGROUND_CITY_BOUNDS.floorY,
      maxY: UNDERGROUND_CITY_BOUNDS.floorY + 6.5,
      minZ: g.z - g.radius * 0.72,
      maxZ: g.z + g.radius * 0.72,
      kind: 'prop',
      blocksCamera: true,
    });
  }
  for (const st of UNDERGROUND_MARKET_STALLS) {
    boxes.push({
      id: `col_${st.id}`,
      minX: st.x - 1.7,
      maxX: st.x + 1.7,
      minY: UNDERGROUND_CITY_BOUNDS.floorY,
      maxY: UNDERGROUND_CITY_BOUNDS.floorY + 3.2,
      minZ: st.z - 1.3,
      maxZ: st.z + 1.3,
      kind: 'prop',
      blocksCamera: true,
    });
  }
  const lc = UNDERGROUND_TOURIST_LOST_CITY_SITE;
  boxes.push({
    id: `col_${lc.id}`,
    minX: lc.cx - lc.width * 0.5,
    maxX: lc.cx + lc.width * 0.5,
    minY: UNDERGROUND_CITY_BOUNDS.floorY,
    maxY: UNDERGROUND_CITY_BOUNDS.floorY + 3.0,
    minZ: lc.cz - lc.depth * 0.5,
    maxZ: lc.cz + lc.depth * 0.5,
    kind: 'prop',
    blocksCamera: false,
  });
  boxes.push({
    id: 'col_geo_cavern_kiosk_pillar',
    minX: UNDERGROUND_CITY_BOUNDS.portalX - 2.2,
    maxX: UNDERGROUND_CITY_BOUNDS.portalX + 2.2,
    minY: UNDERGROUND_CITY_BOUNDS.floorY,
    maxY: UNDERGROUND_CITY_BOUNDS.floorY + 5.5,
    minZ: UNDERGROUND_CITY_BOUNDS.portalZ - 6.8,
    maxZ: UNDERGROUND_CITY_BOUNDS.portalZ - 5.2,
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
  if (y > UNDERGROUND_CITY_BOUNDS.ceilingY + 2 || y < UNDERGROUND_CITY_BOUNDS.floorY - 8) {
    return { x, z, collided: false };
  }
  const pad = 0.7 + radius;

  for (let i = 0; i < UNDERGROUND_WALKABLE_RECTS.length; i++) {
    const r = UNDERGROUND_WALKABLE_RECTS[i];
    const minX = r.minX + pad;
    const maxX = r.maxX - pad;
    const minZ = r.minZ + pad;
    const maxZ = r.maxZ - pad;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return { x, z, collided: false };
    }
  }

  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;
  for (let i = 0; i < UNDERGROUND_WALKABLE_RECTS.length; i++) {
    const r = UNDERGROUND_WALKABLE_RECTS[i];
    const minX = r.minX + pad;
    const maxX = r.maxX - pad;
    const minZ = r.minZ + pad;
    const maxZ = r.maxZ - pad;
    const cx = Math.max(minX, Math.min(maxX, x));
    const cz = Math.max(minZ, Math.min(maxZ, z));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ, collided: true };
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
  let bestRect = UNDERGROUND_WALKABLE_RECTS[0];
  let bestDist = Infinity;
  for (let i = 0; i < UNDERGROUND_WALKABLE_RECTS.length; i++) {
    const r = UNDERGROUND_WALKABLE_RECTS[i];
    const cx = Math.max(r.minX, Math.min(r.maxX, tx));
    const cz = Math.max(r.minZ, Math.min(r.maxZ, tz));
    const d = (tx - cx) * (tx - cx) + (tz - cz) * (tz - cz);
    if (d < bestDist) {
      bestDist = d;
      bestRect = r;
    }
  }
  const res = resolveUndergroundCityCollision(tx, oy, tz, 0.7);
  let y = ty;
  let clamped = res.collided;
  if (y < UNDERGROUND_CITY_BOUNDS.floorY + 0.55) {
    y = UNDERGROUND_CITY_BOUNDS.floorY + 0.55;
    clamped = true;
  }
  const maxCeil = bestRect.ceilingY - 1.5;
  if (y > maxCeil) {
    y = maxCeil;
    clamped = true;
  }
  return { x: res.x, y, z: res.z, clamped };
}

export function findNearestUndergroundPortal(
  x: number,
  y: number,
  z: number,
  maxDist = 4.8,
): {
  portalId: string;
  cityId: string;
  cityName: string;
  mode: 'descend' | 'ascend';
  label: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  distance: number;
} | null {
  let best: ReturnType<typeof findNearestUndergroundPortal> = null;

  for (let i = 0; i < UNDERGROUND_CITY_PORTALS.length; i++) {
    const p = UNDERGROUND_CITY_PORTALS[i];
    if (Math.abs(y - p.surfaceY) <= 2.4) {
      const d = Math.hypot(x - p.surfaceX, z - p.surfaceZ);
      if (d <= maxDist && (!best || d < best.distance)) {
        best = {
          portalId: p.id,
          cityId: p.cityId,
          cityName: p.cityName,
          mode: 'descend',
          label: `Masuk Tangga Batu Kuno → ${p.outpostName} (-168m)`,
          targetX: p.ugX,
          targetY: p.ugY,
          targetZ: p.ugZ,
          targetYaw: p.ugSpawnYaw,
          distance: d,
        };
      }
    }
    if (Math.abs(y - p.ugY) <= 2.4) {
      const d = Math.hypot(x - p.ugX, z - p.ugZ);
      if (d <= maxDist && (!best || d < best.distance)) {
        best = {
          portalId: p.id,
          cityId: p.cityId,
          cityName: p.cityName,
          mode: 'ascend',
          label: `Naik Tangga Batu Kuno → Kembali ke ${p.cityName}`,
          targetX: p.surfaceX,
          targetY: p.surfaceY,
          targetZ: p.surfaceZ,
          targetYaw: p.surfaceSpawnYaw,
          distance: d,
        };
      }
    }
  }

  return best;
}
