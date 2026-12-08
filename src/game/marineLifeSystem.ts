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
  | 'reef_fish';

export interface MarineHabitatZone {
  id: string;
  label: string;
  cx: number;
  cz: number;
  radius: number;
}

/**
 * Verified open-ocean zones clear of all 8 cities, 11 bridges, 4 islands, and Zoo Peninsula + Oceanarium Plaza.
 */
export const MARINE_HABITAT_ZONES: MarineHabitatZone[] = [
  { id: 'bay_liberty_east', label: 'Teluk Lumba-Lumba Liberty', cx: 162, cz: 46, radius: 34 },
  { id: 'bay_emerald_west', label: 'Terumbu Penyu Emerald', cx: 168, cz: -52, radius: 32 },
  { id: 'bay_golden_strait', label: 'Selat Paus Horizon', cx: 158, cz: 215, radius: 32 },
  { id: 'bay_zoo_lagoon', label: 'Perairan Barat Kebun Binatang', cx: -158, cz: 205, radius: 30 },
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
  const whaleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.34, metalness: 0.14 }));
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
      { z: 1.38, rx: 0.05, ry: 0.05, y: -0.06 }, // Bottle beak rostrum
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

  // 3. Reef Shark streamlined fusiform body + tall swept dorsal + asymmetrical caudal tail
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

  // 4. Humpback Whale monumental lofted body + long tubercled pectoral flippers + broad fluke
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

  // 5. Giant Manta Ray sculpted diamond disc + swept flapping pectoral wings + whip tail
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

  // 6. Tropical Reef Fish (curved teardrop torso + forked tail fin + dorsal crest)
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

  // 7. Bioluminescent Jellyfish scalloped lathe bell + undulating curved tentacles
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

  const createRig = (species: MarineSpecies, variant = 0): SculptedMarineRig => {
    const root = new THREE.Group();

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

  // Liberty East Dolphin Pod & Reef Sea Turtles
  spawn('dolphin', 160, 44, 18, 14, 0.34, 0.0, 0.35, 1.55);
  spawn('dolphin', 164, 48, 17, 13, 0.34, 0.65, 0.35, 1.55);
  spawn('dolphin', 162, 46, 20, 15, 0.34, 1.3, 0.35, 1.55);
  spawn('turtle', 148, 36, 9, 8, 0.2, 0.5, 1.2, 0.14);
  spawn('turtle', 176, 56, 11, 9, -0.18, 2.2, 1.9, 0.14);
  spawn('manta_ray', 164, 40, 20, 16, 0.22, 0.8, 2.4, 0.18);

  // Emerald West Turtles, Dolphins & Reef Shark
  spawn('dolphin', 168, -50, 18, 14, -0.32, 0.4, 0.35, 1.55);
  spawn('dolphin', 170, -54, 18, 14, -0.32, 1.05, 0.35, 1.55);
  spawn('turtle', 164, -44, 12, 10, 0.22, 1.4, 1.5, 0.14);
  spawn('turtle', 172, -58, 10, 8, -0.2, 3.3, 2.4, 0.14);
  spawn('shark', 172, -62, 17, 13, -0.28, 2.1, 1.15, 0.18);

  // Golden Strait Whales & Sharks
  spawn('whale', 158, 215, 24, 18, 0.11, 0.2, 1.6, 0.85);
  spawn('whale', -166, 206, 22, 16, -0.1, 2.5, 1.6, 0.85);
  spawn('shark', 154, 210, 18, 14, 0.3, 0.8, 1.15, 0.18);

  // West Zoo Waters (clearly south of Zoo Oceanarium Plaza)
  spawn('dolphin', -156, 204, 18, 12, 0.33, 0.2, 0.35, 1.55);
  spawn('dolphin', -158, 206, 17, 11, 0.33, 0.9, 0.35, 1.55);
  spawn('turtle', -144, 198, 10, 8, 0.21, 1.1, 1.3, 0.14);
  spawn('turtle', -168, 212, 11, 9, -0.19, 2.7, 1.8, 0.14);
  spawn('shark', -162, 205, 16, 12, 0.28, 1.9, 1.15, 0.18);

  // Northern Bay & Mataram Strait
  spawn('whale', -156, -214, 22, 16, 0.12, 1.4, 1.6, 0.85);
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

  const stepCreature = (c: AnimatedMarineCreature, elapsedTime: number) => {
    const ang = elapsedTime * c.speed + c.phase;
    const x = c.cx + Math.cos(ang) * c.rx;
    const z = c.cz + Math.sin(ang) * c.rz;
    const vx = -Math.sin(ang) * c.rx * c.speed;
    const vz = Math.cos(ang) * c.rz * c.speed;

    if (c.species === 'dolphin') {
      const cycle = (elapsedTime * 0.72 + c.phase) % (Math.PI * 2);
      const breach = Math.max(-0.55, Math.sin(cycle)) * c.jumpAmp;
      c.root.position.set(x, c.baseY + breach, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      c.root.rotation.x = -Math.cos(cycle) * 0.42;
      if (c.tail) c.tail.rotation.x = Math.sin(elapsedTime * 7.5 + c.phase) * 0.35;
    } else if (c.species === 'whale') {
      const swell = Math.sin(elapsedTime * 0.48 + c.phase) * c.jumpAmp;
      c.root.position.set(x, c.baseY + swell, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      c.root.rotation.x = -Math.cos(elapsedTime * 0.48 + c.phase) * 0.14;
      if (c.tail) c.tail.rotation.x = Math.sin(elapsedTime * 2.2 + c.phase) * 0.22;
      if (c.pectoralWings) {
        const w = Math.sin(elapsedTime * 1.4 + c.phase) * 0.18;
        c.pectoralWings[0].rotation.z = w;
        c.pectoralWings[1].rotation.z = -w;
      }
    } else if (c.species === 'manta_ray') {
      c.root.position.set(x, c.baseY + Math.sin(elapsedTime * 1.1 + c.phase) * c.jumpAmp, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      if (c.pectoralWings) {
        const flap = Math.sin(elapsedTime * 2.8 + c.phase) * 0.28;
        c.pectoralWings[0].rotation.z = flap;
        c.pectoralWings[1].rotation.z = -flap;
      }
    } else if (c.species === 'shark' || c.species === 'reef_fish') {
      c.root.position.set(x, c.baseY + Math.sin(elapsedTime * 1.4 + c.phase) * 0.16, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      if (c.tail) c.tail.rotation.y = Math.sin(elapsedTime * 6.4 + c.phase) * 0.38;
    } else if (c.species === 'turtle') {
      c.root.position.set(x, c.baseY + Math.sin(elapsedTime * 1.1 + c.phase) * c.jumpAmp, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      if (c.flippers) {
        const flap = Math.sin(elapsedTime * 3.4 + c.phase) * 0.42;
        c.flippers[0].rotation.z = flap;
        c.flippers[1].rotation.z = -flap;
      }
    } else {
      c.root.position.set(x, c.baseY + Math.sin(elapsedTime * 1.2 + c.phase) * c.jumpAmp, z);
      if (c.bell) {
        const pulse = 1 + Math.sin(elapsedTime * 2.6 + c.phase) * 0.16;
        c.bell.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
      }
    }
  };

  for (let i = 0; i < creatures.length; i++) {
    stepCreature(creatures[i], 0);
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
        stepCreature(c, elapsedTime);
      }
    },
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
