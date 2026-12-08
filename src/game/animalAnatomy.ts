import * as THREE from 'three';

export interface LoftSection {
  z: number;
  rx: number;
  ry: number;
  y?: number;
  /** Flattens underside slightly (0 = ellipse, 0.35 = flat-bellied quadruped/reptile) */
  flatBottom?: number;
  /** Narrows upper ridge softly (0 = smooth dome, 0.3 = dorsal crest) */
  pinchTop?: number;
}

/**
 * Generates an organic closed lofted 3D body along the Z axis (+Z nose/anterior, -Z tail/posterior)
 * with anatomically contoured cross-sections (never boxy, never purely spherical).
 */
export function buildAnatomicalLoft(
  sections: LoftSection[],
  radialSegments = 14,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const safeSections = sections.length >= 2 ? sections : [
    { z: -0.5, rx: 0.2, ry: 0.2, y: 0 },
    { z: 0.5, rx: 0.2, ry: 0.2, y: 0 },
  ];
  const ringVerts = Math.max(8, radialSegments);
  const cols = ringVerts + 1;
  const rows = safeSections.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const s = safeSections[r];
    const cy = s.y ?? 0;
    const flatB = s.flatBottom ?? 0;
    const pinchT = s.pinchTop ?? 0;
    const vCoord = r / (rows - 1);

    for (let c = 0; c < cols; c++) {
      const uCoord = c / ringVerts;
      const theta = uCoord * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let px = cosT * s.rx;
      let py = sinT * s.ry;

      if (sinT < 0 && flatB > 0) {
        py *= 1 - flatB * (-sinT);
      }
      if (sinT > 0 && pinchT > 0) {
        px *= 1 - pinchT * sinT;
      }

      positions.push(px, cy + py, s.z);
      uvs.push(uCoord, vCoord);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < ringVerts; c++) {
      const a = r * cols + c;
      const b = r * cols + c + 1;
      const d = (r + 1) * cols + c;
      const e = (r + 1) * cols + c + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  // Cap posterior (-Z) and anterior (+Z) cleanly at centroids
  const backCenterIdx = positions.length / 3;
  const sBack = safeSections[0];
  positions.push(0, sBack.y ?? 0, sBack.z - Math.max(0.012, (sBack.rx + sBack.ry) * 0.12));
  uvs.push(0.5, 0);
  for (let c = 0; c < ringVerts; c++) {
    indices.push(backCenterIdx, c, c + 1);
  }

  const frontCenterIdx = positions.length / 3;
  const sFront = safeSections[rows - 1];
  const frontRingStart = (rows - 1) * cols;
  positions.push(0, sFront.y ?? 0, sFront.z + Math.max(0.012, (sFront.rx + sFront.ry) * 0.12));
  uvs.push(0.5, 1);
  for (let c = 0; c < ringVerts; c++) {
    indices.push(frontCenterIdx, frontRingStart + c + 1, frontRingStart + c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo ? trackGeo(geo) : geo;
}

/**
 * Builds a tapered anatomical curve along 3D control points with independently varying radii
 * (for necks, elephant trunks, tusks, curved horns, antlers, reptiles, and tails).
 */
export function buildCurvedTubePart(
  controlPoints: Array<[number, number, number]>,
  radiusAtT: (t: number) => number,
  tubularSegments = 14,
  radialSegments = 10,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const cols = radialSegments + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = Math.max(0.005, radiusAtT(t));

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const vx = pt.x + r * (cosT * N.x + sinT * B.x);
      const vy = pt.y + r * (cosT * N.y + sinT * B.y);
      const vz = pt.z + r * (cosT * N.z + sinT * B.z);
      positions.push(vx, vy, vz);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + j + 1;
      const d = i * cols + j + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Cap both ends cleanly
  const startCenterIdx = positions.length / 3;
  const p0 = curve.getPointAt(0);
  positions.push(p0.x, p0.y, p0.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
  }

  const endCenterIdx = positions.length / 3;
  const p1 = curve.getPointAt(1);
  const endRing = tubularSegments * cols;
  positions.push(p1.x, p1.y, p1.z);
  uvs.push(0.5, 1);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(endCenterIdx, endRing + j, endRing + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return trackGeo ? trackGeo(geo) : geo;
}

/**
 * Extrudes a smooth beveled 2D organic silhouette (fins, flukes, flippers, ears, wings, fan tails).
 */
export function buildExtrudedOrganicShape(
  points2D: Array<[number, number]>,
  thickness: number,
  bevelSize = 0.02,
  useSpline = true,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points2D[0][0], points2D[0][1]);
  if (useSpline && points2D.length >= 3) {
    shape.splineThru(points2D.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
    shape.closePath();
  } else {
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i][0], points2D[i][1]);
    }
    shape.closePath();
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, thickness),
    bevelEnabled: bevelSize > 0.002,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return trackGeo ? trackGeo(geo) : geo;
}

/**
 * Builds a smooth LatheGeometry teardrop / rounded dome (carapace, bell umbrella, eye lens)
 * without using SphereGeometry.
 */
export function buildOrganicLatheDome(
  rx: number,
  ry: number,
  rz: number,
  segments = 14,
  bottomFlatness = 0.15,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI - Math.PI * 0.5; // -PI/2 to PI/2
    const radius = Math.max(0, Math.cos(a)) * rx;
    let y = Math.sin(a) * ry;
    if (y < 0) y *= 1 - bottomFlatness;
    pts.push(new THREE.Vector2(radius, y));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  if (Math.abs(rz - rx) > 1e-4) {
    geo.scale(1, 1, rz / Math.max(0.001, rx));
  }
  geo.computeVertexNormals();
  return trackGeo ? trackGeo(geo) : geo;
}

/**
 * Creates a tapered anatomical limb segment pivoted at top (y = 0 down to -length).
 */
export function buildTaperedLimb(
  topRadius: number,
  bottomRadius: number,
  length: number,
  radialSegments = 10,
  trackGeo?: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, length, radialSegments);
  geo.translate(0, -length * 0.5, 0);
  return trackGeo ? trackGeo(geo) : geo;
}

/**
 * Adds a sculpted glossy eye pair (eyeball sclera + forward pupil lens) to an animal head group.
 */
export function addSculptedEyePair(
  headParent: THREE.Object3D,
  xSpread: number,
  yPos: number,
  zPos: number,
  eyeRadius: number,
  scleraMat: THREE.Material,
  pupilMat: THREE.Material,
  eyeGeo: THREE.BufferGeometry,
  pupilGeo: THREE.BufferGeometry,
  outwardTiltY = 0.22,
): void {
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(eyeGeo, scleraMat);
    eye.position.set(side * xSpread, yPos, zPos);
    eye.scale.setScalar(eyeRadius);
    eye.rotation.y = side * outwardTiltY;

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(side * 0.22, 0, 0.68);
    pupil.scale.set(0.55, 0.62, 0.48);
    eye.add(pupil);

    headParent.add(eye);
  }
}
