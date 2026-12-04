import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAircraftAssetLibrary } from './aircraftMesh';
import type { AircraftKind } from './airportAircraftLayout';

const ALL_KINDS: AircraftKind[] = [
  'widebody_airliner',
  'private_business_jet',
  'turboprop_regional',
  'light_cessna',
];

test('all 4 aircraft types build rich multi-part Three.js rigs grounded at y = 0', () => {
  const lib = createAircraftAssetLibrary(4);

  for (let i = 0; i < ALL_KINDS.length; i++) {
    const kind = ALL_KINDS[i];
    const rig = lib.buildAircraft({
      kind,
      liveryIndex: i,
      includeLandingGear: true,
      includeContactShadow: true,
    });

    assert.equal(rig.kind, kind);

    // Count distinct Mesh children inside rig.root
    let meshCount = 0;
    rig.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) meshCount += 1;
    });
    assert.ok(meshCount >= 12, `${kind} must have >= 12 distinct 3D parts, got ${meshCount}`);

    // Verify bounding box bottom rests flush on apron ground y = 0
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    assert.ok(
      box.min.y >= -0.05 && box.min.y <= 0.06,
      `${kind} landing gear bottom must sit flush near y=0, got min.y=${box.min.y}`,
    );

    // Verify propellers/fans exist for spinning in flight/idle
    assert.ok(
      rig.propellers.length >= 1,
      `${kind} should expose spinning propeller or turbofan assemblies`,
    );

    // Verify airborne build (without landing gear) cleanly omits gear/shadow
    const airborneRig = lib.buildAircraft({
      kind,
      liveryIndex: i,
      includeLandingGear: false,
      includeContactShadow: false,
    });
    let airMeshCount = 0;
    airborneRig.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) airMeshCount += 1;
    });
    assert.ok(
      airMeshCount < meshCount,
      `${kind} airborne model should omit landing gear and ground shadow`,
    );
  }

  // Clean disposal must not throw
  lib.dispose();
});
