import * as THREE from 'three';
import {
  buildAnatomicalLoft,
  buildCurvedTubePart,
} from './animalAnatomy';
import {
  ARCTIC_POLAR_ISLAND,
  getArcticIslandCoastRadiusAtAngle,
  getArcticIslandHeightAndZoneAt,
  getSaharaIslandCoastRadiusAtAngle,
  getSaharaIslandHeightAndZoneAt,
  SAHARA_DESERT_ISLAND,
} from './polarDesertIslands';

export interface PolarDesertIslandRig {
  group: THREE.Group;
  update: (elapsed: number, activeOnSurface?: boolean) => void;
  dispose: () => void;
}

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

const _tmpColor = new THREE.Color();

function seededNoise(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createDesertSandBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const ripple = Math.sin(y * 0.34 + Math.sin(x * 0.1) * 1.4) * 26;
      const grain = (seededNoise(i, 4.3) - 0.5) * 32;
      const v = Math.max(0, Math.min(255, Math.floor(128 + ripple + grain)));
      const o = i * 4;
      img.data[o] = v;
      img.data[o + 1] = v;
      img.data[o + 2] = v;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.needsUpdate = true;
  return tex;
}

function createSnowFrostTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const sparkle = seededNoise(i, 9.7) > 0.965 ? 245 : 124 + seededNoise(i, 3.1) * 28;
    const v = Math.floor(Math.min(255, sparkle));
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
  tex.repeat.set(20, 20);
  tex.needsUpdate = true;
  return tex;
}

function createAuroraRibbonTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const width = 256;
  const height = 128;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const vGrad = ctx.createLinearGradient(0, height, 0, 0);
  vGrad.addColorStop(0.0, 'rgba(16, 185, 129, 0.0)');
  vGrad.addColorStop(0.18, 'rgba(34, 211, 153, 0.78)');
  vGrad.addColorStop(0.45, 'rgba(45, 212, 191, 0.62)');
  vGrad.addColorStop(0.75, 'rgba(139, 92, 246, 0.36)');
  vGrad.addColorStop(1.0, 'rgba(167, 139, 250, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical aurora rays
  for (let x = 0; x < width; x += 4) {
    const alpha = 0.06 + 0.16 * Math.abs(Math.sin(x * 0.09 + Math.cos(x * 0.03) * 2));
    ctx.fillStyle = `rgba(209, 250, 229, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, height * 0.1, 2, height * 0.72);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSnowflakeSpriteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.45, 'rgba(224, 242, 254, 0.7)');
  grad.addColorStop(1, 'rgba(224, 242, 254, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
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

function buildSculptedPier(
  pier: { minX: number; maxX: number; minZ: number; maxZ: number; y: number },
  woodColor: number,
  trimColor: number,
  lanternHex: number,
  orientation: 'ew' | 'ns',
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): THREE.Group {
  const g = new THREE.Group();
  const w = pier.maxX - pier.minX;
  const d = pier.maxZ - pier.minZ;
  const cx = (pier.minX + pier.maxX) * 0.5;
  const cz = (pier.minZ + pier.maxZ) * 0.5;

  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.84 }));
  const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.72 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.72 }));
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: lanternHex,
      emissive: lanternHex,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
  );

  // Bevelled extruded pier deck slab (never a harsh plain BoxGeometry)
  const deckShape = new THREE.Shape();
  const hw = w * 0.5;
  const hd = d * 0.5;
  const bevel = 0.22;
  deckShape.moveTo(-hw + bevel, -hd);
  deckShape.lineTo(hw - bevel, -hd);
  deckShape.quadraticCurveTo(hw, -hd, hw, -hd + bevel);
  deckShape.lineTo(hw, hd - bevel);
  deckShape.quadraticCurveTo(hw, hd, hw - bevel, hd);
  deckShape.lineTo(-hw + bevel, hd);
  deckShape.quadraticCurveTo(-hw, hd, -hw, hd - bevel);
  deckShape.lineTo(-hw, -hd + bevel);
  deckShape.quadraticCurveTo(-hw, -hd, -hw + bevel, -hd);

  const deckGeo = trackGeo(
    new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.08,
      bevelSegments: 2,
    }),
  );
  deckGeo.rotateX(Math.PI * 0.5);
  const deckMesh = new THREE.Mesh(deckGeo, woodMat);
  deckMesh.position.set(cx, pier.y, cz);
  deckMesh.receiveShadow = true;
  g.add(deckMesh);

  // Tapered round timber pilings + brass-capped bollards + curved rope rails
  const pileGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 2.3, 10));
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.14, 10));
  const globeGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 1));
  const steps = 4;
  const leftSidePts: THREE.Vector3[] = [];
  const rightSidePts: THREE.Vector3[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lx = orientation === 'ew' ? pier.minX + 1.4 + t * (w - 2.8) : cx;
    const lz = orientation === 'ns' ? pier.minZ + 1.4 + t * (d - 2.8) : cz;
    for (const side of [-1, 1]) {
      const px = orientation === 'ew' ? lx : cx + side * (hw - 0.45);
      const pz = orientation === 'ew' ? cz + side * (hd - 0.45) : lz;
      const pile = new THREE.Mesh(pileGeo, trimMat);
      pile.position.set(px, pier.y - 0.38, pz);
      g.add(pile);

      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.set(px, pier.y + 0.82, pz);
      g.add(cap);

      if (i === 0 || i === steps) {
        const lamp = new THREE.Mesh(globeGeo, lanternMat);
        lamp.position.set(px, pier.y + 1.06, pz);
        g.add(lamp);
      }
      if (side < 0) leftSidePts.push(new THREE.Vector3(px, pier.y + 0.72, pz));
      else rightSidePts.push(new THREE.Vector3(px, pier.y + 0.72, pz));
    }
  }

  for (const pts of [leftSidePts, rightSidePts]) {
    if (pts.length >= 2) {
      const ropeCurve = new THREE.CatmullRomCurve3(pts);
      const ropeMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(ropeCurve, 16, 0.055, 6, false)),
        trimMat,
      );
      g.add(ropeMesh);
    }
  }

  return g;
}

function buildDatePalm(
  height: number,
  leanX: number,
  leanZ: number,
  barkMat: THREE.Material,
  frondMat: THREE.Material,
  dateMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.32, height * 0.36, leanZ * 0.32),
    new THREE.Vector3(leanX * 0.72, height * 0.72, leanZ * 0.72),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = trackGeo(new THREE.TubeGeometry(trunkCurve, 10, 0.25, 7, false));
  const posAttr = trunkGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, py / Math.max(0.1, height)));
    const taper = 1.25 - t * 0.52;
    const center = trunkCurve.getPoint(t);
    posAttr.setX(i, center.x + (posAttr.getX(i) - center.x) * taper);
    posAttr.setZ(i, center.z + (posAttr.getZ(i) - center.z) * taper);
  }
  trunkGeo.computeVertexNormals();
  g.add(new THREE.Mesh(trunkGeo, barkMat));

  // Tapered curving palm fronds via ExtrudeGeometry leaf blades
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.45, 0.75, 0.28, 2.1);
  frondShape.quadraticCurveTo(0.08, 3.0, 0, 3.5);
  frondShape.quadraticCurveTo(-0.08, 3.0, -0.28, 2.1);
  frondShape.quadraticCurveTo(-0.45, 0.75, 0, 0);
  const frondGeo = trackGeo(
    new THREE.ExtrudeGeometry(frondShape, {
      depth: 0.04,
      bevelEnabled: false,
      curveSegments: 5,
    }),
  );

  const crown = new THREE.Group();
  crown.position.set(leanX, height, leanZ);
  for (let i = 0; i < 8; i++) {
    const yaw = (i / 8) * Math.PI * 2 + (i % 2) * 0.14;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = yaw;
    const leaf = new THREE.Mesh(frondGeo, frondMat);
    leaf.rotation.x = 0.78 + (i % 3) * 0.14;
    frondPivot.add(leaf);
    crown.add(frondPivot);
  }

  // Golden date clusters beneath fronds
  const dateClusterGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  for (let d = 0; d < 3; d++) {
    const a = (d / 3) * Math.PI * 2 + 0.4;
    const cluster = new THREE.Mesh(dateClusterGeo, dateMat);
    cluster.position.set(Math.cos(a) * 0.34, -0.28, Math.sin(a) * 0.34);
    cluster.scale.set(0.8, 1.35, 0.8);
    crown.add(cluster);
  }
  g.add(crown);
  return g;
}

function buildDromedaryCamelRig(
  furMat: THREE.Material,
  darkMat: THREE.Material,
  saddleMat: THREE.Material,
  trackGeo: TrackGeoFn,
): {
  root: THREE.Group;
  neckPivot: THREE.Group;
  legs: THREE.Mesh[];
} {
  const root = new THREE.Group();

  // Anatomical camel body with elevated single dorsal hump
  const torsoGeo = buildAnatomicalLoft(
    [
      { z: -0.95, rx: 0.22, ry: 0.26, y: 1.18, flatBottom: 0.2 },
      { z: -0.58, rx: 0.44, ry: 0.56, y: 1.24, flatBottom: 0.25 },
      { z: -0.1, rx: 0.48, ry: 0.88, y: 1.38, flatBottom: 0.22, pinchTop: 0.38 },
      { z: 0.35, rx: 0.46, ry: 0.68, y: 1.28, flatBottom: 0.25, pinchTop: 0.2 },
      { z: 0.78, rx: 0.38, ry: 0.52, y: 1.22, flatBottom: 0.2 },
      { z: 0.98, rx: 0.22, ry: 0.3, y: 1.18 },
    ],
    14,
    trackGeo,
  );
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.castShadow = true;
  root.add(torso);

  // Decorative Bedouin woven saddle blanket draped around camel hump
  const saddleGeo = buildAnatomicalLoft(
    [
      { z: -0.42, rx: 0.48, ry: 0.58, y: 1.32, pinchTop: 0.35 },
      { z: -0.08, rx: 0.52, ry: 0.92, y: 1.4, pinchTop: 0.4 },
      { z: 0.26, rx: 0.48, ry: 0.62, y: 1.32, pinchTop: 0.3 },
    ],
    12,
    trackGeo,
  );
  const saddle = new THREE.Mesh(saddleGeo, saddleMat);
  root.add(saddle);

  // Graceful S-curved camel neck & head pivot
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.2, 0.84);
  const neckGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.18, 0.28],
      [0, 0.26, 0.48],
      [0, 0.78, 0.54],
      [0, 0.96, 0.64],
    ],
    (t) => 0.2 - t * 0.08,
    12,
    10,
    trackGeo,
  );
  neckPivot.add(new THREE.Mesh(neckGeo, furMat));

  const headGeo = buildAnatomicalLoft(
    [
      { z: -0.14, rx: 0.14, ry: 0.15, y: 0 },
      { z: 0.08, rx: 0.13, ry: 0.14, y: -0.02 },
      { z: 0.32, rx: 0.08, ry: 0.09, y: -0.05 },
    ],
    10,
    trackGeo,
  );
  const head = new THREE.Mesh(headGeo, furMat);
  head.position.set(0, 0.98, 0.68);
  neckPivot.add(head);

  const eyeGeo = trackGeo(new THREE.OctahedronGeometry(0.032, 0));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(sx * 0.12, 1.03, 0.74);
    neckPivot.add(eye);
  }
  root.add(neckPivot);

  // 4 slender jointed camel legs + tail
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.065, 1.12, 8));
  legGeo.translate(0, -0.56, 0);
  const legs: THREE.Mesh[] = [];
  const legOffsets: Array<[number, number]> = [
    [-0.24, 0.62],
    [0.24, 0.62],
    [-0.24, -0.58],
    [0.24, -0.58],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 1.12, lz);
    root.add(leg);
    legs.push(leg);
  }

  const tailGeo = buildCurvedTubePart(
    [
      [0, 1.24, -0.92],
      [0, 0.95, -1.04],
      [0, 0.72, -1.06],
    ],
    (t) => 0.045 * (1 - t * 0.4),
    8,
    6,
    trackGeo,
  );
  root.add(new THREE.Mesh(tailGeo, darkMat));

  return { root, neckPivot, legs };
}

function buildPolarBearRig(
  furMat: THREE.Material,
  darkMat: THREE.Material,
  trackGeo: TrackGeoFn,
): {
  root: THREE.Group;
  headPivot: THREE.Group;
  legs: THREE.Mesh[];
} {
  const root = new THREE.Group();
  const bodyGeo = buildAnatomicalLoft(
    [
      { z: -0.98, rx: 0.34, ry: 0.38, y: 0.88, flatBottom: 0.25 },
      { z: -0.45, rx: 0.56, ry: 0.62, y: 0.92, flatBottom: 0.3 },
      { z: 0.22, rx: 0.58, ry: 0.65, y: 0.94, flatBottom: 0.28 },
      { z: 0.72, rx: 0.46, ry: 0.52, y: 0.92, flatBottom: 0.2 },
      { z: 0.96, rx: 0.3, ry: 0.34, y: 0.94 },
    ],
    14,
    trackGeo,
  );
  const body = new THREE.Mesh(bodyGeo, furMat);
  body.castShadow = true;
  root.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.0, 0.96);
  const headGeo = buildAnatomicalLoft(
    [
      { z: -0.1, rx: 0.28, ry: 0.27, y: 0 },
      { z: 0.18, rx: 0.24, ry: 0.23, y: -0.02 },
      { z: 0.44, rx: 0.14, ry: 0.13, y: -0.06 },
      { z: 0.56, rx: 0.08, ry: 0.08, y: -0.07 },
    ],
    12,
    trackGeo,
  );
  headPivot.add(new THREE.Mesh(headGeo, furMat));

  const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.065, 0)), darkMat);
  nose.position.set(0, -0.06, 0.56);
  headPivot.add(nose);

  const earGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.07, 8));
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.rotation.x = Math.PI * 0.5;
    ear.position.set(sx * 0.2, 0.22, 0.05);
    headPivot.add(ear);
    const eye = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), darkMat);
    eye.position.set(sx * 0.14, 0.07, 0.29);
    headPivot.add(eye);
  }
  root.add(headPivot);

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.68, 10));
  legGeo.translate(0, -0.34, 0);
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of [
    [-0.32, 0.56],
    [0.32, 0.56],
    [-0.32, -0.58],
    [0.32, -0.58],
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 0.72, lz);
    root.add(leg);
    legs.push(leg);
  }

  return { root, headPivot, legs };
}

function buildPenguinRig(
  navyMat: THREE.Material,
  bellyMat: THREE.Material,
  beakMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();
  const bodyGeo = buildAnatomicalLoft(
    [
      { z: -0.02, rx: 0.24, ry: 0.14, y: 0.14 },
      { z: 0.04, rx: 0.25, ry: 0.26, y: 0.36 },
      { z: 0.05, rx: 0.19, ry: 0.22, y: 0.62 },
      { z: 0.06, rx: 0.16, ry: 0.17, y: 0.79 },
    ],
    12,
    trackGeo,
  );
  // Rotate so height aligns with Y smoothly (loft runs along Z, so build upright via Lathe)
  void bodyGeo;
  const lathePts = [
    new THREE.Vector2(0.02, 0.06),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.18, 0.56),
    new THREE.Vector2(0.14, 0.7),
    new THREE.Vector2(0.15, 0.8),
    new THREE.Vector2(0.04, 0.89),
    new THREE.Vector2(0.0, 0.91),
  ];
  const penguinGeo = trackGeo(new THREE.LatheGeometry(lathePts, 12));
  const body = new THREE.Mesh(penguinGeo, navyMat);
  g.add(body);

  const bellyGeo = trackGeo(new THREE.LatheGeometry(lathePts.map((p) => new THREE.Vector2(p.x * 0.82, p.y)), 10, -Math.PI * 0.38, Math.PI * 0.76));
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.z = 0.045;
  g.add(belly);

  const beakGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.18, 7));
  beakGeo.rotateX(Math.PI * 0.5);
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.position.set(0, 0.77, 0.2);
  g.add(beak);

  const flipperShape = new THREE.Shape();
  flipperShape.moveTo(0, 0);
  flipperShape.quadraticCurveTo(0.08, -0.18, 0.03, -0.38);
  flipperShape.quadraticCurveTo(-0.04, -0.2, 0, 0);
  const flipperGeo = trackGeo(new THREE.ExtrudeGeometry(flipperShape, { depth: 0.03, bevelEnabled: false }));
  for (const sx of [-1, 1]) {
    const flipper = new THREE.Mesh(flipperGeo, navyMat);
    flipper.position.set(sx * 0.21, 0.56, 0.02);
    flipper.rotation.y = sx * Math.PI * 0.5;
    flipper.rotation.z = sx * 0.22;
    g.add(flipper);
  }

  return g;
}

/**
 * Builds Pulau Gurun Sahara & Oasis:
 * - Sculpted golden Barchan sand dunes & wind-rippled terrain
 * - Crystal turquoise sunken Oasis lagoon with reeds, stepping stones & date palms
 * - Draped octagonal Bedouin silk pavilion, glowing lanterns & desert carpets
 * - Ancient carved Obelisk ruins & sculpted Sandstone Arch Mesa
 * - Animated dromedary camels & circling desert falcons
 */
export function buildSaharaDesertIslandRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): PolarDesertIslandRig {
  const group = new THREE.Group();
  const s = SAHARA_DESERT_ISLAND;

  const sandBumpTex = createDesertSandBumpTexture();
  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      ...(sandBumpTex ? { bumpMap: sandBumpTex, bumpScale: 0.18 } : {}),
    }),
  );

  const terrainGeo = trackGeo(
    buildRadialTerrainGeometry(s.cx, s.cz, 50, 84, (cx, cz, ringT, ang) => {
      const coastR = getSaharaIslandCoastRadiusAtAngle(ang);
      const r = ringT * (coastR + 4.4);
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const hit = getSaharaIslandHeightAndZoneAt(wx, wz, undefined, false);

      if (hit.y < -0.05) {
        _tmpColor.setHex(0xcab27c);
      } else if (hit.zone === 'oasis_water') {
        _tmpColor.setHex(0x28978d);
      } else if (hit.zone === 'oasis') {
        _tmpColor.setHex(hit.y > 1.72 ? 0x4b8f47 : 0xc7aa6b);
      } else if (hit.zone === 'mesa') {
        _tmpColor.setHex(0xba6e3e);
      } else if (hit.zone === 'camp' || hit.zone === 'ruins') {
        _tmpColor.setHex(0xdfba74);
      } else if (hit.y > 6.5) {
        _tmpColor.setHex(0xf3c670);
      } else {
        _tmpColor.setHex(0xe5b158);
      }
      return { wx, wz, y: hit.y, r: _tmpColor.r, g: _tmpColor.g, b: _tmpColor.b };
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);

  // Sculpted East Desert Timber Pier
  group.add(buildSculptedPier(s.pier, 0x9c6533, 0x6b3e1b, 0xfcd34d, 'ew', trackGeo, trackMat));

  // Oasis Lagoon Shimmering Water Mesh + Stepping Stones + Papyrus Reeds
  const oasisWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0d9488,
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.24,
      transparent: true,
      opacity: 0.82,
    }),
  );
  const oasisDiscGeo = trackGeo(new THREE.CircleGeometry(s.oasisPos.radius - 1.4, 32));
  oasisDiscGeo.rotateX(-Math.PI * 0.5);
  const oasisWaterMesh = new THREE.Mesh(oasisDiscGeo, oasisWaterMat);
  oasisWaterMesh.position.set(s.oasisPos.x, s.oasisPos.waterY, s.oasisPos.z);
  oasisWaterMesh.scale.set(1.06, 1, 0.92);
  group.add(oasisWaterMesh);

  const rippleRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x99f6e4,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  const oasisRipples: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 3; i++) {
    const rip = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.8 + i * 2.4, 2.02 + i * 2.4, 28)), rippleRingMat);
    rip.rotation.x = -Math.PI * 0.5;
    rip.position.set(s.oasisPos.x, s.oasisPos.waterY + 0.03, s.oasisPos.z);
    group.add(rip);
    oasisRipples.push({ mesh: rip, phase: i * 1.3 });
  }

  // Sculpted Stepping Stones & Shoreline Boulders around Oasis
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb0895c, roughness: 0.9 }));
  const reedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.78 }));
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.62, 0));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const rad = s.oasisPos.radius + 0.8 + (i % 3) * 0.7;
    const rx = s.oasisPos.x + Math.cos(a) * rad * 1.04;
    const rz = s.oasisPos.z + Math.sin(a) * rad * 0.92;
    const ry = getSaharaIslandHeightAndZoneAt(rx, rz, undefined, false).y;
    const rock = new THREE.Mesh(rockGeo, stoneMat);
    rock.position.set(rx, ry + 0.14, rz);
    rock.scale.set(1.1, 0.52, 0.92);
    rock.rotation.y = a;
    group.add(rock);

    const reedShape = new THREE.Shape();
    reedShape.moveTo(-0.08, 0);
    reedShape.quadraticCurveTo(0.06, 0.85, 0.14, 1.45);
    reedShape.quadraticCurveTo(0.02, 0.85, 0.08, 0);
    const reedGeo = trackGeo(new THREE.ExtrudeGeometry(reedShape, { depth: 0.03, bevelEnabled: false }));
    for (let r = 0; r < 2; r++) {
      const blade = new THREE.Mesh(reedGeo, reedMat);
      blade.position.set(rx + (r - 0.5) * 0.4, ry, rz + (r === 0 ? 0.3 : -0.3));
      blade.rotation.y = a + r * 0.8;
      group.add(blade);
    }
  }

  // 14 Lush Date Palms ringing the Sahara Oasis & Bedouin Camp
  const palmBarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.92 }));
  const palmFrondMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f8543, roughness: 0.72, side: THREE.DoubleSide }),
  );
  const dateFruitMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 }));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.15;
    const rad = s.oasisPos.radius + 2.1 + (i % 2) * 1.8;
    const px = s.oasisPos.x + Math.cos(a) * rad * 1.05;
    const pz = s.oasisPos.z + Math.sin(a) * rad * 0.92;
    const py = getSaharaIslandHeightAndZoneAt(px, pz, undefined, false).y;
    const palm = buildDatePalm(
      5.6 + (i % 4) * 1.1,
      Math.cos(a) * -1.1,
      Math.sin(a) * -1.1,
      palmBarkMat,
      palmFrondMat,
      dateFruitMat,
      trackGeo,
    );
    palm.position.set(px, py - 0.15, pz);
    group.add(palm);
  }

  // Draped Silk Bedouin Oasis Pavilion (campPos: -353, 407)
  const campY = getSaharaIslandHeightAndZoneAt(s.campPos.x + 2.4, s.campPos.z, undefined, false).y;
  const campGroup = new THREE.Group();
  campGroup.position.set(s.campPos.x + 2.4, campY, s.campPos.z);

  const silkCrimsonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.74, side: THREE.DoubleSide }),
  );
  const silkCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.76, side: THREE.DoubleSide }),
  );
  const carpetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.88 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3, metalness: 0.78 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    }),
  );

  // Draped octagonal Bedouin canopy via LatheGeometry
  const canopyPts = [
    new THREE.Vector2(3.65, 2.05),
    new THREE.Vector2(2.8, 2.55),
    new THREE.Vector2(1.5, 3.25),
    new THREE.Vector2(0.38, 4.15),
    new THREE.Vector2(0.0, 4.55),
  ];
  const canopyMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(canopyPts, 8)), silkCrimsonMat);
  canopyMesh.castShadow = true;
  campGroup.add(canopyMesh);

  const innerTrimPts = canopyPts.map((p) => new THREE.Vector2(p.x * 0.94, p.y - 0.08));
  campGroup.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(innerTrimPts, 8)), silkCreamMat));

  // Brass spire finial + octagonal woven carpet + 6 wooden tent poles + curved bolster cushions
  const finial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.14, 0.72, 8)), brassMat);
  finial.position.y = 4.78;
  campGroup.add(finial);

  const carpet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.9, 2.95, 0.08, 12)), carpetMat);
  carpet.position.y = 0.05;
  campGroup.add(carpet);

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.095, 2.35, 8));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const pole = new THREE.Mesh(poleGeo, palmBarkMat);
    pole.position.set(Math.cos(a) * 3.15, 1.15, Math.sin(a) * 3.15);
    campGroup.add(pole);

    if (i % 2 === 0) {
      const lamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), lanternGlowMat);
      lamp.position.set(Math.cos(a) * 2.85, 2.02, Math.sin(a) * 2.85);
      campGroup.add(lamp);
    }
  }
  const brassTeaUrn = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0),
          new THREE.Vector2(0.22, 0.04),
          new THREE.Vector2(0.28, 0.3),
          new THREE.Vector2(0.14, 0.58),
          new THREE.Vector2(0.2, 0.72),
          new THREE.Vector2(0.0, 0.8),
        ],
        12,
      ),
    ),
    brassMat,
  );
  brassTeaUrn.position.set(0.2, 0.09, 0.1);
  campGroup.add(brassTeaUrn);
  group.add(campGroup);

  // Sculpted Sandstone Arch (archPos: -408, 420) spanning open walkway
  const mesaStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb96839, roughness: 0.92 }));
  const archBaseY = getSaharaIslandHeightAndZoneAt(s.archPos.x, s.archPos.z, undefined, false).y;
  const archGroup = new THREE.Group();
  archGroup.position.set(s.archPos.x, archBaseY - 0.3, s.archPos.z);

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -4.1),
    new THREE.Vector3(0, 4.6, -3.5),
    new THREE.Vector3(0, 8.2, -1.6),
    new THREE.Vector3(0, 9.2, 0),
    new THREE.Vector3(0, 8.2, 1.6),
    new THREE.Vector3(0, 4.6, 3.5),
    new THREE.Vector3(0, 0, 4.1),
  ]);
  const archSpanGeo = trackGeo(new THREE.TubeGeometry(archCurve, 26, 1.38, 9, false));
  const archPosAttr = archSpanGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < archPosAttr.count; i++) {
    const px = archPosAttr.getX(i);
    const py = archPosAttr.getY(i);
    const pz = archPosAttr.getZ(i);
    const windNoise = 1 + 0.14 * Math.sin(py * 1.1 + pz * 0.7);
    archPosAttr.setX(i, px * windNoise);
  }
  archSpanGeo.computeVertexNormals();
  const archMesh = new THREE.Mesh(archSpanGeo, mesaStoneMat);
  archMesh.castShadow = true;
  archGroup.add(archMesh);
  group.add(archGroup);

  // Ancient Carved Desert Obelisk & Fluted Temple Ruins (ruinsPos: -386, 376)
  const sandstoneRuinsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6ae6f, roughness: 0.86 }));
  const ruinsY = getSaharaIslandHeightAndZoneAt(s.ruinsPos.x, s.ruinsPos.z, undefined, false).y;
  const ruinsGroup = new THREE.Group();
  ruinsGroup.position.set(s.ruinsPos.x, ruinsY, s.ruinsPos.z);

  const obeliskPts = [
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.36, 0.9),
    new THREE.Vector2(0.92, 1.25),
    new THREE.Vector2(0.62, 8.4),
    new THREE.Vector2(0.56, 8.6),
    new THREE.Vector2(0.0, 9.95),
  ];
  const obelisk = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(obeliskPts, 4)), sandstoneRuinsMat);
  obelisk.rotation.y = Math.PI * 0.25;
  obelisk.castShadow = true;
  ruinsGroup.add(obelisk);

  const pyramidion = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.6, 1.45, 4)), brassMat);
  pyramidion.position.y = 9.25;
  pyramidion.rotation.y = Math.PI * 0.25;
  ruinsGroup.add(pyramidion);

  // Surrounding weathered fluted columns
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 3.8, 12));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const hScale = i % 2 === 0 ? 1.0 : 0.62;
    const col = new THREE.Mesh(colGeo, sandstoneRuinsMat);
    col.position.set(Math.cos(a) * 5.2, 1.9 * hScale, Math.sin(a) * 5.2);
    col.scale.y = hScale;
    ruinsGroup.add(col);
  }
  group.add(ruinsGroup);

  // Desert Hoodoo Rock Formations around Dune Flanks
  const hoodooGeo = trackGeo(new THREE.DodecahedronGeometry(1.65, 1));
  const rockCoords: Array<[number, number, number]> = [
    [-412, 396, 1.4],
    [-418, 434, 1.8],
    [-354, 448, 1.25],
    [-392, 444, 1.35],
    [-364, 370, 1.15],
  ];
  for (const [rx, rz, sc] of rockCoords) {
    const ry = getSaharaIslandHeightAndZoneAt(rx, rz, undefined, false).y;
    const rock = new THREE.Mesh(hoodooGeo, mesaStoneMat);
    rock.position.set(rx, ry + sc * 0.85, rz);
    rock.scale.set(sc * 1.15, sc * 0.9, sc);
    rock.rotation.set(0.2, rx * 0.3, 0.15);
    group.add(rock);
  }

  // Animated Dromedary Camels patrolling Oasis & Camp
  const camelFurMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99352, roughness: 0.88 }));
  const camelDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x291c11, roughness: 0.85 }));
  const camelConfigs = [
    { cx: -368, cz: 394, rx: 6.5, rz: 4.5, speed: 0.22, phase: 0.0 },
    { cx: -362, cz: 423, rx: 5.2, rz: 6.2, speed: 0.18, phase: 2.1 },
    { cx: -395, cz: 408, rx: 4.5, rz: 5.5, speed: 0.2, phase: 4.2 },
  ];
  const camels = camelConfigs.map((cfg) => {
    const rig = buildDromedaryCamelRig(camelFurMat, camelDarkMat, silkCrimsonMat, trackGeo);
    group.add(rig.root);
    return { ...cfg, ...rig };
  });

  // Animated Soaring Desert Falcons high over Dunes & Oasis
  const falconMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72, side: THREE.DoubleSide }),
  );
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.45, 0.22, 0.95, 0.04);
  wingShape.lineTo(0.32, -0.22);
  wingShape.closePath();
  const falconWingGeo = trackGeo(new THREE.ExtrudeGeometry(wingShape, { depth: 0.025, bevelEnabled: false }));
  const falcons: Array<{ pivot: THREE.Group; phase: number; speed: number; radius: number }> = [];
  for (let i = 0; i < 3; i++) {
    const fPivot = new THREE.Group();
    const body = new THREE.Mesh(
      buildAnatomicalLoft(
        [
          { z: -0.25, rx: 0.05, ry: 0.05 },
          { z: 0.0, rx: 0.09, ry: 0.08 },
          { z: 0.24, rx: 0.04, ry: 0.04 },
        ],
        8,
        trackGeo,
      ),
      falconMat,
    );
    fPivot.add(body);
    const wingR = new THREE.Mesh(falconWingGeo, falconMat);
    wingR.rotation.x = Math.PI * 0.5;
    const wingL = new THREE.Mesh(falconWingGeo, falconMat);
    wingL.rotation.x = Math.PI * 0.5;
    wingL.scale.x = -1;
    fPivot.add(wingR, wingL);
    group.add(fPivot);
    falcons.push({ pivot: fPivot, phase: i * 2.1, speed: 0.34 + i * 0.06, radius: 14 + i * 5 });
  }

  return {
    group,
    update: (elapsed, activeOnSurface = true) => {
      group.visible = activeOnSurface;
      if (!activeOnSurface) return;

      for (const rip of oasisRipples) {
        const p = (elapsed * 0.45 + rip.phase) % 1;
        const sc = 0.75 + p * 0.75;
        rip.mesh.scale.set(sc * 1.05, sc * 0.92, 1);
      }

      for (const c of camels) {
        const ang = elapsed * c.speed + c.phase;
        const px = c.cx + Math.cos(ang) * c.rx;
        const pz = c.cz + Math.sin(ang) * c.rz;
        const nx = c.cx + Math.cos(ang + 0.05) * c.rx;
        const nz = c.cz + Math.sin(ang + 0.05) * c.rz;
        const groundY = getSaharaIslandHeightAndZoneAt(px, pz, undefined, false).y;
        c.root.position.set(px, groundY - 0.04, pz);
        c.root.rotation.y = Math.atan2(nx - px, nz - pz);

        const stride = elapsed * 3.4 + c.phase * 2;
        c.legs[0].rotation.x = Math.sin(stride) * 0.32;
        c.legs[1].rotation.x = -Math.sin(stride) * 0.32;
        c.legs[2].rotation.x = -Math.sin(stride) * 0.28;
        c.legs[3].rotation.x = Math.sin(stride) * 0.28;
        c.neckPivot.rotation.x = Math.sin(elapsed * 1.4 + c.phase) * 0.08;
      }

      for (const f of falcons) {
        const a = elapsed * f.speed + f.phase;
        const fx = s.cx + Math.cos(a) * f.radius;
        const fz = s.cz + Math.sin(a) * f.radius;
        const fy = 18.5 + Math.sin(elapsed * 1.1 + f.phase) * 2.1;
        f.pivot.position.set(fx, fy, fz);
        f.pivot.rotation.y = -a;
        f.pivot.rotation.z = 0.24;
      }
    },
    dispose: () => {
      sandBumpTex?.dispose();
    },
  };
}

/**
 * Builds Pulau Kutub Utara (Salju & Aurora):
 * - Glacial peak terrain, faceted translucent blue icebergs & floating ice floes
 * - 3 sculpted ribbed Igloos around a glowing Arctic hearth
 * - Nordic Aurora Research Lodge cabin with snow-laden gable roof
 * - Frozen Crystal Ice Pond & frosted evergreen Arctic pines
 * - Undulating glowing Aurora Borealis curtains & falling snow particles
 * - Animated roaming Polar Bears & waddling Penguins
 */
export function buildArcticPolarIslandRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): PolarDesertIslandRig {
  const group = new THREE.Group();
  const a = ARCTIC_POLAR_ISLAND;

  const snowTex = createSnowFrostTexture();
  const auroraTex = createAuroraRibbonTexture();
  const flakeTex = createSnowflakeSpriteTexture();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.06,
      ...(snowTex ? { bumpMap: snowTex, bumpScale: 0.1 } : {}),
    }),
  );

  const terrainGeo = trackGeo(
    buildRadialTerrainGeometry(a.cx, a.cz, 50, 84, (cx, cz, ringT, ang) => {
      const coastR = getArcticIslandCoastRadiusAtAngle(ang);
      const r = ringT * (coastR + 4.4);
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const hit = getArcticIslandHeightAndZoneAt(wx, wz, undefined, false);

      if (hit.y < -0.05) {
        _tmpColor.setHex(0x67b8de);
      } else if (hit.zone === 'frozen_pond') {
        _tmpColor.setHex(0x88d4f5);
      } else if (hit.zone === 'shore_ice') {
        _tmpColor.setHex(0xd6eefc);
      } else if (hit.zone === 'glacier_peak') {
        _tmpColor.setHex(hit.y > 14.5 ? 0xf8fcff : 0xbddbf4);
      } else {
        _tmpColor.setHex(0xf1f7fd);
      }
      return { wx, wz, y: hit.y, r: _tmpColor.r, g: _tmpColor.g, b: _tmpColor.b };
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);

  // South Frosted Timber & Brass Pier
  group.add(buildSculptedPier(a.pier, 0x5c4738, 0x3b2f26, 0x7dd3fc, 'ns', trackGeo, trackMat));

  // Frozen Crystal Ice Pond (icePondPos: 189, -456)
  const icePondMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.1,
      metalness: 0.42,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const pondGeo = trackGeo(new THREE.CircleGeometry(a.icePondPos.radius - 0.5, 32));
  pondGeo.rotateX(-Math.PI * 0.5);
  const pondMesh = new THREE.Mesh(pondGeo, icePondMat);
  pondMesh.position.set(a.icePondPos.x, a.icePondPos.iceY + 0.04, a.icePondPos.z);
  pondMesh.scale.set(1.08, 1, 0.92);
  group.add(pondMesh);

  // Sculpted Translucent Ice Materials
  const glacierIceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0369a1,
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86,
      flatShading: true,
    }),
  );
  const snowIceBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f2fc,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  const warmHearthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfdba74,
      emissive: 0xf97316,
      emissiveIntensity: 1.85,
      roughness: 0.35,
    }),
  );

  // 3 Sculpted Ribbed Igloos around Central Village Firepit (iglooVillagePos: 139, -456)
  const ig = a.iglooVillagePos;
  const iglooY = getArcticIslandHeightAndZoneAt(ig.x, ig.z, undefined, false).y;
  const iglooSpecs = [
    { x: ig.x - 6.0, z: ig.z, yaw: Math.PI * 0.5 },
    { x: ig.x, z: ig.z - 6.2, yaw: 0 },
    { x: ig.x, z: ig.z + 6.1, yaw: Math.PI },
  ];
  // Lathe profile with carved block grooves
  const iglooProfile: THREE.Vector2[] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    const phi = t * Math.PI * 0.5;
    const groove = 1 - 0.045 * Math.pow(Math.sin(t * Math.PI * 6), 2);
    iglooProfile.push(new THREE.Vector2(Math.cos(phi) * 2.25 * groove, Math.sin(phi) * 2.15));
  }
  const iglooDomeGeo = trackGeo(new THREE.LatheGeometry(iglooProfile, 16));
  const tunnelShape = new THREE.Shape();
  tunnelShape.absarc(0, 0.1, 0.78, 0, Math.PI, false);
  tunnelShape.lineTo(-0.78, -0.05);
  tunnelShape.lineTo(0.78, -0.05);
  tunnelShape.closePath();
  const iglooTunnelGeo = trackGeo(
    new THREE.ExtrudeGeometry(tunnelShape, { depth: 1.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }),
  );

  for (const spec of iglooSpecs) {
    const igloo = new THREE.Group();
    igloo.position.set(spec.x, iglooY, spec.z);
    igloo.rotation.y = spec.yaw;
    const dome = new THREE.Mesh(iglooDomeGeo, snowIceBlockMat);
    dome.castShadow = true;
    igloo.add(dome);
    const tunnel = new THREE.Mesh(iglooTunnelGeo, snowIceBlockMat);
    tunnel.position.set(0, 0, 1.55);
    igloo.add(tunnel);
    const glowDoor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.56, 12, 0, Math.PI)), warmHearthMat);
    glowDoor.position.set(0, 0.12, 2.82);
    igloo.add(glowDoor);
    group.add(igloo);
  }

  // Central Village Hearth Firepit with crossed firewood & multi-tongue glowing flame
  const hearth = new THREE.Group();
  hearth.position.set(ig.x, iglooY, ig.z);
  const stoneGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
  for (let i = 0; i < 8; i++) {
    const sa = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, stoneMat);
    st.position.set(Math.cos(sa) * 0.78, 0.14, Math.sin(sa) * 0.78);
    hearth.add(st);
  }
  const logMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.9 }));
  const logGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 6));
  for (let l = 0; l < 3; l++) {
    const logMesh = new THREE.Mesh(logGeo, logMat);
    logMesh.position.y = 0.16;
    logMesh.rotation.z = Math.PI * 0.44;
    logMesh.rotation.y = (l / 3) * Math.PI;
    hearth.add(logMesh);
  }
  const flameMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 1.15, 7)), warmHearthMat);
  flameMesh.position.y = 0.62;
  const innerFlameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 2.2, roughness: 0.2 }),
  );
  const innerFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.75, 6)), innerFlameMat);
  innerFlame.position.y = 0.52;
  hearth.add(flameMesh, innerFlame);
  group.add(hearth);

  // Nordic Aurora Research Lodge Cabin (outpostPos: 165, -432, collider z: -440.8..-435.2)
  const lodgeY = getArcticIslandHeightAndZoneAt(a.outpostPos.x, a.outpostPos.z, undefined, false).y;
  const lodgeGroup = new THREE.Group();
  lodgeGroup.position.set(a.outpostPos.x, lodgeY, a.outpostPos.z - 6.0);

  const timberCabinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6d3b22, roughness: 0.84 }));
  const windowGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.2 }),
  );
  // Steeply pitched A-Frame Nordic Lodge profile via ExtrudeGeometry (non-boxy cabin silhouette!)
  const aframeShape = new THREE.Shape();
  aframeShape.moveTo(-4.1, 0);
  aframeShape.lineTo(4.1, 0);
  aframeShape.lineTo(3.4, 2.2);
  aframeShape.lineTo(0, 5.8);
  aframeShape.lineTo(-3.4, 2.2);
  aframeShape.closePath();
  const cabinBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(aframeShape, { depth: 5.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1 }),
  );
  cabinBodyGeo.translate(0, 0, -2.6);
  const cabinMesh = new THREE.Mesh(cabinBodyGeo, timberCabinMat);
  cabinMesh.castShadow = true;
  lodgeGroup.add(cabinMesh);

  // Thick draped snow roof overhang
  const snowRoofShape = new THREE.Shape();
  snowRoofShape.moveTo(-4.6, 1.9);
  snowRoofShape.lineTo(-3.7, 2.25);
  snowRoofShape.lineTo(0, 6.25);
  snowRoofShape.lineTo(3.7, 2.25);
  snowRoofShape.lineTo(4.6, 1.9);
  snowRoofShape.lineTo(3.9, 2.65);
  snowRoofShape.lineTo(0, 6.65);
  snowRoofShape.lineTo(-3.9, 2.65);
  snowRoofShape.closePath();
  const snowRoofGeo = trackGeo(new THREE.ExtrudeGeometry(snowRoofShape, { depth: 6.0, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15 }));
  snowRoofGeo.translate(0, 0, -3.0);
  lodgeGroup.add(new THREE.Mesh(snowRoofGeo, snowIceBlockMat));

  // Glowing front panoramic triangular window & timber chimney
  const frontGlassShape = new THREE.Shape();
  frontGlassShape.moveTo(-1.45, 0.6);
  frontGlassShape.lineTo(1.45, 0.6);
  frontGlassShape.lineTo(0, 3.6);
  frontGlassShape.closePath();
  const frontGlass = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(frontGlassShape)), windowGlowMat);
  frontGlass.position.set(0, 0, 2.74);
  lodgeGroup.add(frontGlass);

  const chimney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 2.4, 8)), snowIceBlockMat);
  chimney.position.set(1.85, 4.9, -0.8);
  lodgeGroup.add(chimney);
  group.add(lodgeGroup);

  // Glacial Ice Arch (iceArchPos: 199, -488)
  const archY = getArcticIslandHeightAndZoneAt(a.iceArchPos.x, a.iceArchPos.z, undefined, false).y;
  const iceArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(a.iceArchPos.x - 3.7, archY - 0.3, a.iceArchPos.z),
    new THREE.Vector3(a.iceArchPos.x - 2.9, archY + 4.4, a.iceArchPos.z),
    new THREE.Vector3(a.iceArchPos.x, archY + 7.6, a.iceArchPos.z),
    new THREE.Vector3(a.iceArchPos.x + 2.9, archY + 4.4, a.iceArchPos.z),
    new THREE.Vector3(a.iceArchPos.x + 3.7, archY - 0.3, a.iceArchPos.z),
  ]);
  const iceArchMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(iceArchCurve, 22, 1.08, 6, false)), glacierIceMat);
  group.add(iceArchMesh);

  // Towering Glacial Iceberg Crystal Spires + Floating Offshore Icebergs
  const spireGeo = trackGeo(new THREE.ConeGeometry(2.1, 8.2, 6));
  const spireCoords: Array<[number, number, number]> = [
    [156, -504, 1.3],
    [172, -504, 1.45],
    [164, -511, 1.6],
    [125, -486, 1.1],
    [206, -484, 1.15],
  ];
  for (const [sx, sz, sc] of spireCoords) {
    const sy = getArcticIslandHeightAndZoneAt(sx, sz, undefined, false).y;
    const spire = new THREE.Mesh(spireGeo, glacierIceMat);
    spire.position.set(sx, sy + 2.4 * sc, sz);
    spire.scale.set(sc, sc, sc * 0.9);
    spire.rotation.set(0.08, sx * 0.4, -0.06);
    group.add(spire);
  }

  const icebergGeo = trackGeo(new THREE.DodecahedronGeometry(3.4, 0));
  const floatingIcebergs: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI * 0.85 + (i / 5) * Math.PI * 1.45;
    const r = a.radius + 16 + (i % 2) * 8;
    const bx = a.cx + Math.cos(ang) * r;
    const bz = a.cz + Math.sin(ang) * r;
    const ice = new THREE.Mesh(icebergGeo, glacierIceMat);
    ice.position.set(bx, 0.35, bz);
    ice.scale.set(1.3 + (i % 3) * 0.35, 0.85 + (i % 2) * 0.45, 1.1);
    ice.rotation.y = i * 0.9;
    group.add(ice);
    floatingIcebergs.push({ mesh: ice, baseY: 0.35, phase: i * 1.1 });
  }

  // 20 Frosted Arctic Conifer Pine Trees (tiered Lathe foliage with snow caps)
  const pineTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.9 }));
  const pineNeedleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.82 }));
  const snowCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const tierPts = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(1.45, 0.25),
    new THREE.Vector2(0.95, 1.1),
    new THREE.Vector2(0.0, 1.65),
  ];
  const pineTierGeo = trackGeo(new THREE.LatheGeometry(tierPts, 9));
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 2.0, 7));
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + 0.25;
    const rad = 26 + (i % 3) * 9.5;
    const tx = a.cx + Math.cos(ang) * rad;
    const tz = a.cz + Math.sin(ang) * rad;
    // Keep clear of pond, igloos, outpost, pier corridor
    if (
      Math.hypot(tx - a.icePondPos.x, tz - a.icePondPos.z) < a.icePondPos.radius + 3.2 ||
      Math.hypot(tx - ig.x, tz - ig.z) < 12.0 ||
      Math.hypot(tx - a.outpostPos.x, tz - a.outpostPos.z) < 11.0 ||
      (tz > a.cz + 22 && Math.abs(tx - a.cx) < 8)
    ) {
      continue;
    }
    const ty = getArcticIslandHeightAndZoneAt(tx, tz, undefined, false).y;
    if (ty < 0.8) continue;

    const tree = new THREE.Group();
    tree.position.set(tx, ty - 0.1, tz);
    const trunk = new THREE.Mesh(trunkGeo, pineTrunkMat);
    trunk.position.y = 1.0;
    tree.add(trunk);
    for (let t = 0; t < 3; t++) {
      const tier = new THREE.Mesh(pineTierGeo, pineNeedleMat);
      tier.position.y = 1.45 + t * 1.12;
      const sc = 1.0 - t * 0.24;
      tier.scale.set(sc, sc * 1.05, sc);
      tree.add(tier);
      const cap = new THREE.Mesh(pineTierGeo, snowCapMat);
      cap.position.y = 1.62 + t * 1.12;
      cap.scale.set(sc * 0.88, sc * 0.72, sc * 0.88);
      tree.add(cap);
    }
    group.add(tree);
  }

  // Sweeping Undulating Aurora Borealis Sky Curtains framed visibly above the Glacial Peak
  const auroraMat = trackMat(
    new THREE.MeshBasicMaterial({
      ...(auroraTex ? { map: auroraTex } : {}),
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const auroraCurtains: Array<{ mesh: THREE.Mesh; baseX: Float32Array; baseZ: Float32Array; phase: number }> = [];
  for (let c = 0; c < 3; c++) {
    const segs = 36;
    const plane = trackGeo(new THREE.PlaneGeometry(86 - c * 10, 16, segs, 4));
    const pos = plane.getAttribute('position') as THREE.BufferAttribute;
    const baseX = new Float32Array(pos.count);
    const baseZ = new Float32Array(pos.count);
    for (let vi = 0; vi < pos.count; vi++) {
      const px = pos.getX(vi);
      const wave = Math.sin(px * 0.075 + c * 1.4) * 9.5 + Math.cos(px * 0.04) * 5.0;
      pos.setZ(vi, wave);
      baseX[vi] = px;
      baseZ[vi] = wave;
    }
    plane.computeVertexNormals();
    const curtain = new THREE.Mesh(plane, auroraMat);
    curtain.position.set(a.cx + (c - 1) * 14, 26 + c * 3.0, a.cz - 28 + c * 10);
    curtain.rotation.y = (c - 1) * 0.28;
    group.add(curtain);
    auroraCurtains.push({ mesh: curtain, baseX, baseZ, phase: c * 1.9 });
  }

  // Gentle Falling Snow Particle Cloud (lightweight 220 points)
  const snowCount = 220;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSpeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    const ang = seededNoise(i, 1.2) * Math.PI * 2;
    const rad = Math.sqrt(seededNoise(i, 2.3)) * 58;
    snowPositions[i * 3] = a.cx + Math.cos(ang) * rad;
    snowPositions[i * 3 + 1] = 2 + seededNoise(i, 3.4) * 24;
    snowPositions[i * 3 + 2] = a.cz + Math.sin(ang) * rad;
    snowSpeeds[i] = 1.6 + seededNoise(i, 4.5) * 1.8;
  }
  const snowGeo = trackGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPointsMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.65,
      ...(flakeTex ? { map: flakeTex } : {}),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      color: 0xf0f9ff,
    }),
  );
  const snowCloud = new THREE.Points(snowGeo, snowPointsMat);
  group.add(snowCloud);

  // Animated Polar Bears & Waddling Emperor Penguins
  const bearMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 }));
  const darkFeatureMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
  const penguinNavyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 }));
  const penguinBeakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));

  const bears = [
    { cx: 148, cz: -482, rx: 7.5, rz: 5.5, speed: 0.2, phase: 0.0 },
    { cx: 186, cz: -430, rx: 6.0, rz: 4.8, speed: 0.23, phase: 2.2 },
    { cx: 126, cz: -440, rx: 5.0, rz: 6.0, speed: 0.19, phase: 4.1 },
  ].map((cfg) => {
    const rig = buildPolarBearRig(bearMat, darkFeatureMat, trackGeo);
    group.add(rig.root);
    return { ...cfg, ...rig };
  });

  const penguins = [0, 1, 2, 3, 4, 5].map((i) => {
    const rig = buildPenguinRig(penguinNavyMat, snowCapMat, penguinBeakMat, trackGeo);
    group.add(rig);
    return {
      mesh: rig,
      cx: a.icePondPos.x + (i % 3 - 1) * 4.5,
      cz: a.icePondPos.z + (Math.floor(i / 3) - 0.5) * 4.5,
      rx: 2.4 + (i % 2) * 1.4,
      rz: 2.0 + (i % 3) * 0.9,
      speed: 0.45 + (i % 3) * 0.12,
      phase: i * 1.15,
    };
  });

  let lastSnowTime = 0;

  return {
    group,
    update: (elapsed, activeOnSurface = true) => {
      group.visible = activeOnSurface;
      if (!activeOnSurface) return;

      // Flicker Igloo Village campfire flame
      flameMesh.scale.set(
        1 + Math.sin(elapsed * 9.5) * 0.12,
        1 + Math.cos(elapsed * 12.2) * 0.16,
        1 + Math.sin(elapsed * 8.1) * 0.12,
      );

      // Gentle floating Arctic pack icebergs
      for (const ice of floatingIcebergs) {
        ice.mesh.position.y = ice.baseY + Math.sin(elapsed * 1.05 + ice.phase) * 0.18;
      }

      // Shimmering Aurora Borealis wave curtains
      if (auroraTex) {
        auroraTex.offset.x = (elapsed * 0.03) % 1;
      }
      for (const cur of auroraCurtains) {
        const pos = cur.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let vi = 0; vi < pos.count; vi++) {
          pos.setZ(vi, cur.baseZ[vi] + Math.sin(elapsed * 0.85 + cur.baseX[vi] * 0.09 + cur.phase) * 2.2);
        }
        pos.needsUpdate = true;
      }

      // Falling snow drift
      const dt = Math.min(0.08, Math.max(0.008, elapsed - lastSnowTime || 0.016));
      lastSnowTime = elapsed;
      const sPos = snowGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let ny = sPos.getY(i) - snowSpeeds[i] * dt;
        let nx = sPos.getX(i) + Math.sin(elapsed * 0.9 + i) * 0.015;
        if (ny < 1.2) {
          ny = 25;
          const ang = seededNoise(i + Math.floor(elapsed), 5.1) * Math.PI * 2;
          const rad = Math.sqrt(seededNoise(i + Math.floor(elapsed), 6.2)) * 58;
          nx = a.cx + Math.cos(ang) * rad;
          sPos.setZ(i, a.cz + Math.sin(ang) * rad);
        }
        sPos.setX(i, nx);
        sPos.setY(i, ny);
      }
      sPos.needsUpdate = true;

      // Polar bear patrols
      for (const b of bears) {
        const ang = elapsed * b.speed + b.phase;
        const px = b.cx + Math.cos(ang) * b.rx;
        const pz = b.cz + Math.sin(ang) * b.rz;
        const nx = b.cx + Math.cos(ang + 0.05) * b.rx;
        const nz = b.cz + Math.sin(ang + 0.05) * b.rz;
        const gy = getArcticIslandHeightAndZoneAt(px, pz, undefined, false).y;
        b.root.position.set(px, gy - 0.03, pz);
        b.root.rotation.y = Math.atan2(nx - px, nz - pz);

        const stride = elapsed * 3.1 + b.phase;
        b.legs[0].rotation.x = Math.sin(stride) * 0.3;
        b.legs[1].rotation.x = -Math.sin(stride) * 0.3;
        b.legs[2].rotation.x = -Math.sin(stride) * 0.28;
        b.legs[3].rotation.x = Math.sin(stride) * 0.28;
        b.headPivot.rotation.y = Math.sin(elapsed * 1.1 + b.phase) * 0.16;
      }

      // Waddling penguins on frozen ice pond
      for (const p of penguins) {
        const ang = elapsed * p.speed + p.phase;
        const px = p.cx + Math.cos(ang) * p.rx;
        const pz = p.cz + Math.sin(ang) * p.rz;
        const nx = p.cx + Math.cos(ang + 0.06) * p.rx;
        const nz = p.cz + Math.sin(ang + 0.06) * p.rz;
        const gy = getArcticIslandHeightAndZoneAt(px, pz, undefined, false).y;
        p.mesh.position.set(px, gy + 0.03, pz);
        p.mesh.rotation.y = Math.atan2(nx - px, nz - pz);
        p.mesh.rotation.z = Math.sin(elapsed * 6.5 + p.phase) * 0.14;
      }
    },
    dispose: () => {
      snowTex?.dispose();
      auroraTex?.dispose();
      flakeTex?.dispose();
    },
  };
}
