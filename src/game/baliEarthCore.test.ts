import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  EARTH_CORE_CULTURAL_DANCERS,
  EARTH_CORE_HARMONY_ENTRANCE,
  EARTH_CORE_HARMONY_TOWER,
  EARTH_CORE_LANDMARKS,
  EARTH_CORE_NUSANTARA_BOUNDS,
  EARTH_CORE_PAVILIONS,
  findNearestBaliCavePortal,
  getEarthCoreDistrictLabelAt,
  getEarthCoreGroundAt,
  isInsideEarthCore,
  resolveEarthCoreCollision,
} from './baliEarthCore';
import { findNearestExteriorEntrance } from './interiorSystem';
import { buildBaliEarthCoreMeshes } from './baliEarthCoreMesh';
import { BALI_PARADISE_ISLAND, getBaliIslandHeightAndZoneAt } from './islandExpansion';
import { buildBaliParadiseIslandRig } from './baliIslandMesh';
import { UNDERWATER_CITY_BOUNDS } from './underwaterCity';
import { UNDERGROUND_CITY_BOUNDS } from './undergroundCity';
import {
  CITY_LAYOUT,
  getDistrictAt,
  getGroundHeightAt,
  getWaterInfoAt,
  raycastCameraCollision,
  resolveCircleAABBCollision,
} from './worldData';
import { validatePlayerTransformUpdate } from '../server/securityCore';

test('Earth Core Nusantara cavern is isolated >66m below Underwater Biodome and centered beneath Pulau Bali Baru', () => {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  assert.equal(b.cx, BALI_PARADISE_ISLAND.cx);
  assert.equal(b.cz, BALI_PARADISE_ISLAND.cz);
  assert.ok(
    b.ceilingY < UNDERWATER_CITY_BOUNDS.canalBedY - 60,
    `Earth Core ceiling (${b.ceilingY}) must sit >60m below Underwater canal bed (${UNDERWATER_CITY_BOUNDS.canalBedY})`,
  );
  assert.ok(b.floorY < UNDERGROUND_CITY_BOUNDS.floorY - 150);
  assert.equal(isInsideEarthCore(b.cx, b.floorY, b.cz), true);
  assert.equal(isInsideEarthCore(b.cx, UNDERWATER_CITY_BOUNDS.floorY, b.cz), false);
});

test('Goa Agung cave forecourt on Pulau Bali Baru is walkable and portals perform clean surface <-> Earth Core round-trip', () => {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const forecourt = getBaliIslandHeightAndZoneAt(b.surfaceSpawnX, b.surfaceSpawnZ);
  assert.equal(forecourt.isDry, true);
  assert.equal(forecourt.zone, 'village_plaza');
  assert.ok(Math.abs(forecourt.y - 5.15) < 0.35);

  // Near cave mouth on Pulau Bali Baru -> descends to Dasar Bumi (-340m)
  const descendPortal = findNearestBaliCavePortal(b.surfaceCaveX - 1.5, forecourt.y, b.surfaceCaveZ, 5.4);
  assert.ok(descendPortal, 'Expected descend portal near Goa Agung Bali entrance');
  assert.equal(descendPortal.mode, 'descend');
  assert.equal(descendPortal.targetY, b.floorY);
  assert.equal(descendPortal.targetX, b.spawnX);
  assert.equal(descendPortal.targetZ, b.spawnZ);

  // Inside Dasar Bumi near North return arch -> ascends to Pulau Bali Baru
  const ascendPortal = findNearestBaliCavePortal(b.corePortalX, b.floorY, b.corePortalZ + 1.5, 5.4);
  assert.ok(ascendPortal, 'Expected ascend portal inside Dasar Bumi cavern');
  assert.equal(ascendPortal.mode, 'ascend');
  assert.equal(ascendPortal.targetX, b.surfaceSpawnX);
  assert.equal(ascendPortal.targetZ, b.surfaceSpawnZ);
  assert.ok(Math.abs(ascendPortal.targetY - 5.15) < 0.35);

  // Far away -> null
  assert.equal(findNearestBaliCavePortal(0, 0, 0, 10), null);
});

test('All 8 Indonesian cultural pavilions, dancers, and 10-story Menara Kerukunan are non-overlapping, labeled, and navigable', () => {
  assert.equal(EARTH_CORE_PAVILIONS.length, 8);
  assert.equal(EARTH_CORE_CULTURAL_DANCERS.length, 8);
  assert.equal(EARTH_CORE_LANDMARKS.length, 1);

  const harmonyRegistered = CITY_LAYOUT.entrances.find((e) => e.id === EARTH_CORE_HARMONY_ENTRANCE.id);
  assert.ok(harmonyRegistered, '10-story Menara Kerukunan entrance must be registered in CITY_LAYOUT.entrances');
  const nearDoor = findNearestExteriorEntrance(
    EARTH_CORE_HARMONY_TOWER.doorX,
    EARTH_CORE_HARMONY_TOWER.doorZ - 1.2,
    CITY_LAYOUT.entrances,
    EARTH_CORE_NUSANTARA_BOUNDS.floorY,
  );
  assert.equal(nearDoor?.id, EARTH_CORE_HARMONY_ENTRANCE.id);
  const doorGround = getEarthCoreGroundAt(EARTH_CORE_HARMONY_TOWER.doorX, EARTH_CORE_HARMONY_TOWER.doorZ - 1.5, EARTH_CORE_NUSANTARA_BOUNDS.floorY);
  assert.equal(doorGround.y, EARTH_CORE_NUSANTARA_BOUNDS.floorY);
  const towerInsideCol = resolveCircleAABBCollision(
    EARTH_CORE_HARMONY_TOWER.cx,
    EARTH_CORE_HARMONY_TOWER.cz,
    0.5,
    EARTH_CORE_NUSANTARA_BOUNDS.floorY,
    1.8,
    CITY_LAYOUT,
  );
  assert.equal(towerInsideCol.collided, true, '10-story Menara Kerukunan exterior must block walking through walls');

  const ids = new Set(EARTH_CORE_PAVILIONS.map((p) => p.id));
  assert.equal(ids.size, 8);
  for (const expectedId of [
    'jawa_yogya',
    'bali_nusra',
    'sunda_betawi',
    'sumatra',
    'kalimantan',
    'sulawesi',
    'maluku',
    'papua',
  ] as const) {
    assert.equal(ids.has(expectedId), true, `Missing Indonesian region pavilion: ${expectedId}`);
  }

  for (let i = 0; i < EARTH_CORE_PAVILIONS.length; i++) {
    const a = EARTH_CORE_PAVILIONS[i];
    const b = EARTH_CORE_NUSANTARA_BOUNDS;
    // District & ground check
    assert.equal(getDistrictAt(a.x, a.z, CITY_LAYOUT, b.floorY).id, 'earth_core_nusantara');
    assert.equal(getEarthCoreDistrictLabelAt(a.x, a.z).includes(a.regionLabel), true);
    assert.equal(getWaterInfoAt(a.x, a.z, b.floorY, CITY_LAYOUT).inWater, false);
    assert.ok(getGroundHeightAt(a.x, a.z, CITY_LAYOUT, b.floorY) >= b.floorY - 0.5);

    // Non-overlap between pavilions and North return portal
    const distPortal = Math.hypot(a.x - b.corePortalX, a.z - b.corePortalZ);
    assert.ok(distPortal > 16, `Pavilion ${a.id} too close to return portal (${distPortal})`);
    for (let j = i + 1; j < EARTH_CORE_PAVILIONS.length; j++) {
      const other = EARTH_CORE_PAVILIONS[j];
      const d = Math.hypot(a.x - other.x, a.z - other.z);
      assert.ok(d >= 20, `Pavilions ${a.id} and ${other.id} overlap (${d})`);
    }
  }

  // Cardinal bridge spans flush at floorY over lowered geothermal magma ring
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const bridge = getEarthCoreGroundAt(b.cx, b.cz + 18.0, b.floorY);
  assert.equal(bridge.onCoreGround, true);
  assert.equal(bridge.y, b.floorY, 'Bridge deck should sit flush at floorY across magma moat');
  const magmaAngle = Math.PI / 16;
  const moat = getEarthCoreGroundAt(
    b.cx + Math.cos(magmaAngle) * 19.5,
    b.cz + Math.sin(magmaAngle) * 19.5,
    b.floorY,
  );
  assert.equal(moat.onCoreGround, true);
  assert.ok(moat.y < b.floorY, 'Off-bridge geothermal moat should dip slightly below floorY');
});

test('Earth Core perimeter collision, camera ceiling clamp, and server transform check behave cleanly', () => {
  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const spawnStay = resolveCircleAABBCollision(b.spawnX, b.spawnZ, 0.5, b.floorY, 1.8, CITY_LAYOUT);
  assert.equal(spawnStay.collided, false, 'Earth Core spawn must not collide with Underwater Biodome bounds');
  assert.equal(spawnStay.x, b.spawnX);
  assert.equal(spawnStay.z, b.spawnZ);

  const pushed = resolveCircleAABBCollision(b.cx + b.radius + 10, b.cz, 0.5, b.floorY, 1.8, CITY_LAYOUT);
  assert.ok(
    Math.hypot(pushed.x - b.cx, pushed.z - b.cz) <= b.walkRadius,
    'Perimeter collision must keep entities within Earth Core walkRadius',
  );

  const directCol = resolveCircleAABBCollision(b.cx, b.cz, 0.5, b.floorY, 1.8, CITY_LAYOUT);
  assert.ok(
    Math.hypot(directCol.x - b.cx, directCol.z - b.cz) >= 2.2,
    'Center Bhinneka Garuda plinth collision should push player cleanly outward',
  );

  const directEdge = resolveEarthCoreCollision(b.cx + b.radius + 8, b.floorY, b.cz, 0.5);
  assert.equal(directEdge.collided, true);

  const cam = raycastCameraCollision(
    b.cx,
    b.floorY + 2,
    b.cz + 10,
    b.cx,
    b.floorY + 42,
    b.cz + 18,
    CITY_LAYOUT.colliders,
  );
  assert.ok(cam.y <= b.ceilingY - 0.65, `Camera Y (${cam.y}) must clamp below Earth Core ceiling (${b.ceilingY})`);
  assert.ok(cam.y >= b.floorY + 0.55);

  const serverCheck = validatePlayerTransformUpdate(
    {
      playerId: 'u_test',
      displayName: 'Explorer',
      avatar: {
        outfitId: 'street_runner',
        jacketColor: 0xe11d48,
        pantsColor: 0x1e293b,
        shoeColor: 0x0f172a,
        accessoryId: 'none',
        unlockedOutfits: ['street_runner'],
        unlockedAccessories: ['none'],
      },
      position: { x: b.spawnX, y: b.spawnY, z: b.spawnZ },
      rotation: { yaw: b.spawnYaw },
      movementState: 'walking',
      vehicleKind: null,
      currentBuilding: null,
      currentFloor: 1,
      currentActivity: 'Exploring Dasar Bumi',
      connectionStatus: 'online',
      questionsCompleted: 0,
      pointsEarned: 0,
      updatedAt: 0,
    },
    { x: b.spawnX + 1.5, y: b.spawnY, z: b.spawnZ + 1.5 },
    null,
    null,
    1.0,
    'walking',
  );
  assert.equal(serverCheck.clamped, false);
  assert.equal(serverCheck.y, b.spawnY);
});

test('Bali animated Pura rig and Bali Earth Core Nusantara 3D rigs build and animate with finite transforms', () => {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };

  const baliRig = buildBaliParadiseIslandRig(trackGeo, trackMat);
  // Inactive surface tick should early-return cleanly; active ticks advance animations
  baliRig.update(0.5, false);
  baliRig.update(1.25, true);
  baliRig.update(4.5, true);

  const coreRig = buildBaliEarthCoreMeshes(trackGeo, trackMat);
  coreRig.update(0.5, false, true);
  coreRig.update(2.25, true, true);
  coreRig.update(5.5, true, false);

  const checkFiniteMatrices = (group: THREE.Group, label: string) => {
    group.updateMatrixWorld(true);
    group.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        const mat4 = new THREE.Matrix4();
        for (let i = 0; i < obj.count; i++) {
          obj.getMatrixAt(i, mat4);
          for (const el of mat4.elements) {
            assert.equal(Number.isFinite(el), true, `${label} InstancedMesh matrix element must be finite`);
          }
        }
      }
      assert.equal(Number.isFinite(obj.position.y), true, `${label} object position must be finite`);
    });
  };

  checkFiniteMatrices(baliRig.group, 'BaliIsland');
  checkFiniteMatrices(coreRig.surfaceGroup, 'BaliEarthCoreSurface');
  checkFiniteMatrices(coreRig.cavernGroup, 'BaliEarthCoreCavern');

  baliRig.dispose();
  coreRig.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
});
