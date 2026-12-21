import * as THREE from 'three';
import {
  getSacredRomanCoastRadiusAtAngle,
  getSacredRomanHeightAndZoneAt,
  HISTORICAL_STATIONS,
  SACRED_ROMAN_ISLAND,
} from './sacredRomanIslands';
import { buildSacredRomanAdditionsRig } from './sacredRomanAdditionsMesh';
import type { PolarDesertIslandRig } from './polarDesertMesh';

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

const _tmpColor = new THREE.Color();

function seededNoise(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createLimestoneBumpTexture(): THREE.CanvasTexture | null {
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
      const strata = Math.sin(y * 0.28 + Math.sin(x * 0.08) * 1.1) * 16;
      const grain = (seededNoise(i, 7.1) - 0.5) * 30;
      const v = Math.max(0, Math.min(255, Math.floor(128 + strata + grain)));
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
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  return tex;
}

function createAshlarMasonryTexture(baseHex: string, mortarHex: string, repeatX = 2, repeatY = 2): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 3;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offX = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 0.92 + seededNoise(r * 13 + c + 10, 3.7) * 0.14;
      const col = new THREE.Color(baseHex).multiplyScalar(shade);
      ctx.fillStyle = `#${col.getHexString()}`;
      ctx.fillRect(c * cw + offX + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createTerracottaRoofTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#9c4529';
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 16) {
    ctx.fillStyle = '#c4633e';
    ctx.fillRect(x + 2, 0, 10, size);
    ctx.fillStyle = '#7c321b';
    ctx.fillRect(x + 12, 0, 4, size);
  }
  for (let y = 0; y < size; y += 24) {
    ctx.fillStyle = 'rgba(60, 20, 10, 0.25)';
    ctx.fillRect(0, y, size, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  return tex;
}

function createPorousSpongeTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#d3a854';
  ctx.fillRect(0, 0, size, size);
  // Draw organic natural Mediterranean sea sponge pore cavities
  for (let i = 0; i < 95; i++) {
    const px = seededNoise(i, 1.3) * size;
    const py = seededNoise(i, 4.9) * size;
    const pr = 2.2 + seededNoise(i, 9.2) * 5.2;
    ctx.fillStyle = i % 3 === 0 ? '#6e4914' : '#8a5d1c';
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * (0.72 + seededNoise(i, 2.5) * 0.45), seededNoise(i, 6.1) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e6c57b';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createWoodGrainTexture(baseHex: string, darkHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = darkHex;
  ctx.lineWidth = 2;
  for (let y = 0; y < size; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(40, y + (seededNoise(y, 1.7) - 0.5) * 5, 88, y + (seededNoise(y, 3.1) - 0.5) * 5, size, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createPlaqueLabelTexture(order: number, accentHex: string): THREE.CanvasTexture | null {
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
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(order), 64, 52);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('TEKAN E', 64, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createScutumShieldTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#8b141b';
  ctx.fillRect(0, 0, 128, 192);
  ctx.strokeStyle = '#d4a644';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 182);

  // Stylized Roman golden wings & lightning bolts radiating from boss
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 24);
  ctx.lineTo(64, 168);
  ctx.stroke();

  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(64, 96);
    ctx.lineTo(64 + dir * 42, 62);
    ctx.moveTo(64, 96);
    ctx.lineTo(64 + dir * 44, 130);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(64 + dir * 28, 96, 18, 10, dir * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(64, 96, 16, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRomanMilestoneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#d9ccb2';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#78684e';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 116, 116);

  ctx.fillStyle = '#3b2f1e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('VIA SACRA', 64, 38);
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('MP · I', 64, 68);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('IVDAEA · ROMA', 64, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createVexillumBannerTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#8b141b';
  ctx.fillRect(0, 0, 128, 160);
  ctx.strokeStyle = '#d4a644';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 112, 144);

  // Subtle laurel wreath ring + SPQR inscription
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 86, 36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPQR', 64, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface RomanGuardRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  cloak: THREE.Mesh;
  baseX: number;
  baseZ: number;
  baseY: number;
  baseYaw: number;
  phase: number;
  patrolMinX?: number;
  patrolMaxX?: number;
  patrolSpeed?: number;
}

function buildRomanGuardRig(
  mats: {
    skin: THREE.Material;
    tunic: THREE.Material;
    steel: THREE.Material;
    brass: THREE.Material;
    leather: THREE.Material;
    wood: THREE.Material;
    shieldFront: THREE.Material;
    crest: THREE.Material;
  },
  isCenturion: boolean,
  trackGeo: TrackGeoFn,
): Omit<RomanGuardRig, 'baseX' | 'baseZ' | 'baseY' | 'baseYaw' | 'phase'> {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Shared lightweight geometries
  const caligaeGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.28));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.056, 0.44, 7));
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.086, 0.072, 0.42, 7));

  const buildLeg = (side: number): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, 0.88, 0);
    const thigh = new THREE.Mesh(thighGeo, mats.skin);
    thigh.position.y = -0.2;
    const greave = new THREE.Mesh(shinGeo, isCenturion ? mats.brass : mats.steel);
    greave.position.y = -0.62;
    // Caligae leather sandal sole bottom sits strictly flush at local y = 0.00!
    const sandal = new THREE.Mesh(caligaeGeo, mats.leather);
    sandal.position.set(0, -0.84, 0.05);
    hip.add(thigh, greave, sandal);
    return hip;
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  bodyPivot.add(legL, legR);

  // Pleated red tunic skirt (pteruges + cloth hem)
  const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.29, 0.46, 10)), mats.tunic);
  skirt.position.y = 0.84;
  bodyPivot.add(skirt);

  // Studded leather cingulum belt apron
  const belt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.235, 0.235, 0.11, 10)), mats.leather);
  belt.position.y = 1.02;
  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.05)), mats.brass);
  buckle.position.set(0, 1.02, 0.225);
  bodyPivot.add(belt, buckle);
  for (let i = -2; i <= 2; i++) {
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.28, 0.025)), mats.leather);
    strip.position.set(i * 0.068, 0.84, 0.22);
    bodyPivot.add(strip);
  }

  // Lorica segmentata steel torso cuirass + banded plates
  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.255, 0.215, 0.56, 10)), mats.steel);
  torso.position.y = 1.32;
  torso.castShadow = true;
  bodyPivot.add(torso);
  for (let b = 0; b < 3; b++) {
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.238 - b * 0.01, 0.018, 5, 12)), mats.brass);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 1.18 + b * 0.14;
    bodyPivot.add(band);
  }

  // Segmented shoulder pauldrons
  const pauldronGeo = trackGeo(new THREE.SphereGeometry(0.155, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6));
  for (const side of [-1, 1]) {
    const pld = new THREE.Mesh(pauldronGeo, isCenturion ? mats.brass : mats.steel);
    pld.position.set(side * 0.26, 1.54, 0);
    pld.rotation.z = side * -0.3;
    bodyPivot.add(pld);
  }

  // Flowing crimson cloak (sagum) down the back
  const cloak = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.92, 0.04)), mats.tunic);
  cloak.position.set(0, 1.14, -0.22);
  cloak.rotation.x = 0.09;
  bodyPivot.add(cloak);

  // Head + Galea Helmet + Cheek Guards + Horsehair Crest
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.66, 0);
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.14, 7)), mats.skin);
  neck.position.y = 0.02;
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 10, 9)), mats.skin);
  head.position.y = 0.17;
  // Subtle nose facing +Z for crisp orientation reading
  const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.06, 0.05)), mats.skin);
  nose.position.set(0, 0.17, 0.16);
  const dome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.188, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    isCenturion ? mats.brass : mats.steel,
  );
  dome.position.y = 0.19;
  const brow = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.185, 0.018, 5, 14)), mats.brass);
  brow.rotation.x = Math.PI * 0.5;
  brow.position.y = 0.21;
  // Neck guard flared at the rear (-Z)
  const neckGuard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.06, 0.16)), isCenturion ? mats.brass : mats.steel);
  neckGuard.position.set(0, 0.14, -0.17);
  neckGuard.rotation.x = 0.35;
  headPivot.add(neck, head, nose, dome, brow, neckGuard);

  // Cheek guards
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.12)), isCenturion ? mats.brass : mats.steel);
    cheek.position.set(side * 0.155, 0.12, 0.05);
    cheek.rotation.y = side * -0.25;
    headPivot.add(cheek);
  }

  // Iconic red horsehair plume crest (transverse for Centurion, longitudinal for Legionary)
  const crestHolder = new THREE.Group();
  crestHolder.position.set(0, 0.42, 0);
  const crestStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.12, 0.08)), mats.brass);
  crestStand.position.y = -0.05;
  const crestArc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.09, 10, 1, false, 0, Math.PI)), mats.crest);
  crestArc.rotation.z = Math.PI * 0.5;
  crestArc.rotation.y = isCenturion ? Math.PI * 0.5 : 0;
  crestArc.scale.set(1.55, 1.0, 1.0);
  crestArc.position.y = 0.04;
  crestHolder.add(crestStand, crestArc);
  headPivot.add(crestHolder);
  bodyPivot.add(headPivot);

  // Left arm holding curved rectangular Scutum shield (+Z face)
  const armL = new THREE.Group();
  armL.position.set(-0.31, 1.5, 0);
  const sleeveL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.24, 7)), mats.tunic);
  sleeveL.position.y = -0.11;
  const forearmL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.055, 0.34, 7)), mats.skin);
  forearmL.position.set(0, -0.34, 0.1);
  forearmL.rotation.x = -0.75;
  const scutumPivot = new THREE.Group();
  scutumPivot.position.set(-0.1, -0.4, 0.24);
  scutumPivot.rotation.y = 0.35;
  const shieldBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 1.04, 0.05)), mats.shieldFront);
  shieldBody.castShadow = true;
  const boss = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), mats.brass);
  boss.scale.set(1, 1, 0.55);
  boss.position.set(0, 0, 0.032);
  scutumPivot.add(shieldBody, boss);
  armL.add(sleeveL, forearmL, scutumPivot);
  bodyPivot.add(armL);

  // Right arm holding tall Pilum spear
  const armR = new THREE.Group();
  armR.position.set(0.31, 1.5, 0);
  const sleeveR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.24, 7)), mats.tunic);
  sleeveR.position.y = -0.11;
  const forearmR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.055, 0.36, 7)), mats.skin);
  forearmR.position.set(0, -0.34, 0.09);
  forearmR.rotation.x = -0.65;
  const spearGrp = new THREE.Group();
  spearGrp.position.set(0.04, -0.35, 0.2);
  spearGrp.rotation.x = 0.06;
  const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.028, 2.5, 6)), mats.wood);
  shaft.position.y = 0.36;
  const ferrule = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.022, 0.14, 6)), mats.brass);
  ferrule.position.y = -0.84;
  const ironNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.024, 0.34, 6)), mats.steel);
  ironNeck.position.y = 1.72;
  const spearHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.24, 4)), mats.steel);
  spearHead.position.y = 1.96;
  spearGrp.add(shaft, ferrule, ironNeck, spearHead);
  armR.add(sleeveR, forearmR, spearGrp);
  bodyPivot.add(armR);

  return { root, bodyPivot, headPivot, legL, legR, armL, armR, cloak };
}

function buildWoodenMarketCart(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  ironMat: THREE.Material,
  amphoraMat: THREE.Material,
  sackMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const cart = new THREE.Group();
  // Spoked wooden wheels (radius 0.52m, centered at y = 0.52m so wheels rest strictly flush at y = 0.00!)
  const wheelRimGeo = trackGeo(new THREE.TorusGeometry(0.5, 0.05, 6, 16));
  const spokeGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.96, 0.045));
  for (const side of [-1, 1]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(side * 0.9, 0.52, 0);
    wGrp.rotation.y = Math.PI * 0.5;
    wGrp.add(new THREE.Mesh(wheelRimGeo, darkWoodMat));
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(spokeGeo, woodMat);
      sp.rotation.z = (s * Math.PI) / 4;
      wGrp.add(sp);
    }
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8)), ironMat);
    hub.rotation.x = Math.PI * 0.5;
    wGrp.add(hub);
    cart.add(wGrp);
  }
  const axle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 8)), darkWoodMat);
  axle.rotation.z = Math.PI * 0.5;
  axle.position.y = 0.52;
  cart.add(axle);

  // Wooden wagon bed & slatted side rails
  const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.14, 2.55)), woodMat);
  bed.position.y = 0.64;
  bed.castShadow = true;
  bed.receiveShadow = true;
  cart.add(bed);
  for (const sx of [-0.74, 0.74]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.54, 2.52)), darkWoodMat);
    rail.position.set(sx, 0.94, 0);
    cart.add(rail);
  }
  const backRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.48, 0.08)), darkWoodMat);
  backRail.position.set(0, 0.92, -1.24);
  cart.add(backRail);

  // Front wooden pull shafts resting on support stand
  for (const sx of [-0.46, 0.46]) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 1.55, 6)), darkWoodMat);
    pole.rotation.x = Math.PI * 0.5 + 0.18;
    pole.position.set(sx, 0.48, 1.92);
    cart.add(pole);
  }
  const stand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.58, 0.1)), darkWoodMat);
  stand.position.set(0, 0.29, 1.05);
  cart.add(stand);

  // Cargo: twin terracotta amphorae + linen grain sacks
  for (const [ax, az] of [
    [-0.36, -0.58],
    [0.36, -0.46],
    [-0.28, 0.35],
  ]) {
    const amp = buildTwinHandledAmphora(0.76, amphoraMat, trackGeo);
    amp.position.set(ax, 0.71, az);
    cart.add(amp);
  }
  const sackGeo = trackGeo(new THREE.DodecahedronGeometry(0.36, 1));
  const sackA = new THREE.Mesh(sackGeo, sackMat);
  sackA.scale.set(1.25, 0.75, 1.05);
  sackA.position.set(0.3, 0.94, 0.45);
  const sackB = new THREE.Mesh(sackGeo, sackMat);
  sackB.scale.set(1.05, 0.65, 1.2);
  sackB.position.set(0.05, 1.28, 0.18);
  cart.add(sackA, sackB);
  return cart;
}

function buildWoodenBarrel(
  woodMat: THREE.Material,
  ironMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const b = new THREE.Group();
  const body = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.3, 0),
          new THREE.Vector2(0.38, 0.44),
          new THREE.Vector2(0.3, 0.88),
          new THREE.Vector2(0, 0.88),
        ],
        12,
      ),
    ),
    woodMat,
  );
  body.castShadow = true;
  b.add(body);
  for (const hy of [0.16, 0.44, 0.72]) {
    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(hy === 0.44 ? 0.375 : 0.335, 0.018, 5, 14)), ironMat);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    b.add(hoop);
  }
  return b;
}

function buildRadialTerrainGeometry(
  rings: number,
  segs: number,
  sampleFn: (ringT: number, ang: number) => {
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

  const center = sampleFn(0, 0);
  positions[0] = center.wx;
  positions[1] = center.y;
  positions[2] = center.wz;
  colors[0] = center.r;
  colors[1] = center.g;
  colors[2] = center.b;
  uvs[0] = 0.5;
  uvs[1] = 0.5;

  for (let ri = 1; ri <= rings; ri++) {
    const ringT = ri / rings;
    for (let si = 0; si < segs; si++) {
      const ang = (si / segs) * Math.PI * 2;
      const vIdx = 1 + (ri - 1) * segs + si;
      const s = sampleFn(ringT, ang);
      positions[vIdx * 3] = s.wx;
      positions[vIdx * 3 + 1] = s.y;
      positions[vIdx * 3 + 2] = s.wz;
      colors[vIdx * 3] = s.r;
      colors[vIdx * 3 + 1] = s.g;
      colors[vIdx * 3 + 2] = s.b;
      uvs[vIdx * 2] = 0.5 + Math.cos(ang) * ringT * 0.5;
      uvs[vIdx * 2 + 1] = 0.5 + Math.sin(ang) * ringT * 0.5;
    }
  }

  for (let si = 0; si < segs; si++) {
    const next = (si + 1) % segs;
    indices.push(0, 1 + next, 1 + si);
  }
  for (let ri = 1; ri < rings; ri++) {
    const baseA = 1 + (ri - 1) * segs;
    const baseB = 1 + ri * segs;
    for (let si = 0; si < segs; si++) {
      const next = (si + 1) % segs;
      indices.push(baseA + si, baseA + next, baseB + next);
      indices.push(baseA + si, baseB + next, baseB + si);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildFlutedColumn(
  height: number,
  radius: number,
  mat: THREE.Material,
  capMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const col = new THREE.Group();
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.46, 0),
    new THREE.Vector2(radius * 1.4, 0.2),
    new THREE.Vector2(radius * 1.12, 0.4),
    new THREE.Vector2(radius * 0.96, height - 0.52),
    new THREE.Vector2(radius * 1.28, height - 0.24),
    new THREE.Vector2(radius * 1.48, height),
    new THREE.Vector2(0, height),
  ];
  const shaft = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(profile, 14)), mat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  col.add(shaft);

  // Carved square plinth & abacus cap for crisp Roman/Judean masonry silhouette
  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(radius * 3.1, 0.16, radius * 3.1)), capMat);
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  const abacus = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(radius * 3.15, 0.18, radius * 3.15)), capMat);
  abacus.position.y = height - 0.04;
  col.add(plinth, abacus);
  return col;
}

function buildOliveTree(
  scale: number,
  barkMat: THREE.Material,
  leafMatA: THREE.Material,
  leafMatB: THREE.Material,
  trackGeo: TrackGeoFn,
  seed: number,
): THREE.Group {
  const tree = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(Math.sin(seed) * 0.28, 1.1, Math.cos(seed) * 0.22),
    new THREE.Vector3(-Math.cos(seed) * 0.34, 2.25, Math.sin(seed) * 0.28),
    new THREE.Vector3(Math.sin(seed * 1.7) * 0.2, 3.05, -0.1),
  ]);
  const trunk = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 9, 0.25, 7, false)), barkMat);
  trunk.castShadow = true;
  tree.add(trunk);

  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(1.12, 1));
  const puffs: Array<[number, number, number, number, number]> = [
    [0, 3.4, 0, 1.35, 0.72],
    [-1.12, 3.0, 0.45, 0.94, 0.62],
    [1.04, 3.1, -0.48, 0.98, 0.6],
    [0.24, 3.7, 0.74, 0.85, 0.56],
    [-0.5, 3.65, -0.76, 0.86, 0.58],
  ];
  for (let i = 0; i < puffs.length; i++) {
    const [px, py, pz, sx, sy] = puffs[i];
    const puff = new THREE.Mesh(canopyGeo, i % 2 === 0 ? leafMatA : leafMatB);
    puff.position.set(px, py, pz);
    puff.scale.set(sx, sy, sx * 0.9);
    puff.rotation.set(i * 0.4, seed + i, 0.15);
    if (i === 0) puff.castShadow = true;
    tree.add(puff);
  }
  tree.scale.setScalar(scale);
  return tree;
}

function buildCypressTree(
  height: number,
  barkMat: THREE.Material,
  cypressMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 1.1, 7)), barkMat);
  trunk.position.y = 0.55;
  tree.add(trunk);

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0.8),
    new THREE.Vector2(0.74, 1.4),
    new THREE.Vector2(0.86, height * 0.35),
    new THREE.Vector2(0.68, height * 0.68),
    new THREE.Vector2(0.28, height * 0.92),
    new THREE.Vector2(0, height),
  ];
  const crown = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 10)), cypressMat);
  crown.castShadow = true;
  tree.add(crown);
  return tree;
}

function buildTwinHandledAmphora(
  scale: number,
  mat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const grp = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0),
    new THREE.Vector2(0.14, 0.04),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.34, 0.54),
    new THREE.Vector2(0.24, 0.78),
    new THREE.Vector2(0.12, 0.92),
    new THREE.Vector2(0.19, 1.07),
    new THREE.Vector2(0.13, 1.07),
  ];
  const body = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(pts, 12)), mat);
  body.castShadow = true;
  grp.add(body);

  // Curved twin handles
  for (const side of [-1, 1]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.96, 0),
      new THREE.Vector3(side * 0.34, 0.94, 0),
      new THREE.Vector3(side * 0.36, 0.68, 0),
      new THREE.Vector3(side * 0.29, 0.58, 0),
    ]);
    const handle = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hCurve, 7, 0.032, 6, false)), mat);
    grp.add(handle);
  }
  grp.scale.setScalar(scale);
  return grp;
}

function buildRomanArch(
  spanWidth: number,
  height: number,
  depth: number,
  mat: THREE.Material,
  trimMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const grp = new THREE.Group();
  const hw = spanWidth * 0.5;
  const wallH = height * 0.58;
  const innerR = Math.max(0.8, hw * 0.62);
  const outerR = hw;

  const shape = new THREE.Shape();
  shape.moveTo(-outerR, 0);
  shape.lineTo(-innerR, 0);
  shape.lineTo(-innerR, wallH);
  shape.absarc(0, wallH, innerR, Math.PI, 0, true);
  shape.lineTo(innerR, 0);
  shape.lineTo(outerR, 0);
  shape.lineTo(outerR, height);
  shape.lineTo(-outerR, height);
  shape.closePath();

  const geo = trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  geo.translate(0, 0, -depth * 0.5);
  const archMesh = new THREE.Mesh(geo, mat);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  grp.add(archMesh);

  // Carved Roman cornice cap & central keystone accent
  const cornice = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(spanWidth + 0.36, 0.24, depth + 0.28)),
    trimMat,
  );
  cornice.position.y = height + 0.08;
  const keystone = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.62, depth + 0.24)),
    trimMat,
  );
  keystone.position.set(0, wallH + innerR + 0.14, 0);
  grp.add(cornice, keystone);
  return grp;
}

/**
 * Builds upgraded Pulau Ziarah & Sejarah Romawi (Perjalanan Yesus & Roman Tersorium).
 * Optimized with shared procedural masonry/wood/sponge textures and disabled terrain castShadow.
 */
export function buildSacredRomanIslandRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): PolarDesertIslandRig {
  const group = new THREE.Group();
  const isl = SACRED_ROMAN_ISLAND;

  const disposableTextures: THREE.CanvasTexture[] = [];
  const registerTex = (t: THREE.CanvasTexture | null): THREE.CanvasTexture | null => {
    if (t) disposableTextures.push(t);
    return t;
  };

  const limestoneBump = registerTex(createLimestoneBumpTexture());
  const ashlarCreamTex = registerTex(createAshlarMasonryTexture('#efe6d2', '#b8ab92', 2, 2));
  const ashlarWarmTex = registerTex(createAshlarMasonryTexture('#ccba9b', '#938368', 2, 2));
  const terracottaTileTex = registerTex(createTerracottaRoofTexture());
  const woodGrainTex = registerTex(createWoodGrainTexture('#6e4829', '#4a2d17'));
  const spongePorousTex = registerTex(createPorousSpongeTexture());

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.02,
      ...(limestoneBump ? { bumpMap: limestoneBump, bumpScale: 0.12 } : {}),
    }),
  );

  // Use includePlatforms = false so grass sits flush UNDER the stone podiums (zero z-fighting)
  const terrainGeo = trackGeo(
    buildRadialTerrainGeometry(48, 80, (ringT, ang) => {
      const coastR = getSacredRomanCoastRadiusAtAngle(ang);
      const r = ringT * (coastR + 4.4);
      const wx = isl.cx + Math.cos(ang) * r;
      const wz = isl.cz + Math.sin(ang) * r;
      const hit = getSacredRomanHeightAndZoneAt(wx, wz, undefined, false, false);

      if (hit.y < -0.05) {
        _tmpColor.setHex(0xc8af7e);
      } else if (hit.zone === 'jordan_water') {
        _tmpColor.setHex(0x189eb5);
      } else if (hit.zone === 'jordan_pool') {
        _tmpColor.setHex(0x7c9858);
      } else if (hit.zone === 'roman_tersorium') {
        _tmpColor.setHex(0xdccfb8);
      } else if (hit.zone === 'perjamuan' || hit.zone === 'betlehem' || hit.zone === 'makam_kosong') {
        _tmpColor.setHex(0xd5c7ad);
      } else if (hit.zone === 'golgota') {
        _tmpColor.setHex(hit.y > 7.5 ? 0xbcae98 : 0x978971);
      } else if (hit.zone === 'beach') {
        _tmpColor.setHex(0xe4cda0);
      } else {
        _tmpColor.setHex(0x768d4f);
      }
      return { wx, wz, y: hit.y, r: _tmpColor.r, g: _tmpColor.g, b: _tmpColor.b };
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  // Disable terrain self-shadow casting for major framerate gain on software & integrated GPUs
  terrainMesh.castShadow = false;
  group.add(terrainMesh);

  // Shared textured architectural materials
  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(ashlarCreamTex ? { map: ashlarCreamTex } : { color: 0xebe2cf }),
      roughness: 0.78,
      metalness: 0.03,
    }),
  );
  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8d9bf, roughness: 0.44, metalness: 0.06 }),
  );
  const warmStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(ashlarWarmTex ? { map: ashlarWarmTex } : { color: 0xc4b397 }),
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const terracottaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(terracottaTileTex ? { map: terracottaTileTex } : { color: 0xb95c3c }),
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const amphoraMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc06340, roughness: 0.68, metalness: 0.04 }),
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(woodGrainTex ? { map: woodGrainTex } : { color: 0x5d3d24 }),
      roughness: 0.82,
      metalness: 0.03,
    }),
  );
  const oliveBarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x62503b, roughness: 0.92 }),
  );
  const oliveLeafA = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b8750, roughness: 0.82 }),
  );
  const oliveLeafB = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x506c3f, roughness: 0.84 }),
  );
  const cypressLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a4f32, roughness: 0.85 }),
  );
  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b7035, roughness: 0.36, metalness: 0.25 }),
  );
  const hempRopeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb89c6a, roughness: 0.95 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.25,
    }),
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.22,
    }),
  );
  const linenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.85, side: THREE.DoubleSide }),
  );
  const spongeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(spongePorousTex ? { map: spongePorousTex } : { color: 0xc9a050 }),
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const darkRecessMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e1915, roughness: 0.95 }),
  );
  const romanWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.24,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.86,
    }),
  );
  const redMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8f3439, roughness: 0.36, metalness: 0.1 }),
  );

  // 1. East Limestone Pier (-299..-279, -428.5..-421.5)
  const pierLen = isl.pier.maxX - isl.pier.minX;
  const pierW = isl.pier.maxZ - isl.pier.minZ;
  const pierCx = (isl.pier.minX + isl.pier.maxX) * 0.5;
  const pierCz = (isl.pier.minZ + isl.pier.maxZ) * 0.5;
  const pierDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(pierLen, 0.34, pierW)),
    limestoneMat,
  );
  pierDeck.position.set(pierCx, isl.pier.y - 0.17, pierCz);
  pierDeck.receiveShadow = true;
  group.add(pierDeck);

  const pylonGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 2.35, 10));
  const lanternBowlGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.25, 0.12),
        new THREE.Vector2(0.32, 0.34),
        new THREE.Vector2(0.18, 0.42),
      ],
      10,
    ),
  );
  for (const px of [isl.pier.minX + 1.2, pierCx, isl.pier.maxX - 1.2]) {
    for (const pz of [isl.pier.minZ + 0.45, isl.pier.maxZ - 0.45]) {
      const pylon = new THREE.Mesh(pylonGeo, travertineMat);
      pylon.position.set(px, isl.pier.y - 0.1, pz);
      group.add(pylon);
      if (px !== pierCx) {
        const bowl = new THREE.Mesh(lanternBowlGeo, bronzeMat);
        bowl.position.set(px, isl.pier.y + 1.05, pz);
        const flame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), warmGlowMat);
        flame.position.set(px, isl.pier.y + 1.5, pz);
        group.add(bowl, flame);
      }
    }
  }

  // Flagstone Via Sacra (flush terrain-aligned Roman pavers)
  const stepStoneGeo = trackGeo(new THREE.CylinderGeometry(1.08, 1.18, 0.36, 8));
  const addSteppingPath = (x0: number, z0: number, x1: number, z1: number, count: number) => {
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const sx = x0 + (x1 - x0) * t;
      const sz = z0 + (z1 - z0) * t;
      const sy = getSacredRomanHeightAndZoneAt(sx, sz, undefined, false, false).y;
      if (sy < 0.3) continue;
      // Skip stones directly under raised podiums so they stop cleanly at the stairs
      if (Math.hypot(sx - isl.perjamuanPos.x, sz - isl.perjamuanPos.z) < 7.2) continue;
      if (Math.hypot(sx - isl.tersoriumPos.x, sz - isl.tersoriumPos.z) < 8.1) continue;
      const gx =
        getSacredRomanHeightAndZoneAt(sx + 0.9, sz, undefined, false, false).y -
        getSacredRomanHeightAndZoneAt(sx - 0.9, sz, undefined, false, false).y;
      const gz =
        getSacredRomanHeightAndZoneAt(sx, sz + 0.9, undefined, false, false).y -
        getSacredRomanHeightAndZoneAt(sx, sz - 0.9, undefined, false, false).y;
      const st = new THREE.Mesh(stepStoneGeo, travertineMat);
      st.position.set(sx, sy - 0.14, sz);
      st.scale.set(1.0 + (i % 2) * 0.14, 1, 0.86 + ((i + 1) % 2) * 0.16);
      st.rotation.order = 'ZXY';
      st.rotation.set(-Math.atan2(gz, 1.8) * 0.82, 0, Math.atan2(gx, 1.8) * 0.82);
      st.receiveShadow = true;
      group.add(st);
    }
  };
  addSteppingPath(-299, -425, -346, -425, 16);
  addSteppingPath(-347, -425, -332, -403, 9);
  addSteppingPath(-362, -425, -384, -418, 9);
  addSteppingPath(-356, -432, -372, -446, 8);
  addSteppingPath(-352, -432, -341, -445, 7);
  addSteppingPath(-366, -425, -376, -395, 11);

  // 2. STATION 1: Kelahiran di Betlehem (Multi-Arch Ashlar Grotto + Timber Rafters + Manger + Star)
  const bPos = isl.betlehemPos;
  const bY = getSacredRomanHeightAndZoneAt(bPos.x, bPos.z, undefined, false, false).y;
  const betlehemGrp = new THREE.Group();
  betlehemGrp.position.set(bPos.x, bY, bPos.z);

  const grottoBack = buildRomanArch(8.2, 5.4, 1.5, warmStoneMat, limestoneMat, trackGeo);
  grottoBack.rotation.y = Math.PI * 0.5;
  grottoBack.position.set(-3.2, 0, 0);
  betlehemGrp.add(grottoBack);

  // Side carved pilasters & recessed warm sanctuary glow
  for (const sz of [-3.6, 3.6]) {
    const pil = buildFlutedColumn(4.8, 0.28, limestoneMat, travertineMat, trackGeo);
    pil.position.set(0.2, 0, sz);
    betlehemGrp.add(pil);
    const brazier = new THREE.Mesh(lanternBowlGeo, bronzeMat);
    brazier.position.set(1.25, 0.8, sz * 0.72);
    const bStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.82, 7)), bronzeMat);
    bStand.position.set(1.25, 0.4, sz * 0.72);
    const bFlame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), warmGlowMat);
    bFlame.position.set(1.25, 1.24, sz * 0.72);
    betlehemGrp.add(bStand, brazier, bFlame);
  }

  const roofVaultGeo = trackGeo(new THREE.CylinderGeometry(3.9, 3.9, 5.4, 14, 1, false, 0, Math.PI));
  roofVaultGeo.rotateZ(Math.PI * 0.5);
  const grottoRoof = new THREE.Mesh(roofVaultGeo, limestoneMat);
  grottoRoof.position.set(-1.1, 2.35, 0);
  grottoRoof.scale.set(0.88, 0.74, 1.12);
  grottoRoof.castShadow = true;
  betlehemGrp.add(grottoRoof);

  // Exposed wooden ceiling beams across courtyard opening
  for (const bz of [-2.4, 0, 2.4]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.18, 0.2)), darkWoodMat);
    beam.position.set(-0.75, 4.3, bz);
    betlehemGrp.add(beam);
  }

  // Sculpted wooden X-leg manger filled with glowing golden hay
  for (const lz of [-0.75, 0.75]) {
    const legA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.12, 6)), darkWoodMat);
    legA.position.set(0, 0.46, lz);
    legA.rotation.x = 0.48;
    const legB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.12, 6)), darkWoodMat);
    legB.position.set(0, 0.46, lz);
    legB.rotation.x = -0.48;
    betlehemGrp.add(legA, legB);
  }
  const troughGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.35, 1.72, 6, 1, false, 0, Math.PI));
  troughGeo.rotateX(Math.PI * 0.5);
  troughGeo.rotateZ(Math.PI);
  const trough = new THREE.Mesh(troughGeo, darkWoodMat);
  trough.position.set(0, 0.9, 0);
  const hayGlow = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.42, 0)), warmGlowMat);
  hayGlow.position.set(0, 0.88, 0);
  hayGlow.scale.set(0.95, 0.45, 1.75);
  betlehemGrp.add(trough, hayGlow);

  // Rotating 8-point Star of Bethlehem + radiant halo ring
  const starPivot = new THREE.Group();
  starPivot.position.set(-1.3, 6.45, 0);
  const starPointGeo = trackGeo(new THREE.ConeGeometry(0.24, 1.5, 4));
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(starPointGeo, goldMat);
    const ang = (i / 8) * Math.PI * 2;
    sp.rotation.z = ang;
    sp.position.set(-Math.sin(ang) * 0.56, Math.cos(ang) * 0.56, 0);
    starPivot.add(sp);
  }
  const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.05, 8, 24)), warmGlowMat);
  starPivot.add(halo);
  betlehemGrp.add(starPivot);
  group.add(betlehemGrp);

  // 3. STATION 2: Sungai Yordan & Danau Galilea (Stone Spring Arch + Galilean Fishing Boat + Reeds)
  const jPos = isl.jordanPoolPos;
  const jordanRipples: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const waterGeo = trackGeo(new THREE.CircleGeometry(jPos.radius - 0.5, 32));
  waterGeo.rotateX(-Math.PI * 0.5);
  const jordanWater = new THREE.Mesh(waterGeo, romanWaterMat);
  jordanWater.position.set(jPos.x, jPos.waterY + 0.03, jPos.z);
  jordanWater.scale.set(1.05, 1, 0.92);
  group.add(jordanWater);

  // Stone spring arch pouring water into the northern shore of Jordan/Galilea
  const springArch = buildRomanArch(4.2, 3.1, 0.9, warmStoneMat, limestoneMat, trackGeo);
  springArch.position.set(jPos.x, jPos.waterY - 0.05, jPos.z - (jPos.radius - 1.2));
  group.add(springArch);
  const springStream = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 1.9, 8)),
    romanWaterMat,
  );
  springStream.position.set(jPos.x, jPos.waterY + 0.85, jPos.z - (jPos.radius - 1.9));
  springStream.rotation.x = 0.25;
  group.add(springStream);

  // Shoreline limestone boulders & papyrus reed clusters
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.85, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const rx = jPos.x + Math.cos(a) * (jPos.radius - 0.3) * 1.05;
    const rz = jPos.z + Math.sin(a) * (jPos.radius - 0.3) * 0.92;
    const rock = new THREE.Mesh(rockGeo, warmStoneMat);
    rock.position.set(rx, jPos.waterY + 0.12, rz);
    rock.scale.set(1.1, 0.55 + (i % 3) * 0.15, 0.9);
    rock.rotation.y = i * 1.2;
    group.add(rock);
    if (i % 2 === 0) {
      for (let rd = 0; rd < 3; rd++) {
        const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 1.5, 5)), oliveLeafB);
        stalk.position.set(rx + (rd - 1) * 0.22, jPos.waterY + 0.85, rz + 0.2);
        stalk.rotation.z = (rd - 1) * 0.12;
        group.add(stalk);
      }
    }
  }

  for (let r = 0; r < 2; r++) {
    const rip = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.1 + r * 2.1, 1.26 + r * 2.1, 24)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, side: THREE.DoubleSide })),
    );
    rip.rotation.x = -Math.PI * 0.5;
    rip.position.set(jPos.x - 1.2, jPos.waterY + 0.06, jPos.z);
    group.add(rip);
    jordanRipples.push({ mesh: rip, phase: r * 0.5 });
  }

  // Detailed Galilean wooden fishing boat (curved keel, raised prow/stern, gunwales, benches, angled sail)
  const boatPivot = new THREE.Group();
  boatPivot.position.set(jPos.x + 1.6, jPos.waterY + 0.08, jPos.z - 0.6);
  boatPivot.rotation.y = 0.55;
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.5, 0.28);
  hullShape.quadraticCurveTo(-1.8, -0.52, 0, -0.55);
  hullShape.quadraticCurveTo(1.8, -0.52, 2.5, 0.28);
  hullShape.lineTo(2.75, 0.92);
  hullShape.lineTo(2.15, 0.62);
  hullShape.lineTo(-2.15, 0.62);
  hullShape.lineTo(-2.75, 0.92);
  hullShape.closePath();
  const hullGeo = trackGeo(
    new THREE.ExtrudeGeometry(hullShape, { depth: 1.56, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06 }),
  );
  hullGeo.translate(0, 0, -0.78);
  boatPivot.add(new THREE.Mesh(hullGeo, darkWoodMat));
  // Visible warm wooden deck floor & side gunwale rails
  const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.08, 1.38)), travertineMat);
  deck.position.set(0, 0.64, 0);
  boatPivot.add(deck);
  for (const gz of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.45, 0.14, 0.12)), darkWoodMat);
    rail.position.set(0, 0.72, gz);
    boatPivot.add(rail);
  }
  for (const bx of [-1.05, 0.0, 1.05]) {
    const thwart = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.1, 1.56)), darkWoodMat);
    thwart.position.set(bx, 0.78, 0);
    boatPivot.add(thwart);
  }
  const oar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 2.6, 6)), oliveBarkMat);
  oar.rotation.x = 1.25;
  oar.position.set(-0.35, 0.88, 0.88);
  const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.085, 3.25, 7)), oliveBarkMat);
  mast.position.set(0, 2.15, 0);
  const yard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6)), oliveBarkMat);
  yard.rotation.x = Math.PI * 0.5;
  yard.position.set(0.06, 3.22, 0);
  const sail = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.15, 2.0)), linenMat);
  sail.position.set(0.18, 2.22, 0);
  sail.rotation.y = Math.PI * 0.5;
  boatPivot.add(oar, mast, yard, sail);
  group.add(boatPivot);

  // 4. STATION 3: Taman Zaitun / Khotbah di Bukit (base terrace y = 2.85, dais top = 3.27 matching physics!)
  const zPos = isl.zaitunPos;
  const zBaseY = getSacredRomanHeightAndZoneAt(zPos.x, zPos.z, undefined, false, false).y;
  const zaitunGrp = new THREE.Group();
  zaitunGrp.position.set(zPos.x, zBaseY, zPos.z);
  for (let tier = 0; tier < 2; tier++) {
    const r = 4.6 + tier * 2.05;
    const benchGeo = trackGeo(new THREE.TorusGeometry(r, 0.36, 7, 18, Math.PI * 1.15));
    const bench = new THREE.Mesh(benchGeo, limestoneMat);
    bench.rotation.x = Math.PI * 0.5;
    bench.rotation.z = Math.PI * 0.42;
    bench.position.y = 0.36 + tier * 0.48;
    bench.receiveShadow = true;
    zaitunGrp.add(bench);
  }
  const speakerStone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.98, 1.18, 0.42, 12)),
    travertineMat,
  );
  speakerStone.position.set(0, 0.21, 0);
  speakerStone.receiveShadow = true;
  zaitunGrp.add(speakerStone);
  group.add(zaitunGrp);

  // 5. STATION 4: Ruang Atas / Perjamuan Terakhir (base y = 2.05, floor top = 2.35 matching physics!)
  const pPos = isl.perjamuanPos;
  const pBaseY = 2.05;
  const cenacle = new THREE.Group();
  cenacle.position.set(pPos.x, pBaseY, pPos.z);

  const cenFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(7.2, 7.65, 0.3, 16)),
    travertineMat,
  );
  cenFloor.position.y = 0.15;
  cenFloor.receiveShadow = true;
  cenacle.add(cenFloor);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = buildFlutedColumn(4.85, 0.3, limestoneMat, travertineMat, trackGeo);
    col.position.set(Math.cos(ang) * 5.8, 0.3, Math.sin(ang) * 5.8);
    cenacle.add(col);
  }
  const ringBeam = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(5.8, 0.34, 8, 24)), limestoneMat);
  ringBeam.rotation.x = Math.PI * 0.5;
  ringBeam.position.y = 5.15;
  cenacle.add(ringBeam);

  // Terracotta tiled dome + golden lantern finial
  const domeRoof = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(6.15, 0),
          new THREE.Vector2(5.25, 0.95),
          new THREE.Vector2(3.15, 1.95),
          new THREE.Vector2(0.55, 2.42),
          new THREE.Vector2(0, 2.52),
        ],
        18,
      ),
    ),
    terracottaMat,
  );
  domeRoof.position.y = 5.3;
  domeRoof.castShadow = true;
  cenacle.add(domeRoof);
  const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.4, 0)), goldMat);
  finial.position.y = 8.15;
  cenacle.add(finial);

  // Warm hanging pendant oil lamps above banquet table
  for (const lx of [-2.0, 0, 2.0]) {
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 5)), bronzeMat);
    chain.position.set(lx, 4.45, 0);
    const lamp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), warmGlowMat);
    lamp.position.set(lx, 3.68, 0);
    cenacle.add(chain, lamp);
  }

  // Long wooden Last Supper banquet table + linen + chalice + loaves + terracotta wine jugs + benches
  const tableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.18, 1.55)), darkWoodMat);
  tableTop.position.set(0, 1.12, 0);
  const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 0.07, 1.62)), linenMat);
  cloth.position.set(0, 1.22, 0);
  cenacle.add(tableTop, cloth);
  for (const tx of [-2.4, 2.4]) {
    const ped = buildFlutedColumn(0.78, 0.17, darkWoodMat, travertineMat, trackGeo);
    ped.position.set(tx, 0.3, 0);
    cenacle.add(ped);
  }
  for (const bz of [-1.22, 1.22]) {
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.12, 0.42)), darkWoodMat);
    seat.position.set(0, 0.72, bz);
    cenacle.add(seat);
  }
  const chalice = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.14, 0.04),
          new THREE.Vector2(0.05, 0.22),
          new THREE.Vector2(0.17, 0.46),
          new THREE.Vector2(0.12, 0.48),
        ],
        12,
      ),
    ),
    goldMat,
  );
  chalice.position.set(0, 1.26, 0);
  cenacle.add(chalice);
  for (const lx of [-1.15, 1.15]) {
    const loaf = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 1)), warmStoneMat);
    loaf.position.set(lx, 1.32, 0.1);
    loaf.scale.set(1.2, 0.55, 0.9);
    cenacle.add(loaf);
  }
  for (const jx of [-2.15, 2.15]) {
    const jug = buildTwinHandledAmphora(0.46, amphoraMat, trackGeo);
    jug.position.set(jx, 1.25, -0.2);
    cenacle.add(jug);
  }
  group.add(cenacle);

  // 6. STATION 5: Bukit Golgota & Tiga Salib di Puncak
  const gPos = isl.golgotaPos;
  const gY = getSacredRomanHeightAndZoneAt(gPos.x, gPos.z, undefined, false, false).y;
  const golgotaGrp = new THREE.Group();
  golgotaGrp.position.set(gPos.x, gY, gPos.z);
  const crossSpecs: Array<[number, number, number, number]> = [
    [0, 0, 0, 1.2],
    [0, 0, -3.25, 0.9],
    [0, 0, 3.25, 0.9],
  ];
  for (const [cx, cy, cz, sc] of crossSpecs) {
    const cGrp = new THREE.Group();
    cGrp.position.set(cx, cy, cz);
    const vBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 6.3, 0.36)), darkWoodMat);
    vBeam.position.y = 3.05;
    vBeam.castShadow = true;
    const hBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.44, 3.5)), darkWoodMat);
    hBeam.position.y = 4.7;
    hBeam.castShadow = true;
    const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.56, 0.44)), bronzeMat);
    brace.position.y = 4.7;
    const baseStone = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.76, 0)), warmStoneMat);
    baseStone.scale.set(1.2, 0.55, 1.2);
    baseStone.position.y = 0.22;
    cGrp.add(vBeam, hBeam, brace, baseStone);
    cGrp.scale.setScalar(sc);
    golgotaGrp.add(cGrp);
  }
  group.add(golgotaGrp);

  // 7. STATION 6: Makam Kosong & Taman Kebangkitan (Walkable Hill Cave + Burial Ledge + Subterranean Stairs to Solomon's Temple)
  const mPos = isl.makamPos;
  const mY = getSacredRomanHeightAndZoneAt(mPos.x, mPos.z, undefined, false, false).y;
  const makamGrp = new THREE.Group();
  makamGrp.position.set(mPos.x, mY, mPos.z);

  // Natural un-tiled Judean cave rock materials so the tomb feels genuinely carved into a hillside
  const naturalCaveRockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x938269,
      roughness: 0.95,
      metalness: 0.0,
      ...(limestoneBump ? { bumpMap: limestoneBump, bumpScale: 0.22 } : {}),
    }),
  );
  const caveInteriorRockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x675743,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
  );
  const stairDarkVoidMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x160f08 }),
  );

  // Carved stone cave entrance arch facing EAST (+X) — wide open so player walks straight inside!
  const tombFacade = buildRomanArch(7.6, 5.2, 1.35, naturalCaveRockMat, limestoneMat, trackGeo);
  tombFacade.rotation.y = Math.PI * 0.5;
  tombFacade.position.set(-1.75, 0, 0);
  makamGrp.add(tombFacade);

  // Interior cave stone floor slab (flush at local y = 0 -> world y = 2.35!)
  const caveFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.24, 6.8)), travertineMat);
  caveFloor.position.set(-4.45, -0.1, 0);
  caveFloor.receiveShadow = true;
  makamGrp.add(caveFloor);

  // Hollow carved limestone cave enclosure walls + arched rock ceiling (strictly open toward EAST doorway!)
  const caveBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 4.9, 7.8)), caveInteriorRockMat);
  caveBack.position.set(-7.25, 2.45, 0);
  const caveNorth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 4.6, 0.9)), caveInteriorRockMat);
  caveNorth.position.set(-4.35, 2.3, -3.75);
  const caveSouth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 4.6, 0.9)), caveInteriorRockMat);
  caveSouth.position.set(-4.35, 2.3, 3.75);
  const caveRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.9, 3.9, 6.1, 14, 1, false, 0, Math.PI)), caveInteriorRockMat);
  caveRoof.rotation.z = Math.PI * 0.5;
  caveRoof.position.set(-4.4, 3.55, 0);
  caveRoof.scale.set(0.95, 0.58, 1.05);
  makamGrp.add(caveBack, caveNorth, caveSouth, caveRoof);

  // Organic layered Judean limestone hillside mounds & grassy crest strictly OUTSIDE the cave walls (zero poking inside!)
  const moundSpecs: Array<[number, number, number, number, number, number, number]> = [
    [-10.4, 2.5, -3.2, 2.1, 2.8, 2.3, 0.3],
    [-10.5, 2.6, 3.0, 2.2, 2.7, 2.2, 1.1],
    [-5.9, 6.75, 0.0, 3.5, 1.25, 3.9, 0.6],
    [-3.7, 6.65, -2.5, 1.9, 0.95, 1.9, 1.8],
    [-3.8, 6.65, 2.6, 1.9, 0.95, 2.0, 2.4],
    [-5.6, 2.2, -6.2, 2.0, 2.3, 1.7, 0.7],
    [-5.6, 2.2, 6.2, 2.0, 2.3, 1.7, 1.5],
    [-11.2, 4.1, 0.0, 2.2, 3.2, 4.2, 0.9],
  ];
  const moundGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 1));
  for (let i = 0; i < moundSpecs.length; i++) {
    const [bx, by, bz, sx, sy, sz, rot] = moundSpecs[i];
    const bld = new THREE.Mesh(moundGeo, i >= 2 && i <= 4 ? oliveLeafB : naturalCaveRockMat);
    bld.position.set(bx, by, bz);
    bld.scale.set(sx, sy, sz);
    bld.rotation.set(rot * 0.4, rot, rot * 0.2);
    makamGrp.add(bld);
  }

  // Draped olive vines framing upper arch lintel
  for (let i = 0; i < 6; i++) {
    const vine = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.45, 0)), i % 2 === 0 ? oliveLeafA : oliveLeafB);
    vine.position.set(-1.15, 4.95 - Math.abs(i - 2.5) * 0.14, -2.5 + i * 1.0);
    vine.scale.set(0.8, 0.6, 1.1);
    makamGrp.add(vine);
  }

  // Authentic 1st-Century Rock-Cut Burial Bench (Arcosolium / Kokh shelf) along north interior wall
  const benchBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.3, 0.86, 1.32)), naturalCaveRockMat);
  benchBase.position.set(-4.35, 0.43, -2.58);
  const benchLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.42, 0.12, 1.42)), travertineMat);
  benchLip.position.set(-4.35, 0.88, -2.55);
  makamGrp.add(benchBase, benchLip);
  // Carved recessed rock arch canopy above burial ledge
  const alcoveArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.55, 0.22, 8, 18, Math.PI)), travertineMat);
  alcoveArch.position.set(-4.35, 1.35, -3.12);
  makamGrp.add(alcoveArch);

  // Neatly folded white linen shroud + rolled head napkin (sudarium) + pillow ridge
  const pillowLedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.14, 0.92)), travertineMat);
  pillowLedge.position.set(-5.65, 1.0, -2.58);
  const linenFold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.16, 0.68)), linenMat);
  linenFold.position.set(-4.05, 1.02, -2.55);
  linenFold.rotation.y = 0.08;
  const linenTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.12, 0.56)), linenMat);
  linenTop.position.set(-4.1, 1.14, -2.55);
  linenTop.rotation.y = -0.1;
  const sudarium = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.48, 10)), linenMat);
  sudarium.rotation.x = Math.PI * 0.5;
  sudarium.position.set(-5.45, 1.16, -2.56);
  // Small glowing clay oil lamp & alabaster spice jar
  const lampDish = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 0.1, 10)), amphoraMat);
  lampDish.position.set(-3.1, 0.99, -2.25);
  const lampFlame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.085, 0)), warmGlowMat);
  lampFlame.position.set(-3.1, 1.12, -2.25);
  const spiceJar = buildTwinHandledAmphora(0.32, travertineMat, trackGeo);
  spiceJar.position.set(-3.2, 0.94, -2.75);
  makamGrp.add(pillowLedge, linenFold, linenTop, sudarium, lampDish, lampFlame, spiceJar);

  // Subtle descending Stone Staircase Portal carved into South-West cave alcove -> Bait Allah Zaman Salomo
  const stairX = -4.4;
  const stairZ = 2.35;
  const stairPortalArch = buildRomanArch(2.8, 3.05, 0.65, naturalCaveRockMat, goldMat, trackGeo);
  stairPortalArch.position.set(stairX, 0.0, stairZ + 0.85);
  makamGrp.add(stairPortalArch);
  const stairDarkBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.95, 2.55)), stairDarkVoidMat);
  stairDarkBack.rotation.y = Math.PI;
  stairDarkBack.position.set(stairX, 1.2, stairZ + 1.05);
  makamGrp.add(stairDarkBack);
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.18, 0.38)), s % 2 === 0 ? limestoneMat : naturalCaveRockMat);
    step.position.set(stairX, 0.08 - s * 0.15, stairZ - 0.55 + s * 0.3);
    makamGrp.add(step);
  }
  const stairDeepGlow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.38, 1.48)), warmGlowMat);
  stairDeepGlow.rotation.y = Math.PI;
  stairDeepGlow.position.set(stairX, 1.02, stairZ + 0.98);
  makamGrp.add(stairDeepGlow);
  // Wall bronze torch lighting the descending stairs
  const torchStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 1.25, 6)), bronzeMat);
  torchStand.position.set(stairX - 1.25, 1.35, stairZ + 0.35);
  const torchFlame = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), warmGlowMat);
  torchFlame.position.set(stairX - 1.25, 2.08, stairZ + 0.35);
  makamGrp.add(torchStand, torchFlame);

  const stairGlowRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.85, 1.15, 24)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })),
  );
  stairGlowRing.rotation.x = -Math.PI * 0.5;
  stairGlowRing.position.set(stairX, 0.05, stairZ - 0.65);
  makamGrp.add(stairGlowRing);

  // Recessed stone groove rail cradling the rolled circular sealing stone (golal) parked clear on SOUTH side
  const railTrack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.24, 5.2)), travertineMat);
  railTrack.position.set(-0.7, 0.12, 1.65);
  makamGrp.add(railTrack);

  const golalStone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.48, 1.54, 0.52, 22)),
    naturalCaveRockMat,
  );
  golalStone.rotation.x = Math.PI * 0.5;
  golalStone.position.set(-0.7, 1.48, 2.95);
  golalStone.castShadow = true;
  makamGrp.add(golalStone);

  // Wooden garden pergola framing approach & white lilies
  for (const pz of [-3.2, 3.2]) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 7)), darkWoodMat);
    post.position.set(2.4, 1.6, pz);
    makamGrp.add(post);
  }
  const pergolaBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, 7.2)), darkWoodMat);
  pergolaBar.position.set(2.4, 3.22, 0);
  makamGrp.add(pergolaBar);
  for (const [lx, lz] of [
    [1.6, -2.5],
    [1.9, -2.1],
    [1.7, 2.6],
    [2.1, 2.2],
  ]) {
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.65, 5)), oliveLeafA);
    stem.position.set(lx, 0.32, lz);
    const bloom = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.2, 6)), linenMat);
    bloom.rotation.x = Math.PI;
    bloom.position.set(lx, 0.68, lz);
    makamGrp.add(stem, bloom);
  }
  group.add(makamGrp);

  // 8. STATION 7: PAVILIUN SEJARAH ROMAWI — TERSORIUM (base y = 2.00, floor top = 2.35 matching physics!)
  const tPos = isl.tersoriumPos;
  const tBaseY = 2.0;
  const romGrp = new THREE.Group();
  romGrp.position.set(tPos.x, tBaseY, tPos.z);

  const romFloor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(8.1, 8.65, 0.35, 16)),
    travertineMat,
  );
  romFloor.position.y = 0.175;
  romFloor.receiveShadow = true;
  romGrp.add(romFloor);

  // Rear arched limestone wall
  const wallBack = buildRomanArch(10.2, 5.0, 0.85, limestoneMat, travertineMat, trackGeo);
  wallBack.rotation.y = Math.PI * 0.5;
  wallBack.position.set(-5.3, 0.35, 0);
  romGrp.add(wallBack);

  // Red marble fluted colonnade
  for (const [cx, cz] of [
    [-4.2, -4.6],
    [-4.2, 4.6],
    [4.2, -4.6],
    [4.2, 4.6],
    [0.0, -5.8],
    [0.0, 5.8],
  ]) {
    const col = buildFlutedColumn(4.85, 0.28, redMarbleMat, travertineMat, trackGeo);
    col.position.set(cx, 0.35, cz);
    romGrp.add(col);
  }

  // Terracotta tiled Roman entablature ring
  const entabRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(6.05, 0.36, 8, 28)),
    terracottaMat,
  );
  entabRing.rotation.x = Math.PI * 0.5;
  entabRing.position.y = 5.25;
  romGrp.add(entabRing);

  // Flowing stone water channel (euripus) + shimmering water ribbon
  const aquaChannel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 0.28, 8.6)),
    limestoneMat,
  );
  aquaChannel.position.set(-2.95, 0.49, 0);
  const channelWater = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 0.18, 8.2)),
    romanWaterMat,
  );
  channelWater.position.set(-2.95, 0.62, 0);
  romGrp.add(aquaChannel, channelWater);

  // Pouring aqueduct water arc feeding the euripus channel
  const pourStream = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 2.3, 8)),
    romanWaterMat,
  );
  pourStream.position.set(-2.95, 1.72, -4.35);
  pourStream.rotation.x = 0.22;
  romGrp.add(pourStream);

  // Historical marble forica bench recreation with tasteful keyhole cutouts
  const benchSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.55, 0.85, 7.6)),
    travertineMat,
  );
  benchSlab.position.set(-4.15, 0.78, 0);
  const seatTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.78, 0.14, 7.9)),
    limestoneMat,
  );
  seatTop.position.set(-4.15, 1.24, 0);
  romGrp.add(benchSlab, seatTop);
  for (const kz of [-2.4, -0.8, 0.8, 2.4]) {
    const holeTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12)), darkRecessMat);
    holeTop.position.set(-4.05, 1.24, kz);
    const holeFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.42, 0.34)), darkRecessMat);
    holeFront.position.set(-3.36, 0.96, kz);
    romGrp.add(holeTop, holeFront);
  }

  // Carved Roman aqueduct arches feeding from the north edge
  for (let i = 0; i < 2; i++) {
    const aq = buildRomanArch(3.4, 3.85, 0.72, warmStoneMat, limestoneMat, trackGeo);
    aq.position.set(-2.95, 0.35, -5.6 - i * 3.1);
    aq.rotation.y = Math.PI * 0.5;
    romGrp.add(aq);
  }

  // CENTERPIECE MUSEUM PEDESTAL: Sculpted Roman TERSORIUM (Xylospongium)
  const ped = buildFlutedColumn(1.22, 0.46, travertineMat, limestoneMat, trackGeo);
  ped.position.set(0, 0.35, 0);
  romGrp.add(ped);

  const displayRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.86, 0.78, 0.14, 18)),
    redMarbleMat,
  );
  displayRing.position.set(0, 1.6, 0);
  romGrp.add(displayRing);

  // Large museum-scale Roman Tersorium (wooden stick + hemp rope lashing + porous sea sponge)
  const tersoriumPivot = new THREE.Group();
  tersoriumPivot.position.set(0, 2.44, 0);
  tersoriumPivot.rotation.z = -0.34;
  const stickShaft = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, -1.08),
          new THREE.Vector2(0.065, -1.02),
          new THREE.Vector2(0.075, -0.2),
          new THREE.Vector2(0.09, 0.52),
          new THREE.Vector2(0.06, 0.7),
        ],
        12,
      ),
    ),
    darkWoodMat,
  );
  tersoriumPivot.add(stickShaft);

  // Woven hemp rope collar lashing sponge onto wooden shaft
  for (let r = 0; r < 3; r++) {
    const ropeCoil = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.115, 0.025, 6, 14)), hempRopeMat);
    ropeCoil.rotation.x = Math.PI * 0.5;
    ropeCoil.position.y = 0.5 + r * 0.048;
    tersoriumPivot.add(ropeCoil);
  }

  // Sculpted natural Mediterranean sea sponge (bunga karang) with porous canvas texture
  const spongeMain = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.36, 1)), spongeMat);
  spongeMain.position.set(0, 0.88, 0);
  spongeMain.scale.set(1.08, 0.92, 1.04);
  tersoriumPivot.add(spongeMain);
  const poreLobeGeo = trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const lobe = new THREE.Mesh(poreLobeGeo, spongeMat);
    lobe.position.set(Math.cos(a) * 0.22, 0.86 + Math.sin(a * 2) * 0.09, Math.sin(a) * 0.22);
    tersoriumPivot.add(lobe);
  }
  romGrp.add(tersoriumPivot);

  // Twin-handled vinegar/brine rinse amphorae (acetum)
  const amphL = buildTwinHandledAmphora(1.08, amphoraMat, trackGeo);
  amphL.position.set(1.58, 0.35, -1.15);
  const amphR = buildTwinHandledAmphora(0.92, amphoraMat, trackGeo);
  amphR.position.set(1.62, 0.35, 1.1);
  romGrp.add(amphL, amphR);

  group.add(romGrp);

  // Interactive Story & Museum Plaques (7 pedestals aligned with HISTORICAL_STATIONS)
  const plaquePostGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.15, 8));
  const plaqueBoardGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.95, 0.14));
  const plaqueGlowRings: THREE.Mesh[] = [];
  for (const st of HISTORICAL_STATIONS) {
    const py = getSacredRomanHeightAndZoneAt(st.plaqueX, st.plaqueZ, undefined, false, true).y;
    const pGrp = new THREE.Group();
    pGrp.position.set(st.plaqueX, py, st.plaqueZ);
    pGrp.rotation.y = st.plaqueYaw;

    const post = new THREE.Mesh(plaquePostGeo, bronzeMat);
    post.position.y = 0.42;
    post.scale.y = 1.25;
    const labelTex = registerTex(createPlaqueLabelTexture(st.order, st.accentHex));
    const boardMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        ...(labelTex ? { map: labelTex } : { color: st.accentHex }),
        roughness: 0.35,
        metalness: 0.1,
      }),
    );
    const board = new THREE.Mesh(plaqueBoardGeo, boardMat);
    board.position.y = 1.28;
    board.rotation.x = -0.35;
    pGrp.add(post, board);

    const glowRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.54, 0.72, 20)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: st.accentHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      ),
    );
    glowRing.rotation.x = -Math.PI * 0.5;
    glowRing.position.y = 0.12;
    pGrp.add(glowRing);
    plaqueGlowRings.push(glowRing);
    group.add(pGrp);
  }

  // Mediterranean Olive Groves & Tall Cypress Trees
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + 0.12;
    const rad = 24 + (i % 3) * 11;
    const tx = isl.cx + Math.cos(ang) * rad;
    const tz = isl.cz + Math.sin(ang) * rad;
    if (
      Math.hypot(tx - isl.jordanPoolPos.x, tz - isl.jordanPoolPos.z) < isl.jordanPoolPos.radius + 4.5 ||
      Math.hypot(tx - isl.perjamuanPos.x, tz - isl.perjamuanPos.z) < 11.5 ||
      Math.hypot(tx - isl.betlehemPos.x, tz - isl.betlehemPos.z) < 10.5 ||
      Math.hypot(tx - isl.tersoriumPos.x, tz - isl.tersoriumPos.z) < 12.5 ||
      Math.hypot(tx - isl.makamPos.x, tz - isl.makamPos.z) < 10.5 ||
      Math.hypot(tx - isl.golgotaPos.x, tz - isl.golgotaPos.z) < 9.5 ||
      Math.hypot(tx - isl.zaitunPos.x, tz - isl.zaitunPos.z) < 8.5 ||
      Math.hypot(tx - isl.armorOfGodPos.x, tz - isl.armorOfGodPos.z) < 12.2 ||
      Math.hypot(tx - isl.amphitheaterPos.x, tz - isl.amphitheaterPos.z) < 15.8 ||
      (tx > isl.cx + 26 && Math.abs(tz - isl.cz) < 8.5)
    ) {
      continue;
    }
    const ty = getSacredRomanHeightAndZoneAt(tx, tz, undefined, false, false).y;
    if (ty < 0.7) continue;
    const tree =
      i % 2 === 0
        ? buildOliveTree(0.92 + (i % 3) * 0.14, oliveBarkMat, oliveLeafA, oliveLeafB, trackGeo, i * 1.7)
        : buildCypressTree(5.4 + (i % 3) * 1.25, oliveBarkMat, cypressLeafMat, trackGeo);
    tree.position.set(tx, ty - 0.12, tz);
    group.add(tree);
  }

  // Dedicated gnarled Olive Trees around Taman Getsemani
  for (let i = 0; i < 4; i++) {
    const a = -0.3 + i * 0.85;
    const ox = zPos.x + Math.cos(a) * 8.2;
    const oz = zPos.z + Math.sin(a) * 8.2;
    const oy = getSacredRomanHeightAndZoneAt(ox, oz, undefined, false, false).y;
    const ot = buildOliveTree(1.08, oliveBarkMat, oliveLeafA, oliveLeafB, trackGeo, 3.1 + i * 1.9);
    ot.position.set(ox, oy - 0.12, oz);
    group.add(ot);
  }

  // 1st-Century Roman Materials & Textures for Guards, Banners, Milestone & Period Props
  const shieldTex = registerTex(createScutumShieldTexture());
  const milestoneTex = registerTex(createRomanMilestoneTexture());
  const vexillumTex = registerTex(createVexillumBannerTexture());
  const guardSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6a57c, roughness: 0.72 }));
  const guardTunicMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85, side: THREE.DoubleSide }));
  const guardSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.34, metalness: 0.62 }));
  const guardLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.86 }));
  const guardCrestMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.78 }));
  const shieldFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(shieldTex ? { map: shieldTex } : { color: 0x8b141b }),
      roughness: 0.46,
      metalness: 0.12,
    }),
  );
  const milestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(milestoneTex ? { map: milestoneTex } : { color: 0xd9ccb2 }),
      roughness: 0.8,
    }),
  );
  const vexillumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(vexillumTex ? { map: vexillumTex } : { color: 0x8b141b }),
      roughness: 0.75,
      side: THREE.DoubleSide,
    }),
  );

  // Roman Vexillum Banners flanking the Pier landing (classic 1st-century welcome)
  const banners: THREE.Mesh[] = [];
  for (const bz of [-428.0, -422.0]) {
    const bx = -298.8;
    const by = getSacredRomanHeightAndZoneAt(bx, bz, undefined, true, true).y;
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 4.4, 7)), bronzeMat);
    pole.position.set(bx, by + 2.2, bz);
    const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6)), bronzeMat);
    bar.rotation.x = Math.PI * 0.5;
    bar.position.set(bx, by + 4.15, bz);
    const cloth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 1.25)), vexillumMat);
    cloth.position.set(bx, by + 3.5, bz);
    cloth.rotation.y = Math.PI * 0.5;
    group.add(pole, bar, cloth);
    banners.push(cloth);
  }

  // Roman Stone Milestone Pillar (Miliarium) at the pier entry
  const mileX = -302.5;
  const mileZ = -421.8;
  const mileY = getSacredRomanHeightAndZoneAt(mileX, mileZ, undefined, true, true).y;
  const mileBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.28, 0.92)), travertineMat);
  mileBase.position.set(mileX, mileY + 0.14, mileZ);
  const mileCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 1.85, 14)), warmStoneMat);
  mileCol.position.set(mileX, mileY + 1.18, mileZ);
  mileCol.castShadow = true;
  const milePlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.72)), milestoneMat);
  milePlaque.position.set(mileX + 0.34, mileY + 1.32, mileZ);
  group.add(mileBase, mileCol, milePlaque);

  // Moored 1st-Century Wooden Rowboat beside the stone pier (replaces modern speedboat)
  const pierBoatPivot = new THREE.Group();
  pierBoatPivot.position.set(-286.0, -0.18, -419.5);
  pierBoatPivot.rotation.y = -0.18;
  const pHullGeo = trackGeo(
    new THREE.ExtrudeGeometry(hullShape, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05 }),
  );
  pHullGeo.translate(0, 0, -0.75);
  pierBoatPivot.add(new THREE.Mesh(pHullGeo, darkWoodMat));
  const pDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.08, 1.32)), travertineMat);
  pDeck.position.set(0, 0.62, 0);
  pierBoatPivot.add(pDeck);
  for (const bx of [-1.0, 0.0, 1.0]) {
    const thwart = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.09, 1.48)), darkWoodMat);
    thwart.position.set(bx, 0.76, 0);
    pierBoatPivot.add(thwart);
  }
  const pOarL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 2.5, 6)), oliveBarkMat);
  pOarL.rotation.z = Math.PI * 0.45;
  pOarL.position.set(0.2, 0.84, 0.32);
  const pOarR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 2.5, 6)), oliveBarkMat);
  pOarR.rotation.z = Math.PI * 0.48;
  pOarR.position.set(-0.2, 0.84, -0.32);
  const boatAmp = buildTwinHandledAmphora(0.62, amphoraMat, trackGeo);
  boatAmp.position.set(-1.35, 0.66, 0.05);
  pierBoatPivot.add(pOarL, pOarR, boatAmp);
  group.add(pierBoatPivot);
  // Hemp mooring rope stretching from pier edge to boat bow
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-284.2, isl.pier.y + 0.55, -421.7),
    new THREE.Vector3(-283.8, 0.25, -420.5),
    new THREE.Vector3(-283.6, 0.46, -419.9),
  ]);
  group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(ropeCurve, 8, 0.025, 5, false)), hempRopeMat));

  // Wooden 2-Wheel Roman Market Cart (replaces removed offroad car at -307.2, -430.5)
  const cartX = -307.2;
  const cartZ = -430.5;
  const cartY = getSacredRomanHeightAndZoneAt(cartX, cartZ, undefined, false, false).y;
  const marketCart = buildWoodenMarketCart(oliveBarkMat, darkWoodMat, guardSteelMat, amphoraMat, linenMat, trackGeo);
  marketCart.position.set(cartX, cartY, cartZ);
  marketCart.rotation.y = Math.PI * 0.38;
  group.add(marketCart);

  // Wooden Barrels & Terracotta Amphora Clusters near Bethlehem & Taman Zaitun
  for (const [cx, cz] of [
    [-314.8, -429.0],
    [-368.5, -448.8],
  ]) {
    const cy = getSacredRomanHeightAndZoneAt(cx, cz, undefined, false, false).y;
    const b1 = buildWoodenBarrel(darkWoodMat, guardSteelMat, trackGeo);
    b1.position.set(cx, cy, cz);
    const b2 = buildWoodenBarrel(darkWoodMat, guardSteelMat, trackGeo);
    b2.position.set(cx + 0.76, cy, cz - 0.18);
    const amp = buildTwinHandledAmphora(0.84, amphoraMat, trackGeo);
    amp.position.set(cx - 0.62, cy, cz + 0.35);
    group.add(b1, b2, amp);
  }

  // 6 Animated 1st-Century Roman Guards (Centurion + Legionaries grounded strictly flush!)
  const guardMats = {
    skin: guardSkinMat,
    tunic: guardTunicMat,
    steel: guardSteelMat,
    brass: bronzeMat,
    leather: guardLeatherMat,
    wood: darkWoodMat,
    shieldFront: shieldFrontMat,
    crest: guardCrestMat,
  };
  const guardSpecs: Array<{
    x: number;
    z: number;
    yaw: number;
    isCenturion: boolean;
    phase: number;
    patrolMinX?: number;
    patrolMaxX?: number;
    patrolSpeed?: number;
  }> = [
    // 1. Pier Gate Centurion facing EAST (+X) toward arriving visitors
    { x: -296.0, z: -423.1, yaw: Math.PI * 0.5, isCenturion: true, phase: 0.0 },
    // 2. Pier South Legionary facing EAST (+X)
    { x: -296.0, z: -426.9, yaw: Math.PI * 0.5, isCenturion: false, phase: 1.4 },
    // 3. Bethlehem Arch Guard
    { x: -311.5, z: -428.8, yaw: Math.PI * 0.62, isCenturion: false, phase: 2.3 },
    // 4. Via Sacra Patrolling Legionary (smooth animated patrol!)
    {
      x: -336.0,
      z: -427.8,
      yaw: Math.PI * 0.5,
      isCenturion: false,
      phase: 0.6,
      patrolMinX: -341.0,
      patrolMaxX: -331.0,
      patrolSpeed: 0.24,
    },
    // 5. Roman Tersorium Pavilion Guard standing flush on travertine podium (y = 2.35!)
    { x: -324.8, z: -398.5, yaw: Math.PI * 0.5, isCenturion: true, phase: 3.1 },
    // 6. Makam Kosong Watch Guard
    { x: -378.5, z: -387.5, yaw: Math.PI * 0.45, isCenturion: false, phase: 4.2 },
  ];
  const romanGuards: RomanGuardRig[] = [];
  for (const sp of guardSpecs) {
    const gy = getSacredRomanHeightAndZoneAt(sp.x, sp.z, undefined, true, true).y;
    const gRig = buildRomanGuardRig(guardMats, sp.isCenturion, trackGeo);
    gRig.root.position.set(sp.x, gy, sp.z);
    gRig.root.rotation.y = sp.yaw;
    group.add(gRig.root);
    romanGuards.push({
      ...gRig,
      baseX: sp.x,
      baseZ: sp.z,
      baseY: gy,
      baseYaw: sp.yaw,
      phase: sp.phase,
      patrolMinX: sp.patrolMinX,
      patrolMaxX: sp.patrolMaxX,
      patrolSpeed: sp.patrolSpeed,
    });
  }

  // Soaring white doves
  const doveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  const doveWingGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.04, 0.34));
  const doves: Array<{ pivot: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; phase: number; radius: number }> = [];
  for (let i = 0; i < 4; i++) {
    const dp = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.65, 6)), doveMat);
    body.rotation.x = Math.PI * 0.5;
    const wingL = new THREE.Mesh(doveWingGeo, doveMat);
    wingL.position.set(-0.42, 0.06, 0);
    const wingR = new THREE.Mesh(doveWingGeo, doveMat);
    wingR.position.set(0.42, 0.06, 0);
    dp.add(body, wingL, wingR);
    group.add(dp);
    doves.push({ pivot: dp, wingL, wingR, phase: i * 1.57, radius: 14 + i * 4.5 });
  }

  // Attach Armor of God hero monument & Roman Amphitheater construction site
  const additionsRig = buildSacredRomanAdditionsRig(trackGeo, trackMat);
  group.add(additionsRig.group);

  return {
    group,
    update: (elapsed, activeOnSurface = true) => {
      group.visible = activeOnSurface;
      if (!activeOnSurface) return;
      additionsRig.update(elapsed);

      starPivot.rotation.y = elapsed * 0.48;
      tersoriumPivot.rotation.y = elapsed * 0.55;
      boatPivot.position.y = jPos.waterY + 0.08 + Math.sin(elapsed * 1.5) * 0.06;
      boatPivot.rotation.z = Math.sin(elapsed * 1.1) * 0.04;
      pierBoatPivot.position.y = -0.18 + Math.sin(elapsed * 1.35 + 1.0) * 0.05;
      pierBoatPivot.rotation.z = Math.sin(elapsed * 1.05 + 0.6) * 0.035;

      for (let i = 0; i < banners.length; i++) {
        banners[i].rotation.x = Math.sin(elapsed * 2.2 + i * 1.4) * 0.08;
      }

      // Animate Roman guards (idle breathing/head scan + grounded patrol walk cycle)
      for (const g of romanGuards) {
        g.cloak.rotation.x = 0.09 + Math.sin(elapsed * 2.4 + g.phase) * 0.05;
        if (g.patrolMinX !== undefined && g.patrolMaxX !== undefined && g.patrolSpeed !== undefined) {
          const mid = (g.patrolMinX + g.patrolMaxX) * 0.5;
          const amp = (g.patrolMaxX - g.patrolMinX) * 0.5;
          const wave = Math.sin(elapsed * g.patrolSpeed + g.phase);
          const vel = Math.cos(elapsed * g.patrolSpeed + g.phase);
          const gx = mid + wave * amp;
          const gy = getSacredRomanHeightAndZoneAt(gx, g.baseZ, undefined, true, true).y;
          g.root.position.set(gx, gy, g.baseZ);
          g.root.rotation.y = vel >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          const stride = Math.sin(elapsed * 4.2 + g.phase);
          g.legL.rotation.x = stride * 0.34;
          g.legR.rotation.x = -stride * 0.34;
          g.armL.rotation.x = -stride * 0.1;
          g.armR.rotation.x = stride * 0.14;
          // Lift only positively so leather sandals never dip below ground surface!
          g.bodyPivot.position.y = Math.abs(stride) * 0.025;
          g.headPivot.rotation.y = Math.sin(elapsed * 1.0 + g.phase) * 0.1;
        } else {
          g.bodyPivot.position.y = Math.max(0, Math.sin(elapsed * 1.6 + g.phase) * 0.012);
          g.headPivot.rotation.y = Math.sin(elapsed * 0.72 + g.phase) * 0.24;
          g.armR.rotation.x = Math.sin(elapsed * 1.3 + g.phase) * 0.04;
        }
      }

      for (const rip of jordanRipples) {
        const p = (elapsed * 0.4 + rip.phase) % 1;
        const sc = 0.72 + p * 0.8;
        rip.mesh.scale.set(sc * 1.05, sc * 0.92, 1);
      }

      for (let i = 0; i < plaqueGlowRings.length; i++) {
        const pulse = 1 + Math.sin(elapsed * 2.8 + i * 0.9) * 0.08;
        plaqueGlowRings[i].scale.set(pulse, pulse, 1);
      }
      const stPulse = 1 + Math.sin(elapsed * 3.1) * 0.09;
      stairGlowRing.scale.set(stPulse, stPulse, 1);
      lampFlame.scale.setScalar(0.92 + Math.sin(elapsed * 9.0) * 0.14);
      torchFlame.scale.setScalar(0.92 + Math.sin(elapsed * 8.2 + 1.2) * 0.16);

      for (const d of doves) {
        const ang = elapsed * 0.28 + d.phase;
        const dx = isl.cx - 8 + Math.cos(ang) * d.radius;
        const dz = isl.cz - 4 + Math.sin(ang) * d.radius;
        const dy = 16.5 + Math.sin(elapsed * 1.2 + d.phase) * 1.6;
        d.pivot.position.set(dx, dy, dz);
        d.pivot.rotation.y = -ang;
        const flap = Math.sin(elapsed * 7.5 + d.phase) * 0.45;
        d.wingL.rotation.z = -flap;
        d.wingR.rotation.z = flap;
      }
    },
    dispose: () => {
      additionsRig.dispose();
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
