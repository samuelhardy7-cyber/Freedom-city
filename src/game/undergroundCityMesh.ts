import * as THREE from 'three';
import {
  GEO_SURFACE_PORTAL_PLAZA,
  UNDERGROUND_CITY_BOUNDS,
  UNDERGROUND_CITY_BUILDINGS,
  UNDERGROUND_CITY_NPC_PATROLS,
  UNDERGROUND_CITY_PORTALS,
  UNDERGROUND_INTERCITY_TUNNELS,
  UNDERGROUND_MARKET_STALLS,
  UNDERGROUND_OPEN_CAVE_DWELLINGS,
  UNDERGROUND_OUTPOST_PLAZAS,
  UNDERGROUND_PLANTATIONS,
  UNDERGROUND_RICE_TERRACES,
  UNDERGROUND_VILLAGE_GARDENS,
  getTunnelSettlementPositions,
  type OpenCaveDwellingSpec,
  type RealmNpcPatrol,
  type UndergroundTunnelSpec,
} from './undergroundCity.ts';
import type { CityTextures } from './textures.ts';

export interface UndergroundCityRig {
  surfaceGroup: THREE.Group;
  cavernGroup: THREE.Group;
  update: (elapsed: number, activeInCavern: boolean) => void;
  dispose: () => void;
}

interface PatrolRig {
  patrol: RealmNpcPatrol;
  root: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  totalLen: number;
  cumLens: number[];
}

interface KoiFishRig {
  group: THREE.Group;
  centerX: number;
  centerZ: number;
  orbitR: number;
  speed: number;
  phase: number;
  tail: THREE.Mesh;
}

interface WaterDropRig {
  mesh: THREE.Mesh;
  originX: number;
  originY: number;
  originZ: number;
  phase: number;
}

interface BambooClumpRig {
  group: THREE.Group;
  phase: number;
}

interface IncenseWispRig {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
}

function buildPatrolNpcRig(p: RealmNpcPatrol): PatrolRig {
  const root = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: p.shirtColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: p.pantsColor, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: p.skinColor, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({
    color: p.hatColor ?? 0xd6b370,
    roughness: 0.85,
  });

  // Traditional tunic + batik sash
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.25), shirtMat);
  torso.position.y = 1.04;
  root.add(torso);

  const sash = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.09, 0.27),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 }),
  );
  sash.position.y = 0.82;
  root.add(sash);

  // Woven bamboo harvest basket on back
  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.36, 8),
    hatMat,
  );
  basket.position.set(0, 1.08, -0.2);
  root.add(basket);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skinMat);
  head.position.y = 1.48;
  root.add(head);

  // Traditional conical bamboo/straw Caping / Douli hat
  const strawHat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 12), hatMat);
  strawHat.position.y = 1.62;
  root.add(strawHat);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.16), pantsMat);
  legL.position.set(-0.11, 0.36, 0);
  root.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.16), pantsMat);
  legR.position.set(0.11, 0.36, 0);
  root.add(legR);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), shirtMat);
  armL.position.set(-0.29, 1.02, 0);
  root.add(armL);

  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), shirtMat);
  armR.position.set(0.29, 1.02, 0);
  root.add(armR);

  const cumLens: number[] = [0];
  let totalLen = 0;
  for (let i = 0; i < p.waypoints.length; i++) {
    const a = p.waypoints[i];
    const b = p.waypoints[(i + 1) % p.waypoints.length];
    totalLen += Math.hypot(b.x - a.x, b.z - a.z);
    cumLens.push(totalLen);
  }
  root.position.set(p.waypoints[0].x, p.waypoints[0].y, p.waypoints[0].z);

  return { patrol: p, root, legL, legR, armL, armR, totalLen: Math.max(1, totalLen), cumLens };
}

function stepPatrolRigs(rigs: PatrolRig[], elapsed: number): void {
  for (let i = 0; i < rigs.length; i++) {
    const r = rigs[i];
    const d = (elapsed * r.patrol.speed + i * 7.5) % r.totalLen;
    let seg = 0;
    for (let s = 0; s < r.patrol.waypoints.length; s++) {
      if (d <= r.cumLens[s + 1]) {
        seg = s;
        break;
      }
    }
    const a = r.patrol.waypoints[seg];
    const b = r.patrol.waypoints[(seg + 1) % r.patrol.waypoints.length];
    const segLen = Math.max(0.01, r.cumLens[seg + 1] - r.cumLens[seg]);
    const t = (d - r.cumLens[seg]) / segLen;
    r.root.position.set(a.x + (b.x - a.x) * t, a.y, a.z + (b.z - a.z) * t);
    r.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    const swing = Math.sin(elapsed * 5.2 + i) * 0.4;
    r.legL.rotation.x = swing;
    r.legR.rotation.x = -swing;
    r.armL.rotation.x = -swing * 0.65;
    r.armR.rotation.x = swing * 0.65;
  }
}

function makeWoodPlaqueTexture(
  titleText: string,
  subtitleText: string,
  badgeText: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 768, 192);
    grad.addColorStop(0, '#3a140d');
    grad.addColorStop(0.5, '#4e1c13');
    grad.addColorStop(1, '#2b0e08');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 192);

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 752, 176);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 732, 156);

    ctx.fillStyle = '#991b1b';
    ctx.fillRect(194, 22, 380, 28);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 16px serif';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, 384, 42);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 31px serif';
    ctx.fillText(titleText, 384, 100);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '600 19px serif';
    ctx.fillText(subtitleText, 384, 146);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Carved stone & Sumi-e brush calligraphy texture spelling "Higayon" in Mandarin calligraphy:
 * 希 伽 詠 (Xī Jiā Yǒng — "Sublime Song of Contemplation / Higayon") with vermilion seal chop.
 */
function makeMandarinHigayonCalligraphyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Weathered carved rammed-earth & limestone tablet
    const grad = ctx.createLinearGradient(0, 0, 1024, 512);
    grad.addColorStop(0, '#5a3f28');
    grad.addColorStop(0.5, '#715137');
    grad.addColorStop(1, '#4d3521');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle stone chisel & masonry texture lines
    ctx.strokeStyle = 'rgba(30, 18, 10, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 64; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Carved gold & cinnabar border frame
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 14;
    ctx.strokeRect(18, 18, 988, 476);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.strokeRect(34, 34, 956, 444);

    // Inner parchment-stone recessed panel
    ctx.fillStyle = '#dec9a4';
    ctx.fillRect(58, 56, 908, 400);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.strokeRect(64, 62, 896, 388);

    // Subtle ink-wash stone grain inside parchment
    ctx.fillStyle = 'rgba(92, 60, 32, 0.08)';
    for (let i = 0; i < 42; i++) {
      ctx.fillRect(((i * 197) % 860) + 76, ((i * 113) % 340) + 74, 28, 6);
    }

    // Large Mandarin Brush Calligraphy for HIGAYON: 希 伽 詠
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(28, 15, 7, 0.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#1c120c';
    ctx.font = 'bold 172px "Noto Serif SC", "Songti SC", "PMingLiU", "KaiTi", serif';
    ctx.fillText('希  伽  詠', 506, 226);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    // Classical Chinese subtitle plaque + phonetic inscription
    ctx.fillStyle = '#6b2718';
    ctx.font = 'bold 34px "Noto Serif SC", "KaiTi", serif';
    ctx.fillText('默 思 古 韻   ·   H I G A Y O N', 506, 388);

    // Traditional vermilion square seal chop stamp (印章) on lower-left
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(102, 316, 78, 78);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3;
    ctx.strokeRect(106, 320, 70, 70);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 26px serif';
    ctx.fillText('希伽', 141, 340);
    ctx.fillText('詠印', 141, 372);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface TraditionalPalette {
  redLacquerMat: THREE.MeshStandardMaterial;
  darkTimberMat: THREE.MeshStandardMaterial;
  stoneMat: THREE.MeshStandardMaterial;
  clayTileMat: THREE.MeshStandardMaterial;
  lanternSilkMat: THREE.MeshStandardMaterial;
  goldLeafMat: THREE.MeshStandardMaterial;
  paperGlowMat: THREE.MeshStandardMaterial;
  bambooMat: THREE.MeshStandardMaterial;
  peachBlossomMat: THREE.MeshStandardMaterial;
  loessEarthMat: THREE.MeshStandardMaterial;
  thatchMat: THREE.MeshStandardMaterial;
  terracottaMat: THREE.MeshStandardMaterial;
}

function buildRedSilkLantern(
  pal: TraditionalPalette,
  scale = 1.0,
): THREE.Group {
  const pivot = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02 * scale, 0.02 * scale, 0.42 * scale, 6),
    pal.darkTimberMat,
  );
  cord.position.y = -0.21 * scale;
  pivot.add(cord);

  const capTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.22 * scale, 0.08 * scale, 10),
    pal.goldLeafMat,
  );
  capTop.position.y = -0.42 * scale;
  pivot.add(capTop);

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.32 * scale, 12, 10),
    pal.lanternSilkMat,
  );
  body.scale.set(1.0, 0.85, 1.0);
  body.position.y = -0.68 * scale;
  pivot.add(body);

  const capBot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.14 * scale, 0.07 * scale, 10),
    pal.goldLeafMat,
  );
  capBot.position.y = -0.95 * scale;
  pivot.add(capBot);

  const tassel = new THREE.Mesh(
    new THREE.ConeGeometry(0.06 * scale, 0.26 * scale, 6),
    pal.goldLeafMat,
  );
  tassel.rotation.x = Math.PI;
  tassel.position.y = -1.12 * scale;
  pivot.add(tassel);

  return pivot;
}

/**
 * Flush carved stone-step & timber Paifang–Candi portal gatehouse (ZERO mechanical lifts/wheels).
 */
function buildAncientStoneGatePortal(
  pal: TraditionalPalette,
  titleText: string,
  subtitleText: string,
  badgeText: string,
  compactMode: boolean,
  swayingLanterns: THREE.Object3D[],
): THREE.Group {
  const g = new THREE.Group();
  const padRadius = compactMode ? 4.4 : 5.2;

  // Flush carved andesite stone & teak stepped threshold (0.08m high so carts drive cleanly across)
  const stoneRim = new THREE.Mesh(
    new THREE.CylinderGeometry(padRadius + 0.35, padRadius + 0.55, 0.08, 8),
    pal.stoneMat,
  );
  stoneRim.position.y = 0.04;
  g.add(stoneRim);

  const timberDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(padRadius - 0.15, padRadius - 0.15, 0.1, 8),
    pal.darkTimberMat,
  );
  timberDeck.position.y = 0.05;
  g.add(timberDeck);

  // Inner stone staircase relief ring
  const inlayRing = new THREE.Mesh(
    new THREE.TorusGeometry(padRadius * 0.65, 0.06, 6, 8),
    pal.goldLeafMat,
  );
  inlayRing.rotation.x = Math.PI * 0.5;
  inlayRing.position.y = 0.11;
  g.add(inlayRing);

  const archZ = compactMode ? 0 : -5.8;
  const colX = compactMode ? 4.6 : 5.1;
  const beamW = compactMode ? 10.6 : 11.6;
  const beamH = compactMode ? 5.6 : 6.1;

  for (const sx of [-colX, colX]) {
    // Stepped Nusantara Candi-style stone pedestal + Chinese drum base
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.64, 0.62, 8),
      pal.stoneMat,
    );
    plinth.position.set(sx, 0.31, archZ);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, beamH, 10),
      pal.redLacquerMat,
    );
    col.position.set(sx, beamH * 0.5 + 0.2, archZ);
    g.add(plinth, col);

    const lantern = buildRedSilkLantern(pal, 0.92);
    lantern.position.set(sx + (sx < 0 ? 0.85 : -0.85), beamH - 0.35, archZ);
    g.add(lantern);
    swayingLanterns.push(lantern);
  }

  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(beamW, 0.55, 0.72),
    pal.redLacquerMat,
  );
  lintel.position.set(0, beamH - 0.25, archZ);
  g.add(lintel);

  const upperBeam = new THREE.Mesh(
    new THREE.BoxGeometry(beamW + 0.8, 0.95, 0.96),
    pal.darkTimberMat,
  );
  upperBeam.position.set(0, beamH + 0.65, archZ);
  g.add(upperBeam);

  // Upturned dark clay-tile Paifang–Joglo roof with ancient dragon/kalpataru clay ridge finial
  const roofMain = new THREE.Mesh(
    new THREE.BoxGeometry(beamW + 2.0, 0.34, 1.8),
    pal.clayTileMat,
  );
  roofMain.position.set(0, beamH + 1.25, archZ);
  g.add(roofMain);

  for (const sx of [-1, 1]) {
    const eave = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.26, 1.9),
      pal.clayTileMat,
    );
    eave.position.set(sx * (beamW * 0.5 + 1.3), beamH + 1.48, archZ);
    eave.rotation.z = sx * 0.34;
    g.add(eave);
  }

  // Carved ceramic temple ridge ornament & bronze lotus finial on crown
  const ridgeCap = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.36, 0.52),
    pal.goldLeafMat,
  );
  ridgeCap.position.set(0, beamH + 1.62, archZ);
  const kalpataru = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.1, 6),
    pal.goldLeafMat,
  );
  kalpataru.position.set(0, beamH + 2.25, archZ);
  g.add(ridgeCap, kalpataru);

  const signTex = makeWoodPlaqueTexture(titleText, subtitleText, badgeText);
  const signGeo = new THREE.PlaneGeometry(compactMode ? 7.2 : 8.4, 1.65);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const frontSign = new THREE.Mesh(signGeo, signMat);
  frontSign.position.set(0, beamH + 0.55, archZ + 0.52);
  const backSign = new THREE.Mesh(signGeo, signMat);
  backSign.position.set(0, beamH + 0.55, archZ - 0.52);
  backSign.rotation.y = Math.PI;
  g.add(frontSign, backSign);

  return g;
}

function buildBambooClump(pal: TraditionalPalette, count = 5, baseHeight = 4.6): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + 0.3;
    const rad = i === 0 ? 0 : 0.45 + (i % 2) * 0.35;
    const h = baseHeight * (0.78 + ((i * 37) % 10) * 0.04);
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.085, h, 6),
      pal.bambooMat,
    );
    stalk.position.set(Math.cos(ang) * rad, h * 0.5, Math.sin(ang) * rad);
    stalk.rotation.z = Math.cos(ang) * 0.06;
    stalk.rotation.x = Math.sin(ang) * 0.06;
    g.add(stalk);

    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55, 0),
      pal.bambooMat,
    );
    canopy.scale.set(1.2, 0.65, 1.2);
    canopy.position.set(Math.cos(ang) * rad * 1.2, h - 0.2, Math.sin(ang) * rad * 1.2);
    g.add(canopy);
  }
  return g;
}

function buildPeachBlossomTree(pal: TraditionalPalette, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.8 * scale, 7),
    pal.darkTimberMat,
  );
  trunk.position.y = 1.4 * scale;
  trunk.rotation.z = 0.1;
  g.add(trunk);

  const puffs = [
    [0, 3.2, 0, 1.35],
    [-0.95, 2.75, 0.55, 1.05],
    [0.95, 2.85, -0.45, 1.1],
    [0.25, 3.65, 0.6, 0.95],
  ];
  for (const [px, py, pz, pr] of puffs) {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(pr * scale, 1),
      pal.peachBlossomMat,
    );
    puff.scale.set(1.15, 0.82, 1.15);
    puff.position.set(px * scale, py * scale, pz * scale);
    g.add(puff);
  }
  return g;
}

function buildTerracottaJarCluster(pal: TraditionalPalette): THREE.Group {
  const g = new THREE.Group();
  for (const [jx, jz, s] of [
    [0, 0, 1.0],
    [0.62, 0.25, 0.82],
    [-0.45, 0.42, 0.72],
  ]) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34 * s, 10, 8), pal.terracottaMat);
    body.scale.set(1, 1.25, 1);
    body.position.set(jx, 0.4 * s, jz);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.22 * s, 0.14 * s, 8), pal.clayTileMat);
    rim.position.set(jx, 0.82 * s, jz);
    g.add(body, rim);
  }
  return g;
}

/**
 * Multi-part Ancient Chinese × Nusantara Village Architecture:
 * - Carved granite & Candi stepped plinth
 * - Red-lacquer pillars + warm rice-paper lattice windows + Gebyok timber gallery
 * - Curved upturned-eave clay-tile roofs, Nusantara Joglo crown, or Fujian Tulou–Lumbung granary
 */
function buildSculptedChineseBuilding(
  item: (typeof UNDERGROUND_CITY_BUILDINGS)[number],
  pal: TraditionalPalette,
  swayingLanterns: THREE.Object3D[],
): THREE.Group {
  const s = item.spec;
  const g = new THREE.Group();

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xede0cc, roughness: 0.86 });
  const woodWallMat = new THREE.MeshStandardMaterial({ color: s.primaryColor, roughness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: s.accentColor, roughness: 0.65 });

  const isCaveBuilding = s.id === 'geo_rumah_gua_barat' || s.id === 'geo_rumah_gua_timur';
  const isNusantaraJoglo = s.id === 'geo_warung_makan_s' || s.id === 'geo_balai_tani_s';

  // 1. Hand-cut granite stepped plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(s.width + 1.0, 0.8, s.depth + 1.0), pal.stoneMat);
  plinth.position.y = 0.4;
  g.add(plinth);

  // 2. Lower timber & lime-plaster / loess earthen hall
  const podiumH = s.height * 0.56;
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(s.width, podiumH, s.depth),
    isCaveBuilding ? pal.loessEarthMat : plasterMat,
  );
  podium.position.y = podiumH * 0.5 + 0.35;
  g.add(podium);

  // 3. Upper timber gallery tier
  const upperH = s.height * 0.42;
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(s.width * 0.84, upperH, s.depth * 0.84),
    isCaveBuilding ? pal.loessEarthMat : woodWallMat,
  );
  upper.position.y = podiumH + upperH * 0.5 + 0.25;
  g.add(upper);

  // 4. Red lacquer timber corner pillars & warm rice-paper window belts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.32, s.height * 0.94, 8),
        pal.redLacquerMat,
      );
      col.position.set(sx * (s.width * 0.49), s.height * 0.47, sz * (s.depth * 0.49));
      g.add(col);
    }
  }

  const lowerWindowBand = new THREE.Mesh(
    new THREE.BoxGeometry(s.width + 0.1, 1.35, s.depth + 0.1),
    pal.paperGlowMat,
  );
  lowerWindowBand.position.y = podiumH * 0.58;

  const timberBelt = new THREE.Mesh(
    new THREE.BoxGeometry(s.width + 0.5, 0.45, s.depth + 0.5),
    pal.darkTimberMat,
  );
  timberBelt.position.y = podiumH + 0.15;

  const upperWindowBand = new THREE.Mesh(
    new THREE.BoxGeometry(s.width * 0.85, upperH * 0.45, s.depth * 0.85),
    pal.paperGlowMat,
  );
  upperWindowBand.position.y = podiumH + upperH * 0.56;
  g.add(lowerWindowBand, timberBelt, upperWindowBand);

  const midEave = new THREE.Mesh(
    new THREE.BoxGeometry(s.width + 2.2, 0.36, s.depth + 2.2),
    pal.clayTileMat,
  );
  midEave.position.y = podiumH + 0.45;
  g.add(midEave);

  // 5. Roof Crown fusing Ancient Chinese + Ancient Indonesian silhouettes
  if (s.id === 'geo_hydro_dome') {
    // Circular Fujian Tulou × Lumbung Padi earthen granary tower
    const tulouWall = new THREE.Mesh(
      new THREE.CylinderGeometry(5.1, 5.4, 3.2, 20),
      pal.loessEarthMat,
    );
    tulouWall.position.y = s.height + 1.4;
    const tulouRoof = new THREE.Mesh(
      new THREE.ConeGeometry(6.4, 3.0, 20),
      pal.clayTileMat,
    );
    tulouRoof.position.y = s.height + 4.35;
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 8),
      pal.goldLeafMat,
    );
    finial.position.y = s.height + 5.95;
    g.add(tulouWall, tulouRoof, finial);
  } else if (s.id === 'geo_reactor_hall') {
    // Kelenteng × Nusantara Candi double-tiered golden-ridged temple crown
    const lowerRoof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(s.width, s.depth) * 0.64, 2.5, 4),
      pal.clayTileMat,
    );
    lowerRoof.rotation.y = Math.PI * 0.25;
    lowerRoof.position.y = s.height + 0.9;

    const topRoof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(s.width, s.depth) * 0.45, 2.4, 4),
      accentMat,
    );
    topRoof.rotation.y = Math.PI * 0.25;
    topRoof.position.y = s.height + 2.6;

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.42, 0.55),
      pal.goldLeafMat,
    );
    ridge.position.y = s.height + 3.6;
    g.add(lowerRoof, topRoof, ridge);
  } else if (isNusantaraJoglo) {
    // Nusantara Joglo Tajug tiered pyramidal clay & timber roof
    const jogloBase = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(s.width, s.depth) * 0.66, 2.0, 4),
      pal.clayTileMat,
    );
    jogloBase.rotation.y = Math.PI * 0.25;
    jogloBase.position.y = s.height + 0.8;

    const jogloTop = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(s.width, s.depth) * 0.34, 2.4, 4),
      pal.darkTimberMat,
    );
    jogloTop.rotation.y = Math.PI * 0.25;
    jogloTop.position.y = s.height + 2.4;

    const mahkota = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.95, 6),
      pal.goldLeafMat,
    );
    mahkota.position.y = s.height + 3.9;
    g.add(jogloBase, jogloTop, mahkota);
  } else {
    const roofW = s.width * 0.98 + 2.0;
    const roofD = s.depth * 0.98 + 2.0;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(roofW, roofD) * 0.62, 3.0, 4),
      isCaveBuilding ? pal.thatchMat : pal.clayTileMat,
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = s.height + 1.25;

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(s.width * 0.52, 0.38, 0.46),
      pal.darkTimberMat,
    );
    ridge.position.y = s.height + 2.65;
    g.add(roof, ridge);
  }

  // 6. Grand Carved Timber / Candi Bentar Porch Doorway with hanging Red Silk Lanterns
  const doorDx = item.entrance.doorX - s.x;
  const doorDz = item.entrance.doorZ - s.z;
  const doorGroup = new THREE.Group();
  doorGroup.position.set(doorDx, 0, doorDz);
  doorGroup.rotation.y = item.entrance.yaw;

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.5, 0.52), pal.redLacquerMat);
  doorFrame.position.set(0, 1.75, 0.12);
  const woodDoor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.56), pal.darkTimberMat);
  woodDoor.position.set(0, 1.45, 0.12);
  const porchCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.34, 2.2), pal.clayTileMat);
  porchCanopy.position.set(0, 3.65, 0.95);
  doorGroup.add(doorFrame, woodDoor, porchCanopy);

  if (s.id === 'geo_reactor_hall') {
    // Nusantara Candi Bentar stepped sandstone split pillars flanking temple steps
    for (const side of [-1, 1]) {
      const candiPillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 1.15), pal.stoneMat);
      candiPillar.position.set(side * 2.75, 1.9, 1.85);
      const candiCrown = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.2, 4), pal.stoneMat);
      candiCrown.rotation.y = Math.PI * 0.25;
      candiCrown.position.set(side * 2.75, 4.3, 1.85);
      doorGroup.add(candiPillar, candiCrown);
    }
  }

  for (const lx of [-1.8, 1.8]) {
    const lantern = buildRedSilkLantern(pal, 0.78);
    lantern.position.set(lx, 3.5, 1.65);
    doorGroup.add(lantern);
    swayingLanterns.push(lantern);
  }
  g.add(doorGroup);

  g.position.set(s.x, UNDERGROUND_CITY_BOUNDS.floorY, s.z);
  return g;
}

/**
 * Deep open-arch Yaodong × Nusantara Cave House with visible antique interior furniture:
 * Wooden dipan bed with blanket, low tea table + celadon teapot, storage shelf with terracotta jars, stools & glowing lantern.
 */
function buildFurnishedOpenCaveDwelling(
  spec: OpenCaveDwellingSpec,
  pal: TraditionalPalette,
  swayingLanterns: THREE.Object3D[],
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(spec.x, UNDERGROUND_CITY_BOUNDS.floorY, spec.z);
  g.rotation.y = spec.yaw;

  const roomW = 8.4;
  const roomH = 4.6;
  const roomD = 3.6;

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe7d8c3, roughness: 0.88 });
  const blanketMat = new THREE.MeshStandardMaterial({
    color: spec.styleVariant === 'yaodong_north' ? 0x991b1b : 0xb45309,
    roughness: 0.8,
  });
  const teaCupMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35 });

  // Stone threshold floor inside cave
  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.14, roomD + 0.8), pal.stoneMat);
  floorDeck.position.set(0, 0.07, 0.4);
  g.add(floorDeck);

  // Recessed interior back & side earthen/plaster walls + vaulted top arch
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.45), plasterMat);
  backWall.position.set(0, roomH * 0.5, -roomD * 0.45);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.15, roomH, roomD + 0.4), pal.loessEarthMat);
  leftWall.position.set(-roomW * 0.44, roomH * 0.5, 0.1);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.15, roomH, roomD + 0.4), pal.loessEarthMat);
  rightWall.position.set(roomW * 0.44, roomH * 0.5, 0.1);
  const topVault = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.8, 0.85, roomD + 0.8), pal.loessEarthMat);
  topVault.position.set(0, roomH + 0.25, 0.15);
  g.add(backWall, leftWall, rightWall, topVault);

  // Carved stone facade archway + upturned clay eave + timber lintel
  const frontTopBeam = new THREE.Mesh(new THREE.BoxGeometry(roomW + 1.0, 0.45, 0.65), pal.darkTimberMat);
  frontTopBeam.position.set(0, roomH - 0.15, roomD * 0.5);
  const clayEave = new THREE.Mesh(new THREE.BoxGeometry(roomW + 1.6, 0.28, 1.35), pal.clayTileMat);
  clayEave.position.set(0, roomH + 0.25, roomD * 0.5 + 0.35);
  clayEave.rotation.x = 0.14;
  g.add(frontTopBeam, clayEave);

  for (const sx of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, roomH - 0.2, 8), pal.redLacquerMat);
    col.position.set(sx * (roomW * 0.36), roomH * 0.5 - 0.1, roomD * 0.48);
    g.add(col);
  }

  // ---- VISIBLE INTERIOR FURNITURE INSIDE CAVE DWELLING ----
  // 1. Wooden Kang / Dipan Daybed with woven mat & folded batik/red quilt (left side inside room)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 1.35), pal.darkTimberMat);
  bedFrame.position.set(-2.0, 0.35, -0.55);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 1.18), pal.paperGlowMat);
  mattress.position.set(-2.0, 0.62, -0.55);
  const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.2, 1.22), blanketMat);
  quilt.position.set(-2.35, 0.64, -0.55);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 1.35), pal.darkTimberMat);
  headboard.position.set(-3.1, 0.72, -0.55);
  g.add(bedFrame, mattress, quilt, headboard);

  // 2. Low wooden tea table (Meja Teh) + celadon teapot + 2 wooden stools (center-right)
  const teaTop = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 0.95), pal.darkTimberMat);
  teaTop.position.set(0.75, 0.58, 0.15);
  const teaLegs = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.44, 0.7), pal.redLacquerMat);
  teaLegs.position.set(0.75, 0.34, 0.15);
  const teapot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.22, 8), teaCupMat);
  teapot.position.set(0.75, 0.72, 0.15);
  for (const sx of [-0.95, 0.95]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.42, 8), pal.darkTimberMat);
    stool.position.set(0.75 + sx, 0.35, 0.15);
    g.add(stool);
  }
  g.add(teaTop, teaLegs, teapot);

  // 3. Carved wooden cabinet / shelf with ceramic rice jars (right back corner)
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.85, 0.58), pal.darkTimberMat);
  shelfFrame.position.set(2.55, 1.05, -0.95);
  const jar1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), pal.terracottaMat);
  jar1.scale.set(1, 1.2, 1);
  jar1.position.set(2.35, 2.25, -0.95);
  const jar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 8), teaCupMat);
  jar2.position.set(2.8, 2.15, -0.95);
  g.add(shelfFrame, jar1, jar2);

  // 4. Warm interior paper lantern mounted on back cave wall + front swaying silk lantern
  const backLantern = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.95, 0.22), pal.paperGlowMat);
  backLantern.position.set(0.2, 2.4, -1.25);
  g.add(backLantern);

  const frontLantern = buildRedSilkLantern(pal, 0.72);
  frontLantern.position.set(0, roomH - 0.2, roomD * 0.52);
  g.add(frontLantern);
  swayingLanterns.push(frontLantern);

  return g;
}

/**
 * Traditional Open-Air Market Stall (Pasar Desa Cina-Nusantara) with wood awning,
 * batik/silk canopy cloth, rice/spice sacks, terracotta jars, and hanging silk lantern.
 */
function buildTraditionalMarketStall(
  x: number,
  z: number,
  yaw: number,
  clothColor: number,
  goodsKind: 'rice_spices' | 'tea_herbs' | 'pottery_batik' | 'fruits_baskets',
  pal: TraditionalPalette,
  swayingLanterns: THREE.Object3D[],
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, UNDERGROUND_CITY_BOUNDS.floorY, z);
  g.rotation.y = yaw;

  const clothMat = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.75 });
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.9 });

  // Bamboo & timber stall posts
  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.75, 6), pal.darkTimberMat);
      post.position.set(sx, 1.375, sz);
      g.add(post);
    }
  }

  // Sloped fabric & thatch stall canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.55), clothMat);
  canopy.position.set(0, 2.78, 0);
  canopy.rotation.x = 0.12;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.46, 0.22, 0.18), pal.goldLeafMat);
  trim.position.set(0, 2.58, 1.22);
  g.add(canopy, trim);

  // Wooden counter bench
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.85, 0.92), pal.darkTimberMat);
  counter.position.set(0, 0.425, 0);
  g.add(counter);

  if (goodsKind === 'rice_spices') {
    for (let i = 0; i < 3; i++) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), sackMat);
      sack.scale.set(1.1, 0.8, 1.0);
      sack.position.set(-0.8 + i * 0.78, 1.02, 0);
      g.add(sack);
    }
  } else if (goodsKind === 'tea_herbs') {
    for (let i = 0; i < 3; i++) {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.24, 8), pal.thatchMat);
      basket.position.set(-0.82 + i * 0.82, 0.96, 0);
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 6), pal.bambooMat);
      leaves.scale.set(1, 0.45, 1);
      leaves.position.set(-0.82 + i * 0.82, 1.08, 0);
      g.add(basket, leaves);
    }
  } else if (goodsKind === 'pottery_batik') {
    const potA = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), pal.terracottaMat);
    potA.position.set(-0.7, 1.08, 0);
    const bolt1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 8), clothMat);
    bolt1.rotation.z = Math.PI * 0.5;
    bolt1.position.set(0.45, 1.0, 0);
    g.add(potA, bolt1);
  } else {
    const fruitColors = [0xf59e0b, 0xdc2626, 0x16a34a];
    for (let i = 0; i < 3; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.62), pal.darkTimberMat);
      crate.position.set(-0.8 + i * 0.8, 0.96, 0);
      const pile = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: fruitColors[i], roughness: 0.72 }),
      );
      pile.position.set(-0.8 + i * 0.8, 1.12, 0);
      g.add(crate, pile);
    }
  }

  const lantern = buildRedSilkLantern(pal, 0.58);
  lantern.position.set(-1.15, 2.55, 1.15);
  g.add(lantern);
  swayingLanterns.push(lantern);

  return g;
}

/**
 * Splits a tunnel [start, end] span into wall segments that do NOT overlap
 * the Central Village Hub, any Outpost courtyard, or any crossing tunnel.
 */
function computeOpenWallIntervals(t: UndergroundTunnelSpec): Array<[number, number]> {
  const blocked: Array<[number, number]> = [];
  const b = UNDERGROUND_CITY_BOUNDS;
  const halfW = t.roadWidth * 0.5 + 0.8;

  if (t.axis === 'x' && t.crossCenter >= b.minZ - halfW && t.crossCenter <= b.maxZ + halfW) {
    blocked.push([b.minX - 1.5, b.maxX + 1.5]);
  } else if (t.axis === 'z' && t.crossCenter >= b.minX - halfW && t.crossCenter <= b.maxX + halfW) {
    blocked.push([b.minZ - 1.5, b.maxZ + 1.5]);
  }

  for (const o of UNDERGROUND_OUTPOST_PLAZAS) {
    if (t.axis === 'x' && t.crossCenter >= o.minZ - halfW && t.crossCenter <= o.maxZ + halfW) {
      blocked.push([o.minX - 0.5, o.maxX + 0.5]);
    } else if (t.axis === 'z' && t.crossCenter >= o.minX - halfW && t.crossCenter <= o.maxX + halfW) {
      blocked.push([o.minZ - 0.5, o.maxZ + 0.5]);
    }
  }

  for (const other of UNDERGROUND_INTERCITY_TUNNELS) {
    if (other.axis === t.axis) continue;
    const oHalf = other.roadWidth * 0.5 + 0.8;
    if (t.crossCenter >= other.start - 2 && t.crossCenter <= other.end + 2) {
      blocked.push([other.crossCenter - oHalf, other.crossCenter + oHalf]);
    }
  }

  blocked.sort((a, c) => a[0] - c[0]);
  const merged: Array<[number, number]> = [];
  for (const seg of blocked) {
    if (merged.length === 0 || seg[0] > merged[merged.length - 1][1]) {
      merged.push([seg[0], seg[1]]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], seg[1]);
    }
  }

  const res: Array<[number, number]> = [];
  let cursor = t.start;
  for (const [bs, be] of merged) {
    if (bs > cursor + 1.5 && cursor < t.end) {
      res.push([cursor, Math.min(t.end, bs)]);
    }
    cursor = Math.max(cursor, be);
  }
  if (cursor + 1.5 < t.end) {
    res.push([cursor, t.end]);
  }
  return res;
}

export function buildUndergroundCityMeshes(
  textures: CityTextures,
  highQuality: boolean,
): UndergroundCityRig {
  const surfaceGroup = new THREE.Group();
  surfaceGroup.name = 'geo_surface_portal_island';
  const cavernGroup = new THREE.Group();
  cavernGroup.name = 'geo_underground_cavern_city';

  const swayingLanterns: THREE.Object3D[] = [];
  const waterwheels: THREE.Object3D[] = [];
  const koiFishes: KoiFishRig[] = [];
  const waterDrops: WaterDropRig[] = [];
  const bambooClumps: BambooClumpRig[] = [];
  const incenseWisps: IncenseWispRig[] = [];

  const pal: TraditionalPalette = {
    redLacquerMat: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48, metalness: 0.08 }),
    darkTimberMat: new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.78 }),
    stoneMat: new THREE.MeshStandardMaterial({
      map: textures.sidewalkMap,
      color: 0xa8a29e,
      roughness: 0.84,
      metalness: 0.04,
    }),
    clayTileMat: new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.75 }),
    lanternSilkMat: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xea580c,
      emissiveIntensity: 0.92,
      roughness: 0.55,
    }),
    goldLeafMat: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.2,
      roughness: 0.42,
      metalness: 0.25,
    }),
    paperGlowMat: new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.7,
    }),
    bambooMat: new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.75 }),
    peachBlossomMat: new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.8 }),
    loessEarthMat: new THREE.MeshStandardMaterial({
      color: 0x6b4f35,
      roughness: 0.92,
      metalness: 0.02,
    }),
    thatchMat: new THREE.MeshStandardMaterial({ color: 0xa17c42, roughness: 0.9 }),
    terracottaMat: new THREE.MeshStandardMaterial({ color: 0x9a4c28, roughness: 0.78 }),
  };

  const cobbleRoadMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0x78716c,
    roughness: 0.88,
  });

  const p = GEO_SURFACE_PORTAL_PLAZA;
  const b = UNDERGROUND_CITY_BOUNDS;

  // =========================================================================
  // 1. LIBERTY SURFACE COURTYARD + 7 CITY ANCIENT STONE STAIRCASE PORTALS
  // =========================================================================
  const deckW = p.maxX - p.minX;
  const deckD = p.maxZ - p.minZ;
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(deckW, 3.8, deckD), seawallMat);
  foundation.position.set(p.cx, -1.85, p.cz);
  surfaceGroup.add(foundation);

  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.6, 0.28, deckD - 0.6), pal.stoneMat);
  deckTop.position.set(p.cx, 0.08, p.cz);
  deckTop.receiveShadow = highQuality;
  surfaceGroup.add(deckTop);

  const approachLane = new THREE.Mesh(new THREE.BoxGeometry(24, 0.06, 8.6), cobbleRoadMat);
  approachLane.position.set(141.5, 0.21, -80);
  approachLane.receiveShadow = highQuality;
  surfaceGroup.add(approachLane);

  const addSurfaceWall = (x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, d), seawallMat);
    wall.position.set(x, 0.68, z);
    surfaceGroup.add(wall);
  };
  addSurfaceWall(p.cx, p.minZ + 0.3, deckW, 0.6);
  addSurfaceWall(p.cx, p.maxZ - 0.3, deckW, 0.6);
  addSurfaceWall(p.maxX - 0.3, p.cz, 0.6, deckD);
  addSurfaceWall(p.minX + 0.3, (p.minZ + -85.8) * 0.5, 0.6, -85.8 - p.minZ);
  addSurfaceWall(p.minX + 0.3, (-74.2 + p.maxZ) * 0.5, 0.6, p.maxZ - -74.2);

  for (const [cx, cz] of [
    [p.minX + 4.8, p.minZ + 4.8],
    [p.maxX - 4.8, p.minZ + 4.8],
    [p.minX + 4.8, p.maxZ - 4.8],
    [p.maxX - 4.8, p.maxZ - 4.8],
  ] as const) {
    const clump = buildBambooClump(pal, 4, 4.4);
    clump.position.set(cx, p.groundY, cz);
    surfaceGroup.add(clump);
    bambooClumps.push({ group: clump, phase: cx * 0.15 });
  }
  const jarsSurf = buildTerracottaJarCluster(pal);
  jarsSurf.position.set(p.portalX - 7.5, p.groundY, p.portalZ + 6.5);
  surfaceGroup.add(jarsSurf);

  const surfGate = buildAncientStoneGatePortal(
    pal,
    'GERBANG DESA KUNO HIGAYON (希伽詠)',
    'TURUN TANGGA BATU KUNO · TEKAN E (-168M)',
    'TEROWONGAN DESA CINA–NUSANTARA',
    false,
    swayingLanterns,
  );
  surfGate.position.set(p.portalX, p.portalY, p.portalZ);
  surfaceGroup.add(surfGate);

  for (let i = 1; i < UNDERGROUND_CITY_PORTALS.length; i++) {
    const pt = UNDERGROUND_CITY_PORTALS[i];
    const cityGate = buildAncientStoneGatePortal(
      pal,
      `GERBANG DESA KUNO (${pt.shortCode})`,
      `MASUK DARI ${pt.cityName.toUpperCase()} → TEKAN E`,
      'TANGGA BATU TEROWONGAN · -168M',
      true,
      swayingLanterns,
    );
    cityGate.position.set(pt.surfaceX, pt.surfaceY, pt.surfaceZ);
    cityGate.rotation.y = pt.archYaw;
    surfaceGroup.add(cityGate);
  }

  // =========================================================================
  // 2. CENTRAL ANCIENT CHINESE × NUSANTARA SUBTERRANEAN VILLAGE (Y = -168.0m)
  // =========================================================================
  const cavW = b.maxX - b.minX;
  const cavD = b.maxZ - b.minZ;
  const cavH = b.ceilingY - b.floorY;

  const subFloorMat = new THREE.MeshStandardMaterial({ color: 0x3b2f26, roughness: 0.92 });
  const jadeWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    emissive: 0x064e3b,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.16,
  });

  const cavFloor = new THREE.Mesh(new THREE.BoxGeometry(cavW + 10, 1.4, cavD + 10), subFloorMat);
  cavFloor.position.set(b.cx, b.floorY - 0.7, b.cz);
  cavFloor.receiveShadow = highQuality;
  cavernGroup.add(cavFloor);

  const ringWalk = new THREE.Mesh(new THREE.BoxGeometry(cavW - 2, 0.08, cavD - 2), pal.stoneMat);
  ringWalk.position.set(b.cx, b.floorY + 0.02, b.cz);
  cavernGroup.add(ringWalk);

  // Flagstone cobblestone village roads (E-W tunnel boulevard at Z=-110 + inner ring & outer terrace lanes)
  const addVillageRoad = (rx: number, rz: number, rw: number, rd: number) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.045, rd), cobbleRoadMat);
    strip.position.set(rx, b.floorY + 0.055, rz);
    cavernGroup.add(strip);
  };
  addVillageRoad(b.cx, b.cz - 30, cavW - 4, 9.8); // Z = -110 full East-West carriage corridor
  addVillageRoad(b.cx, b.cz + 30, 108, 8.6);      // Z = -50 southern inner street
  addVillageRoad(b.cx - 30, b.cz, 8.6, 126);      // X = 122 west avenue
  addVillageRoad(b.cx + 30, b.cz, 8.6, 126);      // X = 182 east avenue
  addVillageRoad(b.cx, -151, 148, 6.2);           // North cave-house & sawah lane
  addVillageRoad(b.cx, -12, 148, 6.2);            // South cave-house & sawah lane

  // Central Jade Lotus & Koi Pond
  const pondDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(b.lagoonRadius, b.lagoonRadius, 0.14, 36),
    jadeWaterMat,
  );
  pondDisk.position.set(b.cx, b.floorY + 0.05, b.cz);
  cavernGroup.add(pondDisk);

  const pondStoneRim = new THREE.Mesh(
    new THREE.TorusGeometry(b.lagoonRadius + 0.2, 0.35, 8, 36),
    pal.stoneMat,
  );
  pondStoneRim.rotation.x = Math.PI * 0.5;
  pondStoneRim.position.set(b.cx, b.floorY + 0.16, b.cz);
  cavernGroup.add(pondStoneRim);

  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 });
  for (let q = 0; q < 12; q++) {
    const ang = (q / 12) * Math.PI * 2 + 0.35;
    if (Math.abs(Math.sin(ang)) < 0.24 || Math.abs(Math.cos(ang)) < 0.24) continue;
    const r = 14.5 + (q % 3) * 2.4;
    const lx = b.cx + Math.cos(ang) * r;
    const lz = b.cz + Math.sin(ang) * r;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.04, 10), padMat);
    pad.position.set(lx, b.floorY + 0.13, lz);
    cavernGroup.add(pad);
    if (q % 2 === 0) {
      const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 6), lotusMat);
      bloom.rotation.x = Math.PI;
      bloom.position.set(lx + 0.15, b.floorY + 0.22, lz);
      cavernGroup.add(bloom);
    }
  }

  const koiColors = [0xea580c, 0xf97316, 0xfef3c7, 0xdc2626];
  for (let k = 0; k < 8; k++) {
    const kGroup = new THREE.Group();
    const koiMat = new THREE.MeshStandardMaterial({ color: koiColors[k % koiColors.length], roughness: 0.38 });
    const koiBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), koiMat);
    koiBody.scale.set(0.75, 0.55, 2.2);
    const koiTail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), koiMat);
    koiTail.rotation.x = Math.PI * 0.5;
    koiTail.position.z = -0.52;
    kGroup.add(koiBody, koiTail);
    kGroup.position.y = b.floorY + 0.14;
    cavernGroup.add(kGroup);
    koiFishes.push({
      group: kGroup,
      centerX: b.cx,
      centerZ: b.cz,
      orbitR: 13.5 + (k % 3) * 2.6,
      speed: (k % 2 === 0 ? 1 : -1) * (0.28 + (k % 3) * 0.06),
      phase: (k / 8) * Math.PI * 2,
      tail: koiTail,
    });
  }

  const hubIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(b.hubIslandRadius, b.hubIslandRadius + 0.7, 0.24, 12),
    pal.stoneMat,
  );
  hubIsland.position.set(b.cx, b.floorY + 0.08, b.cz);
  cavernGroup.add(hubIsland);

  const bridgeSpanX = new THREE.Mesh(new THREE.BoxGeometry(b.lagoonRadius * 2 + 6, 0.24, 8.4), cobbleRoadMat);
  bridgeSpanX.position.set(b.cx, b.floorY + 0.09, b.cz);
  const bridgeSpanZ = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.24, b.lagoonRadius * 2 + 6), cobbleRoadMat);
  bridgeSpanZ.position.set(b.cx, b.floorY + 0.09, b.cz);
  cavernGroup.add(bridgeSpanX, bridgeSpanZ);

  for (const dir of [-1, 1]) {
    for (const side of [-4.25, 4.25]) {
      const railX = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.65, 0.2), pal.redLacquerMat);
      railX.position.set(b.cx + dir * 16.5, b.floorY + 0.52, b.cz + side);
      const railZ = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.65, 10.5), pal.redLacquerMat);
      railZ.position.set(b.cx + side, b.floorY + 0.52, b.cz + dir * 16.5);
      cavernGroup.add(railX, railZ);
    }
  }

  // =========================================================================
  // 2B. LOESS EARTH CITY WALLS + MONUMENTAL MANDARIN CALLIGRAPHY "HIGAYON" (希伽詠)
  // =========================================================================
  const addCavernWall = (x: number, z: number, w: number, d: number) => {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(w, cavH + 2, d), pal.loessEarthMat);
    wMesh.position.set(x, b.floorY + cavH * 0.5, z);
    cavernGroup.add(wMesh);
  };
  addCavernWall(b.cx, b.minZ - 1.5, cavW + 10, 3);
  addCavernWall(b.cx, b.maxZ + 1.5, cavW + 10, 3);
  // West & East walls split cleanly around Z = -110 tunnel archway (Z = -116..-104)
  // Left segments: b.minZ (-176) .. -116 -> length 60, mid -146; Right: -104 .. b.maxZ (+16) -> length 120, mid -44
  addCavernWall(b.minX - 1.5, -146, 3, 60);
  addCavernWall(b.minX - 1.5, -44, 3, 120);
  addCavernWall(b.maxX + 1.5, -146, 3, 60);
  addCavernWall(b.maxX + 1.5, -44, 3, 120);

  for (const wallX of [b.minX - 1.5, b.maxX + 1.5]) {
    const header = new THREE.Mesh(new THREE.BoxGeometry(3.4, cavH - 10.5, 13.0), pal.loessEarthMat);
    header.position.set(wallX, b.floorY + 10.5 + (cavH - 10.5) * 0.5, -110);
    const gateTrim = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.75, 13.6), pal.redLacquerMat);
    gateTrim.position.set(wallX, b.floorY + 10.5, -110);
    cavernGroup.add(header, gateTrim);
  }

  // Monumental Mandarin Calligraphy Wall Murals ("HIGAYON" / 希伽詠) on all 4 City Walls!
  const calligraphyTex = makeMandarinHigayonCalligraphyTexture();
  const calligraphyMat = new THREE.MeshBasicMaterial({ map: calligraphyTex });
  const calligraphyGeo = new THREE.PlaneGeometry(24, 12);
  const frameGeo = new THREE.BoxGeometry(25.2, 13.2, 0.55);

  const wallMuralPlacements: Array<{ x: number; y: number; z: number; rotY: number }> = [
    { x: b.cx, y: b.floorY + 19.5, z: b.minZ + 0.35, rotY: 0 },
    { x: b.cx, y: b.floorY + 19.5, z: b.maxZ - 0.35, rotY: Math.PI },
    { x: b.minX + 0.35, y: b.floorY + 17.5, z: -48, rotY: Math.PI * 0.5 },
    { x: b.maxX - 0.35, y: b.floorY + 17.5, z: -48, rotY: -Math.PI * 0.5 },
  ];
  for (const wm of wallMuralPlacements) {
    const muralGroup = new THREE.Group();
    muralGroup.position.set(wm.x, wm.y, wm.z);
    muralGroup.rotation.y = wm.rotY;

    const frame = new THREE.Mesh(frameGeo, pal.darkTimberMat);
    frame.position.z = 0.05;
    const face = new THREE.Mesh(calligraphyGeo, calligraphyMat);
    face.position.z = 0.38;
    muralGroup.add(frame, face);

    for (const sx of [-11.5, 11.5]) {
      const lan = buildRedSilkLantern(pal, 1.15);
      lan.position.set(sx, 6.2, 0.9);
      muralGroup.add(lan);
      swayingLanterns.push(lan);
    }
    cavernGroup.add(muralGroup);
  }

  // =========================================================================
  // 2C. 10 OPEN FURNISHED CAVE HOUSES (RUMAH GUA YAODONG & NUSANTARA BERPERABOTAN)
  // =========================================================================
  for (const caveSpec of UNDERGROUND_OPEN_CAVE_DWELLINGS) {
    cavernGroup.add(buildFurnishedOpenCaveDwelling(caveSpec, pal, swayingLanterns));
  }

  // Earthen Ceiling + Natural Sky-Well Overhead + Timber Beams
  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(cavW + 12, 2.2, cavD + 12), pal.loessEarthMat);
  ceilingSlab.position.set(b.cx, b.ceilingY + 1.1, b.cz);
  cavernGroup.add(ceilingSlab);

  const skyWellRim = new THREE.Mesh(new THREE.TorusGeometry(22, 1.3, 8, 28), pal.stoneMat);
  skyWellRim.rotation.x = Math.PI * 0.5;
  skyWellRim.position.set(b.cx, b.ceilingY - 0.3, b.cz);
  cavernGroup.add(skyWellRim);

  const skyGlowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(21.2, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, side: THREE.DoubleSide }),
  );
  skyGlowDisc.rotation.x = Math.PI * 0.5;
  skyGlowDisc.position.set(b.cx, b.ceilingY - 0.35, b.cz);
  cavernGroup.add(skyGlowDisc);

  for (let i = 0; i < 6; i++) {
    const zOff = b.minZ + 22 + i * 29;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(cavW - 4, 1.2, 1.6), pal.darkTimberMat);
    beam.position.set(b.cx, b.ceilingY - 0.9, zOff);
    cavernGroup.add(beam);
  }
  const lanternPostGeo = new THREE.CylinderGeometry(0.14, 0.18, 4.0, 8);
  for (const [lx, lz] of [
    [b.cx - 25, b.cz - 25],
    [b.cx + 25, b.cz - 25],
    [b.cx - 25, b.cz + 25],
    [b.cx + 25, b.cz + 25],
  ]) {
    const post = new THREE.Mesh(lanternPostGeo, pal.redLacquerMat);
    post.position.set(lx, b.floorY + 2.0, lz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.16), pal.darkTimberMat);
    arm.position.set(lx + 0.4, b.floorY + 3.9, lz);
    const lantern = buildRedSilkLantern(pal, 0.85);
    lantern.position.set(lx + 0.85, b.floorY + 3.85, lz);
    cavernGroup.add(post, arm, lantern);
    swayingLanterns.push(lantern);
  }

  // 8 Ancient Sculpted Buildings (Enterable with distinct furnished interiors)
  for (const item of UNDERGROUND_CITY_BUILDINGS) {
    cavernGroup.add(buildSculptedChineseBuilding(item, pal, swayingLanterns));
  }

  // 10 Traditional Open-Air Market Stalls (Pasar Pagi Desa)
  for (const stall of UNDERGROUND_MARKET_STALLS) {
    cavernGroup.add(
      buildTraditionalMarketStall(
        stall.x,
        stall.z,
        stall.yaw,
        stall.clothColor,
        stall.goodsKind,
        pal,
        swayingLanterns,
      ),
    );
  }

  // =========================================================================
  // 2D. 4 STEPPED RICE TERRACES (SAWAH TERASERING) & 4 PLANTATIONS (PERKEBUNAN)
  // Using InstancedMesh batches so thousands of crops draw in <= 3 GPU calls!
  // =========================================================================
  const mudBundMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.94 });
  const paddyWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0d5c46,
    roughness: 0.2,
    metalness: 0.12,
  });
  const paddyPlotMat = new THREE.MeshStandardMaterial({ color: 0x4b331f, roughness: 0.96 });

  const stalkPositions: Array<{ x: number; y: number; z: number; tint: number; scaleY: number }> = [];
  const cropLeafPositions: Array<{ x: number; y: number; z: number; tint: number; scale: number }> = [];

  for (const sSpec of UNDERGROUND_RICE_TERRACES) {
    const sg = new THREE.Group();
    sg.position.set(sSpec.cx, b.floorY, sSpec.cz);

    // 3 stepped rice paddy terrace tiers rising away from center road
    for (let tier = 0; tier < 3; tier++) {
      const tw = sSpec.width - tier * 1.4;
      const td = sSpec.depth / 3.15;
      const tz = -sSpec.depth * 0.34 + tier * (sSpec.depth * 0.34);
      const ty = 0.14 + tier * 0.24;

      const bund = new THREE.Mesh(new THREE.BoxGeometry(tw, ty, td), mudBundMat);
      bund.position.set(0, ty * 0.5, tz);
      const water = new THREE.Mesh(new THREE.BoxGeometry(tw - 1.1, 0.04, td - 1.1), paddyWaterMat);
      water.position.set(0, ty + 0.01, tz);
      sg.add(bund, water);

      // Bamboo water irrigation spout (Pancuran Bambu)
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), pal.bambooMat);
      spout.rotation.z = Math.PI * 0.42;
      spout.position.set(-tw * 0.46, ty + 0.32, tz);
      sg.add(spout);

      // Populate lush rice stalks grid on this terrace tier
      const cols = 10;
      const rows = 3;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const sx = sSpec.cx - (tw - 2.4) * 0.5 + (c / (cols - 1)) * (tw - 2.4);
          const sz = sSpec.cz + tz - (td - 2.0) * 0.5 + (r / (rows - 1)) * (td - 2.0);
          const isGolden = (tier + c + r) % 3 === 0;
          stalkPositions.push({
            x: sx,
            y: b.floorY + ty + 0.03,
            z: sz,
            tint: isGolden ? 0xca8a04 : (c + r) % 2 === 0 ? 0x4d7c0f : 0x65a30d,
            scaleY: 0.78 + ((c * 13 + r * 7 + tier) % 5) * 0.11,
          });
        }
      }
    }

    // Small Thatched Bamboo Farmer Hut (Gubuk Sawah) on corner bund
    const hutX = sSpec.cx < b.cx ? -sSpec.width * 0.4 : sSpec.width * 0.4;
    const hut = new THREE.Group();
    hut.position.set(hutX, 0.38, 0);
    for (const px of [-0.95, 0.95]) {
      for (const pz of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6), pal.darkTimberMat);
        post.position.set(px, 1.1, pz);
        hut.add(post);
      }
    }
    const hutFloor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), pal.darkTimberMat);
    hutFloor.position.y = 0.42;
    const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.25, 4), pal.thatchMat);
    hutRoof.rotation.y = Math.PI * 0.25;
    hutRoof.position.y = 2.65;
    hut.add(hutFloor, hutRoof);
    sg.add(hut);

    cavernGroup.add(sg);
  }

  // Batched InstancedMesh for ALL rice stalks across the 4 rice terraces (1 draw call!)
  if (stalkPositions.length > 0) {
    const riceGeo = new THREE.ConeGeometry(0.32, 0.85, 5);
    riceGeo.translate(0, 0.42, 0);
    const riceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const riceInst = new THREE.InstancedMesh(riceGeo, riceMat, stalkPositions.length);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < stalkPositions.length; i++) {
      const sp = stalkPositions[i];
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
      dummy.scale.set(1.0, sp.scaleY, 1.0);
      dummy.updateMatrix();
      riceInst.setMatrixAt(i, dummy.matrix);
      tmpCol.setHex(sp.tint);
      riceInst.setColorAt(i, tmpCol);
    }
    riceInst.instanceMatrix.needsUpdate = true;
    if (riceInst.instanceColor) riceInst.instanceColor.needsUpdate = true;
    cavernGroup.add(riceInst);
  }

  // 4 Ancient Plantation Plots (Perkebunan Teh, Talas, Pisang, Jagung & Rempah)
  for (const pSpec of UNDERGROUND_PLANTATIONS) {
    const pg = new THREE.Group();
    pg.position.set(pSpec.cx, b.floorY, pSpec.cz);

    const fenceBase = new THREE.Mesh(new THREE.BoxGeometry(pSpec.width, 0.14, pSpec.depth), paddyPlotMat);
    fenceBase.position.y = 0.07;
    pg.add(fenceBase);

    // 4 raised soil beds inside plot
    for (let row = 0; row < 4; row++) {
      const rz = -pSpec.depth * 0.34 + row * (pSpec.depth * 0.225);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(pSpec.width - 2.2, 0.24, 1.4), mudBundMat);
      ridge.position.set(0, 0.2, rz);
      pg.add(ridge);

      for (let col = 0; col < 6; col++) {
        const cx = pSpec.cx - (pSpec.width - 3.6) * 0.5 + (col / 5) * (pSpec.width - 3.6);
        const cz = pSpec.cz + rz;
        cropLeafPositions.push({
          x: cx,
          y: b.floorY + 0.32,
          z: cz,
          tint:
            pSpec.cropKind === 'tea_herb'
              ? 0x15803d
              : pSpec.cropKind === 'taro_banana'
                ? 0x3f6212
                : col % 2 === 0
                  ? 0xd97706
                  : 0x4d7c0f,
          scale: pSpec.cropKind === 'taro_banana' ? 1.3 : 0.95,
        });
      }
    }

    // Bamboo corner posts & terracotta watering jar
    for (const fx of [-pSpec.width * 0.48, pSpec.width * 0.48]) {
      for (const fz of [-pSpec.depth * 0.48, pSpec.depth * 0.48]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.0, 6), pal.bambooMat);
        post.position.set(fx, 0.5, fz);
        pg.add(post);
      }
    }
    const jar = buildTerracottaJarCluster(pal);
    jar.position.set(-pSpec.width * 0.4, 0.1, pSpec.depth * 0.4);
    pg.add(jar);

    cavernGroup.add(pg);
  }

  // Batched InstancedMesh for ALL plantation crops across all 4 perkebunan plots (1 draw call!)
  if (cropLeafPositions.length > 0) {
    const cropGeo = new THREE.DodecahedronGeometry(0.52, 0);
    cropGeo.translate(0, 0.45, 0);
    const cropMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    const cropInst = new THREE.InstancedMesh(cropGeo, cropMat, cropLeafPositions.length);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < cropLeafPositions.length; i++) {
      const cp = cropLeafPositions[i];
      dummy.position.set(cp.x, cp.y, cp.z);
      dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
      dummy.scale.set(cp.scale, cp.scale * 1.15, cp.scale);
      dummy.updateMatrix();
      cropInst.setMatrixAt(i, dummy.matrix);
      tmpCol.setHex(cp.tint);
      cropInst.setColorAt(i, tmpCol);
    }
    cropInst.instanceMatrix.needsUpdate = true;
    if (cropInst.instanceColor) cropInst.instanceColor.needsUpdate = true;
    cavernGroup.add(cropInst);
  }

  // Incense Burner & Smoke Wisps in front of Ancestral Temple
  const burnerMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45, metalness: 0.25 });
  const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, 1.1, 10), burnerMat);
  burner.position.set(152, b.floorY + 0.55, -39.5);
  cavernGroup.add(burner);
  const wispMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  for (let w = 0; w < 5; w++) {
    const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), wispMat);
    wisp.position.set(152, b.floorY + 1.4 + w * 0.65, -39.5);
    cavernGroup.add(wisp);
    incenseWisps.push({ mesh: wisp, baseX: 152, baseY: b.floorY + 1.4, baseZ: -39.5, phase: w * 1.25 });
  }

  // 4 Village Gardens (Rotating Wooden Waterwheels + Water Drops, Peach Pavilion, Bamboo)
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 });
  for (const gSpec of UNDERGROUND_VILLAGE_GARDENS) {
    const garden = new THREE.Group();
    garden.position.set(gSpec.x, b.floorY, gSpec.z);

    if (gSpec.kind === 'waterwheel_grove') {
      const trough = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.45, 14), jadeWaterMat);
      trough.position.y = 0.22;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.22, 6, 14), pal.stoneMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.35;
      garden.add(trough, rim);

      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), pal.darkTimberMat);
      frameL.position.set(-1.1, 1.9, 0);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), pal.darkTimberMat);
      frameR.position.set(1.1, 1.9, 0);
      garden.add(frameL, frameR);

      const wheel = new THREE.Group();
      wheel.position.set(0, 2.75, 0);
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 8, 18), pal.darkTimberMat);
      wheelRim.rotation.y = Math.PI * 0.5;
      wheel.add(wheelRim);
      for (let sp = 0; sp < 6; sp++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.6, 0.14), pal.redLacquerMat);
        spoke.rotation.x = (sp * Math.PI) / 6;
        wheel.add(spoke);
      }
      for (let bk = 0; bk < 8; bk++) {
        const ang = (bk / 8) * Math.PI * 2;
        const bucket = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.36), pal.darkTimberMat);
        bucket.position.set(0, Math.sin(ang) * 2.35, Math.cos(ang) * 2.35);
        bucket.rotation.x = -ang;
        wheel.add(bucket);
      }
      garden.add(wheel);
      waterwheels.push(wheel);

      for (let d = 0; d < 6; d++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), dropMat);
        cavernGroup.add(drop);
        waterDrops.push({
          mesh: drop,
          originX: gSpec.x,
          originY: b.floorY + 3.2,
          originZ: gSpec.z + 1.85,
          phase: d * 1.05,
        });
      }

      const clump = buildBambooClump(pal, 4, 4.2);
      clump.position.set(-2.4, 0, -2.0);
      garden.add(clump);
      bambooClumps.push({ group: clump, phase: gSpec.x * 0.1 });
    } else if (gSpec.kind === 'peach_pavilion') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.45, 6), pal.stoneMat);
      base.position.y = 0.22;
      garden.add(base);
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 6), pal.redLacquerMat);
        pCol.position.set(Math.cos(ang) * 1.9, 1.9, Math.sin(ang) * 1.9);
        garden.add(pCol);
      }
      const pRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 6), pal.clayTileMat);
      pRoof.position.y = 4.35;
      const pTree = buildPeachBlossomTree(pal, 0.95);
      pTree.position.set(2.5, 0, -1.8);
      garden.add(pRoof, pTree);
    } else {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), pal.stoneMat);
      rock.scale.set(1.1, 1.5, 0.9);
      rock.position.set(0, 1.4, 0);
      const b1 = buildBambooClump(pal, 6, 5.0);
      b1.position.set(-1.4, 0, -1.2);
      const pTree = buildPeachBlossomTree(pal, 0.85);
      pTree.position.set(1.8, 0, 1.4);
      garden.add(rock, b1, pTree);
      bambooClumps.push({ group: b1, phase: 2.1 });
    }
    cavernGroup.add(garden);
  }

  // Central Hub Ancient Stone Gatehouse back to Liberty Surface
  const cavGate = buildAncientStoneGatePortal(
    pal,
    'DESA BAWAH TANAH KUNO · HIGAYON (希伽詠)',
    'NAIK TANGGA BATU KUNO · TEKAN E KE LIBERTY',
    'GERBANG BATU PUSAT DESA · -168M',
    false,
    swayingLanterns,
  );
  cavGate.position.set(b.portalX, b.portalY, b.portalZ);
  cavernGroup.add(cavGate);

  // =========================================================================
  // 3. 7 OUTPOST COURTYARDS + 9 INTERCITY TUNNELS + TUNNEL SETTLEMENTS (PEMUKIMAN LORONG)
  // =========================================================================
  for (const pt of UNDERGROUND_CITY_PORTALS) {
    if (pt.id === 'portal_liberty') continue;
    const outSpec = UNDERGROUND_OUTPOST_PLAZAS.find((o) => o.portalId === pt.id);
    if (!outSpec) continue;

    const outW = outSpec.maxX - outSpec.minX;
    const outD = outSpec.maxZ - outSpec.minZ;
    const outH = outSpec.ceilingY - b.floorY;

    const outFloor = new THREE.Mesh(new THREE.BoxGeometry(outW + 4, 1.0, outD + 4), pal.stoneMat);
    outFloor.position.set(outSpec.cx, b.floorY - 0.5, outSpec.cz);
    const outCeil = new THREE.Mesh(new THREE.BoxGeometry(outW + 4, 1.4, outD + 4), pal.loessEarthMat);
    outCeil.position.set(outSpec.cx, outSpec.ceilingY + 0.7, outSpec.cz);
    cavernGroup.add(outFloor, outCeil);

    const hasNorth = UNDERGROUND_INTERCITY_TUNNELS.some(
      (t) => t.axis === 'z' && Math.abs(t.crossCenter - outSpec.cx) < 12 && t.start < outSpec.minZ && t.end >= outSpec.minZ,
    );
    const hasSouth = UNDERGROUND_INTERCITY_TUNNELS.some(
      (t) => t.axis === 'z' && Math.abs(t.crossCenter - outSpec.cx) < 12 && t.end > outSpec.maxZ && t.start <= outSpec.maxZ,
    );
    const hasWest = UNDERGROUND_INTERCITY_TUNNELS.some(
      (t) => t.axis === 'x' && Math.abs(t.crossCenter - outSpec.cz) < 12 && t.start < outSpec.minX && t.end >= outSpec.minX,
    );
    const hasEast = UNDERGROUND_INTERCITY_TUNNELS.some(
      (t) => t.axis === 'x' && Math.abs(t.crossCenter - outSpec.cz) < 12 && t.end > outSpec.maxX && t.start <= outSpec.maxX,
    );

    const buildOutpostWall = (axis: 'n' | 's' | 'w' | 'e', hasDoor: boolean) => {
      const wz = axis === 'n' ? outSpec.minZ - 0.8 : axis === 's' ? outSpec.maxZ + 0.8 : outSpec.cz;
      const wx = axis === 'w' ? outSpec.minX - 0.8 : axis === 'e' ? outSpec.maxX + 0.8 : outSpec.cx;
      const isNS = axis === 'n' || axis === 's';
      if (!hasDoor) {
        const w = new THREE.Mesh(
          new THREE.BoxGeometry(isNS ? outW + 2 : 1.6, outH, isNS ? 1.6 : outD + 2),
          pal.loessEarthMat,
        );
        w.position.set(wx, b.floorY + outH * 0.5, wz);
        cavernGroup.add(w);
      } else {
        for (const side of [-1, 1]) {
          const piece = new THREE.Mesh(
            new THREE.BoxGeometry(isNS ? 8.5 : 1.6, outH, isNS ? 1.6 : 8.5),
            pal.loessEarthMat,
          );
          piece.position.set(
            isNS ? wx + side * 10.2 : wx,
            b.floorY + outH * 0.5,
            isNS ? wz : wz + side * 10.2,
          );
          cavernGroup.add(piece);
        }
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(isNS ? 12.6 : 1.8, outH - 9.5, isNS ? 1.8 : 12.6),
          pal.loessEarthMat,
        );
        lintel.position.set(wx, b.floorY + 9.5 + (outH - 9.5) * 0.5, wz);
        cavernGroup.add(lintel);
      }
    };
    buildOutpostWall('n', hasNorth);
    buildOutpostWall('s', hasSouth);
    buildOutpostWall('w', hasWest);
    buildOutpostWall('e', hasEast);

    const outGate = buildAncientStoneGatePortal(
      pal,
      `POS ${pt.cityName.toUpperCase()}`,
      `TEKAN E NAIK TANGGA BATU → ${pt.cityName.toUpperCase()}`,
      `GERBANG DESA KUNO (${pt.shortCode}) · -168M`,
      true,
      swayingLanterns,
    );
    outGate.position.set(pt.ugX, pt.ugY, pt.ugZ);
    outGate.rotation.y = pt.archYaw;
    cavernGroup.add(outGate);

    const outJars = buildTerracottaJarCluster(pal);
    outJars.position.set(outSpec.cx - 9.5, b.floorY, outSpec.cz + 9.5);
    cavernGroup.add(outJars);
  }

  // Intercity Tunnels (Cobblestone road, open-wall segments & timber arch ribs)
  const ribTimberGeoX = new THREE.BoxGeometry(0.65, 10.5, 0.75);
  const lanternBulbGeo = new THREE.SphereGeometry(0.32, 8, 6);
  for (const t of UNDERGROUND_INTERCITY_TUNNELS) {
    const tLen = t.end - t.start;
    const tMid = (t.start + t.end) * 0.5;
    const tH = t.ceilingY - b.floorY;

    const floorStrip = new THREE.Mesh(
      new THREE.BoxGeometry(t.axis === 'x' ? tLen : t.roadWidth + 2, 0.9, t.axis === 'x' ? t.roadWidth + 2 : tLen),
      cobbleRoadMat,
    );
    floorStrip.position.set(t.axis === 'x' ? tMid : t.crossCenter, b.floorY - 0.44, t.axis === 'x' ? t.crossCenter : tMid);
    cavernGroup.add(floorStrip);

    const intervals = computeOpenWallIntervals(t);
    for (const [segStart, segEnd] of intervals) {
      const segLen = segEnd - segStart;
      const segMid = (segStart + segEnd) * 0.5;

      const ceil = new THREE.Mesh(
        new THREE.BoxGeometry(t.axis === 'x' ? segLen : t.roadWidth + 3.2, 1.2, t.axis === 'x' ? t.roadWidth + 3.2 : segLen),
        pal.loessEarthMat,
      );
      ceil.position.set(
        t.axis === 'x' ? segMid : t.crossCenter,
        t.ceilingY + 0.6,
        t.axis === 'x' ? t.crossCenter : segMid,
      );
      cavernGroup.add(ceil);

      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(t.axis === 'x' ? segLen : 1.4, tH, t.axis === 'x' ? 1.4 : segLen),
          pal.loessEarthMat,
        );
        wall.position.set(
          t.axis === 'x' ? segMid : t.crossCenter + side * (t.roadWidth * 0.5 + 0.7),
          b.floorY + tH * 0.5,
          t.axis === 'x' ? t.crossCenter + side * (t.roadWidth * 0.5 + 0.7) : segMid,
        );
        cavernGroup.add(wall);
      }

      const stepDist = 26;
      for (let pos = segStart + 10; pos <= segEnd - 10; pos += stepDist) {
        const px = t.axis === 'x' ? pos : t.crossCenter;
        const pz = t.axis === 'x' ? t.crossCenter : pos;

        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(ribTimberGeoX, pal.redLacquerMat);
          post.position.set(
            t.axis === 'x' ? px : px + side * (t.roadWidth * 0.5 - 0.15),
            b.floorY + 5.25,
            t.axis === 'x' ? pz + side * (t.roadWidth * 0.5 - 0.15) : pz,
          );
          cavernGroup.add(post);
        }
        const topTie = new THREE.Mesh(
          new THREE.BoxGeometry(t.axis === 'x' ? 0.65 : t.roadWidth, 0.75, t.axis === 'x' ? t.roadWidth : 0.65),
          pal.darkTimberMat,
        );
        topTie.position.set(px, t.ceilingY - 0.55, pz);
        const lanternBall = new THREE.Mesh(lanternBulbGeo, pal.lanternSilkMat);
        lanternBall.position.set(px, t.ceilingY - 1.35, pz);
        cavernGroup.add(topTie, lanternBall);
      }
    }
  }

  // Batched Roadside Tunnel Settlements (Pemukiman Gua & Warung Lorong) via InstancedMesh!
  const settlements = getTunnelSettlementPositions();
  if (settlements.length > 0) {
    const n = settlements.length;
    const frameGeo = new THREE.BoxGeometry(5.8, 3.9, 0.45);
    const doorGlowGeo = new THREE.BoxGeometry(3.6, 2.7, 0.36);
    const awningGeo = new THREE.BoxGeometry(6.2, 0.24, 1.35);
    const benchGeo = new THREE.BoxGeometry(2.2, 0.52, 0.78);
    const jarGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const lanGeo = new THREE.SphereGeometry(0.28, 8, 6);

    const frameInst = new THREE.InstancedMesh(frameGeo, pal.darkTimberMat, n);
    const glowInst = new THREE.InstancedMesh(doorGlowGeo, pal.paperGlowMat, n);
    const awningInst = new THREE.InstancedMesh(awningGeo, pal.clayTileMat, n);
    const benchInst = new THREE.InstancedMesh(benchGeo, pal.redLacquerMat, n);
    const jarInst = new THREE.InstancedMesh(jarGeo, pal.terracottaMat, n);
    const lanInst = new THREE.InstancedMesh(lanGeo, pal.lanternSilkMat, n);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const s = settlements[i];
      // Yaw faces the settlement inward toward the tunnel centerline
      const yaw = s.axis === 'x' ? (s.side < 0 ? 0 : Math.PI) : (s.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const inwardX = s.axis === 'z' ? -s.side : 0;
      const inwardZ = s.axis === 'x' ? -s.side : 0;

      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);

      dummy.position.set(s.x, b.floorY + 1.95, s.z);
      dummy.updateMatrix();
      frameInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + inwardX * 0.08, b.floorY + 1.45, s.z + inwardZ * 0.08);
      dummy.updateMatrix();
      glowInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + inwardX * 0.45, b.floorY + 3.85, s.z + inwardZ * 0.45);
      dummy.updateMatrix();
      awningInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + inwardX * 0.48, b.floorY + 0.28, s.z + inwardZ * 0.48);
      dummy.updateMatrix();
      benchInst.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(1, 1.25, 1);
      dummy.position.set(s.x + inwardX * 0.55 + (s.axis === 'x' ? 1.8 : 0), b.floorY + 0.38, s.z + inwardZ * 0.55 + (s.axis === 'z' ? 1.8 : 0));
      dummy.updateMatrix();
      jarInst.setMatrixAt(i, dummy.matrix);

      dummy.scale.set(1, 1, 1);
      dummy.position.set(s.x + inwardX * 0.72, b.floorY + 3.35, s.z + inwardZ * 0.72);
      dummy.updateMatrix();
      lanInst.setMatrixAt(i, dummy.matrix);
    }
    for (const inst of [frameInst, glowInst, awningInst, benchInst, jarInst, lanInst]) {
      inst.instanceMatrix.needsUpdate = true;
      cavernGroup.add(inst);
    }
  }

  // Traditional Village Patrol Villagers (Farmers, Merchants & Villagers in straw hats)
  const patrolRigs: PatrolRig[] = [];
  for (const pSpec of UNDERGROUND_CITY_NPC_PATROLS) {
    const rig = buildPatrolNpcRig(pSpec);
    cavernGroup.add(rig.root);
    patrolRigs.push(rig);
  }

  // Warm Natural Sky-Well + Lantern Ambient Lighting (capped <= 4 active PointLights for smooth FPS)
  const cavernHemi = new THREE.HemisphereLight(0xf6c478, 0x3b2416, 1.5);
  cavernGroup.add(cavernHemi);
  const skyWellLight = new THREE.PointLight(0xffedd5, 4.4, 155, 1.0);
  skyWellLight.position.set(b.cx, b.floorY + 24, b.cz);
  cavernGroup.add(skyWellLight);
  const westVillageLight = new THREE.PointLight(0xfbbf24, 3.0, 115, 1.1);
  westVillageLight.position.set(b.cx - 42, b.floorY + 14, b.cz - 30);
  cavernGroup.add(westVillageLight);
  const eastVillageLight = new THREE.PointLight(0xf59e0b, 3.0, 115, 1.1);
  eastVillageLight.position.set(b.cx + 42, b.floorY + 14, b.cz + 30);
  cavernGroup.add(eastVillageLight);

  return {
    surfaceGroup,
    cavernGroup,
    update: (elapsed: number, activeInCavern: boolean) => {
      for (let i = 0; i < swayingLanterns.length; i++) {
        const lantern = swayingLanterns[i];
        lantern.rotation.z = Math.sin(elapsed * 1.9 + i * 0.7) * 0.09;
        lantern.rotation.x = Math.cos(elapsed * 1.5 + i * 0.5) * 0.05;
      }

      if (!activeInCavern) return;

      for (let i = 0; i < waterwheels.length; i++) {
        waterwheels[i].rotation.x = elapsed * 0.85;
      }
      for (let i = 0; i < waterDrops.length; i++) {
        const wd = waterDrops[i];
        const cycle = (elapsed * 1.35 + wd.phase) % 1;
        wd.mesh.position.set(
          wd.originX + Math.sin(wd.phase * 5) * 0.25,
          wd.originY - cycle * cycle * 2.8,
          wd.originZ + cycle * 0.45,
        );
      }
      for (let i = 0; i < koiFishes.length; i++) {
        const k = koiFishes[i];
        const ang = elapsed * k.speed + k.phase;
        k.group.position.x = k.centerX + Math.cos(ang) * k.orbitR;
        k.group.position.z = k.centerZ + Math.sin(ang) * k.orbitR;
        k.group.rotation.y = -ang + (k.speed > 0 ? 0 : Math.PI);
        k.tail.rotation.y = Math.sin(elapsed * 7.5 + k.phase) * 0.35;
      }
      for (let i = 0; i < bambooClumps.length; i++) {
        const bc = bambooClumps[i];
        bc.group.rotation.z = Math.sin(elapsed * 1.1 + bc.phase) * 0.025;
      }
      for (let i = 0; i < incenseWisps.length; i++) {
        const iw = incenseWisps[i];
        const t = (elapsed * 0.38 + iw.phase) % 1;
        iw.mesh.position.set(
          iw.baseX + Math.sin(elapsed * 1.4 + iw.phase) * 0.28,
          iw.baseY + t * 3.2,
          iw.baseZ + Math.cos(elapsed * 1.1 + iw.phase) * 0.22,
        );
        iw.mesh.scale.setScalar(0.8 + t * 1.4);
      }

      stepPatrolRigs(patrolRigs, elapsed);
    },
    dispose: () => {
      for (const root of [surfaceGroup, cavernGroup]) {
        root.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if ('map' in mat && mat.map && mat.map !== textures.sidewalkMap && mat.map !== textures.asphaltMap) {
                (mat.map as THREE.Texture).dispose();
              }
              mat.dispose();
            }
          }
        });
      }
    },
  };
}
