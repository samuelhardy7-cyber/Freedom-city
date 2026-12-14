import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITY_LAYOUT,
  getCityAt,
  getDistrictAt,
  getGroundHeightAt,
  getSingleBridgeHeight,
  raycastCameraCollision,
  resolveCircleAABBCollision,
} from './worldData';

test('spawn position is on clear ground with zero collider overlap', () => {
  const { spawn } = CITY_LAYOUT;
  const ground = getGroundHeightAt(spawn.x, spawn.z);
  assert.equal(ground, 0);

  const resolved = resolveCircleAABBCollision(spawn.x, spawn.z, 0.45, ground, 1.78);
  assert.equal(resolved.collided, false);
  assert.equal(resolved.x, spawn.x);
  assert.equal(resolved.z, spawn.z);
});

test('all 4 city districts and landmark pins are present and reachable', () => {
  assert.equal(getDistrictAt(-21, -21).id, 'downtown');
  assert.equal(getDistrictAt(-21, 21).id, 'residential');
  assert.equal(getDistrictAt(63, -63).id, 'industrial');
  assert.equal(getDistrictAt(63, 21).id, 'coastal');
  assert.equal(getDistrictAt(0, 0).id, 'avenue');
  assert.ok(CITY_LAYOUT.landmarks.length >= 5);
});

test('sidewalk, sandy beach, and coastal pier ground heights resolve properly', () => {
  assert.equal(getGroundHeightAt(0, 0), 0); // road
  assert.equal(getGroundHeightAt(-21, 21), CITY_LAYOUT.sidewalkHeight); // sidewalk/park
  assert.ok(getGroundHeightAt(100, 42) > 0); // elevated wooden tourist pier
  assert.ok(getGroundHeightAt(103, 20) < 0.06); // sloping sandy beach
});

test('circle-AABB collision pushes player out of buildings and parked vehicles', () => {
  const freedomTower = CITY_LAYOUT.buildings.find((b) => b.id === 'freedom_tower');
  assert.ok(freedomTower);

  const res = resolveCircleAABBCollision(freedomTower.x, freedomTower.z, 0.42, 0.14, 1.78);
  assert.equal(res.collided, true);

  const parkedCar = CITY_LAYOUT.parkedVehicles[0];
  assert.ok(parkedCar);
  const carRes = resolveCircleAABBCollision(parkedCar.x, parkedCar.z, 0.42, 0.14, 1.78);
  assert.equal(carRes.collided, true);
});

test('camera anti-occlusion raycast pulls camera in front of intervening building', () => {
  const freedomTower = CITY_LAYOUT.buildings.find((b) => b.id === 'freedom_tower');
  assert.ok(freedomTower);

  const ox = freedomTower.x + freedomTower.width * 0.5 + 1.5;
  const oy = 1.6;
  const oz = freedomTower.z;
  const tx = freedomTower.x;
  const ty = 2.8;
  const tz = freedomTower.z;

  const hit = raycastCameraCollision(ox, oy, oz, tx, ty, tz, CITY_LAYOUT.colliders);
  assert.equal(hit.clipped, true);
  assert.ok(hit.x >= freedomTower.x + freedomTower.width * 0.5, 'camera must stay outside building');
});

test('connected open-world includes 8 cities, 8 international airports, and drivable suspension bridges', () => {
  assert.deepEqual(
    CITY_LAYOUT.cities.map((c) => c.id),
    [
      'liberty_metro',
      'emerald_bay',
      'aero_highland',
      'golden_horizon',
      'jayakarta',
      'mataram_heritage',
      'dewata_bali',
      'minang_raya',
    ],
  );
  assert.deepEqual(
    CITY_LAYOUT.airports.map((a) => a.code),
    ['LBY', 'EMB', 'HLD', 'GZH', 'JKT', 'MTR', 'DWT', 'MNG'],
  );
  assert.equal(CITY_LAYOUT.bridges.length, 17);

  assert.equal(getCityAt(0, 0).id, 'liberty_metro');
  assert.equal(getCityAt(300, 0).id, 'emerald_bay');
  assert.equal(getCityAt(0, -280).id, 'aero_highland');
  assert.equal(getCityAt(0, 280).id, 'golden_horizon');
  assert.equal(getCityAt(-305, 0).id, 'jayakarta');
  assert.equal(getCityAt(305, -283).id, 'mataram_heritage');
  assert.equal(getCityAt(305, 283).id, 'dewata_bali');
  assert.equal(getCityAt(0, 544).id, 'minang_raya');
  assert.equal(getDistrictAt(-63, 283).id, 'suncrest_bay');
  assert.equal(getDistrictAt(-305, -21).id, 'jayakarta_nusantara');
  assert.equal(getDistrictAt(305, -283).id, 'mataram_heritage');
  assert.equal(getDistrictAt(305, 283).id, 'dewata_bali');
  assert.equal(getDistrictAt(-21, 543).id, 'minang_raya');
  assert.equal(getDistrictAt(-346, 205).id, 'new_island_military');
  assert.equal(getDistrictAt(-308, 175).id, 'new_island_campus');

  const eastBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_east_harbor');
  const northBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_north_skyway');
  const southBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_south_sunset');
  const westBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_west_nusantara');
  const southMinangBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_south_minang');
  const cendekiaBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_jayakarta_cendekia');
  const jayakartaZooBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_jayakarta_zoo');
  const goldenZooEwBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_golden_zoo_ew');
  const goldenZooNsBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_golden_zoo_ns');
  const geoPortalBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_liberty_geoportal');
  const spaceportBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_minang_spaceport');
  assert.ok(
    eastBridge &&
      northBridge &&
      southBridge &&
      westBridge &&
      southMinangBridge &&
      cendekiaBridge &&
      geoPortalBridge &&
      spaceportBridge &&
      jayakartaZooBridge &&
      goldenZooEwBridge &&
      goldenZooNsBridge,
  );

  // Bridge deck rises smoothly from y=0 to deckHeight at mid-span and returns cleanly to y=0
  assert.equal(getSingleBridgeHeight(eastBridge.start, eastBridge), 0);
  assert.equal(
    getSingleBridgeHeight((eastBridge.start + eastBridge.end) * 0.5, eastBridge),
    eastBridge.deckHeight,
  );
  assert.ok(Math.abs(getGroundHeightAt(165, 0) - eastBridge.deckHeight) < 1e-6);
  assert.ok(Math.abs(getGroundHeightAt(0, -155) - northBridge.deckHeight) < 1e-6);
  assert.ok(Math.abs(getGroundHeightAt(0, 155) - southBridge.deckHeight) < 1e-6);
  assert.ok(Math.abs(getGroundHeightAt(-165, 0) - westBridge.deckHeight) < 1e-6);
  assert.ok(Math.abs(getGroundHeightAt(0, 414) - southMinangBridge.deckHeight) < 1e-6);
  assert.ok(Math.abs(getGroundHeightAt(-326, 114.5) - cendekiaBridge.deckHeight) < 1e-6);
  assert.ok(getGroundHeightAt(-326, 98.0) >= 6.3, 'Jembatan Cendekia must clear KA_EW railway cleanly');
  assert.ok(getGroundHeightAt(-242, 98.0) >= 6.3, 'Jembatan Jayakarta-Zoo must clear KA_EW railway cleanly');
  assert.ok(getGroundHeightAt(-98, 220) >= 5.1, 'Jembatan Golden-Zoo EW must clear KA_NS railway cleanly');
  assert.ok(Math.abs(getGroundHeightAt(-135, 196) - goldenZooNsBridge.deckHeight) < 1e-6);

  // Verify driving/walking corridor across every bridge is clear of colliders
  for (const br of CITY_LAYOUT.bridges) {
    for (let pos = br.start + 1; pos <= br.end - 1; pos += 6) {
      const bx = br.axis === 'x' ? pos : br.crossCenter;
      const bz = br.axis === 'x' ? br.crossCenter : pos;
      const gy = getGroundHeightAt(bx, bz);
      const col = resolveCircleAABBCollision(bx, bz, 1.0, gy, 1.78);
      assert.equal(col.collided, false, `Bridge ${br.id} roadway at (${bx}, ${bz}) must be clear`);
    }
  }

  // Verify GZH airport west connector roadway (x=-114..-84, z=262) is clear of colliders
  for (let x = -114; x <= -84; x += 6) {
    const gy = getGroundHeightAt(x, 262);
    const col = resolveCircleAABBCollision(x, 262, 1.0, gy, 1.78);
    assert.equal(col.collided, false, `GZH airport roadway at x=${x}, z=262 must be clear`);
  }
});

test('every city has a Nusantara cultural monument and clear outdoor NPC patrol waypoints', () => {
  assert.equal(CITY_LAYOUT.monuments.length, 8);
  for (const city of CITY_LAYOUT.cities) {
    const mon = CITY_LAYOUT.monuments.find((m) => m.cityId === city.id);
    assert.ok(mon, `City ${city.id} must have a Nusantara monument`);
  }

  // Verify NPC patrol loops exist across all 8 cities and waypoints do not spawn inside colliders
  assert.ok(CITY_LAYOUT.npcLoops.length >= 16);
  for (const loop of CITY_LAYOUT.npcLoops) {
    for (const wp of loop.points) {
      const gy = getGroundHeightAt(wp.x, wp.z);
      const col = resolveCircleAABBCollision(wp.x, wp.z, 0.32, gy, 1.78);
      assert.equal(col.collided, false, `NPC waypoint in ${loop.id} at (${wp.x}, ${wp.z}) must be clear`);
    }
  }
});

test('multi-story towers span all 8 cities and parked vehicles include bus, offroad, classic, and sports', () => {
  const parkedKinds = new Set(CITY_LAYOUT.parkedVehicles.map((v) => v.kind));
  for (const expectedKind of ['sedan', 'suv', 'truck', 'sports', 'classic', 'offroad', 'bus'] as const) {
    assert.ok(parkedKinds.has(expectedKind), `Expected parked showcase vehicle kind "${expectedKind}"`);
  }

  for (const tallTowerId of [
    'freedom_tower',
    'c1_liberty_grand_hotel',
    'c2_emerald_tower',
    'c3_aero_observatory',
    'c4_golden_spire',
    'c5_menara_garuda',
    'c6_menara_mataram',
    'c7_sanur_tower',
    'c8_menara_bundo',
  ]) {
    const bld = CITY_LAYOUT.buildings.find((b) => b.id === tallTowerId);
    assert.ok(bld, `Expected multi-story tower "${tallTowerId}" in CITY_LAYOUT.buildings`);
    assert.ok(bld.height >= 28, `Tower "${tallTowerId}" should have height >= 28m, got ${bld.height}`);
  }
});

test('Menara Burj Nusantara is the tallest megatall tower and Pulau Landmark Nusantara hosts Taipei 101, Petronas & Borobudur', () => {
  const burj = CITY_LAYOUT.buildings.find((b) => b.id === 'burj_nusantara');
  assert.ok(burj, 'Expected burj_nusantara in CITY_LAYOUT.buildings');
  assert.equal(burj.style, 'megatall_burj');
  assert.equal(burj.height, 152);
  for (const b of CITY_LAYOUT.buildings) {
    assert.ok(burj.height >= b.height, `burj_nusantara (${burj.height}m) must be >= ${b.id} (${b.height}m)`);
  }

  const roof = CITY_LAYOUT.rooftops.find((r) => r.buildingId === 'burj_nusantara');
  assert.ok(roof, 'Expected roof_burj_nusantara');
  assert.equal(roof.hasHelipad, true);
  assert.equal(roof.interiorAccessDoor?.targetFloor, 38);
  assert.equal(roof.y, CITY_LAYOUT.sidewalkHeight + 152);

  const ent = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'burj_nusantara');
  assert.ok(ent, 'Expected ent_burj_nusantara');
  const outsideSpot = resolveCircleAABBCollision(ent.doorX, ent.doorZ + 2.2, 0.42, CITY_LAYOUT.sidewalkHeight, 1.78);
  assert.equal(outsideSpot.collided, false, 'South plaza outside Burj Nusantara entrance must be unobstructed');

  // Island Bridge + Taipei 101, Menara Petronas, and Candi Borobudur on Pulau Landmark Nusantara
  const islandBridge = CITY_LAYOUT.bridges.find((b) => b.id === 'bridge_island_landmarks');
  assert.ok(islandBridge, 'Expected bridge_island_landmarks');

  for (const islandBid of [
    { id: 'taipei_101', style: 'megatall_taipei101', height: 136, floor: 34 },
    { id: 'petronas_twin_towers', style: 'megatall_petronas', height: 128, floor: 32 },
    { id: 'candi_borobudur', style: 'temple_borobudur', height: 14, floor: 5 },
  ] as const) {
    const bld = CITY_LAYOUT.buildings.find((b) => b.id === islandBid.id);
    assert.ok(bld, `Expected ${islandBid.id}`);
    assert.equal(bld.style, islandBid.style);
    assert.equal(bld.height, islandBid.height);

    const bRoof = CITY_LAYOUT.rooftops.find((r) => r.buildingId === islandBid.id);
    assert.ok(bRoof, `Expected rooftop for ${islandBid.id}`);
    assert.equal(bRoof.interiorAccessDoor?.targetFloor, islandBid.floor);
    assert.ok(Math.abs(bRoof.y - (0.28 + islandBid.height)) < 1e-4);

    const bEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === islandBid.id);
    assert.ok(bEnt, `Expected entrance for ${islandBid.id}`);
  }
});

