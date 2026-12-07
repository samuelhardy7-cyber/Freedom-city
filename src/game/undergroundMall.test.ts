import test from 'node:test';
import assert from 'node:assert/strict';
import { createInteriorBlueprintForEntrance } from './interiorData';
import {
  clampTunnelCamera,
  getTransitZoneAt,
  isInsideDrySubterraneanSpace,
  MRT_TRACK_Y,
  RAIL_STATIONS,
  resolveTunnelWallCollision,
} from './transitNetwork';
import {
  findNearestMallTransitPortal,
  getUndergroundMallGroundAt,
  isInsideUndergroundMall3D,
  UNDERGROUND_MALL_ARCHWAYS,
  UNDERGROUND_MALL_BOUNDS,
  UNDERGROUND_MALL_ESCALATOR_UP,
  UNDERGROUND_MALL_GATES,
  UNDERGROUND_MALL_NPCS,
  UNDERGROUND_MALL_STORES,
} from './undergroundMall';
import { CITY_LAYOUT, getGroundHeightAt } from './worldData';

const layout = CITY_LAYOUT;

test('Grand Mall Bawah Tanah covers all 7 MRT stations and 6 complete stores without gate overlaps', () => {
  const mrtStations = RAIL_STATIONS.filter((st) => st.mode === 'mrt');
  assert.equal(mrtStations.length, 7);
  assert.equal(UNDERGROUND_MALL_GATES.length, 7);
  assert.equal(UNDERGROUND_MALL_STORES.length, 6);
  assert.equal(UNDERGROUND_MALL_ARCHWAYS.length, 2);
  assert.ok(UNDERGROUND_MALL_NPCS.length >= 6);

  // Every MRT station must appear in UNDERGROUND_MALL_GATES and stay synchronized with RAIL_STATIONS
  for (const st of mrtStations) {
    const gate = UNDERGROUND_MALL_GATES.find((g) => g.stationId === st.id);
    assert.ok(gate, `Missing mall gate for MRT station ${st.id}`);
    assert.equal(gate.platformKioskY, st.platformY);
    assert.equal(gate.stationCode, st.shortCode);
    // Kiosk on MRT platform must sit comfortably away from central street-exit elevator trigger
    const distFromCenter = Math.hypot(
      gate.platformKioskX - st.platformX,
      gate.platformKioskZ - st.platformZ,
    );
    assert.ok(distFromCenter >= 8.0, `Platform kiosk too close to station center on ${st.id}: ${distFromCenter}`);
  }

  // Every mall-side gate must be spaced at least 2.0m apart so [E] targeting is unambiguous
  for (let i = 0; i < UNDERGROUND_MALL_GATES.length; i++) {
    for (let j = i + 1; j < UNDERGROUND_MALL_GATES.length; j++) {
      const a = UNDERGROUND_MALL_GATES[i];
      const b = UNDERGROUND_MALL_GATES[j];
      const dist = Math.hypot(a.mallGateX - b.mallGateX, a.mallGateZ - b.mallGateZ);
      assert.ok(dist >= 2.0, `Mall gates ${a.stationCode} and ${b.stationCode} overlap (${dist}m)`);
    }
  }
});

test('Bidirectional [E] portals work from every MRT platform to Underground Mall and back', () => {
  for (const gate of UNDERGROUND_MALL_GATES) {
    // Platform -> Mall
    const toMall = findNearestMallTransitPortal(
      gate.platformKioskX,
      gate.platformKioskY,
      gate.platformKioskZ,
      1.95,
    );
    assert.ok(toMall && toMall.kind === 'station_to_mall', `Expected station_to_mall at ${gate.stationCode}`);
    assert.equal(toMall.gate.stationId, gate.stationId);

    // Mall -> Station Platform
    const toStation = findNearestMallTransitPortal(
      gate.mallGateX,
      gate.mallGateY,
      gate.mallGateZ,
      1.95,
    );
    assert.ok(toStation && toStation.kind === 'mall_to_station', `Expected mall_to_station at ${gate.stationCode}`);
    assert.equal(toStation.gate.stationId, gate.stationId);
  }

  // Mall -> Freedom Mall Up Escalator
  const upEsc = findNearestMallTransitPortal(
    UNDERGROUND_MALL_ESCALATOR_UP.x,
    UNDERGROUND_MALL_ESCALATOR_UP.y,
    UNDERGROUND_MALL_ESCALATOR_UP.z,
    1.95,
  );
  assert.ok(upEsc && upEsc.kind === 'mall_to_freedom_up');
});

test('Physical walk-through archways link MRT-LB and MRT-BM platforms smoothly with dry floor and open collision', () => {
  const floorY = UNDERGROUND_MALL_BOUNDS.floorY;
  assert.equal(floorY, MRT_TRACK_Y + 0.35);

  // MRT-LB archway threshold at x=-1.0, z=-9.5
  assert.equal(isInsideDrySubterraneanSpace(-1.0, floorY, -9.5), true);
  assert.equal(getGroundHeightAt(-1.0, -9.5, layout, floorY), floorY);
  const passNorth = resolveTunnelWallCollision(-1.0, floorY, -9.5, 0.38);
  assert.equal(passNorth.collided, false);

  // Inside Mall Atrium at x=0.0, z=-2.2 (away from fountain & totem colliders)
  assert.equal(isInsideUndergroundMall3D(0.0, floorY, -2.2), true);
  assert.equal(getUndergroundMallGroundAt(0.0, -2.2, floorY).onMallFloor, true);
  assert.equal(getGroundHeightAt(0.0, -2.2, layout, floorY), floorY);
  assert.equal(getTransitZoneAt(0.0, floorY, -2.2)?.kind, 'underground_mall');

  // MRT-BM SE archway threshold at x=11.5, z=6.0
  assert.equal(isInsideDrySubterraneanSpace(11.5, floorY, 6.0), true);
  assert.equal(getGroundHeightAt(11.5, 6.0, layout, floorY), floorY);
  const passSouthEast = resolveTunnelWallCollision(11.5, floorY, 6.0, 0.38);
  assert.equal(passSouthEast.collided, false);

  // Closed West wall at x=-8.48 should push player cleanly back inward
  const westWall = resolveTunnelWallCollision(-8.48, floorY, -2.0, 0.4);
  assert.equal(westWall.collided, true);
  assert.ok(westWall.x >= UNDERGROUND_MALL_BOUNDS.minX + 0.39);

  // Surface gameplay (y = 0.14) must NEVER snag onto underground mall floor
  assert.equal(getUndergroundMallGroundAt(0.0, -2.2, 0.14).onMallFloor, false);
  assert.notEqual(getGroundHeightAt(0.0, -2.2, layout, 0.14), floorY);
});

test('Underground Mall camera clamp keeps camera strictly below ceiling slab and inside walls', () => {
  const floorY = UNDERGROUND_MALL_BOUNDS.floorY;
  const res = clampTunnelCamera(0.0, floorY + 1.4, -2.0, -9.5, UNDERGROUND_MALL_BOUNDS.ceilingY + 1.2, -2.0);
  assert.equal(res.clamped, true);
  assert.ok(res.y <= UNDERGROUND_MALL_BOUNDS.ceilingY - 0.35);
  assert.ok(res.x >= UNDERGROUND_MALL_BOUNDS.minX + 0.4);
});

test('Freedom Grand Mall connects down directly to Grand Mall Bawah Tanah', () => {
  const freedomMallEnt = layout.entrances.find((e) => e.buildingId === 'freedom_mall');
  assert.ok(freedomMallEnt, 'Missing freedom_mall entrance');
  const bp = createInteriorBlueprintForEntrance(freedomMallEnt);
  const ugDoor = bp.doors.find((d) => d.id === 'ml_underground_mrt_door');
  assert.ok(ugDoor && ugDoor.undergroundTarget, 'Missing ml_underground_mrt_door inside freedom_mall');
  assert.equal(ugDoor.undergroundTarget.y, UNDERGROUND_MALL_BOUNDS.floorY);
  assert.equal(
    isInsideUndergroundMall3D(ugDoor.undergroundTarget.x, ugDoor.undergroundTarget.y, ugDoor.undergroundTarget.z),
    true,
  );
});
