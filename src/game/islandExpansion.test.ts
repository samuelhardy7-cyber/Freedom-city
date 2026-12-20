import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  AUTO_EXPANSION_TERRACES,
  BALI_PARADISE_ISLAND,
  getBaliIslandColliders,
  getBaliIslandHeightAndZoneAt,
  getEmptyIslandElevationAt,
  getExpandedLandGroundHeight,
  getZooOverpassHeightAt,
  isOnBaliIsland,
  isPointOverExpandedDryLand,
  UNINHABITED_ISLANDS,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion';
import {
  buildBaliParadiseIslandRig,
  buildEmptyIslandTerrainMesh,
} from './baliIslandMesh';
import { CITY_CONSTRUCTION_SITES, stepCityConstruction, createInitialCityConstructionState } from './cityConstructionSystem';
import { CITY_LAYOUT, getCityAt, getDistrictAt, getGroundHeightAt, getWaterInfoAt, isOverDryLand } from './worldData';
import { RAIL_LINES } from './transitNetwork';
import { KOSMODROM_PAD_BOUNDS } from './spaceCity';
import { MARINE_HABITAT_ZONES } from './marineLifeSystem';
import { createInitialVehicles } from './vehicleData';
import {
  ARCTIC_POLAR_ISLAND,
  getArcticIslandHeightAndZoneAt,
  getSaharaIslandHeightAndZoneAt,
  isOnArcticIsland,
  isOnSaharaIsland,
  SAHARA_DESERT_ISLAND,
} from './polarDesertIslands';
import {
  buildArcticPolarIslandRig,
  buildSaharaDesertIslandRig,
} from './polarDesertMesh';
import { createInitialNpcs, isOutdoorSpotClearForNpc, stepNpcs } from './npcSystem';
import { NPC_VARIANT_COUNT } from './npcMind';

test('uninhabited islands provide dry walkable plateaus, piers, and do not overlap cities/bridges/airports', () => {
  assert.equal(UNINHABITED_ISLANDS.length, 4);
  for (const isl of UNINHABITED_ISLANDS) {
    assert.equal(isPointOverExpandedDryLand(isl.cx, isl.cz), true);
    assert.equal(isOverDryLand(isl.cx, isl.cz), true);
    const water = getWaterInfoAt(isl.cx, isl.cz, isl.plateauY);
    assert.equal(water.inWater, false);
    const groundY = getGroundHeightAt(isl.cx, isl.cz);
    assert.ok(groundY > 0.2, `Island ${isl.id} center must be above water`);

    // Pier check
    const pierX = (isl.pier.minX + isl.pier.maxX) * 0.5;
    const pierZ = (isl.pier.minZ + isl.pier.maxZ) * 0.5;
    assert.equal(isOverDryLand(pierX, pierZ), true);

    // Clear of all cities and airports
    for (const c of CITY_LAYOUT.cities) {
      const overlapsCity =
        isl.cx + isl.radius > c.landMinX &&
        isl.cx - isl.radius < c.landMaxX &&
        isl.cz + isl.radius > c.landMinZ &&
        isl.cz - isl.radius < c.landMaxZ;
      assert.equal(overlapsCity, false, `Island ${isl.id} should not overlap city ${c.id}`);
    }
    for (const ap of CITY_LAYOUT.airports) {
      const overlapsAp =
        isl.cx + isl.radius > ap.apronMinX - 4 &&
        isl.cx - isl.radius < ap.apronMaxX + 4 &&
        isl.cz + isl.radius > ap.apronMinZ - 4 &&
        isl.cz - isl.radius < ap.apronMaxZ + 4;
      assert.equal(overlapsAp, false, `Island ${isl.id} should not overlap airport ${ap.id}`);
    }

    // Has an autonomous NPC construction site
    const site = CITY_CONSTRUCTION_SITES.find(
      (s) => s.isIslandSite && Math.hypot(s.x - isl.cx, s.z - isl.cz) < 1,
    );
    assert.ok(site, `Expected an autonomous NPC construction site on ${isl.id}`);
  }
});

test('city construction auto-expands uninhabited islands and coastal expansion annexes', () => {
  const s0 = createInitialCityConstructionState(1_000_000);
  const stepped = stepCityConstruction(s0, 120, 1_120_000);
  const islandSite = stepped.state.sites.site_island_karang;
  assert.ok(islandSite);
  assert.ok(islandSite.tier >= 2 || islandSite.progressPct > s0.sites.site_island_karang.progressPct);

  for (const ter of AUTO_EXPANSION_TERRACES) {
    const cx = (ter.minX + ter.maxX) * 0.5;
    const cz = (ter.minZ + ter.maxZ) * 0.5;
    assert.equal(isOverDryLand(cx, cz), true);
    assert.equal(getExpandedLandGroundHeight(cx, cz).y, ter.surfaceY);
  }
});

test('City Zoo reserve and overpass bridge clear Kereta Api rail tracks safely', () => {
  const zb = ZOO_RESERVE_BOUNDS;
  assert.equal(isOverDryLand(zb.cx, zb.cz), true);
  assert.equal(getWaterInfoAt(zb.cx, zb.cz, zb.groundY).inWater, false);

  // Overpass rises above KA_NS (x = -98) and KA_EW (z = 98) at y = 4.95m
  const crossNs = getZooOverpassHeightAt(-98, 82, 3.0);
  assert.equal(crossNs.onOverpass, true);
  assert.ok(crossNs.y >= 4.8, 'Zoo overpass must clear KA_NS train roof');

  const crossEw = getZooOverpassHeightAt(-111, 98, 3.0);
  assert.equal(crossEw.onOverpass, true);
  assert.ok(crossEw.y >= 4.8, 'Zoo overpass must clear KA_EW train roof');

  // Verify Zoo reserve bounds do not collide with any Kereta Api surface track coordinates
  for (const line of RAIL_LINES.filter((l) => l.mode === 'train')) {
    for (let i = 0; i < line.waypoints.length - 1; i++) {
      const a = line.waypoints[i];
      const b = line.waypoints[i + 1];
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const minZ = Math.min(a.z, b.z);
      const maxZ = Math.max(a.z, b.z);
      const overlapsTrack =
        maxX >= zb.minX && minX <= zb.maxX && maxZ >= zb.minZ && minZ <= zb.maxZ;
      assert.equal(overlapsTrack, false, `Zoo reserve must not overlap train line ${line.id}`);
    }
  }
});

test('empty uninhabited islands feature coastal beaches, rolling hills, and mountain peaks while preserving flat center pads', () => {
  const smallIslands = UNINHABITED_ISLANDS.filter((i) => i.id !== 'island_karang_timur');
  assert.equal(smallIslands.length, 3);

  for (const isl of smallIslands) {
    const pierSign = (isl.pier.minX + isl.pier.maxX) * 0.5 < isl.cx ? -1 : 1;

    // Central construction pad stays completely flat at plateauY
    const center = getEmptyIslandElevationAt(isl.cx, isl.cz, isl);
    assert.equal(center.height, isl.plateauY);
    assert.equal(center.zone, 'pad');

    // Far-side mountain peak rises prominently above plateauY
    const peakX = isl.cx - 12.6 * pierSign;
    const peakZ = isl.cz - 2.8;
    const peak = getEmptyIslandElevationAt(peakX, peakZ, isl);
    assert.ok(peak.height >= 5.5, `${isl.id} mountain peak expected >= 5.5m, got ${peak.height}`);
    assert.equal(peak.zone, 'mountain');
    assert.ok(Math.abs(getGroundHeightAt(peakX, peakZ) - peak.height) < 1e-4);

    // Flanking hill rises gently
    const hill = getEmptyIslandElevationAt(isl.cx - 4.2 * pierSign, isl.cz + 11.4, isl);
    assert.ok(hill.height >= 2.0, `${isl.id} hill expected >= 2.0m, got ${hill.height}`);

    // Outer beach perimeter slopes gently into shallow surf
    const shoreY = getGroundHeightAt(isl.cx, isl.cz + isl.radius - 0.5);
    assert.ok(shoreY < -0.45, `${isl.id} outer beach expected below water surface, got ${shoreY}`);
    const shoreWater = getWaterInfoAt(isl.cx, isl.cz + isl.radius - 0.5, shoreY);
    assert.equal(shoreWater.inWater, true);

    // Terrain rig builds cleanly without NaN vertices
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const meshGroup = buildEmptyIslandTerrainMesh(
      isl,
      (g) => { geos.push(g); return g; },
      (m) => { mats.push(m); return m; },
    );
    assert.ok(meshGroup.children.length >= 4);
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }
});

test('Pulau Bali Baru has clear open-ocean bounds, expanded Balinese zones, walkable landmarks, and sculpted non-boxy 3D mesh', () => {
  const bali = BALI_PARADISE_ISLAND;
  const rMargin = bali.maxScanRadius + 4;

  // 1. Spatial clearance from all cities, airports, kosmodrom, marine reefs, and other islands
  for (const c of CITY_LAYOUT.cities) {
    const overlaps =
      bali.cx + rMargin > c.landMinX &&
      bali.cx - rMargin < c.landMaxX &&
      bali.cz + rMargin > c.landMinZ &&
      bali.cz - rMargin < c.landMaxZ;
    assert.equal(overlaps, false, `Bali island must not overlap city ${c.id}`);
  }
  for (const ap of CITY_LAYOUT.airports) {
    const overlaps =
      bali.cx + rMargin > ap.apronMinX - 4 &&
      bali.cx - rMargin < ap.apronMaxX + 4 &&
      bali.cz + rMargin > ap.apronMinZ - 4 &&
      bali.cz - rMargin < ap.apronMaxZ + 4;
    assert.equal(overlaps, false, `Bali island must not overlap airport ${ap.id}`);
  }
  const overlapsKosmodrom =
    bali.cx + rMargin > KOSMODROM_PAD_BOUNDS.minX &&
    bali.cx - rMargin < KOSMODROM_PAD_BOUNDS.maxX &&
    bali.cz + rMargin > KOSMODROM_PAD_BOUNDS.minZ &&
    bali.cz - rMargin < KOSMODROM_PAD_BOUNDS.maxZ;
  assert.equal(overlapsKosmodrom, false, 'Bali island must not overlap Kosmodrom pad');

  for (const isl of UNINHABITED_ISLANDS) {
    assert.ok(
      Math.hypot(bali.cx - isl.cx, bali.cz - isl.cz) > rMargin + isl.radius + 10,
      `Bali island must clear ${isl.id}`,
    );
  }
  for (const mh of MARINE_HABITAT_ZONES) {
    assert.ok(
      Math.hypot(bali.cx - mh.cx, bali.cz - mh.cz) > rMargin + mh.radius,
      `Bali island must clear marine habitat ${mh.id}`,
    );
  }

  // 2. Pier, Pantai Pasir Putih, Terasering, Pura Agung, Tanah Lot, Gunung Agung & Expanded Districts
  assert.equal(isOnBaliIsland(bali.cx, bali.cz), true);
  assert.equal(isOverDryLand(274, 495), true); // pier
  assert.equal(getCityAt(bali.cx, bali.cz).id, 'dewata_bali');
  assert.equal(getCityAt(274, 495).id, 'dewata_bali');
  assert.equal(getDistrictAt(274, 495).name.includes('Dermaga Senja'), true);
  const underPierTerrain = getBaliIslandHeightAndZoneAt(278.5, 495, undefined, false);
  assert.notEqual(underPierTerrain.zone, 'pier');
  assert.ok(underPierTerrain.y < 0.2, `Terrain beneath pier should remain below deck (got ${underPierTerrain.y})`);

  const beachHit = getBaliIslandHeightAndZoneAt(290, 495);
  assert.equal(beachHit.isDry, true);
  assert.equal(beachHit.zone, 'beach');
  assert.ok(beachHit.y > 0.2 && beachHit.y < 2.2);

  const puraHit = getBaliIslandHeightAndZoneAt(bali.puraAgungPos.x, bali.puraAgungPos.z);
  assert.equal(puraHit.zone, 'village_plaza');
  assert.ok(Math.abs(puraHit.y - 4.55) < 0.25);

  const lotHit = getBaliIslandHeightAndZoneAt(bali.tanahLotPos.x, bali.tanahLotPos.z);
  assert.equal(lotHit.zone, 'sea_temple');
  assert.ok(lotHit.y > 3.0);

  // Expanded landmarks: Tirta Gangga, Puri Ubud, Panggung Kecak, Pura Uluwatu
  const tirtaHit = getBaliIslandHeightAndZoneAt(bali.tirtaGanggaPos.x, bali.tirtaGanggaPos.z);
  assert.equal(tirtaHit.isDry, true);
  assert.equal(tirtaHit.zone, 'water_palace');
  assert.ok(Math.abs(tirtaHit.y - 3.25) < 0.15);
  assert.equal(getDistrictAt(bali.tirtaGanggaPos.x, bali.tirtaGanggaPos.z).name.includes('Tirta Gangga'), true);

  const ubudHit = getBaliIslandHeightAndZoneAt(bali.puriUbudPos.x, bali.puriUbudPos.z);
  assert.equal(ubudHit.isDry, true);
  assert.equal(ubudHit.zone, 'royal_palace');
  assert.ok(Math.abs(ubudHit.y - 3.6) < 0.15);
  assert.equal(getDistrictAt(bali.puriUbudPos.x, bali.puriUbudPos.z).name.includes('Puri Ubud'), true);

  const kecakHit = getBaliIslandHeightAndZoneAt(bali.kecakStagePos.x, bali.kecakStagePos.z);
  assert.equal(kecakHit.isDry, true);
  assert.equal(kecakHit.zone, 'kecak_stage');
  assert.ok(Math.abs(kecakHit.y - 4.2) < 0.15);
  assert.equal(getDistrictAt(bali.kecakStagePos.x, bali.kecakStagePos.z).name.includes('Tari Kecak'), true);

  const uluHit = getBaliIslandHeightAndZoneAt(bali.uluwatuPos.x, bali.uluwatuPos.z);
  assert.equal(uluHit.isDry, true);
  assert.equal(uluHit.zone, 'sea_temple');
  assert.ok(Math.abs(uluHit.y - 4.8) < 0.15);

  // Colliders cover major sculpted buildings while leaving open courtyard walkways
  const baliColliders = getBaliIslandColliders();
  assert.ok(baliColliders.some((c) => c.id === 'bali_tirta_gangga_fountain'));
  assert.ok(baliColliders.some((c) => c.id === 'bali_puri_ubud_wantilan'));
  assert.ok(baliColliders.some((c) => c.id === 'bali_pura_uluwatu_shrine'));
  // Central Candi Bentar gateway path (312, 495) stays completely open
  const candiMidBlocked = baliColliders.some(
    (c) => 312 >= c.minX && 312 <= c.maxX && 495 >= c.minZ && 495 <= c.maxZ,
  );
  assert.equal(candiMidBlocked, false, 'Central Candi Bentar walkway must remain unobstructed');

  const peakHit = getBaliIslandHeightAndZoneAt(bali.gunungAgungPeak.x, bali.gunungAgungPeak.z);
  const rimHit = getBaliIslandHeightAndZoneAt(bali.gunungAgungPeak.x + 5.5, bali.gunungAgungPeak.z);
  assert.equal(peakHit.zone, 'mountain');
  assert.ok(rimHit.y >= 18.0, `Gunung Agung caldera rim expected >= 18m, got ${rimHit.y}`);
  assert.ok(rimHit.y > peakHit.y, 'Gunung Agung caldera crater center should dip below rim');
  assert.equal(getDistrictAt(bali.gunungAgungPeak.x, bali.gunungAgungPeak.z).name, 'Gunung Agung · Pulau Bali Baru');

  // Shallow beach surf water transitions smoothly around West shoreline
  const shallowSurf = getWaterInfoAt(272.5, 480, 0);
  assert.equal(shallowSurf.inWater, true);

  // 3. Moored speedboat at Pulau Bali Baru pier
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const baliBoat = vehicles.find((v) => v.id === 'veh_bali_speedboat');
  assert.ok(baliBoat, 'Expected moored speedboat at Pulau Bali Baru pier');
  assert.equal(baliBoat.kind, 'speedboat');

  // 4. Sculpted 3D Mesh rig builds without NaN coordinates, uses Extrude/Lathe/Tube architecture, and animates cleanly
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const rig = buildBaliParadiseIslandRig(
    (g) => { geos.push(g); return g; },
    (m) => { mats.push(m); return m; },
  );
  rig.update(1.75);
  let extrudeCount = 0;
  let latheCount = 0;
  let tubeCount = 0;
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry instanceof THREE.ExtrudeGeometry) extrudeCount++;
      if (obj.geometry instanceof THREE.LatheGeometry) latheCount++;
      if (obj.geometry instanceof THREE.TubeGeometry) tubeCount++;
      const pos = obj.geometry.getAttribute('position');
      if (pos) {
        for (let i = 0; i < Math.min(pos.count, 50); i++) {
          assert.equal(Number.isFinite(pos.getY(i)), true, 'Vertex Y must be finite');
        }
      }
    }
  });
  assert.ok(extrudeCount >= 8, `Expected >= 8 ExtrudeGeometry Balinese architectural parts, got ${extrudeCount}`);
  assert.ok(latheCount >= 8, `Expected >= 8 LatheGeometry turned Balinese structures/vessels, got ${latheCount}`);
  assert.ok(tubeCount >= 4, `Expected >= 4 TubeGeometry Naga spouts/arches, got ${tubeCount}`);
  rig.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
});

test('Pulau Gurun Sahara & Oasis has open-ocean bounds, golden dunes, sunken turquoise oasis lagoon, and sculpted 3D mesh', () => {
  const s = SAHARA_DESERT_ISLAND;
  const rMargin = s.maxScanRadius + 6;

  for (const c of CITY_LAYOUT.cities) {
    const overlaps =
      s.cx + rMargin > c.landMinX &&
      s.cx - rMargin < c.landMaxX &&
      s.cz + rMargin > c.landMinZ &&
      s.cz - rMargin < c.landMaxZ;
    assert.equal(overlaps, false, `Sahara island must not overlap city ${c.id}`);
  }
  for (const ap of CITY_LAYOUT.airports) {
    const overlaps =
      s.cx + rMargin > ap.apronMinX - 4 &&
      s.cx - rMargin < ap.apronMaxX + 4 &&
      s.cz + rMargin > ap.apronMinZ - 4 &&
      s.cz - rMargin < ap.apronMaxZ + 4;
    assert.equal(overlaps, false, `Sahara island must not overlap airport ${ap.id}`);
  }
  for (const mh of MARINE_HABITAT_ZONES) {
    assert.ok(
      Math.hypot(s.cx - mh.cx, s.cz - mh.cz) > rMargin + mh.radius,
      `Sahara island must clear marine habitat ${mh.id}`,
    );
  }

  // East pier & dry sand beaches
  assert.equal(isOverDryLand(-310, 410), true);
  assert.equal(getDistrictAt(-310, 410).name.includes('Sahara'), true);
  assert.equal(isOnSaharaIsland(s.campPos.x, s.campPos.z), true);

  // Sunken Oasis Lagoon water above ocean level (waterY = 1.55m)
  const oasisCenter = getSaharaIslandHeightAndZoneAt(s.oasisPos.x, s.oasisPos.z);
  assert.equal(oasisCenter.onIsland, true);
  assert.equal(oasisCenter.inOasisWater, true);
  assert.equal(oasisCenter.zone, 'oasis_water');
  const oasisWater = getWaterInfoAt(s.oasisPos.x, s.oasisPos.z, 1.4);
  assert.equal(oasisWater.inWater, true);
  assert.equal(oasisWater.waterSurfaceY, s.oasisPos.waterY);

  // Sculpted Barchan Sand Dune Peak
  const duneHit = getSaharaIslandHeightAndZoneAt(s.northDunePeak.x, s.northDunePeak.z);
  assert.equal(duneHit.isDry, true);
  assert.ok(duneHit.y >= 10.0, `Sahara dune peak expected >= 10m, got ${duneHit.y}`);

  // Vehicles at Sahara pier and desert camp
  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const saharaBoat = vehicles.find((v) => v.id === 'veh_sahara_speedboat');
  const saharaCar = vehicles.find((v) => v.id === 'veh_sahara_offroad');
  assert.ok(saharaBoat && saharaBoat.kind === 'speedboat');
  assert.ok(saharaCar && saharaCar.kind === 'offroad');
  assert.equal(getWaterInfoAt(saharaCar.x, saharaCar.z, 2.0).inWater, false);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const rig = buildSaharaDesertIslandRig(
    (g) => { geos.push(g); return g; },
    (m) => { mats.push(m); return m; },
  );
  rig.update(2.4, true);
  let latheOrExtrudeOrTube = 0;
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (
        obj.geometry instanceof THREE.LatheGeometry ||
        obj.geometry instanceof THREE.ExtrudeGeometry ||
        obj.geometry instanceof THREE.TubeGeometry
      ) {
        latheOrExtrudeOrTube++;
      }
      const pos = obj.geometry.getAttribute('position');
      if (pos) {
        for (let i = 0; i < Math.min(pos.count, 40); i++) {
          assert.equal(Number.isFinite(pos.getY(i)), true);
        }
      }
    }
  });
  assert.ok(latheOrExtrudeOrTube >= 16, `Expected >= 16 sculpted geometries on Sahara rig, got ${latheOrExtrudeOrTube}`);
  rig.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
});

test('Pulau Kutub Utara (Salju & Aurora) has open-ocean bounds, igloos, frozen pond, glacial peak, aurora rig, and vehicles', () => {
  const a = ARCTIC_POLAR_ISLAND;
  const rMargin = a.maxScanRadius + 6;

  for (const c of CITY_LAYOUT.cities) {
    const overlaps =
      a.cx + rMargin > c.landMinX &&
      a.cx - rMargin < c.landMaxX &&
      a.cz + rMargin > c.landMinZ &&
      a.cz - rMargin < c.landMaxZ;
    assert.equal(overlaps, false, `Arctic island must not overlap city ${c.id}`);
  }
  for (const ap of CITY_LAYOUT.airports) {
    const overlaps =
      a.cx + rMargin > ap.apronMinX - 4 &&
      a.cx - rMargin < ap.apronMaxX + 4 &&
      a.cz + rMargin > ap.apronMinZ - 4 &&
      a.cz - rMargin < ap.apronMaxZ + 4;
    assert.equal(overlaps, false, `Arctic island must not overlap airport ${ap.id}`);
  }

  assert.equal(isOnArcticIsland(a.iglooVillagePos.x, a.iglooVillagePos.z), true);
  assert.equal(isOnArcticIsland(a.outpostPos.x, a.outpostPos.z), true);
  assert.equal(isOverDryLand(165, -404), true); // South Arctic pier
  assert.equal(getDistrictAt(a.iglooVillagePos.x, a.iglooVillagePos.z).name.includes('Igloo'), true);

  const pondHit = getArcticIslandHeightAndZoneAt(a.icePondPos.x, a.icePondPos.z);
  assert.equal(pondHit.zone, 'frozen_pond');
  assert.equal(pondHit.isDry, true);
  assert.ok(Math.abs(pondHit.y - a.icePondPos.iceY) < 0.05);

  const peakHit = getArcticIslandHeightAndZoneAt(a.glacialPeak.x, a.glacialPeak.z);
  assert.equal(peakHit.zone, 'glacier_peak');
  assert.ok(peakHit.y >= 16.0, `Arctic glacial peak expected >= 16m, got ${peakHit.y}`);

  const vehicles = createInitialVehicles(CITY_LAYOUT);
  const arcticBoat = vehicles.find((v) => v.id === 'veh_arctic_speedboat');
  const arcticCar = vehicles.find((v) => v.id === 'veh_arctic_offroad');
  assert.ok(arcticBoat && arcticBoat.kind === 'speedboat');
  assert.ok(arcticCar && arcticCar.kind === 'offroad');
  assert.equal(getWaterInfoAt(arcticCar.x, arcticCar.z, 2.0).inWater, false);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const rig = buildArcticPolarIslandRig(
    (g) => { geos.push(g); return g; },
    (m) => { mats.push(m); return m; },
  );
  rig.update(1.5, true);
  let latheOrExtrudeOrTube = 0;
  rig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (
        obj.geometry instanceof THREE.LatheGeometry ||
        obj.geometry instanceof THREE.ExtrudeGeometry ||
        obj.geometry instanceof THREE.TubeGeometry
      ) {
        latheOrExtrudeOrTube++;
      }
      const pos = obj.geometry.getAttribute('position');
      if (pos) {
        for (let i = 0; i < Math.min(pos.count, 40); i++) {
          assert.equal(Number.isFinite(pos.getY(i)), true);
        }
      }
    }
  });
  assert.ok(latheOrExtrudeOrTube >= 20, `Expected >= 20 sculpted geometries on Arctic rig, got ${latheOrExtrudeOrTube}`);
  rig.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
});

test('Pulau Bali Baru, Sahara, and North Pole host lively animated tourist NPCs on obstacle-free routes', () => {
  assert.equal(NPC_VARIANT_COUNT, 26);
  const npcs = createInitialNpcs(CITY_LAYOUT);
  const baliLoopIndices = new Set(
    CITY_LAYOUT.npcLoops
      .map((l, idx) => (l.id.startsWith('loop_bali_') ? idx : -1))
      .filter((idx) => idx >= 0),
  );
  const saharaLoopIndices = new Set(
    CITY_LAYOUT.npcLoops
      .map((l, idx) => (l.id.startsWith('loop_sahara_') ? idx : -1))
      .filter((idx) => idx >= 0),
  );
  const arcticLoopIndices = new Set(
    CITY_LAYOUT.npcLoops
      .map((l, idx) => (l.id.startsWith('loop_arctic_') ? idx : -1))
      .filter((idx) => idx >= 0),
  );

  const baliNpcs = npcs.filter((n) => baliLoopIndices.has(n.loopIndex));
  const saharaNpcs = npcs.filter((n) => saharaLoopIndices.has(n.loopIndex));
  const arcticNpcs = npcs.filter((n) => arcticLoopIndices.has(n.loopIndex));

  assert.ok(baliNpcs.length >= 24, `Expected >= 24 Bali animated tourists, got ${baliNpcs.length}`);
  assert.ok(saharaNpcs.length >= 9, `Expected >= 9 Sahara NPCs, got ${saharaNpcs.length}`);
  assert.ok(arcticNpcs.length >= 9, `Expected >= 9 Arctic NPCs, got ${arcticNpcs.length}`);

  const touristActivities = new Set(baliNpcs.map((n) => n.activity));
  assert.ok(
    touristActivities.has('taking_photo') || touristActivities.has('waving') || touristActivities.has('dancing'),
    'Expected expressive animated tourist activities in Bali',
  );

  for (const n of [...baliNpcs, ...saharaNpcs, ...arcticNpcs]) {
    assert.equal(
      isOutdoorSpotClearForNpc(n.x, n.z, n.y, CITY_LAYOUT),
      true,
      `Tourist NPC ${n.id} at (${n.x.toFixed(1)}, ${n.z.toFixed(1)}) must start clear of colliders`,
    );
    assert.equal(
      getWaterInfoAt(n.x, n.z, n.y + 0.5, CITY_LAYOUT).inWater,
      false,
      `Tourist NPC ${n.id} must not spawn in water`,
    );
  }

  for (let tick = 0; tick < 60; tick++) {
    stepNpcs(npcs, 0.04, 0, 0, CITY_LAYOUT);
  }
  for (const n of [...baliNpcs, ...saharaNpcs, ...arcticNpcs]) {
    assert.equal(Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.z), true);
  }
});
