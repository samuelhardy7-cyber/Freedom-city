import * as THREE from 'three';
import {
  addSculptedEyePair,
  buildAnatomicalLoft,
  buildCurvedTubePart,
  buildExtrudedOrganicShape,
  buildOrganicLatheDome,
} from './animalAnatomy.ts';
import { WATER_SURFACE_Y } from './worldData.ts';

export type MarineSpecies =
  | 'dolphin'
  | 'turtle'
  | 'shark'
  | 'whale'
  | 'jellyfish'
  | 'manta_ray'
  | 'reef_fish'
  | 'orca'
  | 'hammerhead'
  | 'narwhal'
  | 'swordfish'
  | 'sunfish'
  | 'lionfish'
  | 'seahorse'
  | 'octopus'
  | 'giant_squid'
  | 'anglerfish';

export const ALL_MARINE_SPECIES: readonly MarineSpecies[] = [
  'dolphin',
  'turtle',
  'shark',
  'whale',
  'jellyfish',
  'manta_ray',
  'reef_fish',
  'orca',
  'hammerhead',
  'narwhal',
  'swordfish',
  'sunfish',
  'lionfish',
  'seahorse',
  'octopus',
  'giant_squid',
  'anglerfish',
];

export interface MarineHabitatZone {
  id: string;
  label: string;
  cx: number;
  cz: number;
  radius: number;
}

/**
 * Verified open-ocean zones clear of all 8 cities, 14 bridges, 4 islands, Junction Pier, and Zoo Peninsula + Oceanarium Plaza.
 */
export const MARINE_HABITAT_ZONES: MarineHabitatZone[] = [
  { id: 'bay_liberty_east', label: 'Teluk Lumba-Lumba Liberty', cx: 162, cz: 46, radius: 34 },
  { id: 'bay_emerald_west', label: 'Terumbu Penyu Emerald', cx: 168, cz: -52, radius: 32 },
  { id: 'bay_golden_strait', label: 'Selat Paus Horizon', cx: 158, cz: 215, radius: 32 },
  { id: 'bay_zoo_lagoon', label: 'Perairan Barat Daya Kebun Binatang', cx: -222, cz: 215, radius: 28 },
  { id: 'bay_northern_reef', label: 'Terumbu Karang Utara', cx: -156, cz: -214, radius: 30 },
  { id: 'bay_mataram_south', label: 'Selat Mataram Timur', cx: 318, cz: -152, radius: 26 },
];

export interface SculptedMarineRig {
  species: MarineSpecies;
  root: THREE.Group;
  tail?: THREE.Object3D;
  flippers?: THREE.Object3D[];
  bell?: THREE.Object3D;
  pectoralWings?: [THREE.Object3D, THREE.Object3D];
  tentacles?: THREE.Object3D[];
  dorsalFin?: THREE.Object3D;
  lure?: THREE.Object3D;
}

interface AnimatedMarineCreature extends SculptedMarineRig {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
  jumpAmp: number;
}

export interface BuiltMarineLife {
  group: THREE.Group;
  update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul?: number) => void;
  dispose: () => void;
}

function makeTurtleShellTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#365314';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#d9f99d';
    ctx.lineWidth = 3;
    for (let y = 16; y < 128; y += 32) {
      for (let x = 16; x < 128; x += 32) {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = x + Math.cos(a) * 13;
          const py = y + Math.sin(a) * 13;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = '#4d7c0f';
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLionfishStripeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(0, 0, 128, 64);
    for (let x = 0; x < 128; x += 14) {
      ctx.fillStyle = '#be123c';
      ctx.fillRect(x, 0, 7, 64);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x + 2, 0, 2, 64);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface MarineRigFactory {
  createRig: (species: MarineSpecies, variant?: number) => SculptedMarineRig;
}

export function createMarineRigFactory(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  enableShadows = false,
): MarineRigFactory {
  const scleraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
  const pupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.08, metalness: 0.25 }));
  const eyeGeo = buildOrganicLatheDome(1, 0.88, 1, 8, 0.05, trackGeo);
  const pupilGeo = buildOrganicLatheDome(1, 0.92, 0.9, 8, 0.05, trackGeo);

  // Materials
  const dolphinTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.22, metalness: 0.16 }));
  const dolphinBellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28 }));
  const turtleShellTex = makeTurtleShellTexture();
  if (turtleShellTex) trackTex(turtleShellTex);
  const turtleShellMat = trackMat(
    turtleShellTex
      ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: turtleShellTex, roughness: 0.42 })
      : new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.42 }),
  );
  const turtleSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.54 }));
  const sharkTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.28, metalness: 0.2 }));
  const sharkTipMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }));
  const hammerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.3, metalness: 0.18 }));
  const whaleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.34, metalness: 0.14 }));
  const orcaBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b1120, roughness: 0.2, metalness: 0.24 }));
  const narwhalBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.34, metalness: 0.14 }));
  const ivoryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.26, metalness: 0.12 }));
  const swordfishMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.22, metalness: 0.36 }));
  const sunfishMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.48, metalness: 0.14 }));
  const lionTex = makeLionfishStripeTexture();
  if (lionTex) trackTex(lionTex);
  const lionMat = trackMat(
    lionTex
      ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: lionTex, roughness: 0.36 })
      : new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.36 }),
  );
  const lionSpineMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfda4af,
      emissive: 0x9f1239,
      emissiveIntensity: 0.18,
      roughness: 0.32,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const seahorseMats = [0xf59e0b, 0xfb7185, 0xfacc15].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.42 })),
  );
  const octopusMats = [0xe11d48, 0xc2410c, 0x9333ea].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.38 })),
  );
  const squidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0x9f1239,
      emissiveIntensity: 0.28,
      roughness: 0.26,
    }),
  );
  const anglerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.56, metalness: 0.18 }));
  const anglerTeethMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
  const anglerLureMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.5,
      roughness: 0.12,
    }),
  );
  const mantaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.18 }));
  const mantaBellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36 }));
  const fishMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.28, metalness: 0.15 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.26, metalness: 0.22 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.14 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.28, metalness: 0.15 })),
  ];
  const jellyMats = [0x38bdf8, 0xe879f9, 0x2dd4bf].map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.72,
        roughness: 0.18,
        transparent: true,
        opacity: 0.8,
      }),
    ),
  );

  // 1. Dolphin anatomical lofted torso + curved dorsal + sculpted horizontal tail fluke
  const dolBodyGeo = buildAnatomicalLoft(
    [
      { z: -1.18, rx: 0.08, ry: 0.11, y: 0.02 },
      { z: -0.78, rx: 0.18, ry: 0.24, y: 0.03 },
      { z: -0.22, rx: 0.33, ry: 0.38, y: 0.04, flatBottom: 0.14 },
      { z: 0.32, rx: 0.34, ry: 0.38, y: 0.02, flatBottom: 0.18 },
      { z: 0.78, rx: 0.25, ry: 0.28, y: 0.01 },
      { z: 1.05, rx: 0.16, ry: 0.18, y: -0.02 },
      { z: 1.38, rx: 0.05, ry: 0.05, y: -0.06 },
    ],
    14,
    trackGeo,
  );
  const dolDorsalGeo = buildExtrudedOrganicShape(
    [
      [-0.08, 0],
      [-0.28, 0.44],
      [-0.08, 0.36],
      [0.24, 0.02],
    ],
    0.055,
    0.015,
    true,
    trackGeo,
  );
  dolDorsalGeo.rotateY(Math.PI * 0.5);
  const dolPecGeo = buildExtrudedOrganicShape(
    [
      [0, 0],
      [-0.38, -0.14],
      [-0.22, -0.26],
      [0.08, -0.08],
    ],
    0.04,
    0.012,
    true,
    trackGeo,
  );
  dolPecGeo.rotateX(Math.PI * 0.46);
  const dolFlukeGeo = buildExtrudedOrganicShape(
    [
      [0, 0.06],
      [0.44, -0.18],
      [0.14, -0.12],
      [0, -0.05],
      [-0.14, -0.12],
      [-0.44, -0.18],
    ],
    0.05,
    0.014,
    true,
    trackGeo,
  );
  dolFlukeGeo.rotateX(Math.PI * 0.5);

  // 2. Sea Turtle carapace + tapered skin torso + sculpted curved flippers
  const turShellGeo = buildAnatomicalLoft(
    [
      { z: -0.62, rx: 0.16, ry: 0.07, y: 0.04, flatBottom: 0.72 },
      { z: -0.32, rx: 0.44, ry: 0.22, y: 0.06, flatBottom: 0.65, pinchTop: 0.12 },
      { z: 0.05, rx: 0.54, ry: 0.26, y: 0.07, flatBottom: 0.68, pinchTop: 0.1 },
      { z: 0.42, rx: 0.46, ry: 0.22, y: 0.05, flatBottom: 0.65 },
      { z: 0.62, rx: 0.24, ry: 0.1, y: 0.02, flatBottom: 0.7 },
    ],
    14,
    trackGeo,
  );
  const turHeadGeo = buildAnatomicalLoft(
    [
      { z: -0.14, rx: 0.12, ry: 0.11, y: 0 },
      { z: 0.04, rx: 0.14, ry: 0.13, y: 0.02 },
      { z: 0.2, rx: 0.09, ry: 0.09, y: -0.01 },
    ],
    10,
    trackGeo,
  );
  const turFrontFlipperGeo = buildExtrudedOrganicShape(
    [
      [0, 0.06],
      [-0.58, -0.1],
      [-0.46, -0.24],
      [-0.08, -0.12],
    ],
    0.045,
    0.012,
    true,
    trackGeo,
  );
  turFrontFlipperGeo.rotateX(Math.PI * 0.5);

  // 3. Reef Shark + Hammerhead geometries
  const sharkBodyGeo = buildAnatomicalLoft(
    [
      { z: -1.48, rx: 0.06, ry: 0.09, y: 0 },
      { z: -0.92, rx: 0.15, ry: 0.21, y: 0 },
      { z: -0.2, rx: 0.34, ry: 0.38, y: 0.02, flatBottom: 0.2 },
      { z: 0.42, rx: 0.36, ry: 0.38, y: 0.02, flatBottom: 0.22 },
      { z: 1.02, rx: 0.24, ry: 0.22, y: 0.01, flatBottom: 0.25 },
      { z: 1.46, rx: 0.07, ry: 0.06, y: -0.03 },
    ],
    14,
    trackGeo,
  );
  const sharkDorsalGeo = buildExtrudedOrganicShape(
    [
      [-0.1, 0],
      [-0.22, 0.58],
      [-0.02, 0.38],
      [0.24, 0.02],
    ],
    0.05,
    0.012,
    true,
    trackGeo,
  );
  sharkDorsalGeo.rotateY(Math.PI * 0.5);
  const sharkCaudalGeo = buildExtrudedOrganicShape(
    [
      [0.06, 0.08],
      [-0.46, 0.58],
      [-0.18, 0.05],
      [-0.32, -0.34],
      [0.04, -0.06],
    ],
    0.05,
    0.012,
    true,
    trackGeo,
  );
  sharkCaudalGeo.rotateY(Math.PI * 0.5);

  const hammerHeadBarGeo = buildExtrudedOrganicShape(
    [
      [-0.66, 0.08],
      [-0.62, 0.22],
      [-0.18, 0.28],
      [0.18, 0.28],
      [0.62, 0.22],
      [0.66, 0.08],
      [0.52, -0.04],
      [0.12, -0.02],
      [-0.12, -0.02],
      [-0.52, -0.04],
    ],
    0.11,
    0.03,
    true,
    trackGeo,
  );
  hammerHeadBarGeo.rotateX(Math.PI * 0.5);

  // 4. Humpback Whale + Orca + Narwhal geometries
  const whaleBodyGeo = buildAnatomicalLoft(
    [
      { z: -4.7, rx: 0.24, ry: 0.28, y: 0 },
      { z: -3.0, rx: 0.58, ry: 0.68, y: 0.05 },
      { z: -0.8, rx: 1.18, ry: 1.24, y: 0.08, flatBottom: 0.16 },
      { z: 1.4, rx: 1.32, ry: 1.28, y: 0.05, flatBottom: 0.2 },
      { z: 3.4, rx: 0.92, ry: 0.82, y: -0.05, flatBottom: 0.26 },
      { z: 4.5, rx: 0.36, ry: 0.32, y: -0.14 },
    ],
    14,
    trackGeo,
  );
  const whaleFlukeGeo = buildExtrudedOrganicShape(
    [
      [0, 0.12],
      [1.45, -0.52],
      [0.48, -0.36],
      [0, -0.18],
      [-0.48, -0.36],
      [-1.45, -0.52],
    ],
    0.12,
    0.03,
    true,
    trackGeo,
  );
  whaleFlukeGeo.rotateX(Math.PI * 0.5);
  const whalePecGeo = buildExtrudedOrganicShape(
    [
      [0, 0.1],
      [-1.75, -0.45],
      [-1.42, -0.72],
      [0.14, -0.14],
    ],
    0.1,
    0.025,
    true,
    trackGeo,
  );
  whalePecGeo.rotateX(Math.PI * 0.5);

  const orcaBodyGeo = buildAnatomicalLoft(
    [
      { z: -2.2, rx: 0.12, ry: 0.16, y: 0 },
      { z: -1.35, rx: 0.32, ry: 0.4, y: 0.02 },
      { z: -0.35, rx: 0.58, ry: 0.64, y: 0.04, flatBottom: 0.18 },
      { z: 0.65, rx: 0.6, ry: 0.66, y: 0.03, flatBottom: 0.2 },
      { z: 1.45, rx: 0.42, ry: 0.45, y: 0.0 },
      { z: 2.05, rx: 0.18, ry: 0.18, y: -0.06 },
    ],
    14,
    trackGeo,
  );
  const orcaDorsalGeo = buildExtrudedOrganicShape(
    [
      [-0.12, 0],
      [-0.18, 0.92],
      [0.02, 0.72],
      [0.24, 0.02],
    ],
    0.075,
    0.018,
    true,
    trackGeo,
  );
  orcaDorsalGeo.rotateY(Math.PI * 0.5);
  const orcaEyePatchGeo = buildOrganicLatheDome(0.24, 0.09, 0.04, 10, 0.12, trackGeo);

  const narwhalBodyGeo = buildAnatomicalLoft(
    [
      { z: -1.65, rx: 0.09, ry: 0.12, y: 0 },
      { z: -0.95, rx: 0.26, ry: 0.3, y: 0.02 },
      { z: -0.15, rx: 0.44, ry: 0.46, y: 0.02, flatBottom: 0.2 },
      { z: 0.75, rx: 0.44, ry: 0.44, y: 0.01, flatBottom: 0.2 },
      { z: 1.38, rx: 0.26, ry: 0.24, y: -0.03 },
    ],
    12,
    trackGeo,
  );
  const narwhalTuskGeo = buildCurvedTubePart(
    [
      [0, 0, 1.32],
      [0, 0.02, 2.05],
      [0, 0.04, 2.88],
    ],
    (t) => 0.042 * (1 - t * 0.85),
    10,
    7,
    trackGeo,
  );

  // 5. Giant Manta Ray
  const mantaCoreGeo = buildAnatomicalLoft(
    [
      { z: -0.95, rx: 0.12, ry: 0.06, y: 0 },
      { z: -0.35, rx: 0.42, ry: 0.14, y: 0.01, flatBottom: 0.4 },
      { z: 0.25, rx: 0.52, ry: 0.16, y: 0.02, flatBottom: 0.42 },
      { z: 0.72, rx: 0.34, ry: 0.11, y: 0.0, flatBottom: 0.45 },
      { z: 0.96, rx: 0.2, ry: 0.06, y: -0.01 },
    ],
    12,
    trackGeo,
  );
  const mantaWingGeo = buildExtrudedOrganicShape(
    [
      [0, 0.48],
      [-1.48, -0.08],
      [-0.58, -0.56],
      [0, -0.42],
    ],
    0.07,
    0.02,
    true,
    trackGeo,
  );
  mantaWingGeo.rotateX(Math.PI * 0.5);
  const mantaTailGeo = buildCurvedTubePart(
    [
      [0, 0, -0.88],
      [0, -0.02, -1.45],
      [0, 0.03, -2.05],
    ],
    (t) => 0.042 * (1 - t * 0.85),
    10,
    7,
    trackGeo,
  );

  // 6. Tropical Reef Fish & Lionfish
  const fishBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.34, rx: 0.025, ry: 0.04, y: 0 },
      { z: -0.14, rx: 0.07, ry: 0.15, y: 0 },
      { z: 0.06, rx: 0.085, ry: 0.17, y: 0 },
      { z: 0.26, rx: 0.03, ry: 0.06, y: -0.01 },
    ],
    10,
    trackGeo,
  );
  const fishTailGeo = buildExtrudedOrganicShape(
    [
      [0, 0.03],
      [-0.18, 0.16],
      [-0.12, 0],
      [-0.18, -0.16],
      [0, -0.03],
    ],
    0.018,
    0.005,
    false,
    trackGeo,
  );
  fishTailGeo.rotateY(Math.PI * 0.5);

  const lionSpineGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0.03, 0.24, -0.05],
      [0.06, 0.44, -0.14],
    ],
    (t) => 0.018 * (1 - t * 0.8),
    7,
    5,
    trackGeo,
  );

  // 7. Bioluminescent Jellyfish
  const jellyBellGeo = buildOrganicLatheDome(0.46, 0.34, 0.46, 16, 0.65, trackGeo);
  const jellyTentGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0.06, -0.32, 0.05],
      [-0.05, -0.66, -0.04],
      [0.03, -1.0, 0.03],
    ],
    (t) => 0.026 * (1 - t * 0.72),
    10,
    6,
    trackGeo,
  );

  // 8. Swordfish
  const swordBodyGeo = buildAnatomicalLoft(
    [
      { z: -1.15, rx: 0.05, ry: 0.08, y: 0 },
      { z: -0.62, rx: 0.14, ry: 0.2, y: 0.01 },
      { z: 0.05, rx: 0.24, ry: 0.3, y: 0.02, flatBottom: 0.16 },
      { z: 0.68, rx: 0.2, ry: 0.22, y: 0.01 },
      { z: 1.05, rx: 0.07, ry: 0.08, y: -0.01 },
    ],
    12,
    trackGeo,
  );
  const swordBillGeo = buildCurvedTubePart(
    [
      [0, -0.01, 1.02],
      [0, -0.01, 1.55],
      [0, -0.01, 2.08],
    ],
    (t) => 0.045 * (1 - t * 0.88),
    8,
    6,
    trackGeo,
  );
  const swordDorsalGeo = buildExtrudedOrganicShape(
    [
      [-0.12, 0],
      [-0.3, 0.64],
      [-0.08, 0.46],
      [0.2, 0.02],
    ],
    0.04,
    0.01,
    true,
    trackGeo,
  );
  swordDorsalGeo.rotateY(Math.PI * 0.5);

  // 9. Ocean Sunfish (Mola mola)
  const sunfishBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.68, rx: 0.06, ry: 0.42, y: 0 },
      { z: -0.22, rx: 0.16, ry: 0.68, y: 0 },
      { z: 0.34, rx: 0.18, ry: 0.64, y: 0 },
      { z: 0.72, rx: 0.08, ry: 0.24, y: -0.02 },
    ],
    12,
    trackGeo,
  );
  const sunfishPaddleGeo = buildExtrudedOrganicShape(
    [
      [-0.08, 0],
      [-0.22, 0.78],
      [0.02, 0.72],
      [0.14, 0],
    ],
    0.045,
    0.012,
    true,
    trackGeo,
  );
  sunfishPaddleGeo.rotateY(Math.PI * 0.5);

  // 10. Seahorse (upright S-curve body + snout + crown + curled tail)
  const seahorseBodyGeo = buildCurvedTubePart(
    [
      [0, -0.26, -0.06],
      [0, -0.08, 0.06],
      [0, 0.14, 0.02],
      [0, 0.32, 0.08],
      [0, 0.36, 0.22],
    ],
    (t) => (t < 0.5 ? 0.07 + t * 0.1 : 0.12 - (t - 0.5) * 0.16),
    14,
    9,
    trackGeo,
  );
  const seahorseTailGeo = buildCurvedTubePart(
    [
      [0, -0.24, -0.05],
      [0, -0.4, -0.01],
      [0, -0.45, 0.09],
      [0, -0.37, 0.12],
    ],
    (t) => 0.05 * (1 - t * 0.72),
    10,
    6,
    trackGeo,
  );

  // 11. Octopus (bulbous mantle + 8 curling tentacles)
  const octoHeadGeo = buildOrganicLatheDome(0.32, 0.52, 0.34, 14, 0.25, trackGeo);
  const octoArmGeo = buildCurvedTubePart(
    [
      [0, 0.04, 0],
      [0.24, -0.14, 0],
      [0.52, -0.22, 0.08],
      [0.72, -0.08, -0.06],
    ],
    (t) => 0.065 * (1 - t * 0.78),
    11,
    7,
    trackGeo,
  );

  // 12. Giant Squid (torpedo mantle + stabilizing fins + 8 arms + 2 whip tentacles)
  const squidMantleGeo = buildAnatomicalLoft(
    [
      { z: -1.15, rx: 0.04, ry: 0.04, y: 0 },
      { z: -0.65, rx: 0.22, ry: 0.22, y: 0 },
      { z: 0.05, rx: 0.28, ry: 0.27, y: 0 },
      { z: 0.65, rx: 0.21, ry: 0.2, y: 0 },
    ],
    12,
    trackGeo,
  );
  const squidFinGeo = buildExtrudedOrganicShape(
    [
      [-0.4, 0],
      [0.05, 0.32],
      [0.2, 0],
      [0.05, -0.32],
    ],
    0.035,
    0.01,
    true,
    trackGeo,
  );
  squidFinGeo.rotateX(Math.PI * 0.5);
  const squidWhipGeo = buildCurvedTubePart(
    [
      [0, 0, 0.62],
      [0.06, -0.05, 1.35],
      [-0.04, 0.04, 2.05],
    ],
    (t) => (t > 0.85 ? 0.055 : 0.025),
    10,
    6,
    trackGeo,
  );

  // 13. Deep-Sea Anglerfish (hunched jaw body + arched glowing esca lure + needle teeth)
  const anglerBodyGeo = buildAnatomicalLoft(
    [
      { z: -0.62, rx: 0.06, ry: 0.1, y: 0 },
      { z: -0.26, rx: 0.24, ry: 0.3, y: 0.02 },
      { z: 0.22, rx: 0.38, ry: 0.42, y: 0.04, flatBottom: 0.2 },
      { z: 0.55, rx: 0.32, ry: 0.34, y: -0.04 },
    ],
    12,
    trackGeo,
  );
  const anglerStalkGeo = buildCurvedTubePart(
    [
      [0, 0.34, 0.36],
      [0, 0.58, 0.64],
      [0, 0.36, 0.88],
    ],
    (t) => 0.022 * (1 - t * 0.45),
    10,
    6,
    trackGeo,
  );
  const anglerEscaGeo = buildOrganicLatheDome(0.065, 0.085, 0.065, 8, 0.1, trackGeo);
  const toothGeo = buildCurvedTubePart(
    [
      [0, 0, 0],
      [0, 0.09, 0.02],
    ],
    (t) => 0.014 * (1 - t * 0.9),
    4,
    5,
    trackGeo,
  );

  const createRig = (species: MarineSpecies, variant = 0): SculptedMarineRig => {
    const root = new THREE.Group();
    root.userData.species = species;

    if (species === 'dolphin') {
      const body = new THREE.Mesh(dolBodyGeo, dolphinTopMat);
      body.castShadow = enableShadows;
      const belly = new THREE.Mesh(dolBodyGeo, dolphinBellyMat);
      belly.scale.set(0.84, 0.74, 0.86);
      belly.position.y = -0.08;
      const dorsal = new THREE.Mesh(dolDorsalGeo, dolphinTopMat);
      dorsal.position.set(0, 0.34, -0.08);
      const pecL = new THREE.Mesh(dolPecGeo, dolphinTopMat);
      pecL.position.set(-0.24, -0.12, 0.22);
      const pecR = pecL.clone();
      pecR.scale.x = -1;
      pecR.position.x = 0.24;
      const tail = new THREE.Group();
      tail.position.set(0, 0.01, -1.14);
      const fluke = new THREE.Mesh(dolFlukeGeo, dolphinTopMat);
      fluke.position.z = -0.14;
      tail.add(fluke);
      addSculptedEyePair(root, 0.16, 0.06, 0.92, 0.036, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.48);
      root.add(body, belly, dorsal, pecL, pecR, tail);
      return { species, root, tail };
    }

    if (species === 'turtle') {
      const shell = new THREE.Mesh(turShellGeo, turtleShellMat);
      shell.castShadow = enableShadows;
      const plastron = new THREE.Mesh(turShellGeo, turtleSkinMat);
      plastron.scale.set(0.86, 0.52, 0.9);
      plastron.position.y = -0.04;
      const head = new THREE.Mesh(turHeadGeo, turtleSkinMat);
      head.position.set(0, 0.06, 0.68);
      addSculptedEyePair(head, 0.09, 0.04, 0.08, 0.026, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.42);
      const flL = new THREE.Mesh(turFrontFlipperGeo, turtleSkinMat);
      flL.position.set(-0.42, 0.0, 0.3);
      const flR = flL.clone();
      flR.scale.x = -1;
      flR.position.x = 0.42;
      const blL = new THREE.Mesh(turFrontFlipperGeo, turtleSkinMat);
      blL.scale.set(0.58, 0.9, 0.72);
      blL.position.set(-0.26, -0.01, -0.44);
      const blR = blL.clone();
      blR.scale.x = -0.58;
      blR.position.x = 0.26;
      root.add(shell, plastron, head, flL, flR, blL, blR);
      return { species, root, flippers: [flL, flR] };
    }

    if (species === 'shark') {
      const body = new THREE.Mesh(sharkBodyGeo, sharkTopMat);
      body.castShadow = enableShadows;
      const belly = new THREE.Mesh(sharkBodyGeo, dolphinBellyMat);
      belly.scale.set(0.84, 0.72, 0.9);
      belly.position.y = -0.09;
      const dorsal = new THREE.Mesh(sharkDorsalGeo, sharkTipMat);
      dorsal.position.set(0, 0.34, 0.1);
      const pecL = new THREE.Mesh(dolPecGeo, sharkTopMat);
      pecL.scale.set(1.25, 1, 1.2);
      pecL.position.set(-0.28, -0.14, 0.36);
      const pecR = pecL.clone();
      pecR.scale.x = -1.25;
      pecR.position.x = 0.28;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.42);
      const caudal = new THREE.Mesh(sharkCaudalGeo, sharkTipMat);
      caudal.position.z = -0.08;
      tail.add(caudal);
      addSculptedEyePair(root, 0.16, 0.05, 1.08, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.56);
      root.add(body, belly, dorsal, pecL, pecR, tail);
      return { species, root, tail };
    }

    if (species === 'hammerhead') {
      const body = new THREE.Mesh(sharkBodyGeo, hammerMat);
      body.castShadow = enableShadows;
      const belly = new THREE.Mesh(sharkBodyGeo, dolphinBellyMat);
      belly.scale.set(0.82, 0.7, 0.88);
      belly.position.y = -0.09;
      const dorsal = new THREE.Mesh(sharkDorsalGeo, hammerMat);
      dorsal.scale.set(1.1, 1.25, 1);
      dorsal.position.set(0, 0.35, 0.08);
      const headBar = new THREE.Mesh(hammerHeadBarGeo, hammerMat);
      headBar.position.set(0, 0.02, 1.38);
      addSculptedEyePair(root, 0.62, 0.01, 1.46, 0.036, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.35);
      const pecL = new THREE.Mesh(dolPecGeo, hammerMat);
      pecL.scale.set(1.2, 1, 1.15);
      pecL.position.set(-0.28, -0.14, 0.36);
      const pecR = pecL.clone();
      pecR.scale.x = -1.2;
      pecR.position.x = 0.28;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.42);
      const caudal = new THREE.Mesh(sharkCaudalGeo, hammerMat);
      caudal.position.z = -0.08;
      tail.add(caudal);
      root.add(body, belly, dorsal, headBar, pecL, pecR, tail);
      return { species, root, tail };
    }

    if (species === 'whale') {
      const body = new THREE.Mesh(whaleBodyGeo, whaleMat);
      body.castShadow = enableShadows;
      const belly = new THREE.Mesh(whaleBodyGeo, dolphinBellyMat);
      belly.scale.set(0.86, 0.7, 0.88);
      belly.position.y = -0.32;
      const pecL = new THREE.Mesh(whalePecGeo, whaleMat);
      pecL.position.set(-1.12, -0.25, 1.25);
      const pecR = pecL.clone();
      pecR.scale.x = -1;
      pecR.position.x = 1.12;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -4.6);
      const fluke = new THREE.Mesh(whaleFlukeGeo, whaleMat);
      fluke.position.z = -0.3;
      tail.add(fluke);
      addSculptedEyePair(root, 0.76, -0.02, 2.95, 0.085, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.62);
      root.add(body, belly, pecL, pecR, tail);
      return { species, root, tail, pectoralWings: [pecL, pecR] };
    }

    if (species === 'orca') {
      const body = new THREE.Mesh(orcaBodyGeo, orcaBlackMat);
      const belly = new THREE.Mesh(orcaBodyGeo, dolphinBellyMat);
      belly.scale.set(0.84, 0.7, 0.86);
      belly.position.y = -0.18;
      const dorsal = new THREE.Mesh(orcaDorsalGeo, orcaBlackMat);
      dorsal.position.set(0, 0.56, 0.02);
      for (const sx of [-1, 1] as const) {
        const patch = new THREE.Mesh(orcaEyePatchGeo, dolphinBellyMat);
        patch.position.set(sx * 0.42, 0.14, 1.32);
        patch.rotation.y = sx * 0.42;
        root.add(patch);
      }
      const pecL = new THREE.Mesh(dolPecGeo, orcaBlackMat);
      pecL.scale.set(1.55, 1.2, 1.45);
      pecL.position.set(-0.46, -0.22, 0.65);
      const pecR = pecL.clone();
      pecR.scale.x = -1.55;
      pecR.position.x = 0.46;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -2.14);
      const fluke = new THREE.Mesh(dolFlukeGeo, orcaBlackMat);
      fluke.scale.setScalar(1.6);
      fluke.position.z = -0.18;
      tail.add(fluke);
      addSculptedEyePair(root, 0.34, 0.02, 1.48, 0.044, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.5);
      root.add(body, belly, dorsal, pecL, pecR, tail);
      return { species, root, tail };
    }

    if (species === 'narwhal') {
      const body = new THREE.Mesh(narwhalBodyGeo, narwhalBodyMat);
      const belly = new THREE.Mesh(narwhalBodyGeo, dolphinBellyMat);
      belly.scale.set(0.85, 0.72, 0.88);
      belly.position.y = -0.11;
      const tusk = new THREE.Mesh(narwhalTuskGeo, ivoryMat);
      const pecL = new THREE.Mesh(dolPecGeo, narwhalBodyMat);
      pecL.position.set(-0.34, -0.14, 0.45);
      const pecR = pecL.clone();
      pecR.scale.x = -1;
      pecR.position.x = 0.34;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.62);
      const fluke = new THREE.Mesh(dolFlukeGeo, narwhalBodyMat);
      fluke.scale.setScalar(1.25);
      fluke.position.z = -0.15;
      tail.add(fluke);
      addSculptedEyePair(root, 0.26, 0.04, 1.12, 0.038, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.45);
      root.add(body, belly, tusk, pecL, pecR, tail);
      return { species, root, tail };
    }

    if (species === 'swordfish') {
      const body = new THREE.Mesh(swordBodyGeo, swordfishMat);
      const belly = new THREE.Mesh(swordBodyGeo, dolphinBellyMat);
      belly.scale.set(0.84, 0.72, 0.88);
      belly.position.y = -0.07;
      const bill = new THREE.Mesh(swordBillGeo, sharkTipMat);
      const dorsal = new THREE.Mesh(swordDorsalGeo, swordfishMat);
      dorsal.position.set(0, 0.25, 0.25);
      const tail = new THREE.Group();
      tail.position.set(0, 0, -1.12);
      const caudal = new THREE.Mesh(fishTailGeo, swordfishMat);
      caudal.scale.set(1.8, 2.4, 1.5);
      tail.add(caudal);
      addSculptedEyePair(root, 0.14, 0.05, 0.82, 0.036, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.55);
      root.add(body, belly, bill, dorsal, tail);
      return { species, root, tail };
    }

    if (species === 'sunfish') {
      const disc = new THREE.Mesh(sunfishBodyGeo, sunfishMat);
      const topFin = new THREE.Mesh(sunfishPaddleGeo, sharkTopMat);
      topFin.position.set(0, 0.62, -0.35);
      const botFin = new THREE.Mesh(sunfishPaddleGeo, sharkTopMat);
      botFin.rotation.z = Math.PI;
      botFin.position.set(0, -0.62, -0.35);
      addSculptedEyePair(root, 0.16, 0.12, 0.48, 0.042, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.5);
      root.add(disc, topFin, botFin);
      return { species, root, flippers: [topFin, botFin] };
    }

    if (species === 'lionfish') {
      const body = new THREE.Mesh(fishBodyGeo, lionMat);
      body.scale.setScalar(1.45);
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Mesh(lionSpineGeo, lionSpineMat);
        sp.position.set(0, 0.18, -0.22 + i * 0.11);
        sp.rotation.x = -0.25 + i * 0.08;
        root.add(sp);
      }
      const fanL = new THREE.Mesh(lionSpineGeo, lionSpineMat);
      fanL.position.set(-0.1, -0.02, 0.14);
      fanL.rotation.set(0.2, 0, Math.PI * 0.42);
      const fanR = fanL.clone();
      fanR.position.x = 0.1;
      fanR.rotation.z = -Math.PI * 0.42;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -0.46);
      const caudal = new THREE.Mesh(fishTailGeo, lionSpineMat);
      caudal.scale.setScalar(1.35);
      tail.add(caudal);
      addSculptedEyePair(root, 0.08, 0.05, 0.25, 0.026, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.5);
      root.add(body, fanL, fanR, tail);
      return { species, root, tail, pectoralWings: [fanL, fanR] };
    }

    if (species === 'seahorse') {
      const sMat = seahorseMats[variant % seahorseMats.length];
      const body = new THREE.Mesh(seahorseBodyGeo, sMat);
      const tailCurl = new THREE.Mesh(seahorseTailGeo, sMat);
      const dorsal = new THREE.Mesh(fishTailGeo, lionSpineMat);
      dorsal.scale.set(0.55, 0.72, 0.55);
      dorsal.position.set(0, 0.05, -0.04);
      addSculptedEyePair(root, 0.048, 0.34, 0.12, 0.02, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.5);
      root.add(body, tailCurl, dorsal);
      return { species, root, dorsalFin: dorsal };
    }

    if (species === 'octopus') {
      const oMat = octopusMats[variant % octopusMats.length];
      const head = new THREE.Mesh(octoHeadGeo, oMat);
      head.position.set(0, 0.2, 0);
      addSculptedEyePair(head, 0.22, -0.02, 0.18, 0.044, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.45);
      const tentacles: THREE.Object3D[] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const arm = new THREE.Mesh(octoArmGeo, oMat);
        arm.position.set(Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12);
        arm.rotation.y = a;
        root.add(arm);
        tentacles.push(arm);
      }
      root.add(head);
      return { species, root, tentacles };
    }

    if (species === 'giant_squid') {
      const mantle = new THREE.Mesh(squidMantleGeo, squidMat);
      const fin = new THREE.Mesh(squidFinGeo, squidMat);
      fin.position.set(0, 0.02, -0.82);
      const tentacles: THREE.Object3D[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const arm = new THREE.Mesh(squidWhipGeo, squidMat);
        arm.scale.set(0.75, 0.75, 0.65);
        arm.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.22);
        arm.rotation.z = a;
        root.add(arm);
        tentacles.push(arm);
      }
      for (const sx of [-0.08, 0.08]) {
        const whip = new THREE.Mesh(squidWhipGeo, squidMat);
        whip.position.set(sx, -0.02, 0.1);
        root.add(whip);
        tentacles.push(whip);
      }
      addSculptedEyePair(root, 0.18, 0.04, 0.45, 0.055, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.55);
      root.add(mantle, fin);
      return { species, root, tentacles };
    }

    if (species === 'anglerfish') {
      const body = new THREE.Mesh(anglerBodyGeo, anglerMat);
      const stalk = new THREE.Mesh(anglerStalkGeo, anglerMat);
      const esca = new THREE.Mesh(anglerEscaGeo, anglerLureMat);
      esca.position.set(0, 0.34, 0.88);
      for (let i = -2; i <= 2; i++) {
        const t = new THREE.Mesh(toothGeo, anglerTeethMat);
        t.position.set(i * 0.07, -0.14, 0.56 - Math.abs(i) * 0.03);
        root.add(t);
      }
      const finL = new THREE.Mesh(fishTailGeo, anglerMat);
      finL.scale.set(1.1, 1.1, 1.1);
      finL.position.set(-0.34, -0.06, 0.08);
      finL.rotation.y = Math.PI * 0.3;
      const finR = finL.clone();
      finR.position.x = 0.34;
      finR.rotation.y = -Math.PI * 0.3;
      const tail = new THREE.Group();
      tail.position.set(0, 0, -0.58);
      tail.add(new THREE.Mesh(fishTailGeo, anglerMat));
      addSculptedEyePair(root, 0.22, 0.14, 0.4, 0.034, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.5);
      root.add(body, stalk, esca, finL, finR, tail);
      return { species, root, tail, lure: esca };
    }

    if (species === 'manta_ray') {
      const core = new THREE.Mesh(mantaCoreGeo, mantaMat);
      const belly = new THREE.Mesh(mantaCoreGeo, mantaBellyMat);
      belly.scale.set(0.84, 0.78, 0.88);
      belly.position.y = -0.03;
      const wingL = new THREE.Mesh(mantaWingGeo, mantaMat);
      wingL.position.set(-0.36, 0.01, 0.02);
      const wingR = wingL.clone();
      wingR.scale.x = -1;
      wingR.position.x = 0.36;
      const tail = new THREE.Mesh(mantaTailGeo, mantaMat);
      addSculptedEyePair(root, 0.25, 0.05, 0.86, 0.028, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.6);
      root.add(core, belly, wingL, wingR, tail);
      return { species, root, pectoralWings: [wingL, wingR] };
    }

    if (species === 'reef_fish') {
      const fMat = fishMats[variant % fishMats.length];
      const body = new THREE.Mesh(fishBodyGeo, fMat);
      const tail = new THREE.Group();
      tail.position.set(0, 0, -0.32);
      const caudal = new THREE.Mesh(fishTailGeo, fMat);
      tail.add(caudal);
      addSculptedEyePair(root, 0.048, 0.03, 0.16, 0.018, scleraMat, pupilMat, eyeGeo, pupilGeo, 0.55);
      root.add(body, tail);
      return { species, root, tail };
    }

    // jellyfish
    const jMat = jellyMats[variant % jellyMats.length];
    const bell = new THREE.Mesh(jellyBellGeo, jMat);
    root.add(bell);
    for (let t = 0; t < 5; t++) {
      const ta = (t / 5) * Math.PI * 2;
      const tent = new THREE.Mesh(jellyTentGeo, jMat);
      tent.position.set(Math.cos(ta) * 0.17, -0.04, Math.sin(ta) * 0.17);
      tent.rotation.y = ta;
      root.add(tent);
    }
    return { species: 'jellyfish', root, bell };
  };

  return { createRig };
}

export function animateMarineRig(
  c: SculptedMarineRig,
  elapsedTime: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  baseY: number,
  speed: number,
  phase: number,
  amp: number,
): void {
  const ang = elapsedTime * speed + phase;
  const x = cx + Math.cos(ang) * rx;
  const z = cz + Math.sin(ang) * rz;
  const vx = -Math.sin(ang) * rx * speed;
  const vz = Math.cos(ang) * rz * speed;

  if (c.species === 'dolphin' || c.species === 'orca' || c.species === 'narwhal') {
    const cycle = (elapsedTime * 0.72 + phase) % (Math.PI * 2);
    const breach = Math.max(-0.55, Math.sin(cycle)) * amp;
    c.root.position.set(x, baseY + breach, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    c.root.rotation.x = -Math.cos(cycle) * 0.32;
    if (c.tail) c.tail.rotation.x = Math.sin(elapsedTime * 7.2 + phase) * 0.34;
  } else if (c.species === 'whale') {
    const swell = Math.sin(elapsedTime * 0.48 + phase) * amp;
    c.root.position.set(x, baseY + swell, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    c.root.rotation.x = -Math.cos(elapsedTime * 0.48 + phase) * 0.14;
    if (c.tail) c.tail.rotation.x = Math.sin(elapsedTime * 2.2 + phase) * 0.22;
    if (c.pectoralWings) {
      const w = Math.sin(elapsedTime * 1.4 + phase) * 0.18;
      c.pectoralWings[0].rotation.z = w;
      c.pectoralWings[1].rotation.z = -w;
    }
  } else if (c.species === 'manta_ray' || c.species === 'lionfish') {
    c.root.position.set(x, baseY + Math.sin(elapsedTime * 1.1 + phase) * amp, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    if (c.pectoralWings) {
      const flap = Math.sin(elapsedTime * 2.8 + phase) * 0.26;
      c.pectoralWings[0].rotation.z = flap;
      c.pectoralWings[1].rotation.z = -flap;
    }
    if (c.tail) c.tail.rotation.y = Math.sin(elapsedTime * 4.8 + phase) * 0.3;
  } else if (
    c.species === 'shark' ||
    c.species === 'hammerhead' ||
    c.species === 'swordfish' ||
    c.species === 'reef_fish' ||
    c.species === 'anglerfish'
  ) {
    c.root.position.set(x, baseY + Math.sin(elapsedTime * 1.4 + phase) * amp, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    if (c.tail) c.tail.rotation.y = Math.sin(elapsedTime * 6.4 + phase) * 0.38;
    if (c.lure) c.lure.position.x = Math.sin(elapsedTime * 3.1 + phase) * 0.08;
  } else if (c.species === 'turtle' || c.species === 'sunfish') {
    c.root.position.set(x, baseY + Math.sin(elapsedTime * 1.05 + phase) * amp, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    if (c.flippers) {
      const flap = Math.sin(elapsedTime * 3.2 + phase) * 0.36;
      c.flippers[0].rotation.z = flap;
      c.flippers[1].rotation.z = -flap;
    }
  } else if (c.species === 'seahorse') {
    c.root.position.set(x, baseY + Math.sin(elapsedTime * 1.8 + phase) * amp, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    if (c.dorsalFin) c.dorsalFin.rotation.y = Math.sin(elapsedTime * 12 + phase) * 0.32;
  } else if (c.species === 'octopus' || c.species === 'giant_squid') {
    c.root.position.set(x, baseY + Math.sin(elapsedTime * 1.3 + phase) * amp, z);
    c.root.rotation.y = Math.atan2(vx, vz);
    if (c.tentacles) {
      for (let ti = 0; ti < c.tentacles.length; ti++) {
        c.tentacles[ti].rotation.x = Math.sin(elapsedTime * 3.4 + phase + ti * 0.7) * 0.22;
      }
    }
  } else {
    c.root.position.set(x, baseY + Math.sin(elapsedTime * 1.2 + phase) * amp, z);
    if (c.bell) {
      const pulse = 1 + Math.sin(elapsedTime * 2.6 + phase) * 0.16;
      c.bell.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
    }
  }
}

export function buildMarineLifeSystem(): BuiltMarineLife {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const creatures: AnimatedMarineCreature[] = [];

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

  const factory = createMarineRigFactory(trackGeo, trackMat, trackTex, false);

  const spawn = (
    species: MarineSpecies,
    cx: number,
    cz: number,
    rx: number,
    rz: number,
    speed: number,
    phase: number,
    depth: number,
    jumpAmp: number,
    variant = 0,
  ) => {
    const rig = factory.createRig(species, variant);
    group.add(rig.root);
    creatures.push({
      ...rig,
      cx,
      cz,
      rx,
      rz,
      baseY: WATER_SURFACE_Y - depth,
      speed,
      phase,
      jumpAmp,
    });
  };

  // Liberty East Dolphin Pod, Reef Sea Turtles & Swordfish
  spawn('dolphin', 160, 44, 18, 14, 0.34, 0.0, 0.35, 1.55);
  spawn('dolphin', 164, 48, 17, 13, 0.34, 0.65, 0.35, 1.55);
  spawn('dolphin', 162, 46, 20, 15, 0.34, 1.3, 0.35, 1.55);
  spawn('turtle', 148, 36, 9, 8, 0.2, 0.5, 1.2, 0.14);
  spawn('turtle', 176, 56, 11, 9, -0.18, 2.2, 1.9, 0.14);
  spawn('manta_ray', 164, 40, 20, 16, 0.22, 0.8, 2.4, 0.18);
  spawn('swordfish', 156, 52, 18, 14, 0.42, 1.4, 1.3, 0.18);

  // Emerald West Turtles, Dolphins, Hammerhead & Reef Shark
  spawn('dolphin', 168, -50, 18, 14, -0.32, 0.4, 0.35, 1.55);
  spawn('dolphin', 170, -54, 18, 14, -0.32, 1.05, 0.35, 1.55);
  spawn('turtle', 164, -44, 12, 10, 0.22, 1.4, 1.5, 0.14);
  spawn('turtle', 172, -58, 10, 8, -0.2, 3.3, 2.4, 0.14);
  spawn('shark', 172, -62, 17, 13, -0.28, 2.1, 1.15, 0.18);
  spawn('hammerhead', 166, -48, 15, 11, 0.26, 0.7, 1.4, 0.16);

  // Golden Strait Whales, Orcas & Sunfish
  spawn('whale', 158, 215, 24, 18, 0.11, 0.2, 1.6, 0.85);
  spawn('whale', -222, 215, 22, 16, -0.1, 2.5, 1.6, 0.85);
  spawn('shark', 154, 210, 18, 14, 0.3, 0.8, 1.15, 0.18);
  spawn('sunfish', 162, 220, 14, 10, 0.16, 2.1, 1.7, 0.14);

  // Southwest Zoo Lagoon Dolphins, Orca, Turtles & Hammerhead
  spawn('dolphin', -218, 214, 18, 12, 0.33, 0.2, 0.35, 1.55);
  spawn('dolphin', -222, 216, 17, 11, 0.33, 0.9, 0.35, 1.55);
  spawn('orca', -225, 218, 19, 13, -0.24, 1.1, 0.55, 1.15);
  spawn('turtle', -210, 208, 10, 8, 0.21, 1.1, 1.3, 0.14);
  spawn('turtle', -230, 220, 11, 9, -0.19, 2.7, 1.8, 0.14);
  spawn('hammerhead', -220, 212, 15, 11, 0.28, 1.9, 1.25, 0.18);

  // Northern Bay (Arctic Narwhal + Whale) & Mataram Strait
  spawn('whale', -156, -214, 22, 16, 0.12, 1.4, 1.6, 0.85);
  spawn('narwhal', -152, -210, 16, 12, -0.24, 0.5, 0.95, 0.55);
  spawn('dolphin', 318, -152, 16, 12, 0.35, 0.3, 0.35, 1.55);
  spawn('dolphin', 318, -152, 16, 12, 0.35, 1.0, 0.35, 1.55);
  spawn('turtle', 316, -148, 10, 8, -0.22, 0.8, 1.6, 0.14);

  // Glowing Jellyfish Clusters
  for (let j = 0; j < 12; j++) {
    const zone = MARINE_HABITAT_ZONES[j % 4];
    const ang = (j / 12) * Math.PI * 2;
    spawn(
      'jellyfish',
      zone.cx + Math.cos(ang) * 14,
      zone.cz + Math.sin(ang) * 14,
      4.5,
      4.5,
      0.16,
      j * 0.9,
      1.4 + (j % 3) * 0.9,
      0.25,
      j,
    );
  }

  for (let i = 0; i < creatures.length; i++) {
    const c = creatures[i];
    animateMarineRig(c, 0, c.cx, c.cz, c.rx, c.rz, c.baseY, c.speed, c.phase, c.jumpAmp);
  }

  return {
    group,
    update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul = 1.0) => {
      const maxDistSq = 280 * cullingMul * (280 * cullingMul);
      for (let i = 0; i < creatures.length; i++) {
        const c = creatures[i];
        const dxPlayer = c.cx - playerX;
        const dzPlayer = c.cz - playerZ;
        const visible = dxPlayer * dxPlayer + dzPlayer * dzPlayer <= maxDistSq;
        c.root.visible = visible;
        if (!visible) continue;
        animateMarineRig(c, elapsedTime, c.cx, c.cz, c.rx, c.rz, c.baseY, c.speed, c.phase, c.jumpAmp);
      }
    },
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
