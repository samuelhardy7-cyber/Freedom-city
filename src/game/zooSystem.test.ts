import assert from 'node:assert/strict';
import test from 'node:test';
import { getZooEnclosureColliders, ZOO_HABITATS } from './zooSystem';
import { ZOO_RESERVE_BOUNDS } from './islandExpansion';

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

  for (const checkX of [-242, -196, -157.5, -135]) {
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

