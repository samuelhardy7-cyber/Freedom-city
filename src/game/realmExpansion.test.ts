import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEO_SURFACE_PORTAL_PLAZA,
  UNDERGROUND_CITY_BOUNDS,
  UNDERGROUND_CITY_BUILDINGS,
  UNDERGROUND_CITY_PORTALS,
  UNDERGROUND_INTERCITY_TUNNELS,
  UNDERGROUND_MARKET_STALLS,
  UNDERGROUND_OPEN_CAVE_DWELLINGS,
  UNDERGROUND_ORNAMENT_MONUMENTS,
  UNDERGROUND_OUTPOST_PLAZAS,
  UNDERGROUND_PLANTATIONS,
  UNDERGROUND_RICE_TERRACES,
  UNDERGROUND_TOURIST_LOST_CITY_SITE,
  findNearestUndergroundPortal,
  getTunnelSettlementPositions,
  getUndergroundZoneLabelAt,
  isInsideUndergroundCity,
  resolveUndergroundCityCollision,
} from './undergroundCity.ts';
import {
  KOSMODROM_PAD_BOUNDS,
  SPACE_CITY_BOUNDS,
  SPACE_CITY_BUILDINGS,
  findNearestRocketOrShuttle,
} from './spaceCity.ts';
import {
  AQUA_SUB_DOCK_PORTAL,
  AQUA_SURFACE_PORTAL_PLAZA,
  UNDERWATER_CITY_BOUNDS,
  UNDERWATER_CITY_BUILDINGS,
  findNearestUnderwaterPortal,
  isInUnderwaterCityCanalWater,
} from './underwaterCity.ts';
import {
  CITY_LAYOUT,
  getDistrictAt,
  getGroundHeightAt,
  getWaterInfoAt,
} from './worldData.ts';
import {
  NEW_CIVIC_MILITARY_ISLAND,
  UNINHABITED_ISLANDS,
  ZOO_OCEANARIUM_PLAZA,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion.ts';
import { UNDERGROUND_MALL_MIN_Y } from './undergroundMall.ts';
import { findNearestExteriorEntrance } from './interiorSystem.ts';
import { createEmptyInput, stepPlayerPhysics } from './playerPhysics.ts';
import { createInitialVehicles } from './vehicleData.ts';
import {
  hashPin,
  validatePinFormat,
  validatePlayerTransformUpdate,
  verifyPinHash,
} from '../server/securityCore.ts';
import { createDefaultCharacterCustomization } from './rewardShopCatalog.ts';

interface Rect2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function rectsOverlap2D(a: Rect2D, b: Rect2D, margin = 0): boolean {
  return (
    a.minX < b.maxX - margin &&
    a.maxX > b.minX + margin &&
    a.minZ < b.maxZ - margin &&
    a.maxZ > b.minZ + margin
  );
}

test('surface portal plaza and kosmodrom have zero 2D overlaps with cities, islands, airports, or zoo', () => {
  const geoPlaza: Rect2D = {
    minX: GEO_SURFACE_PORTAL_PLAZA.minX,
    maxX: GEO_SURFACE_PORTAL_PLAZA.maxX,
    minZ: GEO_SURFACE_PORTAL_PLAZA.minZ,
    maxZ: GEO_SURFACE_PORTAL_PLAZA.maxZ,
  };
  const kosmodromPad: Rect2D = {
    minX: KOSMODROM_PAD_BOUNDS.minX,
    maxX: KOSMODROM_PAD_BOUNDS.maxX,
    minZ: KOSMODROM_PAD_BOUNDS.minZ,
    maxZ: KOSMODROM_PAD_BOUNDS.maxZ,
  };

  assert.equal(rectsOverlap2D(geoPlaza, kosmodromPad), false);

  const aquaPlaza: Rect2D = {
    minX: AQUA_SURFACE_PORTAL_PLAZA.minX,
    maxX: AQUA_SURFACE_PORTAL_PLAZA.maxX,
    minZ: AQUA_SURFACE_PORTAL_PLAZA.minZ,
    maxZ: AQUA_SURFACE_PORTAL_PLAZA.maxZ,
  };
  assert.equal(rectsOverlap2D(aquaPlaza, geoPlaza), false);
  assert.equal(rectsOverlap2D(aquaPlaza, kosmodromPad), false);

  for (const city of CITY_LAYOUT.cities) {
    const cityRect: Rect2D = {
      minX: city.landMinX,
      maxX: city.landMaxX,
      minZ: city.landMinZ,
      maxZ: city.landMaxZ,
    };
    assert.equal(
      rectsOverlap2D(geoPlaza, cityRect),
      false,
      `Geo Portal Plaza overlapped city ${city.id}`,
    );
    assert.equal(
      rectsOverlap2D(aquaPlaza, cityRect),
      false,
      `Aqua Portal Plaza overlapped city ${city.id}`,
    );
    assert.equal(
      rectsOverlap2D(kosmodromPad, cityRect),
      false,
      `Kosmodrom Pad overlapped city ${city.id}`,
    );
  }

  for (const ap of CITY_LAYOUT.airports) {
    const apRect: Rect2D = {
      minX: ap.apronMinX,
      maxX: ap.apronMaxX,
      minZ: ap.apronMinZ,
      maxZ: ap.apronMaxZ,
    };
    assert.equal(rectsOverlap2D(geoPlaza, apRect), false, `Geo overlapped airport ${ap.id}`);
    assert.equal(rectsOverlap2D(aquaPlaza, apRect), false, `Aqua overlapped airport ${ap.id}`);
    assert.equal(rectsOverlap2D(kosmodromPad, apRect), false, `Kosmodrom overlapped airport ${ap.id}`);
  }

  const zooRects: Rect2D[] = [ZOO_RESERVE_BOUNDS, ZOO_OCEANARIUM_PLAZA, NEW_CIVIC_MILITARY_ISLAND];
  for (const r of zooRects) {
    assert.equal(rectsOverlap2D(geoPlaza, r), false);
    assert.equal(rectsOverlap2D(aquaPlaza, r), false);
    assert.equal(rectsOverlap2D(kosmodromPad, r), false);
  }

  for (const isl of UNINHABITED_ISLANDS) {
    const islRect: Rect2D = {
      minX: isl.cx - isl.radius,
      maxX: isl.cx + isl.radius,
      minZ: isl.cz - isl.radius,
      maxZ: isl.cz + isl.radius,
    };
    assert.equal(rectsOverlap2D(geoPlaza, islRect), false, `Geo overlapped island ${isl.id}`);
    assert.equal(rectsOverlap2D(aquaPlaza, islRect), false, `Aqua overlapped island ${isl.id}`);
    assert.equal(rectsOverlap2D(kosmodromPad, islRect), false, `Kosmodrom overlapped island ${isl.id}`);
  }
});

test('underground cavern and space orbital colony are cleanly separated vertically from mall, oceanarium, and towers', () => {
  // Geo-Kristal cavern ceiling (-136m) sits strictly deeper than Chengdu Mall B30 (-127.05m) and Oceanarium B10 (-38m)
  assert.ok(
    UNDERGROUND_CITY_BOUNDS.ceilingY < UNDERGROUND_MALL_MIN_Y - 5,
    `Expected cavern ceiling (${UNDERGROUND_CITY_BOUNDS.ceilingY}) below mall min (${UNDERGROUND_MALL_MIN_Y})`,
  );
  assert.ok(UNDERGROUND_CITY_BOUNDS.ceilingY < -42);

  // Samudra Nusantara underwater biodome ceiling (-188m) sits strictly deeper than Geo-Kristal floor (-168m)
  assert.ok(
    UNDERWATER_CITY_BOUNDS.ceilingY <= UNDERGROUND_CITY_BOUNDS.floorY - 18,
    `Expected Aqua ceiling (${UNDERWATER_CITY_BOUNDS.ceilingY}) strictly below Geo floor (${UNDERGROUND_CITY_BOUNDS.floorY})`,
  );
  assert.ok(UNDERWATER_CITY_BOUNDS.floorY < -200);

  // Space orbital colony (+440m) sits high above tallest surface skyscraper
  const maxTowerTop = CITY_LAYOUT.buildings.reduce(
    (maxH, b) => Math.max(maxH, b.height),
    0,
  );
  assert.ok(
    SPACE_CITY_BOUNDS.floorY > maxTowerTop + 150,
    `Expected Space Colony (${SPACE_CITY_BOUNDS.floorY}) above tallest tower (${maxTowerTop})`,
  );
});

test('realm ground height, dry water masks, and district detection work at surface, -168m, and +440m', () => {
  // Surface portal plaza
  assert.equal(
    getGroundHeightAt(GEO_SURFACE_PORTAL_PLAZA.portalX, GEO_SURFACE_PORTAL_PLAZA.portalZ, CITY_LAYOUT, 0.2),
    GEO_SURFACE_PORTAL_PLAZA.groundY,
  );
  assert.equal(
    getWaterInfoAt(GEO_SURFACE_PORTAL_PLAZA.portalX, GEO_SURFACE_PORTAL_PLAZA.portalZ, 0.2, CITY_LAYOUT).inWater,
    false,
  );

  // Underground Geo-Kristal floor
  const cavernY = getGroundHeightAt(
    UNDERGROUND_CITY_BOUNDS.spawnX,
    UNDERGROUND_CITY_BOUNDS.spawnZ,
    CITY_LAYOUT,
    UNDERGROUND_CITY_BOUNDS.floorY,
  );
  assert.equal(cavernY, UNDERGROUND_CITY_BOUNDS.floorY);
  assert.equal(
    getWaterInfoAt(UNDERGROUND_CITY_BOUNDS.spawnX, UNDERGROUND_CITY_BOUNDS.spawnZ, UNDERGROUND_CITY_BOUNDS.floorY, CITY_LAYOUT).inWater,
    false,
  );
  assert.equal(
    getDistrictAt(UNDERGROUND_CITY_BOUNDS.spawnX, UNDERGROUND_CITY_BOUNDS.spawnZ, CITY_LAYOUT, UNDERGROUND_CITY_BOUNDS.floorY).id,
    'underground_city',
  );

  // Kosmodrom Launchpad
  assert.equal(
    getGroundHeightAt(KOSMODROM_PAD_BOUNDS.spawnX, KOSMODROM_PAD_BOUNDS.spawnZ, CITY_LAYOUT, 0.2),
    KOSMODROM_PAD_BOUNDS.groundY,
  );
  assert.equal(
    getWaterInfoAt(KOSMODROM_PAD_BOUNDS.launchPadX, KOSMODROM_PAD_BOUNDS.launchPadZ, 0.2, CITY_LAYOUT).inWater,
    false,
  );
  assert.equal(
    getDistrictAt(KOSMODROM_PAD_BOUNDS.launchPadX, KOSMODROM_PAD_BOUNDS.launchPadZ, CITY_LAYOUT, 0.2).id,
    'spaceport',
  );

  // Outer Space Colony
  assert.equal(
    getGroundHeightAt(SPACE_CITY_BOUNDS.spawnX, SPACE_CITY_BOUNDS.spawnZ, CITY_LAYOUT, SPACE_CITY_BOUNDS.floorY),
    SPACE_CITY_BOUNDS.floorY,
  );
  assert.equal(
    getWaterInfoAt(SPACE_CITY_BOUNDS.spawnX, SPACE_CITY_BOUNDS.spawnZ, SPACE_CITY_BOUNDS.floorY, CITY_LAYOUT).inWater,
    false,
  );
  assert.equal(
    getDistrictAt(SPACE_CITY_BOUNDS.spawnX, SPACE_CITY_BOUNDS.spawnZ, CITY_LAYOUT, SPACE_CITY_BOUNDS.floorY).id,
    'space_city',
  );
});

test('entrances, portal prompts, and rocket prompts enforce elevation Y matching', () => {
  const allEntrances = [
    ...CITY_LAYOUT.entrances,
    ...UNDERGROUND_CITY_BUILDINGS.map((b) => b.entrance),
    ...SPACE_CITY_BUILDINGS.map((b) => b.entrance),
  ];

  // Underground HQ door at X=115.2, Z=-80, Y=-168 must NOT trigger at surface Y=0.2
  assert.equal(findNearestExteriorEntrance(116, -80, allEntrances, 3.1, 0.2), null);
  const ugMatch = findNearestExteriorEntrance(116, -80, allEntrances, 3.1, UNDERGROUND_CITY_BOUNDS.floorY);
  assert.equal(ugMatch?.buildingId, 'geo_research_hq');

  // Space Command Center door at X=154.2, Z=522, Y=440 must NOT trigger on Kosmodrom Y=0.2
  assert.equal(findNearestExteriorEntrance(155, 522, allEntrances, 3.1, 0.2), null);
  const spaceMatch = findNearestExteriorEntrance(155, 522, allEntrances, 3.1, SPACE_CITY_BOUNDS.floorY);
  assert.equal(spaceMatch?.buildingId, 'space_command_center');

  // Portal & rocket prompts
  assert.equal(
    findNearestUndergroundPortal(GEO_SURFACE_PORTAL_PLAZA.portalX, 0.2, GEO_SURFACE_PORTAL_PLAZA.portalZ)?.mode,
    'descend',
  );
  assert.equal(
    findNearestUndergroundPortal(UNDERGROUND_CITY_BOUNDS.portalX, UNDERGROUND_CITY_BOUNDS.floorY, UNDERGROUND_CITY_BOUNDS.portalZ)?.mode,
    'ascend',
  );
  assert.equal(
    findNearestRocketOrShuttle(KOSMODROM_PAD_BOUNDS.launchPadX, 0.2, KOSMODROM_PAD_BOUNDS.launchPadZ)?.mode,
    'launch_to_space',
  );
  assert.equal(
    findNearestRocketOrShuttle(KOSMODROM_PAD_BOUNDS.launchPadX - 8.5, 0.2, KOSMODROM_PAD_BOUNDS.launchPadZ)?.mode,
    'launch_to_space',
  );
  assert.equal(
    findNearestRocketOrShuttle(KOSMODROM_PAD_BOUNDS.launchPadX - 10.5, 0.2, KOSMODROM_PAD_BOUNDS.launchPadZ),
    null,
  );
  assert.equal(
    findNearestRocketOrShuttle(SPACE_CITY_BOUNDS.returnPadX, SPACE_CITY_BOUNDS.floorY, SPACE_CITY_BOUNDS.returnPadZ)?.mode,
    'return_to_earth',
  );
});

test('space colony low-gravity produces significantly higher jump apex than earth surface', () => {
  const simulatePeakDeltaY = (startX: number, startY: number, startZ: number): number => {
    const state = {
      x: startX,
      y: startY,
      z: startZ,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      turnRate: 0,
      cameraYaw: 0,
      cameraPitch: 0.28,
      grounded: true,
      coyoteTimer: 0.11,
      jumpBufferTimer: 0,
      stamina: 100,
      health: 100,
      maxHealth: 100,
      isSprinting: false,
      isMoving: false,
      speed: 0,
      gaitPhase: 0,
      distanceWalked: 0,
      elapsedTime: 0,
      squashY: 1,
      activeLadderId: null,
      parkourTimer: 0,
      activeRooftopId: null,
      inWater: false,
      isUnderwater: false,
      waterDepth: 0,
    };

    let peak = 0;
    for (let i = 0; i < 60; i++) {
      const inp = createEmptyInput();
      inp.jumpHeld = true;
      inp.jumpJustPressed = i === 0;
      stepPlayerPhysics(state, inp, 1 / 60, CITY_LAYOUT);
      peak = Math.max(peak, state.y - startY);
    }
    return peak;
  };

  const earthPeak = simulatePeakDeltaY(CITY_LAYOUT.spawn.x, 0.2, CITY_LAYOUT.spawn.z);
  const spacePeak = simulatePeakDeltaY(
    SPACE_CITY_BOUNDS.spawnX,
    SPACE_CITY_BOUNDS.spawnY,
    SPACE_CITY_BOUNDS.spawnZ,
  );
  assert.ok(
    spacePeak > earthPeak * 1.45,
    `Expected Space jump (${spacePeak.toFixed(2)}m) > 1.45x Earth jump (${earthPeak.toFixed(2)}m)`,
  );
});

test('initial vehicles spawn Geo-Kristal and Space Colony rovers at their realm altitudes', () => {
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const geoRovers = vehicles.filter((v) => v.id.startsWith('geo_rover_'));
  const spaceRovers = vehicles.filter((v) => v.id.startsWith('space_rover_'));

  assert.equal(geoRovers.length, 2);
  assert.equal(spaceRovers.length, 2);
  for (const r of geoRovers) {
    assert.ok(Math.abs(r.y - UNDERGROUND_CITY_BOUNDS.floorY) < 0.1);
  }
  for (const r of spaceRovers) {
    assert.ok(Math.abs(r.y - SPACE_CITY_BOUNDS.floorY) < 0.1);
  }
});

test('server transform validation allows cross-realm teleports to -168m and +440m', () => {
  const prev = {
    playerId: 'p_test',
    displayName: 'Test Explorer',
    avatar: createDefaultCharacterCustomization(),
    position: { x: 152, y: 0.2, z: -80 },
    rotation: { yaw: 0 },
    movementState: 'idle' as const,
    vehicleKind: null,
    currentBuilding: null,
    currentFloor: 1,
    currentActivity: 'Exploring',
    connectionStatus: 'online' as const,
    questionsCompleted: 0,
    pointsEarned: 0,
    updatedAt: Date.now(),
  };
  const ug = validatePlayerTransformUpdate(prev, { x: 152, y: -168, z: -73 }, null, null, 0.2, 'idle');
  assert.equal(ug.y, -168);
  assert.equal(ug.clamped, false);

  const sp = validatePlayerTransformUpdate(prev, { x: 190, y: 440, z: 534 }, null, null, 0.2, 'flying');
  assert.equal(sp.y, 440);
  assert.equal(sp.clamped, false);
});

test('code-only teacher PIN validation and hashing work cleanly', () => {
  assert.equal(validatePinFormat('12345'), 'PIN must be 6 to 12 numeric digits.');
  assert.equal(validatePinFormat('246810'), null);
  const hashed = hashPin('246810');
  assert.equal(verifyPinHash('246810', hashed), true);
  assert.equal(verifyPinHash('000000', hashed), false);
});

test('Space Colony perimeter keeps sprinting low-G jumps and driving Space Rovers strictly inside platform', async () => {
  const { stepPlayerVehiclePhysics, createEmptyDrivingInput, findSafeVehicleExitPos } = await import('./vehiclePhysics.ts');
  const { getSpaceCityColliders, findNearestRocketOrShuttle } = await import('./spaceCity.ts');

  const edgeWalls = getSpaceCityColliders().filter((c) => c.id.startsWith('col_space_edge_'));
  assert.equal(edgeWalls.length, 4);
  for (const w of edgeWalls) {
    assert.ok(w.maxY >= SPACE_CITY_BOUNDS.floorY + 12);
  }

  // Spawn stays clear of automatic return prompt
  assert.equal(
    findNearestRocketOrShuttle(SPACE_CITY_BOUNDS.spawnX, SPACE_CITY_BOUNDS.spawnY, SPACE_CITY_BOUNDS.spawnZ),
    null,
  );

  // Sprint + jump repeatedly toward North edge
  const walker = {
    x: SPACE_CITY_BOUNDS.cx,
    y: SPACE_CITY_BOUNDS.floorY,
    z: SPACE_CITY_BOUNDS.minZ + 6,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    cameraYaw: 0,
    cameraPitch: 0.04,
    grounded: true,
    coyoteTimer: 0.11,
    jumpBufferTimer: 0,
    stamina: 100,
    health: 100,
    maxHealth: 100,
    isSprinting: true,
    isMoving: true,
    speed: 0,
    gaitPhase: 0,
    distanceWalked: 0,
    elapsedTime: 0,
    squashY: 1,
    activeLadderId: null,
    parkourTimer: 0,
    activeRooftopId: null,
    inWater: false,
    isUnderwater: false,
    waterDepth: 0,
  };
  for (let i = 0; i < 180; i++) {
    const inp = createEmptyInput();
    inp.forward = true;
    inp.sprint = true;
    inp.jumpHeld = true;
    inp.jumpJustPressed = i % 30 === 0;
    stepPlayerPhysics(walker, inp, 1 / 60, CITY_LAYOUT);
    assert.ok(walker.z >= SPACE_CITY_BOUNDS.minZ + 1.0, `Walker escaped North edge: z=${walker.z}`);
    assert.ok(walker.y >= SPACE_CITY_BOUNDS.floorY - 0.05, `Walker fell below deck: y=${walker.y}`);
  }

  // Space Rover driven full-throttle into East edge stays strictly inside + safe exit stays inside
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const rover = vehicles.find((v) => v.id === 'space_rover_1');
  assert.ok(rover);
  rover.occupant = 'player';
  rover.x = SPACE_CITY_BOUNDS.maxX - 8;
  rover.z = SPACE_CITY_BOUNDS.cz + 12;
  rover.yaw = -Math.PI * 0.5;
  const drv = createEmptyDrivingInput();
  drv.accelerate = true;
  for (let i = 0; i < 180; i++) {
    stepPlayerVehiclePhysics(rover, drv, 1 / 60, CITY_LAYOUT, undefined, i * (1 / 60));
  }
  assert.ok(rover.x <= SPACE_CITY_BOUNDS.maxX - 1.4, `Rover escaped East edge: x=${rover.x}`);
  const safeExit = findSafeVehicleExitPos(rover, CITY_LAYOUT);
  assert.ok(safeExit.x <= SPACE_CITY_BOUNDS.maxX - 1.4, `Safe exit escaped East edge: x=${safeExit.x}`);
  assert.ok(Math.abs(safeExit.y - SPACE_CITY_BOUNDS.floorY) < 0.2);
});

test('Kota Bawah Laut (-232m) supports dry walkways, aqua-canal submarine navigation, drive-in road bridges, and -232m telemetry', async () => {
  const { stepPlayerVehiclePhysics, createEmptyDrivingInput } = await import('./vehiclePhysics.ts');
  const { resolveCircleAABBCollision } = await import('./worldData.ts');

  // Dry walkway at Istana Samudra vs Aqua-Canal Ring water
  assert.equal(
    getGroundHeightAt(UNDERWATER_CITY_BOUNDS.spawnX, UNDERWATER_CITY_BOUNDS.spawnZ, CITY_LAYOUT, UNDERWATER_CITY_BOUNDS.floorY),
    UNDERWATER_CITY_BOUNDS.floorY,
  );
  assert.equal(
    getWaterInfoAt(UNDERWATER_CITY_BOUNDS.spawnX, UNDERWATER_CITY_BOUNDS.spawnZ, UNDERWATER_CITY_BOUNDS.floorY, CITY_LAYOUT).inWater,
    false,
  );
  assert.equal(
    getDistrictAt(UNDERWATER_CITY_BOUNDS.spawnX, UNDERWATER_CITY_BOUNDS.spawnZ, CITY_LAYOUT, UNDERWATER_CITY_BOUNDS.floorY).id,
    'underwater_city',
  );

  // Interior Aqua-Canal Ring accepts submarines without dry-land surface interference
  assert.equal(
    isInUnderwaterCityCanalWater(
      UNDERWATER_CITY_BOUNDS.subCanalSpawnX,
      UNDERWATER_CITY_BOUNDS.subCanalSpawnZ,
      UNDERWATER_CITY_BOUNDS.subCanalSpawnY,
    ),
    true,
  );
  const canalWater = getWaterInfoAt(
    UNDERWATER_CITY_BOUNDS.subCanalSpawnX,
    UNDERWATER_CITY_BOUNDS.subCanalSpawnZ,
    UNDERWATER_CITY_BOUNDS.subCanalSpawnY,
    CITY_LAYOUT,
  );
  assert.equal(canalWater.inWater, true);
  assert.ok(canalWater.depth >= 5.0);

  // Submarine portal detection both on surface dock and inside dome canal + land lift detection
  assert.equal(
    findNearestUnderwaterPortal(AQUA_SUB_DOCK_PORTAL.x, -1.65, AQUA_SUB_DOCK_PORTAL.z, 10.5, true)?.mode,
    'descend',
  );
  assert.equal(
    findNearestUnderwaterPortal(
      UNDERWATER_CITY_BOUNDS.subCanalSpawnX,
      UNDERWATER_CITY_BOUNDS.subCanalSpawnY,
      UNDERWATER_CITY_BOUNDS.subCanalSpawnZ,
      10.5,
      true,
    )?.mode,
    'ascend',
  );
  assert.equal(
    findNearestUnderwaterPortal(AQUA_SURFACE_PORTAL_PLAZA.portalX, 0.2, AQUA_SURFACE_PORTAL_PLAZA.portalZ, 7.8, false)?.mode,
    'descend',
  );
  assert.equal(
    findNearestUnderwaterPortal(UNDERWATER_CITY_BOUNDS.portalX, UNDERWATER_CITY_BOUNDS.floorY, UNDERWATER_CITY_BOUNDS.portalZ, 7.8, false)?.mode,
    'ascend',
  );

  // Entrance Y matching for Kota Bawah Laut buildings
  const allEntrances = [...CITY_LAYOUT.entrances, ...UNDERWATER_CITY_BUILDINGS.map((b) => b.entrance)];
  assert.equal(findNearestExteriorEntrance(3.7, 150, allEntrances, 3.1, 0.2), null);
  assert.equal(
    findNearestExteriorEntrance(3.7, 150, allEntrances, 3.1, UNDERWATER_CITY_BOUNDS.floorY)?.buildingId,
    'aqua_istana_samudra',
  );

  // Continuous collision-free driveable road corridors to Geo-Kristal (X=95..152, Z=-80) and Samudra Terminal (X=42, Z=84..150)
  for (let x = 96; x <= 152; x += 2) {
    const gy = getGroundHeightAt(x, -80, CITY_LAYOUT, 0.5);
    assert.ok(gy >= 0, `Geo access road dipped underwater at x=${x}, gy=${gy}`);
    const col = resolveCircleAABBCollision(x, -80, 1.0, gy, 1.8, CITY_LAYOUT);
    assert.equal(col.collided, false, `Geo drive-in corridor blocked at x=${x}`);
  }
  let maxSamudraBridgeY = 0;
  for (let z = 84; z <= 150; z += 2) {
    const gy = getGroundHeightAt(42, z, CITY_LAYOUT, z >= 90 && z <= 126 ? 5.8 : 0.5);
    assert.ok(gy >= 0, `Samudra access road dipped underwater at z=${z}, gy=${gy}`);
    maxSamudraBridgeY = Math.max(maxSamudraBridgeY, gy);
    const col = resolveCircleAABBCollision(42, z, 1.0, gy, 1.8, CITY_LAYOUT);
    assert.equal(col.collided, false, `Samudra drive-in corridor blocked at z=${z}`);
  }
  assert.ok(maxSamudraBridgeY >= 5.5, `Expected Samudra overpass (${maxSamudraBridgeY}m) to clear coastal railway`);

  // Vehicles spawn in Underwater City and submarine steers smoothly inside -232m Aqua-Canal
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const canalSub = vehicles.find((v) => v.id === 'aqua_canal_sub');
  const domeCar = vehicles.find((v) => v.id === 'aqua_car_offroad');
  assert.ok(canalSub && domeCar);
  assert.ok(Math.abs(domeCar.y - UNDERWATER_CITY_BOUNDS.floorY) < 0.1);
  assert.ok(Math.abs(canalSub.y - UNDERWATER_CITY_BOUNDS.subCanalSpawnY) < 0.1);

  canalSub.occupant = 'player';
  const subInput = createEmptyDrivingInput();
  subInput.accelerate = true;
  const startSubX = canalSub.x;
  const startSubZ = canalSub.z;
  for (let i = 0; i < 45; i++) {
    stepPlayerVehiclePhysics(canalSub, subInput, 1 / 60, CITY_LAYOUT, undefined, i / 60);
  }
  assert.ok(
    Math.hypot(canalSub.x - startSubX, canalSub.z - startSubZ) > 0.8,
    'Submarine inside -232m Aqua-Canal should cruise forward unobstructed',
  );

  // Server transform validation accepts -232m without clamping
  const prev = {
    playerId: 'p_aqua_test',
    displayName: 'Diver Explorer',
    avatar: createDefaultCharacterCustomization(),
    position: { x: 42, y: 0.2, z: 150 },
    rotation: { yaw: 0 },
    movementState: 'driving' as const,
    vehicleKind: 'submarine' as const,
    currentBuilding: null,
    currentFloor: 1,
    currentActivity: 'Exploring',
    connectionStatus: 'online' as const,
    questionsCompleted: 0,
    pointsEarned: 0,
    updatedAt: Date.now(),
  };
  const aq = validatePlayerTransformUpdate(prev, { x: 55, y: -233.2, z: 137 }, 'submarine', null, 0.2, 'driving');
  assert.equal(aq.y, -233.2);
  assert.equal(aq.clamped, false);
});

test('Traditional Chinese Underground Village connects ALL 8 cities at -168m with zero surface overlaps and drivable carriages', async () => {
  const { isPointOnAnyRoadOrIntersection, resolveCircleAABBCollision } = await import('./worldData.ts');
  const { stepPlayerVehiclePhysics, createEmptyDrivingInput } = await import('./vehiclePhysics.ts');

  assert.equal(UNDERGROUND_CITY_PORTALS.length, 8);
  assert.equal(UNDERGROUND_OUTPOST_PLAZAS.length, 7);
  assert.equal(UNDERGROUND_INTERCITY_TUNNELS.length, 9);

  // 1. All 8 city surface pulley portals are unobstructed and detect both descend & ascend
  for (const pt of UNDERGROUND_CITY_PORTALS) {
    if (!pt.isSurfaceIsland) {
      assert.equal(
        isPointOnAnyRoadOrIntersection(pt.surfaceX, pt.surfaceZ, CITY_LAYOUT),
        false,
        `Surface portal ${pt.id} must not overlap road asphalt`,
      );
      const col = resolveCircleAABBCollision(pt.surfaceX, pt.surfaceZ, 3.8, pt.surfaceY, 2.0, CITY_LAYOUT);
      assert.equal(col.collided, false, `Surface portal ${pt.id} overlapped surface building/monument`);
    }
    const down = findNearestUndergroundPortal(pt.surfaceX, pt.surfaceY, pt.surfaceZ, 4.8);
    assert.equal(down?.mode, 'descend', `Missing descend portal at surface of ${pt.cityName}`);
    assert.equal(down?.cityId, pt.cityId);

    const up = findNearestUndergroundPortal(pt.ugX, pt.ugY, pt.ugZ, 4.8);
    assert.equal(up?.mode, 'ascend', `Missing ascend portal underground for ${pt.cityName}`);
    assert.equal(up?.cityId, pt.cityId);

    assert.equal(isInsideUndergroundCity(pt.ugX, pt.ugY, pt.ugZ), true);
    assert.equal(
      getGroundHeightAt(pt.ugX, pt.ugZ, CITY_LAYOUT, UNDERGROUND_CITY_BOUNDS.floorY),
      UNDERGROUND_CITY_BOUNDS.floorY,
    );
  }

  // 2. Continuous unobstructed subterranean traversal along every single tunnel connecting all 8 cities
  for (const t of UNDERGROUND_INTERCITY_TUNNELS) {
    for (let pos = t.start + 3; pos <= t.end - 3; pos += 6) {
      const tx = t.axis === 'x' ? pos : t.crossCenter;
      const tz = t.axis === 'x' ? t.crossCenter : pos;
      assert.equal(
        isInsideUndergroundCity(tx, UNDERGROUND_CITY_BOUNDS.floorY, tz),
        true,
        `Tunnel ${t.id} gap at (${tx}, ${tz})`,
      );
      const wallCol = resolveUndergroundCityCollision(tx, UNDERGROUND_CITY_BOUNDS.floorY, tz, 1.2);
      assert.equal(wallCol.collided, false, `Tunnel ${t.id} wall collision along centerline at (${tx}, ${tz})`);
      assert.equal(
        getGroundHeightAt(tx, tz, CITY_LAYOUT, UNDERGROUND_CITY_BOUNDS.floorY),
        UNDERGROUND_CITY_BOUNDS.floorY,
      );
    }
  }

  // 3. Traditional Chinese vehicles (carriage, rickshaw, oxcart) spawn at -168m and drive smoothly
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const carriage = vehicles.find((v) => v.kind === 'carriage' && v.id === 'geo_rover_1');
  const rickshaw = vehicles.find((v) => v.kind === 'rickshaw');
  const oxcart = vehicles.find((v) => v.kind === 'oxcart');
  assert.ok(carriage && rickshaw && oxcart, 'Expected carriage, rickshaw, and oxcart spawns');

  // Drive carriage down the West Intercity Tunnel (X=90 -> X=-23 at Z=-110) without snagging
  carriage.occupant = 'player';
  carriage.x = 110;
  carriage.z = -110;
  carriage.yaw = Math.PI * 0.5; // -X direction in engine yaw (+sin = -X? wait: yaw = PI*0.5 faces -X in this engine)
  const inp = createEmptyDrivingInput();
  inp.accelerate = true;
  for (let i = 0; i < 120; i++) {
    stepPlayerVehiclePhysics(carriage, inp, 1 / 60, CITY_LAYOUT, undefined, i / 60);
  }
  assert.ok(carriage.x < 95, `Expected carriage to travel smoothly West into tunnel, x=${carriage.x}`);
  assert.ok(Math.abs(carriage.z - -110) < 1.0);
});

test('Underground Village features zero lifts, 9 ancient interiors with Lost City diorama, sawah/perkebunan/pasar/caves, and tunnel settlements', async () => {
  const { createInteriorBlueprintForEntrance } = await import('./interiorData.ts');
  const { createInteriorDoorStates, resolveInteriorCollision } = await import('./interiorSystem.ts');
  const { PLAYER_HEIGHT, PLAYER_RADIUS } = await import('./playerPhysics.ts');

  assert.equal(UNDERGROUND_CITY_BUILDINGS.length, 9);
  assert.equal(UNDERGROUND_RICE_TERRACES.length, 4);
  assert.equal(UNDERGROUND_PLANTATIONS.length, 4);
  assert.equal(UNDERGROUND_MARKET_STALLS.length, 10);
  assert.equal(UNDERGROUND_OPEN_CAVE_DWELLINGS.length, 10);
  assert.ok(UNDERGROUND_ORNAMENT_MONUMENTS.length >= 9);

  const settlements = getTunnelSettlementPositions();
  assert.ok(settlements.length >= 20, `Expected >= 20 roadside tunnel settlements, got ${settlements.length}`);

  // Zero "lift" or "katrol" terminology anywhere in portal prompts
  for (const pt of UNDERGROUND_CITY_PORTALS) {
    const down = findNearestUndergroundPortal(pt.surfaceX, pt.surfaceY, pt.surfaceZ, 4.8);
    const up = findNearestUndergroundPortal(pt.ugX, pt.ugY, pt.ugZ, 4.8);
    assert.ok(down && !/lift|katrol/i.test(down.label), `Unexpected lift copy: ${down?.label}`);
    assert.ok(up && !/lift|katrol/i.test(up.label), `Unexpected lift copy: ${up?.label}`);
  }

  // Lost City tourist site zone label & zero road overlap
  const lc = UNDERGROUND_TOURIST_LOST_CITY_SITE;
  assert.ok(getUndergroundZoneLabelAt(lc.cx, lc.cz).includes('Kota Hilang Cina'));
  assert.ok(lc.cz - lc.depth * 0.5 > -10, 'Lost City courtyard must stay clear south of Z=-12 lane');

  // Every single underground building interior has ZERO elevators, ZERO parked cars, and clean spawn
  for (const b of UNDERGROUND_CITY_BUILDINGS) {
    const bp = createInteriorBlueprintForEntrance(b.entrance);
    const doors = createInteriorDoorStates(bp);
    assert.equal(bp.elevators.length, 0, `${b.spec.id} must have ZERO elevators`);
    assert.equal(
      bp.furniture.some((f) => f.kind === 'parked_car'),
      false,
      `${b.spec.id} must have ZERO modern parked cars`,
    );
    assert.ok(bp.staircases.length >= 1, `${b.spec.id} must have walkable wooden stairs`);

    const spawnCol = resolveInteriorCollision(
      bp.spawn.x,
      bp.spawn.z,
      PLAYER_RADIUS,
      bp.spawn.y,
      PLAYER_HEIGHT,
      bp,
      doors,
    );
    assert.equal(spawnCol.collided, false, `${b.spec.id} interior spawn collided`);
  }

  // Tourist museum includes miniature Lost City & Terracotta Warriors display_case dioramas
  const museumEnt = UNDERGROUND_CITY_BUILDINGS.find((b) => b.spec.id === 'geo_museum_kota_hilang')!.entrance;
  const museumBp = createInteriorBlueprintForEntrance(museumEnt);
  assert.ok(museumBp.furniture.filter((f) => f.kind === 'display_case').length >= 2);
});



