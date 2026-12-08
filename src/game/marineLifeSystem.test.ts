import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  UNINHABITED_ISLANDS,
  ZOO_OCEANARIUM_PLAZA,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion.ts';
import { buildMarineLifeSystem, MARINE_HABITAT_ZONES } from './marineLifeSystem.ts';
import { CITY_LAYOUT, isOverDryLand } from './worldData.ts';

test('marine habitat centers stay in open ocean clear of cities, uninhabited islands, Zoo Peninsula, and Oceanarium Plaza', () => {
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

    const insideOceanariumPlaza =
      zone.cx >= ZOO_OCEANARIUM_PLAZA.minX - 6 &&
      zone.cx <= ZOO_OCEANARIUM_PLAZA.maxX + 6 &&
      zone.cz >= ZOO_OCEANARIUM_PLAZA.minZ - 6 &&
      zone.cz <= ZOO_OCEANARIUM_PLAZA.maxZ + 6;
    assert.equal(insideOceanariumPlaza, false, `${zone.id} must stay clear of Zoo Oceanarium Plaza`);
  }
});

test('all open-ocean marine creatures use sculpted organic meshes (zero BoxGeometry or SphereGeometry)', () => {
  const marine = buildMarineLifeSystem();
  try {
    let meshCount = 0;
    const forbiddenPrimitives: string[] = [];

    marine.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount++;
        const geoType = obj.geometry.type;
        if (geoType === 'BoxGeometry' || geoType === 'SphereGeometry') {
          forbiddenPrimitives.push(geoType);
        }
      }
    });

    assert.ok(meshCount >= 80, `Expected >= 80 organic marine meshes, got ${meshCount}`);
    assert.deepEqual(forbiddenPrimitives, []);

    marine.update(3.2, 160, 44, 1.0);
  } finally {
    marine.dispose();
  }
});
