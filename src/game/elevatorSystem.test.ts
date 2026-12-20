import assert from 'node:assert/strict';
import test from 'node:test';
import {
  callElevatorToFloor,
  canExitElevatorCabin,
  createElevatorRuntimeState,
  formatFloorCode,
  formatFloorLabel,
  isPointInElevatorCabin,
  selectElevatorFloor,
  stepElevatorRuntime,
} from './elevatorSystem';
import type { InteriorElevator } from './types';

function makeTowerElevator(): InteriorElevator {
  const floors = [];
  for (let b = -3; b <= -1; b++) {
    floors.push({
      floorNumber: b,
      y: Number((b * 3.6).toFixed(2)),
      label: `B${Math.abs(b)} · Parking`,
      exitX: -1.8,
      exitZ: -3.9,
      exitYaw: Math.PI,
    });
  }
  for (let f = 1; f <= 22; f++) {
    floors.push({
      floorNumber: f,
      y: Number(((f - 1) * 3.6).toFixed(2)),
      label: f === 22 ? 'Floor 22 · Rooftop' : `Floor ${f}`,
      exitX: -1.8,
      exitZ: -3.9,
      exitYaw: Math.PI,
    });
  }
  return {
    id: 'city_tower_elev',
    x: -1.8,
    z: -6.0,
    width: 2.5,
    depth: 2.2,
    floors,
  };
}

test('elevator calls to floor, opens doors, closes doors, travels physically to Floor 22 Rooftop, and unlocks exit', () => {
  const el = makeTowerElevator();
  const state = createElevatorRuntimeState(el, 1);

  assert.equal(state.currentFloor, 1);
  assert.equal(canExitElevatorCabin(state), false);

  // Call at Floor 1 -> opens doors smoothly
  callElevatorToFloor(state, 1, el.floors);
  assert.equal(state.doorState, 'opening');
  for (let i = 0; i < 20; i++) {
    stepElevatorRuntime(state, 0.05, el.floors);
  }
  assert.equal(state.doorState, 'open');
  assert.equal(canExitElevatorCabin(state), true);

  // Select Floor 22 (Rooftop) -> closes doors, starts moving upward continuously
  selectElevatorFloor(state, 22, el.floors);
  assert.equal(state.doorState, 'closing');

  let movedUp = false;
  let closedMidFlight = false;
  let arrived = false;
  for (let i = 0; i < 400; i++) {
    const ev = stepElevatorRuntime(state, 0.05, el.floors);
    if (state.moving) {
      movedUp = true;
      assert.equal(canExitElevatorCabin(state), false, 'Cannot exit cabin while elevator is moving');
      closedMidFlight = state.doorProgress === 0;
    }
    if (ev.arrivedFloor === 22) {
      arrived = true;
    }
    if (arrived && state.doorState === 'open') break;
  }

  assert.equal(movedUp, true);
  assert.equal(closedMidFlight, true);
  assert.equal(arrived, true);
  assert.equal(state.currentFloor, 22);
  assert.ok(Math.abs(state.currentY - 75.6) < 0.01);
  assert.equal(canExitElevatorCabin(state), true);
  assert.equal(isPointInElevatorCabin(-1.8, 75.6, -6.0, el, state.currentY), true);
  assert.equal(isPointInElevatorCabin(-1.8, 75.6, -3.5, el, state.currentY), false);
});

test('elevator descends smoothly to B3 (-10.8m) and returns cleanly to Floor 1', () => {
  assert.equal(formatFloorCode(-3), 'B3');
  assert.equal(formatFloorCode(38), 'F38');
  assert.equal(formatFloorLabel(-2), 'Basement 2');
  assert.equal(formatFloorLabel(14), 'Floor 14');

  const el = makeTowerElevator();
  const state = createElevatorRuntimeState(el, 1);
  callElevatorToFloor(state, 1, el.floors);
  for (let i = 0; i < 20; i++) stepElevatorRuntime(state, 0.05, el.floors);

  selectElevatorFloor(state, -3, el.floors);
  let arrivedB3 = false;
  for (let i = 0; i < 200; i++) {
    const ev = stepElevatorRuntime(state, 0.05, el.floors);
    if (ev.arrivedFloor === -3) arrivedB3 = true;
    if (arrivedB3 && state.doorState === 'open') break;
  }
  assert.equal(arrivedB3, true);
  assert.equal(state.currentFloor, -3);
  assert.ok(Math.abs(state.currentY - -10.8) < 0.01);
  assert.equal(isPointInElevatorCabin(-1.8, -10.8, -6.0, el, state.currentY), true);

  selectElevatorFloor(state, 1, el.floors);
  let arrivedF1 = false;
  for (let i = 0; i < 200; i++) {
    const ev = stepElevatorRuntime(state, 0.05, el.floors);
    if (ev.arrivedFloor === 1) arrivedF1 = true;
    if (arrivedF1 && state.doorState === 'open') break;
  }
  assert.equal(arrivedF1, true);
  assert.equal(state.currentFloor, 1);
  assert.ok(Math.abs(state.currentY) < 0.01);
});

test('megatall express elevator climbs 28 stories (108m) smoothly in under 10 seconds', () => {
  const floors = [];
  for (let f = 1; f <= 28; f++) {
    floors.push({
      floorNumber: f,
      y: Number(((f - 1) * 4.0).toFixed(2)),
      label: `Floor ${f}`,
      exitX: -2.0,
      exitZ: -4.6,
      exitYaw: Math.PI,
    });
  }
  const el: InteriorElevator = {
    id: 'city_tower_elev',
    x: -2.0,
    z: -7.2,
    width: 2.8,
    depth: 2.4,
    floors,
  };
  const state = createElevatorRuntimeState(el, 1);
  callElevatorToFloor(state, 1, el.floors);
  for (let i = 0; i < 16; i++) {
    stepElevatorRuntime(state, 0.05, el.floors);
  }
  selectElevatorFloor(state, 28, el.floors);

  let steps = 0;
  let arrived = false;
  for (let i = 0; i < 200; i++) {
    steps++;
    const ev = stepElevatorRuntime(state, 0.05, el.floors);
    if (ev.arrivedFloor === 28) arrived = true;
    if (arrived && state.doorState === 'open') break;
  }

  assert.equal(arrived, true, 'Express elevator should arrive at Floor 28');
  assert.ok(steps * 0.05 <= 10.0, `Express climb took ${steps * 0.05}s, expected <= 10s`);
  assert.ok(Math.abs(state.currentY - 108) < 0.01);
});

import {
  applyElevatorDoorSensor,
  ELEVATOR_DOOR_HOLD_SECONDS,
} from './elevatorSystem';

test('universal elevator door sensor opens doors automatically, prevents closing under 10s, and re-opens on doorway detection', () => {
  assert.equal(ELEVATOR_DOOR_HOLD_SECONDS, 10.0);

  const el = makeTowerElevator();
  const state = createElevatorRuntimeState(el, 1);
  const doorFrontZ = el.z + el.depth * 0.5;

  // 1. Approaching landing on Floor 1 automatically triggers door opening via sensor
  applyElevatorDoorSensor(state, el, [{ x: el.x, y: 0, z: doorFrontZ + 1.8 }]);
  assert.equal(state.sensorActive, true);
  assert.equal(state.doorState, 'opening');

  for (let i = 0; i < 20; i++) {
    stepElevatorRuntime(state, 0.05, el.floors);
  }
  assert.equal(state.doorState, 'open');
  assert.equal(state.doorProgress, 1);

  // 2. After stepping away from sensor, doors stay completely open for >= 10 seconds (do NOT close early!)
  for (let i = 0; i < 190; i++) {
    applyElevatorDoorSensor(state, el, [{ x: el.x + 8, y: 0, z: doorFrontZ + 8 }]);
    stepElevatorRuntime(state, 0.05, el.floors);
  }
  // 190 * 0.05s = 9.5s -> doors MUST still be open!
  assert.equal(state.doorState, 'open');
  assert.equal(state.doorProgress, 1);

  // Advance past 10.0s total -> doors now begin closing smoothly
  for (let i = 0; i < 25; i++) {
    applyElevatorDoorSensor(state, el, [{ x: el.x + 8, y: 0, z: doorFrontZ + 8 }]);
    stepElevatorRuntime(state, 0.05, el.floors);
  }
  assert.ok(state.doorState === 'closing' || state.doorState === 'closed');

  // 3. Stepping into doorway light-curtain while closing immediately re-opens & holds another 10s
  if (state.doorState === 'closed') {
    applyElevatorDoorSensor(state, el, [{ x: el.x, y: 0, z: doorFrontZ + 0.1 }]);
  } else {
    applyElevatorDoorSensor(state, el, [{ x: el.x, y: 0, z: doorFrontZ + 0.1 }]);
  }
  assert.equal(state.doorState, 'opening');
  assert.equal(state.holdTimer, 10.0);

  // 4. Approaching idle closed elevator from Floor 5 automatically calls cabin to Floor 5
  const state2 = createElevatorRuntimeState(el, 1);
  applyElevatorDoorSensor(state2, el, [
    { x: el.x, y: el.floors.find((f) => f.floorNumber === 5)!.y, z: doorFrontZ + 1.2 },
  ]);
  assert.equal(state2.sensorActive, true);
  assert.equal(state2.targetFloor, 5);
});



