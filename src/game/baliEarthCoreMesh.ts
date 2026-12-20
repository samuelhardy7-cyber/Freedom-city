import * as THREE from 'three';
import {
  EARTH_CORE_CULTURAL_DANCERS,
  EARTH_CORE_HARMONY_TOWER,
  EARTH_CORE_NUSANTARA_BOUNDS,
  EARTH_CORE_PAVILIONS,
  type EarthCoreCulturalPavilionSpec,
} from './baliEarthCore.ts';
import { getBaliIslandHeightAndZoneAt } from './islandExpansion.ts';

export interface BaliEarthCoreRig {
  surfaceGroup: THREE.Group;
  cavernGroup: THREE.Group;
  update: (elapsed: number, activeInCore: boolean, activeOnSurface?: boolean) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function seededNoise(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createPlaqueTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  bgHex = '#1c120d',
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 132);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 25px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 48, 468);

  ctx.fillStyle = '#fef3c7';
  ctx.font = '600 16px Inter, system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 96, 468);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCurvedTubeGeo(
  points: Array<[number, number, number]>,
  radiusAtT: (t: number) => number,
  tubularSegs = 12,
  radialSegs = 7,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const center = new THREE.Vector3();
  const vert = new THREE.Vector3();
  const ringStride = radialSegs + 1;
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, center);
    const r = radiusAtT(t);
    for (let j = 0; j < ringStride; j++) {
      const idx = i * ringStride + j;
      vert.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, vert.x, vert.y, vert.z);
    }
  }
  geo.computeVertexNormals();
  return trackGeo(geo);
}

function makeLatheProfileGeo(
  profile: Array<[number, number]>,
  segments = 16,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return trackGeo(new THREE.LatheGeometry(pts, segments));
}

function makeExtrudedShapeGeo(
  points: Array<[number, number]>,
  depth: number,
  bevelThickness = 0.04,
  bevelSize = 0.04,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  return trackGeo(geo);
}

function buildGarudaWingShapeGeo(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(1.2, 0.9, 2.75, 1.35);
  shape.lineTo(3.15, 0.92);
  shape.lineTo(2.45, 0.72);
  shape.lineTo(2.82, 0.42);
  shape.lineTo(2.15, 0.28);
  shape.lineTo(2.4, 0.02);
  shape.lineTo(1.68, -0.1);
  shape.lineTo(1.85, -0.34);
  shape.quadraticCurveTo(0.85, -0.35, 0, -0.15);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.06);
  return trackGeo(geo);
}

function buildGununganShapeGeo(
  scaleX: number,
  scaleY: number,
  depth: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.55 * scaleX, 0);
  shape.lineTo(0.55 * scaleX, 0);
  shape.quadraticCurveTo(0.82 * scaleX, 0.42 * scaleY, 0.46 * scaleX, 0.95 * scaleY);
  shape.quadraticCurveTo(0.18 * scaleX, 1.35 * scaleY, 0, 1.55 * scaleY);
  shape.quadraticCurveTo(-0.18 * scaleX, 1.35 * scaleY, -0.46 * scaleX, 0.95 * scaleY);
  shape.quadraticCurveTo(-0.82 * scaleX, 0.42 * scaleY, -0.55 * scaleX, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return trackGeo(geo);
}

function buildCandiBentarHalfGeo(
  width: number,
  height: number,
  depth: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.BufferGeometry {
  // Split temple silhouette: flat inner face on X=0, stepped outer carved ledges on +X
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(width, 0);
  shape.lineTo(width * 0.95, height * 0.18);
  shape.lineTo(width * 0.78, height * 0.22);
  shape.lineTo(width * 0.86, height * 0.42);
  shape.lineTo(width * 0.62, height * 0.48);
  shape.lineTo(width * 0.7, height * 0.68);
  shape.lineTo(width * 0.44, height * 0.74);
  shape.lineTo(width * 0.5, height * 0.88);
  shape.lineTo(width * 0.16, height);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return trackGeo(geo);
}

function buildCulturalPavilionStructure(
  spec: EarthCoreCulturalPavilionSpec,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: (t: THREE.Texture) => void,
  animatedTargets: {
    ondelArms: Array<{ mesh: THREE.Object3D; phase: number; dir: number }>;
    swayingArtifacts: Array<{ mesh: THREE.Object3D; axis: 'x' | 'y' | 'z'; amp: number; speed: number; phase: number }>;
  },
): THREE.Group {
  const pav = new THREE.Group();
  pav.position.set(spec.x, EARTH_CORE_NUSANTARA_BOUNDS.floorY, spec.z);
  pav.rotation.y = spec.facingYaw;

  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c39e, roughness: 0.78 }));
  const darkStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b4642, roughness: 0.86 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.82 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: spec.roofColor, roughness: 0.84 }));
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      emissive: spec.accentColor,
      emissiveIntensity: 0.16,
      roughness: 0.52,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.24, metalness: 0.86 }),
  );
  const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 }));

  // Sculpted flared lotus terrace plinth (LatheGeometry instead of plain cylinder)
  const terraceGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [7.9, 0],
      [7.65, 0.28],
      [7.25, 0.44],
      [6.1, 0.5],
      [5.9, 0.74],
      [0, 0.74],
    ],
    8,
    trackGeo,
  );
  const base = new THREE.Mesh(terraceGeo, stoneMat);
  base.receiveShadow = true;
  pav.add(base);

  // Carved corner lotus pedestals
  const finialGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [0.28, 0],
      [0.2, 0.28],
      [0.32, 0.46],
      [0.12, 0.72],
      [0, 0.92],
    ],
    10,
    trackGeo,
  );
  for (const [fx, fz] of [
    [-4.8, 4.8],
    [4.8, 4.8],
  ]) {
    const fin = new THREE.Mesh(finialGeo, goldMat);
    fin.position.set(fx, 0.45, fz);
    pav.add(fin);
  }

  if (spec.id === 'jawa_yogya') {
    // Pendopo Joglo with carved flared Soko Guru columns, curved Tajug Lathe roof, swaying Gunungan Wayang & Bell Borobudur Stupa
    const postGeo = makeLatheProfileGeo(
      [
        [0, 0],
        [0.24, 0],
        [0.2, 0.3],
        [0.14, 0.4],
        [0.13, 2.8],
        [0.22, 3.05],
        [0, 3.1],
      ],
      8,
      trackGeo,
    );
    for (const [px, pz] of [
      [-1.8, -1.7],
      [1.8, -1.7],
      [-1.8, 1.7],
      [1.8, 1.7],
    ]) {
      const p = new THREE.Mesh(postGeo, woodMat);
      p.position.set(px, 0.72, pz);
      pav.add(p);
    }
    const lowerJoglo = makeLatheProfileGeo(
      [
        [4.95, 0],
        [4.1, 0.45],
        [3.1, 0.95],
        [2.15, 1.55],
        [0, 1.6],
      ],
      4,
      trackGeo,
    );
    const lRoofMesh = new THREE.Mesh(lowerJoglo, roofMat);
    lRoofMesh.rotation.y = Math.PI * 0.25;
    lRoofMesh.position.y = 3.75;

    const upperTajug = makeLatheProfileGeo(
      [
        [2.6, 0],
        [1.95, 0.5],
        [1.1, 1.25],
        [0.35, 2.15],
        [0.08, 2.75],
        [0, 3.1],
      ],
      4,
      trackGeo,
    );
    const uRoofMesh = new THREE.Mesh(upperTajug, roofMat);
    uRoofMesh.rotation.y = Math.PI * 0.25;
    uRoofMesh.position.y = 5.2;

    // Perforated Bell Borobudur Stupa
    const stupaGeo = makeLatheProfileGeo(
      [
        [0, 0],
        [1.1, 0],
        [0.98, 0.4],
        [0.72, 0.6],
        [0.78, 1.1],
        [0.52, 1.6],
        [0.24, 1.85],
        [0.28, 2.15],
        [0.08, 2.85],
        [0, 3.0],
      ],
      14,
      trackGeo,
    );
    const stupa = new THREE.Mesh(stupaGeo, darkStoneMat);
    stupa.position.set(3.4, 0.72, 2.1);

    // Carved Gunungan Wayang silhouette swaying gently in performance
    const gunungan = new THREE.Mesh(buildGununganShapeGeo(1.15, 1.25, 0.14, trackGeo), goldMat);
    gunungan.position.set(0, 0.9, -0.35);
    animatedTargets.swayingArtifacts.push({ mesh: gunungan, axis: 'z', amp: 0.16, speed: 2.0, phase: 0.4 });
    pav.add(lRoofMesh, uRoofMesh, stupa, gunungan);
  } else if (spec.id === 'bali_nusra') {
    // Pura Padmasana sculpted throne + 3-Tier Curved Eaves Meru + Swirling Sasando Harp
    const padmaGeo = makeLatheProfileGeo(
      [
        [0, 0],
        [1.85, 0],
        [1.55, 0.55],
        [1.7, 0.95],
        [1.2, 1.5],
        [1.35, 2.1],
        [0, 2.2],
      ],
      8,
      trackGeo,
    );
    const padma = new THREE.Mesh(padmaGeo, stoneMat);
    padma.position.y = 0.72;
    pav.add(padma);

    for (let t = 0; t < 3; t++) {
      const r = 2.65 - t * 0.52;
      const tierGeo = makeLatheProfileGeo(
        [
          [r, 0],
          [r * 0.65, 0.35],
          [r * 0.42, 0.95],
          [0, 1.0],
        ],
        4,
        trackGeo,
      );
      const tier = new THREE.Mesh(tierGeo, roofMat);
      tier.rotation.y = Math.PI * 0.25;
      tier.position.y = 2.85 + t * 0.88;
      pav.add(tier);
    }
    const meruCrest = new THREE.Mesh(finialGeo, goldMat);
    meruCrest.position.y = 5.65;

    // Sculpted Sasando palm-leaf shell harp rotating gracefully
    const sasandoGroup = new THREE.Group();
    sasandoGroup.position.set(-3.2, 1.8, 1.8);
    const shell = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [0.05, -0.65],
          [0.52, -0.45],
          [0.68, 0.0],
          [0.52, 0.45],
          [0.08, 0.68],
        ],
        10,
        trackGeo,
      ),
      accentMat,
    );
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 8)), goldMat);
    sasandoGroup.add(shell, neck);
    animatedTargets.swayingArtifacts.push({ mesh: sasandoGroup, axis: 'y', amp: 0.45, speed: 1.4, phase: 1.1 });
    pav.add(meruCrest, sasandoGroup);
  } else if (spec.id === 'sunda_betawi') {
    // Rumah Kebaya with curved Gigi Balang fascia + Sculpted Animated Ondel-Ondel + Bamboo Angklung
    const cabinGeo = makeExtrudedShapeGeo(
      [
        [-2.0, 0],
        [2.0, 0],
        [2.0, 2.25],
        [-2.0, 2.25],
      ],
      3.1,
      0.06,
      0.06,
      trackGeo,
    );
    const cabin = new THREE.Mesh(cabinGeo, whiteMat);
    cabin.position.y = 0.72;

    const kebayaRoof = makeLatheProfileGeo(
      [
        [3.75, 0],
        [2.85, 0.55],
        [1.75, 1.3],
        [0.45, 2.05],
        [0, 2.35],
      ],
      4,
      trackGeo,
    );
    const roof = new THREE.Mesh(kebayaRoof, roofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 2.95;
    pav.add(cabin, roof);

    // Sculpted Pair of Betawi Ondel-Ondel (fluted sarong robe, contoured face, starburst Kembang Kelapa crown, jointed swinging arms)
    const robeGeo = makeLatheProfileGeo(
      [
        [0.54, 0],
        [0.46, 0.55],
        [0.34, 1.15],
        [0.38, 1.72],
        [0.24, 1.88],
        [0, 1.9],
      ],
      12,
      trackGeo,
    );
    const faceGeo = makeLatheProfileGeo(
      [
        [0, -0.26],
        [0.22, -0.2],
        [0.28, 0.0],
        [0.25, 0.18],
        [0.14, 0.28],
        [0, 0.3],
      ],
      12,
      trackGeo,
    );
    const armCurveGeo = makeCurvedTubeGeo(
      [
        [0, 0, 0],
        [0.24, -0.22, 0.12],
        [0.36, -0.52, 0.22],
      ],
      (t) => 0.075 * (1 - t * 0.25),
      8,
      6,
      trackGeo,
    );
    const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.015, 0.62, 5));

    for (const [ox, bodyCol, faceCol, idx] of [
      [-2.9, 0xdc2626, 0xfca5a5, 0],
      [2.9, 0x2563eb, 0xfef3c7, 1],
    ] as const) {
      const oGroup = new THREE.Group();
      oGroup.position.set(ox, 0.72, 2.5);
      const robe = new THREE.Mesh(robeGeo, trackMat(new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.68 })));
      const head = new THREE.Mesh(faceGeo, trackMat(new THREE.MeshStandardMaterial({ color: faceCol, roughness: 0.62 })));
      head.position.y = 2.18;
      // Radiating Kembang Kelapa spikes
      for (let sp = 0; sp < 7; sp++) {
        const ang = -0.9 + (sp / 6) * 1.8;
        const spoke = new THREE.Mesh(spokeGeo, goldMat);
        spoke.position.set(Math.sin(ang) * 0.25, 2.48 + Math.cos(ang) * 0.16, 0);
        spoke.rotation.z = -ang;
        oGroup.add(spoke);
      }
      const armPivot = new THREE.Group();
      armPivot.position.set(0, 1.56, 0);
      const armR = new THREE.Mesh(armCurveGeo, whiteMat);
      armR.position.x = 0.28;
      const armL = new THREE.Mesh(armCurveGeo, whiteMat);
      armL.scale.x = -1;
      armL.position.x = -0.28;
      armPivot.add(armL, armR);
      oGroup.add(robe, head, armPivot);
      pav.add(oGroup);
      animatedTargets.ondelArms.push({ mesh: armPivot, phase: idx * 1.6, dir: idx === 0 ? 1 : -1 });
      animatedTargets.swayingArtifacts.push({ mesh: oGroup, axis: 'z', amp: 0.09, speed: 2.6, phase: idx * 1.5 });
    }
  } else if (spec.id === 'sumatra') {
    // Authentic Rumah Gadang Minangkabau curving upward buffalo-horn Bagonjong spires
    const hall = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-2.3, 0],
          [2.3, 0],
          [2.55, 2.15],
          [-2.55, 2.15],
        ],
        2.9,
        0.05,
        0.05,
        trackGeo,
      ),
      woodMat,
    );
    hall.position.y = 0.72;
    pav.add(hall);

    const gadangRoofGeo = makeExtrudedShapeGeo(
      [
        [-3.25, 0.85],
        [-2.2, 0.15],
        [-1.1, 0.55],
        [0, 0.1],
        [1.1, 0.55],
        [2.2, 0.15],
        [3.25, 0.85],
        [2.9, 1.95],
        [2.1, 0.75],
        [1.15, 1.5],
        [0.45, 0.7],
        [0, 1.65],
        [-0.45, 0.7],
        [-1.15, 1.5],
        [-2.1, 0.75],
        [-2.9, 1.95],
      ],
      3.3,
      0.05,
      0.04,
      trackGeo,
    );
    const roof = new THREE.Mesh(gadangRoofGeo, roofMat);
    roof.position.y = 2.75;
    pav.add(roof);

    // Sweeping golden horn tips
    for (const sx of [-2.95, -1.15, 0, 1.15, 2.95]) {
      const hornTip = new THREE.Mesh(finialGeo, goldMat);
      hornTip.position.set(sx, sx === 0 ? 4.35 : Math.abs(sx) > 2 ? 4.65 : 4.2, 0);
      hornTip.rotation.z = sx < -2 ? 0.25 : sx > 2 ? -0.25 : 0;
      pav.add(hornTip);
    }
  } else if (spec.id === 'kalimantan') {
    // Rumah Betang Lamin Dayak on carved stilts + Talawang shield & animated Enggang hornbill crest
    const stiltGeo = makeLatheProfileGeo(
      [
        [0, 0],
        [0.2, 0],
        [0.14, 0.6],
        [0.16, 1.35],
        [0, 1.4],
      ],
      8,
      trackGeo,
    );
    for (const [sx, sz] of [
      [-1.95, -1.3],
      [0, -1.3],
      [1.95, -1.3],
      [-1.95, 1.3],
      [0, 1.3],
      [1.95, 1.3],
    ]) {
      const st = new THREE.Mesh(stiltGeo, woodMat);
      st.position.set(sx, 0.72, sz);
      pav.add(st);
    }
    const longBody = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-2.5, 0],
          [2.5, 0],
          [2.6, 1.75],
          [-2.6, 1.75],
        ],
        3.1,
        0.05,
        0.04,
        trackGeo,
      ),
      woodMat,
    );
    longBody.position.y = 2.05;

    const betangRoof = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-3.15, 0],
          [3.15, 0],
          [2.6, 0.9],
          [0, 2.05],
          [-2.6, 0.9],
        ],
        3.45,
        0.04,
        0.04,
        trackGeo,
      ),
      roofMat,
    );
    betangRoof.position.y = 3.75;

    // Hexagonal Talawang Dayak war shield
    const talawang = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [0, 0],
          [0.42, 0.35],
          [0.42, 1.45],
          [0, 1.85],
          [-0.42, 1.45],
          [-0.42, 0.35],
        ],
        0.14,
        0.03,
        0.03,
        trackGeo,
      ),
      accentMat,
    );
    talawang.position.set(0, 1.2, 2.15);

    // Sculpted Enggang hornbill crest gently nodding
    const enggangCurve = new THREE.Mesh(
      makeCurvedTubeGeo(
        [
          [0, 0, 0],
          [0, 0.55, 0.25],
          [0, 0.78, 0.92],
        ],
        (t) => 0.16 * (1 - t * 0.7),
        10,
        7,
        trackGeo,
      ),
      goldMat,
    );
    enggangCurve.position.set(0, 5.75, 0.3);
    animatedTargets.swayingArtifacts.push({ mesh: enggangCurve, axis: 'x', amp: 0.18, speed: 2.3, phase: 0.7 });
    pav.add(longBody, betangRoof, talawang, enggangCurve);
  } else if (spec.id === 'sulawesi') {
    // Tongkonan Toraja Dramatic Sweeping Boat-Saddle Roof + Animated Kapal Phinisi
    const hall = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-1.35, 0],
          [1.35, 0],
          [1.5, 2.05],
          [-1.5, 2.05],
        ],
        3.6,
        0.05,
        0.04,
        trackGeo,
      ),
      woodMat,
    );
    hall.position.y = 0.72;

    // Curved saddle profile extruded along X
    const saddleRoof = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-3.2, 2.25],
          [-1.7, 0.65],
          [0, 0.2],
          [1.7, 0.65],
          [3.2, 2.25],
          [2.7, 2.55],
          [1.4, 1.2],
          [0, 0.85],
          [-1.4, 1.2],
          [-2.7, 2.55],
        ],
        3.1,
        0.04,
        0.04,
        trackGeo,
      ),
      roofMat,
    );
    saddleRoof.rotation.y = Math.PI * 0.5;
    saddleRoof.position.y = 2.65;

    // Sculpted Kapal Phinisi hull + twin masts + fluttering triangular sails
    const phinisiGroup = new THREE.Group();
    phinisiGroup.position.set(-3.4, 1.15, 1.6);
    const hull = new THREE.Mesh(
      makeCurvedTubeGeo(
        [
          [-1.45, 0.35, 0],
          [-0.65, 0, 0],
          [0.65, 0, 0],
          [1.48, 0.42, 0],
        ],
        (t) => 0.12 + Math.sin(t * Math.PI) * 0.3,
        12,
        8,
        trackGeo,
      ),
      woodMat,
    );
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 2.5, 6)), goldMat);
    mast.position.set(-0.2, 1.25, 0);
    const sailGeo = makeExtrudedShapeGeo(
      [
        [0, 0],
        [1.25, 0.25],
        [0.05, 1.75],
      ],
      0.04,
      0.01,
      0.01,
      trackGeo,
    );
    const sail = new THREE.Mesh(sailGeo, whiteMat);
    sail.position.set(-0.15, 0.55, 0);
    animatedTargets.swayingArtifacts.push({ mesh: sail, axis: 'y', amp: 0.2, speed: 2.2, phase: 2.1 });
    animatedTargets.swayingArtifacts.push({ mesh: phinisiGroup, axis: 'z', amp: 0.06, speed: 1.5, phase: 0.3 });
    phinisiGroup.add(hull, mast, sail);
    pav.add(hall, saddleRoof, phinisiGroup);
  } else if (spec.id === 'maluku') {
    // Baileo Adat Maluku Open Ceremonial Pavilion + Sculpted Kora-Kora Boat with Rowing Paddles
    const postGeo = makeLatheProfileGeo(
      [
        [0.2, 0],
        [0.14, 0.5],
        [0.13, 2.45],
        [0.2, 2.65],
      ],
      8,
      trackGeo,
    );
    for (const [px, pz] of [
      [-1.95, -1.65],
      [1.95, -1.65],
      [-1.95, 1.65],
      [1.95, 1.65],
    ]) {
      const p = new THREE.Mesh(postGeo, accentMat);
      p.position.set(px, 0.72, pz);
      pav.add(p);
    }
    const hipRoof = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [3.95, 0],
          [2.7, 0.75],
          [1.2, 1.8],
          [0.3, 2.4],
          [0, 2.6],
        ],
        4,
        trackGeo,
      ),
      roofMat,
    );
    hipRoof.rotation.y = Math.PI * 0.25;
    hipRoof.position.y = 3.25;
    const crown = new THREE.Mesh(finialGeo, goldMat);
    crown.position.y = 5.8;

    const koraBoat = new THREE.Mesh(
      makeCurvedTubeGeo(
        [
          [-1.55, 0.75, 0],
          [-0.7, 0.05, 0],
          [0.7, 0.05, 0],
          [1.55, 0.75, 0],
        ],
        (t) => 0.1 + Math.sin(t * Math.PI) * 0.24,
        12,
        7,
        trackGeo,
      ),
      accentMat,
    );
    koraBoat.position.set(0, 1.05, 2.6);
    animatedTargets.swayingArtifacts.push({ mesh: koraBoat, axis: 'x', amp: 0.08, speed: 1.9, phase: 0.9 });
    pav.add(hipRoof, crown, koraBoat);
  } else {
    // Papua: Woven Honai Curved Mushroom-Thatch Dome (Lathe) + Carved Notched Asmat Totem + Pinched Tifa Drum
    const honaiWall = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [0, 0],
          [2.28, 0],
          [2.16, 1.2],
          [2.22, 1.92],
          [0, 1.95],
        ],
        16,
        trackGeo,
      ),
      woodMat,
    );
    honaiWall.position.y = 0.72;

    const honaiRoof = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [2.78, 0],
          [2.52, 0.45],
          [1.92, 1.25],
          [1.05, 2.15],
          [0.24, 2.85],
          [0, 3.1],
        ],
        16,
        trackGeo,
      ),
      roofMat,
    );
    honaiRoof.position.y = 2.48;

    const totem = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [0, 0],
          [0.36, 0],
          [0.26, 0.65],
          [0.35, 1.25],
          [0.22, 1.95],
          [0.34, 2.6],
          [0.18, 3.35],
          [0.42, 3.75],
          [0, 4.25],
        ],
        10,
        trackGeo,
      ),
      accentMat,
    );
    totem.position.set(3.2, 0.72, 1.85);

    const tifa = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [0, 0],
          [0.3, 0],
          [0.18, 0.52],
          [0.36, 1.05],
          [0, 1.05],
        ],
        12,
        trackGeo,
      ),
      goldMat,
    );
    tifa.position.set(-2.95, 0.72, 2.0);
    pav.add(honaiWall, honaiRoof, totem, tifa);
  }

  // Regional Identification Plaque on sculpted wooden twin posts
  const tex = createPlaqueTexture(
    spec.regionLabel,
    spec.pavilionName,
    `#${spec.accentColor.toString(16).padStart(6, '0')}`,
  );
  if (tex) {
    trackTex(tex);
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.85, 1.08)),
      trackMat(new THREE.MeshBasicMaterial({ map: tex })),
    );
    signBoard.position.set(0, 1.48, 6.26);
    const backing = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-2.02, -0.58],
          [2.02, -0.58],
          [2.08, 0.58],
          [-2.08, 0.58],
        ],
        0.1,
        0.03,
        0.02,
        trackGeo,
      ),
      woodMat,
    );
    backing.position.set(0, 1.48, 6.18);
    const signPostGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.095, 1.25, 6));
    const pL = new THREE.Mesh(signPostGeo, woodMat);
    pL.position.set(-1.35, 0.65, 6.18);
    const pR = new THREE.Mesh(signPostGeo, woodMat);
    pR.position.set(1.35, 0.65, 6.18);
    pav.add(signBoard, backing, pL, pR);
  }

  return pav;
}

function buildSculptedHarmonyTowerExterior(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: (t: THREE.Texture) => void,
): {
  group: THREE.Group;
  orbitEmblemsRing: THREE.Group;
  lanternPivots: THREE.Group[];
  crownBeaconMat: THREE.MeshStandardMaterial;
} {
  const ht = EARTH_CORE_HARMONY_TOWER;
  const group = new THREE.Group();
  group.position.set(ht.cx, ht.baseY, ht.cz);

  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c39e, roughness: 0.72 }));
  const teakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2d0c, roughness: 0.78 }));
  const roofDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b1f12, roughness: 0.68 }));
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.24, metalness: 0.88 }),
  );
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.92, roughness: 0.35 }),
  );
  const crownBeaconMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.15, roughness: 0.18 }),
  );

  // 10 distinct glowing arcade color tints representing L1 Bhinneka, L2 Islam, L3 Kristen, L4 Katolik, L5 Hindu, L6 Buddha, L7 Konghucu, L8 Budaya, L9 Musik, L10 Kerukunan
  const tierWindowHexes = [
    0xf59e0b, // 1F Lobi Bhinneka
    0x10b981, // 2F Masjid (Islam)
    0x38bdf8, // 3F Gereja Protestan
    0xf43f5e, // 4F Katedral Katolik
    0xf97316, // 5F Pura Hindu
    0xfacc15, // 6F Vihara Buddha
    0xef4444, // 7F Klenteng Konghucu
    0x14b8a6, // 8F Galeri Wayang & Wastra
    0xa855f7, // 9F Museum Adat & Musik
    0xfde047, // 10F Kubah Kerukunan
  ];

  // Sculpted Terraced Stone Plinth (Lathe chamfered 8-sided stone base)
  const plinth = new THREE.Mesh(
    makeLatheProfileGeo(
      [
        [0, 0],
        [8.4, 0],
        [8.1, 0.38],
        [7.75, 0.65],
        [7.35, 1.05],
        [0, 1.05],
      ],
      8,
      trackGeo,
    ),
    stoneMat,
  );
  group.add(plinth);

  // Sculpted 10 Architectural Tiers with Upturned Curved Nusantara Pagoda Eaves (NO plain boxes!)
  let curY = 1.05;
  for (let tier = 0; tier < 10; tier++) {
    const tierH = tier === 0 ? 3.2 : 2.25;
    const shrink = tier * 0.28;
    const outerR = Math.max(3.2, 6.9 - shrink);
    const innerR = outerR * 0.84;

    const wallMat = tier % 2 === 0 ? stoneMat : teakMat;
    const tierWall = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [innerR, 0],
          [outerR * 0.88, 0.14],
          [outerR * 0.88, tierH - 0.16],
          [innerR, tierH],
        ],
        8,
        trackGeo,
      ),
      wallMat,
    );
    tierWall.position.y = curY;
    group.add(tierWall);

    // Illuminated window colonnade ring on this floor tier
    const winMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: tierWindowHexes[tier],
        emissive: tierWindowHexes[tier],
        emissiveIntensity: 0.72,
        roughness: 0.25,
      }),
    );
    const winRing = new THREE.Mesh(
      makeLatheProfileGeo(
        [
          [outerR * 0.895, 0.42],
          [outerR * 0.905, tierH * 0.72],
        ],
        8,
        trackGeo,
      ),
      winMat,
    );
    winRing.position.y = curY;
    group.add(winRing);

    // Upturned curved Nusantara roof eave canopy above every floor tier!
    const eaveOverhang = outerR + 0.95;
    const eaveGeo = makeLatheProfileGeo(
      [
        [eaveOverhang * 1.04, 0.14],
        [eaveOverhang * 0.96, 0.0],
        [outerR * 0.88, 0.42],
        [outerR * 0.78, 0.62],
      ],
      8,
      trackGeo,
    );
    const eave = new THREE.Mesh(eaveGeo, roofDarkMat);
    eave.position.y = curY + tierH - 0.12;
    group.add(eave);

    // Golden corner eave finials
    const rimGold = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(eaveOverhang * 0.96, 0.055, 6, 8)),
      goldMat,
    );
    rimGold.rotation.x = Math.PI * 0.5;
    rimGold.rotation.z = Math.PI / 8;
    rimGold.position.y = curY + tierH - 0.06;
    group.add(rimGold);

    curY += tierH + 0.14;
  }

  // Carved Top Lotus Dome & Soaring Spire Pinnacle (stops cleanly ~29.6m above base, leaving >10m below -299.5m cavern ceiling)
  const summitCrown = new THREE.Mesh(
    makeLatheProfileGeo(
      [
        [0, 0],
        [3.6, 0],
        [3.15, 0.65],
        [2.2, 1.45],
        [1.15, 2.25],
        [0.42, 3.05],
        [0.12, 4.15],
        [0, 4.55],
      ],
      16,
      trackGeo,
    ),
    goldMat,
  );
  summitCrown.position.y = curY - 0.1;
  group.add(summitCrown);

  const crownBeacon = new THREE.Mesh(
    makeLatheProfileGeo(
      [
        [0, -0.35],
        [0.34, 0.0],
        [0.24, 0.35],
        [0, 0.62],
      ],
      12,
      trackGeo,
    ),
    crownBeaconMat,
  );
  crownBeacon.position.y = curY + 4.55;
  group.add(crownBeacon);

  // Rotating 6-Religion Sacred Emblems Orbiting Halo around Tower Upper Tiers
  const orbitEmblemsRing = new THREE.Group();
  orbitEmblemsRing.position.y = curY - 1.2;
  const haloRingMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.6, 0.085, 8, 36)), goldMat);
  haloRingMesh.rotation.x = Math.PI * 0.5;
  orbitEmblemsRing.add(haloRingMesh);

  const emblemColors = [0x10b981, 0x38bdf8, 0xf43f5e, 0xf97316, 0xfacc15, 0xef4444];
  const gemGeo = makeLatheProfileGeo(
    [
      [0, -0.42],
      [0.36, 0],
      [0.22, 0.32],
      [0, 0.58],
    ],
    8,
    trackGeo,
  );
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(
      gemGeo,
      trackMat(
        new THREE.MeshStandardMaterial({
          color: emblemColors[i],
          emissive: emblemColors[i],
          emissiveIntensity: 0.85,
          roughness: 0.25,
        }),
      ),
    );
    node.position.set(Math.cos(ang) * 6.6, 0.18, Math.sin(ang) * 6.6);
    orbitEmblemsRing.add(node);
  }
  group.add(orbitEmblemsRing);

  // Sculpted North-Facing Entrance Gate (facing -Z toward Central Mandala Plaza)
  const doorOffsetZ = ht.doorZ - ht.cz; // -5.7
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, doorOffsetZ);
  gateGroup.rotation.y = Math.PI; // local +Z faces outward North (-Z world)

  // Balinese Candi Bentar carved split temple gate flanking the entrance doorway
  const candiLeft = new THREE.Mesh(buildCandiBentarHalfGeo(1.4, 5.2, 0.85, trackGeo), stoneMat);
  candiLeft.position.set(-1.65, 0, 0.45);
  candiLeft.scale.x = -1;
  const candiRight = new THREE.Mesh(buildCandiBentarHalfGeo(1.4, 5.2, 0.85, trackGeo), stoneMat);
  candiRight.position.set(1.65, 0, 0.45);
  gateGroup.add(candiLeft, candiRight);

  // Carved double teak-and-gold entrance doors + glowing threshold carpet
  const doorLeafGeo = makeExtrudedShapeGeo(
    [
      [-0.72, 0],
      [0.72, 0],
      [0.72, 2.85],
      [0, 3.12],
      [-0.72, 2.85],
    ],
    0.14,
    0.03,
    0.02,
    trackGeo,
  );
  const doorL = new THREE.Mesh(doorLeafGeo, teakMat);
  doorL.position.set(-0.75, 0.12, 0.62);
  const doorR = new THREE.Mesh(doorLeafGeo, teakMat);
  doorR.position.set(0.75, 0.12, 0.62);
  const doorBossGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.045, 8, 12));
  for (const dx of [-0.75, 0.75]) {
    const boss = new THREE.Mesh(doorBossGeo, goldMat);
    boss.position.set(dx, 1.52, 0.76);
    gateGroup.add(boss);
  }
  const doorFrame = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.75, 0.16, 8, 16, Math.PI)),
    goldMat,
  );
  doorFrame.position.set(0, 2.35, 0.66);

  const welcomeCarpet = new THREE.Mesh(
    makeExtrudedShapeGeo(
      [
        [-1.85, -0.02],
        [1.85, -0.02],
        [1.6, 0.06],
        [-1.6, 0.06],
      ],
      2.6,
      0.02,
      0.02,
      trackGeo,
    ),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.25, roughness: 0.85 })),
  );
  welcomeCarpet.position.set(0, 0.04, 1.55);
  gateGroup.add(doorL, doorR, doorFrame, welcomeCarpet);

  // Pair of Animated Swaying Entrance Palace Lanterns
  const lanternPivots: THREE.Group[] = [];
  const lanBodyGeo = makeLatheProfileGeo(
    [
      [0, -0.32],
      [0.26, -0.18],
      [0.34, 0.0],
      [0.24, 0.22],
      [0, 0.3],
    ],
    12,
    trackGeo,
  );
  for (const sx of [-2.15, 2.15]) {
    const lp = new THREE.Group();
    lp.position.set(sx, 3.65, 1.05);
    const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6)), goldMat);
    cord.position.y = -0.22;
    const lan = new THREE.Mesh(lanBodyGeo, lanternMat);
    lan.position.y = -0.56;
    lp.add(cord, lan);
    gateGroup.add(lp);
    lanternPivots.push(lp);
  }

  // Grand Exterior Title Signboard positioned cleanly below 1st-tier eave and forward of Candi Bentar
  const towerSignTex = createPlaqueTexture(
    'MENARA 6 AGAMA & BUDAYA (10 LANTAI)',
    'Islam · Kristen · Katolik · Hindu · Buddha · Konghucu · Tekan E',
    '#fbbf24',
    '#1f1209',
  );
  if (towerSignTex) {
    trackTex(towerSignTex);
    const signMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.4, 1.06)),
      trackMat(new THREE.MeshBasicMaterial({ map: towerSignTex })),
    );
    signMesh.position.set(0, 3.72, 1.68);
    const signBack = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-2.32, -0.6],
          [2.32, -0.6],
          [2.42, 0.6],
          [-2.42, 0.6],
        ],
        0.12,
        0.03,
        0.025,
        trackGeo,
      ),
      goldMat,
    );
    signBack.position.set(0, 3.72, 1.53);
    gateGroup.add(signMesh, signBack);
  }

  group.add(gateGroup);

  return { group, orbitEmblemsRing, lanternPivots, crownBeaconMat };
}

export function buildBaliEarthCoreMeshes(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): BaliEarthCoreRig {
  const localTex: THREE.Texture[] = [];
  const trackTex = (t: THREE.Texture) => {
    localTex.push(t);
    return t;
  };

  const b = EARTH_CORE_NUSANTARA_BOUNDS;
  const surfaceGroup = new THREE.Group();
  const cavernGroup = new THREE.Group();

  // =========================================================================
  // 1. SURFACE GOA SUCI BALI ENTRANCE ON GUNUNG AGUNG FOOTHILLS (347.5, 496.5)
  // =========================================================================
  const caveBaseY = getBaliIslandHeightAndZoneAt(b.surfaceCaveX, b.surfaceCaveZ, undefined, false).y;
  const surfaceCave = new THREE.Group();
  surfaceCave.position.set(b.surfaceCaveX, caveBaseY - 0.12, b.surfaceCaveZ);

  const basaltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b3836, roughness: 0.92 }));
  const sandstoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9c7a3, roughness: 0.78 }));
  const caveVoidMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0b0706 }));
  const magmaCrystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.78,
      roughness: 0.28,
    }),
  );
  const surfFlameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 }),
  );

  // Sculpted layered volcanic cliff mound + curved stone rib arch (zero plain boxes!)
  const rockCliffGeo = makeLatheProfileGeo(
    [
      [0, -1.5],
      [5.4, -1.5],
      [5.1, 1.2],
      [4.2, 3.6],
      [2.8, 5.4],
      [1.2, 6.2],
      [0, 6.4],
    ],
    12,
    trackGeo,
  );
  const cliffBackdrop = new THREE.Mesh(rockCliffGeo, basaltMat);
  cliffBackdrop.scale.set(0.95, 1.0, 1.25);
  cliffBackdrop.position.set(3.2, 0.2, 0);
  surfaceCave.add(cliffBackdrop);

  const archRibGeo = makeCurvedTubeGeo(
    [
      [0.15, -0.4, -3.15],
      [0.15, 3.1, -2.55],
      [0.15, 4.65, 0],
      [0.15, 3.1, 2.55],
      [0.15, -0.4, 3.15],
    ],
    (t) => 0.72 + Math.sin(t * Math.PI) * 0.22,
    18,
    9,
    trackGeo,
  );
  const archShell = new THREE.Mesh(archRibGeo, basaltMat);
  surfaceCave.add(archShell);

  // Deep dark cave interior tunnel recess & rotating golden portal aura ring
  const caveBacking = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.75, 20)), caveVoidMat);
  caveBacking.rotation.y = -Math.PI * 0.5;
  caveBacking.position.set(0.35, 2.25, 0);
  surfaceCave.add(caveBacking);

  const surfVortexRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.2, 0.08, 8, 24)),
    magmaCrystalMat,
  );
  surfVortexRing.rotation.y = Math.PI * 0.5;
  surfVortexRing.position.set(0.15, 2.25, 0);
  surfaceCave.add(surfVortexRing);

  // Balinese Candi Bentar carved split stone wings & sculpted lotus flame torches
  const surfaceTorches: THREE.Mesh[] = [];
  const flameTeardropGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [0.2, 0.14],
      [0.24, 0.34],
      [0.12, 0.56],
      [0, 0.78],
    ],
    10,
    trackGeo,
  );
  const lotusBrazierGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [0.34, 0],
      [0.2, 0.6],
      [0.18, 1.5],
      [0.38, 1.85],
      [0.28, 2.02],
      [0, 1.98],
    ],
    10,
    trackGeo,
  );
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(buildCandiBentarHalfGeo(1.15, 4.9, 1.1, trackGeo), sandstoneMat);
    wing.rotation.y = Math.PI * 0.5;
    wing.position.set(-0.5, -0.4, side * 2.85);
    if (side === -1) wing.scale.x = -1;
    const brazier = new THREE.Mesh(lotusBrazierGeo, basaltMat);
    brazier.position.set(-1.35, -0.35, side * 2.4);
    const torchFlame = new THREE.Mesh(flameTeardropGeo, surfFlameMat);
    torchFlame.position.set(-1.35, 1.68, side * 2.4);
    surfaceCave.add(wing, brazier, torchFlame);
    surfaceTorches.push(torchFlame);
  }

  // Flagstone sculpted steps leading from Pura Agung East side into cave entrance
  const stepApron = new THREE.Mesh(
    makeLatheProfileGeo(
      [
        [0, -1.6],
        [3.8, -1.6],
        [3.6, -0.02],
        [0, 0],
      ],
      10,
      trackGeo,
    ),
    basaltMat,
  );
  stepApron.position.set(-1.5, -0.05, 0);
  surfaceCave.add(stepApron);
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      makeExtrudedShapeGeo(
        [
          [-0.62, 0],
          [0.62, 0],
          [0.56, 0.34],
          [-0.56, 0.34],
        ],
        4.35 - s * 0.16,
        0.04,
        0.03,
        trackGeo,
      ),
      sandstoneMat,
    );
    step.position.set(-3.4 + s * 1.0, -0.1 + s * 0.04, 0);
    step.receiveShadow = true;
    surfaceCave.add(step);
  }

  const surfSignTex = createPlaqueTexture(
    'GOA DASAR BUMI · PULAU BALI',
    'Kebudayaan & 6 Agama Indonesia (-340m) · Tekan E',
    '#fbbf24',
  );
  if (surfSignTex) {
    trackTex(surfSignTex);
    const signMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.55, 1.2)),
      trackMat(new THREE.MeshBasicMaterial({ map: surfSignTex })),
    );
    signMesh.rotation.y = -Math.PI * 0.5;
    signMesh.position.set(-0.72, 5.1, 0);
    surfaceCave.add(signMesh);
  }
  surfaceGroup.add(surfaceCave);

  // =========================================================================
  // 2. DASAR BUMI CAVERN (-340m): SCULPTED SANCTUARY, FOUNTAINS & ANIMATIONS
  // =========================================================================
  const cavFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x433025, roughness: 0.88 }));
  const stoneWalkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1b88e, roughness: 0.78 }));
  const domeWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x32221a,
      emissive: 0x1e110a,
      emissiveIntensity: 0.42,
      roughness: 0.92,
      side: THREE.BackSide,
    }),
  );
  const magmaWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xb45309,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.15,
    }),
  );
  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.62,
      roughness: 0.25,
    }),
  );
  const goldCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.52,
      roughness: 0.22,
      metalness: 0.88,
    }),
  );
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.78,
      roughness: 0.12,
      transparent: true,
      opacity: 0.78,
    }),
  );

  // Main Circular Cavern Floor
  const floorDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(b.radius + 2.0, 64)), cavFloorMat);
  floorDisc.rotation.x = -Math.PI * 0.5;
  floorDisc.position.set(b.cx, b.floorY, b.cz);
  floorDisc.receiveShadow = true;
  cavernGroup.add(floorDisc);

  // Sculpted Vaulted Dome Cavern Envelope + 12 Organic Volcanic Stone Arch Ribs
  const wallH = b.ceilingY - b.floorY;
  const cavernWall = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(b.radius + 1.5, b.radius + 2.0, wallH + 4, 48, 1, true)),
    domeWallMat,
  );
  cavernWall.position.set(b.cx, b.floorY + wallH * 0.5, b.cz);
  const cavernCap = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(b.radius + 2.0, 48)), domeWallMat);
  cavernCap.rotation.x = Math.PI * 0.5;
  cavernCap.position.set(b.cx, b.ceilingY, b.cz);
  cavernGroup.add(cavernWall, cavernCap);

  const cavRibGeo = makeCurvedTubeGeo(
    [
      [b.radius - 1.5, 0, 0],
      [b.radius - 3.2, wallH * 0.48, 0],
      [b.radius * 0.68, wallH * 0.88, 0],
      [b.radius * 0.32, wallH - 0.8, 0],
    ],
    (t) => 1.35 * (1 - t * 0.48),
    14,
    7,
    trackGeo,
  );
  for (let r = 0; r < 12; r++) {
    const rib = new THREE.Mesh(cavRibGeo, basaltMat);
    rib.position.set(b.cx, b.floorY, b.cz);
    rib.rotation.y = (r / 12) * Math.PI * 2;
    cavernGroup.add(rib);
  }

  // Glowing Geothermal Magma Ring Channel + Outer Ring Promenade
  const magmaRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(b.moatInnerR, b.moatOuterR, 64)),
    magmaWaterMat,
  );
  magmaRing.rotation.x = -Math.PI * 0.5;
  magmaRing.position.set(b.cx, b.floorY - 0.18, b.cz);
  cavernGroup.add(magmaRing);

  const outerPromenade = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(36.0, 52.0, 64)),
    stoneWalkMat,
  );
  outerPromenade.rotation.x = -Math.PI * 0.5;
  outerPromenade.position.set(b.cx, b.floorY + 0.02, b.cz);
  outerPromenade.receiveShadow = true;
  cavernGroup.add(outerPromenade);

  const innerPlazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(15.2, 48)), stoneWalkMat);
  innerPlazaDisc.rotation.x = -Math.PI * 0.5;
  innerPlazaDisc.position.set(b.cx, b.floorY + 0.025, b.cz);
  innerPlazaDisc.receiveShadow = true;
  cavernGroup.add(innerPlazaDisc);

  // 8 Radial Cultural Walkways + North Spawn Avenue + South Menara Bhinneka Avenue
  const bridgeDeckGeo = trackGeo(new THREE.BoxGeometry(5.6, 0.24, 34.0));
  for (let k = 0; k < 8; k++) {
    const ang = (k + 0.5) * Math.PI * 0.25;
    const walkway = new THREE.Mesh(bridgeDeckGeo, stoneWalkMat);
    walkway.position.set(b.cx + Math.cos(ang) * 26.5, b.floorY - 0.08, b.cz + Math.sin(ang) * 26.5);
    walkway.rotation.y = -ang + Math.PI * 0.5;
    walkway.receiveShadow = true;
    cavernGroup.add(walkway);
  }
  const northAvenue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.24, 48.0)), stoneWalkMat);
  northAvenue.position.set(b.cx, b.floorY - 0.08, b.cz - 35.0);
  northAvenue.receiveShadow = true;
  const southAvenue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.24, 48.0)), stoneWalkMat);
  southAvenue.position.set(b.cx, b.floorY - 0.08, b.cz + 30.0);
  southAvenue.receiveShadow = true;
  cavernGroup.add(northAvenue, southAvenue);

  // =========================================================================
  // 3. CENTRAL BHINNEKA GARUDA MONUMENT (SCULPTED WINGS + LOTUS CHALICE + ANIMATED FOUNTAINS)
  // =========================================================================
  const centerGroup = new THREE.Group();
  centerGroup.position.set(b.cx, b.floorY, b.cz);

  const lotusPlinthGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [3.95, 0],
      [3.6, 0.42],
      [3.15, 0.72],
      [2.25, 0.78],
      [1.85, 1.35],
      [1.1, 2.25],
      [1.45, 3.1],
      [0.95, 3.75],
      [0, 3.85],
    ],
    12,
    trackGeo,
  );
  const centerPlinth = new THREE.Mesh(lotusPlinthGeo, stoneWalkMat);
  centerGroup.add(centerPlinth);

  // Faceted Sculpted Lotus Diamond Core (replaces plain sphere/icosahedron)
  const coreCrystalGeo = makeLatheProfileGeo(
    [
      [0, -1.65],
      [0.85, -0.75],
      [1.38, 0.0],
      [0.92, 0.82],
      [0.35, 1.45],
      [0, 1.85],
    ],
    8,
    trackGeo,
  );
  const coreOrb = new THREE.Mesh(coreCrystalGeo, magmaCrystalMat);
  coreOrb.position.y = 5.85;

  const ring1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.45, 0.1, 8, 32)), goldCoreMat);
  ring1.position.y = 5.85;
  const ring2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.25, 0.09, 8, 36)), emeraldGlowMat);
  ring2.position.y = 5.85;
  const ring3 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.85, 0.075, 8, 40)), goldCoreMat);
  ring3.position.y = 5.85;

  // Sculpted Flying Golden Garuda Pancasila with Extruded Notched Feathered Wings!
  const garudaBodyGroup = new THREE.Group();
  garudaBodyGroup.position.set(0, 8.75, 0);
  const garudaTorso = new THREE.Mesh(
    makeLatheProfileGeo(
      [
        [0, -0.95],
        [0.45, -0.45],
        [0.62, 0.15],
        [0.42, 0.75],
        [0.3, 1.15],
        [0.34, 1.48],
        [0.18, 1.75],
        [0, 1.85],
      ],
      10,
      trackGeo,
    ),
    goldCoreMat,
  );
  const garudaBeak = new THREE.Mesh(
    makeCurvedTubeGeo(
      [
        [0, 1.48, 0.25],
        [0, 1.44, 0.56],
        [0, 1.24, 0.66],
      ],
      (t) => 0.14 * (1 - t * 0.75),
      8,
      6,
      trackGeo,
    ),
    goldCoreMat,
  );
  const wingGeo = buildGarudaWingShapeGeo(trackGeo);
  const garudaWingPivotL = new THREE.Group();
  garudaWingPivotL.position.set(-0.42, 0.35, -0.05);
  const wingLMesh = new THREE.Mesh(wingGeo, goldCoreMat);
  wingLMesh.scale.x = -1;
  garudaWingPivotL.add(wingLMesh);

  const garudaWingPivotR = new THREE.Group();
  garudaWingPivotR.position.set(0.42, 0.35, -0.05);
  const wingRMesh = new THREE.Mesh(wingGeo, goldCoreMat);
  garudaWingPivotR.add(wingRMesh);

  garudaBodyGroup.add(garudaTorso, garudaBeak, garudaWingPivotL, garudaWingPivotR);
  centerGroup.add(coreOrb, ring1, ring2, ring3, garudaBodyGroup);

  const centerSignTex = createPlaqueTexture(
    'BHINNEKA TUNGGAL IKA',
    'Pusat Kebudayaan & Kerukunan Nusantara · Dasar Bumi (-340m)',
    '#fbbf24',
  );
  if (centerSignTex) {
    trackTex(centerSignTex);
    const cSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.4, 1.15)),
      trackMat(new THREE.MeshBasicMaterial({ map: centerSignTex })),
    );
    cSign.position.set(0, 1.85, -3.55);
    cSign.rotation.y = Math.PI;
    centerGroup.add(cSign);
  }
  cavernGroup.add(centerGroup);

  // 4 Animated Geothermal Lotus Fountains on Inner Plaza Diagonals (r = 10.6m)
  const fountainBasinGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [1.35, 0],
      [0.65, 0.45],
      [1.55, 0.85],
      [1.68, 1.05],
      [1.32, 1.05],
      [0, 0.65],
    ],
    12,
    trackGeo,
  );
  const fountainJetGeo = makeCurvedTubeGeo(
    [
      [0, 0.9, 0],
      [0.35, 2.35, 0],
      [0.82, 2.85, 0],
      [1.15, 1.15, 0],
    ],
    (t) => 0.085 * (1 - t * 0.45),
    12,
    6,
    trackGeo,
  );
  const fountainDropletGeo = makeLatheProfileGeo(
    [
      [0, -0.14],
      [0.09, 0],
      [0.05, 0.14],
      [0, 0.22],
    ],
    8,
    trackGeo,
  );
  const fountainJets: Array<{ spinner: THREE.Group; droplets: THREE.Mesh[]; phase: number }> = [];
  for (let f = 0; f < 4; f++) {
    const ang = (f + 0.5) * Math.PI * 0.5;
    const fGroup = new THREE.Group();
    fGroup.position.set(b.cx + Math.cos(ang) * 10.6, b.floorY, b.cz + Math.sin(ang) * 10.6);
    const basin = new THREE.Mesh(fountainBasinGeo, stoneWalkMat);
    const spinner = new THREE.Group();
    const droplets: THREE.Mesh[] = [];
    for (let s = 0; s < 4; s++) {
      const arc = new THREE.Mesh(fountainJetGeo, fountainWaterMat);
      arc.rotation.y = (s / 4) * Math.PI * 2;
      spinner.add(arc);
      const drop = new THREE.Mesh(fountainDropletGeo, fountainWaterMat);
      drop.position.set(Math.cos((s / 4) * Math.PI * 2) * 0.6, 2.0, Math.sin((s / 4) * Math.PI * 2) * 0.6);
      fGroup.add(drop);
      droplets.push(drop);
    }
    fGroup.add(basin, spinner);
    cavernGroup.add(fGroup);
    fountainJets.push({ spinner, droplets, phase: f * 1.15 });
  }

  // =========================================================================
  // 4. RETURN CAVE PORTAL GATE AT NORTH EDGE (340, -340, 435.5)
  // =========================================================================
  const returnArch = new THREE.Group();
  returnArch.position.set(b.corePortalX, b.floorY, b.corePortalZ);
  const retArchTube = makeCurvedTubeGeo(
    [
      [-3.3, -0.2, 0],
      [-2.85, 3.6, 0],
      [0, 5.45, 0],
      [2.85, 3.6, 0],
      [3.3, -0.2, 0],
    ],
    (t) => 0.82 + Math.sin(t * Math.PI) * 0.25,
    18,
    9,
    trackGeo,
  );
  const archSpan = new THREE.Mesh(retArchTube, basaltMat);
  const retVoid = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.85, 20)), caveVoidMat);
  retVoid.position.set(0, 2.75, -0.35);
  const retVortex = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.35, 0.08, 8, 24)), emeraldGlowMat);
  retVortex.position.set(0, 2.75, 0.05);
  returnArch.add(archSpan, retVoid, retVortex);
  for (const side of [-1, 1]) {
    const rWing = new THREE.Mesh(buildCandiBentarHalfGeo(1.25, 5.4, 1.15, trackGeo), sandstoneMat);
    rWing.position.set(side * 3.1, 0, 0.35);
    if (side === -1) rWing.scale.x = -1;
    const rCrystal = new THREE.Mesh(flameTeardropGeo, magmaCrystalMat);
    rCrystal.scale.set(1.8, 1.6, 1.8);
    rCrystal.position.set(side * 3.1, 5.5, 0.35);
    returnArch.add(rWing, rCrystal);
  }
  const retSignTex = createPlaqueTexture(
    'GOA KEMBALI KE PULAU BALI',
    'Naik ke Permukaan Gunung Agung & Pura · Tekan E',
    '#34d399',
  );
  if (retSignTex) {
    trackTex(retSignTex);
    const rSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.6, 1.2)),
      trackMat(new THREE.MeshBasicMaterial({ map: retSignTex })),
    );
    rSign.position.set(0, 6.45, 0.55);
    returnArch.add(rSign);
  }
  cavernGroup.add(returnArch);

  // =========================================================================
  // 5. 10-STORY EXTERIOR MENARA KERUKUNAN 6 AGAMA & BUDAYA NUSANTARA
  // =========================================================================
  const harmonyTower = buildSculptedHarmonyTowerExterior(trackGeo, trackMat, trackTex);
  cavernGroup.add(harmonyTower.group);

  // =========================================================================
  // 6. 8 NUSANTARA CULTURAL PAVILIONS + 8 SCULPTED FLOWING DANCERS
  // =========================================================================
  const animatedTargets = {
    ondelArms: [] as Array<{ mesh: THREE.Object3D; phase: number; dir: number }>,
    swayingArtifacts: [] as Array<{ mesh: THREE.Object3D; axis: 'x' | 'y' | 'z'; amp: number; speed: number; phase: number }>,
  };
  for (const pav of EARTH_CORE_PAVILIONS) {
    cavernGroup.add(buildCulturalPavilionStructure(pav, trackGeo, trackMat, trackTex, animatedTargets));
  }

  // Sculpted Dancers with flared pleated LatheGeometry batik sarongs, contoured faces, curved Tube arms & flowing Sampur scarves!
  const coreDancers: Array<{
    root: THREE.Group;
    armL: THREE.Object3D;
    armR: THREE.Object3D;
    scarfL: THREE.Object3D;
    scarfR: THREE.Object3D;
    head: THREE.Object3D;
    baseY: number;
    phase: number;
  }> = [];
  const dSkirtGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [0.36, 0],
      [0.29, 0.42],
      [0.2, 0.88],
      [0, 0.9],
    ],
    12,
    trackGeo,
  );
  const dTorsoGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [0.19, 0],
      [0.15, 0.25],
      [0.21, 0.52],
      [0.09, 0.6],
      [0, 0.62],
    ],
    10,
    trackGeo,
  );
  const dHeadGeo = makeLatheProfileGeo(
    [
      [0, -0.15],
      [0.13, -0.1],
      [0.15, 0.04],
      [0.12, 0.16],
      [0, 0.2],
    ],
    10,
    trackGeo,
  );
  const dCrownGeo = makeExtrudedShapeGeo(
    [
      [-0.22, 0],
      [0.22, 0],
      [0.16, 0.22],
      [0, 0.38],
      [-0.16, 0.22],
    ],
    0.08,
    0.02,
    0.02,
    trackGeo,
  );
  const dArmTubeGeo = makeCurvedTubeGeo(
    [
      [0, 0, 0],
      [0.18, -0.18, 0.1],
      [0.24, -0.4, 0.22],
    ],
    (t) => 0.055 * (1 - t * 0.25),
    8,
    6,
    trackGeo,
  );
  const scarfGeo = makeCurvedTubeGeo(
    [
      [0, 0, 0],
      [0.12, -0.25, -0.16],
      [0.24, -0.58, -0.08],
      [0.16, -0.88, -0.24],
    ],
    (t) => 0.048 * (1 - t * 0.55),
    10,
    5,
    trackGeo,
  );
  const skinToneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1946a, roughness: 0.7 }));

  for (const ds of EARTH_CORE_CULTURAL_DANCERS) {
    const root = new THREE.Group();
    root.position.set(ds.x, b.floorY, ds.z);
    root.rotation.y = ds.facingYaw;

    const sashMat = trackMat(new THREE.MeshStandardMaterial({ color: ds.sashColor, roughness: 0.65 }));
    const skirt = new THREE.Mesh(dSkirtGeo, sashMat);
    const torso = new THREE.Mesh(
      dTorsoGeo,
      trackMat(new THREE.MeshStandardMaterial({ color: ds.tunicColor, roughness: 0.52 })),
    );
    torso.position.y = 0.86;
    const head = new THREE.Mesh(dHeadGeo, skinToneMat);
    head.position.y = 1.6;
    const crown = new THREE.Mesh(dCrownGeo, goldCoreMat);
    crown.position.y = 0.14;
    head.add(crown);

    const armPivotL = new THREE.Group();
    armPivotL.position.set(-0.2, 1.32, 0.04);
    const armLMesh = new THREE.Mesh(dArmTubeGeo, skinToneMat);
    armLMesh.scale.x = -1;
    const scarfL = new THREE.Mesh(scarfGeo, sashMat);
    scarfL.position.set(-0.24, -0.4, 0.22);
    armPivotL.add(armLMesh, scarfL);

    const armPivotR = new THREE.Group();
    armPivotR.position.set(0.2, 1.32, 0.04);
    const armRMesh = new THREE.Mesh(dArmTubeGeo, skinToneMat);
    const scarfR = new THREE.Mesh(scarfGeo, sashMat);
    scarfR.position.set(0.24, -0.4, 0.22);
    armPivotR.add(armRMesh, scarfR);

    root.add(skirt, torso, head, armPivotL, armPivotR);
    cavernGroup.add(root);
    coreDancers.push({
      root,
      armL: armPivotL,
      armR: armPivotR,
      scarfL,
      scarfR,
      head,
      baseY: b.floorY,
      phase: ds.phase,
    });
  }

  // =========================================================================
  // 7. INSTANCED MINERAL CRYSTALS, SCULPTED DRIPSTONE STALACTITES & TEARDROP EMBERS
  // =========================================================================
  const crystalCount = 32;
  const crysGeo = makeLatheProfileGeo(
    [
      [0, 0],
      [0.9, 0.3],
      [0.75, 1.2],
      [0.45, 2.0],
      [0, 2.75],
    ],
    6,
    trackGeo,
  );
  const crysMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    }),
  );
  const crysInst = new THREE.InstancedMesh(crysGeo, crysMat, crystalCount);
  for (let i = 0; i < crystalCount; i++) {
    let ang = (i / crystalCount) * Math.PI * 2 + seededNoise(i, 51.1) * 0.14;
    const northDelta = Math.atan2(Math.sin(ang + Math.PI * 0.5), Math.cos(ang + Math.PI * 0.5));
    if (Math.abs(northDelta) < 0.34) {
      ang += northDelta >= 0 ? 0.34 - northDelta : -0.34 - northDelta;
    }
    const dist = 70.0 + seededNoise(i, 52.3) * 4.5;
    const sc = 0.9 + seededNoise(i, 53.7) * 1.1;
    _dummy.position.set(b.cx + Math.cos(ang) * dist, b.floorY, b.cz + Math.sin(ang) * dist);
    _dummy.rotation.set(seededNoise(i, 54.1) * 0.25, ang, seededNoise(i, 55.2) * 0.25);
    _dummy.scale.set(sc * 0.8, sc * 1.45, sc * 0.8);
    _dummy.updateMatrix();
    crysInst.setMatrixAt(i, _dummy.matrix);
    _tmpColor.setHex(i % 3 === 0 ? 0xf59e0b : i % 3 === 1 ? 0x10b981 : 0x38bdf8);
    crysInst.setColorAt(i, _tmpColor);
  }
  crysInst.instanceMatrix.needsUpdate = true;
  if (crysInst.instanceColor) crysInst.instanceColor.needsUpdate = true;
  crysInst.computeBoundingSphere();
  cavernGroup.add(crysInst);

  const stalCount = 42;
  const stalGeo = makeLatheProfileGeo(
    [
      [0, -6.2],
      [0.24, -4.4],
      [0.52, -2.5],
      [0.95, -0.8],
      [1.32, 0.2],
      [0, 0.2],
    ],
    7,
    trackGeo,
  );
  const stalInst = new THREE.InstancedMesh(stalGeo, basaltMat, stalCount);
  for (let i = 0; i < stalCount; i++) {
    const ang = (i / stalCount) * Math.PI * 2 + seededNoise(i, 61.1) * 0.2;
    const dist = 20 + seededNoise(i, 62.3) * 51;
    const sc = 0.72 + seededNoise(i, 63.4) * 1.05;
    _dummy.position.set(b.cx + Math.cos(ang) * dist, b.ceilingY + 0.1, b.cz + Math.sin(ang) * dist);
    _dummy.rotation.set(0, ang, 0);
    _dummy.scale.set(sc, sc * 1.1, sc);
    _dummy.updateMatrix();
    stalInst.setMatrixAt(i, _dummy.matrix);
  }
  stalInst.instanceMatrix.needsUpdate = true;
  stalInst.computeBoundingSphere();
  cavernGroup.add(stalInst);

  // Teardrop spirit-flame motes (LatheGeometry, zero plain spheres!)
  const emberCount = 44;
  const emberGeo = makeLatheProfileGeo(
    [
      [0, -0.16],
      [0.12, -0.02],
      [0.09, 0.14],
      [0, 0.28],
    ],
    8,
    trackGeo,
  );
  const emberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  const emberSeeds: Array<{ ang: number; rad: number; baseY: number; speed: number; phase: number }> = [];
  for (let i = 0; i < emberCount; i++) {
    const seed = {
      ang: seededNoise(i, 71.1) * Math.PI * 2,
      rad: 6 + seededNoise(i, 72.2) * 56,
      baseY: b.floorY + 1.5 + seededNoise(i, 73.3) * 10.5,
      speed: 0.16 + seededNoise(i, 74.4) * 0.2,
      phase: seededNoise(i, 75.5) * Math.PI * 2,
    };
    emberSeeds.push(seed);
    _dummy.position.set(b.cx + Math.cos(seed.ang) * seed.rad, seed.baseY, b.cz + Math.sin(seed.ang) * seed.rad);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    emberInst.setMatrixAt(i, _dummy.matrix);
  }
  emberInst.instanceMatrix.needsUpdate = true;
  emberInst.computeBoundingSphere();
  cavernGroup.add(emberInst);

  // Warm geothermal cavern light inside cavernGroup (only active when cavernGroup.visible === true)
  const coreLight = new THREE.PointLight(0xffbe64, 3.8, 145, 1.2);
  coreLight.position.set(b.cx, b.floorY + 18.0, b.cz);
  cavernGroup.add(coreLight);

  return {
    surfaceGroup,
    cavernGroup,
    update: (elapsed: number, activeInCore: boolean, activeOnSurface = true) => {
      if (activeOnSurface) {
        for (let idx = 0; idx < surfaceTorches.length; idx++) {
          const f = 0.85 + Math.sin(elapsed * 11.0 + idx * 1.4) * 0.18;
          surfaceTorches[idx].scale.set(0.95, f, 0.95);
        }
        surfVortexRing.rotation.x = elapsed * 0.95;
      }

      if (!activeInCore) return;

      // Soaring Garuda Pancasila wings & hovering sacred lotus crystal
      garudaBodyGroup.position.y = 8.75 + Math.sin(elapsed * 1.8) * 0.24;
      garudaBodyGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.16;
      const wingFlap = Math.sin(elapsed * 2.8) * 0.22;
      garudaWingPivotL.rotation.z = -0.08 - wingFlap;
      garudaWingPivotR.rotation.z = 0.08 + wingFlap;

      coreOrb.rotation.y = elapsed * 0.65;
      coreOrb.position.y = 5.85 + Math.sin(elapsed * 1.55) * 0.26;
      ring1.rotation.y = elapsed * 0.82;
      ring1.rotation.x = Math.PI * 0.28 + Math.sin(elapsed * 0.5) * 0.12;
      ring2.rotation.y = -elapsed * 0.58;
      ring2.rotation.z = Math.PI * 0.24;
      ring3.rotation.x = elapsed * 0.42;
      ring3.rotation.z = -Math.PI * 0.18;

      // Animated Geothermal Lotus Fountains & Portal Vortex
      for (let f = 0; f < fountainJets.length; f++) {
        const fj = fountainJets[f];
        fj.spinner.rotation.y = elapsed * (0.9 + f * 0.06);
        for (let d = 0; d < fj.droplets.length; d++) {
          const drop = fj.droplets[d];
          const phase = (elapsed * 1.65 + fj.phase + d * 0.4) % 1;
          drop.position.y = 1.15 + Math.sin(phase * Math.PI) * 1.95;
          const s = 0.7 + Math.sin(phase * Math.PI) * 0.45;
          drop.scale.setScalar(s);
        }
      }
      retVortex.rotation.z = -elapsed * 1.1;

      // 10-Story Harmony Tower sacred emblem rotation, swaying lanterns & crown glow
      harmonyTower.orbitEmblemsRing.rotation.y = elapsed * 0.48;
      harmonyTower.crownBeaconMat.emissiveIntensity = 0.95 + Math.sin(elapsed * 2.6) * 0.35;
      for (let l = 0; l < harmonyTower.lanternPivots.length; l++) {
        harmonyTower.lanternPivots[l].rotation.z = Math.sin(elapsed * 2.1 + l * 1.5) * 0.14;
      }

      // Pulse glowing magma ring slightly
      magmaWaterMat.emissiveIntensity = 0.66 + Math.sin(elapsed * 2.2) * 0.14;

      // Animate Nusantara Cultural Dancers + Sampur silk scarves + Pavilion artifacts
      for (const cd of coreDancers) {
        const w = Math.sin(elapsed * 2.6 + cd.phase);
        const s = Math.cos(elapsed * 1.3 + cd.phase);
        cd.root.position.y = cd.baseY + Math.abs(w) * 0.075;
        cd.root.rotation.z = s * 0.05;
        cd.head.rotation.z = -s * 0.16;
        cd.armL.rotation.x = -0.65 + w * 0.42;
        cd.armL.rotation.z = -0.35 - s * 0.24;
        cd.armR.rotation.x = -0.72 - w * 0.38;
        cd.armR.rotation.z = 0.35 + s * 0.24;
        cd.scarfL.rotation.x = Math.sin(elapsed * 4.2 + cd.phase) * 0.28;
        cd.scarfR.rotation.x = Math.cos(elapsed * 4.2 + cd.phase) * 0.28;
      }
      for (const oa of animatedTargets.ondelArms) {
        oa.mesh.rotation.z = Math.sin(elapsed * 2.8 + oa.phase) * 0.24 * oa.dir;
      }
      for (const sw of animatedTargets.swayingArtifacts) {
        sw.mesh.rotation[sw.axis] = Math.sin(elapsed * sw.speed + sw.phase) * sw.amp;
      }

      // Instanced helical teardrop spirit embers
      for (let i = 0; i < emberSeeds.length; i++) {
        const em = emberSeeds[i];
        const a = em.ang + elapsed * em.speed;
        _dummy.position.set(
          b.cx + Math.cos(a) * em.rad,
          em.baseY + Math.sin(elapsed * 1.45 + em.phase) * 1.25,
          b.cz + Math.sin(a) * em.rad,
        );
        const s = 0.72 + Math.sin(elapsed * 3.2 + em.phase) * 0.32;
        _dummy.rotation.set(0, -a, 0);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        emberInst.setMatrixAt(i, _dummy.matrix);
      }
      emberInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      localTex.forEach((t) => t.dispose());
    },
  };
}
