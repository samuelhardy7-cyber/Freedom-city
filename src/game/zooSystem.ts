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
    speciesLabel: '5 Flamingo · 2 Kura-Kura',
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
  isBird?: boolean;
  isWaddle?: boolean;
  baseYOffset?: number;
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

function makeTigerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(0, 92, 128, 36);
    ctx.fillStyle = '#18181b';
    for (let x = 6; x < 126; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 6, 0);
      ctx.lineTo(x + 3, 72);
      ctx.lineTo(x - 1, 88);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpottedDeerTexture(): THREE.CanvasTexture {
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

function makeKomodoScaleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4b5548';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#65735c';
    for (let y = 6; y < 124; y += 12) {
      for (let x = 6; x < 124; x += 12) {
        ctx.beginPath();
        ctx.arc(x + (y % 24 === 6 ? 4 : 0), y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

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

  // Cobblestone main East-West grand promenade & North-South cross walkways between all 12 habitats
  const walkEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 4, 0.06, 8.2)), pathMat);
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
    const walkNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw, 0.06, d - 6)), pathMat);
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
  for (const lx of [-241, -215.5, -186, -157.5, -135]) {
    for (const lz of [134.8, 143.2]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 7)), darkMetalMat);
      pole.position.set(lx, gY + 1.6, lz);
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 8)), lanternGlowMat);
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

  // 2. Elevated Zoo Overpass Bridge (matching getZooOverpassHeightAt y = 4.95m above KA rail tracks)
  const ovDeckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.28 }));
  const ovAccentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.45 }));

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
  const zooSignTex = trackTex(makeZooSignTexture('TAMAN MARGASATWA NUSANTARA', '12 ZONA SATWA · KEBUN BINATANG'));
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
    const plaqueMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 }));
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

  // Orangutan wooden climbing platform & Komodo basking rocks & Rhino mud pool & Penguin ice floes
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

  // 5. Sculpted Articulated 3D Zoo Animals (34 Animals across 12 Habitats!)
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
    { cx: -171, cz: 122, rx: 4.5, rz: 3.4, speed: 0.24, phase: 0, scale: 1.05 },
    { cx: -169, cz: 123, rx: 3.2, rz: 2.5, speed: -0.28, phase: 2.1, scale: 0.78 },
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
    for (const [lx, lz] of [[-0.52, 0.82], [0.52, 0.82], [-0.52, -0.82], [0.52, -0.82]]) {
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
    { cx: -146, cz: 122, rx: 4.0, rz: 3.4, speed: 0.22, phase: 0.8 },
    { cx: -146, cz: 123, rx: 2.8, rz: 2.4, speed: -0.26, phase: 3.4 },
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
    for (const [lx, lz] of [[-0.32, 0.65], [0.32, 0.65], [-0.32, -0.65], [0.32, -0.65]]) {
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
    { cx: -171, cz: 157, rx: 4.5, rz: 3.4, speed: 0.34, phase: 1.2 },
    { cx: -171, cz: 157, rx: 3.0, rz: 2.2, speed: -0.3, phase: 4.1 },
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
    for (const [lx, lz] of [[-0.26, 0.56], [0.26, 0.56], [-0.26, -0.56], [0.26, -0.56]]) {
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
    { cx: -146, cz: 157, rx: 4.0, rz: 3.4, speed: 0.38, phase: 0.4 },
    { cx: -146, cz: 157, rx: 2.8, rz: 2.6, speed: 0.42, phase: 2.3 },
    { cx: -146, cz: 157, rx: 3.4, rz: 2.1, speed: -0.35, phase: 4.5 },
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
    for (const [lx, lz] of [[-0.24, 0.56], [0.24, 0.56], [-0.24, -0.56], [0.24, -0.56]]) {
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
    { cx: -126.5, cz: 154, rx: 2.5, rz: 2.6, speed: 0.22, phase: 0.6 },
    { cx: -126.5, cz: 159, rx: 2.1, rz: 2.2, speed: -0.25, phase: 3.1 },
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
    for (const [lx, lz] of [[-0.36, 0.44], [0.36, 0.44], [-0.36, -0.44], [0.36, -0.44]]) {
      const lg = new THREE.Mesh(pandaLegGeo, pandaBlackMat);
      lg.position.set(lx, 0.3, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, band, head);
    group.add(root);
    animals.push({ root, ...cfg, legs, head });
  });

  // 5f. Flamingos & Lagoon Turtles in Zoo Lagoon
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
      cz: 121.5,
      rx: 3.2,
      rz: 4.5,
      speed: 0.32 + f * 0.06,
      phase: f * 1.25,
      head,
      isBird: true,
    });
  }

  const turShellMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.55 }));
  const turSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.65 }));
  const turShellGeo = trackGeo(new THREE.SphereGeometry(0.48, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  turShellGeo.scale(0.95, 0.65, 1.25);
  [
    { cx: -126.5, cz: 121.5, rx: 2.2, rz: 3.2, speed: 0.18, phase: 0.5 },
    { cx: -126.5, cz: 121.5, rx: 1.9, rz: 2.4, speed: -0.16, phase: 3.7 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const shell = new THREE.Mesh(turShellGeo, turShellMat);
    shell.position.y = 0.16;
    const tHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 6)), turSkinMat);
    tHead.position.set(0, 0.24, 0.62);
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.36, 0.36], [0.36, 0.36], [-0.36, -0.36], [0.36, -0.36]]) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.09, 0.16)), turSkinMat);
      fin.position.set(lx, 0.12, lz);
      root.add(fin);
      legs.push(fin);
    }
    root.add(shell, tHead);
    group.add(root);
    animals.push({ root, ...cfg, legs, head: tHead });
  });

  // 5g. Sumatran Tigers (hab_tiger)
  const tigerTex = trackTex(makeTigerTexture());
  const tigerMat = trackMat(new THREE.MeshStandardMaterial({ map: tigerTex, roughness: 0.68 }));
  const tigerBodyGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.72, 1.56));
  const tigerHeadGeo = trackGeo(new THREE.SphereGeometry(0.32, 9, 8));
  const tigerLegGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.78, 7));

  [
    { cx: -201.5, cz: 122, rx: 5.5, rz: 3.8, speed: 0.36, phase: 0.2 },
    { cx: -201.5, cz: 122, rx: 3.8, rz: 2.8, speed: -0.32, phase: 3.1 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(tigerBodyGeo, tigerMat);
    body.position.set(0, 0.92, 0);
    body.castShadow = enableShadows;
    const head = new THREE.Mesh(tigerHeadGeo, tigerMat);
    head.position.set(0, 1.15, 0.88);
    const muzzle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.22)), pandaWhiteMat);
    muzzle.position.set(0, 1.07, 1.12);
    const earGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.14, 5));
    const earL = new THREE.Mesh(earGeo, tigerMat);
    earL.position.set(-0.2, 1.42, 0.82);
    const earR = earL.clone();
    earR.position.x = 0.2;
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.26, 0.56], [0.26, 0.56], [-0.26, -0.56], [0.26, -0.56]]) {
      const lg = new THREE.Mesh(tigerLegGeo, tigerMat);
      lg.position.set(lx, 0.4, lz);
      root.add(lg);
      legs.push(lg);
    }
    const tail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.82, 6)), tigerMat);
    tail.position.set(0, 0.98, -0.96);
    tail.rotation.x = -0.7;
    root.add(body, head, muzzle, earL, earR, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head, tail });
  });

  // 5h. Kalimantan Orangutans (hab_orangutan)
  const orangMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.88 }));
  const orangSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 }));
  [
    { cx: -228.5, cz: 122, rx: 4.5, rz: 4.2, speed: 0.26, phase: 1.0, baseYOffset: 0 },
    { cx: -228.5, cz: 122, rx: 1.2, rz: 0.9, speed: -0.35, phase: 2.4, baseYOffset: 2.3 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.5, 9, 8)), orangMat);
    torso.scale.set(0.95, 1.15, 0.82);
    torso.position.set(0, 0.88, 0);
    const head = new THREE.Group();
    head.position.set(0, 1.48, 0.14);
    const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 9, 8)), orangMat);
    const face = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 8)), orangSkinMat);
    face.rotation.x = Math.PI * 0.5;
    face.position.z = 0.22;
    head.add(skull, face);

    const armGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.09, 0.95, 7));
    const armL = new THREE.Mesh(armGeo, orangMat);
    armL.position.set(-0.5, 0.75, 0.12);
    const armR = armL.clone();
    armR.position.x = 0.5;

    const legGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.1, 0.58, 7));
    const legL = new THREE.Mesh(legGeo, orangMat);
    legL.position.set(-0.24, 0.3, 0);
    const legR = legL.clone();
    legR.position.x = 0.24;

    root.add(torso, head, armL, armR, legL, legR);
    group.add(root);
    animals.push({
      root,
      cx: cfg.cx,
      cz: cfg.cz,
      rx: cfg.rx,
      rz: cfg.rz,
      speed: cfg.speed,
      phase: cfg.phase,
      head,
      arms: [armL, armR],
      legs: [legL, legR, armL, armR],
      baseYOffset: cfg.baseYOffset,
    });
  });

  // 5i. Javan Rhinos & River Hippos (hab_rhino)
  const rhinoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.86 }));
  const hippoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b5b6e, roughness: 0.72 }));
  const hornMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.45 }));

  [
    { cx: -253.5, cz: 118.5, rx: 5.2, rz: 3.0, speed: 0.24, phase: 0.5 },
    { cx: -253.5, cz: 119.5, rx: 3.6, rz: 2.1, speed: -0.22, phase: 3.6 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 1.05, 2.05)), rhinoMat);
    body.position.set(0, 1.12, 0);
    body.castShadow = enableShadows;
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.62, 0.85)), rhinoMat);
    head.position.set(0, 1.15, 1.25);
    const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.56, 7)), hornMat);
    horn.position.set(0, 1.56, 1.56);
    horn.rotation.x = 0.24;
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.4, 0.68], [0.4, 0.68], [-0.4, -0.68], [0.4, -0.68]]) {
      const lg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.72, 7)), rhinoMat);
      lg.position.set(lx, 0.36, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, head, horn);
    group.add(root);
    animals.push({ root, ...cfg, legs, head });
  });

  [
    { cx: -253.5, cz: 126, rx: 2.2, rz: 2.0, speed: 0.2, phase: 1.4 },
    { cx: -253.5, cz: 126, rx: 1.5, rz: 1.4, speed: -0.18, phase: 4.3 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.75, 10, 8)), hippoMat);
    body.scale.set(1.05, 0.88, 1.38);
    body.position.set(0, 0.74, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.58, 0.78)), hippoMat);
    head.position.set(0, 0.82, 1.12);
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.4, 0.55], [0.4, 0.55], [-0.4, -0.55], [0.4, -0.55]]) {
      const lg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.48, 7)), hippoMat);
      lg.position.set(lx, 0.24, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, head);
    group.add(root);
    animals.push({ root, ...cfg, legs, head });
  });

  // 5j. Komodo Dragons (hab_komodo)
  const komTex = trackTex(makeKomodoScaleTexture());
  const komMat = trackMat(new THREE.MeshStandardMaterial({ map: komTex, roughness: 0.78 }));
  [
    { cx: -201.5, cz: 157, rx: 5.5, rz: 4.5, speed: 0.26, phase: 0.9 },
    { cx: -201.5, cz: 157, rx: 3.8, rz: 3.2, speed: -0.28, phase: 3.8 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 9, 8)), komMat);
    body.scale.set(0.95, 0.65, 1.85);
    body.position.set(0, 0.44, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.72, 7)), komMat);
    head.rotation.x = Math.PI * 0.5;
    head.position.set(0, 0.48, 1.05);
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 1.45, 7)), komMat);
    tail.rotation.x = -Math.PI * 0.52;
    tail.position.set(0, 0.35, -1.25);
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz, sx] of [[-0.42, 0.48, -1], [0.42, 0.48, 1], [-0.42, -0.48, -1], [0.42, -0.48, 1]]) {
      const lg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.36, 0.18)), komMat);
      lg.position.set(lx, 0.22, lz);
      lg.rotation.z = sx * 0.35;
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, head, tail);
    group.add(root);
    animals.push({ root, ...cfg, legs, head, tail });
  });

  // 5k. Spotted Rusa Deer & Peacocks (hab_deer)
  const deerTex = trackTex(makeSpottedDeerTexture());
  const deerMat = trackMat(new THREE.MeshStandardMaterial({ map: deerTex, roughness: 0.68 }));
  const antlerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.48 }));
  [
    { cx: -228.5, cz: 157, rx: 4.8, rz: 4.5, speed: 0.36, phase: 0.3, stag: true },
    { cx: -228.5, cz: 157, rx: 3.4, rz: 3.1, speed: 0.4, phase: 2.1, stag: false },
    { cx: -228.5, cz: 157, rx: 2.5, rz: 2.2, speed: -0.34, phase: 4.2, stag: false },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.62, 1.25)), deerMat);
    body.position.set(0, 0.92, 0);
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 0.56, 7)), deerMat);
    neck.position.set(0, 1.32, 0.52);
    neck.rotation.x = 0.28;
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.24, 0.46)), deerMat);
    head.position.set(0, 1.56, 0.72);
    if (cfg.stag) {
      for (const sx of [-0.14, 0.14]) {
        const ant = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.035, 0.48, 5)), antlerMat);
        ant.position.set(sx, 1.84, 0.65);
        ant.rotation.z = sx * -1.4;
        root.add(ant);
      }
    }
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.2, 0.44], [0.2, 0.44], [-0.2, -0.44], [0.2, -0.44]]) {
      const lg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.78, 6)), deerMat);
      lg.position.set(lx, 0.39, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, neck, head);
    group.add(root);
    animals.push({ root, cx: cfg.cx, cz: cfg.cz, rx: cfg.rx, rz: cfg.rz, speed: cfg.speed, phase: cfg.phase, legs, head });
  });

  const peacockBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.25 }));
  const peacockFanMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.2, roughness: 0.4, side: THREE.DoubleSide }));
  [
    { cx: -228.5, cz: 157, rx: 5.5, rz: 5.2, speed: 0.3, phase: 1.5 },
    { cx: -228.5, cz: 157, rx: 4.2, rz: 3.8, speed: -0.28, phase: 4.9 },
  ].forEach((cfg) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 7)), peacockBodyMat);
    body.scale.set(0.85, 0.9, 1.35);
    body.position.set(0, 0.48, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 7, 6)), peacockBodyMat);
    head.position.set(0, 0.82, 0.25);
    const fan = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.75, 10, 0, Math.PI)), peacockFanMat);
    fan.position.set(0, 0.72, -0.28);
    fan.rotation.x = -0.18;
    root.add(body, head, fan);
    group.add(root);
    animals.push({ root, ...cfg, head, tail: fan, isBird: true });
  });

  // 5l. Penguins & Polar Bear (hab_penguin)
  const pengBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
  const pengWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const pengBeakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));

  for (let p = 0; p < 4; p++) {
    const root = new THREE.Group();
    const back = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 0.42, 6, 8)), pengBlackMat);
    back.position.y = 0.46;
    const belly = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.17, 0.34, 6, 8)), pengWhiteMat);
    belly.position.set(0, 0.45, 0.09);
    const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.18, 6)), pengBeakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.72, 0.24);
    const wingGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.36, 0.16));
    const wingL = new THREE.Mesh(wingGeo, pengBlackMat);
    wingL.position.set(-0.24, 0.48, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.24;
    root.add(back, belly, beak, wingL, wingR);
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
      baseYOffset: 0.16,
    });
  }

  // Polar Bear
  const polarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.76 }));
  {
    const root = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 10, 9)), polarMat);
    body.scale.set(0.95, 0.92, 1.48);
    body.position.set(0, 1.05, 0);
    body.castShadow = enableShadows;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 9, 8)), polarMat);
    head.position.set(0, 1.32, 1.12);
    const legs: THREE.Object3D[] = [];
    for (const [lx, lz] of [[-0.42, 0.68], [0.42, 0.68], [-0.42, -0.68], [0.42, -0.68]]) {
      const lg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.78, 7)), polarMat);
      lg.position.set(lx, 0.39, lz);
      root.add(lg);
      legs.push(lg);
    }
    root.add(body, head);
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
      head,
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
      if (!inRange) return;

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
