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
import { buildUndergroundMallMeshes } from './undergroundMallMesh';

export interface TransitWorldRig {
  group: THREE.Group;
  updateTrains: (
    trains: RailTrainState[],
    elapsedTime: number,
    playerY?: number,
    dt?: number,
    playerX?: number,
    playerZ?: number,
  ) => void;
  dispose: () => void;
}

interface BuiltTrainVisual {
  trainId: string;
  line: RailLineSpec;
  cars: THREE.Group[];
  headlightMeshes: THREE.Mesh[];
}

interface BuiltElevatorVisual {
  cab: THREE.Group;
  cable: THREE.Mesh;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  doorClosedOffset: number;
  sensorMat: THREE.MeshStandardMaterial;
  bottomY: number;
  topY: number;
  crownY: number;
  phaseOffset: number;
  periodSec: number;
}

interface BuiltJetFanVisual {
  rotor: THREE.Group;
  speed: number;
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

function createTunnelAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252b34';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dual wheel wear lanes
  ctx.fillStyle = 'rgba(15, 20, 28, 0.28)';
  ctx.fillRect(36, 0, 56, 256);
  ctx.fillRect(164, 0, 56, 256);

  // Fine mineral aggregate specks (deterministic pattern)
  for (let i = 0; i < 900; i++) {
    const x = ((i * 73) % 251) + 2;
    const y = ((i * 137) % 251) + 2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(200,210,225,0.09)' : 'rgba(10,14,20,0.18)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp outer white fog edge strips
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(8, 0, 5, 256);
  ctx.fillRect(243, 0, 5, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.needsUpdate = true;
  return tex;
}

function createRoadTunnelWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Upper dark acoustic soffit
  ctx.fillStyle = '#2c3646';
  ctx.fillRect(0, 0, 512, 64);

  // Light architectural ceramic tile band (middle)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 64, 512, 134);

  // Crisp tile grid seams
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.32)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x, 198);
    ctx.stroke();
  }
  for (let y = 64; y <= 198; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Reflective dark-charcoal wainscot & Jersey base skirt
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 198, 512, 58);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(28, 178, 36, 10);
  ctx.fillRect(284, 178, 36, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  tex.needsUpdate = true;
  return tex;
}

function createEmergencyExitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#065f46';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  // White exit pictogram box
  ctx.fillStyle = '#ecfdf5';
  ctx.beginPath();
  ctx.arc(46, 38, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ecfdf5';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(46, 52);
  ctx.lineTo(38, 80);
  ctx.lineTo(24, 102);
  ctx.moveTo(42, 74);
  ctx.lineTo(62, 98);
  ctx.moveTo(30, 62);
  ctx.lineTo(62, 58);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DARURAT', 82, 50);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('EXIT / SOS ->', 82, 90);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTunnelLaneGantryTexture(
  title: string,
  accentCss: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accentCss;
  ctx.fillRect(0, 0, 512, 10);

  // Two green open-lane downward arrows
  for (const ax of [58, 454]) {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ax - 7, 26, 14, 40);
    ctx.beginPath();
    ctx.moveTo(ax - 22, 62);
    ctx.lineTo(ax + 22, 62);
    ctx.lineTo(ax, 96);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 23px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title.toUpperCase().slice(0, 26), 256, 52);

  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 19px monospace';
  ctx.fillText('LAJUR BUKA  ·  MAX 60 KM/J', 256, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPlatformTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d6dee8';
  ctx.fillRect(0, 0, 512, 512);

  // Terrazzo grid tiles (4x4 per repeat)
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#dce4ed' : '#cfd9e5';
      ctx.fillRect(gx * 128 + 3, gy * 128 + 3, 122, 122);
    }
  }
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.35)';
  ctx.lineWidth = 3;
  for (let p = 0; p <= 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  // Fine stone flecks
  for (let i = 0; i < 420; i++) {
    const x = (i * 97) % 508;
    const y = (i * 193) % 508;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(100,116,139,0.16)';
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.needsUpdate = true;
  return tex;
}

function createMrtWallTileTexture(accentCss: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 256);

  // Dark slate granite lower dado
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 194, 512, 62);

  // Acoustic architectural wall panels
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 194);
    ctx.stroke();
  }
  for (let y = 0; y <= 194; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Continuous line-identity ribbon
  ctx.fillStyle = accentCss;
  ctx.fillRect(0, 108, 512, 22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.needsUpdate = true;
  return tex;
}

function createMrtRouteStripTexture(
  stationName: string,
  shortCode: string,
  accentCss: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 96);
  ctx.fillStyle = accentCss;
  ctx.fillRect(0, 38, 1024, 10);

  const stops = ['JAYAKARTA', 'HIGHLAND', shortCode, 'LIBERTY', 'EMERALD', 'GOLDEN'];
  stops.forEach((lbl, idx) => {
    const sx = 90 + idx * 168;
    ctx.fillStyle = lbl === shortCode ? '#facc15' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(sx, 43, lbl === shortCode ? 13 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    ctx.fillStyle = lbl === shortCode ? '#fde047' : '#cbd5e1';
    ctx.font = lbl === shortCode ? 'bold 18px sans-serif' : '600 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, sx, 80);
  });

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`DIAGRAM RUTE · ${stationName.toUpperCase()}`, 26, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createElevatorBadgeTexture(
  shortCode: string,
  accentCss: string,
  levelText: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accentCss;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 90);

  ctx.fillStyle = accentCss;
  ctx.fillRect(14, 16, 62, 64);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LIFT', 45, 49);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${shortCode} · ${levelText}`, 90, 36);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('▲ L1 <-> ▼ B1', 90, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTvmScreenTexture(accentCss: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b172a';
  ctx.fillRect(0, 0, 128, 192);
  ctx.fillStyle = accentCss;
  ctx.fillRect(0, 0, 128, 34);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIKET MRT', 64, 22);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 48, 100, 42);
  ctx.fillRect(14, 100, 100, 36);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('TAP KARTU', 64, 74);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('BELI TIKET', 64, 123);

  ctx.fillStyle = '#64748b';
  ctx.fillRect(28, 154, 72, 16);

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
      x >= city.landMinX + 1.0 &&
      x <= city.landMaxX - 1.0 &&
      z >= city.landMinZ + 1.0 &&
      z <= city.landMaxZ - 1.0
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
  if (!city) {
    // Keep all marine channels, tourist pier, boat launch & straits 100% pier-free
    return true;
  }
  if (isAlongX) {
    for (const rx of city.roadCentersX) {
      if (Math.abs(x - rx) < halfRoad) return true;
    }
  } else {
    for (const rz of city.roadCentersZ) {
      if (Math.abs(z - rz) < halfRoad) return true;
    }
  }
  for (const st of RAIL_STATIONS) {
    if (st.mode === 'lrt' && Math.hypot(x - st.platformX, z - st.platformZ) < 16.5) {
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

  // Shared Architectural Textures
  const tunnelAsphaltTex = trackTex(createTunnelAsphaltTexture());
  const roadTunnelWallTex = trackTex(createRoadTunnelWallTexture());
  const emergencyExitTex = trackTex(createEmergencyExitTexture());
  const platformTileTex = trackTex(createPlatformTileTexture());
  const sharedClockTex = trackTex(createStationClockTexture());

  // Shared Architectural & Rail Materials
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86, metalness: 0.06 }),
  );
  const darkConcreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88, metalness: 0.1 }),
  );
  const tunnelWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.84, metalness: 0.08, side: THREE.DoubleSide }),
  );
  const roadTunnelWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: roadTunnelWallTex,
      roughness: 0.52,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }),
  );
  const tunnelCeilingMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.12, side: THREE.DoubleSide }),
  );
  const tunnelAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tunnelAsphaltTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.08,
    }),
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
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.32, roughness: 0.45 }),
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  );
  const greenLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      emissive: 0x22c55e,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }),
  );
  const catEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0369a1,
      emissiveIntensity: 0.12,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  const platformDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: platformTileTex,
      color: 0xf8fafc,
      roughness: 0.56,
      metalness: 0.08,
    }),
  );
  const guardrailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.75 }),
  );
  const bronzeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.78 }),
  );
  const graniteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.62, metalness: 0.14 }),
  );
  const warmLobbyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.75,
      roughness: 0.28,
    }),
  );
  const skylightGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.48,
      roughness: 0.1,
      metalness: 0.52,
      side: THREE.DoubleSide,
    }),
  );
  const shedZincMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }),
  );
  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 }),
  );
  const stayCableMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.9 }),
  );
  const seawallStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x717882, roughness: 0.9, metalness: 0.04 }),
  );
  const orangeSosMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    }),
  );
  const sharedClockMat = trackMat(
    new THREE.MeshBasicMaterial({ map: sharedClockTex }),
  );
  const emergencyExitMat = trackMat(
    new THREE.MeshBasicMaterial({ map: emergencyExitTex, side: THREE.DoubleSide }),
  );

  const ledMatrices: THREE.Matrix4[] = [];
  const sleeperMatrices: THREE.Matrix4[] = [];
  const catEyeMatrices: THREE.Matrix4[] = [];
  const builtElevators: BuiltElevatorVisual[] = [];
  const builtJetFans: BuiltJetFanVisual[] = [];
  const dummy = new THREE.Object3D();

  // Helper: Build a real animated glass elevator cabin + guide rails + hoist cable
  const createAnimatedElevatorUnit = (
    parent: THREE.Group,
    localX: number,
    localZ: number,
    bottomY: number,
    topY: number,
    crownY: number,
    accentMat: THREE.Material,
    phaseOffset: number,
    periodSec: number,
    cabScale = 1.0,
  ) => {
    const unitGroup = new THREE.Group();
    unitGroup.position.set(localX, 0, localZ);

    const w = 1.18 * cabScale;
    const d = 1.18 * cabScale;
    const h = 2.15 * cabScale;
    const shaftSpan = crownY - bottomY;

    // Polished twin guide T-rails down full shaft
    for (const sideX of [-w * 0.56, w * 0.56]) {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.07, shaftSpan, 0.09)),
        brushedSteelMat,
      );
      rail.position.set(sideX, bottomY + shaftSpan * 0.5, 0);
      unitGroup.add(rail);
    }

    // Overhead sheave pulley wheel at crown
    const sheave = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24 * cabScale, 0.24 * cabScale, 0.14, 14)),
      brushedSteelMat,
    );
    sheave.rotation.z = Math.PI * 0.5;
    sheave.position.set(0, crownY - 0.18, 0);
    unitGroup.add(sheave);

    // Dynamic vertical steel hoist cable (pivot from crown down to cab roof)
    const cableGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6));
    const cable = new THREE.Mesh(cableGeo, brushedSteelMat);
    cable.position.set(0, crownY - 0.5, 0);
    unitGroup.add(cable);

    // Multi-part illuminated Panoramic Elevator Cab
    const cab = new THREE.Group();
    cab.position.set(0, topY, 0);

    // Granite/steel cab floor platform
    const floor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.12, d)),
      darkConcreteMat,
    );
    floor.position.y = 0.06;
    cab.add(floor);

    // Warm LED illuminated cab ceiling crown
    const roof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.14, d)),
      bronzeSteelMat,
    );
    roof.position.y = h - 0.07;
    const domeLight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.78, 0.06, d * 0.78)),
      warmLobbyMat,
    );
    domeLight.position.y = h - 0.15;
    const cabAccent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.04)),
      accentMat,
    );
    cabAccent.position.y = h + 0.02;
    cab.add(roof, domeLight, cabAccent);

    // 4 Corner steel mullions
    for (const cx of [-w * 0.46, w * 0.46]) {
      for (const cz of [-d * 0.46, d * 0.46]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, h - 0.12, 0.08)),
          brushedSteelMat,
        );
        post.position.set(cx, h * 0.5, cz);
        cab.add(post);
      }
    }

    // Transparent panoramic glass walls + rear frosted accent panel + twin framed front doors
    const sideGlassL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, h - 0.24, d * 0.88)),
      glassMat,
    );
    sideGlassL.position.set(-w * 0.47, h * 0.5, 0);
    const sideGlassR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, h - 0.24, d * 0.88)),
      glassMat,
    );
    sideGlassR.position.set(w * 0.47, h * 0.5, 0);
    const backGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.88, h - 0.24, 0.04)),
      glassMat,
    );
    backGlass.position.set(0, h * 0.5, -d * 0.47);
    const doorLeafW = w * 0.44;
    const doorClosedOffset = doorLeafW * 0.5;
    const leftDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorLeafW, h - 0.24, 0.04)),
      glassMat,
    );
    leftDoor.position.set(-doorClosedOffset, h * 0.5, d * 0.47);
    const rightDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorLeafW, h - 0.24, 0.04)),
      glassMat,
    );
    rightDoor.position.set(doorClosedOffset, h * 0.5, d * 0.47);
    const sensorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
      }),
    );
    const sensorBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.72, 0.035, 0.045)),
      sensorMat,
    );
    sensorBar.position.set(0, h - 0.11, d * 0.48);

    // Interior brushed-steel safety handrail + warm floor glow strip
    const handrail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.78, 0.06, 0.06)),
      brushedSteelMat,
    );
    handrail.position.set(0, 0.92, -d * 0.38);

    cab.add(sideGlassL, sideGlassR, backGlass, leftDoor, rightDoor, sensorBar, handrail);
    unitGroup.add(cab);
    parent.add(unitGroup);

    builtElevators.push({
      cab,
      cable,
      leftDoor,
      rightDoor,
      doorClosedOffset,
      sensorMat,
      bottomY,
      topY,
      crownY,
      phaseOffset,
      periodSec: Math.max(48, periodSec * 3.5),
    });
  };

  // =========================================================================
  // 1. UNDERGROUND & UNDERWATER ROAD TUNNELS (7 Intercity Corridors)
  // =========================================================================
  const buildRoadTunnel = (t: RoadTunnelSpec) => {
    const tGroup = new THREE.Group();
    const roadHalf = t.roadWidth * 0.5;
    const outerHalf = roadHalf + 1.25;
    const roofStartAlong = t.start + t.rampLength - 3.5;
    const roofEndAlong = t.end - t.rampLength + 3.5;
    const roofLen = Math.max(4, roofEndAlong - roofStartAlong);
    const roofCenter = (roofStartAlong + roofEndAlong) * 0.5;
    const accentHex = `#${t.accentColor.toString(16).padStart(6, '0')}`;

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: t.accentColor,
        emissive: t.accentColor,
        emissiveIntensity: 0.78,
        roughness: 0.3,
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

        // Retaining side walls rising cleanly to surface or roof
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
            roadTunnelWallMat,
          );
          if (t.axis === 'x') {
            wall.position.set(midA, wallY, t.crossCenter + side * (outerHalf - 0.15));
          } else {
            wall.position.set(t.crossCenter + side * (outerHalf - 0.15), wallY, midA);
          }
          tGroup.add(wall);

          // Concrete Jersey safety barrier foot along ramp
          const curb = new THREE.Mesh(
            trackGeo(
              t.axis === 'x'
                ? new THREE.BoxGeometry(segLen, 0.62, 0.42)
                : new THREE.BoxGeometry(0.42, 0.62, segLen),
            ),
            concreteMat,
          );
          if (t.axis === 'x') {
            curb.position.set(midA, midY + 0.28, t.crossCenter + side * (roadHalf + 0.55));
            curb.rotation.z = slopeAngle;
          } else {
            curb.position.set(t.crossCenter + side * (roadHalf + 0.55), midY + 0.28, midA);
            curb.rotation.x = -slopeAngle;
          }
          tGroup.add(curb);
        }

        // Yellow centerline stripe + cat-eyes on ramp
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

    // Continuous Tunnel Ceiling Roof Slab & Ceramic-Tiled Waterproof Walls + Jersey Curbs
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
        roadTunnelWallMat,
      );
      fWall.position.set(
        t.axis === 'x' ? flatCenter : t.crossCenter + side * (outerHalf - 0.15),
        t.floorY + flatWallH * 0.5 - 0.2,
        t.axis === 'x' ? t.crossCenter + side * (outerHalf - 0.15) : flatCenter,
      );
      tGroup.add(fWall);

      // Sloped-face Jersey safety barrier along flat tunnel base
      const jerseyBase = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(flatLen + 1.5, 0.72, 0.46)
            : new THREE.BoxGeometry(0.46, 0.72, flatLen + 1.5),
        ),
        concreteMat,
      );
      jerseyBase.position.set(
        t.axis === 'x' ? flatCenter : t.crossCenter + side * (roadHalf + 0.58),
        t.floorY + 0.34,
        t.axis === 'x' ? t.crossCenter + side * (roadHalf + 0.58) : flatCenter,
      );
      tGroup.add(jerseyBase);

      // Glowing corridor identity strip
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
        t.floorY + 1.25,
        t.axis === 'x' ? t.crossCenter + side * (outerHalf - 0.45) : flatCenter,
      );
      tGroup.add(guideStrip);
    }

    // Structural overhead ceiling rib beams every 16m + twin LED strips + reflective cat-eyes + jet ventilation turbines + SOS/Exit alcoves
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

      // Reflective cat-eye studs on centerline & both shoulder lines
      for (const lat of [0, -roadHalf + 0.5, roadHalf - 0.5]) {
        dummy.position.set(
          t.axis === 'x' ? pos : t.crossCenter + lat,
          t.floorY + 0.04,
          t.axis === 'x' ? t.crossCenter + lat : pos,
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        catEyeMatrices.push(dummy.matrix.clone());
      }

      if (Math.round(pos) % 16 === 0) {
        // Twin ceiling linear LED strips (left & right lane crown)
        for (const laneLat of [-2.4, 2.4]) {
          dummy.position.set(
            t.axis === 'x' ? pos : t.crossCenter + laneLat,
            t.ceilingY - 0.08,
            t.axis === 'x' ? t.crossCenter + laneLat : pos,
          );
          dummy.rotation.set(0, t.axis === 'x' ? Math.PI * 0.5 : 0, 0);
          dummy.scale.set(1.8, 1, 1);
          dummy.updateMatrix();
          ledMatrices.push(dummy.matrix.clone());
        }

        // Architectural tunnel structural ceiling rib
        const rib = new THREE.Mesh(
          trackGeo(
            t.axis === 'x'
              ? new THREE.BoxGeometry(0.38, 0.26, t.roadWidth + 2.2)
              : new THREE.BoxGeometry(t.roadWidth + 2.2, 0.26, 0.38),
          ),
          darkConcreteMat,
        );
        rib.position.set(
          t.axis === 'x' ? pos : t.crossCenter,
          t.ceilingY - 0.14,
          t.axis === 'x' ? t.crossCenter : pos,
        );
        tGroup.add(rib);
      }
    }

    // Animated Jet Ventilation Fans hung beneath ceiling every 36m
    for (let pos = flatStart + 18; pos <= flatEnd - 18; pos += 36) {
      for (const fanLat of [-2.5, 2.5]) {
        const fanUnit = new THREE.Group();
        fanUnit.position.set(
          t.axis === 'x' ? pos : t.crossCenter + fanLat,
          t.ceilingY - 0.56,
          t.axis === 'x' ? t.crossCenter + fanLat : pos,
        );
        if (t.axis === 'x') fanUnit.rotation.y = Math.PI * 0.5;

        const cowl = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 1.45, 14, 1, true)),
          brushedSteelMat,
        );
        cowl.rotation.x = Math.PI * 0.5;
        const hanger = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.46, 0.32, 0.65)),
          bronzeSteelMat,
        );
        hanger.position.y = 0.42;
        const statusDot = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.12, 0.1, 0.12)),
          greenLedMat,
        );
        statusDot.position.set(0.38, 0, 0.55);

        const rotor = new THREE.Group();
        rotor.position.z = 0.58;
        const hub = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8)),
          bronzeSteelMat,
        );
        hub.rotation.x = Math.PI * 0.5;
        rotor.add(hub);
        for (let b = 0; b < 3; b++) {
          const blade = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.08, 0.3, 0.02)),
            brushedSteelMat,
          );
          const a = (b / 3) * Math.PI * 2;
          blade.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0);
          blade.rotation.z = a + Math.PI * 0.5;
          rotor.add(blade);
        }
        fanUnit.add(cowl, hanger, statusDot, rotor);
        tGroup.add(fanUnit);
        builtJetFans.push({ rotor, speed: fanLat < 0 ? 11.5 : -11.5 });
      }
    }

    // Illuminated Emergency EXIT / SOS Safety Alcoves every 44m along right tunnel wall
    for (let pos = flatStart + 22; pos <= flatEnd - 22; pos += 44) {
      const alcove = new THREE.Group();
      alcove.position.set(
        t.axis === 'x' ? pos : t.crossCenter + (outerHalf - 0.45),
        t.floorY,
        t.axis === 'x' ? t.crossCenter + (outerHalf - 0.45) : pos,
      );
      alcove.rotation.y = t.axis === 'x' ? Math.PI : -Math.PI * 0.5;

      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.25, 0.14)), greenLedMat);
      door.position.set(-0.7, 1.15, 0.02);
      const doorFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.05, 0.16)), bronzeSteelMat);
      doorFace.position.set(-0.7, 1.08, 0.03);
      const exitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.3, 0.62)), emergencyExitMat);
      exitSign.position.set(-0.7, 2.68, 0.06);

      const sosBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 1.12, 0.16)), orangeSosMat);
      sosBox.position.set(0.65, 1.35, 0.04);
      const sosLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.18)), ledStripMat);
      sosLed.position.set(0.65, 2.02, 0.05);

      alcove.add(door, doorFace, exitSign, sosBox, sosLed);
      tGroup.add(alcove);
    }

    // Illuminated Portal Archway Gantries + Lane Control Arrows at Street Level
    const portalSignTex = trackTex(
      createTransitSignTexture(
        t.name,
        `${t.fromCityName} <-> ${t.toCityName}`,
        accentHex,
        'TOL BAWAH',
      ),
    );
    const portalSignMat = trackMat(
      new THREE.MeshBasicMaterial({ map: portalSignTex, side: THREE.DoubleSide }),
    );
    const laneGantryTex = trackTex(createTunnelLaneGantryTexture(t.name, accentHex));
    const laneGantryMat = trackMat(
      new THREE.MeshBasicMaterial({ map: laneGantryTex, side: THREE.DoubleSide }),
    );

    for (const portalAlong of [t.start + 1.5, t.end - 1.5]) {
      const gantry = new THREE.Group();
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 5.1, 0.52)), bronzeSteelMat);
        post.position.set(
          t.axis === 'x' ? portalAlong : t.crossCenter + side * (outerHalf - 0.1),
          2.55,
          t.axis === 'x' ? t.crossCenter + side * (outerHalf - 0.1) : portalAlong,
        );
        gantry.add(post);

        // Yellow/black safety crash cushion nose at portal shoulders
        const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.95, 0.8)), yellowLineMat);
        cushion.position.set(
          t.axis === 'x' ? portalAlong : t.crossCenter + side * (roadHalf + 0.8),
          0.48,
          t.axis === 'x' ? t.crossCenter + side * (roadHalf + 0.8) : portalAlong,
        );
        gantry.add(cushion);
      }
      const beam = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(0.7, 1.55, t.roadWidth + 2.9)
            : new THREE.BoxGeometry(t.roadWidth + 2.9, 1.55, 0.7),
        ),
        bronzeSteelMat,
      );
      beam.position.set(
        t.axis === 'x' ? portalAlong : t.crossCenter,
        4.85,
        t.axis === 'x' ? t.crossCenter : portalAlong,
      );
      gantry.add(beam);

      const signFace = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(t.roadWidth + 0.8, 1.55)),
        portalSignMat,
      );
      signFace.position.set(
        t.axis === 'x' ? portalAlong : t.crossCenter,
        4.85,
        t.axis === 'x' ? t.crossCenter : portalAlong,
      );
      if (t.axis === 'x') {
        signFace.rotation.y = portalAlong < (t.start + t.end) * 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5;
        signFace.position.x += portalAlong < (t.start + t.end) * 0.5 ? -0.38 : 0.38;
      } else {
        signFace.rotation.y = portalAlong < (t.start + t.end) * 0.5 ? Math.PI : 0;
        signFace.position.z += portalAlong < (t.start + t.end) * 0.5 ? -0.38 : 0.38;
      }
      gantry.add(signFace);
      tGroup.add(gantry);
    }

    // Ribbed Architectural Tunnel Mouth Collars + Overhead Lane Status Panel at roofStartAlong / roofEndAlong
    for (const mouthAlong of [roofStartAlong, roofEndAlong]) {
      const collar = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(1.1, 1.9, t.roadWidth + 3.0)
            : new THREE.BoxGeometry(t.roadWidth + 3.0, 1.9, 1.1),
        ),
        darkConcreteMat,
      );
      collar.position.set(
        t.axis === 'x' ? mouthAlong : t.crossCenter,
        t.ceilingY + 0.88,
        t.axis === 'x' ? t.crossCenter : mouthAlong,
      );
      const collarLight = new THREE.Mesh(
        trackGeo(
          t.axis === 'x'
            ? new THREE.BoxGeometry(1.18, 0.16, t.roadWidth + 2.3)
            : new THREE.BoxGeometry(t.roadWidth + 2.3, 0.16, 1.18),
        ),
        accentMat,
      );
      collarLight.position.set(
        t.axis === 'x' ? mouthAlong : t.crossCenter,
        t.ceilingY - 0.04,
        t.axis === 'x' ? t.crossCenter : mouthAlong,
      );
      const lanePanel = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(t.roadWidth + 0.2, 1.28)),
        laneGantryMat,
      );
      const dirToRamp = mouthAlong === roofStartAlong ? -1 : 1;
      lanePanel.position.set(
        t.axis === 'x' ? mouthAlong + dirToRamp * 0.58 : t.crossCenter,
        t.ceilingY + 0.88,
        t.axis === 'x' ? t.crossCenter : mouthAlong + dirToRamp * 0.58,
      );
      if (t.axis === 'x') {
        lanePanel.rotation.y = dirToRamp < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      } else {
        lanePanel.rotation.y = dirToRamp < 0 ? Math.PI : 0;
      }
      tGroup.add(collar, collarLight, lanePanel);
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

    group.add(tGroup);
  };

  for (const tunnel of ROAD_TUNNELS) {
    buildRoadTunnel(tunnel);
  }

  // =========================================================================
  // 2. RAIL LINES: MRT TUNNELS, CLEAR-SPAN CABLE-STAYED LRT & KERETA API
  // =========================================================================
  const buildCableStayedMarineSpan = (
    parent: THREE.Group,
    deckY: number,
    crossAxisCoord: number,
    isAlongX: boolean,
    towerCoords: [number, number],
    lineAccentMat: THREE.Material,
  ) => {
    const pylonH = deckY + 15.0;
    const cableAnchorY = pylonH - 1.8;
    const stayOffsets = [10, 22, 34, 46];
    const [tA, tB] = towerCoords;
    const spanMid = (tA + tB) * 0.5;

    for (const towerAlong of [tA, tB]) {
      const dirIntoSpan = towerAlong < spanMid ? 1 : -1;
      for (const side of [-1, 1]) {
        const px = isAlongX ? towerAlong : crossAxisCoord + side * 5.85;
        const pz = isAlongX ? crossAxisCoord + side * 5.85 : towerAlong;

        const footing = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.5, 0.65, 1.5)),
          darkConcreteMat,
        );
        footing.position.set(px, 0.32, pz);

        const pylon = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.92, pylonH, 0.92)),
          concreteMat,
        );
        pylon.position.set(px, pylonH * 0.5, pz);
        pylon.castShadow = enableShadows;

        const capBeacon = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.06, 0.55, 1.06)),
          lineAccentMat,
        );
        capBeacon.position.set(px, pylonH + 0.25, pz);
        parent.add(footing, pylon, capBeacon);
      }

      // Deck crosshead girder & upper portal tie beam
      const deckGirder = new THREE.Mesh(
        trackGeo(isAlongX ? new THREE.BoxGeometry(1.25, 0.95, 12.8) : new THREE.BoxGeometry(12.8, 0.95, 1.25)),
        darkConcreteMat,
      );
      deckGirder.position.set(
        isAlongX ? towerAlong : crossAxisCoord,
        deckY - 1.15,
        isAlongX ? crossAxisCoord : towerAlong,
      );
      const topCrossbeam = new THREE.Mesh(
        trackGeo(isAlongX ? new THREE.BoxGeometry(0.98, 1.15, 12.6) : new THREE.BoxGeometry(12.6, 1.15, 0.98)),
        bronzeSteelMat,
      );
      topCrossbeam.position.set(
        isAlongX ? towerAlong : crossAxisCoord,
        pylonH - 1.3,
        isAlongX ? crossAxisCoord : towerAlong,
      );
      parent.add(deckGirder, topCrossbeam);

      // Diagonal galvanized steel stay cables anchoring pylon crown to marine viaduct parapet
      for (const stayDist of stayOffsets) {
        for (const anchorDir of [dirIntoSpan, -dirIntoSpan * 0.55]) {
          const anchorAlong = towerAlong + anchorDir * stayDist;
          for (const side of [-1, 1]) {
            const pTop = new THREE.Vector3(
              isAlongX ? towerAlong : crossAxisCoord + side * 5.4,
              cableAnchorY,
              isAlongX ? crossAxisCoord + side * 5.4 : towerAlong,
            );
            const pDeck = new THREE.Vector3(
              isAlongX ? anchorAlong : crossAxisCoord + side * 2.22,
              deckY + 0.65,
              isAlongX ? crossAxisCoord + side * 2.22 : anchorAlong,
            );
            const cableLen = pTop.distanceTo(pDeck);
            const cableMesh = new THREE.Mesh(
              trackGeo(new THREE.CylinderGeometry(0.045, 0.045, cableLen, 6)),
              stayCableMat,
            );
            cableMesh.position.copy(pTop).add(pDeck).multiplyScalar(0.5);
            cableMesh.quaternion.setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              pDeck.clone().sub(pTop).normalize(),
            );
            parent.add(cableMesh);
          }
        }
      }
    }
  };

  const buildRailLineGeometry = (line: RailLineSpec) => {
    const lGroup = new THREE.Group();
    const lineAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: line.color,
        emissive: line.color,
        emissiveIntensity: 0.48,
        roughness: 0.36,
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

      // LRT Land Viaduct Piers: ONLY on dry city islands (100% zero piers in water/harbor/pier/straits)
      if (line.mode === 'lrt') {
        const isAlongX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z);
        const deckY = a.y;
        const pierCount = Math.max(1, Math.floor(segLen / 22));
        for (let p = 1; p <= pierCount; p++) {
          const u = p / (pierCount + 1);
          const px = a.x + (b.x - a.x) * u;
          const pz = a.z + (b.z - a.z) * u;
          if (isLrtPortalPierBlocked(px, pz, isAlongX, layout)) continue;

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

    // Landmark Shore-Anchored Cable-Stayed Clear-Span Bridges over Marine Fairways
    if (line.id === 'lrt_ew') {
      buildCableStayedMarineSpan(lGroup, line.waypoints[0].y, 42, true, [93.2, 234.8], lineAccentMat);
    } else if (line.id === 'lrt_ns') {
      buildCableStayedMarineSpan(lGroup, line.waypoints[0].y, 42, false, [-211.5, -93.5], lineAccentMat);
      buildCableStayedMarineSpan(lGroup, line.waypoints[0].y, 42, false, [93.5, 211.5], lineAccentMat);
    }

    // 2B. Watertight Enclosed Subterranean / Underwater Tunnel Tubes (MRT + KA Underwater Tunnels)
    for (const seg of line.tunnelSegments ?? []) {
      const openLen = seg.rampLength > 0 ? Math.min(12.0, seg.rampLength * 0.43) : 0;
      const tStart = seg.start + openLen;
      const tEnd = seg.end - openLen;
      const isKa = line.mode === 'train';
      const flatStart = isKa ? seg.start + seg.rampLength : tStart;
      const flatEnd = isKa ? seg.end - seg.rampLength : tEnd;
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

      // Sloped waterproof concrete roof canopies over Kereta Api ramp mouths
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

        // Solid seabed-to-surface watertight caisson collar walls flanking open KA ramp mouths
        const caissonSpans: Array<[number, number]> = [
          [seg.start - 0.3, flatStart],
          [flatEnd, seg.end + 0.3],
        ];
        for (const [cStart, cEnd] of caissonSpans) {
          const cLen = cEnd - cStart;
          const cMid = (cStart + cEnd) * 0.5;
          for (const side of [-1, 1]) {
            const caisson = new THREE.Mesh(
              trackGeo(
                seg.axis === 'x'
                  ? new THREE.BoxGeometry(cLen, 14.45, 0.72)
                  : new THREE.BoxGeometry(0.72, 14.45, cLen),
              ),
              seawallStoneMat,
            );
            caisson.position.set(
              seg.axis === 'x' ? cMid : seg.crossCenter + side * (seg.halfWidth + 0.25),
              -6.64,
              seg.axis === 'x' ? seg.crossCenter + side * (seg.halfWidth + 0.25) : cMid,
            );
            const cap = new THREE.Mesh(
              trackGeo(
                seg.axis === 'x'
                  ? new THREE.BoxGeometry(cLen + 0.1, 0.24, 0.86)
                  : new THREE.BoxGeometry(0.86, 0.24, cLen + 0.1),
              ),
              graniteMat,
            );
            cap.position.set(
              seg.axis === 'x' ? cMid : seg.crossCenter + side * (seg.halfWidth + 0.25),
              0.56,
              seg.axis === 'x' ? seg.crossCenter + side * (seg.halfWidth + 0.25) : cMid,
            );
            lGroup.add(caisson, cap);
          }
        }
      }

      const effectiveWallH = isKa ? Math.max(wallH, 0.65 - seg.floorY + 0.5) : wallH;
      const wallSpanStart = tStart - openLen * 0.7;
      const wallSpanEnd = tEnd + openLen * 0.7;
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

  // Instanced Sleepers, Tunnel LEDs & Reflective Road Cat-Eye Studs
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
  if (catEyeMatrices.length > 0) {
    const catEyeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.05, 0.14));
    const catEyeInst = new THREE.InstancedMesh(catEyeGeo, catEyeMat, catEyeMatrices.length);
    catEyeMatrices.forEach((m, idx) => catEyeInst.setMatrixAt(idx, m));
    catEyeInst.instanceMatrix.needsUpdate = true;
    catEyeInst.computeBoundingSphere();
    group.add(catEyeInst);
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
        ? 'Akses Lift & Eskalator MRT [E]'
        : st.mode === 'lrt'
          ? 'Akses Lift Stasiun LRT [E]'
          : 'Terminal Kereta Api Antar Kota [E]';

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: st.accentColor,
        emissive: st.accentColor,
        emissiveIntensity: 0.65,
        roughness: 0.28,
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
    // 3A. STREET-LEVEL ARCHITECTURAL HEADHOUSE / PANORAMIC LIFT TOWER / HALL
    // -----------------------------------------------------------------------
    const headhouse = new THREE.Group();
    headhouse.position.set(st.entranceX, st.entranceY, st.entranceZ);
    headhouse.rotation.y = st.entranceYaw;

    if (st.mode === 'mrt') {
      const wallTileTex = trackTex(createMrtWallTileTexture(accentHex));
      const mrtWallTileMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: wallTileTex,
          color: 0xf1f5f9,
          roughness: 0.45,
          metalness: 0.14,
          side: THREE.DoubleSide,
        }),
      );
      const liftStreetTex = trackTex(createElevatorBadgeTexture(st.shortCode, accentHex, 'L1'));
      const liftStreetMat = trackMat(new THREE.MeshBasicMaterial({ map: liftStreetTex, side: THREE.DoubleSide }));

      // Stepped polished granite plaza plinth (6.6m x 2.7m)
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 0.22, 2.7)), graniteMat);
      plinth.position.y = 0.11;
      headhouse.add(plinth);

      // Left Wing (x = -3.1..+0.6): Sloped Glass-and-Steel Escalator Pavilion
      const escWing = new THREE.Group();
      escWing.position.set(-1.25, 0, 0);

      const canopyShape = new THREE.Shape();
      canopyShape.moveTo(-1.15, 0.2);
      canopyShape.lineTo(-1.15, 3.45);
      canopyShape.lineTo(1.15, 2.35);
      canopyShape.lineTo(1.15, 2.1);
      canopyShape.lineTo(-0.92, 3.15);
      canopyShape.lineTo(-0.92, 0.2);
      canopyShape.closePath();
      const canopyGeo = trackGeo(
        new THREE.ExtrudeGeometry(canopyShape, { depth: 3.7, bevelEnabled: false }),
      );
      canopyGeo.rotateY(Math.PI * 0.5);
      canopyGeo.translate(-1.85, 0, 0);
      const slopedShell = new THREE.Mesh(canopyGeo, bronzeSteelMat);
      slopedShell.castShadow = enableShadows;
      escWing.add(slopedShell);

      const glassRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.08, 2.45)), skylightGlassMat);
      glassRoof.position.set(0, 2.88, 0);
      glassRoof.rotation.x = 0.44;
      const sideGlassL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.4, 2.1)), glassMat);
      sideGlassL.position.set(-1.8, 1.38, 0);
      const sideGlassR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.4, 2.1)), glassMat);
      sideGlassR.position.set(1.8, 1.38, 0);
      escWing.add(glassRoof, sideGlassL, sideGlassR);

      for (const mx of [-1.2, -0.4, 0.4, 1.2]) {
        const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.16, 2.48)), brushedSteelMat);
        rib.position.set(mx, 2.9, 0);
        rib.rotation.x = 0.44;
        escWing.add(rib);
      }

      // Descending Escalator Steps, Illuminated Concourse Soffit & Stainless Balustrades
      const escBackGlow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.7, 1.35, 0.1)),
        warmLobbyMat,
      );
      escBackGlow.position.set(0, 1.15, 0.86);
      const escSoffitLed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.2, 0.1, 0.32)),
        ledStripMat,
      );
      escSoffitLed.position.set(0, 2.65, -0.2);
      escWing.add(escBackGlow, escSoffitLed);

      const shaftPit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.16, 1.5)), tunnelCeilingMat);
      shaftPit.position.set(0, 0.16, -0.2);
      escWing.add(shaftPit);
      for (let step = 0; step < 7; step++) {
        const stMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.14, 0.24)), brushedSteelMat);
        stMesh.position.set(-0.3, 0.24 - step * 0.09, -0.68 + step * 0.2);
        const stEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.04, 0.05)), yellowLineMat);
        stEdge.position.set(-0.3, 0.32 - step * 0.09, -0.57 + step * 0.2);
        escWing.add(stMesh, stEdge);
      }
      for (const bx of [-1.05, -0.1, 0.1, 1.05]) {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.74, 1.6)), brushedSteelMat);
        rail.position.set(bx, 0.58, 0);
        escWing.add(rail);
      }

      const signHousing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.08, 0.16)), bronzeSteelMat);
      signHousing.position.set(0, 3.75, -0.82);
      const headerSignF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.7, 1.0)), signMat);
      headerSignF.position.set(0, 3.75, -0.73);
      const headerSignB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.7, 1.0)), signMat);
      headerSignB.position.set(0, 3.75, -0.91);
      headerSignB.rotation.y = Math.PI;
      escWing.add(signHousing, headerSignF, headerSignB);
      headhouse.add(escWing);

      // Right Wing (x = +1.85): Panoramic Duplex Glass Elevator Tower (continuous from +4.45m down to -11.4m!)
      const liftWing = new THREE.Group();
      liftWing.position.set(1.85, 0, -0.1);
      const streetTopY = 4.35;
      const shaftBottomLocalY = st.platformY - st.entranceY; // -11.19m

      // 4 Full-height architectural steel tower columns (street crown all the way underground)
      const fullH = streetTopY - shaftBottomLocalY;
      for (const cx of [-1.28, 0, 1.28]) {
        for (const cz of [-0.88, 0.88]) {
          const col = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(cx === 0 ? 0.11 : 0.15, fullH, 0.15)),
            bronzeSteelMat,
          );
          col.position.set(cx, shaftBottomLocalY + fullH * 0.5, cz);
          col.castShadow = enableShadows;
          liftWing.add(col);
        }
      }

      // Full-height transparent glass shaft cladding (visible above ground AND down inside underground station!)
      const glassShaft = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.5, fullH - 0.35, 1.72)),
        glassMat,
      );
      glassShaft.position.set(0, shaftBottomLocalY + fullH * 0.5, 0);
      liftWing.add(glassShaft);

      // Vertical LED accent beacons flanking glass elevator shaft
      for (const lx of [-1.32, 1.32]) {
        const vLed = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, fullH - 0.4, 0.08)),
          accentMat,
        );
        vLed.position.set(lx, shaftBottomLocalY + fullH * 0.5, 0.9);
        liftWing.add(vLed);
      }

      // Horizontal steel structural shaft collars every 2.8m
      for (let sy = shaftBottomLocalY + 2.6; sy <= streetTopY; sy += 2.8) {
        const collar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.68, 0.14, 1.88)),
          bronzeSteelMat,
        );
        collar.position.set(0, sy, 0);
        liftWing.add(collar);
      }

      // Tower Crown Canopy + Digital Floor Sign + Street Landing Call Pedestal
      const crownRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.85, 0.32, 2.08)),
        shedZincMat,
      );
      crownRoof.position.set(0, streetTopY + 0.1, 0);
      crownRoof.castShadow = enableShadows;
      const liftSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.35, 0.85)), liftStreetMat);
      liftSign.position.set(0, 3.55, 0.96);
      const liftSignBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.35, 0.85)), liftStreetMat);
      liftSignBack.position.set(0, 3.55, -0.96);
      liftSignBack.rotation.y = Math.PI;

      // Street-level stainless door portal + illuminated call button pedestal
      const doorTransom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.24, 0.18)), brushedSteelMat);
      doorTransom.position.set(0, 2.48, 0.92);
      const callPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.15, 0.16)), brushedSteelMat);
      callPost.position.set(-1.45, 0.65, 1.05);
      const callBtn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.22, 0.06)), greenLedMat);
      callBtn.position.set(-1.45, 0.96, 1.13);
      liftWing.add(crownRoof, liftSign, liftSignBack, doorTransom, callPost, callBtn);

      // Duplex Counter-Moving Animated Elevator Cabs (Bay A docked at L1 street, Bay B docked at B1 platform!)
      createAnimatedElevatorUnit(
        liftWing,
        -0.62,
        0,
        shaftBottomLocalY + 0.08,
        0.2,
        streetTopY - 0.12,
        accentMat,
        0.0,
        14.0,
        0.92,
      );
      createAnimatedElevatorUnit(
        liftWing,
        0.62,
        0,
        shaftBottomLocalY + 0.08,
        0.2,
        streetTopY - 0.12,
        accentMat,
        7.0,
        14.0,
        0.92,
      );

      // Illuminated MRT Totem Pylon + Boarding Glow Pad on Plaza
      const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 4.65, 0.36)), bronzeSteelMat);
      pylon.position.set(3.25, 2.32, 0.95);
      pylon.castShadow = enableShadows;
      const pylonBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 4.45, 0.12)), accentMat);
      pylonBand.position.set(3.25, 2.32, 1.1);
      const glowPad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16)), accentMat);
      glowPad.position.set(0.25, 0.24, 1.02);
      headhouse.add(liftWing, pylon, pylonBand, glowPad);

      // Store wall tile mat usage cleanly inside st_mrt_liberty_ns connector gallery if needed
      if (st.id === 'st_mrt_liberty_ns') {
        // Subterranean Illuminated Transfer Concourse Gallery connecting (-7.2, 21.0) under City Ave to (12.5, 21.0)
        const connStartX = st.entranceX - 0.5;
        const connEndX = st.platformX - 3.6;
        const connLen = connEndX - connStartX;
        const connMidX = (connStartX + connEndX) * 0.5;
        const connGroup = new THREE.Group();
        connGroup.position.set(connMidX, st.platformY, st.platformZ);

        const cFloor = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(connLen, 0.45, 4.6)),
          platformDeckMat,
        );
        cFloor.position.y = -0.22;
        const cCeiling = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(connLen, 0.45, 4.8)),
          tunnelCeilingMat,
        );
        cCeiling.position.y = 3.65;
        const cLed = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(connLen - 1.5, 0.1, 0.45)),
          ledStripMat,
        );
        cLed.position.y = 3.38;
        connGroup.add(cFloor, cCeiling, cLed);

        for (const sideZ of [-2.25, 2.25]) {
          const cWall = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(connLen, 3.8, 0.35)),
            mrtWallTileMat,
          );
          cWall.position.set(0, 1.75, sideZ);
          connGroup.add(cWall);
        }
        stGroup.add(connGroup);
      }
    } else if (st.mode === 'lrt') {
      // Multi-Story Glass Lift & Skybridge Headhouse Tower with Real Animated Elevator Cabin
      const towerH = Math.max(10.5, st.platformY - st.entranceY + 3.4);
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.24, 2.4)), graniteMat);
      plinth.position.y = 0.12;
      headhouse.add(plinth);

      for (const cx of [-1.45, 1.45]) {
        for (const cz of [-1.0, 1.0]) {
          const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, towerH, 0.22)), bronzeSteelMat);
          col.position.set(cx, towerH * 0.5, cz);
          col.castShadow = enableShadows;
          headhouse.add(col);
        }
      }
      const towerGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.8, towerH - 0.6, 1.9)),
        glassMat,
      );
      towerGlass.position.set(0, towerH * 0.5, 0);
      headhouse.add(towerGlass);

      // Animated Panoramic Elevator inside LRT tower rising cleanly from ground (0.2m) to platform (platformY - entranceY)
      createAnimatedElevatorUnit(
        headhouse,
        -0.52,
        0,
        0.2,
        st.platformY - st.entranceY,
        towerH - 0.3,
        accentMat,
        0,
        12.0,
        0.95,
      );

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

      // Street-level Arrival Marquee Canopy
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

      for (let mx = -hallW * 0.5 + 0.4; mx <= hallW * 0.5 - 0.4; mx += 2.45) {
        const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, hallH, 2.55)), bronzeSteelMat);
        mullion.position.set(mx, hallH * 0.5, 0);
        mullion.castShadow = enableShadows;
        headhouse.add(mullion);
      }

      const mainRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hallW + 1.4, 0.42, 3.4)), shedZincMat);
      mainRoof.position.set(0, hallH + 0.15, 0);
      mainRoof.castShadow = enableShadows;
      const porticoRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.24, 2.1)), bronzeSteelMat);
      porticoRoof.position.set(0, 3.35, 1.45);
      porticoRoof.rotation.x = 0.08;
      const porticoAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.12, 0.16)), accentMat);
      porticoAccent.position.set(0, 3.3, 2.48);
      headhouse.add(mainRoof, porticoRoof, porticoAccent);

      for (const tx of [-2.4, -0.8, 0.8, 2.4]) {
        const gate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.95, 1.05)), brushedSteelMat);
        gate.position.set(tx, 0.68, -0.65);
        const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.68, 0.06)), accentMat);
        flap.position.set(tx + 0.32, 0.66, -0.65);
        headhouse.add(gate, flap);
      }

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
    const platW = st.mode === 'mrt' ? 8.6 : 5.4;

    const pFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? platLen : platW, 0.58, isX ? platW : platLen)),
      platformDeckMat,
    );
    pFloor.position.y = -0.29;
    pFloor.receiveShadow = enableShadows;
    plat.add(pFloor);

    // Tactile Yellow Safety Strip along trackside edge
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

      const archGroup = new THREE.Group();
      archGroup.position.set(isX ? 0 : shedCenterOffset, 0, isX ? shedCenterOffset : 0);
      if (isX) archGroup.rotation.y = Math.PI * 0.5;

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
      // SUBTERRANEAN VAULTED MRT CONCOURSE TERMINAL + PANORAMIC LIFT LOBBY + ESCALATOR + TURNSTILES + PSD
      const wallTileTex = trackTex(createMrtWallTileTexture(accentHex));
      const mrtWallTileMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: wallTileTex,
          color: 0xf1f5f9,
          roughness: 0.45,
          metalness: 0.14,
          side: THREE.DoubleSide,
        }),
      );
      const routeStripTex = trackTex(createMrtRouteStripTexture(st.name, st.shortCode, accentHex));
      const routeStripMat = trackMat(new THREE.MeshBasicMaterial({ map: routeStripTex }));
      const tvmTex = trackTex(createTvmScreenTexture(accentHex));
      const tvmMat = trackMat(new THREE.MeshBasicMaterial({ map: tvmTex }));
      const liftPlatTex = trackTex(createElevatorBadgeTexture(st.shortCode, accentHex, 'B1'));
      const liftPlatMat = trackMat(new THREE.MeshBasicMaterial({ map: liftPlatTex }));

      const vaultSpan = 14.4;
      const halfV = vaultSpan * 0.5;
      const cavernCenterOffset = dirToTrack * 1.9;

      const cavernGroup = new THREE.Group();
      cavernGroup.position.set(isX ? 0 : cavernCenterOffset, 0, isX ? cavernCenterOffset : 0);
      if (isX) cavernGroup.rotation.y = Math.PI * 0.5;

      // Coffered Concrete Cavern Shell
      // (On st_mrt_liberty_ew, keep south vault side open across x: -4.7..+5.0 so it merges seamlessly into Grand Mall Bawah Tanah!)
      const makeCavShape = (openSouth: boolean): THREE.Shape => {
        const s = new THREE.Shape();
        const leftX = openSouth ? -halfV + 4.9 : -halfV;
        s.moveTo(leftX, -0.35);
        if (openSouth) {
          s.lineTo(leftX, 4.05);
          s.quadraticCurveTo(0.8, 5.7, halfV, 3.2);
        } else {
          s.lineTo(leftX, 3.2);
          s.quadraticCurveTo(0, 5.7, halfV, 3.2);
        }
        s.lineTo(halfV, -0.35);
        s.lineTo(halfV - 0.45, -0.35);
        s.lineTo(halfV - 0.45, 3.05);
        if (openSouth) {
          s.quadraticCurveTo(0.8, 5.35, leftX + 0.45, 3.8);
          s.lineTo(leftX + 0.45, -0.35);
        } else {
          s.quadraticCurveTo(0, 5.35, leftX + 0.45, 3.05);
          s.lineTo(leftX + 0.45, -0.35);
        }
        s.closePath();
        return s;
      };

      if (st.id === 'st_mrt_liberty_ew') {
        // Closed West span (local z: -15 .. +5.3 -> world x: -25 .. -4.7)
        const westLen = 20.3;
        const westGeo = trackGeo(
          new THREE.ExtrudeGeometry(makeCavShape(false), { depth: westLen, bevelEnabled: false, curveSegments: 16 }),
        );
        westGeo.translate(0, 0, -platLen * 0.5);
        cavernGroup.add(new THREE.Mesh(westGeo, concreteMat));

        // Open-South Mall Hub span (local z: +5.3 .. +15 -> world x: -4.7 .. +5.0)
        const eastLen = platLen - westLen;
        const eastGeo = trackGeo(
          new THREE.ExtrudeGeometry(makeCavShape(true), { depth: eastLen, bevelEnabled: false, curveSegments: 16 }),
        );
        eastGeo.translate(0, 0, -platLen * 0.5 + westLen);
        cavernGroup.add(new THREE.Mesh(eastGeo, concreteMat));
      } else {
        const cavGeo = trackGeo(
          new THREE.ExtrudeGeometry(makeCavShape(false), { depth: platLen, bevelEnabled: false, curveSegments: 16 }),
        );
        cavGeo.translate(0, 0, -platLen * 0.5);
        const cavMesh = new THREE.Mesh(cavGeo, concreteMat);
        cavernGroup.add(cavMesh);
      }

      // End bulkheads closing both far ends of the platform cavern neatly around the tunnel bore
      // (leave st_mrt_liberty_ns north end open for walk-through SE archway into Grand Mall Bawah Tanah!)
      for (const endZ of [-platLen * 0.5, platLen * 0.5]) {
        if (st.id === 'st_mrt_liberty_ns' && endZ < 0) {
          const archHeader = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(platW + 0.5, 0.85, 0.35)),
            mrtWallTileMat,
          );
          archHeader.position.set(-dirToTrack * 1.9, 3.38, endZ);
          cavernGroup.add(archHeader);
          continue;
        }
        const endBulk = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(platW + 0.5, 4.0, 0.35)),
          mrtWallTileMat,
        );
        endBulk.position.set(-dirToTrack * 1.9, 1.8, endZ);
        cavernGroup.add(endBulk);
      }

      // Structural Cavern Arch Ribs + 3 Ceiling Cove LED Strips
      for (let rz = -12; rz <= 12; rz += 6) {
        const rib = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(halfV - 0.5, 0.2, 6, 16, Math.PI)),
          darkConcreteMat,
        );
        rib.position.set(0, 2.9, rz);
        rib.scale.set(1.0, 0.34, 1.0);
        cavernGroup.add(rib);
      }
      for (const lx of [-2.4, 0.4, 3.1]) {
        const coveLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.1, platLen - 1.5)), ledStripMat);
        coveLight.position.set(lx, 4.28, 0);
        cavernGroup.add(coveLight);
      }
      plat.add(cavernGroup);

      // Back Concourse Interior Wall split around Panoramic Elevator Lobby Bay + Mall Archway (on MRT-LB)
      const backWallGroup = new THREE.Group();
      const backSide = -dirToTrack * (platW * 0.5 - 0.15);
      backWallGroup.position.set(isX ? 0 : backSide, 0, isX ? backSide : 0);
      backWallGroup.rotation.y = platYaw;

      const liftLobbyX = st.id === 'st_mrt_jayakarta' ? -8.15 : 1.0;
      const wallMinX = -(platLen - 0.8) * 0.5;
      const wallMaxX = (platLen - 0.8) * 0.5;
      const bayLeft = liftLobbyX - 1.55;
      const bayRight = liftLobbyX + 1.55;
      const wallSegments: Array<[number, number]> =
        st.id === 'st_mrt_liberty_ew'
          ? [
              [wallMinX, -12.2],
              [-5.8, bayLeft],
              [bayRight, wallMaxX],
            ]
          : [
              [wallMinX, bayLeft],
              [bayRight, wallMaxX],
            ];
      for (const [segA, segB] of wallSegments) {
        const wLen = segB - segA;
        if (wLen <= 0.4) continue;
        const wallPart = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(wLen, 3.65, 0.28)),
          mrtWallTileMat,
        );
        wallPart.position.set((segA + segB) * 0.5, 1.82, -0.35);
        backWallGroup.add(wallPart);
      }
      if (st.id === 'st_mrt_liberty_ew') {
        const mallArchHeader = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(6.4, 0.72, 0.34)),
          bronzeSteelMat,
        );
        mallArchHeader.position.set(-9.0, 3.3, -0.35);
        backWallGroup.add(mallArchHeader);
      }

      // Open Architectural Header & Glass Portal Frame around the Panoramic Elevator Bay
      const liftPortalHeader = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.3, 0.92, 0.36)),
        bronzeSteelMat,
      );
      liftPortalHeader.position.set(liftLobbyX, 3.15, -0.2);
      for (const pillarSide of [-1.52, 1.52]) {
        const pillar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, 3.6, 0.38)),
          brushedSteelMat,
        );
        pillar.position.set(liftLobbyX + pillarSide, 1.8, -0.2);
        backWallGroup.add(pillar);
      }
      const liftLobbyBadge = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.7, 0.88)),
        liftPlatMat,
      );
      liftLobbyBadge.position.set(liftLobbyX, 3.15, 0.02);
      const liftCallPedestal = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 1.15, 0.18)),
        brushedSteelMat,
      );
      liftCallPedestal.position.set(liftLobbyX - 1.82, 0.58, 0.18);
      const liftCallLed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, 0.22, 0.06)),
        greenLedMat,
      );
      liftCallLed.position.set(liftLobbyX - 1.82, 0.9, 0.28);
      backWallGroup.add(liftPortalHeader, liftLobbyBadge, liftCallPedestal, liftCallLed);

      // On st_mrt_liberty_ns (whose elevator tower is across City Ave), add animated platform showcase lift bay too!
      if (st.id === 'st_mrt_liberty_ns') {
        const platGlassBay = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.6, 3.9, 1.5)),
          glassMat,
        );
        platGlassBay.position.set(liftLobbyX, 1.95, -0.45);
        backWallGroup.add(platGlassBay);
        createAnimatedElevatorUnit(
          backWallGroup,
          liftLobbyX - 0.55,
          -0.45,
          0.02,
          3.95,
          4.15,
          accentMat,
          0.5,
          10.0,
          0.88,
        );
      }

      // Grand Arrival Escalator Bank rising diagonally from platform toward ceiling mezzanine
      const escX = liftLobbyX - 4.4;
      const escBank = new THREE.Group();
      escBank.position.set(escX, 0, 0.65);
      const escSlope = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.85, 0.34, 4.6)),
        bronzeSteelMat,
      );
      escSlope.position.set(0, 1.28, -0.45);
      escSlope.rotation.x = 0.56;
      escBank.add(escSlope);
      for (let es = 0; es < 11; es++) {
        const tread = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.42, 0.14, 0.26)),
          brushedSteelMat,
        );
        tread.position.set(0, 0.18 + es * 0.23, 1.35 - es * 0.32);
        escBank.add(tread);
      }
      for (const railSide of [-0.84, 0.84]) {
        const bal = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, 0.92, 4.5)),
          glassMat,
        );
        bal.position.set(railSide, 1.72, -0.45);
        bal.rotation.x = 0.56;
        const handrail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, 0.08, 4.55)),
          bronzeSteelMat,
        );
        handrail.position.set(railSide, 2.18, -0.45);
        handrail.rotation.x = 0.56;
        escBank.add(bal, handrail);
      }
      backWallGroup.add(escBank);

      // 4 Automatic Ticket Turnstiles + 2 Glowing TVM Ticket Machines along Concourse Wall
      for (const gx of [4.2, 5.1, 6.0, 6.9]) {
        const gateBody = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.16, 0.96, 1.08)),
          brushedSteelMat,
        );
        gateBody.position.set(gx, 0.48, 0.45);
        const flap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.48, 0.62, 0.05)),
          accentMat,
        );
        flap.position.set(gx + 0.26, 0.52, 0.45);
        const reader = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 0.04, 0.14)),
          greenLedMat,
        );
        reader.position.set(gx, 0.98, 0.85);
        backWallGroup.add(gateBody, flap, reader);
      }
      for (const tx of [9.0, 10.1]) {
        const tvmBox = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.84, 1.95, 0.45)),
          bronzeSteelMat,
        );
        tvmBox.position.set(tx, 0.98, 0.02);
        const tvmFace = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(0.72, 1.08)),
          tvmMat,
        );
        tvmFace.position.set(tx, 1.24, 0.26);
        backWallGroup.add(tvmBox, tvmFace);
      }

      // Wall-mounted Railway Station Clock on Concourse Back Wall
      const concourseClock = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.55, 18)),
        sharedClockMat,
      );
      concourseClock.position.set(5.55, 2.55, 0.05);
      backWallGroup.add(concourseClock);
      plat.add(backWallGroup);

      // Full Framed Platform Screen Doors (PSD) with Sliding Door Leaves & Panoramic Route Diagram Fascia
      const psdOffset = dirToTrack * (platW * 0.5 - 0.18);
      const psdGroup = new THREE.Group();
      psdGroup.position.set(isX ? 0 : psdOffset, 0, isX ? psdOffset : 0);
      if (!isX) psdGroup.rotation.y = Math.PI * 0.5;
      if (isX && dirToTrack < 0) psdGroup.rotation.y = Math.PI;
      if (!isX && dirToTrack < 0) psdGroup.rotation.y = -Math.PI * 0.5;

      const psdGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(platLen - 1.5, 2.25, 0.1)), glassMat);
      psdGlass.position.y = 1.15;
      const psdHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(platLen - 1.2, 0.44, 0.24)), bronzeSteelMat);
      psdHeader.position.y = 2.48;
      const psdAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(platLen - 1.2, 0.12, 0.28)), accentMat);
      psdAccent.position.y = 2.74;
      const routeStripF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.0, 0.62)), routeStripMat);
      routeStripF.position.set(0, 2.48, -0.14);
      routeStripF.rotation.y = Math.PI;
      const routeStripB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.0, 0.62)), routeStripMat);
      routeStripB.position.set(0, 2.48, 0.14);
      psdGroup.add(psdGlass, psdHeader, psdAccent, routeStripF, routeStripB);

      for (let px = -13; px <= 13; px += 3.25) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.6, 0.22)), brushedSteelMat);
        post.position.set(px, 1.3, 0);
        const doorStatus = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.26)), greenLedMat);
        doorStatus.position.set(px + 1.62, 2.38, 0);
        psdGroup.add(post, doorStatus);
      }
      plat.add(psdGroup);
    } else {
      // LRT CANTILEVERED BUTTERFLY-WING SKY CONCOURSE CANOPY
      const canopyGroup = new THREE.Group();
      if (isX) canopyGroup.rotation.y = Math.PI * 0.5;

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
      2.85,
      isX ? -dirToTrack * (platW * 0.42) : -4.5,
    );
    pSign.rotation.y = platYaw;
    plat.add(pSign);

    const fidsHousing = new THREE.Group();
    fidsHousing.position.set(
      isX ? 4.5 : 0,
      3.05,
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
        isX ? bOff : -dirToTrack * (platW * 0.16),
        0.48,
        isX ? -dirToTrack * (platW * 0.16) : bOff,
      );
      const benchBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(isX ? 2.1 : 0.42, 0.38, isX ? 0.42 : 2.1)),
        accentMat,
      );
      benchBase.position.set(
        isX ? bOff : -dirToTrack * (platW * 0.16),
        0.22,
        isX ? -dirToTrack * (platW * 0.16) : bOff,
      );
      plat.add(benchSeat, benchBase);
    }

    stGroup.add(plat);
    group.add(stGroup);
  };

  for (const st of RAIL_STATIONS) {
    buildStation(st);
  }

  // Grand Mall Bawah Tanah Nusantara + All 7 MRT Station Platform Mall Access Kiosks
  const ugMallRig = buildUndergroundMallMeshes(enableShadows ? 4 : 1, enableShadows);
  group.add(ugMallRig.group);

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

    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.92, 0.52, len * 0.96)), trainUnderMat);
    chassis.position.y = 0.42;
    car.add(chassis);

    for (const bz of [-len * 0.3, len * 0.3]) {
      const bogie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.88, 0.42, 1.65)), trainUnderMat);
      bogie.position.set(0, 0.25, bz);
      car.add(bogie);
    }

    const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid, bodyH, len)), bodyMat);
    shell.position.y = 0.65 + bodyH * 0.5;
    shell.castShadow = enableShadows;
    car.add(shell);

    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid + 0.04, 0.36, len + 0.02)), accentMat);
    stripe.position.y = 1.25;
    car.add(stripe);

    const winBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wid + 0.05, 0.78, len * 0.84)),
      carWindowMat,
    );
    winBand.position.y = 0.65 + bodyH * 0.62;
    car.add(winBand);

    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.86, 0.22, len * 0.94)), trainRoofMat);
    roof.position.y = 0.65 + bodyH + 0.1;
    car.add(roof);

    const hvac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wid * 0.52, 0.24, 1.8)), trainUnderMat);
    hvac.position.set(0, 0.65 + bodyH + 0.28, 0);
    car.add(hvac);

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

  const updateTrains = (
    trains: RailTrainState[],
    elapsedTime: number,
    playerY = 0,
    dt?: number,
    playerX = 0,
    playerZ = 0,
  ) => {
    ugMallRig.update(elapsedTime, playerY, dt, playerX, playerZ);

    // 1. Update animated rail trains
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

    // 2. Smoothly glide panoramic glass elevator cabins with 10s+ door-open landing dwell
    for (let i = 0; i < builtElevators.length; i++) {
      const el = builtElevators[i];
      const phase = ((elapsedTime + el.phaseOffset) % el.periodSec) / el.periodSec;
      let tNorm = 0;
      let doorOpen = 0;
      if (phase < 0.25) {
        tNorm = 1; // Dwell >= 12s at upper landing with sensor doors open >= 10s
        const inner = Math.min(phase / 0.02, (0.25 - phase) / 0.02, 1);
        doorOpen = Math.max(0, inner);
      } else if (phase < 0.5) {
        const u = (phase - 0.25) / 0.25;
        tNorm = 1 - u * u * (3 - 2 * u);
      } else if (phase < 0.75) {
        tNorm = 0; // Dwell >= 12s at lower platform with sensor doors open >= 10s
        const inner = Math.min((phase - 0.5) / 0.02, (0.75 - phase) / 0.02, 1);
        doorOpen = Math.max(0, inner);
      } else {
        const u = (phase - 0.75) / 0.25;
        tNorm = u * u * (3 - 2 * u);
      }
      const cabY = el.bottomY + (el.topY - el.bottomY) * tNorm;
      el.cab.position.y = cabY;
      const slide = doorOpen * (el.doorClosedOffset * 1.75);
      el.leftDoor.position.x = -el.doorClosedOffset - slide;
      el.rightDoor.position.x = el.doorClosedOffset + slide;
      const sensorHex = doorOpen > 0.1 ? 0x10b981 : 0xf59e0b;
      el.sensorMat.color.setHex(sensorHex);
      el.sensorMat.emissive.setHex(sensorHex);
      const roofY = cabY + 2.02;
      const cableLen = Math.max(0.2, el.crownY - 0.18 - roofY);
      el.cable.scale.set(1, cableLen, 1);
      el.cable.position.y = roofY + cableLen * 0.5;
    }

    // 3. Spin road tunnel ceiling jet ventilation fan rotors
    for (let i = 0; i < builtJetFans.length; i++) {
      const f = builtJetFans[i];
      f.rotor.rotation.z = elapsedTime * f.speed;
    }
  };

  return {
    group,
    updateTrains,
    dispose: () => {
      ugMallRig.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
