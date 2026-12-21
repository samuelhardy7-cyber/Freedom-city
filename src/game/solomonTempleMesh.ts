import * as THREE from 'three';
import solomonTempleHeroImg from '../assets/images/solomon_temple_hero_1797802914043.jpg';
import bibleCreationEdenImg from '../assets/images/bible_creation_eden_1797802914075.jpg';
import bibleNoahArkImg from '../assets/images/bible_noah_ark_1797802914587.jpg';
import bibleExodusSinaiImg from '../assets/images/bible_exodus_sinai_1797802916065.jpg';
import bibleDavidGoliathImg from '../assets/images/bible_david_goliath_1797802916969.jpg';
import bibleEmptyTombImg from '../assets/images/bible_empty_tomb_interior_1797802916875.jpg';
import {
  SOLOMON_BIBLE_STORIES,
  SOLOMON_TEMPLE_BOUNDS,
  type BibleStoryId,
} from './solomonTemple';
import {
  BIBLE_ARCHIVE_BOUNDS,
  SOLOMON_TEMPLE_NPCS,
} from './bibleArchive';
import { buildSpiralStairPillar } from './bibleArchiveMesh';
import {
  buildBiblicalNpcRig,
  createBiblicalNpcMaterials,
  updateBiblicalNpcRigs,
  type AnimatedBiblicalNpcRig,
} from './biblicalNpcMesh';

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

export interface SolomonTempleRig {
  group: THREE.Group;
  update: (elapsed: number, active: boolean) => void;
  dispose: () => void;
}

const STORY_IMAGE_URLS: Record<BibleStoryId, string> = {
  penciptaan: bibleCreationEdenImg,
  nuh: bibleNoahArkImg,
  keluaran: bibleExodusSinaiImg,
  daud: bibleDavidGoliathImg,
  salomo: solomonTempleHeroImg,
  makam_kosong_story: bibleEmptyTombImg,
};

function createTempleMosaicFloorTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const cells = 4;
  const s = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const dark = (r + c) % 2 === 0;
      ctx.fillStyle = dark ? '#3b332b' : '#e6dac1';
      ctx.fillRect(c * s, r * s, s, s);
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 3;
      ctx.strokeRect(c * s + 2, r * s + 2, s - 4, s - 4);
      if (!dark) {
        ctx.fillStyle = 'rgba(180, 134, 48, 0.22)';
        ctx.beginPath();
        ctx.moveTo(c * s + s * 0.5, r * s + 10);
        ctx.lineTo(c * s + s - 10, r * s + s * 0.5);
        ctx.lineTo(c * s + s * 0.5, r * s + s - 10);
        ctx.lineTo(c * s + 10, r * s + s * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 5);
  tex.needsUpdate = true;
  return tex;
}

function createTempleAshlarTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#9a8668';
  ctx.fillRect(0, 0, size, size);
  const rows = 6;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 205 + ((r * 17 + c * 29) & 15);
      ctx.fillStyle = `rgb(${shade}, ${shade - 16}, ${shade - 40})`;
      ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  // Subtle gilded frieze line near top
  ctx.fillStyle = 'rgba(218, 175, 55, 0.55)';
  ctx.fillRect(0, 12, size, 8);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.needsUpdate = true;
  return tex;
}

function createCedarCofferTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#4e2f19';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const ox = x * 128;
      const oy = y * 128;
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 6;
      ctx.strokeRect(ox + 10, oy + 10, 108, 108);
      ctx.fillStyle = '#683f22';
      ctx.fillRect(ox + 22, oy + 22, 84, 84);
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(ox + 64, oy + 64, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 4);
  tex.needsUpdate = true;
  return tex;
}

function createVeilCurtainTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#4c1d95');
  grad.addColorStop(0.28, '#1e3a8a');
  grad.addColorStop(0.55, '#881337');
  grad.addColorStop(0.82, '#4c1d95');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  for (let x = 8; x < size; x += 24) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStoryPlaqueLabelTex(order: number, accentHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(order), 64, 52);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('TEKAN E', 64, 96);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildOrnateSolomonPillar(
  height: number,
  radius: number,
  shaftMat: THREE.Material,
  goldMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const grp = new THREE.Group();
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.55, 0),
    new THREE.Vector2(radius * 1.48, 0.35),
    new THREE.Vector2(radius * 1.18, 0.65),
    new THREE.Vector2(radius * 1.0, 1.05),
    new THREE.Vector2(radius * 0.92, height - 2.2),
    new THREE.Vector2(radius * 1.25, height - 1.55),
    new THREE.Vector2(radius * 1.72, height - 0.85), // Carved lotus bowl capital
    new THREE.Vector2(radius * 1.45, height - 0.35),
    new THREE.Vector2(radius * 1.62, height),
    new THREE.Vector2(0, height),
  ];
  const mesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(profile, 18)), shaftMat);
  mesh.receiveShadow = true;
  grp.add(mesh);

  // Ornamental golden torus rings & pomegranate garland accents
  for (const ry of [0.75, height - 1.8, height - 0.95]) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(ry > height - 1.2 ? radius * 1.58 : radius * 1.15, 0.08, 7, 18)),
      goldMat,
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    grp.add(ring);
  }
  return grp;
}

function buildGoldenMenorah(
  goldMat: THREE.Material,
  flameMat: THREE.Material,
  trackGeo: TrackGeoFn,
): { group: THREE.Group; flames: THREE.Mesh[] } {
  const grp = new THREE.Group();
  const flames: THREE.Mesh[] = [];
  const baseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.55, 0),
    new THREE.Vector2(0.45, 0.16),
    new THREE.Vector2(0.22, 0.32),
    new THREE.Vector2(0.08, 0.58),
    new THREE.Vector2(0.065, 2.38),
    new THREE.Vector2(0, 2.42),
  ];
  grp.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(baseProfile, 12)), goldMat));

  // 3 concentric curving branch pairs (forming 7 lamps total)
  for (const span of [0.28, 0.52, 0.76]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-span, 2.36, 0),
      new THREE.Vector3(-span * 0.85, 1.52 - span * 0.15, 0),
      new THREE.Vector3(0, 1.18 + (0.76 - span) * 0.45, 0),
      new THREE.Vector3(span * 0.85, 1.52 - span * 0.15, 0),
      new THREE.Vector3(span, 2.36, 0),
    ]);
    grp.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 16, 0.036, 6, false)), goldMat));
  }

  const cupGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.055, 0.12, 8));
  const flameGeo = trackGeo(new THREE.OctahedronGeometry(0.08, 0));
  for (const fx of [-0.76, -0.52, -0.28, 0, 0.28, 0.52, 0.76]) {
    const cup = new THREE.Mesh(cupGeo, goldMat);
    cup.position.set(fx, 2.4, 0);
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(fx, 2.54, 0);
    fl.scale.set(0.75, 1.35, 0.75);
    grp.add(cup, fl);
    flames.push(fl);
  }
  return { group: grp, flames };
}

function buildWingedCherub(
  goldMat: THREE.Material,
  trackGeo: TrackGeoFn,
  scale = 1,
): THREE.Group {
  const ch = new THREE.Group();
  const body = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.55, 0),
          new THREE.Vector2(0.36, 1.4),
          new THREE.Vector2(0.45, 2.8),
          new THREE.Vector2(0.28, 3.65),
          new THREE.Vector2(0.36, 4.15),
          new THREE.Vector2(0.0, 4.55),
        ],
        12,
      ),
    ),
    goldMat,
  );
  ch.add(body);

  // Sweeping sculpted feather wings (ExtrudeGeometry — non-boxy!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.8, 1.4, 2.45, 2.25);
  wingShape.quadraticCurveTo(2.15, 0.65, 1.35, -0.25);
  wingShape.quadraticCurveTo(0.65, -0.65, 0, -0.15);
  wingShape.closePath();
  const wingGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03 }),
  );
  for (const side of [-1, 1]) {
    const w = new THREE.Mesh(wingGeo, goldMat);
    w.position.set(side * 0.25, 3.25, -0.15);
    w.scale.x = side;
    w.rotation.y = side * -0.28;
    ch.add(w);
  }
  ch.scale.setScalar(scale);
  return ch;
}

/**
 * Builds the subterranean Bait Allah Zaman Salomo (First Temple Bible Story Sanctuary).
 * Hidden automatically when player is outside the realm for zero FPS impact on the surface.
 */
export function buildSolomonTempleRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): SolomonTempleRig {
  const b = SOLOMON_TEMPLE_BOUNDS;
  const group = new THREE.Group();
  group.visible = false;

  const disposableTextures: THREE.Texture[] = [];
  const registerTex = <T extends THREE.Texture | null>(t: T): T => {
    if (t) disposableTextures.push(t);
    return t;
  };

  const floorTex = registerTex(createTempleMosaicFloorTex());
  const ashlarTex = registerTex(createTempleAshlarTex());
  const cofferTex = registerTex(createCedarCofferTex());
  const veilTex = registerTex(createVeilCurtainTex());

  const hallW = b.maxX - b.minX;
  const hallD = b.maxZ - b.minZ;
  const hallH = b.ceilingY - b.floorY;

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(floorTex ? { map: floorTex } : { color: 0xd8c8a8 }),
      roughness: 0.42,
      metalness: 0.12,
    }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(ashlarTex ? { map: ashlarTex } : { color: 0xd6c3a1 }),
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(cofferTex ? { map: cofferTex } : { color: 0x5c381f }),
      roughness: 0.65,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0c14b,
      emissive: 0x854d0e,
      emissiveIntensity: 0.25,
      roughness: 0.24,
      metalness: 0.72,
    }),
  );
  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb07c3e,
      emissive: 0x5c3510,
      emissiveIntensity: 0.12,
      roughness: 0.34,
      metalness: 0.62,
    }),
  );
  const cedarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.76, metalness: 0.04 }),
  );
  const marbleCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xefe5ce, roughness: 0.38, metalness: 0.08 }),
  );
  const flameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const veilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(veilTex ? { map: veilTex } : { color: 0x581c87 }),
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
  );

  // Main Sanctuary Floor, Perimeter Ashlar Walls & Coffered Cedar Ceiling (castShadow = false for smooth FPS!)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(hallW, hallD)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(b.cx, b.floorY, b.cz);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(hallW, hallD)), ceilingMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(b.cx, b.ceilingY, b.cz);
  group.add(ceiling);

  const sideWallGeo = trackGeo(new THREE.PlaneGeometry(hallW, hallH));
  const northWall = new THREE.Mesh(sideWallGeo, wallMat);
  northWall.position.set(b.cx, b.floorY + hallH * 0.5, b.minZ);
  const southWall = new THREE.Mesh(sideWallGeo, wallMat);
  southWall.rotation.y = Math.PI;
  southWall.position.set(b.cx, b.floorY + hallH * 0.5, b.maxZ);
  const endWallGeo = trackGeo(new THREE.PlaneGeometry(hallD, hallH));
  const westWall = new THREE.Mesh(endWallGeo, wallMat);
  westWall.rotation.y = Math.PI * 0.5;
  westWall.position.set(b.minX, b.floorY + hallH * 0.5, b.cz);
  const eastWall = new THREE.Mesh(endWallGeo, wallMat);
  eastWall.rotation.y = -Math.PI * 0.5;
  eastWall.position.set(b.maxX, b.floorY + hallH * 0.5, b.cz);
  group.add(northWall, southWall, westWall, eastWall);

  // Sculpted Gilded Cedar Transverse Arches overhead
  const archSpan = hallD - 2;
  const beamGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.15, archSpan));
  for (const bx of [-325.2, -337.0, -347.5, -358.0, -368.5, -379.0]) {
    const beam = new THREE.Mesh(beamGeo, cedarMat);
    beam.position.set(bx, b.ceilingY - 0.58, b.cz);
    group.add(beam);
  }

  // Grand East Staircase ascending toward the Empty Tomb cave exit (x = -321.2, z = -425.0)
  for (let s = 0; s < 14; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.34, 6.4)),
      s % 2 === 0 ? marbleCreamMat : wallMat,
    );
    step.position.set(-322.2 + s * 0.32, b.floorY + 0.17 + s * 0.55, b.cz);
    group.add(step);
  }
  // Radiant golden exit portal light at top of East staircase
  const exitPortalRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.35, 0.16, 10, 28)),
    goldMat,
  );
  exitPortalRing.rotation.y = Math.PI * 0.5;
  exitPortalRing.position.set(-319.1, b.floorY + 5.8, b.cz);
  const exitGlow = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(2.2, 24)),
    flameMat,
  );
  exitGlow.rotation.y = -Math.PI * 0.5;
  exitGlow.position.set(-318.95, b.floorY + 5.8, b.cz);
  group.add(exitPortalRing, exitGlow);

  // Subtle floor ring at bottom landing of East stairs to indicate press-E return to Empty Tomb cave
  const ascendRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.5, 1.85, 28)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })),
  );
  ascendRing.rotation.x = -Math.PI * 0.5;
  ascendRing.position.set(b.templePortalX, b.floorY + 0.05, b.templePortalZ);
  group.add(ascendRing);

  // Twin Monumental Bronze Pillars Yakhin & Boaz (1 Kings 7:15-22)
  for (const pz of [-429.6, -420.4]) {
    const p = buildOrnateSolomonPillar(14.5, 0.85, bronzeMat, goldMat, trackGeo);
    p.position.set(-325.2, b.floorY, pz);
    group.add(p);
  }

  // 8 Colossal Gilded Cedar Side Columns flanking the Nave
  for (const colX of [-337.0, -347.5, -358.0, -368.5]) {
    for (const colZ of [-434.2, -415.8]) {
      const col = buildOrnateSolomonPillar(hallH - 0.8, 0.68, goldMat, bronzeMat, trackGeo);
      col.position.set(colX, b.floorY, colZ);
      group.add(col);
    }
  }

  // Bronze Sea (Laut Tuangan) — sculpted fluted cauldron basin with shimmering turquoise water
  const seaGrp = new THREE.Group();
  seaGrp.position.set(b.bronzeSeaX, b.floorY, b.bronzeSeaZ);
  const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 20)), marbleCreamMat);
  plinth.position.y = 0.225;
  seaGrp.add(plinth);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 1.0, 8)), bronzeMat);
    leg.position.set(Math.cos(a) * 1.45, 0.82, Math.sin(a) * 1.45);
    seaGrp.add(leg);
  }
  const basinProfile = [
    new THREE.Vector2(0, 1.15),
    new THREE.Vector2(1.45, 1.25),
    new THREE.Vector2(2.45, 1.85),
    new THREE.Vector2(2.85, 2.75),
    new THREE.Vector2(2.68, 2.86),
    new THREE.Vector2(2.25, 2.15),
    new THREE.Vector2(0, 1.9),
  ];
  seaGrp.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(basinProfile, 24)), bronzeMat));
  const seaWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.58, 24)), waterMat);
  seaWater.rotation.x = -Math.PI * 0.5;
  seaWater.position.y = 2.66;
  seaGrp.add(seaWater);
  group.add(seaGrp);

  // 10 Golden Seven-Branched Menorah Lampstands (5 North, 5 South)
  const allFlames: THREE.Mesh[] = [];
  for (const mx of [-332.5, -342.0, -352.5, -361.5, -367.0]) {
    for (const mz of [-432.0, -418.0]) {
      const m = buildGoldenMenorah(goldMat, flameMat, trackGeo);
      m.group.position.set(mx, b.floorY, mz);
      group.add(m.group);
      allFlames.push(...m.flames);
    }
  }

  // Table of Showbread (Meja Roti Sajian) + Golden Incense Altar
  for (const tz of [-428.8, -421.2]) {
    const table = new THREE.Group();
    table.position.set(-351.0, b.floorY, tz);
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.16, 1.5)), goldMat);
    top.position.y = 1.15;
    table.add(top);
    for (const lx of [-1.0, 1.0]) {
      for (const lz of [-0.55, 0.55]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.12, 8)), goldMat);
        leg.position.set(lx, 0.56, lz);
        table.add(leg);
      }
    }
    for (let i = 0; i < 6; i++) {
      const loaf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.1, 10)), marbleCreamMat);
      loaf.position.set(-0.7 + (i % 3) * 0.7, 1.28, i < 3 ? -0.32 : 0.32);
      table.add(loaf);
    }
    group.add(table);
  }
  const altar = new THREE.Group();
  altar.position.set(-362.3, b.floorY, b.cz);
  const altarBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 1.48, 1.45)), goldMat);
  altarBody.position.y = 0.74;
  const altarBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.35, 0.24, 12)), bronzeMat);
  altarBowl.position.y = 1.56;
  altar.add(altarBody, altarBowl);
  group.add(altar);

  // Subtle floating golden incense wisps above the altar
  const incenseWisps: THREE.Mesh[] = [];
  const wispGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const wispMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.38 }));
  for (let i = 0; i < 6; i++) {
    const w = new THREE.Mesh(wispGeo, wispMat);
    w.position.set(-362.3, b.floorY + 1.85 + i * 0.55, b.cz);
    group.add(w);
    incenseWisps.push(w);
  }

  // Elevated West Holy of Holies (Kodesh Hakodashim) dais + Royal Veil + Cherubim + Ark of the Covenant
  const dais = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.5, 0.9, 26.0)), marbleCreamMat);
  dais.position.set(-382.25, b.floorY + 0.45, b.cz);
  group.add(dais);
  for (let s = 0; s < 3; s++) {
    const stp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.26, 22.0)), marbleCreamMat);
    stp.position.set(-372.4 + (2 - s) * 1.15, b.floorY + 0.13 + s * 0.26, b.cz);
    group.add(stp);
  }

  // Parted Royal Veil Curtain (crimson/blue/purple with golden trim)
  const veilL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 13.8)), veilMat);
  veilL.rotation.y = Math.PI * 0.5;
  veilL.position.set(-372.8, b.floorY + 7.6, -432.5);
  const veilR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 13.8)), veilMat);
  veilR.rotation.y = Math.PI * 0.5;
  veilR.position.set(-372.8, b.floorY + 7.6, -417.5);
  const veilTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.9, 21.8)), goldMat);
  veilTop.position.set(-372.8, b.floorY + 14.55, b.cz);
  group.add(veilL, veilR, veilTop);

  // Two Giant Sculpted Golden Cherubim flanking the Ark of the Covenant
  const chN = buildWingedCherub(goldMat, trackGeo, 1.35);
  chN.position.set(-379.5, b.daisY, -431.2);
  chN.rotation.y = Math.PI * 0.25;
  const chS = buildWingedCherub(goldMat, trackGeo, 1.35);
  chS.position.set(-379.5, b.daisY, -418.8);
  chS.rotation.y = Math.PI * 0.75;
  group.add(chN, chS);

  // Ark of the Covenant (Tabut Perjanjian) centerpiece
  const arkGrp = new THREE.Group();
  arkGrp.position.set(-379.4, b.daisY, b.cz);
  const arkBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.55, 3.8)), marbleCreamMat);
  arkBase.position.y = 0.275;
  const arkChest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 1.15, 2.25)), goldMat);
  arkChest.position.y = 1.12;
  const arkLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.58, 0.16, 2.38)), goldMat);
  arkLid.position.y = 1.75;
  arkGrp.add(arkBase, arkChest, arkLid);
  for (const px of [-0.62, 0.62]) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 6)), goldMat);
    pole.rotation.x = Math.PI * 0.5;
    pole.position.set(px, 0.92, 0);
    arkGrp.add(pole);
  }
  // Small twin kneeling angels atop the Mercy Seat
  for (const az of [-0.55, 0.55]) {
    const angel = buildWingedCherub(goldMat, trackGeo, 0.28);
    angel.position.set(0, 1.82, az);
    angel.rotation.y = az < 0 ? 0 : Math.PI;
    arkGrp.add(angel);
  }
  group.add(arkGrp);

  // Radiant halo ring framing the Holy of Holies behind the Ark
  const sanctuaryHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(6.8, 0.22, 8, 36)), goldMat);
  sanctuaryHalo.rotation.y = Math.PI * 0.5;
  sanctuaryHalo.position.set(-389.8, b.daisY + 6.4, b.cz);
  group.add(sanctuaryHalo);

  // 6 High-Resolution Illuminated Bible Story Mural Frames along North & South Gallery Walls
  const texLoader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;
  const storyRings: THREE.Mesh[] = [];
  for (const st of SOLOMON_BIBLE_STORIES) {
    const frameGrp = new THREE.Group();
    frameGrp.position.set(st.wallX, b.floorY + 5.8, st.wallZ);
    frameGrp.rotation.y = st.wallYaw;

    // Ornate gilded double border frame
    const outerFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 6.2, 0.35)), goldMat);
    outerFrame.position.z = -0.18;
    const innerMatBase = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.04,
      emissive: 0x3b2c1a,
      emissiveIntensity: 0.28,
    });
    if (texLoader) {
      const tex = registerTex(texLoader.load(STORY_IMAGE_URLS[st.id]));
      tex.colorSpace = THREE.SRGBColorSpace;
      innerMatBase.map = tex;
    }
    const muralMat = trackMat(innerMatBase);
    const mural = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(9.6, 5.4)), muralMat);
    mural.position.z = 0.02;
    frameGrp.add(outerFrame, mural);
    group.add(frameGrp);

    // Interactive floor pedestal + glowing ring at viewing spot
    const pGrp = new THREE.Group();
    pGrp.position.set(st.spotX, b.floorY, st.spotZ);
    pGrp.rotation.y = st.wallYaw;
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 8)), bronzeMat);
    post.position.y = 0.675;
    const labelTex = registerTex(createStoryPlaqueLabelTex(st.order, st.accentHex));
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.12)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          ...(labelTex ? { map: labelTex } : { color: st.accentHex }),
          roughness: 0.35,
        }),
      ),
    );
    board.position.y = 1.36;
    board.rotation.x = -0.32;
    pGrp.add(post, board);

    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.65, 0.85, 22)),
      trackMat(new THREE.MeshBasicMaterial({ color: st.accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })),
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.06;
    pGrp.add(ring);
    storyRings.push(ring);
    group.add(pGrp);
  }

  // Monumental NE Spiral Pillar Staircase descending to Balai Kisah & Artefak Alkitab (-395m)
  const descendPillar = buildSpiralStairPillar(
    hallH,
    BIBLE_ARCHIVE_BOUNDS.solomonPillarRadius,
    marbleCreamMat,
    bronzeMat,
    goldMat,
    flameMat,
    trackGeo,
    'down',
  );
  descendPillar.group.position.set(
    BIBLE_ARCHIVE_BOUNDS.solomonPillarX,
    b.floorY,
    BIBLE_ARCHIVE_BOUNDS.solomonPillarZ,
  );
  allFlames.push(...descendPillar.flames);
  group.add(descendPillar.group);

  // 5 Period-Accurate Animated Biblical NPCs serving in Bait Allah Zaman Salomo
  const npcMats = createBiblicalNpcMaterials(trackMat);
  const templeNpcs: AnimatedBiblicalNpcRig[] = SOLOMON_TEMPLE_NPCS.map((spec, idx) => {
    const rig = buildBiblicalNpcRig(spec, npcMats, trackGeo, idx);
    group.add(rig.root);
    return rig;
  });

  return {
    group,
    update: (elapsed, active) => {
      group.visible = active;
      if (!active) return;

      // Subtle living temple animations (zero allocations per frame!)
      ascendRing.scale.setScalar(1 + Math.sin(elapsed * 2.5) * 0.08);
      const dpScale = 1 + Math.sin(elapsed * 2.3) * 0.07;
      descendPillar.ring.scale.set(dpScale, dpScale, 1);
      for (let i = 0; i < storyRings.length; i++) {
        const s = 1 + Math.sin(elapsed * 2.6 + i * 0.8) * 0.08;
        storyRings[i].scale.set(s, s, 1);
      }
      for (let i = 0; i < allFlames.length; i++) {
        const flick = 1.2 + Math.sin(elapsed * 8.5 + i * 1.7) * 0.22;
        allFlames[i].scale.set(0.75, flick, 0.75);
      }
      for (let i = 0; i < incenseWisps.length; i++) {
        const p = (elapsed * 0.35 + i / incenseWisps.length) % 1;
        incenseWisps[i].position.y = b.floorY + 1.85 + p * 4.4;
        incenseWisps[i].position.x = -362.3 + Math.sin(elapsed * 1.4 + i) * 0.38;
        incenseWisps[i].scale.setScalar(0.55 + p * 0.85);
      }
      seaWater.rotation.z = elapsed * 0.12;
      sanctuaryHalo.rotation.x = elapsed * 0.08;
      updateBiblicalNpcRigs(templeNpcs, elapsed);
    },
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
