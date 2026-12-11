import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  UNINHABITED_ISLANDS,
  ZOO_OCEANARIUM_PLAZA,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion.ts';
import {
  ALL_MARINE_SPECIES,
  animateMarineRig,
  buildMarineLifeSystem,
  createMarineRigFactory,
  MARINE_HABITAT_ZONES,
} from './marineLifeSystem.ts';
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

test('all 17 global marine species & open-ocean creatures use sculpted organic meshes (zero BoxGeometry or SphereGeometry)', () => {
  assert.equal(ALL_MARINE_SPECIES.length, 17);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const factory = createMarineRigFactory(
    (g) => {
      geos.push(g);
      return g;
    },
    (m) => {
      mats.push(m);
      return m;
    },
    (tx) => {
      texs.push(tx);
      return tx;
    },
    false,
  );
  try {
    for (const species of ALL_MARINE_SPECIES) {
      const rig = factory.createRig(species, 0);
      assert.equal(rig.species, species);
      let partCount = 0;
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          partCount++;
          const geoType = obj.geometry.type;
          assert.notEqual(geoType, 'BoxGeometry', `${species} must not use BoxGeometry`);
          assert.notEqual(geoType, 'SphereGeometry', `${species} must not use SphereGeometry`);
        }
      });
      assert.ok(partCount >= 4, `${species} must have >= 4 sculpted anatomical parts (got ${partCount})`);
      animateMarineRig(rig, 2.5, 10, 20, 4, 4, -5, 0.5, 0.3, 0.2);
    }
  } finally {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((tx) => tx.dispose());
  }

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

    assert.ok(meshCount >= 110, `Expected >= 110 organic marine meshes, got ${meshCount}`);
    assert.deepEqual(forbiddenPrimitives, []);

    marine.update(3.2, 160, 44, 1.0);
  } finally {
    marine.dispose();
  }
});
