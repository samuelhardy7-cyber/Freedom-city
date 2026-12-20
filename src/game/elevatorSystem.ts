import type { InteriorElevator, InteriorElevatorFloor } from './types.ts';

export type ElevatorDoorState = 'closed' | 'opening' | 'open' | 'closing';

export interface ElevatorRuntimeState {
  elevatorId: string;
  currentY: number;
  currentFloor: number;
  targetFloor: number | null;
  targetQueue: number[];
  direction: -1 | 0 | 1;
  doorState: ElevatorDoorState;
  doorProgress: number; // 0 = fully closed, 1 = fully open
  holdTimer: number;
  moving: boolean;
  passengerIds: string[];
  lastUpdatedAt: number;
  sensorActive: boolean;
  sensorFloor: number | null;
}

export interface ElevatorSensorEntity {
  x: number;
  y: number;
  z: number;
}

export interface ElevatorDoorSensorReading {
  doorwayBlocked: boolean;
  approachCurrentFloor: boolean;
  autoCallFloor: number | null;
  sensorFloor: number | null;
}

export interface ElevatorStepEvents {
  arrivedFloor: number | null;
  doorsOpened: boolean;
  doorsClosed: boolean;
  deltaY: number;
}

const DOOR_SPEED = 1.9; // ~0.53s open/close
export const ELEVATOR_DOOR_HOLD_SECONDS = 10.0;
const ELEVATOR_CRUISE_SPEED = 6.2; // m/s (climbs 75.6m tower in ~12.5s smoothly)

export function formatFloorCode(floorNumber: number): string {
  return floorNumber < 0 ? `B${Math.abs(floorNumber)}` : `F${floorNumber}`;
}

export function formatFloorLabel(floorNumber: number): string {
  return floorNumber < 0 ? `Basement ${Math.abs(floorNumber)}` : `Floor ${floorNumber}`;
}

export function createElevatorRuntimeState(
  elevator: InteriorElevator,
  initialFloor = 1,
  now = Date.now(),
): ElevatorRuntimeState {
  const fl =
    elevator.floors.find((f) => f.floorNumber === initialFloor) ||
    elevator.floors[0];
  return {
    elevatorId: elevator.id,
    currentY: fl ? fl.y : 0,
    currentFloor: fl ? fl.floorNumber : initialFloor,
    targetFloor: null,
    targetQueue: [],
    direction: 0,
    doorState: 'closed',
    doorProgress: 0,
    holdTimer: 0,
    moving: false,
    passengerIds: [],
    lastUpdatedAt: now,
    sensorActive: false,
    sensorFloor: null,
  };
}

function getFloorSpec(
  floors: InteriorElevatorFloor[],
  floorNum: number,
): InteriorElevatorFloor | undefined {
  return floors.find((f) => f.floorNumber === floorNum);
}

function resolveNearestFloorNumber(
  y: number,
  floors: InteriorElevatorFloor[],
): number {
  let bestFloor = floors[0]?.floorNumber ?? 1;
  let bestDist = Infinity;
  for (let i = 0; i < floors.length; i++) {
    const d = Math.abs(floors[i].y - y);
    if (d < bestDist) {
      bestDist = d;
      bestFloor = floors[i].floorNumber;
    }
  }
  return bestFloor;
}

export function evaluateElevatorDoorSensor(
  elevator: InteriorElevator,
  state: ElevatorRuntimeState,
  entities: ElevatorSensorEntity[],
): ElevatorDoorSensorReading {
  const doorFrontZ = elevator.z + elevator.depth * 0.5;
  const thresholdHalfW = elevator.width * 0.5 + 0.35;
  const lobbyHalfW = elevator.width * 0.5 + 0.9;

  let doorwayBlocked = false;
  let approachCurrentFloor = false;
  let autoCallFloor: number | null = null;
  let bestCallDist = Infinity;

  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const dx = Math.abs(ent.x - elevator.x);
    if (dx > lobbyHalfW) continue;

    // Match entity to nearest floor spec within floor height tolerance
    let matchedFloor: InteriorElevatorFloor | null = null;
    let bestYDiff = Infinity;
    for (let f = 0; f < elevator.floors.length; f++) {
      const fl = elevator.floors[f];
      const yDiff = Math.abs(ent.y - fl.y);
      if (yDiff <= 1.65 && yDiff < bestYDiff) {
        bestYDiff = yDiff;
        matchedFloor = fl;
      }
    }
    if (!matchedFloor) continue;

    const inDoorThreshold =
      dx <= thresholdHalfW && ent.z >= doorFrontZ - 0.7 && ent.z <= doorFrontZ + 1.45;
    const inLobbyApproach =
      dx <= lobbyHalfW && ent.z >= doorFrontZ - 0.25 && ent.z <= doorFrontZ + 2.9;

    if (matchedFloor.floorNumber === state.currentFloor && !state.moving) {
      if (inDoorThreshold) doorwayBlocked = true;
      if (inLobbyApproach) approachCurrentFloor = true;
    } else if (
      dx <= thresholdHalfW + 0.35 &&
      ent.z >= doorFrontZ - 0.15 &&
      ent.z <= doorFrontZ + 2.4
    ) {
      const dist = Math.hypot(ent.x - elevator.x, ent.z - (doorFrontZ + 0.9));
      if (dist < bestCallDist) {
        bestCallDist = dist;
        autoCallFloor = matchedFloor.floorNumber;
      }
    }
  }

  return {
    doorwayBlocked,
    approachCurrentFloor,
    autoCallFloor,
    sensorFloor:
      doorwayBlocked || approachCurrentFloor ? state.currentFloor : autoCallFloor,
  };
}

export function applyElevatorDoorSensor(
  state: ElevatorRuntimeState,
  elevator: InteriorElevator,
  entities: ElevatorSensorEntity[],
  now = Date.now(),
): ElevatorDoorSensorReading {
  const reading = evaluateElevatorDoorSensor(elevator, state, entities);
  state.sensorActive =
    reading.doorwayBlocked ||
    reading.approachCurrentFloor ||
    reading.autoCallFloor !== null;
  state.sensorFloor = reading.sensorFloor;

  if (!state.moving) {
    if (reading.doorwayBlocked) {
      // Light-curtain safety sensor: keep open or reverse closing doors immediately
      if (state.doorState === 'closed' || state.doorState === 'closing') {
        state.doorState = 'opening';
      }
      state.holdTimer = ELEVATOR_DOOR_HOLD_SECONDS;
      state.lastUpdatedAt = now;
    } else if (reading.approachCurrentFloor && state.targetFloor === null) {
      // Automatic proximity arrival sensor on same floor
      if (state.doorState === 'closed' || state.doorState === 'closing') {
        state.doorState = 'opening';
      }
      if (state.doorState === 'open' || state.doorState === 'opening') {
        state.holdTimer = ELEVATOR_DOOR_HOLD_SECONDS;
      }
      state.lastUpdatedAt = now;
    } else if (
      reading.autoCallFloor !== null &&
      state.targetFloor === null &&
      state.doorState === 'closed'
    ) {
      // Auto-summon idle elevator when approaching landing sensor on another floor
      callElevatorToFloor(state, reading.autoCallFloor, elevator.floors, now);
    }
  }

  return reading;
}

export function callElevatorToFloor(
  state: ElevatorRuntimeState,
  requestedFloor: number,
  floors: InteriorElevatorFloor[],
  now = Date.now(),
): ElevatorRuntimeState {
  const spec = getFloorSpec(floors, requestedFloor);
  if (!spec) return state;

  state.lastUpdatedAt = now;

  // Already stopped at requested floor -> open/hold doors for full 10 seconds
  if (!state.moving && Math.abs(state.currentY - spec.y) < 0.08) {
    state.currentFloor = requestedFloor;
    if (state.doorState === 'closed' || state.doorState === 'closing') {
      state.doorState = 'opening';
    } else if (state.doorState === 'open') {
      state.holdTimer = ELEVATOR_DOOR_HOLD_SECONDS;
    }
    return state;
  }

  if (
    state.targetFloor !== requestedFloor &&
    !state.targetQueue.includes(requestedFloor)
  ) {
    state.targetQueue.push(requestedFloor);
  }

  if (state.targetFloor === null) {
    state.targetFloor = state.targetQueue.shift() ?? null;
  }

  return state;
}

export function selectElevatorFloor(
  state: ElevatorRuntimeState,
  destinationFloor: number,
  floors: InteriorElevatorFloor[],
  now = Date.now(),
): ElevatorRuntimeState {
  const spec = getFloorSpec(floors, destinationFloor);
  if (!spec) return state;

  state.lastUpdatedAt = now;

  if (!state.moving && Math.abs(state.currentY - spec.y) < 0.08) {
    if (state.doorState === 'closed' || state.doorState === 'closing') {
      state.doorState = 'opening';
    } else if (state.doorState === 'open') {
      state.holdTimer = ELEVATOR_DOOR_HOLD_SECONDS;
    }
    return state;
  }

  state.targetFloor = destinationFloor;
  state.targetQueue = state.targetQueue.filter((f) => f !== destinationFloor);
  if (state.doorState === 'open' || state.doorState === 'opening') {
    state.doorState = 'closing';
    state.holdTimer = 0;
  }
  return state;
}

export function stepElevatorRuntime(
  state: ElevatorRuntimeState,
  rawDt: number,
  floors: InteriorElevatorFloor[],
  now = Date.now(),
): ElevatorStepEvents {
  const dt = Math.min(Math.max(rawDt, 0.001), 0.1);
  const events: ElevatorStepEvents = {
    arrivedFloor: null,
    doorsOpened: false,
    doorsClosed: false,
    deltaY: 0,
  };

  if (floors.length === 0) return events;

  // Ensure a queued floor becomes active target
  if (state.targetFloor === null && state.targetQueue.length > 0) {
    state.targetFloor = state.targetQueue.shift() ?? null;
  }

  // 1. Door opening / holding / closing state machine
  if (!state.moving) {
    if (state.doorState === 'opening') {
      state.doorProgress = Math.min(1, state.doorProgress + DOOR_SPEED * dt);
      if (state.doorProgress >= 1) {
        state.doorState = 'open';
        state.holdTimer = ELEVATOR_DOOR_HOLD_SECONDS;
        events.doorsOpened = true;
      }
      state.lastUpdatedAt = now;
      return events;
    }

    if (state.doorState === 'open') {
      state.holdTimer = Math.max(0, state.holdTimer - dt);
      if (state.holdTimer <= 0) {
        state.doorState = 'closing';
      }
      state.lastUpdatedAt = now;
      return events;
    }

    if (state.doorState === 'closing') {
      state.doorProgress = Math.max(0, state.doorProgress - DOOR_SPEED * dt);
      if (state.doorProgress <= 0) {
        state.doorState = 'closed';
        events.doorsClosed = true;
        if (state.targetFloor !== null) {
          const targetSpec = getFloorSpec(floors, state.targetFloor);
          if (targetSpec && Math.abs(targetSpec.y - state.currentY) > 0.05) {
            state.moving = true;
            state.direction = targetSpec.y > state.currentY ? 1 : -1;
          } else {
            state.targetFloor = null;
          }
        }
      }
      state.lastUpdatedAt = now;
      return events;
    }

    // Idle with closed doors and a pending targetFloor -> start moving immediately
    if (state.doorState === 'closed' && state.targetFloor !== null) {
      const targetSpec = getFloorSpec(floors, state.targetFloor);
      if (targetSpec && Math.abs(targetSpec.y - state.currentY) > 0.05) {
        state.moving = true;
        state.direction = targetSpec.y > state.currentY ? 1 : -1;
      } else {
        state.targetFloor = null;
        state.doorState = 'opening';
      }
    }
    return events;
  }

  // 2. Smooth vertical cabin travel toward targetFloor
  const targetSpec =
    state.targetFloor !== null ? getFloorSpec(floors, state.targetFloor) : undefined;
  if (!targetSpec) {
    state.moving = false;
    state.direction = 0;
    return events;
  }

  const diff = targetSpec.y - state.currentY;
  const absDiff = Math.abs(diff);

  if (absDiff <= 0.02) {
    events.deltaY = diff;
    state.currentY = targetSpec.y;
    state.currentFloor = targetSpec.floorNumber;
    state.moving = false;
    state.direction = 0;
    state.targetFloor = null;
    state.doorState = 'opening';
    events.arrivedFloor = targetSpec.floorNumber;
    state.lastUpdatedAt = now;
    return events;
  }

  // Dynamic express speed for deep/tall shafts (>=40m vertical span, e.g. B10 Oceanarium & megatall towers)
  let minY = floors[0].y;
  let maxY = floors[0].y;
  for (let i = 1; i < floors.length; i++) {
    if (floors[i].y < minY) minY = floors[i].y;
    if (floors[i].y > maxY) maxY = floors[i].y;
  }
  const span = maxY - minY;
  const cruiseSpeed =
    span >= 40 ? Math.min(20, Math.max(ELEVATOR_CRUISE_SPEED, span * 0.22)) : ELEVATOR_CRUISE_SPEED;
  const easeDist = Math.max(2.4, cruiseSpeed * 0.35);

  // Smooth ease near destination while keeping brisk express cruise speed across megatall shafts
  const speedScale = absDiff < easeDist ? Math.max(0.28, absDiff / easeDist) : 1.0;
  const maxStep = cruiseSpeed * speedScale * dt;
  const step = Math.sign(diff) * Math.min(absDiff, maxStep);
  state.currentY += step;
  events.deltaY = step;
  state.direction = diff > 0 ? 1 : -1;
  state.currentFloor = resolveNearestFloorNumber(state.currentY, floors);
  state.lastUpdatedAt = now;

  if (Math.abs(targetSpec.y - state.currentY) <= 0.025) {
    events.deltaY += targetSpec.y - state.currentY;
    state.currentY = targetSpec.y;
    state.currentFloor = targetSpec.floorNumber;
    state.moving = false;
    state.direction = 0;
    state.targetFloor = null;
    state.doorState = 'opening';
    events.arrivedFloor = targetSpec.floorNumber;
  }

  return events;
}

export function canExitElevatorCabin(state: ElevatorRuntimeState): boolean {
  return !state.moving && state.doorProgress >= 0.72;
}

export function isPointInElevatorCabin(
  x: number,
  y: number,
  z: number,
  elevator: InteriorElevator,
  cabinY: number,
  margin = 0.05,
): boolean {
  const halfW = elevator.width * 0.5 + margin;
  const halfD = elevator.depth * 0.5 + margin;
  return (
    Math.abs(x - elevator.x) <= halfW &&
    Math.abs(z - elevator.z) <= halfD &&
    Math.abs(y - cabinY) <= 1.6
  );
}
