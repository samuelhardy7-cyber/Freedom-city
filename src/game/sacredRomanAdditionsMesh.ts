import * as THREE from 'three';
import { getSacredRomanHeightAndZoneAt, SACRED_ROMAN_ISLAND } from './sacredRomanIslands';

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

export const ATTACHED_IMAGE_PATHS = {
  armorOfGod: '/assets/aistudio/Perlengkapan_Senjata_Allah_di_Fajar_Dramatis_e943dbfb.png',
  amphitheaterMain: '/assets/aistudio/Pembangunan_Amfiteater_Romawi_Kuno_9cf59eba.png',
  romanCityPanorama: '/assets/aistudio/Kota_Romawi_Kuno_Sedang_Dibangun_7c6328a2.png',
  amphitheaterCloseup: '/assets/aistudio/Pembangunan_Amfiteater_Romawi_Kuno__1__1f7ceb2b.png',
} as const;

export interface SacredRomanAdditionsRig {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function loadAttachmentTexture(
  url: string,
  registerTex: <T extends THREE.Texture>(t: T | null) => T | null,
): THREE.Texture | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  const loader = new THREE.TextureLoader();
  const tex = loader.load(url, (loaded) => {
    loaded.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  return registerTex(tex);
}

/** Crisp crimson-and-gold embossed Cross & Laurel Scutum shield matching Perlengkapan Senjata Allah */
function createArmorOfGodShieldTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep crimson lacquered leather background with warm vignette
  const grad = ctx.createRadialGradient(128, 192, 24, 128, 192, 210);
  grad.addColorStop(0, '#9e1b22');
  grad.addColorStop(1, '#5a0e12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Ornate golden filigree border
  ctx.strokeStyle = '#d4a644';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 364);
  ctx.strokeStyle = '#f5d27a';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 208, 336);

  // Golden laurel wreath framing the central cross
  ctx.strokeStyle = '#e5b94c';
  ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(128, 198, 78, side === -1 ? Math.PI * 0.58 : -Math.PI * 0.35, side === -1 ? Math.PI * 1.35 : Math.PI * 0.42);
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = side === -1 ? Math.PI * (0.65 + k * 0.088) : Math.PI * (0.35 - k * 0.088);
      const lx = 128 + Math.cos(a) * 78;
      const ly = 198 + Math.sin(a) * 78;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + side * 0.55);
      ctx.fillStyle = k % 2 === 0 ? '#f3ca63' : '#c9932e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Embossed raised golden Cross (Perisai Iman)
  ctx.fillStyle = '#5a3a0e';
  ctx.fillRect(114, 88, 34, 208);
  ctx.fillRect(62, 148, 138, 32);

  const cg = ctx.createLinearGradient(60, 84, 196, 290);
  cg.addColorStop(0, '#fae08f');
  cg.addColorStop(0.5, '#d49d2d');
  cg.addColorStop(1, '#8c5f14');
  ctx.fillStyle = cg;
  ctx.fillRect(117, 84, 22, 208);
  ctx.fillRect(64, 146, 128, 24);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(128, 72);
  ctx.lineTo(142, 92);
  ctx.lineTo(114, 92);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Builds a stone-framed 16:9 outdoor museum panel showcasing a full-resolution attached PNG */
function buildFramedGalleryPanel(
  width: number,
  height: number,
  tex: THREE.Texture | null,
  stoneMat: THREE.Material,
  bronzeMat: THREE.Material,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
  fallbackColor = 0x3b2c1d,
): THREE.Group {
  const g = new THREE.Group();
  const baseH = 0.72;
  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.55, baseH, 0.78)), stoneMat);
  plinth.position.y = baseH * 0.5;
  plinth.receiveShadow = true;
  g.add(plinth);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, height + 0.7, 10));
  for (const sx of [-(width * 0.5 + 0.14), width * 0.5 + 0.14]) {
    const post = new THREE.Mesh(postGeo, bronzeMat);
    post.position.set(sx, baseH + (height + 0.35) * 0.5, 0);
    g.add(post);
  }

  // Carved pediment cornice bar crowning the gallery frame
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.78, 0.24, 0.36)), stoneMat);
  topBar.position.set(0, baseH + height + 0.55, 0);
  const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.62, 0.2, 0.32)), bronzeMat);
  botBar.position.set(0, baseH + 0.22, 0);
  g.add(topBar, botBar);

  // Full-resolution 16:9 double-backed art panel (no cropping, zero blur)
  const backing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.12, height + 0.12, 0.14)), stoneMat);
  backing.position.set(0, baseH + 0.32 + height * 0.5, 0);
  g.add(backing);

  const artMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: tex ? 0xffffff : fallbackColor,
      ...(tex ? { map: tex } : {}),
    }),
  );
  const frontArt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width, height)), artMat);
  frontArt.position.set(0, baseH + 0.32 + height * 0.5, 0.085);
  const backArt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width, height)), artMat);
  backArt.position.set(0, baseH + 0.32 + height * 0.5, -0.085);
  backArt.rotation.y = Math.PI;
  g.add(frontArt, backArt);

  return g;
}

/** Builds a sculpted arched Roman limestone bay (`fornix`) with pilasters & cornice molding */
function buildRomanArchBay(
  bayW: number,
  bayH: number,
  depth: number,
  archR: number,
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-bayW * 0.5, 0);
  shape.lineTo(-archR, 0);
  shape.lineTo(-archR, bayH * 0.44);
  shape.absarc(0, bayH * 0.44, archR, Math.PI, 0, true);
  shape.lineTo(archR, 0);
  shape.lineTo(bayW * 0.5, 0);
  shape.lineTo(bayW * 0.5, bayH);
  shape.lineTo(-bayW * 0.5, bayH);
  shape.closePath();

  const wallGeo = trackGeo(
    new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03 }),
  );
  wallGeo.translate(0, 0, -depth * 0.5);
  const wall = new THREE.Mesh(wallGeo, stoneMat);
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // Engaged Tuscan half-columns flanking the arch opening
  const pilGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.23, bayH - 0.35, 10));
  for (const sx of [-(bayW * 0.46), bayW * 0.46]) {
    const pil = new THREE.Mesh(pilGeo, trimMat);
    pil.position.set(sx, (bayH - 0.35) * 0.5, depth * 0.52);
    g.add(pil);
  }

  // Molded cornice entablature beam
  const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bayW + 0.14, 0.34, depth + 0.46)), trimMat);
  cornice.position.set(0, bayH - 0.08, 0.06);
  g.add(cornice);

  return g;
}

/** Builds a wooden arched centering frame (`armatura`) inside an upper amphitheater bay under construction */
function buildWoodenCenteringFrame(archR: number, timberMat: THREE.Material, trackGeo: TrackGeoFn): THREE.Group {
  const g = new THREE.Group();
  const arcOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(archR * 0.96, 0.08, 6, 16, Math.PI)), timberMat);
  const arcInner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(archR * 0.72, 0.06, 6, 14, Math.PI)), timberMat);
  const chord = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(archR * 1.96, 0.12, 0.18)), timberMat);
  g.add(arcOuter, arcInner, chord);
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * Math.PI;
    const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, archR * 0.94, 0.12)), timberMat);
    spoke.position.set(Math.cos(a) * archR * 0.48, Math.sin(a) * archR * 0.48, 0);
    spoke.rotation.z = a - Math.PI * 0.5;
    g.add(spoke);
  }
  return g;
}

/** Builds a multi-level Roman timber scaffolding tower with plank decks & ladder */
function buildTimberScaffolding(
  width: number,
  height: number,
  levels: number,
  timberMat: THREE.Material,
  plankMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, height, 6));
  const depth = 1.25;
  for (const sx of [-width * 0.5, 0, width * 0.5]) {
    for (const sz of [-depth * 0.5, depth * 0.5]) {
      const p = new THREE.Mesh(poleGeo, timberMat);
      p.position.set(sx, height * 0.5, sz);
      g.add(p);
    }
  }
  const deckGeo = trackGeo(new THREE.BoxGeometry(width + 0.35, 0.09, depth + 0.25));
  const braceGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, Math.hypot(width * 0.5, height / levels), 5));
  for (let lv = 1; lv <= levels; lv++) {
    const ly = (lv / levels) * (height - 0.5);
    const deck = new THREE.Mesh(deckGeo, plankMat);
    deck.position.set(0, ly, 0);
    g.add(deck);

    // Diagonal cross-bracing across the outer face
    const brace = new THREE.Mesh(braceGeo, timberMat);
    brace.position.set(-width * 0.25, ly - height / (levels * 2), depth * 0.52);
    brace.rotation.z = 0.72 * (lv % 2 === 0 ? 1 : -1);
    g.add(brace);
  }

  // Leaning wooden construction ladder
  const ladLen = height * 0.88;
  const railGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.045, ladLen, 5));
  const rungGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.58, 5));
  const ladder = new THREE.Group();
  for (const sx of [-0.28, 0.28]) {
    const r = new THREE.Mesh(railGeo, timberMat);
    r.position.set(sx, ladLen * 0.5, 0);
    ladder.add(r);
  }
  for (let y = 0.45; y < ladLen - 0.3; y += 0.48) {
    const rung = new THREE.Mesh(rungGeo, plankMat);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(0, y, 0);
    ladder.add(rung);
  }
  ladder.position.set(width * 0.34, 0, depth * 0.72);
  ladder.rotation.x = -0.18;
  g.add(ladder);
  return g;
}

/** Builds a wooden 4-wheel Roman flatbed stone cart loaded with carved ashlar limestone blocks */
function buildRomanStoneCart(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  stoneMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();
  const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.18, 1.55)), darkWoodMat);
  bed.position.y = 0.68;
  g.add(bed);

  const rimGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.06, 6, 16));
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 5));
  for (const wx of [-0.95, 0.95]) {
    for (const wz of [-0.84, 0.84]) {
      const wheel = new THREE.Group();
      wheel.position.set(wx, 0.48, wz);
      wheel.add(new THREE.Mesh(rimGeo, woodMat));
      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(spokeGeo, darkWoodMat);
        sp.rotation.z = (s * Math.PI) / 4;
        wheel.add(sp);
      }
      g.add(wheel);
    }
  }
  // Stacked carved limestone ashlar blocks
  const blockGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.5, 0.62));
  const offsets: [number, number, number][] = [
    [-0.7, 1.02, -0.32],
    [0.08, 1.02, -0.32],
    [0.78, 1.02, -0.25],
    [-0.65, 1.02, 0.34],
    [0.18, 1.02, 0.34],
    [-0.26, 1.52, 0.02],
  ];
  for (const [bx, by, bz] of offsets) {
    const blk = new THREE.Mesh(blockGeo, stoneMat);
    blk.position.set(bx, by, bz);
    blk.rotation.y = (bx + bz) * 0.08;
    g.add(blk);
  }
  // Pull shaft pointing forward (+X)
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 6)), woodMat);
  shaft.rotation.z = Math.PI * 0.5;
  shaft.position.set(2.2, 0.62, 0);
  g.add(shaft);
  return g;
}

/** Builds a wooden period figure (architect in crimson toga or worker in tunic) grounded flush at y = 0 */
function buildRomanFigure(
  role: 'architect' | 'assistant' | 'worker',
  mats: { skin: THREE.Material; hair: THREE.Material; tunic: THREE.Material; togaCrimson: THREE.Material; gold: THREE.Material; leather: THREE.Material },
  trackGeo: TrackGeoFn,
): { root: THREE.Group; armR: THREE.Group; cloak?: THREE.Object3D } {
  const root = new THREE.Group();
  const robeMat = role === 'architect' ? mats.gold : mats.tunic;

  const legGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.54, 7));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.06, 0.22));
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, mats.skin);
    leg.position.set(side * 0.11, 0.28, 0);
    const foot = new THREE.Mesh(footGeo, mats.leather);
    foot.position.set(side * 0.11, 0.03, 0.04);
    root.add(leg, foot);
  }

  const bodyProfile = [
    new THREE.Vector2(0, 0.34),
    new THREE.Vector2(0.28, 0.34),
    new THREE.Vector2(0.24, 0.88),
    new THREE.Vector2(0.26, 1.38),
    new THREE.Vector2(0.2, 1.52),
    new THREE.Vector2(0, 1.54),
  ];
  root.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(bodyProfile, 12)), role === 'architect' ? mats.tunic : robeMat));

  let cloak: THREE.Object3D | undefined;
  if (role === 'architect') {
    const toga = new THREE.Mesh(
      trackGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.32, 0.44),
            new THREE.Vector2(0.29, 0.96),
            new THREE.Vector2(0.3, 1.46),
            new THREE.Vector2(0.22, 1.54),
          ],
          12,
          Math.PI * 0.35,
          Math.PI * 1.18,
        ),
      ),
      mats.togaCrimson,
    );
    root.add(toga);
    cloak = toga;
  }

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 9, 8)), mats.skin);
  head.position.y = 1.72;
  const hair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.155, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.56)), mats.hair);
  hair.position.y = 1.75;
  root.add(head, hair);

  const armGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.48, 7));
  const armL = new THREE.Mesh(armGeo, mats.skin);
  armL.position.set(-0.29, 1.24, 0.04);
  armL.rotation.x = role === 'worker' ? -0.95 : -0.15;

  const armR = new THREE.Group();
  armR.position.set(0.29, 1.42, 0);
  const aMesh = new THREE.Mesh(armGeo, mats.skin);
  aMesh.position.y = -0.22;
  armR.add(aMesh);
  if (role === 'architect') {
    // Pointing boldly toward the rising arches & crane!
    armR.rotation.x = -1.18;
    armR.rotation.z = 0.25;
  } else if (role === 'worker') {
    armR.rotation.x = -0.95;
  }
  root.add(armL, armR);
  return { root, armR, cloak };
}

/**
 * Builds the 2 new user-attached showcase landmarks on Pulau Ziarah & Sejarah Romawi:
 * 1. Tugu Perlengkapan Senjata Allah (Efesus 6:10–17) with heroic Centurion statue + full-res mural panel
 * 2. Proyek Amfiteater & Kota Romawi Kuno with real arched facade, centering frame, timber scaffolding,
 *    rotating treadwheel crane (polyspaston), aqueduct wing, stone cart, sledge workers & 3 full-res mural panels.
 */
export function buildSacredRomanAdditionsRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): SacredRomanAdditionsRig {
  const group = new THREE.Group();
  const isl = SACRED_ROMAN_ISLAND;
  const disposableTextures: THREE.Texture[] = [];
  const registerTex = <T extends THREE.Texture>(t: T | null): T | null => {
    if (t) disposableTextures.push(t);
    return t;
  };

  // Load all 4 user-attached full-resolution PNGs directly from /assets/aistudio/
  const armorPanelTex = loadAttachmentTexture(ATTACHED_IMAGE_PATHS.armorOfGod, registerTex);
  const amphiMainTex = loadAttachmentTexture(ATTACHED_IMAGE_PATHS.amphitheaterMain, registerTex);
  const cityPanoTex = loadAttachmentTexture(ATTACHED_IMAGE_PATHS.romanCityPanorama, registerTex);
  const amphiCloseTex = loadAttachmentTexture(ATTACHED_IMAGE_PATHS.amphitheaterCloseup, registerTex);
  const shieldTex = registerTex(createArmorOfGodShieldTexture());

  const limestoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.84 }));
  const travertineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe9dbc2, roughness: 0.72 }));
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d7a62, roughness: 0.94 }));
  const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b512e, roughness: 0.86 }));
  const plankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c6e42, roughness: 0.82 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8b282, roughness: 0.92 }));
  const bronzeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa6742b, emissive: 0x3b2108, emissiveIntensity: 0.14, roughness: 0.34, metalness: 0.68 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x713f12, emissiveIntensity: 0.25, roughness: 0.26, metalness: 0.74 }));
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.76 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f1820, roughness: 0.78, side: THREE.DoubleSide }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6a57c, roughness: 0.76 }));
  const leatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f2c14, roughness: 0.88 }));
  const tunicMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc7b699, roughness: 0.86, side: THREE.DoubleSide }));
  const tunicAltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e867c, roughness: 0.88, side: THREE.DoubleSide }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2b1e16, roughness: 0.9 }));
  const shieldEmblemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(shieldTex ? { map: shieldTex } : { color: 0x8f1820 }),
      roughness: 0.38,
      metalness: 0.22,
    }),
  );

  // =========================================================================
  // 1. TUGU PERLENGKAPAN SENJATA ALLAH (Efesus 6:10–17) @ (-356, -384)
  // =========================================================================
  const aPos = isl.armorOfGodPos;
  const aY = getSacredRomanHeightAndZoneAt(aPos.x, aPos.z, undefined, false, false).y;
  const armorGrp = new THREE.Group();
  armorGrp.position.set(aPos.x, aY, aPos.z);

  // Stepped limestone viewing terrace ring (wide enough to ground both cliff monument & gallery board cleanly)
  const terrace = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.9, 9.4, 0.22, 28)), travertineMat);
  terrace.position.set(1.4, 0.06, -0.3);
  terrace.receiveShadow = true;
  armorGrp.add(terrace);

  // Sculpted rugged cliff promontory outcrop supporting the heroic centurion
  const cliffBase = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.35, 1)), rockMat);
  cliffBase.scale.set(1.15, 0.72, 1.05);
  cliffBase.position.y = 0.78;
  cliffBase.receiveShadow = true;
  const cliffTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.45, 2.05, 1.05, 10)), rockMat);
  cliffTop.position.y = 1.65;
  cliffTop.castShadow = true;
  cliffTop.receiveShadow = true;
  armorGrp.add(cliffBase, cliffTop);

  // Heroic 2.25×-scale Roman Centurion Statue facing NORTH (-Z, yaw = Math.PI) toward visitors
  const hero = new THREE.Group();
  hero.position.set(0, 2.15, 0);
  hero.rotation.y = Math.PI;
  hero.scale.setScalar(2.25);

  // Sandaled legs (Kasut Siap Memberitakan Injil) grounded cleanly at hero local y = 0
  const hLegGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.62, 9));
  const hGreaveGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.076, 0.34, 9));
  const hSandalGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.065, 0.28));
  for (const [sx, sz, tilt] of [
    [-0.17, -0.06, 0.08],
    [0.17, 0.14, -0.18],
  ] as const) {
    const legG = new THREE.Group();
    legG.position.set(sx, 0.64, sz);
    legG.rotation.x = tilt;
    const calf = new THREE.Mesh(hLegGeo, skinMat);
    calf.position.y = -0.3;
    const greave = new THREE.Mesh(hGreaveGeo, leatherMat);
    greave.position.y = -0.44;
    const sandal = new THREE.Mesh(hSandalGeo, leatherMat);
    sandal.position.set(0, -0.61, 0.05);
    legG.add(calf, greave, sandal);
    hero.add(legG);
  }

  // White linen tunic skirt + studded leather pteruges & cingulum belt (Ikat Pinggang Kebenaran)
  const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.36, 12)), tunicMat);
  skirt.position.y = 0.78;
  hero.add(skirt);
  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.245, 0.048, 7, 16)), leatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.y = 0.94;
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.05)), goldMat);
  buckle.position.set(0, 0.94, 0.26);
  hero.add(belt, buckle);
  const stripGeo = trackGeo(new THREE.BoxGeometry(0.065, 0.28, 0.03));
  for (let i = 0; i < 8; i++) {
    const a = -0.95 + (i / 7) * 1.9;
    const strip = new THREE.Mesh(stripGeo, leatherMat);
    strip.position.set(Math.sin(a) * 0.255, 0.78, Math.cos(a) * 0.255);
    strip.rotation.y = a;
    hero.add(strip);
  }

  // Muscled bronze breastplate cuirass (Baju Zirah Kebenaran)
  const cuirassProfile = [
    new THREE.Vector2(0, 0.92),
    new THREE.Vector2(0.24, 0.92),
    new THREE.Vector2(0.28, 1.18),
    new THREE.Vector2(0.32, 1.42),
    new THREE.Vector2(0.22, 1.56),
    new THREE.Vector2(0, 1.56),
  ];
  const cuirass = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(cuirassProfile, 14)), bronzeMat);
  cuirass.castShadow = true;
  hero.add(cuirass);

  // Flowing sculpted crimson cloak draped dramatically over shoulders
  const cloakMesh = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.56, 0.18),
          new THREE.Vector2(0.46, 0.75),
          new THREE.Vector2(0.36, 1.32),
          new THREE.Vector2(0.32, 1.54),
          new THREE.Vector2(0.22, 1.58),
        ],
        14,
        Math.PI * 0.56,
        Math.PI * 0.88,
      ),
    ),
    crimsonMat,
  );
  hero.add(cloakMesh);

  // Head + Plumed Roman Galea Helmet (Ketopong Keselamatan)
  const hHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 12, 10)), skinMat);
  hHead.position.y = 1.72;
  const helmDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.188, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    bronzeMat,
  );
  helmDome.position.y = 1.75;
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.24, 0);
  crestShape.quadraticCurveTo(-0.18, 0.24, 0.08, 0.28);
  crestShape.quadraticCurveTo(0.26, 0.24, 0.28, 0.04);
  crestShape.lineTo(-0.24, 0);
  const crestGeo = trackGeo(new THREE.ExtrudeGeometry(crestShape, { depth: 0.06, bevelEnabled: false }));
  crestGeo.rotateY(Math.PI * 0.5);
  crestGeo.translate(-0.03, 1.88, 0);
  const helmCrest = new THREE.Mesh(crestGeo, crimsonMat);
  hero.add(hHead, helmDome, helmCrest);

  // Right arm holding gleaming drawn Gladius sword (Pedang Roh)
  const swordArm = new THREE.Group();
  swordArm.position.set(-0.34, 1.44, 0.02);
  const sArmMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.06, 0.46, 8)), skinMat);
  sArmMesh.position.y = -0.22;
  const hilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.2, 6)), leatherMat);
  hilt.position.set(0, -0.45, 0.06);
  const guardBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.04, 0.05)), goldMat);
  guardBar.position.set(0, -0.37, 0.1);
  const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.72, 0.02)), steelMat);
  blade.position.set(0, -0.82, 0.12);
  swordArm.add(sArmMesh, hilt, guardBar, blade);
  swordArm.rotation.x = -0.32;
  swordArm.rotation.z = -0.24;
  hero.add(swordArm);

  // Left arm holding tall curved Crimson & Gold Cross-Embossed Scutum Shield (Perisai Iman)
  const shieldArm = new THREE.Group();
  shieldArm.position.set(0.36, 1.38, 0.08);
  const shMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 1.12, 16, 1, true, -0.78, 1.56)),
    shieldEmblemMat,
  );
  shMesh.position.set(0.04, -0.36, 0.14);
  shMesh.rotation.y = 0.28;
  const shBack = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 1.1, 12, 1, true, -0.78, 1.56)),
    leatherMat,
  );
  shBack.position.set(0.04, -0.36, 0.13);
  shBack.rotation.y = 0.28;
  const shBoss = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), goldMat);
  shBoss.position.set(0.14, -0.36, 0.58);
  shieldArm.add(shMesh, shBack, shBoss);
  hero.add(shieldArm);
  armorGrp.add(hero);

  // Full-resolution framed exhibition billboard displaying Perlengkapan_Senjata_Allah_di_Fajar_Dramatis
  const armorBoard = buildFramedGalleryPanel(
    6.4,
    3.6,
    armorPanelTex,
    limestoneMat,
    bronzeMat,
    trackGeo,
    trackMat,
    0x4a2f1d,
  );
  armorBoard.position.set(5.4, 0.14, -1.2);
  armorBoard.rotation.y = Math.PI - 0.34;
  armorGrp.add(armorBoard);
  group.add(armorGrp);

  // =========================================================================
  // 2. PROYEK AMFITEATER & KOTA ROMAWI KUNO @ (-319, -449)
  // =========================================================================
  const mPos = isl.amphitheaterPos;
  const mY = getSacredRomanHeightAndZoneAt(mPos.x, mPos.z, undefined, false, false).y;
  const amphiGrp = new THREE.Group();
  amphiGrp.position.set(mPos.x, mY, mPos.z);

  // Packed earthen construction yard base (wide enough to ground facade, crane & all 3 gallery panels)
  const yard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(13.4, 14.2, 0.18, 32)), rockMat);
  yard.position.y = 0.04;
  yard.receiveShadow = true;
  amphiGrp.add(yard);

  // Curved 2-tier limestone Amphitheater facade under active construction (5 real open arched bays!)
  const facadeGrp = new THREE.Group();
  facadeGrp.position.set(0.2, 0.08, -3.6);
  const bayCount = 5;
  const bayW = 3.1;
  const lowerH = 4.2;
  const upperH = 3.8;
  for (let i = 0; i < bayCount; i++) {
    const t = i - (bayCount - 1) * 0.5;
    const ang = t * -0.22;
    const rx = t * 2.95;
    const rz = -Math.abs(t * t) * 0.48;

    const lowerBay = buildRomanArchBay(bayW, lowerH, 1.35, 1.05, limestoneMat, travertineMat, trackGeo);
    lowerBay.position.set(rx, 0, rz);
    lowerBay.rotation.y = ang;
    facadeGrp.add(lowerBay);

    // Center 3 bays rise into second tier under active masonry construction
    if (i >= 1 && i <= 3) {
      const upperBay = buildRomanArchBay(bayW, upperH, 1.15, 0.96, travertineMat, limestoneMat, trackGeo);
      upperBay.position.set(rx, lowerH, rz);
      upperBay.rotation.y = ang;
      facadeGrp.add(upperBay);

      // Signature wooden centering arch frame (`armatura`) in center upper bay!
      if (i === 2) {
        const centering = buildWoodenCenteringFrame(0.95, timberMat, trackGeo);
        centering.position.set(rx, lowerH + upperH * 0.44, rz + 0.35);
        centering.rotation.y = ang;
        facadeGrp.add(centering);
      }
    }
  }
  amphiGrp.add(facadeGrp);

  // Timber scaffolding towers & leaning ladders across both construction tiers
  const scaffL = buildTimberScaffolding(4.4, 8.2, 3, timberMat, plankMat, trackGeo);
  scaffL.position.set(-4.2, 0.08, -2.55);
  scaffL.rotation.y = 0.24;
  const scaffR = buildTimberScaffolding(4.4, 7.6, 3, timberMat, plankMat, trackGeo);
  scaffR.position.set(4.5, 0.08, -2.55);
  scaffR.rotation.y = -0.24;
  amphiGrp.add(scaffL, scaffR);

  // Animated Towering Roman Treadwheel Crane (`Polyspaston`) hoisting a limestone block!
  const craneGrp = new THREE.Group();
  craneGrp.position.set(-8.2, 0.08, -2.0);
  craneGrp.rotation.y = 0.42;

  const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.48, 3.6)), timberMat);
  cBase.position.y = 0.24;
  craneGrp.add(cBase);

  // A-Frame inclined jib mast rising ~10m into the sky
  const jibLen = 10.6;
  const jibGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, jibLen, 7));
  for (const sz of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(jibGeo, timberMat);
    leg.position.set(1.6, 4.9, sz);
    leg.rotation.z = -0.34;
    craneGrp.add(leg);
  }
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.35, 1.8)), plankMat);
  topBar.position.set(3.4, 9.6, 0);
  craneGrp.add(topBar);

  // Giant rotating spoked wooden treadwheel
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.6, 2.35, 0);
  const wRimL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.75, 0.12, 7, 20)), timberMat);
  wRimL.position.z = -0.38;
  const wRimR = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.75, 0.12, 7, 20)), timberMat);
  wRimR.position.z = 0.38;
  wheelPivot.add(wRimL, wRimR);
  const wSpokeGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 3.45, 5));
  const wTreadGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.86));
  for (let s = 0; s < 8; s++) {
    const ang = (s / 8) * Math.PI * 2;
    const sp = new THREE.Mesh(wSpokeGeo, plankMat);
    sp.rotation.z = ang;
    wheelPivot.add(sp);
    const tread = new THREE.Mesh(wTreadGeo, timberMat);
    tread.position.set(Math.cos(ang) * 1.72, Math.sin(ang) * 1.72, 0);
    tread.rotation.z = ang;
    wheelPivot.add(tread);
  }
  craneGrp.add(wheelPivot);

  // Hoist cable + suspended gently swaying carved limestone block
  const hoistPivot = new THREE.Group();
  hoistPivot.position.set(3.45, 9.5, 0);
  const hoistCable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 4.6, 5)), ropeMat);
  hoistCable.position.y = -2.3;
  const hoistBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.92, 0.98)), limestoneMat);
  hoistBlock.position.y = -4.95;
  hoistBlock.castShadow = true;
  hoistPivot.add(hoistCable, hoistBlock);
  craneGrp.add(hoistPivot);
  amphiGrp.add(craneGrp);

  // Arched Roman Stone Aqueduct Wing extending along the rear ridge
  const aqueduct = new THREE.Group();
  aqueduct.position.set(7.6, 0, -6.2);
  aqueduct.rotation.y = -0.35;
  for (let a = 0; a < 4; a++) {
    const bay = buildRomanArchBay(2.8, 5.2, 0.92, 0.88, limestoneMat, travertineMat, trackGeo);
    bay.position.set(a * 2.75, 0, 0);
    aqueduct.add(bay);
  }
  amphiGrp.add(aqueduct);

  // Loaded 4-wheel wooden Roman stone cart on yard floor
  const stoneCart = buildRomanStoneCart(timberMat, plankMat, limestoneMat, trackGeo);
  stoneCart.position.set(2.4, 0.1, 2.2);
  stoneCart.rotation.y = 0.25;
  amphiGrp.add(stoneCart);

  // Stone block on wooden sledge (`traha`) with two animated workers pulling!
  const sledgeGrp = new THREE.Group();
  sledgeGrp.position.set(6.8, 0.12, 3.0);
  sledgeGrp.rotation.y = -0.45;
  const runnerGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.16));
  for (const rz of [-0.42, 0.42]) {
    const rn = new THREE.Mesh(runnerGeo, timberMat);
    rn.position.set(0, 0.06, rz);
    sledgeGrp.add(rn);
  }
  const sledgeBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.78, 0.92)), travertineMat);
  sledgeBlock.position.set(0, 0.51, 0);
  sledgeGrp.add(sledgeBlock);
  amphiGrp.add(sledgeGrp);

  // Animated period Roman Architect + Assistants + Construction Workers
  const figMats = { skin: skinMat, hair: hairMat, tunic: tunicMat, togaCrimson: crimsonMat, gold: goldMat, leather: leatherMat };
  const figMatsAlt = { ...figMats, tunic: tunicAltMat };
  const animatedFigures: Array<{ armR: THREE.Group; cloak?: THREE.Object3D; phase: number; isWorker: boolean }> = [];

  const archFig = buildRomanFigure('architect', figMats, trackGeo);
  archFig.root.position.set(-2.2, 0.12, 4.4);
  archFig.root.rotation.y = Math.PI - 0.18;
  amphiGrp.add(archFig.root);
  animatedFigures.push({ armR: archFig.armR, cloak: archFig.cloak, phase: 0.0, isWorker: false });

  const asst1 = buildRomanFigure('assistant', figMatsAlt, trackGeo);
  asst1.root.position.set(-3.3, 0.12, 4.8);
  asst1.root.rotation.y = Math.PI - 0.12;
  amphiGrp.add(asst1.root);
  animatedFigures.push({ armR: asst1.armR, phase: 1.2, isWorker: false });

  const wrk1 = buildRomanFigure('worker', figMats, trackGeo);
  wrk1.root.position.set(5.6, 0.12, 3.6);
  wrk1.root.rotation.y = -Math.PI * 0.65;
  amphiGrp.add(wrk1.root);
  animatedFigures.push({ armR: wrk1.armR, phase: 2.0, isWorker: true });

  const wrk2 = buildRomanFigure('worker', figMatsAlt, trackGeo);
  wrk2.root.position.set(6.4, 0.12, 4.2);
  wrk2.root.rotation.y = -Math.PI * 0.65;
  amphiGrp.add(wrk2.root);
  animatedFigures.push({ armR: wrk2.armR, phase: 3.1, isWorker: true });

  // 3 Stone-framed full-resolution museum gallery panels fanned cleanly on the outer wings
  // so the central 3D Amphitheater, timber scaffolding, crane, cart & workers are 100% unobstructed!
  const panelSpecs = [
    { tex: amphiMainTex, x: -9.8, z: 5.2, yaw: 0.68 },
    { tex: cityPanoTex, x: 9.8, z: 5.2, yaw: -0.68 },
    { tex: amphiCloseTex, x: 11.4, z: 0.2, yaw: -1.18 },
  ];
  for (const ps of panelSpecs) {
    const p = buildFramedGalleryPanel(4.4, 2.48, ps.tex, limestoneMat, bronzeMat, trackGeo, trackMat, 0x5c4632);
    p.position.set(ps.x, 0.08, ps.z);
    p.rotation.y = ps.yaw;
    amphiGrp.add(p);
  }
  group.add(amphiGrp);

  return {
    group,
    update: (elapsed) => {
      // Gently rotating treadwheel crane & swaying suspended limestone block
      wheelPivot.rotation.z = -elapsed * 0.28;
      hoistPivot.rotation.z = Math.sin(elapsed * 0.65) * 0.045;
      hoistPivot.rotation.x = Math.cos(elapsed * 0.5) * 0.03;

      // Subtle living motion on heroic Armor of God cloak
      cloakMesh.rotation.x = Math.sin(elapsed * 1.4) * 0.025;

      // Gentle construction worker & architect arm animations
      for (const af of animatedFigures) {
        if (af.cloak) {
          af.cloak.rotation.x = Math.sin(elapsed * 1.8 + af.phase) * 0.03;
        }
        if (af.isWorker) {
          af.armR.rotation.x = -0.95 + Math.sin(elapsed * 3.2 + af.phase) * 0.16;
        } else {
          af.armR.rotation.x = af.phase === 0 ? -1.18 + Math.sin(elapsed * 1.2) * 0.06 : Math.sin(elapsed * 0.9 + af.phase) * 0.08;
        }
      }
    },
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
