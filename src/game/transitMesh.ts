import * as THREE from 'three';
import {
  evaluateRailLinePose,
  getRoadTunnelFloorHeight,
  RAIL_LINES,
  RAIL_STATIONS,
  ROAD_TUNNELS,
  type RailLineSpec,
  type RailMode,
  type RailStationSpec,
  type RailTrainState,
  type RoadTunnelSpec,
} from './transitNetwork';
import type { CityLayout } from './types';

export interface TransitWorldRig {
  group: THREE.Group;
  updateTrains: (trains: RailTrainState[], elapsedTime: number) => void;
  dispose: () => void;
}

interface BuiltTrainVisual {
  trainId: string;
  line: RailLineSpec;
  cars: THREE.Group[];
  headlightMeshes: THREE.Mesh[];
}

function createTransitSignTexture(
  title: string,
  subtitle: string,
  accentCss: string,
  badgeText: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = accentCss;
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 148, 512, 12);

  // Left mode badge
  ctx.fillStyle = accentCss;
  ctx.beginPath();
  ctx.roundRect(18, 34, 108, 92, 14);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 72, 82);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title.slice(0, 26), 144, 66);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle.slice(0, 34), 144, 110);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildRailSlopePoints(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  subdivisions: number,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= subdivisions; i++) {
    const t = i / subdivisions;
    const smoothY = t * t * (3 - 2 * t);
    pts.push(
      new THREE.Vector3(
        a.x + (b.x - a.x) * t,
        a.y + (b.y - a.y) * smoothY,
        a.z + (b.z - a.z) * t,
      ),
    );
  }
  return pts;
}

function isPierBlockingRoadOrTunnel(x: number, z: number, layout: CityLayout): boolean {
  const halfRoad = layout.roadWidth * 0.5 + 1.4;
  for (const city of layout.cities) {
    if (
      x >= city.landMinX - 2 &&
      x <= city.landMaxX + 2 &&
      z >= city.landMinZ - 2 &&
      z <= city.landMaxZ + 2
    ) {
      for (const rx of city.roadCentersX) {
        if (Math.abs(x - rx) < halfRoad) return true;
      }
      for (const rz of city.roadCentersZ) {
        if (Math.abs(z - rz) < halfRoad) return true;
      }
    }
  }
  for (const t of ROAD_TUNNELS) {
    const along = t.axis === 'x' ? x : z;
    const cross = t.axis === 'x' ? z : x;
    if (along >= t.start - 2 && along <= t.end + 2 && Math.abs(cross - t.crossCenter) <= t.roadWidth * 0.5 + 2.5) {
      return true;
    }
  }
  return false;
}

export function buildTransitWorld(
  layout: CityLayout,
  enableShadows = true,
): TransitWorldRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Shared Architectural & Rail Materials
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.05 }),
  );
  const darkConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, metalness: 0.08 }),
  );
  const tunnelWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.08, side: THREE.DoubleSide }),
  );
  const tunnelCeilingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92, metalness: 0.1, side: THREE.DoubleSide }),
  );
  const tunnelAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.84, metalness: 0.05 }),
  );
  const railSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2e8, roughness: 0.28, metalness: 0.84 }),
  );
  const sleeperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94, metalness: 0.05 }),
  );
  const ballastMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.96 }),
  );
  const yellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.28, roughness: 0.5 }),
  );
  const whiteLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 }),
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      roughness: 0.14,
      metalness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  const platformDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78, metalness: 0.05 }),
  );
  const guardrailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.72 }),
  );

  const ledMatrices: THREE.Matrix4[] = [];
  const sleeperMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  // =========================================================================
  // 1. UNDERGROUND & UNDERWATER ROAD TUNNELS (7 Intercity Corridors)
  // =========================================================================
  const buildRoadTunnel = (t: RoadTunnelSpec) => {
    const tGroup = new THREE.Group();
    const totalLen = t.end - t.start;
    const roadHalf = t.roadWidth * 0.5;
    const outerHalf = roadHalf + 1.25;
    const roofStartAlong = t.start + t.rampLength - 3.5;
    const roofEndAlong = t.end - t.rampLength + 3.5;
    const roofLen = Math.max(4, roofEndAlong - roofStartAlong);
    const roofCenter = (roofStartAlong + roofEndAlong) * 0.5;

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: t.accentColor,
        emissive: t.accentColor,
        emissiveIntensity: 0.72,
        roughness: 0.35,
      }),
    );

    // Build smooth ramp deck segments (both ends)
    const buildRampMesh = (isStart: boolean) => {
      const segs = 18;
      const rStart = isStart ? t.start : t.end - t.rampLength;
      const rEnd = isStart ? t.start + t.rampLength : t.end;
      const step = (rEnd - rStart) / segs;

      for (let i = 0; i < segs; i++) {
        const a0 = rStart + i * step;
        const a1 = a0 + step;
        const y0 = getRoadTunnelFloorHeight(a0, t);
        const y1 = getRoadTunnelFloorHeight(a1, t);
        const midA = (a0 + a1) * 0.5;
        const midY = (y0 + y1) * 0.5;
        const dy = y1 - y0;
        const segHoriz = Math.abs(step);
        const segLen = Math.hypot(segHoriz, dy) + 0.06;
        const slopeAngle = Math.atan2(dy, segHoriz);

        const deck = new THREE.Mesh(
          trackGeo(
            t.axis === 'x'
              ? new THREE.BoxGeometry(segLen, 0.36, t.roadWidth + 1.8)
              : new THREE.BoxGeometry(t.roadWidth + 1.8, 0.36, segLen),
          ),
          tunnelAsphaltMat,
        );
        if (t.axis === 'x') {
          deck.position.set(midA, midY - 0.18, t.crossCenter);
          deck.rotation.z = slopeAngle;
        } else {
          deck.position.set(t.crossCenter, midY - 0.18, midA);
          deck.rotation.x = -slopeAngle;
        }
        deck.receiveShadow = enableShadows;
        tGroup.add(deck);

        // Retaining side walls rising up to surface y = +0.42 along the open ramp
        const isCovered = midA >= roofStartAlong && midA <= roofEndAlong;
        const wallTopY = isCovered ? t.ceilingY + 0.1 : 0.45;
        const wallH = Math.max(1.2, wallTopY - midY + 0.3);
        const wallY = midY - 0.25 + wallH * 0.5;
        for (const side of [-1, 1]) {
          const wall = new THREE.Mesh(
            trackGeo(
              t.axis === 'x'
                ? new THREE.BoxGeometry(segLen, wallH, 0.5)
                : new THREE.BoxGeometry(0.5, wallH, segLen),
            ),
            tunnelWallMat,
          );
          if (t.axis === 'x') {
            wall.position.set(midA, wallY, t.crossCenter + side * (outerHalf - 0.15));
          } else {
            wall.position.set(t.crossCenter + side * (outerHalf - 0.15), wallY, midA);
          }
          tGroup.add(wall);
        }

        // Yellow centerline stripe on ramp
        if (i % 2 === 0) {
          const dash = new THREE.Mesh(
            trackGeo(
              t.axis === 'x'
                ? new THREE.BoxGeometry(segLen * 0.65, 0.04, 0.24)
                : new THREE.BoxGeometry(0.24, 0.04, segLen * 0.65),
            ),
            yellowLineMat,
          );
          if (t.axis === 'x') {
            dash.position.set(midA, midY + 0.03, t.crossCenter);
            dash.rotation.z = slopeAngle;
          } else {
            dash.position.set(t.crossCenter, midY + 0.03, midA);
            dash.rotation.x = -slopeAngle;
          }
          tGroup.add(dash);
        }
      }
    };
    buildRampMesh(true);
    buildRampMesh(false);

    // Flat underground/underwater expressway tube
    const flatStart = t.start + t.rampLength;
    const flatEnd = t.end - t.rampLength;
    const flatLen = Math.max(2, flatEnd - flatStart);
    const flatCenter = (flatStart + flatEnd) * 0.5;

    const flatFloor = new THREE.Mesh(
      trackGeo(
        t.axis === 'x'
          ? new THREE.BoxGeometry(flatLen + 0.4, 0.45, t.roadWidth + 2.6)
          : new THREE.BoxGeometry(t.roadWidth + 2.6, 0.45, flatLen + 0.4),
      ),
      tunnelAsphaltMat,
    );
    flatFloor.position.set(
      t.axis === 'x' ? flatCenter : t.crossCenter,
      t.floorY - 0.22,
      t.axis === 'x' ? t.crossCenter : flatCenter,
    );
    flatFloor.receiveShadow = enableShadows;
    tGroup.add(flatFloor);

    // Continuous Tunnel Ceiling Roof Slab & Waterproof Side Walls
    const roofSlab = new THREE.Mesh(
      trackGeo(
        t.axis === 'x'
          ? new THREE.BoxGeometry(roofLen, 0.55, t.roadWidth + 2.9)
          : new THREE.BoxGeometry(t.roadWidth + 2.9, 0.55, roofLen),
      ),
      tunnelCeilingMat,
    );
    roofSlab.position.set(
      t.axis === 'x' ? roofCenter : t.crossCenter,
      t.ceilingY + 0.22,
      t.axis === 'x' ? t.crossCenter : roofCenter,
    );
    tGroup.add(roofSlab);

    const flatWallH = t.ceilingY - t.floorY + 0.45;
    for (const side of [-1, 1]) {
      const fWall = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(flatLen + 2.0, flatWallH, 0.55)
            : new THREE.BoxGeometry(0.55, flatWallH, flatLen + 2.0),
        ),
        tunnelWallMat,
      );
      fWall.position.set(
        t.axis === 'x' ? flatCenter : t.crossCenter + side * (outerHalf - 0.15),
        t.floorY + flatWallH * 0.5 - 0.2,
        t.axis === 'x' ? t.crossCenter + side * (outerHalf - 0.15) : flatCenter,
      );
      tGroup.add(fWall);

      // Glowing accent guide strip inside flat tunnel
      const guideStrip = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(flatLen, 0.14, 0.12)
            : new THREE.BoxGeometry(0.12, 0.14, flatLen),
        ),
        accentMat,
      );
      guideStrip.position.set(
        t.axis === 'x' ? flatCenter : t.crossCenter + side * (outerHalf - 0.45),
        t.floorY + 1.15,
        t.axis === 'x' ? t.crossCenter + side * (outerHalf - 0.45) : flatCenter,
      );
      tGroup.add(guideStrip);
    }

    // Lane dashes + ceiling LEDs along flat tube
    for (let pos = flatStart + 4; pos <= flatEnd - 4; pos += 8) {
      const dash = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(3.2, 0.04, 0.24)
            : new THREE.BoxGeometry(0.24, 0.04, 3.2),
        ),
        yellowLineMat,
      );
      dash.position.set(
        t.axis === 'x' ? pos : t.crossCenter,
        t.floorY + 0.02,
        t.axis === 'x' ? t.crossCenter : pos,
      );
      tGroup.add(dash);

      if (Math.round(pos) % 16 === 0) {
        dummy.position.set(
          t.axis === 'x' ? pos : t.crossCenter,
          t.ceilingY - 0.08,
          t.axis === 'x' ? t.crossCenter : pos,
        );
        dummy.rotation.set(0, t.axis === 'x' ? Math.PI * 0.5 : 0, 0);
        dummy.scale.set(2.2, 1, 1);
        dummy.updateMatrix();
        ledMatrices.push(dummy.matrix.clone());
      }
    }

    // Illuminated Portal Archway Gantries at both entrances (street level + tunnel mouth)
    const portalSignTex = trackTex(
      createTransitSignTexture(
        t.name,
        `${t.fromCityName} ↔ ${t.toCityName}`,
        `#${t.accentColor.toString(16).padStart(6, '0')}`,
        'TOL BAWAH',
      ),
    );
    const portalSignMat = trackMat(
      new THREE.MeshBasicMaterial({ map: portalSignTex, side: THREE.DoubleSide }),
    );

    for (const portalAlong of [t.start + 1.5, t.end - 1.5]) {
      const gantry = new THREE.Group();
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 4.8, 0.45)), darkConcreteMat);
        post.position.set(
          t.axis === 'x' ? portalAlong : t.crossCenter + side * (outerHalf - 0.1),
          2.4,
          t.axis === 'x' ? t.crossCenter + side * (outerHalf - 0.1) : portalAlong,
        );
        gantry.add(post);
      }
      const beam = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(0.65, 1.35, t.roadWidth + 2.8)
            : new THREE.BoxGeometry(t.roadWidth + 2.8, 1.35, 0.65),
        ),
        darkConcreteMat,
      );
      beam.position.set(
        t.axis === 'x' ? portalAlong : t.crossCenter,
        4.65,
        t.axis === 'x' ? t.crossCenter : portalAlong,
      );
      gantry.add(beam);

      const signFace = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(t.roadWidth + 0.6, 1.55)),
        portalSignMat,
      );
      signFace.position.set(
        t.axis === 'x' ? portalAlong : t.crossCenter,
        4.65,
        t.axis === 'x' ? t.crossCenter : portalAlong,
      );
      if (t.axis === 'x') {
        signFace.rotation.y = portalAlong < (t.start + t.end) * 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5;
        signFace.position.x += portalAlong < (t.start + t.end) * 0.5 ? -0.35 : 0.35;
      } else {
        signFace.rotation.y = portalAlong < (t.start + t.end) * 0.5 ? Math.PI : 0;
        signFace.position.z += portalAlong < (t.start + t.end) * 0.5 ? -0.35 : 0.35;
      }
      gantry.add(signFace);
      tGroup.add(gantry);
    }

    // Tunnel mouth fascia at roofStartAlong and roofEndAlong
    for (const mouthAlong of [roofStartAlong, roofEndAlong]) {
      const collar = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(0.9, 1.65, t.roadWidth + 2.9)
            : new THREE.BoxGeometry(t.roadWidth + 2.9, 1.65, 0.9),
        ),
        darkConcreteMat,
      );
      collar.position.set(
        t.axis === 'x' ? mouthAlong : t.crossCenter,
        t.ceilingY + 0.75,
        t.axis === 'x' ? t.crossCenter : mouthAlong,
      );
      const collarLight = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(1.0, 0.16, t.roadWidth + 2.2)
            : new THREE.BoxGeometry(t.roadWidth + 2.2, 0.16, 1.0),
        ),
        accentMat,
      );
      collarLight.position.set(
        t.axis === 'x' ? mouthAlong : t.crossCenter,
        t.ceilingY - 0.05,
        t.axis === 'x' ? t.crossCenter : mouthAlong,
      );
      tGroup.add(collar, collarLight);
    }

    // Guardrail rims along open ramp borders (y = 0.05..0.55)
    for (const rStart of [t.start, t.end - t.rampLength + 3.5]) {
      const rLen = t.rampLength - 3.5;
      const rCenter = rStart + rLen * 0.5;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          trackGeo(
            t.axis === 'x'
              ? new THREE.BoxGeometry(rLen, 0.24, 0.18)
              : new THREE.BoxGeometry(0.18, 0.24, rLen),
          ),
          guardrailMat,
        );
        rail.position.set(
          t.axis === 'x' ? rCenter : t.crossCenter + side * outerHalf,
          0.52,
          t.axis === 'x' ? t.crossCenter + side * outerHalf : rCenter,
        );
        tGroup.add(rail);
      }
    }

    void totalLen;
    group.add(tGroup);
  };

  for (const tunnel of ROAD_TUNNELS) {
    buildRoadTunnel(tunnel);
  }

  // =========================================================================
  // 2. RAIL LINES: MRT TUNNELS, LRT ELEVATED VIADUCTS & KERETA API TRACKS
  // =========================================================================
  const buildRailLineGeometry = (line: RailLineSpec) => {
    const lGroup = new THREE.Group();
    const lineAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: line.color,
        emissive: line.color,
        emissiveIntensity: 0.45,
        roughness: 0.38,
      }),
    );

    // 2A. Continuous Spline Trackbed, Twin Steel Rails, Viaduct/Embankment & Sleepers
    for (let i = 0; i < line.waypoints.length - 1; i++) {
      const a = line.waypoints[i];
      const b = line.waypoints[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const isSlope = Math.abs(b.y - a.y) > 0.2;
      const subs = isSlope ? Math.max(8, Math.round(segLen / 3.5)) : 1;
      const pts = buildRailSlopePoints(a, b, subs);

      for (let s = 0; s < pts.length - 1; s++) {
        const p0 = pts[s];
        const p1 = pts[s + 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const dz = p1.z - p0.z;
        const horiz = Math.hypot(dx, dz);
        const len = Math.hypot(dx, dy, dz) + 0.08;
        const yaw = Math.atan2(-dx, -dz);
        const pitch = Math.atan2(dy, Math.max(0.001, horiz));
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const mz = (p0.z + p1.z) * 0.5;

        const segPivot = new THREE.Group();
        segPivot.position.set(mx, my, mz);
        segPivot.rotation.set(pitch, yaw, 0, 'YXZ');

        // Ballast / Track Deck
        const deckW = line.mode === 'lrt' ? 4.6 : line.mode === 'mrt' ? 4.2 : 4.1;
        const deckH = line.mode === 'lrt' ? 0.85 : 0.36;
        const deck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(deckW, deckH, len)),
          line.mode === 'lrt' ? concreteMat : line.mode === 'mrt' ? darkConcreteMat : ballastMat,
        );
        deck.position.y = line.mode === 'lrt' ? -0.45 : -0.18;
        segPivot.add(deck);

        // Twin steel rails (gauge 1.44m)
        for (const rx of [-0.72, 0.72]) {
          const rail = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.11, 0.14, len)),
            railSteelMat,
          );
          rail.position.set(rx, 0.07, 0);
          segPivot.add(rail);
        }

        // LRT Elevated Viaduct Parapet Side Walls & Glowing Trim
        if (line.mode === 'lrt') {
          for (const side of [-1, 1]) {
            const wall = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.28, 0.95, len)),
              concreteMat,
            );
            wall.position.set(side * 2.22, 0.32, 0);
            const trim = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.1, 0.16, len)),
              lineAccentMat,
            );
            trim.position.set(side * 2.38, -0.35, 0);
            segPivot.add(wall, trim);
          }
        }

        lGroup.add(segPivot);

        // Sleepers along segment (for Kereta Api & LRT)
        if (line.mode !== 'mrt') {
          const stepCount = Math.max(1, Math.floor(len / 1.8));
          for (let k = 0; k < stepCount; k++) {
            const u = (k + 0.5) / stepCount;
            dummy.position.set(
              p0.x + dx * u,
              p0.y + dy * u + 0.02,
              p0.z + dz * u,
            );
            dummy.rotation.set(pitch, yaw, 0, 'YXZ');
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            sleeperMatrices.push(dummy.matrix.clone());
          }
        }
      }

      // LRT Elevated Viaduct T-Piers (every 26m, skipping road crossings)
      if (line.mode === 'lrt') {
        const pierCount = Math.max(1, Math.floor(segLen / 26));
        for (let p = 1; p <= pierCount; p++) {
          const u = p / (pierCount + 1);
          const px = a.x + (b.x - a.x) * u;
          const pz = a.z + (b.z - a.z) * u;
          if (isPierBlockingRoadOrTunnel(px, pz, layout)) continue;

          const pierCol = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.75, 0.95, 19.6, 10)),
            concreteMat,
          );
          pierCol.position.set(px, -0.6, pz);
          pierCol.castShadow = enableShadows;
          const pierCap = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(a.z === b.z ? 1.5 : 4.8, 0.7, a.x === b.x ? 1.5 : 4.8)),
            darkConcreteMat,
          );
          pierCap.position.set(px, 8.7, pz);
          lGroup.add(pierCol, pierCap);
        }
      }

      // Surface Kereta Api Catenary Portals
      if (line.mode === 'train' && !a.isTunnel && !b.isTunnel && !isSlope) {
        const gantries = Math.max(1, Math.floor(segLen / 28));
        const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z));
        for (let g = 1; g <= gantries; g++) {
          const u = g / (gantries + 1);
          const gx = a.x + (b.x - a.x) * u;
          const gz = a.z + (b.z - a.z) * u;
          const portal = new THREE.Group();
          portal.position.set(gx, a.y, gz);
          portal.rotation.y = yaw;
          for (const side of [-1.95, 1.95]) {
            const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 4.7, 0.18)), guardrailMat);
            mast.position.set(side, 2.35, 0);
            portal.add(mast);
          }
          const crossbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.18, 0.18)), guardrailMat);
          crossbar.position.set(0, 4.65, 0);
          portal.add(crossbar);
          lGroup.add(portal);
        }
      }
    }

    // 2B. Watertight Enclosed Subterranean / Underwater Tunnel Tubes (MRT + KA Underwater Tunnels)
    for (const seg of line.tunnelSegments ?? []) {
      const openLen = seg.rampLength > 0 ? Math.min(12.0, seg.rampLength * 0.43) : 0;
      const tStart = seg.start + openLen;
      const tEnd = seg.end - openLen;
      const isKa = line.mode === 'train';
      const flatStart = isKa ? seg.start + seg.rampLength : tStart;
      const flatEnd = isKa ? seg.end - seg.rampLength : tEnd;
      const flatLen = Math.max(4, flatEnd - flatStart);
      const flatCenter = (flatStart + flatEnd) * 0.5;
      const wallH = seg.ceilingY - seg.floorY + 0.55;

      // Flat middle tube ceiling
      const roof = new THREE.Mesh(
        trackGeo(
          seg.axis === 'x'
            ? new THREE.BoxGeometry(flatLen, 0.5, seg.halfWidth * 2 + 0.8)
            : new THREE.BoxGeometry(seg.halfWidth * 2 + 0.8, 0.5, flatLen),
        ),
        tunnelCeilingMat,
      );
      roof.position.set(
        seg.axis === 'x' ? flatCenter : seg.crossCenter,
        seg.ceilingY + 0.25,
        seg.axis === 'x' ? seg.crossCenter : flatCenter,
      );
      lGroup.add(roof);

      // Sloped waterproof concrete roof canopies over Kereta Api ramp mouths (from y=+0.55 at shoreline down to seg.ceilingY)
      if (isKa) {
        const rampMouthPairs: [number, number, number, number][] = [
          [tStart, flatStart, 0.55, seg.ceilingY],
          [flatEnd, tEnd, seg.ceilingY, 0.55],
        ];
        for (const [rA, rB, yA, yB] of rampMouthPairs) {
          const span = Math.max(1, rB - rA);
          const dy = yB - yA;
          const slopeLen = Math.hypot(span, dy) + 0.3;
          const slopePitch = Math.atan2(dy, span);
          const slopeMesh = new THREE.Mesh(
            trackGeo(
              seg.axis === 'x'
                ? new THREE.BoxGeometry(slopeLen, 0.55, seg.halfWidth * 2 + 0.9)
                : new THREE.BoxGeometry(seg.halfWidth * 2 + 0.9, 0.55, slopeLen),
            ),
            tunnelCeilingMat,
          );
          slopeMesh.position.set(
            seg.axis === 'x' ? (rA + rB) * 0.5 : seg.crossCenter,
            (yA + yB) * 0.5 + 0.25,
            seg.axis === 'x' ? seg.crossCenter : (rA + rB) * 0.5,
          );
          if (seg.axis === 'x') {
            slopeMesh.rotation.z = slopePitch;
          } else {
            slopeMesh.rotation.x = -slopePitch;
          }
          lGroup.add(slopeMesh);
        }
      }

      const fullTubeLen = Math.max(4, tEnd - tStart);
      const fullTubeCenter = (tStart + tEnd) * 0.5;
      const effectiveWallH = isKa ? Math.max(wallH, 0.65 - seg.floorY + 0.5) : wallH;
      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(
          trackGeo(
            seg.axis === 'x'
              ? new THREE.BoxGeometry(fullTubeLen + openLen * 1.4, effectiveWallH, 0.48)
              : new THREE.BoxGeometry(0.48, effectiveWallH, fullTubeLen + openLen * 1.4),
          ),
          tunnelWallMat,
        );
        wall.position.set(
          seg.axis === 'x' ? fullTubeCenter : seg.crossCenter + side * (seg.halfWidth + 0.2),
          seg.floorY + effectiveWallH * 0.5 - 0.3,
          seg.axis === 'x' ? seg.crossCenter + side * (seg.halfWidth + 0.2) : fullTubeCenter,
        );
        lGroup.add(wall);

        const stripe = new THREE.Mesh(
          trackGeo(
            seg.axis === 'x'
              ? new THREE.BoxGeometry(flatLen, 0.18, 0.1)
              : new THREE.BoxGeometry(0.1, 0.18, flatLen),
          ),
          lineAccentMat,
        );
        stripe.position.set(
          seg.axis === 'x' ? flatCenter : seg.crossCenter + side * (seg.halfWidth - 0.08),
          seg.floorY + 1.4,
          seg.axis === 'x' ? seg.crossCenter + side * (seg.halfWidth - 0.08) : flatCenter,
        );
        lGroup.add(stripe);
      }

      // Tunnel Ceiling LEDs along covered flat tunnel
      for (let pos = flatStart + 6; pos <= flatEnd - 6; pos += 14) {
        dummy.position.set(
          seg.axis === 'x' ? pos : seg.crossCenter,
          seg.ceilingY - 0.06,
          seg.axis === 'x' ? seg.crossCenter : pos,
        );
        dummy.rotation.set(0, seg.axis === 'x' ? Math.PI * 0.5 : 0, 0);
        dummy.scale.set(1.6, 1, 1);
        dummy.updateMatrix();
        ledMatrices.push(dummy.matrix.clone());
      }

      // Stone & Steel Rail Tunnel Portals at KA Tunnel Mouths
      if (isKa) {
        const portalTex = trackTex(
          createTransitSignTexture(
            'TEROWONGAN KERETA API',
            `${line.shortName} · Lintas Bawah Laut`,
            line.colorHex,
            'KA',
          ),
        );
        const portalSignMat = trackMat(
          new THREE.MeshBasicMaterial({ map: portalTex, side: THREE.DoubleSide }),
        );
        for (const mouthAlong of [tStart, tEnd]) {
          const portal = new THREE.Group();
          const px = seg.axis === 'x' ? mouthAlong : seg.crossCenter;
          const pz = seg.axis === 'x' ? seg.crossCenter : mouthAlong;
          portal.position.set(px, 0.1, pz);
          portal.rotation.y = seg.axis === 'x' ? Math.PI * 0.5 : 0;

          const leftCol = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 5.4, 1.4)), darkConcreteMat);
          leftCol.position.set(-seg.halfWidth - 0.1, 1.2, 0);
          const rightCol = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 5.4, 1.4)), darkConcreteMat);
          rightCol.position.set(seg.halfWidth + 0.1, 1.2, 0);
          const lintel = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(seg.halfWidth * 2 + 1.4, 1.6, 1.5)),
            darkConcreteMat,
          );
          lintel.position.set(0, 3.6, 0);
          const signA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 1.35)), portalSignMat);
          signA.position.set(0, 3.6, 0.8);
          const signB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 1.35)), portalSignMat);
          signB.position.set(0, 3.6, -0.8);
          signB.rotation.y = Math.PI;
          portal.add(leftCol, rightCol, lintel, signA, signB);
          lGroup.add(portal);
        }
      }
    }

    group.add(lGroup);
  };

  for (const line of RAIL_LINES) {
    buildRailLineGeometry(line);
  }

  // Instanced Sleepers & Tunnel LEDs
  if (sleeperMatrices.length > 0) {
    const sleeperGeo = trackGeo(new THREE.BoxGeometry(2.35, 0.1, 0.28));
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperMatrices.length);
    sleeperMatrices.forEach((m, idx) => sleeperInst.setMatrixAt(idx, m));
    sleeperInst.instanceMatrix.needsUpdate = true;
    sleeperInst.computeBoundingSphere();
    group.add(sleeperInst);
  }
  if (ledMatrices.length > 0) {
    const ledGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.1, 3.4));
    const ledInst = new THREE.InstancedMesh(ledGeo, ledStripMat, ledMatrices.length);
    ledMatrices.forEach((m, idx) => ledInst.setMatrixAt(idx, m));
    ledInst.instanceMatrix.needsUpdate = true;
    ledInst.computeBoundingSphere();
    group.add(ledInst);
  }

  // =========================================================================
  // 3. STATIONS (Street Entrance Kiosks + Underground MRT / Sky LRT / KA Platforms)
  // =========================================================================
  const buildStation = (st: RailStationSpec) => {
    const stGroup = new THREE.Group();
    const accentHex = `#${st.accentColor.toString(16).padStart(6, '0')}`;
    const modeBadge = st.mode === 'mrt' ? 'MRT' : st.mode === 'lrt' ? 'LRT' : 'KA';
    const modeLabel =
      st.mode === 'mrt'
        ? 'Akses Stasiun MRT Bawah Tanah [E]'
        : st.mode === 'lrt'
          ? 'Akses Stasiun LRT Layang [E]'
          : 'Stasiun Kereta Api Antar Kota [E]';

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: st.accentColor,
        emissive: st.accentColor,
        emissiveIntensity: 0.65,
        roughness: 0.32,
      }),
    );
    const signTex = trackTex(createTransitSignTexture(st.name, modeLabel, accentHex, modeBadge));
    const signMat = trackMat(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));

    // 3A. Street-level Entrance Headhouse / Escalator Kiosk
    const kiosk = new THREE.Group();
    kiosk.position.set(st.entranceX, st.entranceY, st.entranceZ);
    kiosk.rotation.y = st.entranceYaw;

    const kBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.18, 2.4)), darkConcreteMat);
    kBase.position.y = 0.09;
    const kBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.8, 0.25)), darkConcreteMat);
    kBack.position.set(0, 1.5, -0.95);
    const kRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.7, 0.22, 2.7)), darkConcreteMat);
    kRoof.position.set(0, 3.0, 0);
    kRoof.castShadow = enableShadows;
    const kStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.76, 0.14, 2.76)), accentMat);
    kStripe.position.set(0, 3.15, 0);
    const kGlassL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.6, 2.2)), glassMat);
    kGlassL.position.set(-1.55, 1.5, 0);
    const kGlassR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.6, 2.2)), glassMat);
    kGlassR.position.set(1.55, 1.5, 0);
    const kSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.3, 0.92)), signMat);
    kSign.position.set(0, 3.72, 0);
    const kBeacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14)), accentMat);
    kBeacon.position.set(0, 0.2, 0.4);
    kiosk.add(kBase, kBack, kRoof, kStripe, kGlassL, kGlassR, kSign, kBeacon);
    stGroup.add(kiosk);

    // 3B. Station Platform Deck (Subterranean MRT / Skyway LRT / Surface KA)
    const plat = new THREE.Group();
    plat.position.set(st.platformX, st.platformY, st.platformZ);
    const isX = st.axis === 'x';
    const platLen = 28;
    const platW = st.mode === 'mrt' ? 8.2 : 5.4;

    const pFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen : platW, 0.55, isX ? platW : platLen)),
      platformDeckMat,
    );
    pFloor.position.y = -0.275;
    pFloor.receiveShadow = enableShadows;
    plat.add(pFloor);

    // Tactile yellow platform edge closest to track
    const dirToTrack = isX
      ? Math.sign(st.trackZ - st.platformZ) || 1
      : Math.sign(st.trackX - st.platformX) || 1;
    const safetyLine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen - 0.6 : 0.35, 0.04, isX ? 0.35 : platLen - 0.6)),
      yellowLineMat,
    );
    safetyLine.position.set(
      isX ? 0 : dirToTrack * (platW * 0.5 - 0.45),
      0.02,
      isX ? dirToTrack * (platW * 0.5 - 0.45) : 0,
    );
    plat.add(safetyLine);

    // Platform canopy / MRT underground ceiling & columns
    const canopyH = st.mode === 'mrt' ? 3.55 : 3.75;
    const pRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen : platW + 1.2, 0.36, isX ? platW + 1.2 : platLen)),
      st.mode === 'mrt' ? tunnelCeilingMat : darkConcreteMat,
    );
    pRoof.position.y = canopyH;
    plat.add(pRoof);

    // Light strip under platform canopy
    const pLight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen - 3 : 0.42, 0.1, isX ? 0.42 : platLen - 3)),
      ledStripMat,
    );
    pLight.position.y = canopyH - 0.22;
    plat.add(pLight);

    // Columns + Back Screen Wall + Station Sign
    for (const cOff of [-10, 0, 10]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, canopyH, 10)), guardrailMat);
      col.position.set(
        isX ? cOff : -dirToTrack * (platW * 0.5 - 0.6),
        canopyH * 0.5,
        isX ? -dirToTrack * (platW * 0.5 - 0.6) : cOff,
      );
      plat.add(col);
    }

    const pSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 1.35)), signMat);
    pSign.position.set(
      isX ? 0 : -dirToTrack * (platW * 0.45),
      2.65,
      isX ? -dirToTrack * (platW * 0.45) : 0,
    );
    pSign.rotation.y = isX ? (dirToTrack > 0 ? 0 : Math.PI) : dirToTrack > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    plat.add(pSign);

    // Glass barrier on MRT platform edge (modern safety doors frame)
    if (st.mode === 'mrt') {
      const psd = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isX ? platLen - 2 : 0.12, 1.55, isX ? 0.12 : platLen - 2)),
        glassMat,
      );
      psd.position.set(
        isX ? 0 : dirToTrack * (platW * 0.5 - 0.18),
        0.78,
        isX ? dirToTrack * (platW * 0.5 - 0.18) : 0,
      );
      plat.add(psd);
    }

    // Platform benches & accent stripe
    for (const bOff of [-6, 6]) {
      const bench = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isX ? 2.4 : 0.65, 0.45, isX ? 0.65 : 2.4)),
        accentMat,
      );
      bench.position.set(
        isX ? bOff : -dirToTrack * (platW * 0.25),
        0.25,
        isX ? -dirToTrack * (platW * 0.25) : bOff,
      );
      plat.add(bench);
    }

    stGroup.add(plat);
    group.add(stGroup);
  };

  for (const st of RAIL_STATIONS) {
    buildStation(st);
  }

  // =========================================================================
  // 4. ARTICULATED COMPOSITE 3D TRAINS (MRT, LRT & KERETA API EKSPRES)
  // =========================================================================
  const trainVisuals = new Map<string, BuiltTrainVisual>();
  const carWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.48,
      roughness: 0.15,
      metalness: 0.65,
    }),
  );
  const trainRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.2 }),
  );
  const trainUnderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.45 }),
  );
  const headlampMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 1.8 }),
  );

  const buildTrainCar = (
    mode: RailMode,
    bodyMat: THREE.Material,
    accentMat: THREE.Material,
    len: number,
    wid: number,
    isLead: boolean,
  ): THREE.Group => {
    const car = new THREE.Group();
    car.rotation.order = 'YXZ';
    const bodyH = mode === 'train' ? 2.85 : mode === 'mrt' ? 2.55 : 2.35;

    // 1. Undercarriage chassis + bogies
    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.92, 0.52, len * 0.96)), trainUnderMat);
    chassis.position.y = 0.42;
    car.add(chassis);

    for (const bz of [-len * 0.3, len * 0.3]) {
      const bogie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.88, 0.42, 1.65)), trainUnderMat);
      bogie.position.set(0, 0.25, bz);
      car.add(bogie);
    }

    // 2. Main passenger / locomotive shell
    const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid, bodyH, len)), bodyMat);
    shell.position.y = 0.65 + bodyH * 0.5;
    shell.castShadow = enableShadows;
    car.add(shell);

    // 3. Livery accent stripe
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid + 0.04, 0.36, len + 0.02)), accentMat);
    stripe.position.y = 1.25;
    car.add(stripe);

    // 4. Side illuminated window band
    const winBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wid + 0.05, 0.78, len * 0.84)),
      carWindowMat,
    );
    winBand.position.y = 0.65 + bodyH * 0.62;
    car.add(winBand);

    // 5. Roof cowling & HVAC / pantograph
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.86, 0.22, len * 0.94)), trainRoofMat);
    roof.position.y = 0.65 + bodyH + 0.1;
    car.add(roof);

    const hvac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.52, 0.24, 1.8)), trainUnderMat);
    hvac.position.set(0, 0.65 + bodyH + 0.28, 0);
    car.add(hvac);

    // 6. Aerodynamic nose & headlights on lead/tail cars (local -Z is forward)
    if (isLead) {
      const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.94, bodyH * 0.82, 0.85)), bodyMat);
      nose.position.set(0, 0.65 + bodyH * 0.42, -len * 0.5 - 0.32);
      nose.rotation.x = 0.16;
      const cabGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(wid * 0.78, 0.85, 0.14)),
        carWindowMat,
      );
      cabGlass.position.set(0, 0.65 + bodyH * 0.64, -len * 0.5 - 0.72);
      cabGlass.rotation.x = 0.16;
      car.add(nose, cabGlass);

      for (const hx of [-wid * 0.28, wid * 0.28]) {
        const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), headlampMat);
        lamp.position.set(hx, 1.05, -len * 0.5 - 0.76);
        car.add(lamp);
      }
    }

    if (mode === 'lrt' && isLead) {
      const panto = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.55, 0.16)), guardrailMat);
      panto.position.set(0, 0.65 + bodyH + 0.52, 0.8);
      car.add(panto);
    }

    return car;
  };

  const ensureTrainVisual = (tr: RailTrainState): BuiltTrainVisual | null => {
    const existing = trainVisuals.get(tr.id);
    if (existing) return existing;
    const line = RAIL_LINES.find((l) => l.id === tr.lineId);
    if (!line) return null;

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: tr.color, roughness: 0.34, metalness: 0.32 }),
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: tr.accentColor, roughness: 0.32, metalness: 0.24 }),
    );

    const cars: THREE.Group[] = [];
    for (let c = 0; c < tr.carCount; c++) {
      const car = buildTrainCar(
        tr.mode,
        bodyMat,
        accentMat,
        tr.carLength,
        tr.carWidth,
        c === 0,
      );
      group.add(car);
      cars.push(car);
    }

    const built: BuiltTrainVisual = {
      trainId: tr.id,
      line,
      cars,
      headlightMeshes: [],
    };
    trainVisuals.set(tr.id, built);
    return built;
  };

  const updateTrains = (trains: RailTrainState[], elapsedTime: number) => {
    void elapsedTime;
    for (let i = 0; i < trains.length; i++) {
      const tr = trains[i];
      const vis = ensureTrainVisual(tr);
      if (!vis) continue;
      const spacing = tr.carLength + 0.45;
      const centerOffset = (vis.cars.length - 1) * 0.5;
      for (let c = 0; c < vis.cars.length; c++) {
        const carDist = tr.distanceAlong - (c - centerOffset) * spacing * tr.direction;
        const pose = evaluateRailLinePose(vis.line, carDist, tr.direction);
        const car = vis.cars[c];
        car.position.set(pose.x, pose.y, pose.z);
        car.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
      }
    }
  };

  return {
    group,
    updateTrains,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
