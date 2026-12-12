import * as THREE from 'three';
import {
  GEO_SURFACE_PORTAL_PLAZA,
  UNDERGROUND_CITY_BOUNDS,
  UNDERGROUND_CITY_BUILDINGS,
  UNDERGROUND_CITY_NPC_PATROLS,
  UNDERGROUND_CRYSTAL_CLUSTERS,
  type RealmNpcPatrol,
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

function buildPatrolNpcRig(p: RealmNpcPatrol): PatrolRig {
  const root = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: p.shirtColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: p.pantsColor, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: p.skinColor, roughness: 0.7 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: p.visorColor ?? 0x10b981,
    emissive: p.visorColor ?? 0x10b981,
    emissiveIntensity: 0.7,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  torso.position.y = 1.05;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skinMat);
  head.position.y = 1.49;
  root.add(head);

  const headlamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), visorMat);
  headlamp.position.set(0, 1.56, 0.14);
  root.add(headlamp);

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
    const swing = Math.sin(elapsed * 5.8 + i) * 0.42;
    r.legL.rotation.x = swing;
    r.legR.rotation.x = -swing;
    r.armL.rotation.x = -swing * 0.7;
    r.armR.rotation.x = swing * 0.7;
  }
}

function buildCrystalClusterMesh(
  radius: number,
  height: number,
  color: number,
  emissive: number,
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.92,
    metalness: 0.08,
  });
  const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.9, 0), baseMat);
  baseRock.scale.set(1.15, 0.42, 1.15);
  baseRock.position.y = radius * 0.22;
  g.add(baseRock);

  const shards = [
    { x: 0, z: 0, h: height, r: radius * 0.42, tiltX: 0.04, tiltZ: -0.03 },
    { x: -radius * 0.48, z: radius * 0.28, h: height * 0.72, r: radius * 0.28, tiltX: 0.28, tiltZ: 0.34 },
    { x: radius * 0.46, z: -radius * 0.24, h: height * 0.68, r: radius * 0.26, tiltX: -0.26, tiltZ: -0.32 },
    { x: radius * 0.24, z: radius * 0.5, h: height * 0.56, r: radius * 0.22, tiltX: 0.35, tiltZ: -0.22 },
    { x: -radius * 0.25, z: -radius * 0.48, h: height * 0.62, r: radius * 0.24, tiltX: -0.36, tiltZ: 0.2 },
  ];
  for (const s of shards) {
    const geo = new THREE.ConeGeometry(s.r, s.h, 6);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(s.x, s.h * 0.45, s.z);
    mesh.rotation.set(s.tiltX, s.x * 0.7, s.tiltZ);
    g.add(mesh);
  }
  return g;
}

function buildPortalPavilion(
  accentColor: number,
  secondaryColor: number,
  titleText: string,
  subtitleText: string,
): THREE.Group {
  const g = new THREE.Group();

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.5,
  });
  const capsuleGlassMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    emissive: secondaryColor,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.65,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.7, 0.36, 8), plinthMat);
  base.position.y = 0.18;
  g.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 10, 24), trimMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.4;
  g.add(ring);

  for (const sx of [-2.2, 2.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 5.2, 0.72), plinthMat);
    col.position.set(sx, 2.75, -2.5);
    g.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.75, 1.1), plinthMat);
  lintel.position.set(0, 5.45, -2.5);
  g.add(lintel);

  const crownBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 0.22), trimMat);
  crownBar.position.set(0, 5.85, -2.0);
  g.add(crownBar);

  const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 3.6, 16), capsuleGlassMat);
  pod.position.set(0, 2.15, 0);
  g.add(pod);

  const podCap = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.65, 0.34, 16), plinthMat);
  podCap.position.set(0, 4.08, 0);
  g.add(podCap);

  const beaconCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), trimMat);
  beaconCrystal.position.set(0, 6.6, -2.5);
  beaconCrystal.name = 'portal_beacon';
  g.add(beaconCrystal);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = `#${accentColor.toString(16).padStart(6, '0')}`;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(titleText, 256, 54);
    ctx.fillStyle = '#fcd34d';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(subtitleText, 256, 94);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.15),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  signMesh.position.set(0, 5.45, -1.9);
  g.add(signMesh);

  return g;
}

export function buildUndergroundCityMeshes(
  textures: CityTextures,
  highQuality: boolean,
): UndergroundCityRig {
  const surfaceGroup = new THREE.Group();
  surfaceGroup.name = 'geo_surface_portal_island';
  const cavernGroup = new THREE.Group();
  cavernGroup.name = 'geo_underground_cavern_city';

  const animatedCrystals: THREE.Object3D[] = [];
  const p = GEO_SURFACE_PORTAL_PLAZA;
  const b = UNDERGROUND_CITY_BOUNDS;

  // 1. SURFACE ACCESS ISLAND (Non-overlapping northeast bay island)
  const deckW = p.maxX - p.minX;
  const deckD = p.maxZ - p.minZ;
  const islandStoneMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.08,
  });
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(deckW, 3.6, deckD), seawallMat);
  foundation.position.set(p.cx, -1.75, p.cz);
  surfaceGroup.add(foundation);

  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.6, 0.25, deckD - 0.6), islandStoneMat);
  deckTop.position.set(p.cx, 0.08, p.cz);
  deckTop.receiveShadow = highQuality;
  surfaceGroup.add(deckTop);

  const addSurfaceWall = (x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), seawallMat);
    wall.position.set(x, 0.65, z);
    surfaceGroup.add(wall);
  };
  addSurfaceWall(p.cx, p.minZ + 0.3, deckW, 0.6);
  addSurfaceWall(p.cx, p.maxZ - 0.3, deckW, 0.6);
  addSurfaceWall(p.maxX - 0.3, p.cz, 0.6, deckD);
  addSurfaceWall(p.minX + 0.3, (p.minZ + -84.6) * 0.5, 0.6, -84.6 - p.minZ);
  addSurfaceWall(p.minX + 0.3, (-75.4 + p.maxZ) * 0.5, 0.6, p.maxZ - -75.4);

  for (const [cx, cz, col, em] of [
    [p.minX + 4.5, p.minZ + 4.5, 0x10b981, 0x059669],
    [p.maxX - 4.5, p.minZ + 4.5, 0xf59e0b, 0xb45309],
    [p.minX + 4.5, p.maxZ - 4.5, 0x14b8a6, 0x0f766e],
    [p.maxX - 4.5, p.maxZ - 4.5, 0xfbbf24, 0xd97706],
  ] as const) {
    const cMesh = buildCrystalClusterMesh(1.6, 5.2, col, em);
    cMesh.position.set(cx, p.groundY, cz);
    surfaceGroup.add(cMesh);
  }

  const surfPortal = buildPortalPavilion(
    0x10b981,
    0x34d399,
    'KAPSUL KOTA BAWAH TANAH',
    'TEKAN E → GEO-KRISTAL (-168M)',
  );
  surfPortal.position.set(p.portalX, p.portalY, p.portalZ);
  surfaceGroup.add(surfPortal);
  const surfBeacon = surfPortal.getObjectByName('portal_beacon');
  if (surfBeacon) animatedCrystals.push(surfBeacon);

  // 2. SUBTERRANEAN CAVERN CITY ("GEO-KRISTAL NUSANTARA", Y = -168m)
  const cavW = b.maxX - b.minX;
  const cavD = b.maxZ - b.minZ;
  const cavH = b.ceilingY - b.floorY;

  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9, metalness: 0.12 });
  const cavernWallMat = new THREE.MeshStandardMaterial({ color: 0x26211f, roughness: 0.94, metalness: 0.06 });
  const promenadeMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0x44403c,
    roughness: 0.72,
    metalness: 0.18,
  });
  const lagoonMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    emissive: 0x0d9488,
    emissiveIntensity: 0.48,
    roughness: 0.15,
    metalness: 0.35,
  });
  const goldStripMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });

  const cavFloor = new THREE.Mesh(new THREE.BoxGeometry(cavW + 8, 1.2, cavD + 8), basaltMat);
  cavFloor.position.set(b.cx, b.floorY - 0.6, b.cz);
  cavFloor.receiveShadow = highQuality;
  cavernGroup.add(cavFloor);

  const ringWalk = new THREE.Mesh(new THREE.BoxGeometry(cavW - 6, 0.08, cavD - 6), promenadeMat);
  ringWalk.position.set(b.cx, b.floorY + 0.02, b.cz);
  cavernGroup.add(ringWalk);

  const lagoonDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(b.lagoonRadius, b.lagoonRadius, 0.12, 36),
    lagoonMat,
  );
  lagoonDisk.position.set(b.cx, b.floorY + 0.05, b.cz);
  cavernGroup.add(lagoonDisk);

  const hubIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(b.hubIslandRadius, b.hubIslandRadius + 0.6, 0.24, 8),
    promenadeMat,
  );
  hubIsland.position.set(b.cx, b.floorY + 0.08, b.cz);
  cavernGroup.add(hubIsland);

  const hubRim = new THREE.Mesh(new THREE.TorusGeometry(b.hubIslandRadius - 0.15, 0.14, 8, 24), goldStripMat);
  hubRim.rotation.x = Math.PI * 0.5;
  hubRim.position.set(b.cx, b.floorY + 0.21, b.cz);
  cavernGroup.add(hubRim);

  const bridgeSpanX = new THREE.Mesh(new THREE.BoxGeometry(b.lagoonRadius * 2 + 4, 0.24, 7.8), promenadeMat);
  bridgeSpanX.position.set(b.cx, b.floorY + 0.09, b.cz);
  cavernGroup.add(bridgeSpanX);

  const bridgeSpanZ = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.24, b.lagoonRadius * 2 + 4), promenadeMat);
  bridgeSpanZ.position.set(b.cx, b.floorY + 0.09, b.cz);
  cavernGroup.add(bridgeSpanZ);

  const addCavernWall = (x: number, z: number, w: number, d: number) => {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(w, cavH + 2, d), cavernWallMat);
    wMesh.position.set(x, b.floorY + cavH * 0.5, z);
    cavernGroup.add(wMesh);
  };
  addCavernWall(b.cx, b.minZ - 1.5, cavW + 8, 3);
  addCavernWall(b.cx, b.maxZ + 1.5, cavW + 8, 3);
  addCavernWall(b.minX - 1.5, b.cz, 3, cavD + 8);
  addCavernWall(b.maxX + 1.5, b.cz, 3, cavD + 8);

  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(cavW + 10, 2.2, cavD + 10), basaltMat);
  ceilingSlab.position.set(b.cx, b.ceilingY + 1.1, b.cz);
  cavernGroup.add(ceilingSlab);

  const stalactiteMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  for (let i = 0; i < 6; i++) {
    const zOff = b.minZ + 18 + i * 20;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(cavW - 4, 1.4, 2.0), cavernWallMat);
    beam.position.set(b.cx, b.ceilingY - 0.8, zOff);
    cavernGroup.add(beam);

    for (const sx of [b.cx - 44, b.cx + 44]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.7, cavH, 7), cavernWallMat);
      pillar.position.set(sx, b.floorY + cavH * 0.5, zOff);
      cavernGroup.add(pillar);

      const crystalVein = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5.4, 5), stalactiteMat);
      crystalVein.rotation.x = Math.PI;
      crystalVein.position.set(sx + (sx < b.cx ? 3 : -3), b.ceilingY - 2.6, zOff);
      cavernGroup.add(crystalVein);
    }
  }

  for (const item of UNDERGROUND_CITY_BUILDINGS) {
    const s = item.spec;
    const bg = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: s.primaryColor, roughness: 0.52, metalness: 0.35 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: s.accentColor,
      emissive: s.accentColor,
      emissiveIntensity: 0.58,
      roughness: 0.24,
      metalness: 0.4,
    });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(s.width, s.height, s.depth), bodyMat);
    shell.position.y = s.height * 0.5;
    bg.add(shell);

    const glowBand = new THREE.Mesh(new THREE.BoxGeometry(s.width + 0.24, 0.55, s.depth + 0.24), trimMat);
    glowBand.position.y = s.height * 0.72;
    bg.add(glowBand);

    const roofCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(s.width, s.depth) * 0.34, Math.min(s.width, s.depth) * 0.42, 2.1, 6),
      trimMat,
    );
    roofCrown.position.y = s.height + 1.0;
    bg.add(roofCrown);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.2, 0.4), trimMat);
    doorFrame.position.set(item.entrance.doorX - s.x, 1.6, item.entrance.doorZ - s.z);
    doorFrame.rotation.y = item.entrance.yaw;
    bg.add(doorFrame);

    bg.position.set(s.x, b.floorY, s.z);
    cavernGroup.add(bg);
  }

  for (const c of UNDERGROUND_CRYSTAL_CLUSTERS) {
    const cluster = buildCrystalClusterMesh(c.radius, c.height, c.color, c.emissive);
    cluster.position.set(c.x, b.floorY, c.z);
    cavernGroup.add(cluster);
    animatedCrystals.push(cluster);
  }

  const cavernPortal = buildPortalPavilion(
    0xf59e0b,
    0xfde68a,
    'KOTA BAWAH TANAH GEO-KRISTAL',
    'TEKAN E → NAIK KE PERMUKAAN',
  );
  cavernPortal.position.set(b.portalX, b.portalY, b.portalZ);
  cavernGroup.add(cavernPortal);
  const cavBeacon = cavernPortal.getObjectByName('portal_beacon');
  if (cavBeacon) animatedCrystals.push(cavBeacon);

  const patrolRigs: PatrolRig[] = [];
  for (const pSpec of UNDERGROUND_CITY_NPC_PATROLS) {
    const rig = buildPatrolNpcRig(pSpec);
    cavernGroup.add(rig.root);
    patrolRigs.push(rig);
  }

  const cavernHemi = new THREE.HemisphereLight(0xfde68a, 0x064e3b, 1.45);
  cavernGroup.add(cavernHemi);
  const centerLight = new THREE.PointLight(0xfbbf24, 3.8, 125, 1.1);
  centerLight.position.set(b.cx, b.floorY + 18, b.cz);
  cavernGroup.add(centerLight);
  const emeraldLight = new THREE.PointLight(0x10b981, 3.2, 110, 1.1);
  emeraldLight.position.set(b.cx - 32, b.floorY + 12, b.cz - 28);
  cavernGroup.add(emeraldLight);
  const amberLight = new THREE.PointLight(0xf59e0b, 3.2, 110, 1.1);
  amberLight.position.set(b.cx + 32, b.floorY + 12, b.cz + 28);
  cavernGroup.add(amberLight);

  return {
    surfaceGroup,
    cavernGroup,
    update: (elapsed: number, activeInCavern: boolean) => {
      if (surfBeacon) {
        surfBeacon.rotation.y = elapsed * 1.1;
        surfBeacon.position.y = 6.6 + Math.sin(elapsed * 2.1) * 0.25;
      }
      if (!activeInCavern) return;
      if (cavBeacon) {
        cavBeacon.rotation.y = -elapsed * 1.1;
        cavBeacon.position.y = 6.6 + Math.sin(elapsed * 2.1) * 0.25;
      }
      stalactiteMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 1.9) * 0.14;
      lagoonMat.emissiveIntensity = 0.42 + Math.sin(elapsed * 1.5) * 0.08;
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
              if ('map' in mat && mat.map && mat.map !== textures.sidewalkMap) {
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
