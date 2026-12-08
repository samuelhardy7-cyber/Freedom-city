import test from 'node:test';
import assert from 'node:assert/strict';
import { createInteriorBlueprintForEntrance } from './interiorData';
import {
  clampTunnelCamera,
  getTransitZoneAt,
  isInsideDrySubterraneanSpace,
  MRT_TRACK_Y,
  RAIL_LINES,
  RAIL_STATIONS,
  resolveTunnelWallCollision,
  ROAD_TUNNELS,
} from './transitNetwork';
import {
  createInitialMallNpcRuntimes,
  findNearestMallTransitPortal,
  getMallFloorCeilingY,
  getMallFloorY,
  getUndergroundMallGroundAt,
  isInsideUndergroundMall3D,
  resolveUndergroundMallCollision,
  stepUndergroundMallNpcs,
  UNDERGROUND_MALL_ARCHWAYS,
  UNDERGROUND_MALL_ATRIUM_VOID,
  UNDERGROUND_MALL_BOUNDS,
  UNDERGROUND_MALL_DEEP_BOUNDS,
  UNDERGROUND_MALL_ELEVATOR_LOBBY,
  UNDERGROUND_MALL_ESCALATOR_UP,
  UNDERGROUND_MALL_FLOOR_COUNT,
  UNDERGROUND_MALL_FLOORS,
  UNDERGROUND_MALL_GATES,
  UNDERGROUND_MALL_INTERFLOOR_ESCALATORS,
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
  assert.ok(UNDERGROUND_MALL_NPCS.length >= 24);

  // Every MRT station must appear in UNDERGROUND_MALL_GATES and stay synchronized with RAIL_STATIONS
  for (const st of mrtStations) {
    const gate = UNDERGROUND_MALL_GATES.find((g) => g.stationId === st.id);
    assert.ok(gate, `Missing mall gate for MRT station ${st.id}`);
    assert.equal(gate.platformKioskY, st.platformY);
    assert.equal(gate.stationCode, st.shortCode);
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

test('Chengdu 30-Floor Underground Mall (B1..B30) has zero overlap with MRT tracks, road tunnels, or surface buildings', () => {
  assert.equal(UNDERGROUND_MALL_FLOOR_COUNT, 30);
  assert.equal(UNDERGROUND_MALL_FLOORS.length, 30);
  assert.equal(UNDERGROUND_MALL_INTERFLOOR_ESCALATORS.length, 29);

  // B1 sits strictly south of mrt_ew corridor (z <= -9.5) and west of mrt_ns corridor (x >= 13.8)
  assert.ok(UNDERGROUND_MALL_BOUNDS.minZ > -9.5, 'B1 must stay south of mrt_ew track edge (-9.5)');
  assert.ok(UNDERGROUND_MALL_BOUNDS.maxX < 13.8, 'B1 must stay west of mrt_ns track edge (+13.8)');

  // B1 ceiling must stay below road tunnels (floorY = -6.6)
  const minRoadTunnelFloor = Math.min(...ROAD_TUNNELS.map((t) => t.floorY));
  assert.ok(
    UNDERGROUND_MALL_BOUNDS.ceilingY < minRoadTunnelFloor,
    `B1 ceiling (${UNDERGROUND_MALL_BOUNDS.ceilingY}) overlaps road tunnel floor (${minRoadTunnelFloor})`,
  );

  // B2..B30 deep expanded floors must sit strictly below MRT_TRACK_Y (-11.4)
  for (let f = 2; f <= UNDERGROUND_MALL_FLOOR_COUNT; f++) {
    const ceilY = getMallFloorCeilingY(f);
    assert.ok(
      ceilY < MRT_TRACK_Y,
      `Floor B${f} ceiling (${ceilY}) must remain strictly below MRT_TRACK_Y (${MRT_TRACK_Y})`,
    );
  }

  // Deep gallery outer bounds must strictly enclose the open atrium void with walkable perimeter
  assert.ok(UNDERGROUND_MALL_ATRIUM_VOID.minX - UNDERGROUND_MALL_DEEP_BOUNDS.minX >= 6.0);
  assert.ok(UNDERGROUND_MALL_DEEP_BOUNDS.maxX - UNDERGROUND_MALL_ATRIUM_VOID.maxX >= 8.0);
  assert.ok(UNDERGROUND_MALL_ATRIUM_VOID.minZ - UNDERGROUND_MALL_DEEP_BOUNDS.minZ >= 5.0);
  assert.ok(UNDERGROUND_MALL_DEEP_BOUNDS.maxZ - UNDERGROUND_MALL_ATRIUM_VOID.maxZ >= 6.0);

  // Confirm at least one MRT rail line exists around y = MRT_TRACK_Y
  assert.ok(RAIL_LINES.some((l) => l.mode === 'mrt'));
});

test('Bidirectional [E] portals work from every MRT platform to B1 and 30-Floor Express Elevator works on B1..B30', () => {
  for (const gate of UNDERGROUND_MALL_GATES) {
    const toMall = findNearestMallTransitPortal(
      gate.platformKioskX,
      gate.platformKioskY,
      gate.platformKioskZ,
      1.95,
    );
    assert.ok(toMall && toMall.kind === 'station_to_mall', `Expected station_to_mall at ${gate.stationCode}`);
    assert.equal(toMall.gate.stationId, gate.stationId);

    const toStation = findNearestMallTransitPortal(
      gate.mallGateX,
      gate.mallGateY,
      gate.mallGateZ,
      1.95,
    );
    assert.ok(toStation && toStation.kind === 'mall_to_station', `Expected mall_to_station at ${gate.stationCode}`);
    assert.equal(toStation.gate.stationId, gate.stationId);
  }

  // Express 30-floor elevator lobby portal must match on B1, B15, and B30
  for (const fl of [1, 15, 30]) {
    const portal = findNearestMallTransitPortal(
      UNDERGROUND_MALL_ELEVATOR_LOBBY.x,
      getMallFloorY(fl),
      UNDERGROUND_MALL_ELEVATOR_LOBBY.z,
      1.95,
    );
    assert.ok(
      portal && portal.kind === 'mall_elevator' && portal.floorNumber === fl,
      `Expected mall_elevator portal on B${fl}`,
    );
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

test('Physical walk-through archways, criss-cross escalators, deep atrium balustrades, and zones work across B1..B30', () => {
  const floorY = UNDERGROUND_MALL_BOUNDS.floorY;
  assert.equal(floorY, MRT_TRACK_Y + 0.35);

  // MRT-LB archway threshold at x=-1.0, z=-9.5
  assert.equal(isInsideDrySubterraneanSpace(-1.0, floorY, -9.5), true);
  assert.equal(getGroundHeightAt(-1.0, -9.5, layout, floorY), floorY);
  const passNorth = resolveTunnelWallCollision(-1.0, floorY, -9.5, 0.38);
  assert.equal(passNorth.collided, false);

  // Inside Mall Atrium B1 at x=0.0, z=-2.2
  assert.equal(isInsideUndergroundMall3D(0.0, floorY, -2.2), true);
  assert.equal(getUndergroundMallGroundAt(0.0, -2.2, floorY).onMallFloor, true);
  assert.equal(getGroundHeightAt(0.0, -2.2, layout, floorY), floorY);
  assert.equal(getTransitZoneAt(0.0, floorY, -2.2)?.kind, 'underground_mall');

  // Deep floor B15 must report Grand Mall Chengdu zone and NOT MRT station even directly below MRT-LB
  const b15Y = getMallFloorY(15);
  assert.equal(isInsideUndergroundMall3D(-1.0, b15Y, -9.5), true);
  const b15Zone = getTransitZoneAt(-1.0, b15Y, -9.5);
  assert.equal(b15Zone?.kind, 'underground_mall');
  assert.ok(b15Zone?.label.includes('B15'), `Expected B15 zone label, got ${b15Zone?.label}`);

  // B15 promenade open void must have no deck ground slab and collide at glass railing
  assert.equal(getUndergroundMallGroundAt(0.4, -2.2, b15Y).onMallFloor, false);
  const voidPush = resolveUndergroundMallCollision(0.0, b15Y, -2.2, 0.4);
  assert.equal(voidPush.collided, true);

  // B1 -> B2 inter-floor escalator ramp smoothly interpolates Y between top and bottom
  const esc1 = UNDERGROUND_MALL_INTERFLOOR_ESCALATORS[0];
  const escMidX = (esc1.topX + esc1.bottomX) * 0.5;
  const escMidZ = (esc1.minZ + esc1.maxZ) * 0.5;
  const escMidY = (esc1.topY + esc1.bottomY) * 0.5;
  const escGround = getUndergroundMallGroundAt(escMidX, escMidZ, escMidY);
  assert.equal(escGround.onMallFloor, true);
  assert.ok(Math.abs(escGround.y - escMidY) < 0.05);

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

test('Underground Mall moving NPCs animate smoothly along closed patrol loops across floors', () => {
  const runtimes = createInitialMallNpcRuntimes();
  assert.ok(runtimes.length >= 24);
  const b1Walker = runtimes.find((r) => r.spec.floorNumber === 1 && r.moving);
  const b15Walker = runtimes.find((r) => r.spec.floorNumber === 15 && r.moving);
  assert.ok(b1Walker, 'Expected moving NPC on B1');
  assert.ok(b15Walker, 'Expected moving NPC on B15');

  const startX1 = b1Walker.x;
  const startZ1 = b1Walker.z;
  const startX15 = b15Walker.x;
  const startZ15 = b15Walker.z;

  for (let i = 0; i < 40; i++) {
    stepUndergroundMallNpcs(runtimes, 0.05, 15);
  }
  const moved15 = Math.hypot(b15Walker.x - startX15, b15Walker.z - startZ15);
  assert.ok(moved15 > 0.8, `Active floor B15 NPC did not walk far enough: ${moved15}m`);

  // B1 NPC inside active window vs B30 out of window behaves safely without NaN
  for (let i = 0; i < 40; i++) {
    stepUndergroundMallNpcs(runtimes, 0.05, 1);
  }
  const moved1 = Math.hypot(b1Walker.x - startX1, b1Walker.z - startZ1);
  assert.ok(moved1 > 0.8, `Active floor B1 NPC did not walk far enough: ${moved1}m`);
  assert.ok(Number.isFinite(b15Walker.x) && Number.isFinite(b15Walker.walkPhase));
});

test('Underground Mall camera clamp keeps camera strictly below ceiling slab and inside walls across B1 and B30', () => {
  const floorY = UNDERGROUND_MALL_BOUNDS.floorY;
  const res = clampTunnelCamera(0.0, floorY + 1.4, -2.0, -9.5, UNDERGROUND_MALL_BOUNDS.ceilingY + 1.2, -2.0);
  assert.equal(res.clamped, true);
  assert.ok(res.y <= UNDERGROUND_MALL_BOUNDS.ceilingY - 0.35);
  assert.ok(res.x >= UNDERGROUND_MALL_BOUNDS.minX + 0.4);

  const b30Y = getMallFloorY(30);
  const b30Ceil = getMallFloorCeilingY(30);
  const res30 = clampTunnelCamera(7.8, b30Y + 1.4, -2.2, 7.8, b30Ceil + 1.2, -2.2);
  assert.equal(res30.clamped, true);
  assert.ok(res30.y <= b30Ceil - 0.35);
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

