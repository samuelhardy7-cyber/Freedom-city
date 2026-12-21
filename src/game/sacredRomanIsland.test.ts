import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  findNearestHistoricalStation,
  getSacredRomanCoastRadiusAtAngle,
  getSacredRomanHeightAndZoneAt,
  getSacredRomanIslandColliders,
  HISTORICAL_STATIONS,
  isOnSacredRomanIsland,
  SACRED_ROMAN_ISLAND,
} from './sacredRomanIslands';
import { buildSacredRomanIslandRig } from './sacredRomanMesh';
import {
  ARCTIC_POLAR_ISLAND,
  SAHARA_DESERT_ISLAND,
} from './polarDesertIslands';
import {
  BALI_PARADISE_ISLAND,
  isPointOverExpandedDryLand,
  UNINHABITED_ISLANDS,
} from './islandExpansion';
import { CITY_LAYOUT, getDistrictAt, getGroundHeightAt, getWaterInfoAt, isOverDryLand } from './worldData';
import { RAIL_STATIONS } from './transitNetwork';
import { isOutdoorSpotClearForNpc } from './npcSystem';
import { createInitialVehicles } from './vehicleData';

test('Sacred Roman Island sits in clear northwest open ocean away from cities, airports, rail lines, and other islands', () => {
  const isl = SACRED_ROMAN_ISLAND;

  // Inside world bounds
  assert.ok(isl.cx - isl.radius > CITY_LAYOUT.bounds.minX);
  assert.ok(isl.cx + isl.radius < CITY_LAYOUT.bounds.maxX);
  assert.ok(isl.cz - isl.radius > CITY_LAYOUT.bounds.minZ);
  assert.ok(isl.cz + isl.radius < CITY_LAYOUT.bounds.maxZ);

  // Clear of every city land box
  for (const c of CITY_LAYOUT.cities) {
    const overlaps =
      isl.cx + isl.maxScanRadius > c.landMinX &&
      isl.cx - isl.maxScanRadius < c.landMaxX &&
      isl.cz + isl.maxScanRadius > c.landMinZ &&
      isl.cz - isl.maxScanRadius < c.landMaxZ;
    assert.equal(overlaps, false, `Must not overlap city ${c.id}`);
  }

  // Clear of every airport apron
  for (const ap of CITY_LAYOUT.airports) {
    const overlaps =
      isl.cx + isl.maxScanRadius > ap.apronMinX - 8 &&
      isl.cx - isl.maxScanRadius < ap.apronMaxX + 8 &&
      isl.cz + isl.maxScanRadius > ap.apronMinZ - 8 &&
      isl.cz - isl.maxScanRadius < ap.apronMaxZ + 8;
    assert.equal(overlaps, false, `Must not overlap airport ${ap.id}`);
  }

  // Clear of Bali, Sahara, Arctic, and uninhabited islands
  const otherIslands = [
    { name: 'Bali', cx: BALI_PARADISE_ISLAND.cx, cz: BALI_PARADISE_ISLAND.cz, r: BALI_PARADISE_ISLAND.radius },
    { name: 'Sahara', cx: SAHARA_DESERT_ISLAND.cx, cz: SAHARA_DESERT_ISLAND.cz, r: SAHARA_DESERT_ISLAND.radius },
    { name: 'Arctic', cx: ARCTIC_POLAR_ISLAND.cx, cz: ARCTIC_POLAR_ISLAND.cz, r: ARCTIC_POLAR_ISLAND.radius },
    ...UNINHABITED_ISLANDS.map((u) => ({ name: u.id, cx: u.cx, cz: u.cz, r: u.radius })),
  ];
  for (const other of otherIslands) {
    const dist = Math.hypot(isl.cx - other.cx, isl.cz - other.cz);
    assert.ok(
      dist > isl.maxScanRadius + other.r + 30,
      `Must maintain open-ocean clearance from ${other.name} (got ${dist.toFixed(1)}m)`,
    );
  }

  // Clear of surface rail stations
  for (const st of RAIL_STATIONS) {
    const dist = Math.hypot(isl.cx - st.entranceX, isl.cz - st.entranceZ);
    assert.ok(dist > isl.maxScanRadius + 20, `Must not overlap station ${st.name}`);
  }
});

test('Sacred Roman Island terrain, pier, Jordan pool, Golgotha ridge, and Tersorium pavilion return valid heights', () => {
  const isl = SACRED_ROMAN_ISLAND;

  // Coast radius varies organically
  const r0 = getSacredRomanCoastRadiusAtAngle(0);
  const rPi = getSacredRomanCoastRadiusAtAngle(Math.PI);
  assert.ok(r0 > 45 && r0 < 72);
  assert.ok(rPi > r0, 'West headland should extend further than east cove');

  // Pier is dry and walkable
  const pierMidX = (isl.pier.minX + isl.pier.maxX) * 0.5;
  const pierMidZ = (isl.pier.minZ + isl.pier.maxZ) * 0.5;
  assert.equal(isOnSacredRomanIsland(pierMidX, pierMidZ), true);
  assert.equal(isPointOverExpandedDryLand(pierMidX, pierMidZ), true);
  assert.equal(isOverDryLand(pierMidX, pierMidZ), true);
  const pierHit = getSacredRomanHeightAndZoneAt(pierMidX, pierMidZ);
  assert.equal(pierHit.onPier, true);
  assert.equal(pierHit.zone, 'pier');
  assert.ok(Math.abs(pierHit.y - isl.pier.y) < 0.05);

  // Jordan/Galilea pool contains swimmable water
  const poolHit = getSacredRomanHeightAndZoneAt(isl.jordanPoolPos.x, isl.jordanPoolPos.z);
  assert.equal(poolHit.inJordanWater, true);
  assert.equal(poolHit.zone, 'jordan_water');
  assert.ok(poolHit.y < isl.jordanPoolPos.waterY, 'Pool bed must sit below water surface');
  const poolWater = getWaterInfoAt(isl.jordanPoolPos.x, isl.jordanPoolPos.z, isl.jordanPoolPos.waterY);
  assert.equal(poolWater.inWater, true);

  // Golgotha ridge rises high above ocean
  const golgotaHit = getSacredRomanHeightAndZoneAt(isl.golgotaPos.x, isl.golgotaPos.z);
  assert.equal(golgotaHit.isDry, true);
  assert.ok(golgotaHit.y >= 7.5, `Golgotha crest should be elevated (got ${golgotaHit.y.toFixed(2)})`);

  // Roman Tersorium pavilion is dry and raised podium matches 3D travertine floor top (2.35m)
  const tersHit = getSacredRomanHeightAndZoneAt(isl.tersoriumPos.x, isl.tersoriumPos.z);
  assert.equal(tersHit.isDry, true);
  assert.ok(Math.abs(tersHit.y - 2.35) < 0.04, `Expected Tersorium floor top ~2.35m, got ${tersHit.y}`);
  assert.ok(
    Math.abs(getSacredRomanHeightAndZoneAt(isl.tersoriumPos.x, isl.tersoriumPos.z, undefined, false, false).y - 2.0) < 0.04,
    'Base terrain under Tersorium podium should be ~2.0m',
  );
  // Last Supper Cenacle podium matches 3D floor top (2.35m)
  const cenHit = getSacredRomanHeightAndZoneAt(isl.perjamuanPos.x, isl.perjamuanPos.z);
  assert.ok(Math.abs(cenHit.y - 2.35) < 0.04, `Expected Cenacle floor top ~2.35m, got ${cenHit.y}`);
  assert.ok(getGroundHeightAt(isl.tersoriumPos.x, isl.tersoriumPos.z) > 2.2);
  assert.match(getDistrictAt(isl.tersoriumPos.x, isl.tersoriumPos.z).name, /Tersorium|Romawi/i);
});

test('all 9 historical stations are well-structured, dry, free of colliders, and discoverable via proximity search', () => {
  assert.equal(HISTORICAL_STATIONS.length, 9);
  const orders = HISTORICAL_STATIONS.map((s) => s.order);
  assert.deepEqual(orders, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

  const ids = new Set(HISTORICAL_STATIONS.map((s) => s.id));
  assert.equal(ids.size, 9);
  assert.ok(ids.has('roman_tersorium'));
  assert.ok(ids.has('armor_of_god'));
  assert.ok(ids.has('roman_amphitheater'));

  const jesusStations = HISTORICAL_STATIONS.filter((s) => s.category === 'perjalanan_yesus');
  const romanStations = HISTORICAL_STATIONS.filter((s) => s.category === 'sejarah_romawi');
  assert.equal(jesusStations.length, 7);
  assert.equal(romanStations.length, 2);

  const colliders = getSacredRomanIslandColliders();
  assert.ok(colliders.length >= 6);

  for (const st of HISTORICAL_STATIONS) {
    assert.ok(st.summary.length > 60, `${st.id} should have substantive educational summary`);
    assert.ok(st.highlights.length >= 3, `${st.id} should include at least 3 historical highlights`);
    const hit = getSacredRomanHeightAndZoneAt(st.plaqueX, st.plaqueZ);
    assert.equal(hit.isDry, true, `Plaque ${st.id} must sit on dry ground`);
    assert.equal(hit.inJordanWater, false, `Plaque ${st.id} must not be submerged`);

    // Must not sit inside a solid collider
    for (const c of colliders) {
      const inside =
        st.plaqueX > c.minX &&
        st.plaqueX < c.maxX &&
        st.plaqueZ > c.minZ &&
        st.plaqueZ < c.maxZ;
      assert.equal(inside, false, `Plaque ${st.id} overlaps collider ${c.id}`);
    }

    // Proximity lookup returns this station
    const found = findNearestHistoricalStation(st.plaqueX + 1.0, hit.y, st.plaqueZ, 5.4);
    assert.ok(found && found.station.id === st.id, `Lookup near ${st.id} plaque should match`);
  }

  // Verify Roman Tersorium content specifically mentions key historical details
  const ters = HISTORICAL_STATIONS.find((s) => s.id === 'roman_tersorium')!;
  const combined = `${ters.title} ${ters.summary} ${ters.highlights.join(' ')} ${ters.reference}`;
  assert.match(combined, /xylospongium/i);
  assert.match(combined, /euripus/i);
  assert.match(combined, /acetum|cuka/i);
  assert.match(combined, /Seneca/i);
});

test('Sacred Roman Island 3D rig builds, updates, and disposes cleanly in headless Node', () => {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const rig = buildSacredRomanIslandRig(trackGeo, trackMat);

  assert.ok(rig.group.children.length > 10);
  assert.ok(geos.length > 15);
  assert.ok(mats.length > 10);

  // Run several update ticks without throwing
  rig.update(0.0, false);
  rig.update(1.5, true);
  rig.update(4.2, true);
  rig.dispose();
});

test('Sacred Roman Island NPC sidewalk loops stay dry and unobstructed', () => {
  const sacredLoops = CITY_LAYOUT.npcLoops.filter((l) => l.id.startsWith('loop_sacred_'));
  assert.equal(sacredLoops.length, 3);

  for (const loop of sacredLoops) {
    assert.ok(loop.points.length >= 4);
    for (const pt of loop.points) {
      assert.equal(isOnSacredRomanIsland(pt.x, pt.z), true, `${loop.id} point (${pt.x}, ${pt.z}) should be on island`);
      const water = getWaterInfoAt(pt.x, pt.z, 2.0);
      assert.equal(water.inWater, false, `${loop.id} point (${pt.x}, ${pt.z}) must not be in water`);
      const groundY = getGroundHeightAt(pt.x, pt.z);
      const clear = isOutdoorSpotClearForNpc(pt.x, pt.z, groundY, CITY_LAYOUT);
      assert.equal(clear, true, `${loop.id} point (${pt.x}, ${pt.z}) should be clear of colliders`);
    }
  }
});

test('Sacred Roman Island has zero modern cars or speedboats anywhere near the island', () => {
  const isl = SACRED_ROMAN_ISLAND;
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const nearby = vehicles.filter((v) => {
    const d = Math.hypot(v.x - isl.cx, v.z - isl.cz);
    return d <= isl.maxScanRadius + 20 && Math.abs(v.y) < 35;
  });
  assert.deepEqual(
    nearby.map((v) => `${v.id}:${v.kind}`),
    [],
    `Expected zero modern vehicles on Pulau Ziarah & Sejarah Romawi, found ${nearby.map((v) => v.id).join(', ')}`,
  );
});
