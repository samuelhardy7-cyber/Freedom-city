import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampTunnelCamera,
  createInitialTrains,
  evaluateRailLinePose,
  findNearestStationEntrance,
  getAllWaterSurfaceCutouts,
  getCitySurfaceCutouts,
  getRoadTunnelFloorHeight,
  getRoadTunnelGroundAt,
  hasColliderOverlap2D,
  isInsideDrySubterraneanSpace,
  LRT_EW_TRACK_Y,
  LRT_NS_TRACK_Y,
  MRT_TRACK_Y,
  RAIL_LINES,
  RAIL_STATIONS,
  resolveTunnelWallCollision,
  ROAD_TUNNELS,
  ROAD_TUNNEL_FLOOR_Y,
  stepTrains,
  subtractRectsFromRect,
} from './transitNetwork';
import { CITY_LAYOUT, getSingleBridgeHeight, isOverDryLand } from './worldData';
import { CITY_CONSTRUCTION_SITES } from './cityConstructionSystem';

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

test('MRT, LRT, and Kereta Api rail networks serve all 8 cities, avoid all spatial conflicts, and step trains cleanly', () => {
  const modes = new Set(RAIL_LINES.map((l) => l.mode));
  assert.deepEqual([...modes].sort(), ['lrt', 'mrt', 'train']);

  // LRT EW vs NS interchange at (42, 42) must be cleanly grade-separated
  assert.ok(Math.abs(LRT_NS_TRACK_Y - LRT_EW_TRACK_Y) >= 3.5, 'LRT lines should have vertical grade separation');

  const servedCities = new Set(RAIL_STATIONS.map((s) => s.cityId));
  for (const city of CITY_LAYOUT.cities) {
    assert.ok(servedCities.has(city.id), `City ${city.id} should be served by intercity rail`);
  }

  // Verify every street-level station entrance sits clear of buildings, lamps, trees, parked vehicles & roads
  const halfRoad = CITY_LAYOUT.roadWidth * 0.5;
  for (const st of RAIL_STATIONS) {
    const overlap = hasColliderOverlap2D(st.entranceX, st.entranceZ, 1.4, 1.4, CITY_LAYOUT.colliders);
    assert.equal(overlap, null, `Station ${st.id} overlaps collider ${overlap?.id}`);

    for (const c of CITY_LAYOUT.cities) {
      if (
        st.entranceX >= c.landMinX &&
        st.entranceX <= c.landMaxX &&
        st.entranceZ >= c.landMinZ &&
        st.entranceZ <= c.landMaxZ
      ) {
        for (const rx of c.roadCentersX) {
          assert.ok(Math.abs(st.entranceX - rx) >= halfRoad + 0.5, `${st.id} should stay off road X=${rx}`);
        }
        for (const rz of c.roadCentersZ) {
          assert.ok(Math.abs(st.entranceZ - rz) >= halfRoad + 0.5, `${st.id} should stay off road Z=${rz}`);
        }
      }
    }

    const found = findNearestStationEntrance(st.entranceX, st.entranceY, st.entranceZ, 2.0);
    assert.equal(found?.station.id, st.id);
    assert.equal(found?.atPlatform, false);

    const foundPlat = findNearestStationEntrance(st.platformX, st.platformY, st.platformZ, 2.0);
    assert.equal(foundPlat?.station.id, st.id);
    assert.equal(foundPlat?.atPlatform, true);
  }

  // Verify Harbor Ferry Terminal sits completely clear of wharf lamps & containers
  const harborTerm = CITY_LAYOUT.colliders.find((c) => c.id === 'harbor_ferry_terminal');
  assert.ok(harborTerm, 'Harbor ferry terminal collider should exist');
  for (const c of CITY_LAYOUT.colliders) {
    if (c.id === 'harbor_ferry_terminal') continue;
    if (c.id.startsWith('port_') || c.id.startsWith('wharf_') || c.id.startsWith('coast_')) {
      const ox = Math.min(c.maxX, harborTerm.maxX) - Math.max(c.minX, harborTerm.minX);
      const oz = Math.min(c.maxZ, harborTerm.maxZ) - Math.max(c.minZ, harborTerm.minZ);
      assert.ok(ox <= 0 || oz <= 0, `Harbor ferry terminal should not overlap ${c.id}`);
    }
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

  // Verify Kereta Api tunnel plunge evaluation and city/ocean surface cutouts
  const kaNs = RAIL_LINES.find((l) => l.id === 'ka_ns')!;
  const poseMidTunnel = evaluateRailLinePose(kaNs, 220, 1);
  assert.ok(poseMidTunnel.y < -2.0 || Math.abs(poseMidTunnel.z) > 100);

  // Sample entire Kereta Api network: dry when underwater, over coastal embankment when at surface, clear of airports/bridges
  for (const line of RAIL_LINES.filter((l) => l.mode === 'train')) {
    for (let d = 0; d <= 1200; d += 3) {
      const p = evaluateRailLinePose(line, d, 1);
      if (p.y < -0.5) {
        assert.equal(
          isInsideDrySubterraneanSpace(p.x, p.y + 0.5, p.z),
          true,
          `Kereta Api ${line.id} at d=${d} (x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)}, z=${p.z.toFixed(1)}) should be dry`,
        );
      } else if (p.y >= 0) {
        assert.equal(
          isOverDryLand(p.x, p.z, CITY_LAYOUT),
          true,
          `Kereta Api ${line.id} surface track at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) should rest on coastal embankment`,
        );
        for (const ap of CITY_LAYOUT.airports) {
          assert.equal(
            p.x >= ap.apronMinX - 1 && p.x <= ap.apronMaxX + 1 && p.z >= ap.apronMinZ - 1 && p.z <= ap.apronMaxZ + 1,
            false,
            `Kereta Api ${line.id} should not overlap airport apron ${ap.id}`,
          );
          for (const cr of ap.connectorRects) {
            assert.equal(
              p.x >= cr.minX - 1 && p.x <= cr.maxX + 1 && p.z >= cr.minZ - 1 && p.z <= cr.maxZ + 1,
              false,
              `Kereta Api ${line.id} surface track should not block connector road ${ap.id}`,
            );
          }
        }
        for (const br of CITY_LAYOUT.bridges) {
          const hw = br.roadWidth * 0.5 + br.sidewalkWidth + 1.0;
          const hitsBridge2D =
            br.axis === 'x'
              ? p.x >= br.start && p.x <= br.end && Math.abs(p.z - br.crossCenter) < hw
              : p.z >= br.start && p.z <= br.end && Math.abs(p.x - br.crossCenter) < hw;
          if (hitsBridge2D) {
            const bridgePos = br.axis === 'x' ? p.x : p.z;
            const bridgeY = getSingleBridgeHeight(bridgePos, br);
            assert.ok(
              bridgeY - p.y >= 4.2,
              `Kereta Api ${line.id} underpass below ${br.id} needs >= 4.2m clearance (got ${(bridgeY - p.y).toFixed(2)}m)`,
            );
            for (const tp of br.towerPositions) {
              assert.ok(
                Math.abs(bridgePos - tp) >= 3.5,
                `Kereta Api ${line.id} must clear ${br.id} pylon at ${tp}`,
              );
            }
          }
        }
      }
    }
  }

  // Liberty Metro should include both road tunnel ramp cutouts and Kereta Api trench cutouts
  const libertyCutouts = getCitySurfaceCutouts(CITY_LAYOUT.cities[0]);
  assert.ok(libertyCutouts.length >= 4, 'Liberty Metro should cut out road and KA tunnel ramps');

  const allWaterCutouts = getAllWaterSurfaceCutouts(CITY_LAYOUT.cities);
  assert.ok(allWaterCutouts.length > libertyCutouts.length, 'Global water cutouts should cover all tunnels and KA coastal mouths');

  // Verify rotated station headhouses (including MRT panoramic glass elevator towers) never collide with buildings or construction sites
  for (const st of RAIL_STATIONS) {
    const isEW = Math.abs(Math.sin(st.entranceYaw)) > 0.5;
    const hw = st.mode === 'train' ? (isEW ? 1.6 : 8.4) : st.mode === 'mrt' ? (isEW ? 1.45 : 3.4) : (isEW ? 1.25 : 1.75);
    const hd = st.mode === 'train' ? (isEW ? 8.4 : 1.6) : st.mode === 'mrt' ? (isEW ? 3.4 : 1.45) : (isEW ? 1.75 : 1.25);
    const col = hasColliderOverlap2D(st.entranceX, st.entranceZ, hw, hd, CITY_LAYOUT.colliders);
    assert.equal(col, null, `Rotated station footprint ${st.id} should not overlap collider ${col?.id}`);

    for (const site of CITY_CONSTRUCTION_SITES) {
      const ox = Math.min(st.entranceX + hw, site.x + site.width * 0.5) - Math.max(st.entranceX - hw, site.x - site.width * 0.5);
      const oz = Math.min(st.entranceZ + hd, site.z + site.depth * 0.5) - Math.max(st.entranceZ - hd, site.z - site.depth * 0.5);
      assert.ok(ox <= 0 || oz <= 0, `Station ${st.id} should not overlap construction site ${site.id}`);
    }
  }

  // Verify outside-island KA ocean water cutouts stay strictly narrower than caisson tunnel walls (seg.halfWidth)
  for (const line of RAIL_LINES.filter((l) => l.mode === 'train')) {
    for (const seg of line.tunnelSegments ?? []) {
      const matchingCuts = allWaterCutouts.filter((r) => {
        if (seg.axis === 'x') {
          return Math.abs((r.minZ + r.maxZ) * 0.5 - seg.crossCenter) < 0.5 && r.maxX >= seg.start - 1 && r.minX <= seg.end + 1;
        }
        return Math.abs((r.minX + r.maxX) * 0.5 - seg.crossCenter) < 0.5 && r.maxZ >= seg.start - 1 && r.minZ <= seg.end + 1;
      });
      for (const r of matchingCuts) {
        const halfCut = seg.axis === 'x' ? (r.maxZ - r.minZ) * 0.5 : (r.maxX - r.minX) * 0.5;
        assert.ok(halfCut <= seg.halfWidth + 0.01, `Ocean cutout for ${seg.id} must not exceed tunnel wall halfWidth`);
      }
    }
  }
});

