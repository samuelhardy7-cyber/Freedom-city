import type { ElevatorRuntimeState } from './elevatorSystem';
import {
  getInteriorFloorAndCeilingAt,
  resolveInteriorCollision,
  type FloorCeilingInfo,
} from './interiorSystem';
import { dampValue } from './playerPhysics';
import { getUpgradedVehicleSpec } from './progressionSystem';
import type {
  CityLayout,
  DrivingInputState,
  GaragePortalSpec,
  InteriorBlueprint,
  InteriorDoorState,
  VehicleState,
  VehicleUpgradeLevels,
} from './types';
import { resolveSpaceCityCollision } from './spaceCity';
import { VEHICLE_SPECS } from './vehicleData';
import { resolveEarthCoreCollision } from './baliEarthCore';
import { resolveUndergroundCityCollision } from './undergroundCity';
import { resolveUnderwaterCityCollision, UNDERWATER_CITY_BOUNDS } from './underwaterCity';
import {
  CITY_LAYOUT,
  getGroundHeightAt,
  getWaterInfoAt,
  isOverDryLand,
  resolveCircleAABBCollision,
  WATER_SURFACE_Y,
} from './worldData';

export const VEHICLE_INTERACT_RANGE = 4.6;

export function createEmptyDrivingInput(): DrivingInputState {
  return {
    accelerate: false,
    brakeReverse: false,
    steerLeft: false,
    steerRight: false,
    handbrake: false,
    ascend: false,
    dive: false,
  };
}

/**
 * Dual-circle collision for vehicles against static world colliders (buildings, houses, props, containers).
 * Motorcycles & jet skis use a single compact circle; 4-wheel vehicles/boats/subs use front + rear axle circles.
 */
export function resolveVehicleWorldCollision(
  vehicle: VehicleState,
  layout: CityLayout = CITY_LAYOUT,
): { collided: boolean; impactSpeed: number } {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const fwdX = -Math.sin(vehicle.yaw);
  const fwdZ = -Math.cos(vehicle.yaw);

  const isAir = spec.domain === 'air';
  const isCompact = spec.isMotorcycle || vehicle.kind === 'jetski' || isAir;
  const circleRadius = isAir ? 1.48 : isCompact ? spec.width * 0.55 : spec.width * 0.48;
  const axleOffset = isCompact ? 0 : Math.max(0.4, spec.length * 0.5 - circleRadius);

  let totalHitNormalX = 0;
  let totalHitNormalZ = 0;
  let collided = false;

  const offsets = isCompact ? [0] : [axleOffset, -axleOffset];

  for (const off of offsets) {
    const cx = vehicle.x + fwdX * off;
    const cz = vehicle.z + fwdZ * off;
    const res = resolveCircleAABBCollision(cx, cz, circleRadius, vehicle.y, 1.85, layout);
    if (res.collided) {
      collided = true;
      const dx = res.x - cx;
      const dz = res.z - cz;
      const pushMag = Math.hypot(dx, dz);
      vehicle.x += dx;
      vehicle.z += dz;
      if (pushMag > 1e-5) {
        totalHitNormalX += dx / pushMag;
        totalHitNormalZ += dz / pushMag;
      }
    }
  }

  // Enforce strict realm perimeter containment on vehicle hull center
  if (vehicle.y >= 380) {
    const hullPad = Math.max(circleRadius, spec.length * 0.45);
    const spaceEdge = resolveSpaceCityCollision(vehicle.x, vehicle.y, vehicle.z, hullPad);
    if (spaceEdge.collided) {
      collided = true;
      const dx = spaceEdge.x - vehicle.x;
      const dz = spaceEdge.z - vehicle.z;
      const mag = Math.hypot(dx, dz);
      vehicle.x = spaceEdge.x;
      vehicle.z = spaceEdge.z;
      if (mag > 1e-5) {
        totalHitNormalX += dx / mag;
        totalHitNormalZ += dz / mag;
      }
    }
  } else if (vehicle.y <= -290) {
    const hullPad = Math.max(circleRadius, spec.length * 0.45);
    const coreEdge = resolveEarthCoreCollision(vehicle.x, vehicle.y, vehicle.z, hullPad);
    if (coreEdge.collided) {
      collided = true;
      const dx = coreEdge.x - vehicle.x;
      const dz = coreEdge.z - vehicle.z;
      const mag = Math.hypot(dx, dz);
      vehicle.x = coreEdge.x;
      vehicle.z = coreEdge.z;
      if (mag > 1e-5) {
        totalHitNormalX += dx / mag;
        totalHitNormalZ += dz / mag;
      }
    }
  } else if (vehicle.y <= -185) {
    const hullPad = Math.max(circleRadius, spec.length * 0.45);
    const aquaEdge = resolveUnderwaterCityCollision(vehicle.x, vehicle.y, vehicle.z, hullPad);
    if (aquaEdge.collided) {
      collided = true;
      const dx = aquaEdge.x - vehicle.x;
      const dz = aquaEdge.z - vehicle.z;
      const mag = Math.hypot(dx, dz);
      vehicle.x = aquaEdge.x;
      vehicle.z = aquaEdge.z;
      if (mag > 1e-5) {
        totalHitNormalX += dx / mag;
        totalHitNormalZ += dz / mag;
      }
    }
  } else if (vehicle.y <= -120) {
    const hullPad = Math.max(circleRadius, spec.length * 0.45);
    const ugEdge = resolveUndergroundCityCollision(vehicle.x, vehicle.y, vehicle.z, hullPad);
    if (ugEdge.collided) {
      collided = true;
      const dx = ugEdge.x - vehicle.x;
      const dz = ugEdge.z - vehicle.z;
      const mag = Math.hypot(dx, dz);
      vehicle.x = ugEdge.x;
      vehicle.z = ugEdge.z;
      if (mag > 1e-5) {
        totalHitNormalX += dx / mag;
        totalHitNormalZ += dz / mag;
      }
    }
  }

  let impactSpeed = 0;
  if (collided) {
    const nMag = Math.hypot(totalHitNormalX, totalHitNormalZ);
    if (nMag > 1e-4) {
      const nx = totalHitNormalX / nMag;
      const nz = totalHitNormalZ / nMag;
      const velDotNormal = fwdX * vehicle.speed * nx + fwdZ * vehicle.speed * nz;
      if (velDotNormal < 0) {
        impactSpeed = -velDotNormal;
        // Slide along walls rather than sticking nose-first
        vehicle.speed *= 0.42;
      }
    } else {
      impactSpeed = Math.abs(vehicle.speed);
      vehicle.speed *= 0.35;
    }
  }

  return { collided, impactSpeed };
}

/**
 * Pairwise vehicle-vs-vehicle collision resolution to prevent vehicles passing through one another.
 */
export function resolveVehiclesPairwise(
  vehicles: VehicleState[],
): Array<{ a: VehicleState; b: VehicleState; impactSpeed: number }> {
  const impacts: Array<{ a: VehicleState; b: VehicleState; impactSpeed: number }> = [];

  for (let i = 0; i < vehicles.length; i++) {
    const a = vehicles[i];
    const specA = VEHICLE_SPECS[a.kind];
    const radA = Math.max(specA.width * 0.52, specA.length * 0.34);

    for (let j = i + 1; j < vehicles.length; j++) {
      const b = vehicles[j];
      if ((a.parkedInteriorBuildingId ?? null) !== (b.parkedInteriorBuildingId ?? null)) continue;
      // Allow vertical clearance between surface boats and deep-diving submarines
      if (Math.abs(a.y - b.y) > 2.2) continue;
      const specB = VEHICLE_SPECS[b.kind];
      const radB = Math.max(specB.width * 0.52, specB.length * 0.34);

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const minDist = radA + radB;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDist * minDist) {
        let nx = 1;
        let nz = 0;
        let dist = 0;
        if (distSq > 1e-6) {
          dist = Math.sqrt(distSq);
          nx = dx / dist;
          nz = dz / dist;
        }
        const overlap = minDist - dist;

        // If one is player-driven and other is stationary parked, push player slightly more; otherwise split 50/50
        const aMovable = a.occupant !== 'none' ? 1 : 0.45;
        const bMovable = b.occupant !== 'none' ? 1 : 0.45;
        const sumW = aMovable + bMovable;
        const shareA = aMovable / sumW;
        const shareB = bMovable / sumW;

        a.x -= nx * overlap * shareA;
        a.z -= nz * overlap * shareA;
        b.x += nx * overlap * shareB;
        b.z += nz * overlap * shareB;

        const vAx = -Math.sin(a.yaw) * a.speed;
        const vAz = -Math.cos(a.yaw) * a.speed;
        const vBx = -Math.sin(b.yaw) * b.speed;
        const vBz = -Math.cos(b.yaw) * b.speed;
        const relAlongNormal = (vAx - vBx) * nx + (vAz - vBz) * nz;

        if (relAlongNormal > 0.5) {
          impacts.push({ a, b, impactSpeed: relAlongNormal });
          a.speed *= 0.62;
          b.speed *= 0.62;
        }
      }
    }
  }

  return impacts;
}

export function getHelicopterSurfaceHeightAt(
  x: number,
  z: number,
  currentY: number,
  layout: CityLayout = CITY_LAYOUT,
): number {
  let bestY = Math.max(WATER_SURFACE_Y + 0.15, getGroundHeightAt(x, z, layout, currentY));

  for (let i = 0; i < layout.rooftops.length; i++) {
    const r = layout.rooftops[i];
    if (
      currentY >= r.y - 1.4 &&
      x >= r.minX - 0.5 &&
      x <= r.maxX + 0.5 &&
      z >= r.minZ - 0.5 &&
      z <= r.maxZ + 0.5
    ) {
      bestY = Math.max(bestY, r.y + (r.hasHelipad ? 0.06 : 0));
    }
  }

  for (let i = 0; i < layout.buildings.length; i++) {
    const b = layout.buildings[i];
    const topY = layout.sidewalkHeight + b.height;
    if (
      currentY >= topY - 1.4 &&
      Math.abs(x - b.x) <= b.width * 0.5 + 0.3 &&
      Math.abs(z - b.z) <= b.depth * 0.5 + 0.3
    ) {
      bestY = Math.max(bestY, topY);
    }
  }

  return bestY;
}

export function stepPlayerVehiclePhysics(
  vehicle: VehicleState,
  input: DrivingInputState,
  rawDt: number,
  layout: CityLayout = CITY_LAYOUT,
  upgrades?: VehicleUpgradeLevels,
  elapsedTime = 0,
): { collided: boolean; impactSpeed: number } {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const spec = getUpgradedVehicleSpec(vehicle.kind, upgrades);
  const isAir = spec.domain === 'air';
  const isWater = spec.domain === 'water';
  const isSub = spec.domain === 'submersible';
  const isMarine = isWater || isSub;

  const prevX = vehicle.x;
  const prevZ = vehicle.z;
  const prevSpeed = vehicle.speed;

  const steerInput = (input.steerLeft ? 1 : 0) - (input.steerRight ? 1 : 0);
  const targetSteerAngle = steerInput * (spec.isMotorcycle || vehicle.kind === 'jetski' ? 0.46 : 0.42);
  vehicle.steerAngle = dampValue(vehicle.steerAngle, targetSteerAngle, 12, dt);

  if (isAir) {
    const isAirplane = spec.airSubtype === 'airplane';
    if (isAirplane) {
      // Fixed-wing airplane controls: runway roll acceleration, takeoff lift above takeoffSpeed,
      // banked turns, level-flight altitude hold, and controlled landing flare.
      const surfaceY = getHelicopterSurfaceHeightAt(vehicle.x, vehicle.z, vehicle.y, layout);
      const onGround = vehicle.y <= surfaceY + 0.35;
      const takeoffSpeed = vehicle.kind === 'fighter_jet' ? 13.0 : 9.0;
      const minCruiseSpeed = vehicle.kind === 'fighter_jet' ? 17.0 : 11.0;

      vehicle.isBraking = false;
      if (input.accelerate && !input.brakeReverse) {
        vehicle.speed = Math.min(spec.maxSpeed, vehicle.speed + spec.accel * dt);
      } else if (input.brakeReverse && !input.accelerate) {
        if (onGround) {
          if (vehicle.speed > 0.6) {
            vehicle.isBraking = true;
            vehicle.speed = Math.max(0, vehicle.speed - spec.brakeDecel * dt);
          } else {
            vehicle.speed = Math.max(-spec.reverseSpeed, vehicle.speed - spec.accel * 0.55 * dt);
          }
        } else {
          // Airbrake slow-down for landing approach
          vehicle.isBraking = true;
          vehicle.speed = Math.max(minCruiseSpeed * 0.72, vehicle.speed - spec.brakeDecel * 0.68 * dt);
        }
      } else if (onGround) {
        vehicle.speed = dampValue(vehicle.speed, 0, 1.4, dt);
        if (Math.abs(vehicle.speed) < 0.06) vehicle.speed = 0;
      } else {
        // Gentle cruise auto-throttle when airborne
        const cruiseTarget = Math.max(minCruiseSpeed, vehicle.speed);
        vehicle.speed = dampValue(vehicle.speed, Math.min(spec.maxSpeed * 0.78, cruiseTarget), 0.35, dt);
      }

      const ascendHeld = Boolean(input.ascend);
      const diveHeld = Boolean(input.dive);
      // Holding Space on runway spools up engines for smooth takeoff
      if (onGround && ascendHeld && vehicle.speed < takeoffSpeed + 2.0) {
        vehicle.speed = Math.min(spec.maxSpeed, vehicle.speed + spec.accel * 0.78 * dt);
      }

      const absSpeed = Math.abs(vehicle.speed);
      if (Math.abs(steerInput) > 0.01) {
        if (onGround) {
          const groundTurn = Math.min(1, absSpeed / 4.5);
          const dirSign = vehicle.speed < -0.25 ? -1 : 1;
          vehicle.yaw += steerInput * dirSign * spec.turnRate * groundTurn * dt;
        } else {
          vehicle.yaw += steerInput * spec.turnRate * 0.88 * dt;
        }
      }

      let targetVy = 0;
      if (onGround) {
        targetVy =
          ascendHeld && vehicle.speed >= takeoffSpeed
            ? vehicle.kind === 'fighter_jet'
              ? 17.5
              : 11.5
            : 0;
      } else {
        const climbRate = vehicle.kind === 'fighter_jet' ? 18.5 : 12.5;
        const diveRate = vehicle.kind === 'fighter_jet' ? -17.0 : -13.0;
        targetVy = ascendHeld && !diveHeld ? climbRate : diveHeld && !ascendHeld ? diveRate : 0;
      }
      vehicle.verticalSpeed = dampValue(vehicle.verticalSpeed ?? 0, targetVy, 4.6, dt);

      const fwdX = -Math.sin(vehicle.yaw);
      const fwdZ = -Math.cos(vehicle.yaw);
      vehicle.x += fwdX * vehicle.speed * dt;
      vehicle.z += fwdZ * vehicle.speed * dt;
      vehicle.y = Math.min(280, vehicle.y + vehicle.verticalSpeed * dt);

      const nextSurfaceY = getHelicopterSurfaceHeightAt(vehicle.x, vehicle.z, vehicle.y, layout);
      if (vehicle.y <= nextSurfaceY) {
        vehicle.y = nextSurfaceY;
        vehicle.verticalSpeed = Math.max(0, vehicle.verticalSpeed);
      }

      const col = resolveVehicleWorldCollision(vehicle, layout);
      const airborne = vehicle.y > nextSurfaceY + 0.35;
      vehicle.airborne = vehicle.y > nextSurfaceY + 3.2;

      const targetPitch = airborne
        ? Math.max(-0.38, Math.min(0.42, (vehicle.verticalSpeed ?? 0) * 0.025))
        : ascendHeld && vehicle.speed > takeoffSpeed * 0.7
          ? 0.08
          : 0;
      const targetBank = airborne ? steerInput * 0.46 : steerInput * 0.04;
      vehicle.pitch = dampValue(vehicle.pitch ?? 0, targetPitch, 6.5, dt);
      vehicle.leanAngle = dampValue(vehicle.leanAngle, targetBank, 6.5, dt);

      if (!airborne) {
        vehicle.wheelSpin -= (vehicle.speed * dt) / Math.max(0.2, spec.wheelRadius);
      }
      const propRate =
        airborne || ascendHeld || Math.abs(vehicle.speed) > 0.5 ? 28.0 : 8.5;
      vehicle.rotorSpin = ((vehicle.rotorSpin ?? 0) + propRate * dt) % (Math.PI * 200);
      return col;
    }

    // Helicopter flight controls: smooth forward/back cyclic thrust, yaw even when hovering,
    // Space = ascend, Q / Shift / Ctrl = descend, auto-hover damping when idle
    vehicle.isBraking = false;
    if (input.accelerate && !input.brakeReverse) {
      vehicle.speed = Math.min(spec.maxSpeed, vehicle.speed + spec.accel * dt);
    } else if (input.brakeReverse && !input.accelerate) {
      vehicle.speed = Math.max(-spec.reverseSpeed, vehicle.speed - spec.accel * 0.85 * dt);
    } else {
      vehicle.speed = dampValue(vehicle.speed, 0, 2.1, dt);
      if (Math.abs(vehicle.speed) < 0.06) vehicle.speed = 0;
    }

    if (Math.abs(steerInput) > 0.01) {
      vehicle.yaw += steerInput * spec.turnRate * dt;
    }

    const ascendHeld = Boolean(input.ascend);
    const diveHeld = Boolean(input.dive);
    const targetVy = ascendHeld && !diveHeld ? 13.5 : diveHeld && !ascendHeld ? -11.5 : 0;
    vehicle.verticalSpeed = dampValue(vehicle.verticalSpeed ?? 0, targetVy, 5.2, dt);

    const fwdX = -Math.sin(vehicle.yaw);
    const fwdZ = -Math.cos(vehicle.yaw);
    vehicle.x += fwdX * vehicle.speed * dt;
    vehicle.z += fwdZ * vehicle.speed * dt;
    vehicle.y = Math.min(260, vehicle.y + vehicle.verticalSpeed * dt);

    const surfaceY = getHelicopterSurfaceHeightAt(vehicle.x, vehicle.z, vehicle.y, layout);
    if (vehicle.y <= surfaceY) {
      vehicle.y = surfaceY;
      vehicle.verticalSpeed = Math.max(0, vehicle.verticalSpeed);
      // Slight ground skid friction when resting on helipad or street
      if (!input.accelerate && !input.brakeReverse) {
        vehicle.speed = dampValue(vehicle.speed, 0, 5.5, dt);
      }
    }

    const col = resolveVehicleWorldCollision(vehicle, layout);
    const airborne = vehicle.y > surfaceY + 0.28;
    vehicle.airborne = airborne;
    const speedRatio = Math.max(-0.4, Math.min(1, vehicle.speed / Math.max(1, spec.maxSpeed)));
    const targetPitch = airborne ? -speedRatio * 0.22 : -speedRatio * 0.04;
    const targetRoll = airborne ? steerInput * 0.26 : steerInput * 0.04;
    vehicle.pitch = dampValue(vehicle.pitch ?? 0, targetPitch, 7, dt);
    vehicle.leanAngle = dampValue(vehicle.leanAngle, targetRoll, 7, dt);

    const rotorRate =
      airborne || ascendHeld || Math.abs(vehicle.speed) > 0.5 ? 24.0 : 9.5;
    vehicle.rotorSpin = ((vehicle.rotorSpin ?? 0) + rotorRate * dt) % (Math.PI * 200);
    return col;
  }

  // Longitudinal acceleration / braking / reverse
  vehicle.isBraking = false;
  if (!isSub && input.handbrake) {
    vehicle.isBraking = true;
    const decel = spec.brakeDecel * 1.25 * dt;
    if (Math.abs(vehicle.speed) <= decel) {
      vehicle.speed = 0;
    } else {
      vehicle.speed -= Math.sign(vehicle.speed) * decel;
    }
  } else if (input.accelerate && !input.brakeReverse) {
    if (vehicle.speed < -0.5) {
      vehicle.isBraking = true;
      vehicle.speed = Math.min(0, vehicle.speed + spec.brakeDecel * dt);
    } else {
      vehicle.speed = Math.min(spec.maxSpeed, vehicle.speed + spec.accel * dt);
    }
  } else if (input.brakeReverse && !input.accelerate) {
    if (vehicle.speed > 0.7) {
      vehicle.isBraking = true;
      vehicle.speed = Math.max(0, vehicle.speed - spec.brakeDecel * dt);
    } else {
      vehicle.isBraking = true;
      vehicle.speed = Math.max(-spec.reverseSpeed, vehicle.speed - spec.accel * 0.72 * dt);
    }
  } else {
    // Coasting rolling / water drag
    vehicle.speed = dampValue(vehicle.speed, 0, isMarine ? 1.8 : 2.2, dt);
    if (Math.abs(vehicle.speed) < 0.06) vehicle.speed = 0;
  }

  // Speed-sensitive steering (watercraft & sub also turn smoothly at low thrust)
  const absSpeed = Math.abs(vehicle.speed);
  const steerThreshold = isMarine ? 0.05 : 0.25;
  if ((absSpeed > steerThreshold || (isSub && Math.abs(steerInput) > 0.01)) && Math.abs(steerInput) > 0.01) {
    const speedFactor = isMarine
      ? Math.max(0.45, Math.min(1, absSpeed / 6.0))
      : Math.min(1, absSpeed / 7.5) * (1 - Math.min(0.32, absSpeed / 65));
    const dirSign = vehicle.speed < -0.25 ? -1 : 1;
    vehicle.yaw += steerInput * dirSign * spec.turnRate * speedFactor * dt;
  }

  // Banking lean angle: motorcycles & jet skis bank INTO the turn (left steer -> positive Z tilt)
  if (spec.isMotorcycle || vehicle.kind === 'jetski') {
    const targetLean = steerInput * Math.min(1, absSpeed / 14) * (vehicle.kind === 'jetski' ? 0.26 : 0.34);
    vehicle.leanAngle = dampValue(vehicle.leanAngle, targetLean, 9, dt);
  } else if (isMarine) {
    const targetBank = steerInput * Math.min(1, absSpeed / 16) * 0.12;
    vehicle.leanAngle = dampValue(vehicle.leanAngle, targetBank, 8, dt);
  } else {
    const targetRoll = -steerInput * Math.min(1, absSpeed / 20) * 0.052;
    vehicle.leanAngle = dampValue(vehicle.leanAngle, targetRoll, 10, dt);
  }

  // Integrate XZ motion along vehicle forward (-sin yaw, -cos yaw)
  const fwdX = -Math.sin(vehicle.yaw);
  const fwdZ = -Math.cos(vehicle.yaw);
  vehicle.x += fwdX * vehicle.speed * dt;
  vehicle.z += fwdZ * vehicle.speed * dt;

  // World collision
  const col = resolveVehicleWorldCollision(vehicle, layout);

  if (isMarine) {
    const inAquaCanalDepth = vehicle.y <= UNDERWATER_CITY_BOUNDS.ceilingY + 4 && vehicle.y > -290;
    // Keep marine vessels in navigable water (prevent beaching onto dry land islands or bridge decks)
    const waterCheck = inAquaCanalDepth
      ? getWaterInfoAt(vehicle.x, vehicle.z, vehicle.y, layout)
      : getWaterInfoAt(vehicle.x, vehicle.z, WATER_SURFACE_Y - 1.0, layout);
    const beachedOnSurface = !inAquaCanalDepth && isOverDryLand(vehicle.x, vehicle.z, layout);
    if (!waterCheck.inWater || beachedOnSurface || waterCheck.depth < 0.85) {
      vehicle.x = prevX;
      vehicle.z = prevZ;
      vehicle.speed *= -0.18;
      col.collided = true;
      col.impactSpeed = Math.max(col.impactSpeed, absSpeed);
    }

    const activeWater = getWaterInfoAt(vehicle.x, vehicle.z, vehicle.y, layout);
    if (isSub) {
      // Submarine vertical control: ascend (+Y) / dive (-Y), non-inverted nose pitch
      const ascendHeld = Boolean(input.ascend);
      const diveHeld = Boolean(input.dive);
      const targetVy = ascendHeld && !diveHeld ? 5.6 : diveHeld && !ascendHeld ? -5.6 : 0;
      const curVy = vehicle.verticalSpeed ?? 0;
      vehicle.verticalSpeed = dampValue(curVy, targetVy, 6.5, dt);
      vehicle.y += vehicle.verticalSpeed * dt;

      const minSubY = activeWater.seabedY + 0.72;
      const maxSubY = activeWater.waterSurfaceY - (spec.draftDepth ?? 0.58);
      if (vehicle.y < minSubY) {
        vehicle.y = minSubY;
        vehicle.verticalSpeed = Math.max(0, vehicle.verticalSpeed);
      } else if (vehicle.y > maxSubY) {
        vehicle.y = maxSubY;
        vehicle.verticalSpeed = Math.min(0, vehicle.verticalSpeed);
      }

      // Rig faces -Z: +rotation.x lifts nose UP (+Y), -rotation.x tilts nose DOWN (-Y)
      const targetPitch = Math.max(-0.42, Math.min(0.42, vehicle.verticalSpeed * 0.068));
      vehicle.pitch = dampValue(vehicle.pitch ?? 0, targetPitch, 7, dt);
    } else {
      // Surface boat / jet ski: buoyant wave bobbing + planing bow-up (+pitch) under throttle
      const waveBob = Math.sin(elapsedTime * 2.6 + vehicle.x * 0.14 + vehicle.z * 0.14) * 0.055;
      const targetY = activeWater.waterSurfaceY - (spec.draftDepth ?? 0.24) + waveBob;
      vehicle.y = dampValue(vehicle.y, targetY, 12, dt);
      vehicle.verticalSpeed = 0;
      const speedRatio = Math.max(-0.2, Math.min(1, vehicle.speed / Math.max(1, spec.maxSpeed)));
      const targetPitch = speedRatio * 0.085 + Math.cos(elapsedTime * 2.9 + vehicle.z * 0.18) * 0.018;
      vehicle.pitch = dampValue(vehicle.pitch ?? 0, targetPitch, 8, dt);
    }

    // Drive impeller / propeller spin
    const spinBase = isSub ? Math.max(2.5, Math.abs(vehicle.speed)) : vehicle.speed;
    vehicle.wheelSpin -= (spinBase * dt) / Math.max(0.18, spec.wheelRadius);
  } else {
    // Land vehicle ground height & water drag if driven into shallow water
    const waterLand = getWaterInfoAt(vehicle.x, vehicle.z, vehicle.y, layout);
    if (waterLand.inWater && waterLand.depth > 0.9) {
      vehicle.speed *= Math.max(0, 1 - 2.6 * dt);
    }
    const targetY = getGroundHeightAt(vehicle.x, vehicle.z, layout, vehicle.y);
    vehicle.y = dampValue(vehicle.y, targetY, 20, dt);

    // Dynamic acceleration squat (+pitch) and braking nose-dive (-pitch)
    const accelRate = dt > 1e-4 ? (vehicle.speed - prevSpeed) / dt : 0;
    const pitchScale = spec.isMotorcycle ? 0.0034 : 0.0023;
    const targetLandPitch = Math.max(-0.06, Math.min(0.048, accelRate * pitchScale));
    vehicle.pitch = dampValue(vehicle.pitch ?? 0, targetLandPitch, 11, dt);

    vehicle.verticalSpeed = 0;
    vehicle.wheelSpin -= (vehicle.speed * dt) / spec.wheelRadius;
  }

  return col;
}

export function findNearestInteractableVehicle(
  px: number,
  pz: number,
  vehicles: VehicleState[],
  maxRange = VEHICLE_INTERACT_RANGE,
  py?: number,
  interiorBuildingId: string | null = null,
): VehicleState | null {
  let best: VehicleState | null = null;
  let bestDistSq = maxRange * maxRange;

  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    if ((v.parkedInteriorBuildingId ?? null) !== interiorBuildingId) continue;
    if (v.occupant === 'player') continue;
    // Allow hijacking stopped/slow traffic cars (or parked vehicles)
    if (v.occupant !== 'none' && Math.abs(v.speed) > 13.5) continue;
    if (typeof py === 'number' && Math.abs(v.y - py) > 5.0) continue;
    const dx = v.x - px;
    const dz = v.z - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = v;
    }
  }
  return best;
}

export function computeVehicleSeatWorldPos(vehicle: VehicleState): { x: number; y: number; z: number } {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const sinY = Math.sin(vehicle.yaw);
  const cosY = Math.cos(vehicle.yaw);
  // local right = (cosY, -sinY), local fwd = (-sinY, -cosY)
  const x = vehicle.x + cosY * spec.seatOffsetX - sinY * spec.seatOffsetZ;
  const z = vehicle.z - sinY * spec.seatOffsetX - cosY * spec.seatOffsetZ;
  return {
    x,
    y: vehicle.y + spec.seatOffsetY,
    z,
  };
}

export function findSafeVehicleExitPos(
  vehicle: VehicleState,
  layout: CityLayout = CITY_LAYOUT,
): { x: number; y: number; z: number } {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const isMarine = spec.domain === 'water' || spec.domain === 'submersible';
  const sinY = Math.sin(vehicle.yaw);
  const cosY = Math.cos(vehicle.yaw);

  // Try driver left side, passenger right side, rear, then front
  const candidates: Array<[number, number]> = [
    [spec.exitOffsetX, 0],
    [-spec.exitOffsetX, 0],
    [0, spec.length * 0.65],
    [0, -spec.length * 0.65],
  ];

  const computeExitY = (wx: number, wz: number): number => {
    if (spec.domain === 'air') {
      return getHelicopterSurfaceHeightAt(wx, wz, vehicle.y, layout);
    }
    if (!isMarine) return getGroundHeightAt(wx, wz, layout, vehicle.y);
    const wInfo = getWaterInfoAt(wx, wz, vehicle.y, layout);
    if (!wInfo.inWater) return getGroundHeightAt(wx, wz, layout, vehicle.y);
    if (spec.domain === 'submersible') {
      // Exit into water at submarine's current dive depth, safely above seabed
      return Math.max(wInfo.seabedY + 0.15, Math.min(wInfo.waterSurfaceY - 1.15, vehicle.y));
    }
    return Math.max(wInfo.seabedY + 0.15, wInfo.waterSurfaceY - 1.15);
  };

  for (const [lx, lz] of candidates) {
    const wx = vehicle.x + cosY * lx - sinY * lz;
    const wz = vehicle.z - sinY * lx - cosY * lz;
    const wy = computeExitY(wx, wz);
    const res = resolveCircleAABBCollision(wx, wz, 0.45, wy, 1.78, layout);
    const spaceEdge = resolveSpaceCityCollision(res.x, wy, res.z, 0.45);
    const ugEdge = resolveUndergroundCityCollision(spaceEdge.x, wy, spaceEdge.z, 0.45);
    const aquaEdge = resolveUnderwaterCityCollision(ugEdge.x, wy, ugEdge.z, 0.45);
    if (!res.collided && !spaceEdge.collided && !ugEdge.collided && !aquaEdge.collided) {
      return { x: aquaEdge.x, y: wy, z: aquaEdge.z };
    }
  }

  const fallbackX = vehicle.x + cosY * spec.exitOffsetX;
  const fallbackZ = vehicle.z - sinY * spec.exitOffsetX;
  const fallbackY = computeExitY(fallbackX, fallbackZ);
  const res = resolveCircleAABBCollision(fallbackX, fallbackZ, 0.45, fallbackY, 1.78, layout);
  const safeSpace = resolveSpaceCityCollision(res.x, fallbackY, res.z, 0.45);
  const safeUg = resolveUndergroundCityCollision(safeSpace.x, fallbackY, safeSpace.z, 0.45);
  const safeAqua = resolveUnderwaterCityCollision(safeUg.x, fallbackY, safeUg.z, 0.45);
  return { x: safeAqua.x, y: computeExitY(safeAqua.x, safeAqua.z), z: safeAqua.z };
}

export function findNearestGaragePortal(
  x: number,
  y: number,
  z: number,
  layout: CityLayout = CITY_LAYOUT,
  maxDistance = 7.4,
): GaragePortalSpec | null {
  let best: GaragePortalSpec | null = null;
  let bestDistSq = maxDistance * maxDistance;

  for (let i = 0; i < layout.garagePortals.length; i++) {
    const gp = layout.garagePortals[i];
    if (Math.abs(y - gp.apronY) > 3.5) continue;
    const dGateSq = (x - gp.gateX) * (x - gp.gateX) + (z - gp.gateZ) * (z - gp.gateZ);
    const dApronSq = (x - gp.apronX) * (x - gp.apronX) + (z - gp.apronZ) * (z - gp.apronZ);
    const dSq = Math.min(dGateSq, dApronSq);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = gp;
    }
  }
  return best;
}

export function resolveVehicleInteriorCollision(
  vehicle: VehicleState,
  blueprint: InteriorBlueprint,
  doors: InteriorDoorState[],
  elevatorState?: ElevatorRuntimeState | null,
): { collided: boolean; impactSpeed: number } {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const fwdX = -Math.sin(vehicle.yaw);
  const fwdZ = -Math.cos(vehicle.yaw);
  const isCompact = spec.isMotorcycle;
  const circleRadius = isCompact ? spec.width * 0.55 : spec.width * 0.46;
  const axleOffset = isCompact ? 0 : Math.max(0.4, spec.length * 0.46 - circleRadius);

  let totalHitNormalX = 0;
  let totalHitNormalZ = 0;
  let collided = false;
  const offsets = isCompact ? [0] : [axleOffset, -axleOffset];

  for (const off of offsets) {
    const cx = vehicle.x + fwdX * off;
    const cz = vehicle.z + fwdZ * off;
    const res = resolveInteriorCollision(
      cx,
      cz,
      circleRadius,
      vehicle.y,
      1.85,
      blueprint,
      doors,
      elevatorState,
    );
    if (res.collided) {
      collided = true;
      const dx = res.x - cx;
      const dz = res.z - cz;
      const pushMag = Math.hypot(dx, dz);
      vehicle.x += dx;
      vehicle.z += dz;
      if (pushMag > 1e-5) {
        totalHitNormalX += dx / pushMag;
        totalHitNormalZ += dz / pushMag;
      }
    }
  }

  let impactSpeed = 0;
  if (collided) {
    const nMag = Math.hypot(totalHitNormalX, totalHitNormalZ);
    if (nMag > 1e-4) {
      const nx = totalHitNormalX / nMag;
      const nz = totalHitNormalZ / nMag;
      const velDotNormal = fwdX * vehicle.speed * nx + fwdZ * vehicle.speed * nz;
      if (velDotNormal < 0) {
        impactSpeed = -velDotNormal;
        vehicle.speed *= 0.42;
      }
    } else {
      impactSpeed = Math.abs(vehicle.speed);
      vehicle.speed *= 0.35;
    }
  }
  return { collided, impactSpeed };
}

export function stepInteriorVehiclePhysics(
  vehicle: VehicleState,
  input: DrivingInputState,
  rawDt: number,
  blueprint: InteriorBlueprint,
  doors: InteriorDoorState[],
  elevatorState?: ElevatorRuntimeState | null,
  upgrades?: VehicleUpgradeLevels,
): { collided: boolean; impactSpeed: number; floorInfo: FloorCeilingInfo } {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const spec = getUpgradedVehicleSpec(vehicle.kind, upgrades);
  // Cap indoor garage cruising speed gently for precise ramp & corner handling
  const maxGarageSpeed = Math.min(spec.maxSpeed, 16.5);
  const maxGarageReverse = Math.min(spec.reverseSpeed, 8.5);

  const steerInput = (input.steerLeft ? 1 : 0) - (input.steerRight ? 1 : 0);
  const targetSteerAngle = steerInput * (spec.isMotorcycle ? 0.48 : 0.44);
  vehicle.steerAngle = dampValue(vehicle.steerAngle, targetSteerAngle, 12, dt);

  vehicle.isBraking = false;
  if (input.handbrake) {
    vehicle.isBraking = true;
    const decel = spec.brakeDecel * 1.25 * dt;
    if (Math.abs(vehicle.speed) <= decel) vehicle.speed = 0;
    else vehicle.speed -= Math.sign(vehicle.speed) * decel;
  } else if (input.accelerate && !input.brakeReverse) {
    if (vehicle.speed < -0.5) {
      vehicle.isBraking = true;
      vehicle.speed = Math.min(0, vehicle.speed + spec.brakeDecel * dt);
    } else {
      vehicle.speed = Math.min(maxGarageSpeed, vehicle.speed + spec.accel * 0.85 * dt);
    }
  } else if (input.brakeReverse && !input.accelerate) {
    if (vehicle.speed > 0.6) {
      vehicle.isBraking = true;
      vehicle.speed = Math.max(0, vehicle.speed - spec.brakeDecel * dt);
    } else {
      vehicle.isBraking = true;
      vehicle.speed = Math.max(-maxGarageReverse, vehicle.speed - spec.accel * 0.72 * dt);
    }
  } else {
    vehicle.speed = dampValue(vehicle.speed, 0, 3.0, dt);
    if (Math.abs(vehicle.speed) < 0.06) vehicle.speed = 0;
  }

  const absSpeed = Math.abs(vehicle.speed);
  if (absSpeed > 0.22 && Math.abs(steerInput) > 0.01) {
    const speedFactor = Math.min(1, absSpeed / 5.5);
    const dirSign = vehicle.speed < -0.25 ? -1 : 1;
    vehicle.yaw += steerInput * dirSign * Math.max(2.3, spec.turnRate * 1.15) * speedFactor * dt;
  }

  if (spec.isMotorcycle) {
    vehicle.leanAngle = dampValue(vehicle.leanAngle, steerInput * Math.min(1, absSpeed / 12) * 0.28, 9, dt);
  } else {
    vehicle.leanAngle = dampValue(vehicle.leanAngle, -steerInput * Math.min(1, absSpeed / 16) * 0.04, 10, dt);
  }

  const fwdX = -Math.sin(vehicle.yaw);
  const fwdZ = -Math.cos(vehicle.yaw);
  vehicle.x += fwdX * vehicle.speed * dt;
  vehicle.z += fwdZ * vehicle.speed * dt;

  const col = resolveVehicleInteriorCollision(vehicle, blueprint, doors, elevatorState);

  const floorInfo = getInteriorFloorAndCeilingAt(
    vehicle.x,
    vehicle.y,
    vehicle.z,
    blueprint,
    elevatorState,
  );
  // Keep vehicle clamped cleanly inside underground basement levels (<= 0.15m)
  const targetY = Math.min(-0.15, floorInfo.floorY);
  vehicle.y = dampValue(vehicle.y, targetY, 22, dt);

  // Sample slope ahead/behind chassis so vehicle pitches naturally up/down B1-B2-B3 ramps
  const probeDist = Math.min(1.4, spec.length * 0.35);
  const frontInfo = getInteriorFloorAndCeilingAt(
    vehicle.x + fwdX * probeDist,
    vehicle.y,
    vehicle.z + fwdZ * probeDist,
    blueprint,
    elevatorState,
  );
  const backInfo = getInteriorFloorAndCeilingAt(
    vehicle.x - fwdX * probeDist,
    vehicle.y,
    vehicle.z - fwdZ * probeDist,
    blueprint,
    elevatorState,
  );
  const slopePitch = Math.atan2(frontInfo.floorY - backInfo.floorY, probeDist * 2);
  vehicle.pitch = dampValue(vehicle.pitch ?? 0, Math.max(-0.42, Math.min(0.42, slopePitch)), 14, dt);
  vehicle.verticalSpeed = 0;
  vehicle.wheelSpin -= (vehicle.speed * dt) / spec.wheelRadius;

  return { ...col, floorInfo };
}

export function findSafeInteriorVehicleExitPos(
  vehicle: VehicleState,
  blueprint: InteriorBlueprint,
  doors: InteriorDoorState[],
  elevatorState?: ElevatorRuntimeState | null,
): { x: number; y: number; z: number } {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const sinY = Math.sin(vehicle.yaw);
  const cosY = Math.cos(vehicle.yaw);

  const candidates: Array<[number, number]> = [
    [spec.exitOffsetX, 0],
    [-spec.exitOffsetX, 0],
    [0, spec.length * 0.65],
    [0, -spec.length * 0.65],
  ];

  for (const [lx, lz] of candidates) {
    const wx = vehicle.x + cosY * lx - sinY * lz;
    const wz = vehicle.z - sinY * lx - cosY * lz;
    const fInfo = getInteriorFloorAndCeilingAt(wx, vehicle.y, wz, blueprint, elevatorState);
    const res = resolveInteriorCollision(wx, wz, 0.45, fInfo.floorY, 1.78, blueprint, doors, elevatorState);
    if (!res.collided) {
      const f2 = getInteriorFloorAndCeilingAt(res.x, fInfo.floorY, res.z, blueprint, elevatorState);
      return { x: res.x, y: f2.floorY, z: res.z };
    }
  }

  const fbX = vehicle.x + cosY * spec.exitOffsetX;
  const fbZ = vehicle.z - sinY * spec.exitOffsetX;
  const res = resolveInteriorCollision(fbX, fbZ, 0.45, vehicle.y, 1.78, blueprint, doors, elevatorState);
  const fInfo = getInteriorFloorAndCeilingAt(res.x, vehicle.y, res.z, blueprint, elevatorState);
  return { x: res.x, y: fInfo.floorY, z: res.z };
}

