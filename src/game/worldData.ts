import type {
  AirportSpec,
  BenchSpec,
  BlockZone,
  BridgeSpec,
  BuildingEntranceSpec,
  BuildingSpec,
  CityId,
  CityLayout,
  CityZoneSpec,
  ColliderBox,
  ContainerSpec,
  DistrictId,
  ExteriorLadderSpec,
  FountainSpec,
  GaragePortalSpec,
  HouseSpec,
  LandmarkPin,
  NpcWaypointLoop,
  ParkedVehicleSpec,
  RooftopSpec,
  StreetLampSpec,
  TrafficSignSpec,
  TreeSpec,
} from './types.ts';
import {
  clampTunnelCamera,
  getLrtStationPlatformGroundAt,
  getMrtStationPlatformGroundAt,
  getRoadTunnelGroundAt,
  isInsideDrySubterraneanSpace,
  resolveTunnelWallCollision,
} from './transitNetwork.ts';
import { getUndergroundMallGroundAt } from './undergroundMall.ts';
import {
  BALI_PARADISE_ISLAND,
  getBaliIslandColliders,
  getBaliIslandHeightAndZoneAt,
  getEmptyIslandElevationAt,
  getExpandedLandGroundHeight,
  getExpansionTerraceAt,
  getUninhabitedIslandAt,
  GOLDEN_ZOO_JUNCTION_PIER,
  isOnNewCivicMilitaryIsland,
  isOnNewCivicMilitaryRoad,
  isOnZooDryLand,
  isPointOverExpandedDryLand,
  NEW_CIVIC_MILITARY_ISLAND,
  ZOO_OCEANARIUM_PLAZA,
} from './islandExpansion.ts';
import {
  ARCTIC_POLAR_ISLAND,
  getArcticIslandColliders,
  getArcticIslandHeightAndZoneAt,
  getSaharaIslandColliders,
  getSaharaIslandHeightAndZoneAt,
  SAHARA_DESERT_ISLAND,
} from './polarDesertIslands.ts';
import {
  getSacredRomanHeightAndZoneAt,
  getSacredRomanIslandColliders,
  SACRED_ROMAN_ISLAND,
} from './sacredRomanIslands.ts';
import { getZooEnclosureColliders } from './zooSystem.ts';
import {
  getUndergroundCityColliders,
  getUndergroundCityGroundAt,
  getUndergroundZoneLabelAt,
  isInsideUndergroundCity,
  isOnGeoSurfacePortalPlaza,
  UNDERGROUND_CITY_BOUNDS,
  UNDERGROUND_CITY_BUILDINGS,
  UNDERGROUND_CITY_LANDMARKS,
} from './undergroundCity.ts';
import {
  getSpaceCityColliders,
  getSpaceCityGroundAt,
  isInsideSpaceCity,
  isOnKosmodromPad,
  KOSMODROM_BUILDINGS,
  resolveSpaceCityCollision,
  SPACE_CITY_BOUNDS,
  SPACE_CITY_BUILDINGS,
  SPACE_CITY_LANDMARKS,
} from './spaceCity.ts';
import {
  getUnderwaterCityColliders,
  getUnderwaterCityGroundAt,
  isInsideUnderwaterCity,
  isInUnderwaterCityCanalWater,
  isOnAquaSurfacePortalPlaza,
  UNDERWATER_CITY_BOUNDS,
  UNDERWATER_CITY_BUILDINGS,
  UNDERWATER_CITY_LANDMARKS,
} from './underwaterCity.ts';
import {
  EARTH_CORE_HARMONY_ENTRANCE,
  EARTH_CORE_LANDMARKS,
  EARTH_CORE_NUSANTARA_BOUNDS,
  getEarthCoreColliders,
  getEarthCoreDistrictLabelAt,
  getEarthCoreGroundAt,
  isInsideEarthCore,
  resolveEarthCoreCollision,
} from './baliEarthCore.ts';
import {
  getSolomonTempleDistrictLabelAt,
  getSolomonTempleFloorHeightAt,
  isInsideSolomonTemple,
  resolveSolomonTempleCollision,
} from './solomonTemple.ts';
import {
  getBibleArchiveDistrictLabelAt,
  getBibleArchiveFloorHeightAt,
  isInsideBibleArchive,
  resolveBibleArchiveCollision,
} from './bibleArchive.ts';

export const DISTRICT_LABELS: Record<DistrictId, string> = {
  downtown: 'Downtown Core',
  residential: 'Residential Quarter',
  industrial: 'Industrial & Port',
  coastal: 'Coastal Beachfront',
  avenue: 'City Avenue',
  bay_marina: 'Emerald Marina Bay',
  highland_tech: 'Aero Highland Campus',
  suncrest_bay: 'Golden Sunset Coast',
  jayakarta_nusantara: 'Alun-Alun Jayakarta',
  mataram_heritage: 'Kawasan Keraton Mataram',
  dewata_bali: 'Pesisir Pura Dewata',
  minang_raya: 'Lembah Minang Raya',
  zoo_park: 'Taman Margasatwa Kota',
  island_expansion: 'Pulau Ekspansi Kota',
  new_island_military: 'Pangkalan Militer Garuda',
  new_island_campus: 'Kawasan Pendidikan & Universitas',
  underground_city: 'Desa Bawah Tanah Tradisional Cina–Nusantara',
  underwater_city: 'Kota Bawah Laut Samudra',
  earth_core_nusantara: 'Dasar Bumi · Kebudayaan Seluruh Indonesia',
  spaceport: 'Kosmodrom Nusantara (Landasan Roket)',
  space_city: 'Koloni Orbit Antariksa Nusantara',
  airport: 'International Airport',
  bridge: 'Grand Skyway Crossing',
};

const ROAD_CENTERS = [-84, -42, 0, 42, 84];
const ROAD_WIDTH = 10; // half-width = 5
const SIDEWALK_WIDTH = 3;
const SIDEWALK_HEIGHT = 0.14;
const BLOCK_CENTERS = [-63, -21, 21, 63];
const BLOCK_OUTER_SIZE = 32;

export const WATER_SURFACE_Y = -0.38;
export const OCEAN_SEABED_Y = -13.5;

function pushCollider(
  colliders: ColliderBox[],
  id: string,
  cx: number,
  cz: number,
  w: number,
  d: number,
  minY: number,
  maxY: number,
  kind: ColliderBox['kind'],
  blocksCamera: boolean,
  vaultable = false,
): void {
  colliders.push({
    id,
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minY,
    maxY,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
    kind,
    blocksCamera,
    vaultable,
  });
}

function addParkedVehicle(
  vehicles: ParkedVehicleSpec[],
  colliders: ColliderBox[],
  id: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  kind: ParkedVehicleSpec['kind'],
  color: number,
): void {
  vehicles.push({ id, x, y, z, rotY, kind, color });
  // Axis-aligned footprint scaled cleanly to vehicle orientation
  const isRotated90 = Math.abs(Math.sin(rotY)) > 0.7;
  const baseW = kind === 'bus' ? 2.55 : kind === 'truck' ? 2.4 : 1.95;
  const baseD = kind === 'bus' ? 9.0 : kind === 'truck' ? 6.2 : 4.4;
  const w = isRotated90 ? baseD : baseW;
  const d = isRotated90 ? baseW : baseD;
  const h = kind === 'bus' ? 3.1 : kind === 'truck' ? 2.8 : 1.65;
  pushCollider(colliders, `veh_${id}`, x, z, w, d, y, y + h, 'vehicle', false);
}

function createCityLayout(): CityLayout {
  const blocks: BlockZone[] = [];
  const buildings: BuildingSpec[] = [];
  const houses: HouseSpec[] = [];
  const entrances: BuildingEntranceSpec[] = [];
  const parkedVehicles: ParkedVehicleSpec[] = [];
  const containers: ContainerSpec[] = [];
  const trafficSigns: TrafficSignSpec[] = [];
  const trees: TreeSpec[] = [];
  const lamps: StreetLampSpec[] = [];
  const benches: BenchSpec[] = [];
  const fountains: FountainSpec[] = [];
  const colliders: ColliderBox[] = [];

  // Shared helper to add a 100%-enterable building in any city
  const addCityBuilding = (
    spec: BuildingSpec,
    ent: {
      name: string;
      category: BuildingEntranceSpec['category'];
      subtype: BuildingEntranceSpec['subtype'];
      doorSide?: 'south' | 'north' | 'west' | 'east';
      doorStyle?: BuildingEntranceSpec['doorStyle'];
    },
  ) => {
    buildings.push(spec);
    pushCollider(
      colliders,
      spec.id,
      spec.x,
      spec.z,
      spec.width,
      spec.depth,
      SIDEWALK_HEIGHT,
      SIDEWALK_HEIGHT + spec.height,
      'building',
      true,
    );
    const side = ent.doorSide ?? 'south';
    let doorX = spec.x;
    let doorZ = spec.z + spec.depth * 0.5;
    let yaw = 0;
    if (side === 'north') {
      doorZ = spec.z - spec.depth * 0.5;
      yaw = Math.PI;
    } else if (side === 'west') {
      doorX = spec.x - spec.width * 0.5;
      doorZ = spec.z;
      yaw = -Math.PI * 0.5;
    } else if (side === 'east') {
      doorX = spec.x + spec.width * 0.5;
      doorZ = spec.z;
      yaw = Math.PI * 0.5;
    }
    entrances.push({
      id: `ent_${spec.id}`,
      buildingId: spec.id,
      name: ent.name,
      category: ent.category,
      subtype: ent.subtype,
      doorX,
      doorY: SIDEWALK_HEIGHT,
      doorZ,
      yaw,
      width: 2.0,
      height: 2.6,
      doorStyle:
        ent.doorStyle ??
        (ent.category === 'industrial'
          ? 'industrial'
          : ent.category === 'commercial'
            ? 'storefront'
            : 'glass_double'),
      accentColor: spec.accentColor,
    });
  };

  const getBlockConfig = (
    bx: number,
    bz: number,
  ): { type: BlockZone['type']; district: DistrictId; label: string } => {
    // 1. DOWNTOWN (Center-North Core)
    if (bx === -21 && bz === -21) {
      return { type: 'downtown_tower', district: 'downtown', label: DISTRICT_LABELS.downtown };
    }
    if (bx === 21 && bz === -21) {
      return { type: 'downtown_mall', district: 'downtown', label: DISTRICT_LABELS.downtown };
    }
    if (bx === 21 && bz === -63) {
      return { type: 'downtown_tower', district: 'downtown', label: DISTRICT_LABELS.downtown };
    }
    if (bx === -21 && bz === -63) {
      return { type: 'downtown_parking', district: 'downtown', label: DISTRICT_LABELS.downtown };
    }

    // 3. INDUSTRIAL & HARBOR PORT (North-East Coast)
    if (bx === 63 && bz === -63) {
      return { type: 'industrial_factory', district: 'industrial', label: DISTRICT_LABELS.industrial };
    }
    if (bx === 63 && bz === -21) {
      return { type: 'industrial_port', district: 'industrial', label: DISTRICT_LABELS.industrial };
    }

    // 4. COASTAL (South-East Coast)
    if (bx === 63 && bz === 21) {
      return { type: 'coastal_restaurants', district: 'coastal', label: DISTRICT_LABELS.coastal };
    }
    if ((bx === 63 && bz === 63) || (bx === 21 && bz === 63) || (bx === 21 && bz === 21)) {
      return { type: 'coastal_resort', district: 'coastal', label: DISTRICT_LABELS.coastal };
    }

    // 2. RESIDENTIAL & WEST DOWNTOWN ANNEX
    if (bx === -63 && bz === -63) {
      return { type: 'downtown_tower', district: 'downtown', label: DISTRICT_LABELS.downtown };
    }
    if (bx === -21 && bz === 21) {
      return { type: 'residential_park', district: 'residential', label: DISTRICT_LABELS.residential };
    }
    if ((bx === -21 && bz === 63) || (bx === -63 && bz === -21)) {
      return { type: 'residential_apartments', district: 'residential', label: DISTRICT_LABELS.residential };
    }
    return { type: 'residential_houses', district: 'residential', label: DISTRICT_LABELS.residential };
  };

  for (let ix = 0; ix < BLOCK_CENTERS.length; ix++) {
    for (let iz = 0; iz < BLOCK_CENTERS.length; iz++) {
      const bx = BLOCK_CENTERS[ix];
      const bz = BLOCK_CENTERS[iz];
      const cfg = getBlockConfig(bx, bz);
      blocks.push({
        id: `block_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: cfg.type,
        district: cfg.district,
        label: cfg.label,
      });

      // Corner streetlamps along sidewalks
      const lampOffset = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      const lampCorners: Array<[number, number, number]> = [
        [bx - lampOffset, bz - lampOffset, Math.PI * 0.25],
        [bx + lampOffset, bz + lampOffset, -Math.PI * 0.75],
      ];
      for (const [lx, lz, rotY] of lampCorners) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY });
        pushCollider(colliders, `lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (cfg.type === 'downtown_tower' && bx === -63 && bz === -63) {
        // Liberty West Grand Hotel (8F) + Liberty Plaza Office (4F)
        addCityBuilding(
          {
            id: 'c1_liberty_grand_hotel',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 31,
            style: 'skyscraper',
            primaryColor: 0xe8e4dc,
            accentColor: 0x0f766e,
            hasSetback: true,
          },
          { name: 'Liberty Grand Hotel & Suites', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c1_liberty_plaza_office',
            x: bx + 6.8,
            z: bz + 4.5,
            width: 9.2,
            depth: 11.5,
            height: 16.5,
            style: 'office',
            primaryColor: 0xd0d8e2,
            accentColor: 0x2563eb,
          },
          { name: 'Liberty Plaza Business Center', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (cfg.type === 'downtown_tower' && bx === 21 && bz === -63) {
        // MENARA BURJ NUSANTARA (World's Tallest Megatall Tower, 152m body + 36m spire = 188m total)
        buildings.push({
          id: 'burj_nusantara',
          x: bx,
          z: bz,
          width: 19.6,
          depth: 19.6,
          height: 152,
          style: 'megatall_burj',
          primaryColor: 0xdbeafe,
          accentColor: 0x38bdf8,
          hasSetback: true,
          hasSpire: true,
        });
        pushCollider(
          colliders,
          'burj_nusantara',
          bx,
          bz,
          19.6,
          19.6,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 152,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_burj_nusantara',
          buildingId: 'burj_nusantara',
          name: 'Menara Burj Nusantara',
          category: 'business',
          subtype: 'corporate',
          doorX: bx,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz + 9.8,
          yaw: 0,
          width: 2.8,
          height: 3.1,
          doorStyle: 'glass_double',
          accentColor: 0x38bdf8,
        });
        fountains.push(
          { x: bx - 7.6, y: SIDEWALK_HEIGHT, z: bz + 12.8, radius: 1.85 },
          { x: bx + 7.6, y: SIDEWALK_HEIGHT, z: bz + 12.8, radius: 1.85 },
        );
        pushCollider(colliders, 'burj_fount_w', bx - 7.6, bz + 12.8, 3.7, 3.7, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
        pushCollider(colliders, 'burj_fount_e', bx + 7.6, bz + 12.8, 3.7, 3.7, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
        for (const [px, pz, tag] of [
          [bx - 11.2, bz + 6.5, 'sw'],
          [bx + 11.2, bz + 6.5, 'se'],
          [bx - 11.2, bz - 10.5, 'nw'],
          [bx + 11.2, bz - 10.5, 'ne'],
        ] as const) {
          trees.push({ x: px, y: SIDEWALK_HEIGHT, z: pz, scale: 1.16, tint: 0x34824f, kind: 'palm' });
          pushCollider(colliders, `burj_palm_${tag}`, px, pz, 0.85, 0.85, 0, 5.2, 'prop', false);
        }
      } else if (cfg.type === 'downtown_tower') {
        // CITY TOWER (22-story tallest skyscraper) + Office Wing + Civic Fountain Plaza
        buildings.push({
          id: 'freedom_tower',
          x: bx - 4.5,
          z: bz - 4.5,
          width: 14,
          depth: 14,
          height: 76,
          style: 'skyscraper',
          primaryColor: 0xdbe3eb,
          accentColor: 0x315f80,
          hasSetback: false,
          hasSpire: true,
        });
        pushCollider(
          colliders,
          'freedom_tower',
          bx - 4.5,
          bz - 4.5,
          14,
          14,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 76,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_freedom_tower',
          buildingId: 'freedom_tower',
          name: 'CITY TOWER',
          category: 'business',
          subtype: 'corporate',
          doorX: bx - 4.5,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 4.5 + 7.0,
          yaw: 0,
          width: 2.2,
          height: 2.8,
          doorStyle: 'glass_double',
          accentColor: 0x315f80,
        });

        buildings.push({
          id: 'civic_office_east',
          x: bx + 8.0,
          z: bz - 6.0,
          width: 8.5,
          depth: 11,
          height: 24,
          style: 'office',
          primaryColor: 0xbcc8d4,
          accentColor: 0x2c4863,
        });
        pushCollider(
          colliders,
          'civic_office_east',
          bx + 8.0,
          bz - 6.0,
          8.5,
          11,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 24,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_civic_office_east',
          buildingId: 'civic_office_east',
          name: 'Civic Center Offices',
          category: 'business',
          subtype: 'office',
          doorX: bx + 8.0,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 6.0 + 5.5,
          yaw: 0,
          width: 2.0,
          height: 2.6,
          doorStyle: 'glass_double',
          accentColor: 0x2c4863,
        });

        fountains.push({ x: bx + 6.5, y: SIDEWALK_HEIGHT, z: bz + 6.5, radius: 3.0 });
        pushCollider(
          colliders,
          'downtown_fountain',
          bx + 6.5,
          bz + 6.5,
          6.0,
          6.0,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 1.1,
          'prop',
          false,
        );

        benches.push({ x: bx + 6.5, y: SIDEWALK_HEIGHT, z: bz + 1.4, rotY: 0 });
        pushCollider(colliders, 'dt_bench_1', bx + 6.5, bz + 1.4, 2.1, 0.75, 0, 0.9, 'prop', false, true);
        trees.push({ x: bx - 8.5, y: SIDEWALK_HEIGHT, z: bz + 8.5, scale: 1.0, tint: 0x3e7d48, kind: 'deciduous' });
        pushCollider(colliders, 'dt_tree_1', bx - 8.5, bz + 8.5, 0.85, 0.85, 0, 4.5, 'prop', false);
      } else if (cfg.type === 'downtown_mall') {
        // Freedom Grand Shopping Mall + Mall Parking Bays
        buildings.push({
          id: 'freedom_mall',
          x: bx,
          z: bz - 4.0,
          width: 22,
          depth: 14,
          height: 11.5,
          style: 'mall',
          primaryColor: 0xe6dcd0,
          accentColor: 0x2f5a78,
          hasAwning: true,
        });
        pushCollider(
          colliders,
          'freedom_mall',
          bx,
          bz - 4.0,
          22,
          14,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 11.5,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_freedom_mall',
          buildingId: 'freedom_mall',
          name: 'Freedom Grand Mall',
          category: 'commercial',
          subtype: 'mall',
          doorX: bx,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 4.0 + 7.0,
          yaw: 0,
          width: 2.6,
          height: 2.8,
          doorStyle: 'glass_double',
          accentColor: 0x2f5a78,
        });

        // Mall front parking lot (bz + 7.5) with varied showcase cars
        addParkedVehicle(parkedVehicles, colliders, 'mall_car_1', bx - 7.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sedan', 0xc94238);
        addParkedVehicle(parkedVehicles, colliders, 'mall_car_2', bx - 1.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0xef4444);
        addParkedVehicle(parkedVehicles, colliders, 'mall_car_3', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0x0284c7);
        trees.push({ x: bx + 10.2, y: SIDEWALK_HEIGHT, z: bz + 8.0, scale: 0.95, tint: 0x45864e, kind: 'deciduous' });
        pushCollider(colliders, 'mall_tree', bx + 10.2, bz + 8.0, 0.85, 0.85, 0, 4.5, 'prop', false);
      } else if (cfg.type === 'downtown_parking') {
        // Financial Tower + Open Multi-Bay Parking Lot
        const isLeft = bx < 0;
        const finId = `dt_fin_${ix}_${iz}`;
        const finX = isLeft ? bx - 5.8 : bx + 5.8;
        const finZ = bz - 2.0;
        const finH = isLeft ? 34 : 29;
        buildings.push({
          id: finId,
          x: finX,
          z: finZ,
          width: 11.5,
          depth: 17.0,
          height: finH,
          style: 'skyscraper',
          primaryColor: isLeft ? 0xc2cfd9 : 0xd3cec4,
          accentColor: 0x345570,
          hasSetback: true,
        });
        pushCollider(
          colliders,
          finId,
          finX,
          finZ,
          11.5,
          17.0,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + finH,
          'building',
          true,
        );
        entrances.push({
          id: `ent_${finId}`,
          buildingId: finId,
          name: isLeft ? 'Meridian Finance Tower' : 'Vanguard Capital Plaza',
          category: 'business',
          subtype: isLeft ? 'corporate' : 'office',
          doorX: finX,
          doorY: SIDEWALK_HEIGHT,
          doorZ: finZ + 8.5,
          yaw: 0,
          width: 2.1,
          height: 2.7,
          doorStyle: 'glass_double',
          accentColor: 0x345570,
        });

        // Open parking lot side with parked cars + transit coach
        const lotX = isLeft ? bx + 6.5 : bx - 6.5;
        addParkedVehicle(parkedVehicles, colliders, `lot_car_a_${ix}`, lotX, SIDEWALK_HEIGHT, bz - 6.5, Math.PI * 0.5, 'classic', 0x3b6991);
        addParkedVehicle(parkedVehicles, colliders, `lot_car_b_${ix}`, lotX, SIDEWALK_HEIGHT, bz + 0.2, Math.PI * 0.5, 'offroad', 0xd97706);
        addParkedVehicle(parkedVehicles, colliders, `lot_car_c_${ix}`, lotX, SIDEWALK_HEIGHT, bz + 6.8, Math.PI * 0.5, 'bus', 0xd97706);
      } else if (cfg.type === 'industrial_factory') {
        // Industrial Manufacturing Plant + Logistics Warehouse
        buildings.push({
          id: 'ind_factory_main',
          x: bx - 4.8,
          z: bz - 3.5,
          width: 13.5,
          depth: 15.5,
          height: 9.5,
          style: 'factory',
          primaryColor: 0x8f8a82,
          accentColor: 0xb85b2c,
        });
        pushCollider(
          colliders,
          'ind_factory_main',
          bx - 4.8,
          bz - 3.5,
          13.5,
          15.5,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 13,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_ind_factory_main',
          buildingId: 'ind_factory_main',
          name: 'Apex Urban Factory',
          category: 'industrial',
          subtype: 'factory',
          doorX: bx - 4.8,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 3.5 + 7.75,
          yaw: 0,
          width: 2.2,
          height: 2.8,
          doorStyle: 'industrial',
          accentColor: 0xb85b2c,
        });

        buildings.push({
          id: 'ind_warehouse',
          x: bx + 6.8,
          z: bz + 3.5,
          width: 9.5,
          depth: 14.5,
          height: 7.5,
          style: 'warehouse',
          primaryColor: 0x737c85,
          accentColor: 0x45505c,
        });
        pushCollider(
          colliders,
          'ind_warehouse',
          bx + 6.8,
          bz + 3.5,
          9.5,
          14.5,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 7.5,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_ind_warehouse',
          buildingId: 'ind_warehouse',
          name: 'Metro Logistics Warehouse',
          category: 'industrial',
          subtype: 'warehouse',
          doorX: bx + 6.8,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz + 3.5 + 7.25,
          yaw: 0,
          width: 2.2,
          height: 2.8,
          doorStyle: 'industrial',
          accentColor: 0x45505c,
        });

        addParkedVehicle(parkedVehicles, colliders, 'ind_truck_1', bx - 5.2, SIDEWALK_HEIGHT, bz + 8.5, Math.PI * 0.5, 'truck', 0xd98a2b);
      } else if (cfg.type === 'industrial_port') {
        // Harbor Auto Workshop & Shipping Container Terminal
        buildings.push({
          id: 'port_warehouse',
          x: bx - 6.2,
          z: bz - 4.5,
          width: 10.5,
          depth: 13.0,
          height: 8.2,
          style: 'workshop',
          primaryColor: 0x6f7a85,
          accentColor: 0xc25929,
        });
        pushCollider(
          colliders,
          'port_warehouse',
          bx - 6.2,
          bz - 4.5,
          10.5,
          13.0,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 8.2,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_port_workshop',
          buildingId: 'port_warehouse',
          name: 'Harbor Auto Workshop',
          category: 'industrial',
          subtype: 'workshop',
          doorX: bx - 6.2,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 4.5 + 6.5,
          yaw: 0,
          width: 2.2,
          height: 2.8,
          doorStyle: 'industrial',
          accentColor: 0xc25929,
        });

        const contSpecs: Array<[number, number, number, number, number]> = [
          [bx + 5.8, SIDEWALK_HEIGHT, bz - 6.5, 0, 0xb83e32],
          [bx + 5.8, SIDEWALK_HEIGHT + 2.6, bz - 6.5, 0, 0x2c668f],
          [bx + 5.8, SIDEWALK_HEIGHT, bz + 0.8, 0, 0x3b7a52],
          [bx + 5.8, SIDEWALK_HEIGHT, bz + 7.5, Math.PI * 0.5, 0xd48b2c],
        ];
        contSpecs.forEach(([cx, cy, cz, rotY, color], cIdx) => {
          containers.push({ id: `cont_${cIdx}`, x: cx, y: cy, z: cz, rotY, color });
          if (cy < SIDEWALK_HEIGHT + 1) {
            const rot90 = Math.abs(Math.sin(rotY)) > 0.7;
            pushCollider(
              colliders,
              `cont_${cIdx}`,
              cx,
              cz,
              rot90 ? 6.0 : 2.5,
              rot90 ? 2.5 : 6.0,
              SIDEWALK_HEIGHT,
              SIDEWALK_HEIGHT + 5.2,
              'container',
              true,
            );
          }
        });

        addParkedVehicle(parkedVehicles, colliders, 'port_truck_1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.2, 0, 'truck', 0x3b6285);
      } else if (cfg.type === 'coastal_restaurants') {
        // Beachfront Seafood Restaurant & Café Terrace
        buildings.push({
          id: 'coastal_bistro',
          x: bx - 4.2,
          z: bz - 4.0,
          width: 12.5,
          depth: 11.5,
          height: 6.8,
          style: 'restaurant',
          primaryColor: 0xf0e4d1,
          accentColor: 0x267a8a,
          hasAwning: true,
        });
        pushCollider(
          colliders,
          'coastal_bistro',
          bx - 4.2,
          bz - 4.0,
          12.5,
          11.5,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 6.8,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_coastal_bistro',
          buildingId: 'coastal_bistro',
          name: 'Coastal Seafood Bistro',
          category: 'commercial',
          subtype: 'restaurant',
          doorX: bx - 4.2,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 4.0 + 5.75,
          yaw: 0,
          width: 1.9,
          height: 2.5,
          doorStyle: 'glass_double',
          accentColor: 0x267a8a,
        });

        buildings.push({
          id: 'coastal_cafe',
          x: bx + 6.8,
          z: bz + 4.8,
          width: 9.2,
          depth: 9.5,
          height: 5.5,
          style: 'restaurant',
          primaryColor: 0xebd6c3,
          accentColor: 0xc95e3a,
          hasAwning: true,
        });
        pushCollider(
          colliders,
          'coastal_cafe',
          bx + 6.8,
          bz + 4.8,
          9.2,
          9.5,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 5.5,
          'building',
          true,
        );
        entrances.push({
          id: 'ent_coastal_cafe',
          buildingId: 'coastal_cafe',
          name: 'Sunburst Artisan Cafe',
          category: 'commercial',
          subtype: 'cafe',
          doorX: bx + 6.8,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz + 4.8 + 4.75,
          yaw: 0,
          width: 1.7,
          height: 2.45,
          doorStyle: 'storefront',
          accentColor: 0xc95e3a,
        });

        benches.push({ x: bx + 6.5, y: SIDEWALK_HEIGHT, z: bz - 6.0, rotY: -Math.PI * 0.5 });
        pushCollider(colliders, 'coast_bench_1', bx + 6.5, bz - 6.0, 0.75, 2.1, 0, 0.9, 'prop', false);
        addParkedVehicle(parkedVehicles, colliders, 'coast_suv_1', bx - 5.8, SIDEWALK_HEIGHT, bz + 7.5, Math.PI * 0.5, 'suv', 0x337b8c);
        trees.push({ x: bx + 9.5, y: SIDEWALK_HEIGHT, z: bz - 9.2, scale: 1.05, tint: 0x4b9452, kind: 'palm' });
        trees.push({ x: bx - 10.0, y: SIDEWALK_HEIGHT, z: bz + 9.5, scale: 1.1, tint: 0x4b9452, kind: 'palm' });
        pushCollider(colliders, 'coast_palm_1', bx + 9.5, bz - 9.2, 0.75, 0.75, 0, 5.0, 'prop', false);
        pushCollider(colliders, 'coast_palm_2', bx - 10.0, bz + 9.5, 0.75, 0.75, 0, 5.0, 'prop', false);
      } else if (cfg.type === 'coastal_resort') {
        const isSpawnBlock = bx === 21 && bz === 21;
        if (isSpawnBlock) {
          // Urban Mart Convenience Store directly facing City Avenue & Player Spawn (0, 16)
          buildings.push({
            id: 'urban_mart',
            x: 13.5,
            z: 16.0,
            width: 7.4,
            depth: 8.4,
            height: 4.8,
            style: 'store',
            primaryColor: 0xf4efe7,
            accentColor: 0x16a34a,
            hasAwning: true,
          });
          pushCollider(
            colliders,
            'urban_mart',
            13.5,
            16.0,
            7.4,
            8.4,
            SIDEWALK_HEIGHT,
            SIDEWALK_HEIGHT + 4.8,
            'building',
            true,
          );
          entrances.push({
            id: 'ent_urban_mart',
            buildingId: 'urban_mart',
            name: 'Urban Mart',
            category: 'commercial',
            subtype: 'convenience_store',
            doorX: 13.5 - 3.7,
            doorY: SIDEWALK_HEIGHT,
            doorZ: 16.0,
            yaw: -Math.PI * 0.5,
            width: 1.85,
            height: 2.45,
            doorStyle: 'storefront',
            accentColor: 0x16a34a,
          });

          // CITY REWARD CENTER: Physical 3D Knowledge Points (KP) Reward & Customization Shop
          buildings.push({
            id: 'city_reward_center',
            x: 13.5,
            z: 28.8,
            width: 8.0,
            depth: 8.2,
            height: 6.8,
            style: 'reward_center',
            primaryColor: 0x1e293b,
            accentColor: 0xf59e0b,
            hasAwning: true,
          });
          pushCollider(
            colliders,
            'city_reward_center',
            13.5,
            28.8,
            8.0,
            8.2,
            SIDEWALK_HEIGHT,
            SIDEWALK_HEIGHT + 6.8,
            'building',
            true,
          );
          entrances.push({
            id: 'ent_city_reward_center',
            buildingId: 'city_reward_center',
            name: 'CITY REWARD CENTER',
            category: 'commercial',
            subtype: 'reward_shop',
            doorX: 13.5 - 4.0,
            doorY: SIDEWALK_HEIGHT,
            doorZ: 28.8,
            yaw: -Math.PI * 0.5,
            width: 2.1,
            height: 2.6,
            doorStyle: 'glass_double',
            accentColor: 0xf59e0b,
          });
        }

        // Coastal Tourist Pavilion / Resort Restaurant
        const rx = isSpawnBlock ? bx + 5.8 : bx - 4.5;
        const rz = isSpawnBlock ? bz - 3.5 : bz - 3.5;
        const rw = isSpawnBlock ? 11.5 : 12.5;
        const rd = isSpawnBlock ? 11.5 : 12.0;
        const rh = bx === 63 ? 9.5 : 13.5;
        const resortId = `resort_${ix}_${iz}`;
        buildings.push({
          id: resortId,
          x: rx,
          z: rz,
          width: rw,
          depth: rd,
          height: rh,
          style: 'restaurant',
          primaryColor: 0xf2e7d8,
          accentColor: 0x2c7f8c,
          hasAwning: true,
        });
        pushCollider(
          colliders,
          resortId,
          rx,
          rz,
          rw,
          rd,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + rh,
          'building',
          true,
        );
        const resortNames: Record<string, string> = {
          resort_2_2: 'Coral Bay Grill',
          resort_2_3: 'Sunset Pier Bistro',
          resort_3_3: 'Horizon Ocean Lounge',
        };
        entrances.push({
          id: `ent_${resortId}`,
          buildingId: resortId,
          name: resortNames[resortId] || 'Coastal Pavilion Restaurant',
          category: 'commercial',
          subtype: 'restaurant',
          doorX: rx,
          doorY: SIDEWALK_HEIGHT,
          doorZ: rz + rd * 0.5,
          yaw: 0,
          width: 1.9,
          height: 2.5,
          doorStyle: 'glass_double',
          accentColor: 0x2c7f8c,
        });

        const benchX = isSpawnBlock ? bx - 1.5 : bx + 6.5;
        const benchZ = isSpawnBlock ? bz + 5.8 : bz + 6.0;
        benches.push({ x: benchX, y: SIDEWALK_HEIGHT, z: benchZ, rotY: 0 });
        pushCollider(colliders, `res_bench_${ix}_${iz}`, benchX, benchZ, 2.1, 0.75, 0, 0.9, 'prop', false);

        const palmAx = bx + 7.5;
        const palmAz = isSpawnBlock ? bz - 12.5 : bz - 7.5;
        const palmBx = isSpawnBlock ? 22.0 : bx - 8.5;
        const palmBz = isSpawnBlock ? 32.5 : bz + 7.8;
        trees.push({ x: palmAx, y: SIDEWALK_HEIGHT, z: palmAz, scale: 1.08, tint: 0x4c9652, kind: 'palm' });
        trees.push({ x: palmBx, y: SIDEWALK_HEIGHT, z: palmBz, scale: 0.98, tint: 0x458c4c, kind: 'palm' });
        pushCollider(colliders, `coast_palm_a_${ix}_${iz}`, palmAx, palmAz, 0.75, 0.75, 0, 5.0, 'prop', false);
        pushCollider(colliders, `coast_palm_b_${ix}_${iz}`, palmBx, palmBz, 0.75, 0.75, 0, 5.0, 'prop', false);
      } else if (cfg.type === 'residential_park') {
        // Emerald Neighborhood Park
        fountains.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz, radius: 3.5 });
        pushCollider(
          colliders,
          'emerald_fountain',
          bx,
          bz,
          7.0,
          7.0,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 1.1,
          'prop',
          false,
        );

        const benchOffsets: Array<[number, number, number]> = [
          [0, -6.2, 0],
          [0, 6.2, Math.PI],
          [-6.2, 0, Math.PI * 0.5],
          [6.2, 0, -Math.PI * 0.5],
        ];
        benchOffsets.forEach(([ox, oz, rotY], bIdx) => {
          benches.push({ x: bx + ox, y: SIDEWALK_HEIGHT, z: bz + oz, rotY });
          const rot90 = Math.abs(Math.sin(rotY)) > 0.5;
          pushCollider(colliders, `park_b_${bIdx}`, bx + ox, bz + oz, rot90 ? 0.75 : 2.1, rot90 ? 2.1 : 0.75, 0, 0.9, 'prop', false);
        });

        const treeOffsets: Array<[number, number, number, number]> = [
          [-9.5, -9.5, 1.12, 0x3b7a45],
          [9.5, -9.5, 0.98, 0x498f52],
          [-9.5, 9.5, 1.05, 0x356e3e],
          [9.5, 9.5, 1.14, 0x4b9256],
          [-10.2, 0, 0.94, 0x3f8249],
          [10.2, 0, 1.04, 0x458750],
        ];
        treeOffsets.forEach(([ox, oz, scale, tint], tIdx) => {
          trees.push({ x: bx + ox, y: SIDEWALK_HEIGHT, z: bz + oz, scale, tint, kind: 'deciduous' });
          pushCollider(colliders, `park_t_${tIdx}`, bx + ox, bz + oz, 0.9, 0.9, 0, 4.8, 'prop', false);
        });
      } else if (cfg.type === 'residential_apartments') {
        // Multi-Story Urban Apartments with Balconies & Courtyard (5F at (-21, 63), 3F at (-63, -21))
        const aptColor = bx < -40 ? 0xc7896b : 0xd6cbb8;
        const aptHeight = bx < -40 ? 15.5 : 20.0;
        buildings.push({
          id: `apt_a_${ix}_${iz}`,
          x: bx - 5.2,
          z: bz - 3.5,
          width: 11.5,
          depth: 13.5,
          height: aptHeight,
          style: 'apartment',
          primaryColor: aptColor,
          accentColor: 0x4b5c6b,
          hasAwning: true,
        });
        pushCollider(
          colliders,
          `apt_a_${ix}_${iz}`,
          bx - 5.2,
          bz - 3.5,
          11.5,
          13.5,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + aptHeight,
          'building',
          true,
        );
        entrances.push({
          id: `ent_apt_a_${ix}_${iz}`,
          buildingId: `apt_a_${ix}_${iz}`,
          name: bx < -40 ? 'Westside Lofts' : 'Parkview Apartments',
          category: 'residential',
          subtype: 'apartment',
          doorX: bx - 5.2,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz - 3.5 + 6.75,
          yaw: 0,
          width: 1.9,
          height: 2.5,
          doorStyle: 'glass_double',
          accentColor: 0x4b5c6b,
        });

        buildings.push({
          id: `apt_b_${ix}_${iz}`,
          x: bx + 6.5,
          z: bz + 4.5,
          width: 10.0,
          depth: 11.5,
          height: 12.5,
          style: 'apartment',
          primaryColor: 0xcfd6db,
          accentColor: 0x5c4a3e,
        });
        pushCollider(
          colliders,
          `apt_b_${ix}_${iz}`,
          bx + 6.5,
          bz + 4.5,
          10.0,
          11.5,
          SIDEWALK_HEIGHT,
          SIDEWALK_HEIGHT + 12.5,
          'building',
          true,
        );
        entrances.push({
          id: `ent_apt_b_${ix}_${iz}`,
          buildingId: `apt_b_${ix}_${iz}`,
          name: bx < -40 ? 'Metro Residence Suites' : 'Sunrise Terrace Flats',
          category: 'residential',
          subtype: 'apartment',
          doorX: bx + 6.5,
          doorY: SIDEWALK_HEIGHT,
          doorZ: bz + 4.5 + 5.75,
          yaw: 0,
          width: 1.85,
          height: 2.45,
          doorStyle: 'glass_double',
          accentColor: 0x5c4a3e,
        });

        benches.push({ x: bx - 5.2, y: SIDEWALK_HEIGHT, z: bz + 7.5, rotY: 0 });
        pushCollider(colliders, `apt_b_${ix}_${iz}`, bx - 5.2, bz + 7.5, 2.1, 0.75, 0, 0.9, 'prop', false);
        trees.push({ x: bx + 7.8, y: SIDEWALK_HEIGHT, z: bz - 7.5, scale: 1.0, tint: 0x44854d, kind: 'deciduous' });
        pushCollider(colliders, `apt_t_${ix}_${iz}`, bx + 7.8, bz - 7.5, 0.9, 0.9, 0, 4.6, 'prop', false);
      } else {
        // Residential Houses (Small single-floor cottages & 2-floor modern family homes)
        const houseColors = [0xe8dfd1, 0xd8c7b2, 0xcfd9df, 0xe5d3be];
        const roofColors = [0x753c32, 0x44535e, 0x5c4738, 0x3b4d45];
        const subOffsets: Array<[number, number, number]> = [
          [-6.2, -6.2, 0],
          [6.2, -6.2, 0],
          [-6.2, 6.2, Math.PI],
          [6.2, 6.2, Math.PI],
        ];
        subOffsets.forEach(([ox, oz, facing], hIdx) => {
          const cIdx = (ix + iz + hIdx) % houseColors.length;
          const isModern = hIdx % 2 === 1;
          const wh = isModern ? 4.8 : 4.2;
          const houseId = `house_${ix}_${iz}_${hIdx}`;
          const hx = bx + ox;
          const hz = bz + oz;
          houses.push({
            id: houseId,
            x: hx,
            z: hz,
            width: 7.4,
            depth: 6.8,
            wallHeight: wh,
            roofHeight: 2.35,
            facing,
            wallColor: houseColors[cIdx],
            roofColor: roofColors[cIdx],
            trimColor: 0xf4f1ea,
          });
          pushCollider(
            colliders,
            houseId,
            hx,
            hz,
            7.4,
            6.8,
            SIDEWALK_HEIGHT,
            SIDEWALK_HEIGHT + wh + 2.35,
            'house',
            true,
          );
          const outwardYaw = facing === 0 ? Math.PI : 0;
          const doorZOffset = facing === 0 ? -3.4 : 3.4;
          entrances.push({
            id: `ent_${houseId}`,
            buildingId: houseId,
            name: isModern ? 'Modern Family House' : 'Cozy Cottage Home',
            category: 'residential',
            subtype: isModern ? 'modern_house' : 'small_house',
            doorX: hx,
            doorY: SIDEWALK_HEIGHT,
            doorZ: hz + doorZOffset,
            yaw: outwardYaw,
            width: 1.1,
            height: 2.25,
            doorStyle: 'wood',
            accentColor: roofColors[cIdx],
          });
        });
        trees.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz, scale: 1.06, tint: 0x43834c, kind: 'deciduous' });
        pushCollider(colliders, `res_tree_${ix}_${iz}`, bx, bz, 0.9, 0.9, 0, 4.8, 'prop', false);
      }
    }
  }

  // Coastal Boulevard Palms, Streetlamps & Beach Umbrellas / Pier Railings (x = 91..95)
  for (let z = -2; z <= 82; z += 18) {
    if (Math.abs(z) > 8) {
      lamps.push({ x: 92.2, y: SIDEWALK_HEIGHT, z, rotY: -Math.PI * 0.5 });
      pushCollider(colliders, `coast_lamp_${z}`, 92.2, z, 0.4, 0.4, 0, 5.0, 'prop', false);
    }
    const palmZ = z + 7;
    if (Math.abs(palmZ) > 8.5 && Math.abs(palmZ - 42) > 5.5 && palmZ <= 90) {
      trees.push({ x: 91.5, y: SIDEWALK_HEIGHT, z: palmZ, scale: 1.08, tint: 0x4a9452, kind: 'palm' });
      pushCollider(colliders, `prom_palm_${z}`, 91.5, palmZ, 0.75, 0.75, 0, 5.0, 'prop', false);
    }
  }

  // Harbor Industrial Wharf Streetlamps (x = 91.5, z = -71.5, -50, -14; clear of Geo Bridge corridor z=-80 and Ferry Terminal z=-25..-17)
  for (const z of [-71.5, -50, -14]) {
    lamps.push({ x: 91.5, y: SIDEWALK_HEIGHT, z, rotY: -Math.PI * 0.5 });
    pushCollider(colliders, `port_lamp_${z}`, 91.5, z, 0.4, 0.4, 0, 5.0, 'prop', false);
  }

  // Traffic Signs at major intersections & highway directional gantries
  const signSpots: Array<{
    x: number;
    z: number;
    rotY: number;
    kind: TrafficSignSpec['kind'];
    speedLimit?: number;
    label?: string;
    sublabel?: string;
  }> = [
    { x: -6.2, z: 6.2, rotY: Math.PI, kind: 'stop', label: 'STOP' },
    { x: 6.2, z: -6.2, rotY: 0, kind: 'crosswalk', label: 'ZEBRA CROSS' },
    { x: -6.2, z: -35.8, rotY: 0, kind: 'speed', speedLimit: 40 },
    { x: 35.8, z: -6.2, rotY: -Math.PI * 0.5, kind: 'crosswalk', label: 'ZEBRA CROSS' },
    { x: 35.8, z: 48.2, rotY: Math.PI * 0.5, kind: 'stop', label: 'STOP' },
    { x: 77.8, z: 6.2, rotY: -Math.PI * 0.5, kind: 'speed', speedLimit: 60 },
    { x: 77.8, z: -35.8, rotY: -Math.PI * 0.5, kind: 'stop', label: 'STOP' },
    { x: -35.8, z: 35.8, rotY: 0, kind: 'crosswalk', label: 'ZEBRA CROSS' },
    // Intercity & Bridge Highway Directional Gantries (span 11.1m across 10m road, posts on sidewalks)
    {
      x: 0,
      z: -62.0,
      rotY: 0,
      kind: 'highway_dir',
      label: '↑ BURJ NUSANTARA · FREEDOM MALL',
      sublabel: '← BANDARA LBY · KOTA JAYAKARTA | EMERALD BAY →',
    },
    {
      x: -326,
      z: 68.0,
      rotY: 0,
      kind: 'highway_dir',
      label: '↓ PULAU CENDEKIA & PERTAHANAN',
      sublabel: '← PANGKALAN MILITER | SEKOLAH & UNIVERSITAS →',
    },
    // Pulau Cendekia & Pertahanan Road Signs (Military Zone & School/Campus Zone)
    {
      x: -331.8,
      z: 161.2,
      rotY: Math.PI * 0.5,
      kind: 'military_zone',
      label: 'MARKAS GARUDA',
      sublabel: 'KENDARAAN MILITER',
    },
    {
      x: -331.8,
      z: 196.2,
      rotY: Math.PI * 0.5,
      kind: 'military_zone',
      label: 'AREA TERBATAS',
      sublabel: 'BATAS 30 KM/J',
    },
    {
      x: -320.2,
      z: 161.2,
      rotY: -Math.PI * 0.5,
      kind: 'school_zone',
      label: 'SD·SMP·SMA',
      sublabel: 'MAKS 30 KM/J',
    },
    {
      x: -320.2,
      z: 196.2,
      rotY: -Math.PI * 0.5,
      kind: 'school_zone',
      label: 'UNIVERSITAS',
      sublabel: 'ZONA KAMPUS',
    },
    { x: -331.8, z: 149.2, rotY: 0, kind: 'speed', speedLimit: 40 },
    { x: -320.2, z: 149.2, rotY: Math.PI, kind: 'crosswalk', label: 'ZEBRA CROSS' },
    { x: -293.8, z: 184.2, rotY: -Math.PI * 0.5, kind: 'stop', label: 'STOP' },
    { x: -358.2, z: 219.2, rotY: Math.PI * 0.5, kind: 'stop', label: 'STOP' },
    // Liberty SW & Pulau Cendekia Directional Gantries guiding to Zoo & Underwater Oceanarium
    {
      x: -84,
      z: 66.0,
      rotY: 0,
      kind: 'highway_dir',
      label: '↓ KEBUN BINATANG & OSEANARIUM BAWAH LAUT',
      sublabel: 'AKSES OVERPASS SATWA DI BELOKAN KANAN (Z=82)',
    },
    {
      x: -288,
      z: 147.0,
      rotY: 0,
      kind: 'highway_dir',
      label: '↑ KEBUN BINATANG & OSEANARIUM →',
      sublabel: 'JEMBATAN PEJALAN KAKI TIMUR KE TAMAN MARGASATWA',
    },
    {
      x: 84,
      z: -66.0,
      rotY: 0,
      kind: 'highway_dir',
      label: '→ GERBANG DESA BAWAH TANAH TRADISIONAL',
      sublabel: 'JEMBATAN UTARA Z=-80 KE KATROL DESA (-168M · 8 KOTA)',
    },
    {
      x: 42,
      z: 74.0,
      rotY: 0,
      kind: 'highway_dir',
      label: '↓ KOTA BAWAH LAUT SAMUDRA NUSANTARA',
      sublabel: 'JEMBATAN OVERPASS X=42 KE LIFT BATISFER (-232M)',
    },
    {
      x: 42,
      z: 522.0,
      rotY: -Math.PI * 0.5,
      kind: 'highway_dir',
      label: '→ KOSMODROM NUSANTARA (LANDASAN ROKET)',
      sublabel: 'JEMBATAN TIMUR MINANG KE PELUNCURAN ANTARIKSA (440M)',
    },
  ];
  signSpots.forEach((sp, i) => {
    const sy = isOnNewCivicMilitaryIsland(sp.x, sp.z) ? NEW_CIVIC_MILITARY_ISLAND.groundY : SIDEWALK_HEIGHT;
    trafficSigns.push({
      x: sp.x,
      y: sy,
      z: sp.z,
      rotY: sp.rotY,
      kind: sp.kind,
      speedLimit: sp.speedLimit,
      label: sp.label,
      sublabel: sp.sublabel,
    });
    if (sp.kind === 'highway_dir') {
      // Overhead beam only blocks above 4.3m so vehicles pass underneath freely; side posts on sidewalks
      pushCollider(colliders, `tsign_${i}_beam`, sp.x, sp.z, 11.4, 0.45, 4.3, 6.2, 'prop', false);
      pushCollider(colliders, `tsign_${i}_pl`, sp.x - 5.55, sp.z, 0.35, 0.35, 0, 5.2, 'prop', false);
      pushCollider(colliders, `tsign_${i}_pr`, sp.x + 5.55, sp.z, 0.35, 0.35, 0, 5.2, 'prop', false);
    } else {
      pushCollider(colliders, `tsign_${i}`, sp.x, sp.z, 0.3, 0.3, 0, 3.0, 'prop', false);
    }
  });

  // Harbor Wharf Containers on dock (x = 96, z = -68, -50)
  containers.push({ id: 'wharf_cont_1', x: 97.5, y: SIDEWALK_HEIGHT, z: -64, rotY: 0, color: 0xc24938 });
  pushCollider(colliders, 'wharf_cont_1', 97.5, -64, 2.5, 6.0, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 2.6, 'container', true);
  containers.push({ id: 'wharf_cont_2', x: 97.5, y: SIDEWALK_HEIGHT, z: -52, rotY: 0, color: 0x2f6c96 });
  pushCollider(colliders, 'wharf_cont_2', 97.5, -52, 2.5, 6.0, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 2.6, 'container', true);

  // Minimap Important Location Markers
  const landmarks: LandmarkPin[] = [
    { id: 'lm_burj', label: 'Menara Burj Nusantara (172m)', shortCode: 'BN', district: 'downtown', x: 21, z: -63, color: '#38bdf8' },
    { id: 'lm_tower', label: 'CITY TOWER', shortCode: 'CT', district: 'downtown', x: -25.5, z: -25.5, color: '#f59e0b' },
    { id: 'lm_reward_center', label: 'CITY REWARD CENTER', shortCode: 'RC', district: 'coastal', x: 13.5, z: 28.8, color: '#fbbf24' },
    { id: 'lm_mall', label: 'Grand Mall & Parking', shortCode: 'M', district: 'downtown', x: 21, z: -21, color: '#38bdf8' },
    { id: 'lm_park', label: 'Emerald Park', shortCode: 'P', district: 'residential', x: -21, z: 21, color: '#34d399' },
    { id: 'lm_port', label: 'Harbor Port', shortCode: 'H', district: 'industrial', x: 74, z: -32, color: '#fb923c' },
    { id: 'lm_beach', label: 'Coastal Pier & Beach', shortCode: 'B', district: 'coastal', x: 102, z: 42, color: '#22d3ee' },
    { id: 'lm_airport', label: 'City Airport', shortCode: 'AP', district: 'downtown', x: -92, z: -92, color: '#a78bfa' },
  ];

  // Physical Rooftops (6 climbable & interior-accessible 3D rooftop decks)
  const addPerimeterRailings = (
    idPrefix: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    y: number,
    gap?: { side: 'n' | 's' | 'e' | 'w'; center: number; halfWidth: number },
  ) => {
    const h = 1.15;
    const t = 0.24;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const w = maxX - minX;
    const d = maxZ - minZ;

    const addSegmentedH = (side: 'n' | 's', zPos: number) => {
      if (gap && gap.side === side) {
        const leftW = gap.center - gap.halfWidth - minX;
        if (leftW > 0.4) {
          pushCollider(colliders, `${idPrefix}_${side}1`, minX + leftW * 0.5, zPos, leftW, t, y, y + h, 'barrier', false);
        }
        const rightW = maxX - (gap.center + gap.halfWidth);
        if (rightW > 0.4) {
          pushCollider(colliders, `${idPrefix}_${side}2`, maxX - rightW * 0.5, zPos, rightW, t, y, y + h, 'barrier', false);
        }
      } else {
        pushCollider(colliders, `${idPrefix}_${side}`, cx, zPos, w, t, y, y + h, 'barrier', false);
      }
    };
    const addSegmentedV = (side: 'w' | 'e', xPos: number) => {
      if (gap && gap.side === side) {
        const topD = gap.center - gap.halfWidth - minZ;
        if (topD > 0.4) {
          pushCollider(colliders, `${idPrefix}_${side}1`, xPos, minZ + topD * 0.5, t, topD, y, y + h, 'barrier', false);
        }
        const botD = maxZ - (gap.center + gap.halfWidth);
        if (botD > 0.4) {
          pushCollider(colliders, `${idPrefix}_${side}2`, xPos, maxZ - botD * 0.5, t, botD, y, y + h, 'barrier', false);
        }
      } else {
        pushCollider(colliders, `${idPrefix}_${side}`, xPos, cz, t, d, y, y + h, 'barrier', false);
      }
    };

    addSegmentedH('n', minZ + t * 0.5);
    addSegmentedH('s', maxZ - t * 0.5);
    addSegmentedV('w', minX + t * 0.5);
    addSegmentedV('e', maxX - t * 0.5);
  };

  const rooftops: RooftopSpec[] = [
    {
      id: 'roof_burj_nusantara',
      buildingId: 'burj_nusantara',
      name: 'Menara Burj Nusantara Summit Skydeck',
      minX: 14.5,
      maxX: 27.5,
      minZ: -69.5,
      maxZ: -56.5,
      y: SIDEWALK_HEIGHT + 152,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 25.2, z: -66.8, yaw: 0, targetFloor: 38 },
      props: [
        { id: 'rt_bn_stair', kind: 'stairhouse', x: 25.2, z: -68.4, width: 3.0, depth: 2.4, height: 3.0, color: 0x0f172a },
        { id: 'rt_bn_tele1', kind: 'telescope', x: 21.0, z: -57.4, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_bn_tele2', kind: 'telescope', x: 15.4, z: -63.0, width: 0.7, depth: 0.7, height: 1.35, rotY: Math.PI * 0.5 },
        { id: 'rt_bn_bench1', kind: 'bench', x: 17.5, z: -58.2, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
        { id: 'rt_bn_planter1', kind: 'planter', x: 24.8, z: -58.2, width: 2.0, depth: 0.9, height: 0.75, vaultable: true, color: 0x10b981 },
      ],
    },
    {
      id: 'roof_freedom_tower',
      buildingId: 'freedom_tower',
      name: 'CITY TOWER Skydeck & Helipad',
      minX: -32.5,
      maxX: -18.5,
      minZ: -32.5,
      maxZ: -18.5,
      y: SIDEWALK_HEIGHT + 76,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -20.8, z: -28.6, yaw: 0, targetFloor: 22 },
      props: [
        { id: 'rt_ft_stair', kind: 'stairhouse', x: -20.8, z: -30.5, width: 3.4, depth: 3.0, height: 3.1, color: 0x334155 },
        { id: 'rt_ft_tele1', kind: 'telescope', x: -25.5, z: -19.5, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_ft_tele2', kind: 'telescope', x: -19.5, z: -23.0, width: 0.7, depth: 0.7, height: 1.35, rotY: -Math.PI * 0.5 },
        { id: 'rt_ft_planter1', kind: 'planter', x: -30.5, z: -20.5, width: 2.2, depth: 1.0, height: 0.75, vaultable: true, color: 0x10b981 },
        { id: 'rt_ft_bench1', kind: 'bench', x: -22.2, z: -20.2, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
        { id: 'rt_ft_hvac1', kind: 'hvac', x: -30.6, z: -30.6, width: 1.8, depth: 1.5, height: 0.9, vaultable: true },
      ],
    },
    {
      id: 'roof_civic_office',
      buildingId: 'civic_office_east',
      name: 'Civic Center Garden Terrace',
      minX: -17.25,
      maxX: -8.75,
      minZ: -32.5,
      maxZ: -21.5,
      y: SIDEWALK_HEIGHT + 24,
      theme: 'garden_terrace',
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -15.0, z: -29.2, yaw: 0, targetFloor: 2 },
      props: [
        { id: 'rt_co_stair', kind: 'stairhouse', x: -15.0, z: -30.8, width: 3.0, depth: 2.6, height: 2.9, color: 0x475569 },
        { id: 'rt_co_pergola', kind: 'pergola', x: -12.2, z: -25.0, width: 4.2, depth: 3.6, height: 2.7, color: 0x92400e },
        { id: 'rt_co_bench', kind: 'bench', x: -12.2, z: -25.0, width: 2.0, depth: 0.75, height: 0.85, rotY: 0, vaultable: true },
        { id: 'rt_co_tree1', kind: 'tree', x: -15.5, z: -23.0, width: 1.0, depth: 1.0, height: 3.4 },
        { id: 'rt_co_planter', kind: 'planter', x: -10.5, z: -22.8, width: 2.0, depth: 0.9, height: 0.75, vaultable: true, color: 0x22c55e },
        { id: 'rt_co_tele', kind: 'telescope', x: -13.0, z: -22.3, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
      ],
    },
    {
      id: 'roof_freedom_mall',
      buildingId: 'freedom_mall',
      name: 'Freedom Mall Sky Garden',
      minX: 10.0,
      maxX: 32.0,
      minZ: -32.0,
      maxZ: -18.0,
      y: SIDEWALK_HEIGHT + 11.5,
      theme: 'garden_terrace',
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 14.2, z: -29.0, yaw: 0, targetFloor: 2 },
      props: [
        { id: 'rt_fm_stair', kind: 'stairhouse', x: 14.2, z: -30.6, width: 3.2, depth: 2.8, height: 2.9, color: 0x334155 },
        { id: 'rt_fm_pergola', kind: 'pergola', x: 25.5, z: -25.0, width: 5.2, depth: 4.2, height: 2.8, color: 0x78350f },
        { id: 'rt_fm_tree1', kind: 'tree', x: 19.0, z: -21.0, width: 1.0, depth: 1.0, height: 3.6 },
        { id: 'rt_fm_tree2', kind: 'tree', x: 29.8, z: -20.5, width: 1.0, depth: 1.0, height: 3.4 },
        { id: 'rt_fm_planter1', kind: 'planter', x: 21.0, z: -25.0, width: 2.4, depth: 1.0, height: 0.75, vaultable: true, color: 0x16a34a },
        { id: 'rt_fm_hvac', kind: 'hvac', x: 29.5, z: -29.8, width: 2.0, depth: 1.6, height: 0.9, vaultable: true },
        { id: 'rt_fm_bench', kind: 'bench', x: 25.5, z: -25.0, width: 2.2, depth: 0.75, height: 0.85, rotY: 0, vaultable: true },
        { id: 'rt_fm_tele', kind: 'telescope', x: 21.0, z: -18.9, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
      ],
    },
    {
      id: 'roof_reward_center',
      buildingId: 'city_reward_center',
      name: 'Reward Center VIP Lookout',
      minX: 9.5,
      maxX: 17.5,
      minZ: 24.7,
      maxZ: 32.9,
      y: SIDEWALK_HEIGHT + 6.8,
      theme: 'lounge_deck',
      hasGarden: true,
      hasTelescopes: true,
      props: [
        { id: 'rt_rc_pergola', kind: 'pergola', x: 13.5, z: 27.2, width: 4.0, depth: 3.4, height: 2.6, color: 0xf59e0b },
        { id: 'rt_rc_bench', kind: 'bench', x: 13.5, z: 27.2, width: 2.0, depth: 0.75, height: 0.85, rotY: 0, vaultable: true },
        { id: 'rt_rc_planter', kind: 'planter', x: 11.2, z: 30.8, width: 1.8, depth: 0.9, height: 0.72, vaultable: true, color: 0x10b981 },
        { id: 'rt_rc_tele', kind: 'telescope', x: 15.8, z: 25.6, width: 0.7, depth: 0.7, height: 1.35, rotY: Math.PI },
      ],
    },
    {
      id: 'roof_ind_warehouse',
      buildingId: 'ind_warehouse',
      name: 'Logistics Warehouse Helipad',
      minX: 65.05,
      maxX: 74.55,
      minZ: -24.75,
      maxZ: -10.25,
      y: SIDEWALK_HEIGHT + 7.5,
      theme: 'industrial_helipad',
      hasHelipad: true,
      hasTelescopes: false,
      interiorAccessDoor: { x: 72.5, z: -21.8, yaw: 0, targetFloor: 2 },
      props: [
        { id: 'rt_iw_stair', kind: 'stairhouse', x: 72.5, z: -23.3, width: 2.8, depth: 2.4, height: 2.7, color: 0x475569 },
        { id: 'rt_iw_hvac1', kind: 'hvac', x: 67.2, z: -22.5, width: 1.9, depth: 1.5, height: 0.88, vaultable: true },
        { id: 'rt_iw_hvac2', kind: 'hvac', x: 67.2, z: -12.4, width: 1.9, depth: 1.5, height: 0.88, vaultable: true },
      ],
    },
    {
      id: 'roof_coral_resort',
      buildingId: 'resort_2_2',
      name: 'Coral Bay Ocean Lounge',
      minX: 21.05,
      maxX: 32.55,
      minZ: 11.75,
      maxZ: 23.25,
      y: SIDEWALK_HEIGHT + 13.5,
      theme: 'coastal_terrace',
      hasGarden: true,
      hasTelescopes: true,
      props: [
        { id: 'rt_cr_pergola', kind: 'pergola', x: 28.5, z: 17.0, width: 4.5, depth: 4.0, height: 2.7, color: 0x92400e },
        { id: 'rt_cr_bench', kind: 'bench', x: 28.5, z: 17.0, width: 2.0, depth: 0.75, height: 0.85, rotY: -Math.PI * 0.5, vaultable: true },
        { id: 'rt_cr_planter', kind: 'planter', x: 23.8, z: 21.2, width: 2.0, depth: 0.9, height: 0.72, vaultable: true, color: 0x10b981 },
        { id: 'rt_cr_tele', kind: 'telescope', x: 31.4, z: 17.5, width: 0.7, depth: 0.7, height: 1.35, rotY: -Math.PI * 0.5 },
      ],
    },
  ];

  const ladders: ExteriorLadderSpec[] = [
    {
      id: 'ladder_civic_office',
      buildingId: 'civic_office_east',
      label: 'Civic Center Roof Ladder',
      x: -8.75,
      z: -27.0,
      normalX: 1,
      normalZ: 0,
      climbYaw: Math.PI * 0.5,
      bottomY: SIDEWALK_HEIGHT,
      topY: SIDEWALK_HEIGHT + 24,
      topStepX: -9.85,
      topStepZ: -27.0,
    },
    {
      id: 'ladder_freedom_mall',
      buildingId: 'freedom_mall',
      label: 'Mall Sky Garden Ladder',
      x: 10.0,
      z: -25.0,
      normalX: -1,
      normalZ: 0,
      climbYaw: -Math.PI * 0.5,
      bottomY: SIDEWALK_HEIGHT,
      topY: SIDEWALK_HEIGHT + 11.5,
      topStepX: 11.1,
      topStepZ: -25.0,
    },
    {
      id: 'ladder_reward_center',
      buildingId: 'city_reward_center',
      label: 'VIP Lookout Ladder',
      x: 13.5,
      z: 32.9,
      normalX: 0,
      normalZ: 1,
      climbYaw: 0,
      bottomY: SIDEWALK_HEIGHT,
      topY: SIDEWALK_HEIGHT + 6.8,
      topStepX: 13.5,
      topStepZ: 31.8,
    },
    {
      id: 'ladder_ind_warehouse',
      buildingId: 'ind_warehouse',
      label: 'Warehouse Helipad Ladder',
      x: 65.05,
      z: -17.5,
      normalX: -1,
      normalZ: 0,
      climbYaw: -Math.PI * 0.5,
      bottomY: SIDEWALK_HEIGHT,
      topY: SIDEWALK_HEIGHT + 7.5,
      topStepX: 66.15,
      topStepZ: -17.5,
    },
    {
      id: 'ladder_coral_resort',
      buildingId: 'resort_2_2',
      label: 'Ocean Lounge Ladder',
      x: 26.8,
      z: 23.25,
      normalX: 0,
      normalZ: 1,
      climbYaw: 0,
      bottomY: SIDEWALK_HEIGHT,
      topY: SIDEWALK_HEIGHT + 13.5,
      topStepX: 26.8,
      topStepZ: 22.15,
    },
  ];

  const ladderGapByBuilding: Record<string, { side: 'n' | 's' | 'e' | 'w'; center: number; halfWidth: number }> = {
    civic_office_east: { side: 'e', center: -27.0, halfWidth: 0.75 },
    freedom_mall: { side: 'w', center: -25.0, halfWidth: 0.75 },
    city_reward_center: { side: 's', center: 13.5, halfWidth: 0.75 },
    ind_warehouse: { side: 'w', center: -17.5, halfWidth: 0.75 },
    resort_2_2: { side: 's', center: 26.8, halfWidth: 0.75 },
  };

  for (const roof of rooftops) {
    addPerimeterRailings(
      roof.id,
      roof.minX,
      roof.maxX,
      roof.minZ,
      roof.maxZ,
      roof.y,
      ladderGapByBuilding[roof.buildingId],
    );
    for (const prop of roof.props) {
      if (prop.kind === 'stairhouse' || prop.kind === 'planter' || prop.kind === 'bench' || prop.kind === 'hvac') {
        pushCollider(
          colliders,
          prop.id,
          prop.x,
          prop.z,
          prop.width,
          prop.depth,
          roof.y,
          roof.y + prop.height,
          prop.kind === 'stairhouse' ? 'building' : 'prop',
          prop.kind === 'stairhouse',
          Boolean(prop.vaultable),
        );
      }
    }
  }

  // Connected sidewalk loops for autonomous NPCs (clear center of 3m sidewalks)
  const npcLoops: NpcWaypointLoop[] = [
    // Downtown Plaza & Mall loop
    {
      id: 'loop_downtown_1',
      points: [
        { x: -7.2, z: -7.2 },
        { x: -7.2, z: -34.8 },
        { x: -34.8, z: -34.8 },
        { x: -34.8, z: -7.2 },
      ],
    },
    {
      id: 'loop_downtown_2',
      points: [
        { x: 7.2, z: -7.2 },
        { x: 34.8, z: -7.2 },
        { x: 34.8, z: -34.8 },
        { x: 7.2, z: -34.8 },
      ],
    },
    // Residential Emerald Park & Homes loop
    {
      id: 'loop_res_park',
      points: [
        { x: -7.2, z: 7.2 },
        { x: -34.8, z: 7.2 },
        { x: -34.8, z: 34.8 },
        { x: -7.2, z: 34.8 },
      ],
    },
    {
      id: 'loop_res_homes',
      points: [
        { x: -49.2, z: 7.2 },
        { x: -76.8, z: 7.2 },
        { x: -76.8, z: 34.8 },
        { x: -49.2, z: 34.8 },
      ],
    },
    {
      id: 'loop_res_apts',
      points: [
        { x: -7.2, z: 49.2 },
        { x: -34.8, z: 49.2 },
        { x: -34.8, z: 76.8 },
        { x: -7.2, z: 76.8 },
      ],
    },
    // Industrial & Harbor loop
    {
      id: 'loop_ind_port',
      points: [
        { x: 49.2, z: -7.2 },
        { x: 76.8, z: -7.2 },
        { x: 76.8, z: -34.8 },
        { x: 49.2, z: -34.8 },
      ],
    },
    // Coastal Restaurants & Beach Promenade loop
    {
      id: 'loop_coastal_prom',
      points: [
        { x: 89.8, z: 8.0 },
        { x: 89.8, z: 78.0 },
        { x: 93.8, z: 78.0 },
        { x: 93.8, z: 8.0 },
      ],
    },
    {
      id: 'loop_coastal_bistro',
      points: [
        { x: 49.2, z: 7.2 },
        { x: 76.8, z: 7.2 },
        { x: 76.8, z: 34.8 },
        { x: 49.2, z: 34.8 },
      ],
    },
  ];

  // =========================================================================
  // MULTI-CITY EXPANSION: BRIDGES, 3 INTERNATIONAL AIRPORTS, CITY 2 & CITY 3
  // =========================================================================

  const cities: CityZoneSpec[] = [
    {
      id: 'liberty_metro',
      name: 'Liberty Metro',
      shortName: 'Liberty',
      tagline: 'Downtown Skyline, Coastal Pier & International Hub',
      centerX: 0,
      centerZ: 0,
      landMinX: -95,
      landMaxX: 95,
      landMinZ: -95,
      landMaxZ: 95,
      roadCentersX: [-84, -42, 0, 42, 84],
      roadCentersZ: [-84, -42, 0, 42, 84],
      accentColor: '#f59e0b',
    },
    {
      id: 'emerald_bay',
      name: 'Emerald Bay',
      shortName: 'Emerald Bay',
      tagline: 'Eastern Harbor Bridge, Nusantara Marina & Coastal Villas',
      centerX: 305,
      centerZ: 0,
      landMinX: 233,
      landMaxX: 382,
      landMinZ: -95,
      landMaxZ: 95,
      roadCentersX: [242, 284, 326, 368],
      roadCentersZ: [-84, -42, 0, 42, 84],
      accentColor: '#10b981',
    },
    {
      id: 'aero_highland',
      name: 'Aero Highland',
      shortName: 'Highland',
      tagline: 'Northern Skyway, Observatory Campus & Eco-Highlands',
      centerX: 0,
      centerZ: -283,
      landMinX: -95,
      landMaxX: 95,
      landMinZ: -358,
      landMaxZ: -210,
      roadCentersX: [-84, -42, 0, 42, 84],
      roadCentersZ: [-346, -304, -262, -220],
      accentColor: '#38bdf8',
    },
    {
      id: 'golden_horizon',
      name: 'Golden Horizon',
      shortName: 'Golden Bay',
      tagline: 'Southern Sunset Bridge, Golden Spire & Coastal Promenade',
      centerX: 0,
      centerZ: 283,
      landMinX: -95,
      landMaxX: 95,
      landMinZ: 210,
      landMaxZ: 358,
      roadCentersX: [-84, -42, 0, 42, 84],
      roadCentersZ: [220, 262, 304, 346],
      accentColor: '#eab308',
    },
    {
      id: 'jayakarta',
      name: 'Kota Jayakarta',
      shortName: 'Jayakarta',
      tagline: 'Tugu Monas Nusantara, Pasar Batik & Pelabuhan Barat',
      centerX: -312,
      centerZ: 0,
      landMinX: -390,
      landMaxX: -235,
      landMinZ: -95,
      landMaxZ: 95,
      roadCentersX: [-368, -326, -284, -242],
      roadCentersZ: [-84, -42, 0, 42, 84],
      accentColor: '#ef4444',
    },
    {
      id: 'mataram_heritage',
      name: 'Kota Mataram',
      shortName: 'Mataram',
      tagline: 'Candi Agung Nusantara, Keraton Batik & Taman Sari',
      centerX: 305,
      centerZ: -283,
      landMinX: 233,
      landMaxX: 382,
      landMinZ: -358,
      landMaxZ: -210,
      roadCentersX: [242, 284, 326, 368],
      roadCentersZ: [-346, -304, -262, -220],
      accentColor: '#a855f7',
    },
    {
      id: 'dewata_bali',
      name: 'Kota Dewata',
      shortName: 'Dewata',
      tagline: 'Pura Candi Bentar, Meru Garuda & Pantai Selatan',
      centerX: 305,
      centerZ: 283,
      landMinX: 233,
      landMaxX: 382,
      landMinZ: 210,
      landMaxZ: 358,
      roadCentersX: [242, 284, 326, 368],
      roadCentersZ: [220, 262, 304, 346],
      accentColor: '#ec4899',
    },
    {
      id: 'minang_raya',
      name: 'Kota Minang',
      shortName: 'Minang',
      tagline: 'Istana Rumah Gadang, Jam Gadang & Ngarai Selatan',
      centerX: 0,
      centerZ: 544,
      landMinX: -95,
      landMaxX: 95,
      landMinZ: 470,
      landMaxZ: 618,
      roadCentersX: [-84, -42, 0, 42, 84],
      roadCentersZ: [480, 522, 564, 606],
      accentColor: '#f97316',
    },
  ];

  const bridges: BridgeSpec[] = [
    {
      id: 'bridge_east_harbor',
      name: 'Grand Harbor Suspension Bridge',
      axis: 'x',
      start: 95,
      end: 235,
      crossCenter: 0,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 28,
      deckHeight: 5.5,
      towerPositions: [128, 202],
      cableColor: 0x38bdf8,
    },
    {
      id: 'bridge_north_skyway',
      name: 'Northern Aero Skyway Bridge',
      axis: 'z',
      start: -215,
      end: -95,
      crossCenter: 0,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 26,
      deckHeight: 4.5,
      towerPositions: [-180, -130],
      cableColor: 0xf59e0b,
    },
    {
      id: 'bridge_south_sunset',
      name: 'Golden Sunset Cable Bridge',
      axis: 'z',
      start: 95,
      end: 215,
      crossCenter: 0,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 26,
      deckHeight: 5.0,
      towerPositions: [128, 182],
      cableColor: 0xf97316,
    },
    {
      id: 'bridge_west_nusantara',
      name: 'Jembatan Merah Putih Barat',
      axis: 'x',
      start: -235,
      end: -95,
      crossCenter: 0,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 28,
      deckHeight: 5.5,
      towerPositions: [-202, -128],
      cableColor: 0xef4444,
    },
    {
      id: 'bridge_ne_highland',
      name: 'Jembatan Mataram–Highland',
      axis: 'x',
      start: 95,
      end: 235,
      crossCenter: -262,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 28,
      deckHeight: 5.0,
      towerPositions: [128, 202],
      cableColor: 0xa855f7,
    },
    {
      id: 'bridge_ne_emerald',
      name: 'Jembatan Selat Mataram',
      axis: 'z',
      start: -210,
      end: -95,
      crossCenter: 284,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 25,
      deckHeight: 5.0,
      towerPositions: [-180, -125],
      cableColor: 0x10b981,
    },
    {
      id: 'bridge_se_golden',
      name: 'Jembatan Dewata–Horizon',
      axis: 'x',
      start: 95,
      end: 235,
      crossCenter: 262,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 28,
      deckHeight: 5.0,
      towerPositions: [128, 202],
      cableColor: 0xec4899,
    },
    {
      id: 'bridge_se_emerald',
      name: 'Jembatan Nusa Dewata',
      axis: 'z',
      start: 95,
      end: 210,
      crossCenter: 284,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 25,
      deckHeight: 5.0,
      towerPositions: [125, 180],
      cableColor: 0x14b8a6,
    },
    {
      id: 'bridge_south_minang',
      name: 'Jembatan Sutan Minang',
      axis: 'z',
      start: 358,
      end: 470,
      crossCenter: 0,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 26,
      deckHeight: 5.5,
      towerPositions: [388, 440],
      cableColor: 0xf97316,
    },
    {
      id: 'bridge_island_landmarks',
      name: 'Jembatan Pulau Landmark Nusantara',
      axis: 'z',
      start: 82,
      end: 138,
      crossCenter: 120,
      roadWidth: 8,
      sidewalkWidth: 1.5,
      rampLength: 14,
      deckHeight: 4.8,
      towerPositions: [98, 122],
      cableColor: 0x10b981,
    },
    {
      id: 'bridge_jayakarta_cendekia',
      name: 'Jembatan Jayakarta–Cendekia (Militer & Kampus)',
      axis: 'z',
      start: 84,
      end: 145,
      crossCenter: -326,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 10,
      deckHeight: 6.4,
      towerPositions: [106, 130],
      cableColor: 0x10b981,
    },
    {
      id: 'bridge_jayakarta_zoo',
      name: 'Jembatan Jayakarta–Kebun Binatang',
      axis: 'z',
      start: 84,
      end: 112,
      crossCenter: -242,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 9,
      deckHeight: 6.4,
      towerPositions: [92, 108],
      cableColor: 0x22c55e,
    },
    {
      id: 'bridge_golden_zoo_ew',
      name: 'Jembatan Golden Horizon–Selat Kebun Binatang',
      axis: 'x',
      start: -135,
      end: -84,
      crossCenter: 220,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 10,
      deckHeight: 5.2,
      towerPositions: [-126, -109],
      cableColor: 0xeab308,
    },
    {
      id: 'bridge_golden_zoo_ns',
      name: 'Jembatan Gerbang Selatan Kebun Binatang',
      axis: 'z',
      start: 171,
      end: 220,
      crossCenter: -135,
      roadWidth: 8,
      sidewalkWidth: 1.5,
      rampLength: 10,
      deckHeight: 3.6,
      towerPositions: [184, 206],
      cableColor: 0x0ea5e9,
    },
    {
      id: 'bridge_liberty_geoportal',
      name: 'Jembatan Gerbang Desa Tradisional',
      axis: 'x',
      start: 103.0,
      end: 130.5,
      crossCenter: -80,
      roadWidth: 8,
      sidewalkWidth: 1.5,
      rampLength: 8,
      deckHeight: 1.1,
      towerPositions: [112, 122],
      cableColor: 0xd97706,
    },
    {
      id: 'bridge_liberty_aquaportal',
      name: 'Jembatan Terminal Samudra Nusantara',
      axis: 'z',
      start: 86,
      end: 130,
      crossCenter: 42,
      roadWidth: 8,
      sidewalkWidth: 1.5,
      rampLength: 10,
      deckHeight: 5.8,
      towerPositions: [104, 120],
      cableColor: 0x0ea5e9,
    },
    {
      id: 'bridge_minang_spaceport',
      name: 'Jembatan Kosmodrom Antariksa',
      axis: 'x',
      start: 95,
      end: 145,
      crossCenter: 522,
      roadWidth: 10,
      sidewalkWidth: 2,
      rampLength: 16,
      deckHeight: 4.5,
      towerPositions: [110, 130],
      cableColor: 0xef4444,
    },
  ];

  // Bridge side guardrails & lamps for all bridges
  for (const br of bridges) {
    const span = br.end - br.start;
    const mid = (br.start + br.end) * 0.5;
    const railH = br.deckHeight + 4.0;
    const halfRailOffset = br.roadWidth * 0.5 + br.sidewalkWidth + 0.25;
    if (br.axis === 'x') {
      pushCollider(colliders, `${br.id}_rail_n`, mid, br.crossCenter - halfRailOffset, span, 0.5, 0, railH, 'barrier', false);
      pushCollider(colliders, `${br.id}_rail_s`, mid, br.crossCenter + halfRailOffset, span, 0.5, 0, railH, 'barrier', false);
      for (let bx = br.start + 9; bx <= br.end - 9; bx += 24) {
        const by = getSingleBridgeHeight(bx, br) + SIDEWALK_HEIGHT;
        lamps.push({ x: bx, y: by, z: br.crossCenter - 6.1, rotY: 0 });
        lamps.push({ x: bx, y: by, z: br.crossCenter + 6.1, rotY: Math.PI });
      }
    } else {
      pushCollider(colliders, `${br.id}_rail_w`, br.crossCenter - halfRailOffset, mid, 0.5, span, 0, railH, 'barrier', false);
      pushCollider(colliders, `${br.id}_rail_e`, br.crossCenter + halfRailOffset, mid, 0.5, span, 0, railH, 'barrier', false);
      for (let bz = br.start + 9; bz <= br.end - 9; bz += 24) {
        const by = getSingleBridgeHeight(bz, br) + SIDEWALK_HEIGHT;
        lamps.push({ x: br.crossCenter - 6.1, y: by, z: bz, rotY: Math.PI * 0.5 });
        lamps.push({ x: br.crossCenter + 6.1, y: by, z: bz, rotY: -Math.PI * 0.5 });
      }
    }
  }

  // Helper to add a 4-house residential block
  const addResidentialHouseQuad = (
    prefix: string,
    bx: number,
    bz: number,
    cityTag: string,
    wallPalette: number[],
    roofPalette: number[],
  ) => {
    const subOffsets: Array<[number, number, number]> = [
      [-6.2, -6.2, 0],
      [6.2, -6.2, 0],
      [-6.2, 6.2, Math.PI],
      [6.2, 6.2, Math.PI],
    ];
    subOffsets.forEach(([ox, oz, facing], hIdx) => {
      const cIdx = (Math.abs(Math.round(bx + bz)) + hIdx) % wallPalette.length;
      const isModern = hIdx % 2 === 1;
      const wh = isModern ? 4.8 : 4.2;
      const houseId = `${prefix}_h_${hIdx}`;
      const hx = bx + ox;
      const hz = bz + oz;
      houses.push({
        id: houseId,
        x: hx,
        z: hz,
        width: 7.4,
        depth: 6.8,
        wallHeight: wh,
        roofHeight: 2.35,
        facing,
        wallColor: wallPalette[cIdx],
        roofColor: roofPalette[cIdx],
        trimColor: 0xf4f1ea,
      });
      pushCollider(
        colliders,
        houseId,
        hx,
        hz,
        7.4,
        6.8,
        SIDEWALK_HEIGHT,
        SIDEWALK_HEIGHT + wh + 2.35,
        'house',
        true,
      );
      const outwardYaw = facing === 0 ? Math.PI : 0;
      const doorZOffset = facing === 0 ? -3.4 : 3.4;
      entrances.push({
        id: `ent_${houseId}`,
        buildingId: houseId,
        name: isModern ? `${cityTag} Modern Villa` : `${cityTag} Cottage Home`,
        category: 'residential',
        subtype: isModern ? 'modern_house' : 'small_house',
        doorX: hx,
        doorY: SIDEWALK_HEIGHT,
        doorZ: hz + doorZOffset,
        yaw: outwardYaw,
        width: 1.1,
        height: 2.25,
        doorStyle: 'wood',
        accentColor: roofPalette[cIdx],
      });
    });
    trees.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz, scale: 1.04, tint: 0x3f844c, kind: 'deciduous' });
    pushCollider(colliders, `${prefix}_tree`, bx, bz, 0.9, 0.9, 0, 4.8, 'prop', false);
  };

  // =========================================================================
  // CITY 2: EMERALD BAY (X: 242..368, Z: -84..84)
  // =========================================================================
  const c2BlockX = [263, 305, 347];
  const c2BlockZ = [-63, -21, 21, 63];
  for (let ix = 0; ix < c2BlockX.length; ix++) {
    for (let iz = 0; iz < c2BlockZ.length; iz++) {
      const bx = c2BlockX[ix];
      const bz = c2BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'bay_marina';
      if (bx === 305 && bz === 21) bType = 'residential_park';
      else if (bx === 263 && bz === -21) bType = 'downtown_mall';
      else if (bx === 305 && bz === -21) bType = 'downtown_tower';
      else if (bx === 305 && bz === -63) bType = 'downtown_parking';
      else if (bx === 263 && bz === 21) bType = 'coastal_restaurants';
      else if (bx === 263 && bz === 63) bType = 'residential_apartments';
      else if (bx === 347 && bz === -63) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === 347 && bz === -21) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === 347 && bz === 21) {
        bType = 'coastal_resort';
      } else if (bx === 305 && bz === 63) {
        bType = 'downtown_tower';
      }

      blocks.push({
        id: `c2_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'emerald_bay',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c2_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === 263 && bz === -21) {
        addCityBuilding(
          {
            id: 'c2_marina_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.0,
            style: 'mall',
            primaryColor: 0xe6efe9,
            accentColor: 0x0f766e,
            hasAwning: true,
          },
          { name: 'Marina Harbor Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c2_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0x0ea5e9);
        addParkedVehicle(parkedVehicles, colliders, 'c2_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0xf59e0b);
      } else if (bx === 305 && bz === -21) {
        addCityBuilding(
          {
            id: 'c2_emerald_tower',
            x: bx - 4.0,
            z: bz - 4.0,
            width: 13.5,
            depth: 13.5,
            height: 44,
            style: 'skyscraper',
            primaryColor: 0xd5ebe6,
            accentColor: 0x0d9488,
            hasSpire: true,
          },
          { name: 'Emerald Sky Tower', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c2_marina_offices',
            x: bx + 8.0,
            z: bz - 5.0,
            width: 8.5,
            depth: 11.0,
            height: 20,
            style: 'office',
            primaryColor: 0xcbd5e1,
            accentColor: 0x0f766e,
          },
          { name: 'Marina Innovation Offices', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
        fountains.push({ x: bx + 6.5, y: SIDEWALK_HEIGHT, z: bz + 6.5, radius: 2.8 });
        pushCollider(colliders, 'c2_tower_fount', bx + 6.5, bz + 6.5, 5.6, 5.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
      } else if (bx === 305 && bz === -63) {
        addCityBuilding(
          {
            id: 'c2_bayview_tech',
            x: bx - 5.2,
            z: bz - 2.5,
            width: 12.5,
            depth: 14.5,
            height: 24,
            style: 'office',
            primaryColor: 0xd0e2ea,
            accentColor: 0x0284c7,
            hasSetback: true,
          },
          { name: 'Bayview Tech Center', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c2_coral_espresso',
            x: bx + 7.2,
            z: bz + 4.5,
            width: 8.8,
            depth: 9.2,
            height: 5.5,
            style: 'restaurant',
            primaryColor: 0xf1e4d4,
            accentColor: 0xd97706,
            hasAwning: true,
          },
          { name: 'Coral Espresso Roasters', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 263 && bz === 21) {
        addCityBuilding(
          {
            id: 'c2_bay_mart',
            x: bx - 6.2,
            z: bz - 3.5,
            width: 9.2,
            depth: 10.5,
            height: 5.2,
            style: 'store',
            primaryColor: 0xf4f1ea,
            accentColor: 0x10b981,
            hasAwning: true,
          },
          { name: 'Bay Mart Groceries', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
        addCityBuilding(
          {
            id: 'c2_nusantara_bistro',
            x: bx + 5.8,
            z: bz + 3.5,
            width: 11.5,
            depth: 11.0,
            height: 6.5,
            style: 'restaurant',
            primaryColor: 0xf0e1ce,
            accentColor: 0x0d9488,
            hasAwning: true,
          },
          { name: 'Nusantara Seafood Bistro', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
      } else if (bx === 305 && bz === 21) {
        // Emerald Lagoon Park
        fountains.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz, radius: 3.4 });
        pushCollider(colliders, 'c2_lagoon_fount', bx, bz, 6.8, 6.8, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
        benches.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz + 6.2, rotY: Math.PI });
        benches.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz - 6.2, rotY: 0 });
        pushCollider(colliders, 'c2_park_b1', bx, bz + 6.2, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c2_park_b2', bx, bz - 6.2, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.08, tint: 0x3b8c52, kind: 'palm' });
          pushCollider(colliders, `c2_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.8, 0.8, 0, 5.0, 'prop', false);
        }
      } else if (bx === 263 && bz === 63) {
        addCityBuilding(
          {
            id: 'c2_lagoon_apt_a',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xdbe9e6,
            accentColor: 0x0f766e,
            hasAwning: true,
          },
          { name: 'Emerald Lagoon Residence', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c2_lagoon_apt_b',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.8,
            depth: 11.2,
            height: 12.2,
            style: 'apartment',
            primaryColor: 0xe2dfd5,
            accentColor: 0x3b6e66,
          },
          { name: 'Coral Bay Suites', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else if (bx === 347 && bz === -63) {
        addCityBuilding(
          {
            id: 'c2_solar_plant',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 13.2,
            depth: 14.5,
            height: 9.2,
            style: 'factory',
            primaryColor: 0x879199,
            accentColor: 0x0d9488,
          },
          { name: 'Solar Marine Plant', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c2_harbor_depot',
            x: bx + 6.8,
            z: bz + 3.5,
            width: 9.4,
            depth: 13.5,
            height: 7.4,
            style: 'warehouse',
            primaryColor: 0x6f7b85,
            accentColor: 0x3b4854,
          },
          { name: 'Bay Freight Depot', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === 347 && bz === -21) {
        addCityBuilding(
          {
            id: 'c2_marine_workshop',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.0,
            depth: 13.0,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x707b84,
            accentColor: 0xd97706,
          },
          { name: 'Bay Marine Auto Workshop', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
        containers.push({ id: 'c2_cont_1', x: bx + 6.2, y: SIDEWALK_HEIGHT, z: bz - 4.5, rotY: 0, color: 0x0d9488 });
        pushCollider(colliders, 'c2_cont_1', bx + 6.2, bz - 4.5, 2.5, 6.0, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 2.6, 'container', true);
      } else if (bx === 347 && bz === 21) {
        addCityBuilding(
          {
            id: 'c2_coastline_coffee',
            x: bx - 5.5,
            z: bz - 3.5,
            width: 10.2,
            depth: 10.2,
            height: 5.8,
            style: 'restaurant',
            primaryColor: 0xefe2d0,
            accentColor: 0x059669,
            hasAwning: true,
          },
          { name: 'Coastline Coffee Pavilion', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
        addCityBuilding(
          {
            id: 'c2_marina_suites',
            x: bx + 6.0,
            z: bz + 4.0,
            width: 10.0,
            depth: 11.5,
            height: 12.8,
            style: 'apartment',
            primaryColor: 0xd5e3e0,
            accentColor: 0x1e6b63,
          },
          { name: 'Marina Terrace Flats', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else if (bx === 305 && bz === 63) {
        addCityBuilding(
          {
            id: 'c2_grand_marina_hotel',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 31,
            style: 'skyscraper',
            primaryColor: 0xd8ebe6,
            accentColor: 0x0d9488,
            hasSetback: true,
          },
          { name: 'Grand Marina Hotel & Sky Lounge', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c2_harbor_suites',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.6,
            depth: 11.2,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xe3efe9,
            accentColor: 0x0f766e,
            hasAwning: true,
          },
          { name: 'Emerald Harbor Tower Suites', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c2_${ix}_${iz}`,
          bx,
          bz,
          'Emerald',
          [0xeef2ee, 0xdfe9e4, 0xf2e8d8, 0xd8e4ea],
          [0x0f766e, 0x1e5c6b, 0x8a5236, 0x3b6355],
        );
      }
    }
  }

  // =========================================================================
  // CITY 3: AERO HIGHLAND (X: -84..84, Z: -346..-220)
  // =========================================================================
  const c3BlockX = [-63, -21, 21, 63];
  const c3BlockZ = [-325, -283, -241];
  for (let ix = 0; ix < c3BlockX.length; ix++) {
    for (let iz = 0; iz < c3BlockZ.length; iz++) {
      const bx = c3BlockX[ix];
      const bz = c3BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'highland_tech';
      if (bx === -21 && bz === -241) bType = 'residential_park';
      else if (bx === 21 && bz === -241) bType = 'residential_apartments';
      else if (bx === -21 && bz === -283) bType = 'downtown_tower';
      else if (bx === 21 && bz === -283) bType = 'downtown_mall';
      else if (bx === -63 && bz === -283) bType = 'coastal_restaurants';
      else if (bx === 63 && bz === -241) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === 63 && bz === -283) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === -21 && bz === -325) bType = 'downtown_parking';
      else if (bx === 21 && bz === -325) bType = 'residential_apartments';
      else if (bx === 63 && bz === -325) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === -63 && bz === -325) bType = 'downtown_tower';

      blocks.push({
        id: `c3_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'aero_highland',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c3_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === -21 && bz === -241) {
        // Highland Pine Park
        fountains.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz, radius: 3.3 });
        pushCollider(colliders, 'c3_park_fount', bx, bz, 6.6, 6.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
        benches.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz + 6.0, rotY: Math.PI });
        benches.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz - 6.0, rotY: 0 });
        pushCollider(colliders, 'c3_park_b1', bx, bz + 6.0, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c3_park_b2', bx, bz - 6.0, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.1, tint: 0x2f6b47, kind: 'deciduous' });
          pushCollider(colliders, `c3_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.9, 0.9, 0, 4.8, 'prop', false);
        }
      } else if (bx === -21 && bz === -283) {
        addCityBuilding(
          {
            id: 'c3_aero_observatory',
            x: bx - 4.2,
            z: bz - 4.0,
            width: 13.5,
            depth: 13.5,
            height: 48,
            style: 'skyscraper',
            primaryColor: 0xe0eaf5,
            accentColor: 0x0284c7,
            hasSpire: true,
          },
          { name: 'Aero Observatory Tower', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c3_research_labs',
            x: bx + 8.0,
            z: bz - 4.5,
            width: 8.5,
            depth: 11.5,
            height: 21,
            style: 'office',
            primaryColor: 0xcbd8e6,
            accentColor: 0x1d4ed8,
          },
          { name: 'Highland Research Labs', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (bx === 21 && bz === -283) {
        addCityBuilding(
          {
            id: 'c3_skyline_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.5,
            style: 'mall',
            primaryColor: 0xe6e8f0,
            accentColor: 0x2563eb,
            hasAwning: true,
          },
          { name: 'Skyline Atrium Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c3_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0x38bdf8);
        addParkedVehicle(parkedVehicles, colliders, 'c3_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0xe2e8f0);
      } else if (bx === -63 && bz === -283) {
        addCityBuilding(
          {
            id: 'c3_highland_mart',
            x: bx - 5.8,
            z: bz - 3.5,
            width: 9.2,
            depth: 10.5,
            height: 5.0,
            style: 'store',
            primaryColor: 0xf4f3ef,
            accentColor: 0x0284c7,
            hasAwning: true,
          },
          { name: 'Highland Mart Express', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
        addCityBuilding(
          {
            id: 'c3_summit_espresso',
            x: bx + 5.8,
            z: bz + 4.0,
            width: 9.6,
            depth: 9.8,
            height: 5.6,
            style: 'restaurant',
            primaryColor: 0xede2d4,
            accentColor: 0x7c3aed,
            hasAwning: true,
          },
          { name: 'Summit Espresso House', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 21 && bz === -241) {
        addCityBuilding(
          {
            id: 'c3_alpine_apt_a',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xd9e1eb,
            accentColor: 0x3b5978,
            hasAwning: true,
          },
          { name: 'Alpine View Apartments', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c3_alpine_apt_b',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.8,
            depth: 11.2,
            height: 12.6,
            style: 'apartment',
            primaryColor: 0xe3dfd6,
            accentColor: 0x475569,
          },
          { name: 'Skyview Terrace Flats', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else if (bx === 63 && bz === -241) {
        addCityBuilding(
          {
            id: 'c3_turbine_garage',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 10.8,
            depth: 12.5,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x737d87,
            accentColor: 0x0284c7,
          },
          { name: 'Turbine Tuning Garage', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c3_pilot_diner',
            x: bx + 6.2,
            z: bz + 4.5,
            width: 9.6,
            depth: 10.2,
            height: 6.0,
            style: 'restaurant',
            primaryColor: 0xf1e5d5,
            accentColor: 0xe11d48,
            hasAwning: true,
          },
          { name: 'Pilot Skyway Diner', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
      } else if (bx === 63 && bz === -283) {
        addCityBuilding(
          {
            id: 'c3_aero_factory',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 13.0,
            depth: 14.5,
            height: 9.5,
            style: 'factory',
            primaryColor: 0x8b929a,
            accentColor: 0x2563eb,
          },
          { name: 'Aero Propulsion Factory', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c3_hangar_depot',
            x: bx + 6.8,
            z: bz + 3.5,
            width: 9.4,
            depth: 13.5,
            height: 7.5,
            style: 'warehouse',
            primaryColor: 0x6f7984,
            accentColor: 0x334155,
          },
          { name: 'Skyline Hangar Depot', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === -21 && bz === -325) {
        addCityBuilding(
          {
            id: 'c3_northgate_corp',
            x: bx - 5.4,
            z: bz - 2.5,
            width: 12.2,
            depth: 14.5,
            height: 26,
            style: 'office',
            primaryColor: 0xd4dde8,
            accentColor: 0x1e40af,
            hasSetback: true,
          },
          { name: 'Northgate Corporate Plaza', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c3_summit_bistro',
            x: bx + 7.0,
            z: bz + 4.5,
            width: 9.5,
            depth: 10.5,
            height: 6.4,
            style: 'restaurant',
            primaryColor: 0xefe3d4,
            accentColor: 0x0284c7,
            hasAwning: true,
          },
          { name: 'Summit Horizon Bistro', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
      } else if (bx === 21 && bz === -325) {
        addCityBuilding(
          {
            id: 'c3_eco_flats',
            x: bx - 5.2,
            z: bz - 3.0,
            width: 11.0,
            depth: 13.0,
            height: 14.0,
            style: 'apartment',
            primaryColor: 0xdbe7e1,
            accentColor: 0x2563eb,
          },
          { name: 'Eco Terrace Flats', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c3_alpine_cafe',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.2,
            depth: 9.6,
            height: 5.4,
            style: 'restaurant',
            primaryColor: 0xf1e6d8,
            accentColor: 0x10b981,
            hasAwning: true,
          },
          { name: 'Alpine Garden Cafe', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 63 && bz === -325) {
        addCityBuilding(
          {
            id: 'c3_highland_logistics',
            x: bx - 5.4,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 7.8,
            style: 'warehouse',
            primaryColor: 0x727c85,
            accentColor: 0x2563eb,
          },
          { name: 'Highland Logistics Center', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c3_north_workshop',
            x: bx + 6.6,
            z: bz + 3.5,
            width: 9.6,
            depth: 12.0,
            height: 7.6,
            style: 'workshop',
            primaryColor: 0x7c848c,
            accentColor: 0xd97706,
          },
          { name: 'North Tech Workshop', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
      } else if (bx === -63 && bz === -325) {
        addCityBuilding(
          {
            id: 'c3_summit_grand_hotel',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 31,
            style: 'skyscraper',
            primaryColor: 0xe3ecf5,
            accentColor: 0x1d4ed8,
            hasSetback: true,
          },
          { name: 'Summit Highland Grand Hotel', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c3_tech_hub_office',
            x: bx + 6.8,
            z: bz + 4.5,
            width: 9.2,
            depth: 11.5,
            height: 16.5,
            style: 'office',
            primaryColor: 0xcfdbe8,
            accentColor: 0x0284c7,
          },
          { name: 'Aero Tech Innovation Hub', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c3_${ix}_${iz}`,
          bx,
          bz,
          'Highland',
          [0xeaeef2, 0xdce4ec, 0xf0e7dc, 0xdbe3e6],
          [0x2563eb, 0x3b4d5e, 0x6b4738, 0x2f5e53],
        );
      }
    }
  }

  // =========================================================================
  // CITY 4: GOLDEN HORIZON (X: -84..84, Z: 220..346)
  // =========================================================================
  const c4BlockX = [-63, -21, 21, 63];
  const c4BlockZ = [241, 283, 325];
  for (let ix = 0; ix < c4BlockX.length; ix++) {
    for (let iz = 0; iz < c4BlockZ.length; iz++) {
      const bx = c4BlockX[ix];
      const bz = c4BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'suncrest_bay';
      if (bx === -21 && bz === 241) bType = 'residential_park';
      else if (bx === 21 && bz === 241) bType = 'residential_apartments';
      else if (bx === -21 && bz === 283) bType = 'downtown_tower';
      else if (bx === 21 && bz === 283) bType = 'downtown_mall';
      else if (bx === -63 && bz === 283) bType = 'golden_promenade';
      else if (bx === 63 && bz === 241) {
        bType = 'coastal_restaurants';
      } else if (bx === 63 && bz === 283) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === -21 && bz === 325) bType = 'downtown_parking';
      else if (bx === 21 && bz === 325) bType = 'golden_promenade';
      else if (bx === 63 && bz === 325) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === -63 && bz === 241) bType = 'downtown_tower';

      blocks.push({
        id: `c4_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'golden_horizon',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c4_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === -21 && bz === 241) {
        // Golden Palm Park
        fountains.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz, radius: 3.4 });
        pushCollider(colliders, 'c4_park_fount', bx, bz, 6.8, 6.8, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
        benches.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz + 6.0, rotY: Math.PI });
        benches.push({ x: bx, y: SIDEWALK_HEIGHT, z: bz - 6.0, rotY: 0 });
        pushCollider(colliders, 'c4_park_b1', bx, bz + 6.0, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c4_park_b2', bx, bz - 6.0, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.12, tint: 0x3b8c52, kind: 'palm' });
          pushCollider(colliders, `c4_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.9, 0.9, 0, 5.0, 'prop', false);
        }
      } else if (bx === -21 && bz === 283) {
        addCityBuilding(
          {
            id: 'c4_golden_spire',
            x: bx - 4.2,
            z: bz - 4.0,
            width: 13.5,
            depth: 13.5,
            height: 46,
            style: 'skyscraper',
            primaryColor: 0xf4ead8,
            accentColor: 0xd97706,
            hasSpire: true,
          },
          { name: 'Golden Horizon Spire', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c4_coastal_offices',
            x: bx + 8.0,
            z: bz - 4.5,
            width: 8.5,
            depth: 11.5,
            height: 22,
            style: 'office',
            primaryColor: 0xe6dfd3,
            accentColor: 0xb45309,
          },
          { name: 'Horizon Trade Offices', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
        fountains.push({ x: bx + 6.5, y: SIDEWALK_HEIGHT, z: bz + 6.5, radius: 2.7 });
        pushCollider(colliders, 'c4_tower_fount', bx + 6.5, bz + 6.5, 5.4, 5.4, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 1.1, 'prop', false);
      } else if (bx === 21 && bz === 283) {
        addCityBuilding(
          {
            id: 'c4_suncrest_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.5,
            style: 'mall',
            primaryColor: 0xf2ece2,
            accentColor: 0xeab308,
            hasAwning: true,
          },
          { name: 'Suncrest Galleria Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c4_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0xf59e0b);
        addParkedVehicle(parkedVehicles, colliders, 'c4_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'offroad', 0x0284c7);
      } else if (bx === -63 && bz === 283) {
        addCityBuilding(
          {
            id: 'c4_golden_mart',
            x: bx - 5.8,
            z: bz - 3.5,
            width: 9.2,
            depth: 10.5,
            height: 5.0,
            style: 'store',
            primaryColor: 0xf7f2e7,
            accentColor: 0xd97706,
            hasAwning: true,
          },
          { name: 'Golden Mart Express', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
        addCityBuilding(
          {
            id: 'c4_palms_cafe',
            x: bx + 5.8,
            z: bz + 4.0,
            width: 9.6,
            depth: 9.8,
            height: 5.6,
            style: 'restaurant',
            primaryColor: 0xf3e4d2,
            accentColor: 0xf97316,
            hasAwning: true,
          },
          { name: 'Sunset Palms Cafe', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 21 && bz === 241) {
        addCityBuilding(
          {
            id: 'c4_sunset_apt_a',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xede5d8,
            accentColor: 0xd97706,
            hasAwning: true,
          },
          { name: 'Suncrest Bay Residences', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c4_sunset_apt_b',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.8,
            depth: 11.2,
            height: 12.6,
            style: 'apartment',
            primaryColor: 0xe6ddd0,
            accentColor: 0x9a3412,
          },
          { name: 'Sunset Palms Suites', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else if (bx === 63 && bz === 241) {
        addCityBuilding(
          {
            id: 'c4_harbor_workshop',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 10.8,
            depth: 12.5,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x7b8087,
            accentColor: 0xf97316,
          },
          { name: 'Sunset Marine Workshop', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c4_resort_bistro',
            x: bx + 6.2,
            z: bz + 4.5,
            width: 9.6,
            depth: 10.2,
            height: 6.0,
            style: 'restaurant',
            primaryColor: 0xf4e6d2,
            accentColor: 0xeab308,
            hasAwning: true,
          },
          { name: 'Golden Coast Bistro', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
      } else if (bx === 63 && bz === 283) {
        addCityBuilding(
          {
            id: 'c4_solar_factory',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 13.0,
            depth: 14.5,
            height: 9.5,
            style: 'factory',
            primaryColor: 0x8f949a,
            accentColor: 0xeab308,
          },
          { name: 'Helios Clean Energy Plant', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c4_cargo_warehouse',
            x: bx + 6.8,
            z: bz + 3.5,
            width: 9.4,
            depth: 13.5,
            height: 7.5,
            style: 'warehouse',
            primaryColor: 0x747b82,
            accentColor: 0xb45309,
          },
          { name: 'South Coast Depot', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === -21 && bz === 325) {
        addCityBuilding(
          {
            id: 'c4_horizon_corp',
            x: bx - 5.4,
            z: bz - 2.5,
            width: 12.2,
            depth: 14.5,
            height: 25,
            style: 'office',
            primaryColor: 0xe8dfd2,
            accentColor: 0xd97706,
            hasSetback: true,
          },
          { name: 'Golden Horizon Corporate', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c4_bayfront_diner',
            x: bx + 7.0,
            z: bz + 4.5,
            width: 9.5,
            depth: 10.5,
            height: 6.2,
            style: 'restaurant',
            primaryColor: 0xf4e8d8,
            accentColor: 0xf97316,
            hasAwning: true,
          },
          { name: 'Horizon Bay Diner', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
      } else if (bx === 21 && bz === 325) {
        addCityBuilding(
          {
            id: 'c4_coral_flats',
            x: bx - 5.2,
            z: bz - 3.0,
            width: 11.0,
            depth: 13.0,
            height: 14.0,
            style: 'apartment',
            primaryColor: 0xebe3d5,
            accentColor: 0xeab308,
          },
          { name: 'Coral Sunset Flats', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c4_amber_coffee',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.2,
            depth: 9.6,
            height: 5.4,
            style: 'restaurant',
            primaryColor: 0xf5e9da,
            accentColor: 0xb45309,
            hasAwning: true,
          },
          { name: 'Amber Wave Roastery', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 63 && bz === 325) {
        addCityBuilding(
          {
            id: 'c4_south_logistics',
            x: bx - 5.4,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 7.8,
            style: 'warehouse',
            primaryColor: 0x767d85,
            accentColor: 0xd97706,
          },
          { name: 'Southern Port Logistics', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c4_solar_workshop',
            x: bx + 6.6,
            z: bz + 3.5,
            width: 9.6,
            depth: 12.0,
            height: 7.6,
            style: 'workshop',
            primaryColor: 0x80858c,
            accentColor: 0xeab308,
          },
          { name: 'Solar EV Garage', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
      } else if (bx === -63 && bz === 241) {
        addCityBuilding(
          {
            id: 'c4_suncrest_grand_hotel',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 31,
            style: 'skyscraper',
            primaryColor: 0xf4ead8,
            accentColor: 0xd97706,
            hasSetback: true,
          },
          { name: 'Suncrest Bay Grand Hotel', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c4_coastal_residences',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.6,
            depth: 11.2,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xeee4d6,
            accentColor: 0xb45309,
            hasAwning: true,
          },
          { name: 'Horizon Bay Tower Suites', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c4_${ix}_${iz}`,
          bx,
          bz,
          'Suncrest',
          [0xf7f1e5, 0xede4d5, 0xf2e8d8, 0xe8e2d8],
          [0xd97706, 0xb45309, 0x0f766e, 0x9a3412],
        );
      }
    }
  }

  // =========================================================================
  // CITY 5: KOTA JAYAKARTA (X: -368..-242, Z: -84..84)
  // =========================================================================
  const c5BlockX = [-347, -305, -263];
  const c5BlockZ = [-63, -21, 21, 63];
  for (let ix = 0; ix < c5BlockX.length; ix++) {
    for (let iz = 0; iz < c5BlockZ.length; iz++) {
      const bx = c5BlockX[ix];
      const bz = c5BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'jayakarta_nusantara';
      if (bx === -305 && bz === -21) bType = 'residential_park'; // Monas Nusantara Grand Plaza
      else if (bx === -263 && bz === -21) bType = 'downtown_mall';
      else if (bx === -305 && bz === 21) bType = 'downtown_tower';
      else if (bx === -263 && bz === 21) bType = 'coastal_restaurants';
      else if (bx === -347 && bz === -21) bType = 'downtown_parking';
      else if (bx === -347 && bz === 21) bType = 'residential_apartments';
      else if (bx === -347 && bz === -63) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === -263 && bz === -63) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if ((bx === -305 && bz === -63) || (bx === -305 && bz === 63)) {
        bType = 'downtown_tower';
      }

      blocks.push({
        id: `c5_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'jayakarta',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c5_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === -305 && bz === -21) {
        // Dedicated Merdeka Nusantara Plaza around Monas
        benches.push({ x: bx - 5.2, y: SIDEWALK_HEIGHT, z: bz + 10.5, rotY: Math.PI });
        benches.push({ x: bx + 5.2, y: SIDEWALK_HEIGHT, z: bz + 10.5, rotY: Math.PI });
        pushCollider(colliders, 'c5_monas_b1', bx - 5.2, bz + 10.5, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c5_monas_b2', bx + 5.2, bz + 10.5, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.08, tint: 0x3f844c, kind: 'palm' });
          pushCollider(colliders, `c5_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.85, 0.85, 0, 5.0, 'prop', false);
        }
      } else if (bx === -263 && bz === -21) {
        addCityBuilding(
          {
            id: 'c5_pasar_batik_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.2,
            style: 'mall',
            primaryColor: 0xf4ece1,
            accentColor: 0xb91c1c,
            hasAwning: true,
          },
          { name: 'Galeri Batik Nusantara Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c5_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0xef4444);
        addParkedVehicle(parkedVehicles, colliders, 'c5_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0x1e3a5f);
      } else if (bx === -305 && bz === 21) {
        addCityBuilding(
          {
            id: 'c5_menara_garuda',
            x: bx - 4.2,
            z: bz - 3.5,
            width: 13.0,
            depth: 13.0,
            height: 36,
            style: 'skyscraper',
            primaryColor: 0xe6e0d6,
            accentColor: 0xdc2626,
            hasSetback: false,
            hasSpire: true,
          },
          { name: 'Menara Garuda Jayakarta', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c5_balai_kota_office',
            x: bx + 8.0,
            z: bz + 3.5,
            width: 8.8,
            depth: 11.0,
            height: 18,
            style: 'office',
            primaryColor: 0xd8dfe8,
            accentColor: 0x991b1b,
          },
          { name: 'Balai Niaga Nusantara', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (bx === -263 && bz === 21) {
        addCityBuilding(
          {
            id: 'c5_kopi_betawi',
            x: bx - 5.8,
            z: bz - 3.5,
            width: 9.4,
            depth: 10.2,
            height: 5.6,
            style: 'restaurant',
            primaryColor: 0xf4e4d1,
            accentColor: 0xb91c1c,
            hasAwning: true,
          },
          { name: 'Kedai Kopi Sunda Kelapa', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
        addCityBuilding(
          {
            id: 'c5_sate_nusantara',
            x: bx + 5.8,
            z: bz + 4.0,
            width: 10.8,
            depth: 10.8,
            height: 6.4,
            style: 'restaurant',
            primaryColor: 0xefe1cc,
            accentColor: 0xd97706,
            hasAwning: true,
          },
          { name: 'Restoran Sate Nusantara', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
      } else if (bx === -347 && bz === -21) {
        addCityBuilding(
          {
            id: 'c5_wisma_merdeka',
            x: bx - 5.4,
            z: bz - 2.5,
            width: 12.2,
            depth: 14.2,
            height: 24,
            style: 'office',
            primaryColor: 0xe3e7ed,
            accentColor: 0xb91c1c,
            hasSetback: true,
          },
          { name: 'Wisma Nusantara Center', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c5_pasar_mart',
            x: bx + 6.8,
            z: bz + 4.5,
            width: 8.8,
            depth: 9.5,
            height: 5.0,
            style: 'store',
            primaryColor: 0xf6f1e8,
            accentColor: 0xdc2626,
            hasAwning: true,
          },
          { name: 'Pasar Raya Mart', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
      } else if (bx === -347 && bz === 21) {
        addCityBuilding(
          {
            id: 'c5_apt_kemayoran',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 19.8,
            style: 'apartment',
            primaryColor: 0xebe3d8,
            accentColor: 0x991b1b,
            hasAwning: true,
          },
          { name: 'Apartemen Kemayoran Indah', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c5_apt_menteng',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.8,
            depth: 11.2,
            height: 12.6,
            style: 'apartment',
            primaryColor: 0xe2dfd8,
            accentColor: 0xb45309,
          },
          { name: 'Hunian Taman Menteng', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else if (bx === -347 && bz === -63) {
        addCityBuilding(
          {
            id: 'c5_pabrik_tenun',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 13.0,
            depth: 14.5,
            height: 9.4,
            style: 'factory',
            primaryColor: 0x8d8880,
            accentColor: 0xb91c1c,
          },
          { name: 'Sentra Industri Nusantara', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c5_gudang_barat',
            x: bx + 6.8,
            z: bz + 3.5,
            width: 9.4,
            depth: 13.5,
            height: 7.4,
            style: 'warehouse',
            primaryColor: 0x717880,
            accentColor: 0x454f59,
          },
          { name: 'Gudang Pelabuhan Barat', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === -263 && bz === -63) {
        addCityBuilding(
          {
            id: 'c5_bengkel_jaya',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 10.8,
            depth: 12.8,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x767c84,
            accentColor: 0xd97706,
          },
          { name: 'Bengkel Otomotif Jayakarta', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
        containers.push({ id: 'c5_cont_1', x: bx + 6.2, y: SIDEWALK_HEIGHT, z: bz - 4.0, rotY: 0, color: 0xb91c1c });
        pushCollider(colliders, 'c5_cont_1', bx + 6.2, bz - 4.0, 2.5, 6.0, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 2.6, 'container', true);
      } else if (bx === -305 && bz === -63) {
        addCityBuilding(
          {
            id: 'c5_menara_merdeka',
            x: bx - 4.2,
            z: bz - 3.5,
            width: 12.8,
            depth: 13.0,
            height: 38,
            style: 'skyscraper',
            primaryColor: 0xf0ebe3,
            accentColor: 0xdc2626,
            hasSetback: false,
            hasSpire: true,
          },
          { name: 'Menara Merdeka Nusantara', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c5_graha_nusantara_office',
            x: bx + 8.0,
            z: bz + 3.5,
            width: 8.8,
            depth: 11.0,
            height: 17.5,
            style: 'office',
            primaryColor: 0xe3e7ed,
            accentColor: 0xb91c1c,
          },
          { name: 'Graha Ekonomi Nusantara', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (bx === -305 && bz === 63) {
        addCityBuilding(
          {
            id: 'c5_hotel_indonesia_nusa',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 31,
            style: 'skyscraper',
            primaryColor: 0xefe8dc,
            accentColor: 0xb91c1c,
            hasSetback: true,
          },
          { name: 'Hotel Nusantara Jayakarta', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c5_apartemen_sudirman',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.6,
            depth: 11.2,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xeae1d5,
            accentColor: 0x991b1b,
            hasAwning: true,
          },
          { name: 'Apartemen Sudirman Residence', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c5_${ix}_${iz}`,
          bx,
          bz,
          'Jayakarta',
          [0xf4eee4, 0xeadbc8, 0xe8e2d8, 0xf2e6d8],
          [0x991b1b, 0x7c2d12, 0x475569, 0x166534],
        );
      }
    }
  }

  // =========================================================================
  // CITY 6: KOTA MATARAM (X: 242..368, Z: -346..-220)
  // =========================================================================
  const c6BlockX = [263, 305, 347];
  const c6BlockZ = [-325, -283, -241];
  for (let ix = 0; ix < c6BlockX.length; ix++) {
    for (let iz = 0; iz < c6BlockZ.length; iz++) {
      const bx = c6BlockX[ix];
      const bz = c6BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'mataram_heritage';
      if (bx === 305 && bz === -283) bType = 'residential_park'; // Candi Agung Heritage Plaza
      else if (bx === 263 && bz === -283) bType = 'downtown_mall';
      else if (bx === 305 && bz === -241) bType = 'downtown_tower';
      else if (bx === 263 && bz === -241) bType = 'coastal_restaurants';
      else if (bx === 305 && bz === -325) bType = 'residential_apartments';
      else if (bx === 347 && bz === -325) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === 347 && bz === -241) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === 263 && bz === -325) {
        bType = 'downtown_tower';
      }

      blocks.push({
        id: `c6_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'mataram_heritage',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c6_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === 305 && bz === -283) {
        // Candi Agung Courtyard Plaza (centered at 305, -283)
        benches.push({ x: bx - 5.4, y: SIDEWALK_HEIGHT, z: bz + 11.2, rotY: Math.PI });
        benches.push({ x: bx + 5.4, y: SIDEWALK_HEIGHT, z: bz + 11.2, rotY: Math.PI });
        pushCollider(colliders, 'c6_candi_b1', bx - 5.4, bz + 11.2, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c6_candi_b2', bx + 5.4, bz + 11.2, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.05, tint: 0x3b7a45, kind: 'deciduous' });
          pushCollider(colliders, `c6_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.85, 0.85, 0, 4.8, 'prop', false);
        }
      } else if (bx === 263 && bz === -283) {
        addCityBuilding(
          {
            id: 'c6_keraton_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.0,
            style: 'mall',
            primaryColor: 0xf1e8dc,
            accentColor: 0x9333ea,
            hasAwning: true,
          },
          { name: 'Pasar Seni Keraton Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c6_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0xa855f7);
        addParkedVehicle(parkedVehicles, colliders, 'c6_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'offroad', 0x7e22ce);
      } else if (bx === 305 && bz === -241) {
        addCityBuilding(
          {
            id: 'c6_menara_mataram',
            x: bx - 4.2,
            z: bz - 3.5,
            width: 12.8,
            depth: 12.8,
            height: 30,
            style: 'skyscraper',
            primaryColor: 0xe6e0ea,
            accentColor: 0x7e22ce,
            hasSetback: false,
            hasSpire: true,
          },
          { name: 'Menara Budaya Mataram', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c6_galeri_wayang',
            x: bx + 8.0,
            z: bz + 3.5,
            width: 8.8,
            depth: 10.5,
            height: 16,
            style: 'office',
            primaryColor: 0xdfd8e6,
            accentColor: 0x6b21a8,
          },
          { name: 'Balai Pustaka Mataram', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (bx === 263 && bz === -241) {
        addCityBuilding(
          {
            id: 'c6_bistro_gudeg',
            x: bx - 5.8,
            z: bz - 3.5,
            width: 10.6,
            depth: 10.5,
            height: 6.2,
            style: 'restaurant',
            primaryColor: 0xf4e6d4,
            accentColor: 0x9333ea,
            hasAwning: true,
          },
          { name: 'Pendopo Kuliner Mataram', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c6_kopi_malioboro',
            x: bx + 6.0,
            z: bz + 4.2,
            width: 9.2,
            depth: 9.4,
            height: 5.4,
            style: 'restaurant',
            primaryColor: 0xf0e5d8,
            accentColor: 0xd97706,
            hasAwning: true,
          },
          { name: 'Kopi Malioboro Terrace', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 305 && bz === -325) {
        addCityBuilding(
          {
            id: 'c6_tamansari_apt',
            x: bx - 5.2,
            z: bz - 3.0,
            width: 11.2,
            depth: 13.0,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xe9e1ea,
            accentColor: 0x7e22ce,
            hasAwning: true,
          },
          { name: 'Apartemen Taman Sari', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c6_mataram_mart',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 8.8,
            depth: 9.5,
            height: 5.0,
            style: 'store',
            primaryColor: 0xf4f0e8,
            accentColor: 0x9333ea,
            hasAwning: true,
          },
          { name: 'Mataram Craft Mart', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
      } else if (bx === 347 && bz === -325) {
        addCityBuilding(
          {
            id: 'c6_kriya_factory',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 12.6,
            depth: 14.0,
            height: 9.0,
            style: 'factory',
            primaryColor: 0x8b868e,
            accentColor: 0x7e22ce,
          },
          { name: 'Sentra Kerajinan Logam', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c6_gudang_mataram',
            x: bx + 6.6,
            z: bz + 3.5,
            width: 9.2,
            depth: 13.0,
            height: 7.4,
            style: 'warehouse',
            primaryColor: 0x737580,
            accentColor: 0x4c1d95,
          },
          { name: 'Gudang Logistik Mataram', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === 347 && bz === -241) {
        addCityBuilding(
          {
            id: 'c6_workshop_mataram',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 10.8,
            depth: 12.5,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x787d85,
            accentColor: 0x9333ea,
          },
          { name: 'Bengkel Keraton Motor', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
      } else if (bx === 263 && bz === -325) {
        addCityBuilding(
          {
            id: 'c6_kraton_grand_tower',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 31,
            style: 'skyscraper',
            primaryColor: 0xe9e2ee,
            accentColor: 0x6b21a8,
            hasSetback: true,
          },
          { name: 'Grand Kraton Heritage Hotel', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c6_parahyangan_suites',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.6,
            depth: 11.2,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xede5ef,
            accentColor: 0x7e22ce,
            hasAwning: true,
          },
          { name: 'Apartemen Parahyangan Mataram', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c6_${ix}_${iz}`,
          bx,
          bz,
          'Mataram',
          [0xf4ede4, 0xe8dfd5, 0xede6ea, 0xe5dfd6],
          [0x6b21a8, 0x7c2d12, 0x475569, 0x92400e],
        );
      }
    }
  }

  // =========================================================================
  // CITY 7: KOTA DEWATA (X: 242..368, Z: 220..346)
  // =========================================================================
  const c7BlockX = [263, 305, 347];
  const c7BlockZ = [241, 283, 325];
  for (let ix = 0; ix < c7BlockX.length; ix++) {
    for (let iz = 0; iz < c7BlockZ.length; iz++) {
      const bx = c7BlockX[ix];
      const bz = c7BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'dewata_bali';
      if (bx === 305 && bz === 283) bType = 'residential_park'; // Pura Candi Bentar Plaza
      else if (bx === 263 && bz === 283) bType = 'downtown_mall';
      else if (bx === 305 && bz === 241) bType = 'downtown_tower';
      else if (bx === 263 && bz === 241) bType = 'coastal_restaurants';
      else if (bx === 305 && bz === 325) bType = 'residential_apartments';
      else if (bx === 347 && bz === 325) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === 347 && bz === 241) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === 263 && bz === 325) {
        bType = 'downtown_tower';
      }

      blocks.push({
        id: `c7_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'dewata_bali',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c7_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === 305 && bz === 283) {
        // Dedicated Pura Candi Bentar & Meru Garuda Plaza
        benches.push({ x: bx - 5.4, y: SIDEWALK_HEIGHT, z: bz + 11.4, rotY: Math.PI });
        benches.push({ x: bx + 5.4, y: SIDEWALK_HEIGHT, z: bz + 11.4, rotY: Math.PI });
        pushCollider(colliders, 'c7_pura_b1', bx - 5.4, bz + 11.4, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c7_pura_b2', bx + 5.4, bz + 11.4, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.08, tint: 0x4a9452, kind: 'palm' });
          pushCollider(colliders, `c7_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.8, 0.8, 0, 5.0, 'prop', false);
        }
      } else if (bx === 263 && bz === 283) {
        addCityBuilding(
          {
            id: 'c7_ubud_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.0,
            style: 'mall',
            primaryColor: 0xf5ebe2,
            accentColor: 0xdb2777,
            hasAwning: true,
          },
          { name: 'Galeri Seni Ubud Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c7_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0xec4899);
        addParkedVehicle(parkedVehicles, colliders, 'c7_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0xf43f5e);
      } else if (bx === 305 && bz === 241) {
        addCityBuilding(
          {
            id: 'c7_sanur_tower',
            x: bx - 4.2,
            z: bz - 3.5,
            width: 12.8,
            depth: 12.8,
            height: 28,
            style: 'skyscraper',
            primaryColor: 0xf4e8ec,
            accentColor: 0xdb2777,
            hasSetback: false,
            hasSpire: true,
          },
          { name: 'Menara Sanur Dewata', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c7_dewata_offices',
            x: bx + 8.0,
            z: bz + 3.5,
            width: 8.8,
            depth: 10.5,
            height: 16,
            style: 'office',
            primaryColor: 0xebe0e4,
            accentColor: 0x9d174d,
          },
          { name: 'Kantor Pariwisata Dewata', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (bx === 263 && bz === 241) {
        addCityBuilding(
          {
            id: 'c7_jimbaran_bistro',
            x: bx - 5.8,
            z: bz - 3.5,
            width: 10.8,
            depth: 10.6,
            height: 6.2,
            style: 'restaurant',
            primaryColor: 0xf5e5d5,
            accentColor: 0xe11d48,
            hasAwning: true,
          },
          { name: 'Warung Laut Jimbaran', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c7_kintamani_cafe',
            x: bx + 6.0,
            z: bz + 4.2,
            width: 9.2,
            depth: 9.4,
            height: 5.4,
            style: 'restaurant',
            primaryColor: 0xf2e4d8,
            accentColor: 0xf59e0b,
            hasAwning: true,
          },
          { name: 'Kopi Kintamani Roastery', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === 305 && bz === 325) {
        addCityBuilding(
          {
            id: 'c7_seminyak_apt',
            x: bx - 5.2,
            z: bz - 3.0,
            width: 11.2,
            depth: 13.0,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xf4e8eb,
            accentColor: 0xbe185d,
            hasAwning: true,
          },
          { name: 'Vila Seminyak Residence', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c7_dewata_mart',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 8.8,
            depth: 9.5,
            height: 5.0,
            style: 'store',
            primaryColor: 0xf7f1e8,
            accentColor: 0xdb2777,
            hasAwning: true,
          },
          { name: 'Pasar Dewata Mart', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
      } else if (bx === 347 && bz === 325) {
        addCityBuilding(
          {
            id: 'c7_bali_factory',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 12.6,
            depth: 14.0,
            height: 9.0,
            style: 'factory',
            primaryColor: 0x8c878a,
            accentColor: 0xdb2777,
          },
          { name: 'Pabrik Tenun Dewata', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c7_dewata_warehouse',
            x: bx + 6.6,
            z: bz + 3.5,
            width: 9.2,
            depth: 13.0,
            height: 7.4,
            style: 'warehouse',
            primaryColor: 0x747780,
            accentColor: 0x831843,
          },
          { name: 'Depo Pelabuhan Selatan', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === 347 && bz === 241) {
        addCityBuilding(
          {
            id: 'c7_dewata_workshop',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 10.8,
            depth: 12.5,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x7c7f86,
            accentColor: 0xe11d48,
          },
          { name: 'Bengkel Nusa Dewata', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
      } else if (bx === 263 && bz === 325) {
        addCityBuilding(
          {
            id: 'c7_nusa_dua_resort_tower',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 30,
            style: 'skyscraper',
            primaryColor: 0xf4e8ee,
            accentColor: 0xbe185d,
            hasSetback: true,
          },
          { name: 'Nusa Dua Grand Resort Tower', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c7_canggu_residences',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.6,
            depth: 11.2,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xf5ebf0,
            accentColor: 0xdb2777,
            hasAwning: true,
          },
          { name: 'Canggu Oceanfront Suites', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c7_${ix}_${iz}`,
          bx,
          bz,
          'Dewata',
          [0xf8efe8, 0xf2e4dc, 0xefe7e2, 0xeae4dc],
          [0x9d174d, 0x9a3412, 0x0f766e, 0xb45309],
        );
      }
    }
  }

  // =========================================================================
  // CITY 8: KOTA MINANG (X: -84..84, Z: 480..606)
  // =========================================================================
  const c8BlockX = [-63, -21, 21, 63];
  const c8BlockZ = [501, 543, 585];
  for (let ix = 0; ix < c8BlockX.length; ix++) {
    for (let iz = 0; iz < c8BlockZ.length; iz++) {
      const bx = c8BlockX[ix];
      const bz = c8BlockZ[iz];
      let bType: BlockZone['type'] = 'residential_houses';
      let dist: DistrictId = 'minang_raya';
      if (bx === -21 && bz === 543) bType = 'residential_park'; // Istana Rumah Gadang & Jam Gadang Plaza
      else if (bx === 21 && bz === 543) bType = 'downtown_mall';
      else if (bx === -21 && bz === 501) bType = 'downtown_tower';
      else if (bx === 21 && bz === 501) bType = 'coastal_restaurants';
      else if (bx === -63 && bz === 543) bType = 'residential_apartments';
      else if (bx === -21 && bz === 585) bType = 'downtown_parking';
      else if (bx === 63 && bz === 501) {
        bType = 'industrial_factory';
        dist = 'industrial';
      } else if (bx === 63 && bz === 585) {
        bType = 'industrial_port';
        dist = 'industrial';
      } else if (bx === 21 && bz === 585) {
        bType = 'downtown_tower';
      }

      blocks.push({
        id: `c8_blk_${ix}_${iz}`,
        cx: bx,
        cz: bz,
        size: BLOCK_OUTER_SIZE,
        type: bType,
        district: dist,
        label: DISTRICT_LABELS[dist],
        cityId: 'minang_raya',
      });

      const lampOff = BLOCK_OUTER_SIZE * 0.5 - 1.1;
      for (const [lx, lz, rY] of [
        [bx - lampOff, bz - lampOff, Math.PI * 0.25],
        [bx + lampOff, bz + lampOff, -Math.PI * 0.75],
      ] as Array<[number, number, number]>) {
        lamps.push({ x: lx, y: SIDEWALK_HEIGHT, z: lz, rotY: rY });
        pushCollider(colliders, `c8_lamp_${lx}_${lz}`, lx, lz, 0.4, 0.4, 0, 5.0, 'prop', false);
      }

      if (bx === -21 && bz === 543) {
        // Dedicated Istana Rumah Gadang & Jam Gadang Heritage Park
        benches.push({ x: bx - 6.2, y: SIDEWALK_HEIGHT, z: bz + 11.4, rotY: Math.PI });
        benches.push({ x: bx + 6.2, y: SIDEWALK_HEIGHT, z: bz + 11.4, rotY: Math.PI });
        pushCollider(colliders, 'c8_gadang_b1', bx - 6.2, bz + 11.4, 2.1, 0.75, 0, 0.9, 'prop', false);
        pushCollider(colliders, 'c8_gadang_b2', bx + 6.2, bz + 11.4, 2.1, 0.75, 0, 0.9, 'prop', false);
        for (const [tx, tz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
          trees.push({ x: bx + tx, y: SIDEWALK_HEIGHT, z: bz + tz, scale: 1.06, tint: 0x3b7a45, kind: 'deciduous' });
          pushCollider(colliders, `c8_pt_${tx}_${tz}`, bx + tx, bz + tz, 0.85, 0.85, 0, 4.8, 'prop', false);
        }
      } else if (bx === 21 && bz === 543) {
        addCityBuilding(
          {
            id: 'c8_pasar_ateh_mall',
            x: bx,
            z: bz - 3.5,
            width: 21,
            depth: 13.5,
            height: 11.2,
            style: 'mall',
            primaryColor: 0xf4ebe0,
            accentColor: 0xea580c,
            hasAwning: true,
          },
          { name: 'Pasar Ateh Minang Mall', category: 'commercial', subtype: 'mall', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c8_mall_car1', bx - 5.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'classic', 0xf97316);
        addParkedVehicle(parkedVehicles, colliders, 'c8_mall_car2', bx + 4.5, SIDEWALK_HEIGHT, bz + 7.5, 0, 'sports', 0xea580c);
      } else if (bx === -21 && bz === 501) {
        addCityBuilding(
          {
            id: 'c8_menara_bundo',
            x: bx - 4.2,
            z: bz - 3.5,
            width: 12.8,
            depth: 12.8,
            height: 30,
            style: 'skyscraper',
            primaryColor: 0xf0e6d8,
            accentColor: 0xc2410c,
            hasSetback: false,
            hasSpire: true,
          },
          { name: 'Menara Bundo Kanduang', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c8_minang_offices',
            x: bx + 8.0,
            z: bz + 3.5,
            width: 8.8,
            depth: 10.5,
            height: 17,
            style: 'office',
            primaryColor: 0xe6ddd0,
            accentColor: 0x9a3412,
          },
          { name: 'Kantor Perdagangan Ranah Minang', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
      } else if (bx === 21 && bz === 501) {
        addCityBuilding(
          {
            id: 'c8_restoran_rendang',
            x: bx - 5.8,
            z: bz - 3.5,
            width: 10.8,
            depth: 10.6,
            height: 6.2,
            style: 'restaurant',
            primaryColor: 0xf5e5d2,
            accentColor: 0xea580c,
            hasAwning: true,
          },
          { name: 'Rumah Makan Ranah Minang', category: 'commercial', subtype: 'restaurant', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c8_kopi_padang',
            x: bx + 6.0,
            z: bz + 4.2,
            width: 9.2,
            depth: 9.4,
            height: 5.4,
            style: 'restaurant',
            primaryColor: 0xf2e4d5,
            accentColor: 0xb45309,
            hasAwning: true,
          },
          { name: 'Kedai Kopi Ngarai Sianok', category: 'commercial', subtype: 'cafe', doorStyle: 'storefront' },
        );
      } else if (bx === -63 && bz === 543) {
        addCityBuilding(
          {
            id: 'c8_bukittinggi_apt',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.2,
            depth: 13.0,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xeee4d8,
            accentColor: 0xc2410c,
            hasAwning: true,
          },
          { name: 'Apartemen Bukittinggi Asri', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c8_minang_mart',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 8.8,
            depth: 9.5,
            height: 5.0,
            style: 'store',
            primaryColor: 0xf7f1e7,
            accentColor: 0xea580c,
            hasAwning: true,
          },
          { name: 'Toko Minang Sejati', category: 'commercial', subtype: 'convenience_store', doorStyle: 'storefront' },
        );
      } else if (bx === -21 && bz === 585) {
        addCityBuilding(
          {
            id: 'c8_pusat_songket',
            x: bx - 5.4,
            z: bz - 2.5,
            width: 12.2,
            depth: 14.0,
            height: 20,
            style: 'office',
            primaryColor: 0xebe2d5,
            accentColor: 0xb45309,
            hasSetback: true,
          },
          { name: 'Pusat Tenun Songket Minang', category: 'business', subtype: 'office', doorStyle: 'glass_double' },
        );
        addParkedVehicle(parkedVehicles, colliders, 'c8_lot_car1', bx + 6.5, SIDEWALK_HEIGHT, bz - 4.0, Math.PI * 0.5, 'offroad', 0xc2410c);
      } else if (bx === 63 && bz === 501) {
        addCityBuilding(
          {
            id: 'c8_minang_factory',
            x: bx - 4.8,
            z: bz - 3.5,
            width: 12.8,
            depth: 14.2,
            height: 9.2,
            style: 'factory',
            primaryColor: 0x8c8780,
            accentColor: 0xea580c,
          },
          { name: 'Pabrik Kopi & Rempah Minang', category: 'industrial', subtype: 'factory', doorStyle: 'industrial' },
        );
        addCityBuilding(
          {
            id: 'c8_minang_warehouse',
            x: bx + 6.6,
            z: bz + 3.5,
            width: 9.2,
            depth: 13.0,
            height: 7.4,
            style: 'warehouse',
            primaryColor: 0x747780,
            accentColor: 0x7c2d12,
          },
          { name: 'Gudang Ekspedisi Minang', category: 'industrial', subtype: 'warehouse', doorStyle: 'industrial' },
        );
      } else if (bx === 63 && bz === 585) {
        addCityBuilding(
          {
            id: 'c8_minang_workshop',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 10.8,
            depth: 12.5,
            height: 8.0,
            style: 'workshop',
            primaryColor: 0x7a7e86,
            accentColor: 0xf97316,
          },
          { name: 'Bengkel Otomotif Ranah Minang', category: 'industrial', subtype: 'workshop', doorStyle: 'industrial' },
        );
      } else if (bx === 21 && bz === 585) {
        addCityBuilding(
          {
            id: 'c8_grand_padang_tower',
            x: bx - 5.2,
            z: bz - 3.5,
            width: 11.8,
            depth: 13.5,
            height: 30,
            style: 'skyscraper',
            primaryColor: 0xf1e6d8,
            accentColor: 0x9a3412,
            hasSetback: true,
          },
          { name: 'Grand Minang Heritage Hotel', category: 'business', subtype: 'corporate', doorStyle: 'glass_double' },
        );
        addCityBuilding(
          {
            id: 'c8_ngarai_residences',
            x: bx + 6.5,
            z: bz + 4.5,
            width: 9.6,
            depth: 11.2,
            height: 19.5,
            style: 'apartment',
            primaryColor: 0xf3e9db,
            accentColor: 0xc2410c,
            hasAwning: true,
          },
          { name: 'Apartemen Ngarai Sianok', category: 'residential', subtype: 'apartment', doorStyle: 'glass_double' },
        );
      } else {
        addResidentialHouseQuad(
          `c8_${ix}_${iz}`,
          bx,
          bz,
          'Minang',
          [0xf7efe4, 0xede2d3, 0xf2e8d8, 0xe8dfd3],
          [0xc2410c, 0x9a3412, 0x475569, 0xb45309],
        );
      }
    }
  }

  // =========================================================================
  // 8 INTERNATIONAL AIRPORTS (100% ENTERABLE TERMINALS + BOARDABLE JETS)
  // =========================================================================
  const airports: AirportSpec[] = [
    {
      id: 'airport_liberty',
      cityId: 'liberty_metro',
      name: 'Liberty International Airport',
      code: 'LBY',
      terminalBuildingId: 'airport_liberty_terminal',
      centerX: -148,
      centerZ: -142,
      apronMinX: -214,
      apronMaxX: -84,
      apronMinZ: -172,
      apronMaxZ: -112,
      runwayStartX: -206,
      runwayEndX: -92,
      runwayZ: -134,
      gateJetX: -152,
      gateJetZ: -145,
      gateJetYaw: 0.28,
      arrivalSpawnX: -154,
      arrivalSpawnZ: -148,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [
        { minX: -89, maxX: -79, minZ: -130, maxZ: -84 },
        { minX: -170, maxX: -79, minZ: -132, maxZ: -120 },
      ],
    },
    {
      id: 'airport_emerald',
      cityId: 'emerald_bay',
      name: 'Emerald Bay International Airport',
      code: 'EMB',
      terminalBuildingId: 'airport_emerald_terminal',
      centerX: 450,
      centerZ: -20,
      apronMinX: 396,
      apronMaxX: 508,
      apronMinZ: -64,
      apronMaxZ: 14,
      runwayStartX: 404,
      runwayEndX: 500,
      runwayZ: -2,
      gateJetX: 450,
      gateJetZ: -20,
      gateJetYaw: 0.2,
      arrivalSpawnX: 444,
      arrivalSpawnZ: -31,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: 368, maxX: 406, minZ: -5, maxZ: 5 }],
    },
    {
      id: 'airport_highland',
      cityId: 'aero_highland',
      name: 'Highland Aero International Airport',
      code: 'HLD',
      terminalBuildingId: 'airport_highland_terminal',
      centerX: -164,
      centerZ: -306,
      apronMinX: -226,
      apronMaxX: -106,
      apronMinZ: -350,
      apronMaxZ: -270,
      runwayStartX: -216,
      runwayEndX: -114,
      runwayZ: -288,
      gateJetX: -162,
      gateJetZ: -307,
      gateJetYaw: 0.22,
      arrivalSpawnX: -164,
      arrivalSpawnZ: -318,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: -127, maxX: -84, minZ: -309, maxZ: -299 }],
    },
    {
      id: 'airport_golden',
      cityId: 'golden_horizon',
      name: 'Golden Horizon International Airport',
      code: 'GZH',
      terminalBuildingId: 'airport_golden_terminal',
      centerX: -164,
      centerZ: 274,
      apronMinX: -226,
      apronMaxX: -106,
      apronMinZ: 228,
      apronMaxZ: 312,
      runwayStartX: -216,
      runwayEndX: -114,
      runwayZ: 296,
      gateJetX: -162,
      gateJetZ: 278,
      gateJetYaw: 0.24,
      arrivalSpawnX: -164,
      arrivalSpawnZ: 260,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: -127, maxX: -84, minZ: 257, maxZ: 267 }],
    },
    {
      id: 'airport_jayakarta',
      cityId: 'jayakarta',
      name: 'Bandara Internasional Nusantara',
      code: 'JKT',
      terminalBuildingId: 'airport_jayakarta_terminal',
      centerX: -440,
      centerZ: -20,
      apronMinX: -498,
      apronMaxX: -384,
      apronMinZ: -64,
      apronMaxZ: 14,
      runwayStartX: -490,
      runwayEndX: -394,
      runwayZ: -2,
      gateJetX: -440,
      gateJetZ: -20,
      gateJetYaw: 0.22,
      arrivalSpawnX: -434,
      arrivalSpawnZ: -31,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: -395, maxX: -368, minZ: -5, maxZ: 5 }],
    },
    {
      id: 'airport_mataram',
      cityId: 'mataram_heritage',
      name: 'Bandara Internasional Mataram',
      code: 'MTR',
      terminalBuildingId: 'airport_mataram_terminal',
      centerX: 450,
      centerZ: -284,
      apronMinX: 396,
      apronMaxX: 508,
      apronMinZ: -324,
      apronMaxZ: -244,
      runwayStartX: 404,
      runwayEndX: 500,
      runwayZ: -262,
      gateJetX: 450,
      gateJetZ: -280,
      gateJetYaw: 0.2,
      arrivalSpawnX: 444,
      arrivalSpawnZ: -292,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: 368, maxX: 406, minZ: -267, maxZ: -257 }],
    },
    {
      id: 'airport_dewata',
      cityId: 'dewata_bali',
      name: 'Bandara Internasional Dewata',
      code: 'DWT',
      terminalBuildingId: 'airport_dewata_terminal',
      centerX: 450,
      centerZ: 284,
      apronMinX: 396,
      apronMaxX: 508,
      apronMinZ: 244,
      apronMaxZ: 324,
      runwayStartX: 404,
      runwayEndX: 500,
      runwayZ: 306,
      gateJetX: 450,
      gateJetZ: 286,
      gateJetYaw: 0.2,
      arrivalSpawnX: 444,
      arrivalSpawnZ: 274,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: 368, maxX: 406, minZ: 257, maxZ: 267 }],
    },
    {
      id: 'airport_minang',
      cityId: 'minang_raya',
      name: 'Bandara Internasional Minang',
      code: 'MNG',
      terminalBuildingId: 'airport_minang_terminal',
      centerX: -164,
      centerZ: 540,
      apronMinX: -226,
      apronMaxX: -106,
      apronMinZ: 500,
      apronMaxZ: 580,
      runwayStartX: -216,
      runwayEndX: -114,
      runwayZ: 562,
      gateJetX: -162,
      gateJetZ: 542,
      gateJetYaw: 0.22,
      arrivalSpawnX: -164,
      arrivalSpawnZ: 528,
      arrivalSpawnYaw: Math.PI,
      connectorRects: [{ minX: -127, maxX: -84, minZ: 517, maxZ: 527 }],
    },
  ];

  // Enterable Airport Terminals + ATC & Hangar colliders
  addCityBuilding(
    {
      id: 'airport_liberty_terminal',
      x: -154,
      z: -158,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xe2e8f0,
      accentColor: 0x0284c7,
      hasAwning: true,
    },
    {
      name: 'Liberty International Terminal',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_lby_atc', -182, -158, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_lby_hangar', -114, -156, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_emerald_terminal',
      x: 444,
      z: -48,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xe2f0ec,
      accentColor: 0x0d9488,
      hasAwning: true,
    },
    {
      name: 'Emerald Bay Airport Terminal',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_emb_atc', 416, -48, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_emb_hangar', 484, -46, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_highland_terminal',
      x: -164,
      z: -334,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xe5ebf5,
      accentColor: 0x2563eb,
      hasAwning: true,
    },
    {
      name: 'Highland Aero Terminal',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_hld_atc', -192, -334, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_hld_hangar', -124, -332, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_golden_terminal',
      x: -164,
      z: 242,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xf4ede0,
      accentColor: 0xd97706,
      hasAwning: true,
    },
    {
      name: 'Golden Horizon Terminal',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_gzh_atc', -192, 242, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_gzh_hangar', -124, 244, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_jayakarta_terminal',
      x: -436,
      z: -48,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xf0ebe4,
      accentColor: 0xef4444,
      hasAwning: true,
    },
    {
      name: 'Terminal Nusantara Jayakarta',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_jkt_atc', -464, -48, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_jkt_hangar', -404, -46, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_mataram_terminal',
      x: 448,
      z: -308,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xede6f2,
      accentColor: 0x9333ea,
      hasAwning: true,
    },
    {
      name: 'Terminal Internasional Mataram',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_mtr_atc', 420, -308, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_mtr_hangar', 488, -306, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_dewata_terminal',
      x: 448,
      z: 258,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xf4e8ec,
      accentColor: 0xdb2777,
      hasAwning: true,
    },
    {
      name: 'Terminal Internasional Dewata',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_dwt_atc', 420, 258, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_dwt_hangar', 488, 260, 22, 18, 0, 10, 'building', true);

  addCityBuilding(
    {
      id: 'airport_minang_terminal',
      x: -164,
      z: 514,
      width: 36,
      depth: 14,
      height: 9,
      style: 'airport_terminal',
      primaryColor: 0xf5ece0,
      accentColor: 0xea580c,
      hasAwning: true,
    },
    {
      name: 'Terminal Internasional Minang',
      category: 'business',
      subtype: 'airport_terminal',
      doorSide: 'south',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'ap_mng_atc', -192, 514, 6.2, 6.2, 0, 26, 'building', true);
  pushCollider(colliders, 'ap_mng_hangar', -124, 516, 22, 18, 0, 10, 'building', true);

  // Coastline & Outer Water Barriers (bridges, beach, coastal pier & marina boat ramps stay open!)
  // City 1 East coast: wharf (z -85..-14), East bridge opening (z -7..7), open ocean beach & pier (z 7..94)
  pushCollider(colliders, 'sea_c1_e_top', 95.3, -90.5, 0.8, 9.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_e_mid', 95.3, -10.5, 0.8, 6.5, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_wharf_e_top', 103.3, -85.75, 0.8, 1.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_wharf_e_n', 103.3, -49.5, 0.8, 49.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_wharf_e_s', 103.3, -15.5, 0.8, 3.0, 0, 4, 'barrier', false);
  // Harbor Ferry Terminal Concierge Pavilion on Liberty Wharf (clear of roads, crane & containers)
  pushCollider(colliders, 'harbor_ferry_terminal', 96.4, -21.0, 5.4, 8.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 5.2, 'building', true);
  // City 1 North coast (open at x -7..7 for North Bridge and x -89..-79 for Liberty Airport road)
  pushCollider(colliders, 'sea_c1_n_e', 51.0, -95.2, 87.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_n_w1', -43.0, -95.2, 71.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_n_w2', -92.0, -95.2, 6.0, 0.8, 0, 4, 'barrier', false);
  // City 1 West & South coast (West split around z=-7..7 for Bridge and z=78.5..85.5 for Zoo Overpass; South split around x=-7..7 and x=35..49 for Samudra Bridge)
  pushCollider(colliders, 'sea_c1_w_n', -95.5, -51.25, 0.8, 88.5, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_w_s1', -95.5, 42.75, 0.8, 71.5, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_w_s2', -95.5, 90.5, 0.8, 10.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_s_w', -51.25, 95.2, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_s_e1', 21.0, 95.2, 28.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c1_s_e2', 78.5, 95.2, 59.0, 0.8, 0, 4, 'barrier', false);

  // City 2 (Emerald Bay) perimeter seawalls (open at East Bridge z=-7..7, Marina Ramp z=22..44, East Airport x=382 z=-5..5, North & South Bridges x=277..291)
  pushCollider(colliders, 'sea_c2_w_n', 233.0, -51.0, 0.8, 87.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_w_s1', 233.0, 14.5, 0.8, 15.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_w_s2', 233.0, 69.5, 0.8, 51.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_n_w', 255.0, -95.2, 44.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_n_e', 337.0, -95.2, 91.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_s_w', 255.0, 95.2, 44.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_s_e', 337.0, 95.2, 91.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_e_n', 382.0, -50.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c2_e_s', 382.0, 50.5, 0.8, 89.0, 0, 4, 'barrier', false);

  // City 3 (Aero Highland) perimeter seawalls (open at South z=-210 x=-7..7, West Airport x=-95 z=-309..-299, East Bridge z=-269..-255)
  pushCollider(colliders, 'sea_c3_s_w', -51.0, -210.0, 87.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c3_s_e', 51.0, -210.0, 87.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c3_n', 0.0, -358.0, 191.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c3_e_n', 95.5, -313.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c3_e_s', 95.5, -232.5, 0.8, 45.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c3_w_s', -95.5, -254.0, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c3_w_n', -95.5, -334.0, 0.8, 49.0, 0, 4, 'barrier', false);

  // City 4 (Golden Horizon) perimeter seawalls (open at North z=210 x=-7..7, West Zoo z=213..227, West Airport z=257..267, East Bridge z=255..269, South Minang Bridge x=-7..7)
  pushCollider(colliders, 'sea_c4_n_w', -51.25, 210.0, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_n_e', 51.25, 210.0, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_s_w', -51.25, 358.0, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_s_e', 51.25, 358.0, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_e_n', 95.5, 232.5, 0.8, 45.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_e_s', 95.5, 313.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_w_n', -95.5, 242.0, 0.8, 30.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c4_w_s', -95.5, 312.5, 0.8, 91.0, 0, 4, 'barrier', false);

  // City 5 (Kota Jayakarta) perimeter seawalls (open at East z=-7..7, West x=-390 z=-5..5, South x=-333..-319 for Jembatan Jayakarta-Cendekia & x=-249..-235 for Jembatan Jayakarta-Zoo)
  pushCollider(colliders, 'sea_c5_e_n', -235.0, -51.25, 0.8, 88.5, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c5_e_s', -235.0, 51.25, 0.8, 88.5, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c5_n', -312.5, -95.2, 155.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c5_s_w', -361.5, 95.2, 57.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c5_s_e', -284.0, 95.2, 70.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c5_w_n', -390.0, -50.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c5_w_s', -390.0, 50.5, 0.8, 89.0, 0, 4, 'barrier', false);

  // City 6 (Kota Mataram) perimeter seawalls (open at West z=-269..-255, South x=277..291, East Airport z=-267..-257)
  pushCollider(colliders, 'sea_c6_w_n', 233.0, -313.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c6_w_s', 233.0, -232.5, 0.8, 45.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c6_n', 307.5, -358.0, 150.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c6_s_w', 255.0, -210.0, 44.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c6_s_e', 337.0, -210.0, 91.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c6_e_n', 382.0, -312.5, 0.8, 91.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c6_e_s', 382.0, -233.5, 0.8, 47.0, 0, 4, 'barrier', false);

  // City 7 (Kota Dewata) perimeter seawalls (open at West z=255..269, North x=277..291, East Airport z=257..267)
  pushCollider(colliders, 'sea_c7_w_n', 233.0, 232.5, 0.8, 45.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c7_w_s', 233.0, 313.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c7_s', 307.5, 358.0, 150.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c7_n_w', 255.0, 210.0, 44.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c7_n_e', 337.0, 210.0, 91.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c7_e_n', 382.0, 233.5, 0.8, 47.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c7_e_s', 382.0, 312.5, 0.8, 91.0, 0, 4, 'barrier', false);

  // City 8 (Kota Minang) perimeter seawalls (open at North z=470 x=-7..7 & West Airport x=-95.5 z=517..527)
  pushCollider(colliders, 'sea_c8_n_w', -51.25, 470.0, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c8_n_e', 51.25, 470.0, 88.5, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c8_s', 0.0, 618.0, 191.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c8_e_n', 95.5, 492.5, 0.8, 45.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c8_e_s', 95.5, 573.5, 0.8, 89.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c8_w_n', -95.5, 493.5, 0.8, 47.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_c8_w_s', -95.5, 572.5, 0.8, 91.0, 0, 4, 'barrier', false);

  // =========================================================================
  // NUSANTARA LANDMARKS (ONE DEDICATED ARCHITECTURAL MONUMENT PER CITY!)
  // =========================================================================
  const monuments: CityLayout['monuments'] = [
    {
      id: 'nusa_liberty_joglo',
      cityId: 'liberty_metro',
      kind: 'pendopo_joglo',
      name: 'Pendopo Joglo Nusantara',
      x: 27.2,
      y: SIDEWALK_HEIGHT,
      z: 29.8,
      rotY: -Math.PI * 0.5,
      scale: 1.0,
    },
    {
      id: 'nusa_emerald_pinisi',
      cityId: 'emerald_bay',
      kind: 'kapal_pinisi',
      name: 'Kapal Pinisi Nusantara',
      x: 215.0,
      y: WATER_SURFACE_Y,
      z: 34.0,
      rotY: 0.25,
      scale: 1.0,
    },
    {
      id: 'nusa_highland_tongkonan',
      cityId: 'aero_highland',
      kind: 'rumah_tongkonan',
      name: 'Rumah Tongkonan Nusantara',
      x: -13.0,
      y: SIDEWALK_HEIGHT,
      z: -275.5,
      rotY: 0,
      scale: 1.0,
    },
    {
      id: 'nusa_golden_siger',
      cityId: 'golden_horizon',
      kind: 'tugu_siger',
      name: 'Tugu Siger Agung Nusantara',
      x: -56.2,
      y: SIDEWALK_HEIGHT,
      z: 276.0,
      rotY: 0,
      scale: 1.0,
    },
    {
      id: 'nusa_jayakarta_monas',
      cityId: 'jayakarta',
      kind: 'monas_nusantara',
      name: 'Monumen Tugu Nusantara (Monas)',
      x: -305.0,
      y: SIDEWALK_HEIGHT,
      z: -21.0,
      rotY: 0,
      scale: 1.0,
    },
    {
      id: 'nusa_mataram_candi',
      cityId: 'mataram_heritage',
      kind: 'candi_agung',
      name: 'Candi Agung Nusantara',
      x: 305.0,
      y: SIDEWALK_HEIGHT,
      z: -283.0,
      rotY: 0,
      scale: 1.0,
    },
    {
      id: 'nusa_dewata_pura',
      cityId: 'dewata_bali',
      kind: 'pura_garuda',
      name: 'Pura Candi Bentar & Meru Garuda',
      x: 305.0,
      y: SIDEWALK_HEIGHT,
      z: 283.0,
      rotY: 0,
      scale: 1.0,
    },
    {
      id: 'nusa_minang_gadang',
      cityId: 'minang_raya',
      kind: 'rumah_gadang',
      name: 'Istana Rumah Gadang & Jam Gadang',
      x: -21.0,
      y: SIDEWALK_HEIGHT,
      z: 543.0,
      rotY: 0,
      scale: 1.0,
    },
  ];

  // Physical Colliders for each Nusantara Monument
  pushCollider(colliders, 'nusa_liberty_joglo_col', 27.2, 29.8, 5.8, 5.4, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 6.5, 'building', true);
  pushCollider(colliders, 'nusa_emerald_pinisi_col', 215.0, 34.0, 4.2, 13.0, -1.5, 9.0, 'building', true);
  pushCollider(colliders, 'nusa_highland_tongkonan_col', -13.0, -275.5, 6.0, 7.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 7.5, 'building', true);
  pushCollider(colliders, 'nusa_golden_siger_col', -56.2, 276.0, 5.8, 4.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 8.5, 'building', true);
  pushCollider(colliders, 'nusa_jayakarta_monas_col', -305.0, -21.0, 11.2, 11.2, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 38.0, 'building', true);
  pushCollider(colliders, 'nusa_mataram_candi_col', 305.0, -283.0, 13.6, 13.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 18.0, 'building', true);
  pushCollider(colliders, 'nusa_dewata_pura_col', 305.0, 283.0, 13.2, 13.2, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 16.5, 'building', true);
  pushCollider(colliders, 'nusa_minang_gadang_col', -21.0, 543.0, 14.5, 11.2, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 14.0, 'building', true);

  // Landmarks for all 8 cities (including Nusantara heritage pins), Bridges, Airports & Coral Reef Dive Site
  landmarks.push(
    { id: 'lm_underwater_reef', label: 'Coral Reef & Shipwreck', shortCode: 'UW', district: 'coastal', x: 165, z: 58, color: '#06b6d4' },
    { id: 'lm_bridge_eh', label: 'Grand Harbor Bridge', shortCode: 'BR', district: 'bridge', x: 165, z: 0, color: '#38bdf8' },
    { id: 'lm_bridge_ns', label: 'Northern Skyway Bridge', shortCode: 'BR', district: 'bridge', x: 0, z: -155, color: '#f59e0b' },
    { id: 'lm_bridge_ls', label: 'Golden Sunset Bridge', shortCode: 'BR', district: 'bridge', x: 0, z: 155, color: '#f97316' },
    { id: 'lm_bridge_wn', label: 'Jembatan Merah Putih Barat', shortCode: 'BR', district: 'bridge', x: -165, z: 0, color: '#ef4444' },
    { id: 'lm_bridge_neh', label: 'Jembatan Mataram–Highland', shortCode: 'BR', district: 'bridge', x: 165, z: -262, color: '#a855f7' },
    { id: 'lm_bridge_nee', label: 'Jembatan Selat Mataram', shortCode: 'BR', district: 'bridge', x: 284, z: -152, color: '#10b981' },
    { id: 'lm_bridge_seg', label: 'Jembatan Dewata–Horizon', shortCode: 'BR', district: 'bridge', x: 165, z: 262, color: '#ec4899' },
    { id: 'lm_bridge_see', label: 'Jembatan Nusa Dewata', shortCode: 'BR', district: 'bridge', x: 284, z: 152, color: '#14b8a6' },
    { id: 'lm_bridge_sm', label: 'Jembatan Sutan Minang', shortCode: 'BR', district: 'bridge', x: 0, z: 414, color: '#f97316' },
    { id: 'lm_nusa_joglo', label: 'Pendopo Joglo Nusantara', shortCode: 'JG', district: 'coastal', x: 27.2, z: 29.8, color: '#f59e0b' },
    { id: 'lm_c2_tower', label: 'Emerald Sky Tower', shortCode: 'ET', district: 'bay_marina', x: 301, z: -25, color: '#10b981' },
    { id: 'lm_nusa_pinisi', label: 'Kapal Pinisi Nusantara', shortCode: 'PN', district: 'bay_marina', x: 215, z: 34, color: '#34d399' },
    { id: 'lm_c2_mall', label: 'Marina Harbor Mall', shortCode: 'MM', district: 'bay_marina', x: 263, z: -21, color: '#22d3ee' },
    { id: 'lm_c2_airport', label: 'Emerald Bay Airport', shortCode: 'AP', district: 'airport', x: 432, z: -20, color: '#a78bfa' },
    { id: 'lm_c3_obs', label: 'Aero Observatory', shortCode: 'AO', district: 'highland_tech', x: -25, z: -287, color: '#38bdf8' },
    { id: 'lm_nusa_tongkonan', label: 'Rumah Tongkonan Nusantara', shortCode: 'TK', district: 'highland_tech', x: -13, z: -275.5, color: '#38bdf8' },
    { id: 'lm_c3_mall', label: 'Skyline Atrium Mall', shortCode: 'SM', district: 'highland_tech', x: 21, z: -283, color: '#60a5fa' },
    { id: 'lm_c3_airport', label: 'Highland Aero Airport', shortCode: 'AP', district: 'airport', x: -152, z: -306, color: '#a78bfa' },
    { id: 'lm_c4_spire', label: 'Golden Horizon Spire', shortCode: 'GS', district: 'suncrest_bay', x: -25, z: 279, color: '#eab308' },
    { id: 'lm_nusa_siger', label: 'Tugu Siger Agung Nusantara', shortCode: 'SG', district: 'suncrest_bay', x: -56.2, z: 276, color: '#fbbf24' },
    { id: 'lm_c4_mall', label: 'Suncrest Galleria Mall', shortCode: 'GM', district: 'suncrest_bay', x: 21, z: 280, color: '#f97316' },
    { id: 'lm_c4_airport', label: 'Golden Horizon Airport', shortCode: 'AP', district: 'airport', x: -152, z: 276, color: '#a78bfa' },
    { id: 'lm_c5_monas', label: 'Monumen Tugu Nusantara (Monas)', shortCode: 'MN', district: 'jayakarta_nusantara', x: -305, z: -21, color: '#ef4444' },
    { id: 'lm_c5_airport', label: 'Bandara Nusantara (JKT)', shortCode: 'AP', district: 'airport', x: -440, z: -20, color: '#a78bfa' },
    { id: 'lm_c6_candi', label: 'Candi Agung Nusantara', shortCode: 'CN', district: 'mataram_heritage', x: 305, z: -283, color: '#a855f7' },
    { id: 'lm_c6_airport', label: 'Bandara Mataram (MTR)', shortCode: 'AP', district: 'airport', x: 438, z: -284, color: '#a78bfa' },
    { id: 'lm_c7_pura', label: 'Pura Candi Bentar & Garuda', shortCode: 'PR', district: 'dewata_bali', x: 305, z: 283, color: '#ec4899' },
    { id: 'lm_c7_airport', label: 'Bandara Dewata (DWT)', shortCode: 'AP', district: 'airport', x: 438, z: 284, color: '#a78bfa' },
    { id: 'lm_c8_gadang', label: 'Rumah Gadang & Jam Gadang', shortCode: 'RG', district: 'minang_raya', x: -21, z: 543, color: '#f97316' },
    { id: 'lm_c8_airport', label: 'Bandara Minang (MNG)', shortCode: 'AP', district: 'airport', x: -152, z: 540, color: '#a78bfa' },
    { id: 'lm_city_zoo', label: 'Taman Margasatwa Kota (Zoo)', shortCode: 'ZOO', district: 'zoo_park', x: -192, z: 140, color: '#22c55e' },
    { id: 'lm_zoo_oceanarium', label: 'Oseanarium Bawah Laut (Zoo)', shortCode: 'OCN', district: 'zoo_park', x: -189, z: 183, color: '#0ea5e9' },
    { id: 'lm_island_karang', label: 'Pulau Landmark Nusantara', shortCode: 'ISL', district: 'island_expansion', x: 168, z: 140, color: '#10b981' },
    { id: 'lm_taipei_101', label: 'Gedung Taipei 101 (168m)', shortCode: 'T101', district: 'island_expansion', x: 153, z: 123, color: '#14b8a6' },
    { id: 'lm_petronas', label: 'Menara Kembar Petronas (154m)', shortCode: 'PET', district: 'island_expansion', x: 185, z: 123, color: '#38bdf8' },
    { id: 'lm_borobudur', label: 'Candi Borobudur Nusantara', shortCode: 'BRB', district: 'island_expansion', x: 168, z: 160, color: '#f59e0b' },
    { id: 'lm_bridge_island', label: 'Jembatan Pulau Landmark', shortCode: 'BR', district: 'bridge', x: 120, z: 110, color: '#10b981' },
    { id: 'lm_island_hijau', label: 'Pulau Nusa Hijau (Ekspansi)', shortCode: 'ISL', district: 'island_expansion', x: 166, z: -142, color: '#38bdf8' },
    { id: 'lm_island_cendana', label: 'Pulau Cendana Selatan', shortCode: 'ISL', district: 'island_expansion', x: 168, z: 336, color: '#f59e0b' },
    { id: 'lm_island_samudra', label: 'Pulau Samudra Barat', shortCode: 'ISL', district: 'island_expansion', x: -296, z: -218, color: '#a855f7' },
    { id: 'lm_island_bali_baru', label: 'Pulau Bali Baru (Gunung & Pantai)', shortCode: 'BALI', district: 'island_expansion', x: BALI_PARADISE_ISLAND.cx, z: BALI_PARADISE_ISLAND.cz, color: '#f59e0b' },
    { id: 'lm_bridge_cendekia', label: 'Jembatan Jayakarta–Cendekia', shortCode: 'BR', district: 'bridge', x: -326, z: 114, color: '#10b981' },
    { id: 'lm_mil_hq', label: 'Pangkalan Militer Garuda', shortCode: 'MIL', district: 'new_island_military', x: -346, z: 205, color: '#22c55e' },
    { id: 'lm_school_complex', label: 'Sekolah SD·SMP·SMA Nusantara', shortCode: 'SCH', district: 'new_island_campus', x: -308, z: 169, color: '#facc15' },
    { id: 'lm_university', label: 'Universitas Cendekia Nusantara', shortCode: 'UNI', district: 'new_island_campus', x: -311.5, z: 209, color: '#3b82f6' },
    ...UNDERGROUND_CITY_LANDMARKS,
    ...UNDERWATER_CITY_LANDMARKS,
    ...SPACE_CITY_LANDMARKS,
    ...EARTH_CORE_LANDMARKS,
  );

  // Additional Rooftops for City 2, City 3 & City 4 iconic towers
  const extraRooftops: RooftopSpec[] = [
    {
      id: 'roof_emerald_tower',
      buildingId: 'c2_emerald_tower',
      name: 'Emerald Skydeck & Helipad',
      minX: 301 - 6.75,
      maxX: 301 + 6.75,
      minZ: -25 - 6.75,
      maxZ: -25 + 6.75,
      y: SIDEWALK_HEIGHT + 44,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 304.8, z: -28.6, yaw: 0, targetFloor: 22 },
      props: [
        { id: 'rt_et_stair', kind: 'stairhouse', x: 304.8, z: -30.3, width: 3.2, depth: 2.8, height: 3.0, color: 0x0f766e },
        { id: 'rt_et_tele', kind: 'telescope', x: 296.0, z: -19.8, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_et_bench', kind: 'bench', x: 303.5, z: -20.2, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_aero_observatory',
      buildingId: 'c3_aero_observatory',
      name: 'Aero Observatory Skydeck',
      minX: -25.2 - 6.75,
      maxX: -25.2 + 6.75,
      minZ: -287 - 6.75,
      maxZ: -287 + 6.75,
      y: SIDEWALK_HEIGHT + 48,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -21.0, z: -290.6, yaw: 0, targetFloor: 22 },
      props: [
        { id: 'rt_ao_stair', kind: 'stairhouse', x: -21.0, z: -292.3, width: 3.2, depth: 2.8, height: 3.0, color: 0x1e40af },
        { id: 'rt_ao_tele', kind: 'telescope', x: -29.8, z: -281.8, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_ao_bench', kind: 'bench', x: -22.2, z: -282.2, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_golden_spire',
      buildingId: 'c4_golden_spire',
      name: 'Golden Spire Skydeck',
      minX: -25.2 - 6.75,
      maxX: -25.2 + 6.75,
      minZ: 279.0 - 6.75,
      maxZ: 279.0 + 6.75,
      y: SIDEWALK_HEIGHT + 46,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -21.0, z: 275.4, yaw: 0, targetFloor: 22 },
      props: [
        { id: 'rt_gs_stair', kind: 'stairhouse', x: -21.0, z: 273.7, width: 3.2, depth: 2.8, height: 3.0, color: 0xb45309 },
        { id: 'rt_gs_tele', kind: 'telescope', x: -29.8, z: 284.2, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_gs_bench', kind: 'bench', x: -22.2, z: 283.8, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_menara_garuda',
      buildingId: 'c5_menara_garuda',
      name: 'Garuda Nusantara Skydeck',
      minX: -309.2 - 6.5,
      maxX: -309.2 + 6.5,
      minZ: 17.5 - 6.5,
      maxZ: 17.5 + 6.5,
      y: SIDEWALK_HEIGHT + 36,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -305.2, z: 15.1, yaw: 0, targetFloor: 10 },
      props: [
        { id: 'rt_mg_stair', kind: 'stairhouse', x: -305.2, z: 13.4, width: 3.2, depth: 2.8, height: 3.0, color: 0xb91c1c },
        { id: 'rt_mg_tele', kind: 'telescope', x: -314.0, z: 22.4, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_mg_bench', kind: 'bench', x: -306.5, z: 22.2, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_menara_merdeka',
      buildingId: 'c5_menara_merdeka',
      name: 'Merdeka Nusantara Skydeck',
      minX: -309.2 - 6.4,
      maxX: -309.2 + 6.4,
      minZ: -66.5 - 6.5,
      maxZ: -66.5 + 6.5,
      y: SIDEWALK_HEIGHT + 38,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -305.2, z: -68.9, yaw: 0, targetFloor: 10 },
      props: [
        { id: 'rt_mm_stair', kind: 'stairhouse', x: -305.2, z: -70.6, width: 3.2, depth: 2.8, height: 3.0, color: 0xdc2626 },
        { id: 'rt_mm_tele', kind: 'telescope', x: -314.0, z: -61.5, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_mm_bench', kind: 'bench', x: -306.5, z: -61.7, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_menara_mataram',
      buildingId: 'c6_menara_mataram',
      name: 'Menara Mataram Heritage Skydeck',
      minX: 300.8 - 6.4,
      maxX: 300.8 + 6.4,
      minZ: -244.5 - 6.4,
      maxZ: -244.5 + 6.4,
      y: SIDEWALK_HEIGHT + 30,
      theme: 'garden_terrace',
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 304.8, z: -246.9, yaw: 0, targetFloor: 8 },
      props: [
        { id: 'rt_mt_stair', kind: 'stairhouse', x: 304.8, z: -248.6, width: 3.2, depth: 2.8, height: 3.0, color: 0x7e22ce },
        { id: 'rt_mt_tele', kind: 'telescope', x: 296.0, z: -239.8, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_mt_bench', kind: 'bench', x: 303.4, z: -240.0, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_sanur_tower',
      buildingId: 'c7_sanur_tower',
      name: 'Sanur Dewata Skydeck',
      minX: 300.8 - 6.4,
      maxX: 300.8 + 6.4,
      minZ: 237.5 - 6.4,
      maxZ: 237.5 + 6.4,
      y: SIDEWALK_HEIGHT + 28,
      theme: 'coastal_terrace',
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 304.8, z: 235.1, yaw: 0, targetFloor: 8 },
      props: [
        { id: 'rt_sn_stair', kind: 'stairhouse', x: 304.8, z: 233.4, width: 3.2, depth: 2.8, height: 3.0, color: 0xdb2777 },
        { id: 'rt_sn_tele', kind: 'telescope', x: 296.0, z: 242.2, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_sn_bench', kind: 'bench', x: 303.4, z: 242.0, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_menara_bundo',
      buildingId: 'c8_menara_bundo',
      name: 'Bundo Kanduang Skydeck',
      minX: -25.2 - 6.4,
      maxX: -25.2 + 6.4,
      minZ: 497.5 - 6.4,
      maxZ: 497.5 + 6.4,
      y: SIDEWALK_HEIGHT + 30,
      theme: 'garden_terrace',
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: -21.2, z: 495.1, yaw: 0, targetFloor: 8 },
      props: [
        { id: 'rt_mb_stair', kind: 'stairhouse', x: -21.2, z: 493.4, width: 3.2, depth: 2.8, height: 3.0, color: 0xc2410c },
        { id: 'rt_mb_tele', kind: 'telescope', x: -30.0, z: 502.2, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_mb_bench', kind: 'bench', x: -22.6, z: 502.0, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_taipei_101',
      buildingId: 'taipei_101',
      name: 'Gedung Taipei 101 Skydeck (136m)',
      minX: 147.0,
      maxX: 159.0,
      minZ: 117.0,
      maxZ: 129.0,
      y: 136.28,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 157.0, z: 119.8, yaw: 0, targetFloor: 34 },
      props: [
        { id: 'rt_t101_stair', kind: 'stairhouse', x: 157.0, z: 118.2, width: 2.8, depth: 2.4, height: 2.9, color: 0x0f766e },
        { id: 'rt_t101_tele', kind: 'telescope', x: 148.0, z: 127.8, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_t101_bench', kind: 'bench', x: 155.5, z: 127.6, width: 2.0, depth: 0.75, height: 0.85, rotY: Math.PI, vaultable: true },
      ],
    },
    {
      id: 'roof_petronas_twin_towers',
      buildingId: 'petronas_twin_towers',
      name: 'Menara Petronas Crown Skydeck (128m)',
      minX: 175.6,
      maxX: 194.4,
      minZ: 118.4,
      maxZ: 127.6,
      y: 128.28,
      theme: 'helipad_skydeck',
      hasHelipad: true,
      hasGarden: true,
      hasTelescopes: true,
      interiorAccessDoor: { x: 178.8, z: 121.0, yaw: 0, targetFloor: 32 },
      props: [
        { id: 'rt_pet_stair', kind: 'stairhouse', x: 178.8, z: 119.4, width: 2.8, depth: 2.3, height: 2.9, color: 0x0369a1 },
        { id: 'rt_pet_tele', kind: 'telescope', x: 185.0, z: 126.8, width: 0.7, depth: 0.7, height: 1.35, rotY: 0 },
        { id: 'rt_pet_bench', kind: 'bench', x: 185.0, z: 120.2, width: 2.0, depth: 0.75, height: 0.85, rotY: 0, vaultable: true },
      ],
    },
    {
      id: 'roof_candi_borobudur',
      buildingId: 'candi_borobudur',
      name: 'Teras Stupa Arupadhatu Borobudur',
      minX: 164.8,
      maxX: 171.2,
      minZ: 156.8,
      maxZ: 163.2,
      y: 14.28,
      theme: 'lounge_deck',
      hasHelipad: false,
      hasGarden: false,
      hasTelescopes: true,
      interiorAccessDoor: { x: 168.0, z: 157.5, yaw: 0, targetFloor: 5 },
      props: [
        { id: 'rt_brb_stair', kind: 'stairhouse', x: 168.0, z: 157.25, width: 1.15, depth: 0.95, height: 1.1, color: 0x78716c },
        { id: 'rt_brb_tele', kind: 'telescope', x: 165.45, z: 160.0, width: 0.65, depth: 0.65, height: 1.25, rotY: 0 },
        { id: 'rt_brb_bench', kind: 'bench', x: 170.55, z: 160.0, width: 1.1, depth: 0.55, height: 0.55, rotY: Math.PI * 0.5, vaultable: true },
      ],
    },
  ];
  // Pulau Landmark Nusantara Iconic Towers & Heritage Temple (plateauY = 0.28)
  const ISLAND_BASE_Y = 0.28;
  const addLandmarkBuilding = (
    spec: BuildingSpec,
    ent: {
      name: string;
      doorSide: 'south' | 'north';
      doorStyle: BuildingEntranceSpec['doorStyle'];
    },
  ) => {
    buildings.push(spec);
    pushCollider(
      colliders,
      spec.id,
      spec.x,
      spec.z,
      spec.width,
      spec.depth,
      ISLAND_BASE_Y,
      ISLAND_BASE_Y + spec.height,
      'building',
      true,
    );
    const isNorth = ent.doorSide === 'north';
    entrances.push({
      id: `ent_${spec.id}`,
      buildingId: spec.id,
      name: ent.name,
      category: 'business',
      subtype: 'corporate',
      doorX: spec.x,
      doorY: ISLAND_BASE_Y,
      doorZ: isNorth ? spec.z - spec.depth * 0.5 : spec.z + spec.depth * 0.5,
      yaw: isNorth ? Math.PI : 0,
      width: 2.4,
      height: 2.9,
      doorStyle: ent.doorStyle,
      accentColor: spec.accentColor,
    });
  };

  addLandmarkBuilding(
    {
      id: 'taipei_101',
      x: 153,
      z: 123,
      width: 13.5,
      depth: 13.5,
      height: 136,
      style: 'megatall_taipei101',
      primaryColor: 0x99f6e4,
      accentColor: 0x0ea5e9,
      hasSetback: true,
      hasSpire: true,
    },
    { name: 'Gedung Taipei 101 (34F)', doorSide: 'south', doorStyle: 'glass_double' },
  );

  addLandmarkBuilding(
    {
      id: 'petronas_twin_towers',
      x: 185,
      z: 123,
      width: 19.0,
      depth: 10.0,
      height: 128,
      style: 'megatall_petronas',
      primaryColor: 0xe2e8f0,
      accentColor: 0x38bdf8,
      hasSetback: true,
      hasSpire: true,
    },
    { name: 'Menara Kembar Petronas (32F)', doorSide: 'south', doorStyle: 'glass_double' },
  );

  addLandmarkBuilding(
    {
      id: 'candi_borobudur',
      x: 168,
      z: 160,
      width: 18.0,
      depth: 18.0,
      height: 14,
      style: 'temple_borobudur',
      primaryColor: 0x78716c,
      accentColor: 0xf59e0b,
      hasSetback: true,
    },
    { name: 'Candi Borobudur Nusantara (5F)', doorSide: 'north', doorStyle: 'wood' },
  );

  // =========================================================================
  // OSEANARIUM & KOLEKSI BAWAH LAUT (SOUTH ZOO OCEANARIUM PLAZA)
  // =========================================================================
  {
    const ocSpec: BuildingSpec = {
      id: 'zoo_oceanarium',
      x: -189,
      z: 183,
      width: 22,
      depth: 14,
      height: 10.5,
      style: 'zoo_oceanarium',
      primaryColor: 0x0c4a6e,
      accentColor: 0x38bdf8,
      hasSetback: true,
      hasAwning: true,
    };
    const ocGroundY = ZOO_OCEANARIUM_PLAZA.groundY;
    buildings.push(ocSpec);
    pushCollider(
      colliders,
      ocSpec.id,
      ocSpec.x,
      ocSpec.z,
      ocSpec.width,
      ocSpec.depth,
      ocGroundY,
      ocGroundY + ocSpec.height,
      'building',
      true,
    );
    entrances.push({
      id: `ent_${ocSpec.id}`,
      buildingId: ocSpec.id,
      name: 'Oseanarium & Koleksi Bawah Laut (B10–2F)',
      category: 'business',
      subtype: 'zoo_oceanarium',
      doorX: ocSpec.x,
      doorY: ocGroundY,
      doorZ: ocSpec.z - ocSpec.depth * 0.5,
      yaw: Math.PI,
      width: 2.6,
      height: 2.9,
      doorStyle: 'glass_double',
      accentColor: ocSpec.accentColor,
    });
  }

  // Register Underground City (-168m), Underwater City (-232m), Kosmodrom, & Orbital Space Colony entrances + colliders
  for (const b of [
    ...UNDERGROUND_CITY_BUILDINGS,
    ...UNDERWATER_CITY_BUILDINGS,
    ...KOSMODROM_BUILDINGS,
    ...SPACE_CITY_BUILDINGS,
  ]) {
    entrances.push(b.entrance);
  }
  entrances.push(EARTH_CORE_HARMONY_ENTRANCE);
  colliders.push(
    ...getUndergroundCityColliders(),
    ...getUnderwaterCityColliders(),
    ...getSpaceCityColliders(),
    ...getEarthCoreColliders(),
  );

  // =========================================================================
  // PULAU CENDEKIA & PERTAHANAN (MILITARY BASE + SD/SMP/SMA + UNIVERSITAS)
  // =========================================================================
  // Perimeter seawalls (North opens at x=-333..-319 for Jembatan Jayakarta-Cendekia; East opens at z=135.5..142.5 for West Zoo Bridge)
  pushCollider(colliders, 'sea_ncm_n_w', -362.5, 135.0, 59.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_ncm_n_e', -296.5, 135.0, 45.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_ncm_s', -333.0, 245.0, 118.0, 0.8, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_ncm_w', -392.0, 190.0, 0.8, 110.0, 0, 4, 'barrier', false);
  pushCollider(colliders, 'sea_ncm_e', -274.0, 193.75, 0.8, 102.5, 0, 4, 'barrier', false);

  // West Sector: Pangkalan Militer Garuda (x: -359 .. -331)
  addCityBuilding(
    {
      id: 'mil_hq',
      x: -346.0,
      z: 205.0,
      width: 16.0,
      depth: 12.0,
      height: 11.5,
      style: 'military_hq',
      primaryColor: 0x4d5b44,
      accentColor: 0x16a34a,
      hasAwning: true,
    },
    {
      name: 'Markas Komando Pertahanan Garuda (3F)',
      category: 'business',
      subtype: 'military_hq',
      doorSide: 'north',
      doorStyle: 'industrial',
    },
  );
  pushCollider(colliders, 'mil_hangar', -347.0, 171.0, 14.0, 10.0, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 6.8, 'building', true);
  pushCollider(colliders, 'mil_guardhouse', -334.2, 197.2, 3.8, 3.2, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 3.4, 'building', true);
  pushCollider(colliders, 'mil_watchtower_nw', -356.0, 163.0, 3.2, 3.2, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 11.0, 'building', true);
  pushCollider(colliders, 'mil_watchtower_sw', -335.0, 216.5, 3.2, 3.2, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 11.0, 'building', true);
  pushCollider(colliders, 'mil_radar_tower', -355.0, 215.0, 3.6, 3.6, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 10.5, 'building', true);
  addParkedVehicle(parkedVehicles, colliders, 'mil_park_jeep_1', -338.0, SIDEWALK_HEIGHT, 198.0, Math.PI * 0.5, 'offroad', 0x4d5b44);

  // East Sector: Sekolah SD-SMP-SMA Nusantara & Universitas Cendekia (x: -321 .. -293)
  addCityBuilding(
    {
      id: 'edu_school_complex',
      x: -308.0,
      z: 169.0,
      width: 16.0,
      depth: 10.0,
      height: 10.8,
      style: 'school_campus',
      primaryColor: 0xfef3c7,
      accentColor: 0x2563eb,
      hasAwning: true,
    },
    {
      name: 'Sekolah Terpadu SD·SMP·SMA Nusantara (3F)',
      category: 'business',
      subtype: 'school_campus',
      doorSide: 'west',
      doorStyle: 'glass_double',
    },
  );
  addCityBuilding(
    {
      id: 'edu_university_main',
      x: -311.5,
      z: 209.0,
      width: 13.0,
      depth: 12.0,
      height: 14.5,
      style: 'university',
      primaryColor: 0xf1f5f9,
      accentColor: 0x1d4ed8,
      hasAwning: true,
    },
    {
      name: 'Universitas Cendekia Nusantara · Rektorat (3F)',
      category: 'business',
      subtype: 'university',
      doorSide: 'north',
      doorStyle: 'glass_double',
    },
  );
  addCityBuilding(
    {
      id: 'edu_university_lib',
      x: -298.5,
      z: 212.5,
      width: 8.0,
      depth: 10.0,
      height: 10.8,
      style: 'university',
      primaryColor: 0xe2e8f0,
      accentColor: 0x0284c7,
      hasAwning: true,
    },
    {
      name: 'Perpustakaan & Lab Sains Universitas (3F)',
      category: 'business',
      subtype: 'university',
      doorSide: 'west',
      doorStyle: 'glass_double',
    },
  );
  pushCollider(colliders, 'edu_hoop_w', -314.6, 179.5, 1.0, 1.4, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 3.4, 'prop', false);
  pushCollider(colliders, 'edu_hoop_e', -301.4, 179.5, 1.0, 1.4, SIDEWALK_HEIGHT, SIDEWALK_HEIGHT + 3.4, 'prop', false);
  addParkedVehicle(parkedVehicles, colliders, 'edu_school_bus_parked', -296.8, SIDEWALK_HEIGHT, 169.0, 0, 'bus', 0xfacc15);

  for (const roof of extraRooftops) {
    rooftops.push(roof);
    addPerimeterRailings(roof.id, roof.minX, roof.maxX, roof.minZ, roof.maxZ, roof.y);
    for (const prop of roof.props) {
      if (prop.kind === 'stairhouse' || prop.kind === 'bench') {
        pushCollider(
          colliders,
          prop.id,
          prop.x,
          prop.z,
          prop.width,
          prop.depth,
          roof.y,
          roof.y + prop.height,
          prop.kind === 'stairhouse' ? 'building' : 'prop',
          prop.kind === 'stairhouse',
          Boolean(prop.vaultable),
        );
      }
    }
  }

  // NPC pedestrian loops in City 2, City 3 & City 4
  npcLoops.push(
    {
      id: 'loop_c2_plaza',
      points: [
        { x: 249.2, z: -7.2 },
        { x: 276.8, z: -7.2 },
        { x: 276.8, z: -34.8 },
        { x: 249.2, z: -34.8 },
      ],
    },
    {
      id: 'loop_c2_lagoon',
      points: [
        { x: 291.2, z: 7.2 },
        { x: 318.8, z: 7.2 },
        { x: 318.8, z: 34.8 },
        { x: 291.2, z: 34.8 },
      ],
    },
    {
      id: 'loop_c3_campus',
      points: [
        { x: -34.8, z: -269.2 },
        { x: -7.2, z: -269.2 },
        { x: -7.2, z: -296.8 },
        { x: -34.8, z: -296.8 },
      ],
    },
    {
      id: 'loop_c3_park',
      points: [
        { x: -34.8, z: -227.2 },
        { x: -7.2, z: -227.2 },
        { x: -7.2, z: -254.8 },
        { x: -34.8, z: -254.8 },
      ],
    },
    {
      id: 'loop_c4_park',
      points: [
        { x: -34.8, z: 227.2 },
        { x: -7.2, z: 227.2 },
        { x: -7.2, z: 254.8 },
        { x: -34.8, z: 254.8 },
      ],
    },
    {
      id: 'loop_c4_promenade',
      points: [
        { x: 7.2, z: 269.2 },
        { x: 34.8, z: 269.2 },
        { x: 34.8, z: 296.8 },
        { x: 7.2, z: 296.8 },
      ],
    },
    // City 5: Kota Jayakarta NPC loops
    {
      id: 'loop_c5_monas',
      points: [
        { x: -318.8, z: -7.2 },
        { x: -291.2, z: -7.2 },
        { x: -291.2, z: -34.8 },
        { x: -318.8, z: -34.8 },
      ],
    },
    {
      id: 'loop_c5_pasar',
      points: [
        { x: -276.8, z: -7.2 },
        { x: -249.2, z: -7.2 },
        { x: -249.2, z: -34.8 },
        { x: -276.8, z: -34.8 },
      ],
    },
    {
      id: 'loop_c5_kuliner',
      points: [
        { x: -276.8, z: 7.2 },
        { x: -249.2, z: 7.2 },
        { x: -249.2, z: 34.8 },
        { x: -276.8, z: 34.8 },
      ],
    },
    // City 6: Kota Mataram NPC loops
    {
      id: 'loop_c6_candi',
      points: [
        { x: 291.2, z: -269.2 },
        { x: 318.8, z: -269.2 },
        { x: 318.8, z: -296.8 },
        { x: 291.2, z: -296.8 },
      ],
    },
    {
      id: 'loop_c6_keraton',
      points: [
        { x: 249.2, z: -269.2 },
        { x: 276.8, z: -269.2 },
        { x: 276.8, z: -296.8 },
        { x: 249.2, z: -296.8 },
      ],
    },
    {
      id: 'loop_c6_kuliner',
      points: [
        { x: 249.2, z: -227.2 },
        { x: 276.8, z: -227.2 },
        { x: 276.8, z: -254.8 },
        { x: 249.2, z: -254.8 },
      ],
    },
    // City 7: Kota Dewata NPC loops
    {
      id: 'loop_c7_pura',
      points: [
        { x: 291.2, z: 269.2 },
        { x: 318.8, z: 269.2 },
        { x: 318.8, z: 296.8 },
        { x: 291.2, z: 296.8 },
      ],
    },
    {
      id: 'loop_c7_ubud',
      points: [
        { x: 249.2, z: 269.2 },
        { x: 276.8, z: 269.2 },
        { x: 276.8, z: 296.8 },
        { x: 249.2, z: 296.8 },
      ],
    },
    {
      id: 'loop_c7_pantai',
      points: [
        { x: 249.2, z: 227.2 },
        { x: 276.8, z: 227.2 },
        { x: 276.8, z: 254.8 },
        { x: 249.2, z: 254.8 },
      ],
    },
    // City 8: Kota Minang NPC loops
    {
      id: 'loop_c8_gadang',
      points: [
        { x: -34.8, z: 529.2 },
        { x: -7.2, z: 529.2 },
        { x: -7.2, z: 556.8 },
        { x: -34.8, z: 556.8 },
      ],
    },
    {
      id: 'loop_c8_pasar',
      points: [
        { x: 7.2, z: 529.2 },
        { x: 34.8, z: 529.2 },
        { x: 34.8, z: 556.8 },
        { x: 7.2, z: 556.8 },
      ],
    },
    {
      id: 'loop_c8_kuliner',
      points: [
        { x: 7.2, z: 487.2 },
        { x: 34.8, z: 487.2 },
        { x: 34.8, z: 514.8 },
        { x: 7.2, z: 514.8 },
      ],
    },
    // Liberty Burj Nusantara Grand Plaza promenade loop (clear of tower & reflection pools)
    {
      id: 'loop_burj_plaza',
      points: [
        { x: 7.4, z: -47.2 },
        { x: 34.6, z: -47.2 },
        { x: 34.6, z: -76.8 },
        { x: 7.4, z: -76.8 },
      ],
    },
    // Expanded City Zoo Park main promenade loop (-254..-124 along clear z=137.2..140.8)
    {
      id: 'loop_zoo_walkway',
      points: [
        { x: -254.0, z: 137.2 },
        { x: -124.0, z: 137.2 },
        { x: -124.0, z: 140.8 },
        { x: -254.0, z: 140.8 },
      ],
    },
    // Reclaimed Coastal Expansion Terraces (Liberty SE & Emerald NW)
    {
      id: 'loop_terrace_liberty',
      points: [
        { x: 98.0, z: 62.5 },
        { x: 123.5, z: 62.5 },
        { x: 123.5, z: 79.5 },
        { x: 98.0, z: 79.5 },
      ],
    },
    {
      id: 'loop_terrace_emerald',
      points: [
        { x: 215.5, z: -72.0 },
        { x: 230.5, z: -72.0 },
        { x: 230.5, z: -54.0 },
        { x: 215.5, z: -54.0 },
      ],
    },
    // 4 Uninhabited Islands autonomous expansion colonies
    {
      id: 'loop_island_karang',
      points: [
        { x: 161.5, z: 131.5 },
        { x: 174.5, z: 131.5 },
        { x: 174.5, z: 144.5 },
        { x: 161.5, z: 144.5 },
      ],
    },
    {
      id: 'loop_island_hijau',
      points: [
        { x: 159.5, z: -148.5 },
        { x: 172.5, z: -148.5 },
        { x: 172.5, z: -135.5 },
        { x: 159.5, z: -135.5 },
      ],
    },
    {
      id: 'loop_island_cendana',
      points: [
        { x: 161.5, z: 329.5 },
        { x: 174.5, z: 329.5 },
        { x: 174.5, z: 342.5 },
        { x: 161.5, z: 342.5 },
      ],
    },
    {
      id: 'loop_island_samudra',
      points: [
        { x: -302.5, z: -224.5 },
        { x: -289.5, z: -224.5 },
        { x: -289.5, z: -211.5 },
        { x: -302.5, z: -211.5 },
      ],
    },
    // Pulau Cendekia & Pertahanan pedestrian patrols (Military & Campus sidewalks)
    {
      id: 'loop_island_military',
      points: [
        { x: -358.2, z: 162.8 },
        { x: -333.5, z: 162.8 },
        { x: -333.5, z: 184.2 },
        { x: -358.2, z: 184.2 },
      ],
    },
    {
      id: 'loop_island_campus',
      points: [
        { x: -318.6, z: 198.2 },
        { x: -294.2, z: 198.2 },
        { x: -294.2, z: 218.8 },
        { x: -318.6, z: 218.8 },
      ],
    },
    // Pulau Bali Baru Animated Tourist Promenade Loops (8 scenic destinations)
    {
      id: 'loop_bali_beach_pier',
      points: [
        { x: 288.0, z: 486.0 },
        { x: 303.0, z: 486.0 },
        { x: 303.0, z: 504.0 },
        { x: 288.0, z: 504.0 },
      ],
    },
    {
      id: 'loop_bali_candi_pura',
      points: [
        { x: 317.0, z: 492.0 },
        { x: 325.0, z: 492.0 },
        { x: 325.0, z: 505.0 },
        { x: 317.0, z: 505.0 },
      ],
    },
    {
      id: 'loop_bali_tirta_gangga',
      points: [
        { x: 334.0, z: 438.0 },
        { x: 350.0, z: 438.0 },
        { x: 350.0, z: 451.0 },
        { x: 334.0, z: 451.0 },
      ],
    },
    {
      id: 'loop_bali_ubud',
      points: [
        { x: 393.0, z: 489.0 },
        { x: 403.0, z: 489.0 },
        { x: 403.0, z: 499.0 },
        { x: 393.0, z: 499.0 },
      ],
    },
    {
      id: 'loop_bali_kecak',
      points: [
        { x: 390.0, z: 524.0 },
        { x: 402.0, z: 524.0 },
        { x: 402.0, z: 536.0 },
        { x: 390.0, z: 536.0 },
      ],
    },
    {
      id: 'loop_bali_tanah_lot',
      points: [
        { x: 306.0, z: 526.0 },
        { x: 321.0, z: 526.0 },
        { x: 321.0, z: 531.2 },
        { x: 306.0, z: 531.2 },
      ],
    },
    {
      id: 'loop_bali_uluwatu',
      points: [
        { x: 375.0, z: 553.0 },
        { x: 389.0, z: 553.0 },
        { x: 389.0, z: 560.0 },
        { x: 375.0, z: 560.0 },
      ],
    },
    {
      id: 'loop_bali_subak_waterfall',
      points: [
        { x: 363.0, z: 451.0 },
        { x: 371.0, z: 448.0 },
        { x: 374.0, z: 462.0 },
        { x: 365.0, z: 462.0 },
      ],
    },
    // Pulau Gurun Sahara & Oasis Loops
    {
      id: 'loop_sahara_oasis',
      points: [
        { x: -360.0, z: 392.0 },
        { x: -360.0, z: 422.0 },
        { x: -396.0, z: 422.0 },
        { x: -396.0, z: 392.0 },
      ],
    },
    {
      id: 'loop_sahara_camp',
      points: [
        { x: -360.0, z: 402.0 },
        { x: -355.0, z: 402.0 },
        { x: -355.0, z: 412.0 },
        { x: -360.0, z: 412.0 },
      ],
    },
    {
      id: 'loop_sahara_ruins',
      points: [
        { x: -392.0, z: 371.0 },
        { x: -380.0, z: 371.0 },
        { x: -380.0, z: 381.0 },
        { x: -392.0, z: 381.0 },
      ],
    },
    // Pulau Kutub Utara (Salju & Aurora) Loops
    {
      id: 'loop_arctic_outpost',
      points: [
        { x: 158.0, z: -432.5 },
        { x: 172.0, z: -432.5 },
        { x: 172.0, z: -424.5 },
        { x: 158.0, z: -424.5 },
      ],
    },
    {
      id: 'loop_arctic_igloos',
      points: [
        { x: 144.5, z: -462.5 },
        { x: 151.0, z: -456.0 },
        { x: 144.5, z: -449.5 },
        { x: 142.0, z: -456.0 },
      ],
    },
    {
      id: 'loop_arctic_pond',
      points: [
        { x: 182.0, z: -462.0 },
        { x: 196.0, z: -462.0 },
        { x: 196.0, z: -450.0 },
        { x: 182.0, z: -450.0 },
      ],
    },
    // Pulau Ziarah & Sejarah Romawi Loops (Via Sacra, Galilea & Paviliun Tersorium)
    {
      id: 'loop_sacred_via',
      points: [
        { x: -312.5, z: -431.5 },
        { x: -343.5, z: -431.5 },
        { x: -343.5, z: -417.5 },
        { x: -312.5, z: -417.5 },
      ],
    },
    {
      id: 'loop_sacred_galilea',
      points: [
        { x: -332.0, z: -443.0 },
        { x: -350.0, z: -443.0 },
        { x: -350.0, z: -440.0 },
        { x: -332.0, z: -440.0 },
      ],
    },
    {
      id: 'loop_sacred_roman',
      points: [
        { x: -325.6, z: -401.6 },
        { x: -321.2, z: -401.6 },
        { x: -321.2, z: -388.4 },
        { x: -325.6, z: -388.4 },
      ],
    },
  );

  colliders.push(
    ...getZooEnclosureColliders(),
    ...getBaliIslandColliders(),
    ...getSaharaIslandColliders(),
    ...getArcticIslandColliders(),
    ...getSacredRomanIslandColliders(),
  );

  // 12. Street-to-Underground B1-B3 Parking Entrance / Exit Gantry Portals across major cities & landmarks
  const garagePortals: GaragePortalSpec[] = [
    {
      id: 'gp_freedom_mall',
      cityId: 'liberty_metro',
      buildingId: 'freedom_mall',
      name: 'Parkiran Bawah Tanah Freedom Mall',
      gateX: 32.0,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -25.0,
      apronX: 35.8,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -25.0,
      yaw: Math.PI * 0.5,
      accentColor: 0x0ea5e9,
    },
    {
      id: 'gp_freedom_tower',
      cityId: 'liberty_metro',
      buildingId: 'freedom_tower',
      name: 'Parkiran Bawah Tanah CITY TOWER',
      gateX: -32.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -25.5,
      apronX: -35.8,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -25.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0x315f80,
    },
    {
      id: 'gp_burj_nusantara',
      cityId: 'liberty_metro',
      buildingId: 'burj_nusantara',
      name: 'Parkiran Bawah Tanah Menara Burj Nusantara',
      gateX: 27.4,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -53.2,
      apronX: 27.4,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -49.2,
      yaw: 0,
      accentColor: 0x38bdf8,
    },
    {
      id: 'gp_taipei_101',
      cityId: 'liberty_metro',
      buildingId: 'taipei_101',
      name: 'Parkiran Bawah Tanah Taipei 101',
      gateX: 147.8,
      gateY: ISLAND_BASE_Y,
      gateZ: 129.8,
      apronX: 147.8,
      apronY: ISLAND_BASE_Y,
      apronZ: 133.8,
      yaw: 0,
      accentColor: 0x0ea5e9,
    },
    {
      id: 'gp_petronas',
      cityId: 'liberty_metro',
      buildingId: 'petronas_twin_towers',
      name: 'Parkiran Bawah Tanah Menara Petronas',
      gateX: 191.2,
      gateY: ISLAND_BASE_Y,
      gateZ: 128.0,
      apronX: 191.2,
      apronY: ISLAND_BASE_Y,
      apronZ: 132.2,
      yaw: 0,
      accentColor: 0x38bdf8,
    },
    {
      id: 'gp_c2_emerald_mall',
      cityId: 'emerald_bay',
      buildingId: 'c2_marina_mall',
      name: 'Parkiran Bawah Tanah Marina Mall',
      gateX: 252.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -24.5,
      apronX: 248.6,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -24.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0x10b981,
    },
    {
      id: 'gp_c3_aero_mall',
      cityId: 'aero_highland',
      buildingId: 'c3_skyline_mall',
      name: 'Parkiran Bawah Tanah Skyline Mall',
      gateX: 10.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -286.5,
      apronX: 6.6,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -286.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0x38bdf8,
    },
    {
      id: 'gp_c4_golden_mall',
      cityId: 'golden_horizon',
      buildingId: 'c4_suncrest_mall',
      name: 'Parkiran Bawah Tanah Suncrest Mall',
      gateX: 10.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: 279.5,
      apronX: 6.6,
      apronY: SIDEWALK_HEIGHT,
      apronZ: 279.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0xf59e0b,
    },
    {
      id: 'gp_c5_jayakarta_mall',
      cityId: 'jayakarta',
      buildingId: 'c5_pasar_batik_mall',
      name: 'Parkiran Bawah Tanah Pasar Batik Mall',
      gateX: -273.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -24.5,
      apronX: -277.4,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -24.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0xef4444,
    },
    {
      id: 'gp_c6_keraton_mall',
      cityId: 'mataram_heritage',
      buildingId: 'c6_keraton_mall',
      name: 'Parkiran Bawah Tanah Keraton Mall',
      gateX: 252.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: -286.5,
      apronX: 248.6,
      apronY: SIDEWALK_HEIGHT,
      apronZ: -286.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0xa855f7,
    },
    {
      id: 'gp_c7_ubud_mall',
      cityId: 'dewata_bali',
      buildingId: 'c7_ubud_mall',
      name: 'Parkiran Bawah Tanah Ubud Mall',
      gateX: 252.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: 279.5,
      apronX: 248.6,
      apronY: SIDEWALK_HEIGHT,
      apronZ: 279.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0xec4899,
    },
    {
      id: 'gp_c8_minang_mall',
      cityId: 'minang_raya',
      buildingId: 'c8_pasar_ateh_mall',
      name: 'Parkiran Bawah Tanah Pasar Ateh Mall',
      gateX: 10.5,
      gateY: SIDEWALK_HEIGHT,
      gateZ: 539.5,
      apronX: 6.6,
      apronY: SIDEWALK_HEIGHT,
      apronZ: 539.5,
      yaw: -Math.PI * 0.5,
      accentColor: 0xf97316,
    },
    {
      id: 'gp_mil_hq',
      cityId: 'jayakarta',
      buildingId: 'mil_hq',
      name: 'Parkiran Bawah Tanah Markas Militer Garuda',
      gateX: -338.0,
      gateY: SIDEWALK_HEIGHT,
      gateZ: 205.0,
      apronX: -333.5,
      apronY: SIDEWALK_HEIGHT,
      apronZ: 205.0,
      yaw: Math.PI * 0.5,
      accentColor: 0x22c55e,
    },
    {
      id: 'gp_edu_university',
      cityId: 'jayakarta',
      buildingId: 'edu_university_main',
      name: 'Parkiran Bawah Tanah Universitas Cendekia',
      gateX: -318.0,
      gateY: SIDEWALK_HEIGHT,
      gateZ: 209.0,
      apronX: -321.8,
      apronY: SIDEWALK_HEIGHT,
      apronZ: 209.0,
      yaw: -Math.PI * 0.5,
      accentColor: 0x2563eb,
    },
  ];

  return {
    bounds: { minX: -540, maxX: 540, minZ: -580, maxZ: 650 },
    spawn: { x: 0, y: 0, z: 16, yaw: 0 },
    roadCenters: ROAD_CENTERS,
    roadWidth: ROAD_WIDTH,
    sidewalkWidth: SIDEWALK_WIDTH,
    sidewalkHeight: SIDEWALK_HEIGHT,
    cities,
    bridges,
    airports,
    blocks,
    buildings,
    houses,
    entrances,
    garagePortals,
    parkedVehicles,
    containers,
    trafficSigns,
    trees,
    lamps,
    benches,
    fountains,
    landmarks,
    monuments,
    npcLoops,
    ladders,
    rooftops,
    colliders,
  };
}

export const CITY_LAYOUT: CityLayout = createCityLayout();

export function getSingleBridgeHeight(alongPos: number, b: BridgeSpec): number {
  const dStart = alongPos - b.start;
  const dEnd = b.end - alongPos;
  if (dStart <= 0 || dEnd <= 0) return 0;
  if (dStart < b.rampLength) {
    const t = dStart / b.rampLength;
    return b.deckHeight * (t * t * (3 - 2 * t));
  }
  if (dEnd < b.rampLength) {
    const t = dEnd / b.rampLength;
    return b.deckHeight * (t * t * (3 - 2 * t));
  }
  return b.deckHeight;
}

export function getCityAt(
  x: number,
  z: number,
  layout: CityLayout = CITY_LAYOUT,
): CityZoneSpec {
  if (x >= 185 && z <= -150) {
    return layout.cities.find((c) => c.id === 'mataram_heritage') || layout.cities[0];
  }
  if (x >= 185 && z >= 150) {
    return layout.cities.find((c) => c.id === 'dewata_bali') || layout.cities[0];
  }
  if (z >= 415) {
    return layout.cities.find((c) => c.id === 'minang_raya') || layout.cities[0];
  }
  if (x <= -175) {
    return layout.cities.find((c) => c.id === 'jayakarta') || layout.cities[0];
  }
  if (x >= 185) {
    return layout.cities.find((c) => c.id === 'emerald_bay') || layout.cities[0];
  }
  if (z <= -185) {
    return layout.cities.find((c) => c.id === 'aero_highland') || layout.cities[0];
  }
  if (z >= 185) {
    return layout.cities.find((c) => c.id === 'golden_horizon') || layout.cities[0];
  }
  return layout.cities[0];
}

export function isOnBridgeSurface(
  x: number,
  z: number,
  referenceY = 0,
  layout: CityLayout = CITY_LAYOUT,
): boolean {
  if (referenceY < -0.15) return false;
  for (let i = 0; i < layout.bridges.length; i++) {
    const br = layout.bridges[i];
    const halfSpan = br.roadWidth * 0.5 + br.sidewalkWidth;
    if (br.axis === 'x') {
      if (x >= br.start && x <= br.end && Math.abs(z - br.crossCenter) <= halfSpan) {
        return true;
      }
    } else if (z >= br.start && z <= br.end && Math.abs(x - br.crossCenter) <= halfSpan) {
      return true;
    }
  }
  return false;
}

export function isOverDryLand(
  x: number,
  z: number,
  layout: CityLayout = CITY_LAYOUT,
): boolean {
  // Coastal Tourist Pier
  if (x >= 95 && x <= 118.5 && z >= 39 && z <= 45) return true;
  // Harbor Industrial Wharf
  if (x >= 89 && x <= 103.5 && z >= -86 && z <= -14) return true;
  // Upper sandy beach above shoreline
  if (x > 95 && x <= 107.8 && z >= -6 && z <= 94) return true;
  // Airport aprons & connector roads
  for (let i = 0; i < layout.airports.length; i++) {
    const ap = layout.airports[i];
    if (x >= ap.apronMinX - 2 && x <= ap.apronMaxX + 2 && z >= ap.apronMinZ - 2 && z <= ap.apronMaxZ + 2) {
      return true;
    }
    for (let j = 0; j < ap.connectorRects.length; j++) {
      const r = ap.connectorRects[j];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
    }
  }
  // Harbor Ferry Boarding Pontoon & Emerald Marina Pier
  if (x >= 103 && x <= 109.5 && z >= -25 && z <= -17) return true;
  if (x >= 225.5 && x <= 233.5 && z >= 28 && z <= 36) return true;
  // Coastal Kereta Api rail embankment shelves along Western (-101.5..-95), Southern (95..101.5), and Eastern (382..391) island perimeters
  for (let i = 0; i < layout.cities.length; i++) {
    const c = layout.cities[i];
    if (c.landMinX === -95 && x >= -101.5 && x <= -95 && z >= c.landMinZ && z <= c.landMaxZ) return true;
    if (c.landMaxZ === 95 && z >= 95 && z <= 101.5 && x >= c.landMinX && x <= c.landMaxX) return true;
    if (c.landMaxX === 382 && x >= 382 && x <= 391 && z >= c.landMinZ && z <= c.landMaxZ) return true;
    if (x >= c.landMinX - 2 && x <= c.landMaxX + 2 && z >= c.landMinZ - 2 && z <= c.landMaxZ + 2) {
      return true;
    }
  }
  if (isOnGeoSurfacePortalPlaza(x, z, 0) || isOnAquaSurfacePortalPlaza(x, z, 0) || isOnKosmodromPad(x, z, 0)) {
    return true;
  }
  if (isPointOverExpandedDryLand(x, z)) return true;
  return false;
}

export function getSeabedHeightAt(x: number, z: number): number {
  // Gentle continental shelf off Liberty Metro beach (x = 107..136, z = -8..96)
  if (x >= 107 && x <= 136 && z >= -8 && z <= 96) {
    const t = Math.max(0, Math.min(1, (x - 107) / 29));
    const smoothT = t * t * (3 - 2 * t);
    return -0.35 + smoothT * (OCEAN_SEABED_Y + 0.35);
  }
  // Gentle marina shelf off Emerald Bay west ramp (x = 206..233, z = 18..48)
  if (x >= 206 && x <= 233 && z >= 18 && z <= 48) {
    const t = Math.max(0, Math.min(1, (233 - x) / 27));
    const smoothT = t * t * (3 - 2 * t);
    return -0.35 + smoothT * (OCEAN_SEABED_Y + 0.35);
  }
  // Open ocean seabed with gentle natural sand ripples
  return OCEAN_SEABED_Y + Math.sin(x * 0.045) * Math.cos(z * 0.045) * 0.45;
}

export interface WaterQueryResult {
  inWater: boolean;
  isSubmerged: boolean;
  waterSurfaceY: number;
  seabedY: number;
  depth: number;
}

export function getWaterInfoAt(
  x: number,
  z: number,
  referenceY = 0,
  layout: CityLayout = CITY_LAYOUT,
): WaterQueryResult {
  if (isInsideSpaceCity(x, referenceY, z) || referenceY >= 120) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (isInsideEarthCore(x, referenceY, z) || referenceY <= -290) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (isInsideUnderwaterCity(x, referenceY, z)) {
    if (isInUnderwaterCityCanalWater(x, z, referenceY)) {
      const depth = Math.max(0, UNDERWATER_CITY_BOUNDS.canalWaterY - UNDERWATER_CITY_BOUNDS.canalBedY);
      return {
        inWater: true,
        isSubmerged: referenceY < UNDERWATER_CITY_BOUNDS.canalWaterY - 0.85,
        waterSurfaceY: UNDERWATER_CITY_BOUNDS.canalWaterY,
        seabedY: UNDERWATER_CITY_BOUNDS.canalBedY,
        depth,
      };
    }
    return { inWater: false, isSubmerged: false, waterSurfaceY: UNDERWATER_CITY_BOUNDS.canalWaterY, seabedY: UNDERWATER_CITY_BOUNDS.canalBedY, depth: 0 };
  }
  if (isInsideDrySubterraneanSpace(x, referenceY, z) || isInsideUndergroundCity(x, referenceY, z)) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (isOnBridgeSurface(x, z, referenceY, layout)) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (isOnGeoSurfacePortalPlaza(x, z, referenceY) || isOnAquaSurfacePortalPlaza(x, z, referenceY) || isOnKosmodromPad(x, z, referenceY)) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  // Standing on pier / wharf / harbor ferry pontoon / dry beach / city islands above water
  if (x >= 95 && x <= 118.5 && z >= 39 && z <= 45 && referenceY >= -0.08) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (x >= 89 && x <= 103.5 && z >= -86 && z <= -14 && referenceY >= -0.08) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (x >= 103 && x <= 109.5 && z >= -25 && z <= -17 && referenceY >= -0.15) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (x >= 225.5 && x <= 233.5 && z >= 28 && z <= 36 && referenceY >= -0.15) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: OCEAN_SEABED_Y, depth: 0 };
  }
  if (x > 95 && x <= 107.8 && z >= -6 && z <= 94) {
    const t = Math.max(0, Math.min(1, (x - 95) / 14));
    const beachY = 0.06 - t * 0.42;
    const depth = Math.max(0, WATER_SURFACE_Y - beachY);
    return {
      inWater: depth > 0.12 && referenceY <= WATER_SURFACE_Y + 0.35,
      isSubmerged: false,
      waterSurfaceY: WATER_SURFACE_Y,
      seabedY: beachY,
      depth,
    };
  }
  const baliHit = getBaliIslandHeightAndZoneAt(x, z, referenceY);
  if (baliHit.onIsland) {
    const depth = Math.max(0, WATER_SURFACE_Y - baliHit.y);
    const inWater = !baliHit.isDry && depth > 0.12 && referenceY <= WATER_SURFACE_Y + 0.4;
    return {
      inWater,
      isSubmerged: inWater && referenceY < WATER_SURFACE_Y - 0.85,
      waterSurfaceY: WATER_SURFACE_Y,
      seabedY: baliHit.y,
      depth,
    };
  }
  const saharaHit = getSaharaIslandHeightAndZoneAt(x, z, referenceY);
  if (saharaHit.onIsland) {
    if (saharaHit.inOasisWater) {
      const depth = Math.max(0, saharaHit.waterSurfaceY - saharaHit.y);
      const inWater = depth > 0.14 && referenceY <= saharaHit.waterSurfaceY + 0.4;
      return {
        inWater,
        isSubmerged: inWater && referenceY < saharaHit.waterSurfaceY - 0.85,
        waterSurfaceY: saharaHit.waterSurfaceY,
        seabedY: saharaHit.y,
        depth,
      };
    }
    const depth = Math.max(0, WATER_SURFACE_Y - saharaHit.y);
    const inWater = !saharaHit.isDry && depth > 0.12 && referenceY <= WATER_SURFACE_Y + 0.4;
    return {
      inWater,
      isSubmerged: inWater && referenceY < WATER_SURFACE_Y - 0.85,
      waterSurfaceY: WATER_SURFACE_Y,
      seabedY: saharaHit.y,
      depth,
    };
  }
  const arcticHit = getArcticIslandHeightAndZoneAt(x, z, referenceY);
  if (arcticHit.onIsland) {
    const depth = Math.max(0, WATER_SURFACE_Y - arcticHit.y);
    const inWater = !arcticHit.isDry && depth > 0.12 && referenceY <= WATER_SURFACE_Y + 0.4;
    return {
      inWater,
      isSubmerged: inWater && referenceY < WATER_SURFACE_Y - 0.85,
      waterSurfaceY: WATER_SURFACE_Y,
      seabedY: arcticHit.y,
      depth,
    };
  }
  const sacredHit = getSacredRomanHeightAndZoneAt(x, z, referenceY);
  if (sacredHit.onIsland) {
    if (sacredHit.inJordanWater) {
      const depth = Math.max(0, sacredHit.waterSurfaceY - sacredHit.y);
      const inWater = depth > 0.14 && referenceY <= sacredHit.waterSurfaceY + 0.4;
      return {
        inWater,
        isSubmerged: inWater && referenceY < sacredHit.waterSurfaceY - 0.85,
        waterSurfaceY: sacredHit.waterSurfaceY,
        seabedY: sacredHit.y,
        depth,
      };
    }
    const depth = Math.max(0, WATER_SURFACE_Y - sacredHit.y);
    const inWater = !sacredHit.isDry && depth > 0.12 && referenceY <= WATER_SURFACE_Y + 0.4;
    return {
      inWater,
      isSubmerged: inWater && referenceY < WATER_SURFACE_Y - 0.85,
      waterSurfaceY: WATER_SURFACE_Y,
      seabedY: sacredHit.y,
      depth,
    };
  }
  const islHit = getUninhabitedIslandAt(x, z, referenceY);
  if (islHit.onIsland) {
    const depth = Math.max(0, WATER_SURFACE_Y - islHit.y);
    const inWater = !islHit.isDry && depth > 0.12 && referenceY <= WATER_SURFACE_Y + 0.4;
    return {
      inWater,
      isSubmerged: inWater && referenceY < WATER_SURFACE_Y - 0.85,
      waterSurfaceY: WATER_SURFACE_Y,
      seabedY: islHit.y,
      depth,
    };
  }
  if (isPointOverExpandedDryLand(x, z, referenceY)) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: 0, depth: 0 };
  }
  if (isOverDryLand(x, z, layout)) {
    return { inWater: false, isSubmerged: false, waterSurfaceY: WATER_SURFACE_Y, seabedY: 0, depth: 0 };
  }
  const seabedY = getSeabedHeightAt(x, z);
  const depth = Math.max(0, WATER_SURFACE_Y - seabedY);
  const inWater = depth > 0.15 && referenceY <= WATER_SURFACE_Y + 0.4;
  const isSubmerged = inWater && referenceY < WATER_SURFACE_Y - 0.85;
  return { inWater, isSubmerged, waterSurfaceY: WATER_SURFACE_Y, seabedY, depth };
}

export function getGroundHeightAt(
  x: number,
  z: number,
  layout: CityLayout = CITY_LAYOUT,
  currentY?: number,
): number {
  if (typeof currentY === 'number') {
    for (let i = 0; i < layout.rooftops.length; i++) {
      const r = layout.rooftops[i];
      if (
        currentY >= r.y - 1.35 &&
        x >= r.minX - 0.3 &&
        x <= r.maxX + 0.3 &&
        z >= r.minZ - 0.3 &&
        z <= r.maxZ + 0.3
      ) {
        return r.y;
      }
    }
    for (let i = 0; i < layout.buildings.length; i++) {
      const b = layout.buildings[i];
      if (b.height < 3.0) continue;
      const topY = layout.sidewalkHeight + b.height;
      if (
        currentY >= topY - 1.35 &&
        Math.abs(x - b.x) <= b.width * 0.5 + 0.25 &&
        Math.abs(z - b.z) <= b.depth * 0.5 + 0.25
      ) {
        return topY;
      }
    }
  }

  // Bridges (evaluate before beaches/ocean so ramps & spans sit smoothly above water — unless swimming below!)
  if (currentY === undefined || currentY >= -0.25) {
    for (let i = 0; i < layout.bridges.length; i++) {
      const br = layout.bridges[i];
      const halfSpan = br.roadWidth * 0.5 + br.sidewalkWidth;
      if (br.axis === 'x') {
        if (x >= br.start && x <= br.end && Math.abs(z - br.crossCenter) <= halfSpan) {
          const deckY = getSingleBridgeHeight(x, br);
          const onSidewalk = Math.abs(z - br.crossCenter) > br.roadWidth * 0.5;
          return onSidewalk ? deckY + layout.sidewalkHeight : deckY;
        }
      } else {
        if (z >= br.start && z <= br.end && Math.abs(x - br.crossCenter) <= halfSpan) {
          const deckY = getSingleBridgeHeight(z, br);
          const onSidewalk = Math.abs(x - br.crossCenter) > br.roadWidth * 0.5;
          return onSidewalk ? deckY + layout.sidewalkHeight : deckY;
        }
      }
    }
  }

  // Deep Realms (-168m Traditional Village, -232m Underwater Biodome, -340m Earth Core Nusantara / Solomon Temple, +440m Space Colony)
  // Evaluate BEFORE shallower (-11m) road/MRT/mall levels so deep intercity tunnels never snap up.
  if (typeof currentY === 'number' && isInsideBibleArchive(x, currentY, z)) {
    return getBibleArchiveFloorHeightAt(x, z);
  }
  if (typeof currentY === 'number' && isInsideSolomonTemple(x, currentY, z)) {
    return getSolomonTempleFloorHeightAt(x, z);
  }
  const earthCoreGround = getEarthCoreGroundAt(x, z, currentY);
  if (earthCoreGround.onCoreGround) {
    return earthCoreGround.y;
  }
  const geoCityGround = getUndergroundCityGroundAt(x, z, currentY);
  if (geoCityGround.onGeoGround) {
    return geoCityGround.y;
  }
  const aquaCityGround = getUnderwaterCityGroundAt(x, z, currentY);
  if (aquaCityGround.onAquaGround) {
    return aquaCityGround.y;
  }
  const spaceGround = getSpaceCityGroundAt(x, z, currentY);
  if (spaceGround.onSpaceGround) {
    return spaceGround.y;
  }

  // Underground/Underwater Expressway Road Tunnels + MRT Underground Platforms + LRT Elevated Platforms
  const tunnelGround = getRoadTunnelGroundAt(x, z, currentY);
  if (tunnelGround.onTunnel) {
    return tunnelGround.y;
  }
  const mrtPlatform = getMrtStationPlatformGroundAt(x, z, currentY);
  if (mrtPlatform.onPlatform) {
    return mrtPlatform.y;
  }
  const ugMallGround = getUndergroundMallGroundAt(x, z, currentY);
  if (ugMallGround.onMallFloor) {
    return ugMallGround.y;
  }
  const lrtPlatform = getLrtStationPlatformGroundAt(x, z, currentY);
  if (lrtPlatform.onPlatform) {
    return lrtPlatform.y;
  }

  // Coastal Tourist Pier (x = 95..118.5, z in [39..45]) sits above water at sidewalkHeight
  if (x >= 95 && x <= 118.5 && z >= 39 && z <= 45 && (currentY === undefined || currentY >= -0.25)) {
    return layout.sidewalkHeight + 0.04;
  }

  // Harbor Industrial Wharf (x = 89..103.5, z in [-86..-14]) + Harbor Ferry Boarding Pontoon & Emerald Marina Dock
  if (x >= 89 && x <= 103.5 && z >= -86 && z <= -14) {
    return layout.sidewalkHeight;
  }
  if (x >= 103 && x <= 109.5 && z >= -25 && z <= -17 && (currentY === undefined || currentY >= -0.25)) {
    return layout.sidewalkHeight;
  }
  if (x >= 225.5 && x <= 233.5 && z >= 28 && z <= 36 && (currentY === undefined || currentY >= -0.25)) {
    return layout.sidewalkHeight * 0.5;
  }

  // Coastal Sandy Beach sloping gently from seawall (x=95, y=0.06) down to shoreline (x=108, y=-0.35)
  if (x > 95 && x <= 107.8 && z >= -6 && z <= 94) {
    const t = Math.max(0, Math.min(1, (x - 95) / 14));
    return 0.06 - t * 0.42;
  }

  // Airport aprons & connector roads sit cleanly at ground y = 0 (or sidewalkHeight under terminals)
  for (let i = 0; i < layout.airports.length; i++) {
    const ap = layout.airports[i];
    if (x >= ap.apronMinX - 2 && x <= ap.apronMaxX + 2 && z >= ap.apronMinZ - 2 && z <= ap.apronMaxZ + 2) {
      return 0;
    }
    for (let j = 0; j < ap.connectorRects.length; j++) {
      const r = ap.connectorRects[j];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        return 0;
      }
    }
  }

  // City road grids, coastal rail berms & block sidewalks
  const halfRoad = layout.roadWidth * 0.5;
  for (let i = 0; i < layout.cities.length; i++) {
    const c = layout.cities[i];
    if (c.landMinX === -95 && x >= -101.5 && x <= -95 && z >= c.landMinZ && z <= c.landMaxZ) {
      return layout.sidewalkHeight;
    }
    if (c.landMaxZ === 95 && z >= 95 && z <= 101.5 && x >= c.landMinX && x <= c.landMaxX) {
      return layout.sidewalkHeight;
    }
    if (c.landMaxX === 382 && x >= 382 && x <= 391 && z >= c.landMinZ && z <= c.landMaxZ) {
      return layout.sidewalkHeight;
    }
    if (x >= c.landMinX - 2 && x <= c.landMaxX + 2 && z >= c.landMinZ - 2 && z <= c.landMaxZ + 2) {
      for (const rx of c.roadCentersX) {
        if (Math.abs(x - rx) < halfRoad) return 0;
      }
      for (const rz of c.roadCentersZ) {
        if (Math.abs(z - rz) < halfRoad) return 0;
      }
      return layout.sidewalkHeight;
    }
  }

  // Expanded Zoo Peninsula / Overpass, Coastal Auto-Expansion Terraces & Uninhabited Islands
  const expanded = getExpandedLandGroundHeight(x, z, currentY);
  if (expanded.matched) {
    return expanded.y;
  }

  // Open ocean seabed floor
  return getSeabedHeightAt(x, z);
}

export function getDistrictAt(
  x: number,
  z: number,
  layout: CityLayout = CITY_LAYOUT,
  currentY = 0,
): { id: DistrictId; name: string } {
  if (isInsideBibleArchive(x, currentY, z)) {
    return { id: 'earth_core_nusantara', name: getBibleArchiveDistrictLabelAt(x, z) };
  }
  if (isInsideSolomonTemple(x, currentY, z)) {
    return { id: 'earth_core_nusantara', name: getSolomonTempleDistrictLabelAt(x) };
  }
  if (isInsideEarthCore(x, currentY, z) || currentY <= -290) {
    return { id: 'earth_core_nusantara', name: getEarthCoreDistrictLabelAt(x, z) };
  }
  if (isInsideUnderwaterCity(x, currentY, z) || currentY <= -185) {
    return { id: 'underwater_city', name: DISTRICT_LABELS.underwater_city };
  }
  if (isInsideUndergroundCity(x, currentY, z)) {
    return { id: 'underground_city', name: getUndergroundZoneLabelAt(x, z) };
  }
  if (isInsideSpaceCity(x, currentY, z) || currentY >= 380) {
    return { id: 'space_city', name: DISTRICT_LABELS.space_city };
  }
  if (isOnKosmodromPad(x, z, currentY)) {
    return { id: 'spaceport', name: DISTRICT_LABELS.spaceport };
  }
  if (isOnGeoSurfacePortalPlaza(x, z, currentY)) {
    return { id: 'underground_city', name: 'Gerbang Tangga Batu Desa Bawah Tanah' };
  }
  if (isOnAquaSurfacePortalPlaza(x, z, currentY)) {
    return { id: 'underwater_city', name: 'Terminal Kota Bawah Laut Samudra' };
  }

  for (const br of layout.bridges) {
    const halfSpan = br.roadWidth * 0.5 + br.sidewalkWidth + 0.5;
    if (br.axis === 'x') {
      if (x >= br.start && x <= br.end && Math.abs(z - br.crossCenter) <= halfSpan) {
        return { id: 'bridge', name: br.name };
      }
    } else if (z >= br.start && z <= br.end && Math.abs(x - br.crossCenter) <= halfSpan) {
      return { id: 'bridge', name: br.name };
    }
  }

  for (const ap of layout.airports) {
    if (x >= ap.apronMinX && x <= ap.apronMaxX && z >= ap.apronMinZ && z <= ap.apronMaxZ) {
      return { id: 'airport', name: ap.name };
    }
  }

  if (isOnZooDryLand(x, z)) {
    return { id: 'zoo_park', name: DISTRICT_LABELS.zoo_park };
  }
  if (isOnNewCivicMilitaryIsland(x, z)) {
    return x < -326
      ? { id: 'new_island_military', name: DISTRICT_LABELS.new_island_military }
      : { id: 'new_island_campus', name: DISTRICT_LABELS.new_island_campus };
  }
  const baliZoneHit = getBaliIslandHeightAndZoneAt(x, z, currentY);
  if (baliZoneHit.onIsland && baliZoneHit.isDry) {
    const baliLabelMap: Record<string, string> = {
      pier: 'Dermaga Senja · Pulau Bali Baru',
      beach: 'Pantai Pasir Putih · Pulau Bali Baru',
      village_plaza: 'Pura Agung & Candi Bentar · Bali',
      rice_terraces: 'Terasering Sawah Ubud · Pulau Bali Baru',
      hills: 'Perbukitan Hijau Kintamani · Bali',
      mountain: 'Gunung Agung · Pulau Bali Baru',
      sea_temple: 'Pura Segara Tanah Lot & Uluwatu · Bali',
      water_palace: 'Taman Air Tirta Gangga · Pulau Bali Baru',
      royal_palace: 'Puri Ubud & Wantilan · Pulau Bali Baru',
      kecak_stage: 'Panggung Tari Kecak · Pulau Bali Baru',
    };
    return {
      id: 'island_expansion',
      name: baliLabelMap[baliZoneHit.zone] ?? BALI_PARADISE_ISLAND.name,
    };
  }
  const saharaZoneHit = getSaharaIslandHeightAndZoneAt(x, z, currentY);
  if (saharaZoneHit.onIsland && (saharaZoneHit.isDry || saharaZoneHit.inOasisWater)) {
    const saharaLabelMap: Record<string, string> = {
      pier: 'Dermaga Timur · Pulau Gurun Sahara',
      beach: 'Pantai Pasir Emas · Gurun Sahara',
      dunes: 'Bukit Pasir Gumuk Sahara · Pulau Sahara',
      oasis: 'Taman Palem Oasis · Gurun Sahara',
      oasis_water: 'Laguna Air Oasis · Gurun Sahara',
      camp: 'Perkemahan Bedouin · Gurun Sahara',
      ruins: 'Reruntuhan Obelisk Kuno · Gurun Sahara',
      mesa: 'Gerbang Batu Merah Sahara · Pulau Sahara',
    };
    return {
      id: 'island_expansion',
      name: saharaLabelMap[saharaZoneHit.zone] ?? SAHARA_DESERT_ISLAND.name,
    };
  }
  const arcticZoneHit = getArcticIslandHeightAndZoneAt(x, z, currentY);
  if (arcticZoneHit.onIsland && arcticZoneHit.isDry) {
    const arcticLabelMap: Record<string, string> = {
      pier: 'Dermaga Es Selatan · Kutub Utara',
      shore_ice: 'Pesisir Bongkah Es · Kutub Utara',
      snow_plains: 'Padang Salju Abadi · Kutub Utara',
      igloo_village: 'Desa Igloo Salju · Kutub Utara',
      outpost: 'Pos Riset Aurora · Kutub Utara',
      frozen_pond: 'Danau Es Kristal · Kutub Utara',
      glacier_peak: 'Puncak Gletser · Pulau Kutub Utara',
    };
    return {
      id: 'island_expansion',
      name: arcticLabelMap[arcticZoneHit.zone] ?? ARCTIC_POLAR_ISLAND.name,
    };
  }
  const sacredZoneHit = getSacredRomanHeightAndZoneAt(x, z, currentY);
  if (sacredZoneHit.onIsland && (sacredZoneHit.isDry || sacredZoneHit.inJordanWater)) {
    const sacredLabelMap: Record<string, string> = {
      pier: 'Dermaga Timur · Pulau Ziarah & Romawi',
      beach: 'Pesisir Mediterania · Pulau Ziarah',
      olive_hills: 'Perbukitan Zaitun Yudea · Pulau Ziarah',
      jordan_pool: 'Tepi Sungai Yordan & Galilea',
      jordan_water: 'Sungai Yordan & Danau Galilea',
      betlehem: 'Stasiun 1 · Kelahiran di Betlehem',
      zaitun: 'Stasiun 3 · Taman Zaitun & Getsemani',
      perjamuan: 'Stasiun 4 · Perjamuan Terakhir',
      golgota: 'Stasiun 5 · Bukit Golgota & Jalan Salib',
      makam_kosong: 'Stasiun 6 · Makam Kosong & Kebangkitan',
      roman_tersorium: 'Stasiun 7 · Paviliun Roman Tersorium',
      armor_of_god: 'Stasiun 8 · Perlengkapan Senjata Allah',
      roman_amphitheater: 'Stasiun 9 · Pembangunan Amfiteater Romawi',
    };
    return {
      id: 'island_expansion',
      name: sacredLabelMap[sacredZoneHit.zone] ?? SACRED_ROMAN_ISLAND.name,
    };
  }
  const islandHit = getUninhabitedIslandAt(x, z, currentY);
  if (islandHit.onIsland && islandHit.island) {
    const elev = getEmptyIslandElevationAt(x, z, islandHit.island);
    if (elev.zone === 'mountain') {
      return { id: 'island_expansion', name: `Puncak Gunung · ${islandHit.island.name}` };
    }
    if (elev.zone === 'hill') {
      return { id: 'island_expansion', name: `Perbukitan Hijau · ${islandHit.island.name}` };
    }
    if (elev.zone === 'beach') {
      return { id: 'island_expansion', name: `Pantai Pasir · ${islandHit.island.name}` };
    }
    return { id: 'island_expansion', name: islandHit.island.name };
  }
  if (getExpansionTerraceAt(x, z)) {
    return { id: 'island_expansion', name: DISTRICT_LABELS.island_expansion };
  }

  // City 1 east waterfront (wharf & beach)
  if (x > 89 && x < 130 && z >= -95 && z <= 95) {
    if (z < -8) {
      return { id: 'industrial', name: DISTRICT_LABELS.industrial };
    }
    return { id: 'coastal', name: DISTRICT_LABELS.coastal };
  }

  let closestBlock: BlockZone | null = null;
  let minDist = Infinity;
  for (const b of layout.blocks) {
    const dx = Math.abs(x - b.cx);
    const dz = Math.abs(z - b.cz);
    if (Math.max(dx, dz) <= b.size * 0.5 + 3) {
      const d = dx * dx + dz * dz;
      if (d < minDist) {
        minDist = d;
        closestBlock = b;
      }
    }
  }
  if (closestBlock) {
    return { id: closestBlock.district, name: closestBlock.label };
  }
  return { id: 'avenue', name: DISTRICT_LABELS.avenue };
}

// Cached 2D Uniform Spatial Grid (32m cells) for O(1) zero-allocation collision & camera raycast queries
const COLLIDER_GRID_CELL = 32;
interface ColliderSpatialGrid {
  count: number;
  cells: Map<number, number[]>;
  stampBuf: Uint32Array;
  stampTick: number;
}
const colliderGridCache = new WeakMap<ColliderBox[], ColliderSpatialGrid>();

function cellKey2D(cx: number, cz: number): number {
  return (cx + 2048) * 4096 + (cz + 2048);
}

function getColliderSpatialGrid(colliders: ColliderBox[]): ColliderSpatialGrid {
  const cached = colliderGridCache.get(colliders);
  if (cached && cached.count === colliders.length) {
    return cached;
  }
  const cells = new Map<number, number[]>();
  const inv = 1 / COLLIDER_GRID_CELL;
  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    const minCx = Math.floor(b.minX * inv);
    const maxCx = Math.floor(b.maxX * inv);
    const minCz = Math.floor(b.minZ * inv);
    const maxCz = Math.floor(b.maxZ * inv);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = cellKey2D(cx, cz);
        let bucket = cells.get(key);
        if (!bucket) {
          bucket = [];
          cells.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }
  const grid: ColliderSpatialGrid = {
    count: colliders.length,
    cells,
    stampBuf: new Uint32Array(Math.max(1, colliders.length)),
    stampTick: 1,
  };
  colliderGridCache.set(colliders, grid);
  return grid;
}

export function forEachSpatialCollider(
  colliders: ColliderBox[],
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  visitor: (box: ColliderBox) => boolean | void,
): void {
  const grid = getColliderSpatialGrid(colliders);
  const tick = ++grid.stampTick;
  if (tick >= 0xfffffff0) {
    grid.stampBuf.fill(0);
    grid.stampTick = 1;
  }
  const inv = 1 / COLLIDER_GRID_CELL;
  const minCx = Math.floor(minX * inv);
  const maxCx = Math.floor(maxX * inv);
  const minCz = Math.floor(minZ * inv);
  const maxCz = Math.floor(maxZ * inv);
  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const bucket = grid.cells.get(cellKey2D(cx, cz));
      if (!bucket) continue;
      for (let k = 0; k < bucket.length; k++) {
        const idx = bucket[k];
        if (grid.stampBuf[idx] === grid.stampTick) continue;
        grid.stampBuf[idx] = grid.stampTick;
        if (visitor(colliders[idx]) === false) return;
      }
    }
  }
}

export function resolveCircleAABBCollision(
  x: number,
  z: number,
  radius: number,
  playerY: number,
  playerHeight: number,
  layout: CityLayout = CITY_LAYOUT,
  skipColliderId?: string | null,
): { x: number; z: number; collided: boolean } {
  let nx = Math.max(layout.bounds.minX + radius, Math.min(layout.bounds.maxX - radius, x));
  let nz = Math.max(layout.bounds.minZ + radius, Math.min(layout.bounds.maxZ - radius, z));
  let collided = nx !== x || nz !== z;

  const colliders = layout.colliders;
  const grid = getColliderSpatialGrid(colliders);
  const inv = 1 / COLLIDER_GRID_CELL;

  for (let pass = 0; pass < 2; pass++) {
    let tick = ++grid.stampTick;
    if (tick >= 0xfffffff0) {
      grid.stampBuf.fill(0);
      grid.stampTick = 1;
      tick = 1;
    }
    const pad = radius + 0.25;
    const minCx = Math.floor((nx - pad) * inv);
    const maxCx = Math.floor((nx + pad) * inv);
    const minCz = Math.floor((nz - pad) * inv);
    const maxCz = Math.floor((nz + pad) * inv);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = grid.cells.get(cellKey2D(cx, cz));
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const idx = bucket[k];
          if (grid.stampBuf[idx] === tick) continue;
          grid.stampBuf[idx] = tick;

          const box = colliders[idx];
          if (skipColliderId && box.id === skipColliderId) {
            continue;
          }
          if (box.maxY <= playerY + 0.12 || box.minY >= playerY + playerHeight) {
            continue;
          }
          const closestX = Math.max(box.minX, Math.min(nx, box.maxX));
          const closestZ = Math.max(box.minZ, Math.min(nz, box.maxZ));
          const dx = nx - closestX;
          const dz = nz - closestZ;
          const distSq = dx * dx + dz * dz;
          if (distSq < radius * radius) {
            collided = true;
            if (distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist;
              nx += (dx / dist) * push;
              nz += (dz / dist) * push;
            } else {
              const penLeft = Math.abs(nx - box.minX);
              const penRight = Math.abs(box.maxX - nx);
              const penTop = Math.abs(nz - box.minZ);
              const penBottom = Math.abs(box.maxZ - nz);
              const minPen = Math.min(penLeft, penRight, penTop, penBottom);
              if (minPen === penLeft) nx = box.minX - radius;
              else if (minPen === penRight) nx = box.maxX + radius;
              else if (minPen === penTop) nz = box.minZ - radius;
              else nz = box.maxZ + radius;
            }
          }
        }
      }
    }
  }

  const tunnelPush = resolveTunnelWallCollision(nx, playerY, nz, radius);
  if (tunnelPush.collided) {
    nx = tunnelPush.x;
    nz = tunnelPush.z;
    collided = true;
  }

  const spacePush = resolveSpaceCityCollision(nx, playerY, nz, radius);
  if (spacePush.collided) {
    nx = spacePush.x;
    nz = spacePush.z;
    collided = true;
  }

  const archivePush = resolveBibleArchiveCollision(nx, playerY, nz, radius);
  if (archivePush.collided) {
    nx = archivePush.x;
    nz = archivePush.z;
    collided = true;
  }

  const solomonPush = resolveSolomonTempleCollision(nx, playerY, nz, radius);
  if (solomonPush.collided) {
    nx = solomonPush.x;
    nz = solomonPush.z;
    collided = true;
  }

  if (!isInsideBibleArchive(nx, playerY, nz) && !isInsideSolomonTemple(nx, playerY, nz)) {
    const earthCorePush = resolveEarthCoreCollision(nx, playerY, nz, radius);
    if (earthCorePush.collided) {
      nx = earthCorePush.x;
      nz = earthCorePush.z;
      collided = true;
    }
  }

  return { x: nx, z: nz, collided };
}

export function raycastCameraCollision(
  ox: number,
  oy: number,
  oz: number,
  tx: number,
  ty: number,
  tz: number,
  colliders: ColliderBox[],
  margin = 0.4,
): { x: number; y: number; z: number; clipped: boolean } {
  const dx = tx - ox;
  const dy = ty - oy;
  const dz = tz - oz;
  const segLen = Math.hypot(dx, dy, dz);
  if (segLen < 1e-5) {
    return { x: tx, y: ty, z: tz, clipped: false };
  }

  let bestT = 1.0;
  const grid = getColliderSpatialGrid(colliders);
  let tick = ++grid.stampTick;
  if (tick >= 0xfffffff0) {
    grid.stampBuf.fill(0);
    grid.stampTick = 1;
    tick = 1;
  }
  const inv = 1 / COLLIDER_GRID_CELL;
  const minCx = Math.floor((Math.min(ox, tx) - 0.35) * inv);
  const maxCx = Math.floor((Math.max(ox, tx) + 0.35) * inv);
  const minCz = Math.floor((Math.min(oz, tz) - 0.35) * inv);
  const maxCz = Math.floor((Math.max(oz, tz) + 0.35) * inv);

  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      const bucket = grid.cells.get(cellKey2D(cx, cz));
      if (!bucket) continue;
      for (let k = 0; k < bucket.length; k++) {
        const idx = bucket[k];
        if (grid.stampBuf[idx] === tick) continue;
        grid.stampBuf[idx] = tick;

        const b = colliders[idx];
        if (!b.blocksCamera) continue;

        const minX = b.minX - 0.25;
        const maxX = b.maxX + 0.25;
        const minY = b.minY - 0.2;
        const maxY = b.maxY + 0.2;
        const minZ = b.minZ - 0.25;
        const maxZ = b.maxZ + 0.25;

        let tmin = 0;
        let tmax = 1;

        if (Math.abs(dx) < 1e-8) {
          if (ox < minX || ox > maxX) continue;
        } else {
          const invDx = 1 / dx;
          let t1 = (minX - ox) * invDx;
          let t2 = (maxX - ox) * invDx;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        }

        if (Math.abs(dy) < 1e-8) {
          if (oy < minY || oy > maxY) continue;
        } else {
          const invDy = 1 / dy;
          let t1 = (minY - oy) * invDy;
          let t2 = (maxY - oy) * invDy;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        }

        if (Math.abs(dz) < 1e-8) {
          if (oz < minZ || oz > maxZ) continue;
        } else {
          const invDz = 1 / dz;
          let t1 = (minZ - oz) * invDz;
          let t2 = (maxZ - oz) * invDz;
          if (t1 > t2) {
            const tmp = t1;
            t1 = t2;
            t2 = tmp;
          }
          tmin = Math.max(tmin, t1);
          tmax = Math.min(tmax, t2);
          if (tmin > tmax) continue;
        }

        if (tmin > 0 && tmin < bestT) {
          bestT = tmin;
        }
      }
    }
  }

  if (bestT < 1.0) {
    const pullT = Math.max(0.05, bestT - margin / segLen);
    const minCamY =
      oy <= -290
        ? EARTH_CORE_NUSANTARA_BOUNDS.floorY + 0.45
        : oy <= -185
          ? UNDERWATER_CITY_BOUNDS.canalBedY + 0.45
          : oy <= -120
            ? UNDERGROUND_CITY_BOUNDS.floorY + 0.45
            : oy >= 420
              ? SPACE_CITY_BOUNDS.floorY + 0.45
              : oy < WATER_SURFACE_Y
                ? OCEAN_SEABED_Y + 0.45
                : 0.65;
    const clampedTunnel = clampTunnelCamera(
      ox,
      oy,
      oz,
      ox + dx * pullT,
      Math.max(minCamY, oy + dy * pullT),
      oz + dz * pullT,
    );
    return {
      x: clampedTunnel.x,
      y: clampedTunnel.y,
      z: clampedTunnel.z,
      clipped: true,
    };
  }

  const clampedTunnel = clampTunnelCamera(ox, oy, oz, tx, ty, tz);
  return {
    x: clampedTunnel.x,
    y: clampedTunnel.y,
    z: clampedTunnel.z,
    clipped: clampedTunnel.clamped,
  };
}

/**
 * Returns true if (x, z) overlaps ANY city street asphalt, intersection, bridge carriageway,
 * or airport connector driveway / runway across all 8 cities.
 */
export function isPointOnAnyRoadOrIntersection(
  x: number,
  z: number,
  layout: CityLayout = CITY_LAYOUT,
  margin = 0.65,
): boolean {
  const halfRoad = layout.roadWidth * 0.5 + margin;

  for (let i = 0; i < layout.cities.length; i++) {
    const c = layout.cities[i];
    if (x >= c.landMinX - 4 && x <= c.landMaxX + 4 && z >= c.landMinZ - 4 && z <= c.landMaxZ + 4) {
      for (let j = 0; j < c.roadCentersX.length; j++) {
        if (Math.abs(x - c.roadCentersX[j]) < halfRoad) return true;
      }
      for (let j = 0; j < c.roadCentersZ.length; j++) {
        if (Math.abs(z - c.roadCentersZ[j]) < halfRoad) return true;
      }
    }
  }

  if (isOnNewCivicMilitaryRoad(x, z, margin)) {
    return true;
  }

  const jp = GOLDEN_ZOO_JUNCTION_PIER;
  if (
    x >= jp.minX - margin &&
    x <= jp.maxX + margin &&
    z >= jp.minZ - margin &&
    z <= jp.maxZ + margin
  ) {
    return true;
  }

  for (let i = 0; i < layout.bridges.length; i++) {
    const br = layout.bridges[i];
    const brHalf = br.roadWidth * 0.5 + margin;
    if (br.axis === 'x') {
      if (x >= br.start - 4 && x <= br.end + 4 && Math.abs(z - br.crossCenter) < brHalf) {
        return true;
      }
    } else if (z >= br.start - 4 && z <= br.end + 4 && Math.abs(x - br.crossCenter) < brHalf) {
      return true;
    }
  }

  for (let i = 0; i < layout.airports.length; i++) {
    const ap = layout.airports[i];
    if (x >= ap.runwayStartX - 4 && x <= ap.runwayEndX + 4 && Math.abs(z - ap.runwayZ) < 10.5) {
      return true;
    }
    for (let j = 0; j < ap.connectorRects.length; j++) {
      const r = ap.connectorRects[j];
      if (x >= r.minX - margin && x <= r.maxX + margin && z >= r.minZ - margin && z <= r.maxZ + margin) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Finds the nearest safe off-road dry-land spot free of building/prop colliders and road asphalt.
 */
export function findNearestOffRoadParkingPos(
  targetX: number,
  targetZ: number,
  layout: CityLayout = CITY_LAYOUT,
  vehicleRadius = 1.65,
  roadMargin = 1.45,
): { x: number; z: number } {
  const isCandidateValid = (cx: number, cz: number): boolean => {
    if (isPointOnAnyRoadOrIntersection(cx, cz, layout, roadMargin)) return false;
    const water = getWaterInfoAt(cx, cz, 0.2, layout);
    if (water.inWater) return false;
    const resolved = resolveCircleAABBCollision(cx, cz, vehicleRadius, 0.2, 2.2, layout);
    if (Math.hypot(resolved.x - cx, resolved.z - cz) > 0.35) return false;
    if (isPointOnAnyRoadOrIntersection(resolved.x, resolved.z, layout, roadMargin)) return false;
    return true;
  };

  if (isCandidateValid(targetX, targetZ)) {
    return { x: targetX, z: targetZ };
  }

  const radii = [2.5, 5.0, 7.5, 10.0, 13.0, 16.5, 21.0, 26.0, 32.0];
  for (let ri = 0; ri < radii.length; ri++) {
    const r = radii[ri];
    const steps = 16;
    for (let s = 0; s < steps; s++) {
      const a = (s * Math.PI * 2) / steps;
      const cx = targetX + Math.cos(a) * r;
      const cz = targetZ + Math.sin(a) * r;
      if (isCandidateValid(cx, cz)) {
        return { x: Number(cx.toFixed(2)), z: Number(cz.toFixed(2)) };
      }
    }
  }

  // Fallback guaranteed safe sidewalk bay in Downtown Liberty Metro
  return { x: 8.2, z: 11.4 };
}

