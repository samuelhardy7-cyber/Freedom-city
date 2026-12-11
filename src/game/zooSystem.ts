import * as THREE from 'three';
import {
  addSculptedEyePair,
  buildAnatomicalLoft,
  buildCurvedTubePart,
  buildExtrudedOrganicShape,
  buildOrganicLatheDome,
  buildTaperedLimb,
} from './animalAnatomy.ts';
import {
  WEST_ZOO_BRIDGE_BOUNDS,
  ZOO_OCEANARIUM_PLAZA,
  ZOO_RESERVE_BOUNDS,
} from './islandExpansion.ts';
import {
  animateMarineRig,
  createMarineRigFactory,
  type MarineSpecies,
  type SculptedMarineRig,
} from './marineLifeSystem.ts';
import type { ColliderBox } from './types.ts';

export interface ZooHabitatSpec {
  id: string;
  title: string;
  speciesLabel: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  groundColor: number;
}

export const ZOO_HABITATS: ZooHabitatSpec[] = [
  // East Wing (Original 6 Expanded Habitats)
  {
    id: 'hab_elephant',
    title: 'Zona Gajah Asia',
    speciesLabel: '2 Ekor Gajah',
    minX: -182,
    maxX: -160,
    minZ: 112,
    maxZ: 132,
    groundColor: 0x86704c,
  },
  {
    id: 'hab_giraffe',
    title: 'Sabana Jerapah',
    speciesLabel: '2 Ekor Jerapah',
    minX: -155,
    maxX: -137,
    minZ: 112,
    maxZ: 132,
    groundColor: 0xa38b52,
  },
  {
    id: 'hab_lagoon',
    title: 'Laguna Flamingo & Kura-Kura',
    speciesLabel: '5 Flamingo · 2 Penyu',
    minX: -133,
    maxX: -120,
    minZ: 112,
    maxZ: 131,
    groundColor: 0x0e7490,
  },
  {
    id: 'hab_lion',
    title: 'Taman Singa Afrika',
    speciesLabel: '2 Ekor Singa',
    minX: -182,
    maxX: -160,
    minZ: 146,
    maxZ: 168,
    groundColor: 0x9c824e,
  },
  {
    id: 'hab_zebra',
    title: 'Padang Zebra',
    speciesLabel: '3 Ekor Zebra',
    minX: -155,
    maxX: -137,
    minZ: 146,
    maxZ: 168,
    groundColor: 0x5c8a47,
  },
  {
    id: 'hab_panda',
    title: 'Hutan Bambu Panda',
    speciesLabel: '2 Ekor Panda',
    minX: -133,
    maxX: -120,
    minZ: 146,
    maxZ: 168,
    groundColor: 0x457d4b,
  },
  // West Safari Expansion (6 New Spacious Nusantara & Arctic Habitats)
  {
    id: 'hab_tiger',
    title: 'Zona Harimau Sumatra',
    speciesLabel: '2 Harimau Sumatra',
    minX: -213,
    maxX: -190,
    minZ: 112,
    maxZ: 132,
    groundColor: 0x5c7c40,
  },
  {
    id: 'hab_orangutan',
    title: 'Hutan Orangutan Kalimantan',
    speciesLabel: '2 Orangutan Kalimantan',
    minX: -239,
    maxX: -218,
    minZ: 112,
    maxZ: 132,
    groundColor: 0x3b6e3f,
  },
  {
    id: 'hab_rhino',
    title: 'Padang Badak & Kuda Nil',
    speciesLabel: '2 Badak Jawa · 2 Kuda Nil',
    minX: -264,
    maxX: -243,
    minZ: 112,
    maxZ: 132,
    groundColor: 0x7c7056,
  },
  {
    id: 'hab_komodo',
    title: 'Pulau Komodo Nusantara',
    speciesLabel: '2 Naga Komodo',
    minX: -213,
    maxX: -190,
    minZ: 146,
    maxZ: 168,
    groundColor: 0x948058,
  },
  {
    id: 'hab_deer',
    title: 'Taman Rusa & Burung Merak',
    speciesLabel: '3 Rusa Timor · 2 Merak',
    minX: -239,
    maxX: -218,
    minZ: 146,
    maxZ: 168,
    groundColor: 0x4d8244,
  },
  {
    id: 'hab_penguin',
    title: 'Kolam Pinguin & Beruang Kutub',
    speciesLabel: '4 Pinguin · 1 Beruang Kutub',
    minX: -264,
    maxX: -243,
    minZ: 146,
    maxZ: 168,
    groundColor: 0x0284c7,
  },
];

export function getZooEnclosureColliders(): ColliderBox[] {
  const cols: ColliderBox[] = [];
  const y0 = ZOO_RESERVE_BOUNDS.groundY;
  const y1 = y0 + 2.4;

  for (const hab of ZOO_HABITATS) {
    cols.push({
      id: `zoo_${hab.id}`,
      minX: hab.minX,
      maxX: hab.maxX,
      minZ: hab.minZ,
      maxZ: hab.maxZ,
      minY: y0,
      maxY: y1,
      kind: 'prop',
      blocksCamera: false,
    });
  }

  // Grand Zoo Entrance Arch Pillars (wide 5m central gate around z = 119 open!)
  cols.push(
    {
      id: 'zoo_gate_pillar_n',
      minX: -117.5,
      maxX: -115.8,
      minZ: 114.6,
      maxZ: 116.3,
      minY: y0,
      maxY: y0 + 5.2,
      kind: 'prop',
      blocksCamera: false,
    },
    {
      id: 'zoo_gate_pillar_s',
      minX: -117.5,
      maxX: -115.8,
      minZ: 121.7,
      maxZ: 123.4,
      minY: y0,
      maxY: y0 + 5.2,
      kind: 'prop',
      blocksCamera: false,
    },
  );
  return cols;
}

interface AnimatedZooAnimal {
  root: THREE.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  legs?: THREE.Object3D[];
  trunkParts?: THREE.Object3D[];
  ears?: [THREE.Object3D, THREE.Object3D];
  neck?: THREE.Object3D;
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
  arms?: [THREE.Object3D, THREE.Object3D];
  flippers?: [THREE.Object3D, THREE.Object3D];
  isBird?: boolean;
  isWaddle?: boolean;
  isReptile?: boolean;
  baseYOffset?: number;
}

export interface BuiltZooPark {
  group: THREE.Group;
  update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul?: number) => void;
  dispose: () => void;
}

function makeGiraffeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f5c451';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#713f12';
    for (let y = 8; y < 122; y += 20) {
      for (let x = 8; x < 122; x += 20) {
        const jx = (x + (y % 40) * 0.45) % 112;
        ctx.beginPath();
        ctx.moveTo(jx, y - 5);
        ctx.lineTo(jx + 7, y - 2);
        ctx.lineTo(jx + 6, y + 6);
        ctx.lineTo(jx - 3, y + 7);
        ctx.lineTo(jx - 6, y + 1);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeZebraTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#0f172a';
    for (let x = 2; x < 126; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 6, 0);
      ctx.lineTo(x + 2, 64);
      ctx.lineTo(x + 7, 128);
      ctx.lineTo(x + 1, 128);
      ctx.lineTo(x - 3, 64);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTigerTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(0, 94, 128, 34);
    ctx.fillStyle = '#18181b';
    for (let x = 6; x < 126; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 5, 0);
      ctx.lineTo(x + 2, 74);
      ctx.lineTo(x - 1, 88);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpottedDeerTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fef3c7';
    for (let y = 12; y < 118; y += 22) {
      for (let x = 10; x < 118; x += 22) {
        ctx.beginPath();
        ctx.arc(x + ((y * 7) % 10), y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeKomodoScaleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4b5548';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#65735c';
    for (let y = 6; y < 124; y += 10) {
      for (let x = 6; x < 124; x += 10) {
        ctx.beginPath();
        ctx.arc(x + (y % 20 === 6 ? 4 : 0), y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePeacockFanTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 0, 128, 128);
    for (let r = 24; r <= 116; r += 26) {
      const count = Math.floor(r / 9);
      for (let i = 0; i <= count; i++) {
        const a = Math.PI + (i / Math.max(1, count)) * Math.PI;
        const px = 64 + Math.cos(a) * r * 0.48;
        const py = 120 + Math.sin(a) * r * 0.88;
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.ellipse(px, py, 6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.ellipse(px, py, 3.5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeZooSignTexture(
  title: string,
  subtitle: string,
  bg = '#064e3b',
  accent = '#fde047',
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.fillStyle = accent;
    ctx.font = 'bold 31px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 46);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 22px Inter, system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 88);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildZooPark(enableShadows: boolean): BuiltZooPark {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const animals: AnimatedZooAnimal[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T | null): T | null => {
    if (t) textures.push(t);
    return t;
  };
  const texMat = (
    tex: THREE.CanvasTexture | null,
    fallbackColor: number,
    roughness: number,
  ): THREE.MeshStandardMaterial =>
    trackMat(
      tex
        ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness })
        : new THREE.MeshStandardMaterial({ color: fallbackColor, roughness }),
    );

  const zb = ZOO_RESERVE_BOUNDS;
  const gY = zb.groundY;
  const w = zb.maxX - zb.minX;
  const d = zb.maxZ - zb.minZ;

  // 1. Expanded Zoo Peninsula Seawall, Lush Lawn & Walkways
  const seawallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }));
  const lawnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f844c, roughness: 0.92 }));
  const pathMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.82 }));
  const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }));
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 }));
  const iceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.18, metalness: 0.12 }));
  const glassFenceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.55,
      transparent: true,
      opacity: 0.52,
    }),
  );

  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 1.4, 2.2, d + 1.4)), seawallMat);
  plinth.position.set(zb.cx, gY - 1.12, zb.cz);
  plinth.receiveShadow = enableShadows;
  group.add(plinth);

  const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.24, d)), lawnMat);
  lawn.position.set(zb.cx, gY - 0.1, zb.cz);
  lawn.receiveShadow = enableShadows;
  group.add(lawn);

  // South Oceanarium Plaza Wing (x: -204..-174, z: 172..193) seamlessly attached to Zoo South shore
  const op = ZOO_OCEANARIUM_PLAZA;
  const opW = op.maxX - op.minX;
  const opD = op.maxZ - op.minZ;
  const opCx = (op.minX + op.maxX) * 0.5;
  const opCz = (op.minZ + op.maxZ) * 0.5;
  const opPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(opW + 1.2, 2.2, opD + 1.2)), seawallMat);
  opPlinth.position.set(opCx, gY - 1.12, opCz);
  const opDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(opW, 0.24, opD)), lawnMat);
  opDeck.position.set(opCx, gY - 0.1, opCz);
  opDeck.receiveShadow = enableShadows;
  const opApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 0.06, 9.2)), pathMat);
  opApron.position.set(-188.6, gY + 0.02, 172.2);
  opApron.receiveShadow = enableShadows;
  group.add(opPlinth, opDeck, opApron);

  // Twin Aquamarine Marine Guide Bollards framing the Oceanarium North Forecourt (keeps facade sign clear!)
  const ocBollardGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 1.65, 10));
  const ocOrbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    }),
  );
  const ocOrbGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 12));
  for (const px of [-193.0, -184.2]) {
    const bollard = new THREE.Mesh(ocBollardGeo, darkMetalMat);
    bollard.position.set(px, gY + 0.82, 171.2);
    const orb = new THREE.Mesh(ocOrbGeo, ocOrbMat);
    orb.position.set(px, gY + 1.75, 171.2);
    group.add(bollard, orb);
  }

  // 1B. Undersea Glass Approach Corridor ("Koridor Kaca Bawah Laut") leading south to Oceanarium
  const underseaVaultMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const underseaWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      emissive: 0x0284c7,
      emissiveIntensity: 0.26,
      roughness: 0.12,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const underseaCurbMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.25 }));

  const tunArchGeo = trackGeo(new THREE.TorusGeometry(3.2, 0.085, 8, 24, Math.PI));
  for (const tz of [149, 153.5, 158, 162.5, 167, 170.8]) {
    const rib = new THREE.Mesh(tunArchGeo, darkMetalMat);
    rib.position.set(-186, gY + 2.3, tz);
    rib.scale.set(1, 0.56, 1);
    group.add(rib);
  }
  const tunGlassVault = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.16, 3.16, 22.0, 20, 1, true, -Math.PI * 0.5, Math.PI)),
    underseaVaultMat,
  );
  tunGlassVault.rotation.x = Math.PI * 0.5;
  tunGlassVault.scale.set(1, 1, 0.56);
  tunGlassVault.position.set(-186, gY + 2.3, 159.8);
  group.add(tunGlassVault);

  // Flanking crystal-clear marine display basins along West & East edges of corridor (x=-189.2 & x=-182.8)
  for (const bx of [-189.4, -182.6]) {
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.28, 19.6)), underseaCurbMat);
    curb.position.set(bx, gY + 0.14, 159.5);
    const glassWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 2.05, 19.4)), underseaVaultMat);
    glassWall.position.set(bx, gY + 1.3, 159.5);
    const waterFill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 1.92, 19.1)), underseaWaterMat);
    waterFill.position.set(bx, gY + 1.24, 159.5);
    group.add(curb, glassWall, waterFill);
  }

  const corridorSignTex = trackTex(
    makeZooSignTexture('KORIDOR KACA BAWAH LAUT', 'MENUJU OSEANARIUM 10 LANTAI DASAR LAUT ↓', '#082f49', '#38bdf8'),
  );
  const corridorSignMat = trackMat(
    corridorSignTex
      ? new THREE.MeshStandardMaterial({ map: corridorSignTex, emissive: 0x7dd3fc, emissiveMap: corridorSignTex, emissiveIntensity: 0.42 })
      : new THREE.MeshStandardMaterial({ color: 0x082f49 }),
  );
  const corridorSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.95, 0.2)), corridorSignMat);
  corridorSign.position.set(-186, gY + 4.35, 148.6);
  group.add(corridorSign);

  // 1C. Dermaga Kapal Selam (Mini Submarine Dock on Oceanarium Plaza SE wing at -177.2, 181)
  const subDock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.32, 4.4)), timberMat);
  subDock.position.set(-171.2, gY - 0.12, 182.0);
  group.add(subDock);
  const yellowSubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.35 }));
  const subHullGeo = buildAnatomicalLoft(
    [
      { z: -2.2, rx: 0.22, ry: 0.22, y: 0 },
      { z: -1.1, rx: 0.72, ry: 0.72, y: 0 },
      { z: 0.5, rx: 0.78, ry: 0.78, y: 0 },
      { z: 1.8, rx: 0.55, ry: 0.55, y: 0 },
      { z: 2.3, rx: 0.18, ry: 0.18, y: 0 },
    ],
    14,
    trackGeo,
  );
  const subHull = new THREE.Mesh(subHullGeo, yellowSubMat);
  subHull.position.set(-166.5, -0.1, 182.0);
  const subTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.9, 10)), yellowSubMat);
  subTower.position.set(-166.5, 0.85, 182.3);
  const subViewport = new THREE.Mesh(buildOrganicLatheDome(0.42, 0.42, 0.42, 10, 0.1, trackGeo), underseaVaultMat);
  subViewport.position.set(-166.5, -0.08, 184.15);
  group.add(subHull, subTower, subViewport);

  // Cobblestone main East-West grand promenade & North-South cross walkways between all 12 habitats
  const walkEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 2, 0.06, 8.2)), pathMat);
  walkEW.position.set(zb.cx, gY + 0.02, 139);
  walkEW.receiveShadow = enableShadows;
  group.add(walkEW);

  for (const [cx, cw] of [
    [-135, 4.0],
    [-157.5, 4.6],
    [-186, 5.2],
    [-215.5, 4.4],
    [-241, 4.0],
  ] as const) {
    const walkNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw, 0.06, d - 2)), pathMat);
    walkNS.position.set(cx, gY + 0.02, zb.cz);
    walkNS.receiveShadow = enableShadows;
    group.add(walkNS);
  }

  const entryPlaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 0.06, 14)), pathMat);
  entryPlaza.position.set(-115.5, gY + 0.02, 120.5);
  group.add(entryPlaza);

  // Promenade visitor benches & decorative solar park lamps flanking clear walkEW (-262..-122)
  const benchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    }),
  );
  for (const bx of [-254, -228, -202, -170, -146, -126]) {
    for (const [bz, dir] of [[135.4, 1], [142.6, -1]] as const) {
      const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.1, 0.55)), benchMat);
      bSeat.position.set(bx, gY + 0.45, bz);
      const bBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.45, 0.08)), benchMat);
      bBack.position.set(bx, gY + 0.72, bz - dir * 0.24);
      const bLegL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.45, 0.48)), darkMetalMat);
      bLegL.position.set(bx - 0.82, gY + 0.22, bz);
      const bLegR = bLegL.clone();
      bLegR.position.x = bx + 0.82;
      group.add(bSeat, bBack, bLegL, bLegR);
    }
  }
  const lanternGeo = buildOrganicLatheDome(0.22, 0.22, 0.22, 10, 0, trackGeo);
  for (const lx of [-241, -215.5, -186, -157.5, -135]) {
    for (const lz of [134.8, 143.2]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 7)), darkMetalMat);
      pole.position.set(lx, gY + 1.6, lz);
      const globe = new THREE.Mesh(lanternGeo, lanternGlowMat);
      globe.position.set(lx, gY + 3.3, lz);
      group.add(pole, globe);
    }
  }

  // Eastern Boat Pier
  const pierDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.36, 6)), timberMat);
  pierDeck.position.set(-111, gY - 0.14, 150);
  pierDeck.receiveShadow = enableShadows;
  group.add(pierDeck);
  const pileGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 2.6, 8));
  for (const px of [-114.5, -110.5, -106.8]) {
    for (const pz of [147.6, 152.4]) {
      const pile = new THREE.Mesh(pileGeo, timberMat);
      pile.position.set(px, -0.8, pz);
      group.add(pile);
    }
  }

  // West Zoo <-> Pulau Cendekia Timber Footbridge (x: -274.2..-267.8, z: 135.5..142.5)
  const wb = WEST_ZOO_BRIDGE_BOUNDS;
  const wbW = wb.maxX - wb.minX;
  const wbD = wb.maxZ - wb.minZ;
  const wbCx = (wb.minX + wb.maxX) * 0.5;
  const wbCz = (wb.minZ + wb.maxZ) * 0.5;
  const westDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wbW + 1.2, 0.34, wbD)), timberMat);
  westDeck.position.set(wbCx, wb.y - 0.15, wbCz);
  westDeck.receiveShadow = enableShadows;
  group.add(westDeck);
  for (const px of [-273.5, -268.5]) {
    for (const pz of [136.0, 142.0]) {
      const pPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 2.4, 8)), timberMat);
      pPost.position.set(px, -0.5, pz);
      group.add(pPost);
    }
  }
  const westRailGeo = trackGeo(new THREE.BoxGeometry(wbW + 0.8, 0.9, 0.14));
  for (const pz of [135.65, 142.35]) {
    const rail = new THREE.Mesh(westRailGeo, darkMetalMat);
    rail.position.set(wbCx, wb.y + 0.45, pz);
    group.add(rail);
  }
  const wbSignTex = trackTex(
    makeZooSignTexture('JEMBATAN ZOO — KAMPUS', 'AKSES TAMAN MARGASATWA & CENDEKIA', '#14532d', '#fef08a'),
  );
  const wbSignMat = trackMat(
    wbSignTex
      ? new THREE.MeshStandardMaterial({ map: wbSignTex, emissive: 0xfef08a, emissiveMap: wbSignTex, emissiveIntensity: 0.35 })
      : new THREE.MeshStandardMaterial({ color: 0x14532d }),
  );
  const wbSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.0, 6.2)), wbSignMat);
  wbSign.position.set(-268.1, wb.y + 4.3, wbCz);
  for (const pz of [135.8, 142.2]) {
    const pCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 8)), timberMat);
    pCol.position.set(-268.1, wb.y + 2.1, pz);
    group.add(pCol);
  }
  group.add(wbSign);

  // 2. Elevated Zoo Overpass Bridge (starts clear of x=-84 road at -89.2 over KA rail tracks to Zoo Gate)
  const ovDeckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.28 }));
  const ovAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.45 }));

  const approachWalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.08, 6.0)), pathMat);
  approachWalk.position.set(-86.6, 0.14, 82);
  approachWalk.receiveShadow = enableShadows;
  group.add(approachWalk);

  const rampEWLen = Math.hypot(7.3, 4.81);
  const rampEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rampEWLen, 0.36, 5.6)), ovDeckMat);
  rampEW.position.set(-92.85, 2.54, 82);
  rampEW.rotation.z = -Math.atan2(4.81, 7.3);
  rampEW.receiveShadow = enableShadows;
  group.add(rampEW);

  const highEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.6, 0.42, 5.6)), ovDeckMat);
  highEW.position.set(-105.0, 4.95 - 0.21, 82);
  highEW.castShadow = enableShadows;
  highEW.receiveShadow = enableShadows;
  group.add(highEW);

  const highNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.42, 21.5)), ovDeckMat);
  highNS.position.set(-111, 4.95 - 0.21, 92.5);
  highNS.castShadow = enableShadows;
  highNS.receiveShadow = enableShadows;
  group.add(highNS);

  const rampNSLen = Math.hypot(19, 4.75);
  const rampNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.36, rampNSLen)), ovDeckMat);
  rampNS.position.set(-111, 2.58, 112.5);
  rampNS.rotation.x = Math.atan2(4.75, 19);
  rampNS.receiveShadow = enableShadows;
  group.add(rampNS);

  const landingApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.3, 11)), ovDeckMat);
  landingApron.position.set(-112.2, gY - 0.14, 119);
  group.add(landingApron);

  const ovPillarGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 4.8, 10));
  for (const [px, pz] of [
    [-95.2, 82],
    [-104.2, 82],
    [-111, 82],
    [-111, 90],
    [-111, 105],
  ] as const) {
    const p = new THREE.Mesh(ovPillarGeo, darkMetalMat);
    p.position.set(px, 2.4, pz);
    p.castShadow = enableShadows;
    group.add(p);
  }
  const railEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.6, 0.9, 0.12)), ovAccentMat);
  railEW.position.set(-105.0, 5.4, 79.3);
  const railEW2 = railEW.clone();
  railEW2.position.z = 84.7;
  group.add(railEW, railEW2);

  // Liberty SW Overpass Approach Portal Sign (clear of (-84, 84) road)
  const ovPortalTex = trackTex(
    makeZooSignTexture('KEBUN BINATANG & OSEANARIUM', 'JEMBATAN PENYEBERANGAN SATWA →', '#065f46', '#fde047'),
  );
  const ovPortalMat = trackMat(
    ovPortalTex
      ? new THREE.MeshStandardMaterial({ map: ovPortalTex, emissive: 0xfef08a, emissiveMap: ovPortalTex, emissiveIntensity: 0.45 })
      : new THREE.MeshStandardMaterial({ color: 0x065f46 }),
  );
  for (const pz of [79.1, 84.9]) {
    const pCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 4.3, 8)), darkMetalMat);
    pCol.position.set(-89.2, 2.15, pz);
    group.add(pCol);
  }
  const ovPortalSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 1.05, 6.2)), ovPortalMat);
  ovPortalSign.position.set(-89.2, 4.45, 82);
  group.add(ovPortalSign);

  // 3. Grand Entrance Arches (East Liberty, North Jayakarta, South Golden Horizon)
  const archColGeo = trackGeo(new THREE.BoxGeometry(1.1, 5.4, 1.1));
  const pillarN = new THREE.Mesh(archColGeo, timberMat);
  pillarN.position.set(-116.6, gY + 2.7, 115.4);
  const pillarS = new THREE.Mesh(archColGeo, timberMat);
  pillarS.position.set(-116.6, gY + 2.7, 122.6);
  const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.35, 9.2)), ovAccentMat);
  archBeam.position.set(-116.6, gY + 5.65, 119);
  const zooSignTex = trackTex(makeZooSignTexture('TAMAN MARGASATWA NUSANTARA', '12 ZONA SATWA & OSEANARIUM 10 LANTAI'));
  const zooSignMat = trackMat(
    zooSignTex
      ? new THREE.MeshStandardMaterial({
          map: zooSignTex,
          emissive: 0xfef08a,
          emissiveMap: zooSignTex,
          emissiveIntensity: 0.42,
          roughness: 0.3,
        })
      : new THREE.MeshStandardMaterial({ color: 0x064e3b }),
  );
  const gateSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 1.15, 6.8)), zooSignMat);
  gateSign.position.set(-116.6, gY + 5.65, 119);
  group.add(pillarN, pillarS, archBeam, gateSign);

  // North Jayakarta Gate Arch (-241, 108.5) & South Golden Horizon Gate Arch (-135, 171.5)
  for (const [gx, gz, title, sub] of [
    [-241, 108.6, 'GERBANG UTARA JAYAKARTA', 'AKSES LANGSUNG KE KEBUN BINATANG'],
    [-135, 171.4, 'GERBANG SELATAN GOLDEN BAY', 'AKSES LANGSUNG KE ZOO & OSEANARIUM'],
  ] as const) {
    const pW = new THREE.Mesh(archColGeo, timberMat);
    pW.position.set(gx - 3.6, gY + 2.7, gz);
    const pE = new THREE.Mesh(archColGeo, timberMat);
    pE.position.set(gx + 3.6, gY + 2.7, gz);
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.0, 1.25, 1.2)), ovAccentMat);
    beam.position.set(gx, gY + 5.55, gz);
    const gTex = trackTex(makeZooSignTexture(title, sub, '#064e3b', '#fde047'));
    const gMat = trackMat(
      gTex
        ? new THREE.MeshStandardMaterial({ map: gTex, emissive: 0xfef08a, emissiveMap: gTex, emissiveIntensity: 0.38 })
        : new THREE.MeshStandardMaterial({ color: 0x064e3b }),
    );
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 1.05, 1.32)), gMat);
    signBoard.position.set(gx, gY + 5.55, gz);
    group.add(pW, pE, beam, signBoard);
  }

  // 4. All 12 Habitats, Glass Viewing Walls & Educational Signs
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 6));
  for (const hab of ZOO_HABITATS) {
    const hw = hab.maxX - hab.minX;
    const hd = hab.maxZ - hab.minZ;
    const hx = (hab.minX + hab.maxX) * 0.5;
    const hz = (hab.minZ + hab.maxZ) * 0.5;
    const isPool = hab.id === 'hab_lagoon' || hab.id === 'hab_penguin';
    const padMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hab.groundColor,
        roughness: isPool ? 0.16 : 0.9,
        metalness: isPool ? 0.32 : 0,
      }),
    );
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hw, 0.08, hd)), padMat);
    pad.position.set(hx, gY + 0.03, hz);
    pad.receiveShadow = enableShadows;
    group.add(pad);

    const fenceN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hw, 1.05, 0.08)), glassFenceMat);
    fenceN.position.set(hx, gY + 0.55, hab.minZ + 0.1);
    const fenceS = fenceN.clone();
    fenceS.position.z = hab.maxZ - 0.1;
    const fenceW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.05, hd)), glassFenceMat);
    fenceW.position.set(hab.minX + 0.1, gY + 0.55, hz);
    const fenceE = fenceW.clone();
    fenceE.position.x = hab.maxX - 0.1;
    group.add(fenceN, fenceS, fenceW, fenceE);

    for (const [cx, cz] of [
      [hab.minX + 0.1, hab.minZ + 0.1],
      [hab.maxX - 0.1, hab.minZ + 0.1],
      [hab.minX + 0.1, hab.maxZ - 0.1],
      [hab.maxX - 0.1, hab.maxZ - 0.1],
    ]) {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(cx, gY + 0.6, cz);
      group.add(post);
    }

    const signTex = trackTex(makeZooSignTexture(hab.title, hab.speciesLabel, '#0f172a', '#38bdf8'));
    const plaqueMat = trackMat(
      signTex
        ? new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
        : new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }),
    );
    const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.74, 0.14)), plaqueMat);
    plaque.position.set(hx, gY + 1.25, hz > 139 ? hab.minZ - 0.15 : hab.maxZ + 0.15);
    group.add(plaque);
  }

  // Zoo Savanna Trees, Tropical Canopy, Climbing Structures, Icebergs & Bamboo Groves
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f7d44, roughness: 0.82 }));
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.58 }));

  for (const [tx, tz] of [
    [-176, 118],
    [-142, 118],
    [-177, 159],
    [-142, 159],
    [-118.5, 145.5],
    [-118.5, 162.5],
    [-208, 116],
    [-234, 117],
    [-224, 128],
    [-259, 117],
    [-224, 162],
  ]) {
    const tr = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 3.4, 7)), trunkMat);
    tr.position.set(tx, gY + 1.7, tz);
    const crown = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.75, 0)), leafMat);
    crown.scale.set(1.35, 0.72, 1.35);
    crown.position.set(tx, gY + 3.6, tz);
    crown.castShadow = enableShadows;
    group.add(tr, crown);
  }

  const bambooGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 6));
  for (let b = 0; b < 9; b++) {
    const bm = new THREE.Mesh(bambooGeo, bambooMat);
    bm.position.set(-122.5 - (b % 3) * 2.1, gY + 1.9, 148 + Math.floor(b / 3) * 4.5);
    bm.rotation.z = ((b % 2) - 0.5) * 0.08;
    group.add(bm);
  }

  const gymDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.25, 3.2)), timberMat);
  gymDeck.position.set(-228.5, gY + 2.2, 122);
  for (const [px, pz] of [[-230.1, 120.7], [-226.9, 120.7], [-230.1, 123.3], [-226.9, 123.3]]) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 7)), timberMat);
    post.position.set(px, gY + 1.1, pz);
    group.add(post);
  }
  group.add(gymDeck);

  const komodoRock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.1, 0)), rockMat);
  komodoRock.scale.set(1.5, 0.55, 1.1);
  komodoRock.position.set(-201.5, gY + 0.55, 157);
  group.add(komodoRock);

  const mudPool = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.2, 4.4, 0.12, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.15, metalness: 0.25 })),
  );
  mudPool.position.set(-253.5, gY + 0.07, 126);
  group.add(mudPool);

  for (const [ix, iz, sx, sy, sz] of [
    [-253.5, 157, 4.4, 0.45, 3.6],
    [-248.5, 162, 2.4, 0.95, 2.2],
    [-259.0, 152, 2.6, 1.25, 2.4],
  ]) {
    const ice = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.0, 0)), iceMat);
    ice.scale.set(sx, sy, sz);
    ice.position.set(ix, gY + sy * 0.35, iz);
    group.add(ice);
  }

  // =========================================================================
  // 5. Sculpted Realistic Articulated 3D Zoo Animals (Zero Boxes / Zero Spheres)
  // =========================================================================
  const scleraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 }));
  const pupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.08, metalness: 0.25 }));
  const noseDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35 }));
  const hoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.6 }));
  const eyeGeo = buildOrganicLatheDome(1, 0.88, 1, 8, 0.05, trackGeo);
  const pupilGeo = buildOrganicLatheDome(1, 0.92, 0.9, 8, 0.05, trackGeo);
  const footPadGeo = buildOrganicLatheDome(1, 0.45, 1.15, 10, 0.72, trackGeo);

  const marineFactory = createMarineRigFactory(trackGeo, trackMat, (t) => trackTex(t)!, enableShadows);

  // Animated Marine Creatures swimming inside the Undersea Glass Approach Corridor flanking basins
  interface CorridorSwimmer {
    rig: SculptedMarineRig;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    baseY: number;
    speed: number;
    phase: number;
    amp: number;
  }
  const corridorSwimmers: CorridorSwimmer[] = [];
  const tunMarineSpecs: Array<[MarineSpecies, number, number, number, number, number, number, number, number, number]> = [
    ['reef_fish', -189.4, 155, 0.32, 3.8, gY + 1.0, 0.85, 0.2, 0.08, 0],
    ['seahorse', -189.4, 163, 0.22, 2.2, gY + 1.15, 0.48, 1.4, 0.1, 0],
    ['turtle', -182.6, 156, 0.28, 3.6, gY + 1.1, -0.42, 0.8, 0.07, 0],
    ['jellyfish', -182.6, 164, 0.18, 1.4, gY + 1.35, 0.32, 2.1, 0.12, 1],
    ['lionfish', -189.4, 160, 0.28, 2.8, gY + 1.5, -0.58, 2.9, 0.08, 2],
    ['reef_fish', -182.6, 152, 0.3, 3.2, gY + 1.45, 0.92, 1.1, 0.08, 3],
  ];
  for (const [sp, cx, cz, rx, rz, by, spd, ph, amp, v] of tunMarineSpecs) {
    const rig = marineFactory.createRig(sp, v);
    rig.root.userData.isZooAnimal = true;
    rig.root.scale.setScalar(sp === 'turtle' ? 0.56 : 0.72);
    group.add(rig.root);
    animateMarineRig(rig, 0, cx, cz, rx, rz, by, spd, ph, amp);
    corridorSwimmers.push({ rig, cx, cz, rx, rz, baseY: by, speed: spd, phase: ph, amp });
  }

  // 5a. Asian Elephants (anatomical barrel loft + cranial dome + scalloped fan ears + 2-segment S-trunk + curved ivory tusks + hooves)
  const eleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c858e, roughness: 0.82 }));
  const tuskMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 }));
  const eleBodyGeo = buildAnatomicalLoft(
    [
      { z: -1.42, rx: 0.48, ry: 0.56, y: 0.14 },
      { z: -0.9, rx: 0.88, ry: 0.92, y: 0.22, flatBottom: 0.18 },
      { z: -0.15, rx: 1.0, ry: 0.98, y: 0.25, flatBottom: 0.2, pinchTop: 0.12 },
      { z: 0.65, rx: 0.94, ry: 0.96, y: 0.28, flatBottom: 0.18, pinchTop: 0.1 },
      { z: 1.15, rx: 0.66, ry: 0.74, y: 0.28 },
    ],
    14,
    trackGeo,
  );
  const eleHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.42, rx: 0.5, ry: 0.58, y: 0 },
      { z: 0.0, rx: 0.58, ry: 0.64, y: 0.06, pinchTop: 0.18 }, // Asian elephant twin-domed forehead crest
      { z: 0.34, rx: 0.44, ry: 0.48, y: -0.04 },
      { z: 0.56, rx: 0.24, ry: 0.28, y: -0.18 },
    ],
    12,
    trackGeo,
  );
  const eleEarGeo = buildExtrudedOrganicShape(
    [
      [0, 0.42],
      [-0.64, 0.34],
      [-0.78, -0.04],
      [-0.56, -0.48],
      [-0.14, -0.44],
      [0, -0.12],
    ],
    0.065,
    0.02,
    true,
    trackGeo,
  );
  const eleTrunkUpperGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.34, 0.14],
      [0, -0.68, 0.1],
    ],
    (t) => 0.17 * (1 - t * 0.28),
    10,
    9,
    trackGeo,
  );
  const eleTrunkLowerGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.32, -0.02],
      [0, -0.56, 0.22],
      [0, -0.5, 0.38],
    ],
    (t) => 0.12 * (1 - t * 0.55),
    10,
    9,
    trackGeo,
  );
  const eleTuskGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0.02, -0.08, 0.28],
      [0.04, 0.06, 0.54],
      [0.03, 0.22, 0.68],
    ],
    (t) => 0.068 * (1 - t * 0.78),
    10,
    7,
    trackGeo,
  );
  const eleLegGeo = buildTaperedLimb(0.25, 0.21, 1.18, 10, trackGeo);
  const eleTailGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.44, -0.12],
      [0, -0.88, -0.06],
    ],
    (t) => 0.055 * (1 - t * 0.6),
    8,
    6,
    trackGeo,
  );

  [
    { cx: -171, cz: 122, rx: 4.5, rz: 3.4, speed: 0.24, phase: 0, scale: 1.05 },
    { cx: -169, cz: 123, rx: 3.2, rz: 2.5, speed: -0.28, phase: 2.1, scale: 0.78 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    root.scale.setScalar(cfg.scale);
    const body = new THREE.Mesh(eleBodyGeo, eleMat);
    body.position.set(0, 1.38, 0);
    body.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.88, 1.34);
    const headMesh = new THREE.Mesh(eleHeadGeo, eleMat);
    headGroup.add(headMesh);
    addSculptedEyePair(headGroup, 0.38, 0.08, 0.24, 0.055, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.45);

    const earL = new THREE.Mesh(eleEarGeo, eleMat);
    earL.position.set(-0.46, 0.06, -0.1);
    earL.rotation.y = -0.36;
    const earR = new THREE.Mesh(eleEarGeo, eleMat);
    earR.scale.x = -1;
    earR.position.set(0.46, 0.06, -0.1);
    earR.rotation.y = 0.36;
    headGroup.add(earL, earR);

    const trunkMid = new THREE.Group();
    trunkMid.position.set(0, -0.16, 0.48);
    trunkMid.add(new THREE.Mesh(eleTrunkUpperGeo, eleMat));
    const trunkTip = new THREE.Group();
    trunkTip.position.set(0, -0.68, 0.1);
    trunkTip.add(new THREE.Mesh(eleTrunkLowerGeo, eleMat));
    trunkMid.add(trunkTip);
    headGroup.add(trunkMid);

    for (const sx of [-0.24, 0.24]) {
      const tusk = new THREE.Mesh(eleTuskGeo, tuskMat);
      tusk.position.set(sx, -0.24, 0.42);
      headGroup.add(tusk);
    }

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.5, 0.8], [0.5, 0.8], [-0.5, -0.8], [0.5, -0.8]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 1.24, lz);
      lg.add(new THREE.Mesh(eleLegGeo, eleMat));
      const foot = new THREE.Mesh(footPadGeo, hoofMat);
      foot.scale.set(0.24, 0.14, 0.26);
      foot.position.set(0, -1.18, 0.02);
      lg.add(foot);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(eleTailGeo, eleMat);
    tail.position.set(0, 1.56, -1.38);
    root.add(body, headGroup, tail);
    group.add(root);
    animals.push({
      root,
      cx: cfg.cx,
      cz: cfg.cz,
      rx: cfg.rx,
      rz: cfg.rz,
      speed: cfg.speed,
      phase: cfg.phase,
      legs,
      trunkParts: [trunkMid, trunkTip],
      ears: [earL, earR],
      head: headGroup,
      tail,
    });
  });

  // 5b. Giraffes (sloped body loft + curved S-neck + ossicones + narrow muzzle + jointed hooves)
  const girTex = trackTex(makeGiraffeTexture());
  const girMat = texMat(girTex, 0xeab308, 0.68);
  const maneDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.88 }));
  const girBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.92, rx: 0.34, ry: 0.38, y: -0.14 },
      { z: -0.45, rx: 0.48, ry: 0.48, y: -0.04, flatBottom: 0.2 },
      { z: 0.15, rx: 0.52, ry: 0.56, y: 0.06, flatBottom: 0.22 },
      { z: 0.72, rx: 0.44, ry: 0.58, y: 0.18, pinchTop: 0.16 },
      { z: 0.98, rx: 0.28, ry: 0.38, y: 0.24 },
    ],
    12,
    trackGeo,
  );
  const girNeckGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.85, 0.24],
      [0, 1.72, 0.38],
      [0, 2.38, 0.44],
    ],
    (t) => 0.27 - t * 0.12,
    12,
    9,
    trackGeo,
  );
  const girHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.18, rx: 0.15, ry: 0.16, y: 0 },
      { z: 0.08, rx: 0.17, ry: 0.17, y: 0.02 },
      { z: 0.34, rx: 0.1, ry: 0.1, y: -0.04 },
      { z: 0.52, rx: 0.07, ry: 0.07, y: -0.07 },
    ],
    10,
    trackGeo,
  );
  const ossGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.14, -0.02],
      [0, 0.26, -0.04],
    ],
    (t) => 0.036 - t * 0.012,
    6,
    6,
    trackGeo,
  );
  const girEarGeo = buildExtrudedOrganicShape(
    [
      [0, 0],
      [-0.18, 0.08],
      [-0.22, 0.02],
      [-0.06, -0.04],
    ],
    0.03,
    0.008,
    true,
    trackGeo,
  );
  const girLegGeo = buildTaperedLimb(0.115, 0.07, 1.78, 8, trackGeo);
  const girTailGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.45, -0.1],
      [0, -0.88, -0.06],
    ],
    (t) => 0.04 * (1 - t * 0.5),
    7,
    6,
    trackGeo,
  );

  [
    { cx: -146, cz: 122, rx: 4.0, rz: 3.4, speed: 0.22, phase: 0.8 },
    { cx: -146, cz: 123, rx: 2.8, rz: 2.4, speed: -0.26, phase: 3.4 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(girBodyGeo, girMat);
    body.position.set(0, 1.98, 0);
    body.castShadow = enableShadows;

    const neck = new THREE.Group();
    neck.position.set(0, 2.25, 0.74);
    neck.add(new THREE.Mesh(girNeckGeo, girMat));

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.42, 0.5);
    headGroup.add(new THREE.Mesh(girHeadGeo, girMat));
    addSculptedEyePair(headGroup, 0.13, 0.06, 0.08, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.35);
    for (const sx of [-0.075, 0.075]) {
      const oss = new THREE.Mesh(ossGeo, maneDarkMat);
      oss.position.set(sx, 0.14, -0.08);
      const ear = new THREE.Mesh(girEarGeo, girMat);
      ear.scale.x = sx < 0 ? 1 : -1;
      ear.position.set(sx * 1.9, 0.08, -0.12);
      headGroup.add(oss, ear);
    }
    neck.add(headGroup);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz, hy] of [
      [-0.31, 0.65, 1.85],
      [0.31, 0.65, 1.85],
      [-0.31, -0.65, 1.75],
      [0.31, -0.65, 1.75],
    ]) {
      const lg = new THREE.Group();
      lg.position.set(lx, hy, lz);
      lg.add(new THREE.Mesh(girLegGeo, girMat));
      const hoof = new THREE.Mesh(footPadGeo, hoofMat);
      hoof.scale.set(0.11, 0.12, 0.13);
      hoof.position.set(0, -1.78, 0.02);
      lg.add(hoof);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(girTailGeo, maneDarkMat);
    tail.position.set(0, 1.86, -0.92);
    root.add(body, neck, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, neck, tail });
  });

  // 5c. African Lions (feline chest-waist-rump loft + sculpted muzzle + ruffled sunburst mane + S-tail)
  const lionBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.74 }));
  const lionBellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.78 }));
  const lionManeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2d12, roughness: 0.9 }));
  const catBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.78, rx: 0.22, ry: 0.26, y: 0 },
      { z: -0.45, rx: 0.34, ry: 0.34, y: 0.04, flatBottom: 0.18 },
      { z: 0.0, rx: 0.3, ry: 0.31, y: 0.06, flatBottom: 0.25 },
      { z: 0.45, rx: 0.38, ry: 0.4, y: 0.04, flatBottom: 0.16, pinchTop: 0.12 },
      { z: 0.78, rx: 0.28, ry: 0.32, y: 0.06 },
    ],
    12,
    trackGeo,
  );
  const catHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.22, rx: 0.23, ry: 0.23, y: 0 },
      { z: 0.04, rx: 0.25, ry: 0.24, y: 0.01 },
      { z: 0.22, rx: 0.16, ry: 0.15, y: -0.04 },
      { z: 0.36, rx: 0.11, ry: 0.1, y: -0.06 },
    ],
    12,
    trackGeo,
  );
  const catEarGeo = buildExtrudedOrganicShape(
    [
      [-0.06, 0],
      [0.0, 0.14],
      [0.07, 0.01],
    ],
    0.04,
    0.01,
    true,
    trackGeo,
  );
  const lionManePts: Array<[number, number]> = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.48 : 0.36;
    lionManePts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const lionManeCollarGeo = buildExtrudedOrganicShape(lionManePts, 0.28, 0.045, true, trackGeo);
  const catLegGeo = buildTaperedLimb(0.115, 0.08, 0.72, 8, trackGeo);
  const catTailGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.18, -0.35],
      [0, -0.12, -0.68],
      [0, 0.08, -0.84],
    ],
    (t) => 0.044 * (1 - t * 0.45),
    9,
    6,
    trackGeo,
  );

  [
    { cx: -171, cz: 157, rx: 4.5, rz: 3.4, speed: 0.34, phase: 1.2 },
    { cx: -171, cz: 157, rx: 3.0, rz: 2.2, speed: -0.3, phase: 4.1 },
  ].forEach((cfg, idx) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(catBodyGeo, lionBodyMat);
    body.position.set(0, 0.88, 0);
    body.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.14, 0.86);
    headGroup.add(new THREE.Mesh(catHeadGeo, lionBodyMat));
    const muzzle = new THREE.Mesh(footPadGeo, lionBellyMat);
    muzzle.scale.set(0.12, 0.09, 0.14);
    muzzle.position.set(0, -0.05, 0.28);
    const nose = new THREE.Mesh(footPadGeo, noseDarkMat);
    nose.scale.set(0.05, 0.04, 0.04);
    nose.position.set(0, -0.01, 0.38);
    headGroup.add(muzzle, nose);
    addSculptedEyePair(headGroup, 0.13, 0.05, 0.18, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.22);

    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(catEarGeo, idx === 0 ? lionManeMat : lionBodyMat);
      ear.position.set(sx * 0.18, 0.18, -0.02);
      ear.rotation.z = -sx * 0.25;
      headGroup.add(ear);
    }
    if (idx === 0) {
      const mane = new THREE.Mesh(lionManeCollarGeo, lionManeMat);
      mane.position.set(0, 0.02, -0.08);
      headGroup.add(mane);
    }

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.25, 0.56], [0.25, 0.56], [-0.25, -0.56], [0.25, -0.56]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.76, lz);
      lg.add(new THREE.Mesh(catLegGeo, lionBodyMat));
      const paw = new THREE.Mesh(footPadGeo, lionBodyMat);
      paw.scale.set(0.11, 0.09, 0.13);
      paw.position.set(0, -0.71, 0.03);
      lg.add(paw);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(catTailGeo, lionBodyMat);
    tail.position.set(0, 0.94, -0.75);
    root.add(body, headGroup, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup, tail });
  });

  // 5d. Plains Zebras (equine arched neck + standing mane + narrow muzzle + cloven hooves)
  const zebTex = trackTex(makeZebraTexture());
  const zebMat = texMat(zebTex, 0xf8fafc, 0.65);
  const zebBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.8, rx: 0.25, ry: 0.3, y: 0 },
      { z: -0.35, rx: 0.38, ry: 0.4, y: 0.02, flatBottom: 0.16 },
      { z: 0.2, rx: 0.38, ry: 0.42, y: 0.04, flatBottom: 0.18 },
      { z: 0.72, rx: 0.32, ry: 0.4, y: 0.06 },
    ],
    12,
    trackGeo,
  );
  const zebNeckGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.36, 0.18],
      [0, 0.68, 0.34],
    ],
    (t) => 0.24 - t * 0.09,
    8,
    9,
    trackGeo,
  );
  const zebHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.14, rx: 0.14, ry: 0.16, y: 0 },
      { z: 0.08, rx: 0.14, ry: 0.16, y: -0.02 },
      { z: 0.34, rx: 0.09, ry: 0.1, y: -0.08 },
      { z: 0.48, rx: 0.075, ry: 0.08, y: -0.1 },
    ],
    10,
    trackGeo,
  );
  const zebManeGeo = buildExtrudedOrganicShape(
    [
      [-0.08, 0],
      [0.24, 0.62],
      [0.34, 0.58],
      [0.05, -0.02],
    ],
    0.05,
    0.01,
    false,
    trackGeo,
  );
  zebManeGeo.rotateY(Math.PI * 0.5);
  const zebLegGeo = buildTaperedLimb(0.085, 0.06, 0.87, 8, trackGeo);

  [
    { cx: -146, cz: 157, rx: 4.0, rz: 3.4, speed: 0.38, phase: 0.4 },
    { cx: -146, cz: 157, rx: 2.8, rz: 2.6, speed: 0.42, phase: 2.3 },
    { cx: -146, cz: 157, rx: 3.4, rz: 2.1, speed: -0.35, phase: 4.5 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(zebBodyGeo, zebMat);
    body.position.set(0, 1.08, 0);
    body.castShadow = enableShadows;

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.18, 0.62);
    neckGroup.add(new THREE.Mesh(zebNeckGeo, zebMat));
    const mane = new THREE.Mesh(zebManeGeo, noseDarkMat);
    mane.position.set(0, 0.08, -0.08);
    neckGroup.add(mane);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.72, 0.36);
    headGroup.add(new THREE.Mesh(zebHeadGeo, zebMat));
    addSculptedEyePair(headGroup, 0.12, 0.04, 0.06, 0.032, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.36);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(catEarGeo, zebMat);
      ear.scale.set(0.9, 1.35, 1);
      ear.position.set(sx * 0.1, 0.15, -0.08);
      headGroup.add(ear);
    }
    neckGroup.add(headGroup);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.22, 0.56], [0.22, 0.56], [-0.22, -0.56], [0.22, -0.56]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.92, lz);
      lg.add(new THREE.Mesh(zebLegGeo, zebMat));
      const hoof = new THREE.Mesh(footPadGeo, hoofMat);
      hoof.scale.set(0.08, 0.1, 0.1);
      hoof.position.set(0, -0.87, 0.01);
      lg.add(hoof);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(catTailGeo, noseDarkMat);
    tail.scale.set(0.7, 0.85, 0.7);
    tail.position.set(0, 1.14, -0.78);
    root.add(body, neckGroup, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup, neck: neckGroup, tail });
  });

  // 5e. Giant Pandas (contoured ursine body + black shoulder saddle loft + bear snout + dark eye patches)
  const pandaWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
  const pandaBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.84 }));
  const ursineBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.76, rx: 0.34, ry: 0.36, y: 0 },
      { z: -0.35, rx: 0.56, ry: 0.54, y: 0.04, flatBottom: 0.18 },
      { z: 0.15, rx: 0.58, ry: 0.56, y: 0.04, flatBottom: 0.2 },
      { z: 0.68, rx: 0.44, ry: 0.46, y: 0.06 },
    ],
    12,
    trackGeo,
  );
  const pandaCollarGeo = buildAnatomicalLoft(
    [
      { z: 0.14, rx: 0.59, ry: 0.57, y: 0.04 },
      { z: 0.42, rx: 0.58, ry: 0.57, y: 0.05 },
      { z: 0.64, rx: 0.47, ry: 0.48, y: 0.06 },
    ],
    12,
    trackGeo,
  );
  const bearHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.26, rx: 0.32, ry: 0.32, y: 0 },
      { z: 0.02, rx: 0.36, ry: 0.34, y: 0.01 },
      { z: 0.24, rx: 0.24, ry: 0.22, y: -0.05 },
      { z: 0.42, rx: 0.14, ry: 0.13, y: -0.08 },
    ],
    12,
    trackGeo,
  );
  const roundEarGeo = buildExtrudedOrganicShape(
    [
      [-0.1, -0.02],
      [-0.12, 0.11],
      [0, 0.15],
      [0.12, 0.11],
      [0.1, -0.02],
    ],
    0.05,
    0.015,
    true,
    trackGeo,
  );
  const bearLegGeo = buildTaperedLimb(0.16, 0.13, 0.52, 8, trackGeo);

  [
    { cx: -126.5, cz: 154, rx: 2.5, rz: 2.6, speed: 0.22, phase: 0.6 },
    { cx: -126.5, cz: 159, rx: 2.1, rz: 2.2, speed: -0.25, phase: 3.1 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(ursineBodyGeo, pandaWhiteMat);
    body.position.set(0, 0.72, 0);
    body.castShadow = enableShadows;
    const collar = new THREE.Mesh(pandaCollarGeo, pandaBlackMat);
    collar.position.set(0, 0.72, 0);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.06, 0.74);
    headGroup.add(new THREE.Mesh(bearHeadGeo, pandaWhiteMat));
    const nose = new THREE.Mesh(footPadGeo, pandaBlackMat);
    nose.scale.set(0.08, 0.06, 0.07);
    nose.position.set(0, -0.05, 0.43);
    headGroup.add(nose);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(roundEarGeo, pandaBlackMat);
      ear.position.set(sx * 0.27, 0.27, -0.04);
      ear.rotation.z = -sx * 0.35;
      const patch = new THREE.Mesh(footPadGeo, pandaBlackMat);
      patch.scale.set(0.09, 0.08, 0.06);
      patch.position.set(sx * 0.15, 0.06, 0.25);
      headGroup.add(ear, patch);
    }
    addSculptedEyePair(headGroup, 0.15, 0.06, 0.29, 0.032, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.2);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.36, 0.44], [0.36, 0.44], [-0.36, -0.44], [0.36, -0.44]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.56, lz);
      lg.add(new THREE.Mesh(bearLegGeo, pandaBlackMat));
      const paw = new THREE.Mesh(footPadGeo, pandaBlackMat);
      paw.scale.set(0.15, 0.1, 0.17);
      paw.position.set(0, -0.52, 0.03);
      lg.add(paw);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, collar, headGroup);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup });
  });

  // 5f. Flamingos & Lagoon Turtles (teardrop body + folded wings + S-neck + hooked black-tipped beak)
  const flamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.42 }));
  const flamBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.34, rx: 0.06, ry: 0.06, y: 0.04 },
      { z: -0.14, rx: 0.18, ry: 0.18, y: 0.02 },
      { z: 0.12, rx: 0.19, ry: 0.2, y: 0 },
      { z: 0.3, rx: 0.1, ry: 0.12, y: 0.02 },
    ],
    10,
    trackGeo,
  );
  const flamNeckGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.18, 0.12],
      [0, 0.38, -0.02],
      [0, 0.54, 0.08],
    ],
    (t) => 0.045 - t * 0.012,
    10,
    7,
    trackGeo,
  );
  const flamHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.06, rx: 0.065, ry: 0.065, y: 0 },
      { z: 0.06, rx: 0.075, ry: 0.07, y: 0 },
      { z: 0.14, rx: 0.04, ry: 0.04, y: -0.02 },
    ],
    8,
    trackGeo,
  );
  const flamBeakGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.03, 0.08],
      [0, -0.1, 0.1],
    ],
    (t) => 0.032 * (1 - t * 0.72),
    6,
    6,
    trackGeo,
  );
  const flamLegGeo = buildTaperedLimb(0.024, 0.02, 0.66, 6, trackGeo);

  for (let f = 0; f < 5; f++) {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const legL = new THREE.Mesh(flamLegGeo, flamMat);
    legL.position.set(-0.07, 0.66, 0);
    const legR = new THREE.Mesh(flamLegGeo, flamMat);
    legR.position.set(0.07, 0.66, 0);
    const body = new THREE.Mesh(flamBodyGeo, flamMat);
    body.position.set(0, 0.72, 0);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.8, 0.24);
    headGroup.add(new THREE.Mesh(flamNeckGeo, flamMat));
    const skull = new THREE.Mesh(flamHeadGeo, flamMat);
    skull.position.set(0, 0.56, 0.1);
    const beak = new THREE.Mesh(flamBeakGeo, noseDarkMat);
    beak.position.set(0, 0.54, 0.21);
    headGroup.add(skull, beak);
    addSculptedEyePair(headGroup, 0.055, 0.58, 0.15, 0.018, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.35);

    root.add(legL, legR, body, headGroup);
    group.add(root);
    animals.push({
      root,
      cx: -126.5,
      cz: 121.5,
      rx: 3.2,
      rz: 4.5,
      speed: 0.32 + f * 0.06,
      phase: f * 1.25,
      head: headGroup,
      isBird: true,
    });
  }

  [
    { cx: -126.5, cz: 121.5, rx: 2.2, rz: 3.2, speed: 0.18, phase: 0.5 },
    { cx: -126.5, cz: 121.5, rx: 1.9, rz: 2.4, speed: -0.16, phase: 3.7 },
  ].forEach((cfg) => {
    const rig = marineFactory.createRig('turtle');
    rig.root.userData.isZooAnimal = true;
    rig.root.scale.setScalar(0.95);
    group.add(rig.root);
    animals.push({
      root: rig.root,
      ...cfg,
      flippers: rig.flippers as [THREE.Object3D, THREE.Object3D],
      baseYOffset: 0.12,
    });
  });

  // 5g. Sumatran Tigers (muscular striped feline + wide cheek ruff + pale muzzle + dark ears + curved striped tail)
  const tigerTex = trackTex(makeTigerTexture());
  const tigerMat = texMat(tigerTex, 0xea580c, 0.66);
  [
    { cx: -201.5, cz: 122, rx: 5.5, rz: 3.8, speed: 0.36, phase: 0.2 },
    { cx: -201.5, cz: 122, rx: 3.8, rz: 2.8, speed: -0.32, phase: 3.1 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(catBodyGeo, tigerMat);
    body.position.set(0, 0.88, 0);
    body.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.12, 0.86);
    headGroup.add(new THREE.Mesh(catHeadGeo, tigerMat));
    const muzzle = new THREE.Mesh(footPadGeo, pandaWhiteMat);
    muzzle.scale.set(0.13, 0.09, 0.14);
    muzzle.position.set(0, -0.05, 0.27);
    const nose = new THREE.Mesh(footPadGeo, noseDarkMat);
    nose.scale.set(0.05, 0.04, 0.04);
    nose.position.set(0, -0.01, 0.38);
    headGroup.add(muzzle, nose);
    addSculptedEyePair(headGroup, 0.13, 0.05, 0.18, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.22);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(catEarGeo, tigerMat);
      ear.position.set(sx * 0.18, 0.18, -0.02);
      ear.rotation.z = -sx * 0.25;
      headGroup.add(ear);
    }

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.25, 0.56], [0.25, 0.56], [-0.25, -0.56], [0.25, -0.56]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.76, lz);
      lg.add(new THREE.Mesh(catLegGeo, tigerMat));
      const paw = new THREE.Mesh(footPadGeo, pandaWhiteMat);
      paw.scale.set(0.11, 0.09, 0.13);
      paw.position.set(0, -0.71, 0.03);
      lg.add(paw);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(catTailGeo, tigerMat);
    tail.position.set(0, 0.94, -0.75);
    root.add(body, headGroup, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup, tail });
  });

  // 5h. Kalimantan Orangutans (shaggy ape loft + flanged cheek face + swinging long brachiation arms)
  const orangMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.86 }));
  const orangSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 }));
  const orangBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.34, rx: 0.36, ry: 0.32, y: -0.1 },
      { z: -0.06, rx: 0.46, ry: 0.48, y: 0.04 },
      { z: 0.2, rx: 0.44, ry: 0.52, y: 0.16 },
      { z: 0.38, rx: 0.3, ry: 0.32, y: 0.24 },
    ],
    12,
    trackGeo,
  );
  const orangHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.22, rx: 0.24, ry: 0.26, y: 0 },
      { z: 0.04, rx: 0.28, ry: 0.28, y: 0.02 },
      { z: 0.22, rx: 0.2, ry: 0.21, y: -0.03 },
    ],
    10,
    trackGeo,
  );
  const orangFlangeGeo = buildExtrudedOrganicShape(
    [
      [0, 0.22],
      [-0.36, 0.14],
      [-0.38, -0.08],
      [-0.22, -0.24],
      [0.22, -0.24],
      [0.38, -0.08],
      [0.36, 0.14],
    ],
    0.1,
    0.03,
    true,
    trackGeo,
  );
  const orangArmGeo = buildTaperedLimb(0.11, 0.085, 0.86, 8, trackGeo);
  const orangLegGeo = buildTaperedLimb(0.12, 0.095, 0.52, 8, trackGeo);

  [
    { cx: -228.5, cz: 122, rx: 4.5, rz: 4.2, speed: 0.26, phase: 1.0, baseYOffset: 0 },
    { cx: -228.5, cz: 122, rx: 1.2, rz: 0.9, speed: -0.35, phase: 2.4, baseYOffset: 2.3 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const torso = new THREE.Mesh(orangBodyGeo, orangMat);
    torso.position.set(0, 0.78, 0);
    torso.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.38, 0.24);
    headGroup.add(new THREE.Mesh(orangHeadGeo, orangMat));
    const flange = new THREE.Mesh(orangFlangeGeo, orangSkinMat);
    flange.position.set(0, -0.02, 0.14);
    headGroup.add(flange);
    addSculptedEyePair(headGroup, 0.1, 0.04, 0.22, 0.03, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.12);

    const armL = new THREE.Mesh(orangArmGeo, orangMat);
    armL.position.set(-0.46, 1.15, 0.14);
    const armR = new THREE.Mesh(orangArmGeo, orangMat);
    armR.position.set(0.46, 1.15, 0.14);

    const legL = new THREE.Mesh(orangLegGeo, orangMat);
    legL.position.set(-0.22, 0.54, -0.06);
    const legR = new THREE.Mesh(orangLegGeo, orangMat);
    legR.position.set(0.22, 0.54, -0.06);

    root.add(torso, headGroup, armL, armR, legL, legR);
    group.add(root);
    animals.push({
      root,
      cx: cfg.cx,
      cz: cfg.cz,
      rx: cfg.rx,
      rz: cfg.rz,
      speed: cfg.speed,
      phase: cfg.phase,
      head: headGroup,
      arms: [armL, armR],
      legs: [legL, legR, armL, armR],
      baseYOffset: cfg.baseYOffset,
    });
  });

  // 5i. Javan Rhinos & River Hippos (armored dermal folds + curved nasal horn / wide flared snout + hippo jowls)
  const rhinoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 }));
  const hippoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b5b6e, roughness: 0.72 }));
  const rhinoBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.98, rx: 0.38, ry: 0.42, y: 0.05 },
      { z: -0.55, rx: 0.58, ry: 0.58, y: 0.1, flatBottom: 0.24 },
      { z: 0.05, rx: 0.62, ry: 0.6, y: 0.08, flatBottom: 0.26 },
      { z: 0.55, rx: 0.56, ry: 0.62, y: 0.14, pinchTop: 0.16 }, // Javan armored shoulder fold
      { z: 0.96, rx: 0.4, ry: 0.46, y: 0.1 },
    ],
    12,
    trackGeo,
  );
  const rhinoHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.28, rx: 0.3, ry: 0.34, y: 0.06 },
      { z: 0.06, rx: 0.3, ry: 0.32, y: 0.0 },
      { z: 0.38, rx: 0.2, ry: 0.2, y: -0.1 },
      { z: 0.58, rx: 0.14, ry: 0.13, y: -0.14 },
    ],
    10,
    trackGeo,
  );
  const rhinoHornGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.22, 0.06],
      [0, 0.46, -0.02],
    ],
    (t) => 0.095 * (1 - t * 0.78),
    8,
    7,
    trackGeo,
  );
  const rhinoLegGeo = buildTaperedLimb(0.18, 0.15, 0.68, 8, trackGeo);

  [
    { cx: -253.5, cz: 118.5, rx: 5.2, rz: 3.0, speed: 0.24, phase: 0.5 },
    { cx: -253.5, cz: 119.5, rx: 3.6, rz: 2.1, speed: -0.22, phase: 3.6 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(rhinoBodyGeo, rhinoMat);
    body.position.set(0, 0.98, 0);
    body.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.04, 1.12);
    headGroup.add(new THREE.Mesh(rhinoHeadGeo, rhinoMat));
    const horn = new THREE.Mesh(rhinoHornGeo, tuskMat);
    horn.position.set(0, -0.02, 0.44);
    headGroup.add(horn);
    addSculptedEyePair(headGroup, 0.22, 0.02, 0.12, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.4);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(catEarGeo, rhinoMat);
      ear.scale.set(1.2, 1.3, 1);
      ear.position.set(sx * 0.2, 0.26, -0.12);
      headGroup.add(ear);
    }

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.38, 0.66], [0.38, 0.66], [-0.38, -0.66], [0.38, -0.66]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.72, lz);
      lg.add(new THREE.Mesh(rhinoLegGeo, rhinoMat));
      const hoof = new THREE.Mesh(footPadGeo, hoofMat);
      hoof.scale.set(0.17, 0.1, 0.19);
      hoof.position.set(0, -0.68, 0.02);
      lg.add(hoof);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(catTailGeo, rhinoMat);
    tail.scale.set(0.8, 0.75, 0.75);
    tail.position.set(0, 1.0, -0.96);
    root.add(body, headGroup, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup, tail });
  });

  const hippoBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.96, rx: 0.44, ry: 0.42, y: 0 },
      { z: -0.35, rx: 0.72, ry: 0.58, y: 0.02, flatBottom: 0.26 },
      { z: 0.35, rx: 0.72, ry: 0.58, y: 0.02, flatBottom: 0.26 },
      { z: 0.88, rx: 0.54, ry: 0.48, y: 0.04 },
    ],
    12,
    trackGeo,
  );
  const hippoHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.25, rx: 0.38, ry: 0.32, y: 0.04 },
      { z: 0.12, rx: 0.36, ry: 0.28, y: -0.02 },
      { z: 0.46, rx: 0.38, ry: 0.22, y: -0.06, flatBottom: 0.45 }, // Wide flared hippo muzzle
    ],
    12,
    trackGeo,
  );
  const hippoLegGeo = buildTaperedLimb(0.16, 0.14, 0.46, 8, trackGeo);

  [
    { cx: -253.5, cz: 126, rx: 2.2, rz: 2.0, speed: 0.2, phase: 1.4 },
    { cx: -253.5, cz: 126, rx: 1.5, rz: 1.4, speed: -0.18, phase: 4.3 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(hippoBodyGeo, hippoMat);
    body.position.set(0, 0.7, 0);
    body.castShadow = enableShadows;
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 1.02);
    headGroup.add(new THREE.Mesh(hippoHeadGeo, hippoMat));
    addSculptedEyePair(headGroup, 0.24, 0.16, 0.05, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.25);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(roundEarGeo, hippoMat);
      ear.scale.set(0.65, 0.7, 0.6);
      ear.position.set(sx * 0.24, 0.24, -0.12);
      headGroup.add(ear);
    }
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.4, 0.54], [0.4, 0.54], [-0.4, -0.54], [0.4, -0.54]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.48, lz);
      lg.add(new THREE.Mesh(hippoLegGeo, hippoMat));
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, headGroup);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup });
  });

  // 5j. Komodo Dragons (flat-bellied monitor body loft + tapering snout + long sweeping sinusoidal tail + splayed limbs)
  const komTex = trackTex(makeKomodoScaleTexture());
  const komMat = texMat(komTex, 0x4b5548, 0.78);
  const komBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.92, rx: 0.22, ry: 0.16, y: 0, flatBottom: 0.45 },
      { z: -0.35, rx: 0.36, ry: 0.24, y: 0.02, flatBottom: 0.5 },
      { z: 0.25, rx: 0.36, ry: 0.24, y: 0.02, flatBottom: 0.5 },
      { z: 0.72, rx: 0.24, ry: 0.2, y: 0.04, flatBottom: 0.45 },
    ],
    12,
    trackGeo,
  );
  const komHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.12, rx: 0.2, ry: 0.16, y: 0, flatBottom: 0.4 },
      { z: 0.18, rx: 0.16, ry: 0.13, y: -0.01, flatBottom: 0.45 },
      { z: 0.5, rx: 0.09, ry: 0.07, y: -0.03, flatBottom: 0.5 },
    ],
    10,
    trackGeo,
  );
  const komTailGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0.08, -0.06, -0.52],
      [-0.1, -0.1, -1.06],
      [0.04, -0.12, -1.58],
    ],
    (t) => 0.19 * (1 - t * 0.85),
    12,
    8,
    trackGeo,
  );
  const komLegGeo = buildTaperedLimb(0.09, 0.055, 0.34, 7, trackGeo);
  const tongueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }));
  const komTongueGeo = buildExtrudedOrganicShape(
    [
      [-0.02, 0],
      [-0.015, 0.16],
      [-0.04, 0.24],
      [0, 0.18],
      [0.04, 0.24],
      [0.015, 0.16],
      [0.02, 0],
    ],
    0.012,
    0.002,
    false,
    trackGeo,
  );
  komTongueGeo.rotateX(Math.PI * 0.5);

  [
    { cx: -201.5, cz: 157, rx: 5.5, rz: 4.5, speed: 0.26, phase: 0.9 },
    { cx: -201.5, cz: 157, rx: 3.8, rz: 3.2, speed: -0.28, phase: 3.8 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(komBodyGeo, komMat);
    body.position.set(0, 0.34, 0);
    body.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.39, 0.82);
    headGroup.add(new THREE.Mesh(komHeadGeo, komMat));
    const tongue = new THREE.Mesh(komTongueGeo, tongueMat);
    tongue.position.set(0, -0.04, 0.5);
    headGroup.add(tongue);
    addSculptedEyePair(headGroup, 0.13, 0.04, 0.22, 0.028, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.45);

    const tail = new THREE.Mesh(komTailGeo, komMat);
    tail.position.set(0, 0.3, -0.86);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz, sx] of [[-0.3, 0.48, -1], [0.3, 0.48, 1], [-0.3, -0.48, -1], [0.3, -0.48, 1]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.32, lz);
      lg.rotation.z = sx * 0.42;
      lg.add(new THREE.Mesh(komLegGeo, komMat));
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, headGroup, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: headGroup, tail, isReptile: true });
  });

  // 5k. Spotted Rusa Deer & Iridescent Peacocks (hab_deer)
  const deerTex = trackTex(makeSpottedDeerTexture());
  const deerMat = texMat(deerTex, 0xb45309, 0.68);
  const antlerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.48 }));
  const deerBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.64, rx: 0.19, ry: 0.24, y: 0 },
      { z: -0.22, rx: 0.28, ry: 0.31, y: 0.02, flatBottom: 0.18 },
      { z: 0.22, rx: 0.27, ry: 0.32, y: 0.04, flatBottom: 0.2 },
      { z: 0.58, rx: 0.22, ry: 0.28, y: 0.06 },
    ],
    10,
    trackGeo,
  );
  const deerNeckGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.28, 0.12],
      [0, 0.54, 0.18],
    ],
    (t) => 0.145 - t * 0.05,
    7,
    8,
    trackGeo,
  );
  const deerHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.12, rx: 0.1, ry: 0.11, y: 0 },
      { z: 0.08, rx: 0.1, ry: 0.11, y: -0.01 },
      { z: 0.28, rx: 0.055, ry: 0.055, y: -0.05 },
    ],
    9,
    trackGeo,
  );
  const antlerGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0.08, 0.22, -0.04],
      [0.14, 0.42, 0.04],
      [0.1, 0.52, 0.14],
    ],
    (t) => 0.028 * (1 - t * 0.62),
    7,
    6,
    trackGeo,
  );
  const deerLegGeo = buildTaperedLimb(0.065, 0.042, 0.74, 7, trackGeo);

  [
    { cx: -228.5, cz: 157, rx: 4.8, rz: 4.5, speed: 0.36, phase: 0.3, stag: true },
    { cx: -228.5, cz: 157, rx: 3.4, rz: 3.1, speed: 0.4, phase: 2.1, stag: false },
    { cx: -228.5, cz: 157, rx: 2.5, rz: 2.2, speed: -0.34, phase: 4.2, stag: false },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(deerBodyGeo, deerMat);
    body.position.set(0, 0.9, 0);
    body.castShadow = enableShadows;

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 1.04, 0.48);
    neckGroup.add(new THREE.Mesh(deerNeckGeo, deerMat));

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0.2);
    headGroup.add(new THREE.Mesh(deerHeadGeo, deerMat));
    addSculptedEyePair(headGroup, 0.085, 0.03, 0.08, 0.024, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.38);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(catEarGeo, deerMat);
      ear.scale.set(0.85, 1.35, 1);
      ear.position.set(sx * 0.08, 0.1, -0.06);
      ear.rotation.z = -sx * 0.42;
      headGroup.add(ear);
      if (cfg.stag) {
        const ant = new THREE.Mesh(antlerGeo, antlerMat);
        ant.scale.x = sx;
        ant.position.set(sx * 0.05, 0.1, -0.05);
        headGroup.add(ant);
      }
    }
    neckGroup.add(headGroup);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.18, 0.44], [0.18, 0.44], [-0.18, -0.44], [0.18, -0.44]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.78, lz);
      lg.add(new THREE.Mesh(deerLegGeo, deerMat));
      const hoof = new THREE.Mesh(footPadGeo, hoofMat);
      hoof.scale.set(0.055, 0.08, 0.075);
      hoof.position.set(0, -0.74, 0.01);
      lg.add(hoof);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, neckGroup);
    group.add(root);
    animals.push({
      root,
      cx: cfg.cx,
      cz: cfg.cz,
      rx: cfg.rx,
      rz: cfg.rz,
      speed: cfg.speed,
      phase: cfg.phase,
      legs,
      head: headGroup,
      neck: neckGroup,
    });
  });

  const peacockBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.25 }));
  const peacockFanTex = trackTex(makePeacockFanTexture());
  const peacockFanMat = trackMat(
    peacockFanTex
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: peacockFanTex,
          emissive: 0x047857,
          emissiveIntensity: 0.18,
          roughness: 0.38,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4, side: THREE.DoubleSide }),
  );
  const peaBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.34, rx: 0.08, ry: 0.08, y: 0.04 },
      { z: -0.1, rx: 0.18, ry: 0.19, y: 0.01 },
      { z: 0.14, rx: 0.18, ry: 0.2, y: 0 },
      { z: 0.32, rx: 0.09, ry: 0.12, y: 0.03 },
    ],
    10,
    trackGeo,
  );
  const peaFanPts: Array<[number, number]> = [[0, 0]];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    const r = i % 2 === 0 ? 0.88 : 0.78;
    peaFanPts.push([Math.cos(a) * r, Math.sin(a) * r * 0.92]);
  }
  const peaFanGeo = buildExtrudedOrganicShape(peaFanPts, 0.025, 0.008, true, trackGeo);
  const peaBeakGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, -0.01, 0.09],
    ],
    (t) => 0.025 * (1 - t * 0.8),
    5,
    6,
    trackGeo,
  );

  [
    { cx: -228.5, cz: 157, rx: 5.5, rz: 5.2, speed: 0.3, phase: 1.5 },
    { cx: -228.5, cz: 157, rx: 4.2, rz: 3.8, speed: -0.28, phase: 4.9 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(peaBodyGeo, peacockBodyMat);
    body.position.set(0, 0.46, 0);
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0.26);
    headGroup.add(new THREE.Mesh(flamNeckGeo, peacockBodyMat));
    const headSkull = new THREE.Mesh(flamHeadGeo, peacockBodyMat);
    headSkull.position.set(0, 0.55, 0.08);
    const beak = new THREE.Mesh(peaBeakGeo, antlerMat);
    beak.position.set(0, 0.54, 0.18);
    headGroup.add(headSkull, beak);
    addSculptedEyePair(headGroup, 0.055, 0.57, 0.13, 0.018, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.35);

    const fan = new THREE.Mesh(peaFanGeo, peacockFanMat);
    fan.position.set(0, 0.56, -0.28);
    fan.rotation.x = -0.18;

    const legL = new THREE.Mesh(flamLegGeo, hoofMat);
    legL.scale.set(1, 0.62, 1);
    legL.position.set(-0.07, 0.42, 0);
    const legR = legL.clone();
    legR.position.x = 0.07;

    root.add(legL, legR, body, headGroup, fan);
    group.add(root);
    animals.push({ root, ...cfg, head: headGroup, tail: fan, isBird: true });
  });

  // 5l. Penguins & Polar Bear (hab_penguin)
  const pengBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48 }));
  const pengWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 }));
  const pengBeakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 }));
  const pengTorsoGeo = buildAnatomicalLoft(
    [
      { z: -0.08, rx: 0.16, ry: 0.16, y: -0.22 },
      { z: -0.02, rx: 0.22, ry: 0.28, y: 0.0 },
      { z: 0.04, rx: 0.2, ry: 0.24, y: 0.2 },
      { z: 0.06, rx: 0.13, ry: 0.14, y: 0.34 },
    ],
    12,
    trackGeo,
  );
  pengTorsoGeo.rotateX(-Math.PI * 0.5);
  const pengWingGeo = buildExtrudedOrganicShape(
    [
      [0, 0.18],
      [-0.08, 0.02],
      [-0.06, -0.28],
      [0.02, -0.24],
      [0.05, 0.08],
    ],
    0.03,
    0.01,
    true,
    trackGeo,
  );
  const pengFootGeo = buildExtrudedOrganicShape(
    [
      [-0.04, 0],
      [-0.1, 0.16],
      [0, 0.2],
      [0.1, 0.16],
      [0.04, 0],
    ],
    0.028,
    0.008,
    false,
    trackGeo,
  );
  pengFootGeo.rotateX(Math.PI * 0.5);

  for (let p = 0; p < 4; p++) {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const back = new THREE.Mesh(pengTorsoGeo, pengBlackMat);
    back.position.y = 0.44;
    const belly = new THREE.Mesh(pengTorsoGeo, pengWhiteMat);
    belly.scale.set(0.84, 0.86, 0.82);
    belly.position.set(0, 0.43, 0.06);
    const beak = new THREE.Mesh(peaBeakGeo, pengBeakMat);
    beak.scale.set(1.3, 1.4, 1.6);
    beak.position.set(0, 0.72, 0.18);
    addSculptedEyePair(root, 0.075, 0.76, 0.14, 0.022, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.28);

    const wingL = new THREE.Mesh(pengWingGeo, pengBlackMat);
    wingL.position.set(-0.22, 0.48, 0);
    wingL.rotation.z = 0.18;
    const wingR = wingL.clone();
    wingR.scale.x = -1;
    wingR.position.x = 0.22;
    wingR.rotation.z = -0.18;

    const footL = new THREE.Mesh(pengFootGeo, pengBeakMat);
    footL.position.set(-0.1, 0.04, 0.06);
    const footR = footL.clone();
    footR.position.x = 0.1;

    root.add(back, belly, beak, wingL, wingR, footL, footR);
    group.add(root);
    animals.push({
      root,
      cx: -253.5,
      cz: 157,
      rx: 3.6,
      rz: 3.2,
      speed: (p % 2 === 0 ? 1 : -1) * (0.34 + p * 0.05),
      phase: p * 1.55,
      isWaddle: true,
      baseYOffset: 0.14,
    });
  }

  // Polar Bear (arctic ursine loft + elongated snout + sculpted ears + padded arctic paws)
  const polarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.76 }));
  const polarBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.98, rx: 0.42, ry: 0.44, y: 0 },
      { z: -0.42, rx: 0.66, ry: 0.64, y: 0.06, flatBottom: 0.2 },
      { z: 0.25, rx: 0.64, ry: 0.62, y: 0.06, flatBottom: 0.2 },
      { z: 0.88, rx: 0.46, ry: 0.48, y: 0.08 },
    ],
    12,
    trackGeo,
  );
  const polarLegGeo = buildTaperedLimb(0.185, 0.15, 0.72, 9, trackGeo);
  {
    const root = new THREE.Group();
    root.userData.isZooAnimal = true;
    const body = new THREE.Mesh(polarBodyGeo, polarMat);
    body.position.set(0, 0.98, 0);
    body.castShadow = enableShadows;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.24, 1.05);
    headGroup.add(new THREE.Mesh(bearHeadGeo, polarMat));
    const nose = new THREE.Mesh(footPadGeo, noseDarkMat);
    nose.scale.set(0.08, 0.06, 0.07);
    nose.position.set(0, -0.05, 0.43);
    headGroup.add(nose);
    for (const sx of [-1, 1] as const) {
      const ear = new THREE.Mesh(roundEarGeo, polarMat);
      ear.scale.set(0.78, 0.82, 0.8);
      ear.position.set(sx * 0.24, 0.25, -0.05);
      headGroup.add(ear);
    }
    addSculptedEyePair(headGroup, 0.14, 0.06, 0.28, 0.03, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.2);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.4, 0.66], [0.4, 0.66], [-0.4, -0.66], [0.4, -0.66]]) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.76, lz);
      lg.add(new THREE.Mesh(polarLegGeo, polarMat));
      const paw = new THREE.Mesh(footPadGeo, polarMat);
      paw.scale.set(0.17, 0.1, 0.2);
      paw.position.set(0, -0.72, 0.04);
      lg.add(paw);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, headGroup);
    group.add(root);
    animals.push({
      root,
      cx: -253.5,
      cz: 156,
      rx: 4.5,
      rz: 4.2,
      speed: 0.2,
      phase: 2.2,
      legs,
      head: headGroup,
    });
  }

  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    const nextX = a.cx + Math.cos(a.phase) * a.rx;
    const nextZ = a.cz + Math.sin(a.phase) * a.rz;
    const dx = -Math.sin(a.phase) * a.rx * a.speed;
    const dz = Math.cos(a.phase) * a.rz * a.speed;
    a.root.position.set(nextX, gY + 0.04 + (a.baseYOffset ?? 0), nextZ);
    a.root.rotation.y = Math.atan2(dx, dz);
  }

  return {
    group,
    update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul = 1.0) => {
      const distSq = (playerX - zb.cx) * (playerX - zb.cx) + (playerZ - zb.cz) * (playerZ - zb.cz);
      const maxDistSq = 285 * cullingMul * (285 * cullingMul);
      const inRange = distSq <= maxDistSq;
      for (let i = 0; i < animals.length; i++) {
        animals[i].root.visible = inRange;
      }
      for (let i = 0; i < corridorSwimmers.length; i++) {
        corridorSwimmers[i].rig.root.visible = inRange;
      }
      if (!inRange) return;

      for (let i = 0; i < corridorSwimmers.length; i++) {
        const cs = corridorSwimmers[i];
        animateMarineRig(cs.rig, elapsedTime, cs.cx, cs.cz, cs.rx, cs.rz, cs.baseY, cs.speed, cs.phase, cs.amp);
      }

      for (let i = 0; i < animals.length; i++) {
        const a = animals[i];
        const ang = elapsedTime * a.speed + a.phase;
        const nextX = a.cx + Math.cos(ang) * a.rx;
        const nextZ = a.cz + Math.sin(ang) * a.rz;
        const dx = -Math.sin(ang) * a.rx * a.speed;
        const dz = Math.cos(ang) * a.rz * a.speed;
        a.root.position.set(nextX, gY + 0.04 + (a.baseYOffset ?? 0), nextZ);
        a.root.rotation.y = Math.atan2(dx, dz);
        a.root.rotation.z = a.isWaddle ? Math.sin(elapsedTime * 6.5 + a.phase) * 0.14 : 0;

        const stride = elapsedTime * 5.2 + a.phase;
        if (a.legs && a.legs.length >= 4) {
          const swing = Math.sin(stride) * (a.isReptile ? 0.34 : 0.28);
          a.legs[0].rotation.x = swing;
          a.legs[3].rotation.x = swing;
          a.legs[1].rotation.x = -swing;
          a.legs[2].rotation.x = -swing;
        }
        if (a.flippers) {
          const flap = Math.sin(elapsedTime * 3.2 + a.phase) * 0.38;
          a.flippers[0].rotation.z = flap;
          a.flippers[1].rotation.z = -flap;
        }
        if (a.trunkParts) {
          a.trunkParts[0].rotation.x = Math.sin(elapsedTime * 1.7 + a.phase) * 0.22;
          a.trunkParts[1].rotation.x = Math.cos(elapsedTime * 2.1 + a.phase) * 0.28;
        }
        if (a.ears) {
          const flap = Math.sin(elapsedTime * 2.8 + a.phase) * 0.22;
          a.ears[0].rotation.y = -0.35 - flap;
          a.ears[1].rotation.y = 0.35 + flap;
        }
        if (a.neck) {
          a.neck.rotation.x = Math.sin(elapsedTime * 1.3 + a.phase) * 0.12;
        }
        if (a.head) {
          a.head.rotation.x = (a.isBird ? 0.24 : 0.12) * Math.sin(elapsedTime * 1.9 + a.phase);
        }
        if (a.tail) {
          a.tail.rotation.y = Math.sin(elapsedTime * (a.isReptile ? 4.4 : 3.2) + a.phase) * (a.isReptile ? 0.22 : 0.16);
        }
      }
    },
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
