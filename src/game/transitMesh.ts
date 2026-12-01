import * as THREE from 'three';
import {
  evaluateRailLinePose,
  getRoadTunnelFloorHeight,
  RAIL_LINES,
  RAIL_STATIONS,
  ROAD_TUNNELS,
  subtractRectsFromRect,
  type RailLineSpec,
  type RailMode,
  type RailStationSpec,
  type RailTrainState,
  type Rect2D,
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
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 148, 512, 12);

  // Left mode badge
  ctx.fillStyle = accentCss;
  ctx.beginPath();
  ctx.roundRect(18, 32, 108, 96, 14);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 72, 82);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title.slice(0, 32), 140, 62);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(subtitle.slice(0, 38), 140, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFidsBoardTexture(
  stationCode: string,
  stationName: string,
  accentCss: string,
  modeLabel: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  // Header
  ctx.fillStyle = '#111827';
  ctx.fillRect(8, 8, 496, 44);
  ctx.fillStyle = accentCss;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${stationCode} · ${modeLabel}`, 18, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'right';
  ctx.fillText(stationName.slice(0, 22).toUpperCase(), 492, 30);

  // Timetable rows
  const rows = [
    ['JALUR 1', 'EKSPRES SENTRAL', '2 MNT', '#4ade80'],
    ['JALUR 2', 'KORIDOR NUSANTARA', '5 MNT', '#facc15'],
    ['JALUR 3', 'LINTAS PESISIR', '8 MNT', '#38bdf8'],
  ];
  rows.forEach(([line, dest, eta, etaColor], idx) => {
    const y = 76 + idx * 38;
    ctx.fillStyle = idx % 2 === 0 ? '#0f172a' : '#131c2e';
    ctx.fillRect(12, y - 15, 488, 32);
    ctx.fillStyle = accentCss;
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(line, 20, y + 1);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(dest, 118, y + 1);
    ctx.fillStyle = etaColor;
    ctx.textAlign = 'right';
    ctx.fillText(eta, 488, y + 1);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStationClockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = i % 3 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * 88, 128 - Math.cos(a) * 88);
    ctx.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106);
    ctx.stroke();
  }
  // Hour & minute hands (10:10 iconic railway clock pose)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(82, 92);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(186, 78);
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(128, 128, 9, 0, Math.PI * 2);
  ctx.fill();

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

function getCityContainingPoint(x: number, z: number, layout: CityLayout) {
  for (const city of layout.cities) {
    if (
      x >= city.landMinX - 2 &&
      x <= city.landMaxX + 2 &&
      z >= city.landMinZ - 2 &&
      z <= city.landMaxZ + 2
    ) {
      return city;
    }
  }
  return null;
}

function isLrtPortalPierBlocked(
  x: number,
  z: number,
  isAlongX: boolean,
  layout: CityLayout,
): boolean {
  const halfRoad = layout.roadWidth * 0.5 + 2.2;
  const city = getCityContainingPoint(x, z, layout);
  if (city) {
    if (isAlongX) {
      for (const rx of city.roadCentersX) {
        if (Math.abs(x - rx) < halfRoad) return true;
      }
    } else {
      for (const rz of city.roadCentersZ) {
        if (Math.abs(z - rz) < halfRoad) return true;
      }
    }
  }
  for (const st of RAIL_STATIONS) {
    if (st.mode === 'lrt' && Math.hypot(x - st.platformX, z - st.platformZ) < 15.5) {
      return true;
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
  const bronzeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.76 }),
  );
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65, metalness: 0.12 }),
  );
  const warmLobbyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  );
  const skylightGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.6,
      roughness: 0.12,
      metalness: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  const shedZincMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.58, side: THREE.DoubleSide }),
  );
  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 }),
  );
  const seawallStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x717882, roughness: 0.9, metalness: 0.04 }),
  );
  const sharedClockTex = trackTex(createStationClockTexture());
  const sharedClockMat = trackMat(
    new THREE.MeshBasicMaterial({ map: sharedClockTex }),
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

      // LRT Elevated Viaduct Piers: Twin-Column Concrete Portal Straddle Piers on city land (sidewalk ±5.85m), Marine T-Piers over open water
      if (line.mode === 'lrt') {
        const isAlongX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z);
        const deckY = a.y;
        const pierCount = Math.max(1, Math.floor(segLen / 22));
        for (let p = 1; p <= pierCount; p++) {
          const u = p / (pierCount + 1);
          const px = a.x + (b.x - a.x) * u;
          const pz = a.z + (b.z - a.z) * u;
          if (isLrtPortalPierBlocked(px, pz, isAlongX, layout)) continue;

          const city = getCityContainingPoint(px, pz, layout);
          if (city) {
            // Twin sidewalk columns straddling the 10m road cleanly (offset ±5.85m)
            const colH = deckY - 0.88;
            for (const side of [-1, 1]) {
              const cx = isAlongX ? px : px + side * 5.85;
              const cz = isAlongX ? pz + side * 5.85 : pz;
              const footing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.45, 1.15)), darkConcreteMat);
              footing.position.set(cx, 0.22, cz);
              const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, colH, 0.72)), concreteMat);
              col.position.set(cx, colH * 0.5 + 0.05, cz);
              col.castShadow = enableShadows;
              lGroup.add(footing, col);
            }
            // Crosshead portal girder spanning across road right beneath the viaduct deck
            const girder = new THREE.Mesh(
              trackGeo(isAlongX ? new THREE.BoxGeometry(1.05, 0.86, 12.6) : new THREE.BoxGeometry(12.6, 0.86, 1.05)),
              darkConcreteMat,
            );
            girder.position.set(px, deckY - 1.12, pz);
            girder.castShadow = enableShadows;
            const saddle = new THREE.Mesh(
              trackGeo(isAlongX ? new THREE.BoxGeometry(1.1, 0.25, 4.9) : new THREE.BoxGeometry(4.9, 0.25, 1.1)),
              bronzeSteelMat,
            );
            saddle.position.set(px, deckY - 0.86, pz);
            lGroup.add(girder, saddle);
          } else {
            // Over open ocean: single sturdy marine T-pier rooted down to seabed (y = -13.8)
            const topY = deckY - 0.9;
            const marineH = topY + 13.8;
            const pierCol = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(0.72, 0.95, marineH, 10)),
              concreteMat,
            );
            pierCol.position.set(px, -13.8 + marineH * 0.5, pz);
            pierCol.castShadow = enableShadows;
            const waterlineCollar = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 1.6, 10)),
              darkConcreteMat,
            );
            waterlineCollar.position.set(px, -0.45, pz);
            const pierCap = new THREE.Mesh(
              trackGeo(isAlongX ? new THREE.BoxGeometry(1.55, 0.8, 4.9) : new THREE.BoxGeometry(4.9, 0.8, 1.55)),
              darkConcreteMat,
            );
            pierCap.position.set(px, deckY - 1.05, pz);
            lGroup.add(pierCol, waterlineCollar, pierCap);
          }
        }
      }

      // Surface Kereta Api Coastal Stone Seawall Embankments & Catenary Portals
      if (line.mode === 'train' && !a.isTunnel && !b.isTunnel && !isSlope) {
        const isAlongX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z);
        const embMinX = isAlongX ? Math.min(a.x, b.x) : a.x - 3.35;
        const embMaxX = isAlongX ? Math.max(a.x, b.x) : a.x + 3.35;
        const embMinZ = isAlongX ? a.z - 3.35 : Math.min(a.z, b.z);
        const embMaxZ = isAlongX ? a.z + 3.35 : Math.max(a.z, b.z);
        const tunnelCuts: Rect2D[] = (line.tunnelSegments ?? []).map((seg) =>
          seg.axis === 'x'
            ? { minX: seg.start, maxX: seg.end, minZ: seg.crossCenter - 5, maxZ: seg.crossCenter + 5 }
            : { minX: seg.crossCenter - 5, maxX: seg.crossCenter + 5, minZ: seg.start, maxZ: seg.end },
        );
        for (const r of subtractRectsFromRect(
          { minX: embMinX, maxX: embMaxX, minZ: embMinZ, maxZ: embMaxZ },
          tunnelCuts,
        )) {
          const rw = r.maxX - r.minX;
          const rd = r.maxZ - r.minZ;
          const cx = (r.minX + r.maxX) * 0.5;
          const cz = (r.minZ + r.maxZ) * 0.5;
          // Solid coastal seawall plinth from seabed (-13.8) up to +0.08 so surface tracks never float over ocean
          const seawall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, 13.88, rd)), seawallStoneMat);
          seawall.position.set(cx, -6.86, cz);
          seawall.receiveShadow = enableShadows;
          const coping = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(rw + 0.16, 0.22, rd + 0.16)),
            graniteMat,
          );
          coping.position.set(cx, 0.04, cz);
          coping.receiveShadow = enableShadows;
          lGroup.add(seawall, coping);
        }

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

      const cutInterval = (start: number, end: number, cuts: Array<[number, number]>): Array<[number, number]> => {
        let spans: Array<[number, number]> = [[start, end]];
        for (const [cs, ce] of cuts) {
          const next: Array<[number, number]> = [];
          for (const [sa, sb] of spans) {
            if (ce <= sa + 0.1 || cs >= sb - 0.1) {
              next.push([sa, sb]);
            } else {
              if (sa < cs - 0.1) next.push([sa, cs]);
              if (ce < sb - 0.1) next.push([ce, sb]);
            }
          }
          spans = next;
        }
        return spans.filter(([sa, sb]) => sb - sa > 0.5);
      };

      const mrtStations = line.mode === 'mrt' ? RAIL_STATIONS.filter((s) => s.lineId === line.id) : [];
      const mrtRoofCuts: Array<[number, number]> = mrtStations.map((s) => {
        const along = seg.axis === 'x' ? s.platformX : s.platformZ;
        return [along - 15.2, along + 15.2];
      });

      // Flat middle tube ceiling (cut open inside MRT station caverns)
      for (const [rStart, rEnd] of cutInterval(flatStart, flatEnd, mrtRoofCuts)) {
        const rLen = rEnd - rStart;
        const rCenter = (rStart + rEnd) * 0.5;
        const roof = new THREE.Mesh(
          trackGeo(
            seg.axis === 'x'
              ? new THREE.BoxGeometry(rLen, 0.5, seg.halfWidth * 2 + 0.8)
              : new THREE.BoxGeometry(seg.halfWidth * 2 + 0.8, 0.5, rLen),
          ),
          tunnelCeilingMat,
        );
        roof.position.set(
          seg.axis === 'x' ? rCenter : seg.crossCenter,
          seg.ceilingY + 0.25,
          seg.axis === 'x' ? seg.crossCenter : rCenter,
        );
        lGroup.add(roof);
      }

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
      const effectiveWallH = isKa ? Math.max(wallH, 0.65 - seg.floorY + 0.5) : wallH;
      const wallSpanStart = tStart - openLen * 0.7;
      const wallSpanEnd = tEnd + openLen * 0.7;
      void fullTubeLen;
      for (const side of [-1, 1]) {
        const wallCuts: Array<[number, number]> = mrtStations
          .filter((s) => Math.sign((seg.axis === 'x' ? s.platformZ : s.platformX) - seg.crossCenter) === side)
          .map((s) => {
            const along = seg.axis === 'x' ? s.platformX : s.platformZ;
            return [along - 15.2, along + 15.2];
          });

        for (const [wStart, wEnd] of cutInterval(wallSpanStart, wallSpanEnd, wallCuts)) {
          const wLen = wEnd - wStart;
          const wCenter = (wStart + wEnd) * 0.5;
          const wall = new THREE.Mesh(
            trackGeo(
              seg.axis === 'x'
                ? new THREE.BoxGeometry(wLen, effectiveWallH, 0.48)
                : new THREE.BoxGeometry(0.48, effectiveWallH, wLen),
            ),
            tunnelWallMat,
          );
          wall.position.set(
            seg.axis === 'x' ? wCenter : seg.crossCenter + side * (seg.halfWidth + 0.2),
            seg.floorY + effectiveWallH * 0.5 - 0.3,
            seg.axis === 'x' ? seg.crossCenter + side * (seg.halfWidth + 0.2) : wCenter,
          );
          lGroup.add(wall);
        }

        for (const [sStart, sEnd] of cutInterval(flatStart, flatEnd, wallCuts)) {
          const sLen = sEnd - sStart;
          const sCenter = (sStart + sEnd) * 0.5;
          const stripe = new THREE.Mesh(
            trackGeo(
              seg.axis === 'x'
                ? new THREE.BoxGeometry(sLen, 0.18, 0.1)
                : new THREE.BoxGeometry(0.1, 0.18, sLen),
            ),
            lineAccentMat,
          );
          stripe.position.set(
            seg.axis === 'x' ? sCenter : seg.crossCenter + side * (seg.halfWidth - 0.08),
            seg.floorY + 1.4,
            seg.axis === 'x' ? seg.crossCenter + side * (seg.halfWidth - 0.08) : sCenter,
          );
          lGroup.add(stripe);
        }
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
  // 3. REALISTIC ARCHITECTURAL STATIONS & TERMINALS (MRT / LRT / KERETA API)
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
          : 'Terminal Kereta Api Antar Kota [E]';

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: st.accentColor,
        emissive: st.accentColor,
        emissiveIntensity: 0.62,
        roughness: 0.3,
      }),
    );
    const signTex = trackTex(createTransitSignTexture(st.name, modeLabel, accentHex, modeBadge));
    const signMat = trackMat(new THREE.MeshBasicMaterial({ map: signTex }));
    const fidsTex = trackTex(createFidsBoardTexture(st.shortCode, st.name, accentHex, modeBadge));
    const fidsMat = trackMat(new THREE.MeshBasicMaterial({ map: fidsTex }));

    const isX = st.axis === 'x';
    const dirToTrack = isX
      ? Math.sign(st.trackZ - st.platformZ) || 1
      : Math.sign(st.trackX - st.platformX) || 1;
    const platYaw = isX ? (dirToTrack > 0 ? 0 : Math.PI) : dirToTrack > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

    // -----------------------------------------------------------------------
    // 3A. STREET-LEVEL ARCHITECTURAL HEADHOUSE / CONCOURSE HALL / TOWER
    // -----------------------------------------------------------------------
    const headhouse = new THREE.Group();
    headhouse.position.set(st.entranceX, st.entranceY, st.entranceZ);
    headhouse.rotation.y = st.entranceYaw;

    if (st.mode === 'mrt') {
      // Modern Sloped Glass-and-Steel Escalator Entrance Pavilion
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.2, 2.5)), graniteMat);
      plinth.position.y = 0.1;
      headhouse.add(plinth);

      // Sloped structural portal profile along local Z (-1.1..+1.1) extruded along X
      const canopyShape = new THREE.Shape();
      canopyShape.moveTo(-1.15, 0.2);
      canopyShape.lineTo(-1.15, 3.35);
      canopyShape.lineTo(1.15, 2.25);
      canopyShape.lineTo(1.15, 2.0);
      canopyShape.lineTo(-0.92, 3.05);
      canopyShape.lineTo(-0.92, 0.2);
      canopyShape.closePath();
      const canopyGeo = trackGeo(
        new THREE.ExtrudeGeometry(canopyShape, { depth: 4.8, bevelEnabled: false }),
      );
      canopyGeo.rotateY(Math.PI * 0.5);
      canopyGeo.translate(-2.4, 0, 0);
      const slopedShell = new THREE.Mesh(canopyGeo, bronzeSteelMat);
      slopedShell.castShadow = enableShadows;
      headhouse.add(slopedShell);

      // Sloped clear-cyan skylight glass panes + 4 steel mullions
      const glassRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.08, 2.45)), skylightGlassMat);
      glassRoof.position.set(0, 2.78, 0);
      glassRoof.rotation.x = 0.44;
      const sideGlassL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.35, 2.1)), glassMat);
      sideGlassL.position.set(-2.3, 1.35, 0);
      const sideGlassR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.35, 2.1)), glassMat);
      sideGlassR.position.set(2.3, 1.35, 0);
      headhouse.add(glassRoof, sideGlassL, sideGlassR);

      for (const mx of [-1.5, -0.5, 0.5, 1.5]) {
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.16, 2.48)), brushedSteelMat);
        rib.position.set(mx, 2.8, 0);
        rib.rotation.x = 0.44;
        headhouse.add(rib);
      }

      // Visible Descending Escalator Steps & Stainless Balustrades inside Pavilion
      const shaftPit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 1.5)), tunnelCeilingMat);
      shaftPit.position.set(0, 0.16, -0.2);
      headhouse.add(shaftPit);
      for (let step = 0; step < 6; step++) {
        const stMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.14, 0.24)), brushedSteelMat);
        stMesh.position.set(-0.55, 0.22 - step * 0.08, -0.65 + step * 0.2);
        headhouse.add(stMesh);
      }
      for (const bx of [-1.4, -0.2, 0.2, 1.4]) {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 1.6)), brushedSteelMat);
        rail.position.set(bx, 0.58, 0);
        headhouse.add(rail);
      }

      // Illuminated MRT Totem Pylon & Back-to-Back Forward-Reading Fascia Signs
      const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 4.4, 0.36)), bronzeSteelMat);
      pylon.position.set(2.55, 2.2, 0.85);
      pylon.castShadow = enableShadows;
      const pylonBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 4.2, 0.12)), accentMat);
      pylonBand.position.set(2.55, 2.2, 1.0);
      const signHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 1.18, 0.16)), bronzeSteelMat);
      signHousing.position.set(0, 3.65, -0.82);
      const headerSignF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 1.1)), signMat);
      headerSignF.position.set(0, 3.65, -0.73);
      const headerSignB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 1.1)), signMat);
      headerSignB.position.set(0, 3.65, -0.91);
      headerSignB.rotation.y = Math.PI;
      const glowPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16)), accentMat);
      glowPad.position.set(0.65, 0.22, 0.65);
      headhouse.add(pylon, pylonBand, signHousing, headerSignF, headerSignB, glowPad);
    } else if (st.mode === 'lrt') {
      // Multi-Story Glass Lift & Escalator Headhouse Tower connecting cleanly up to Elevated Platform
      const towerH = Math.max(10.5, st.platformY - st.entranceY + 3.4);
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.24, 2.4)), graniteMat);
      plinth.position.y = 0.12;
      headhouse.add(plinth);

      // 4 Structural Steel Corner H-Columns
      for (const cx of [-1.45, 1.45]) {
        for (const cz of [-1.0, 1.0]) {
          const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, towerH, 0.22)), bronzeSteelMat);
          col.position.set(cx, towerH * 0.5, cz);
          col.castShadow = enableShadows;
          headhouse.add(col);
        }
      }
      // Curtain Glass Tower Shaft + Horizontal Steel Floor Bands + Illuminated Elevator Core
      const towerGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.8, towerH - 0.6, 1.9)),
        glassMat,
      );
      towerGlass.position.set(0, towerH * 0.5, 0);
      const elevatorCore = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, towerH - 1.2, 1.05)),
        warmLobbyMat,
      );
      elevatorCore.position.set(-0.55, towerH * 0.5, 0);
      headhouse.add(towerGlass, elevatorCore);

      for (let fy = 3.2; fy < towerH; fy += 3.4) {
        const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.15, 0.22, 2.15)), bronzeSteelMat);
        band.position.set(0, fy, 0);
        headhouse.add(band);
      }

      // Enclosed Glazed Skybridge Corridor linking tower directly onto elevated platform deck
      const toPlatX = st.platformX - st.entranceX;
      const toPlatZ = st.platformZ - st.entranceZ;
      const bridgeSpan = Math.max(2.6, Math.hypot(toPlatX, toPlatZ) + 0.9);
      const bridgeYaw = Math.atan2(-toPlatX, -toPlatZ);
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(
        (st.entranceX + st.platformX) * 0.5,
        st.platformY,
        (st.entranceZ + st.platformZ) * 0.5,
      );
      bridgeGroup.rotation.y = bridgeYaw;
      const skybridgeFloor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.1, 0.35, bridgeSpan)),
        darkConcreteMat,
      );
      skybridgeFloor.position.set(0, -0.18, 0);
      const skybridgeGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.9, 2.6, bridgeSpan - 0.15)),
        skylightGlassMat,
      );
      skybridgeGlass.position.set(0, 1.3, 0);
      const skybridgeRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.3, 0.28, bridgeSpan + 0.15)),
        shedZincMat,
      );
      skybridgeRoof.position.set(0, 2.72, 0);
      bridgeGroup.add(skybridgeFloor, skybridgeGlass, skybridgeRoof);
      stGroup.add(bridgeGroup);

      // Street-level Arrival Marquee Canopy + Glowing Station Sign facing away from platform toward sidewalk
      const streetDirX = -Math.sign(toPlatX);
      const streetDirZ = -Math.sign(toPlatZ);
      const streetGroup = new THREE.Group();
      streetGroup.position.set(st.entranceX, st.entranceY, st.entranceZ);
      streetGroup.rotation.y = Math.atan2(streetDirX, streetDirZ);
      const marquee = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.24, 1.8)), bronzeSteelMat);
      marquee.position.set(0, 3.25, 1.15);
      const marqueeAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.86, 0.12, 1.86)), accentMat);
      marqueeAccent.position.set(0, 3.4, 1.15);
      const headerSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.5, 0.95)), signMat);
      headerSign.position.set(0, 4.15, 1.05);
      const glowPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16)), accentMat);
      glowPad.position.set(0.65, 0.25, 0.72);
      streetGroup.add(marquee, marqueeAccent, headerSign, glowPad);
      stGroup.add(streetGroup);
    } else {
      // KERETA API GRAND INTERCITY TERMINAL CONCOURSE HALL
      const hallW = 15.6;
      const hallH = 4.9;
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hallW + 1.2, 0.26, 3.2)), graniteMat);
      plinth.position.set(0, 0.13, 0);
      plinth.receiveShadow = enableShadows;
      headhouse.add(plinth);

      // Warm illuminated interior concourse volume + recessed glass curtain facade
      const lobbyGlow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hallW - 1.2, hallH - 0.8, 1.8)),
        warmLobbyMat,
      );
      lobbyGlow.position.set(0, hallH * 0.5, -0.2);
      const facadeGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(hallW - 0.4, hallH - 0.6, 2.35)),
        skylightGlassMat,
      );
      facadeGlass.position.set(0, hallH * 0.5, 0);
      headhouse.add(lobbyGlow, facadeGlass);

      // Vertical architectural bronze-steel mullions along concourse facade
      for (let mx = -hallW * 0.5 + 0.4; mx <= hallW * 0.5 - 0.4; mx += 2.45) {
        const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, hallH, 2.55)), bronzeSteelMat);
        mullion.position.set(mx, hallH * 0.5, 0);
        mullion.castShadow = enableShadows;
        headhouse.add(mullion);
      }

      // Grand Sweeping Curved Roof Canopy + Street Arrival Portico
      const mainRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hallW + 1.4, 0.42, 3.4)), shedZincMat);
      mainRoof.position.set(0, hallH + 0.15, 0);
      mainRoof.castShadow = enableShadows;
      const porticoRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.24, 2.1)), bronzeSteelMat);
      porticoRoof.position.set(0, 3.35, 1.45);
      porticoRoof.rotation.x = 0.08;
      const porticoAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.12, 0.16)), accentMat);
      porticoAccent.position.set(0, 3.3, 2.48);
      headhouse.add(mainRoof, porticoRoof, porticoAccent);

      // Automatic Ticket Turnstile Barriers inside Concourse Passage
      for (const tx of [-2.4, -0.8, 0.8, 2.4]) {
        const gate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.95, 1.05)), brushedSteelMat);
        gate.position.set(tx, 0.68, -0.65);
        const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.68, 0.06)), accentMat);
        flap.position.set(tx + 0.32, 0.66, -0.65);
        headhouse.add(gate, flap);
      }

      // Iconic Railway Clock Tower (at left wing of Concourse)
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 8.8, 1.75)), graniteMat);
      tower.position.set(-hallW * 0.5 + 0.3, 4.4, 0.15);
      tower.castShadow = enableShadows;
      const towerCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.48, 2.05)), accentMat);
      towerCrown.position.set(-hallW * 0.5 + 0.3, 8.9, 0.15);
      const clockFaceF = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.62, 18)), sharedClockMat);
      clockFaceF.position.set(-hallW * 0.5 + 0.3, 7.65, 1.05);
      const clockFaceR = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.62, 18)), sharedClockMat);
      clockFaceR.position.set(-hallW * 0.5 + 1.2, 7.65, 0.15);
      clockFaceR.rotation.y = Math.PI * 0.5;
      headhouse.add(tower, towerCrown, clockFaceF, clockFaceR);

      // Large Backlit Station Header Fascia & Boarding Beacon
      const headerSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 1.55)), signMat);
      headerSign.position.set(0.8, hallH + 1.1, 0.85);
      const glowPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16)), accentMat);
      glowPad.position.set(0, 0.28, 1.15);
      headhouse.add(headerSign, glowPad);
    }
    stGroup.add(headhouse);

    // -----------------------------------------------------------------------
    // 3B. STATION PLATFORM & TERMINAL TRAIN SHED / VAULTED CAVERN / SKY CANOPY
    // -----------------------------------------------------------------------
    const plat = new THREE.Group();
    plat.position.set(st.platformX, st.platformY, st.platformZ);
    const platLen = 30;
    const platW = st.mode === 'mrt' ? 8.2 : 5.4;

    const pFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen : platW, 0.58, isX ? platW : platLen)),
      platformDeckMat,
    );
    pFloor.position.y = -0.29;
    pFloor.receiveShadow = enableShadows;
    plat.add(pFloor);

    // Granite Platform Coping & Tactile Yellow Safety Strip
    const safetyLine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen - 0.6 : 0.36, 0.04, isX ? 0.36 : platLen - 0.6)),
      yellowLineMat,
    );
    safetyLine.position.set(
      isX ? 0 : dirToTrack * (platW * 0.5 - 0.42),
      0.02,
      isX ? dirToTrack * (platW * 0.5 - 0.42) : 0,
    );
    plat.add(safetyLine);

    if (st.mode === 'train') {
      // VAULTED BARREL-ARCH STEEL-TRUSS TRAIN SHED spanning Platform + Track
      const shedW = 10.6;
      const shedCenterOffset = dirToTrack * 2.15;
      const halfShedW = shedW * 0.5;
      const archCrownY = 6.75;
      const springY = 4.0;

      // Extruded curved arch vault along local Z (length platLen), then rotated if isX
      const archGroup = new THREE.Group();
      archGroup.position.set(isX ? 0 : shedCenterOffset, 0, isX ? shedCenterOffset : 0);
      if (isX) archGroup.rotation.y = Math.PI * 0.5;

      // Translucent central skylight vault + solid dark zinc side roof skirts
      const vaultShape = new THREE.Shape();
      vaultShape.moveTo(-halfShedW, springY);
      vaultShape.quadraticCurveTo(0, archCrownY + 1.25, halfShedW, springY);
      vaultShape.lineTo(halfShedW, springY + 0.24);
      vaultShape.quadraticCurveTo(0, archCrownY + 1.52, -halfShedW, springY + 0.24);
      vaultShape.closePath();

      const vaultGeo = trackGeo(
        new THREE.ExtrudeGeometry(vaultShape, {
          depth: platLen,
          bevelEnabled: false,
          curveSegments: 16,
        }),
      );
      vaultGeo.translate(0, 0, -platLen * 0.5);
      const vaultRoof = new THREE.Mesh(vaultGeo, skylightGlassMat);
      vaultRoof.castShadow = enableShadows;
      archGroup.add(vaultRoof);

      // Ribbed Steel Arch Trusses + Columns at both sides (every 5.8m)
      const trussGeo = trackGeo(
        new THREE.TorusGeometry(halfShedW, 0.16, 6, 18, Math.PI),
      );
      for (let rz = -12; rz <= 12; rz += 6) {
        const rib = new THREE.Mesh(trussGeo, bronzeSteelMat);
        rib.position.set(0, springY - 0.25, rz);
        rib.scale.set(1.0, (archCrownY - springY) / halfShedW + 0.25, 1.0);
        archGroup.add(rib);

        for (const sideX of [-halfShedW + 0.35, halfShedW - 0.35]) {
          const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.24, springY + 0.2, 8)), bronzeSteelMat);
          col.position.set(sideX, (springY + 0.2) * 0.5, rz);
          archGroup.add(col);
        }
      }

      // Warm Longitudinal Purlin Light Strips + Edge Eaves Fascia
      for (const sideX of [-halfShedW, halfShedW]) {
        const eave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.48, platLen)), shedZincMat);
        eave.position.set(sideX, springY + 0.12, 0);
        const accentRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, platLen)), accentMat);
        accentRim.position.set(sideX, springY - 0.12, 0);
        archGroup.add(eave, accentRim);
      }
      const soffitLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.12, platLen - 2)), ledStripMat);
      soffitLed.position.set(-1.9, archCrownY - 0.6, 0);
      archGroup.add(soffitLed);
      plat.add(archGroup);
    } else if (st.mode === 'mrt') {
      // SUBTERRANEAN VAULTED MRT CONCOURSE CAVERN + FULL PLATFORM SCREEN DOORS (PSD)
      const vaultSpan = 13.4;
      const halfV = vaultSpan * 0.5;
      const cavernCenterOffset = dirToTrack * 2.1;

      const cavernGroup = new THREE.Group();
      cavernGroup.position.set(isX ? 0 : cavernCenterOffset, 0, isX ? cavernCenterOffset : 0);
      if (isX) cavernGroup.rotation.y = Math.PI * 0.5;

      // Coffered Concrete Cavern Shell
      const cavShape = new THREE.Shape();
      cavShape.moveTo(-halfV, -0.3);
      cavShape.lineTo(-halfV, 3.0);
      cavShape.quadraticCurveTo(0, 5.4, halfV, 3.0);
      cavShape.lineTo(halfV, -0.3);
      cavShape.lineTo(halfV - 0.45, -0.3);
      cavShape.lineTo(halfV - 0.45, 2.85);
      cavShape.quadraticCurveTo(0, 5.05, -halfV + 0.45, 2.85);
      cavShape.lineTo(-halfV + 0.45, -0.3);
      cavShape.closePath();
      const cavGeo = trackGeo(
        new THREE.ExtrudeGeometry(cavShape, { depth: platLen, bevelEnabled: false, curveSegments: 14 }),
      );
      cavGeo.translate(0, 0, -platLen * 0.5);
      const cavMesh = new THREE.Mesh(cavGeo, tunnelCeilingMat);
      cavernGroup.add(cavMesh);

      // Structural Cavern Ribs + Cove LED Strips
      for (let rz = -12; rz <= 12; rz += 6) {
        const rib = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(halfV - 0.5, 0.18, 6, 16, Math.PI)),
          darkConcreteMat,
        );
        rib.position.set(0, 2.7, rz);
        rib.scale.set(1.0, 0.34, 1.0);
        cavernGroup.add(rib);
      }
      const coveLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.12, platLen - 2)), ledStripMat);
      coveLight.position.set(-2.0, 3.72, 0);
      cavernGroup.add(coveLight);
      plat.add(cavernGroup);

      // Full Framed Platform Screen Doors (PSD) with header fascia & sliding glass bay mullions
      const psdOffset = dirToTrack * (platW * 0.5 - 0.18);
      const psdGroup = new THREE.Group();
      psdGroup.position.set(isX ? 0 : psdOffset, 0, isX ? psdOffset : 0);
      if (!isX) psdGroup.rotation.y = Math.PI * 0.5;

      const psdGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(platLen - 1.5, 2.25, 0.12)), glassMat);
      psdGlass.position.y = 1.15;
      const psdHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(platLen - 1.2, 0.38, 0.24)), bronzeSteelMat);
      psdHeader.position.y = 2.42;
      const psdAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(platLen - 1.2, 0.12, 0.28)), accentMat);
      psdAccent.position.y = 2.66;
      psdGroup.add(psdGlass, psdHeader, psdAccent);

      for (let px = -13; px <= 13; px += 3.25) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 2.55, 0.22)), brushedSteelMat);
        post.position.set(px, 1.28, 0);
        psdGroup.add(post);
      }
      plat.add(psdGroup);
    } else {
      // LRT CANTILEVERED BUTTERFLY-WING SKY CONCOURSE CANOPY
      const canopyGroup = new THREE.Group();
      if (isX) canopyGroup.rotation.y = Math.PI * 0.5;

      // Sculpted Gull/Butterfly Roof Profile spanning across platform width (6.8m)
      const bfShape = new THREE.Shape();
      bfShape.moveTo(-3.4, 4.15);
      bfShape.lineTo(0, 3.45);
      bfShape.lineTo(3.5, 4.25);
      bfShape.lineTo(3.5, 4.48);
      bfShape.lineTo(0, 3.72);
      bfShape.lineTo(-3.4, 4.38);
      bfShape.closePath();
      const bfGeo = trackGeo(
        new THREE.ExtrudeGeometry(bfShape, { depth: platLen, bevelEnabled: false }),
      );
      bfGeo.translate(0, 0, -platLen * 0.5);
      const bfRoof = new THREE.Mesh(bfGeo, shedZincMat);
      bfRoof.castShadow = enableShadows;
      canopyGroup.add(bfRoof);

      // Y-Shaped Steel V-Strut Columns down platform spine
      for (const cz of [-10, 0, 10]) {
        const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 2.3, 10)), bronzeSteelMat);
        trunk.position.set(-0.3, 1.15, cz);
        const armL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 1.9, 8)), bronzeSteelMat);
        armL.position.set(-1.0, 3.05, cz);
        armL.rotation.z = 0.52;
        const armR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.16, 1.9, 8)), bronzeSteelMat);
        armR.position.set(0.4, 3.05, cz);
        armR.rotation.z = -0.52;
        canopyGroup.add(trunk, armL, armR);
      }

      // Tempered Glass Back Windscreen & Trackside Half-Height Safety Rail
      const windscreen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 2.4, platLen - 1.5)), glassMat);
      windscreen.position.set((isX ? dirToTrack : -dirToTrack) * (platW * 0.5 - 0.15), 1.25, 0);
      const soffitLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.1, platLen - 2)), ledStripMat);
      soffitLed.position.set(0, 3.42, 0);
      canopyGroup.add(windscreen, soffitLed);
      plat.add(canopyGroup);
    }

    // Station Name Sign, Suspended Digital FIDS Departure Display & Benches (Shared High-Detail Props)
    const pSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 1.45)), signMat);
    pSign.position.set(
      isX ? -4.5 : -dirToTrack * (platW * 0.42),
      2.75,
      isX ? -dirToTrack * (platW * 0.42) : -4.5,
    );
    pSign.rotation.y = platYaw;
    plat.add(pSign);

    const fidsHousing = new THREE.Group();
    fidsHousing.position.set(
      isX ? 4.5 : 0,
      2.85,
      isX ? 0 : 4.5,
    );
    fidsHousing.rotation.y = platYaw;
    const fidsBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 1.52, 0.14)), bronzeSteelMat);
    const fidsFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 1.45)), fidsMat);
    fidsFaceF.position.z = 0.08;
    const fidsFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 1.45)), fidsMat);
    fidsFaceB.position.z = -0.08;
    fidsFaceB.rotation.y = Math.PI;
    fidsHousing.add(fidsBox, fidsFaceF, fidsFaceB);
    plat.add(fidsHousing);

    for (const bOff of [-6.5, 6.5]) {
      const benchSeat = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isX ? 2.6 : 0.68, 0.12, isX ? 0.68 : 2.6)),
        brushedSteelMat,
      );
      benchSeat.position.set(
        isX ? bOff : -dirToTrack * (platW * 0.24),
        0.48,
        isX ? -dirToTrack * (platW * 0.24) : bOff,
      );
      const benchBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isX ? 2.1 : 0.42, 0.38, isX ? 0.42 : 2.1)),
        accentMat,
      );
      benchBase.position.set(
        isX ? bOff : -dirToTrack * (platW * 0.24),
        0.22,
        isX ? -dirToTrack * (platW * 0.24) : bOff,
      );
      plat.add(benchSeat, benchBase);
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
