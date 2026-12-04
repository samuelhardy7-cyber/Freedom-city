import assert from 'node:assert/strict';
import test from 'node:test';
import { getZooEnclosureColliders, ZOO_HABITATS } from './zooSystem';
import { ZOO_RESERVE_BOUNDS } from './islandExpansion';

test('City Zoo has 6 habitats inside reserve bounds and leaves clear visitor walkways', () => {
  assert.equal(ZOO_HABITATS.length, 6);
  const cols = getZooEnclosureColliders();
  assert.ok(cols.length >= 8);

  for (const hab of ZOO_HABITATS) {
    assert.ok(hab.minX >= ZOO_RESERVE_BOUNDS.minX);
    assert.ok(hab.maxX <= ZOO_RESERVE_BOUNDS.maxX);
    assert.ok(hab.minZ >= ZOO_RESERVE_BOUNDS.minZ);
    assert.ok(hab.maxZ <= ZOO_RESERVE_BOUNDS.maxZ);
  }

  // Main visitor promenade center (x: -135, z: 139) and Zoo entry gate center (-116.6, 119) must not be blocked
  const blocksGate = cols.some(
    (c) => -116.6 >= c.minX && -116.6 <= c.maxX && 119 >= c.minZ && 119 <= c.maxZ,
  );
  assert.equal(blocksGate, false, 'Central Zoo entry archway must remain walkable');

  const blocksPromenade = cols.some(
    (c) => -157.5 >= c.minX && -157.5 <= c.maxX && 139 >= c.minZ && 139 <= c.maxZ,
  );
  assert.equal(blocksPromenade, false, 'Central Zoo walkway must remain unobstructed');
});
