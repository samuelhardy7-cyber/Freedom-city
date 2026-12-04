import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY_LAYOUT } from './worldData';
import {
  AIRCRAFT_DIMENSIONS,
  computeAllAirportAircraftStands,
  getAirportObstacleRects,
  getRotatedAircraftHalfExtents,
} from './airportAircraftLayout';

test('all 8 international airports have 4 distinct realistic aircraft types cleanly parked on apron', () => {
  const allStands = computeAllAirportAircraftStands(
    CITY_LAYOUT.airports,
    CITY_LAYOUT.buildings,
    CITY_LAYOUT.colliders,
  );

  assert.equal(CITY_LAYOUT.airports.length, 8);

  for (const ap of CITY_LAYOUT.airports) {
    const apStands = allStands.filter((s) => s.airportId === ap.id);
    assert.equal(
      apStands.length,
      4,
      `Airport ${ap.code} should host 4 parked aircraft, got ${apStands.length}`,
    );

    const kinds = new Set(apStands.map((s) => s.kind));
    assert.deepEqual(
      kinds,
      new Set(['widebody_airliner', 'private_business_jet', 'turboprop_regional', 'light_cessna']),
      `Airport ${ap.code} must showcase all 4 distinct aircraft classes`,
    );

    const terminal = CITY_LAYOUT.buildings.find((b) => b.id === ap.terminalBuildingId);
    const obstacles = getAirportObstacleRects(ap, terminal, CITY_LAYOUT.colliders);

    for (let i = 0; i < apStands.length; i++) {
      const s = apStands[i];
      const ext = getRotatedAircraftHalfExtents(s.kind, s.rotY, s.scale);
      const minX = s.x - ext.hx;
      const maxX = s.x + ext.hx;
      const minZ = s.z - ext.hz;
      const maxZ = s.z + ext.hz;

      assert.ok(
        minX >= ap.apronMinX && maxX <= ap.apronMaxX && minZ >= ap.apronMinZ && maxZ <= ap.apronMaxZ,
        `Aircraft ${s.id} at (${s.x}, ${s.z}) exceeds apron bounds of ${ap.code}`,
      );

      for (const ob of obstacles) {
        // Main gate widebody intentionally docks beside the terminal accordion jetway
        if (s.isMainGate && ob.id === `${ap.id}_jetway`) continue;
        const overlaps = minX < ob.maxX && maxX > ob.minX && minZ < ob.maxZ && maxZ > ob.minZ;
        assert.equal(
          overlaps,
          false,
          `Aircraft ${s.id} at (${s.x}, ${s.z}) overlaps obstacle ${ob.id} in ${ap.code}`,
        );
      }

      for (let j = i + 1; j < apStands.length; j++) {
        const other = apStands[j];
        const oExt = getRotatedAircraftHalfExtents(other.kind, other.rotY, other.scale);
        const overlapsPlane =
          minX < other.x + oExt.hx &&
          maxX > other.x - oExt.hx &&
          minZ < other.z + oExt.hz &&
          maxZ > other.z - oExt.hz;
        assert.equal(
          overlapsPlane,
          false,
          `Aircraft ${s.id} collides with ${other.id} in ${ap.code}`,
        );
      }
    }
  }
});

test('aircraft dimension specs maintain realistic multi-scale proportions', () => {
  assert.ok(AIRCRAFT_DIMENSIONS.widebody_airliner.length > AIRCRAFT_DIMENSIONS.turboprop_regional.length);
  assert.ok(AIRCRAFT_DIMENSIONS.turboprop_regional.wingspan > AIRCRAFT_DIMENSIONS.light_cessna.wingspan);
  assert.ok(AIRCRAFT_DIMENSIONS.private_business_jet.length > AIRCRAFT_DIMENSIONS.light_cessna.length);
});
