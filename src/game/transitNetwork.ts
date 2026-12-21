import type { CityId, CityZoneSpec, ColliderBox } from './types.ts';
import {
  clampUndergroundCityCamera,
  isInsideUndergroundCity,
  resolveUndergroundCityCollision,
} from './undergroundCity.ts';
import {
  clampUnderwaterCityCamera,
  isInUnderwaterCityCanalWater,
  isInsideUnderwaterCity,
  resolveUnderwaterCityCollision,
} from './underwaterCity.ts';
import {
  clampUndergroundMallCamera,
  getMallFloorIndexAtY,
  getMallZoneForFloor,
  isInsideUndergroundMall3D,
  isPassingUndergroundMallArchway,
  isPointInUndergroundMall,
  resolveUndergroundMallCollision,
} from './undergroundMall.ts';
import {
  clampEarthCoreCamera,
  isInsideEarthCore,
} from './baliEarthCore.ts';
import {
  clampSolomonTempleCamera,
  isInsideSolomonTemple,
} from './solomonTemple.ts';
import {
  clampBibleArchiveCamera,
  isInsideBibleArchive,
} from './bibleArchive.ts';

export type RailMode = 'mrt' | 'lrt' | 'train';

export interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoadTunnelSpec {
  id: string;
  name: string;
  fromCityName: string;
  toCityName: string;
  axis: 'x' | 'z';
  start: number;
  end: number;
  crossCenter: number;
  roadWidth: number;
  floorY: number;
  ceilingY: number;
  rampLength: number;
  accentColor: number;
}

export interface RailWaypoint3D {
  x: number;
  y: number;
  z: number;
  isTunnel?: boolean;
  stationId?: string;
}

export interface RailTunnelSegmentSpec {
  id: string;
  axis: 'x' | 'z';
  start: number;
  end: number;
  crossCenter: number;
  floorY: number;
  ceilingY: number;
  rampLength: number;
  halfWidth: number;
}

export interface RailLineSpec {
  id: string;
  name: string;
  shortName: string;
  mode: RailMode;
  colorHex: string;
  color: number;
  accentColor: number;
  elevationType: 'underground' | 'elevated' | 'surface_and_tunnel';
  cruiseSpeed: number;
  carCount: number;
  carLength: number;
  carWidth: number;
  waypoints: RailWaypoint3D[];
  tunnelSegments?: RailTunnelSegmentSpec[];
  stationIds: string[];
}

export interface RailStationSpec {
  id: string;
  lineId: string;
  mode: RailMode;
  cityId: CityId;
  name: string;
  shortCode: string;
  /** Surface street kiosk/entrance where player presses E to access station or board */
  entranceX: number;
  entranceY: number;
  entranceZ: number;
  entranceYaw: number;
  /** Platform center where trains stop and player walks / stands */
  platformX: number;
  platformY: number;
  platformZ: number;
  platformYaw: number;
  axis: 'x' | 'z';
  trackX: number;
  trackY: number;
  trackZ: number;
  accentColor: number;
}

export interface RailTrainState {
  id: string;
  lineId: string;
  mode: RailMode;
  label: string;
  color: number;
  accentColor: number;
  carCount: number;
  carLength: number;
  carWidth: number;
  /** Current distance in meters along line polyline */
  distanceAlong: number;
  totalLength: number;
  direction: 1 | -1;
  speed: number;
  maxSpeed: number;
  dwellTimer: number;
  currentStationId: string | null;
  nextStationId: string;
  nextStationName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  inTunnel: boolean;
}

export const ROAD_TUNNEL_FLOOR_Y = -6.6;
export const ROAD_TUNNEL_CEILING_Y = -1.6;
export const MRT_TRACK_Y = -11.4;
export const MRT_CEILING_Y = -7.7;
export const LRT_TRACK_Y = 9.8;
export const LRT_EW_TRACK_Y = LRT_TRACK_Y;
export const LRT_NS_TRACK_Y = 13.8;
export const KA_SURFACE_TRACK_Y = 0.25;
export const KA_TUNNEL_TRACK_Y = -8.4;
export const KA_TUNNEL_CEILING_Y = -3.4;

/**
 * 7 Underground/Underwater Expressway Tunnels connecting all 8 cities.
 * Ramps sit strictly between intersections (at least 6.5m clear of every crossroad).
 */
export const ROAD_TUNNELS: RoadTunnelSpec[] = [
  {
    id: 'tunnel_west_jayakarta',
    name: 'Terowongan Lintas Barat',
    fromCityName: 'Kota Jayakarta',
    toCityName: 'Liberty Metro',
    axis: 'x',
    start: -277,
    end: -49,
    crossCenter: -42,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0xef4444,
  },
  {
    id: 'tunnel_east_emerald',
    name: 'Terowongan Lintas Timur',
    fromCityName: 'Liberty Metro',
    toCityName: 'Emerald Bay',
    axis: 'x',
    start: 49,
    end: 277,
    crossCenter: -42,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0x10b981,
  },
  {
    id: 'tunnel_north_highland',
    name: 'Terowongan Utara Highland',
    fromCityName: 'Aero Highland',
    toCityName: 'Liberty Metro',
    axis: 'z',
    start: -255,
    end: -49,
    crossCenter: -42,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0x38bdf8,
  },
  {
    id: 'tunnel_south_golden',
    name: 'Terowongan Selatan Horizon',
    fromCityName: 'Liberty Metro',
    toCityName: 'Golden Horizon',
    axis: 'z',
    start: 49,
    end: 255,
    crossCenter: -42,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0xeab308,
  },
  {
    id: 'tunnel_south_minang',
    name: 'Terowongan Minang Raya',
    fromCityName: 'Golden Horizon',
    toCityName: 'Kota Minang',
    axis: 'z',
    start: 311,
    end: 515,
    crossCenter: -42,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0xf97316,
  },
  {
    id: 'tunnel_east_mataram',
    name: 'Terowongan Koridor Mataram',
    fromCityName: 'Kota Mataram',
    toCityName: 'Emerald Bay',
    axis: 'z',
    start: -255,
    end: -49,
    crossCenter: 326,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0xa855f7,
  },
  {
    id: 'tunnel_east_dewata',
    name: 'Terowongan Koridor Dewata',
    fromCityName: 'Emerald Bay',
    toCityName: 'Kota Dewata',
    axis: 'z',
    start: 49,
    end: 255,
    crossCenter: 326,
    roadWidth: 10,
    floorY: ROAD_TUNNEL_FLOOR_Y,
    ceilingY: ROAD_TUNNEL_CEILING_Y,
    rampLength: 27,
    accentColor: 0xec4899,
  },
];

/**
 * 18 Intercity Rail Stations spanning MRT Bawah Tanah, LRT Layang, and Kereta Api Ekspres.
 * Street entrances sit strictly on clear sidewalk/plaza margins outside all buildings & kiosks.
 */
export const RAIL_STATIONS: RailStationSpec[] = [
  // ---- MRT BAWAH TANAH (Level y = -11.4) ----
  {
    id: 'st_mrt_jayakarta',
    lineId: 'mrt_ew',
    mode: 'mrt',
    cityId: 'jayakarta',
    name: 'Stasiun MRT Jayakarta',
    shortCode: 'MRT-JK',
    entranceX: -302.0,
    entranceY: 0.14,
    entranceZ: -7.5,
    entranceYaw: 0,
    platformX: -292.0,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: -12.5,
    platformYaw: -Math.PI * 0.35,
    axis: 'x',
    trackX: -292.0,
    trackY: MRT_TRACK_Y,
    trackZ: -18.0,
    accentColor: 0xef4444,
  },
  {
    id: 'st_mrt_liberty_ew',
    lineId: 'mrt_ew',
    mode: 'mrt',
    cityId: 'liberty_metro',
    name: 'Stasiun MRT Sentral Liberty',
    shortCode: 'MRT-LB',
    entranceX: -11.0,
    entranceY: 0.14,
    entranceZ: -7.8,
    entranceYaw: 0,
    platformX: -10.0,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: -12.5,
    platformYaw: -Math.PI * 0.35,
    axis: 'x',
    trackX: -10.0,
    trackY: MRT_TRACK_Y,
    trackZ: -18.0,
    accentColor: 0xef4444,
  },
  {
    id: 'st_mrt_emerald',
    lineId: 'mrt_ew',
    mode: 'mrt',
    cityId: 'emerald_bay',
    name: 'Stasiun MRT Emerald Bay',
    shortCode: 'MRT-EB',
    entranceX: 292.0,
    entranceY: 0.14,
    entranceZ: -7.6,
    entranceYaw: 0,
    platformX: 292.0,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: -12.5,
    platformYaw: -Math.PI * 0.35,
    axis: 'x',
    trackX: 292.0,
    trackY: MRT_TRACK_Y,
    trackZ: -18.0,
    accentColor: 0xef4444,
  },
  {
    id: 'st_mrt_highland',
    lineId: 'mrt_ns',
    mode: 'mrt',
    cityId: 'aero_highland',
    name: 'Stasiun MRT Aero Highland',
    shortCode: 'MRT-AH',
    entranceX: 7.5,
    entranceY: 0.14,
    entranceZ: -272.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 12.5,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: -272.0,
    platformYaw: -Math.PI * 0.65,
    axis: 'z',
    trackX: 18.0,
    trackY: MRT_TRACK_Y,
    trackZ: -272.0,
    accentColor: 0x3b82f6,
  },
  {
    id: 'st_mrt_liberty_ns',
    lineId: 'mrt_ns',
    mode: 'mrt',
    cityId: 'liberty_metro',
    name: 'Stasiun MRT Bundaran Metro',
    shortCode: 'MRT-BM',
    entranceX: -7.2,
    entranceY: 0.14,
    entranceZ: 21.0,
    entranceYaw: Math.PI * 0.5,
    platformX: 12.5,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: 21.0,
    platformYaw: -Math.PI * 0.65,
    axis: 'z',
    trackX: 18.0,
    trackY: MRT_TRACK_Y,
    trackZ: 21.0,
    accentColor: 0x3b82f6,
  },
  {
    id: 'st_mrt_golden',
    lineId: 'mrt_ns',
    mode: 'mrt',
    cityId: 'golden_horizon',
    name: 'Stasiun MRT Golden Horizon',
    shortCode: 'MRT-GH',
    entranceX: 7.5,
    entranceY: 0.14,
    entranceZ: 272.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 12.5,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: 272.0,
    platformYaw: -Math.PI * 0.65,
    axis: 'z',
    trackX: 18.0,
    trackY: MRT_TRACK_Y,
    trackZ: 272.0,
    accentColor: 0x3b82f6,
  },
  {
    id: 'st_mrt_minang',
    lineId: 'mrt_ns',
    mode: 'mrt',
    cityId: 'minang_raya',
    name: 'Stasiun MRT Minang Raya',
    shortCode: 'MRT-MR',
    entranceX: 7.5,
    entranceY: 0.14,
    entranceZ: 536.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 12.5,
    platformY: MRT_TRACK_Y + 0.35,
    platformZ: 536.0,
    platformYaw: -Math.PI * 0.65,
    axis: 'z',
    trackX: 18.0,
    trackY: MRT_TRACK_Y,
    trackZ: 536.0,
    accentColor: 0x3b82f6,
  },

  // ---- LRT LAYANG (Grade-Separated Viaducts: EW y=+9.8, NS y=+13.8) ----
  {
    id: 'st_lrt_liberty_coast',
    lineId: 'lrt_ew',
    mode: 'lrt',
    cityId: 'liberty_metro',
    name: 'Stasiun LRT Liberty Coastal',
    shortCode: 'LRT-LC',
    entranceX: 18.0,
    entranceY: 0.14,
    entranceZ: 48.6,
    entranceYaw: Math.PI,
    platformX: 18.0,
    platformY: LRT_EW_TRACK_Y + 0.3,
    platformZ: 46.2,
    platformYaw: Math.PI,
    axis: 'x',
    trackX: 18.0,
    trackY: LRT_EW_TRACK_Y,
    trackZ: 42.0,
    accentColor: 0x10b981,
  },
  {
    id: 'st_lrt_emerald',
    lineId: 'lrt_ew',
    mode: 'lrt',
    cityId: 'emerald_bay',
    name: 'Stasiun LRT Emerald Marina',
    shortCode: 'LRT-EM',
    entranceX: 294.5,
    entranceY: 0.14,
    entranceZ: 48.6,
    entranceYaw: Math.PI,
    platformX: 294.5,
    platformY: LRT_EW_TRACK_Y + 0.3,
    platformZ: 46.2,
    platformYaw: Math.PI,
    axis: 'x',
    trackX: 294.5,
    trackY: LRT_EW_TRACK_Y,
    trackZ: 42.0,
    accentColor: 0x10b981,
  },
  {
    id: 'st_lrt_highland',
    lineId: 'lrt_ns',
    mode: 'lrt',
    cityId: 'aero_highland',
    name: 'Stasiun LRT Highland Skyway',
    shortCode: 'LRT-HS',
    entranceX: 48.6,
    entranceY: 0.14,
    entranceZ: -278.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 46.2,
    platformY: LRT_NS_TRACK_Y + 0.3,
    platformZ: -278.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: 42.0,
    trackY: LRT_NS_TRACK_Y,
    trackZ: -278.0,
    accentColor: 0x14b8a6,
  },
  {
    id: 'st_lrt_liberty_dt',
    lineId: 'lrt_ns',
    mode: 'lrt',
    cityId: 'liberty_metro',
    name: 'Stasiun LRT Liberty Downtown',
    shortCode: 'LRT-LD',
    entranceX: 48.6,
    entranceY: 0.14,
    entranceZ: -18.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 46.2,
    platformY: LRT_NS_TRACK_Y + 0.3,
    platformZ: -18.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: 42.0,
    trackY: LRT_NS_TRACK_Y,
    trackZ: -18.0,
    accentColor: 0x14b8a6,
  },
  {
    id: 'st_lrt_golden',
    lineId: 'lrt_ns',
    mode: 'lrt',
    cityId: 'golden_horizon',
    name: 'Stasiun LRT Golden Horizon',
    shortCode: 'LRT-GH',
    entranceX: 48.6,
    entranceY: 0.14,
    entranceZ: 278.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 46.2,
    platformY: LRT_NS_TRACK_Y + 0.3,
    platformZ: 278.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: 42.0,
    trackY: LRT_NS_TRACK_Y,
    trackZ: 278.0,
    accentColor: 0x14b8a6,
  },

  // ---- KERETA API ANTAR KOTA (Dedicated Coastal Rail Corridors + Underwater & Bridge Underpasses) ----
  {
    id: 'st_ka_highland',
    lineId: 'ka_ns',
    mode: 'train',
    cityId: 'aero_highland',
    name: 'Stasiun KA Aero Highland',
    shortCode: 'KA-AH',
    entranceX: -91.2,
    entranceY: 0.14,
    entranceZ: -241.0,
    entranceYaw: Math.PI * 0.5,
    platformX: -93.2,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: -241.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: -98.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: -241.0,
    accentColor: 0xf59e0b,
  },
  {
    id: 'st_ka_liberty_west',
    lineId: 'ka_ns',
    mode: 'train',
    cityId: 'liberty_metro',
    name: 'Stasiun Besar Liberty Barat',
    shortCode: 'KA-LB',
    entranceX: -91.2,
    entranceY: 0.14,
    entranceZ: 63.0,
    entranceYaw: Math.PI * 0.5,
    platformX: -93.2,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 63.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: -98.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 63.0,
    accentColor: 0xf59e0b,
  },
  {
    id: 'st_ka_golden',
    lineId: 'ka_ns',
    mode: 'train',
    cityId: 'golden_horizon',
    name: 'Stasiun KA Golden Horizon',
    shortCode: 'KA-GH',
    entranceX: -91.2,
    entranceY: 0.14,
    entranceZ: 325.0,
    entranceYaw: Math.PI * 0.5,
    platformX: -93.2,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 325.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: -98.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 325.0,
    accentColor: 0xf59e0b,
  },
  {
    id: 'st_ka_minang',
    lineId: 'ka_ns',
    mode: 'train',
    cityId: 'minang_raya',
    name: 'Stasiun KA Padang Minang',
    shortCode: 'KA-MR',
    entranceX: -91.2,
    entranceY: 0.14,
    entranceZ: 585.0,
    entranceYaw: Math.PI * 0.5,
    platformX: -93.2,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 585.0,
    platformYaw: -Math.PI * 0.5,
    axis: 'z',
    trackX: -98.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 585.0,
    accentColor: 0xf59e0b,
  },
  {
    id: 'st_ka_jayakarta',
    lineId: 'ka_ew',
    mode: 'train',
    cityId: 'jayakarta',
    name: 'Stasiun KA Gambir Jayakarta',
    shortCode: 'KA-JK',
    entranceX: -305.0,
    entranceY: 0.14,
    entranceZ: 91.2,
    entranceYaw: Math.PI,
    platformX: -305.0,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 93.2,
    platformYaw: 0,
    axis: 'x',
    trackX: -305.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 98.0,
    accentColor: 0xf97316,
  },
  {
    id: 'st_ka_liberty_south',
    lineId: 'ka_ew',
    mode: 'train',
    cityId: 'liberty_metro',
    name: 'Stasiun KA Liberty Selatan',
    shortCode: 'KA-LS',
    entranceX: 63.0,
    entranceY: 0.14,
    entranceZ: 91.2,
    entranceYaw: Math.PI,
    platformX: 63.0,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 93.2,
    platformYaw: 0,
    axis: 'x',
    trackX: 63.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 98.0,
    accentColor: 0xf97316,
  },
  {
    id: 'st_ka_emerald',
    lineId: 'ka_ew',
    mode: 'train',
    cityId: 'emerald_bay',
    name: 'Stasiun KA Emerald Harbor',
    shortCode: 'KA-EB',
    entranceX: 347.0,
    entranceY: 0.14,
    entranceZ: 91.2,
    entranceYaw: Math.PI,
    platformX: 347.0,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 93.2,
    platformYaw: 0,
    axis: 'x',
    trackX: 347.0,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 98.0,
    accentColor: 0xf97316,
  },
  {
    id: 'st_ka_mataram',
    lineId: 'ka_east',
    mode: 'train',
    cityId: 'mataram_heritage',
    name: 'Stasiun KA Tugu Mataram',
    shortCode: 'KA-MT',
    entranceX: 380.4,
    entranceY: 0.14,
    entranceZ: -325.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 382.8,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: -325.0,
    platformYaw: Math.PI * 0.5,
    axis: 'z',
    trackX: 386.5,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: -325.0,
    accentColor: 0xa855f7,
  },
  {
    id: 'st_ka_emerald_east',
    lineId: 'ka_east',
    mode: 'train',
    cityId: 'emerald_bay',
    name: 'Stasiun KA Emerald Timur',
    shortCode: 'KA-ET',
    entranceX: 380.4,
    entranceY: 0.14,
    entranceZ: 60.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 382.8,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 60.0,
    platformYaw: Math.PI * 0.5,
    axis: 'z',
    trackX: 386.5,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 60.0,
    accentColor: 0xa855f7,
  },
  {
    id: 'st_ka_dewata',
    lineId: 'ka_east',
    mode: 'train',
    cityId: 'dewata_bali',
    name: 'Stasiun KA Dewata Selatan',
    shortCode: 'KA-DW',
    entranceX: 380.4,
    entranceY: 0.14,
    entranceZ: 325.0,
    entranceYaw: -Math.PI * 0.5,
    platformX: 382.8,
    platformY: KA_SURFACE_TRACK_Y + 0.35,
    platformZ: 325.0,
    platformYaw: Math.PI * 0.5,
    axis: 'z',
    trackX: 386.5,
    trackY: KA_SURFACE_TRACK_Y,
    trackZ: 325.0,
    accentColor: 0xa855f7,
  },
];

export const RAIL_LINES: RailLineSpec[] = [
  {
    id: 'mrt_ew',
    name: 'MRT Bawah Tanah Barat–Timur',
    shortName: 'MRT Merah',
    mode: 'mrt',
    colorHex: '#ef4444',
    color: 0xdc2626,
    accentColor: 0xf8fafc,
    elevationType: 'underground',
    cruiseSpeed: 28,
    carCount: 4,
    carLength: 7.4,
    carWidth: 2.55,
    waypoints: [
      { x: -340, y: MRT_TRACK_Y, z: -18, isTunnel: true },
      { x: -292, y: MRT_TRACK_Y, z: -18, isTunnel: true, stationId: 'st_mrt_jayakarta' },
      { x: -10, y: MRT_TRACK_Y, z: -18, isTunnel: true, stationId: 'st_mrt_liberty_ew' },
      { x: 292, y: MRT_TRACK_Y, z: -18, isTunnel: true, stationId: 'st_mrt_emerald' },
      { x: 340, y: MRT_TRACK_Y, z: -18, isTunnel: true },
    ],
    tunnelSegments: [
      {
        id: 'mrt_ew_tube',
        axis: 'x',
        start: -350,
        end: 350,
        crossCenter: -18,
        floorY: MRT_TRACK_Y,
        ceilingY: MRT_CEILING_Y,
        rampLength: 0,
        halfWidth: 4.5,
      },
    ],
    stationIds: ['st_mrt_jayakarta', 'st_mrt_liberty_ew', 'st_mrt_emerald'],
  },
  {
    id: 'mrt_ns',
    name: 'MRT Bawah Tanah Utara–Selatan',
    shortName: 'MRT Biru',
    mode: 'mrt',
    colorHex: '#3b82f6',
    color: 0x2563eb,
    accentColor: 0xf8fafc,
    elevationType: 'underground',
    cruiseSpeed: 28,
    carCount: 4,
    carLength: 7.4,
    carWidth: 2.55,
    waypoints: [
      { x: 18, y: MRT_TRACK_Y, z: -325, isTunnel: true },
      { x: 18, y: MRT_TRACK_Y, z: -272, isTunnel: true, stationId: 'st_mrt_highland' },
      { x: 18, y: MRT_TRACK_Y, z: 21, isTunnel: true, stationId: 'st_mrt_liberty_ns' },
      { x: 18, y: MRT_TRACK_Y, z: 272, isTunnel: true, stationId: 'st_mrt_golden' },
      { x: 18, y: MRT_TRACK_Y, z: 536, isTunnel: true, stationId: 'st_mrt_minang' },
      { x: 18, y: MRT_TRACK_Y, z: 585, isTunnel: true },
    ],
    tunnelSegments: [
      {
        id: 'mrt_ns_tube',
        axis: 'z',
        start: -335,
        end: 595,
        crossCenter: 18,
        floorY: MRT_TRACK_Y,
        ceilingY: MRT_CEILING_Y,
        rampLength: 0,
        halfWidth: 4.5,
      },
    ],
    stationIds: ['st_mrt_highland', 'st_mrt_liberty_ns', 'st_mrt_golden', 'st_mrt_minang'],
  },
  {
    id: 'lrt_ew',
    name: 'LRT Layang Pesisir Timur',
    shortName: 'LRT Hijau',
    mode: 'lrt',
    colorHex: '#10b981',
    color: 0x059669,
    accentColor: 0xfbbf24,
    elevationType: 'elevated',
    cruiseSpeed: 23,
    carCount: 3,
    carLength: 6.4,
    carWidth: 2.35,
    waypoints: [
      { x: -65, y: LRT_EW_TRACK_Y, z: 42 },
      { x: 18, y: LRT_EW_TRACK_Y, z: 42, stationId: 'st_lrt_liberty_coast' },
      { x: 294.5, y: LRT_EW_TRACK_Y, z: 42, stationId: 'st_lrt_emerald' },
      { x: 356, y: LRT_EW_TRACK_Y, z: 42 },
    ],
    stationIds: ['st_lrt_liberty_coast', 'st_lrt_emerald'],
  },
  {
    id: 'lrt_ns',
    name: 'LRT Layang Metropolitan',
    shortName: 'LRT Toska',
    mode: 'lrt',
    colorHex: '#14b8a6',
    color: 0x0d9488,
    accentColor: 0xfde047,
    elevationType: 'elevated',
    cruiseSpeed: 23,
    carCount: 3,
    carLength: 6.4,
    carWidth: 2.35,
    waypoints: [
      { x: 42, y: LRT_NS_TRACK_Y, z: -328 },
      { x: 42, y: LRT_NS_TRACK_Y, z: -278, stationId: 'st_lrt_highland' },
      { x: 42, y: LRT_NS_TRACK_Y, z: -18, stationId: 'st_lrt_liberty_dt' },
      { x: 42, y: LRT_NS_TRACK_Y, z: 278, stationId: 'st_lrt_golden' },
      { x: 42, y: LRT_NS_TRACK_Y, z: 328 },
    ],
    stationIds: ['st_lrt_highland', 'st_lrt_liberty_dt', 'st_lrt_golden'],
  },
  {
    id: 'ka_ns',
    name: 'Kereta Api Ekspres Nusantara U–S',
    shortName: 'KA Ekspres U–S',
    mode: 'train',
    colorHex: '#f59e0b',
    color: 0xea580c,
    accentColor: 0x1e3a8a,
    elevationType: 'surface_and_tunnel',
    cruiseSpeed: 31,
    carCount: 4,
    carLength: 8.2,
    carWidth: 2.65,
    waypoints: [
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -348 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -326 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: -310, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: -298, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -282 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -241, stationId: 'st_ka_highland' },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -222 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: -194, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: -112, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -84 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: -26 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: -10, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 10, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 26 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 63, stationId: 'st_ka_liberty_west' },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 84 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 112, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 194, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 222 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 240 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 256, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 268, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 284 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 325, stationId: 'st_ka_golden' },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 344 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 372, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 454, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 482 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 500 },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 516, isTunnel: true },
      { x: -98.0, y: KA_TUNNEL_TRACK_Y, z: 528, isTunnel: true },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 544 },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 585, stationId: 'st_ka_minang' },
      { x: -98.0, y: KA_SURFACE_TRACK_Y, z: 612 },
    ],
    tunnelSegments: [
      {
        id: 'ka_ns_highland_underpass',
        axis: 'z',
        start: -326,
        end: -282,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ns_north_tunnel',
        axis: 'z',
        start: -222,
        end: -84,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 28,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ns_bridge_underpass',
        axis: 'z',
        start: -26,
        end: 26,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ns_south_tunnel',
        axis: 'z',
        start: 84,
        end: 222,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 28,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ns_golden_underpass',
        axis: 'z',
        start: 240,
        end: 284,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ns_minang_tunnel',
        axis: 'z',
        start: 344,
        end: 482,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 28,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ns_minang_underpass',
        axis: 'z',
        start: 500,
        end: 544,
        crossCenter: -98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
    ],
    stationIds: ['st_ka_highland', 'st_ka_liberty_west', 'st_ka_golden', 'st_ka_minang'],
  },
  {
    id: 'ka_ew',
    name: 'Kereta Api Ekspres Lintas B–T',
    shortName: 'KA Ekspres B–T',
    mode: 'train',
    colorHex: '#f97316',
    color: 0xd97706,
    accentColor: 0x1e293b,
    elevationType: 'surface_and_tunnel',
    cruiseSpeed: 31,
    carCount: 4,
    carLength: 8.2,
    carWidth: 2.65,
    waypoints: [
      { x: -372, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: -305, y: KA_SURFACE_TRACK_Y, z: 98.0, stationId: 'st_ka_jayakarta' },
      { x: -244, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: -214, y: KA_TUNNEL_TRACK_Y, z: 98.0, isTunnel: true },
      { x: -116, y: KA_TUNNEL_TRACK_Y, z: 98.0, isTunnel: true },
      { x: -86, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: -26, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: -10, y: KA_TUNNEL_TRACK_Y, z: 98.0, isTunnel: true },
      { x: 10, y: KA_TUNNEL_TRACK_Y, z: 98.0, isTunnel: true },
      { x: 26, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: 63, y: KA_SURFACE_TRACK_Y, z: 98.0, stationId: 'st_ka_liberty_south' },
      { x: 86, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: 116, y: KA_TUNNEL_TRACK_Y, z: 98.0, isTunnel: true },
      { x: 282, y: KA_TUNNEL_TRACK_Y, z: 98.0, isTunnel: true },
      { x: 312, y: KA_SURFACE_TRACK_Y, z: 98.0 },
      { x: 347, y: KA_SURFACE_TRACK_Y, z: 98.0, stationId: 'st_ka_emerald' },
      { x: 374, y: KA_SURFACE_TRACK_Y, z: 98.0 },
    ],
    tunnelSegments: [
      {
        id: 'ka_ew_west_tunnel',
        axis: 'x',
        start: -244,
        end: -86,
        crossCenter: 98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 30,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ew_bridge_underpass',
        axis: 'x',
        start: -26,
        end: 26,
        crossCenter: 98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
      {
        id: 'ka_ew_east_tunnel',
        axis: 'x',
        start: 86,
        end: 312,
        crossCenter: 98.0,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 30,
        halfWidth: 3.4,
      },
    ],
    stationIds: ['st_ka_jayakarta', 'st_ka_liberty_south', 'st_ka_emerald'],
  },
  {
    id: 'ka_east',
    name: 'Kereta Api Ekspres Pesisir Mataram–Dewata',
    shortName: 'KA Ekspres Timur',
    mode: 'train',
    colorHex: '#a855f7',
    color: 0x7e22ce,
    accentColor: 0xfef08a,
    elevationType: 'surface_and_tunnel',
    cruiseSpeed: 30,
    carCount: 4,
    carLength: 8.2,
    carWidth: 2.65,
    waypoints: [
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -352 },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -325, stationId: 'st_ka_mataram' },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -286 },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: -270, isTunnel: true },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: -254, isTunnel: true },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -238 },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -222 },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: -194, isTunnel: true },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: -112, isTunnel: true },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -84 },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: -24 },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: -8, isTunnel: true },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: 8, isTunnel: true },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 24 },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 60, stationId: 'st_ka_emerald_east' },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 84 },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: 112, isTunnel: true },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: 194, isTunnel: true },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 222 },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 238 },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: 254, isTunnel: true },
      { x: 386.5, y: KA_TUNNEL_TRACK_Y, z: 270, isTunnel: true },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 286 },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 325, stationId: 'st_ka_dewata' },
      { x: 386.5, y: KA_SURFACE_TRACK_Y, z: 354 },
    ],
    tunnelSegments: [
      {
        id: 'ka_east_mataram_underpass',
        axis: 'z',
        start: -286,
        end: -238,
        crossCenter: 386.5,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
      {
        id: 'ka_east_north_tunnel',
        axis: 'z',
        start: -222,
        end: -84,
        crossCenter: 386.5,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 28,
        halfWidth: 3.4,
      },
      {
        id: 'ka_east_airport_underpass',
        axis: 'z',
        start: -24,
        end: 24,
        crossCenter: 386.5,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
      {
        id: 'ka_east_south_tunnel',
        axis: 'z',
        start: 84,
        end: 222,
        crossCenter: 386.5,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 28,
        halfWidth: 3.4,
      },
      {
        id: 'ka_east_dewata_underpass',
        axis: 'z',
        start: 238,
        end: 286,
        crossCenter: 386.5,
        floorY: KA_TUNNEL_TRACK_Y,
        ceilingY: KA_TUNNEL_CEILING_Y,
        rampLength: 16,
        halfWidth: 3.4,
      },
    ],
    stationIds: ['st_ka_mataram', 'st_ka_emerald_east', 'st_ka_dewata'],
  },
];

export function getRoadTunnelFloorHeight(alongPos: number, t: RoadTunnelSpec): number {
  const dStart = alongPos - t.start;
  const dEnd = t.end - alongPos;
  if (dStart <= 0 || dEnd <= 0) return 0;
  if (dStart < t.rampLength) {
    const u = dStart / t.rampLength;
    return t.floorY * (u * u * (3 - 2 * u));
  }
  if (dEnd < t.rampLength) {
    const u = dEnd / t.rampLength;
    return t.floorY * (u * u * (3 - 2 * u));
  }
  return t.floorY;
}

/**
 * Returns non-overlapping sub-rectangles covering `outer` minus every box in `cutouts`.
 * Used to leave open sky cutouts for road tunnel ramps and underground MRT station stairwells.
 */
export function subtractRectsFromRect(outer: Rect2D, cutouts: Rect2D[]): Rect2D[] {
  let rects: Rect2D[] = [{ ...outer }];
  for (const c of cutouts) {
    const next: Rect2D[] = [];
    for (const r of rects) {
      const ixMin = Math.max(r.minX, c.minX);
      const ixMax = Math.min(r.maxX, c.maxX);
      const izMin = Math.max(r.minZ, c.minZ);
      const izMax = Math.min(r.maxZ, c.maxZ);
      if (ixMin >= ixMax - 1e-4 || izMin >= izMax - 1e-4) {
        next.push(r);
        continue;
      }
      if (r.minX < ixMin) next.push({ minX: r.minX, maxX: ixMin, minZ: r.minZ, maxZ: r.maxZ });
      if (ixMax < r.maxX) next.push({ minX: ixMax, maxX: r.maxX, minZ: r.minZ, maxZ: r.maxZ });
      if (r.minZ < izMin) next.push({ minX: ixMin, maxX: ixMax, minZ: r.minZ, maxZ: izMin });
      if (izMax < r.maxZ) next.push({ minX: ixMin, maxX: ixMax, minZ: izMax, maxZ: r.maxZ });
    }
    rects = next;
  }
  return rects.filter((r) => r.maxX - r.minX > 0.05 && r.maxZ - r.minZ > 0.05);
}

/**
 * Returns all open surface cutout rectangles for a given city island (road tunnel portal ramps).
 */
export function getCitySurfaceCutouts(city: CityZoneSpec): Rect2D[] {
  const cutouts: Rect2D[] = [];
  for (const t of ROAD_TUNNELS) {
    const halfW = t.roadWidth * 0.5 + 0.15;
    if (t.axis === 'x') {
      const startRamp: Rect2D = {
        minX: t.start,
        maxX: t.start + t.rampLength - 3.5,
        minZ: t.crossCenter - halfW,
        maxZ: t.crossCenter + halfW,
      };
      const endRamp: Rect2D = {
        minX: t.end - t.rampLength + 3.5,
        maxX: t.end,
        minZ: t.crossCenter - halfW,
        maxZ: t.crossCenter + halfW,
      };
      for (const r of [startRamp, endRamp]) {
        if (r.maxX >= city.landMinX && r.minX <= city.landMaxX && r.maxZ >= city.landMinZ && r.minZ <= city.landMaxZ) {
          cutouts.push(r);
        }
      }
    } else {
      const startRamp: Rect2D = {
        minX: t.crossCenter - halfW,
        maxX: t.crossCenter + halfW,
        minZ: t.start,
        maxZ: t.start + t.rampLength - 3.5,
      };
      const endRamp: Rect2D = {
        minX: t.crossCenter - halfW,
        maxX: t.crossCenter + halfW,
        minZ: t.end - t.rampLength + 3.5,
        maxZ: t.end,
      };
      for (const r of [startRamp, endRamp]) {
        if (r.maxX >= city.landMinX && r.minX <= city.landMaxX && r.maxZ >= city.landMinZ && r.minZ <= city.landMaxZ) {
          cutouts.push(r);
        }
      }
    }
  }
  for (const line of RAIL_LINES) {
    if (line.mode !== 'train') continue;
    for (const seg of line.tunnelSegments ?? []) {
      const hw = seg.halfWidth - 0.1;
      const openLen = Math.min(12.5, seg.rampLength * 0.45);
      if (seg.axis === 'x') {
        const startRamp: Rect2D = {
          minX: seg.start,
          maxX: seg.start + openLen,
          minZ: seg.crossCenter - hw,
          maxZ: seg.crossCenter + hw,
        };
        const endRamp: Rect2D = {
          minX: seg.end - openLen,
          maxX: seg.end,
          minZ: seg.crossCenter - hw,
          maxZ: seg.crossCenter + hw,
        };
        for (const r of [startRamp, endRamp]) {
          if (r.maxX >= city.landMinX && r.minX <= city.landMaxX && r.maxZ >= city.landMinZ && r.minZ <= city.landMaxZ) {
            cutouts.push(r);
          }
        }
      } else {
        const startRamp: Rect2D = {
          minX: seg.crossCenter - hw,
          maxX: seg.crossCenter + hw,
          minZ: seg.start,
          maxZ: seg.start + openLen,
        };
        const endRamp: Rect2D = {
          minX: seg.crossCenter - hw,
          maxX: seg.crossCenter + hw,
          minZ: seg.end - openLen,
          maxZ: seg.end,
        };
        for (const r of [startRamp, endRamp]) {
          if (r.maxX >= city.landMinX && r.minX <= city.landMaxX && r.maxZ >= city.landMinZ && r.minZ <= city.landMaxZ) {
            cutouts.push(r);
          }
        }
      }
    }
  }
  return cutouts;
}

/**
 * Returns all ocean-surface cutout rectangles including coastal Kereta Api tunnel mouths outside island footprints.
 */
export function getAllWaterSurfaceCutouts(cities: CityZoneSpec[]): Rect2D[] {
  const cutouts: Rect2D[] = [];
  for (const c of cities) {
    cutouts.push(...getCitySurfaceCutouts(c));
  }
  for (const line of RAIL_LINES) {
    if (line.mode !== 'train') continue;
    for (const seg of line.tunnelSegments ?? []) {
      const hw = Math.max(2.0, seg.halfWidth - 0.12);
      const openLen = Math.min(12.6, seg.rampLength * 0.45);
      if (seg.axis === 'x') {
        cutouts.push(
          { minX: seg.start + 0.1, maxX: seg.start + openLen, minZ: seg.crossCenter - hw, maxZ: seg.crossCenter + hw },
          { minX: seg.end - openLen, maxX: seg.end - 0.1, minZ: seg.crossCenter - hw, maxZ: seg.crossCenter + hw },
        );
      } else {
        cutouts.push(
          { minX: seg.crossCenter - hw, maxX: seg.crossCenter + hw, minZ: seg.start + 0.1, maxZ: seg.start + openLen },
          { minX: seg.crossCenter - hw, maxX: seg.crossCenter + hw, minZ: seg.end - openLen, maxZ: seg.end - 0.1 },
        );
      }
    }
  }
  return cutouts;
}

export function getRoadTunnelGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onTunnel: boolean; y: number; inCoveredTunnel: boolean; tunnel?: RoadTunnelSpec } {
  for (let i = 0; i < ROAD_TUNNELS.length; i++) {
    const t = ROAD_TUNNELS[i];
    const halfSpan = t.roadWidth * 0.5 + 1.1;
    const along = t.axis === 'x' ? x : z;
    const cross = t.axis === 'x' ? z : x;
    if (along >= t.start && along <= t.end && Math.abs(cross - t.crossCenter) <= halfSpan) {
      const dStart = along - t.start;
      const dEnd = t.end - along;
      const inOpenRamp = dStart < t.rampLength - 3.5 || dEnd < t.rampLength - 3.5;
      const tunnelY = getRoadTunnelFloorHeight(along, t);

      if (inOpenRamp) {
        if (currentY === undefined || currentY <= 1.6) {
          return { onTunnel: true, y: tunnelY, inCoveredTunnel: false, tunnel: t };
        }
      } else if (typeof currentY === 'number' && currentY < -1.1) {
        return { onTunnel: true, y: tunnelY, inCoveredTunnel: true, tunnel: t };
      }
    }
  }
  return { onTunnel: false, y: 0, inCoveredTunnel: false };
}

export function getMrtStationPlatformGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onPlatform: boolean; y: number; station?: RailStationSpec } {
  if (typeof currentY !== 'number' || currentY > -3.5) {
    return { onPlatform: false, y: 0 };
  }
  for (let i = 0; i < RAIL_STATIONS.length; i++) {
    const st = RAIL_STATIONS[i];
    if (st.mode !== 'mrt') continue;
    const halfX = st.axis === 'x' ? 16 : 6.2;
    const halfZ = st.axis === 'z' ? 16 : 6.2;
    if (Math.abs(x - st.platformX) <= halfX && Math.abs(z - st.platformZ) <= halfZ) {
      return { onPlatform: true, y: st.platformY, station: st };
    }
  }
  return { onPlatform: false, y: 0 };
}

export function getLrtStationPlatformGroundAt(
  x: number,
  z: number,
  currentY?: number,
): { onPlatform: boolean; y: number; station?: RailStationSpec } {
  if (typeof currentY !== 'number' || currentY < 7.2) {
    return { onPlatform: false, y: 0 };
  }
  for (let i = 0; i < RAIL_STATIONS.length; i++) {
    const st = RAIL_STATIONS[i];
    if (st.mode !== 'lrt') continue;
    const halfX = st.axis === 'x' ? 14 : 4.2;
    const halfZ = st.axis === 'z' ? 14 : 4.2;
    if (Math.abs(x - st.platformX) <= halfX && Math.abs(z - st.platformZ) <= halfZ) {
      return { onPlatform: true, y: st.platformY, station: st };
    }
  }
  return { onPlatform: false, y: 0 };
}

export function isInsideDrySubterraneanSpace(x: number, y: number, z: number): boolean {
  if (y > 0.45) return false;
  if (isInsideBibleArchive(x, y, z) || isInsideSolomonTemple(x, y, z)) return true;
  // 1. Inside any road tunnel ramp or covered expressway tube
  for (let i = 0; i < ROAD_TUNNELS.length; i++) {
    const t = ROAD_TUNNELS[i];
    const along = t.axis === 'x' ? x : z;
    const cross = t.axis === 'x' ? z : x;
    if (along >= t.start - 1 && along <= t.end + 1 && Math.abs(cross - t.crossCenter) <= t.roadWidth * 0.5 + 1.5) {
      const floor = getRoadTunnelFloorHeight(along, t);
      const dStart = along - t.start;
      const dEnd = t.end - along;
      const inRamp = dStart < t.rampLength || dEnd < t.rampLength;
      const topY = inRamp ? 0.8 : t.ceilingY + 0.8;
      if (y >= floor - 0.8 && y <= topY) {
        return true;
      }
    }
  }
  // 2. Inside any MRT underground station or tunnel tube
  for (const st of RAIL_STATIONS) {
    if (st.mode !== 'mrt') continue;
    const halfX = st.axis === 'x' ? 17 : 7.5;
    const halfZ = st.axis === 'z' ? 17 : 7.5;
    if (Math.abs(x - st.platformX) <= halfX && Math.abs(z - st.platformZ) <= halfZ && y >= MRT_TRACK_Y - 1.2 && y <= MRT_CEILING_Y + 1.2) {
      return true;
    }
  }
  for (const line of RAIL_LINES) {
    for (const seg of line.tunnelSegments ?? []) {
      const along = seg.axis === 'x' ? x : z;
      const cross = seg.axis === 'x' ? z : x;
      if (along >= seg.start && along <= seg.end && Math.abs(cross - seg.crossCenter) <= seg.halfWidth + 1.4) {
        const dStart = along - seg.start;
        const dEnd = seg.end - along;
        if (seg.rampLength > 0 && (dStart < seg.rampLength || dEnd < seg.rampLength)) {
          const tRamp = Math.min(1, Math.min(dStart, dEnd) / seg.rampLength);
          const rampFloor = KA_SURFACE_TRACK_Y + (seg.floorY - KA_SURFACE_TRACK_Y) * tRamp;
          const rampCeiling = 0.8 + (seg.ceilingY + 1.2 - 0.8) * Math.max(0, (tRamp - 0.4) / 0.6);
          if (y >= rampFloor - 1.2 && y <= Math.max(0.55, rampCeiling)) {
            return true;
          }
        } else if (y >= seg.floorY - 1.5 && y <= seg.ceilingY + 1.2) {
          return true;
        }
      }
    }
  }
  // 3. Inside Grand Mall Bawah Tanah Nusantara (integrated with MRT platforms)
  if (isInsideUndergroundMall3D(x, y, z)) {
    return true;
  }
  // 4. Inside Kota Bawah Tanah Geo-Kristal (-168m cavern city)
  if (isInsideUndergroundCity(x, y, z)) {
    return true;
  }
  // 5. Inside Kota Bawah Laut Samudra (-232m biodome dry boulevard & hub, excluding interior Aqua-Canal basin)
  if (isInsideUnderwaterCity(x, y, z) && !isInUnderwaterCityCanalWater(x, z, y)) {
    return true;
  }
  return false;
}

export function resolveTunnelWallCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  let nx = x;
  let nz = z;
  let collided = false;

  // Keep player/vehicles cleanly inside road tunnel sidewalls when below surface deck
  if (y < -0.35) {
    for (let i = 0; i < ROAD_TUNNELS.length; i++) {
      const t = ROAD_TUNNELS[i];
      const along = t.axis === 'x' ? nx : nz;
      const cross = t.axis === 'x' ? nz : nx;
      const maxWall = t.roadWidth * 0.5 + 0.85 - radius;
      if (along >= t.start + 1.5 && along <= t.end - 1.5 && Math.abs(cross - t.crossCenter) <= t.roadWidth * 0.5 + 3.2) {
        if (y >= t.floorY - 1.0 && y <= t.ceilingY + 0.8) {
          if (cross < t.crossCenter - maxWall) {
            if (t.axis === 'x') nz = t.crossCenter - maxWall;
            else nx = t.crossCenter - maxWall;
            collided = true;
          } else if (cross > t.crossCenter + maxWall) {
            if (t.axis === 'x') nz = t.crossCenter + maxWall;
            else nx = t.crossCenter + maxWall;
            collided = true;
          }
        }
      }
    }

    // Keep player inside MRT underground platform bounds when walking on MRT station platform
    // (leaving walk-through archways between MRT-LB, Grand Mall Bawah Tanah, and MRT-BM wide open!)
    const inMallArch = isPassingUndergroundMallArchway(nx, nz, radius, y);
    const inMallBody = isPointInUndergroundMall(nx, nz);
    for (let i = 0; i < RAIL_STATIONS.length; i++) {
      const st = RAIL_STATIONS[i];
      if (st.mode !== 'mrt') continue;
      if (y < MRT_TRACK_Y - 1.5 || y > MRT_CEILING_Y + 0.5) continue;
      // Skip clamping to station box once player has walked through the open archway into the Grand Mall
      if (inMallBody && !inMallArch && (st.id === 'st_mrt_liberty_ew' || st.id === 'st_mrt_liberty_ns')) {
        continue;
      }
      const halfX = (st.axis === 'x' ? 14.5 : 4.2) - radius;
      const halfZ = (st.axis === 'z' ? 14.5 : 4.2) - radius;
      if (Math.abs(nx - st.platformX) <= 18 && Math.abs(nz - st.platformZ) <= 18) {
        if (nx < st.platformX - halfX) {
          nx = st.platformX - halfX;
          collided = true;
        } else if (nx > st.platformX + halfX) {
          nx = st.platformX + halfX;
          collided = true;
        }
        if (nz < st.platformZ - halfZ && !(st.id === 'st_mrt_liberty_ns' && inMallArch)) {
          nz = st.platformZ - halfZ;
          collided = true;
        } else if (nz > st.platformZ + halfZ && !(st.id === 'st_mrt_liberty_ew' && inMallArch)) {
          nz = st.platformZ + halfZ;
          collided = true;
        }
      }
    }

    // Resolve Underground Mall perimeter walls, open archways & interior store/fountain colliders
    const mallRes = resolveUndergroundMallCollision(nx, y, nz, radius);
    if (mallRes.collided) {
      nx = mallRes.x;
      nz = mallRes.z;
      collided = true;
    }

    // Resolve Kota Bawah Tanah Geo-Kristal cavern walls
    const geoRes = resolveUndergroundCityCollision(nx, y, nz, radius);
    if (geoRes.collided) {
      nx = geoRes.x;
      nz = geoRes.z;
      collided = true;
    }

    // Resolve Kota Bawah Laut Samudra biodome perimeter walls
    const aquaRes = resolveUnderwaterCityCollision(nx, y, nz, radius);
    if (aquaRes.collided) {
      nx = aquaRes.x;
      nz = aquaRes.z;
      collided = true;
    }
  }

  return { x: nx, z: nz, collided };
}

export function clampTunnelCamera(
  ox: number,
  oy: number,
  oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  if (oy > -0.45 && ty > -0.45) {
    return { x: tx, y: ty, z: tz, clamped: false };
  }
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;

  for (let i = 0; i < ROAD_TUNNELS.length; i++) {
    const t = ROAD_TUNNELS[i];
    const alongO = t.axis === 'x' ? ox : oz;
    const crossO = t.axis === 'x' ? oz : ox;
    if (alongO >= t.start && alongO <= t.end && Math.abs(crossO - t.crossCenter) <= t.roadWidth * 0.5 + 1.5) {
      const floorO = getRoadTunnelFloorHeight(alongO, t);
      if (oy >= floorO - 0.5 && oy <= t.ceilingY + 0.5) {
        const dStart = alongO - t.start;
        const dEnd = t.end - alongO;
        const covered = dStart >= t.rampLength - 3.5 && dEnd >= t.rampLength - 3.5;
        const maxCross = t.roadWidth * 0.5 + 0.55;
        if (t.axis === 'x') {
          if (Math.abs(z - t.crossCenter) > maxCross) {
            z = t.crossCenter + Math.sign(z - t.crossCenter) * maxCross;
            clamped = true;
          }
        } else {
          if (Math.abs(x - t.crossCenter) > maxCross) {
            x = t.crossCenter + Math.sign(x - t.crossCenter) * maxCross;
            clamped = true;
          }
        }
        const alongT = t.axis === 'x' ? x : z;
        const floorT = getRoadTunnelFloorHeight(alongT, t);
        if (y < floorT + 0.45) {
          y = floorT + 0.45;
          clamped = true;
        }
        if (covered && y > t.ceilingY - 0.38) {
          y = t.ceilingY - 0.38;
          clamped = true;
        }
        return { x, y, z, clamped };
      }
    }
  }

  // Clamp inside subterranean Level 2 Balai Kisah & Artefak Alkitab first when <= -370m
  if (oy <= -370 && isInsideBibleArchive(ox, oy, oz)) {
    return clampBibleArchiveCamera(ox, oy, oz, tx, ty, tz);
  }

  // Clamp inside subterranean Bait Allah Zaman Salomo when <= -290m
  if (oy <= -290 && isInsideSolomonTemple(ox, oy, oz)) {
    return clampSolomonTempleCamera(ox, oy, oz, tx, ty, tz);
  }

  // Clamp inside Goa Dasar Bumi Nusantara cavern first when <= -290m
  if (oy <= -290 && isInsideEarthCore(ox, oy, oz)) {
    return clampEarthCoreCamera(ox, oy, oz, tx, ty, tz);
  }

  // Clamp inside Kota Bawah Laut Samudra biodome when below -185m
  if (oy < -185 && isInsideUnderwaterCity(ox, oy, oz)) {
    return clampUnderwaterCityCamera(ox, oy, oz, tx, ty, tz);
  }

  // Clamp inside Kota Bawah Tanah Geo-Kristal cavern when deep underground
  if (oy < -130 && isInsideUndergroundCity(ox, oy, oz)) {
    return clampUndergroundCityCamera(ox, oy, oz, tx, ty, tz);
  }

  // Clamp inside Grand Mall Bawah Tanah first if exploring underground mall
  if (oy < -5.5 && isInsideUndergroundMall3D(ox, oy, oz)) {
    return clampUndergroundMallCamera(ox, oy, oz, tx, ty, tz);
  }

  // Clamp inside MRT or Kereta Api tunnel if riding/walking underground
  if (oy < -5.5) {
    if (y > MRT_CEILING_Y - 0.45 && oy < -7.4) {
      y = MRT_CEILING_Y - 0.45;
      clamped = true;
    } else if (y > KA_TUNNEL_CEILING_Y - 0.45 && oy >= -9.8 && oy <= -3.0) {
      y = KA_TUNNEL_CEILING_Y - 0.45;
      clamped = true;
    }
    if (y < MRT_TRACK_Y + 0.45) {
      y = MRT_TRACK_Y + 0.45;
      clamped = true;
    }
  }

  return { x, y, z, clamped };
}

export function getTransitZoneAt(
  x: number,
  y: number,
  z: number,
): { kind: 'road_tunnel' | 'mrt_station' | 'mrt_tunnel' | 'lrt_station' | 'ka_tunnel' | 'underground_mall'; label: string } | null {
  if (y <= -130) return null;
  if (y < -0.8) {
    if (isInsideUndergroundMall3D(x, y, z) && !isPassingUndergroundMallArchway(x, z, 0.05, y)) {
      const floorNum = getMallFloorIndexAtY(y);
      const zone = getMallZoneForFloor(floorNum);
      return {
        kind: 'underground_mall',
        label: `Grand Mall Chengdu · B${floorNum} (${zone.shortLabel})`,
      };
    }
    for (const t of ROAD_TUNNELS) {
      const along = t.axis === 'x' ? x : z;
      const cross = t.axis === 'x' ? z : x;
      if (along >= t.start && along <= t.end && Math.abs(cross - t.crossCenter) <= t.roadWidth * 0.5 + 1.5) {
        return { kind: 'road_tunnel', label: t.name };
      }
    }
    for (const st of RAIL_STATIONS) {
      if (st.mode !== 'mrt') continue;
      if (
        Math.abs(x - st.platformX) <= 17 &&
        Math.abs(z - st.platformZ) <= 17 &&
        y >= MRT_TRACK_Y - 1.5 &&
        y <= MRT_CEILING_Y + 1
      ) {
        return { kind: 'mrt_station', label: `${st.name} (Bawah Tanah)` };
      }
    }
    if (isInsideUndergroundMall3D(x, y, z)) {
      const floorNum = getMallFloorIndexAtY(y);
      const zone = getMallZoneForFloor(floorNum);
      return {
        kind: 'underground_mall',
        label: `Grand Mall Chengdu · B${floorNum} (${zone.shortLabel})`,
      };
    }
    if (y <= MRT_CEILING_Y + 0.5) {
      return { kind: 'mrt_tunnel', label: 'Terowongan MRT Bawah Tanah' };
    }
    return { kind: 'ka_tunnel', label: 'Terowongan Rel Kereta Api' };
  }
  if (y >= 7.5) {
    for (const st of RAIL_STATIONS) {
      if (st.mode !== 'lrt') continue;
      if (Math.abs(x - st.platformX) <= 15 && Math.abs(z - st.platformZ) <= 15) {
        return { kind: 'lrt_station', label: `${st.name} (Layang)` };
      }
    }
  }
  return null;
}

export function findNearestStationEntrance(
  x: number,
  y: number,
  z: number,
  maxDist = 3.2,
): { station: RailStationSpec; distance: number; atPlatform: boolean } | null {
  let best: { station: RailStationSpec; distance: number; atPlatform: boolean } | null = null;
  let bestDist = maxDist;
  for (let i = 0; i < RAIL_STATIONS.length; i++) {
    const st = RAIL_STATIONS[i];
    // Street-level kiosk/headhouse check
    if (Math.abs(y - st.entranceY) < 2.2) {
      const d = Math.hypot(x - st.entranceX, z - st.entranceZ);
      if (d < bestDist) {
        bestDist = d;
        best = { station: st, distance: d, atPlatform: false };
      }
    }
    // Platform-level check (to exit back to street or board)
    if (Math.abs(y - st.platformY) < 2.2) {
      const d = Math.hypot(x - st.platformX, z - st.platformZ);
      if (d < bestDist) {
        bestDist = d;
        best = { station: st, distance: d, atPlatform: true };
      }
    }
  }
  return best;
}

interface CompiledLineData {
  line: RailLineSpec;
  segLengths: number[];
  cumLengths: number[];
  totalLength: number;
  stationStops: Array<{ stationId: string; stationName: string; distance: number }>;
}

const COMPILED_LINES = new Map<string, CompiledLineData>();

function getCompiledLine(line: RailLineSpec): CompiledLineData {
  const cached = COMPILED_LINES.get(line.id);
  if (cached) return cached;
  const segLengths: number[] = [];
  const cumLengths: number[] = [0];
  let totalLength = 0;
  const stationStops: Array<{ stationId: string; stationName: string; distance: number }> = [];

  for (let i = 0; i < line.waypoints.length; i++) {
    const wp = line.waypoints[i];
    if (i > 0) {
      const prev = line.waypoints[i - 1];
      const len = Math.hypot(wp.x - prev.x, wp.y - prev.y, wp.z - prev.z);
      segLengths.push(len);
      totalLength += len;
      cumLengths.push(totalLength);
    }
    if (wp.stationId) {
      const st = RAIL_STATIONS.find((s) => s.id === wp.stationId);
      stationStops.push({
        stationId: wp.stationId,
        stationName: st?.name ?? wp.stationId,
        distance: totalLength,
      });
    }
  }

  const compiled: CompiledLineData = {
    line,
    segLengths,
    cumLengths,
    totalLength,
    stationStops,
  };
  COMPILED_LINES.set(line.id, compiled);
  return compiled;
}

export function evaluateRailLinePose(
  line: RailLineSpec,
  distanceAlong: number,
  direction: 1 | -1,
): { x: number; y: number; z: number; yaw: number; pitch: number; inTunnel: boolean } {
  const compiled = getCompiledLine(line);
  const clampedD = Math.max(0, Math.min(compiled.totalLength, distanceAlong));

  let segIdx = 0;
  for (let i = 0; i < compiled.segLengths.length; i++) {
    if (clampedD <= compiled.cumLengths[i + 1] || i === compiled.segLengths.length - 1) {
      segIdx = i;
      break;
    }
  }

  const a = line.waypoints[segIdx];
  const b = line.waypoints[segIdx + 1];
  const segLen = Math.max(0.001, compiled.segLengths[segIdx]);
  const t = Math.max(0, Math.min(1, (clampedD - compiled.cumLengths[segIdx]) / segLen));

  // Smooth S-curve easing on Y slopes so trains glide into/out of tunnels gently
  const smoothY = t * t * (3 - 2 * t);
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * smoothY;
  const z = a.z + (b.z - a.z) * t;

  const dx = (b.x - a.x) * direction;
  const dz = (b.z - a.z) * direction;
  const dy = (b.y - a.y) * direction;
  const horiz = Math.hypot(dx, dz) || 1;
  // Forward in engine is (-sin(yaw), -cos(yaw))
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy * (Math.abs(b.y - a.y) > 0.1 ? 6 * t * (1 - t) : 0), horiz) * 0.65;
  const inTunnel = Boolean(a.isTunnel || b.isTunnel || y < -1.2);

  return { x, y, z, yaw, pitch, inTunnel };
}

export function getStationStopDistance(lineId: string, stationId: string): number {
  const line = RAIL_LINES.find((l) => l.id === lineId);
  if (!line) return 0;
  const compiled = getCompiledLine(line);
  return compiled.stationStops.find((s) => s.stationId === stationId)?.distance ?? 0;
}

export function createInitialTrains(): RailTrainState[] {
  const trains: RailTrainState[] = [];
  for (const line of RAIL_LINES) {
    const compiled = getCompiledLine(line);
    const stops = compiled.stationStops;
    // Put 2 trains per major line (opposite directions or staggered)
    const count = line.id === 'mrt_ns' || line.id === 'ka_ns' || line.id === 'mrt_ew' || line.id === 'ka_ew' ? 2 : 1;
    for (let idx = 0; idx < count; idx++) {
      const stopIdx = idx === 0 ? 0 : Math.max(1, stops.length - 1);
      const startStop = stops[stopIdx] ?? { stationId: line.stationIds[0], stationName: 'Stasiun', distance: 20 };
      const dir: 1 | -1 = idx === 0 ? 1 : -1;
      const nextIdx = dir === 1 ? Math.min(stops.length - 1, stopIdx + 1) : Math.max(0, stopIdx - 1);
      const nextStop = stops[nextIdx] ?? startStop;
      const pose = evaluateRailLinePose(line, startStop.distance, dir);
      trains.push({
        id: `train_${line.id}_${idx + 1}`,
        lineId: line.id,
        mode: line.mode,
        label: `${line.shortName} #${idx + 1}`,
        color: line.color,
        accentColor: line.accentColor,
        carCount: line.carCount,
        carLength: line.carLength,
        carWidth: line.carWidth,
        distanceAlong: startStop.distance,
        totalLength: compiled.totalLength,
        direction: dir,
        speed: 0,
        maxSpeed: line.cruiseSpeed,
        dwellTimer: 1.5 + idx * 1.1,
        currentStationId: startStop.stationId,
        nextStationId: nextStop.stationId,
        nextStationName: nextStop.stationName,
        x: pose.x,
        y: pose.y,
        z: pose.z,
        yaw: pose.yaw,
        pitch: pose.pitch,
        inTunnel: pose.inTunnel,
      });
    }
  }
  return trains;
}

export function stepTrains(trains: RailTrainState[], rawDt: number): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  for (let i = 0; i < trains.length; i++) {
    const tr = trains[i];
    const line = RAIL_LINES.find((l) => l.id === tr.lineId);
    if (!line) continue;
    const compiled = getCompiledLine(line);
    const stops = compiled.stationStops;

    if (tr.dwellTimer > 0) {
      tr.dwellTimer = Math.max(0, tr.dwellTimer - dt);
      tr.speed = 0;
      if (tr.dwellTimer === 0) {
        tr.currentStationId = null;
        // Reverse at line ends
        const firstD = stops[0]?.distance ?? 10;
        const lastD = stops[stops.length - 1]?.distance ?? compiled.totalLength - 10;
        if (tr.direction === 1 && tr.distanceAlong >= lastD - 0.5) {
          tr.direction = -1;
        } else if (tr.direction === -1 && tr.distanceAlong <= firstD + 0.5) {
          tr.direction = 1;
        }
      }
      const pose = evaluateRailLinePose(line, tr.distanceAlong, tr.direction);
      tr.x = pose.x;
      tr.y = pose.y;
      tr.z = pose.z;
      tr.yaw = pose.yaw;
      tr.pitch = pose.pitch;
      tr.inTunnel = pose.inTunnel;
      continue;
    }

    // Find next target station stop along current direction
    let targetStop = stops[0];
    if (tr.direction === 1) {
      targetStop = stops.find((s) => s.distance > tr.distanceAlong + 0.8) ?? stops[stops.length - 1];
    } else {
      for (let s = stops.length - 1; s >= 0; s--) {
        if (stops[s].distance < tr.distanceAlong - 0.8) {
          targetStop = stops[s];
          break;
        }
      }
    }
    tr.nextStationId = targetStop.stationId;
    tr.nextStationName = targetStop.stationName;

    const distToStop = Math.abs(targetStop.distance - tr.distanceAlong);
    const desiredSpeed =
      distToStop < 26 ? Math.max(3.5, (distToStop / 26) * tr.maxSpeed) : tr.maxSpeed;
    const accel = tr.speed < desiredSpeed ? 11.5 : 15.0;
    if (tr.speed < desiredSpeed) {
      tr.speed = Math.min(desiredSpeed, tr.speed + accel * dt);
    } else {
      tr.speed = Math.max(desiredSpeed, tr.speed - accel * dt);
    }

    const step = tr.speed * dt * tr.direction;
    const nextDist = tr.distanceAlong + step;
    const crossedStop =
      (tr.direction === 1 && nextDist >= targetStop.distance) ||
      (tr.direction === -1 && nextDist <= targetStop.distance);

    if (crossedStop) {
      tr.distanceAlong = targetStop.distance;
      tr.speed = 0;
      tr.dwellTimer = 3.2;
      tr.currentStationId = targetStop.stationId;
      // Compute following station name for HUD
      const stopIdx = stops.findIndex((s) => s.stationId === targetStop.stationId);
      let nextDir = tr.direction;
      if (nextDir === 1 && stopIdx >= stops.length - 1) nextDir = -1;
      else if (nextDir === -1 && stopIdx <= 0) nextDir = 1;
      const upcoming = stops[stopIdx + nextDir] ?? targetStop;
      tr.nextStationId = upcoming.stationId;
      tr.nextStationName = upcoming.stationName;
    } else {
      tr.distanceAlong = Math.max(0, Math.min(compiled.totalLength, nextDist));
    }

    const pose = evaluateRailLinePose(line, tr.distanceAlong, tr.direction);
    tr.x = pose.x;
    tr.y = pose.y;
    tr.z = pose.z;
    tr.yaw = pose.yaw;
    tr.pitch = pose.pitch;
    tr.inTunnel = pose.inTunnel;
  }
}

export function findNearestBoardableTrain(
  x: number,
  y: number,
  z: number,
  trains: RailTrainState[],
  maxDist = 8.5,
): RailTrainState | null {
  let best: RailTrainState | null = null;
  let bestD = maxDist;
  for (let i = 0; i < trains.length; i++) {
    const tr = trains[i];
    if (Math.abs(y - tr.y) > 3.2) continue;
    const d = Math.hypot(x - tr.x, z - tr.z);
    // Allow boarding along full train length when stopped or slow at station
    const effectiveMax = tr.speed < 4 ? maxDist + tr.carCount * tr.carLength * 0.35 : maxDist * 0.7;
    if (d < effectiveMax && d < bestD + tr.carCount * tr.carLength * 0.35) {
      bestD = d;
      best = tr;
    }
  }
  return best;
}

/**
 * Helper for unit tests: verify a point does not overlap any static building/house/prop collider.
 */
export function hasColliderOverlap2D(
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  colliders: ColliderBox[],
): ColliderBox | null {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.kind === 'barrier' || c.kind === 'prop') continue;
    if (
      x + halfW > c.minX &&
      x - halfW < c.maxX &&
      z + halfD > c.minZ &&
      z - halfD < c.maxZ
    ) {
      return c;
    }
  }
  return null;
}
