import * as THREE from 'three';
import { ZOO_RESERVE_BOUNDS } from './islandExpansion.ts';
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
  {
    id: 'hab_elephant',
    title: 'Zona Gajah Asia',
    speciesLabel: '2 Ekor Gajah',
    minX: -182,
    maxX: -160,
    minZ: 114,
    maxZ: 132,
    groundColor: 0x86704c,
  },
  {
    id: 'hab_giraffe',
    title: 'Sabana Jerapah',
    speciesLabel: '2 Ekor Jerapah',
    minX: -155,
    maxX: -135,
    minZ: 114,
    maxZ: 132,
    groundColor: 0xa38b52,
  },
  {
    id: 'hab_lion',
    title: 'Taman Singa Afrika',
    speciesLabel: '2 Ekor Singa',
    minX: -182,
    maxX: -160,
    minZ: 146,
    maxZ: 164,
    groundColor: 0x9c824e,
  },
  {
    id: 'hab_zebra',
    title: 'Padang Zebra',
    speciesLabel: '3 Ekor Zebra',
    minX: -155,
    maxX: -137,
    minZ: 146,
    maxZ: 164,
    groundColor: 0x5c8a47,
  },
  {
    id: 'hab_panda',
    title: 'Hutan Bambu Panda',
    speciesLabel: '2 Ekor Panda',
    minX: -133,
    maxX: -120,
    minZ: 146,
    maxZ: 164,
    groundColor: 0x457d4b,
  },
  {
    id: 'hab_lagoon',
    title: 'Laguna Flamingo & Kura-Kura',
    speciesLabel: '5 Flamingo · 2 Kura-Kura',
    minX: -133,
    maxX: -120,
    minZ: 132,
    maxZ: 144,
    groundColor: 0x0e7490,
  },
];

export function getZooEnclosureColliders(): ColliderBox[] {
  const cols: ColliderBox[] = [];
  const y0 = ZOO_RESERVE_BOUNDS.groundY;
  const y1 = y0 + 2.4;

  // Perimeter habitat railings around animal yards (leaving wide visitor walkways x:-160..-155, x:-137..-133, z:132..146)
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

  // Grand Zoo Entrance Arch Pillars (leaving wide 5m central gate around z = 119 open!)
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
  isBird?: boolean;
}

export interface BuiltZooPark {
  group: THREE.Group;
  update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul?: number) => void;
  dispose: () => void;
}

function makeGiraffeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#78350f';
    for (let y = 6; y < 124; y += 20) {
      for (let x = 6; x < 124; x += 20) {
        const jx = (x + (y % 40) * 0.4) % 116;
        ctx.beginPath();
        ctx.ellipse(jx + 4, y + 4, 6.5, 5.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeZebraTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#0f172a';
    for (let x = 0; x < 128; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 7, 0);
      ctx.lineTo(x + 3, 64);
      ctx.lineTo(x + 8, 128);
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

function makeZooSignTexture(title: string, subtitle: string, bg = '#064e3b', accent = '#fde047'): THREE.CanvasTexture {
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
    ctx.font = 'bold 34px Inter, system-ui, sans-serif';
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const zb = ZOO_RESERVE_BOUNDS;
  const gY = zb.groundY;
  const w = zb.maxX - zb.minX;
  const d = zb.maxZ - zb.minZ;

  // 1. Zoo Peninsula Seawall, Lush Lawn & Walkways
  const seawallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }));
  const lawnMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f844c, roughness: 0.92 }));
  const pathMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.82 }));
  const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78 }));
  const darkMetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }));
  const glassFenceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.55,
      transparent: true,
      opacity: 0.52,
    }),
  );

  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 1.2, 2.2, d + 1.2)), seawallMat);
  plinth.position.set(zb.cx, gY - 1.12, zb.cz);
  plinth.receiveShadow = enableShadows;
  group.add(plinth);

  const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.24, d)), lawnMat);
  lawn.position.set(zb.cx, gY - 0.1, zb.cz);
  lawn.receiveShadow = enableShadows;
  group.add(lawn);

  // Cobblestone visitor promenade paths
  const walkEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 4, 0.06, 8.2)), pathMat);
  walkEW.position.set(zb.cx, gY + 0.02, 139);
  walkEW.receiveShadow = enableShadows;
  const walkNS1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.06, d - 6)), pathMat);
  walkNS1.position.set(-157.5, gY + 0.02, zb.cz);
  const walkNS2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.06, d - 6)), pathMat);
  walkNS2.position.set(-135, gY + 0.02, zb.cz);
  const entryPlaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 0.06, 16)), pathMat);
  entryPlaza.position.set(-116, gY + 0.02, 121);
  group.add(walkEW, walkNS1, walkNS2, entryPlaza);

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

  // 2. Elevated Zoo Overpass Bridge (matching getZooOverpassHeightAt y = 4.95m above KA rail tracks)
  const ovDeckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.28 }));
  const ovAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.45 }));

  // East-West span from (-90, 82) to (-113.8, 82): sloped ramp (-90..-96.5) + level high deck (-96.5..-113.8)
  const rampEWLen = Math.hypot(6.5, 4.81);
  const rampEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rampEWLen, 0.36, 5.4)), ovDeckMat);
  rampEW.position.set(-93.25, 2.54, 82);
  rampEW.rotation.z = -Math.atan2(4.81, 6.5);
  rampEW.receiveShadow = enableShadows;
  group.add(rampEW);

  const highEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.6, 0.42, 5.4)), ovDeckMat);
  highEW.position.set(-105.0, 4.95 - 0.21, 82);
  highEW.castShadow = enableShadows;
  highEW.receiveShadow = enableShadows;
  group.add(highEW);

  // North-South span along x = -111 from z = 82..122 (level y=4.95 over KA_EW z=98 through z=103, ramp 103..122)
  const highNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.42, 21.5)), ovDeckMat);
  highNS.position.set(-111, 4.95 - 0.21, 92.5);
  highNS.castShadow = enableShadows;
  highNS.receiveShadow = enableShadows;
  group.add(highNS);

  const rampNSLen = Math.hypot(19, 4.75);
  const rampNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.36, rampNSLen)), ovDeckMat);
  rampNS.position.set(-111, 2.58, 112.5);
  rampNS.rotation.x = Math.atan2(4.75, 19);
  rampNS.receiveShadow = enableShadows;
  group.add(rampNS);

  const landingApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.3, 11)), ovDeckMat);
  landingApron.position.set(-112.2, gY - 0.14, 119);
  group.add(landingApron);

  // Overpass Support Piers (strictly clear of KA_NS x=-98 and KA_EW z=98)
  const ovPillarGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 4.8, 10));
  for (const [px, pz] of [
    [-95.8, 82],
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
  railEW.position.set(-105.0, 5.4, 79.4);
  const railEW2 = railEW.clone();
  railEW2.position.z = 84.6;
  group.add(railEW, railEW2);

  // 3. Grand Entrance Arch & Signage
  const archColGeo = trackGeo(new THREE.BoxGeometry(1.1, 5.4, 1.1));
  const pillarN = new THREE.Mesh(archColGeo, timberMat);
  pillarN.position.set(-116.6, gY + 2.7, 115.4);
  const pillarS = new THREE.Mesh(archColGeo, timberMat);
  pillarS.position.set(-116.6, gY + 2.7, 122.6);
  const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.35, 9.2)), ovAccentMat);
  archBeam.position.set(-116.6, gY + 5.65, 119);
  const zooSignTex = trackTex(makeZooSignTexture('TAMAN MARGASATWA KOTA', 'CITY ZOO · FREE ENTRY'));
  const zooSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: zooSignTex,
      emissive: 0xfef08a,
      emissiveMap: zooSignTex,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    }),
  );
  const gateSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 1.15, 6.8)), zooSignMat);
  gateSign.position.set(-116.6, gY + 5.65, 119);
  group.add(pillarN, pillarS, archBeam, gateSign);

  // 4. Habitats, Fences & Plaques
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 1.15, 6));
  for (const hab of ZOO_HABITATS) {
    const hw = hab.maxX - hab.minX;
    const hd = hab.maxZ - hab.minZ;
    const hx = (hab.minX + hab.maxX) * 0.5;
    const hz = (hab.minZ + hab.maxZ) * 0.5;
    const padMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hab.groundColor,
        roughness: hab.id === 'hab_lagoon' ? 0.15 : 0.9,
        metalness: hab.id === 'hab_lagoon' ? 0.35 : 0,
      }),
    );
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hw, 0.08, hd)), padMat);
    pad.position.set(hx, gY + 0.03, hz);
    pad.receiveShadow = enableShadows;
    group.add(pad);

    // Glass viewing perimeter + wooden rail posts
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

    // Plaque facing walkway
    const signTex = trackTex(makeZooSignTexture(hab.title, hab.speciesLabel, '#0f172a', '#38bdf8'));
    const plaqueMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }));
    const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.72, 0.14)), plaqueMat);
    plaque.position.set(hx, gY + 1.25, hz > 139 ? hab.minZ - 0.15 : hab.maxZ + 0.15);
    group.add(plaque);
  }

  // Zoo Savanna Trees & Panda Bamboo Groves
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }));
  const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f7d44, roughness: 0.82 }));
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.58 }));

  for (const [tx, tz] of [
    [-176, 118],
    [-142, 118],
    [-177, 159],
    [-142, 159],
    [-119, 113],
    [-119, 129],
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

  // 5. Sculpted Articulated 3D Zoo Animals
  // 5a. Asian Elephants
  const eleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c858e, roughness: 0.82 }));
  const tuskMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 }));
  const eleBodyGeo = trackGeo(new THREE.SphereGeometry(1.05, 12, 10));
  eleBodyGeo.scale(0.95, 0.92, 1.48);
  const eleHeadGeo = trackGeo(new THREE.SphereGeometry(0.68, 10, 10));
  const eleLegGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.21, 1.25, 8));
  const eleEarGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.78, 0.62));
  const eleTrunkSegGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.78, 8));
  const eleTuskGeo = trackGeo(new THREE.ConeGeometry(0.07, 0.56, 7));

  [
    { cx: -171, cz: 123, rx: 4.5, rz: 3.4, speed: 0.24, phase: 0, scale: 1.05 },
    { cx: -169, cz: 124, rx: 3.2, rz: 2.5, speed: -0.28, phase: 2.1, scale: 0.78 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    root.scale.setScalar(cfg.scale);
    const body = new THREE.Mesh(eleBodyGeo, eleMat);
    body.position.set(0, 1.55, 0);
    body.castShadow = enableShadows;
    const head = new THREE.Mesh(eleHeadGeo, eleMat);
    head.position.set(0, 1.92, 1.38);

    const earL = new THREE.Mesh(eleEarGeo, eleMat);
    earL.position.set(-0.68, 1.95, 1.25);
    earL.rotation.y = -0.35;
    const earR = new THREE.Mesh(eleEarGeo, eleMat);
    earR.position.set(0.68, 1.95, 1.25);
    earR.rotation.y = 0.35;

    const trunkMid = new THREE.Group();
    trunkMid.position.set(0, 1.72, 1.92);
    const tSeg1 = new THREE.Mesh(eleTrunkSegGeo, eleMat);
    tSeg1.position.set(0, -0.35, 0.08);
    tSeg1.rotation.x = 0.24;
    const trunkTip = new THREE.Group();
    trunkTip.position.set(0, -0.7, 0.16);
    const tSeg2 = new THREE.Mesh(eleTrunkSegGeo, eleMat);
    tSeg2.scale.set(0.75, 0.82, 0.75);
    tSeg2.position.set(0, -0.3, 0.12);
    tSeg2.rotation.x = 0.52;
    trunkTip.add(tSeg2);
    trunkMid.add(tSeg1, trunkTip);

    for (const sx of [-0.3, 0.3]) {
      const tusk = new THREE.Mesh(eleTuskGeo, tuskMat);
      tusk.position.set(sx, 1.54, 1.98);
      tusk.rotation.x = Math.PI * 0.42;
      root.add(tusk);
    }

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.52, 0.82],
      [0.52, 0.82],
      [-0.52, -0.82],
      [0.52, -0.82],
    ]) {
      const lg = new THREE.Mesh(eleLegGeo, eleMat);
      lg.position.set(lx, 0.65, lz);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 0.85, 6)), eleMat);
    tail.position.set(0, 1.4, -1.48);
    tail.rotation.x = -0.3;
    root.add(body, head, earL, earR, trunkMid, tail);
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
      tail,
    });
  });

  // 5b. Giraffes
  const girTex = trackTex(makeGiraffeTexture());
  const girMat = trackMat(new THREE.MeshStandardMaterial({ map: girTex, roughness: 0.7 }));
  const girBodyGeo = trackGeo(new THREE.BoxGeometry(0.95, 1.05, 1.75));
  const girLegGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 1.85, 7));
  const girNeckGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 2.35, 8));
  const girHeadGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.34, 0.72));
  const ossGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.25, 6));

  [
    { cx: -145, cz: 123, rx: 4.0, rz: 3.4, speed: 0.22, phase: 0.8 },
    { cx: -145, cz: 124, rx: 2.8, rz: 2.4, speed: -0.26, phase: 3.4 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(girBodyGeo, girMat);
    body.position.set(0, 2.15, 0);
    body.castShadow = enableShadows;

    const neck = new THREE.Group();
    neck.position.set(0, 2.55, 0.65);
    const neckMesh = new THREE.Mesh(girNeckGeo, girMat);
    neckMesh.position.set(0, 1.05, 0.25);
    neckMesh.rotation.x = 0.22;
    const head = new THREE.Mesh(girHeadGeo, girMat);
    head.position.set(0, 2.18, 0.62);
    for (const sx of [-0.09, 0.09]) {
      const oss = new THREE.Mesh(ossGeo, girMat);
      oss.position.set(sx, 2.42, 0.44);
      neck.add(oss);
    }
    neck.add(neckMesh, head);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.32, 0.65],
      [0.32, 0.65],
      [-0.32, -0.65],
      [0.32, -0.65],
    ]) {
      const lg = new THREE.Mesh(girLegGeo, girMat);
      lg.position.set(lx, 0.92, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, neck);
    group.add(root);
    animals.push({ root, ...cfg, legs, neck });
  });

  // 5c. African Lions
  const lionBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.76 }));
  const lionManeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2d12, roughness: 0.9 }));
  const lionBodyGeo = trackGeo(new THREE.BoxGeometry(0.74, 0.72, 1.52));
  const lionLegGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.78, 7));
  const lionManeGeo = trackGeo(new THREE.DodecahedronGeometry(0.46, 0));
  const lionHeadGeo = trackGeo(new THREE.SphereGeometry(0.32, 9, 8));

  [
    { cx: -171, cz: 155, rx: 4.5, rz: 3.4, speed: 0.34, phase: 1.2 },
    { cx: -171, cz: 155, rx: 3.0, rz: 2.2, speed: -0.3, phase: 4.1 },
  ].forEach((cfg, idx) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(lionBodyGeo, lionBodyMat);
    body.position.set(0, 0.92, 0);
    body.castShadow = enableShadows;
    const head = new THREE.Mesh(lionHeadGeo, lionBodyMat);
    head.position.set(0, 1.18, 0.85);
    if (idx === 0) {
      const mane = new THREE.Mesh(lionManeGeo, lionManeMat);
      mane.position.set(0, 1.18, 0.74);
      root.add(mane);
    }
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.26, 0.56],
      [0.26, 0.56],
      [-0.26, -0.56],
      [0.26, -0.56],
    ]) {
      const lg = new THREE.Mesh(lionLegGeo, lionBodyMat);
      lg.position.set(lx, 0.4, lz);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.75, 6)), lionBodyMat);
    tail.position.set(0, 1.0, -0.95);
    tail.rotation.x = -0.65;
    root.add(body, head, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head, tail });
  });

  // 5d. Plains Zebras
  const zebTex = trackTex(makeZebraTexture());
  const zebMat = trackMat(new THREE.MeshStandardMaterial({ map: zebTex, roughness: 0.65 }));
  const zebBodyGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.76, 1.55));
  const zebLegGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.07, 0.92, 7));
  const zebNeckGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.72, 0.36));
  const zebHeadGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.3, 0.62));

  [
    { cx: -146, cz: 155, rx: 4.0, rz: 3.4, speed: 0.38, phase: 0.4 },
    { cx: -146, cz: 155, rx: 2.8, rz: 2.6, speed: 0.42, phase: 2.3 },
    { cx: -146, cz: 155, rx: 3.4, rz: 2.1, speed: -0.35, phase: 4.5 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(zebBodyGeo, zebMat);
    body.position.set(0, 1.12, 0);
    body.castShadow = enableShadows;
    const neck = new THREE.Mesh(zebNeckGeo, zebMat);
    neck.position.set(0, 1.52, 0.72);
    neck.rotation.x = 0.38;
    const head = new THREE.Mesh(zebHeadGeo, zebMat);
    head.position.set(0, 1.78, 1.02);
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.24, 0.56],
      [0.24, 0.56],
      [-0.24, -0.56],
      [0.24, -0.56],
    ]) {
      const lg = new THREE.Mesh(zebLegGeo, zebMat);
      lg.position.set(lx, 0.46, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, neck, head);
    group.add(root);
    animals.push({ root, ...cfg, legs, head });
  });

  // 5e. Giant Pandas
  const pandaWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 }));
  const pandaBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }));
  const pandaBodyGeo = trackGeo(new THREE.SphereGeometry(0.62, 10, 9));
  pandaBodyGeo.scale(1.0, 0.92, 1.24);
  const pandaHeadGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 9));
  const pandaEarGeo = trackGeo(new THREE.SphereGeometry(0.14, 7, 6));
  const pandaLegGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.58, 7));

  [
    { cx: -126.5, cz: 153, rx: 2.5, rz: 2.6, speed: 0.22, phase: 0.6 },
    { cx: -126.5, cz: 158, rx: 2.1, rz: 2.2, speed: -0.25, phase: 3.1 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(pandaBodyGeo, pandaWhiteMat);
    body.position.set(0, 0.74, 0);
    body.castShadow = enableShadows;
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.44, 0.45)), pandaBlackMat);
    band.position.set(0, 0.82, 0.34);
    const head = new THREE.Group();
    head.position.set(0, 1.16, 0.72);
    const skull = new THREE.Mesh(pandaHeadGeo, pandaWhiteMat);
    const earL = new THREE.Mesh(pandaEarGeo, pandaBlackMat);
    earL.position.set(-0.3, 0.32, -0.05);
    const earR = new THREE.Mesh(pandaEarGeo, pandaBlackMat);
    earR.position.set(0.3, 0.32, -0.05);
    const eyePatchGeo = trackGeo(new THREE.SphereGeometry(0.1, 6, 6));
    const epL = new THREE.Mesh(eyePatchGeo, pandaBlackMat);
    epL.position.set(-0.15, 0.06, 0.35);
    const epR = new THREE.Mesh(eyePatchGeo, pandaBlackMat);
    epR.position.set(0.15, 0.06, 0.35);
    head.add(skull, earL, earR, epL, epR);

    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [
      [-0.36, 0.44],
      [0.36, 0.44],
      [-0.36, -0.44],
      [0.36, -0.44],
    ]) {
      const lg = new THREE.Mesh(pandaLegGeo, pandaBlackMat);
      lg.position.set(lx, 0.3, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, band, head);
    group.add(root);
    animals.push({ root, ...cfg, legs, head });
  });

  // 5f. Flamingos in Zoo Lagoon
  const flamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 }));
  const flamBodyGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 7));
  flamBodyGeo.scale(0.85, 0.9, 1.35);
  const flamLegGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 5));
  const flamNeckGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 6));

  for (let f = 0; f < 5; f++) {
    const root = new THREE.Group();
    const legL = new THREE.Mesh(flamLegGeo, flamMat);
    legL.position.set(-0.07, 0.32, 0);
    const legR = new THREE.Mesh(flamLegGeo, flamMat);
    legR.position.set(0.07, 0.32, 0);
    const body = new THREE.Mesh(flamBodyGeo, flamMat);
    body.position.set(0, 0.72, 0);
    const head = new THREE.Group();
    head.position.set(0, 0.85, 0.24);
    const neck = new THREE.Mesh(flamNeckGeo, flamMat);
    neck.position.set(0, 0.28, 0.04);
    const headBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 6, 6)), flamMat);
    headBall.position.set(0, 0.56, 0.08);
    head.add(neck, headBall);
    root.add(legL, legR, body, head);
    group.add(root);
    animals.push({
      root,
      cx: -126.5,
      cz: 138,
      rx: 2.8,
      rz: 2.8,
      speed: 0.32 + f * 0.06,
      phase: f * 1.25,
      head,
      isBird: true,
    });
  }

  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    const nextX = a.cx + Math.cos(a.phase) * a.rx;
    const nextZ = a.cz + Math.sin(a.phase) * a.rz;
    const dx = -Math.sin(a.phase) * a.rx * a.speed;
    const dz = Math.cos(a.phase) * a.rz * a.speed;
    a.root.position.set(nextX, gY + 0.04, nextZ);
    a.root.rotation.y = Math.atan2(dx, dz);
  }

  return {
    group,
    update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul = 1.0) => {
      const distSq = (playerX - zb.cx) * (playerX - zb.cx) + (playerZ - zb.cz) * (playerZ - zb.cz);
      const maxDistSq = 185 * cullingMul * (185 * cullingMul);
      const inRange = distSq <= maxDistSq;
      for (let i = 0; i < animals.length; i++) {
        animals[i].root.visible = inRange;
      }
      if (!inRange) return;

      for (let i = 0; i < animals.length; i++) {
        const a = animals[i];
        const ang = elapsedTime * a.speed + a.phase;
        const nextX = a.cx + Math.cos(ang) * a.rx;
        const nextZ = a.cz + Math.sin(ang) * a.rz;
        const dx = -Math.sin(ang) * a.rx * a.speed;
        const dz = Math.cos(ang) * a.rz * a.speed;
        a.root.position.set(nextX, gY + 0.04, nextZ);
        a.root.rotation.y = Math.atan2(dx, dz);

        const stride = elapsedTime * 5.2 + a.phase;
        if (a.legs && a.legs.length >= 4) {
          const swing = Math.sin(stride) * 0.26;
          a.legs[0].rotation.x = swing;
          a.legs[3].rotation.x = swing;
          a.legs[1].rotation.x = -swing;
          a.legs[2].rotation.x = -swing;
        }
        if (a.trunkParts) {
          a.trunkParts[0].rotation.x = Math.sin(elapsedTime * 1.7 + a.phase) * 0.22;
          a.trunkParts[1].rotation.x = Math.cos(elapsedTime * 2.1 + a.phase) * 0.26;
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
          a.head.rotation.x = (a.isBird ? 0.28 : 0.14) * Math.sin(elapsedTime * 1.9 + a.phase);
        }
        if (a.tail) {
          a.tail.rotation.z = Math.sin(elapsedTime * 3.8 + a.phase) * 0.24;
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
