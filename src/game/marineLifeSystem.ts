import * as THREE from 'three';
import { WATER_SURFACE_Y } from './worldData';

export type MarineSpecies = 'dolphin' | 'turtle' | 'shark' | 'whale' | 'jellyfish';

export interface MarineHabitatZone {
  id: string;
  label: string;
  cx: number;
  cz: number;
  radius: number;
}

/**
 * Verified open-ocean zones clear of all 8 cities, 9 bridges, 4 islands, and Zoo Peninsula.
 */
export const MARINE_HABITAT_ZONES: MarineHabitatZone[] = [
  { id: 'bay_liberty_east', label: 'Teluk Lumba-Lumba Liberty', cx: 162, cz: 46, radius: 34 },
  { id: 'bay_emerald_west', label: 'Terumbu Penyu Emerald', cx: 168, cz: -52, radius: 32 },
  { id: 'bay_golden_strait', label: 'Selat Paus Horizon', cx: 158, cz: 215, radius: 32 },
  { id: 'bay_zoo_lagoon', label: 'Perairan Barat Kebun Binatang', cx: -158, cz: 205, radius: 30 },
  { id: 'bay_northern_reef', label: 'Terumbu Karang Utara', cx: -156, cz: -214, radius: 30 },
  { id: 'bay_mataram_south', label: 'Selat Mataram Timur', cx: 318, cz: -152, radius: 26 },
];

interface AnimatedMarineCreature {
  species: MarineSpecies;
  root: THREE.Group;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
  jumpAmp: number;
  tail?: THREE.Object3D;
  flippers?: THREE.Object3D[];
  bell?: THREE.Object3D;
}

export interface BuiltMarineLife {
  group: THREE.Group;
  update: (elapsedTime: number, playerX: number, playerZ: number, cullingMul?: number) => void;
  dispose: () => void;
}

function makeTurtleShellTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#bef264';
    ctx.lineWidth = 4;
    for (let y = 16; y < 128; y += 32) {
      for (let x = 16; x < 128; x += 32) {
        ctx.strokeRect(x - 10, y - 10, 20, 20);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  // Shared materials
  const dolphinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.24, metalness: 0.18 }));
  const dolphinBellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 }));
  const turtleShellTex = makeTurtleShellTexture();
  textures.push(turtleShellTex);
  const turtleShellMat = trackMat(new THREE.MeshStandardMaterial({ map: turtleShellTex, roughness: 0.45 }));
  const turtleSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.6 }));
  const sharkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.2 }));
  const whaleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.36, metalness: 0.15 }));
  const jellyMats = [0x38bdf8, 0xe879f9, 0x2dd4bf].map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.72,
        roughness: 0.2,
        transparent: true,
        opacity: 0.78,
      }),
    ),
  );

  // Shared Geometries
  const dolBodyGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8));
  dolBodyGeo.scale(0.8, 0.88, 2.7);
  const dolSnoutGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.55, 8));
  dolSnoutGeo.rotateX(Math.PI * 0.5);
  const dolFinGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.48, 4));
  const dolTailGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.08, 0.36));

  const turShellGeo = trackGeo(new THREE.SphereGeometry(0.56, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  turShellGeo.scale(0.92, 0.7, 1.25);
  const turHeadGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 6));
  const turFlipGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.08, 0.24));

  const sharkBodyGeo = trackGeo(new THREE.SphereGeometry(0.48, 10, 8));
  sharkBodyGeo.scale(0.76, 0.85, 3.2);
  const sharkDorsalGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.68, 4));
  const sharkTailGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.72, 0.45));

  const whaleBodyGeo = trackGeo(new THREE.SphereGeometry(1.45, 12, 10));
  whaleBodyGeo.scale(0.95, 0.92, 3.4);
  const whaleFlukeGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.22, 1.1));

  const jellyBellGeo = trackGeo(new THREE.SphereGeometry(0.45, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const jellyTentGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.01, 0.95, 5));

  const spawnDolphin = (cx: number, cz: number, rx: number, rz: number, speed: number, phase: number) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(dolBodyGeo, dolphinMat);
    const belly = new THREE.Mesh(dolBodyGeo, dolphinBellyMat);
    belly.scale.set(0.86, 0.75, 0.88);
    belly.position.y = -0.1;
    const snout = new THREE.Mesh(dolSnoutGeo, dolphinMat);
    snout.position.set(0, -0.04, 1.25);
    const dorsal = new THREE.Mesh(dolFinGeo, dolphinMat);
    dorsal.position.set(0, 0.42, -0.1);
    dorsal.rotation.x = -0.35;
    const tail = new THREE.Group();
    tail.position.set(0, 0, -1.15);
    const fluke = new THREE.Mesh(dolTailGeo, dolphinMat);
    fluke.position.z = -0.18;
    tail.add(fluke);
    root.add(body, belly, snout, dorsal, tail);
    group.add(root);
    creatures.push({
      species: 'dolphin',
      root,
      cx,
      cz,
      rx,
      rz,
      baseY: WATER_SURFACE_Y - 0.35,
      speed,
      phase,
      jumpAmp: 1.55,
      tail,
    });
  };

  const spawnTurtle = (cx: number, cz: number, rx: number, rz: number, speed: number, phase: number, depth: number) => {
    const root = new THREE.Group();
    const shell = new THREE.Mesh(turShellGeo, turtleShellMat);
    const head = new THREE.Mesh(turHeadGeo, turtleSkinMat);
    head.position.set(0, 0.1, 0.74);
    const flL = new THREE.Mesh(turFlipGeo, turtleSkinMat);
    flL.position.set(-0.52, 0.04, 0.24);
    const flR = new THREE.Mesh(turFlipGeo, turtleSkinMat);
    flR.position.set(0.52, 0.04, 0.24);
    const blL = new THREE.Mesh(turFlipGeo, turtleSkinMat);
    blL.scale.set(0.6, 0.9, 0.8);
    blL.position.set(-0.36, 0.02, -0.45);
    const blR = new THREE.Mesh(turFlipGeo, turtleSkinMat);
    blR.scale.set(0.6, 0.9, 0.8);
    blR.position.set(0.36, 0.02, -0.45);
    root.add(shell, head, flL, flR, blL, blR);
    group.add(root);
    creatures.push({
      species: 'turtle',
      root,
      cx,
      cz,
      rx,
      rz,
      baseY: WATER_SURFACE_Y - depth,
      speed,
      phase,
      jumpAmp: 0.14,
      flippers: [flL, flR],
    });
  };

  const spawnShark = (cx: number, cz: number, rx: number, rz: number, speed: number, phase: number) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(sharkBodyGeo, sharkMat);
    const dorsal = new THREE.Mesh(sharkDorsalGeo, sharkMat);
    dorsal.position.set(0, 0.56, 0.05);
    dorsal.rotation.x = -0.3;
    const tail = new THREE.Group();
    tail.position.set(0, 0, -1.48);
    const caudal = new THREE.Mesh(sharkTailGeo, sharkMat);
    caudal.position.z = -0.2;
    tail.add(caudal);
    root.add(body, dorsal, tail);
    group.add(root);
    creatures.push({
      species: 'shark',
      root,
      cx,
      cz,
      rx,
      rz,
      baseY: WATER_SURFACE_Y - 1.15,
      speed,
      phase,
      jumpAmp: 0.18,
      tail,
    });
  };

  const spawnWhale = (cx: number, cz: number, rx: number, rz: number, speed: number, phase: number) => {
    const root = new THREE.Group();
    const body = new THREE.Mesh(whaleBodyGeo, whaleMat);
    const belly = new THREE.Mesh(whaleBodyGeo, dolphinBellyMat);
    belly.scale.set(0.88, 0.72, 0.9);
    belly.position.y = -0.35;
    const tail = new THREE.Group();
    tail.position.set(0, 0, -4.8);
    const fluke = new THREE.Mesh(whaleFlukeGeo, whaleMat);
    fluke.position.z = -0.45;
    tail.add(fluke);
    root.add(body, belly, tail);
    group.add(root);
    creatures.push({
      species: 'whale',
      root,
      cx,
      cz,
      rx,
      rz,
      baseY: WATER_SURFACE_Y - 1.6,
      speed,
      phase,
      jumpAmp: 0.85,
      tail,
    });
  };

  const spawnJellyfish = (cx: number, cz: number, rx: number, rz: number, phase: number, matIdx: number) => {
    const root = new THREE.Group();
    const mat = jellyMats[matIdx % jellyMats.length];
    const bell = new THREE.Mesh(jellyBellGeo, mat);
    root.add(bell);
    for (let t = 0; t < 4; t++) {
      const ta = (t / 4) * Math.PI * 2;
      const tent = new THREE.Mesh(jellyTentGeo, mat);
      tent.position.set(Math.cos(ta) * 0.16, -0.52, Math.sin(ta) * 0.16);
      root.add(tent);
    }
    group.add(root);
    creatures.push({
      species: 'jellyfish',
      root,
      cx,
      cz,
      rx,
      rz,
      baseY: WATER_SURFACE_Y - (1.4 + (matIdx % 3) * 0.9),
      speed: 0.16,
      phase,
      jumpAmp: 0.25,
      bell,
    });
  };

  // Populate verified ocean bays
  // Liberty East Dolphin Pod & Reef Sea Turtles
  spawnDolphin(160, 44, 18, 14, 0.34, 0.0);
  spawnDolphin(164, 48, 17, 13, 0.34, 0.65);
  spawnDolphin(162, 46, 20, 15, 0.34, 1.3);
  spawnTurtle(148, 36, 9, 8, 0.2, 0.5, 1.2);
  spawnTurtle(176, 56, 11, 9, -0.18, 2.2, 1.9);

  // Emerald West Turtles, Dolphins & Jellyfish
  spawnDolphin(168, -50, 18, 14, -0.32, 0.4);
  spawnDolphin(170, -54, 18, 14, -0.32, 1.05);
  spawnTurtle(164, -44, 12, 10, 0.22, 1.4, 1.5);
  spawnTurtle(172, -58, 10, 8, -0.2, 3.3, 2.4);

  // Golden Strait Whales & Sharks
  spawnWhale(158, 215, 24, 18, 0.11, 0.2);
  spawnWhale(-166, 206, 22, 16, -0.1, 2.5);
  spawnShark(154, 210, 18, 14, 0.3, 0.8);
  spawnShark(172, -62, 17, 13, -0.28, 2.1);

  // West Zoo Waters (clearly outside Zoo Peninsula x: -186..-116, z: 110..168 -> south at z = 205!)
  spawnDolphin(-156, 204, 18, 12, 0.33, 0.2);
  spawnDolphin(-158, 206, 17, 11, 0.33, 0.9);
  spawnTurtle(-144, 198, 10, 8, 0.21, 1.1, 1.3);
  spawnTurtle(-168, 212, 11, 9, -0.19, 2.7, 1.8);
  spawnShark(-162, 205, 16, 12, 0.28, 1.9);

  // Northern Bay & Mataram Strait
  spawnWhale(-156, -214, 22, 16, 0.12, 1.4);
  spawnDolphin(318, -152, 16, 12, 0.35, 0.3);
  spawnDolphin(318, -152, 16, 12, 0.35, 1.0);
  spawnTurtle(316, -148, 10, 8, -0.22, 0.8, 1.6);

  // Glowing Jellyfish Clusters
  for (let j = 0; j < 12; j++) {
    const zone = MARINE_HABITAT_ZONES[j % 4];
    const ang = (j / 12) * Math.PI * 2;
    spawnJellyfish(
      zone.cx + Math.cos(ang) * 14,
      zone.cz + Math.sin(ang) * 14,
      4.5,
      4.5,
      j * 0.9,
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
      const y = c.baseY + breach;
      c.root.position.set(x, y, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      c.root.rotation.x = -Math.cos(cycle) * 0.42;
      if (c.tail) c.tail.rotation.x = Math.sin(elapsedTime * 7.5 + c.phase) * 0.35;
    } else if (c.species === 'whale') {
      const swell = Math.sin(elapsedTime * 0.48 + c.phase) * c.jumpAmp;
      c.root.position.set(x, c.baseY + swell, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      c.root.rotation.x = -Math.cos(elapsedTime * 0.48 + c.phase) * 0.14;
      if (c.tail) c.tail.rotation.x = Math.sin(elapsedTime * 2.2 + c.phase) * 0.22;
    } else if (c.species === 'shark') {
      c.root.position.set(x, c.baseY + Math.sin(elapsedTime * 1.4 + c.phase) * 0.16, z);
      c.root.rotation.y = Math.atan2(vx, vz);
      if (c.tail) c.tail.rotation.y = Math.sin(elapsedTime * 6.2 + c.phase) * 0.38;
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
        const pulse = 1 + Math.sin(elapsedTime * 2.6 + c.phase) * 0.18;
        c.bell.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
      }
    }
  };

  // Place every marine creature at its true ocean bay coordinate immediately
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
