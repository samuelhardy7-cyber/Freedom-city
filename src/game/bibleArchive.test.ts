import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIBLE_ARCHIVE_BOUNDS,
  BIBLE_ARCHIVE_EXHIBITS,
  BIBLE_ARCHIVE_NPCS,
  SOLOMON_TEMPLE_NPCS,
  findNearestBibleArchiveExhibit,
  findNearestBibleArchivePortal,
  findNearestBiblicalNpc,
  isInsideBibleArchive,
  resolveBibleArchiveCollision,
} from './bibleArchive';
import {
  SOLOMON_TEMPLE_BOUNDS,
  isInsideSolomonTemple,
  resolveSolomonTempleCollision,
} from './solomonTemple';
import { EARTH_CORE_NUSANTARA_BOUNDS, resolveEarthCoreCollision } from './baliEarthCore';
import { CITY_LAYOUT, getDistrictAt, getGroundHeightAt, raycastCameraCollision } from './worldData';

test('Bible Archive Level 2 is strictly isolated from Solomon Temple and Bali Earth Core', () => {
  const b = BIBLE_ARCHIVE_BOUNDS;
  assert.ok(b.floorY <= SOLOMON_TEMPLE_BOUNDS.floorY - 40, 'Bible Archive must sit deeply below Solomon Temple');
  assert.equal(isInsideBibleArchive(b.cx, b.floorY, b.cz), true);
  assert.equal(isInsideSolomonTemple(b.cx, b.floorY, b.cz), false);
  assert.equal(isInsideBibleArchive(b.cx, SOLOMON_TEMPLE_BOUNDS.floorY, b.cz), false);
  assert.equal(isInsideSolomonTemple(b.cx, SOLOMON_TEMPLE_BOUNDS.floorY, b.cz), true);
  assert.equal(isInsideBibleArchive(EARTH_CORE_NUSANTARA_BOUNDS.cx, b.floorY, EARTH_CORE_NUSANTARA_BOUNDS.cz), false);

  // Height & district checks
  assert.equal(getGroundHeightAt(b.archiveSpawnX, b.archiveSpawnZ, CITY_LAYOUT, b.floorY), b.floorY);
  assert.match(getDistrictAt(b.cx, b.cz, CITY_LAYOUT, b.floorY).name, /Alkitab/i);
});

test('Bible Archive strictly excludes Jesus & Solomon Temple stories and provides 10 unobstructed exhibits', () => {
  assert.equal(BIBLE_ARCHIVE_EXHIBITS.length, 10);
  assert.equal(BIBLE_ARCHIVE_EXHIBITS.filter((e) => e.category === 'kisah').length, 6);
  assert.equal(BIBLE_ARCHIVE_EXHIBITS.filter((e) => e.category === 'artefak').length, 4);

  const b = BIBLE_ARCHIVE_BOUNDS;
  for (const ex of BIBLE_ARCHIVE_EXHIBITS) {
    assert.equal(
      /yesus|salomo|makam kosong|golgota|salib|bait allah/i.test(ex.title),
      false,
      `Exhibit "${ex.title}" must exclude Jesus & Solomon's Temple`,
    );
    assert.ok(ex.summary.length > 60);
    assert.ok(ex.highlights.length >= 3);
    const hit = findNearestBibleArchiveExhibit(ex.spotX, b.floorY, ex.spotZ);
    assert.ok(hit && hit.exhibit.id === ex.id, `Expected exhibit ${ex.id} at spot`);
    const push = resolveBibleArchiveCollision(ex.spotX, b.floorY, ex.spotZ, 0.4);
    assert.equal(push.collided, false, `Spot for ${ex.id} must not overlap pedestals or pillars`);
  }
});

test('Spiral pillar staircase round-trip works cleanly between Solomon Temple and Bible Archive', () => {
  const b = BIBLE_ARCHIVE_BOUNDS;
  const down = findNearestBibleArchivePortal(b.solomonPortalX, SOLOMON_TEMPLE_BOUNDS.floorY, b.solomonPortalZ);
  assert.ok(down && down.mode === 'descend');
  assert.equal(isInsideBibleArchive(down.targetX, down.targetY, down.targetZ), true);

  const up = findNearestBibleArchivePortal(b.archivePortalX, b.floorY, b.archivePortalZ);
  assert.ok(up && up.mode === 'ascend');
  assert.equal(isInsideSolomonTemple(up.targetX, up.targetY, up.targetZ), true);

  // Pillar collision exists in both realms
  assert.equal(resolveSolomonTempleCollision(b.solomonPillarX, SOLOMON_TEMPLE_BOUNDS.floorY, b.solomonPillarZ, 0.4).collided, true);
  assert.equal(resolveBibleArchiveCollision(b.pillarX, b.floorY, b.pillarZ, 0.4).collided, true);
});

test('Period-accurate Biblical NPCs serve both realms without collisions and camera stays clamped underground', () => {
  const b = BIBLE_ARCHIVE_BOUNDS;
  assert.ok(SOLOMON_TEMPLE_NPCS.length >= 5);
  assert.ok(BIBLE_ARCHIVE_NPCS.length >= 5);

  for (const npc of SOLOMON_TEMPLE_NPCS) {
    assert.ok(npc.dialogue.length > 35);
    assert.equal(resolveSolomonTempleCollision(npc.x, npc.y, npc.z, 0.35).collided, false, `NPC ${npc.id} overlaps Solomon collider`);
  }
  for (const npc of BIBLE_ARCHIVE_NPCS) {
    assert.ok(npc.dialogue.length > 35);
    assert.equal(resolveBibleArchiveCollision(npc.x, npc.y, npc.z, 0.35).collided, false, `NPC ${npc.id} overlaps Archive collider`);
    const found = findNearestBiblicalNpc(npc.x, npc.y, npc.z);
    assert.ok(found && found.npc.id === npc.id);
  }

  // Earth Core collision must NEVER slingshot inside Bible Archive
  const coreCheck = resolveEarthCoreCollision(b.archiveSpawnX, b.floorY, b.archiveSpawnZ, 0.45);
  assert.equal(coreCheck.collided, false);

  // Camera collision inside Bible Archive must stay strictly within [-395, -378]
  const camSafe = raycastCameraCollision(
    b.archiveSpawnX,
    b.floorY + 1.48,
    b.archiveSpawnZ,
    b.archiveSpawnX + 5.4,
    b.floorY + 2.0,
    b.archiveSpawnZ,
    CITY_LAYOUT.colliders,
  );
  assert.ok(camSafe.y >= b.floorY + 0.5 && camSafe.y <= b.ceilingY - 0.5, `Camera Y ${camSafe.y} escaped Bible Archive Hall`);
});
