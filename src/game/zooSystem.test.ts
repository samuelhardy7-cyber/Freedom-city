import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  getZooOverpassHeightAt,
  WEST_ZOO_BRIDGE_BOUNDS,
  ZOO_OCEANARIUM_PLAZA,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion.ts';
import { CITY_LAYOUT, getGroundHeightAt } from './worldData.ts';
import { buildZooPark, getZooEnclosureColliders, ZOO_HABITATS } from './zooSystem.ts';

test('City Zoo has 12 habitats inside reserve bounds and leaves clear visitor walkways', () => {
  assert.equal(ZOO_HABITATS.length, 12);
  const cols = getZooEnclosureColliders();
  assert.ok(cols.length >= 14);

  for (const hab of ZOO_HABITATS) {
    assert.ok(hab.minX >= ZOO_RESERVE_BOUNDS.minX, `${hab.id} minX out of bounds`);
    assert.ok(hab.maxX <= ZOO_RESERVE_BOUNDS.maxX, `${hab.id} maxX out of bounds`);
    assert.ok(hab.minZ >= ZOO_RESERVE_BOUNDS.minZ, `${hab.id} minZ out of bounds`);
    assert.ok(hab.maxZ <= ZOO_RESERVE_BOUNDS.maxZ, `${hab.id} maxZ out of bounds`);
  }

  // Main visitor promenade across East & West wings (z: 139) and Zoo entry gate (-116.6, 119) must not be blocked
  const blocksGate = cols.some(
    (c) => -116.6 >= c.minX && -116.6 <= c.maxX && 119 >= c.minZ && 119 <= c.maxZ,
  );
  assert.equal(blocksGate, false, 'Central Zoo entry archway must remain walkable');

  for (const checkX of [-267, -242, -196, -157.5, -135, -189]) {
    const blocksPromenade = cols.some(
      (c) => checkX >= c.minX && checkX <= c.maxX && 139 >= c.minZ && 139 <= c.maxZ,
    );
    assert.equal(blocksPromenade, false, `Central Zoo walkway at x=${checkX}, z=139 must remain unobstructed`);
  }

  const lagoon = ZOO_HABITATS.find((h) => h.id === 'hab_lagoon');
  assert.ok(lagoon, 'Expected hab_lagoon in ZOO_HABITATS');
  assert.ok(
    lagoon.maxZ <= 135.8 || lagoon.minZ >= 142.2,
    `hab_lagoon (${lagoon.minZ}..${lagoon.maxZ}) must stay clear of walkEW (135.8..142.2)`,
  );
});

test('all 3D zoo animals across 12 habitats use organic sculpted meshes (zero BoxGeometry or SphereGeometry)', () => {
  const built = buildZooPark(false);
  try {
    let animalRootCount = 0;
    let totalAnimalMeshes = 0;
    const forbiddenPrimitives: string[] = [];

    built.group.traverse((obj) => {
      if (obj.userData?.isZooAnimal) {
        animalRootCount++;
        let partCount = 0;
        obj.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            partCount++;
            totalAnimalMeshes++;
            const geoType = child.geometry.type;
            if (geoType === 'BoxGeometry' || geoType === 'SphereGeometry') {
              forbiddenPrimitives.push(`${obj.userData.species ?? 'unknown'}:${geoType}`);
            }
          }
        });
        assert.ok(partCount >= 4, `Animal rig ${obj.userData.species ?? ''} should have >= 4 sculpted parts`);
      }
    });

    assert.ok(animalRootCount >= 22, `Expected >= 22 sculpted animal rigs in Zoo, got ${animalRootCount}`);
    assert.ok(totalAnimalMeshes >= 120, `Expected >= 120 organic meshes across animals, got ${totalAnimalMeshes}`);
    assert.deepEqual(forbiddenPrimitives, []);

    // Animation update runs smoothly without errors
    built.update(2.4, -186, 139, 1.0);
  } finally {
    built.dispose();
  }
});

test('Zoo has unobstructed multi-island access (East Overpass, West Cendekia Bridge, and South Oceanarium Plaza)', () => {
  // 1. East Liberty <-> Zoo Overpass widened ramp at x=-87, z=82 clear of seawall
  const rampOverSeawall = getZooOverpassHeightAt(-89.5, 82);
  assert.ok(rampOverSeawall.onOverpass && rampOverSeawall.y > 0.2, 'Widened overpass should rise smoothly from x=-87');
  const seawallBlocksOverpass = CITY_LAYOUT.colliders.some(
    (c) => -88.5 >= c.minX && -88.5 <= c.maxX && 82 >= c.minZ && 82 <= c.maxZ && c.id.startsWith('sea_c1_'),
  );
  assert.equal(seawallBlocksOverpass, false, 'Liberty West-South seawall must split open around overpass z=82');

  // 2. West Pulau Cendekia <-> Zoo Bridge at x=-274..-268, z=139 clear of seawall sea_ncm_e
  const bridgeMidY = getGroundHeightAt(-271, 139, CITY_LAYOUT);
  assert.ok(Math.abs(bridgeMidY - WEST_ZOO_BRIDGE_BOUNDS.y) < 0.05, `Expected West Zoo bridge y=0.2, got ${bridgeMidY}`);
  const seawallBlocksWestBridge = CITY_LAYOUT.colliders.some(
    (c) => -274 >= c.minX && -274 <= c.maxX && 139 >= c.minZ && 139 <= c.maxZ && c.id.startsWith('sea_ncm_'),
  );
  assert.equal(seawallBlocksWestBridge, false, 'Pulau Cendekia East seawall must split open around z=139');

  // 3. South Oceanarium Plaza connected to walkNS & North door aligned to groundY=0.2
  const plazaY = getGroundHeightAt(-189, 174, CITY_LAYOUT);
  assert.ok(Math.abs(plazaY - ZOO_OCEANARIUM_PLAZA.groundY) < 0.05);
  const ocnEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'zoo_oceanarium');
  assert.ok(ocnEnt, 'zoo_oceanarium entrance must exist in CITY_LAYOUT.entrances');
  assert.equal(ocnEnt.doorY, ZOO_OCEANARIUM_PLAZA.groundY);
  assert.equal(ocnEnt.subtype, 'zoo_oceanarium');
});
