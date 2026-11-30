import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampTunnelCamera,
  createInitialTrains,
  evaluateRailLinePose,
  findNearestStationEntrance,
  getCitySurfaceCutouts,
  getRoadTunnelFloorHeight,
  getRoadTunnelGroundAt,
  hasColliderOverlap2D,
  isInsideDrySubterraneanSpace,
  MRT_TRACK_Y,
  RAIL_LINES,
  RAIL_STATIONS,
  resolveTunnelWallCollision,
  ROAD_TUNNELS,
  ROAD_TUNNEL_FLOOR_Y,
  stepTrains,
  subtractRectsFromRect,
} from './transitNetwork';
import { CITY_LAYOUT } from './worldData';

test('subtractRectsFromRect produces exact non-overlapping sub-rectangles conserving area', () => {
  const outer = { minX: -95, maxX: 95, minZ: -95, maxZ: 95 };
  const cutouts = [
    { minX: 49, maxX: 72.5, minZ: -47.15, maxZ: -36.85 },
    { minX: -72.5, maxX: -49, minZ: -47.15, maxZ: -36.85 },
  ];
  const result = subtractRectsFromRect(outer, cutouts);
  assert.ok(result.length >= 4);

  const outerArea = (outer.maxX - outer.minX) * (outer.maxZ - outer.minZ);
  const cutoutArea = cutouts.reduce((acc, c) => acc + (c.maxX - c.minX) * (c.maxZ - c.minZ), 0);
  const resultArea = result.reduce((acc, r) => acc + (r.maxX - r.minX) * (r.maxZ - r.minZ), 0);
  assert.ok(Math.abs(resultArea - (outerArea - cutoutArea)) < 0.01);

  for (const r of result) {
    for (const c of cutouts) {
      const ix = Math.min(r.maxX, c.maxX) - Math.max(r.minX, c.minX);
      const iz = Math.min(r.maxZ, c.maxZ) - Math.max(r.minZ, c.minZ);
      assert.ok(ix <= 1e-4 || iz <= 1e-4, 'Sub-rectangle should not overlap cutout');
    }
  }
});

test('all 7 road tunnels smoothly descend below straits, remain watertight, and confine vehicles inside walls', () => {
  assert.equal(ROAD_TUNNELS.length, 7);
  for (const t of ROAD_TUNNELS) {
    const startH = getRoadTunnelFloorHeight(t.start, t);
    const midH = getRoadTunnelFloorHeight((t.start + t.end) * 0.5, t);
    const endH = getRoadTunnelFloorHeight(t.end, t);
    assert.equal(startH, 0);
    assert.equal(midH, ROAD_TUNNEL_FLOOR_Y);
    assert.equal(endH, 0);

    const midX = t.axis === 'x' ? (t.start + t.end) * 0.5 : t.crossCenter;
    const midZ = t.axis === 'z' ? (t.start + t.end) * 0.5 : t.crossCenter;
    const gUnder = getRoadTunnelGroundAt(midX, midZ, ROAD_TUNNEL_FLOOR_Y);
    assert.equal(gUnder.onTunnel, true);
    assert.equal(gUnder.inCoveredTunnel, true);
    assert.equal(gUnder.y, ROAD_TUNNEL_FLOOR_Y);
    assert.equal(isInsideDrySubterraneanSpace(midX, ROAD_TUNNEL_FLOOR_Y + 0.5, midZ), true);

    // Surface above covered tunnel stays unaffected
    const gAbove = getRoadTunnelGroundAt(midX, midZ, 0.1);
    assert.equal(gAbove.onTunnel, false);

    // Wall collision pushes vehicle back into tunnel corridor
    const wallX = t.axis === 'x' ? midX : t.crossCenter + 6.4;
    const wallZ = t.axis === 'z' ? midZ : t.crossCenter + 6.4;
    const pushed = resolveTunnelWallCollision(wallX, ROAD_TUNNEL_FLOOR_Y + 0.2, wallZ, 0.9);
    assert.equal(pushed.collided, true);

    // Camera stays below tunnel ceiling
    const camClamped = clampTunnelCamera(midX, ROAD_TUNNEL_FLOOR_Y + 1.5, midZ, midX, 0.5, midZ);
    assert.equal(camClamped.clamped, true);
    assert.ok(camClamped.y < t.ceilingY);
  }

  for (const city of CITY_LAYOUT.cities) {
    const cuts = getCitySurfaceCutouts(city);
    assert.ok(cuts.length >= 1, `${city.name} should have at least one road tunnel portal`);
  }
});

test('MRT, LRT, and Kereta Api rail networks serve all 8 cities and step trains cleanly through tunnels and viaducts', () => {
  const modes = new Set(RAIL_LINES.map((l) => l.mode));
  assert.deepEqual([...modes].sort(), ['lrt', 'mrt', 'train']);

  const servedCities = new Set(RAIL_STATIONS.map((s) => s.cityId));
  for (const city of CITY_LAYOUT.cities) {
    assert.ok(servedCities.has(city.id), `City ${city.id} should be served by intercity rail`);
  }

  // Verify every street-level station entrance sits clear of buildings & parked vehicles
  for (const st of RAIL_STATIONS) {
    const overlap = hasColliderOverlap2D(st.entranceX, st.entranceZ, 1.3, 1.3, CITY_LAYOUT.colliders);
    assert.equal(overlap, null, `Station ${st.id} overlaps collider ${overlap?.id}`);

    const found = findNearestStationEntrance(st.entranceX, st.entranceY, st.entranceZ, 2.0);
    assert.equal(found?.station.id, st.id);
    assert.equal(found?.atPlatform, false);

    const foundPlat = findNearestStationEntrance(st.platformX, st.platformY, st.platformZ, 2.0);
    assert.equal(foundPlat?.station.id, st.id);
    assert.equal(foundPlat?.atPlatform, true);
  }

  // Verify MRT stays dry below sea level
  assert.equal(isInsideDrySubterraneanSpace(-10, MRT_TRACK_Y + 0.5, -18), true);

  // Verify all trains advance smoothly across stations and tunnels
  const trains = createInitialTrains();
  assert.ok(trains.length >= 9);
  const initialPos = trains.map((t) => ({ id: t.id, x: t.x, y: t.y, z: t.z }));

  for (let step = 0; step < 300; step++) {
    stepTrains(trains, 0.05);
  }

  const movedCount = trains.filter((t, i) => {
    const p = initialPos[i];
    return Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z) > 10;
  }).length;
  assert.equal(movedCount, trains.length, 'Every MRT, LRT, and Kereta Api train should move cleanly');

  // Verify Kereta Api tunnel plunge evaluation and city surface cutouts for both road & train ramps
  const kaNs = RAIL_LINES.find((l) => l.id === 'ka_ns')!;
  const poseMidTunnel = evaluateRailLinePose(kaNs, 220, 1);
  assert.ok(poseMidTunnel.y < -2.0 || Math.abs(poseMidTunnel.z) > 100);

  // Sample entire Kereta Api line to confirm every underwater point is inside dry subterranean space
  for (const line of RAIL_LINES.filter((l) => l.mode === 'train')) {
    for (let d = 0; d <= 900; d += 12) {
      const p = evaluateRailLinePose(line, d, 1);
      if (p.y < -0.5) {
        assert.equal(
          isInsideDrySubterraneanSpace(p.x, p.y + 0.5, p.z),
          true,
          `Kereta Api ${line.id} at d=${d} (x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)}, z=${p.z.toFixed(1)}) should be dry`,
        );
      }
    }
  }

  // Liberty Metro should include both road tunnel ramp cutouts and Kereta Api trench cutouts
  const libertyCutouts = getCitySurfaceCutouts(CITY_LAYOUT.cities[0]);
  assert.ok(libertyCutouts.length >= 4, 'Liberty Metro should cut out road and KA tunnel ramps');
});

