import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AUTO_EXPANSION_TERRACES,
  getExpandedLandGroundHeight,
  getZooOverpassHeightAt,
  isPointOverExpandedDryLand,
  UNINHABITED_ISLANDS,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion';
import { CITY_CONSTRUCTION_SITES, stepCityConstruction, createInitialCityConstructionState } from './cityConstructionSystem';
import { CITY_LAYOUT, getGroundHeightAt, getWaterInfoAt, isOverDryLand } from './worldData';
import { RAIL_LINES } from './transitNetwork';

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
