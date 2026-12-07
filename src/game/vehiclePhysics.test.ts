import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createInteriorDoorStates } from './interiorSystem';
import { createInteriorBlueprintForEntrance } from './interiorData';
import { createInitialVehicles, VEHICLE_SPECS } from './vehicleData';
import {
  createEmptyDrivingInput,
  findNearestGaragePortal,
  findNearestInteractableVehicle,
  findSafeVehicleExitPos,
  resolveVehicleWorldCollision,
  stepInteriorVehiclePhysics,
  stepPlayerVehiclePhysics,
} from './vehiclePhysics';
import { CITY_LAYOUT, isPointOnAnyRoadOrIntersection, resolveCircleAABBCollision } from './worldData';

describe('vehiclePhysics & vehicleData', () => {
  it('defines all 5 distinct vehicle types with differentiated speeds and spawns cleanly', () => {
    const kinds = ['sedan', 'suv', 'sports', 'pickup', 'motor'] as const;
    for (const k of kinds) {
      assert.ok(VEHICLE_SPECS[k], `missing spec for ${k}`);
    }
    assert.ok(VEHICLE_SPECS.sports.maxSpeed > VEHICLE_SPECS.sedan.maxSpeed);
    assert.ok(VEHICLE_SPECS.motor.turnRate > VEHICLE_SPECS.suv.turnRate);

    const vehicles = createInitialVehicles(CITY_LAYOUT);
    for (const k of [
      ...kinds,
      'firetruck',
      'ambulance',
      'taxi',
      'box_truck',
      'muscle',
      'bus',
      'offroad',
      'military_tank',
      'military_humvee',
      'military_truck',
      'prop_plane',
      'fighter_jet',
    ] as const) {
      assert.ok(
        vehicles.some((v) => v.kind === k && v.occupant === 'none'),
        `expected driveable ${k} spawn`,
      );
    }

    // Verify all initial vehicles sit clear of buildings/props AND no land vehicle spawns parked on street asphalt
    for (const v of vehicles) {
      if (v.parkedInteriorBuildingId) continue;
      const col = resolveVehicleWorldCollision({ ...v }, CITY_LAYOUT);
      assert.equal(col.collided, false, `vehicle ${v.id} overlaps world collider at spawn`);
      if (v.occupant === 'none' && VEHICLE_SPECS[v.kind].domain === 'land') {
        assert.equal(
          isPointOnAnyRoadOrIntersection(v.x, v.z, CITY_LAYOUT),
          false,
          `parked player vehicle ${v.id} must not obstruct road asphalt`,
        );
      }
    }
  });

  it('accelerates, steers with wheel angle & spin, brakes, and reverses', () => {
    const vehicles = createInitialVehicles(CITY_LAYOUT);
    const sports = vehicles.find((v) => v.id === 'veh_spawn_sports')!;
    const input = createEmptyDrivingInput();

    // Accelerate straight along open avenue
    input.accelerate = true;
    for (let i = 0; i < 25; i++) {
      stepPlayerVehiclePhysics(sports, input, 0.04, CITY_LAYOUT);
    }
    assert.ok(sports.speed > 12, `expected acceleration > 12 m/s, got ${sports.speed}`);
    assert.ok(sports.wheelSpin < -1, 'expected wheels spun forward');

    // Apply left steering
    input.steerLeft = true;
    for (let i = 0; i < 12; i++) {
      stepPlayerVehiclePhysics(sports, input, 0.04, CITY_LAYOUT);
    }
    assert.ok(sports.steerAngle > 0.2, 'expected front wheels steered left');
    assert.ok(sports.yaw > 0.1, 'expected vehicle turned left');

    // Brake to stop then reverse
    input.accelerate = false;
    input.steerLeft = false;
    input.brakeReverse = true;
    for (let i = 0; i < 80; i++) {
      stepPlayerVehiclePhysics(sports, input, 0.04, CITY_LAYOUT);
    }
    assert.ok(sports.speed < -2, `expected reverse speed < -2, got ${sports.speed}`);
  });

  it('finds nearby vehicle to enter and computes safe exit position clear of buildings', () => {
    const vehicles = createInitialVehicles(CITY_LAYOUT);
    const near = findNearestInteractableVehicle(6.2, 11.4, vehicles);
    assert.ok(near, 'expected nearby vehicle near spawn plaza bay');
    assert.equal(near.id, 'veh_spawn_sports');

    const exitPos = findSafeVehicleExitPos(near, CITY_LAYOUT);
    const col = resolveCircleAABBCollision(exitPos.x, exitPos.z, 0.42, exitPos.y, 1.78, CITY_LAYOUT);
    assert.equal(col.collided, false, 'exit position must not collide with buildings');
  });

  it('detects street garage portals and drives seamlessly along underground B1-B3 parking ramps', () => {
    const portal = findNearestGaragePortal(35.0, 0.14, -25.0, CITY_LAYOUT);
    assert.ok(portal, 'expected Freedom Mall street garage portal nearby');
    assert.equal(portal.buildingId, 'freedom_mall');

    const ent = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'freedom_mall')!;
    const bp = createInteriorBlueprintForEntrance(ent);
    const doors = createInteriorDoorStates(bp);
    assert.ok(bp.vehicleRamps && bp.vehicleRamps.length >= 2, 'expected B1->B2 and B2->B3 vehicle ramps');
    assert.ok(bp.garageGate, 'expected basement exit garageGate');

    // Place vehicle at B1 top approach (maxZ for direction=1) and drive down (-Z, yaw=0) toward B2
    const ramp12 = bp.vehicleRamps![0];
    const vehicles = createInitialVehicles(CITY_LAYOUT);
    const templateCar = vehicles.find((v) => v.kind === 'sedan')!;
    assert.ok(templateCar, 'expected sedan template vehicle');

    const startZ = ramp12.direction === 1 ? ramp12.maxZ - 0.35 : ramp12.minZ + 0.35;
    const testCar = {
      ...templateCar,
      id: 'veh_player_garage_test',
      parkedInteriorBuildingId: 'freedom_mall',
      x: (ramp12.minX + ramp12.maxX) * 0.5,
      y: ramp12.yEnd,
      z: startZ,
      yaw: ramp12.direction === 1 ? 0 : Math.PI,
    };
    const driveDown = createEmptyDrivingInput();
    driveDown.accelerate = true;
    let lastFloor = -1;
    for (let i = 0; i < 45; i++) {
      const step = stepInteriorVehiclePhysics(testCar, driveDown, 0.04, bp, doors);
      lastFloor = step.floorInfo.currentFloor;
    }
    assert.ok(testCar.y < ramp12.yEnd - 1.2, `expected car to descend B1->B2 ramp below ${ramp12.yEnd}, got ${testCar.y}`);
    assert.ok(lastFloor <= -1, `expected basement floor <= -1, got ${lastFloor}`);
  });

  it('spawns jetski, speedboat, and submarine in bay and enforces non-inverted sub dive/ascend', () => {
    const vehicles = createInitialVehicles(CITY_LAYOUT);
    const jetski = vehicles.find((v) => v.kind === 'jetski');
    const speedboat = vehicles.find((v) => v.kind === 'speedboat');
    const sub = vehicles.find((v) => v.kind === 'submarine');
    assert.ok(jetski && speedboat && sub, 'expected marine and submarine vehicles spawned in ocean bay');
    assert.equal(VEHICLE_SPECS.jetski.domain, 'water');
    assert.equal(VEHICLE_SPECS.speedboat.domain, 'water');
    assert.equal(VEHICLE_SPECS.submarine.domain, 'submersible');

    // Accelerate jetski forward and steer left (+yaw)
    const jetInput = createEmptyDrivingInput();
    jetInput.accelerate = true;
    jetInput.steerLeft = true;
    const initialYaw = jetski!.yaw;
    for (let i = 0; i < 20; i++) {
      stepPlayerVehiclePhysics(jetski!, jetInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(jetski!.speed > 4, `expected jetski thrust > 4, got ${jetski!.speed}`);
    assert.ok(jetski!.yaw > initialYaw + 0.05, 'expected non-inverted left rudder turn (+yaw)');

    // Submarine dive (-Y, negative pitch) vs ascend (+Y, positive pitch)
    const subStartY = sub!.y;
    const diveInput = createEmptyDrivingInput();
    diveInput.dive = true;
    diveInput.accelerate = true;
    for (let i = 0; i < 45; i++) {
      stepPlayerVehiclePhysics(sub!, diveInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(sub!.y < subStartY - 1.5, `expected submarine to submerge below ${subStartY}, got ${sub!.y}`);
    assert.ok((sub!.pitch ?? 0) < 0, `expected nose-down pitch (< 0) when diving, got ${sub!.pitch}`);

    // Exiting underwater submarine leaves player safely suspended at dive depth in ocean water
    const subExit = findSafeVehicleExitPos(sub!, CITY_LAYOUT);
    assert.ok(subExit.y < -2.0 && subExit.y >= -13.5, `expected underwater exit depth, got ${subExit.y}`);

    const deepY = sub!.y;
    const ascendInput = createEmptyDrivingInput();
    ascendInput.ascend = true;
    ascendInput.accelerate = true;
    for (let i = 0; i < 30; i++) {
      stepPlayerVehiclePhysics(sub!, ascendInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(sub!.y > deepY + 0.5, `expected submarine to surface (+Y), got ${sub!.y} from ${deepY}`);
    assert.ok((sub!.pitch ?? 0) > 0, `expected nose-up pitch (> 0) when ascending, got ${sub!.pitch}`);
  });

  it('spawns helicopters atop skyscraper helipads, flies in 3D, and lands/exits safely on rooftops', () => {
    const vehicles = createInitialVehicles(CITY_LAYOUT);
    const towerHeli = vehicles.find((v) => v.id === 'veh_heli_freedom_tower');
    assert.ok(towerHeli, 'expected helicopter spawned on Liberty Tower rooftop helipad');
    assert.equal(towerHeli.kind, 'helicopter');
    assert.equal(VEHICLE_SPECS.helicopter.domain, 'air');
    assert.ok(towerHeli.y > 70, `expected rooftop helicopter altitude > 70m, got ${towerHeli.y}`);

    const padX = towerHeli.x;
    const padZ = towerHeli.z;
    const startY = towerHeli.y;
    const flyInput = createEmptyDrivingInput();
    flyInput.ascend = true;
    flyInput.accelerate = true;
    flyInput.steerLeft = true;
    for (let i = 0; i < 30; i++) {
      stepPlayerVehiclePhysics(towerHeli, flyInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(towerHeli.y > startY + 6, `expected helicopter climb above ${startY}, got ${towerHeli.y}`);
    assert.ok(towerHeli.speed > 8, `expected forward flight speed > 8 m/s, got ${towerHeli.speed}`);
    assert.ok((towerHeli.rotorSpin ?? 0) > 10, 'expected main rotor spun up during flight');

    // Hover & descend back onto rooftop pad cleanly
    const freedomRoof = CITY_LAYOUT.rooftops.find((r) => r.buildingId === 'freedom_tower')!;
    towerHeli.x = padX;
    towerHeli.z = padZ;
    towerHeli.y = freedomRoof.y + 4;
    towerHeli.speed = 0;
    const landInput = createEmptyDrivingInput();
    landInput.dive = true;
    for (let i = 0; i < 35; i++) {
      stepPlayerVehiclePhysics(towerHeli, landInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(
      Math.abs(towerHeli.y - freedomRoof.y) < 0.25,
      `expected helicopter to land on rooftop ${freedomRoof.y}, got ${towerHeli.y}`,
    );

    const roofExit = findSafeVehicleExitPos(towerHeli, CITY_LAYOUT);
    assert.ok(
      Math.abs(roofExit.y - freedomRoof.y) < 0.25,
      `expected safe helicopter exit at rooftop height ${freedomRoof.y}, got ${roofExit.y}`,
    );
  });

  it('spawns military base helicopter + vehicles and lets runway airplanes accelerate, take off, fly, and land', () => {
    const vehicles = createInitialVehicles(CITY_LAYOUT);
    const baseHeli = vehicles.find((v) => v.id === 'veh_heli_mil_base');
    const milTank = vehicles.find((v) => v.id === 'veh_mil_tank');
    const cessna = vehicles.find((v) => v.id === 'veh_rwy_lby_cessna');
    const jet = vehicles.find((v) => v.id === 'veh_rwy_lby_jet');
    assert.ok(baseHeli && milTank && cessna && jet, 'expected military helicopter, tank, and runway planes');
    assert.equal(VEHICLE_SPECS.prop_plane.airSubtype, 'airplane');
    assert.equal(VEHICLE_SPECS.fighter_jet.airSubtype, 'airplane');

    const startY = cessna.y;
    const rollInput = createEmptyDrivingInput();
    rollInput.accelerate = true;
    for (let i = 0; i < 30; i++) {
      stepPlayerVehiclePhysics(cessna, rollInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(cessna.speed > 13, `expected runway takeoff roll > 13 m/s, got ${cessna.speed}`);

    const climbInput = createEmptyDrivingInput();
    climbInput.accelerate = true;
    climbInput.ascend = true;
    climbInput.steerLeft = true;
    for (let i = 0; i < 35; i++) {
      stepPlayerVehiclePhysics(cessna, climbInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(cessna.y > startY + 8, `expected airplane climb above ${startY}, got ${cessna.y}`);
    assert.equal(cessna.airborne, true);
    assert.ok((cessna.pitch ?? 0) > 0.05, 'expected positive climb pitch on takeoff');
    assert.ok(cessna.leanAngle > 0.1, 'expected bank roll during turn');

    // Dive back down toward runway and confirm safe landing & exit
    const descendInput = createEmptyDrivingInput();
    descendInput.dive = true;
    for (let i = 0; i < 60; i++) {
      stepPlayerVehiclePhysics(cessna, descendInput, 0.04, CITY_LAYOUT);
    }
    assert.ok(cessna.y <= startY + 1.0, `expected airplane descent near ground ${startY}, got ${cessna.y}`);
  });
});

