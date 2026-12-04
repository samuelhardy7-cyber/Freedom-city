import assert from 'node:assert/strict';
import test from 'node:test';
import { MARINE_HABITAT_ZONES } from './marineLifeSystem';
import { UNINHABITED_ISLANDS, ZOO_RESERVE_BOUNDS } from './islandExpansion';
import { CITY_LAYOUT, isOverDryLand } from './worldData';

test('marine habitat centers stay in open ocean clear of cities, uninhabited islands, and Zoo Peninsula', () => {
  assert.ok(MARINE_HABITAT_ZONES.length >= 5);
  for (const zone of MARINE_HABITAT_ZONES) {
    assert.equal(isOverDryLand(zone.cx, zone.cz), false, `${zone.id} center must be open ocean`);

    for (const city of CITY_LAYOUT.cities) {
      const insideCity =
        zone.cx >= city.landMinX &&
        zone.cx <= city.landMaxX &&
        zone.cz >= city.landMinZ &&
        zone.cz <= city.landMaxZ;
      assert.equal(insideCity, false, `${zone.id} center overlaps city ${city.id}`);
    }

    for (const isl of UNINHABITED_ISLANDS) {
      const dist = Math.hypot(zone.cx - isl.cx, zone.cz - isl.cz);
      assert.ok(dist > isl.radius + 8, `${zone.id} too close to island ${isl.id}`);
    }

    const insideZoo =
      zone.cx >= ZOO_RESERVE_BOUNDS.minX - 6 &&
      zone.cx <= ZOO_RESERVE_BOUNDS.maxX + 6 &&
      zone.cz >= ZOO_RESERVE_BOUNDS.minZ - 6 &&
      zone.cz <= ZOO_RESERVE_BOUNDS.maxZ + 6;
    assert.equal(insideZoo, false, `${zone.id} must stay clear of Zoo Peninsula`);
  }
});
