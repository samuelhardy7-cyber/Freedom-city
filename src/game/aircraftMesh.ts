import * as THREE from 'three';
import type { AircraftKind } from './airportAircraftLayout';

export interface AircraftBuildOptions {
  kind: AircraftKind;
  liveryIndex?: number;
  includeLandingGear?: boolean;
  includeContactShadow?: boolean;
  castShadow?: boolean;
  scale?: number;
}

export interface AircraftRig {
  root: THREE.Group;
  kind: AircraftKind;
  propellers: THREE.Object3D[];
  navBeacon: THREE.Mesh | null;
  dispose: () => void;
}

export interface AircraftLiveryPalette {
  name: string;
  bellyHex: string;
  stripePrimaryHex: string;
  stripeAccentHex: string;
  tailColor: number;
  accentColor: number;
  regCode: string;
}

export const AIRCRAFT_LIVERIES: AircraftLiveryPalette[] = [
  {
    name: 'Nusantara Emerald',
    bellyHex: '#0f766e',
    stripePrimaryHex: '#0284c7',
    stripeAccentHex: '#f59e0b',
    tailColor: 0x0f766e,
    accentColor: 0x0284c7,
    regCode: 'PK-NSI',
  },
  {
    name: 'Pacific Azure',
    bellyHex: '#1e3a8a',
    stripePrimaryHex: '#0ea5e9',
    stripeAccentHex: '#fbbf24',
    tailColor: 0x1d4ed8,
    accentColor: 0x0ea5e9,
    regCode: 'PK-AZR',
  },
  {
    name: 'Garuda Crimson',
    bellyHex: '#881337',
    stripePrimaryHex: '#e11d48',
    stripeAccentHex: '#f59e0b',
    tailColor: 0xbe123c,
    accentColor: 0xe11d48,
    regCode: 'PK-GRD',
  },
  {
    name: 'Golden Charter',
    bellyHex: '#1e293b',
    stripePrimaryHex: '#d97706',
    stripeAccentHex: '#38bdf8',
    tailColor: 0x1e293b,
    accentColor: 0xd97706,
    regCode: 'PK-GHC',
  },
];

function safeCreateCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Generates an aerospace fuselage livery texture mapped onto a LatheGeometry
 * where u=0.25 is starboard (+X), u=0.75 is port (-X), u=0.5 is spine (+Y), u=0/1 is belly (-Y),
 * and v runs nose (0 -> canvas bottom) to tail (1 -> canvas top).
 */
function createFuselageLiveryTexture(
  palette: AircraftLiveryPalette,
  kind: 'widebody' | 'bizjet' | 'turboprop',
  maxAnisotropy: number,
): THREE.CanvasTexture | null {
  const canvas = safeCreateCanvas(1024, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base pearlescent aircraft white
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Clean lower-belly curve (bottom ±60 deg around u=0/1, sweeping upward toward tailcone)
  ctx.fillStyle = palette.bellyHex;
  ctx.beginPath();
  ctx.moveTo(0, 466);
  ctx.lineTo(176, 444);
  ctx.lineTo(172, 130);
  ctx.quadraticCurveTo(188, 66, 250, 18);
  ctx.lineTo(0, 18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1024, 466);
  ctx.lineTo(848, 444);
  ctx.lineTo(852, 130);
  ctx.quadraticCurveTo(836, 66, 774, 18);
  ctx.lineTo(1024, 18);
  ctx.closePath();
  ctx.fill();

  // Subtle under-belly ambient shading
  const bellyGradL = ctx.createLinearGradient(0, 0, 110, 0);
  bellyGradL.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
  bellyGradL.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bellyGradL;
  ctx.fillRect(0, 20, 110, 446);

  const bellyGradR = ctx.createLinearGradient(1024, 0, 914, 0);
  bellyGradR.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
  bellyGradR.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bellyGradR;
  ctx.fillRect(914, 20, 110, 446);

  // Starboard (cx=256, spine is +X toward 512) and Port (cx=768, spine is -X toward 512)
  const flankCenters = [
    { cx: 256, dirToSpine: 1 },
    { cx: 768, dirToSpine: -1 },
  ];

  for (const flank of flankCenters) {
    // Sleek sweeping cheatline along fuselage waist (y=68..438)
    const s1 = flank.dirToSpine > 0 ? flank.cx - 32 : flank.cx + 12;
    ctx.fillStyle = palette.stripePrimaryHex;
    ctx.fillRect(s1, 66, 20, 366);

    const s2 = flank.dirToSpine > 0 ? flank.cx - 10 : flank.cx + 4;
    ctx.fillStyle = palette.stripeAccentHex;
    ctx.fillRect(s2, 72, 6, 356);

    // Tall, crisp passenger cabin windows sitting cleanly above the cheatline
    const winX = flank.dirToSpine > 0 ? flank.cx + 6 : flank.cx - 36;
    const winCircumH = kind === 'bizjet' ? 38 : 28;
    const winLenW = kind === 'bizjet' ? 14 : 9;
    const winStep = kind === 'widebody' ? 15 : kind === 'turboprop' ? 20 : 32;
    const yStart = kind === 'bizjet' ? 164 : 114;
    const yEnd = kind === 'bizjet' ? 344 : 374;

    for (let wy = yStart; wy <= yEnd; wy += winStep) {
      // Skip window spacing right where doors sit
      if (
        Math.abs(wy - 392) < 16 ||
        Math.abs(wy - 90) < 16 ||
        (kind === 'widebody' && Math.abs(wy - 246) < 15)
      ) {
        continue;
      }
      // Silver bezel
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(winX - 2, wy - 1.5, winCircumH + 4, winLenW + 3, 4);
      ctx.fill();

      // Deep cockpit-sky glass reflection
      const wGrad = ctx.createLinearGradient(winX, wy, winX + winCircumH, wy);
      wGrad.addColorStop(0, '#091526');
      wGrad.addColorStop(0.55, '#1e3a5f');
      wGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.roundRect(winX, wy, winCircumH, winLenW, 3);
      ctx.fill();
    }

    // Properly oriented vertical passenger doors (tall along X circumference, narrow along Y length)
    const doorYList = kind === 'widebody' ? [86, 244, 390] : [92, 386];
    const doorCircumX = flank.dirToSpine > 0 ? flank.cx - 32 : flank.cx - 56;
    for (const dy of doorYList) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(doorCircumX, dy, 88, 20);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(doorCircumX + 1.5, dy + 1.5, 85, 17);
      // Door porthole window aligned with cabin window row
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(flank.dirToSpine > 0 ? flank.cx + 12 : flank.cx - 30, dy + 6, 18, 8, 2);
      ctx.fill();
      // Red safety arming stripe
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(doorCircumX + 4, dy + 2, 78, 2.5);
    }
  }

  // Subtle fuselage circumferential panel lines
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
  ctx.lineWidth = 1.2;
  for (let py = 54; py < 462; py += 36) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(1024, py);
    ctx.stroke();
  }

  // Flush Curved Wrap-Around Flight Deck Windshield across upper nose crown (centered at x=512 spine)
  const cockpitCenterY = kind === 'widebody' ? 430 : 426;
  const cockpitSpanX = kind === 'widebody' ? 124 : 114;
  const cockpitH = kind === 'widebody' ? 28 : 26;
  ctx.save();
  // Outer titanium windshield frame
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(512 - cockpitSpanX, cockpitCenterY - 6);
  ctx.quadraticCurveTo(512, cockpitCenterY - cockpitH * 0.72, 512 + cockpitSpanX, cockpitCenterY - 6);
  ctx.lineTo(512 + cockpitSpanX - 18, cockpitCenterY + cockpitH);
  ctx.quadraticCurveTo(512, cockpitCenterY + cockpitH * 0.65, 512 - cockpitSpanX + 18, cockpitCenterY + cockpitH);
  ctx.closePath();
  ctx.fill();

  // Dark glossy reflective cockpit glass sweep
  const cg = ctx.createLinearGradient(0, cockpitCenterY - 12, 0, cockpitCenterY + cockpitH);
  cg.addColorStop(0, '#071324');
  cg.addColorStop(0.55, '#1d4ed8');
  cg.addColorStop(1, '#38bdf8');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(512 - cockpitSpanX + 5, cockpitCenterY - 3);
  ctx.quadraticCurveTo(512, cockpitCenterY - cockpitH * 0.58, 512 + cockpitSpanX - 5, cockpitCenterY - 3);
  ctx.lineTo(512 + cockpitSpanX - 20, cockpitCenterY + cockpitH - 4);
  ctx.quadraticCurveTo(512, cockpitCenterY + cockpitH * 0.5, 512 - cockpitSpanX + 20, cockpitCenterY + cockpitH - 4);
  ctx.closePath();
  ctx.fill();

  // Crisp angled cockpit window mullions dividing into 6 realistic flight-deck panes
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  for (const offset of [0, -44, 44, -84, 84]) {
    ctx.beginPath();
    ctx.moveTo(512 + offset, cockpitCenterY - 16);
    ctx.lineTo(512 + offset * 0.88, cockpitCenterY + cockpitH);
    ctx.stroke();
  }
  ctx.restore();

  // Nose Radome weather cone (canvas bottom y=474..512 corresponds to v=0..0.075 at nose tip)
  const radomeGrad = ctx.createLinearGradient(0, 466, 0, 512);
  radomeGrad.addColorStop(0, '#f8fafc');
  radomeGrad.addColorStop(0.35, '#cbd5e1');
  radomeGrad.addColorStop(0.7, '#334155');
  radomeGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = radomeGrad;
  ctx.fillRect(0, 474, 1024, 38);

  // Tail APU brushed steel exhaust cap (canvas top y=0..26 corresponds to v=0.95..1.0)
  const apuGrad = ctx.createLinearGradient(0, 0, 0, 28);
  apuGrad.addColorStop(0, '#334155');
  apuGrad.addColorStop(0.65, '#94a3b8');
  apuGrad.addColorStop(1, '#f8fafc');
  ctx.fillStyle = apuGrad;
  ctx.fillRect(0, 0, 1024, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createAircraftPanelBumpTexture(maxAnisotropy: number): THREE.CanvasTexture | null {
  const canvas = safeCreateCanvas(512, 512);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#606060';
  ctx.lineWidth = 1.5;

  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.fillStyle = '#929292';
  for (let x = 8; x < 512; x += 32) {
    for (let y = 8; y < 512; y += 16) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createApronContactShadowTexture(): THREE.CanvasTexture | null {
  const canvas = safeCreateCanvas(256, 256);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.56)');
  grad.addColorStop(0.5, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a realistic revolved fuselage BufferGeometry pointing forward along -Z
 * with smooth radome nose droop and aerodynamic aft tailcone upsweep.
 */
function createSculptedFuselageGeometry(
  profilePoints: Array<[number, number]>,
  length: number,
  noseDroop: number,
  tailUpsweep: number,
  radialSegments = 26,
): THREE.BufferGeometry {
  const lathePts = profilePoints.map(([zNorm, r]) => new THREE.Vector2(Math.max(0.001, r), zNorm * length));
  const geo = new THREE.LatheGeometry(lathePts, radialSegments);
  // Rotate so -Y becomes -Z (nose) and +Y becomes +Z (tail), with u=0.25 starboard and u=0.75 port
  geo.rotateX(Math.PI * 0.5);

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const halfL = length * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const zn = z / Math.max(0.001, halfL); // -1 nose .. +1 tail

    // Normalize UV.v strictly along physical fuselage length so livery decals never bunch up
    uv.setY(i, Math.min(1, Math.max(0, (zn + 1) * 0.5)));

    if (zn < -0.35) {
      const t = (-zn - 0.35) / 0.65;
      y -= noseDroop * t * t;
    } else if (zn > 0.28) {
      const t = (zn - 0.28) / 0.72;
      y += tailUpsweep * Math.pow(t, 1.55);
    }
    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a true 3D lofted airfoil wing half (+X starboard or -X port) with
 * leading-edge sweep, Yehudi trailing-edge kink, chord/thickness taper, dihedral,
 * and optional curved blended winglet.
 */
function createLoftedAirfoilWing(opts: {
  side: 1 | -1;
  rootX: number;
  span: number;
  rootChord: number;
  midChord: number;
  tipChord: number;
  rootThick: number;
  tipThick: number;
  sweepMid: number;
  sweepTip: number;
  dihedralTip: number;
  wingletHeight?: number;
}): THREE.BufferGeometry {
  const {
    side,
    rootX,
    span,
    rootChord,
    midChord,
    tipChord,
    rootThick,
    tipThick,
    sweepMid,
    sweepTip,
    dihedralTip,
    wingletHeight = 0,
  } = opts;

  // Normalized cambered NACA-inspired cross-section loop (chord u: 0 LE .. 1 TE, thick v)
  const airfoilLoop: Array<[number, number]> = [
    [0.0, 0.0],
    [0.05, 0.36],
    [0.18, 0.56],
    [0.36, 0.62],
    [0.62, 0.44],
    [0.84, 0.22],
    [1.0, 0.02],
    [1.0, -0.02],
    [0.78, -0.16],
    [0.45, -0.34],
    [0.18, -0.36],
    [0.04, -0.22],
  ];

  interface WingStation {
    x: number;
    y: number;
    zLE: number;
    chord: number;
    thick: number;
    cant: number;
  }

  const stations: WingStation[] = [
    { x: rootX * side, y: 0, zLE: -rootChord * 0.45, chord: rootChord, thick: rootThick, cant: 0 },
    {
      x: (rootX + span * 0.34) * side,
      y: dihedralTip * 0.28,
      zLE: -rootChord * 0.45 + sweepMid,
      chord: midChord,
      thick: rootThick * 0.68 + tipThick * 0.32,
      cant: 0,
    },
    {
      x: (rootX + span) * side,
      y: dihedralTip,
      zLE: -rootChord * 0.45 + sweepTip,
      chord: tipChord,
      thick: tipThick,
      cant: 0,
    },
  ];

  if (wingletHeight > 0.01) {
    stations.push({
      x: (rootX + span + wingletHeight * 0.26) * side,
      y: dihedralTip + wingletHeight * 0.48,
      zLE: -rootChord * 0.45 + sweepTip + tipChord * 0.25,
      chord: tipChord * 0.68,
      thick: tipThick * 0.78,
      cant: 0.42,
    });
    stations.push({
      x: (rootX + span + wingletHeight * 0.42) * side,
      y: dihedralTip + wingletHeight,
      zLE: -rootChord * 0.45 + sweepTip + tipChord * 0.52,
      chord: tipChord * 0.42,
      thick: tipThick * 0.55,
      cant: 0.72,
    });
  }

  const ringCount = airfoilLoop.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const vSpan = s / (stations.length - 1);
    const cosC = Math.cos(st.cant);
    const sinC = Math.sin(st.cant);

    for (let p = 0; p < ringCount; p++) {
      const [cu, tv] = airfoilLoop[p];
      const z = st.zLE + cu * st.chord;
      const localThick = tv * st.thick;
      const dx = -localThick * sinC * side;
      const dy = localThick * cosC;
      positions.push(st.x + dx, st.y + dy, z);
      uvs.push(cu, vSpan);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    const baseA = s * ringCount;
    const baseB = (s + 1) * ringCount;
    for (let p = 0; p < ringCount; p++) {
      const pNext = (p + 1) % ringCount;
      const a0 = baseA + p;
      const a1 = baseA + pNext;
      const b0 = baseB + p;
      const b1 = baseB + pNext;
      if (side === 1) {
        indices.push(a0, b0, b1);
        indices.push(a0, b1, a1);
      } else {
        indices.push(a0, b1, b0);
        indices.push(a0, a1, b1);
      }
    }
  }

  // Cap root and tip sections
  const tipStart = (stations.length - 1) * ringCount;
  for (let p = 1; p < ringCount - 1; p++) {
    if (side === 1) {
      indices.push(0, p, p + 1);
      indices.push(tipStart, tipStart + p + 1, tipStart + p);
    } else {
      indices.push(0, p + 1, p);
      indices.push(tipStart, tipStart + p, tipStart + p + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a swept extruded vertical tailfin with dorsal fillet and smooth bevels.
 */
function createSweptTailFinGeometry(
  baseChord: number,
  topChord: number,
  height: number,
  sweepX: number,
  thickness: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-baseChord * 0.55, 0);
  shape.lineTo(-baseChord * 0.82, 0); // dorsal fillet toe
  shape.quadraticCurveTo(-baseChord * 0.58, height * 0.16, sweepX - topChord * 0.5, height);
  shape.lineTo(sweepX + topChord * 0.5, height);
  shape.lineTo(baseChord * 0.45, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: Math.min(0.06, thickness * 0.45),
    bevelSegments: 2,
    curveSegments: 8,
  });
  // Rotate into YZ plane so chord runs along +Z and height along +Y
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateY(-Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a high-bypass turbofan nacelle cowl with open aerodynamic intake ring & tailpipe.
 */
function createTurbofanCowlGeometry(outerR: number, length: number): THREE.BufferGeometry {
  const half = length * 0.5;
  const pts = [
    new THREE.Vector2(outerR * 0.76, -half + 0.08),
    new THREE.Vector2(outerR * 0.88, -half),
    new THREE.Vector2(outerR * 0.99, -half + length * 0.18),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(outerR * 0.92, half * 0.55),
    new THREE.Vector2(outerR * 0.74, half),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export interface AircraftAssetLibrary {
  buildAircraft: (options: AircraftBuildOptions) => AircraftRig;
  dispose: () => void;
}

export function createAircraftAssetLibrary(maxAnisotropy = 4): AircraftAssetLibrary {
  const sharedGeos: THREE.BufferGeometry[] = [];
  const sharedMats: THREE.Material[] = [];
  const sharedTexs: THREE.Texture[] = [];

  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    sharedMats.push(m);
    return m;
  };
  const tt = <T extends THREE.Texture | null>(t: T): T => {
    if (t) sharedTexs.push(t);
    return t;
  };

  const panelBump = tt(createAircraftPanelBumpTexture(maxAnisotropy));
  const shadowTex = tt(createApronContactShadowTexture());

  // Shared PBR Materials
  const wingSilverMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.34,
      ...(panelBump ? { bumpMap: panelBump, bumpScale: 0.006 } : {}),
    }),
  );
  const wingDarkLeadingMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.2,
      metalness: 0.74,
    }),
  );
  const chromeLipMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.14,
      clearcoat: 0.35,
    }),
  );
  const darkMetalMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.72,
    }),
  );
  const tireRubberMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x14171c,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );
  const strutChromeMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.18,
      metalness: 0.86,
    }),
  );
  const cockpitGlassMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1e33,
      roughness: 0.08,
      metalness: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    }),
  );
  const navRedMat = tm(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const navGreenMat = tm(new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  const navWhiteMat = tm(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  const beaconRedMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );
  const contactShadowMat = tm(
    new THREE.MeshBasicMaterial({
      ...(shadowTex ? { map: shadowTex } : {}),
      color: 0x0f172a,
      transparent: true,
      opacity: shadowTex ? 0.88 : 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  // Livery material cache keyed by `${kind}_${liveryIdx}`
  const liveryMatCache = new Map<string, { fuseMat: THREE.Material; tailMat: THREE.Material; accentMat: THREE.Material }>();
  const getLiveryMats = (kind: 'widebody' | 'bizjet' | 'turboprop', liveryIdx: number) => {
    const idx = ((liveryIdx % AIRCRAFT_LIVERIES.length) + AIRCRAFT_LIVERIES.length) % AIRCRAFT_LIVERIES.length;
    const key = `${kind}_${idx}`;
    const existing = liveryMatCache.get(key);
    if (existing) return existing;

    const pal = AIRCRAFT_LIVERIES[idx];
    const tex = tt(createFuselageLiveryTexture(pal, kind, maxAnisotropy));
    const fuseMat = tm(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        ...(tex ? { map: tex } : {}),
        roughness: 0.24,
        metalness: 0.2,
        clearcoat: 0.65,
        clearcoatRoughness: 0.14,
        ...(panelBump ? { bumpMap: panelBump, bumpScale: 0.005 } : {}),
      }),
    );
    const tailMat = tm(
      new THREE.MeshPhysicalMaterial({
        color: pal.tailColor,
        roughness: 0.26,
        metalness: 0.22,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16,
      }),
    );
    const accentMat = tm(
      new THREE.MeshStandardMaterial({
        color: pal.accentColor,
        roughness: 0.3,
        metalness: 0.28,
      }),
    );
    const entry = { fuseMat, tailMat, accentMat };
    liveryMatCache.set(key, entry);
    return entry;
  };

  // Cessna paint materials
  const cessnaBodyMats = AIRCRAFT_LIVERIES.map((pal) => ({
    white: tm(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.16, clearcoat: 0.55 })),
    trim: tm(new THREE.MeshStandardMaterial({ color: pal.tailColor, roughness: 0.32, metalness: 0.25 })),
    gold: tm(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 })),
  }));

  // =========================================================================
  // PRE-BUILT SHARED GEOMETRIES FOR ALL 4 REALISTIC AIRCRAFT CLASSES
  // =========================================================================

  // 1. WIDEBODY AIRLINER (17.6m long, 15.6m span, bottom gear at y=0)
  const wbFuseGeo = tg(
    createSculptedFuselageGeometry(
      [
        [-0.5, 0.01],
        [-0.49, 0.26],
        [-0.46, 0.58],
        [-0.41, 0.94],
        [-0.34, 1.18],
        [-0.22, 1.26],
        [0.0, 1.26],
        [0.24, 1.24],
        [0.37, 0.92],
        [0.46, 0.44],
        [0.5, 0.14],
      ],
      17.6,
      0.34,
      0.72,
      28,
    ),
  );
  const wbBellyFairingGeo = tg(new THREE.CapsuleGeometry(1.12, 3.6, 6, 12));
  const wbWingLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 1.02,
      span: 6.55,
      rootChord: 3.9,
      midChord: 2.35,
      tipChord: 0.92,
      rootThick: 0.34,
      tipThick: 0.12,
      sweepMid: 1.55,
      sweepTip: 3.65,
      dihedralTip: 0.58,
      wingletHeight: 0.92,
    }),
  );
  const wbWingRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 1.02,
      span: 6.55,
      rootChord: 3.9,
      midChord: 2.35,
      tipChord: 0.92,
      rootThick: 0.34,
      tipThick: 0.12,
      sweepMid: 1.55,
      sweepTip: 3.65,
      dihedralTip: 0.58,
      wingletHeight: 0.92,
    }),
  );
  const wbTailFinGeo = tg(createSweptTailFinGeometry(3.2, 1.25, 3.35, 1.85, 0.18));
  const wbHStabLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.22,
      span: 2.65,
      rootChord: 1.55,
      midChord: 1.15,
      tipChord: 0.68,
      rootThick: 0.12,
      tipThick: 0.06,
      sweepMid: 0.55,
      sweepTip: 1.25,
      dihedralTip: 0.22,
    }),
  );
  const wbHStabRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.22,
      span: 2.65,
      rootChord: 1.55,
      midChord: 1.15,
      tipChord: 0.68,
      rootThick: 0.12,
      tipThick: 0.06,
      sweepMid: 0.55,
      sweepTip: 1.25,
      dihedralTip: 0.22,
    }),
  );
  const wbNacelleCowlGeo = tg(createTurbofanCowlGeometry(0.66, 2.25));
  const wbNacelleLipGeo = tg(new THREE.TorusGeometry(0.58, 0.08, 10, 22));
  const wbFanCoreGeo = tg(new THREE.CylinderGeometry(0.54, 0.42, 0.35, 16));
  const wbSpinnerConeGeo = tg(new THREE.ConeGeometry(0.22, 0.44, 14));
  const wbFanBladeGeo = tg(new THREE.BoxGeometry(0.08, 0.48, 0.025));
  const wbExhaustConeGeo = tg(new THREE.ConeGeometry(0.32, 0.95, 14));
  const wbPylonGeo = tg(new THREE.BoxGeometry(0.18, 0.72, 1.65));
  const wbFlapCanoeGeo = tg(new THREE.CapsuleGeometry(0.09, 0.95, 4, 8));

  // 2. PRIVATE BUSINESS JET (12.6m long, 11.2m span, rear engines + T-tail)
  const bjFuseGeo = tg(
    createSculptedFuselageGeometry(
      [
        [-0.5, 0.01],
        [-0.49, 0.15],
        [-0.44, 0.42],
        [-0.37, 0.66],
        [-0.26, 0.74],
        [0.12, 0.74],
        [0.32, 0.62],
        [0.44, 0.3],
        [0.5, 0.08],
      ],
      12.6,
      0.22,
      0.42,
      24,
    ),
  );
  const bjWingLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.62,
      span: 4.85,
      rootChord: 2.4,
      midChord: 1.55,
      tipChord: 0.64,
      rootThick: 0.22,
      tipThick: 0.08,
      sweepMid: 1.1,
      sweepTip: 2.55,
      dihedralTip: 0.35,
      wingletHeight: 0.68,
    }),
  );
  const bjWingRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.62,
      span: 4.85,
      rootChord: 2.4,
      midChord: 1.55,
      tipChord: 0.64,
      rootThick: 0.22,
      tipThick: 0.08,
      sweepMid: 1.1,
      sweepTip: 2.55,
      dihedralTip: 0.35,
      wingletHeight: 0.68,
    }),
  );
  const bjTailFinGeo = tg(createSweptTailFinGeometry(2.1, 1.15, 2.15, 1.35, 0.13));
  const bjHStabLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.04,
      span: 2.1,
      rootChord: 1.05,
      midChord: 0.82,
      tipChord: 0.48,
      rootThick: 0.09,
      tipThick: 0.045,
      sweepMid: 0.42,
      sweepTip: 0.92,
      dihedralTip: 0.0,
    }),
  );
  const bjHStabRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.04,
      span: 2.1,
      rootChord: 1.05,
      midChord: 0.82,
      tipChord: 0.48,
      rootThick: 0.09,
      tipThick: 0.045,
      sweepMid: 0.42,
      sweepTip: 0.92,
      dihedralTip: 0.0,
    }),
  );
  const bjNacelleCowlGeo = tg(createTurbofanCowlGeometry(0.4, 1.85));
  const bjNacelleLipGeo = tg(new THREE.TorusGeometry(0.35, 0.05, 8, 18));

  // 3. TURBOPROP REGIONAL AIRLINER (13.2m long, 12.2m span, high wing + twin turboprops + T-tail + sponson pods)
  const tpFuseGeo = tg(
    createSculptedFuselageGeometry(
      [
        [-0.5, 0.01],
        [-0.49, 0.22],
        [-0.44, 0.56],
        [-0.36, 0.82],
        [-0.22, 0.86],
        [0.18, 0.86],
        [0.36, 0.62],
        [0.46, 0.28],
        [0.5, 0.1],
      ],
      13.2,
      0.24,
      0.55,
      24,
    ),
  );
  const tpWingLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.35,
      span: 5.75,
      rootChord: 2.05,
      midChord: 1.65,
      tipChord: 0.95,
      rootThick: 0.22,
      tipThick: 0.1,
      sweepMid: 0.22,
      sweepTip: 0.55,
      dihedralTip: -0.08,
    }),
  );
  const tpWingRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.35,
      span: 5.75,
      rootChord: 2.05,
      midChord: 1.65,
      tipChord: 0.95,
      rootThick: 0.22,
      tipThick: 0.1,
      sweepMid: 0.22,
      sweepTip: 0.55,
      dihedralTip: -0.08,
    }),
  );
  const tpTailFinGeo = tg(createSweptTailFinGeometry(2.3, 1.2, 2.45, 1.05, 0.15));
  const tpHStabLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.05,
      span: 2.25,
      rootChord: 1.15,
      midChord: 0.92,
      tipChord: 0.58,
      rootThick: 0.1,
      tipThick: 0.05,
      sweepMid: 0.18,
      sweepTip: 0.38,
      dihedralTip: 0.0,
    }),
  );
  const tpHStabRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.05,
      span: 2.25,
      rootChord: 1.15,
      midChord: 0.92,
      tipChord: 0.58,
      rootThick: 0.1,
      tipThick: 0.05,
      sweepMid: 0.18,
      sweepTip: 0.38,
      dihedralTip: 0.0,
    }),
  );
  const tpNacelleGeo = tg(createTurbofanCowlGeometry(0.32, 2.35));
  const tpPropBladeGeo = tg(new THREE.BoxGeometry(0.11, 1.05, 0.03));
  const tpPropSpinnerGeo = tg(new THREE.ConeGeometry(0.22, 0.52, 12));
  const tpSponsonGeo = tg(new THREE.CapsuleGeometry(0.36, 2.1, 6, 12));

  // 4. LIGHT CESSNA 172 SKYHAWK (7.4m long, 8.6m span, stepped cabin, high strutted wing, wheel pants)
  const csCowlingGeo = tg(
    createSculptedFuselageGeometry(
      [
        [-0.5, 0.02],
        [-0.44, 0.28],
        [-0.3, 0.42],
        [0.05, 0.48],
        [0.5, 0.46],
      ],
      1.65,
      0.04,
      0,
      18,
    ),
  );
  const csTailBoomGeo = tg(
    createSculptedFuselageGeometry(
      [
        [-0.5, 0.5],
        [-0.25, 0.42],
        [0.15, 0.26],
        [0.48, 0.12],
        [0.5, 0.04],
      ],
      3.8,
      0,
      0.16,
      18,
    ),
  );
  const csCabinBoxGeo = tg(new THREE.BoxGeometry(0.96, 0.86, 1.75));
  const csWingLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.35,
      span: 3.95,
      rootChord: 1.25,
      midChord: 1.22,
      tipChord: 0.88,
      rootThick: 0.15,
      tipThick: 0.08,
      sweepMid: 0.04,
      sweepTip: 0.12,
      dihedralTip: 0.12,
    }),
  );
  const csWingRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.35,
      span: 3.95,
      rootChord: 1.25,
      midChord: 1.22,
      tipChord: 0.88,
      rootThick: 0.15,
      tipThick: 0.08,
      sweepMid: 0.04,
      sweepTip: 0.12,
      dihedralTip: 0.12,
    }),
  );
  const csTailFinGeo = tg(createSweptTailFinGeometry(1.35, 0.62, 1.25, 0.52, 0.09));
  const csHStabLGeo = tg(
    createLoftedAirfoilWing({
      side: -1,
      rootX: 0.08,
      span: 1.42,
      rootChord: 0.78,
      midChord: 0.68,
      tipChord: 0.48,
      rootThick: 0.07,
      tipThick: 0.04,
      sweepMid: 0.08,
      sweepTip: 0.2,
      dihedralTip: 0,
    }),
  );
  const csHStabRGeo = tg(
    createLoftedAirfoilWing({
      side: 1,
      rootX: 0.08,
      span: 1.42,
      rootChord: 0.78,
      midChord: 0.68,
      tipChord: 0.48,
      rootThick: 0.07,
      tipThick: 0.04,
      sweepMid: 0.08,
      sweepTip: 0.2,
      dihedralTip: 0,
    }),
  );
  const csWheelPantGeo = tg(new THREE.CapsuleGeometry(0.14, 0.46, 5, 10));
  const csPropSpinnerGeo = tg(new THREE.ConeGeometry(0.16, 0.34, 12));
  const csPropBladeGeo = tg(new THREE.BoxGeometry(0.08, 0.86, 0.02));

  // Shared Wheel, Strut, Windshield, Beacon Geometries
  const tireLargeGeo = tg(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14));
  const hubLargeGeo = tg(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10));
  const tireMedGeo = tg(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12));
  const hubMedGeo = tg(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 10));
  const tireSmallGeo = tg(new THREE.CylinderGeometry(0.18, 0.18, 0.13, 12));
  const strutGeo = tg(new THREE.CylinderGeometry(0.06, 0.075, 1.0, 8));
  const navLightGeo = tg(new THREE.SphereGeometry(0.09, 8, 8));
  const contactShadowGeo = tg(new THREE.CircleGeometry(1, 24));

  const addWheelPair = (
    parent: THREE.Group,
    x: number,
    yTop: number,
    z: number,
    tireGeo: THREE.BufferGeometry,
    hubGeo: THREE.BufferGeometry,
    tireRadius: number,
    axleSpread: number,
    isBogie = false,
  ) => {
    const strutHeight = Math.max(0.2, yTop - tireRadius);
    const strut = new THREE.Mesh(strutGeo, strutChromeMat);
    strut.scale.set(1, strutHeight, 1);
    strut.position.set(x, tireRadius + strutHeight * 0.5, z);
    parent.add(strut);

    const zOffsets = isBogie ? [-0.42, 0.42] : [0];
    for (const zo of zOffsets) {
      for (const sx of [-axleSpread, axleSpread]) {
        const wheel = new THREE.Mesh(tireGeo, tireRubberMat);
        wheel.rotation.z = Math.PI * 0.5;
        wheel.position.set(x + sx, tireRadius, z + zo);
        const hub = new THREE.Mesh(hubGeo, chromeLipMat);
        hub.rotation.z = Math.PI * 0.5;
        hub.position.set(x + sx, tireRadius, z + zo);
        parent.add(wheel, hub);
      }
    }
  };

  const buildTurbofanEngine = (
    cowlGeo: THREE.BufferGeometry,
    lipGeo: THREE.BufferGeometry,
    scale = 1,
  ): { eng: THREE.Group; fan: THREE.Group } => {
    const eng = new THREE.Group();
    const cowl = new THREE.Mesh(cowlGeo, wingSilverMat);
    const lip = new THREE.Mesh(lipGeo, chromeLipMat);
    lip.position.z = -1.1 * scale;
    const barrel = new THREE.Mesh(wbFanCoreGeo, darkMetalMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.scale.setScalar(scale);
    barrel.position.z = -0.58 * scale;

    const fan = new THREE.Group();
    fan.position.z = -0.82 * scale;
    const spinner = new THREE.Mesh(wbSpinnerConeGeo, chromeLipMat);
    spinner.rotation.x = -Math.PI * 0.5;
    spinner.scale.setScalar(scale);
    fan.add(spinner);

    for (let b = 0; b < 10; b++) {
      const blade = new THREE.Mesh(wbFanBladeGeo, darkMetalMat);
      const ang = (b / 10) * Math.PI * 2;
      blade.scale.setScalar(scale);
      blade.position.set(Math.cos(ang) * 0.28 * scale, Math.sin(ang) * 0.28 * scale, 0.04 * scale);
      blade.rotation.z = ang + 0.35;
      blade.rotation.y = 0.28;
      fan.add(blade);
    }

    const exhaust = new THREE.Mesh(wbExhaustConeGeo, darkMetalMat);
    exhaust.rotation.x = Math.PI * 0.5;
    exhaust.scale.setScalar(scale);
    exhaust.position.z = 1.08 * scale;

    eng.add(cowl, lip, barrel, fan, exhaust);
    return { eng, fan };
  };

  const buildAircraft = (options: AircraftBuildOptions): AircraftRig => {
    const root = new THREE.Group();
    const liveryIndex = options.liveryIndex ?? 0;
    const includeGear = options.includeLandingGear ?? true;
    const includeShadow = options.includeContactShadow ?? includeGear;
    const castShadow = options.castShadow ?? false;
    const propellers: THREE.Object3D[] = [];
    let navBeacon: THREE.Mesh | null = null;

    const airframe = new THREE.Group();
    root.add(airframe);

    if (options.kind === 'widebody_airliner') {
      const mats = getLiveryMats('widebody', liveryIndex);
      const fuseY = includeGear ? 2.02 : 0;

      const fuse = new THREE.Mesh(wbFuseGeo, mats.fuseMat);
      fuse.position.y = fuseY;
      fuse.castShadow = castShadow;
      airframe.add(fuse);

      const belly = new THREE.Mesh(wbBellyFairingGeo, mats.accentMat);
      belly.rotation.x = Math.PI * 0.5;
      belly.scale.set(1.06, 1, 0.55);
      belly.position.set(0, fuseY - 0.86, 0.25);
      airframe.add(belly);

      const wingL = new THREE.Mesh(wbWingLGeo, wingSilverMat);
      wingL.position.set(0, fuseY - 0.68, -0.35);
      wingL.castShadow = castShadow;
      const wingR = new THREE.Mesh(wbWingRGeo, wingSilverMat);
      wingR.position.set(0, fuseY - 0.68, -0.35);
      wingR.castShadow = castShadow;
      airframe.add(wingL, wingR);

      // Underwing Flap Track Canoe Fairings
      for (const side of [-1, 1]) {
        for (const fx of [2.4, 4.1, 5.7]) {
          const canoe = new THREE.Mesh(wbFlapCanoeGeo, mats.accentMat);
          canoe.rotation.x = Math.PI * 0.5;
          canoe.position.set(side * fx, fuseY - 0.64 + (fx - 1.5) * 0.08, 1.05 + fx * 0.42);
          airframe.add(canoe);
        }
      }

      // Twin High-Bypass Turbofan Engines on Swept Pylons
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(wbPylonGeo, wingDarkLeadingMat);
        pylon.position.set(side * 2.95, fuseY - 0.72, -1.05);
        pylon.rotation.x = 0.14;
        const { eng, fan } = buildTurbofanEngine(wbNacelleCowlGeo, wbNacelleLipGeo, 1.0);
        eng.position.set(side * 2.95, fuseY - 1.02, -1.62);
        airframe.add(pylon, eng);
        propellers.push(fan);
      }

      // Swept Vertical Tailfin with Accent Chevron & Horizontal Stabilizers
      const vTail = new THREE.Mesh(wbTailFinGeo, mats.tailMat);
      vTail.position.set(0, fuseY + 1.05, 6.9);
      vTail.castShadow = castShadow;
      const vTailAccent = new THREE.Mesh(
        tg(new THREE.BoxGeometry(0.32, 0.46, 2.05)),
        mats.accentMat,
      );
      vTailAccent.position.set(0, fuseY + 2.75, 7.65);
      vTailAccent.rotation.x = -0.32;
      const hStabL = new THREE.Mesh(wbHStabLGeo, wingSilverMat);
      hStabL.position.set(0, fuseY + 0.72, 7.25);
      const hStabR = new THREE.Mesh(wbHStabRGeo, wingSilverMat);
      hStabR.position.set(0, fuseY + 0.72, 7.25);
      airframe.add(vTail, vTailAccent, hStabL, hStabR);

      // Navigation Lights + Dorsal Beacon
      const navL = new THREE.Mesh(navLightGeo, navRedMat);
      navL.position.set(-7.9, fuseY - 0.02, 1.75);
      const navR = new THREE.Mesh(navLightGeo, navGreenMat);
      navR.position.set(7.9, fuseY - 0.02, 1.75);
      const tailNav = new THREE.Mesh(navLightGeo, navWhiteMat);
      tailNav.position.set(0, fuseY + 0.72, 8.85);
      navBeacon = new THREE.Mesh(navLightGeo, beaconRedMat);
      navBeacon.position.set(0, fuseY + 1.28, 0.4);
      airframe.add(navL, navR, tailNav, navBeacon);

      if (includeGear) {
        addWheelPair(airframe, 0, fuseY - 0.85, -6.2, tireMedGeo, hubMedGeo, 0.24, 0.18, false);
        addWheelPair(airframe, -1.65, fuseY - 0.78, 0.55, tireLargeGeo, hubLargeGeo, 0.34, 0.24, true);
        addWheelPair(airframe, 1.65, fuseY - 0.78, 0.55, tireLargeGeo, hubLargeGeo, 0.34, 0.24, true);
      }
    } else if (options.kind === 'private_business_jet') {
      const mats = getLiveryMats('bizjet', liveryIndex);
      const fuseY = includeGear ? 1.22 : 0;

      const fuse = new THREE.Mesh(bjFuseGeo, mats.fuseMat);
      fuse.position.y = fuseY;
      fuse.castShadow = castShadow;
      airframe.add(fuse);

      const wingL = new THREE.Mesh(bjWingLGeo, wingSilverMat);
      wingL.position.set(0, fuseY - 0.38, -0.15);
      wingL.castShadow = castShadow;
      const wingR = new THREE.Mesh(bjWingRGeo, wingSilverMat);
      wingR.position.set(0, fuseY - 0.38, -0.15);
      wingR.castShadow = castShadow;
      airframe.add(wingL, wingR);

      // Rear-Mounted Twin Turbofan Nacelles (Gulfstream signature)
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(wbPylonGeo, wingSilverMat);
        pylon.scale.set(0.75, 0.36, 0.68);
        pylon.rotation.z = Math.PI * 0.5;
        pylon.position.set(side * 0.72, fuseY + 0.32, 3.25);
        const { eng, fan } = buildTurbofanEngine(bjNacelleCowlGeo, bjNacelleLipGeo, 0.62);
        eng.position.set(side * 1.12, fuseY + 0.36, 3.3);
        airframe.add(pylon, eng);
        propellers.push(fan);
      }

      // High T-Tail Empennage
      const vTail = new THREE.Mesh(bjTailFinGeo, mats.tailMat);
      vTail.position.set(0, fuseY + 0.58, 4.75);
      vTail.castShadow = castShadow;
      const tBullet = new THREE.Mesh(wbFlapCanoeGeo, mats.accentMat);
      tBullet.rotation.x = Math.PI * 0.5;
      tBullet.scale.set(1.2, 1.35, 1.2);
      tBullet.position.set(0, fuseY + 2.7, 5.95);
      const hStabL = new THREE.Mesh(bjHStabLGeo, wingSilverMat);
      hStabL.position.set(0, fuseY + 2.68, 5.75);
      const hStabR = new THREE.Mesh(bjHStabRGeo, wingSilverMat);
      hStabR.position.set(0, fuseY + 2.68, 5.75);
      airframe.add(vTail, tBullet, hStabL, hStabR);

      const navL = new THREE.Mesh(navLightGeo, navRedMat);
      navL.scale.setScalar(0.78);
      navL.position.set(-5.7, fuseY + 0.08, 1.45);
      const navR = new THREE.Mesh(navLightGeo, navGreenMat);
      navR.scale.setScalar(0.78);
      navR.position.set(5.7, fuseY + 0.08, 1.45);
      navBeacon = new THREE.Mesh(navLightGeo, beaconRedMat);
      navBeacon.scale.setScalar(0.75);
      navBeacon.position.set(0, fuseY + 0.78, 0.1);
      airframe.add(navL, navR, navBeacon);

      if (includeGear) {
        addWheelPair(airframe, 0, fuseY - 0.45, -4.45, tireSmallGeo, hubMedGeo, 0.18, 0.12, false);
        addWheelPair(airframe, -1.18, fuseY - 0.42, 0.7, tireMedGeo, hubMedGeo, 0.24, 0.14, false);
        addWheelPair(airframe, 1.18, fuseY - 0.42, 0.7, tireMedGeo, hubMedGeo, 0.24, 0.14, false);
      }
    } else if (options.kind === 'turboprop_regional') {
      const mats = getLiveryMats('turboprop', liveryIndex);
      const fuseY = includeGear ? 1.24 : 0;

      const fuse = new THREE.Mesh(tpFuseGeo, mats.fuseMat);
      fuse.position.y = fuseY;
      fuse.castShadow = castShadow;
      airframe.add(fuse);

      // Fuselage Gear Sponsons (ATR-72 / Dash-8 lower pod blisters)
      for (const side of [-1, 1]) {
        const sponson = new THREE.Mesh(tpSponsonGeo, mats.accentMat);
        sponson.rotation.x = Math.PI * 0.5;
        sponson.scale.set(0.75, 1.0, 0.65);
        sponson.position.set(side * 0.78, fuseY - 0.46, 0.45);
        airframe.add(sponson);
      }

      // High-Mounted Tapered Wing atop fuselage shoulder
      const wingL = new THREE.Mesh(tpWingLGeo, wingSilverMat);
      wingL.position.set(0, fuseY + 0.74, -0.45);
      wingL.castShadow = castShadow;
      const wingR = new THREE.Mesh(tpWingRGeo, wingSilverMat);
      wingR.position.set(0, fuseY + 0.74, -0.45);
      wingR.castShadow = castShadow;
      airframe.add(wingL, wingR);

      // Twin High-Wing Turboprop Nacelles + 4-Blade Composite Propellers
      for (const side of [-1, 1]) {
        const nac = new THREE.Mesh(tpNacelleGeo, wingSilverMat);
        nac.position.set(side * 2.15, fuseY + 0.62, -1.35);
        const chin = new THREE.Mesh(wbFlapCanoeGeo, darkMetalMat);
        chin.rotation.x = Math.PI * 0.5;
        chin.scale.set(1.1, 0.7, 1.1);
        chin.position.set(side * 2.15, fuseY + 0.34, -2.05);

        const propHub = new THREE.Group();
        propHub.position.set(side * 2.15, fuseY + 0.62, -2.52);
        const spinner = new THREE.Mesh(tpPropSpinnerGeo, chromeLipMat);
        spinner.rotation.x = -Math.PI * 0.5;
        spinner.position.z = -0.18;
        propHub.add(spinner);

        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(tpPropBladeGeo, darkMetalMat);
          const ang = (b / 4) * Math.PI * 2;
          blade.position.set(Math.cos(ang) * 0.52, Math.sin(ang) * 0.52, -0.02);
          blade.rotation.z = ang + Math.PI * 0.5;
          blade.rotation.x = 0.25;
          propHub.add(blade);
        }

        airframe.add(nac, chin, propHub);
        propellers.push(propHub);
      }

      // Tall T-Tail
      const vTail = new THREE.Mesh(tpTailFinGeo, mats.tailMat);
      vTail.position.set(0, fuseY + 0.66, 4.95);
      vTail.castShadow = castShadow;
      const hStabL = new THREE.Mesh(tpHStabLGeo, wingSilverMat);
      hStabL.position.set(0, fuseY + 3.06, 5.75);
      const hStabR = new THREE.Mesh(tpHStabRGeo, wingSilverMat);
      hStabR.position.set(0, fuseY + 3.06, 5.75);
      airframe.add(vTail, hStabL, hStabR);

      const navL = new THREE.Mesh(navLightGeo, navRedMat);
      navL.scale.setScalar(0.8);
      navL.position.set(-6.1, fuseY + 0.68, -0.65);
      const navR = new THREE.Mesh(navLightGeo, navGreenMat);
      navR.scale.setScalar(0.8);
      navR.position.set(6.1, fuseY + 0.68, -0.65);
      navBeacon = new THREE.Mesh(navLightGeo, beaconRedMat);
      navBeacon.scale.setScalar(0.8);
      navBeacon.position.set(0, fuseY + 3.16, 5.85);
      airframe.add(navL, navR, navBeacon);

      if (includeGear) {
        addWheelPair(airframe, 0, fuseY - 0.55, -4.55, tireSmallGeo, hubMedGeo, 0.18, 0.12, false);
        addWheelPair(airframe, -0.95, fuseY - 0.42, 0.45, tireMedGeo, hubMedGeo, 0.24, 0.14, false);
        addWheelPair(airframe, 0.95, fuseY - 0.42, 0.45, tireMedGeo, hubMedGeo, 0.24, 0.14, false);
      }
    } else {
      // LIGHT CESSNA 172 SKYHAWK
      const pal = cessnaBodyMats[liveryIndex % cessnaBodyMats.length];
      const fuseY = includeGear ? 0.92 : 0;

      // Engine cowling nose
      const cowl = new THREE.Mesh(csCowlingGeo, pal.white);
      cowl.position.set(0, fuseY, -2.15);
      cowl.castShadow = castShadow;

      // Cabin core & panoramic wrap glazing
      const cabin = new THREE.Mesh(csCabinBoxGeo, pal.white);
      cabin.position.set(0, fuseY + 0.18, -0.5);
      cabin.castShadow = castShadow;

      const windshield = new THREE.Mesh(
        tg(new THREE.BoxGeometry(0.92, 0.44, 0.56)),
        cockpitGlassMat,
      );
      windshield.position.set(0, fuseY + 0.46, -1.26);
      windshield.rotation.x = 0.62;

      const sideGlass = new THREE.Mesh(
        tg(new THREE.BoxGeometry(1.0, 0.36, 1.38)),
        cockpitGlassMat,
      );
      sideGlass.position.set(0, fuseY + 0.38, -0.45);

      const stripeL = new THREE.Mesh(tg(new THREE.BoxGeometry(0.04, 0.14, 3.1)), pal.trim);
      stripeL.position.set(-0.48, fuseY + 0.04, -1.1);
      const stripeR = stripeL.clone();
      stripeR.position.x = 0.48;

      // Aft tapered tailboom
      const boom = new THREE.Mesh(csTailBoomGeo, pal.white);
      boom.position.set(0, fuseY + 0.08, 1.85);
      boom.castShadow = castShadow;

      // Strut-Braced High Wing
      const wingL = new THREE.Mesh(csWingLGeo, pal.white);
      wingL.position.set(0, fuseY + 0.68, -0.65);
      wingL.castShadow = castShadow;
      const wingR = new THREE.Mesh(csWingRGeo, pal.white);
      wingR.position.set(0, fuseY + 0.68, -0.65);
      wingR.castShadow = castShadow;

      // Iconic Cessna Diagonal Wing Struts (brace from lower cabin up-and-out to high wing underside)
      for (const side of [-1, 1]) {
        const wingStrut = new THREE.Mesh(strutGeo, pal.trim);
        wingStrut.scale.set(0.55, 2.05, 0.55);
        wingStrut.position.set(side * 1.32, fuseY + 0.28, -0.55);
        wingStrut.rotation.z = -side * 1.16;
        airframe.add(wingStrut);
      }

      // Nose 2-Blade Propeller + Chrome Spinner
      const propHub = new THREE.Group();
      propHub.position.set(0, fuseY + 0.02, -3.02);
      const spinner = new THREE.Mesh(csPropSpinnerGeo, chromeLipMat);
      spinner.rotation.x = -Math.PI * 0.5;
      spinner.position.z = -0.14;
      propHub.add(spinner);
      for (let b = 0; b < 2; b++) {
        const blade = new THREE.Mesh(csPropBladeGeo, darkMetalMat);
        blade.position.set(0, b === 0 ? 0.42 : -0.42, -0.02);
        blade.rotation.y = 0.25;
        propHub.add(blade);
      }
      propellers.push(propHub);

      // Swept Dorsal Tailfin + Horizontal Tailplane
      const vTail = new THREE.Mesh(csTailFinGeo, pal.trim);
      vTail.position.set(0, fuseY + 0.32, 2.65);
      const hStabL = new THREE.Mesh(csHStabLGeo, pal.white);
      hStabL.position.set(0, fuseY + 0.28, 3.05);
      const hStabR = new THREE.Mesh(csHStabRGeo, pal.white);
      hStabR.position.set(0, fuseY + 0.28, 3.05);

      const navL = new THREE.Mesh(navLightGeo, navRedMat);
      navL.scale.setScalar(0.65);
      navL.position.set(-4.3, fuseY + 0.78, -0.2);
      const navR = new THREE.Mesh(navLightGeo, navGreenMat);
      navR.scale.setScalar(0.65);
      navR.position.set(4.3, fuseY + 0.78, -0.2);
      navBeacon = new THREE.Mesh(navLightGeo, beaconRedMat);
      navBeacon.scale.setScalar(0.6);
      navBeacon.position.set(0, fuseY + 1.56, 3.25);

      airframe.add(
        cowl,
        cabin,
        windshield,
        sideGlass,
        stripeL,
        stripeR,
        boom,
        wingL,
        wingR,
        propHub,
        vTail,
        hStabL,
        hStabR,
        navL,
        navR,
        navBeacon,
      );

      if (includeGear) {
        // Nose gear + wheel pant fairing
        addWheelPair(airframe, 0, fuseY - 0.25, -2.05, tireSmallGeo, hubMedGeo, 0.18, 0.0, false);
        const nosePant = new THREE.Mesh(csWheelPantGeo, pal.trim);
        nosePant.rotation.x = Math.PI * 0.5;
        nosePant.position.set(0, 0.2, -2.05);
        airframe.add(nosePant);

        // Splayed spring-steel main gear legs + wheel pants (tires flush at y=0)
        for (const side of [-1, 1]) {
          const leg = new THREE.Mesh(strutGeo, pal.white);
          leg.scale.set(0.68, 1.18, 1.1);
          leg.position.set(side * 0.72, 0.45, -0.2);
          leg.rotation.z = side * 0.68;

          const tire = new THREE.Mesh(tireSmallGeo, tireRubberMat);
          tire.rotation.z = Math.PI * 0.5;
          tire.position.set(side * 1.05, 0.18, -0.2);

          const pant = new THREE.Mesh(csWheelPantGeo, pal.trim);
          pant.rotation.x = Math.PI * 0.5;
          pant.position.set(side * 1.05, 0.22, -0.2);
          airframe.add(leg, tire, pant);
        }
      }
    }

    // Soft Grounded Contact Shadow Disc beneath parked aircraft
    if (includeShadow) {
      const shadowDisc = new THREE.Mesh(contactShadowGeo, contactShadowMat);
      shadowDisc.rotation.x = -Math.PI * 0.5;
      shadowDisc.position.y = 0.025;
      const sx =
        options.kind === 'widebody_airliner'
          ? 7.8
          : options.kind === 'turboprop_regional'
            ? 6.1
            : options.kind === 'private_business_jet'
              ? 5.6
              : 4.1;
      const sz =
        options.kind === 'widebody_airliner'
          ? 8.8
          : options.kind === 'turboprop_regional'
            ? 6.7
            : options.kind === 'private_business_jet'
              ? 6.4
              : 3.7;
      shadowDisc.scale.set(sx, sz, 1);
      root.add(shadowDisc);
    }

    if (options.scale !== undefined && options.scale !== 1) {
      root.scale.setScalar(options.scale);
    }

    return {
      root,
      kind: options.kind,
      propellers,
      navBeacon,
      dispose: () => {
        // Geometries/materials/textures are owned by the shared AssetLibrary
      },
    };
  };

  return {
    buildAircraft,
    dispose: () => {
      sharedGeos.forEach((g) => g.dispose());
      sharedMats.forEach((m) => m.dispose());
      sharedTexs.forEach((t) => t.dispose());
    },
  };
}
