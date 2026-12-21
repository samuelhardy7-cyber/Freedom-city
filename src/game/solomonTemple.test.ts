import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findNearestBibleStory,
  findNearestSolomonPortal,
  getSolomonTempleDistrictLabelAt,
  getSolomonTempleFloorHeightAt,
  isInsideSolomonTemple,
  resolveSolomonTempleCollision,
  SOLOMON_BIBLE_STORIES,
  SOLOMON_TEMPLE_BOUNDS,
} from './solomonTemple';
import { EARTH_CORE_NUSANTARA_BOUNDS, resolveEarthCoreCollision } from './baliEarthCore';
import { getSacredRomanIslandColliders, SACRED_ROMAN_ISLAND } from './sacredRomanIslands';
import { CITY_LAYOUT, getDistrictAt, getGroundHeightAt, raycastCameraCollision } from './worldData';

test('Solomon Temple subterranean sanctuary is isolated far from Bali Earth Core', () => {
  const b = SOLOMON_TEMPLE_BOUNDS;
  const distToBaliCore = Math.hypot(
    b.cx - EARTH_CORE_NUSANTARA_BOUNDS.cx,
    b.cz - EARTH_CORE_NUSANTARA_BOUNDS.cz,
  );
  assert.ok(distToBaliCore > 700, `Expected >700m isolation from Bali Earth Core, got ${distToBaliCore.toFixed(1)}m`);
  assert.equal(isInsideSolomonTemple(b.cx, b.floorY, b.cz), true);
  assert.equal(isInsideSolomonTemple(EARTH_CORE_NUSANTARA_BOUNDS.cx, b.floorY, EARTH_CORE_NUSANTARA_BOUNDS.cz), false);
  assert.equal(isInsideSolomonTemple(b.cx, 2.35, b.cz), false);
});

test('Makam Kosong cave entrance is open, contains burial bench, and connects via staircase portal to Solomon Temple', () => {
  const b = SOLOMON_TEMPLE_BOUNDS;
  const mPos = SACRED_ROMAN_ISLAND.makamPos;
  const colliders = getSacredRomanIslandColliders();

  // Center doorway entering the cave from EAST (+X) must NOT be blocked by any collider
  for (const probeX of [mPos.x + 1.0, mPos.x - 1.5, mPos.x - 3.5, mPos.x - 5.2]) {
    const blocked = colliders.some(
      (c) => probeX > c.minX && probeX < c.maxX && mPos.z > c.minZ && mPos.z < c.maxZ,
    );
    assert.equal(blocked, false, `Cave doorway/center at x=${probeX} should remain walkable`);
  }

  // Burial bench collider exists inside north side of cave
  assert.ok(colliders.some((c) => c.id === 'sacred_makam_burial_bench'));

  // Surface stairwell portal inside Makam Kosong cave -> descend
  const down = findNearestSolomonPortal(b.surfaceStairX, b.surfaceStairY, b.surfaceStairZ);
  assert.ok(down && down.mode === 'descend');
  assert.equal(isInsideSolomonTemple(down.targetX, down.targetY, down.targetZ), true);

  // Underground grand staircase portal inside Solomon's Temple -> ascend back into the cave
  const up = findNearestSolomonPortal(b.templePortalX, b.templePortalY, b.templePortalZ);
  assert.ok(up && up.mode === 'ascend');
  assert.ok(Math.hypot(up.targetX - mPos.x, up.targetZ - mPos.z) < 6.0);
});

test('Solomon Temple Bible stories, dais elevation, district labels, and collisions work cleanly', () => {
  const b = SOLOMON_TEMPLE_BOUNDS;
  assert.equal(SOLOMON_BIBLE_STORIES.length, 6);

  // Elevated Holy of Holies dais height
  assert.ok(Math.abs(getSolomonTempleFloorHeightAt(-335, b.cz) - b.floorY) < 0.01);
  assert.ok(Math.abs(getSolomonTempleFloorHeightAt(-378, b.cz) - b.daisY) < 0.01);
  assert.ok(Math.abs(getGroundHeightAt(-378, b.cz, undefined, b.floorY) - b.daisY) < 0.02);

  // District labels
  assert.match(getSolomonTempleDistrictLabelAt(-378), /Mahakudus/i);
  assert.match(getSolomonTempleDistrictLabelAt(-324), /Yakhin|Boaz/i);
  assert.match(getDistrictAt(b.cx, b.cz, undefined, b.floorY).name, /Salomo/i);

  // All 6 Bible story viewing spots are unobstructed and discoverable
  for (const st of SOLOMON_BIBLE_STORIES) {
    assert.ok(st.summary.length > 60);
    assert.ok(st.highlights.length >= 3);
    const hit = findNearestBibleStory(st.spotX, b.floorY, st.spotZ);
    assert.ok(hit && hit.story.id === st.id, `Expected story ${st.id} at its viewing plaque`);
    const push = resolveSolomonTempleCollision(st.spotX, b.floorY, st.spotZ, 0.4);
    assert.equal(push.collided, false, `Story spot ${st.id} must not overlap any pillar or basin collider`);
  }

  // Outer wall and Bronze Sea collision pushback
  const wallPush = resolveSolomonTempleCollision(b.maxX + 5, b.floorY, b.cz, 0.4);
  assert.equal(wallPush.collided, true);
  assert.ok(wallPush.x < b.maxX);

  const seaPush = resolveSolomonTempleCollision(b.bronzeSeaX, b.floorY, b.bronzeSeaZ, 0.4);
  assert.equal(seaPush.collided, true);
  assert.ok(Math.hypot(seaPush.x - b.bronzeSeaX, seaPush.z - b.bronzeSeaZ) >= b.bronzeSeaRadius);

  // Bali Earth Core collision must never slingshot a player inside Solomon's Temple
  const coreCheck = resolveEarthCoreCollision(b.templeSpawnX, b.floorY, b.templeSpawnZ, 0.45);
  assert.equal(coreCheck.collided, false);
  assert.equal(coreCheck.x, b.templeSpawnX);
  assert.equal(coreCheck.z, b.templeSpawnZ);

  // Camera collision inside Solomon's Temple must NEVER snap up to MRT tunnel height (-10.95m)
  const camSafe = raycastCameraCollision(
    b.templeSpawnX,
    b.floorY + 1.48,
    b.templeSpawnZ,
    b.templeSpawnX + 5.4,
    b.floorY + 2.0,
    b.templeSpawnZ,
    CITY_LAYOUT.colliders,
  );
  assert.ok(camSafe.y >= b.floorY + 0.5 && camSafe.y <= b.ceilingY - 0.5, `Camera Y ${camSafe.y} escaped Solomon's Temple`);
});
