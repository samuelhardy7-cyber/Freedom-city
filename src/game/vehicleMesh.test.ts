import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { VehicleKind, VehicleState } from './types';
import { VEHICLE_SPECS } from './vehicleData';
import { animateVehicleRig, createVehicleRig, setVehiclePaintColor } from './vehicleMesh';

function countDescendants(obj: THREE.Object3D): number {
  let count = 0;
  obj.traverse(() => {
    count++;
  });
  return count;
}

function makeVehicle(kind: VehicleKind, isPolice = false): VehicleState {
  const spec = VEHICLE_SPECS[kind];
  return {
    id: `test_${kind}${isPolice ? '_police' : ''}`,
    kind,
    label: spec.label,
    x: 5,
    y: 0.2,
    z: -10,
    yaw: 0.4,
    pitch: 0.03,
    speed: 14,
    steerAngle: 0.25,
    wheelSpin: -3.2,
    leanAngle: 0.12,
    color: 0x3b82f6,
    isPolice,
    occupant: isPolice ? 'police' : 'player',
    sirenPhase: 1.2,
    isBraking: false,
    aiLoopIndex: 0,
    aiWaypointIndex: 0,
    aiCruiseSpeed: 10,
    aiStopTimer: 0,
    aiAvoidSide: 1,
    aiAvoidTimer: 0,
    aiStuckTimer: 0,
  };
}

describe('vehicleMesh sculpted 3D rigs & animations', () => {
  it('builds high-detail sculpted rigs for all 8 vehicle kinds plus police cruiser and disposes cleanly', () => {
    const dummyTex = new THREE.Texture();
    const cases: Array<{ kind: VehicleKind; isPolice?: boolean }> = [
      { kind: 'sedan' },
      { kind: 'sedan', isPolice: true },
      { kind: 'suv' },
      { kind: 'sports' },
      { kind: 'pickup' },
      { kind: 'motor' },
      { kind: 'jetski' },
      { kind: 'speedboat' },
      { kind: 'submarine' },
    ];

    for (const c of cases) {
      const v = makeVehicle(c.kind, Boolean(c.isPolice));
      const rig = createVehicleRig(v, dummyTex, false);
      const totalObjects = countDescendants(rig.root);

      assert.ok(
        totalObjects >= 14,
        `expected multi-part sculpted rig (>= 14 objects) for ${v.id}, got ${totalObjects}`,
      );
      assert.ok(rig.frontSteerPivots.length >= 1, `expected steer pivots for ${v.id}`);
      assert.ok(rig.wheels.length >= 1, `expected spinning wheels/props for ${v.id}`);

      setVehiclePaintColor(rig, 0xef4444);
      assert.equal(rig.paintMat.color.getHex(), 0xef4444);

      animateVehicleRig(rig, v, c.isPolice ? 2 : 0, true);
      assert.equal(rig.root.position.x, v.x);
      assert.equal(rig.root.position.z, v.z);
      assert.equal(rig.root.rotation.y, v.yaw);
      assert.equal(rig.chassisGroup.rotation.x, v.pitch);
      assert.equal(rig.chassisGroup.rotation.z, v.leanAngle);
      assert.equal(rig.frontSteerPivots[0].rotation.y, v.steerAngle);
      assert.ok(rig.headLightMat.emissiveIntensity > 1.5, 'expected bright headlights at night');

      // Braking & reverse lighting animation
      v.isBraking = true;
      v.speed = -4.5;
      animateVehicleRig(rig, v, c.isPolice ? 2 : 0, false);
      assert.ok(rig.tailLightMat.emissiveIntensity > 2.0, 'expected bright brake lights');
      if (rig.reverseLightMat) {
        assert.ok(rig.reverseLightMat.emissiveIntensity > 1.5, 'expected active reverse lights');
      }
      if (c.isPolice) {
        assert.ok(rig.policeRedMat && rig.policeBlueMat, 'expected police strobe materials');
      }

      rig.dispose();
    }
    dummyTex.dispose();
  });
});
