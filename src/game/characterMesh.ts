import * as THREE from 'three';
import type { ArticulatedPose, FaceMood } from './characterAnimator';
import { getSharedHumanFaceTextures } from './humanFaceTextures';
import { NPC_VARIANT_COUNT } from './npcMind';
import { normalizeCharacterCustomization } from './rewardShopCatalog';
import type { CharacterCustomization, FaceStyleId, NpcState, PlayerState } from './types';

export interface CharacterMaterialMaps {
  fabricBumpMap?: THREE.Texture;
  leatherBumpMap?: THREE.Texture;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hipsGroup: THREE.Group;
  torso: THREE.Group;
  chestPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  leftWristPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  leftAnklePivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  rightAnklePivot: THREE.Group;
  contactShadow: THREE.Mesh;
  jacketMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  faceSkinMat: THREE.MeshPhysicalMaterial;
  hairMat: THREE.MeshStandardMaterial;
  backpackGroup: THREE.Group;
  capGroup: THREE.Group;
  shadesMesh: THREE.Mesh;
  tieMesh: THREE.Mesh;
  hoodiePocketMesh: THREE.Mesh;
  innerTeeMesh: THREE.Mesh;
  upperArmMeshes: THREE.Mesh[];
  chestMesh: THREE.Mesh;
  pelvisMesh: THREE.Mesh;
  hairGroups: Record<'short_crop' | 'curly' | 'long_wave' | 'ponytail' | 'fade' | 'bob', THREE.Group>;
  hatGroups: Record<'cap' | 'beanie' | 'fedora' | 'grad_cap', THREE.Group>;
  glassesGroups: Record<'shades' | 'round_frames' | 'visor', THREE.Group>;
  watchGroups: Record<'sport_watch' | 'gold_watch' | 'smart_band', THREE.Group>;
  packGroups: Record<'backpack' | 'tech_pack' | 'mini_satchel', THREE.Group>;
  neckGroups: Record<'scarf' | 'medal_lanyard' | 'headphones', THREE.Group>;
  vestAccentGroup: THREE.Group;
  cyberStripeGroup: THREE.Group;
  coatTailMesh: THREE.Mesh;
  coatTailPivot: THREE.Group;
  scarfTailPivot: THREE.Group;
  ponytailPivot: THREE.Group;
  longWavePivot: THREE.Group;
  bobPivot: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  cargoPocketMeshes: THREE.Mesh[];
  waistMesh: THREE.Mesh;
  shoulderBridge: THREE.Mesh;
  jawMesh: THREE.Mesh;
  chinMesh: THREE.Mesh;
  eyePivots: THREE.Group[];
  lashWingMeshes: THREE.Mesh[];
  femaleBustGroup: THREE.Group;
  skirtPleatedGroup: THREE.Group;
  skirtPencilGroup: THREE.Group;
  thighMeshes: THREE.Mesh[];
  hipCapMeshes: THREE.Mesh[];
  kneeCapMeshes: THREE.Mesh[];
  shinMeshes: THREE.Mesh[];
  isFemaleFace: boolean;
  updateFaceStyle: (face: FaceStyleId, skinColor: number, mood?: FaceMood, isFemale?: boolean) => void;
  baseScale: { x: number; y: number; z: number };
  dispose: () => void;
}

export interface PlayerNameplateRig {
  sprite: THREE.Sprite;
  update: (displayName: string, isOnline: boolean, activityTag?: string | null) => void;
  dispose: () => void;
}

interface NpcPaletteEntry {
  gender: 'male' | 'female';
  jacket: number;
  pants: number;
  skin: number;
  hair: number;
  iris: number;
  hairKind: 'short' | 'fade' | 'parted' | 'curly' | 'bob' | 'long_wave' | 'ponytail';
  hat: 'none' | 'cap' | 'hardhat' | 'sunhat' | 'beanie';
  skirt?: 'none' | 'pleated' | 'pencil';
  shoeColor?: number;
  footwearStyle?: 'sneakers' | 'heels' | 'boots' | 'flats';
  handbagColor?: number;
  sunglasses?: boolean;
  hasCamera?: boolean;
}

const NPC_PALETTES: NpcPaletteEntry[] = [
  // 0..5 preserve core urban archetypes (3 = female engineer, 4 = male construction hardhat)
  { gender: 'male', jacket: 0x355f8c, pants: 0x242c38, skin: 0xdca784, hair: 0x261d18, iris: 0x2c4b6e, hairKind: 'short', hat: 'none', shoeColor: 0x26292e, footwearStyle: 'sneakers' },
  { gender: 'female', jacket: 0xc24962, pants: 0x1e293b, skin: 0xf1c7ab, hair: 0x231a16, iris: 0x3a261c, hairKind: 'long_wave', hat: 'none', skirt: 'pleated', shoeColor: 0xf8fafc, footwearStyle: 'heels', handbagColor: 0x7c2d12 },
  { gender: 'male', jacket: 0x397a5e, pants: 0x3b3530, skin: 0xc88d68, hair: 0x1c1816, iris: 0x3d2a1d, hairKind: 'fade', hat: 'cap', shoeColor: 0x1f2937, footwearStyle: 'sneakers' },
  { gender: 'female', jacket: 0x0f766e, pants: 0x263244, skin: 0xd8a17e, hair: 0x3d261a, iris: 0x2a4e6c, hairKind: 'ponytail', hat: 'none', skirt: 'none', shoeColor: 0x334155, footwearStyle: 'boots' },
  { gender: 'male', jacket: 0xd98a24, pants: 0x2a3442, skin: 0xe3b695, hair: 0x3d2a1e, iris: 0x4b5d3b, hairKind: 'short', hat: 'hardhat', shoeColor: 0x3f2e21, footwearStyle: 'boots' },
  { gender: 'female', jacket: 0x7e4276, pants: 0x212936, skin: 0x9c6548, hair: 0x171413, iris: 0x2b1d16, hairKind: 'bob', hat: 'none', skirt: 'pencil', shoeColor: 0x1e1b18, footwearStyle: 'heels', handbagColor: 0xd97706 },
  // 6..17 expanded diverse cast with rich female styles & urban fashion
  { gender: 'female', jacket: 0xe07a5f, pants: 0x3d405b, skin: 0xe7bc98, hair: 0x6b3a24, iris: 0x3b6e5c, hairKind: 'long_wave', hat: 'none', skirt: 'none', shoeColor: 0xf1f5f9, footwearStyle: 'sneakers', handbagColor: 0x92400e },
  { gender: 'female', jacket: 0x4f6d9a, pants: 0x28303f, skin: 0xc58a66, hair: 0x1e1918, iris: 0x3d2b1f, hairKind: 'ponytail', hat: 'none', skirt: 'pleated', shoeColor: 0xe2e8f0, footwearStyle: 'flats', handbagColor: 0x1e293b },
  { gender: 'male', jacket: 0x4ca3b0, pants: 0xc9bfa8, skin: 0xdeb08c, hair: 0x4f3524, iris: 0x295674, hairKind: 'parted', hat: 'cap', shoeColor: 0xf8fafc, footwearStyle: 'sneakers' },
  { gender: 'female', jacket: 0x0ea5e9, pants: 0x1e293b, skin: 0xf3cbb0, hair: 0x4a291a, iris: 0x2563eb, hairKind: 'bob', hat: 'none', skirt: 'pleated', shoeColor: 0xf8fafc, footwearStyle: 'heels', handbagColor: 0x0f172a },
  { gender: 'female', jacket: 0xb45309, pants: 0x27272a, skin: 0xd49b78, hair: 0x1c1512, iris: 0x422a1b, hairKind: 'curly', hat: 'none', skirt: 'pencil', shoeColor: 0x451a03, footwearStyle: 'boots', handbagColor: 0xb91c1c },
  { gender: 'male', jacket: 0x9c3e33, pants: 0x2d323b, skin: 0xb87e5b, hair: 0x211b18, iris: 0x433022, hairKind: 'curly', hat: 'none', shoeColor: 0x1f242c, footwearStyle: 'sneakers' },
  { gender: 'female', jacket: 0xbe185d, pants: 0x1f2937, skin: 0xe9bfa0, hair: 0x2e1f19, iris: 0x3b2a22, hairKind: 'long_wave', hat: 'none', skirt: 'pencil', shoeColor: 0x111827, footwearStyle: 'heels', handbagColor: 0xfde68a },
  { gender: 'female', jacket: 0x10b981, pants: 0x334155, skin: 0xc98f6b, hair: 0x141212, iris: 0x264b3f, hairKind: 'ponytail', hat: 'none', skirt: 'none', shoeColor: 0xf8fafc, footwearStyle: 'sneakers' },
  { gender: 'female', jacket: 0xf59e0b, pants: 0x1e293b, skin: 0xdfb18d, hair: 0x5c3420, iris: 0x4a3420, hairKind: 'parted', hat: 'none', skirt: 'pleated', shoeColor: 0x78350f, footwearStyle: 'boots', handbagColor: 0x334155 },
  { gender: 'male', jacket: 0x334155, pants: 0x1f2937, skin: 0xd29c78, hair: 0x1a1715, iris: 0x2d4059, hairKind: 'parted', hat: 'none', shoeColor: 0x18181b, footwearStyle: 'boots' },
  { gender: 'female', jacket: 0x8b5cf6, pants: 0x312e81, skin: 0xf2ccb4, hair: 0x3b2219, iris: 0x4338ca, hairKind: 'bob', hat: 'none', skirt: 'pleated', shoeColor: 0xfafaf9, footwearStyle: 'flats', handbagColor: 0xec4899 },
  { gender: 'female', jacket: 0xec4899, pants: 0x263244, skin: 0xb67b58, hair: 0x191413, iris: 0x322219, hairKind: 'curly', hat: 'none', skirt: 'none', shoeColor: 0xf1f5f9, footwearStyle: 'sneakers', handbagColor: 0x78350f },
  // 18..25 Tourist, Sahara Desert & Arctic Polar Travelers
  { gender: 'female', jacket: 0xfb7185, pants: 0xfef3c7, skin: 0xf3cbb2, hair: 0x6b3a24, iris: 0x2563eb, hairKind: 'long_wave', hat: 'sunhat', skirt: 'pleated', shoeColor: 0xfafaf9, footwearStyle: 'flats', sunglasses: true, hasCamera: true },
  { gender: 'male', jacket: 0x14b8a6, pants: 0xd6c7a9, skin: 0xe6b998, hair: 0x3d2a1e, iris: 0x2c4b6e, hairKind: 'short', hat: 'sunhat', shoeColor: 0xf8fafc, footwearStyle: 'sneakers', sunglasses: true, hasCamera: true },
  { gender: 'female', jacket: 0xfbbf24, pants: 0x334155, skin: 0xd9a47f, hair: 0x1f1916, iris: 0x3d2a1d, hairKind: 'ponytail', hat: 'sunhat', skirt: 'pleated', shoeColor: 0xfef3c7, footwearStyle: 'flats', hasCamera: true },
  { gender: 'male', jacket: 0x38bdf8, pants: 0xe2e8f0, skin: 0xf0c7ab, hair: 0x4a3020, iris: 0x295674, hairKind: 'parted', hat: 'cap', shoeColor: 0xf1f5f9, footwearStyle: 'sneakers', sunglasses: true },
  { gender: 'male', jacket: 0xe6ccb2, pants: 0xc2956e, skin: 0xd49b76, hair: 0x1c1816, iris: 0x3d2a1d, hairKind: 'short', hat: 'sunhat', shoeColor: 0x78350f, footwearStyle: 'boots', sunglasses: true, hasCamera: true },
  { gender: 'female', jacket: 0xd97706, pants: 0xfef3c7, skin: 0xe8bc9a, hair: 0x2b1d16, iris: 0x2b1d16, hairKind: 'long_wave', hat: 'sunhat', skirt: 'none', shoeColor: 0x92400e, footwearStyle: 'boots', sunglasses: true },
  { gender: 'male', jacket: 0x1d4ed8, pants: 0x1e293b, skin: 0xf2ccb4, hair: 0x5c3c24, iris: 0x2563eb, hairKind: 'parted', hat: 'beanie', shoeColor: 0x334155, footwearStyle: 'boots', hasCamera: true },
  { gender: 'female', jacket: 0xdc2626, pants: 0x0f172a, skin: 0xf5d4be, hair: 0x7c4627, iris: 0x3b6e5c, hairKind: 'ponytail', hat: 'beanie', skirt: 'none', shoeColor: 0x1e293b, footwearStyle: 'boots', sunglasses: true, hasCamera: true },
];

if (NPC_PALETTES.length !== NPC_VARIANT_COUNT) {
  throw new Error(`NPC_PALETTES length (${NPC_PALETTES.length}) must match NPC_VARIANT_COUNT (${NPC_VARIANT_COUNT})`);
}

function createLatheProfile(
  samples: Array<[number, number]>,
  segments = 18,
): THREE.LatheGeometry {
  const pts = samples.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segments);
}

function createShoeSoleGeometry(): THREE.ExtrudeGeometry {
  // Anatomical sneaker sole silhouette pointing toward -Z in XZ after rotateX
  const shape = new THREE.Shape();
  shape.moveTo(-0.042, 0.068);
  shape.quadraticCurveTo(0, 0.088, 0.042, 0.068);
  shape.quadraticCurveTo(0.052, 0.01, 0.055, -0.072);
  shape.quadraticCurveTo(0.052, -0.148, 0.0, -0.156);
  shape.quadraticCurveTo(-0.052, -0.148, -0.055, -0.072);
  shape.quadraticCurveTo(-0.052, 0.01, -0.042, 0.068);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI * 0.5);
  return geo;
}

/**
 * Sculpts an anatomically contoured human cranium (flatter temples, brow ridge,
 * orbital recesses, defined cheekbones, cheek taper, and tapered/square jawline)
 * while preserving SphereGeometry frontal UV orientation (-Z at u = 0.5).
 */
function createSculptedHeadGeometry(radius: number, isFemale: boolean): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, 32, 24, Math.PI * 0.5, Math.PI * 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / radius;
    const ny = y / radius;
    const nz = z / radius;

    // 1. Flatter lateral temple planes (avoid round-ball side profile)
    if (ny > -0.14 && ny < 0.5 && Math.abs(nx) > 0.55) {
      const templeW = Math.min(1, (Math.abs(nx) - 0.55) / 0.45) * (1 - Math.abs(ny - 0.18) / 0.36);
      if (templeW > 0) {
        x *= 1 - 0.085 * templeW;
      }
    }

    // 2. Subtle supraorbital brow ridge & orbital eye sockets (frontal -Z)
    if (nz < -0.45 && Math.abs(nx) < 0.68) {
      if (ny >= 0.14 && ny <= 0.36) {
        const browW = Math.cos(((ny - 0.24) / 0.12) * (Math.PI * 0.5)) * (1 - Math.abs(nx) / 0.72);
        if (browW > 0) z -= radius * (isFemale ? 0.032 : 0.056) * browW;
      }
      const eyeDx = (Math.abs(nx) - 0.33) / 0.22;
      const eyeDy = (ny - 0.04) / 0.17;
      const eyeDistSq = eyeDx * eyeDx + eyeDy * eyeDy;
      if (eyeDistSq < 1) {
        const socketW = 1 - eyeDistSq;
        z += radius * 0.046 * socketW;
      }
    }

    // 3. Defined malar cheekbones & gentle hollow beneath zygomatic arch
    if (nz < -0.24 && ny >= -0.34 && ny <= 0.0 && Math.abs(nx) >= 0.28 && Math.abs(nx) <= 0.8) {
      const cheekW = Math.sin(((ny + 0.34) / 0.34) * Math.PI) * Math.sin(((Math.abs(nx) - 0.28) / 0.52) * Math.PI);
      if (cheekW > 0) {
        z -= radius * (isFemale ? 0.052 : 0.042) * cheekW;
        x += Math.sign(nx) * radius * (isFemale ? 0.038 : 0.028) * cheekW;
      }
    }

    // 4. Lower-face cheek taper & chin projection
    if (ny < -0.26) {
      const lowerT = Math.min(1, (-0.26 - ny) / 0.72);
      const sideTaper = isFemale ? 1 - 0.22 * lowerT : 1 - 0.12 * lowerT;
      x *= sideTaper;
      if (nz < -0.35 && Math.abs(nx) < 0.38) {
        const chinW = (1 - Math.abs(nx) / 0.38) * Math.sin(lowerT * Math.PI * 0.85);
        z -= radius * 0.068 * chinW;
        y -= radius * 0.035 * lowerT * (1 - Math.abs(nx));
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomical ~7.7-head real-human 3D character rig pivoted at bottom-center (y = 0)
 * facing local -Z so rotation.y = playerYaw aligns directly with world forward.
 * Hierarchy: root -> bodyGroup -> hipsGroup -> torso -> chestPivot -> headGroup & arms.
 */
export function createCharacterRig(
  contactShadowMap: THREE.Texture,
  castShadows: boolean,
  maps?: CharacterMaterialMaps,
): CharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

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

  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9542b,
      roughness: 0.64,
      metalness: 0.05,
      bumpMap: maps?.fabricBumpMap ?? null,
      bumpScale: maps?.fabricBumpMap ? 0.011 : 0,
    }),
  );
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0ede6,
      roughness: 0.82,
      metalness: 0.02,
      bumpMap: maps?.fabricBumpMap ?? null,
      bumpScale: maps?.fabricBumpMap ? 0.006 : 0,
    }),
  );
  const jeansMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26384d,
      roughness: 0.86,
      metalness: 0.04,
      bumpMap: maps?.fabricBumpMap ?? null,
      bumpScale: maps?.fabricBumpMap ? 0.014 : 0,
    }),
  );
  const faceMaps = getSharedHumanFaceTextures();

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2b28b,
      roughness: 0.50,
      metalness: 0.01,
      bumpMap: faceMaps.skinPoreBumpMap,
      bumpScale: faceMaps.skinPoreBumpMap ? 0.0018 : 0,
    }),
  );
  const faceSkinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2b28b,
      map: faceMaps.faceTintMap,
      bumpMap: faceMaps.skinPoreBumpMap,
      bumpScale: faceMaps.skinPoreBumpMap ? 0.0022 : 0,
      roughness: 0.49,
      metalness: 0.01,
      clearcoat: 0.08,
      clearcoatRoughness: 0.65,
    }),
  );
  const lipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb9685d, roughness: 0.40, metalness: 0.03 }),
  );
  const earInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc48b72, roughness: 0.58, metalness: 0.01 }),
  );
  const nostrilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c372d, roughness: 0.78 }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.64, metalness: 0.08 }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f5f7,
      roughness: 0.36,
      metalness: 0.08,
      bumpMap: maps?.leatherBumpMap ?? null,
      bumpScale: maps?.leatherBumpMap ? 0.01 : 0,
    }),
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.02 }),
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.14, metalness: 0.78 }),
  );
  const packMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d323b,
      roughness: 0.74,
      metalness: 0.1,
      bumpMap: maps?.fabricBumpMap ?? null,
      bumpScale: maps?.fabricBumpMap ? 0.01 : 0,
    }),
  );
  const buckleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6b36a, roughness: 0.22, metalness: 0.9 }),
  );
  const cyberCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.35,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.88 }),
  );
  const scleraMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfaf8f5,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    }),
  );
  const irisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x2c4b6e,
      map: faceMaps.irisDetailMap,
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const pupilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090c12, roughness: 0.1, metalness: 0.08 }),
  );
  const catchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const browMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x221b17, roughness: 0.76 }),
  );
  const beltLeatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x28211c, roughness: 0.46, metalness: 0.12 }),
  );

  const setShadow = (m: THREE.Mesh) => {
    m.castShadow = castShadows;
    m.receiveShadow = castShadows;
    return m;
  };
  const setFaceShadow = (m: THREE.Mesh) => {
    m.castShadow = castShadows;
    m.receiveShadow = false;
    return m;
  };

  // 1. Anatomical Pelvis / Hips Assembly (world y = 0.905 -> realistic ~51% leg-to-height ratio)
  const hipsGroup = new THREE.Group();
  hipsGroup.position.set(0, 0.905, 0);
  bodyGroup.add(hipsGroup);

  const pelvisMesh = setShadow(
    new THREE.Mesh(
      trackGeo(
        createLatheProfile([
          [0.055, -0.055],
          [0.132, -0.02],
          [0.145, 0.025],
          [0.138, 0.068],
          [0.126, 0.095],
        ]),
      ),
      jeansMat,
    ),
  );
  pelvisMesh.scale.set(1.08, 1.0, 0.68);
  hipsGroup.add(pelvisMesh);

  const beltBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.134, 0.141, 0.042, 20)),
    beltLeatherMat,
  );
  beltBand.scale.set(1.09, 1, 0.7);
  beltBand.position.set(0, 0.072, 0);
  hipsGroup.add(beltBand);

  const beltBuckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.056, 0.036, 0.02)),
    buckleMat,
  );
  beltBuckle.position.set(0, 0.072, -0.097);
  hipsGroup.add(beltBuckle);

  // 2. Lumbar Waist (torso, y = +0.06 above hips = 0.965 world) -> Thoracic Chest (chestPivot, y = +0.185 = 1.150 world)
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  hipsGroup.add(torso);

  const waistMesh = setShadow(
    new THREE.Mesh(
      trackGeo(
        createLatheProfile([
          [0.132, -0.015],
          [0.126, 0.06],
          [0.125, 0.12],
          [0.138, 0.195],
        ]),
      ),
      jacketMat,
    ),
  );
  waistMesh.scale.set(1.07, 1.0, 0.68);
  torso.add(waistMesh);

  const chestPivot = new THREE.Group();
  chestPivot.position.set(0, 0.185, 0);
  torso.add(chestPivot);

  // Anatomical V-taper ribcage -> pectorals -> trapezius/collarbone slope (zero Lego edges)
  const chestMesh = setShadow(
    new THREE.Mesh(
      trackGeo(
        createLatheProfile([
          [0.136, -0.02],
          [0.152, 0.07],
          [0.172, 0.18],
          [0.176, 0.255],
          [0.152, 0.305],
          [0.088, 0.338],
          [0.054, 0.352],
        ]),
      ),
      jacketMat,
    ),
  );
  chestMesh.scale.set(1.12, 1.0, 0.65);
  chestPivot.add(chestMesh);

  const shoulderBridge = setShadow(
    new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.058, 0.27, 8, 14)), jacketMat),
  );
  shoulderBridge.rotation.z = Math.PI * 0.5;
  shoulderBridge.scale.set(0.86, 1.0, 0.94);
  shoulderBridge.position.set(0, 0.272, 0.005);
  chestPivot.add(shoulderBridge);

  // Subtle sculpted feminine upper-chest contour integrated smoothly with jacket lapels
  const femaleBustGroup = new THREE.Group();
  const bustContourGeo = trackGeo(new THREE.SphereGeometry(0.072, 16, 12));
  const bustL = setShadow(new THREE.Mesh(bustContourGeo, jacketMat));
  bustL.scale.set(1.06, 0.74, 0.38);
  bustL.position.set(-0.062, 0.194, -0.068);
  const bustR = setShadow(new THREE.Mesh(bustContourGeo, jacketMat));
  bustR.scale.set(1.06, 0.74, 0.38);
  bustR.position.set(0.062, 0.194, -0.068);
  const bustBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.046, 0.11, 6, 10)),
    jacketMat,
  );
  bustBridge.rotation.z = Math.PI * 0.5;
  bustBridge.scale.set(0.72, 1.0, 0.36);
  bustBridge.position.set(0, 0.196, -0.066);
  femaleBustGroup.add(bustL, bustR, bustBridge);
  femaleBustGroup.visible = false;
  chestPivot.add(femaleBustGroup);

  // Optional sculpted above-knee 3D Skirts mounted around pelvis (keeps knees & shins clearly visible in motion)
  const skirtPleatedGroup = new THREE.Group();
  const pleatedBody = setShadow(
    new THREE.Mesh(
      trackGeo(
        createLatheProfile(
          [
            [0.205, -0.235],
            [0.188, -0.14],
            [0.162, -0.05],
            [0.136, 0.055],
            [0.128, 0.092],
          ],
          20,
        ),
      ),
      jeansMat,
    ),
  );
  pleatedBody.scale.set(1.12, 1.0, 0.78);
  skirtPleatedGroup.add(pleatedBody);
  const pleatFinGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.28, 0.018));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pleat = new THREE.Mesh(pleatFinGeo, jeansMat);
    pleat.position.set(Math.sin(a) * 0.172 * 1.12, -0.095, Math.cos(a) * 0.172 * 0.78);
    pleat.rotation.y = a;
    pleat.rotation.x = -0.16;
    skirtPleatedGroup.add(pleat);
  }
  skirtPleatedGroup.visible = false;
  hipsGroup.add(skirtPleatedGroup);

  const skirtPencilGroup = new THREE.Group();
  const pencilBody = setShadow(
    new THREE.Mesh(
      trackGeo(
        createLatheProfile(
          [
            [0.146, -0.265],
            [0.156, -0.16],
            [0.162, -0.04],
            [0.142, 0.055],
            [0.128, 0.092],
          ],
          20,
        ),
      ),
      jeansMat,
    ),
  );
  pencilBody.scale.set(1.12, 1.0, 0.76);
  skirtPencilGroup.add(pencilBody);
  skirtPencilGroup.visible = false;
  hipsGroup.add(skirtPencilGroup);

  const innerTee = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.044, 0.34, 14)),
    shirtMat,
  );
  innerTee.scale.set(0.9, 1.0, 0.56);
  innerTee.position.set(0, 0.155, -0.096);
  chestPivot.add(innerTee);

  // Tailored jacket front lapels cleanly proud of chestMesh
  const lapelGeo = trackGeo(new THREE.BoxGeometry(0.034, 0.22, 0.014));
  const lapelL = new THREE.Mesh(lapelGeo, jacketMat);
  lapelL.position.set(-0.056, 0.2, -0.118);
  lapelL.rotation.z = -0.17;
  lapelL.rotation.y = 0.16;
  const lapelR = new THREE.Mesh(lapelGeo, jacketMat);
  lapelR.position.set(0.056, 0.2, -0.118);
  lapelR.rotation.z = 0.17;
  lapelR.rotation.y = -0.16;
  chestPivot.add(lapelL, lapelR);

  const tieMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.18 }),
  );
  const tieMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.26, 0.012)), tieMat);
  tieMesh.position.set(0, 0.15, -0.128);
  tieMesh.visible = false;
  chestPivot.add(tieMesh);

  const hoodiePocketMesh = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.05, 0.15, 6, 10)),
    jacketMat,
  );
  hoodiePocketMesh.rotation.z = Math.PI * 0.5;
  hoodiePocketMesh.scale.set(0.8, 1.0, 0.48);
  hoodiePocketMesh.position.set(0, 0.07, -0.106);
  hoodiePocketMesh.visible = false;
  torso.add(hoodiePocketMesh);

  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.078, 0.021, 8, 18)),
    jacketMat,
  );
  collar.rotation.x = Math.PI * 0.5;
  collar.position.set(0, 0.342, 0.002);
  chestPivot.add(collar);

  // Special Outfits extras
  const vestAccentGroup = new THREE.Group();
  const vestPocketL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.09, 0.018)), buckleMat);
  vestPocketL.position.set(-0.09, 0.08, -0.118);
  const vestPocketR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.09, 0.018)), buckleMat);
  vestPocketR.position.set(0.09, 0.08, -0.118);
  vestAccentGroup.add(vestPocketL, vestPocketR);
  vestAccentGroup.visible = false;
  chestPivot.add(vestAccentGroup);

  const cyberStripeGroup = new THREE.Group();
  const cStripeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.31, 0.014)), cyberCyanMat);
  cStripeL.position.set(-0.108, 0.145, -0.118);
  const cStripeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.31, 0.014)), cyberCyanMat);
  cStripeR.position.set(0.108, 0.145, -0.118);
  const cCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.084, 0.018, 8, 18)), cyberCyanMat);
  cCollar.rotation.x = Math.PI * 0.5;
  cCollar.position.set(0, 0.348, 0.002);
  cyberStripeGroup.add(cStripeL, cStripeR, cCollar);
  cyberStripeGroup.visible = false;
  chestPivot.add(cyberStripeGroup);

  // Coat Tail Secondary Motion Pivot
  const coatTailPivot = new THREE.Group();
  coatTailPivot.position.set(0, 0.01, 0.025);
  const coatTailMesh = setShadow(
    new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.145, 0.172, 0.25, 16, 1, false, -0.8, Math.PI * 1.45)),
      jacketMat,
    ),
  );
  coatTailMesh.scale.set(1.08, 1, 0.72);
  coatTailMesh.position.set(0, -0.12, 0.015);
  coatTailMesh.rotation.y = Math.PI * 0.3;
  coatTailPivot.add(coatTailMesh);
  coatTailMesh.visible = false;
  torso.add(coatTailPivot);

  // Backpacks (+Z behind chestPivot)
  const backpackGroup = new THREE.Group();
  const backpack = setShadow(
    new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.088, 0.17, 8, 12)), packMat),
  );
  backpack.scale.set(0.98, 1.0, 0.5);
  backpack.position.set(0, 0.142, 0.122);
  const packTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.135, 0.024, 0.024)), buckleMat);
  packTrim.position.set(0, 0.195, 0.168);
  const strapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.27, 0.018)), packMat);
  strapL.position.set(-0.09, 0.165, -0.09);
  const strapR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.27, 0.018)), packMat);
  strapR.position.set(0.09, 0.165, -0.09);
  backpackGroup.add(backpack, packTrim, strapL, strapR);
  chestPivot.add(backpackGroup);

  const techPackGroup = new THREE.Group();
  const techShell = setShadow(
    new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.092, 0.2, 8, 12)), visorMat),
  );
  techShell.scale.set(1.12, 1.0, 0.52);
  techShell.position.set(0, 0.155, 0.138);
  const techGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.21, 0.026)), cyberCyanMat);
  techGlow.position.set(0, 0.155, 0.19);
  techPackGroup.add(techShell, techGlow);
  techPackGroup.visible = false;
  chestPivot.add(techPackGroup);

  const satchelGroup = new THREE.Group();
  const satchelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a28, roughness: 0.65 }));
  const satchelBox = setShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.165, 0.165, 0.07)), satchelMat),
  );
  satchelBox.position.set(0.11, 0.02, 0.125);
  const satchelStrap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.38, 0.22)), satchelMat);
  satchelStrap.position.set(0, 0.15, 0);
  satchelStrap.rotation.z = 0.52;
  satchelGroup.add(satchelBox, satchelStrap);
  satchelGroup.visible = false;
  chestPivot.add(satchelGroup);

  // Neck Accessories mounted to chestPivot collar
  const scarfGroup = new THREE.Group();
  const scarfMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.85 }));
  const scarfRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.082, 0.028, 8, 16)), scarfMat);
  scarfRing.rotation.x = Math.PI * 0.5;
  scarfRing.position.set(0, 0.352, 0);
  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0.06, 0.335, -0.085);
  const scarfTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.18, 0.024)), scarfMat);
  scarfTail.position.set(0, -0.09, -0.015);
  scarfTailPivot.add(scarfTail);
  scarfGroup.add(scarfRing, scarfTailPivot);
  scarfGroup.visible = false;
  chestPivot.add(scarfGroup);

  const medalGroup = new THREE.Group();
  const ribbonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 }));
  const ribbonL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.17, 0.018)), ribbonMat);
  ribbonL.position.set(-0.032, 0.245, -0.105);
  ribbonL.rotation.z = -0.19;
  const ribbonR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.17, 0.018)), ribbonMat);
  ribbonR.position.set(0.032, 0.245, -0.105);
  ribbonR.rotation.z = 0.19;
  const medalDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 14)), goldMat);
  medalDisc.rotation.x = Math.PI * 0.5;
  medalDisc.position.set(0, 0.16, -0.114);
  medalGroup.add(ribbonL, ribbonR, medalDisc);
  medalGroup.visible = false;
  chestPivot.add(medalGroup);

  const headphonesGroup = new THREE.Group();
  const hpBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.098, 0.015, 8, 16, Math.PI)), visorMat);
  hpBand.rotation.x = Math.PI * 0.55;
  hpBand.position.set(0, 0.352, 0.015);
  const hpCupL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 12)), cyberCyanMat);
  hpCupL.rotation.z = Math.PI * 0.5;
  hpCupL.position.set(-0.098, 0.345, -0.052);
  const hpCupR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.028, 12)), cyberCyanMat);
  hpCupR.rotation.z = Math.PI * 0.5;
  hpCupR.position.set(0.098, 0.345, -0.052);
  headphonesGroup.add(hpBand, hpCupL, hpCupR);
  headphonesGroup.visible = false;
  chestPivot.add(headphonesGroup);

  // 3. Anatomical Human Neck & Head Group (world neck base = 1.495, top of head ~ 1.76m -> 7.7:1 ratio)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.345, 0);
  chestPivot.add(headGroup);

  const neck = setFaceShadow(
    new THREE.Mesh(
      trackGeo(
        createLatheProfile([
          [0.056, 0.0],
          [0.047, 0.04],
          [0.046, 0.075],
          [0.052, 0.105],
        ]),
      ),
      skinMat,
    ),
  );
  headGroup.add(neck);

  // Sculpted Anatomical Skull + Jawline + Chin (frontal UV centered at -Z, receiveShadow=false prevents shadow acne)
  const cranium = setFaceShadow(
    new THREE.Mesh(
      trackGeo(createSculptedHeadGeometry(0.098, false)),
      faceSkinMat,
    ),
  );
  cranium.scale.set(0.88, 1.07, 0.99);
  cranium.position.set(0, 0.172, 0.008);
  headGroup.add(cranium);

  const jaw = setFaceShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.071, 22, 16)), skinMat),
  );
  jaw.scale.set(0.84, 0.88, 0.84);
  jaw.position.set(0, 0.119, -0.011);
  headGroup.add(jaw);

  const chin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.029, 12, 12)), skinMat);
  chin.scale.set(1.0, 0.74, 0.9);
  chin.position.set(0, 0.085, -0.054);
  headGroup.add(chin);

  // Natural Multi-Part Sculpted Ears (Helix + Inner Concha)
  const earGeo = trackGeo(new THREE.SphereGeometry(0.024, 12, 12));
  const earConchaGeo = trackGeo(new THREE.SphereGeometry(0.013, 10, 10));
  for (const side of [-1, 1] as const) {
    const earOuter = new THREE.Mesh(earGeo, skinMat);
    earOuter.scale.set(0.42, 1.08, 0.72);
    earOuter.position.set(side * 0.086, 0.156, 0.008);
    earOuter.rotation.y = side * -0.18;
    const earConcha = new THREE.Mesh(earConchaGeo, earInnerMat);
    earConcha.scale.set(0.32, 0.85, 0.56);
    earConcha.position.set(side * 0.089, 0.156, 0.005);
    headGroup.add(earOuter, earConcha);
  }

  // Sculpted Nose Bridge, Tip, Alar Wings, Nostrils & Philtrum
  const noseBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0082, 0.028, 4, 10)),
    skinMat,
  );
  noseBridge.position.set(0, 0.16, -0.088);
  noseBridge.rotation.x = 0.24;
  const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0124, 12, 12)), skinMat);
  noseTip.scale.set(0.94, 0.8, 1.12);
  noseTip.position.set(0, 0.144, -0.095);
  const alarGeo = trackGeo(new THREE.SphereGeometry(0.007, 8, 8));
  const alarL = new THREE.Mesh(alarGeo, skinMat);
  alarL.position.set(-0.0085, 0.141, -0.089);
  const alarR = new THREE.Mesh(alarGeo, skinMat);
  alarR.position.set(0.0085, 0.141, -0.089);
  const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.0028, 6, 6));
  const nostrilL = new THREE.Mesh(nostrilGeo, nostrilMat);
  nostrilL.scale.set(1.0, 0.55, 0.9);
  nostrilL.position.set(-0.005, 0.138, -0.092);
  const nostrilR = new THREE.Mesh(nostrilGeo, nostrilMat);
  nostrilR.scale.set(1.0, 0.55, 0.9);
  nostrilR.position.set(0.005, 0.138, -0.092);
  const philtrum = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0024, 0.011, 4, 6)), skinMat);
  philtrum.position.set(0, 0.128, -0.086);
  headGroup.add(noseBridge, noseTip, alarL, alarR, nostrilL, nostrilR, philtrum);

  // Sculpted Expressive 3D Mouth Assembly (Cupid's-bow upper lip, full lower lip, dimples, grin teeth)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.112, -0.081);
  headGroup.add(mouthGroup);

  const upperLipL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0044, 0.012, 4, 8)), lipMat);
  upperLipL.rotation.z = Math.PI * 0.5 + 0.12;
  upperLipL.position.set(-0.008, 0.0035, -0.002);
  const upperLipR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0044, 0.012, 4, 8)), lipMat);
  upperLipR.rotation.z = Math.PI * 0.5 - 0.12;
  upperLipR.position.set(0.008, 0.0035, -0.002);
  const lowerLip = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.0054, 0.019, 4, 8)), lipMat);
  lowerLip.rotation.z = Math.PI * 0.5;
  lowerLip.position.set(0, -0.004, -0.001);

  const teethMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.02 }),
  );
  const teethMesh = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0038, 0.018, 4, 8)),
    teethMat,
  );
  teethMesh.rotation.z = Math.PI * 0.5;
  teethMesh.position.set(0, 0.0, -0.001);
  teethMesh.visible = false;

  const mouthCornerGeo = trackGeo(new THREE.SphereGeometry(0.0028, 6, 6));
  const cornerL = new THREE.Mesh(mouthCornerGeo, lipMat);
  cornerL.position.set(-0.019, 0.001, 0.002);
  const cornerR = new THREE.Mesh(mouthCornerGeo, lipMat);
  cornerR.position.set(0.019, 0.001, 0.002);

  mouthGroup.add(upperLipL, upperLipR, lowerLip, teethMesh, cornerL, cornerR);

  // Proportional Realistic Almond Eyes (orbital brow ridge + upper/lower lash rim + sclera + striated iris + pupil + catchlight + open eyelid)
  const eyePivots: THREE.Group[] = [];
  const lashWingMeshes: THREE.Mesh[] = [];
  const buildEye = (side: -1 | 1) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.031, 0.172, -0.081);
    eyePivot.rotation.y = side * -0.09;

    const sclera = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0148, 16, 12)), scleraMat);
    sclera.scale.set(1.14, 0.84, 0.72);
    eyePivot.add(sclera);

    const iris = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0094, 14, 12, Math.PI * 0.5, Math.PI * 2)),
      irisMat,
    );
    iris.scale.set(1.0, 1.0, 0.45);
    iris.position.set(0, 0, -0.0084);
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0049, 10, 10)), pupilMat);
    pupil.scale.set(1.0, 1.0, 0.45);
    pupil.position.set(0, 0, -0.0112);
    eyePivot.add(pupil);

    const catchlight = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0022, 6, 6)),
      catchlightMat,
    );
    catchlight.position.set(side * 0.0028, 0.0032, -0.0128);
    eyePivot.add(catchlight);

    const lashRim = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.0015, 0.02, 4, 8)),
      browMat,
    );
    lashRim.rotation.z = Math.PI * 0.5;
    lashRim.position.set(0, 0.0102, -0.0084);
    eyePivot.add(lashRim);

    const lashWing = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.0014, 0.011, 4, 6)),
      browMat,
    );
    lashWing.rotation.z = Math.PI * 0.5 + side * 0.42;
    lashWing.position.set(side * 0.014, 0.0095, -0.0072);
    lashWing.visible = false;
    eyePivot.add(lashWing);
    lashWingMeshes.push(lashWing);

    const lowerLash = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.001, 0.016, 4, 6)),
      earInnerMat,
    );
    lowerLash.rotation.z = Math.PI * 0.5;
    lowerLash.position.set(0, -0.0095, -0.0075);
    eyePivot.add(lowerLash);

    const eyelid = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0158, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      skinMat,
    );
    eyelid.scale.set(1.15, 0.9, 0.78);
    eyelid.rotation.x = 0.16;
    eyePivot.add(eyelid);

    headGroup.add(eyePivot);
    eyePivots.push(eyePivot);
    return eyelid;
  };
  const eyelidL = buildEye(-1);
  const eyelidR = buildEye(1);

  // Proportional Sculpted Eyebrows + Supraorbital Brow Ridge
  const browRidgeGeo = trackGeo(new THREE.CapsuleGeometry(0.006, 0.022, 4, 8));
  const browRidgeL = new THREE.Mesh(browRidgeGeo, skinMat);
  browRidgeL.rotation.z = Math.PI * 0.5;
  browRidgeL.position.set(-0.031, 0.189, -0.084);
  const browRidgeR = new THREE.Mesh(browRidgeGeo, skinMat);
  browRidgeR.rotation.z = Math.PI * 0.5;
  browRidgeR.position.set(0.031, 0.189, -0.084);
  headGroup.add(browRidgeL, browRidgeR);

  const browGeo = trackGeo(new THREE.CapsuleGeometry(0.0033, 0.024, 4, 8));
  const browL = new THREE.Mesh(browGeo, browMat);
  browL.rotation.z = Math.PI * 0.5;
  browL.position.set(-0.032, 0.197, -0.087);
  const browR = new THREE.Mesh(browGeo, browMat);
  browR.rotation.z = Math.PI * 0.5;
  browR.position.set(0.032, 0.197, -0.087);
  headGroup.add(browL, browR);

  let currentFaceMood: FaceMood = 'neutral';
  let currentIsFemale = false;
  const updateFaceStyle = (
    face: FaceStyleId,
    skinColor: number,
    mood?: FaceMood,
    isFemale?: boolean,
  ) => {
    const resolvedMood: FaceMood = mood ?? currentFaceMood;
    currentFaceMood = resolvedMood;
    if (typeof isFemale === 'boolean') {
      currentIsFemale = isFemale;
    }

    // Swap soft rosy female facial albedo texture vs subtle male face tint
    const nextFaceMap = currentIsFemale ? faceMaps.femaleFaceTintMap : faceMaps.faceTintMap;
    if (faceSkinMat.map !== nextFaceMap) {
      faceSkinMat.map = nextFaceMap;
      faceSkinMat.needsUpdate = true;
    }

    // Tint skin, facial albedo, inner ear, and natural lip pigment per skin tone + gender
    const sc = new THREE.Color(skinColor);
    skinMat.color.copy(sc);
    faceSkinMat.color.copy(sc);
    earInnerMat.color.copy(sc).lerp(new THREE.Color(0x9a594a), 0.24);
    lipMat.color
      .copy(sc)
      .lerp(new THREE.Color(currentIsFemale ? 0xc44b5e : 0xa65856), currentIsFemale ? 0.5 : 0.38);

    // Subtle feminine brow lift & arch, slimmer jaw/chin, expressive eyes + winged eyelashes
    for (const ep of eyePivots) {
      ep.scale.set(currentIsFemale ? 1.07 : 1.0, currentIsFemale ? 1.12 : 1.0, 1.0);
    }
    for (const lw of lashWingMeshes) {
      lw.visible = currentIsFemale;
    }
    jaw.scale.set(currentIsFemale ? 0.77 : 0.85, currentIsFemale ? 0.88 : 0.92, currentIsFemale ? 0.8 : 0.86);
    chin.scale.set(currentIsFemale ? 0.88 : 1.04, currentIsFemale ? 0.72 : 0.76, currentIsFemale ? 0.84 : 0.92);
    const browThickness = currentIsFemale ? 0.72 : 1.0;
    browL.scale.set(browThickness, 1, browThickness);
    browR.scale.set(browThickness, 1, browThickness);

    if (face === 'cheerful') {
      irisMat.color.setHex(0x1f6e8c);
    } else if (face === 'cool') {
      irisMat.color.setHex(0x36557a);
    } else if (face === 'determined') {
      irisMat.color.setHex(0x523624);
    } else {
      irisMat.color.setHex(0x2c4b6e);
    }

    const femArch = currentIsFemale ? 0.003 : 0;
    const femAngle = currentIsFemale ? 0.07 : 0;
    if (face === 'determined' || resolvedMood === 'focused') {
      browL.rotation.z = Math.PI * 0.5 - 0.18 + femAngle;
      browR.rotation.z = Math.PI * 0.5 + 0.18 - femAngle;
      browL.position.y = 0.191 + femArch;
      browR.position.y = 0.191 + femArch;
      teethMesh.visible = false;
      cornerL.position.y = -0.002;
      cornerR.position.y = -0.002;
      lowerLip.position.y = -0.004;
      mouthGroup.rotation.z = 0;
    } else if (face === 'cool' || resolvedMood === 'wink') {
      browL.rotation.z = Math.PI * 0.5 - 0.04 + femAngle;
      browR.rotation.z = Math.PI * 0.5 - 0.12;
      browL.position.y = 0.195 + femArch;
      browR.position.y = 0.199 + femArch;
      teethMesh.visible = false;
      cornerL.position.y = 0.0;
      cornerR.position.y = 0.004;
      lowerLip.position.y = -0.0045;
      mouthGroup.rotation.z = 0.08;
    } else if (resolvedMood === 'grin' || face === 'cheerful') {
      browL.rotation.z = Math.PI * 0.5 + 0.08 + femAngle;
      browR.rotation.z = Math.PI * 0.5 - 0.08 - femAngle;
      browL.position.y = 0.198 + femArch;
      browR.position.y = 0.198 + femArch;
      teethMesh.visible = true;
      cornerL.position.y = 0.0045;
      cornerR.position.y = 0.0045;
      lowerLip.position.y = -0.0065;
      mouthGroup.rotation.z = 0;
    } else {
      browL.rotation.z = Math.PI * 0.5 + 0.05 + femAngle;
      browR.rotation.z = Math.PI * 0.5 - 0.05 - femAngle;
      browL.position.y = 0.195 + femArch;
      browR.position.y = 0.195 + femArch;
      teethMesh.visible = false;
      cornerL.position.y = 0.0025;
      cornerR.position.y = 0.0025;
      lowerLip.position.y = -0.0045;
      mouthGroup.rotation.z = 0;
    }
  };
  updateFaceStyle('friendly', 0xe2b28b, 'smile', false);

  // 4. Anatomically Proportioned Layered 3D Hairstyles + Secondary Motion Child Pivots
  const hairShort = new THREE.Group();
  const hsCrown = setFaceShadow(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.102, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      hairMat,
    ),
  );
  hsCrown.scale.set(0.9, 1.0, 1.0);
  hsCrown.position.set(0, 0.192, 0.012);
  hsCrown.rotation.x = 0.28;
  const hsBangs = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.022, 0.09, 6, 10)), hairMat);
  hsBangs.rotation.z = Math.PI * 0.5;
  hsBangs.rotation.x = 0.36;
  hsBangs.position.set(0, 0.246, -0.056);
  const hsBack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 12, 10)), hairMat);
  hsBack.scale.set(0.88, 0.88, 0.66);
  hsBack.position.set(0, 0.184, 0.048);
  hairShort.add(hsCrown, hsBangs, hsBack);
  headGroup.add(hairShort);

  const hairCurly = new THREE.Group();
  [
    [0, 0.258, 0.01, 0.076],
    [-0.062, 0.238, -0.012, 0.058],
    [0.062, 0.238, -0.012, 0.058],
    [0, 0.238, 0.064, 0.066],
    [-0.066, 0.205, 0.05, 0.056],
    [0.066, 0.205, 0.05, 0.056],
    [0, 0.248, -0.055, 0.052],
    [-0.042, 0.25, -0.048, 0.048],
    [0.042, 0.25, -0.048, 0.048],
  ].forEach(([cx, cy, cz, cr]) => {
    const puff = setShadow(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(cr, 10, 10)), hairMat));
    puff.position.set(cx, cy, cz);
    hairCurly.add(puff);
  });
  hairCurly.visible = false;
  headGroup.add(hairCurly);

  const hairLongWave = new THREE.Group();
  const lwCrown = setShadow(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.104, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat,
    ),
  );
  lwCrown.scale.set(0.9, 1.0, 1.0);
  lwCrown.position.set(0, 0.19, 0.014);
  lwCrown.rotation.x = 0.22;
  // Soft temple-hugging side strands (angled cleanly downward along cheeks)
  const lwBangL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.048, 6, 8)), hairMat);
  lwBangL.position.set(-0.066, 0.208, -0.046);
  lwBangL.rotation.set(0.18, 0.12, -0.24);
  const lwBangR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.048, 6, 8)), hairMat);
  lwBangR.position.set(0.066, 0.208, -0.046);
  lwBangR.rotation.set(0.18, -0.12, 0.24);

  const longWavePivot = new THREE.Group();
  longWavePivot.position.set(0, 0.205, 0.056);
  const lwCurtain = setShadow(
    new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.084, 0.21, 8, 12)), hairMat),
  );
  lwCurtain.scale.set(1.08, 1.0, 0.56);
  lwCurtain.position.set(0, -0.135, 0.032);
  const lwSideL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.025, 0.2, 6, 8)), hairMat);
  lwSideL.position.set(-0.084, -0.115, -0.038);
  const lwSideR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.025, 0.2, 6, 8)), hairMat);
  lwSideR.position.set(0.084, -0.115, -0.038);
  longWavePivot.add(lwCurtain, lwSideL, lwSideR);
  hairLongWave.add(lwCrown, lwBangL, lwBangR, longWavePivot);
  hairLongWave.visible = false;
  headGroup.add(hairLongWave);

  const hairPonytail = new THREE.Group();
  const ptCrown = setShadow(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.102, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat,
    ),
  );
  ptCrown.scale.set(0.9, 1.0, 1.0);
  ptCrown.position.set(0, 0.19, 0.014);
  ptCrown.rotation.x = 0.24;
  const ptBangL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.013, 0.044, 6, 8)), hairMat);
  ptBangL.position.set(-0.064, 0.208, -0.046);
  ptBangL.rotation.set(0.16, 0.14, -0.22);
  const ptBangR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.013, 0.044, 6, 8)), hairMat);
  ptBangR.position.set(0.064, 0.208, -0.046);
  ptBangR.rotation.set(0.16, -0.14, 0.22);
  const ptTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.024, 0.008, 8, 12)), goldMat);
  ptTie.position.set(0, 0.214, 0.1);
  const ponytailPivot = new THREE.Group();
  ponytailPivot.position.set(0, 0.214, 0.104);
  const ptTail = setShadow(
    new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.032, 0.19, 8, 10)), hairMat),
  );
  ptTail.position.set(0, -0.102, 0.028);
  ptTail.rotation.x = 0.26;
  ponytailPivot.add(ptTail);
  hairPonytail.add(ptCrown, ptBangL, ptBangR, ptTie, ponytailPivot);
  hairPonytail.visible = false;
  headGroup.add(hairPonytail);

  const hairFade = new THREE.Group();
  const fdCrown = setShadow(
    new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.062, 0.065, 8, 12)), hairMat),
  );
  fdCrown.rotation.x = Math.PI * 0.5;
  fdCrown.scale.set(1.06, 1.0, 0.72);
  fdCrown.position.set(0, 0.262, -0.006);
  const fdBase = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.098, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    hairMat,
  );
  fdBase.scale.set(0.9, 1.0, 0.98);
  fdBase.position.set(0, 0.184, 0.01);
  hairFade.add(fdCrown, fdBase);
  hairFade.visible = false;
  headGroup.add(hairFade);

  const hairBob = new THREE.Group();
  const bobCrown = setShadow(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.104, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat,
    ),
  );
  bobCrown.scale.set(0.92, 1.0, 1.0);
  bobCrown.position.set(0, 0.19, 0.014);
  bobCrown.rotation.x = 0.22;
  const bobBangL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.046, 6, 8)), hairMat);
  bobBangL.position.set(-0.066, 0.208, -0.046);
  bobBangL.rotation.set(0.18, 0.12, -0.22);
  const bobBangR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.014, 0.046, 6, 8)), hairMat);
  bobBangR.position.set(0.066, 0.208, -0.046);
  bobBangR.rotation.set(0.18, -0.12, 0.22);
  const bobPivot = new THREE.Group();
  bobPivot.position.set(0, 0.196, 0.015);
  const bobSides = setShadow(
    new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.112, 0.138, 14, 1, false, -Math.PI * 0.15, Math.PI * 1.3)),
      hairMat,
    ),
  );
  bobSides.position.set(0, -0.058, 0.008);
  bobSides.rotation.y = Math.PI * 0.35;
  bobPivot.add(bobSides);
  hairBob.add(bobCrown, bobBangL, bobBangR, bobPivot);
  hairBob.visible = false;
  headGroup.add(hairBob);

  // Hats scaled cleanly to anatomical skull
  const capGroup = new THREE.Group();
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.62, metalness: 0.08 }),
  );
  const capCrown = setShadow(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.108, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      capMat,
    ),
  );
  capCrown.scale.set(0.92, 1.0, 1.02);
  capCrown.position.set(0, 0.214, 0.01);
  const capBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.102, 0.106, 0.015, 14, 1, false, -0.9, 1.8)),
    capMat,
  );
  capBrim.position.set(0, 0.232, -0.05);
  capBrim.rotation.y = Math.PI;
  capGroup.add(capCrown, capBrim);
  capGroup.visible = false;
  headGroup.add(capGroup);

  const beanieGroup = new THREE.Group();
  const beanieMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.84,
      bumpMap: maps?.fabricBumpMap ?? null,
      bumpScale: maps?.fabricBumpMap ? 0.012 : 0,
    }),
  );
  const beanieDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.108, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    beanieMat,
  );
  beanieDome.scale.set(0.92, 1.02, 1.02);
  beanieDome.position.set(0, 0.214, 0.01);
  const beanieCuff = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.096, 0.02, 8, 16)),
    beanieMat,
  );
  beanieCuff.rotation.x = Math.PI * 0.5;
  beanieCuff.position.set(0, 0.228, 0.01);
  beanieGroup.add(beanieDome, beanieCuff);
  beanieGroup.visible = false;
  headGroup.add(beanieGroup);

  const fedoraGroup = new THREE.Group();
  const fedoraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 }));
  const fedBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 18)), fedoraMat);
  fedBrim.position.set(0, 0.246, 0);
  const fedCrown = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.084, 0.102, 0.08, 14)),
    fedoraMat,
  );
  fedCrown.position.set(0, 0.288, 0);
  const fedBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.104, 0.104, 0.018, 14)),
    goldMat,
  );
  fedBand.position.set(0, 0.262, 0);
  fedoraGroup.add(fedBrim, fedCrown, fedBand);
  fedoraGroup.visible = false;
  headGroup.add(fedoraGroup);

  const gradCapGroup = new THREE.Group();
  const gradMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 }));
  const gradBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.096, 0.104, 0.056, 14)),
    gradMat,
  );
  gradBase.position.set(0, 0.256, 0);
  const gradBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.016, 0.24)), gradMat);
  gradBoard.position.set(0, 0.29, 0);
  const gradTassel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.009, 0.013, 0.08, 8)),
    goldMat,
  );
  gradTassel.position.set(0.108, 0.25, -0.036);
  gradCapGroup.add(gradBase, gradBoard, gradTassel);
  gradCapGroup.visible = false;
  headGroup.add(gradCapGroup);

  // Glasses scaled to anatomical face
  const shadesGroup = new THREE.Group();
  const sunglasses = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.145, 0.036, 0.022)), visorMat);
  sunglasses.position.set(0, 0.172, -0.092);
  shadesGroup.add(sunglasses);
  shadesGroup.visible = false;
  headGroup.add(shadesGroup);

  const roundGlassesGroup = new THREE.Group();
  const lensL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.024, 0.005, 8, 16)), goldMat);
  lensL.position.set(-0.033, 0.172, -0.094);
  const lensR = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.024, 0.005, 8, 16)), goldMat);
  lensR.position.set(0.033, 0.172, -0.094);
  const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.006, 0.008)), goldMat);
  bridge.position.set(0, 0.172, -0.094);
  roundGlassesGroup.add(lensL, lensR, bridge);
  roundGlassesGroup.visible = false;
  headGroup.add(roundGlassesGroup);

  const visorGroup = new THREE.Group();
  const visorShield = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.102, 0.102, 0.048, 16, 1, true, -0.95, 1.9)),
    cyberCyanMat,
  );
  visorShield.rotation.y = Math.PI;
  visorShield.position.set(0, 0.174, -0.008);
  visorGroup.add(visorShield);
  visorGroup.visible = false;
  headGroup.add(visorGroup);

  // 5. Anatomical Human Arms mounted to chestPivot (Shoulder -> Bicep/Upper Arm -> Elbow -> Tapered Forearm -> Wrist -> Sculpted Multi-Part Hand)
  const upperArmGeo = trackGeo(
    createLatheProfile(
      [
        [0.035, -0.265],
        [0.041, -0.175],
        [0.047, -0.095],
        [0.05, -0.03],
        [0.046, 0.0],
      ],
      14,
    ),
  );
  const forearmGeo = trackGeo(
    createLatheProfile(
      [
        [0.025, -0.245],
        [0.029, -0.17],
        [0.038, -0.075],
        [0.037, -0.018],
        [0.032, 0.0],
      ],
      14,
    ),
  );
  const palmGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.068, 0.054));
  const fingerGeo = trackGeo(new THREE.CapsuleGeometry(0.0068, 0.042, 4, 6));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.0075, 0.032, 4, 6));

  const upperArmMeshes: THREE.Mesh[] = [];
  const makeArm = (
    side: -1 | 1,
  ): { shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.205, 0.272, 0);

    // Sleek deltoid muscle rounding cleanly into chest (no protruding Roblox ball)
    const deltoid = setShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.051, 14, 12)), jacketMat),
    );
    deltoid.scale.set(0.92, 1.12, 0.96);
    shoulder.add(deltoid);

    const upperArm = setShadow(new THREE.Mesh(upperArmGeo, jacketMat));
    shoulder.add(upperArm);
    upperArmMeshes.push(upperArm);

    const elbowCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 10, 8)), jacketMat);
    elbowCap.position.set(0, -0.265, 0);
    shoulder.add(elbowCap);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.265, 0);
    shoulder.add(elbow);

    const forearm = setShadow(new THREE.Mesh(forearmGeo, skinMat));
    elbow.add(forearm);

    // Sculpted Articulated Wrist & 6-Part Real Human Hand
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.245, 0);
    elbow.add(wrist);

    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(0, -0.036, -0.004);
    wrist.add(palm);

    // 4 sculpted fingers gently relaxed toward body/forward
    [-0.018, -0.006, 0.006, 0.018].forEach((fz, idx) => {
      const f = new THREE.Mesh(fingerGeo, skinMat);
      const lenScale = idx === 1 ? 1.06 : idx === 3 ? 0.84 : 0.96;
      f.scale.set(1, lenScale, 1);
      f.position.set(side * -0.004, -0.088, fz - 0.004);
      f.rotation.z = side * -0.16;
      wrist.add(f);
    });

    // Opposable thumb angled forward/inward
    const thumb = new THREE.Mesh(thumbGeo, skinMat);
    thumb.position.set(side * -0.011, -0.038, -0.032);
    thumb.rotation.x = 0.45;
    thumb.rotation.z = side * -0.28;
    wrist.add(thumb);

    chestPivot.add(shoulder);
    return { shoulder, elbow, wrist };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Wrist Watches mounted near left wrist
  const sportWatchGroup = new THREE.Group();
  const swBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.029, 0.028, 0.024, 12)),
    visorMat,
  );
  swBand.position.set(0, -0.212, 0);
  const swFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.028, 0.012)), cyberCyanMat);
  swFace.position.set(0, -0.212, -0.029);
  sportWatchGroup.add(swBand, swFace);
  sportWatchGroup.visible = false;
  leftArm.elbow.add(sportWatchGroup);

  const goldWatchGroup = new THREE.Group();
  const gwBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.029, 0.028, 0.026, 12)),
    goldMat,
  );
  gwBand.position.set(0, -0.212, 0);
  goldWatchGroup.add(gwBand);
  goldWatchGroup.visible = false;
  leftArm.elbow.add(goldWatchGroup);

  const smartBandGroup = new THREE.Group();
  const sbBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.027, 0.018, 12)),
    cyberCyanMat,
  );
  sbBand.position.set(0, -0.212, 0);
  smartBandGroup.add(sbBand);
  smartBandGroup.visible = false;
  leftArm.elbow.add(smartBandGroup);

  // 6. Anatomical Human Legs (Hip -> Thigh -> Knee -> Calf -> Ankle -> Contoured Sneaker)
  const thighGeo = trackGeo(
    createLatheProfile(
      [
        [0.053, -0.405],
        [0.06, -0.32],
        [0.072, -0.18],
        [0.076, -0.07],
        [0.071, 0.0],
      ],
      16,
    ),
  );
  const shinGeo = trackGeo(
    createLatheProfile(
      [
        [0.036, -0.395],
        [0.04, -0.305],
        [0.055, -0.175],
        [0.058, -0.095],
        [0.052, 0.0],
      ],
      16,
    ),
  );
  const soleGeo = trackGeo(createShoeSoleGeometry());

  const cargoPocketMeshes: THREE.Mesh[] = [];
  const thighMeshes: THREE.Mesh[] = [];
  const hipCapMeshes: THREE.Mesh[] = [];
  const kneeCapMeshes: THREE.Mesh[] = [];
  const shinMeshes: THREE.Mesh[] = [];
  const makeLeg = (
    side: -1 | 1,
  ): { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.025, 0);

    const hipCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 12, 10)), jeansMat);
    hipCap.scale.set(0.95, 1.0, 1.04);
    hip.add(hipCap);
    hipCapMeshes.push(hipCap);

    const thigh = setShadow(new THREE.Mesh(thighGeo, jeansMat));
    thigh.scale.set(0.96, 1.0, 1.05);
    hip.add(thigh);
    thighMeshes.push(thigh);

    const cargoPocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.024, 0.125, 0.095)),
      jeansMat,
    );
    cargoPocket.position.set(side * 0.072, -0.2, 0);
    cargoPocket.visible = false;
    hip.add(cargoPocket);
    cargoPocketMeshes.push(cargoPocket);

    const kneeCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 12, 10)), jeansMat);
    kneeCap.position.set(0, -0.405, 0);
    hip.add(kneeCap);
    kneeCapMeshes.push(kneeCap);

    const knee = new THREE.Group();
    knee.position.set(0, -0.405, 0);
    hip.add(knee);

    const shin = setShadow(new THREE.Mesh(shinGeo, jeansMat));
    shin.scale.set(0.95, 1.0, 1.06);
    knee.add(shin);
    shinMeshes.push(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.395, 0);
    knee.add(ankle);

    // Contoured Multi-Part Sneaker (ankle sits at world y = 0.080; sole bottom hits -0.080 -> world y = 0.0)
    const shoeUpper = setShadow(
      new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.044, 0.125, 6, 12)), shoeMat),
    );
    shoeUpper.rotation.x = Math.PI * 0.5;
    shoeUpper.scale.set(1.06, 1.0, 0.78);
    shoeUpper.position.set(0, -0.028, -0.042);

    const shoeCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.036, 12)),
      shoeMat,
    );
    shoeCollar.position.set(0, -0.008, 0);

    const shoeSole = setShadow(new THREE.Mesh(soleGeo, soleMat));
    shoeSole.position.set(0, -0.051, 0);

    ankle.add(shoeUpper, shoeCollar, shoeSole);
    hipsGroup.add(hip);
    return { hip, knee, ankle };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.56, 24));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.018, 0);
  root.add(contactShadow);

  return {
    root,
    bodyGroup,
    hipsGroup,
    torso,
    chestPivot,
    headGroup,
    leftArmPivot: leftArm.shoulder,
    leftElbowPivot: leftArm.elbow,
    leftWristPivot: leftArm.wrist,
    rightArmPivot: rightArm.shoulder,
    rightElbowPivot: rightArm.elbow,
    rightWristPivot: rightArm.wrist,
    leftLegPivot: leftLeg.hip,
    leftKneePivot: leftLeg.knee,
    leftAnklePivot: leftLeg.ankle,
    rightLegPivot: rightLeg.hip,
    rightKneePivot: rightLeg.knee,
    rightAnklePivot: rightLeg.ankle,
    contactShadow,
    jacketMat,
    shirtMat,
    pantsMat: jeansMat,
    shoeMat,
    skinMat,
    faceSkinMat,
    hairMat,
    backpackGroup,
    capGroup,
    shadesMesh: sunglasses,
    tieMesh,
    hoodiePocketMesh,
    innerTeeMesh: innerTee,
    upperArmMeshes,
    chestMesh,
    pelvisMesh,
    hairGroups: {
      short_crop: hairShort,
      curly: hairCurly,
      long_wave: hairLongWave,
      ponytail: hairPonytail,
      fade: hairFade,
      bob: hairBob,
    },
    hatGroups: {
      cap: capGroup,
      beanie: beanieGroup,
      fedora: fedoraGroup,
      grad_cap: gradCapGroup,
    },
    glassesGroups: {
      shades: shadesGroup,
      round_frames: roundGlassesGroup,
      visor: visorGroup,
    },
    watchGroups: {
      sport_watch: sportWatchGroup,
      gold_watch: goldWatchGroup,
      smart_band: smartBandGroup,
    },
    packGroups: {
      backpack: backpackGroup,
      tech_pack: techPackGroup,
      mini_satchel: satchelGroup,
    },
    neckGroups: {
      scarf: scarfGroup,
      medal_lanyard: medalGroup,
      headphones: headphonesGroup,
    },
    vestAccentGroup,
    cyberStripeGroup,
    coatTailMesh,
    coatTailPivot,
    scarfTailPivot,
    ponytailPivot,
    longWavePivot,
    bobPivot,
    eyelidL,
    eyelidR,
    browL,
    browR,
    cargoPocketMeshes,
    waistMesh,
    shoulderBridge,
    jawMesh: jaw,
    chinMesh: chin,
    eyePivots,
    lashWingMeshes,
    femaleBustGroup,
    skirtPleatedGroup,
    skirtPencilGroup,
    thighMeshes,
    hipCapMeshes,
    kneeCapMeshes,
    shinMeshes,
    isFemaleFace: false,
    updateFaceStyle,
    baseScale: { x: 1, y: 1, z: 1 },
    dispose: () => {
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function applyCharacterCustomization(
  rig: CharacterRig,
  rawCustomization: CharacterCustomization,
): void {
  const c = normalizeCharacterCustomization(rawCustomization);
  const isFemale = c.gender === 'female';
  const skirtStyle = c.skirtStyle ?? 'none';

  rig.jacketMat.color.setHex(c.jacketColor);
  rig.pantsMat.color.setHex(c.pantsColor);
  rig.shoeMat.color.setHex(c.shoeColor);
  if (typeof c.skinTone === 'number') {
    rig.skinMat.color.setHex(c.skinTone);
    rig.faceSkinMat.color.setHex(c.skinTone);
  }
  if (typeof c.hairColor === 'number') {
    rig.hairMat.color.setHex(c.hairColor);
  }
  rig.isFemaleFace = isFemale;
  rig.updateFaceStyle(c.faceStyle || 'friendly', c.skinTone || 0xe2b28b, undefined, isFemale);

  // Female anatomical upper-body vs lower-body proportions (slimmer shoulders/waist, oval jawline, bust contour)
  rig.jawMesh.scale.set(isFemale ? 0.74 : 0.84, isFemale ? 0.82 : 0.88, isFemale ? 0.78 : 0.84);
  rig.chinMesh.scale.set(isFemale ? 0.86 : 1.0, 0.74, 0.88);
  rig.femaleBustGroup.visible = isFemale;
  rig.shoulderBridge.scale.set(isFemale ? 0.78 : 0.86, isFemale ? 0.84 : 1.0, isFemale ? 0.88 : 0.94);
  rig.chestMesh.scale.set(isFemale ? 0.94 : 1.12, 1.0, isFemale ? 0.63 : 0.65);
  rig.waistMesh.scale.set(isFemale ? 0.86 : 1.07, 1.0, isFemale ? 0.61 : 0.68);
  rig.pelvisMesh.scale.set(isFemale ? 1.15 : 1.08, 1.0, isFemale ? 0.73 : 0.68);
  rig.leftArmPivot.position.x = isFemale ? -0.174 : -0.205;
  rig.rightArmPivot.position.x = isFemale ? 0.174 : 0.205;
  for (const ua of rig.upperArmMeshes) {
    ua.scale.set(isFemale ? 0.88 : 1.0, 1.0, isFemale ? 0.88 : 1.0);
  }

  // Optional 3D pleated or pencil skirt; reveal natural bare knees & shins when wearing a skirt
  rig.skirtPleatedGroup.visible = skirtStyle === 'pleated';
  rig.skirtPencilGroup.visible = skirtStyle === 'pencil';
  const showSkirt = skirtStyle !== 'none';
  const lowerLegMat = showSkirt ? rig.skinMat : rig.pantsMat;
  for (const kCap of rig.kneeCapMeshes) {
    kCap.material = lowerLegMat;
  }
  for (const sh of rig.shinMeshes) {
    sh.material = lowerLegMat;
    sh.scale.set(isFemale ? 0.88 : 0.95, 1.0, isFemale ? 0.96 : 1.06);
  }
  for (const th of rig.thighMeshes) {
    th.material = showSkirt ? rig.skinMat : rig.pantsMat;
    th.scale.set(isFemale ? 0.93 : 0.96, 1.0, isFemale ? 1.02 : 1.05);
  }
  for (const hc of rig.hipCapMeshes) {
    hc.material = showSkirt ? rig.pantsMat : rig.pantsMat;
  }

  const body = c.bodyType || 'classic';
  if (body === 'athletic') {
    rig.baseScale = isFemale ? { x: 0.99, y: 1.01, z: 0.98 } : { x: 1.07, y: 1.02, z: 1.05 };
  } else if (body === 'slim') {
    rig.baseScale = { x: 0.92, y: 1.0, z: 0.93 };
  } else if (body === 'tall') {
    rig.baseScale = { x: 0.96, y: 1.07, z: 0.96 };
  } else {
    rig.baseScale = isFemale ? { x: 0.95, y: 0.98, z: 0.95 } : { x: 1, y: 1, z: 1 };
  }
  rig.bodyGroup.scale.set(rig.baseScale.x, rig.baseScale.y, rig.baseScale.z);

  const top = c.topStyle || 'jacket';
  rig.innerTeeMesh.visible = top === 'jacket' || top === 'blazer' || top === 'explorer_vest';
  rig.tieMesh.visible = top === 'blazer';
  rig.hoodiePocketMesh.visible = top === 'hoodie';
  rig.vestAccentGroup.visible = top === 'explorer_vest';
  rig.cyberStripeGroup.visible = top === 'cyber_jacket';
  rig.coatTailMesh.visible = top === 'champion_coat' || top === 'blazer';

  const showCargo = c.pantsStyle === 'cargo' && !showSkirt;
  for (const pm of rig.cargoPocketMeshes) {
    pm.visible = showCargo;
  }

  const hair = c.hairStyle || 'short_crop';
  (Object.keys(rig.hairGroups) as Array<keyof typeof rig.hairGroups>).forEach((k) => {
    rig.hairGroups[k].visible = k === hair;
  });

  const hat = c.hatId || 'none';
  (Object.keys(rig.hatGroups) as Array<keyof typeof rig.hatGroups>).forEach((k) => {
    rig.hatGroups[k].visible = k === hat;
  });

  const glasses = c.glassesId || 'none';
  (Object.keys(rig.glassesGroups) as Array<keyof typeof rig.glassesGroups>).forEach((k) => {
    rig.glassesGroups[k].visible = k === glasses;
  });

  const watch = c.watchId || 'none';
  (Object.keys(rig.watchGroups) as Array<keyof typeof rig.watchGroups>).forEach((k) => {
    rig.watchGroups[k].visible = k === watch;
  });

  const pack = c.backpackId || 'none';
  (Object.keys(rig.packGroups) as Array<keyof typeof rig.packGroups>).forEach((k) => {
    rig.packGroups[k].visible = k === pack;
  });

  const neck = c.neckId || 'none';
  (Object.keys(rig.neckGroups) as Array<keyof typeof rig.neckGroups>).forEach((k) => {
    rig.neckGroups[k].visible = k === neck;
  });
}

export function applyArticulatedPoseToRig(
  rig: CharacterRig,
  pose: ArticulatedPose,
  x: number,
  y: number,
  z: number,
  yaw: number,
  groundY: number,
  squashY = 1,
): void {
  rig.root.position.set(x, y, z);
  rig.root.rotation.y = yaw;

  const sy = squashY;
  const sxz = 1 / Math.sqrt(Math.max(0.5, sy));
  rig.bodyGroup.scale.set(
    sxz * rig.baseScale.x,
    sy * rig.baseScale.y,
    sxz * rig.baseScale.z,
  );

  const heightAboveGround = Math.max(0, y - groundY);
  rig.contactShadow.position.y = groundY - y + 0.018;
  const shadowScale = Math.max(0.45, 1 - heightAboveGround * 0.16);
  rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
  (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity =
    Math.max(0.15, 0.55 - heightAboveGround * 0.12);

  rig.hipsGroup.position.set(0, 0.905 + pose.hipsY, 0);
  rig.hipsGroup.rotation.set(pose.hipsPitch, 0, pose.hipsRoll);

  rig.torso.rotation.set(pose.torsoPitch, pose.torsoYaw, pose.torsoRoll);
  rig.chestPivot.rotation.set(pose.chestPitch ?? 0, pose.chestYaw ?? 0, pose.chestRoll ?? 0);
  rig.headGroup.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);

  rig.leftArmPivot.rotation.set(pose.lShoulderX, 0, pose.lShoulderZ);
  rig.leftElbowPivot.rotation.set(pose.lElbowX, 0, 0);
  rig.leftWristPivot.rotation.set(pose.lWristX ?? 0, 0, 0);

  rig.rightArmPivot.rotation.set(pose.rShoulderX, 0, pose.rShoulderZ);
  rig.rightElbowPivot.rotation.set(pose.rElbowX, 0, 0);
  rig.rightWristPivot.rotation.set(pose.rWristX ?? 0, 0, 0);

  rig.leftLegPivot.rotation.set(pose.lHipX, 0, pose.lHipZ);
  rig.leftKneePivot.rotation.set(pose.lKneeX, 0, 0);
  rig.leftAnklePivot.rotation.set(pose.lAnkleX, 0, 0);

  rig.rightLegPivot.rotation.set(pose.rHipX, 0, pose.rHipZ);
  rig.rightKneePivot.rotation.set(pose.rKneeX, 0, 0);
  rig.rightAnklePivot.rotation.set(pose.rAnkleX, 0, 0);

  rig.ponytailPivot.rotation.set(-pose.hairSwingX, 0, pose.hairSwingZ);
  rig.longWavePivot.rotation.set(-pose.hairSwingX * 0.65, 0, pose.hairSwingZ * 0.75);
  rig.bobPivot.rotation.set(-pose.hairSwingX * 0.35, 0, pose.hairSwingZ * 0.45);
  rig.coatTailPivot.rotation.set(-pose.coatSwingX, 0, pose.hairSwingZ * 0.35);
  rig.scarfTailPivot.rotation.set(-pose.hairSwingX * 0.75, 0, pose.scarfSwingZ);

  const blink = Math.max(0, Math.min(1, pose.blinkWeight));
  rig.eyelidL.rotation.x = 0.16 - blink * 1.45;
  rig.eyelidR.rotation.x = 0.16 - (pose.faceMood === 'wink' ? 1.35 : blink * 1.45);
}

export function animateCharacterRig(
  rig: CharacterRig,
  state: PlayerState,
  groundY: number,
  elapsed: number,
): void {
  rig.root.position.set(state.x, state.y, state.z);
  rig.root.rotation.y = state.yaw;

  const sy = state.squashY;
  const sxz = 1 / Math.sqrt(Math.max(0.5, sy));
  rig.bodyGroup.scale.set(
    sxz * rig.baseScale.x,
    sy * rig.baseScale.y,
    sxz * rig.baseScale.z,
  );

  const heightAboveGround = Math.max(0, state.y - groundY);
  rig.contactShadow.position.y = groundY - state.y + 0.018;
  const shadowScale = Math.max(0.45, 1 - heightAboveGround * 0.16);
  rig.contactShadow.scale.set(shadowScale, shadowScale, 1);
  (rig.contactShadow.material as THREE.MeshBasicMaterial).opacity =
    Math.max(0.15, 0.55 - heightAboveGround * 0.12);

  if (state.inWater) {
    rig.contactShadow.visible = false;
    const stroke = elapsed * (state.isSprinting ? 6.5 : 4.5);
    const s = Math.sin(stroke);
    rig.hipsGroup.position.y = 1.05;
    rig.hipsGroup.rotation.set(state.isMoving || state.isUnderwater ? -1.18 : -0.14, 0, 0);
    rig.torso.rotation.set(-0.05, s * 0.16, 0);
    rig.chestPivot.rotation.set(-0.04, s * 0.2, 0);
    rig.headGroup.rotation.set(state.isMoving || state.isUnderwater ? 0.98 : 0.15, 0, 0);
    rig.leftLegPivot.rotation.x = s * 0.3;
    rig.rightLegPivot.rotation.x = -s * 0.3;
    rig.leftKneePivot.rotation.x = -0.22 - Math.max(0, s) * 0.28;
    rig.rightKneePivot.rotation.x = -0.22 - Math.max(0, -s) * 0.28;
    rig.leftArmPivot.rotation.set(1.9 + s * 1.1, 0, -0.25);
    rig.rightArmPivot.rotation.set(1.9 - s * 1.1, 0, 0.25);
    rig.leftElbowPivot.rotation.x = 0.45;
    rig.rightElbowPivot.rotation.x = 0.45;
  } else if (!state.grounded) {
    rig.contactShadow.visible = true;
    const airFactor = Math.max(-1, Math.min(1, state.vy * 0.12));
    rig.leftLegPivot.rotation.x = 0.45 + airFactor * 0.15;
    rig.rightLegPivot.rotation.x = -0.25 - airFactor * 0.1;
    rig.leftKneePivot.rotation.x = -0.72;
    rig.rightKneePivot.rotation.x = -0.35;
    rig.leftArmPivot.rotation.x = 0.95 + airFactor * 0.25;
    rig.rightArmPivot.rotation.x = 0.95 - airFactor * 0.2;
    rig.leftElbowPivot.rotation.x = 0.42;
    rig.rightElbowPivot.rotation.x = 0.42;
    rig.torso.rotation.x = -0.06;
    rig.chestPivot.rotation.set(-0.06, 0, 0);
    rig.hipsGroup.position.y = 0.905;
    rig.hipsGroup.rotation.set(0, 0, 0);
    rig.headGroup.rotation.set(0, 0, 0);
  } else if (state.isMoving) {
    rig.contactShadow.visible = true;
    const amp = state.isSprinting ? 0.85 : 0.52;
    const s = Math.sin(state.gaitPhase);
    const swing = s * amp;
    const bounce = Math.abs(Math.cos(state.gaitPhase)) * (state.isSprinting ? 0.055 : 0.028);

    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftKneePivot.rotation.x = -(0.06 + Math.max(0, Math.sin(state.gaitPhase + 1.5)) * 0.65);
    rig.rightKneePivot.rotation.x = -(0.06 + Math.max(0, Math.sin(state.gaitPhase + Math.PI + 1.5)) * 0.65);
    rig.leftArmPivot.rotation.x = -swing * 0.78;
    rig.rightArmPivot.rotation.x = swing * 0.78;
    rig.leftElbowPivot.rotation.x = 0.36;
    rig.rightElbowPivot.rotation.x = 0.36;
    rig.torso.rotation.set(state.isSprinting ? -0.12 : -0.04, s * 0.06, -s * 0.025);
    rig.chestPivot.rotation.set(state.isSprinting ? -0.1 : -0.03, -s * 0.16, -s * 0.035);
    rig.hipsGroup.position.y = 0.905 + bounce;
    rig.hipsGroup.rotation.set(0, 0, s * 0.05);
    rig.headGroup.rotation.set(state.isSprinting ? 0.16 : 0.03, 0, 0);
  } else {
    rig.contactShadow.visible = true;
    const breath = Math.sin(elapsed * 2.1);
    rig.leftLegPivot.rotation.x = 0.02;
    rig.rightLegPivot.rotation.x = -0.02;
    rig.leftKneePivot.rotation.x = -0.07;
    rig.rightKneePivot.rotation.x = -0.03;
    rig.leftArmPivot.rotation.set(-0.02, 0, -0.06 - breath * 0.012);
    rig.rightArmPivot.rotation.set(0.02, 0, 0.06 + breath * 0.012);
    rig.leftElbowPivot.rotation.x = 0.22;
    rig.rightElbowPivot.rotation.x = 0.17;
    rig.leftWristPivot.rotation.x = 0.06;
    rig.rightWristPivot.rotation.x = 0.04;
    rig.torso.rotation.set(-0.012, 0, -0.016);
    rig.chestPivot.rotation.set(-0.01 - breath * 0.015, -0.035, -0.014);
    rig.hipsGroup.position.y = 0.905 + breath * 0.009;
    rig.hipsGroup.rotation.set(0, 0, 0.026);
    rig.headGroup.rotation.set(0, 0, 0);
  }
}

export function createPlayerNameplateRig(
  initialName: string,
  initialOnline = true,
  initialTag: string | null = null,
): PlayerNameplateRig {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 76;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.8, 0.42, 1);
  sprite.position.set(0, 2.08, 0);

  let lastKey = '';

  const redraw = (displayName: string, isOnline: boolean, activityTag?: string | null) => {
    const safeName = (displayName || 'Player').slice(0, 18);
    const safeTag = activityTag ? activityTag.slice(0, 14) : '';
    const key = `${safeName}|${isOnline ? 1 : 0}|${safeTag}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = 304;
    const h = 58;
    const x = 8;
    const y = 9;
    const r = 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isOnline ? 'rgba(52, 211, 153, 0.72)' : 'rgba(148, 163, 184, 0.5)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(32, y + h * 0.5, 7, 0, Math.PI * 2);
    ctx.fillStyle = isOnline ? '#10b981' : '#94a3b8';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if (safeTag) {
      ctx.fillText(safeName, 50, y + 21);
      ctx.fillStyle = '#fde68a';
      ctx.font = '600 17px Inter, system-ui, sans-serif';
      ctx.fillText(safeTag, 50, y + 43);
    } else {
      ctx.fillText(safeName, 50, y + h * 0.5);
    }

    texture.needsUpdate = true;
  };

  redraw(initialName, initialOnline, initialTag);

  return {
    sprite,
    update: redraw,
    dispose: () => {
      texture.dispose();
      mat.dispose();
    },
  };
}

export interface NpcThoughtBadge {
  sprite: THREE.Sprite;
  update: (name: string, thought: string, isTalking: boolean) => void;
  dispose: () => void;
}

export interface NpcRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  head: THREE.Group;
  thoughtBadge?: NpcThoughtBadge;
  dispose: () => void;
}

export function createNpcRig(
  variant: number,
  contactShadowMap: THREE.Texture,
  castShadows: boolean,
): NpcRig {
  const pal = NPC_PALETTES[Math.abs(variant) % NPC_PALETTES.length];
  const isFemaleNpc = pal.gender === 'female';
  const npcSkirt = pal.skirt ?? 'none';
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const npcFaceMaps = getSharedHumanFaceTextures();

  const jacketMat = tm(new THREE.MeshStandardMaterial({ color: pal.jacket, roughness: 0.65 }));
  const pantsMat = tm(new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.86 }));
  const skinMat = tm(
    new THREE.MeshStandardMaterial({
      color: pal.skin,
      roughness: 0.52,
      metalness: 0.01,
      bumpMap: npcFaceMaps.skinPoreBumpMap,
      bumpScale: npcFaceMaps.skinPoreBumpMap ? 0.0018 : 0,
    }),
  );
  const faceSkinMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: pal.skin,
      map: isFemaleNpc ? npcFaceMaps.femaleFaceTintMap : npcFaceMaps.faceTintMap,
      bumpMap: npcFaceMaps.skinPoreBumpMap,
      bumpScale: npcFaceMaps.skinPoreBumpMap ? 0.0022 : 0,
      roughness: 0.50,
      metalness: 0.01,
      clearcoat: 0.08,
      clearcoatRoughness: 0.65,
    }),
  );
  const hairMat = tm(new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.72, metalness: 0.06 }));
  const shoeMat = tm(
    new THREE.MeshStandardMaterial({
      color: pal.shoeColor ?? (isFemaleNpc ? 0xf1f5f9 : 0x26292e),
      roughness: pal.footwearStyle === 'heels' ? 0.28 : 0.42,
      metalness: pal.footwearStyle === 'heels' ? 0.12 : 0.04,
    }),
  );
  const soleMat = tm(new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.75 }));
  const eyeMat = tm(new THREE.MeshStandardMaterial({ color: 0x090c12, roughness: 0.12 }));

  const hips = new THREE.Group();
  const baseHipY = isFemaleNpc ? 0.895 : 0.905;
  hips.position.set(0, baseHipY, 0);
  hips.userData.baseHipY = baseHipY;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    tg(
      createLatheProfile(
        [
          [0.055, -0.05],
          [0.13, -0.015],
          [0.135, 0.05],
          [0.122, 0.08],
        ],
        14,
      ),
    ),
    pantsMat,
  );
  pelvis.scale.set(isFemaleNpc ? 1.13 : 1.06, 1, isFemaleNpc ? 0.73 : 0.68);
  hips.add(pelvis);

  // Skirts end strictly above knees (-0.395) so thighs, knees, shins, and shoes remain visibly articulated
  if (npcSkirt === 'pleated') {
    const skirtMesh = new THREE.Mesh(
      tg(
        createLatheProfile(
          [
            [0.2, -0.235],
            [0.18, -0.14],
            [0.15, -0.05],
            [0.128, 0.075],
          ],
          16,
        ),
      ),
      pantsMat,
    );
    skirtMesh.scale.set(1.12, 1, 0.76);
    skirtMesh.castShadow = castShadows;
    hips.add(skirtMesh);
    const pleatGeo = tg(new THREE.BoxGeometry(0.011, 0.25, 0.016));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const pf = new THREE.Mesh(pleatGeo, pantsMat);
      pf.position.set(Math.sin(a) * 0.168 * 1.12, -0.095, Math.cos(a) * 0.168 * 0.76);
      pf.rotation.y = a;
      pf.rotation.x = -0.15;
      hips.add(pf);
    }
  } else if (npcSkirt === 'pencil') {
    const skirtMesh = new THREE.Mesh(
      tg(
        createLatheProfile(
          [
            [0.142, -0.265],
            [0.154, -0.15],
            [0.154, -0.04],
            [0.126, 0.078],
          ],
          16,
        ),
      ),
      pantsMat,
    );
    skirtMesh.scale.set(1.12, 1, 0.75);
    skirtMesh.castShadow = castShadows;
    hips.add(skirtMesh);
  }

  // Optional sculpted handbag/tote on female NPCs resting cleanly beside hip
  if (pal.handbagColor !== undefined) {
    const bagMat = tm(new THREE.MeshStandardMaterial({ color: pal.handbagColor, roughness: 0.42, metalness: 0.12 }));
    const goldHardwareMat = tm(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 }));
    const bagGroup = new THREE.Group();
    bagGroup.position.set(-0.155, 0.01, 0.055);
    const bagBody = new THREE.Mesh(tg(new THREE.BoxGeometry(0.072, 0.155, 0.13)), bagMat);
    bagBody.castShadow = castShadows;
    const bagFlap = new THREE.Mesh(tg(new THREE.BoxGeometry(0.078, 0.055, 0.134)), bagMat);
    bagFlap.position.set(0, 0.046, 0);
    const bagClasp = new THREE.Mesh(tg(new THREE.BoxGeometry(0.014, 0.024, 0.024)), goldHardwareMat);
    bagClasp.position.set(-0.04, 0.02, 0);
    const bagStrap = new THREE.Mesh(tg(new THREE.TorusGeometry(0.052, 0.008, 6, 12, Math.PI)), bagMat);
    bagStrap.position.set(0, 0.08, 0);
    bagStrap.rotation.y = Math.PI * 0.5;
    bagGroup.add(bagBody, bagFlap, bagClasp, bagStrap);
    hips.add(bagGroup);
  }

  const npcBeltMat = tm(new THREE.MeshStandardMaterial({ color: 0x2a231d, roughness: 0.5 }));
  const npcBelt = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(0.126, 0.133, 0.036, 16)),
    npcBeltMat,
  );
  npcBelt.scale.set(isFemaleNpc ? 1.0 : 1.07, 1, isFemaleNpc ? 0.66 : 0.69);
  npcBelt.position.set(0, 0.065, 0);
  hips.add(npcBelt);

  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  hips.add(torso);

  const bodyMesh = new THREE.Mesh(
    tg(
      createLatheProfile(
        [
          [0.125, 0.0],
          [isFemaleNpc ? 0.104 : 0.122, 0.14],
          [isFemaleNpc ? 0.142 : 0.165, 0.34],
          [isFemaleNpc ? 0.138 : 0.162, 0.44],
          [0.078, 0.51],
          [0.05, 0.525],
        ],
        16,
      ),
    ),
    jacketMat,
  );
  bodyMesh.scale.set(isFemaleNpc ? 1.0 : 1.1, 1, isFemaleNpc ? 0.63 : 0.65);
  bodyMesh.castShadow = castShadows;
  torso.add(bodyMesh);

  if (isFemaleNpc) {
    const bustGeo = tg(new THREE.SphereGeometry(0.066, 12, 10));
    const bustL = new THREE.Mesh(bustGeo, jacketMat);
    bustL.scale.set(1.04, 0.72, 0.36);
    bustL.position.set(-0.058, 0.345, -0.066);
    const bustR = new THREE.Mesh(bustGeo, jacketMat);
    bustR.scale.set(1.04, 0.72, 0.36);
    bustR.position.set(0.058, 0.345, -0.066);
    torso.add(bustL, bustR);
  }

  const npcCollar = new THREE.Mesh(
    tg(new THREE.TorusGeometry(0.074, 0.018, 6, 16)),
    jacketMat,
  );
  npcCollar.rotation.x = Math.PI * 0.5;
  npcCollar.position.set(0, 0.515, 0.002);
  torso.add(npcCollar);

  // Proportional anatomical sculpted Real-Human NPC Head (temples, brow, eye sockets, cheekbones, tapered jaw)
  const head = new THREE.Group();
  head.position.set(0, 0.535, 0);
  const neckMesh = new THREE.Mesh(tg(new THREE.CylinderGeometry(isFemaleNpc ? 0.039 : 0.044, isFemaleNpc ? 0.047 : 0.052, 0.095, 12)), skinMat);
  neckMesh.position.y = 0.045;
  const headSphere = new THREE.Mesh(
    tg(createSculptedHeadGeometry(0.094, isFemaleNpc)),
    faceSkinMat,
  );
  headSphere.scale.set(isFemaleNpc ? 0.84 : 0.88, 1.06, 0.98);
  headSphere.position.set(0, 0.168, 0.006);
  headSphere.castShadow = castShadows;
  headSphere.receiveShadow = false;
  const jawMesh = new THREE.Mesh(tg(new THREE.SphereGeometry(0.067, 16, 12)), skinMat);
  jawMesh.scale.set(isFemaleNpc ? 0.72 : 0.83, isFemaleNpc ? 0.82 : 0.88, isFemaleNpc ? 0.77 : 0.83);
  jawMesh.position.set(0, 0.119, -0.011);
  const chinNpc = new THREE.Mesh(tg(new THREE.SphereGeometry(0.027, 10, 10)), skinMat);
  chinNpc.scale.set(isFemaleNpc ? 0.84 : 1.0, 0.74, 0.88);
  chinNpc.position.set(0, 0.084, -0.052);

  const skinTintBase = new THREE.Color(pal.skin);
  const npcEarInnerMat = tm(
    new THREE.MeshStandardMaterial({
      color: skinTintBase.clone().lerp(new THREE.Color(0x9a594a), 0.24),
      roughness: 0.58,
    }),
  );
  const npcNostrilMat = tm(new THREE.MeshStandardMaterial({ color: 0x5c372d, roughness: 0.78 }));
  const npcLipMat = tm(
    new THREE.MeshStandardMaterial({
      color: skinTintBase.clone().lerp(new THREE.Color(isFemaleNpc ? 0xc44b5e : 0xa65856), isFemaleNpc ? 0.48 : 0.36),
      roughness: 0.40,
    }),
  );

  // Sculpted Ears (cheek blush comes smoothly from faceTintMap without polygon seams)
  for (const side of [-1, 1] as const) {
    const earOuter = new THREE.Mesh(tg(new THREE.SphereGeometry(0.022, 10, 10)), skinMat);
    earOuter.scale.set(0.42, 1.06, 0.7);
    earOuter.position.set(side * (isFemaleNpc ? 0.081 : 0.083), 0.153, 0.006);
    earOuter.rotation.y = side * -0.16;
    const earInner = new THREE.Mesh(tg(new THREE.SphereGeometry(0.012, 8, 8)), npcEarInnerMat);
    earInner.scale.set(0.32, 0.84, 0.55);
    earInner.position.set(side * (isFemaleNpc ? 0.084 : 0.086), 0.153, 0.003);
    head.add(earOuter, earInner);
  }

  // Sculpted Nose + Alar Wings + Nostrils + Philtrum
  const noseBridgeNpc = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.0074, 0.024, 4, 8)), skinMat);
  noseBridgeNpc.position.set(0, 0.158, -0.086);
  noseBridgeNpc.rotation.x = 0.24;
  const noseMesh = new THREE.Mesh(tg(new THREE.SphereGeometry(0.0118, 10, 10)), skinMat);
  noseMesh.scale.set(isFemaleNpc ? 0.86 : 0.94, 0.8, 1.1);
  noseMesh.position.set(0, 0.144, -0.092);
  const npcAlarGeo = tg(new THREE.SphereGeometry(0.0065, 6, 6));
  const npcAlarL = new THREE.Mesh(npcAlarGeo, skinMat);
  npcAlarL.position.set(-0.008, 0.141, -0.086);
  const npcAlarR = new THREE.Mesh(npcAlarGeo, skinMat);
  npcAlarR.position.set(0.008, 0.141, -0.086);
  const npcNostrilGeo = tg(new THREE.SphereGeometry(0.0026, 6, 6));
  const npcNostrilL = new THREE.Mesh(npcNostrilGeo, npcNostrilMat);
  npcNostrilL.scale.set(1.0, 0.55, 0.9);
  npcNostrilL.position.set(-0.0048, 0.138, -0.089);
  const npcNostrilR = new THREE.Mesh(npcNostrilGeo, npcNostrilMat);
  npcNostrilR.scale.set(1.0, 0.55, 0.9);
  npcNostrilR.position.set(0.0048, 0.138, -0.089);
  const npcPhiltrum = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.0022, 0.011, 4, 6)), skinMat);
  npcPhiltrum.position.set(0, 0.127, -0.083);

  // Cupid's-bow two-part upper lip + fuller lower lip
  const npcUpperLipL = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.004, 0.011, 4, 6)), npcLipMat);
  npcUpperLipL.rotation.z = Math.PI * 0.5 + 0.12;
  npcUpperLipL.position.set(-0.0075, 0.114, -0.08);
  const npcUpperLipR = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.004, 0.011, 4, 6)), npcLipMat);
  npcUpperLipR.rotation.z = Math.PI * 0.5 - 0.12;
  npcUpperLipR.position.set(0.0075, 0.114, -0.08);
  const npcLowerLip = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.0048, 0.018, 4, 6)), npcLipMat);
  npcLowerLip.rotation.z = Math.PI * 0.5;
  npcLowerLip.position.set(0, 0.107, -0.079);

  head.add(
    neckMesh,
    headSphere,
    jawMesh,
    chinNpc,
    noseBridgeNpc,
    noseMesh,
    npcAlarL,
    npcAlarR,
    npcNostrilL,
    npcNostrilR,
    npcPhiltrum,
    npcUpperLipL,
    npcUpperLipR,
    npcLowerLip,
  );

  const npcScleraMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: 0xfaf8f5,
      roughness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.08,
    }),
  );
  const npcIrisMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: pal.iris,
      map: npcFaceMaps.irisDetailMap,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  );
  const npcCatchMat = tm(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const npcBrowMat = tm(new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.78 }));

  for (const side of [-1, 1] as const) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.031, 0.17, -0.079);
    eyePivot.rotation.y = side * -0.09;
    eyePivot.scale.set(isFemaleNpc ? 1.07 : 1.0, isFemaleNpc ? 1.12 : 1.0, 1.0);

    const sc = new THREE.Mesh(tg(new THREE.SphereGeometry(0.0138, 12, 10)), npcScleraMat);
    sc.scale.set(1.12, 0.84, 0.72);
    const ir = new THREE.Mesh(
      tg(new THREE.SphereGeometry(0.0086, 12, 10, Math.PI * 0.5, Math.PI * 2)),
      npcIrisMat,
    );
    ir.scale.set(1, 1, 0.46);
    ir.position.set(0, 0, -0.0078);
    const pu = new THREE.Mesh(tg(new THREE.SphereGeometry(0.0045, 8, 8)), eyeMat);
    pu.scale.set(1, 1, 0.45);
    pu.position.set(0, 0, -0.0102);
    const catchDot = new THREE.Mesh(tg(new THREE.SphereGeometry(0.002, 6, 6)), npcCatchMat);
    catchDot.position.set(side * 0.0026, 0.003, -0.0118);
    const lash = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.0014, 0.019, 4, 6)), npcBrowMat);
    lash.rotation.z = Math.PI * 0.5;
    lash.position.set(0, 0.0094, -0.0076);
    const lid = new THREE.Mesh(
      tg(new THREE.SphereGeometry(0.0148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      skinMat,
    );
    lid.scale.set(1.14, 0.9, 0.78);
    lid.rotation.x = 0.16;

    eyePivot.add(sc, ir, pu, catchDot, lash, lid);
    if (isFemaleNpc) {
      const wing = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.0013, 0.01, 4, 6)), npcBrowMat);
      wing.rotation.z = Math.PI * 0.5 + side * 0.4;
      wing.position.set(side * 0.013, 0.009, -0.0068);
      eyePivot.add(wing);
    }

    const browRidge = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.0056, 0.02, 4, 6)), skinMat);
    browRidge.rotation.z = Math.PI * 0.5;
    browRidge.position.set(side * 0.031, 0.186, -0.082);
    const br = new THREE.Mesh(tg(new THREE.CapsuleGeometry(isFemaleNpc ? 0.0024 : 0.0032, 0.022, 4, 6)), npcBrowMat);
    br.rotation.z = Math.PI * 0.5 + side * (isFemaleNpc ? -0.1 : -0.06);
    br.position.set(side * 0.031, isFemaleNpc ? 0.197 : 0.194, -0.085);
    head.add(eyePivot, browRidge, br);
  }

  // Diverse layered hairstyles across Male & Female NPC variants
  const npcHairCrown = new THREE.Mesh(
    tg(new THREE.SphereGeometry(0.099, 16, 12, 0, Math.PI * 2, 0, Math.PI * (isFemaleNpc ? 0.56 : 0.54))),
    hairMat,
  );
  npcHairCrown.scale.set(0.9, 1.0, 0.99);
  npcHairCrown.position.set(0, isFemaleNpc ? 0.188 : 0.189, 0.012);
  npcHairCrown.rotation.x = isFemaleNpc ? 0.22 : 0.28;
  head.add(npcHairCrown);

  if (pal.hairKind === 'short' || pal.hairKind === 'parted') {
    const bangs = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.021, 0.084, 6, 10)), hairMat);
    bangs.rotation.z = Math.PI * 0.5 + (pal.hairKind === 'parted' ? 0.18 : 0);
    bangs.rotation.x = 0.36;
    bangs.position.set(pal.hairKind === 'parted' ? 0.012 : 0, 0.242, -0.054);
    const backHair = new THREE.Mesh(tg(new THREE.SphereGeometry(0.085, 12, 10)), hairMat);
    backHair.scale.set(0.88, 0.88, 0.66);
    backHair.position.set(0, 0.182, 0.044);
    head.add(bangs, backHair);
  } else if (pal.hairKind === 'bob') {
    const bobBangL = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.013, 0.044, 6, 8)), hairMat);
    bobBangL.position.set(-0.064, 0.204, -0.044);
    bobBangL.rotation.set(0.18, 0.12, -0.22);
    const bobBangR = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.013, 0.044, 6, 8)), hairMat);
    bobBangR.position.set(0.064, 0.204, -0.044);
    bobBangR.rotation.set(0.18, -0.12, 0.22);
    const bobSides = new THREE.Mesh(
      tg(new THREE.CylinderGeometry(0.096, 0.106, 0.132, 14, 1, false, -Math.PI * 0.15, Math.PI * 1.3)),
      hairMat,
    );
    bobSides.position.set(0, 0.136, 0.018);
    bobSides.rotation.y = Math.PI * 0.35;
    head.add(bobBangL, bobBangR, bobSides);
  } else if (pal.hairKind === 'long_wave') {
    const lwBangL = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.014, 0.046, 6, 8)), hairMat);
    lwBangL.position.set(-0.064, 0.204, -0.044);
    lwBangL.rotation.set(0.18, 0.12, -0.24);
    const lwBangR = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.014, 0.046, 6, 8)), hairMat);
    lwBangR.position.set(0.064, 0.204, -0.044);
    lwBangR.rotation.set(0.18, -0.12, 0.24);
    const lwBack = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.078, 0.19, 8, 10)), hairMat);
    lwBack.scale.set(1.06, 1.0, 0.54);
    lwBack.position.set(0, 0.072, 0.082);
    const lwSideL = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.025, 0.18, 6, 8)), hairMat);
    lwSideL.position.set(-0.082, 0.088, 0.012);
    const lwSideR = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.025, 0.18, 6, 8)), hairMat);
    lwSideR.position.set(0.082, 0.088, 0.012);
    head.add(lwBangL, lwBangR, lwBack, lwSideL, lwSideR);
  } else if (pal.hairKind === 'ponytail') {
    const ptBangL = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.013, 0.042, 6, 8)), hairMat);
    ptBangL.position.set(-0.062, 0.204, -0.044);
    ptBangL.rotation.set(0.16, 0.14, -0.22);
    const ptBangR = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.013, 0.042, 6, 8)), hairMat);
    ptBangR.position.set(0.062, 0.204, -0.044);
    ptBangR.rotation.set(0.16, -0.14, 0.22);
    const ptTie = new THREE.Mesh(
      tg(new THREE.TorusGeometry(0.022, 0.007, 6, 10)),
      tm(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.7 })),
    );
    ptTie.position.set(0, 0.21, 0.098);
    const ptTail = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.03, 0.17, 6, 8)), hairMat);
    ptTail.position.set(0, 0.115, 0.125);
    ptTail.rotation.x = 0.25;
    head.add(ptBangL, ptBangR, ptTie, ptTail);
  } else if (pal.hairKind === 'curly') {
    [
      [0, 0.246, 0.008, 0.068],
      [-0.056, 0.228, -0.01, 0.052],
      [0.056, 0.228, -0.01, 0.052],
      [0, 0.228, 0.058, 0.058],
      [-0.04, 0.24, -0.044, 0.044],
      [0.04, 0.24, -0.044, 0.044],
    ].forEach(([cx, cy, cz, cr]) => {
      const puff = new THREE.Mesh(tg(new THREE.SphereGeometry(cr, 10, 10)), hairMat);
      puff.position.set(cx, cy, cz);
      head.add(puff);
    });
  } else if (pal.hairKind === 'fade') {
    const fadeTop = new THREE.Mesh(tg(new THREE.CapsuleGeometry(0.058, 0.06, 8, 10)), hairMat);
    fadeTop.rotation.x = Math.PI * 0.5;
    fadeTop.scale.set(1.04, 1, 0.72);
    fadeTop.position.set(0, 0.252, -0.005);
    head.add(fadeTop);
  }

  if (pal.hasCamera) {
    const camBodyMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 }));
    const camLensMat = tm(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.75 }));
    const camBody = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.036, 0.038, 0.068, 8)), camBodyMat);
    camBody.rotation.z = Math.PI * 0.5;
    camBody.position.set(0.01, 0.34, -0.105);
    const camLens = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.022, 0.024, 0.036, 10)), camLensMat);
    camLens.rotation.x = Math.PI * 0.5;
    camLens.position.set(0.01, 0.34, -0.13);
    torso.add(camBody, camLens);
  }

  if (pal.hat === 'cap') {
    const capMat = tm(new THREE.MeshStandardMaterial({ color: 0x22384f, roughness: 0.65 }));
    const capCrown = new THREE.Mesh(
      tg(new THREE.SphereGeometry(0.104, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      capMat,
    );
    capCrown.scale.set(0.92, 1, 1);
    capCrown.position.y = 0.205;
    const capBrim = new THREE.Mesh(
      tg(new THREE.CylinderGeometry(0.098, 0.102, 0.014, 14, 1, false, -0.9, 1.8)),
      capMat,
    );
    capBrim.position.set(0, 0.222, -0.048);
    capBrim.rotation.y = Math.PI;
    head.add(capCrown, capBrim);
  } else if (pal.hat === 'hardhat') {
    const hatMat = tm(new THREE.MeshStandardMaterial({ color: 0xf0b429, roughness: 0.35 }));
    const dome = new THREE.Mesh(
      tg(new THREE.SphereGeometry(0.108, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      hatMat,
    );
    dome.position.y = 0.21;
    head.add(dome);
  } else if (pal.hat === 'sunhat') {
    const strawMat = tm(new THREE.MeshStandardMaterial({ color: 0xe6c785, roughness: 0.82 }));
    const ribbonMat = tm(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.6 }));
    const sunHatGeo = tg(
      createLatheProfile(
        [
          [0.21, 0.0],
          [0.14, 0.015],
          [0.105, 0.03],
          [0.098, 0.11],
          [0.045, 0.125],
          [0.0, 0.128],
        ],
        18,
      ),
    );
    const sunHat = new THREE.Mesh(sunHatGeo, strawMat);
    sunHat.position.set(0, 0.225, 0.005);
    sunHat.rotation.x = -0.1;
    const band = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.104, 0.106, 0.022, 16)), ribbonMat);
    band.position.set(0, 0.262, 0.005);
    band.rotation.x = -0.1;
    head.add(sunHat, band);
  } else if (pal.hat === 'beanie') {
    const beanieMat = tm(new THREE.MeshStandardMaterial({ color: pal.jacket, roughness: 0.85 }));
    const pomMat = tm(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }));
    const beanie = new THREE.Mesh(
      tg(new THREE.SphereGeometry(0.106, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      beanieMat,
    );
    beanie.position.y = 0.205;
    const pom = new THREE.Mesh(tg(new THREE.DodecahedronGeometry(0.032, 0)), pomMat);
    pom.position.y = 0.315;
    head.add(beanie, pom);
  }
  if (pal.sunglasses) {
    const shadeMat = tm(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 }));
    const visor = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.088, 0.088, 0.034, 12, 1, true, -0.45, 0.9)), shadeMat);
    visor.position.set(0, 0.17, -0.014);
    visor.rotation.y = Math.PI;
    head.add(visor);
  }
  torso.add(head);

  const upperArmGeo = tg(
    createLatheProfile(
      [
        [0.033, -0.255],
        [0.044, -0.09],
        [0.043, 0.0],
      ],
      12,
    ),
  );
  const forearmGeo = tg(
    createLatheProfile(
      [
        [0.024, -0.24],
        [0.035, -0.08],
        [0.031, 0.0],
      ],
      12,
    ),
  );
  const npcPalmGeo = tg(new THREE.BoxGeometry(0.021, 0.064, 0.05));
  const npcFingerGeo = tg(new THREE.CapsuleGeometry(0.0064, 0.038, 4, 6));
  const npcThumbGeo = tg(new THREE.CapsuleGeometry(0.007, 0.03, 4, 6));
  const makeNpcArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFemaleNpc ? 0.168 : 0.195), 0.455, 0);
    const deltoid = new THREE.Mesh(tg(new THREE.SphereGeometry(isFemaleNpc ? 0.04 : 0.046, 12, 10)), jacketMat);
    const ua = new THREE.Mesh(upperArmGeo, jacketMat);
    if (isFemaleNpc) ua.scale.set(0.86, 1, 0.86);
    ua.castShadow = castShadows;
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.255, 0);
    const fa = new THREE.Mesh(forearmGeo, skinMat);
    if (isFemaleNpc) fa.scale.set(0.88, 1, 0.88);
    fa.castShadow = castShadows;

    // Sculpted 6-part human hand (palm + 4 fingers + opposable thumb)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.24, 0);
    const palm = new THREE.Mesh(npcPalmGeo, skinMat);
    palm.position.set(0, -0.034, -0.004);
    handGroup.add(palm);
    [-0.017, -0.006, 0.006, 0.017].forEach((fz, idx) => {
      const f = new THREE.Mesh(npcFingerGeo, skinMat);
      f.scale.set(1, idx === 1 ? 1.05 : idx === 3 ? 0.84 : 0.96, 1);
      f.position.set(side * -0.004, -0.082, fz - 0.004);
      f.rotation.z = side * -0.16;
      handGroup.add(f);
    });
    const thumb = new THREE.Mesh(npcThumbGeo, skinMat);
    thumb.position.set(side * -0.01, -0.036, -0.03);
    thumb.rotation.x = 0.45;
    thumb.rotation.z = side * -0.28;
    handGroup.add(thumb);

    elbow.add(fa, handGroup);
    pivot.add(deltoid, ua, elbow);
    torso.add(pivot);
    return { pivot, elbow };
  };
  const lArm = makeNpcArm(-1);
  const rArm = makeNpcArm(1);

  const thighGeo = tg(
    createLatheProfile(
      [
        [0.05, -0.395],
        [0.07, -0.15],
        [0.068, 0.0],
      ],
      12,
    ),
  );
  const shinGeo = tg(
    createLatheProfile(
      [
        [0.034, -0.395],
        [0.054, -0.14],
        [0.049, 0.0],
      ],
      12,
    ),
  );
  const shoeGeo = tg(new THREE.CapsuleGeometry(0.042, 0.115, 6, 10));
  const npcSoleGeo = tg(createShoeSoleGeometry());
  const npcLegMat = npcSkirt !== 'none' ? skinMat : pantsMat;
  const makeNpcLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.092, -0.02, 0);
    const th = new THREE.Mesh(thighGeo, npcLegMat);
    if (isFemaleNpc) th.scale.set(0.92, 1, 0.98);
    th.castShadow = castShadows;
    const knee = new THREE.Group();
    knee.position.set(0, -0.395, 0);
    const sh = new THREE.Mesh(shinGeo, npcLegMat);
    if (isFemaleNpc) sh.scale.set(0.88, 1, 0.94);
    sh.castShadow = castShadows;
    const fStyle = pal.footwearStyle ?? 'sneakers';
    const shoeUpper = new THREE.Mesh(shoeGeo, shoeMat);
    shoeUpper.rotation.x = Math.PI * 0.5;
    shoeUpper.scale.set(
      fStyle === 'heels' ? 0.94 : 1.04,
      1,
      fStyle === 'heels' || fStyle === 'flats' ? 0.62 : 0.78,
    );
    shoeUpper.position.set(0, fStyle === 'boots' ? -0.415 : -0.422, -0.038);
    const collarH = fStyle === 'boots' ? 0.11 : fStyle === 'flats' ? 0.024 : 0.034;
    const shoeCollar = new THREE.Mesh(
      tg(new THREE.CylinderGeometry(0.038, 0.043, collarH, 10)),
      shoeMat,
    );
    shoeCollar.position.set(0, fStyle === 'boots' ? -0.365 : -0.402, 0);
    const shoeSole = new THREE.Mesh(npcSoleGeo, soleMat);
    shoeSole.position.set(0, -0.445, 0);
    knee.add(sh, shoeUpper, shoeCollar, shoeSole);
    if (fStyle === 'heels') {
      const heelBlock = new THREE.Mesh(tg(new THREE.BoxGeometry(0.034, 0.052, 0.034)), shoeMat);
      heelBlock.position.set(0, -0.425, 0.038);
      knee.add(heelBlock);
    }
    legPivot.add(th, knee);
    hips.add(legPivot);
    return { legPivot, knee };
  };
  const lLeg = makeNpcLeg(-1);
  const rLeg = makeNpcLeg(1);

  const shadow = new THREE.Mesh(
    tg(new THREE.CircleGeometry(0.46, 16)),
    tm(
      new THREE.MeshBasicMaterial({
        map: contactShadowMap,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  root.add(shadow);

  let thoughtBadge: NpcThoughtBadge | undefined;
  if (typeof document !== 'undefined') {
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 420;
    bCanvas.height = 96;
    const bCtx = bCanvas.getContext('2d');
    if (bCtx) {
      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.minFilter = THREE.LinearFilter;
      bTex.magFilter = THREE.LinearFilter;
      const bMat = new THREE.SpriteMaterial({
        map: bTex,
        transparent: true,
        depthTest: true,
        depthWrite: false,
      });
      const bSprite = new THREE.Sprite(bMat);
      bSprite.scale.set(2.25, 0.52, 1);
      bSprite.position.set(0, 2.15, 0);
      bSprite.visible = false;
      root.add(bSprite);

      let lastBadgeKey = '';
      thoughtBadge = {
        sprite: bSprite,
        update: (name: string, thought: string, isTalking: boolean) => {
          const safeName = (name || 'Citizen').slice(0, 22);
          const rawThought = (thought || '').trim();
          const clippedThought =
            rawThought.length > 34 ? `${rawThought.slice(0, 33)}…` : rawThought;
          const key = `${safeName}|${clippedThought}|${isTalking ? 1 : 0}`;
          if (key === lastBadgeKey) return;
          lastBadgeKey = key;

          bCtx.clearRect(0, 0, bCanvas.width, bCanvas.height);
          const w = 404;
          const h = 80;
          const x = 8;
          const y = 8;
          const r = 16;

          bCtx.fillStyle = isTalking ? 'rgba(15, 23, 42, 0.94)' : 'rgba(15, 23, 42, 0.84)';
          bCtx.beginPath();
          bCtx.moveTo(x + r, y);
          bCtx.lineTo(x + w - r, y);
          bCtx.quadraticCurveTo(x + w, y, x + w, y + r);
          bCtx.lineTo(x + w, y + h - r);
          bCtx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          bCtx.lineTo(x + r, y + h);
          bCtx.quadraticCurveTo(x, y + h, x, y + h - r);
          bCtx.lineTo(x, y + r);
          bCtx.quadraticCurveTo(x, y, x + r, y);
          bCtx.closePath();
          bCtx.fill();

          bCtx.lineWidth = 2.5;
          bCtx.strokeStyle = isTalking ? 'rgba(251, 191, 36, 0.9)' : 'rgba(56, 189, 248, 0.6)';
          bCtx.stroke();

          bCtx.fillStyle = isTalking ? '#fbbf24' : '#38bdf8';
          bCtx.beginPath();
          bCtx.arc(28, y + 26, 6, 0, Math.PI * 2);
          bCtx.fill();

          bCtx.fillStyle = '#f8fafc';
          bCtx.font = 'bold 21px Inter, system-ui, sans-serif';
          bCtx.textBaseline = 'middle';
          bCtx.textAlign = 'left';
          bCtx.fillText(safeName, 44, y + 26);

          bCtx.fillStyle = '#cbd5e1';
          bCtx.font = '500 16px Inter, system-ui, sans-serif';
          bCtx.fillText(
            clippedThought || (isTalking ? 'Sedang mengobrol...' : 'Mengamati kota...'),
            24,
            y + 56,
          );
          bTex.needsUpdate = true;
        },
        dispose: () => {
          bTex.dispose();
          bMat.dispose();
        },
      };
    }
  }

  return {
    root,
    hips,
    torso,
    leftArm: lArm.pivot,
    leftElbow: lArm.elbow,
    rightArm: rArm.pivot,
    rightElbow: rArm.elbow,
    leftLeg: lLeg.legPivot,
    leftKnee: lLeg.knee,
    rightLeg: rLeg.legPivot,
    rightKnee: rLeg.knee,
    head,
    thoughtBadge,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      thoughtBadge?.dispose();
    },
  };
}

export function animateNpcRig(
  rig: NpcRig,
  npc: NpcState,
  elapsed: number,
  showThoughtBadge = false,
): void {
  rig.root.position.set(npc.x, npc.y, npc.z);
  rig.root.rotation.y = npc.yaw;

  if (rig.thoughtBadge) {
    const visible = Boolean(showThoughtBadge && npc.name);
    rig.thoughtBadge.sprite.visible = visible;
    if (visible) {
      rig.thoughtBadge.sprite.position.y = npc.activity === 'sitting' ? 1.72 : 2.15;
      rig.thoughtBadge.update(
        npc.name || 'Warga',
        npc.currentThought || '',
        Boolean(npc.isTalkingToPlayer),
      );
    }
  }

  const baseHipY = (rig.hips.userData.baseHipY as number | undefined) ?? 0.89;
  const activity = npc.activity ?? (npc.isPaused ? 'idle_look' : 'walk');
  const seed = npc.loopIndex * 1.3 + npc.variant * 0.7;

  if (activity === 'knocked_down' || (npc.knockdownTimer ?? 0) > 0) {
    const tLeft = npc.knockdownTimer ?? 0;
    const recover = tLeft < 0.55 ? (0.55 - tLeft) / 0.55 : 0;
    const fallBlend = 1 - recover * recover;
    const sign = npc.fallPitchSign ?? -1;

    rig.hips.position.y = baseHipY - 0.72 * fallBlend;
    rig.hips.rotation.x = sign * 1.48 * fallBlend;
    rig.hips.rotation.z = sign * 0.2 * fallBlend;
    rig.torso.rotation.set(0.16 * fallBlend, 0, 0);
    rig.head.rotation.x = -0.22 * fallBlend;
    rig.head.rotation.y = 0;
    rig.leftLeg.rotation.x = 0.34 * fallBlend;
    rig.rightLeg.rotation.x = -0.24 * fallBlend;
    rig.leftKnee.rotation.x = -0.35 * fallBlend;
    rig.rightKnee.rotation.x = -0.58 * fallBlend;
    rig.leftArm.rotation.x = -0.82 * fallBlend;
    rig.rightArm.rotation.x = 0.62 * fallBlend;
    rig.leftArm.rotation.z = 0.44 * fallBlend;
    rig.rightArm.rotation.z = -0.46 * fallBlend;
    rig.leftElbow.rotation.x = 0.35;
    rig.rightElbow.rotation.x = 0.42;
    return;
  }

  // Ensure hip pitch & arm roll reset cleanly after recovering from a fall
  rig.hips.rotation.x = 0;
  rig.leftArm.rotation.z = 0;
  rig.rightArm.rotation.z = 0;

  if (activity === 'sitting') {
    rig.hips.position.y = npc.seatY ?? 0.50;
    rig.hips.rotation.z = Math.sin(elapsed * 0.8 + seed) * 0.015;
    rig.torso.rotation.set(0.05, Math.sin(elapsed * 0.7 + seed) * 0.05, 0);
    rig.head.rotation.y = Math.sin(elapsed * 0.95 + seed) * 0.24;
    rig.head.rotation.x = Math.sin(elapsed * 1.4 + seed) * 0.04;
    rig.leftLeg.rotation.x = 1.44;
    rig.rightLeg.rotation.x = 1.44;
    rig.leftKnee.rotation.x = -1.40;
    rig.rightKnee.rotation.x = -1.40;
    rig.leftArm.rotation.x = 0.34 + Math.sin(elapsed * 1.1 + seed) * 0.04;
    rig.rightArm.rotation.x = 0.36 + Math.cos(elapsed * 1.1 + seed) * 0.04;
    rig.leftElbow.rotation.x = 0.68;
    rig.rightElbow.rotation.x = 0.72;
    return;
  }

  if (activity === 'working' && npc.isPaused) {
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftKnee.rotation.x = -0.06;
    rig.rightKnee.rotation.x = -0.06;
    rig.hips.position.y = baseHipY + Math.sin(elapsed * 2.2 + seed) * 0.008;
    rig.hips.rotation.z = Math.sin(elapsed * 1.2 + seed) * 0.018;
    rig.torso.rotation.set(-0.06, Math.sin(elapsed * 1.0 + seed) * 0.07, 0);
    rig.head.rotation.y = Math.sin(elapsed * 1.3 + seed) * 0.22;
    rig.head.rotation.x = -0.08 + Math.sin(elapsed * 2.0 + seed) * 0.04;
    rig.leftArm.rotation.x = 0.36 + Math.sin(elapsed * 4.4 + seed) * 0.09;
    rig.rightArm.rotation.x = 0.38 + Math.cos(elapsed * 4.4 + seed) * 0.09;
    rig.leftElbow.rotation.x = 0.88 + Math.sin(elapsed * 5.2 + seed) * 0.14;
    rig.rightElbow.rotation.x = 0.88 + Math.cos(elapsed * 5.2 + seed) * 0.14;
    return;
  }

  if (activity === 'taking_photo' && npc.isPaused) {
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftKnee.rotation.x = -0.06;
    rig.rightKnee.rotation.x = -0.06;
    rig.hips.position.y = baseHipY + Math.sin(elapsed * 1.8 + seed) * 0.008;
    rig.hips.rotation.z = Math.sin(elapsed * 0.9 + seed) * 0.02;
    rig.torso.rotation.set(0.06, Math.sin(elapsed * 0.75 + seed) * 0.16, 0);
    rig.head.rotation.y = Math.sin(elapsed * 0.75 + seed) * 0.22;
    rig.head.rotation.x = -0.04;
    // Raise both hands to eye/chest level framing a scenic snapshot
    rig.leftArm.rotation.x = 0.82 + Math.sin(elapsed * 2.2 + seed) * 0.04;
    rig.rightArm.rotation.x = 0.86 + Math.sin(elapsed * 2.2 + seed) * 0.04;
    rig.leftElbow.rotation.x = 1.15;
    rig.rightElbow.rotation.x = 1.18;
    return;
  }

  if (activity === 'waving' && npc.isPaused) {
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftKnee.rotation.x = -0.05;
    rig.rightKnee.rotation.x = -0.05;
    rig.hips.position.y = baseHipY + Math.abs(Math.sin(elapsed * 3.0 + seed)) * 0.018;
    rig.hips.rotation.z = Math.sin(elapsed * 2.2 + seed) * 0.03;
    rig.torso.rotation.set(0.0, Math.sin(elapsed * 1.4 + seed) * 0.08, 0);
    rig.head.rotation.y = Math.sin(elapsed * 1.5 + seed) * 0.22;
    rig.head.rotation.x = 0.04;
    rig.leftArm.rotation.x = 0.18;
    rig.leftElbow.rotation.x = 0.3;
    // Friendly high wave with right arm
    rig.rightArm.rotation.x = 2.45;
    rig.rightArm.rotation.z = -0.25 + Math.sin(elapsed * 6.8 + seed) * 0.34;
    rig.rightElbow.rotation.x = 0.45 + Math.sin(elapsed * 6.8 + seed) * 0.18;
    return;
  }

  if (activity === 'dancing') {
    const beat = elapsed * 5.2 + seed;
    const bounce = Math.abs(Math.sin(beat));
    rig.hips.position.y = baseHipY - 0.03 + bounce * 0.045;
    rig.hips.rotation.z = Math.sin(beat * 0.5) * 0.09;
    rig.torso.rotation.set(0.06, Math.sin(beat * 0.5) * 0.28, -Math.sin(beat * 0.5) * 0.06);
    rig.head.rotation.y = Math.sin(beat * 0.5) * 0.22;
    rig.head.rotation.x = Math.sin(beat) * 0.08;
    rig.leftLeg.rotation.x = Math.sin(beat) * 0.26;
    rig.rightLeg.rotation.x = -Math.sin(beat) * 0.26;
    rig.leftKnee.rotation.x = -(0.18 + Math.max(0, Math.sin(beat)) * 0.35);
    rig.rightKnee.rotation.x = -(0.18 + Math.max(0, -Math.sin(beat)) * 0.35);
    rig.leftArm.rotation.x = 1.1 + Math.sin(beat) * 0.42;
    rig.rightArm.rotation.x = 1.1 - Math.sin(beat) * 0.42;
    rig.leftArm.rotation.z = 0.38 + Math.cos(beat * 0.5) * 0.18;
    rig.rightArm.rotation.z = -0.38 - Math.cos(beat * 0.5) * 0.18;
    rig.leftElbow.rotation.x = 0.85 + Math.sin(beat) * 0.22;
    rig.rightElbow.rotation.x = 0.85 - Math.sin(beat) * 0.22;
    return;
  }

  if (activity === 'chatting' && npc.isPaused) {
    rig.leftLeg.rotation.x *= 0.82;
    rig.rightLeg.rotation.x *= 0.82;
    rig.leftKnee.rotation.x = -0.05;
    rig.rightKnee.rotation.x = -0.05;
    rig.hips.position.y = baseHipY + Math.sin(elapsed * 2.4 + seed) * 0.01;
    rig.hips.rotation.z = Math.sin(elapsed * 1.6 + seed) * 0.025;
    rig.torso.rotation.set(0.0, Math.sin(elapsed * 1.8 + seed) * 0.1, 0);
    rig.head.rotation.y = Math.sin(elapsed * 1.7 + seed) * 0.26;
    rig.head.rotation.x = Math.sin(elapsed * 3.2 + seed) * 0.08;
    rig.leftArm.rotation.x = 0.22 + Math.max(0, Math.sin(elapsed * 2.6 + seed)) * 0.22;
    rig.rightArm.rotation.x = 0.42 + Math.sin(elapsed * 3.4 + seed) * 0.24;
    rig.leftElbow.rotation.x = 0.48 + Math.sin(elapsed * 2.6 + seed) * 0.2;
    rig.rightElbow.rotation.x = 0.78 + Math.cos(elapsed * 3.4 + seed) * 0.26;
    return;
  }

  if (npc.isPaused || activity === 'idle_look' || activity === 'browse') {
    const isBrowsing = activity === 'browse' && npc.isPaused;
    rig.leftLeg.rotation.x *= 0.85;
    rig.rightLeg.rotation.x *= 0.85;
    rig.leftKnee.rotation.x = -0.05;
    rig.rightKnee.rotation.x = -0.05;
    rig.leftArm.rotation.x *= 0.85;
    rig.rightArm.rotation.x = isBrowsing ? 0.34 + Math.sin(elapsed * 1.9 + seed) * 0.08 : rig.rightArm.rotation.x * 0.85;
    rig.leftElbow.rotation.x = 0.22;
    rig.rightElbow.rotation.x = isBrowsing ? 0.62 + Math.sin(elapsed * 2.1 + seed) * 0.12 : 0.22;
    rig.torso.rotation.y *= 0.85;
    rig.hips.rotation.z = Math.sin(elapsed * 1.1 + seed) * 0.016;
    rig.hips.position.y = baseHipY + Math.sin(elapsed * 2.0 + seed) * 0.008;
    rig.head.rotation.y = Math.sin(elapsed * 1.15 + seed) * 0.28;
    rig.head.rotation.x = isBrowsing ? -0.06 : Math.sin(elapsed * 0.8 + seed) * 0.03;
  } else {
    const s = Math.sin(npc.gaitPhase);
    const c = Math.cos(npc.gaitPhase);
    const amp = activity === 'stroll' ? 0.42 : 0.52;
    const swing = s * amp;
    rig.hips.position.y = baseHipY + Math.abs(c) * 0.024;
    rig.hips.rotation.z = s * 0.045;
    rig.torso.rotation.set(-0.03, -s * 0.14, -s * 0.035);
    rig.head.rotation.y = s * 0.1;
    rig.head.rotation.x = 0;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftKnee.rotation.x = -(0.06 + Math.max(0, Math.sin(npc.gaitPhase + 1.5)) * 0.62);
    rig.rightKnee.rotation.x = -(0.06 + Math.max(0, Math.sin(npc.gaitPhase + Math.PI + 1.5)) * 0.62);
    rig.leftArm.rotation.x = -swing * 0.78;
    rig.rightArm.rotation.x = swing * 0.78;
    rig.leftElbow.rotation.x = 0.24 + Math.max(0, -s) * 0.34;
    rig.rightElbow.rotation.x = 0.24 + Math.max(0, s) * 0.34;
  }
}
