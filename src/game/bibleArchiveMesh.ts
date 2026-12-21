import * as THREE from 'three';
import bibleCreationEdenImg from '../assets/images/bible_creation_eden_1797802914075.jpg';
import bibleNoahArkImg from '../assets/images/bible_noah_ark_1797802914587.jpg';
import bibleExodusSinaiImg from '../assets/images/bible_exodus_sinai_1797802916065.jpg';
import bibleDavidGoliathImg from '../assets/images/bible_david_goliath_1797802916969.jpg';
import bibleArtifactTabletsImg from '../assets/images/bible_artifact_tablets_1797805253574.jpg';
import bibleArtifactStaffMannaImg from '../assets/images/bible_artifact_staff_manna_1797805253805.jpg';
import bibleStoryAbrahamImg from '../assets/images/bible_story_abraham_stars_1797805255797.jpg';
import bibleStoryJosephImg from '../assets/images/bible_story_joseph_egypt_1797805256455.jpg';
import bibleStoryDanielImg from '../assets/images/bible_story_daniel_lions_1797805257112.jpg';
import bibleStoryEstherImg from '../assets/images/bible_story_esther_scroll_1797805256967.jpg';
import {
  BIBLE_ARCHIVE_BOUNDS,
  BIBLE_ARCHIVE_EXHIBITS,
  BIBLE_ARCHIVE_NPCS,
  type BibleArchiveExhibitId,
} from './bibleArchive';
import {
  buildBiblicalNpcRig,
  createBiblicalNpcMaterials,
  updateBiblicalNpcRigs,
  type AnimatedBiblicalNpcRig,
} from './biblicalNpcMesh';

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

export interface BibleArchiveRig {
  group: THREE.Group;
  update: (elapsed: number, active: boolean) => void;
  dispose: () => void;
}

const EXHIBIT_IMAGE_URLS: Record<BibleArchiveExhibitId, string> = {
  eden_kisah: bibleCreationEdenImg,
  nuh_bahtera: bibleNoahArkImg,
  abraham_bintang: bibleStoryAbrahamImg,
  yusuf_mesir: bibleStoryJosephImg,
  keluaran_sinai: bibleExodusSinaiImg,
  daniel_singa: bibleStoryDanielImg,
  loh_batu: bibleArtifactTabletsImg,
  tongkat_harun: bibleArtifactStaffMannaImg,
  kecapi_daud: bibleDavidGoliathImg,
  gulungan_ester: bibleStoryEstherImg,
};

function createArchiveFloorMosaicTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // Warm sandstone & deep lapis-lazuli geometric star mosaic (ancient Near East style)
  ctx.fillStyle = '#d8c5a0';
  ctx.fillRect(0, 0, size, size);
  const half = size / 2;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const ox = c * half;
      const oy = r * half;
      const dark = (r + c) % 2 === 0;
      ctx.fillStyle = dark ? '#1f293d' : '#e6d5b3';
      ctx.fillRect(ox + 2, oy + 2, half - 4, half - 4);
      ctx.strokeStyle = '#c89b3c';
      ctx.lineWidth = 3;
      ctx.strokeRect(ox + 4, oy + 4, half - 8, half - 8);
      // 8-point rosette diamond inlay
      ctx.save();
      ctx.translate(ox + half / 2, oy + half / 2);
      ctx.fillStyle = dark ? 'rgba(218, 175, 55, 0.35)' : 'rgba(31, 41, 61, 0.14)';
      for (let k = 0; k < 2; k++) {
        ctx.rotate(k * Math.PI * 0.25);
        ctx.fillRect(-24, -24, 48, 48);
      }
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 6);
  tex.needsUpdate = true;
  return tex;
}

function createSandstoneVaultTex(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#735e46';
  ctx.fillRect(0, 0, size, size);
  const rows = 6;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const s = 178 + ((r * 23 + c * 31) & 19);
      ctx.fillStyle = `rgb(${s}, ${s - 24}, ${s - 56})`;
      ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  ctx.fillStyle = 'rgba(218, 175, 55, 0.48)';
  ctx.fillRect(0, 14, size, 8);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  tex.needsUpdate = true;
  return tex;
}

function createArchivePlaqueTex(order: number, category: 'kisah' | 'artefak', accentHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#18130e';
  ctx.fillRect(0, 0, 160, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, 146, 114);
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(order), 80, 44);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(category === 'artefak' ? 'ARTEFAK' : 'KISAH', 80, 82);
  ctx.fillStyle = '#f5ebe0';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('TEKAN E', 80, 104);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Reusable monumental sculpted Spiral Pillar Staircase linking Bait Allah Salomo (-340m)
 * and Balai Kisah & Artefak Alkitab (-395m). Zero boxy blocks — fluted LatheGeometry core,
 * wrapping radial stone treads, TubeGeometry bronze balustrade & carved golden crown ring.
 */
export function buildSpiralStairPillar(
  height: number,
  radius: number,
  stoneMat: THREE.Material,
  bronzeMat: THREE.Material,
  goldMat: THREE.Material,
  flameMat: THREE.Material,
  trackGeo: TrackGeoFn,
  direction: 'down' | 'up',
): { group: THREE.Group; flames: THREE.Mesh[]; ring: THREE.Mesh } {
  const grp = new THREE.Group();
  const flames: THREE.Mesh[] = [];

  // Fluted sculpted stone central shaft
  const shaftProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.12, 0),
    new THREE.Vector2(radius * 1.05, 0.45),
    new THREE.Vector2(radius * 0.62, 0.9),
    new THREE.Vector2(radius * 0.56, height - 1.8),
    new THREE.Vector2(radius * 0.92, height - 0.95),
    new THREE.Vector2(radius * 1.24, height - 0.25),
    new THREE.Vector2(radius * 1.18, height),
    new THREE.Vector2(0, height),
  ];
  const core = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(shaftProfile, 18)), stoneMat);
  core.receiveShadow = true;
  grp.add(core);

  // Decorative carved bronze & gold rings around central pillar
  for (const ry of [1.1, height * 0.42, height * 0.72, height - 1.05]) {
    const r = ry < 2 || ry > height - 1.5 ? radius * 0.78 : radius * 0.61;
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.085, 6, 18)), goldMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    grp.add(band);
  }

  // Wrapping spiral stone staircase treads (sculpted trapezoidal ExtrudeGeometry wedges!)
  const treadShape = new THREE.Shape();
  treadShape.moveTo(radius * 0.5, -0.22);
  treadShape.lineTo(radius * 1.02, -0.44);
  treadShape.lineTo(radius * 1.02, 0.44);
  treadShape.lineTo(radius * 0.5, 0.22);
  treadShape.closePath();
  const treadGeo = trackGeo(new THREE.ExtrudeGeometry(treadShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02 }));
  treadGeo.rotateX(Math.PI * 0.5);

  const steps = 22;
  const railPts: THREE.Vector3[] = [];
  const startAngle = direction === 'down' ? 0.85 : -0.3;
  const turnSign = direction === 'down' ? 1 : -1;
  const riserGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 1.0, 8));
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const ang = startAngle + turnSign * t * Math.PI * 2.15;
    const sy = 0.26 + t * Math.min(height - 2.6, 8.8);
    const step = new THREE.Mesh(treadGeo, i % 2 === 0 ? stoneMat : bronzeMat);
    step.position.y = sy;
    step.rotation.y = ang;
    grp.add(step);
    // Ground lowest 3 steps straight down to the marble floor base
    if (i < 3) {
      const sup = new THREE.Mesh(riserGeo, stoneMat);
      sup.scale.set(1, Math.max(0.2, sy - 0.08), 1);
      sup.position.set(Math.cos(ang) * radius * 0.86, (sy - 0.08) * 0.5, -Math.sin(ang) * radius * 0.86);
      grp.add(sup);
    }
    railPts.push(new THREE.Vector3(Math.cos(ang) * radius * 0.98, sy + 0.92, -Math.sin(ang) * radius * 0.98));
  }

  // Smooth continuous sweeping bronze balustrade handrail around the spiral stairs
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  grp.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railCurve, 34, 0.055, 6, false)), goldMat));

  // Grounded carved entrance portal archway (twin jamb piers + plinths + impost caps + golden arch crown)
  const portalGrp = new THREE.Group();
  portalGrp.position.set(direction === 'down' ? -1.52 : 1.52, 0, direction === 'down' ? 1.52 : 0);
  portalGrp.rotation.y = direction === 'down' ? -Math.PI * 0.28 : Math.PI * 0.5;
  const pierGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.175, 1.92, 10));
  const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 10));
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.15, 0.16, 10));
  for (const sx of [-1.18, 1.18]) {
    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.set(sx, 0.11, 0);
    const pier = new THREE.Mesh(pierGeo, bronzeMat);
    pier.position.set(sx, 1.06, 0);
    const cap = new THREE.Mesh(capGeo, goldMat);
    cap.position.set(sx, 2.02, 0);
    portalGrp.add(plinth, pier, cap);
  }
  const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.18, 0.145, 8, 22, Math.PI)), goldMat);
  arch.position.set(0, 2.06, 0);
  portalGrp.add(arch);
  grp.add(portalGrp);

  // Twin mounted bronze oil torches illuminating the spiral stairwell entrance
  const torchGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 0.28, 8));
  const flameGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
  for (const side of [-1, 1]) {
    const ang = startAngle + side * 0.65;
    const cup = new THREE.Mesh(torchGeo, bronzeMat);
    cup.position.set(Math.cos(ang) * (radius + 0.15), 2.15, Math.sin(ang) * (radius + 0.15));
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(cup.position.x, 2.38, cup.position.z);
    fl.scale.set(0.8, 1.35, 0.8);
    grp.add(cup, fl);
    flames.push(fl);
  }

  // Floor glowing ring indicator (zero modern text boxes)
  const ring = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(radius + 0.22, radius + 0.58, 32)),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.05;
  grp.add(ring);

  return { group: grp, flames, ring };
}

/**
 * Builds sculpted non-boxy 3D artifact miniature resting atop each display pedestal.
 */
function buildSculptedArtifactModel(
  id: BibleArchiveExhibitId,
  mats: {
    stone: THREE.Material;
    marble: THREE.Material;
    gold: THREE.Material;
    bronze: THREE.Material;
    wood: THREE.Material;
    silver: THREE.Material;
    crimson: THREE.Material;
    parchment: THREE.Material;
    foliage: THREE.Material;
    blossom: THREE.Material;
    flame: THREE.Material;
  },
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();

  switch (id) {
    case 'loh_batu': {
      // Twin curved-top carved stone tablets leaning on crimson velvet cushion
      const cushion = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.62, 0.14, 14)), mats.crimson);
      cushion.position.y = 0.07;
      g.add(cushion);
      const tabShape = new THREE.Shape();
      tabShape.moveTo(-0.22, 0);
      tabShape.lineTo(0.22, 0);
      tabShape.lineTo(0.22, 0.58);
      tabShape.absarc(0, 0.58, 0.22, 0, Math.PI, false);
      tabShape.closePath();
      const tabGeo = trackGeo(new THREE.ExtrudeGeometry(tabShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012 }));
      for (const side of [-1, 1]) {
        const tab = new THREE.Mesh(tabGeo, mats.stone);
        tab.position.set(side * 0.25, 0.12, -0.04);
        tab.rotation.x = -0.18;
        tab.rotation.y = side * -0.1;
        g.add(tab);
      }
      break;
    }
    case 'tongkat_harun': {
      // Almond blossoming staff + golden fluted omer jar of Manna
      const staffCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.42, 0.02, 0.1),
        new THREE.Vector3(-0.28, 0.42, -0.02),
        new THREE.Vector3(-0.12, 0.85, 0.04),
        new THREE.Vector3(0.06, 1.18, -0.04),
      ]);
      g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(staffCurve, 14, 0.032, 7, false)), mats.wood));
      const blGeo = trackGeo(new THREE.DodecahedronGeometry(0.065, 0));
      for (let i = 0; i < 7; i++) {
        const bl = new THREE.Mesh(blGeo, i % 2 === 0 ? mats.blossom : mats.foliage);
        const pt = staffCurve.getPoint(0.45 + i * 0.085);
        bl.position.set(pt.x + Math.sin(i * 2.1) * 0.06, pt.y, pt.z + Math.cos(i * 2.1) * 0.06);
        g.add(bl);
      }
      const jar = new THREE.Mesh(
        trackGeo(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0, 0),
              new THREE.Vector2(0.18, 0),
              new THREE.Vector2(0.13, 0.09),
              new THREE.Vector2(0.28, 0.28),
              new THREE.Vector2(0.24, 0.46),
              new THREE.Vector2(0.15, 0.56),
              new THREE.Vector2(0.22, 0.65),
              new THREE.Vector2(0, 0.62),
            ],
            16,
          ),
        ),
        mats.gold,
      );
      jar.position.set(0.32, 0, 0);
      g.add(jar);
      break;
    }
    case 'kecapi_daud': {
      // Sculpted curved wooden Kinnor lyre with 7 gleaming golden strings
      const frame = new THREE.Shape();
      frame.moveTo(-0.32, 0);
      frame.quadraticCurveTo(-0.46, 0.45, -0.28, 0.88);
      frame.lineTo(-0.18, 0.88);
      frame.quadraticCurveTo(-0.3, 0.45, -0.18, 0.22);
      frame.lineTo(0.18, 0.22);
      frame.quadraticCurveTo(0.3, 0.45, 0.18, 0.88);
      frame.lineTo(0.28, 0.88);
      frame.quadraticCurveTo(0.46, 0.45, 0.32, 0);
      frame.closePath();
      const body = new THREE.Mesh(
        trackGeo(new THREE.ExtrudeGeometry(frame, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015 })),
        mats.wood,
      );
      body.position.z = -0.06;
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 8)), mats.gold);
      bar.rotation.z = Math.PI * 0.5;
      bar.position.y = 0.86;
      g.add(body, bar);
      const sGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.64, 5));
      for (let i = -3; i <= 3; i++) {
        const s = new THREE.Mesh(sGeo, mats.gold);
        s.position.set(i * 0.055, 0.54, 0);
        g.add(s);
      }
      break;
    }
    case 'gulungan_ester': {
      // Open scroll + terracotta Qumran jar + scalloped silver royal crown
      const crown = new THREE.Mesh(
        trackGeo(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.22, 0.02),
              new THREE.Vector2(0.26, 0.16),
              new THREE.Vector2(0.32, 0.34),
              new THREE.Vector2(0.22, 0.44),
              new THREE.Vector2(0.0, 0.52),
            ],
            12,
          ),
        ),
        mats.silver,
      );
      crown.position.set(-0.34, 0.06, 0);
      const jewelBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.022, 6, 16)), mats.crimson);
      jewelBand.rotation.x = Math.PI * 0.5;
      jewelBand.position.set(-0.34, 0.16, 0);
      const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.55, 0.36)), mats.parchment);
      sheet.rotation.x = -Math.PI * 0.38;
      sheet.position.set(0.22, 0.22, 0.05);
      for (const rx of [-0.06, 0.5]) {
        const roller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.46, 8)), mats.wood);
        roller.rotation.x = -Math.PI * 0.38;
        roller.position.set(rx, 0.22, 0.05);
        g.add(roller);
      }
      g.add(crown, jewelBand, sheet);
      break;
    }
    case 'nuh_bahtera': {
      // Curved wooden ark hull + upper pitched roof cabin
      const hull = new THREE.Shape();
      hull.moveTo(-0.72, 0.28);
      hull.quadraticCurveTo(-0.55, 0.0, 0, 0.0);
      hull.quadraticCurveTo(0.55, 0.0, 0.72, 0.28);
      hull.lineTo(0.56, 0.42);
      hull.lineTo(-0.56, 0.42);
      hull.closePath();
      const hullMesh = new THREE.Mesh(
        trackGeo(new THREE.ExtrudeGeometry(hull, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02 })),
        mats.wood,
      );
      hullMesh.position.z = -0.21;
      const roof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 0.96, 6)), mats.bronze);
      roof.rotation.z = Math.PI * 0.5;
      roof.scale.set(0.6, 1.0, 1.0);
      roof.position.y = 0.52;
      g.add(hullMesh, roof);
      break;
    }
    case 'eden_kisah': {
      // Twisted golden olive Tree of Life sculpture
      const trunk = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 0.28, -0.05),
        new THREE.Vector3(-0.07, 0.58, 0.06),
        new THREE.Vector3(0.02, 0.85, 0),
      ]);
      g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(trunk, 12, 0.075, 7, false)), mats.gold));
      const puffGeo = trackGeo(new THREE.DodecahedronGeometry(0.22, 1));
      for (const [px, py, pz] of [[0, 0.96, 0], [-0.22, 0.82, 0.14], [0.22, 0.84, -0.1], [0.05, 1.12, -0.12]]) {
        const pf = new THREE.Mesh(puffGeo, mats.foliage);
        pf.position.set(px, py, pz);
        pf.scale.set(1.2, 0.72, 1.1);
        g.add(pf);
      }
      break;
    }
    case 'abraham_bintang': {
      // Stacked stone field altar + clay covenant oil lamp
      for (let tier = 0; tier < 3; tier++) {
        const s = 0.44 - tier * 0.07;
        const stone = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(s, 0)), mats.stone);
        stone.scale.set(1.15, 0.42, 1.0);
        stone.position.y = 0.14 + tier * 0.2;
        stone.rotation.y = tier * 0.7;
        g.add(stone);
      }
      const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.08, 0.1, 10)), mats.bronze);
      lamp.position.y = 0.66;
      const fl = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.075, 0)), mats.flame);
      fl.position.y = 0.78;
      g.add(lamp, fl);
      break;
    }
    case 'yusuf_mesir': {
      // Twin golden wheat amphorae + folded royal sash ring
      for (const sx of [-0.24, 0.24]) {
        const amph = new THREE.Mesh(
          trackGeo(
            new THREE.LatheGeometry(
              [
                new THREE.Vector2(0, 0),
                new THREE.Vector2(0.1, 0),
                new THREE.Vector2(0.22, 0.24),
                new THREE.Vector2(0.16, 0.48),
                new THREE.Vector2(0.08, 0.6),
                new THREE.Vector2(0.14, 0.68),
                new THREE.Vector2(0, 0.66),
              ],
              14,
            ),
          ),
          sx < 0 ? mats.gold : mats.marble,
        );
        amph.position.set(sx, 0, sx < 0 ? -0.05 : 0.08);
        g.add(amph);
      }
      break;
    }
    case 'keluaran_sinai': {
      // Curved ram's horn Shofar sculpted via TubeGeometry
      const shofarCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.52, 0.34, 0),
        new THREE.Vector3(-0.18, 0.16, 0.12),
        new THREE.Vector3(0.2, 0.24, -0.08),
        new THREE.Vector3(0.55, 0.62, 0.04),
      ]);
      g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(shofarCurve, 18, 0.068, 8, false)), mats.parchment));
      const bell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.26, 12, 1, true)), mats.parchment);
      bell.position.set(0.54, 0.6, 0.04);
      bell.rotation.z = -0.82;
      g.add(bell);
      break;
    }
    case 'daniel_singa': {
      // Horned Babylonian incense altar + glowing bronze lamp bowl
      const body = new THREE.Mesh(
        trackGeo(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0, 0),
              new THREE.Vector2(0.32, 0),
              new THREE.Vector2(0.22, 0.18),
              new THREE.Vector2(0.2, 0.6),
              new THREE.Vector2(0.34, 0.72),
              new THREE.Vector2(0.28, 0.8),
              new THREE.Vector2(0, 0.72),
            ],
            8,
          ),
        ),
        mats.stone,
      );
      g.add(body);
      const fl = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.1, 0)), mats.flame);
      fl.position.y = 0.88;
      g.add(fl);
      break;
    }
  }
  return g;
}

/**
 * Builds Subterranean Level 2: Balai Kisah & Artefak Alkitab (-395m).
 * Strictly zero modern objects, high-craft vaulted sandstone architecture,
 * 10 museum paintings + 10 sculpted 3D artifacts + 5 animated period-accurate Biblical NPCs.
 */
export function buildBibleArchiveRig(
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
): BibleArchiveRig {
  const b = BIBLE_ARCHIVE_BOUNDS;
  const group = new THREE.Group();
  group.visible = false;

  const disposableTextures: THREE.Texture[] = [];
  const registerTex = <T extends THREE.Texture | null>(t: T): T => {
    if (t) disposableTextures.push(t);
    return t;
  };

  const floorTex = registerTex(createArchiveFloorMosaicTex());
  const wallTex = registerTex(createSandstoneVaultTex());

  const hallW = b.maxX - b.minX;
  const hallD = b.maxZ - b.minZ;
  const hallH = b.ceilingY - b.floorY;

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(floorTex ? { map: floorTex } : { color: 0xc8b48e }),
      roughness: 0.44,
      metalness: 0.12,
    }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      ...(wallTex ? { map: wallTex } : { color: 0xb79a72 }),
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const vaultMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a5c3d,
      emissive: 0x2d1e10,
      emissiveIntensity: 0.42,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xede2cb, roughness: 0.36, metalness: 0.08 }));
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa69274, roughness: 0.86 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebb93d, emissive: 0x78350f, emissiveIntensity: 0.25, roughness: 0.26, metalness: 0.72 }));
  const bronzeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c6a2e, emissive: 0x451a03, emissiveIntensity: 0.12, roughness: 0.36, metalness: 0.62 }));
  const silverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.26, metalness: 0.78 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c371d, roughness: 0.78 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 }));
  const parchmentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e3c4, roughness: 0.88, side: THREE.DoubleSide }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c46, roughness: 0.8 }));
  const blossomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.72 }));
  const flameMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.9, roughness: 0.2 }));

  // Floor, vaulted ceiling, and perimeter carved sandstone walls (no castShadow on large shells!)
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(hallW, hallD)), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(b.cx, b.floorY, b.cz);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(hallW, hallD)), vaultMat);
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(b.cx, b.ceilingY, b.cz);
  group.add(ceiling);

  const sideGeo = trackGeo(new THREE.PlaneGeometry(hallW, hallH));
  const endGeo = trackGeo(new THREE.PlaneGeometry(hallD, hallH));
  const nWall = new THREE.Mesh(sideGeo, wallMat);
  nWall.position.set(b.cx, b.floorY + hallH * 0.5, b.minZ);
  const sWall = new THREE.Mesh(sideGeo, wallMat);
  sWall.rotation.y = Math.PI;
  sWall.position.set(b.cx, b.floorY + hallH * 0.5, b.maxZ);
  const wWall = new THREE.Mesh(endGeo, wallMat);
  wWall.rotation.y = Math.PI * 0.5;
  wWall.position.set(b.minX, b.floorY + hallH * 0.5, b.cz);
  const eWall = new THREE.Mesh(endGeo, wallMat);
  eWall.rotation.y = -Math.PI * 0.5;
  eWall.position.set(b.maxX, b.floorY + hallH * 0.5, b.cz);
  group.add(nWall, sWall, wWall, eWall);

  // Longitudinal upper cedar cornice beams tying arcade columns cleanly together
  const beamGeo = trackGeo(new THREE.BoxGeometry(hallW - 2.0, 0.72, 0.92));
  for (const bz of [-437.5, -412.5]) {
    const beam = new THREE.Mesh(beamGeo, stoneMat);
    beam.position.set(b.cx, b.ceilingY - 1.15, bz);
    group.add(beam);
  }

  // Sweeping transverse carved stone rib vaults springing strictly from arcade column capitals
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, hallH - 2.2, -12.5),
    new THREE.Vector3(0, hallH - 0.9, -6.5),
    new THREE.Vector3(0, hallH - 0.35, 0),
    new THREE.Vector3(0, hallH - 0.9, 6.5),
    new THREE.Vector3(0, hallH - 2.2, 12.5),
  ]);
  const ribGeo = trackGeo(new THREE.TubeGeometry(ribCurve, 24, 0.44, 7, false));
  for (const rx of [-331.0, -341.0, -355.0, -369.0, -379.0]) {
    const rib = new THREE.Mesh(ribGeo, stoneMat);
    rib.position.set(rx, b.floorY, b.cz);
    group.add(rib);
  }

  // 10 Sculpted Arcade Columns flanking the central gallery + warm oil braziers
  const allFlames: THREE.Mesh[] = [];
  const colProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.02, 0),
    new THREE.Vector2(0.82, 0.55),
    new THREE.Vector2(0.62, 1.0),
    new THREE.Vector2(0.56, hallH - 2.6),
    new THREE.Vector2(0.86, hallH - 1.4),
    new THREE.Vector2(1.08, hallH - 0.6),
    new THREE.Vector2(0, hallH - 0.4),
  ];
  const colGeo = trackGeo(new THREE.LatheGeometry(colProfile, 14));
  const brazierCupGeo = trackGeo(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.35, 0.08), new THREE.Vector2(0.45, 0.28), new THREE.Vector2(0.36, 0.32)], 12));
  const flameGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));

  for (const cx of [-331.0, -341.0, -355.0, -369.0, -379.0]) {
    for (const cz of [-437.5, -412.5]) {
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.position.set(cx, b.floorY, cz);
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.82, 0.08, 6, 16)), bronzeMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(cx, b.floorY + hallH - 1.45, cz);
      group.add(col, ring);

      // Hanging bronze oil sconce on alternating pillars (pure warm Biblical ambiance!)
      if (cx !== -355.0) {
        const cup = new THREE.Mesh(brazierCupGeo, bronzeMat);
        cup.position.set(cx, b.floorY + 3.85, cz + (cz < b.cz ? 0.92 : -0.92));
        const fl = new THREE.Mesh(flameGeo, flameMat);
        fl.position.set(cup.position.x, b.floorY + 4.25, cup.position.z);
        fl.scale.set(0.85, 1.4, 0.85);
        group.add(cup, fl);
        allFlames.push(fl);
      }
    }
  }

  // Central Monumental Spiral Return Pillar Staircase -> Bait Allah Zaman Salomo
  const centralPillar = buildSpiralStairPillar(
    hallH,
    b.pillarRadius,
    marbleMat,
    bronzeMat,
    goldMat,
    flameMat,
    trackGeo,
    'up',
  );
  centralPillar.group.position.set(b.pillarX, b.floorY, b.pillarZ);
  allFlames.push(...centralPillar.flames);
  group.add(centralPillar.group);

  // Sculpted Hanging Bronze Oil Chandeliers (zero modern lights!)
  for (const chx of [-343.0, -367.0]) {
    const ch = new THREE.Group();
    ch.position.set(chx, b.ceilingY - 3.6, b.cz);
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 6)), bronzeMat);
    chain.position.y = 1.8;
    const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.4, 0.12, 8, 24)), goldMat);
    hoop.rotation.x = Math.PI * 0.5;
    ch.add(chain, hoop);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const fl = new THREE.Mesh(flameGeo, flameMat);
      fl.position.set(Math.cos(a) * 2.4, 0.24, Math.sin(a) * 2.4);
      fl.scale.set(0.8, 1.3, 0.8);
      ch.add(fl);
      allFlames.push(fl);
    }
    group.add(ch);
  }

  // 10 Illuminated Museum Murals + 10 Sculpted 3D Artifact Pedestals + Plaques
  const texLoader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;
  const pedestalProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.88, 0),
    new THREE.Vector2(0.76, 0.22),
    new THREE.Vector2(0.46, 0.36),
    new THREE.Vector2(0.42, 0.94),
    new THREE.Vector2(0.78, 1.12),
    new THREE.Vector2(0.84, 1.24),
    new THREE.Vector2(0, 1.24),
  ];
  const pedestalGeo = trackGeo(new THREE.LatheGeometry(pedestalProfile, 16));
  const exhibitRings: THREE.Mesh[] = [];
  const artMats = {
    stone: stoneMat,
    marble: marbleMat,
    gold: goldMat,
    bronze: bronzeMat,
    wood: woodMat,
    silver: silverMat,
    crimson: crimsonMat,
    parchment: parchmentMat,
    foliage: foliageMat,
    blossom: blossomMat,
    flame: flameMat,
  };

  for (const ex of BIBLE_ARCHIVE_EXHIBITS) {
    // Framed High-Res Gallery Painting on Wall
    const fGrp = new THREE.Group();
    fGrp.position.set(ex.wallX, b.floorY + 5.7, ex.wallZ);
    fGrp.rotation.y = ex.wallYaw;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 5.6, 0.32)), goldMat);
    frame.position.z = -0.16;
    const imgMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      emissive: 0x3b2c1a,
      emissiveIntensity: 0.28,
    });
    if (texLoader) {
      const t = registerTex(texLoader.load(EXHIBIT_IMAGE_URLS[ex.id]));
      t.colorSpace = THREE.SRGBColorSpace;
      imgMat.map = t;
    }
    const mural = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.8, 4.9)), trackMat(imgMat));
    mural.position.z = 0.02;
    fGrp.add(frame, mural);
    group.add(fGrp);

    // Sculpted Fluted Pedestal + Unique 3D Artifact Model
    const pGrp = new THREE.Group();
    pGrp.position.set(ex.pedestalX, b.floorY, ex.pedestalZ);
    pGrp.rotation.y = ex.wallYaw;
    const ped = new THREE.Mesh(pedestalGeo, marbleMat);
    const goldBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.82, 0.045, 6, 18)), goldMat);
    goldBand.rotation.x = Math.PI * 0.5;
    goldBand.position.y = 1.18;
    const artifact = buildSculptedArtifactModel(ex.id, artMats, trackGeo);
    artifact.position.y = 1.24;
    pGrp.add(ped, goldBand, artifact);
    group.add(pGrp);

    // Interactive Stone Reading Stand + Glowing Floor Ring
    const sGrp = new THREE.Group();
    sGrp.position.set(ex.spotX, b.floorY, ex.spotZ);
    sGrp.rotation.y = ex.wallYaw;
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 1.15, 8)), bronzeMat);
    post.position.y = 0.575;
    const plaqueTex = registerTex(createArchivePlaqueTex(ex.order, ex.category, ex.accentHex));
    const board = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.92, 0.74, 0.1)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          ...(plaqueTex ? { map: plaqueTex } : { color: ex.accentHex }),
          roughness: 0.35,
        }),
      ),
    );
    board.position.set(0, 1.18, 0.04);
    board.rotation.x = -0.35;
    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.58, 0.78, 20)),
      trackMat(new THREE.MeshBasicMaterial({ color: ex.accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })),
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.05;
    sGrp.add(post, board, ring);
    exhibitRings.push(ring);
    group.add(sGrp);
  }

  // 5 Period-Accurate Animated Biblical NPCs (Scribes, Priest Custodian, Levite Guard, Psalmist)
  const npcMats = createBiblicalNpcMaterials(trackMat);
  const npcRigs: AnimatedBiblicalNpcRig[] = BIBLE_ARCHIVE_NPCS.map((spec, idx) => {
    const r = buildBiblicalNpcRig(spec, npcMats, trackGeo, idx);
    group.add(r.root);
    return r;
  });

  return {
    group,
    update: (elapsed, active) => {
      group.visible = active;
      if (!active) return;

      const pScale = 1 + Math.sin(elapsed * 2.4) * 0.07;
      centralPillar.ring.scale.set(pScale, pScale, 1);

      for (let i = 0; i < exhibitRings.length; i++) {
        const s = 1 + Math.sin(elapsed * 2.5 + i * 0.6) * 0.08;
        exhibitRings[i].scale.set(s, s, 1);
      }
      for (let i = 0; i < allFlames.length; i++) {
        const fl = 1.18 + Math.sin(elapsed * 8.2 + i * 1.9) * 0.22;
        allFlames[i].scale.set(0.8, fl, 0.8);
      }
      updateBiblicalNpcRigs(npcRigs, elapsed);
    },
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
