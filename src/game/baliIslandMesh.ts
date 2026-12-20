import * as THREE from 'three';
import {
  BALI_PARADISE_ISLAND,
  getBaliIslandCoastRadiusAtAngle,
  getBaliIslandHeightAndZoneAt,
  getEmptyIslandElevationAt,
  type UninhabitedIslandSpec,
} from './islandExpansion';

export interface BaliParadiseIslandRig {
  group: THREE.Group;
  update: (elapsed: number, activeOnSurface?: boolean) => void;
  dispose: () => void;
}

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

const _tmpColor = new THREE.Color();
const _dummy = new THREE.Object3D();
const _petalDummy = new THREE.Object3D();
const _wingDummy = new THREE.Object3D();

function seededNoise(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createMicroBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = Math.floor(110 + seededNoise(i, 7.1) * 52);
    const o = i * 4;
    img.data[o] = v;
    img.data[o + 1] = v;
    img.data[o + 2] = v;
    img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural Balinese carved paras sandstone & terracotta masonry albedo map.
 */
function createBaliCarvedStoneTexture(
  baseHex: string,
  mortarHex: string,
  carvingHex: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle carved ashlar stone courses + geometric Balinese relief friezes
  const rowH = 32;
  for (let row = 0; row < size / rowH; row++) {
    const y = row * rowH;
    ctx.fillStyle = mortarHex;
    ctx.fillRect(0, y, size, 2);

    const colW = 64;
    const offset = (row % 2) * (colW * 0.5);
    for (let x = -colW; x < size + colW; x += colW) {
      const rx = x + offset;
      ctx.fillStyle = mortarHex;
      ctx.fillRect(rx, y, 2, rowH);

      // Subtle ornamental diamond/lotus carving in alternating bands
      if (row % 2 === 1) {
        ctx.strokeStyle = carvingHex;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rx + colW * 0.5, y + 6);
        ctx.lineTo(rx + colW * 0.72, y + rowH * 0.5);
        ctx.lineTo(rx + colW * 0.5, y + rowH - 6);
        ctx.lineTo(rx + colW * 0.28, y + rowH * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural Balinese black ijuk sugar-palm thatch weave texture.
 */
function createIjukThatchTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 6) {
    ctx.strokeStyle = y % 12 === 0 ? '#2b2e35' : '#121417';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  for (let x = 0; x < size; x += 5) {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 2, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an authentic Balinese concave curved Meru pagoda roof (multi-ring loft with sagging mid-eaves
 * and graceful upturned corner ridges) so no temple roof looks like a flat pyramid or cylinder.
 */
function buildCurvedMeruRoofGeometry(
  baseHalfW: number,
  topHalfW: number,
  height: number,
  eaveFlare = 0.24,
  cornerLift = 0.22,
): THREE.BufferGeometry {
  const rings = 7;
  const segsPerEdge = 4;
  const segs = segsPerEdge * 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const t = r / rings; // 0 = outer sweeping eaves, 1 = apex ring
    // Concave profile: eaves sweep out & curve steeply upward near top
    const radiusScale = Math.pow(1 - t, 1.32) * (1 + (1 - t) * eaveFlare);
    const halfW = topHalfW + (baseHalfW - topHalfW) * radiusScale;
    const baseY = Math.pow(t, 0.78) * height;

    for (let s = 0; s < segs; s++) {
      const side = Math.floor(s / segsPerEdge);
      const u = (s % segsPerEdge) / segsPerEdge; // 0..1 along edge
      let lx = 0;
      let lz = 0;
      if (side === 0) {
        lx = -1 + u * 2;
        lz = -1;
      } else if (side === 1) {
        lx = 1;
        lz = -1 + u * 2;
      } else if (side === 2) {
        lx = 1 - u * 2;
        lz = 1;
      } else {
        lx = -1;
        lz = 1 - u * 2;
      }

      // Upturned Balinese corner sweep highest along outer lower eaves near corners
      const edgeMidDist = Math.abs(u - 0.5) * 2; // 1 at corner, 0 at mid-edge
      const cornerBump = Math.pow(edgeMidDist, 1.8) * Math.pow(1 - t, 1.4) * cornerLift;
      const midSag = -(1 - edgeMidDist) * Math.sin(t * Math.PI) * 0.08;

      positions.push(lx * halfW, baseY + cornerBump + midSag, lz * halfW);
      uvs.push(s / segs, t);
    }
  }

  for (let r = 0; r < rings; r++) {
    const row0 = r * segs;
    const row1 = (r + 1) * segs;
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      const a = row0 + s;
      const b = row0 + next;
      const c = row1 + s;
      const d = row1 + next;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Cap underside soffit softly so upward camera looks show clean roof interior
  const centerBottomIdx = positions.length / 3;
  positions.push(0, height * 0.18, 0);
  uvs.push(0.5, 0.5);
  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    indices.push(centerBottomIdx, s, next);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds a swept curved Balinese Wantilan / Bale Bengong saddle-hipped roof with concave flaring eaves.
 */
function buildCurvedSaddleRoofGeometry(
  halfX: number,
  halfZ: number,
  height: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-halfX - 0.25, 0.14);
  shape.quadraticCurveTo(-halfX * 0.52, height * 0.28, -0.18, height);
  shape.lineTo(0.18, height);
  shape.quadraticCurveTo(halfX * 0.52, height * 0.28, halfX + 0.25, 0.14);
  shape.lineTo(halfX - 0.12, -0.04);
  shape.quadraticCurveTo(0, height * 0.18, -halfX + 0.12, -0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: halfZ * 2,
    steps: 2,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -halfZ);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single carved Balinese Candi Bentar split-gate wing via beveled ExtrudeGeometry
 * (authentic stepped zig-zag outer silhouette + clean sliced inner face flanking the pathway).
 */
function buildNotchedCandiWingGeometry(
  depthZ: number,
  totalHeight: number,
  thicknessX: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Inner vertical cut face sits along x = 0; outer profile steps inward in Balinese notches
  shape.moveTo(0, 0);
  shape.lineTo(depthZ, 0);
  shape.lineTo(depthZ, totalHeight * 0.16);
  shape.lineTo(depthZ * 0.84, totalHeight * 0.18);
  shape.lineTo(depthZ * 0.88, totalHeight * 0.34);
  shape.lineTo(depthZ * 0.68, totalHeight * 0.37);
  shape.lineTo(depthZ * 0.72, totalHeight * 0.54);
  shape.lineTo(depthZ * 0.52, totalHeight * 0.58);
  shape.lineTo(depthZ * 0.56, totalHeight * 0.74);
  shape.lineTo(depthZ * 0.34, totalHeight * 0.79);
  shape.lineTo(depthZ * 0.38, totalHeight * 0.91);
  shape.lineTo(0.16, totalHeight);
  shape.lineTo(0, totalHeight);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessX,
    steps: 2,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  // Rotate so shape X maps to outward ±Z and extrusion thickness maps along X
  geo.translate(0, 0, -thicknessX * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a curved crescent Subak terrace pool or earthen bund via ExtrudeGeometry.
 */
function buildCrescentTerraceGeometry(
  innerR: number,
  outerR: number,
  arcStart: number,
  arcEnd: number,
  height: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const a = arcStart + (i / segs) * (arcEnd - arcStart);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = arcStart + (i / segs) * (arcEnd - arcStart);
    shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 1,
  });
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted octagonal stone basin or Padma stepping pad via beveled ExtrudeGeometry.
 */
function buildOctagonalPadGeometry(
  radius: number,
  height: number,
  bevel = 0.04,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a curved multi-petal carved lotus flower (non-spherical ornamental sculpture).
 */
function buildLotusSculptureGeometry(scale = 1): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.16 * scale, 0.03 * scale),
    new THREE.Vector2(0.24 * scale, 0.11 * scale),
    new THREE.Vector2(0.18 * scale, 0.18 * scale),
    new THREE.Vector2(0.21 * scale, 0.25 * scale),
    new THREE.Vector2(0.08 * scale, 0.30 * scale),
    new THREE.Vector2(0.005, 0.32 * scale),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

/**
 * Builds a single merged arched coconut palm frond crown (7 arched V-ribbed frond blades)
 * centered at local origin (placed atop a trunk).
 */
function buildCoconutPalmCrownGeometry(frondCount = 7, baseY = 4.3): THREE.BufferGeometry {
  const segsAlong = 5;
  const frondLen = 2.25;
  const maxHalfW = 0.34;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.14;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const perpX = -sinY;
    const perpZ = cosY;
    const pitchLift = f % 2 === 0 ? 0.42 : 0.24;
    const baseVert = positions.length / 3;

    for (let s = 0; s <= segsAlong; s++) {
      const t = s / segsAlong;
      const dist = t * frondLen;
      const archY = baseY + Math.sin(t * Math.PI * 0.72) * pitchLift - t * t * 0.78;
      const w = Math.sin(Math.pow(t, 0.75) * Math.PI) * maxHalfW + (1 - t) * 0.05;
      const cx = cosY * dist;
      const cz = sinY * dist;

      positions.push(cx - perpX * w, archY - w * 0.38, cz - perpZ * w);
      uvs.push(0, t);
      positions.push(cx, archY + 0.04, cz);
      uvs.push(0.5, t);
      positions.push(cx + perpX * w, archY - w * 0.38, cz + perpZ * w);
      uvs.push(1, t);
    }

    for (let s = 0; s < segsAlong; s++) {
      const r0 = baseVert + s * 3;
      const r1 = baseVert + (s + 1) * 3;
      indices.push(r0, r0 + 1, r1);
      indices.push(r0 + 1, r1 + 1, r1);
      indices.push(r0 + 1, r0 + 2, r1 + 1);
      indices.push(r0 + 2, r1 + 2, r1 + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function buildKambojaCrownGeometry(): THREE.BufferGeometry {
  // Sculpted multi-tiered Balinese Kamboja (Frangipani) radiating bough & leaf-cluster crown (non-spherical)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const clusters: Array<{ cx: number; cy: number; cz: number; rx: number; ry: number; rz: number; rot: number }> = [
    { cx: 0, cy: 2.85, cz: 0, rx: 1.05, ry: 0.36, rz: 0.98, rot: 0.2 },
    { cx: 0.72, cy: 2.38, cz: 0.28, rx: 0.76, ry: 0.28, rz: 0.72, rot: 0.9 },
    { cx: -0.68, cy: 2.42, cz: 0.42, rx: 0.74, ry: 0.28, rz: 0.7, rot: 2.1 },
    { cx: 0.14, cy: 2.32, cz: -0.76, rx: 0.78, ry: 0.28, rz: 0.68, rot: 3.6 },
    { cx: -0.52, cy: 2.58, cz: -0.48, rx: 0.64, ry: 0.25, rz: 0.62, rot: 4.8 },
  ];

  const lobes = 9;
  for (let c = 0; c < clusters.length; c++) {
    const cl = clusters[c];
    const baseIdx = positions.length / 3;
    // Top apex & bottom stem of cluster
    positions.push(cl.cx, cl.cy + cl.ry * 0.95, cl.cz);
    uvs.push(0.5, 1);
    positions.push(cl.cx, cl.cy - cl.ry * 0.48, cl.cz);
    uvs.push(0.5, 0);

    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2 + cl.rot;
      const flutter = i % 2 === 0 ? 1.14 : 0.78;
      const px = cl.cx + Math.cos(a) * cl.rx * flutter;
      const pz = cl.cz + Math.sin(a) * cl.rz * flutter;
      const py = cl.cy + (i % 2 === 0 ? 0.08 : -0.09);
      positions.push(px, py, pz);
      uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }

    for (let i = 0; i < lobes; i++) {
      const cur = baseIdx + 2 + i;
      const nxt = baseIdx + 2 + ((i + 1) % lobes);
      // Top cone skirt (counter-clockwise)
      indices.push(baseIdx, nxt, cur);
      // Bottom underside
      indices.push(baseIdx + 1, cur, nxt);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function sampleEmptyIslandMinNeighborY(
  wx: number,
  wz: number,
  radius: number,
  isl: UninhabitedIslandSpec,
): number {
  let minY = getEmptyIslandElevationAt(wx, wz, isl).height;
  for (const [ox, oz] of [
    [radius, 0],
    [-radius, 0],
    [0, radius],
    [0, -radius],
  ]) {
    const ny = getEmptyIslandElevationAt(wx + ox, wz + oz, isl).height;
    if (ny < minY) minY = ny;
  }
  return minY;
}

function sampleBaliMinNeighborY(wx: number, wz: number, radius: number): number {
  let minY = getBaliIslandHeightAndZoneAt(wx, wz, undefined, false).y;
  for (const [ox, oz] of [
    [radius, 0],
    [-radius, 0],
    [0, radius],
    [0, -radius],
  ]) {
    const ny = getBaliIslandHeightAndZoneAt(wx + ox, wz + oz, undefined, false).y;
    if (ny < minY) minY = ny;
  }
  return minY;
}

function buildRadialTerrainGeometry(
  cx: number,
  cz: number,
  rings: number,
  segs: number,
  sampleFn: (wx: number, wz: number, ringT: number, ang: number) => {
    wx: number;
    wz: number;
    y: number;
    r: number;
    g: number;
    b: number;
  },
): THREE.BufferGeometry {
  const totalVerts = 1 + rings * segs;
  const positions = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  const centerSample = sampleFn(cx, cz, 0, 0);
  positions[0] = centerSample.wx;
  positions[1] = centerSample.y;
  positions[2] = centerSample.wz;
  colors[0] = centerSample.r;
  colors[1] = centerSample.g;
  colors[2] = centerSample.b;
  uvs[0] = 0.5;
  uvs[1] = 0.5;

  let vIdx = 1;
  for (let ri = 1; ri <= rings; ri++) {
    const ringT = ri / rings;
    for (let si = 0; si < segs; si++) {
      const ang = (si / segs) * Math.PI * 2;
      const sample = sampleFn(cx, cz, ringT, ang);
      positions[vIdx * 3] = sample.wx;
      positions[vIdx * 3 + 1] = sample.y;
      positions[vIdx * 3 + 2] = sample.wz;
      colors[vIdx * 3] = sample.r;
      colors[vIdx * 3 + 1] = sample.g;
      colors[vIdx * 3 + 2] = sample.b;
      uvs[vIdx * 2] = 0.5 + Math.cos(ang) * ringT * 0.5;
      uvs[vIdx * 2 + 1] = 0.5 + Math.sin(ang) * ringT * 0.5;
      vIdx++;
    }
  }

  for (let si = 0; si < segs; si++) {
    const cur = 1 + si;
    const next = 1 + ((si + 1) % segs);
    indices.push(0, next, cur);
  }

  for (let ri = 1; ri < rings; ri++) {
    const row0 = 1 + (ri - 1) * segs;
    const row1 = 1 + ri * segs;
    for (let si = 0; si < segs; si++) {
      const nextSi = (si + 1) % segs;
      const a = row0 + si;
      const b = row0 + nextSi;
      const c = row1 + si;
      const d = row1 + nextSi;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function buildTimberPier(
  pier: { minX: number; maxX: number; minZ: number; maxZ: number; y: number },
  beaconOnMinSide: boolean,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x85522a, roughness: 0.82 }));
  const plankTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.88 }));
  const goldTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.78 }));
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.24,
    }),
  );

  const len = pier.maxX - pier.minX;
  const w = pier.maxZ - pier.minZ;
  const cx = (pier.minX + pier.maxX) * 0.5;
  const cz = (pier.minZ + pier.maxZ) * 0.5;

  // Beveled timber deck platform
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-len * 0.5, -w * 0.5);
  deckShape.lineTo(len * 0.5, -w * 0.5);
  deckShape.lineTo(len * 0.5, w * 0.5);
  deckShape.lineTo(-len * 0.5, w * 0.5);
  deckShape.closePath();
  const deckGeo = trackGeo(
    new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  deckGeo.rotateX(Math.PI * 0.5);
  const deck = new THREE.Mesh(deckGeo, woodMat);
  deck.position.set(cx, pier.y, cz);
  deck.receiveShadow = true;
  g.add(deck);

  // Curved handrail curbs & rope stanchions
  const curbGeo = trackGeo(new THREE.BoxGeometry(len, 0.12, 0.2));
  for (const czEdge of [pier.minZ + 0.14, pier.maxZ - 0.14]) {
    const curb = new THREE.Mesh(curbGeo, plankTrimMat);
    curb.position.set(cx, pier.y + 0.06, czEdge);
    g.add(curb);
  }

  // Turned Balinese timber bollards via LatheGeometry
  const bollardGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.16, 1.5),
        new THREE.Vector2(0.13, 2.1),
        new THREE.Vector2(0.19, 2.25),
        new THREE.Vector2(0.08, 2.42),
        new THREE.Vector2(0.01, 2.52),
      ],
      10,
    ),
  );
  const postXs = [pier.minX + 0.9, cx, pier.maxX - 0.9];
  for (const px of postXs) {
    for (const pz of [pier.minZ + 0.24, pier.maxZ - 0.24]) {
      const pylon = new THREE.Mesh(bollardGeo, plankTrimMat);
      pylon.position.set(px, pier.y - 1.45, pz);
      g.add(pylon);
    }
  }

  // Carved Balinese Lotus Lamps at pier head + timber arch portal at beach landing
  const lanternX = beaconOnMinSide ? pier.minX + 0.65 : pier.maxX - 0.65;
  const lampPostGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.13, 0),
        new THREE.Vector2(0.08, 0.3),
        new THREE.Vector2(0.065, 0.86),
        new THREE.Vector2(0.16, 0.94),
        new THREE.Vector2(0.01, 0.98),
      ],
      8,
    ),
  );
  const lampShadeGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.09, 0),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(0.14, 0.26),
        new THREE.Vector2(0.24, 0.34),
        new THREE.Vector2(0.01, 0.46),
      ],
      8,
    ),
  );
  for (const lz of [pier.minZ + 0.26, pier.maxZ - 0.26]) {
    const post = new THREE.Mesh(lampPostGeo, plankTrimMat);
    post.position.set(lanternX, pier.y, lz);
    const bulb = new THREE.Mesh(lampShadeGeo, lanternMat);
    bulb.position.set(lanternX, pier.y + 0.94, lz);
    g.add(post, bulb);
  }

  // Welcoming curved Balinese arch at beach-end of pier
  const archX = beaconOnMinSide ? pier.maxX - 0.8 : pier.minX + 0.8;
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(archX, pier.y, pier.minZ + 0.4),
    new THREE.Vector3(archX, pier.y + 2.8, pier.minZ + 0.5),
    new THREE.Vector3(archX, pier.y + 3.45, cz),
    new THREE.Vector3(archX, pier.y + 2.8, pier.maxZ - 0.5),
    new THREE.Vector3(archX, pier.y, pier.maxZ - 0.4),
  ]);
  const archBeam = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(archCurve, 18, 0.11, 8, false)),
    plankTrimMat,
  );
  const archCrest = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry([
      new THREE.Vector2(0.22, 0),
      new THREE.Vector2(0.14, 0.28),
      new THREE.Vector2(0.02, 0.56),
    ], 6)),
    goldTrimMat,
  );
  archCrest.position.set(archX, pier.y + 3.48, cz);
  g.add(archBeam, archCrest);

  return g;
}

/**
 * Builds sculpted coastal beach, lush rolling hills & rocky mountain peak for empty islands
 * while keeping the inner central pad (r <= 8.2m) flat for autonomous NPC construction sites.
 */
export function buildEmptyIslandTerrainMesh(
  isl: UninhabitedIslandSpec,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const group = new THREE.Group();
  const sandCol = new THREE.Color(isl.sandColor).lerp(new THREE.Color(0xc4a05e), 0.45);
  const grassCol = new THREE.Color(isl.grassColor);
  const hillGrassCol = new THREE.Color(0x478c4b);
  const rockCol = new THREE.Color(0x5c646e);
  const peakCol = new THREE.Color(0x3f454d);

  const terrainGeo = trackGeo(
    buildRadialTerrainGeometry(isl.cx, isl.cz, 24, 48, (cx, cz, ringT, ang) => {
      const r = ringT * isl.radius;
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const { height, zone } = getEmptyIslandElevationAt(wx, wz, isl);

      if (zone === 'mountain') {
        const rockT = Math.min(1, Math.max(0, (height - 4.2) / 4.4));
        _tmpColor.copy(rockCol).lerp(peakCol, rockT);
      } else if (zone === 'hill') {
        const hillT = Math.min(1, Math.max(0, (height - 1.2) / 3.2));
        _tmpColor.copy(grassCol).lerp(hillGrassCol, hillT);
      } else if (r > 15.0 || height < 0.25) {
        const sandT = Math.min(1, Math.max(0, (r - 14.5) / 3.8));
        _tmpColor.copy(grassCol).lerp(sandCol, sandT);
      } else {
        _tmpColor.copy(grassCol);
      }
      return {
        wx,
        wz,
        y: height,
        r: _tmpColor.r,
        g: _tmpColor.g,
        b: _tmpColor.b,
      };
    }),
  );

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  const surfMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7fa,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  const surfRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(isl.radius - 1.9, isl.radius + 0.5, 48)),
    surfMat,
  );
  surfRing.rotation.x = -Math.PI * 0.5;
  surfRing.position.set(isl.cx, -0.34, isl.cz);
  group.add(surfRing);

  const pierCx = (isl.pier.minX + isl.pier.maxX) * 0.5;
  const beaconOnMin = pierCx < isl.cx;
  group.add(buildTimberPier(isl.pier, beaconOnMin, trackGeo, trackMat));

  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88 }));
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e8548,
      roughness: 0.66,
      side: THREE.DoubleSide,
    }),
  );
  const coconutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.82 }));
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.2, 3.8, 7));
  const crownGeo = trackGeo(buildCoconutPalmCrownGeometry(6, 3.62));
  const coconutGeo = trackGeo(new THREE.SphereGeometry(0.12, 6, 6));
  const palmSpots: Array<[number, number, number]> = [
    [-11.8, -11.5, 0.14],
    [11.8, -11.0, -0.14],
    [-11.2, 11.8, 0.16],
    [11.5, 11.4, -0.12],
    [0.6, -13.6, 0.09],
    [-1.2, 13.8, -0.08],
    [beaconOnMin ? -14.8 : 14.8, 3.6, -0.12],
    [beaconOnMin ? 14.4 : -14.4, -5.8, 0.11],
  ];
  for (let i = 0; i < palmSpots.length; i++) {
    const [dx, dz, lean] = palmSpots[i];
    const wx = isl.cx + dx;
    const wz = isl.cz + dz;
    const gy = getEmptyIslandElevationAt(wx, wz, isl).height;
    if (gy < 0.05) continue;
    const palm = new THREE.Group();
    palm.position.set(wx, gy - 0.12, wz);
    palm.rotation.y = i * 0.9;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.85;
    trunk.rotation.z = lean;
    const crown = new THREE.Mesh(crownGeo, leafMat);
    crown.position.x = -Math.sin(lean) * 1.8;
    const nut = new THREE.Mesh(coconutGeo, coconutMat);
    nut.position.set(-Math.sin(lean) * 1.8, 3.45, 0);
    palm.add(trunk, crown, nut);
    group.add(palm);
  }

  const boulderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9, metalness: 0.05 }));
  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.85, 0));
  const pierSign = beaconOnMin ? -1 : 1;
  const rockSpots: Array<[number, number, number]> = [
    [-13.8 * pierSign, -5.8, 1.35],
    [-14.2 * pierSign, 1.4, 1.15],
    [-11.5 * pierSign, -7.2, 0.95],
    [-6.2 * pierSign, -14.8, 1.05],
    [-4.8 * pierSign, 15.2, 0.9],
  ];
  for (let i = 0; i < rockSpots.length; i++) {
    const [dx, dz, sc] = rockSpots[i];
    const wx = isl.cx + dx;
    const wz = isl.cz + dz;
    const minGy = sampleEmptyIslandMinNeighborY(wx, wz, sc * 0.75, isl);
    const rock = new THREE.Mesh(boulderGeo, boulderMat);
    rock.position.set(wx, minGy + sc * 0.05, wz);
    rock.scale.set(sc * 1.2, sc * 0.85, sc);
    rock.rotation.set(i * 0.4, i * 1.1, 0);
    group.add(rock);
  }

  const beachUmbrellaX = isl.cx + 12.2 * pierSign;
  const beachUmbrellaZ = isl.cz + 6.4;
  const ubY = getEmptyIslandElevationAt(beachUmbrellaX, beachUmbrellaZ, isl).height;
  const ubMinY = sampleEmptyIslandMinNeighborY(beachUmbrellaX, beachUmbrellaZ, 0.85, isl);
  if (ubY > 0.05) {
    const parasol = new THREE.Group();
    parasol.position.set(beachUmbrellaX, ubMinY - 0.02, beachUmbrellaZ);
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.25, 6)),
      trunkMat,
    );
    pole.position.y = 1.12;
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.35, 0.48, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72 })),
    );
    canopy.position.y = 2.18;
    const matCloth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 0.08, 0.85)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 })),
    );
    matCloth.position.set(0.55, 0.01, 0.45);
    parasol.add(pole, canopy, matCloth);
    group.add(parasol);
  }

  return group;
}

/**
 * Twin Sculpted Balinese Candi Bentar Split Gate using beveled notched ExtrudeGeometry wings
 * (authentic sliced inner profile facing the path) + carved Padma guardian lanterns.
 */
function buildCandiBentarGate(
  terraMat: THREE.Material,
  stoneMat: THREE.Material,
  darkStoneMat: THREE.Material,
  goldMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const gate = new THREE.Group();

  // Octagonal beveled threshold terrace paving
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-2.6, -2.5);
  apronShape.lineTo(2.6, -2.5);
  apronShape.lineTo(3.2, 0);
  apronShape.lineTo(2.6, 2.5);
  apronShape.lineTo(-2.6, 2.5);
  apronShape.lineTo(-3.2, 0);
  apronShape.closePath();
  const walkwayGeo = trackGeo(
    new THREE.ExtrudeGeometry(apronShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  walkwayGeo.rotateX(Math.PI * 0.5);
  const walkway = new THREE.Mesh(walkwayGeo, stoneMat);
  walkway.position.y = 0.14;
  walkway.receiveShadow = true;
  gate.add(walkway);

  const wingGeo = trackGeo(buildNotchedCandiWingGeometry(2.35, 5.4, 2.15));
  const plinthGeo = trackGeo(buildOctagonalPadGeometry(1.48, 0.86, 0.08));
  const lanternPedGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.42, 0),
        new THREE.Vector2(0.32, 0.18),
        new THREE.Vector2(0.24, 0.65),
        new THREE.Vector2(0.36, 0.88),
        new THREE.Vector2(0.2, 1.08),
        new THREE.Vector2(0.01, 1.32),
      ],
      8,
    ),
  );
  const finialGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.24, 0.22),
        new THREE.Vector2(0.3, 0.42),
        new THREE.Vector2(0.14, 0.72),
        new THREE.Vector2(0.02, 1.05),
      ],
      8,
    ),
  );

  for (const side of [-1, 1]) {
    const wingZ = side * 2.12;
    const plinth = new THREE.Mesh(plinthGeo, darkStoneMat);
    plinth.position.set(0, 0.86, side * 3.15);
    gate.add(plinth);

    const wing = new THREE.Mesh(wingGeo, terraMat);
    wing.position.set(0, 0.84, wingZ);
    if (side < 0) {
      wing.scale.z = -1;
    }
    wing.castShadow = true;
    gate.add(wing);

    // Carved sandstone relief collar wrapping the lower waist
    const collar = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.18, 0.45, 0.05)), stoneMat);
    collar.position.set(0, 2.35, side * 3.05);
    gate.add(collar);

    const crown = new THREE.Mesh(finialGeo, goldMat);
    crown.position.set(0, 6.26, side * 2.58);
    gate.add(crown);

    const guardLamp = new THREE.Mesh(lanternPedGeo, darkStoneMat);
    guardLamp.position.set(-1.65, 0.02, side * 3.05);
    const guardFlameOrb = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(0.95)), goldMat);
    guardFlameOrb.position.set(-1.65, 1.24, side * 3.05);
    gate.add(guardLamp, guardFlameOrb);
  }

  return gate;
}

/**
 * Pura Agung 5-Tier Meru Sanctuary featuring faceted octagonal lotus pedestals, carved Padmasana
 * pillars, curved crescent flanking water pools, and 5 sweeping concave ijuk pagoda roofs.
 */
function buildPuraAgungMeru(
  terraMat: THREE.Material,
  sandstoneMat: THREE.Material,
  ijukMat: THREE.Material,
  goldMat: THREE.Material,
  waterMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const pura = new THREE.Group();

  // Faceted octagonal stepped courtyard platform
  const yardBase = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(7.2, 0.36, 0.08)), terraMat);
  yardBase.position.y = 0.36;
  yardBase.receiveShadow = true;
  const yardFloor = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(6.65, 0.38, 0.06)), sandstoneMat);
  yardFloor.position.y = 0.4;
  pura.add(yardBase, yardFloor);

  // Flanking curved crescent sacred lotus pools
  const poolBasinGeo = trackGeo(buildCrescentTerraceGeometry(3.4, 5.15, -Math.PI * 0.34, Math.PI * 0.34, 0.06));
  const poolRimGeo = trackGeo(buildCrescentTerraceGeometry(3.28, 5.26, -Math.PI * 0.35, Math.PI * 0.35, 0.12));
  for (const rotY of [Math.PI * 0.5, -Math.PI * 0.5]) {
    const rim = new THREE.Mesh(poolRimGeo, terraMat);
    rim.position.set(0.2, 0.48, 0);
    rim.rotation.y = rotY;
    const pool = new THREE.Mesh(poolBasinGeo, waterMat);
    pool.position.set(0.2, 0.49, 0);
    pool.rotation.y = rotY;
    pura.add(rim, pool);
  }

  // Stepped octagonal shrine plinths + carved corner colonnade pillars
  const plinth1 = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(3.35, 1.15, 0.09)), terraMat);
  plinth1.position.set(0.8, 1.52, 0);
  const plinth2 = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(2.35, 1.75, 0.08)), sandstoneMat);
  plinth2.position.set(0.8, 3.22, 0);

  const pillarGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.22, 0),
        new THREE.Vector2(0.14, 0.2),
        new THREE.Vector2(0.12, 1.45),
        new THREE.Vector2(0.2, 1.68),
        new THREE.Vector2(0.16, 1.78),
      ],
      8,
    ),
  );
  for (const [px, pz] of [
    [-1.4, -1.4],
    [-1.4, 1.4],
    [1.4, -1.4],
    [1.4, 1.4],
  ]) {
    const col = new THREE.Mesh(pillarGeo, goldMat);
    col.position.set(0.8 + px, 1.48, pz);
    pura.add(col);
  }

  // Arched ornate golden Padmasana sanctuary portal facing West
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 1.65, -0.78),
    new THREE.Vector3(-1.12, 2.75, -0.68),
    new THREE.Vector3(-1.12, 3.12, 0),
    new THREE.Vector3(-1.12, 2.75, 0.68),
    new THREE.Vector3(-1.12, 1.65, 0.78),
  ]);
  const portalArch = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(archCurve, 18, 0.14, 8, false)),
    goldMat,
  );
  pura.add(plinth1, plinth2, portalArch);

  // 5 Authentic Concave Sweeping Black Ijuk Meru Roofs + Golden Roof Collar Trims
  for (let tier = 0; tier < 5; tier++) {
    const baseHW = 2.65 - tier * 0.38;
    const topHW = baseHW * 0.42;
    const roofH = 0.88 - tier * 0.05;
    const yPos = 3.26 + tier * 0.94;
    const roof = new THREE.Mesh(
      trackGeo(buildCurvedMeruRoofGeometry(baseHW, topHW, roofH, 0.22, 0.24 - tier * 0.025)),
      ijukMat,
    );
    roof.position.set(0.8, yPos, 0);
    roof.castShadow = true;
    pura.add(roof);

    if (tier < 4) {
      const collar = new THREE.Mesh(
        trackGeo(buildOctagonalPadGeometry(topHW * 1.15, 0.26, 0.03)),
        goldMat,
      );
      collar.position.set(0.8, yPos + roofH + 0.18, 0);
      pura.add(collar);
    }
  }

  // Sculpted Golden Padma Crown Finial atop roof 5
  const spire = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.32, 0),
          new THREE.Vector2(0.2, 0.25),
          new THREE.Vector2(0.28, 0.45),
          new THREE.Vector2(0.14, 0.82),
          new THREE.Vector2(0.03, 1.38),
        ],
        10,
      ),
    ),
    goldMat,
  );
  spire.position.set(0.8, 7.75, 0);
  pura.add(spire);

  // Sculpted trapezoidal sandstone steps facing West
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      trackGeo(buildOctagonalPadGeometry(1.18 - s * 0.12, 0.26, 0.03)),
      sandstoneMat,
    );
    step.position.set(-2.35 + s * 0.48, 0.46 + s * 0.24, 0);
    pura.add(step);
  }

  return pura;
}

/**
 * Pura Segara Tanah Lot sculpted atop an undercut coastal volcanic sea-stack,
 * accessed by a curved stone arch causeway & topped by 3 curved concave Meru roofs.
 */
function buildPuraTanahLot(
  darkRockMat: THREE.Material,
  sandstoneMat: THREE.Material,
  ijukMat: THREE.Material,
  goldMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const lot = new THREE.Group();

  // Wave-eroded overhanging coastal basalt sea-stack via LatheGeometry
  const seaStackGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(3.45, 0),
        new THREE.Vector2(2.65, 0.45), // undercut tidal cave notch!
        new THREE.Vector2(3.35, 0.95),
        new THREE.Vector2(3.65, 1.32),
        new THREE.Vector2(2.85, 1.48),
      ],
      14,
    ),
  );
  const seaStack = new THREE.Mesh(seaStackGeo, darkRockMat);
  lot.add(seaStack);

  const platform = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(2.65, 0.56, 0.06)), sandstoneMat);
  platform.position.y = 1.98;
  const shrine = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.55, 1.42, 0.05)), sandstoneMat);
  shrine.position.y = 3.35;
  lot.add(platform, shrine);

  // 3 Concave sweeping Balinese Meru roofs
  for (let t = 0; t < 3; t++) {
    const hw = 1.85 - t * 0.38;
    const roof = new THREE.Mesh(
      trackGeo(buildCurvedMeruRoofGeometry(hw, hw * 0.4, 0.74, 0.22, 0.2)),
      ijukMat,
    );
    roof.position.y = 3.32 + t * 0.76;
    lot.add(roof);
  }

  const finial = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.24, 0),
          new THREE.Vector2(0.12, 0.42),
          new THREE.Vector2(0.02, 0.98),
        ],
        8,
      ),
    ),
    goldMat,
  );
  finial.position.y = 5.45;
  lot.add(finial);

  // Curved arched stone access stairs facing East shore
  const archRail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.2, 1.5, -0.75),
    new THREE.Vector3(3.6, 1.75, -0.75),
    new THREE.Vector3(5.0, 0.7, -0.75),
  ]);
  for (const sz of [-0.75, 0.75]) {
    const c = archRail.clone();
    c.points.forEach((p) => {
      p.z = sz;
    });
    lot.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(c, 12, 0.12, 6, false)), sandstoneMat));
  }

  return lot;
}

/**
 * Balinese Bale Bengong with beveled octagonal plinth, turned carved teak columns,
 * and swept curved saddle thatch roof.
 */
function buildBaleBengong(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const bale = new THREE.Group();
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f4222, roughness: 0.8 }));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c5a3, roughness: 0.84 }));
  const thatchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f7446, roughness: 0.94 }));
  const cushionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.68 }));

  const base = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(2.1, 0.46, 0.05)), stoneMat);
  base.position.y = 0.46;
  const deck = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.9, 0.14, 0.03)), woodMat);
  deck.position.y = 0.58;
  const cushion = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.38, 0.12, 0.04)), cushionMat);
  cushion.position.y = 0.68;
  bale.add(base, deck, cushion);

  const postGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.14, 0),
        new THREE.Vector2(0.08, 0.28),
        new THREE.Vector2(0.075, 1.95),
        new THREE.Vector2(0.13, 2.2),
      ],
      8,
    ),
  );
  for (const [px, pz] of [
    [-1.18, -1.18],
    [1.18, -1.18],
    [-1.18, 1.18],
    [1.18, 1.18],
  ]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 0.58, pz);
    bale.add(post);
  }

  const roof = new THREE.Mesh(trackGeo(buildCurvedMeruRoofGeometry(1.92, 0.18, 1.48, 0.25, 0.28)), thatchMat);
  roof.position.y = 2.7;
  const finial = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.16, 0),
          new THREE.Vector2(0.08, 0.22),
          new THREE.Vector2(0.015, 0.48),
        ],
        6,
      ),
    ),
    woodMat,
  );
  finial.position.y = 4.18;
  bale.add(roof, finial);

  return bale;
}

/**
 * Builds Taman Air Tirta Gangga: North Royal Balinese Water Palace with octagonal stepping pads,
 * 11-tier LatheGeometry fountain spire, arching TubeGeometry Naga serpents, water jets & Koi fish.
 */
function buildTirtaGanggaWaterPalace(
  terraMat: THREE.Material,
  sandstoneMat: THREE.Material,
  goldMat: THREE.Material,
  waterMat: THREE.Material,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): {
  group: THREE.Group;
  koiMeshes: Array<{ mesh: THREE.Group; radius: number; speed: number; phase: number; fig8: boolean }>;
  ripples: Array<{ mesh: THREE.Mesh; phase: number }>;
  waterJets: Array<{ mesh: THREE.Mesh; baseScaleY: number; phase: number }>;
} {
  const tg = new THREE.Group();
  const emeraldPoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5a4,
      emissive: 0x064e4d,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.22,
    }),
  );
  const jetMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const koiOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
  const koiWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.4 }));
  const nagaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 }));

  // Outer carved octagonal basin coping rim & tranquil water pool
  const outerRim = new THREE.Mesh(
    trackGeo(buildCrescentTerraceGeometry(8.6, 9.6, 0, Math.PI * 1.999, 0.44)),
    terraMat,
  );
  outerRim.position.y = 0.42;
  const poolDisc = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(8.8, 0.08, 0.02)), emeraldPoolMat);
  poolDisc.position.y = 0.22;
  tg.add(outerRim, poolDisc);

  // 16 Octagonal carved Padma stone stepping pads arranged symmetrically across the lagoon
  const padGeo = trackGeo(buildOctagonalPadGeometry(0.76, 0.28, 0.05));
  const padCoords: Array<[number, number]> = [];
  for (let ring = 0; ring < 2; ring++) {
    const r = ring === 0 ? 3.55 : 6.15;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * (Math.PI / 8);
      padCoords.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }
  for (const [px, pz] of padCoords) {
    const pad = new THREE.Mesh(padGeo, sandstoneMat);
    pad.position.set(px, 0.34, pz);
    tg.add(pad);
  }

  // Towering 11-Tier Nawa Sanga Fountain Spire via continuous multi-bowl LatheGeometry
  const fountainProfile: THREE.Vector2[] = [new THREE.Vector2(1.65, 0), new THREE.Vector2(1.45, 0.48)];
  for (let tier = 0; tier < 6; tier++) {
    const yBase = 0.55 + tier * 0.85;
    const stemR = Math.max(0.18, 0.68 - tier * 0.085);
    const bowlR = Math.max(0.36, 1.32 - tier * 0.16);
    fountainProfile.push(new THREE.Vector2(stemR, yBase));
    fountainProfile.push(new THREE.Vector2(bowlR, yBase + 0.34));
    fountainProfile.push(new THREE.Vector2(bowlR * 0.88, yBase + 0.48));
    fountainProfile.push(new THREE.Vector2(stemR * 0.88, yBase + 0.56));
  }
  fountainProfile.push(new THREE.Vector2(0.03, 6.25));
  const spire = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(fountainProfile, 12)), sandstoneMat);
  const spireCrown = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(1.45)), goldMat);
  spireCrown.position.y = 6.15;
  tg.add(spire, spireCrown);

  // 4 Arching TubeGeometry Naga Serpent water spouts around the basin cardinal corners
  const waterJets: Array<{ mesh: THREE.Mesh; baseScaleY: number; phase: number }> = [];
  const ripples: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.45, 0.6, 16));
  const rippleMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.52, depthWrite: false }),
  );

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const nagaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * 8.4, 0.3, sinA * 8.4),
      new THREE.Vector3(cosA * 8.0, 1.25, sinA * 8.0),
      new THREE.Vector3(cosA * 7.15, 1.75, sinA * 7.15),
      new THREE.Vector3(cosA * 6.5, 1.52, sinA * 6.5),
    ]);
    const naga = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(nagaCurve, 14, 0.22, 7, false)),
      nagaMat,
    );
    const crest = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(0.85)), goldMat);
    crest.position.set(cosA * 7.05, 1.88, sinA * 7.05);

    const waterArcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosA * 6.45, 1.5, sinA * 6.45),
      new THREE.Vector3(cosA * 5.2, 1.35, sinA * 5.2),
      new THREE.Vector3(cosA * 4.35, 0.24, sinA * 4.35),
    ]);
    const spoutStream = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(waterArcCurve, 12, 0.065, 6, false)),
      jetMat,
    );
    const rip = new THREE.Mesh(rippleGeo, rippleMat);
    rip.rotation.x = -Math.PI * 0.5;
    rip.position.set(cosA * 4.35, 0.26, sinA * 4.35);
    tg.add(naga, crest, spoutStream, rip);
    waterJets.push({ mesh: spoutStream, baseScaleY: 1.0, phase: i * 1.4 });
    ripples.push({ mesh: rip, phase: i * 0.25 });
  }

  // Animated top fountain plume
  const plume = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 1.45, 10)), waterMat);
  plume.position.y = 6.95;
  tg.add(plume);
  waterJets.push({ mesh: plume, baseScaleY: 1.0, phase: 0 });

  // 10 Sculpted Animated Koi Fish gliding smoothly between lotus pads
  const koiMeshes: Array<{ mesh: THREE.Group; radius: number; speed: number; phase: number; fig8: boolean }> = [];
  const koiBodyGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.32),
        new THREE.Vector2(0.07, -0.18),
        new THREE.Vector2(0.11, 0),
        new THREE.Vector2(0.08, 0.16),
        new THREE.Vector2(0.01, 0.26),
      ],
      8,
    ),
  );
  koiBodyGeo.rotateX(Math.PI * 0.5);
  const koiTailGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.22, 4));
  koiTailGeo.rotateX(-Math.PI * 0.5);
  for (let i = 0; i < 10; i++) {
    const kGroup = new THREE.Group();
    const body = new THREE.Mesh(koiBodyGeo, i % 2 === 0 ? koiOrangeMat : koiWhiteMat);
    body.scale.set(0.85, 0.65, 1.0);
    const tail = new THREE.Mesh(koiTailGeo, koiOrangeMat);
    tail.position.z = -0.36;
    kGroup.add(body, tail);
    kGroup.position.y = 0.18;
    tg.add(kGroup);
    koiMeshes.push({
      mesh: kGroup,
      radius: 2.35 + (i % 3) * 1.85,
      speed: 0.42 + (i % 4) * 0.11,
      phase: i * 0.72,
      fig8: i % 3 === 0,
    });
  }

  return { group: tg, koiMeshes, ripples, waterJets };
}

/**
 * Builds Sekumpul-inspired Volcanic Basalt Waterfall Cascade + Plunge Pool (North Gunung Agung slope).
 */
function buildSekumpulWaterfall(
  basaltMat: THREE.Material,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): {
  group: THREE.Group;
  streams: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }>;
  mistRings: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }>;
} {
  const wf = new THREE.Group();
  const streamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7fa,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const poolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      emissive: 0x0f766e,
      emissiveIntensity: 0.3,
      roughness: 0.12,
      metalness: 0.2,
    }),
  );
  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.34, depthWrite: false }),
  );

  // Carved terraced cliff amphitheater shelves anchored deeply (-4.2m) into hillside slope
  const cliffShelf1 = new THREE.Mesh(
    trackGeo(buildCrescentTerraceGeometry(1.4, 5.4, Math.PI * 0.88, Math.PI * 2.12, 8.2)),
    basaltMat,
  );
  cliffShelf1.position.set(0, 3.6, -0.4);
  const cliffShelf2 = new THREE.Mesh(
    trackGeo(buildCrescentTerraceGeometry(0.8, 3.8, Math.PI * 0.92, Math.PI * 2.08, 6.2)),
    basaltMat,
  );
  cliffShelf2.position.set(0, 6.0, -1.5);
  const poolBase = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(5.1, 2.8, 0.08)), basaltMat);
  poolBase.position.set(0, 0.2, 2.2);
  const plungePool = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(4.45, 0.3, 0.04)), poolMat);
  plungePool.position.set(0, 0.34, 2.2);
  wf.add(cliffShelf1, cliffShelf2, poolBase, plungePool);

  // 3 Cascading curved waterfall ribbons
  const streams: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let i = -1; i <= 1; i++) {
    const xOff = i * 1.45;
    const cascadeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 6.3, -1.6),
      new THREE.Vector3(xOff * 0.92, 4.4, -0.35),
      new THREE.Vector3(xOff * 0.85, 2.1, 0.85),
      new THREE.Vector3(xOff * 0.8, 0.18, 1.55),
    ]);
    const ribbon = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(cascadeCurve, 14, i === 0 ? 0.34 : 0.24, 6, false)),
      streamMat,
    );
    wf.add(ribbon);
    streams.push({ mesh: ribbon, baseY: 0, phase: (i + 1) * 1.6 });
  }

  const mistRings: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let m = 0; m < 3; m++) {
    const mist = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.4 + m * 0.7, 0.38, 6, 14)), mistMat);
    mist.rotation.x = Math.PI * 0.5;
    mist.position.set(0, 0.55 + m * 0.32, 1.85);
    wf.add(mist);
    mistRings.push({ mesh: mist, baseY: 0.55 + m * 0.32, phase: m * 1.3 });
  }

  return { group: wf, streams, mistRings };
}

/**
 * Builds Puri Ubud Wantilan Grand Pavilion, Arched Kori Agung Royal Gate, and Corner Bale Kul-Kul Tower.
 */
function buildPuriUbudComplex(
  terraMat: THREE.Material,
  sandstoneMat: THREE.Material,
  ijukMat: THREE.Material,
  goldMat: THREE.Material,
  woodMat: THREE.Material,
  trackGeo: TrackGeoFn,
): { group: THREE.Group; kulDrum: THREE.Mesh } {
  const ubud = new THREE.Group();

  // Grand octagonal stone royal courtyard floor
  const yard = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(11.4, 0.24, 0.06)), sandstoneMat);
  yard.position.y = 0.24;
  yard.receiveShadow = true;
  ubud.add(yard);

  // 1. Arched Kori Agung Royal Gate at West Entry (x = -7.6)
  const koriWingGeo = trackGeo(buildNotchedCandiWingGeometry(1.75, 4.9, 1.85));
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(koriWingGeo, terraMat);
    wing.position.set(-7.6, 0.22, side * 1.32);
    if (side < 0) wing.scale.z = -1;
    ubud.add(wing);
  }
  const koriArch = new THREE.Mesh(
    trackGeo(buildCurvedSaddleRoofGeometry(1.45, 2.5, 1.4)),
    ijukMat,
  );
  koriArch.position.set(-7.6, 4.4, 0);
  const koriCrest = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(1.3)), goldMat);
  koriCrest.position.set(-7.6, 5.82, 0);
  ubud.add(koriArch, koriCrest);

  // 2. Grand Wantilan Balinese Hall (x = +4.8, double-tier concave swept Balinese roof)
  const hallBase = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(5.6, 0.65, 0.08)), terraMat);
  hallBase.position.set(4.8, 0.82, 0);
  const hallDeck = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(5.1, 0.16, 0.04)), sandstoneMat);
  hallDeck.position.set(4.8, 0.94, 0);
  ubud.add(hallBase, hallDeck);

  // 10 Turned Gilded Pillars supporting Wantilan Roof
  const hallPillarGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.24, 0),
        new THREE.Vector2(0.14, 0.35),
        new THREE.Vector2(0.13, 2.7),
        new THREE.Vector2(0.22, 3.05),
      ],
      10,
    ),
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(hallPillarGeo, woodMat);
    col.position.set(4.8 + Math.cos(a) * 3.8, 0.92, Math.sin(a) * 3.6);
    ubud.add(col);
  }

  // Lower & Upper sweeping concave Balinese Joglo roofs
  const wantilanRoof1 = new THREE.Mesh(
    trackGeo(buildCurvedMeruRoofGeometry(4.95, 2.45, 1.65, 0.24, 0.32)),
    ijukMat,
  );
  wantilanRoof1.position.set(4.8, 3.88, 0);
  const wantilanRoof2 = new THREE.Mesh(
    trackGeo(buildCurvedMeruRoofGeometry(2.75, 0.35, 1.55, 0.2, 0.24)),
    ijukMat,
  );
  wantilanRoof2.position.set(4.8, 5.45, 0);
  const wantilanCrown = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(1.5)), goldMat);
  wantilanCrown.position.set(4.8, 7.0, 0);
  ubud.add(wantilanRoof1, wantilanRoof2, wantilanCrown);

  // 3. Corner Bale Kul-Kul Signal Drum Tower (-6.6, -7.0)
  const kulGroup = new THREE.Group();
  kulGroup.position.set(-6.6, 0, -7.0);
  const kulBase = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.75, 2.8, 0.08)), terraMat);
  kulBase.position.y = 2.8;
  const kulDeck = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.45, 0.22, 0.04)), sandstoneMat);
  kulDeck.position.y = 2.98;
  kulGroup.add(kulBase, kulDeck);

  for (const [px, pz] of [
    [-0.95, -0.95],
    [0.95, -0.95],
    [-0.95, 0.95],
    [0.95, 0.95],
  ]) {
    const p = new THREE.Mesh(hallPillarGeo, woodMat);
    p.scale.set(0.75, 0.88, 0.75);
    p.position.set(px, 2.95, pz);
    kulGroup.add(p);
  }
  const kulRoof = new THREE.Mesh(
    trackGeo(buildCurvedMeruRoofGeometry(1.85, 0.2, 1.45, 0.22, 0.24)),
    ijukMat,
  );
  kulRoof.position.y = 5.45;
  const kulCrown = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(0.95)), goldMat);
  kulCrown.position.y = 6.92;

  const kulDrumGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.75),
        new THREE.Vector2(0.24, -0.65),
        new THREE.Vector2(0.32, 0),
        new THREE.Vector2(0.24, 0.65),
        new THREE.Vector2(0.01, 0.75),
      ],
      10,
    ),
  );
  const kulDrum = new THREE.Mesh(kulDrumGeo, goldMat);
  kulDrum.position.set(0, 4.35, 0);
  kulGroup.add(kulRoof, kulCrown, kulDrum);
  ubud.add(kulGroup);

  return { group: ubud, kulDrum };
}

/**
 * Builds Panggung Tari Kecak: Semicircular tiered stone amphitheater, 7-flame brass Cak torch stand,
 * and 6 sculpted animated Kecak performers.
 */
function buildKecakAmphitheater(
  terraMat: THREE.Material,
  sandstoneMat: THREE.Material,
  goldMat: THREE.Material,
  flameMat: THREE.Material,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): {
  group: THREE.Group;
  flames: Array<{ mesh: THREE.Mesh; phase: number }>;
  chanters: Array<{ root: THREE.Group; armL: THREE.Group; armR: THREE.Group; phase: number; baseY: number }>;
} {
  const kecak = new THREE.Group();
  const polengMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.7 }));
  const hibiscusMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));

  // Circular stage mosaic & 3 curved semicircular amphitheater spectator tiers
  const stagePad = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(5.6, 0.24, 0.05)), sandstoneMat);
  stagePad.position.y = 0.24;
  kecak.add(stagePad);

  for (let tier = 0; tier < 3; tier++) {
    const tierMesh = new THREE.Mesh(
      trackGeo(
        buildCrescentTerraceGeometry(
          6.0 + tier * 1.45,
          7.3 + tier * 1.45,
          -Math.PI * 0.72,
          Math.PI * 0.72,
          0.42 + tier * 0.36,
        ),
      ),
      tier % 2 === 0 ? terraMat : sandstoneMat,
    );
    tierMesh.position.y = 0.42 + tier * 0.36;
    kecak.add(tierMesh);
  }

  // Central Sculpted 7-Flame Brass Cak Torch Stand
  const torchPed = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.55, 0),
          new THREE.Vector2(0.24, 0.38),
          new THREE.Vector2(0.14, 1.45),
          new THREE.Vector2(0.32, 1.75),
          new THREE.Vector2(0.05, 1.88),
        ],
        10,
      ),
    ),
    goldMat,
  );
  torchPed.position.y = 0.22;
  kecak.add(torchPed);

  const flames: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.42, 7));
  const centerFlame = new THREE.Mesh(flameGeo, flameMat);
  centerFlame.position.y = 2.15;
  kecak.add(centerFlame);
  flames.push({ mesh: centerFlame, phase: 0 });

  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.12, 1.52, Math.sin(a) * 0.12),
      new THREE.Vector3(Math.cos(a) * 0.42, 1.68, Math.sin(a) * 0.42),
      new THREE.Vector3(Math.cos(a) * 0.56, 1.9, Math.sin(a) * 0.56),
    ]);
    const arm = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(armCurve, 8, 0.04, 6, false)),
      goldMat,
    );
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(Math.cos(a) * 0.56, 2.12, Math.sin(a) * 0.56);
    kecak.add(arm, fl);
    flames.push({ mesh: fl, phase: b * 1.1 });
  }

  // 6 Sculpted Kecak Chanters (LatheGeometry torso + curved arms — non-boxy!)
  const torsoGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.24, 0),
        new THREE.Vector2(0.2, 0.45),
        new THREE.Vector2(0.17, 0.78),
        new THREE.Vector2(0.08, 0.85),
      ],
      8,
    ),
  );
  const headGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.06, 0),
        new THREE.Vector2(0.14, 0.08),
        new THREE.Vector2(0.13, 0.2),
        new THREE.Vector2(0.04, 0.28),
      ],
      8,
    ),
  );
  const armCurveGeo = trackGeo(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 0.24, 0.12),
        new THREE.Vector3(0.04, 0.48, 0.06),
      ]),
      8,
      0.048,
      6,
      false,
    ),
  );
  const chanters: Array<{ root: THREE.Group; armL: THREE.Group; armR: THREE.Group; phase: number; baseY: number }> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cr = 3.2;
    const root = new THREE.Group();
    const baseY = 0.24;
    root.position.set(Math.cos(a) * cr, baseY, Math.sin(a) * cr);
    root.rotation.y = -a - Math.PI * 0.5;
    const kain = new THREE.Mesh(torsoGeo, polengMat);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 0.84;
    const flower = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(0.38)), hibiscusMat);
    flower.position.set(0.12, 1.05, 0.04);

    const armL = new THREE.Group();
    armL.position.set(-0.2, 0.68, 0);
    armL.add(new THREE.Mesh(armCurveGeo, skinMat));
    const armR = new THREE.Group();
    armR.position.set(0.2, 0.68, 0);
    const armRM = new THREE.Mesh(armCurveGeo, skinMat);
    armRM.scale.x = -1;
    armR.add(armRM);

    root.add(kain, head, flower, armL, armR);
    kecak.add(root);
    chanters.push({ root, armL, armR, phase: i * 0.9, baseY });
  }

  return { group: kecak, flames, chanters };
}

/**
 * Builds Southeast Pura Luhur Uluwatu Sea-Cliff Sanctuary & Arched Naga Bridge.
 */
function buildPuraUluwatuCliff(
  terraMat: THREE.Material,
  sandstoneMat: THREE.Material,
  ijukMat: THREE.Material,
  goldMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const ulu = new THREE.Group();

  // Arched Naga stone bridge leading South to the cliff shrine
  for (const sx of [-1.25, 1.25]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.1, -4.4),
      new THREE.Vector3(sx, 0.85, -2.0),
      new THREE.Vector3(sx, 0.45, 0.2),
    ]);
    const rail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railCurve, 12, 0.14, 7, false)), terraMat);
    const headOrb = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(0.95)), goldMat);
    headOrb.position.set(sx, 0.55, -4.35);
    ulu.add(rail, headOrb);
  }
  const bridgeDeck = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(2.3, 0.2, 0.04)), sandstoneMat);
  bridgeDeck.position.set(0, 0.2, -1.8);
  ulu.add(bridgeDeck);

  // Elevated terraced cliff Padmasana shrine
  const base = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(3.3, 0.85, 0.08)), terraMat);
  base.position.set(0, 0.85, 2.8);
  const shrine = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(1.75, 1.55, 0.06)), sandstoneMat);
  shrine.position.set(0, 2.35, 2.8);
  ulu.add(base, shrine);

  for (let t = 0; t < 3; t++) {
    const hw = 2.05 - t * 0.4;
    const roof = new THREE.Mesh(
      trackGeo(buildCurvedMeruRoofGeometry(hw, hw * 0.4, 0.78, 0.22, 0.22)),
      ijukMat,
    );
    roof.position.set(0, 2.32 + t * 0.8, 2.8);
    ulu.add(roof);
  }
  const crown = new THREE.Mesh(trackGeo(buildLotusSculptureGeometry(1.1)), goldMat);
  crown.position.set(0, 4.68, 2.8);
  ulu.add(crown);

  return ulu;
}

function buildJukungBoat(
  sailColor: number,
  hullAccent: number,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const boat = new THREE.Group();
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.08 }));
  const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: hullAccent, roughness: 0.5 }));
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29b59, roughness: 0.8 }));
  const sailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: sailColor,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );

  // Sculpted double-prowed LatheGeometry Jukung hull
  const hullGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -1.9),
        new THREE.Vector2(0.28, -1.2),
        new THREE.Vector2(0.38, 0),
        new THREE.Vector2(0.28, 1.2),
        new THREE.Vector2(0.01, 2.0),
      ],
      10,
    ),
  );
  hullGeo.rotateZ(-Math.PI * 0.5);
  const hull = new THREE.Mesh(hullGeo, whiteMat);
  hull.scale.set(1, 0.84, 0.82);
  hull.position.y = 0.24;

  const gunwaleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85, 0.36, 0),
    new THREE.Vector3(0, 0.44, 0.32),
    new THREE.Vector3(1.95, 0.62, 0),
    new THREE.Vector3(0, 0.44, -0.32),
    new THREE.Vector3(-1.85, 0.36, 0),
  ]);
  const gunwale = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(gunwaleCurve, 20, 0.055, 6, true)), accentMat);
  boat.add(hull, gunwale);

  const outriggerGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 6));
  const sparGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 6));
  for (const side of [-1, 1]) {
    const floatTube = new THREE.Mesh(outriggerGeo, bambooMat);
    floatTube.rotation.z = Math.PI * 0.5;
    floatTube.position.set(0, 0.08, side * 1.42);
    boat.add(floatTube);
  }
  for (const bx of [-0.95, 0.95]) {
    const spar = new THREE.Mesh(sparGeo, bambooMat);
    spar.rotation.x = Math.PI * 0.5;
    spar.position.set(bx, 0.34, 0);
    boat.add(spar);
  }

  const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 6)), bambooMat);
  mast.position.set(0.25, 1.95, 0);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(1.75, 2.65);
  sailShape.lineTo(-1.1, 2.2);
  sailShape.closePath();
  const sail = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(sailShape)), sailMat);
  sail.position.set(0.25, 0.72, 0.04);
  boat.add(mast, sail);

  return boat;
}

function buildPenjorPole(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const penjor = new THREE.Group();
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd4a34f, roughness: 0.72 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 }));
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78, side: THREE.DoubleSide }),
  );

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.15, 2.4, 0),
    new THREE.Vector3(0.55, 4.7, 0),
    new THREE.Vector3(1.45, 5.75, 0),
    new THREE.Vector3(2.2, 5.0, 0),
  ]);
  const pole = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 16, 0.065, 6, false)), bambooMat);
  const tassel = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.95, 6)), leafMat);
  tassel.position.set(2.2, 4.45, 0);
  const lamak = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.26, 1.4)), bannerMat);
  lamak.position.set(0.32, 3.2, 0.06);
  penjor.add(pole, tassel, lamak);

  return penjor;
}

function buildPayungTedung(
  colorHex: number,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const payung = new THREE.Group();
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.76 }));
  const clothMat = trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.68 }));
  const goldTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.8 }));

  const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.055, 2.9, 6)), woodMat);
  pole.position.y = 1.45;
  const tier1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 0.34, 12)), clothMat);
  tier1.position.y = 2.15;
  const tier2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.72, 0.3, 12)), clothMat);
  tier2.position.y = 2.52;
  const tier3 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.46, 0.26, 12)), clothMat);
  tier3.position.y = 2.86;
  const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.3, 6)), goldTrimMat);
  finial.position.y = 3.12;
  payung.add(pole, tier1, tier2, tier3, finial);

  return payung;
}

/**
 * Builds the Expanded & Sculpted Pulau Bali Baru Paradise Island:
 * - Sculpted Gunung Agung volcano mountain & caldera crater (+24.8m)
 * - Expanded North, East & South lush Balinese landscape (~2.3x area)
 * - Curved crescent Tegalalang/Ubud rice terraces & bamboo Subak waterwheel
 * - Taman Air Tirta Gangga Royal Water Palace (11-tier fountain, Naga spouts & swimming Koi)
 * - Air Terjun Sekumpul North Waterfall Cascade & plunge pool
 * - Puri Ubud Wantilan Grand Hall, Kori Agung Royal Arch & Bale Kul-Kul Tower
 * - Panggung Tari Kecak Fire Dance Amphitheater + Pura Luhur Uluwatu Cliff Temple
 * - Non-boxy sculpted Candi Bentar Gate, Pura Agung 5-tier Curved Meru, Tanah Lot Sea Stack & Bale Bengong
 */
export function buildBaliParadiseIslandRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): BaliParadiseIslandRig {
  const group = new THREE.Group();
  const localTex: THREE.Texture[] = [];
  const bali = BALI_PARADISE_ISLAND;

  // Procedural Balinese surface textures
  const terraTex = createBaliCarvedStoneTexture('#9e4028', '#5e2314', '#c96f4a');
  const sandstoneTex = createBaliCarvedStoneTexture('#e3d1ab', '#ab9670', '#f5ebd3');
  const ijukTex = createIjukThatchTexture();
  if (terraTex) localTex.push(terraTex);
  if (sandstoneTex) localTex.push(sandstoneTex);
  if (ijukTex) localTex.push(ijukTex);

  const terraMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: terraTex ? 0xffffff : 0x9b3e26,
      ...(terraTex ? { map: terraTex } : {}),
      roughness: 0.82,
    }),
  );
  const sandstoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: sandstoneTex ? 0xffffff : 0xe2d0aa,
      ...(sandstoneTex ? { map: sandstoneTex } : {}),
      roughness: 0.76,
    }),
  );
  const darkStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3a3d, roughness: 0.9 }));
  const ijukMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: ijukTex ? 0xffffff : 0x1e2024,
      ...(ijukTex ? { map: ijukTex } : {}),
      roughness: 0.94,
      side: THREE.DoubleSide,
    }),
  );
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b3e1e, roughness: 0.78 }));
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0e8ba8,
      roughness: 0.16,
      metalness: 0.18,
    }),
  );

  // 1. Expanded High-Resolution Radial Island Terrain Mesh (52 rings x 96 segments)
  const deepSandCol = new THREE.Color(0xa68249);
  const whiteSandCol = new THREE.Color(0xd2b37a);
  const terraceCol = new THREE.Color(0x52a63a);
  const subakGreenCol = new THREE.Color(0x31803d);
  const hillGreenCol = new THREE.Color(0x286b38);
  const mossBasaltCol = new THREE.Color(0x425245);
  const volcanicRockCol = new THREE.Color(0x3a3f46);
  const craterRimCol = new THREE.Color(0x2b2d33);
  const craterAshCol = new THREE.Color(0x5a4236);

  const terrainGeo = trackGeo(
    buildRadialTerrainGeometry(bali.cx, bali.cz, 52, 96, (cx, cz, ringT, ang) => {
      const coastR = getBaliIslandCoastRadiusAtAngle(ang);
      const r = ringT * (coastR + 4.4);
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const hit = getBaliIslandHeightAndZoneAt(wx, wz, undefined, false);
      const h = hit.y;
      const dAgung = Math.hypot(wx - bali.gunungAgungPeak.x, wz - bali.gunungAgungPeak.z);

      if (h < 0.08) {
        _tmpColor.copy(deepSandCol).lerp(whiteSandCol, Math.max(0, Math.min(1, (h + 0.4) / 0.5)));
      } else if (hit.zone === 'sea_temple') {
        const rockT = Math.min(1, Math.max(0, (h - 0.8) / 2.6));
        _tmpColor.copy(whiteSandCol).lerp(volcanicRockCol, rockT);
      } else if (hit.zone === 'mountain' || h >= 12.2) {
        if (dAgung < 4.5 && h > 18.0) {
          _tmpColor.copy(craterRimCol).lerp(craterAshCol, 1 - dAgung / 4.5);
        } else if (h >= 18.5) {
          const t = Math.min(1, (h - 18.5) / 6.0);
          _tmpColor.copy(volcanicRockCol).lerp(craterRimCol, t);
        } else {
          const t = Math.min(1, Math.max(0, (h - 10.2) / 8.3));
          _tmpColor.copy(mossBasaltCol).lerp(volcanicRockCol, t);
        }
      } else if (hit.zone === 'rice_terraces') {
        const stepBand = (h * 0.8) % 1;
        _tmpColor.copy(subakGreenCol).lerp(terraceCol, 0.35 + 0.65 * stepBand);
      } else if (hit.zone === 'beach') {
        const sandFade = Math.min(1, Math.max(0, (h - 0.65) / 1.35));
        _tmpColor.copy(whiteSandCol).lerp(subakGreenCol, sandFade * 0.32);
      } else if (
        hit.zone === 'village_plaza' ||
        hit.zone === 'water_palace' ||
        hit.zone === 'royal_palace' ||
        hit.zone === 'kecak_stage'
      ) {
        _tmpColor.copy(subakGreenCol).lerp(whiteSandCol, 0.42);
      } else {
        const hillT = Math.min(1, Math.max(0, (h - 2.0) / 8.5));
        _tmpColor.copy(subakGreenCol).lerp(hillGreenCol, hillT);
      }

      return {
        wx,
        wz,
        y: h,
        r: _tmpColor.r,
        g: _tmpColor.g,
        b: _tmpColor.b,
      };
    }),
  );

  const bumpTex = createMicroBumpTexture();
  if (bumpTex) localTex.push(bumpTex);
  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      ...(bumpTex ? { bumpMap: bumpTex, bumpScale: 0.16 } : {}),
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  group.add(terrainMesh);

  // 2. Curved Crescent Subak Rice Terrace Water Pools & Earthen Bunds (replacing boxy rectangles)
  const subakWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16808c,
      emissive: 0x0b4b54,
      emissiveIntensity: 0.24,
      roughness: 0.14,
      metalness: 0.2,
    }),
  );
  const subakBundMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f6d31, roughness: 0.92 }));
  const terraceArcs = [
    { cx: 334, cz: 478, r: 15.0, start: -Math.PI * 0.82, end: -Math.PI * 0.22 },
    { cx: 334, cz: 478, r: 12.0, start: -Math.PI * 0.80, end: -Math.PI * 0.24 },
    { cx: 335, cz: 477, r: 9.0, start: -Math.PI * 0.78, end: -Math.PI * 0.25 },
    { cx: 336, cz: 475, r: 6.2, start: -Math.PI * 0.75, end: -Math.PI * 0.28 },
    // East-side Ubud slope terraces
    { cx: 386, cz: 472, r: 13.5, start: -Math.PI * 0.45, end: Math.PI * 0.15 },
    { cx: 386, cz: 472, r: 10.5, start: -Math.PI * 0.42, end: Math.PI * 0.12 },
  ];
  for (let ti = 0; ti < terraceArcs.length; ti++) {
    const arc = terraceArcs[ti];
    const midA = (arc.start + arc.end) * 0.5;
    const sampleX = arc.cx + Math.cos(midA) * arc.r;
    const sampleZ = arc.cz + Math.sin(midA) * arc.r;
    const gy = sampleBaliMinNeighborY(sampleX, sampleZ, 1.4);
    if (gy < 1.6) continue;
    const pool = new THREE.Mesh(
      trackGeo(buildCrescentTerraceGeometry(arc.r - 1.15, arc.r + 1.05, arc.start, arc.end, 0.06)),
      subakWaterMat,
    );
    pool.position.set(arc.cx, gy + 0.06, arc.cz);
    const bund = new THREE.Mesh(
      trackGeo(buildCrescentTerraceGeometry(arc.r + 1.02, arc.r + 1.32, arc.start, arc.end, 0.16)),
      subakBundMat,
    );
    bund.position.set(arc.cx, gy + 0.14, arc.cz);
    group.add(pool, bund);
  }

  // 3. Timber Sunset Pier on West Cove
  group.add(buildTimberPier(bali.pier, true, trackGeo, trackMat));

  // 4. Sculpted Balinese Temples & Pavilions (Zero Box/Sphere Placeholders)
  const candiGate = buildCandiBentarGate(terraMat, sandstoneMat, darkStoneMat, goldMat, trackGeo);
  const gateY = getBaliIslandHeightAndZoneAt(bali.candiBentarPos.x, bali.candiBentarPos.z, undefined, false).y;
  candiGate.position.set(bali.candiBentarPos.x, gateY - 0.02, bali.candiBentarPos.z);
  group.add(candiGate);

  const puraAgung = buildPuraAgungMeru(terraMat, sandstoneMat, ijukMat, goldMat, waterMat, trackGeo);
  const puraY = getBaliIslandHeightAndZoneAt(bali.puraAgungPos.x, bali.puraAgungPos.z, undefined, false).y;
  puraAgung.position.set(bali.puraAgungPos.x, puraY - 0.02, bali.puraAgungPos.z);
  group.add(puraAgung);

  const tanahLot = buildPuraTanahLot(darkStoneMat, sandstoneMat, ijukMat, goldMat, trackGeo);
  const lotY = getBaliIslandHeightAndZoneAt(bali.tanahLotPos.x, bali.tanahLotPos.z, undefined, false).y;
  tanahLot.position.set(bali.tanahLotPos.x, lotY - 0.35, bali.tanahLotPos.z);
  tanahLot.rotation.y = Math.PI * 0.22;
  group.add(tanahLot);

  const balePositions: Array<[number, number, number]> = [
    [296, 487, 0.25],
    [297, 504, -0.2],
    [325, 481, 0.6],
    [354, 444, -0.4],
    [390, 484, 0.2],
  ];
  for (const [bx, bz, rot] of balePositions) {
    const bale = buildBaleBengong(trackGeo, trackMat);
    const by = sampleBaliMinNeighborY(bx, bz, 1.3);
    bale.position.set(bx, by - 0.02, bz);
    bale.rotation.y = rot;
    group.add(bale);
  }

  // 4b. New Expanded Balinese complexes:
  //     A) Taman Air Tirta Gangga (North Royal Water Palace)
  const tgY = getBaliIslandHeightAndZoneAt(bali.tirtaGanggaPos.x, bali.tirtaGanggaPos.z, undefined, false).y;
  const tirtaRig = buildTirtaGanggaWaterPalace(terraMat, sandstoneMat, goldMat, waterMat, trackGeo, trackMat);
  tirtaRig.group.position.set(bali.tirtaGanggaPos.x, tgY - 0.02, bali.tirtaGanggaPos.z);
  group.add(tirtaRig.group);

  //     B) Air Terjun Sekumpul North Waterfall Cascade (facing Northwest toward Tirta Gangga)
  const wfY = 5.2;
  const wfRig = buildSekumpulWaterfall(darkStoneMat, trackGeo, trackMat);
  wfRig.group.position.set(bali.waterfallPos.x, wfY - 0.15, bali.waterfallPos.z);
  wfRig.group.rotation.y = -Math.PI * 0.75;
  group.add(wfRig.group);

  //     C) Puri Ubud Wantilan, Kori Agung Royal Arch & Bale Kul-Kul Tower
  const ubudY = getBaliIslandHeightAndZoneAt(bali.puriUbudPos.x, bali.puriUbudPos.z, undefined, false).y;
  const ubudRig = buildPuriUbudComplex(terraMat, sandstoneMat, ijukMat, goldMat, woodMat, trackGeo);
  ubudRig.group.position.set(bali.puriUbudPos.x, ubudY - 0.02, bali.puriUbudPos.z);
  group.add(ubudRig.group);

  //     D) Panggung Tari Kecak Amphitheater
  const kecakY = getBaliIslandHeightAndZoneAt(bali.kecakStagePos.x, bali.kecakStagePos.z, undefined, false).y;
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const kecakRig = buildKecakAmphitheater(terraMat, sandstoneMat, goldMat, flameMat, trackGeo, trackMat);
  kecakRig.group.position.set(bali.kecakStagePos.x, kecakY - 0.02, bali.kecakStagePos.z);
  kecakRig.group.rotation.y = -0.4;
  group.add(kecakRig.group);

  //     E) Pura Luhur Uluwatu Cliffside Sanctuary (Southeast Headland)
  const uluY = getBaliIslandHeightAndZoneAt(bali.uluwatuPos.x, bali.uluwatuPos.z, undefined, false).y;
  const uluwatuGroup = buildPuraUluwatuCliff(terraMat, sandstoneMat, ijukMat, goldMat, trackGeo);
  uluwatuGroup.position.set(bali.uluwatuPos.x, uluY - 0.02, bali.uluwatuPos.z);
  uluwatuGroup.rotation.y = 0.25;
  group.add(uluwatuGroup);

  // 4c. Animated Surya Cakra, Braziers, Lotus Flowers, Umbul-Umbul, Gamelan & Pendet Dancers
  const goldAnimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const smokeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  const lotusMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.25,
      roughness: 0.42,
    }),
  );
  const rippleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  const cakraGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.055, 8, 18));
  const puraCakra = new THREE.Mesh(cakraGeo, goldAnimMat);
  puraCakra.position.set(bali.puraAgungPos.x, puraY + 9.75, bali.puraAgungPos.z);
  const lotCakra = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.045, 8, 16)), goldAnimMat);
  lotCakra.position.set(bali.tanahLotPos.x, lotY + 6.55, bali.tanahLotPos.z);
  const uluCakra = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.045, 8, 16)), goldAnimMat);
  const uluRot = uluwatuGroup.rotation.y;
  uluCakra.position.set(
    bali.uluwatuPos.x + Math.sin(uluRot) * 2.8,
    uluY + 5.28,
    bali.uluwatuPos.z + Math.cos(uluRot) * 2.8,
  );
  group.add(puraCakra, lotCakra, uluCakra);

  const flameCones: Array<{ mesh: THREE.Mesh; baseScaleY: number; phase: number }> = [];
  for (const kf of kecakRig.flames) {
    flameCones.push({ mesh: kf.mesh, baseScaleY: 1.0, phase: kf.phase });
  }
  const incenseWisps: Array<{ mesh: THREE.Mesh; bx: number; by: number; bz: number; phase: number }> = [];
  const brazierPedGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.24, 0.28),
        new THREE.Vector2(0.22, 0.82),
        new THREE.Vector2(0.32, 0.96),
      ],
      8,
    ),
  );
  const brazierBowlGeo = trackGeo(buildLotusSculptureGeometry(0.95));
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.44, 7));
  const wispGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.24, 6));
  const brazierCoords: Array<[number, number, number]> = [
    [bali.candiBentarPos.x - 1.7, gateY + 0.05, bali.candiBentarPos.z - 2.65],
    [bali.candiBentarPos.x - 1.7, gateY + 0.05, bali.candiBentarPos.z + 2.65],
    [bali.puraAgungPos.x - 4.4, puraY + 0.36, bali.puraAgungPos.z - 2.3],
    [bali.puraAgungPos.x - 4.4, puraY + 0.36, bali.puraAgungPos.z + 2.3],
    [bali.tanahLotPos.x - 1.9, lotY + 1.4, bali.tanahLotPos.z - 1.4],
    [bali.tanahLotPos.x + 1.9, lotY + 1.4, bali.tanahLotPos.z - 1.4],
    [bali.puriUbudPos.x - 9.2, ubudY + 0.04, bali.puriUbudPos.z - 2.4],
    [bali.puriUbudPos.x - 9.2, ubudY + 0.04, bali.puriUbudPos.z + 2.4],
  ];
  for (let i = 0; i < brazierCoords.length; i++) {
    const [bx, by, bz] = brazierCoords[i];
    const ped = new THREE.Mesh(brazierPedGeo, darkStoneMat);
    ped.position.set(bx, by, bz);
    const bowl = new THREE.Mesh(brazierBowlGeo, goldAnimMat);
    bowl.position.set(bx, by + 0.86, bz);
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(bx, by + 1.2, bz);
    group.add(ped, bowl, flame);
    flameCones.push({ mesh: flame, baseScaleY: 1.0, phase: i * 1.15 });

    for (let s = 0; s < 2; s++) {
      const wisp = new THREE.Mesh(wispGeo, smokeMat);
      wisp.position.set(bx, by + 1.45, bz);
      group.add(wisp);
      incenseWisps.push({ mesh: wisp, bx, by: by + 1.38, bz, phase: i * 0.7 + s * 0.5 });
    }
  }

  // Animated Holy Water Lotus Blooms & Ripples in Pura Agung & Tirta Gangga Pools
  const lotusBlooms: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  const waterRipples: Array<{ mesh: THREE.Mesh; phase: number }> = [...tirtaRig.ripples];
  const lotusGeo = trackGeo(buildLotusSculptureGeometry(1.05));
  const rippleGeo = trackGeo(new THREE.RingGeometry(0.24, 0.34, 16));
  for (let pSide = -1; pSide <= 1; pSide += 2) {
    const poolZ = bali.puraAgungPos.z + pSide * 4.25;
    for (let li = 0; li < 3; li++) {
      const lx = bali.puraAgungPos.x - 1.8 + li * 1.8;
      const ly = puraY + 0.54;
      const lotus = new THREE.Mesh(lotusGeo, lotusMat);
      lotus.position.set(lx, ly, poolZ);
      const rip = new THREE.Mesh(rippleGeo, rippleMat);
      rip.rotation.x = -Math.PI * 0.5;
      rip.position.set(lx, ly - 0.01, poolZ);
      group.add(lotus, rip);
      lotusBlooms.push({ mesh: lotus, baseY: ly, phase: li * 1.3 + (pSide > 0 ? 0.6 : 0) });
      waterRipples.push({ mesh: rip, phase: li * 0.33 + (pSide > 0 ? 0.5 : 0) });
    }
  }

  // 10 Fluttering Balinese Umbul-Umbul Temple Pennants across Pura Agung, Tirta Gangga & Puri Ubud
  const umbulRigs: Array<{ banner: THREE.Mesh; poleGroup: THREE.Group; phase: number }> = [];
  const umbulPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29b59, roughness: 0.78 }));
  const umbulRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, side: THREE.DoubleSide }),
  );
  const umbulGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.62, side: THREE.DoubleSide }),
  );
  const umbulShape = new THREE.Shape();
  umbulShape.moveTo(0, 0);
  umbulShape.lineTo(0.45, 0.3);
  umbulShape.lineTo(0.26, 2.3);
  umbulShape.lineTo(0.06, 3.8);
  umbulShape.lineTo(0, 3.9);
  umbulShape.closePath();
  const umbulBannerGeo = trackGeo(new THREE.ShapeGeometry(umbulShape));
  const umbulCoords: Array<[number, number, number, boolean]> = [
    [bali.candiBentarPos.x + 2.2, gateY, bali.candiBentarPos.z - 4.4, true],
    [bali.candiBentarPos.x + 2.2, gateY, bali.candiBentarPos.z + 4.4, false],
    [bali.puraAgungPos.x - 5.1, puraY, bali.puraAgungPos.z - 5.1, false],
    [bali.puraAgungPos.x - 5.1, puraY, bali.puraAgungPos.z + 5.1, true],
    [bali.tirtaGanggaPos.x - 10.5, tgY, bali.tirtaGanggaPos.z - 4.5, true],
    [bali.tirtaGanggaPos.x + 10.5, tgY, bali.tirtaGanggaPos.z - 4.5, false],
    [bali.puriUbudPos.x - 10.0, ubudY, bali.puriUbudPos.z - 5.5, true],
    [bali.puriUbudPos.x - 10.0, ubudY, bali.puriUbudPos.z + 5.5, false],
    [bali.kecakStagePos.x - 5.8, kecakY, bali.kecakStagePos.z - 4.8, true],
    [bali.kecakStagePos.x - 5.8, kecakY, bali.kecakStagePos.z + 4.8, false],
  ];
  for (let i = 0; i < umbulCoords.length; i++) {
    const [ux, uy, uz, isRed] = umbulCoords[i];
    const uGroup = new THREE.Group();
    uGroup.position.set(ux, uy - 0.04, uz);
    const uPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.065, 4.4, 6)), umbulPoleMat);
    uPole.position.y = 2.2;
    const banner = new THREE.Mesh(umbulBannerGeo, isRed ? umbulRedMat : umbulGoldMat);
    banner.position.set(0.04, 0.45, 0);
    uGroup.add(uPole, banner);
    group.add(uGroup);
    umbulRigs.push({ banner, poleGroup: uGroup, phase: i * 1.05 });
  }

  // 4 Sculpted Animated Penari Pendet Bali (LatheGeometry silhouettes + curved limbs)
  const dancerRigs: Array<{
    root: THREE.Group;
    armL: THREE.Mesh;
    armR: THREE.Mesh;
    head: THREE.Mesh;
    baseY: number;
    phase: number;
  }> = [];
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.7 }));
  const kebayaGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
  const kamenRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }));
  const dancerSpots: Array<[number, number, number]> = [
    [bali.puraAgungPos.x - 3.6, bali.puraAgungPos.z - 1.65, -Math.PI * 0.42],
    [bali.puraAgungPos.x - 3.6, bali.puraAgungPos.z + 1.65, -Math.PI * 0.58],
    [bali.puraAgungPos.x - 2.6, bali.puraAgungPos.z - 2.65, -Math.PI * 0.3],
    [bali.puraAgungPos.x - 2.6, bali.puraAgungPos.z + 2.65, -Math.PI * 0.7],
  ];
  const dSkirtGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.24, 0),
        new THREE.Vector2(0.2, 0.45),
        new THREE.Vector2(0.15, 0.76),
      ],
      10,
    ),
  );
  const dTorsoGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.14, 0),
        new THREE.Vector2(0.16, 0.25),
        new THREE.Vector2(0.13, 0.46),
      ],
      10,
    ),
  );
  const dArmGeo = trackGeo(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.22, 0.06),
        new THREE.Vector3(0, -0.44, 0.14),
      ]),
      6,
      0.045,
      6,
      false,
    ),
  );
  const dHeadGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.05, -0.1),
        new THREE.Vector2(0.13, -0.02),
        new THREE.Vector2(0.12, 0.09),
        new THREE.Vector2(0.04, 0.15),
      ],
      8,
    ),
  );
  const dCrownGeo = trackGeo(buildLotusSculptureGeometry(0.88));
  const trayGeo = trackGeo(buildOctagonalPadGeometry(0.15, 0.05, 0.015));
  for (let i = 0; i < dancerSpots.length; i++) {
    const [dx, dz, yaw] = dancerSpots[i];
    const dRoot = new THREE.Group();
    const baseY = puraY + 0.4;
    dRoot.position.set(dx, baseY, dz);
    dRoot.rotation.y = yaw;
    const skirt = new THREE.Mesh(dSkirtGeo, kamenRedMat);
    const torso = new THREE.Mesh(dTorsoGeo, kebayaGoldMat);
    torso.position.y = 0.74;
    const head = new THREE.Mesh(dHeadGeo, skinMat);
    head.position.y = 1.28;
    const crown = new THREE.Mesh(dCrownGeo, goldAnimMat);
    crown.position.y = 0.12;
    head.add(crown);
    const armL = new THREE.Mesh(dArmGeo, skinMat);
    armL.position.set(-0.2, 1.15, 0.04);
    const armR = new THREE.Mesh(dArmGeo, skinMat);
    armR.position.set(0.2, 1.15, 0.04);
    const tray = new THREE.Mesh(trayGeo, goldAnimMat);
    tray.position.set(0, -0.44, 0.14);
    armR.add(tray);
    dRoot.add(skirt, torso, head, armL, armR);
    group.add(dRoot);
    dancerRigs.push({ root: dRoot, armL, armR, head, baseY, phase: i * 1.45 });
  }

  // Kinetic Gamelan Bali Bronze Metallophones beside Courtyard & Puri Ubud
  const gamelanMallets: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const gamelanWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.72 }));
  const malletGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6));
  for (const [gx, gyBase, gz, idx] of [
    [bali.puraAgungPos.x - 1.4, puraY + 0.4, bali.puraAgungPos.z - 2.9, 0],
    [bali.puraAgungPos.x - 1.4, puraY + 0.4, bali.puraAgungPos.z + 2.9, 1],
    [bali.puriUbudPos.x + 1.6, ubudY + 0.24, bali.puriUbudPos.z - 3.6, 2],
    [bali.puriUbudPos.x + 1.6, ubudY + 0.24, bali.puriUbudPos.z + 3.6, 3],
  ] as const) {
    const rack = new THREE.Group();
    rack.position.set(gx, gyBase, gz);
    const frame = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(0.68, 0.34, 0.04)), gamelanWoodMat);
    frame.scale.set(1.2, 1, 0.5);
    frame.position.y = 0.34;
    const keys = new THREE.Mesh(trackGeo(buildOctagonalPadGeometry(0.55, 0.06, 0.015)), goldAnimMat);
    keys.scale.set(1.15, 1, 0.42);
    keys.position.y = 0.41;
    const mallet = new THREE.Mesh(malletGeo, goldAnimMat);
    mallet.position.set(0, 0.58, 0.18);
    mallet.rotation.x = Math.PI * 0.35;
    rack.add(frame, keys, mallet);
    group.add(rack);
    gamelanMallets.push({ mesh: mallet, phase: idx * 1.9 });
  }

  // 4d. Spinning Bamboo Subak Waterwheel beside Ubud Rice Terraces
  const wheelX = 325.2;
  const wheelZ = 487.8;
  const wheelY = getBaliIslandHeightAndZoneAt(wheelX, wheelZ, undefined, false).y;
  const subakWheelGroup = new THREE.Group();
  subakWheelGroup.position.set(wheelX, wheelY + 1.15, wheelZ);
  subakWheelGroup.rotation.y = 0.45;
  const bambooWheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb68d40, roughness: 0.8 }));
  const wheelRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.12, 0.075, 8, 18)), bambooWheelMat);
  subakWheelGroup.add(wheelRim);
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.24, 6));
  for (let sp = 0; sp < 4; sp++) {
    const spoke = new THREE.Mesh(spokeGeo, bambooWheelMat);
    spoke.rotation.z = (sp / 4) * Math.PI;
    subakWheelGroup.add(spoke);
  }
  const wheelSupports = new THREE.Group();
  wheelSupports.position.set(wheelX, wheelY, wheelZ);
  wheelSupports.rotation.y = 0.45;
  for (const sOff of [-0.32, 0.32]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 1.45, 6)), bambooWheelMat);
    leg.position.set(0, 0.68, sOff);
    wheelSupports.add(leg);
  }
  group.add(subakWheelGroup, wheelSupports);

  // 5. Payung Tedung Ceremonial Umbrellas
  const payungSpecs: Array<[number, number, number]> = [
    [308.5, 491.6, 0xdc2626],
    [308.5, 498.4, 0xdc2626],
    [325.8, 494.6, 0xf59e0b],
    [325.8, 503.4, 0xf59e0b],
    [291.5, 486.0, 0xf8fafc],
    [292.0, 505.0, 0xf59e0b],
    [310.2, 533.8, 0xf8fafc],
    [315.8, 533.8, 0xf8fafc],
    [337.5, 434.2, 0xf59e0b],
    [346.5, 434.2, 0xf59e0b],
    [397.2, 487.0, 0xdc2626],
    [397.2, 497.0, 0xdc2626],
    [379.5, 558.2, 0xf8fafc],
    [384.5, 558.2, 0xf8fafc],
  ];
  for (const [px, pz, col] of payungSpecs) {
    const py = getBaliIslandHeightAndZoneAt(px, pz, undefined, false).y;
    const payung = buildPayungTedung(col, trackGeo, trackMat);
    payung.position.set(px, py - 0.04, pz);
    group.add(payung);
  }

  // 6. 12 Swaying Balinese Penjor Bamboo Poles along promenades across the island
  const penjorRigs: Array<{ group: THREE.Group; phase: number; baseRotZ: number }> = [];
  const penjorCoords: Array<[number, number, number]> = [
    [286.5, 491.0, 0.2],
    [286.5, 499.0, -0.2],
    [298.5, 491.2, 0.15],
    [298.5, 498.8, -0.15],
    [317.5, 492.4, 0.25],
    [317.5, 497.6, -0.25],
    [323.5, 494.2, 0.3],
    [323.5, 503.8, -0.3],
    [336.0, 456.0, 0.35],
    [348.0, 456.0, -0.35],
    [392.0, 489.5, 0.12],
    [392.0, 494.5, -0.12],
  ];
  for (let i = 0; i < penjorCoords.length; i++) {
    const [px, pz, rotY] = penjorCoords[i];
    const py = getBaliIslandHeightAndZoneAt(px, pz, undefined, false).y;
    const pGroup = buildPenjorPole(trackGeo, trackMat);
    pGroup.position.set(px, py - 0.06, pz);
    pGroup.rotation.y = rotY;
    group.add(pGroup);
    penjorRigs.push({ group: pGroup, phase: i * 0.85, baseRotZ: 0 });
  }

  // 7. 5 Animated Jukung Bali Outrigger Boats moored cleanly around Sunset Cove & South Uluwatu Sea
  const jukungRigs: Array<{
    group: THREE.Group;
    baseY: number;
    baseRotX: number;
    baseRotZ: number;
    phase: number;
  }> = [];
  const jukungAngleSpecs: Array<[number, number, number, number, number]> = [
    [Math.PI + 0.24, 5.4, 0.45, 0xf59e0b, 0xdc2626],
    [Math.PI - 0.24, 5.6, -0.5, 0xef4444, 0x0284c7],
    [Math.PI + 0.48, 6.2, 0.65, 0x0ea5e9, 0xf59e0b],
    [0.85, 6.8, -0.45, 0xfacc15, 0xb91c1c],
    [-0.75, 7.2, 0.55, 0x10b981, 0xf59e0b],
  ];
  for (let i = 0; i < jukungAngleSpecs.length; i++) {
    const [ang, offR, yaw, sailCol, accentCol] = jukungAngleSpecs[i];
    const r = getBaliIslandCoastRadiusAtAngle(ang) + offR;
    const jx = bali.cx + Math.cos(ang) * r;
    const jz = bali.cz + Math.sin(ang) * r;
    const jGroup = buildJukungBoat(sailCol, accentCol, trackGeo, trackMat);
    jGroup.position.set(jx, -0.36, jz);
    jGroup.rotation.y = yaw;
    group.add(jGroup);
    jukungRigs.push({
      group: jGroup,
      baseY: -0.36,
      baseRotX: 0,
      baseRotZ: 0,
      phase: i * 1.9,
    });
  }

  // 8. Animated Sea-Foam Surf Arcs along West Cove, Tanah Lot & Southeast Uluwatu cliffs
  const foamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fdfa,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const surfArcs: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; dirX: number; dirZ: number; phase: number }> = [];
  const surfPositions: Array<[number, number, number, number, number]> = [
    [278.5, 487.5, 0.9, 0.2, 0.0],
    [278.0, 502.5, 0.9, -0.2, 1.4],
    [284.0, 474.0, 0.85, 0.35, 2.5],
    [301.5, 535.0, 0.7, -0.7, 0.8],
    [392.0, 578.0, -0.6, -0.8, 1.1],
    [438.0, 495.0, -0.95, 0.05, 2.0],
  ];
  for (const [sx, sz, dirX, dirZ, phase] of surfPositions) {
    const foam = new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.4, 5.4, 18, 1, -0.75, 1.5)), foamMat);
    foam.rotation.x = -Math.PI * 0.5;
    foam.rotation.z = Math.atan2(-dirZ, dirX);
    foam.position.set(sx, -0.33, sz);
    group.add(foam);
    surfArcs.push({ mesh: foam, baseX: sx, baseZ: sz, dirX, dirZ, phase });
  }

  // 9. Gunung Agung Volcanic Crater Ember Glow + Crater Mist Wisps
  const craterEmberMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  const craterEmber = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.2, 16)), craterEmberMat);
  craterEmber.rotation.x = -Math.PI * 0.5;
  craterEmber.position.set(bali.gunungAgungPeak.x, 19.6, bali.gunungAgungPeak.z);
  group.add(craterEmber);

  const mistMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  );
  const mistRings: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [...wfRig.mistRings];
  for (let m = 0; m < 4; m++) {
    const rInner = 2.4 + m * 1.3;
    const mist = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(rInner, 0.75 + m * 0.16, 6, 16)),
      mistMat,
    );
    mist.rotation.x = Math.PI * 0.5;
    mist.scale.set(1.25, 0.9, 0.42);
    const by = 24.4 + m * 1.45;
    mist.position.set(bali.gunungAgungPeak.x, by, bali.gunungAgungPeak.z);
    group.add(mist);
    mistRings.push({ mesh: mist, baseY: by, phase: m * 1.5 });
  }

  // 9b. InstancedMesh Floating Frangipani / Canang Flower Petals
  const petalCount = 44;
  const petalGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.12));
  const petalMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  const petalSeeds: Array<{ cx: number; cy: number; cz: number; rad: number; speed: number; phase: number }> = [];
  for (let i = 0; i < petalCount; i++) {
    const zoneIdx = i % 4;
    const cx =
      zoneIdx === 0
        ? bali.candiBentarPos.x
        : zoneIdx === 1
          ? bali.puraAgungPos.x - 1.2
          : zoneIdx === 2
            ? bali.tirtaGanggaPos.x
            : bali.puriUbudPos.x;
    const cz =
      zoneIdx === 0
        ? bali.candiBentarPos.z
        : zoneIdx === 1
          ? bali.puraAgungPos.z
          : zoneIdx === 2
            ? bali.tirtaGanggaPos.z
            : bali.puriUbudPos.z;
    const cy =
      zoneIdx === 0 ? gateY + 1.4 : zoneIdx === 1 ? puraY + 1.6 : zoneIdx === 2 ? tgY + 1.3 : ubudY + 1.5;
    petalSeeds.push({
      cx,
      cy,
      cz,
      rad: 2.2 + seededNoise(i, 31.1) * 5.8,
      speed: 0.4 + seededNoise(i, 32.3) * 0.45,
      phase: seededNoise(i, 33.7) * Math.PI * 2,
    });
    _tmpColor.setHex(i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xf472b6 : 0xfef9c3);
    petalInst.setColorAt(i, _tmpColor);
  }
  if (petalInst.instanceColor) petalInst.instanceColor.needsUpdate = true;
  petalInst.computeBoundingSphere();
  group.add(petalInst);

  // 9c. InstancedMesh Tropical Butterflies across Subak, Tirta Gangga & Puri Ubud
  const butterflyCount = 22;
  const bflyGeo = trackGeo(new THREE.PlaneGeometry(0.28, 0.18));
  const bflyMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    }),
  );
  const bflyInst = new THREE.InstancedMesh(bflyGeo, bflyMat, butterflyCount);
  const bflySeeds: Array<{ cx: number; cy: number; cz: number; rad: number; speed: number; phase: number }> = [];
  for (let i = 0; i < butterflyCount; i++) {
    const bx = 304 + seededNoise(i, 41.2) * 96;
    const bz = 442 + seededNoise(i, 42.5) * 96;
    const by = Math.max(1.2, getBaliIslandHeightAndZoneAt(bx, bz, undefined, false).y + 1.1);
    bflySeeds.push({
      cx: bx,
      cy: by,
      cz: bz,
      rad: 1.8 + seededNoise(i, 43.1) * 2.5,
      speed: 0.9 + seededNoise(i, 44.4) * 0.7,
      phase: seededNoise(i, 45.8) * Math.PI * 2,
    });
    _tmpColor.setHex(i % 3 === 0 ? 0xfacc15 : i % 3 === 1 ? 0x38bdf8 : 0xfb923c);
    bflyInst.setColorAt(i, _tmpColor);
  }
  if (bflyInst.instanceColor) bflyInst.instanceColor.needsUpdate = true;
  bflyInst.computeBoundingSphere();
  group.add(bflyInst);

  // 9d. 6 Gliding Balinese Coastal Sea Birds with swept ExtrudeGeometry wings
  const birdRigs: Array<{
    root: THREE.Group;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
    cx: number;
    cz: number;
    alt: number;
    rad: number;
    speed: number;
    phase: number;
  }> = [];
  const birdMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const birdBodyGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, -0.24),
        new THREE.Vector2(0.07, -0.05),
        new THREE.Vector2(0.08, 0.12),
        new THREE.Vector2(0.01, 0.28),
      ],
      6,
    ),
  );
  birdBodyGeo.rotateX(Math.PI * 0.5);
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.08);
  wingShape.quadraticCurveTo(-0.32, 0.14, -0.56, -0.06);
  wingShape.quadraticCurveTo(-0.28, -0.08, 0, -0.06);
  wingShape.closePath();
  const birdWingGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: false }),
  );
  birdWingGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < 6; i++) {
    const bRoot = new THREE.Group();
    const body = new THREE.Mesh(birdBodyGeo, birdMat);
    const wingL = new THREE.Mesh(birdWingGeo, birdMat);
    const wingR = new THREE.Mesh(birdWingGeo, birdMat);
    wingR.scale.x = -1;
    bRoot.add(body, wingL, wingR);
    group.add(bRoot);
    birdRigs.push({
      root: bRoot,
      wingL,
      wingR,
      cx: bali.cx + (i % 2 === 0 ? -8 : 24),
      cz: bali.cz - 8 + i * 6,
      alt: 16.5 + i * 2.2,
      rad: 26 + i * 5.0,
      speed: 0.24 + i * 0.025,
      phase: i * 1.15,
    });
  }

  // 10. InstancedMesh Coconut Palms (84 instances across the expanded island, keeping plazas & paths clear)
  const palmPositions: Array<[number, number]> = [];
  for (let i = 0; i < 110; i++) {
    const ang = (i / 110) * Math.PI * 2 + seededNoise(i, 1.3) * 0.08;
    const coastR = getBaliIslandCoastRadiusAtAngle(ang);
    const dist = coastR * (0.58 + seededNoise(i, 2.7) * 0.30);
    const wx = bali.cx + Math.cos(ang) * dist;
    const wz = bali.cz + Math.sin(ang) * dist;
    if (Math.hypot(wx - bali.candiBentarPos.x, wz - bali.candiBentarPos.z) < 7.5) continue;
    if (Math.hypot(wx - bali.puraAgungPos.x, wz - bali.puraAgungPos.z) < 9.0) continue;
    if (Math.hypot(wx - bali.cavePos.x, wz - bali.cavePos.z) < 7.2) continue;
    if (Math.hypot(wx - bali.tanahLotPos.x, wz - bali.tanahLotPos.z) < 6.5) continue;
    if (Math.hypot(wx - bali.tirtaGanggaPos.x, wz - bali.tirtaGanggaPos.z) < 12.5) continue;
    if (Math.hypot(wx - bali.waterfallPos.x, wz - bali.waterfallPos.z) < 7.5) continue;
    if (Math.hypot(wx - bali.puriUbudPos.x, wz - bali.puriUbudPos.z) < 13.5) continue;
    if (Math.hypot(wx - bali.kecakStagePos.x, wz - bali.kecakStagePos.z) < 11.5) continue;
    if (Math.hypot(wx - bali.uluwatuPos.x, wz - bali.uluwatuPos.z) < 8.5) continue;
    if (wx < 306 && Math.abs(wz - 495) < 5.5) continue;
    const hit = getBaliIslandHeightAndZoneAt(wx, wz, undefined, false);
    if (hit.y >= 0.25 && hit.y <= 11.5) {
      palmPositions.push([wx, wz]);
    }
    if (palmPositions.length >= 84) break;
  }

  if (palmPositions.length > 0) {
    const count = palmPositions.length;
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.24, 4.4, 7));
    trunkGeo.translate(0, 2.2, 0);
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f4826, roughness: 0.88 }));
    const palmTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);

    const canopyGeo = trackGeo(buildCoconutPalmCrownGeometry(7, 4.32));
    const canopyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.66,
        side: THREE.DoubleSide,
      }),
    );
    const palmCanopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);

    for (let i = 0; i < count; i++) {
      const [wx, wz] = palmPositions[i];
      const gy = getBaliIslandHeightAndZoneAt(wx, wz, undefined, false).y;
      const sc = 0.88 + seededNoise(i, 3.1) * 0.28;
      _dummy.position.set(wx, gy - 0.14, wz);
      _dummy.rotation.set(
        (seededNoise(i, 4.2) - 0.5) * 0.14,
        seededNoise(i, 5.1) * Math.PI * 2,
        (seededNoise(i, 6.4) - 0.5) * 0.14,
      );
      _dummy.scale.set(sc, sc * (0.94 + seededNoise(i, 7.2) * 0.2), sc);
      _dummy.updateMatrix();
      palmTrunks.setMatrixAt(i, _dummy.matrix);
      palmCanopies.setMatrixAt(i, _dummy.matrix);

      _tmpColor.setHex(0x2d8649).offsetHSL(
        (seededNoise(i, 8.1) - 0.5) * 0.04,
        (seededNoise(i, 8.2) - 0.5) * 0.1,
        (seededNoise(i, 8.3) - 0.5) * 0.08,
      );
      palmCanopies.setColorAt(i, _tmpColor);
    }
    palmTrunks.instanceMatrix.needsUpdate = true;
    palmCanopies.instanceMatrix.needsUpdate = true;
    if (palmCanopies.instanceColor) palmCanopies.instanceColor.needsUpdate = true;
    palmTrunks.computeBoundingSphere();
    palmCanopies.computeBoundingSphere();
    group.add(palmTrunks, palmCanopies);
  }

  // 11. InstancedMesh Kamboja (Frangipani) Blossom Trees on Hills & Temple Terraces (36 instances)
  const kambojaCoords: Array<[number, number]> = [];
  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * Math.PI * 2 + 0.18;
    const rad = 18 + seededNoise(i, 11.4) * 44;
    const wx = bali.cx + Math.cos(ang) * rad;
    const wz = bali.cz + Math.sin(ang) * rad;
    if (Math.hypot(wx - bali.puraAgungPos.x, wz - bali.puraAgungPos.z) < 8.5) continue;
    if (Math.hypot(wx - bali.cavePos.x, wz - bali.cavePos.z) < 6.5) continue;
    if (Math.hypot(wx - bali.tirtaGanggaPos.x, wz - bali.tirtaGanggaPos.z) < 12.0) continue;
    if (Math.hypot(wx - bali.puriUbudPos.x, wz - bali.puriUbudPos.z) < 13.0) continue;
    if (Math.hypot(wx - bali.kecakStagePos.x, wz - bali.kecakStagePos.z) < 11.0) continue;
    if (Math.hypot(wx - bali.uluwatuPos.x, wz - bali.uluwatuPos.z) < 8.0) continue;
    const hit = getBaliIslandHeightAndZoneAt(wx, wz, undefined, false);
    if (hit.y >= 1.8 && hit.y <= 13.5) {
      kambojaCoords.push([wx, wz]);
    }
    if (kambojaCoords.length >= 36) break;
  }
  if (kambojaCoords.length > 0) {
    const kCount = kambojaCoords.length;
    const kTrunkGeo = trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.28, 0),
          new THREE.Vector2(0.2, 0.45),
          new THREE.Vector2(0.15, 1.35),
          new THREE.Vector2(0.19, 2.05),
          new THREE.Vector2(0.08, 2.45),
        ],
        8,
      ),
    );
    const kCanopyGeo = trackGeo(buildKambojaCrownGeometry());
    const kTrunkMesh = new THREE.InstancedMesh(
      kTrunkGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 })),
      kCount,
    );
    const kCrownMesh = new THREE.InstancedMesh(
      kCanopyGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, side: THREE.DoubleSide })),
      kCount,
    );
    for (let i = 0; i < kCount; i++) {
      const [wx, wz] = kambojaCoords[i];
      const gy = sampleBaliMinNeighborY(wx, wz, 0.6);
      const sc = 0.88 + seededNoise(i, 12.1) * 0.32;
      _dummy.position.set(wx, gy - 0.14, wz);
      _dummy.rotation.set(0, seededNoise(i, 13.4) * Math.PI * 2, 0);
      _dummy.scale.set(sc * 1.15, sc * 0.96, sc * 1.15);
      _dummy.updateMatrix();
      kTrunkMesh.setMatrixAt(i, _dummy.matrix);
      kCrownMesh.setMatrixAt(i, _dummy.matrix);

      _tmpColor.setHex(i % 3 === 0 ? 0x22c55e : i % 3 === 1 ? 0x16a34a : 0x84cc16).multiplyScalar(0.84);
      kCrownMesh.setColorAt(i, _tmpColor);
    }
    kTrunkMesh.instanceMatrix.needsUpdate = true;
    kCrownMesh.instanceMatrix.needsUpdate = true;
    if (kCrownMesh.instanceColor) kCrownMesh.instanceColor.needsUpdate = true;
    kTrunkMesh.computeBoundingSphere();
    kCrownMesh.computeBoundingSphere();
    group.add(kTrunkMesh, kCrownMesh);
  }

  // 12. InstancedMesh Volcanic Basalt & Coastal Cliff Boulders
  const rockCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dist = 6.5 + seededNoise(i, 15.2) * 16.5;
    const wx = bali.gunungAgungPeak.x + Math.cos(a) * dist;
    const wz = bali.gunungAgungPeak.z + Math.sin(a) * dist;
    if (Math.hypot(wx - bali.cavePos.x, wz - bali.cavePos.z) < 6.0) continue;
    if (getBaliIslandHeightAndZoneAt(wx, wz, undefined, false).y > 6.5) {
      rockCoords.push([wx, wz, 0.9 + seededNoise(i, 16.3) * 1.05]);
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const wx = bali.tanahLotPos.x + Math.cos(a) * (4.8 + seededNoise(i, 17.1) * 3.8);
    const wz = bali.tanahLotPos.z + Math.sin(a) * (4.8 + seededNoise(i, 17.5) * 3.8);
    rockCoords.push([wx, wz, 1.0 + seededNoise(i, 18.2) * 0.95]);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const wx = bali.uluwatuPos.x + Math.cos(a) * (7.2 + seededNoise(i, 21.1) * 3.2);
    const wz = bali.uluwatuPos.z + Math.sin(a) * (7.2 + seededNoise(i, 21.5) * 3.2);
    rockCoords.push([wx, wz, 1.05 + seededNoise(i, 22.2) * 0.85]);
  }
  if (rockCoords.length > 0) {
    const rGeo = trackGeo(new THREE.DodecahedronGeometry(0.95, 0));
    const rMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.04 }));
    const rocks = new THREE.InstancedMesh(rGeo, rMat, rockCoords.length);
    for (let i = 0; i < rockCoords.length; i++) {
      const [wx, wz, sc] = rockCoords[i];
      const minGy = sampleBaliMinNeighborY(wx, wz, sc * 0.9);
      _dummy.position.set(wx, minGy - sc * 0.06, wz);
      _dummy.rotation.set(seededNoise(i, 19.1), seededNoise(i, 19.2) * Math.PI, seededNoise(i, 19.3));
      _dummy.scale.set(sc * 1.25, sc * 0.85, sc);
      _dummy.updateMatrix();
      rocks.setMatrixAt(i, _dummy.matrix);
      _tmpColor.setHex(i % 2 === 0 ? 0x4b5563 : 0x57534e).offsetHSL(0, 0, (seededNoise(i, 20.1) - 0.5) * 0.08);
      rocks.setColorAt(i, _tmpColor);
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    group.add(rocks);
  }

  return {
    group,
    update: (elapsed: number, activeOnSurface = true) => {
      if (!activeOnSurface) return;

      for (const j of jukungRigs) {
        const wave = Math.sin(elapsed * 1.55 + j.phase);
        const roll = Math.cos(elapsed * 1.25 + j.phase * 1.3);
        j.group.position.y = j.baseY + wave * 0.075;
        j.group.rotation.x = j.baseRotX + roll * 0.04;
        j.group.rotation.z = j.baseRotZ + wave * 0.035;
      }
      for (const p of penjorRigs) {
        p.group.rotation.z = p.baseRotZ + Math.sin(elapsed * 1.45 + p.phase) * 0.055;
      }
      for (const u of umbulRigs) {
        u.poleGroup.rotation.z = Math.sin(elapsed * 1.9 + u.phase) * 0.04;
        u.banner.rotation.y = Math.sin(elapsed * 3.4 + u.phase) * 0.24;
      }
      for (const s of surfArcs) {
        const surge = Math.sin(elapsed * 1.6 + s.phase);
        s.mesh.position.x = s.baseX + s.dirX * surge * 0.65;
        s.mesh.position.z = s.baseZ + s.dirZ * surge * 0.65;
        s.mesh.scale.setScalar(0.95 + (surge + 1) * 0.06);
      }
      for (const m of mistRings) {
        m.mesh.position.y = m.baseY + Math.sin(elapsed * 0.65 + m.phase) * 0.45;
        m.mesh.rotation.z = elapsed * 0.14 + m.phase;
      }

      // Temple Cakra Surya rotation & Caldera ember glow pulse
      puraCakra.rotation.y = elapsed * 0.85;
      lotCakra.rotation.y = -elapsed * 0.72;
      uluCakra.rotation.y = elapsed * 0.68;
      craterEmber.scale.setScalar(0.92 + Math.sin(elapsed * 2.1) * 0.1);
      ubudRig.kulDrum.rotation.z = Math.sin(elapsed * 1.8) * 0.08;

      // Tirta Gangga Koi swimming & fountain water jets
      for (const k of tirtaRig.koiMeshes) {
        const a = elapsed * k.speed + k.phase;
        const x = k.fig8 ? Math.sin(a) * k.radius : Math.cos(a) * k.radius;
        const z = k.fig8 ? Math.sin(a * 2) * (k.radius * 0.5) : Math.sin(a) * k.radius;
        const dx = k.fig8 ? Math.cos(a) * k.radius : -Math.sin(a) * k.radius;
        const dz = k.fig8 ? Math.cos(a * 2) * k.radius : Math.cos(a) * k.radius;
        k.mesh.position.x = x;
        k.mesh.position.z = z;
        k.mesh.rotation.y = Math.atan2(dx, dz);
      }
      for (const wj of tirtaRig.waterJets) {
        const pulse = 0.88 + Math.sin(elapsed * 6.5 + wj.phase) * 0.14;
        wj.mesh.scale.set(pulse, wj.baseScaleY * (0.9 + Math.cos(elapsed * 7.2 + wj.phase) * 0.12), pulse);
      }
      for (const ws of wfRig.streams) {
        const pulse = 0.92 + Math.sin(elapsed * 9.0 + ws.phase) * 0.1;
        ws.mesh.scale.set(pulse, 1, pulse);
      }

      // Flame & Dupa Incense animation
      for (const fl of flameCones) {
        const flick = 0.86 + Math.sin(elapsed * 11.5 + fl.phase) * 0.16 + Math.cos(elapsed * 7.2 + fl.phase) * 0.08;
        fl.mesh.scale.set(0.95, fl.baseScaleY * flick, 0.95);
        fl.mesh.rotation.y = elapsed * 2.4 + fl.phase;
      }
      for (const w of incenseWisps) {
        const cycle = (elapsed * 0.45 + w.phase) % 1;
        w.mesh.position.set(
          w.bx + Math.sin(elapsed * 1.6 + w.phase * 6.0) * 0.12 * cycle,
          w.by + cycle * 1.55,
          w.bz + Math.cos(elapsed * 1.4 + w.phase * 4.0) * 0.1 * cycle,
        );
        const s = 0.65 + cycle * 1.25;
        w.mesh.scale.setScalar(s);
      }

      // Holy water lotus bobbing & ripples
      for (const lb of lotusBlooms) {
        lb.mesh.position.y = lb.baseY + Math.sin(elapsed * 1.9 + lb.phase) * 0.035;
        lb.mesh.rotation.y = elapsed * 0.35 + lb.phase;
      }
      for (const wr of waterRipples) {
        const cyc = (elapsed * 0.55 + wr.phase) % 1;
        wr.mesh.scale.setScalar(0.75 + cyc * 1.55);
      }

      // Penari Pendet Bali ceremonial wave, Kecak chanters & Kinetic Gamelan mallets
      for (const d of dancerRigs) {
        const wave = Math.sin(elapsed * 2.6 + d.phase);
        const sway = Math.cos(elapsed * 1.3 + d.phase);
        d.root.position.y = d.baseY + Math.abs(wave) * 0.045;
        d.root.rotation.z = sway * 0.05;
        d.head.rotation.z = -sway * 0.14;
        d.armL.rotation.x = -0.65 + wave * 0.35;
        d.armL.rotation.z = -0.45 - sway * 0.18;
        d.armR.rotation.x = -0.75 - wave * 0.3;
        d.armR.rotation.z = 0.45 + sway * 0.18;
      }
      for (const c of kecakRig.chanters) {
        const cak = Math.sin(elapsed * 4.8 + c.phase);
        c.root.position.y = c.baseY + Math.max(0, cak) * 0.06;
        c.armL.rotation.x = -0.45 + cak * 0.42;
        c.armR.rotation.x = -0.45 - cak * 0.42;
      }
      for (const gm of gamelanMallets) {
        gm.mesh.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 9.0 + gm.phase) * 0.28;
      }

      // Subak Bamboo Waterwheel rotation
      subakWheelGroup.rotation.z = -elapsed * 1.25;

      // Instanced floating Canang petals
      for (let i = 0; i < petalSeeds.length; i++) {
        const ps = petalSeeds[i];
        const a = elapsed * ps.speed + ps.phase;
        _petalDummy.position.set(
          ps.cx + Math.cos(a) * ps.rad,
          ps.cy + Math.sin(elapsed * 1.3 + ps.phase) * 0.55,
          ps.cz + Math.sin(a * 0.85) * ps.rad,
        );
        _petalDummy.rotation.set(a * 1.7, a, Math.sin(elapsed + ps.phase) * 0.8);
        _petalDummy.scale.setScalar(1.0);
        _petalDummy.updateMatrix();
        petalInst.setMatrixAt(i, _petalDummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;

      // Instanced fluttering Tropical Butterflies
      for (let i = 0; i < bflySeeds.length; i++) {
        const bs = bflySeeds[i];
        const a = elapsed * bs.speed + bs.phase;
        _wingDummy.position.set(
          bs.cx + Math.cos(a) * bs.rad,
          bs.cy + Math.sin(elapsed * 3.1 + bs.phase) * 0.42,
          bs.cz + Math.sin(a * 1.15) * bs.rad,
        );
        _wingDummy.rotation.set(
          Math.sin(elapsed * 16.0 + bs.phase) * 0.42,
          -a,
          Math.cos(elapsed * 16.0 + bs.phase) * 0.25,
        );
        _wingDummy.scale.set(1, 1, 1);
        _wingDummy.updateMatrix();
        bflyInst.setMatrixAt(i, _wingDummy.matrix);
      }
      bflyInst.instanceMatrix.needsUpdate = true;

      // Gliding Balinese Coastal Sea Birds
      for (const b of birdRigs) {
        const a = elapsed * b.speed + b.phase;
        b.root.position.set(
          b.cx + Math.cos(a) * b.rad,
          b.alt + Math.sin(elapsed * 1.2 + b.phase) * 0.85,
          b.cz + Math.sin(a) * b.rad,
        );
        b.root.rotation.y = -a + Math.PI;
        const flap = Math.sin(elapsed * 5.2 + b.phase) * 0.34;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = -flap;
      }
    },
    dispose: () => {
      localTex.forEach((t) => t.dispose());
    },
  };
}
