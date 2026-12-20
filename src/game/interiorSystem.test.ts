import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_BUILDING_SUBTYPES, createInteriorBlueprintForEntrance } from './interiorData.ts';
import {
  areInteriorFloorsAdjacentOrSame,
  createInteriorDoorStates,
  findInteriorRooftopEntrySpawn,
  findNearestExteriorEntrance,
  findNearestInteriorInteractable,
  findSafeOutdoorExitPos,
  getInteriorFloorAndCeilingAt,
  raycastInteriorCamera,
  resolveInteriorCollision,
  stepInteriorDoors,
} from './interiorSystem.ts';
import { PLAYER_HEIGHT, PLAYER_RADIUS } from './playerPhysics.ts';
import {
  createInitialPlayerQuizProgress,
  createSeedQuestionDatabase,
} from './questionBank.ts';
import { createInteriorKioskPlacements } from './questionPlacement.ts';
import type { BuildingCategory } from './types.ts';
import { CITY_LAYOUT } from './worldData.ts';

test('CITY_LAYOUT.entrances covers 100% of buildings and houses across all categories and subtypes', () => {
  const categories = new Set<BuildingCategory>(CITY_LAYOUT.entrances.map((e) => e.category));
  assert.deepEqual(
    [...categories].sort(),
    ['business', 'commercial', 'industrial', 'residential'],
  );

  const subtypes = new Set(CITY_LAYOUT.entrances.map((e) => e.subtype));
  for (const st of ALL_BUILDING_SUBTYPES) {
    assert.ok(subtypes.has(st), `Expected CITY_LAYOUT.entrances to include subtype "${st}"`);
  }

  const enteredIds = new Set(CITY_LAYOUT.entrances.map((e) => e.buildingId));
  for (const bld of CITY_LAYOUT.buildings) {
    assert.ok(
      enteredIds.has(bld.id),
      `Building "${bld.id}" must have an interactive entrance in CITY_LAYOUT.entrances`,
    );
  }
  for (const house of CITY_LAYOUT.houses) {
    assert.ok(
      enteredIds.has(house.id),
      `House "${house.id}" must have an interactive entrance in CITY_LAYOUT.entrances`,
    );
  }
});

test('every enterable building creates a valid InteriorBlueprint with furnished rooms, exit door, and safe spawn', () => {
  for (const ent of CITY_LAYOUT.entrances) {
    const bp = createInteriorBlueprintForEntrance(ent);
    const doors = createInteriorDoorStates(bp);

    assert.ok(bp.floorSlabs.length >= 1, `${ent.id} should have at least 1 floor slab`);
    assert.ok(bp.walls.length >= 4, `${ent.id} should have perimeter walls`);
    assert.ok(bp.furniture.length >= 4, `${ent.id} should have interior furniture`);
    assert.ok(bp.lights.length >= 1, `${ent.id} should have interior lighting`);

    const exitDoors = doors.filter((d) => d.isExitDoor);
    assert.equal(exitDoors.length, 1, `${ent.id} should have exactly 1 exit door`);

    // Spawn must sit cleanly inside bounds without immediate collision
    const spawnCol = resolveInteriorCollision(
      bp.spawn.x,
      bp.spawn.z,
      PLAYER_RADIUS,
      bp.spawn.y,
      PLAYER_HEIGHT,
      bp,
      doors,
    );
    assert.equal(
      spawnCol.collided,
      false,
      `${ent.id} spawn (${bp.spawn.x}, ${bp.spawn.z}) must not collide with walls/furniture`,
    );

    const floorInfo = getInteriorFloorAndCeilingAt(bp.spawn.x, bp.spawn.y, bp.spawn.z, bp);
    assert.equal(floorInfo.currentFloor, 1, `${ent.id} spawn should be on Floor 1`);
    assert.ok(floorInfo.ceilingY >= bp.spawn.y + 2.8, `${ent.id} spawn should have sufficient headroom`);
  }
});

test('exterior entrance detection finds Urban Mart across City Avenue and exits safely outdoors', () => {
  const urbanMart = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'urban_mart');
  assert.ok(urbanMart, 'Urban Mart entrance must exist');

  // Stand just outside Urban Mart door (doorX = 9.8, yaw = -PI/2 -> outward -X)
  const found = findNearestExteriorEntrance(8.9, 16.0, CITY_LAYOUT.entrances);
  assert.equal(found?.id, urbanMart.id);

  // Too far away -> null
  const far = findNearestExteriorEntrance(0, 16.0, CITY_LAYOUT.entrances);
  assert.equal(far, null);

  // Safe outdoor exit pos is strictly outside urban_mart collider
  const safeOut = findSafeOutdoorExitPos(urbanMart, CITY_LAYOUT);
  const martCol = CITY_LAYOUT.colliders.find((c) => c.id === 'urban_mart');
  assert.ok(martCol, 'Urban Mart collider must exist');
  const insideCollider =
    safeOut.x > martCol.minX - PLAYER_RADIUS &&
    safeOut.x < martCol.maxX + PLAYER_RADIUS &&
    safeOut.z > martCol.minZ - PLAYER_RADIUS &&
    safeOut.z < martCol.maxZ + PLAYER_RADIUS;
  assert.equal(insideCollider, false, 'Outdoor exit spawn must not intersect Urban Mart collider');
});

test('closed interior partition door blocks passage and open door permits passage', () => {
  const urbanMart = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'urban_mart');
  assert.ok(urbanMart);
  const bp = createInteriorBlueprintForEntrance(urbanMart);
  const doors = createInteriorDoorStates(bp);
  const partitionDoor = doors.find((d) => !d.isExitDoor);
  assert.ok(partitionDoor, 'Urban Mart should have a stockroom partition door');

  // Compute midpoint of the closed door leaf
  const midX = partitionDoor.hingeX + Math.cos(partitionDoor.closedYaw) * partitionDoor.width * 0.5;
  const midZ = partitionDoor.hingeZ - Math.sin(partitionDoor.closedYaw) * partitionDoor.width * 0.5;

  // When closed, attempting to stand directly in the doorway must collide
  const closedHit = resolveInteriorCollision(
    midX,
    midZ,
    PLAYER_RADIUS,
    partitionDoor.y,
    PLAYER_HEIGHT,
    bp,
    doors,
  );
  assert.equal(closedHit.collided, true, 'Closed partition door must block passage');

  // Open the door fully over simulated frames
  partitionDoor.isOpen = true;
  for (let i = 0; i < 30; i++) {
    stepInteriorDoors(doors, 0.05);
  }
  assert.equal(partitionDoor.openProgress, 1);

  // Now standing in the doorway should pass freely
  const openPass = resolveInteriorCollision(
    midX,
    midZ,
    PLAYER_RADIUS,
    partitionDoor.y,
    PLAYER_HEIGHT,
    bp,
    doors,
  );
  assert.equal(openPass.collided, false, 'Fully open partition door must allow walking through');
});

test('multi-floor staircases smoothly interpolate height and upper floor slabs support standing', () => {
  const multiFloorSubtypes = ['modern_house', 'apartment', 'mall', 'office', 'corporate', 'warehouse', 'factory'];

  for (const subtype of multiFloorSubtypes) {
    const ent = CITY_LAYOUT.entrances.find((e) => e.subtype === subtype);
    assert.ok(ent, `Expected entrance for multi-floor subtype ${subtype}`);
    const bp = createInteriorBlueprintForEntrance(ent);
    assert.ok(bp.floorsCount >= 2, `${subtype} should have >= 2 floors`);
    assert.ok(bp.staircases.length >= 1, `${subtype} should have at least 1 staircase`);

    const st = bp.staircases[0];
    const midX = (st.minX + st.maxX) * 0.5;
    const midZ = (st.minZ + st.maxZ) * 0.5;
    const startInfo = getInteriorFloorAndCeilingAt(
      st.axis === 'x' ? (st.direction === 1 ? st.minX + 0.05 : st.maxX - 0.05) : midX,
      st.yStart,
      st.axis === 'z' ? (st.direction === 1 ? st.minZ + 0.05 : st.maxZ - 0.05) : midZ,
      bp,
    );
    const midInfo = getInteriorFloorAndCeilingAt(midX, (st.yStart + st.yEnd) * 0.5, midZ, bp);
    const endInfo = getInteriorFloorAndCeilingAt(
      st.axis === 'x' ? (st.direction === 1 ? st.maxX - 0.05 : st.minX + 0.05) : midX,
      st.yEnd,
      st.axis === 'z' ? (st.direction === 1 ? st.maxZ - 0.05 : st.minZ + 0.05) : midZ,
      bp,
    );

    assert.equal(startInfo.onStairs, true);
    assert.equal(midInfo.onStairs, true);
    assert.ok(
      midInfo.floorY > startInfo.floorY + 0.8 && midInfo.floorY < endInfo.floorY - 0.8,
      `${subtype} stair ramp should smoothly interpolate height (${startInfo.floorY} < ${midInfo.floorY} < ${endInfo.floorY})`,
    );

    const floor2Slab = bp.floorSlabs.find((s) => s.floorNumber === 2);
    assert.ok(floor2Slab, `${subtype} should have a Floor 2 slab`);
    const f2CenterX = (floor2Slab.minX + floor2Slab.maxX) * 0.5;
    const f2CenterZ = (floor2Slab.minZ + floor2Slab.maxZ) * 0.5;
    const f2Info = getInteriorFloorAndCeilingAt(f2CenterX, floor2Slab.y, f2CenterZ, bp);
    assert.equal(f2Info.currentFloor, 2);
    assert.ok(f2Info.ceilingY >= floor2Slab.y + 2.5);
  }
});

import {
  callElevatorToFloor,
  createElevatorRuntimeState,
  selectElevatorFloor,
  stepElevatorRuntime,
} from './elevatorSystem.ts';

test('elevators exist on 3-floor apartment and CITY TOWER 22F with call/panel interactables', () => {
  const apartmentEnt = CITY_LAYOUT.entrances.find((e) => e.subtype === 'apartment');
  const towerEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'freedom_tower');
  assert.ok(apartmentEnt && towerEnt);

  for (const [ent, expectedFloors] of [
    [apartmentEnt, 3],
    [towerEnt, 22],
  ] as const) {
    const bp = createInteriorBlueprintForEntrance(ent);
    const doors = createInteriorDoorStates(bp);
    assert.equal(bp.floorsCount, expectedFloors, `${ent.buildingId} floor count`);
    assert.ok(bp.elevators.length >= 1, `${ent.buildingId} must have an elevator`);
    const el = bp.elevators[0];
    assert.equal(el.floors.filter((f) => f.floorNumber > 0).length, expectedFloors);
    assert.equal(el.floors.filter((f) => f.floorNumber < 0).length, 3);
    const floor1Elev = el.floors.find((f) => f.floorNumber === 1)!;

    const elevState = createElevatorRuntimeState(el, 1);
    const nearEl = findNearestInteriorInteractable(el.x, floor1Elev.y, el.z + 1.6, bp, doors, 1, elevState);
    assert.equal(nearEl?.kind, 'elevator');

    const inCabin = findNearestInteriorInteractable(el.x, floor1Elev.y, el.z, bp, doors, 1, elevState);
    assert.equal(inCabin?.kind, 'elevator_panel');

    const exitDoor = doors.find((d) => d.isExitDoor)!;
    const exitMidX = exitDoor.hingeX + Math.cos(exitDoor.closedYaw) * exitDoor.width * 0.5;
    const exitMidZ = exitDoor.hingeZ - Math.sin(exitDoor.closedYaw) * exitDoor.width * 0.5;
    const nearExit = findNearestInteriorInteractable(exitMidX, exitDoor.y, exitMidZ - 0.9, bp, doors, 1);
    assert.equal(nearExit?.kind, 'building_exit');
  }
});

test('CITY TOWER 22F switchback stairs reach Floor 22 Open-Air Rooftop and elevator doors lock during motion', () => {
  const towerEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'freedom_tower');
  assert.ok(towerEnt);
  const bp = createInteriorBlueprintForEntrance(towerEnt);
  const doors = createInteriorDoorStates(bp);

  assert.equal(bp.staircases.filter((s) => s.fromFloor >= 1).length, 42); // 21 above-ground transitions * 2 flights
  assert.equal(bp.staircases.filter((s) => s.fromFloor < 0).length, 3); // 1F->B1, B1->B2, B2->B3
  const topSlab = bp.floorSlabs.find((s) => s.floorNumber === 22);
  assert.ok(topSlab);
  assert.equal(topSlab.hasOpenSky, true);

  const rooftopInfo = getInteriorFloorAndCeilingAt(0, topSlab.y, 0, bp);
  assert.equal(rooftopInfo.currentFloor, 22);
  assert.equal(rooftopInfo.hasOpenSky, true);
  assert.ok(rooftopInfo.ceilingY > topSlab.y + 10);

  // Mid-landing check on Floor 1->2 switchback stairs
  const flight1 = bp.staircases[0];
  assert.ok(flight1.midLanding);
  const ml = flight1.midLanding!;
  const mlInfo = getInteriorFloorAndCeilingAt(
    (ml.minX + ml.maxX) * 0.5,
    ml.y,
    (ml.minZ + ml.maxZ) * 0.5,
    bp,
  );
  assert.equal(mlInfo.onStairs, true);
  assert.ok(Math.abs(mlInfo.floorY - ml.y) < 0.05);

  // Elevator door collision: locked while moving, passable when doors open on same floor
  const el = bp.elevators[0];
  const elevState = createElevatorRuntimeState(el, 1);
  callElevatorToFloor(elevState, 1, el.floors);
  for (let i = 0; i < 30; i++) {
    stepElevatorRuntime(elevState, 0.05, el.floors);
  }
  assert.equal(elevState.doorState, 'open');

  // Step through open doorway from outside
  const openRes = resolveInteriorCollision(
    el.x,
    el.z + el.depth * 0.5 - 0.1,
    PLAYER_RADIUS,
    0,
    PLAYER_HEIGHT,
    bp,
    doors,
    elevState,
  );
  assert.equal(openRes.collided, false);

  // Send elevator to Floor 12 -> doors close & block doorway from Floor 1
  selectElevatorFloor(elevState, 12, el.floors);
  for (let i = 0; i < 40; i++) {
    stepElevatorRuntime(elevState, 0.05, el.floors);
  }
  const closedHit = resolveInteriorCollision(
    el.x,
    el.z + el.depth * 0.5,
    PLAYER_RADIUS,
    0,
    PLAYER_HEIGHT,
    bp,
    doors,
    elevState,
  );
  assert.equal(closedHit.collided, true);
});

test('raycastInteriorCamera clamps indoor camera strictly within room bounds and below ceiling', () => {
  const ent = CITY_LAYOUT.entrances.find((e) => e.subtype === 'small_house');
  assert.ok(ent);
  const bp = createInteriorBlueprintForEntrance(ent);
  const floorInfo = getInteriorFloorAndCeilingAt(bp.spawn.x, bp.spawn.y, bp.spawn.z, bp);

  // Attempt to place camera outside perimeter wall & above ceiling
  const cam = raycastInteriorCamera(
    bp.spawn.x,
    bp.spawn.y + 1.38,
    bp.spawn.z,
    bp.bounds.maxX + 6.0,
    floorInfo.ceilingY + 4.0,
    bp.bounds.maxZ + 6.0,
    bp,
    floorInfo,
  );

  assert.equal(cam.clipped, true);
  assert.ok(cam.x <= bp.bounds.maxX - 0.31);
  assert.ok(cam.z <= bp.bounds.maxZ - 0.31);
  assert.ok(cam.y <= floorInfo.ceilingY - 0.29);
});

test('all 8 airport terminals create boarding desk interiors with board_flight interactables and c4_golden_spire reaches 22F rooftop', () => {
  const terminalIds = [
    'airport_liberty_terminal',
    'airport_emerald_terminal',
    'airport_highland_terminal',
    'airport_golden_terminal',
    'airport_jayakarta_terminal',
    'airport_mataram_terminal',
    'airport_dewata_terminal',
    'airport_minang_terminal',
  ];
  for (const bid of terminalIds) {
    const ent = CITY_LAYOUT.entrances.find((e) => e.buildingId === bid);
    assert.ok(ent, `Expected entrance for ${bid}`);
    assert.equal(ent.subtype, 'airport_terminal');
    const bp = createInteriorBlueprintForEntrance(ent);
    const doors = createInteriorDoorStates(bp);
    const desk = bp.furniture.find((f) => f.kind === 'boarding_desk');
    assert.ok(desk, `${bid} interior must include a boarding_desk`);

    const deskMidX = desk.x;
    const deskNearZ = desk.z + desk.depth * 0.5 + 0.85;
    const interact = findNearestInteriorInteractable(deskMidX, 0, deskNearZ, bp, doors, 1);
    assert.equal(interact?.kind, 'board_flight', `${bid} boarding desk must yield board_flight prompt`);
  }

  const spireEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'c4_golden_spire');
  assert.ok(spireEnt);
  const spireBp = createInteriorBlueprintForEntrance(spireEnt);
  assert.equal(spireBp.floorsCount, 22);
  assert.equal(spireBp.elevators[0]?.floors.filter((f) => f.floorNumber > 0).length, 22);
  assert.equal(spireBp.elevators[0]?.floors.filter((f) => f.floorNumber < 0).length, 3);
});

test('expanded multi-story towers (10F, 8F), tall apartments (5F), offices (4F), and 3F apt_a_0_1 build valid floors and rooftops', () => {
  const expectations: Array<{ buildingId: string; floors: number; hasElevator: boolean; openSkyTop?: boolean }> = [
    { buildingId: 'c5_menara_garuda', floors: 10, hasElevator: true, openSkyTop: true },
    { buildingId: 'c1_liberty_grand_hotel', floors: 8, hasElevator: true, openSkyTop: true },
    { buildingId: 'c5_apt_kemayoran', floors: 5, hasElevator: true },
    { buildingId: 'c1_liberty_plaza_office', floors: 4, hasElevator: true },
    { buildingId: 'apt_a_0_1', floors: 3, hasElevator: true },
  ];

  for (const exp of expectations) {
    const ent = CITY_LAYOUT.entrances.find((e) => e.buildingId === exp.buildingId);
    assert.ok(ent, `Expected entrance for ${exp.buildingId}`);
    const bp = createInteriorBlueprintForEntrance(ent);
    assert.equal(bp.floorsCount, exp.floors, `${exp.buildingId} should have ${exp.floors} floors`);
    assert.ok(bp.staircases.length >= exp.floors - 1, `${exp.buildingId} should have stairs for all floors`);
    if (exp.hasElevator) {
      assert.equal(
        bp.elevators[0]?.floors.filter((f) => f.floorNumber > 0).length,
        exp.floors,
        `${exp.buildingId} elevator should reach all above-ground floors`,
      );
      assert.equal(
        bp.elevators[0]?.floors.filter((f) => f.floorNumber < 0).length,
        3,
        `${exp.buildingId} elevator should reach B1-B3 basements`,
      );
    }

    const topSlab = bp.floorSlabs.find((s) => s.floorNumber === exp.floors);
    assert.ok(topSlab, `${exp.buildingId} must have top floor ${exp.floors} slab`);
    if (exp.openSkyTop) {
      assert.equal(topSlab.hasOpenSky, true, `${exp.buildingId} top floor must be open-air rooftop`);
    }
  }
});

test('Menara Burj Nusantara (38F), Taipei 101 (34F), Petronas Twin (32F + Skybridge), and Borobudur (5F) have complete interiors and top-floor elevators', () => {
  // 1. Menara Burj Nusantara (38F, 152m)
  const burjEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'burj_nusantara');
  assert.ok(burjEnt);
  const burjBp = createInteriorBlueprintForEntrance(burjEnt);
  assert.equal(burjBp.floorsCount, 38);
  assert.equal(burjBp.elevators[0]?.floors.length, 41); // 38F + B1..B3
  assert.equal(burjBp.staircases.length, 77); // 74 above-ground + 3 basement stairs

  const f35Slab = burjBp.floorSlabs.find((s) => s.floorNumber === 35)!;
  const f35GlassWalls = burjBp.walls.filter((w) => w.kind === 'glass' && Math.abs(w.minY - f35Slab.y) < 0.1);
  assert.ok(f35GlassWalls.length >= 4, 'Floor 35 Observatory should have 360° glass perimeter walls');
  assert.ok(f35GlassWalls.every((w) => w.blocksCamera === false));

  const f38Slab = burjBp.floorSlabs.find((s) => s.floorNumber === 38)!;
  assert.equal(f38Slab.hasOpenSky, true);
  assert.equal(burjBp.doors.find((d) => d.id === 'ct_rooftop_door')?.rooftopTarget?.rooftopId, 'roof_burj_nusantara');

  const doors = createInteriorDoorStates(burjBp);
  const elevState = createElevatorRuntimeState(burjBp.elevators[0], 38);
  const f38Info = getInteriorFloorAndCeilingAt(-2.0, f38Slab.y, -4.6, burjBp);
  assert.equal(f38Info.currentFloor, 38);
  assert.equal(resolveInteriorCollision(burjBp.spawn.x, burjBp.spawn.z, PLAYER_RADIUS, 0, PLAYER_HEIGHT, burjBp, doors, elevState).collided, false);

  // 2. Gedung Taipei 101 (34F, 136m)
  const taipeiEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'taipei_101');
  assert.ok(taipeiEnt);
  const taipeiBp = createInteriorBlueprintForEntrance(taipeiEnt);
  assert.equal(taipeiBp.floorsCount, 34);
  assert.equal(taipeiBp.elevators[0]?.floors.length, 37); // 34F + B1..B3
  const t34Slab = taipeiBp.floorSlabs.find((s) => s.floorNumber === 34)!;
  assert.equal(t34Slab.hasOpenSky, true);
  assert.equal(taipeiBp.doors.find((d) => d.id === 'ct_rooftop_door')?.rooftopTarget?.rooftopId, 'roof_taipei_101');

  // 3. Menara Kembar Petronas (32F, 128m + Floor 14-15 Skybridge Gallery)
  const petronasEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'petronas_twin_towers');
  assert.ok(petronasEnt);
  const petronasBp = createInteriorBlueprintForEntrance(petronasEnt);
  assert.equal(petronasBp.floorsCount, 32);
  assert.equal(petronasBp.elevators[0]?.floors.length, 35); // 32F + B1..B3
  const f14Skybridge = petronasBp.floorSlabs.filter((s) => s.floorNumber === 14 && (s.minX <= -12 || s.maxX >= 12));
  assert.equal(f14Skybridge.length, 2, 'Floor 14 Petronas should include wide East & West Skybridge decks');
  const p32Slab = petronasBp.floorSlabs.find((s) => s.floorNumber === 32)!;
  assert.equal(p32Slab.hasOpenSky, true);
  assert.equal(petronasBp.doors.find((d) => d.id === 'ct_rooftop_door')?.rooftopTarget?.rooftopId, 'roof_petronas_twin_towers');

  // Bug #1 fix check: intermediate floor spawn (Floor 14) & basement spawn (B2) land on exact floor, not top rooftop door
  const p14Spawn = findInteriorRooftopEntrySpawn(petronasBp, 14);
  assert.ok(Math.abs(p14Spawn.y - 52) < 0.05, `Expected Petronas F14 spawn y=52, got ${p14Spawn.y}`);
  const pB2Spawn = findInteriorRooftopEntrySpawn(petronasBp, -2);
  assert.ok(Math.abs(pB2Spawn.y - -7.2) < 0.05, `Expected Petronas B2 spawn y=-7.2, got ${pB2Spawn.y}`);

  // 4. Candi Borobudur Nusantara (5F + Heritage Elevator + Rooftop Stupa Door)
  const borobudurEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'candi_borobudur');
  assert.ok(borobudurEnt);
  const borobudurBp = createInteriorBlueprintForEntrance(borobudurEnt);
  assert.equal(borobudurBp.floorsCount, 5);
  assert.equal(borobudurBp.elevators[0]?.floors.length, 8); // 5F + B1..B3
  const b5Slab = borobudurBp.floorSlabs.find((s) => s.floorNumber === 5)!;
  assert.equal(b5Slab.hasOpenSky, true);
  assert.equal(borobudurBp.doors.find((d) => d.id === 'ct_rooftop_door')?.rooftopTarget?.rooftopId, 'roof_candi_borobudur');

  // Bug #2 fix check: Borobudur rooftop props stay inside stone summit terrace
  const brbRoof = CITY_LAYOUT.rooftops.find((r) => r.id === 'roof_candi_borobudur');
  assert.ok(brbRoof);
  const rtStair = brbRoof.props.find((p) => p.id === 'rt_brb_stair');
  assert.ok(
    rtStair &&
      rtStair.x >= brbRoof.minX &&
      rtStair.x <= brbRoof.maxX &&
      rtStair.z >= brbRoof.minZ &&
      rtStair.z <= brbRoof.maxZ,
  );
});

test('modern buildings feature working universal elevators (B3..Top) and 3 basement parking floors while ancient geo_lab village has zero elevators', () => {
  for (const ent of CITY_LAYOUT.entrances) {
    const bp = createInteriorBlueprintForEntrance(ent);
    const doors = createInteriorDoorStates(bp);

    if (ent.subtype === 'geo_lab') {
      assert.equal(bp.elevators.length, 0, `${ent.buildingId} must NOT have any elevator/lift`);
      assert.equal(
        bp.furniture.some((f) => f.kind === 'parked_car'),
        false,
        `${ent.buildingId} must NOT contain modern parked cars`,
      );
      assert.ok(bp.staircases.length >= 1, `${ent.buildingId} needs walkable wooden stairs`);
      continue;
    }

    if (ent.subtype === 'nusantara_harmony') {
      assert.equal(bp.floorsCount, 10, `${ent.buildingId} must have 10 interior floors`);
      assert.equal(
        bp.furniture.some((f) => f.kind === 'parked_car'),
        false,
        `${ent.buildingId} at -340m must NOT contain basement parked cars`,
      );
      assert.ok(bp.elevators.length >= 1, `${ent.buildingId} must have a 10-floor elevator`);
      const el = bp.elevators[0];
      assert.equal(el.floors.length, 10);
      const es = createElevatorRuntimeState(el, 1);
      for (let f = 1; f <= 10; f++) {
        const ef = el.floors.find((fl) => fl.floorNumber === f);
        assert.ok(ef, `${ent.buildingId} elevator must serve Floor ${f}`);
        const col = resolveInteriorCollision(
          ef.exitX,
          ef.exitZ,
          PLAYER_RADIUS,
          ef.y,
          PLAYER_HEIGHT,
          bp,
          doors,
          es,
        );
        assert.equal(col.collided, false, `${ent.buildingId} Floor ${f} elevator exit must be clear`);
      }
      for (let f = 1; f < 10; f++) {
        assert.ok(
          bp.staircases.some((s) => s.fromFloor === f && s.toFloor === f + 1),
          `${ent.buildingId} needs stairs between Floor ${f} and Floor ${f + 1}`,
        );
      }
      continue;
    }

    // Universal elevator covering [-3, -2, -1, 1..floorsCount]
    assert.ok(bp.elevators.length >= 1, `${ent.buildingId} must have at least 1 elevator`);
    const el = bp.elevators[0];
    const floorNums = el.floors.map((f) => f.floorNumber);
    for (const bf of [-3, -2, -1]) {
      assert.ok(floorNums.includes(bf), `${ent.buildingId} elevator must serve B${Math.abs(bf)}`);
    }
    for (let f = 1; f <= bp.floorsCount; f++) {
      assert.ok(floorNums.includes(f), `${ent.buildingId} elevator must serve Floor ${f}`);
    }

    // All basement levels (3 parking basements, or 10 deep-sea exhibition levels for zoo_oceanarium) with collision-free elevator exit
    const isOceanarium = ent.subtype === 'zoo_oceanarium';
    const basementLevels = isOceanarium ? [-1, -2, -3, -4, -5, -6, -7, -8, -9, -10] : [-1, -2, -3];
    const basementFloorH = isOceanarium ? 3.8 : 3.6;
    const es = createElevatorRuntimeState(el, -1);
    for (const bf of basementLevels) {
      const slab = bp.floorSlabs.find((s) => s.floorNumber === bf);
      assert.ok(slab, `${ent.buildingId} must have basement floor ${bf} slab`);
      assert.equal(slab.y, Number((bf * basementFloorH).toFixed(2)));
      const carsOnLevel = bp.furniture.filter(
        (f) => f.kind === 'parked_car' && Math.abs(f.y - slab.y) < 0.05,
      );
      if (isOceanarium) {
        assert.equal(carsOnLevel.length, 0, `${ent.buildingId} seabed ${bf} must NOT contain parked cars`);
      } else {
        assert.ok(
          carsOnLevel.length >= 2,
          `${ent.buildingId} basement ${bf} should contain >= 2 parked cars (got ${carsOnLevel.length})`,
        );
      }

      const elevFloor = el.floors.find((fl) => fl.floorNumber === bf)!;
      assert.ok(elevFloor, `${ent.buildingId} elevator must have exit spec for ${bf}`);
      const exitCol = resolveInteriorCollision(
        elevFloor.exitX,
        elevFloor.exitZ,
        PLAYER_RADIUS,
        elevFloor.y,
        PLAYER_HEIGHT,
        bp,
        doors,
        es,
      );
      assert.equal(
        exitCol.collided,
        false,
        `${ent.buildingId} elevator exit on basement ${bf} (${elevFloor.exitX}, ${elevFloor.exitZ}) must not collide`,
      );
    }

    // Basement staircases 1F<->B1, B1<->B2, B2<->B3
    assert.ok(bp.staircases.some((s) => s.fromFloor === -1 && s.toFloor === 1), `${ent.buildingId} needs 1F<->B1 stairs`);
    assert.ok(bp.staircases.some((s) => s.fromFloor === -2 && s.toFloor === -1), `${ent.buildingId} needs B1<->B2 stairs`);
    assert.ok(bp.staircases.some((s) => s.fromFloor === -3 && s.toFloor === -2), `${ent.buildingId} needs B2<->B3 stairs`);
  }

  // Verify basement floor adjacency bridging -1 <-> +1
  const mallEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'freedom_mall')!;
  const mallBp = createInteriorBlueprintForEntrance(mallEnt);
  assert.equal(areInteriorFloorsAdjacentOrSame(mallBp, -1, 1), true);
  assert.equal(areInteriorFloorsAdjacentOrSame(mallBp, -2, 1), false);
  assert.equal(areInteriorFloorsAdjacentOrSame(mallBp, -3, -2), true);
});

import { buildInteriorScene } from './interiorBuilder.ts';

test('Zoo Oceanarium (zoo_oceanarium) builds 1F 360° tunnel, 2F pelagic gallery, 10 seabed floors B1..B10 (zero parking), 12-stop elevator, and culled marine scene', () => {
  const ocnEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'zoo_oceanarium');
  assert.ok(ocnEnt, 'Expected zoo_oceanarium entrance in CITY_LAYOUT.entrances');
  const bp = createInteriorBlueprintForEntrance(ocnEnt);
  const doors = createInteriorDoorStates(bp);

  assert.equal(bp.floorsCount, 2);
  assert.equal(bp.elevators.length, 1);
  assert.equal(bp.elevators[0]?.floors.length, 12); // B10..B1, 1F, 2F
  assert.equal(bp.furniture.some((f) => f.kind === 'parked_car'), false);

  // Dry central tunnel along z = -6..7.6 is cleanly walkable on Floor 1
  for (const tz of [-6.0, -3.5, 0.5, 4.0, 7.6]) {
    const col = resolveInteriorCollision(0, tz, PLAYER_RADIUS, 0, PLAYER_HEIGHT, bp, doors);
    assert.equal(col.collided, false, `Oceanarium central tunnel z=${tz} must be walkable`);
  }

  // Unobstructed Floor 1 walk corridor West from spawn (0, 7.6) directly to elevator exit (-8.2, 7.6)
  for (let wx = 0; wx >= -8.2; wx -= 1.0) {
    const walkCol = resolveInteriorCollision(wx, 7.6, PLAYER_RADIUS, 0, PLAYER_HEIGHT, bp, doors);
    assert.equal(walkCol.collided, false, `Floor 1 walk from spawn to elevator at x=${wx}, z=7.6 must stay clear`);
  }

  // Continuous switchback stairs from 1F down through B1..B10
  for (let d = 1; d <= 10; d++) {
    const upper = d === 1 ? 1 : -(d - 1);
    const lower = -d;
    assert.ok(
      bp.staircases.some((s) => s.toFloor === upper && s.fromFloor === lower),
      `Expected walkable Oceanarium stairs between ${upper} and ${lower}`,
    );
  }

  // East & West panoramic glass walls allow indoor camera unobstructed sightlines
  const tankGlass = bp.walls.filter((w) => w.id.startsWith('ocn_tank_') && w.kind === 'glass');
  assert.equal(tankGlass.length, 6);
  assert.ok(tankGlass.every((w) => w.blocksCamera === false));

  // Floor 2 mezzanine leaves tank wells open downward while supporting visitor promenade
  const f2Center = getInteriorFloorAndCeilingAt(0, 4.2, 5.6, bp);
  assert.equal(f2Center.currentFloor, 2);

  // B10 seabed level resolves cleanly at y = -38.0
  const b10Center = getInteriorFloorAndCeilingAt(0, -38.0, -2.0, bp);
  assert.equal(b10Center.currentFloor, -10);

  // Build full 3D scene in Node, test floor visibility culling window on B10, and tick aquarium update loop cleanly
  const built = buildInteriorScene(bp, null, false);
  try {
    assert.equal(typeof built.update, 'function', 'zoo_oceanarium must provide animated aquarium update hook');
    built.syncVisibleFloorWindow(-10);
    const visibleFloors = [...built.floorGroups.entries()].filter(([, fg]) => fg.visible).map(([fn]) => fn);
    assert.ok(visibleFloors.length <= 3, `Expected <= 3 visible floors when culling on B10, got ${visibleFloors.length}`);
    assert.ok(visibleFloors.includes(-10) && visibleFloors.includes(-9));

    built.update?.(1.5);
    assert.ok(built.floorGroups.has(1));
    assert.ok(built.floorGroups.has(2));
    assert.ok(built.floorGroups.has(-1));
    assert.ok(built.floorGroups.has(-10));
  } finally {
    built.dispose();
  }
});

test('exiting underground geo_lab buildings preserves -168m elevation and interiors use traditional scroll lecterns', () => {
  const geoEntrances = CITY_LAYOUT.entrances.filter((e) => e.subtype === 'geo_lab');
  assert.ok(geoEntrances.length >= 9);

  const db = createSeedQuestionDatabase();
  const progress = createInitialPlayerQuizProgress();

  for (const ent of geoEntrances) {
    const safeOut = findSafeOutdoorExitPos(ent, CITY_LAYOUT);
    assert.equal(
      safeOut.y,
      -168,
      `Exiting ${ent.buildingId} must return to -168m underground village (got y=${safeOut.y})`,
    );

    const bp = createInteriorBlueprintForEntrance(ent);
    const kiosks = createInteriorKioskPlacements(bp, ent, db, progress);
    for (const k of kiosks) {
      assert.equal(
        k.visualStyle,
        'scroll',
        `Underground ancient village interior ${ent.buildingId} must use 'scroll' lectern instead of '${k.visualStyle}'`,
      );
    }
  }
});

test('Nusantara Harmony 10-floor tower inside Bali Earth Core (-340m) covers all 6 Indonesian religions with sculpted animated interiors', () => {
  const ent = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'earth_core_menara_bhinneka');
  assert.ok(ent, 'Expected earth_core_menara_bhinneka entrance in CITY_LAYOUT.entrances');
  assert.equal(ent.subtype, 'nusantara_harmony');
  assert.equal(ent.doorY, -340);

  const safeOut = findSafeOutdoorExitPos(ent, CITY_LAYOUT);
  assert.equal(safeOut.y, -340, 'Exiting Menara Kerukunan must return to -340m Dasar Bumi');

  const bp = createInteriorBlueprintForEntrance(ent);
  const doors = createInteriorDoorStates(bp);
  assert.equal(bp.floorsCount, 10);
  assert.equal(bp.elevators.length, 1);
  assert.equal(bp.elevators[0]?.floors.length, 10);

  const labels = bp.elevators[0].floors.map((f) => f.label).join(' | ');
  for (const religion of ['Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha', 'Konghucu']) {
    assert.ok(
      labels.toLowerCase().includes(religion.toLowerCase()),
      `Expected 10-story tower to include religion "${religion}" in floor labels`,
    );
  }

  // Prayer rugs & meditation mats on F2 (Islam), F5 (Hindu), F6 (Buddha) must remain walkable
  for (const [fx, fy, fz] of [
    [0, 3.8, -3.5],
    [0, 3.8, -0.7],
    [-2.8, 15.2, -1.4],
    [-2.6, 19.0, -1.8],
  ] as const) {
    const rugCol = resolveInteriorCollision(fx, fz, PLAYER_RADIUS, fy, PLAYER_HEIGHT, bp, doors);
    assert.equal(rugCol.collided, false, `Sacred prayer rug at (${fx}, ${fy}, ${fz}) must be walkable`);
  }

  const db = createSeedQuestionDatabase();
  const progress = createInitialPlayerQuizProgress();
  const kiosks = createInteriorKioskPlacements(bp, ent, db, progress);
  assert.ok(kiosks.length >= 1);
  assert.ok(kiosks.every((k) => k.visualStyle === 'scroll'));

  const built = buildInteriorScene(bp, null, false);
  try {
    assert.equal(typeof built.update, 'function', 'nusantara_harmony must provide animated interior update hook');
    built.syncVisibleFloorWindow(5);
    const visibleFloors = [...built.floorGroups.entries()].filter(([, fg]) => fg.visible).map(([fn]) => fn);
    assert.ok(visibleFloors.length <= 3, `Expected <= 3 visible floors when culling on Floor 5, got ${visibleFloors.length}`);
    assert.ok(visibleFloors.includes(4) && visibleFloors.includes(5) && visibleFloors.includes(6));

    // Step across multiple floors & timestamps without NaN transforms
    for (const fl of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      built.syncVisibleFloorWindow(fl);
      built.update?.(fl * 0.65);
    }
    built.group.updateMatrixWorld(true);
    built.group.traverse((obj) => {
      assert.equal(Number.isFinite(obj.position.y), true);
      assert.equal(Number.isFinite(obj.rotation.z), true);
    });
  } finally {
    built.dispose();
  }
});




