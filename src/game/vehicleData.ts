import { SPACE_CITY_ROVER_SPAWNS } from './spaceCity.ts';
import type { CityLayout, VehicleKind, VehicleSpec, VehicleState } from './types.ts';
import { UNDERGROUND_CITY_ROVER_SPAWNS } from './undergroundCity.ts';
import { UNDERWATER_CITY_VEHICLE_SPAWNS } from './underwaterCity.ts';
import {
  CITY_LAYOUT,
  findNearestOffRoadParkingPos,
  getGroundHeightAt,
  isPointOnAnyRoadOrIntersection,
  WATER_SURFACE_Y,
} from './worldData.ts';

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sedan: {
    kind: 'sedan',
    label: 'Metro Sedan',
    maxSpeed: 23,
    reverseSpeed: 9.5,
    accel: 12.5,
    brakeDecel: 24,
    turnRate: 2.35,
    length: 4.2,
    width: 1.84,
    wheelRadius: 0.34,
    wheelBase: 2.6,
    trackWidth: 1.72,
    seatOffsetX: -0.36,
    seatOffsetY: 0.62,
    seatOffsetZ: 0.1,
    exitOffsetX: -1.45,
    isMotorcycle: false,
  },
  suv: {
    kind: 'suv',
    label: 'Urban SUV',
    maxSpeed: 21,
    reverseSpeed: 9,
    accel: 11,
    brakeDecel: 22,
    turnRate: 2.05,
    length: 4.4,
    width: 1.98,
    wheelRadius: 0.38,
    wheelBase: 2.75,
    trackWidth: 1.84,
    seatOffsetX: -0.4,
    seatOffsetY: 0.82,
    seatOffsetZ: 0.15,
    exitOffsetX: -1.55,
    isMotorcycle: false,
  },
  sports: {
    kind: 'sports',
    label: 'Apex GT',
    maxSpeed: 32,
    reverseSpeed: 12,
    accel: 18.5,
    brakeDecel: 30,
    turnRate: 2.7,
    length: 4.3,
    width: 1.92,
    wheelRadius: 0.33,
    wheelBase: 2.65,
    trackWidth: 1.8,
    seatOffsetX: -0.36,
    seatOffsetY: 0.5,
    seatOffsetZ: 0.2,
    exitOffsetX: -1.48,
    isMotorcycle: false,
  },
  pickup: {
    kind: 'pickup',
    label: 'Ranger Pickup',
    maxSpeed: 22,
    reverseSpeed: 9.5,
    accel: 11.5,
    brakeDecel: 22,
    turnRate: 2.1,
    length: 4.7,
    width: 2.02,
    wheelRadius: 0.39,
    wheelBase: 2.95,
    trackWidth: 1.88,
    seatOffsetX: -0.4,
    seatOffsetY: 0.84,
    seatOffsetZ: -0.45,
    exitOffsetX: -1.58,
    isMotorcycle: false,
  },
  motor: {
    kind: 'motor',
    label: 'Street Moto',
    maxSpeed: 28,
    reverseSpeed: 6,
    accel: 17,
    brakeDecel: 28,
    turnRate: 3.15,
    length: 2.1,
    width: 0.78,
    wheelRadius: 0.31,
    wheelBase: 1.44,
    trackWidth: 0,
    seatOffsetX: 0,
    seatOffsetY: 0.72,
    seatOffsetZ: 0.15,
    exitOffsetX: -1.05,
    isMotorcycle: true,
    openRider: true,
    domain: 'land',
  },
  jetski: {
    kind: 'jetski',
    label: 'WaveRunner Jet Ski',
    maxSpeed: 27,
    reverseSpeed: 7,
    accel: 16.5,
    brakeDecel: 18,
    turnRate: 2.95,
    length: 2.75,
    width: 1.12,
    wheelRadius: 0.24,
    wheelBase: 1.6,
    trackWidth: 0,
    seatOffsetX: 0,
    seatOffsetY: 0.62,
    seatOffsetZ: 0.16,
    exitOffsetX: -1.15,
    isMotorcycle: false,
    openRider: true,
    domain: 'water',
    draftDepth: 0.18,
  },
  speedboat: {
    kind: 'speedboat',
    label: 'Emerald Speedboat',
    maxSpeed: 31,
    reverseSpeed: 9,
    accel: 14.5,
    brakeDecel: 16,
    turnRate: 2.2,
    length: 5.4,
    width: 2.15,
    wheelRadius: 0.28,
    wheelBase: 3.2,
    trackWidth: 1.4,
    seatOffsetX: 0.32,
    seatOffsetY: 0.66,
    seatOffsetZ: 0.25,
    exitOffsetX: -1.7,
    isMotorcycle: false,
    openRider: true,
    domain: 'water',
    draftDepth: 0.32,
  },
  submarine: {
    kind: 'submarine',
    label: 'Deep Explorer Sub',
    maxSpeed: 18,
    reverseSpeed: 8,
    accel: 10.5,
    brakeDecel: 14,
    turnRate: 1.85,
    length: 5.6,
    width: 2.1,
    wheelRadius: 0.34,
    wheelBase: 3.0,
    trackWidth: 1.5,
    seatOffsetX: 0,
    seatOffsetY: 0.56,
    seatOffsetZ: -0.4,
    exitOffsetX: -1.75,
    isMotorcycle: false,
    domain: 'submersible',
    draftDepth: 0.58,
  },
  hypercar: {
    kind: 'hypercar',
    label: 'Valkyrie V12 Hypercar',
    maxSpeed: 39,
    reverseSpeed: 13,
    accel: 23,
    brakeDecel: 34,
    turnRate: 2.95,
    length: 4.55,
    width: 2.02,
    wheelRadius: 0.34,
    wheelBase: 2.75,
    trackWidth: 1.88,
    seatOffsetX: -0.36,
    seatOffsetY: 0.46,
    seatOffsetZ: 0.12,
    exitOffsetX: -1.55,
    isMotorcycle: false,
  },
  classic: {
    kind: 'classic',
    label: '1967 Heritage Roadster',
    maxSpeed: 24,
    reverseSpeed: 9,
    accel: 13.5,
    brakeDecel: 22,
    turnRate: 2.4,
    length: 4.35,
    width: 1.82,
    wheelRadius: 0.34,
    wheelBase: 2.65,
    trackWidth: 1.72,
    seatOffsetX: -0.36,
    seatOffsetY: 0.6,
    seatOffsetZ: 0.14,
    exitOffsetX: -1.45,
    isMotorcycle: false,
    openRider: true,
  },
  offroad: {
    kind: 'offroad',
    label: 'Garuda 4x4 Trail',
    maxSpeed: 23.5,
    reverseSpeed: 10,
    accel: 13,
    brakeDecel: 24,
    turnRate: 2.25,
    length: 4.4,
    width: 2.02,
    wheelRadius: 0.45,
    wheelBase: 2.72,
    trackWidth: 1.88,
    seatOffsetX: -0.4,
    seatOffsetY: 0.94,
    seatOffsetZ: 0.08,
    exitOffsetX: -1.62,
    isMotorcycle: false,
  },
  bus: {
    kind: 'bus',
    label: 'TransNusantara Coach',
    maxSpeed: 19,
    reverseSpeed: 7.5,
    accel: 8.5,
    brakeDecel: 18,
    turnRate: 1.65,
    length: 7.2,
    width: 2.48,
    wheelRadius: 0.44,
    wheelBase: 4.0,
    trackWidth: 2.18,
    seatOffsetX: -0.62,
    seatOffsetY: 1.18,
    seatOffsetZ: -2.45,
    exitOffsetX: -1.85,
    isMotorcycle: false,
  },
  vespa: {
    kind: 'vespa',
    label: 'Vespa Primavera Scooter',
    maxSpeed: 22,
    reverseSpeed: 5.5,
    accel: 14,
    brakeDecel: 24,
    turnRate: 3.35,
    length: 1.92,
    width: 0.74,
    wheelRadius: 0.24,
    wheelBase: 1.32,
    trackWidth: 0,
    seatOffsetX: 0,
    seatOffsetY: 0.68,
    seatOffsetZ: 0.18,
    exitOffsetX: -1.0,
    isMotorcycle: true,
    openRider: true,
    domain: 'land',
  },
  yacht: {
    kind: 'yacht',
    label: 'Archipelago Yacht',
    maxSpeed: 29,
    reverseSpeed: 8.5,
    accel: 12.5,
    brakeDecel: 15,
    turnRate: 1.9,
    length: 7.2,
    width: 2.68,
    wheelRadius: 0.34,
    wheelBase: 4.2,
    trackWidth: 1.6,
    seatOffsetX: 0,
    seatOffsetY: 1.66,
    seatOffsetZ: -0.22,
    exitOffsetX: -2.05,
    isMotorcycle: false,
    openRider: true,
    domain: 'water',
    draftDepth: 0.42,
  },
  helicopter: {
    kind: 'helicopter',
    label: 'Helikopter Tempur Garuda AH-64',
    maxSpeed: 36,
    reverseSpeed: 10.5,
    accel: 17,
    brakeDecel: 22,
    turnRate: 2.35,
    length: 7.4,
    width: 2.55,
    wheelRadius: 0.4,
    wheelBase: 3.6,
    trackWidth: 2.0,
    seatOffsetX: 0,
    seatOffsetY: 1.08,
    seatOffsetZ: -0.95,
    exitOffsetX: -1.85,
    isMotorcycle: false,
    openRider: false,
    domain: 'air',
    airSubtype: 'helicopter',
  },
  firetruck: {
    kind: 'firetruck',
    label: 'Mobil Pemadam Kebakaran',
    maxSpeed: 24,
    reverseSpeed: 9,
    accel: 11.5,
    brakeDecel: 22,
    turnRate: 1.9,
    length: 6.1,
    width: 2.24,
    wheelRadius: 0.44,
    wheelBase: 3.55,
    trackWidth: 2.02,
    seatOffsetX: -0.46,
    seatOffsetY: 1.04,
    seatOffsetZ: -1.55,
    exitOffsetX: -1.75,
    isMotorcycle: false,
    domain: 'land',
  },
  ambulance: {
    kind: 'ambulance',
    label: 'Unit Ambulans EMS',
    maxSpeed: 27,
    reverseSpeed: 10,
    accel: 13.8,
    brakeDecel: 25,
    turnRate: 2.15,
    length: 4.95,
    width: 2.02,
    wheelRadius: 0.38,
    wheelBase: 2.95,
    trackWidth: 1.82,
    seatOffsetX: -0.4,
    seatOffsetY: 0.92,
    seatOffsetZ: -0.82,
    exitOffsetX: -1.62,
    isMotorcycle: false,
    domain: 'land',
  },
  taxi: {
    kind: 'taxi',
    label: 'Metro Yellow Taxi',
    maxSpeed: 26,
    reverseSpeed: 10,
    accel: 14,
    brakeDecel: 26,
    turnRate: 2.48,
    length: 4.3,
    width: 1.86,
    wheelRadius: 0.34,
    wheelBase: 2.62,
    trackWidth: 1.72,
    seatOffsetX: -0.36,
    seatOffsetY: 0.62,
    seatOffsetZ: 0.1,
    exitOffsetX: -1.45,
    isMotorcycle: false,
    domain: 'land',
  },
  box_truck: {
    kind: 'box_truck',
    label: 'Truk Kargo Logistik',
    maxSpeed: 21,
    reverseSpeed: 8.5,
    accel: 9.5,
    brakeDecel: 20,
    turnRate: 1.8,
    length: 5.75,
    width: 2.2,
    wheelRadius: 0.44,
    wheelBase: 3.35,
    trackWidth: 1.98,
    seatOffsetX: -0.46,
    seatOffsetY: 1.02,
    seatOffsetZ: -1.48,
    exitOffsetX: -1.72,
    isMotorcycle: false,
    domain: 'land',
  },
  muscle: {
    kind: 'muscle',
    label: 'Mustang V8 Muscle',
    maxSpeed: 35,
    reverseSpeed: 12,
    accel: 20.5,
    brakeDecel: 30,
    turnRate: 2.62,
    length: 4.45,
    width: 1.96,
    wheelRadius: 0.34,
    wheelBase: 2.68,
    trackWidth: 1.82,
    seatOffsetX: -0.36,
    seatOffsetY: 0.5,
    seatOffsetZ: 0.18,
    exitOffsetX: -1.5,
    isMotorcycle: false,
    domain: 'land',
  },
  military_tank: {
    kind: 'military_tank',
    label: 'Tank Tempur Leopard TNI',
    maxSpeed: 18,
    reverseSpeed: 7.5,
    accel: 9.5,
    brakeDecel: 22,
    turnRate: 1.75,
    length: 6.2,
    width: 2.85,
    wheelRadius: 0.42,
    wheelBase: 3.6,
    trackWidth: 2.4,
    seatOffsetX: 0,
    seatOffsetY: 1.32,
    seatOffsetZ: -0.25,
    exitOffsetX: -2.0,
    isMotorcycle: false,
    domain: 'land',
  },
  military_humvee: {
    kind: 'military_humvee',
    label: 'Rantis Humvee 4x4 TNI',
    maxSpeed: 26,
    reverseSpeed: 10,
    accel: 14,
    brakeDecel: 24,
    turnRate: 2.3,
    length: 4.65,
    width: 2.16,
    wheelRadius: 0.46,
    wheelBase: 3.0,
    trackWidth: 1.94,
    seatOffsetX: -0.44,
    seatOffsetY: 0.96,
    seatOffsetZ: -0.15,
    exitOffsetX: -1.68,
    isMotorcycle: false,
    domain: 'land',
  },
  military_truck: {
    kind: 'military_truck',
    label: 'Truk Taktis 6x6 TNI',
    maxSpeed: 21,
    reverseSpeed: 8.5,
    accel: 9.8,
    brakeDecel: 20,
    turnRate: 1.78,
    length: 6.25,
    width: 2.3,
    wheelRadius: 0.46,
    wheelBase: 3.7,
    trackWidth: 2.04,
    seatOffsetX: -0.46,
    seatOffsetY: 1.1,
    seatOffsetZ: -1.65,
    exitOffsetX: -1.78,
    isMotorcycle: false,
    domain: 'land',
  },
  prop_plane: {
    kind: 'prop_plane',
    label: 'Pesawat Cessna Skyhawk 172',
    maxSpeed: 44,
    reverseSpeed: 5.5,
    accel: 14.5,
    brakeDecel: 18,
    turnRate: 1.85,
    length: 7.2,
    width: 3.2,
    wheelRadius: 0.34,
    wheelBase: 3.0,
    trackWidth: 1.8,
    seatOffsetX: -0.28,
    seatOffsetY: 0.92,
    seatOffsetZ: -0.3,
    exitOffsetX: -2.1,
    isMotorcycle: false,
    openRider: false,
    domain: 'air',
    airSubtype: 'airplane',
  },
  fighter_jet: {
    kind: 'fighter_jet',
    label: 'Jet Supersonik Garuda F-16',
    maxSpeed: 62,
    reverseSpeed: 7.0,
    accel: 22.0,
    brakeDecel: 22,
    turnRate: 2.25,
    length: 9.2,
    width: 3.6,
    wheelRadius: 0.38,
    wheelBase: 3.8,
    trackWidth: 2.0,
    seatOffsetX: 0,
    seatOffsetY: 1.05,
    seatOffsetZ: -1.1,
    exitOffsetX: -2.3,
    isMotorcycle: false,
    openRider: false,
    domain: 'air',
    airSubtype: 'airplane',
  },
  carriage: {
    kind: 'carriage',
    label: 'Kereta Kuda Kayu Tradisional',
    maxSpeed: 20,
    reverseSpeed: 6.5,
    accel: 11.5,
    brakeDecel: 20,
    turnRate: 2.35,
    length: 4.5,
    width: 1.75,
    wheelRadius: 0.56,
    wheelBase: 1.9,
    trackWidth: 1.56,
    seatOffsetX: 0,
    seatOffsetY: 1.05,
    seatOffsetZ: 0.35,
    exitOffsetX: -1.45,
    isMotorcycle: false,
    openRider: true,
    domain: 'land',
  },
  rickshaw: {
    kind: 'rickshaw',
    label: 'Becak Kayu Kanopi Bambu',
    maxSpeed: 16.5,
    reverseSpeed: 5.5,
    accel: 12.5,
    brakeDecel: 22,
    turnRate: 2.95,
    length: 2.85,
    width: 1.38,
    wheelRadius: 0.44,
    wheelBase: 1.55,
    trackWidth: 1.24,
    seatOffsetX: 0,
    seatOffsetY: 0.88,
    seatOffsetZ: 0.45,
    exitOffsetX: -1.25,
    isMotorcycle: false,
    openRider: true,
    domain: 'land',
  },
  oxcart: {
    kind: 'oxcart',
    label: 'Pedati Barang Desa Tradisional',
    maxSpeed: 15,
    reverseSpeed: 5.5,
    accel: 9.2,
    brakeDecel: 18,
    turnRate: 2.1,
    length: 4.1,
    width: 1.85,
    wheelRadius: 0.62,
    wheelBase: 1.75,
    trackWidth: 1.68,
    seatOffsetX: 0,
    seatOffsetY: 1.02,
    seatOffsetZ: -0.95,
    exitOffsetX: -1.5,
    isMotorcycle: false,
    openRider: true,
    domain: 'land',
  },
};

export interface RoadLaneLoop {
  id: string;
  points: Array<{ x: number; z: number }>;
}

// Right-hand driving lane loops along ROAD_CENTERS = [-84, -42, 0, 42, 84] (halfRoad = 5, lane offset = 2.45)
export const TRAFFIC_LANE_LOOPS: RoadLaneLoop[] = [
  // 1. Inner Central Ring (clockwise around central 4 blocks: -42..42)
  {
    id: 'lane_inner_cw',
    points: [
      { x: -39.55, z: 39.55 },
      { x: -39.55, z: -39.55 },
      { x: 39.55, z: -39.55 },
      { x: 39.55, z: 39.55 },
    ],
  },
  // 2. Inner Central Ring (counter-clockwise on outer right-hand lane)
  {
    id: 'lane_inner_ccw',
    points: [
      { x: 44.45, z: 44.45 },
      { x: 44.45, z: -44.45 },
      { x: -44.45, z: -44.45 },
      { x: -44.45, z: 44.45 },
    ],
  },
  // 3. Outer City Boulevard Loop (clockwise around entire city perimeter)
  {
    id: 'lane_outer_cw',
    points: [
      { x: -81.55, z: 81.55 },
      { x: -81.55, z: -81.55 },
      { x: 81.55, z: -81.55 },
      { x: 81.55, z: 81.55 },
    ],
  },
  // 4. East Coastal & Industrial Loop (clockwise outer right-hand lane, clear of z=-42 tunnel pit)
  {
    id: 'lane_east_ccw',
    points: [
      { x: 44.45, z: 81.55 },
      { x: 44.45, z: 2.45 },
      { x: 81.55, z: 2.45 },
      { x: 81.55, z: 81.55 },
    ],
  },
  // 5. Cross-Town Avenue Loop (North-South x=0 + East Loop, clear of tunnel ramps on x=-42)
  {
    id: 'lane_central_west',
    points: [
      { x: 2.45, z: 81.55 },
      { x: 2.45, z: -81.55 },
      { x: 39.55, z: -81.55 },
      { x: 39.55, z: 81.55 },
    ],
  },
  // 6. Mid-Town East-West Loop (z=0 + z=+42, clear of tunnel ramps on z=-42)
  {
    id: 'lane_downtown_ew',
    points: [
      { x: -81.55, z: 2.45 },
      { x: 81.55, z: 2.45 },
      { x: 81.55, z: 39.55 },
      { x: -81.55, z: 39.55 },
    ],
  },
  // 7. Grand Harbor Cross-Bridge Intercity Loop (Liberty Metro <-> Emerald Bay right-hand lanes)
  {
    id: 'lane_bridge_eh',
    points: [
      { x: 44.45, z: 2.45 },
      { x: 281.55, z: 2.45 },
      { x: 281.55, z: 39.55 },
      { x: 244.45, z: 39.55 },
      { x: 244.45, z: -2.45 },
      { x: 44.45, z: -2.45 },
    ],
  },
  // 8. City 2 (Emerald Bay) Downtown & Marina Loop (clear of tunnel ramps on z=-42 & x=326)
  {
    id: 'lane_c2_loop',
    points: [
      { x: 244.45, z: 39.55 },
      { x: 244.45, z: 2.45 },
      { x: 281.55, z: 2.45 },
      { x: 281.55, z: 39.55 },
    ],
  },
  // 9. City 3 (Aero Highland) Observatory & Tech Loop (clear of tunnel ramps on x=-42)
  {
    id: 'lane_c3_loop',
    points: [
      { x: 2.45, z: -222.45 },
      { x: 2.45, z: -301.55 },
      { x: 39.55, z: -301.55 },
      { x: 39.55, z: -222.45 },
    ],
  },
  // 10. Golden Sunset South Bridge Intercity Loop (Liberty Metro <-> Golden Horizon right-hand lanes)
  {
    id: 'lane_bridge_ls',
    points: [
      { x: -2.45, z: 44.45 },
      { x: -2.45, z: 259.55 },
      { x: -39.55, z: 259.55 },
      { x: -39.55, z: 222.45 },
      { x: 2.45, z: 222.45 },
      { x: 2.45, z: 44.45 },
    ],
  },
  // 11. City 4 (Golden Horizon) Boulevard Loop (clear of tunnel ramps on x=-42)
  {
    id: 'lane_c4_loop',
    points: [
      { x: 2.45, z: 301.55 },
      { x: 2.45, z: 222.45 },
      { x: 39.55, z: 222.45 },
      { x: 39.55, z: 301.55 },
    ],
  },
  // 12. West Nusantara Bridge Intercity Loop (Liberty Metro <-> Kota Jayakarta right-hand lanes)
  {
    id: 'lane_bridge_wn',
    points: [
      { x: -81.55, z: -2.45 },
      { x: -281.55, z: -2.45 },
      { x: -281.55, z: 39.55 },
      { x: -244.45, z: 39.55 },
      { x: -244.45, z: 2.45 },
      { x: -81.55, z: 2.45 },
    ],
  },
  // 13. City 5 (Kota Jayakarta) Alun-Alun Boulevard Loop (clear of tunnel ramps on z=-42)
  {
    id: 'lane_c5_loop',
    points: [
      { x: -365.55, z: 39.55 },
      { x: -365.55, z: 2.45 },
      { x: -244.45, z: 2.45 },
      { x: -244.45, z: 39.55 },
    ],
  },
  // 14. Northeast Highland-Mataram Bridge Intercity Loop (right-hand lanes)
  {
    id: 'lane_bridge_neh',
    points: [
      { x: 81.55, z: -259.55 },
      { x: 281.55, z: -259.55 },
      { x: 281.55, z: -222.45 },
      { x: 244.45, z: -222.45 },
      { x: 244.45, z: -264.45 },
      { x: 81.55, z: -264.45 },
    ],
  },
  // 15. City 6 (Kota Mataram) Candi Heritage Loop (clear of tunnel ramps on x=326)
  {
    id: 'lane_c6_loop',
    points: [
      { x: 244.45, z: -222.45 },
      { x: 244.45, z: -301.55 },
      { x: 281.55, z: -301.55 },
      { x: 281.55, z: -222.45 },
    ],
  },
  // 16. Southeast Emerald-Dewata Bridge Intercity Loop (right-hand lanes, clear of x=326 tunnel pit)
  {
    id: 'lane_bridge_see',
    points: [
      { x: 281.55, z: 44.45 },
      { x: 281.55, z: 259.55 },
      { x: 244.45, z: 259.55 },
      { x: 244.45, z: 222.45 },
      { x: 286.45, z: 222.45 },
      { x: 286.45, z: 44.45 },
    ],
  },
  // 17. City 7 (Kota Dewata) Pura Boulevard Loop (clear of tunnel ramps on x=326)
  {
    id: 'lane_c7_loop',
    points: [
      { x: 244.45, z: 301.55 },
      { x: 244.45, z: 222.45 },
      { x: 281.55, z: 222.45 },
      { x: 281.55, z: 301.55 },
    ],
  },
  // 18. South Minang Bridge Intercity Loop (Golden Horizon <-> Kota Minang right-hand lanes)
  {
    id: 'lane_bridge_sm',
    points: [
      { x: -2.45, z: 306.45 },
      { x: -2.45, z: 519.55 },
      { x: -39.55, z: 519.55 },
      { x: -39.55, z: 482.45 },
      { x: 2.45, z: 482.45 },
      { x: 2.45, z: 306.45 },
    ],
  },
  // 19. City 8 (Kota Minang) Gadang Heritage Loop (clear of tunnel ramps on x=-42)
  {
    id: 'lane_c8_loop',
    points: [
      { x: 2.45, z: 561.55 },
      { x: 2.45, z: 482.45 },
      { x: 39.55, z: 482.45 },
      { x: 39.55, z: 561.55 },
    ],
  },
  // 20. Subsea East Road Tunnel Expressway (goes East in z=-42 tunnel, returns West over East Harbor Bridge z=0!)
  {
    id: 'lane_tunnel_east_exp',
    points: [
      { x: 44.45, z: -39.55 },
      { x: 281.55, z: -39.55 },
      { x: 281.55, z: -2.45 },
      { x: 44.45, z: -2.45 },
    ],
  },
  // 21. Subsea West Road Tunnel Expressway (goes West in z=-42 tunnel, returns East over West Nusantara Bridge z=0!)
  {
    id: 'lane_tunnel_west_exp',
    points: [
      { x: -44.45, z: -44.45 },
      { x: -281.55, z: -44.45 },
      { x: -281.55, z: 2.45 },
      { x: -44.45, z: 2.45 },
    ],
  },
  // 22. Subsea North Road Tunnel Expressway (goes North in x=-42 tunnel, returns South over North Highland Bridge x=0!)
  {
    id: 'lane_tunnel_north_exp',
    points: [
      { x: -39.55, z: -44.45 },
      { x: -39.55, z: -259.55 },
      { x: -2.45, z: -259.55 },
      { x: -2.45, z: -44.45 },
    ],
  },
  // 23. Subsea South Road Tunnel Expressway (goes South in x=-42 tunnel, returns North over Golden Sunset Bridge x=0!)
  {
    id: 'lane_tunnel_south_exp',
    points: [
      { x: -44.45, z: 44.45 },
      { x: -44.45, z: 259.55 },
      { x: 2.45, z: 259.55 },
      { x: 2.45, z: 44.45 },
    ],
  },
  // 24. Subsea South Minang Tunnel Expressway (goes South in x=-42 tunnel, returns North over Sutan Minang Bridge x=0!)
  {
    id: 'lane_tunnel_minang_exp',
    points: [
      { x: -44.45, z: 306.45 },
      { x: -44.45, z: 519.55 },
      { x: 2.45, z: 519.55 },
      { x: 2.45, z: 306.45 },
    ],
  },
  // 25. Subsea East Mataram Corridor Expressway (goes North in x=326 tunnel, returns South over Selat Mataram Bridge x=284!)
  {
    id: 'lane_tunnel_mataram_exp',
    points: [
      { x: 328.45, z: -44.45 },
      { x: 328.45, z: -259.55 },
      { x: 281.55, z: -259.55 },
      { x: 281.55, z: -44.45 },
    ],
  },
  // 26. Subsea East Dewata Corridor Expressway (goes South in x=326 tunnel, returns North over Nusa Dewata Bridge x=284!)
  {
    id: 'lane_tunnel_dewata_exp',
    points: [
      { x: 323.55, z: 44.45 },
      { x: 323.55, z: 259.55 },
      { x: 286.45, z: 259.55 },
      { x: 286.45, z: 44.45 },
    ],
  },
  // 27. Jayakarta <-> Pulau Cendekia & Pertahanan Intercity Bridge Loop (right-hand lanes)
  {
    id: 'lane_bridge_cendekia',
    points: [
      { x: -323.55, z: 81.55 },
      { x: -323.55, z: 152.55 },
      { x: -285.55, z: 152.55 },
      { x: -285.55, z: 227.45 },
      { x: -366.45, z: 227.45 },
      { x: -366.45, z: 157.45 },
      { x: -328.45, z: 157.45 },
      { x: -328.45, z: 81.55 },
    ],
  },
];

export function createInitialVehicles(layout: CityLayout = CITY_LAYOUT): VehicleState[] {
  const vehicles: VehicleState[] = [];

  const addPlayerVehicle = (
    id: string,
    kind: VehicleKind,
    x: number,
    z: number,
    yaw: number,
    color: number,
    overrideY?: number,
  ) => {
    const spec = VEHICLE_SPECS[kind];
    const isMarine = spec.domain === 'water' || spec.domain === 'submersible';
    const isAir = spec.domain === 'air';
    let px = x;
    let pz = z;
    if (typeof overrideY !== 'number' && !isMarine && !isAir) {
      if (isPointOnAnyRoadOrIntersection(px, pz, layout, 1.35)) {
        const safe = findNearestOffRoadParkingPos(px, pz, layout, spec.width * 0.5 + 0.35, 1.45);
        px = safe.x;
        pz = safe.z;
      }
    }
    const spawnY =
      typeof overrideY === 'number'
        ? overrideY
        : isMarine
          ? WATER_SURFACE_Y - (spec.draftDepth ?? 0.28)
          : getGroundHeightAt(px, pz, layout);
    vehicles.push({
      id,
      kind,
      label: spec.label,
      x: px,
      y: spawnY,
      z: pz,
      yaw,
      pitch: 0,
      verticalSpeed: 0,
      rotorSpin: 0,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      leanAngle: 0,
      color,
      isPolice: false,
      occupant: 'none',
      sirenPhase: 0,
      isBraking: false,
      aiLoopIndex: 0,
      aiWaypointIndex: 0,
      aiCruiseSpeed: 0,
      aiStopTimer: 0,
      aiAvoidSide: 1,
      aiAvoidTimer: 0,
      aiStuckTimer: 0,
    });
  };

  // Driveable Player-Ready Vehicles strictly on off-road bays & plazas across all 8 cities + airports
  addPlayerVehicle('veh_spawn_sports', 'sports', 8.2, 11.4, 0, 0xe04828); // Downtown plaza bay right near spawn
  addPlayerVehicle('veh_spawn_motor', 'motor', -7.4, 13.8, 0, 0x2299b8); // West sidewalk bay near spawn
  addPlayerVehicle('veh_spawn_hypercar', 'hypercar', 8.4, -7.8, Math.PI * 0.5, 0xf59e0b); // NE corner plaza bay
  addPlayerVehicle('veh_spawn_vespa', 'vespa', -7.6, -7.4, -Math.PI * 0.5, 0x38bdf8); // NW plaza scooter bay
  addPlayerVehicle('veh_dt_sedan', 'sedan', -14.5, -7.4, Math.PI * 0.5, 0x2f6a96); // Downtown Plaza curb bay
  addPlayerVehicle('veh_dt_suv', 'suv', 24.5, -7.4, -Math.PI * 0.5, 0x3a4d5c); // Mall front sidewalk bay
  addPlayerVehicle('veh_dt_firetruck', 'firetruck', 13.5, -10.0, Math.PI * 0.5, 0xdc2626); // Fire Truck downtown emergency bay
  addPlayerVehicle('veh_dt_ambulance', 'ambulance', -12.4, -34.6, Math.PI * 0.5, 0xf8fafc); // EMS Ambulance Liberty Clinic bay
  addPlayerVehicle('veh_dt_taxi', 'taxi', 34.8, 11.4, 0, 0xfacc15); // Mall Taxi Stand bay
  addPlayerVehicle('veh_dt_classic', 'classic', 34.5, -20.0, Math.PI, 0xdc2626); // Heritage Roadster East Downtown
  addPlayerVehicle('veh_dt_bus', 'bus', 33.8, 22.0, 0, 0x2563eb); // TransNusantara Coach bay
  addPlayerVehicle('veh_res_pickup', 'pickup', -50.2, 22.0, 0, 0x3b7a52); // Residential Emerald Park bay
  addPlayerVehicle('veh_res_offroad', 'offroad', -50.2, -20.0, 0, 0x15803d); // Garuda 4x4 Trail Residential
  addPlayerVehicle('veh_res_sedan', 'sedan', -20.0, 50.2, Math.PI * 0.5, 0xd49b35); // Residential Apartments bay
  addPlayerVehicle('veh_ind_pickup', 'pickup', 50.6, -55.0, 0, 0xc76628); // Industrial Factory apron
  addPlayerVehicle('veh_ind_box_truck', 'box_truck', 58.0, -51.5, Math.PI * 0.5, 0x3b82f6); // Logistics Cargo Box Truck bay
  addPlayerVehicle('veh_coast_sports', 'sports', 75.8, 22.0, Math.PI, 0xf0b429); // Coastal Boulevard bay
  addPlayerVehicle('veh_coast_muscle', 'muscle', 75.8, 30.5, Math.PI, 0x1d4ed8); // Coastal Mustang Muscle bay
  addPlayerVehicle('veh_coast_motor', 'motor', 92.2, 42.0, Math.PI * 0.5, 0xd93838); // Coastal Pier entrance bay
  addPlayerVehicle('veh_coast_suv', 'suv', 50.4, 60.0, Math.PI, 0x2b7e8c); // South Resort bay

  // City 1 Liberty Airport curb
  addPlayerVehicle('veh_lby_airport_sedan', 'sedan', -144.0, -141.0, -Math.PI * 0.5, 0xf8fafc);

  // City 2 (Emerald Bay) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c2_sports', 'sports', 248.5, -16.0, 0, 0x10b981);
  addPlayerVehicle('veh_c2_ambulance', 'ambulance', 275.8, -22.0, 0, 0xf8fafc);
  addPlayerVehicle('veh_c2_suv', 'suv', 275.8, 24.0, Math.PI, 0x0ea5e9);
  addPlayerVehicle('veh_c2_airport_sedan', 'sedan', 418.0, -31.0, -Math.PI * 0.5, 0xe2e8f0);

  // City 3 (Aero Highland) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c3_hypercar', 'hypercar', 8.2, -214.0, 0, 0x38bdf8);
  addPlayerVehicle('veh_c3_pickup', 'pickup', 50.2, -254.0, Math.PI * 0.5, 0xf59e0b);
  addPlayerVehicle('veh_c3_airport_motor', 'motor', -138.0, -316.0, -Math.PI * 0.5, 0x6366f1);

  // City 4 (Golden Horizon) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c4_classic', 'classic', -8.2, 214.0, Math.PI, 0xf59e0b);
  addPlayerVehicle('veh_c4_taxi', 'taxi', 11.4, 252.5, Math.PI * 0.5, 0xfacc15);
  addPlayerVehicle('veh_c4_suv', 'suv', 50.2, 252.5, Math.PI * 0.5, 0x0ea5e9);
  addPlayerVehicle('veh_c4_airport_sedan', 'sedan', -138.0, 271.0, -Math.PI * 0.5, 0xf8fafc);

  // City 5 (Kota Jayakarta) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c5_bus', 'bus', -275.8, -24.0, 0, 0xdc2626);
  addPlayerVehicle('veh_c5_firetruck', 'firetruck', -292.0, 11.5, Math.PI * 0.5, 0xdc2626);
  addPlayerVehicle('veh_c5_vespa', 'vespa', -334.0, 22.0, Math.PI, 0xef4444);
  addPlayerVehicle('veh_c5_airport_sedan', 'sedan', -378.0, 10.5, -Math.PI * 0.5, 0xf8fafc);

  // Pulau Cendekia & Pertahanan (Military Base, Motorpool, Helipad, Airstrip & Campus off-road bays)
  addPlayerVehicle('veh_mil_firetruck', 'firetruck', -375.5, 212.5, -Math.PI * 0.5, 0xdc2626);
  addPlayerVehicle('veh_mil_offroad', 'offroad', -334.0, 174.0, 0, 0x3f4e37);
  addPlayerVehicle('veh_mil_humvee', 'military_humvee', -356.8, 197.4, Math.PI * 0.5, 0x4b5940);
  addPlayerVehicle('veh_mil_humvee_west', 'military_humvee', -375.5, 202.0, -Math.PI * 0.5, 0x4b5940);
  addPlayerVehicle('veh_mil_tank', 'military_tank', -375.5, 174.0, -Math.PI * 0.5, 0x3b4834);
  addPlayerVehicle('veh_mil_truck', 'military_truck', -375.5, 163.5, -Math.PI * 0.5, 0x3f4d36);
  addPlayerVehicle('veh_mil_jet', 'fighter_jet', -384.0, 188.0, Math.PI, 0x475569);
  addPlayerVehicle(
    'veh_heli_mil_base',
    'helicopter',
    -347.0,
    181.0,
    Math.PI * 0.5,
    0x3b4834,
    getGroundHeightAt(-347.0, 181.0, layout) + 0.08,
  );
  addPlayerVehicle('veh_campus_bus', 'bus', -318.2, 178.0, 0, 0xfacc15);
  addPlayerVehicle('veh_campus_taxi', 'taxi', -296.5, 202.5, -Math.PI * 0.5, 0xfacc15);

  // City 6 (Kota Mataram) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c6_classic', 'classic', 274.2, -274.0, 0, 0xa855f7);
  addPlayerVehicle('veh_c6_box_truck', 'box_truck', 334.5, -252.0, Math.PI * 0.5, 0x3b82f6);
  addPlayerVehicle('veh_c6_offroad', 'offroad', 334.5, -234.0, Math.PI * 0.5, 0xd97706);
  addPlayerVehicle('veh_c6_airport_motor', 'motor', 378.0, -254.0, Math.PI * 0.5, 0xe2e8f0);

  // City 7 (Kota Dewata) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c7_hypercar', 'hypercar', 275.8, 279.0, Math.PI, 0xec4899);
  addPlayerVehicle('veh_c7_muscle', 'muscle', 292.0, 252.5, 0, 0x1d4ed8);
  addPlayerVehicle('veh_c7_vespa', 'vespa', 334.5, 252.5, 0, 0x14b8a6);
  addPlayerVehicle('veh_c7_airport_suv', 'suv', 378.0, 271.0, Math.PI * 0.5, 0xf8fafc);

  // City 8 (Kota Minang) driveable vehicles (off-road bays)
  addPlayerVehicle('veh_c8_offroad', 'offroad', 7.4, 539.0, 0, 0xf97316);
  addPlayerVehicle('veh_c8_classic', 'classic', -50.2, 504.0, 0, 0xdc2626);
  addPlayerVehicle('veh_c8_airport_sedan', 'sedan', -138.0, 531.0, -Math.PI * 0.5, 0xf1f5f9);

  // Flyable Runway Airplanes ready for self-piloted takeoff across all 8 International Airports
  addPlayerVehicle('veh_rwy_lby_cessna', 'prop_plane', -186.0, -134.0, -Math.PI * 0.5, 0xf8fafc);
  addPlayerVehicle('veh_rwy_lby_jet', 'fighter_jet', -172.0, -143.0, -Math.PI * 0.5, 0x475569);
  addPlayerVehicle('veh_rwy_emb_cessna', 'prop_plane', 416.0, -2.0, -Math.PI * 0.5, 0x0ea5e9);
  addPlayerVehicle('veh_rwy_emb_jet', 'fighter_jet', 430.0, -11.0, -Math.PI * 0.5, 0x334155);
  addPlayerVehicle('veh_rwy_hld_cessna', 'prop_plane', -200.0, -288.0, -Math.PI * 0.5, 0xf59e0b);
  addPlayerVehicle('veh_rwy_gzh_jet', 'fighter_jet', -200.0, 296.0, -Math.PI * 0.5, 0x334155);
  addPlayerVehicle('veh_rwy_jkt_jet', 'fighter_jet', -474.0, -2.0, -Math.PI * 0.5, 0x475569);
  addPlayerVehicle('veh_rwy_mtr_cessna', 'prop_plane', 416.0, -262.0, -Math.PI * 0.5, 0x10b981);
  addPlayerVehicle('veh_rwy_dwt_jet', 'fighter_jet', 416.0, 306.0, -Math.PI * 0.5, 0x1e293b);
  addPlayerVehicle('veh_rwy_mng_cessna', 'prop_plane', -200.0, 562.0, -Math.PI * 0.5, 0xe04828);

  // Marine Watercraft, Yachts & Submarines across Liberty Coast & Emerald Bay Harbor
  addPlayerVehicle('veh_pier_jetski', 'jetski', 120.0, 48.0, -Math.PI * 0.5, 0x06b6d4);
  addPlayerVehicle('veh_beach_speedboat', 'speedboat', 127.0, 20.0, -Math.PI * 0.4, 0xef4444);
  addPlayerVehicle('veh_bay_yacht', 'yacht', 140.0, -12.0, -Math.PI * 0.45, 0x0f172a);
  addPlayerVehicle('veh_bay_submarine', 'submarine', 132.0, 56.0, -Math.PI * 0.45, 0xfacc15);
  addPlayerVehicle('veh_c2_jetski', 'jetski', 214.0, 22.0, Math.PI * 0.5, 0x10b981);
  addPlayerVehicle('veh_c2_speedboat', 'speedboat', 218.0, -24.0, Math.PI * 0.6, 0x3b82f6);
  addPlayerVehicle('veh_c2_yacht', 'yacht', 222.0, 34.0, Math.PI * 0.55, 0x1e3a8a);
  addPlayerVehicle('veh_c2_submarine', 'submarine', 194.0, 48.0, Math.PI * 0.4, 0xf59e0b);
  addPlayerVehicle('veh_island_speedboat', 'speedboat', 110.5, 141.0, Math.PI * 0.5, 0x14b8a6);
  addPlayerVehicle('veh_bali_speedboat', 'speedboat', 260.0, 495.0, Math.PI * 0.5, 0xf59e0b);
  addPlayerVehicle('veh_sahara_speedboat', 'speedboat', -294.5, 410.0, -Math.PI * 0.5, 0xd97706);
  addPlayerVehicle('veh_sahara_offroad', 'offroad', -347.0, 412.5, Math.PI * 0.5, 0xeab308);
  addPlayerVehicle('veh_arctic_speedboat', 'speedboat', 165.0, -390.0, Math.PI, 0x38bdf8);
  addPlayerVehicle('veh_arctic_offroad', 'offroad', 158.0, -427.0, 0, 0xef4444);

  // Traditional Rural Chinese Village Carriages, Rickshaws & Carts across Hub & 7 City Outposts (Y = -168m)
  for (const r of UNDERGROUND_CITY_ROVER_SPAWNS) {
    addPlayerVehicle(r.id, r.kind, r.x, r.z, r.yaw, r.color, r.y + 0.02);
  }

  // Underwater Biodome Samudra Vehicles (Y = -232m cars + interior Aqua-Canal & surface dive lock submarines)
  for (const r of UNDERWATER_CITY_VEHICLE_SPAWNS) {
    const zOffsetY = r.kind === 'submarine' ? r.y : r.y + 0.02;
    addPlayerVehicle(r.id, r.kind, r.x, r.z, r.yaw, r.color, zOffsetY);
  }

  // Outer Space Colony Orbital 4x4 Moon Rovers (Y = 440m)
  for (const r of SPACE_CITY_ROVER_SPAWNS) {
    addPlayerVehicle(r.id, 'offroad', r.x, r.z, r.yaw, r.color, r.y + 0.02);
  }

  // Rooftop Helipad Tactical Helicopters on multi-story buildings across the cities
  const helipadCenterMap: Record<string, [number, number]> = {
    freedom_tower: [-26.2, -25.4],
    burj_nusantara: [21.0, -63.0],
    taipei_101: [151.6, 124.2],
    petronas_twin_towers: [191.0, 123.0],
    ind_warehouse: [69.8, -17.5],
    c2_emerald_tower: [299.2, -24.5],
    c3_aero_observatory: [-26.5, -286.5],
    c4_golden_spire: [-26.5, 279.5],
  };
  const heliSpawns: Array<{
    id: string;
    buildingId: string;
    yaw: number;
    color: number;
  }> = [
    { id: 'veh_heli_freedom_tower', buildingId: 'freedom_tower', yaw: Math.PI * 0.25, color: 0x3b4834 },
    { id: 'veh_heli_burj', buildingId: 'burj_nusantara', yaw: -Math.PI * 0.25, color: 0x334155 },
    { id: 'veh_heli_taipei', buildingId: 'taipei_101', yaw: Math.PI * 0.3, color: 0x3f4d36 },
    { id: 'veh_heli_petronas', buildingId: 'petronas_twin_towers', yaw: -Math.PI * 0.3, color: 0x1e293b },
    { id: 'veh_heli_warehouse', buildingId: 'ind_warehouse', yaw: -Math.PI * 0.5, color: 0x4b5940 },
    { id: 'veh_heli_emerald', buildingId: 'c2_emerald_tower', yaw: Math.PI * 0.5, color: 0x334155 },
    { id: 'veh_heli_aero', buildingId: 'c3_aero_observatory', yaw: 0, color: 0x3b4834 },
    { id: 'veh_heli_golden', buildingId: 'c4_golden_spire', yaw: Math.PI, color: 0x8c7a5b },
    { id: 'veh_heli_garuda', buildingId: 'c5_menara_garuda', yaw: Math.PI * 0.5, color: 0x3b4834 },
  ];
  for (const hs of heliSpawns) {
    const roof = layout.rooftops.find((r) => r.buildingId === hs.buildingId);
    if (roof) {
      const [hx, hz] = helipadCenterMap[hs.buildingId] ?? [
        (roof.minX + roof.maxX) * 0.5,
        (roof.minZ + roof.maxZ) * 0.5,
      ];
      addPlayerVehicle(hs.id, 'helicopter', hx, hz, hs.yaw, hs.color, roof.y + 0.08);
    }
  }

  // Autonomous NPC Traffic Vehicles across all 8 cities, tunnels & intercity bridges
  const trafficSpawns: Array<{
    id: string;
    kind: VehicleKind;
    loopIndex: number;
    wpIndex: number;
    progress: number;
    color: number;
    speed: number;
  }> = [
    { id: 'trf_1', kind: 'sedan', loopIndex: 0, wpIndex: 0, progress: 0.35, color: 0x4c789c, speed: 10.5 },
    { id: 'trf_2', kind: 'bus', loopIndex: 1, wpIndex: 1, progress: 0.4, color: 0x1d4ed8, speed: 9.2 },
    { id: 'trf_3', kind: 'offroad', loopIndex: 2, wpIndex: 2, progress: 0.3, color: 0x8f5638, speed: 9.8 },
    { id: 'trf_4', kind: 'hypercar', loopIndex: 3, wpIndex: 0, progress: 0.45, color: 0xc94238, speed: 12.6 },
    { id: 'trf_5', kind: 'classic', loopIndex: 4, wpIndex: 1, progress: 0.55, color: 0x0284c7, speed: 10.2 },
    { id: 'trf_6', kind: 'vespa', loopIndex: 5, wpIndex: 0, progress: 0.5, color: 0x10b981, speed: 10.8 },
    { id: 'trf_bridge', kind: 'bus', loopIndex: 6, wpIndex: 0, progress: 0.35, color: 0xd97706, speed: 10.2 },
    { id: 'trf_c2', kind: 'sedan', loopIndex: 7, wpIndex: 1, progress: 0.4, color: 0x10b981, speed: 10.4 },
    { id: 'trf_c3', kind: 'hypercar', loopIndex: 8, wpIndex: 2, progress: 0.5, color: 0x3b82f6, speed: 12.0 },
    { id: 'trf_bridge_s', kind: 'sports', loopIndex: 9, wpIndex: 0, progress: 0.45, color: 0xf97316, speed: 11.8 },
    { id: 'trf_c4', kind: 'classic', loopIndex: 10, wpIndex: 1, progress: 0.4, color: 0xeab308, speed: 10.6 },
    { id: 'trf_bridge_wn', kind: 'bus', loopIndex: 11, wpIndex: 0, progress: 0.35, color: 0xdc2626, speed: 10.0 },
    { id: 'trf_c5', kind: 'vespa', loopIndex: 12, wpIndex: 1, progress: 0.4, color: 0x38bdf8, speed: 10.4 },
    { id: 'trf_bridge_neh', kind: 'offroad', loopIndex: 13, wpIndex: 0, progress: 0.4, color: 0xa855f7, speed: 11.0 },
    { id: 'trf_c6', kind: 'classic', loopIndex: 14, wpIndex: 2, progress: 0.5, color: 0x7c3aed, speed: 10.2 },
    { id: 'trf_bridge_see', kind: 'sports', loopIndex: 15, wpIndex: 0, progress: 0.45, color: 0x14b8a6, speed: 11.6 },
    { id: 'trf_c7', kind: 'vespa', loopIndex: 16, wpIndex: 1, progress: 0.35, color: 0xec4899, speed: 10.5 },
    { id: 'trf_bridge_sm', kind: 'bus', loopIndex: 17, wpIndex: 0, progress: 0.4, color: 0xf97316, speed: 10.2 },
    { id: 'trf_c8', kind: 'offroad', loopIndex: 18, wpIndex: 2, progress: 0.45, color: 0xd97706, speed: 10.5 },
    { id: 'trf_tun_e', kind: 'sedan', loopIndex: 19, wpIndex: 0, progress: 0.45, color: 0x10b981, speed: 12.2 },
    { id: 'trf_tun_w', kind: 'sports', loopIndex: 20, wpIndex: 0, progress: 0.5, color: 0xef4444, speed: 12.4 },
    { id: 'trf_firetruck_dt', kind: 'firetruck', loopIndex: 0, wpIndex: 2, progress: 0.25, color: 0xdc2626, speed: 11.4 },
    { id: 'trf_ambulance_dt', kind: 'ambulance', loopIndex: 1, wpIndex: 3, progress: 0.6, color: 0xf8fafc, speed: 11.8 },
    { id: 'trf_taxi_dt', kind: 'taxi', loopIndex: 2, wpIndex: 0, progress: 0.65, color: 0xfacc15, speed: 11.2 },
    { id: 'trf_box_ind', kind: 'box_truck', loopIndex: 4, wpIndex: 2, progress: 0.35, color: 0x3b82f6, speed: 9.6 },
    { id: 'trf_muscle_br', kind: 'muscle', loopIndex: 6, wpIndex: 1, progress: 0.55, color: 0x1d4ed8, speed: 12.5 },
    { id: 'trf_cendekia_bus', kind: 'bus', loopIndex: 26, wpIndex: 1, progress: 0.5, color: 0xfacc15, speed: 10.0 },
    { id: 'trf_cendekia_mil', kind: 'military_humvee', loopIndex: 26, wpIndex: 3, progress: 0.5, color: 0x4b5940, speed: 10.6 },
    { id: 'trf_cendekia_mil_truck', kind: 'military_truck', loopIndex: 26, wpIndex: 6, progress: 0.35, color: 0x3f4d36, speed: 9.8 },
    { id: 'trf_cendekia_fire', kind: 'firetruck', loopIndex: 26, wpIndex: 5, progress: 0.4, color: 0xdc2626, speed: 11.2 },
  ];

  for (const ts of trafficSpawns) {
    const loop = TRAFFIC_LANE_LOOPS[ts.loopIndex];
    const p0 = loop.points[ts.wpIndex];
    const nextIdx = (ts.wpIndex + 1) % loop.points.length;
    const p1 = loop.points[nextIdx];
    const x = p0.x + (p1.x - p0.x) * ts.progress;
    const z = p0.z + (p1.z - p0.z) * ts.progress;
    const yaw = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));
    const spec = VEHICLE_SPECS[ts.kind];

    vehicles.push({
      id: ts.id,
      kind: ts.kind,
      label: spec.label,
      x,
      y: getGroundHeightAt(x, z, layout),
      z,
      yaw,
      speed: ts.speed * 0.7,
      steerAngle: 0,
      wheelSpin: 0,
      leanAngle: 0,
      color: ts.color,
      isPolice: false,
      occupant: 'traffic',
      sirenPhase: 0,
      isBraking: false,
      aiLoopIndex: ts.loopIndex,
      aiWaypointIndex: nextIdx,
      aiCruiseSpeed: ts.speed,
      aiStopTimer: 0,
      aiAvoidSide: 1,
      aiAvoidTimer: 0,
      aiStuckTimer: 0,
    });
  }

  // Police Patrol / Chaser Units (patrol when wanted=0, pursue when wanted>=1)
  const policeSpawns: Array<{ id: string; loopIndex: number; wpIndex: number; progress: number }> = [
    { id: 'pol_1', loopIndex: 0, wpIndex: 2, progress: 0.5 },
    { id: 'pol_2', loopIndex: 2, wpIndex: 1, progress: 0.45 },
    { id: 'pol_3', loopIndex: 5, wpIndex: 2, progress: 0.35 },
    { id: 'pol_4', loopIndex: 10, wpIndex: 2, progress: 0.45 },
    { id: 'pol_5', loopIndex: 12, wpIndex: 1, progress: 0.4 },
    { id: 'pol_6', loopIndex: 18, wpIndex: 1, progress: 0.5 },
  ];

  for (const ps of policeSpawns) {
    const loop = TRAFFIC_LANE_LOOPS[ps.loopIndex];
    const p0 = loop.points[ps.wpIndex];
    const nextIdx = (ps.wpIndex + 1) % loop.points.length;
    const p1 = loop.points[nextIdx];
    const x = p0.x + (p1.x - p0.x) * ps.progress;
    const z = p0.z + (p1.z - p0.z) * ps.progress;
    const yaw = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));

    vehicles.push({
      id: ps.id,
      kind: 'sedan',
      label: 'Police Cruiser',
      x,
      y: getGroundHeightAt(x, z, layout),
      z,
      yaw,
      speed: 9.5,
      steerAngle: 0,
      wheelSpin: 0,
      leanAngle: 0,
      color: 0x162238,
      isPolice: true,
      occupant: 'police',
      sirenPhase: 0,
      isBraking: false,
      aiLoopIndex: ps.loopIndex,
      aiWaypointIndex: nextIdx,
      aiCruiseSpeed: 10.5,
      aiStopTimer: 0,
      aiAvoidSide: 1,
      aiAvoidTimer: 0,
      aiStuckTimer: 0,
    });
  }

  return vehicles;
}
