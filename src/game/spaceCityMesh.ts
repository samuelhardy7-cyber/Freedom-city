import * as THREE from 'three';
import {
  KOSMODROM_BUILDINGS,
  KOSMODROM_PAD_BOUNDS,
  SPACE_CITY_ASTRONAUT_PATROLS,
  SPACE_CITY_BOUNDS,
  SPACE_CITY_BUILDINGS,
  type SpaceAstronautPatrol,
} from './spaceCity.ts';
import type { CityTextures } from './textures.ts';

export interface SpaceCityRig {
  kosmodromGroup: THREE.Group;
  spaceColonyGroup: THREE.Group;
  cosmicBackdropGroup: THREE.Group;
  rocketVehicle: THREE.Group;
  shuttleVehicle: THREE.Group;
  setRocketVisibleOnPad: (visible: boolean) => void;
  setShuttleVisibleOnPad: (visible: boolean) => void;
  update: (elapsed: number, inSpaceOrFlight: boolean) => void;
  dispose: () => void;
}

interface AstronautRig {
  patrol: SpaceAstronautPatrol;
  root: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  totalLen: number;
  cumLens: number[];
}

function buildAstronautRig(p: SpaceAstronautPatrol): AstronautRig {
  const root = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: p.suitColor, roughness: 0.42, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: p.trimColor,
    emissive: p.trimColor,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.85,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.28), suitMat);
  torso.position.y = 1.06;
  root.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.18), trimMat);
  pack.position.set(0, 1.08, -0.2);
  root.add(pack);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), suitMat);
  helmet.position.y = 1.52;
  root.add(helmet);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), visorMat);
  visor.position.set(0, 1.52, 0.1);
  root.add(visor);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.18), suitMat);
  legL.position.set(-0.12, 0.36, 0);
  root.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.72, 0.18), suitMat);
  legR.position.set(0.12, 0.36, 0);
  root.add(legR);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.16), trimMat);
  armL.position.set(-0.32, 1.04, 0);
  root.add(armL);

  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.16), trimMat);
  armR.position.set(0.32, 1.04, 0);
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

function stepAstronauts(rigs: AstronautRig[], elapsed: number): void {
  for (let i = 0; i < rigs.length; i++) {
    const r = rigs[i];
    const d = (elapsed * r.patrol.speed + i * 8.0) % r.totalLen;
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
    // Slight low-gravity hop bounce
    const bounceY = Math.abs(Math.sin(elapsed * 3.8 + i)) * 0.08;
    r.root.position.set(a.x + (b.x - a.x) * t, a.y + bounceY, a.z + (b.z - a.z) * t);
    r.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    const swing = Math.sin(elapsed * 4.4 + i) * 0.36;
    r.legL.rotation.x = swing;
    r.legR.rotation.x = -swing;
    r.armL.rotation.x = -swing * 0.65;
    r.armR.rotation.x = swing * 0.65;
  }
}

function buildRocketMesh(): THREE.Group {
  const rocket = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.42 });
  const stageMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.58 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.25 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const goldFoilMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.82 });
  const exhaustCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });

  // Main Core Booster Stage 1 + Interstage + Stage 2 + Fairing + Escape Tower
  const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.82, 14.5, 22), hullMat);
  stage1.position.y = 7.9;
  rocket.add(stage1);

  const baseSkirt = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.96, 1.35, 22), stageMat);
  baseSkirt.position.y = 1.25;
  rocket.add(baseSkirt);

  const interstage = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.6, 1.9, 22), stageMat);
  interstage.position.y = 16.0;
  rocket.add(interstage);

  // Merah-Putih Nusantara Livery Stripes
  const stripeRed = new THREE.Mesh(new THREE.CylinderGeometry(1.61, 1.61, 1.25, 22), accentMat);
  stripeRed.position.y = 12.2;
  rocket.add(stripeRed);

  const stripeGold = new THREE.Mesh(new THREE.CylinderGeometry(1.61, 1.61, 0.35, 22), goldFoilMat);
  stripeGold.position.y = 11.35;
  rocket.add(stripeGold);

  const stage2 = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.58, 6.8, 22), hullMat);
  stage2.position.y = 20.3;
  rocket.add(stage2);

  const payloadBand = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.85, 22), accentMat);
  payloadBand.position.y = 23.2;
  rocket.add(payloadBand);

  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.48, 4.6, 22), accentMat);
  noseCone.position.y = 26.0;
  rocket.add(noseCone);

  const escapeSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.26, 2.8, 10), goldFoilMat);
  escapeSpire.position.y = 29.6;
  rocket.add(escapeSpire);

  const escapeTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.7, 10), accentMat);
  escapeTip.position.y = 31.3;
  rocket.add(escapeTip);

  // 4 Side Solid Rocket Boosters + Swept Aerodynamic Stabilizer Fins
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const bx = cosA * 2.24;
    const bz = sinA * 2.24;

    const srb = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 11.4, 16), hullMat);
    srb.position.set(bx, 6.5, bz);
    rocket.add(srb);

    const srbBand = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.65, 16), accentMat);
    srbBand.position.set(bx, 10.6, bz);
    rocket.add(srbBand);

    const srbCap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.55, 16), accentMat);
    srbCap.position.set(bx, 12.95, bz);
    rocket.add(srbCap);

    // Metallic Nozzle Bell + Inner Glow Cone
    const nozzleBell = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.54, 0.95, 14), nozzleMat);
    nozzleBell.position.set(bx, 0.55, bz);
    rocket.add(nozzleBell);

    const nozzleInner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 12), exhaustCoreMat);
    nozzleInner.rotation.x = Math.PI;
    nozzleInner.position.set(bx, 0.25, bz);
    rocket.add(nozzleInner);

    // Swept Outer Stabilizer Fin
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.5, 0.14), accentMat);
    fin.position.set(cosA * 2.85, 2.2, sinA * 2.85);
    fin.rotation.y = -ang;
    fin.rotation.z = -0.18;
    rocket.add(fin);
  }

  const mainNozzleBell = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.18, 1.25, 18), nozzleMat);
  mainNozzleBell.position.y = 0.68;
  rocket.add(mainNozzleBell);

  const mainNozzleCore = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.7, 16), exhaustCoreMat);
  mainNozzleCore.rotation.x = Math.PI;
  mainNozzleCore.position.y = 0.28;
  rocket.add(mainNozzleCore);

  return rocket;
}

function buildShuttleMesh(): THREE.Group {
  const shuttle = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.35 });
  const thermalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.45 });
  const cockpitMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.88,
  });
  const trimRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.25 });
  const engineGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    roughness: 0.15,
  });

  // Vertical Launch Attitude (+Y nose up, dorsal cockpit facing +Z)
  const mainFuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.82, 7.6, 18), bodyMat);
  mainFuselage.position.y = 4.4;
  shuttle.add(mainFuselage);

  // Dark Thermal Heatshield Belly
  const heatShield = new THREE.Mesh(new THREE.BoxGeometry(2.3, 6.8, 0.55), thermalMat);
  heatShield.position.set(0, 4.1, -1.42);
  shuttle.add(heatShield);

  // Tapered Nose Cone + Cockpit Canopy
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.38, 3.1, 18), bodyMat);
  nose.position.y = 9.75;
  shuttle.add(nose);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), thermalMat);
  noseTip.position.y = 11.15;
  shuttle.add(noseTip);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.35, 0.85), cockpitMat);
  canopy.position.set(0, 8.2, 1.05);
  canopy.rotation.x = -0.32;
  shuttle.add(canopy);

  // Swept Delta Wings (Port & Starboard) + Wingtip Fins
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.6, 0.26), bodyMat);
    wing.position.set(side * 2.9, 2.4, -0.35);
    wing.rotation.z = side * -0.44;
    shuttle.add(wing);

    const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.34, 0.3), thermalMat);
    wingEdge.position.set(side * 2.9, 4.1, -0.35);
    wingEdge.rotation.z = side * -0.44;
    shuttle.add(wingEdge);

    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.95), trimRedMat);
    winglet.position.set(side * 4.95, 1.7, -0.15);
    shuttle.add(winglet);
  }

  // Dorsal Vertical Stabilizer Tail Fin with Merah-Putih Accent
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.8, 2.1), bodyMat);
  tailFin.position.set(0, 1.9, -1.75);
  shuttle.add(tailFin);

  const tailTip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.75, 1.65), trimRedMat);
  tailTip.position.set(0, 2.95, -1.8);
  shuttle.add(tailTip);

  // Twin Aft OMS Thruster Bells & Plasma Core
  for (const sx of [-0.62, 0.62]) {
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 0.9, 12), thermalMat);
    bell.position.set(sx, 0.45, 0.15);
    shuttle.add(bell);

    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.45, 10), engineGlowMat);
    glow.position.set(sx, 0.18, 0.15);
    shuttle.add(glow);
  }

  return shuttle;
}

function buildPadSignCanvas(title: string, subtitle: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 54);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 94);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSpaceCityMeshes(
  textures: CityTextures,
  highQuality: boolean,
): SpaceCityRig {
  const kosmodromGroup = new THREE.Group();
  kosmodromGroup.name = 'kosmodrom_launch_island';
  const spaceColonyGroup = new THREE.Group();
  spaceColonyGroup.name = 'space_orbital_colony';
  const cosmicBackdropGroup = new THREE.Group();
  cosmicBackdropGroup.name = 'space_cosmic_backdrop';

  const k = KOSMODROM_PAD_BOUNDS;
  const s = SPACE_CITY_BOUNDS;
  const animatedObjects: THREE.Object3D[] = [];

  // 1. EARTH KOSMODROM NUSANTARA LAUNCHPAD ISLAND
  const kW = k.maxX - k.minX;
  const kD = k.maxZ - k.minZ;
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.1,
  });
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84 });
  const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.55 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 });
  const yellowWarnMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  const baseFoundation = new THREE.Mesh(new THREE.BoxGeometry(kW, 3.6, kD), seawallMat);
  baseFoundation.position.set(k.cx, -1.75, k.cz);
  kosmodromGroup.add(baseFoundation);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(kW - 0.6, 0.25, kD - 0.6), concreteMat);
  deck.position.set(k.cx, 0.08, k.cz);
  deck.receiveShadow = highQuality;
  kosmodromGroup.add(deck);

  const addKWall = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), seawallMat);
    m.position.set(x, 0.65, z);
    kosmodromGroup.add(m);
  };
  addKWall(k.cx, k.minZ + 0.3, kW, 0.6);
  addKWall(k.cx, k.maxZ - 0.3, kW, 0.6);
  addKWall(k.maxX - 0.3, k.cz, 0.6, kD);
  addKWall(k.minX + 0.3, (k.minZ + 515.0) * 0.5, 0.6, 515.0 - k.minZ);
  addKWall(k.minX + 0.3, (529.0 + k.maxZ) * 0.5, 0.6, k.maxZ - 529.0);

  const padCircle = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.5, 0.28, 28), darkMetalMat);
  padCircle.position.set(k.launchPadX, k.groundY + 0.08, k.launchPadZ);
  kosmodromGroup.add(padCircle);

  const warnRing = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.22, 8, 32), yellowWarnMat);
  warnRing.rotation.x = Math.PI * 0.5;
  warnRing.position.set(k.launchPadX, k.groundY + 0.24, k.launchPadZ);
  kosmodromGroup.add(warnRing);

  const towerFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 34.0, 4.4), redSteelMat);
  towerFrame.position.set(190, 17.2, 511);
  kosmodromGroup.add(towerFrame);
  for (const armY of [11.5, 19.5, 25.0]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 7.2), darkMetalMat);
    arm.position.set(190, armY, 515.6);
    kosmodromGroup.add(arm);
  }
  const mastCap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 4.5, 8), yellowWarnMat);
  mastCap.position.set(190, 36.4, 511);
  kosmodromGroup.add(mastCap);

  const tankMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.5 });
  for (const tz of [494, 550]) {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(3.8, 18, 14), tankMat);
    sphere.position.set(220, 4.8, tz);
    kosmodromGroup.add(sphere);
    const legs = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 2.2, 8), darkMetalMat);
    legs.position.set(220, 1.3, tz);
    kosmodromGroup.add(legs);
  }

  for (const item of KOSMODROM_BUILDINGS) {
    const b = item.spec;
    const hqGroup = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(b.width, b.height, b.depth),
      new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.45, metalness: 0.25 }),
    );
    shell.position.y = b.height * 0.5;
    hqGroup.add(shell);
    const band = new THREE.Mesh(new THREE.BoxGeometry(b.width + 0.3, 0.8, b.depth + 0.3), redSteelMat);
    band.position.y = b.height * 0.8;
    hqGroup.add(band);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.6, 12), tankMat);
    dish.rotation.x = Math.PI * 0.75;
    dish.position.set(0, b.height + 1.5, 0);
    hqGroup.add(dish);
    hqGroup.position.set(b.x, k.groundY, b.z);
    kosmodromGroup.add(hqGroup);
  }

  const kSignPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), darkMetalMat);
  kSignPost.position.set(184.5, 2.6, 514.2);
  kosmodromGroup.add(kSignPost);

  const kSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.8),
    new THREE.MeshBasicMaterial({
      map: buildPadSignCanvas('KOSMODROM NUSANTARA', 'TEKAN E → LUNCURKAN ROKET KE ANTARIKSA', '#ef4444'),
    }),
  );
  kSign.position.set(184.5, 5.4, 514.2);
  kSign.rotation.y = -Math.PI * 0.34;
  kosmodromGroup.add(kSign);

  const padRocket = buildRocketMesh();
  padRocket.position.set(k.launchPadX, k.launchPadY + 0.15, k.launchPadZ);
  kosmodromGroup.add(padRocket);

  const rocketVehicle = buildRocketMesh();
  const flightExhaustOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.78,
  });
  const flightExhaustCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.94,
  });
  const flightExhaustCone = new THREE.Mesh(new THREE.ConeGeometry(2.15, 12.5, 16), flightExhaustOuterMat);
  flightExhaustCone.rotation.x = Math.PI;
  flightExhaustCone.position.y = -6.2;
  rocketVehicle.add(flightExhaustCone);

  const flightExhaustCore = new THREE.Mesh(new THREE.ConeGeometry(1.15, 8.2, 14), flightExhaustCoreMat);
  flightExhaustCore.rotation.x = Math.PI;
  flightExhaustCore.position.y = -4.1;
  rocketVehicle.add(flightExhaustCore);

  const blastShockRing = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 3.6, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    }),
  );
  blastShockRing.rotation.x = Math.PI * 0.5;
  blastShockRing.position.y = -1.6;
  rocketVehicle.add(blastShockRing);
  rocketVehicle.visible = false;

  const shuttleVehicle = buildShuttleMesh();
  const shuttleExhaustMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
  });
  const shuttleCoreMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
  });
  const shuttlePlumes: THREE.Mesh[] = [];
  for (const sx of [-0.62, 0.62]) {
    const pOuter = new THREE.Mesh(new THREE.ConeGeometry(0.68, 5.2, 12), shuttleExhaustMat);
    pOuter.rotation.x = Math.PI;
    pOuter.position.set(sx, -2.55, 0.15);
    shuttleVehicle.add(pOuter);
    shuttlePlumes.push(pOuter);

    const pCore = new THREE.Mesh(new THREE.ConeGeometry(0.36, 3.1, 10), shuttleCoreMat);
    pCore.rotation.x = Math.PI;
    pCore.position.set(sx, -1.5, 0.15);
    shuttleVehicle.add(pCore);
    shuttlePlumes.push(pCore);
  }
  shuttleVehicle.visible = false;

  // 2. OUTER SPACE CITY ("KOLONI ORBIT ANTARIKSA NUSANTARA", Y = 440m)
  const sW = s.maxX - s.minX;
  const sD = s.maxZ - s.minZ;

  // Procedural hexagonal orbital titanium deck texture
  const hexCanvas = document.createElement('canvas');
  hexCanvas.width = 256;
  hexCanvas.height = 256;
  const hctx = hexCanvas.getContext('2d');
  if (hctx) {
    hctx.fillStyle = '#182235';
    hctx.fillRect(0, 0, 256, 256);
    hctx.strokeStyle = '#334e73';
    hctx.lineWidth = 2.5;
    const r = 32;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let col = -1; col < 7; col++) {
      for (let row = -1; row < 7; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
        hctx.beginPath();
        for (let kIdx = 0; kIdx < 6; kIdx++) {
          const ang = (Math.PI / 3) * kIdx;
          const vx = cx + r * 0.94 * Math.cos(ang);
          const vy = cy + r * 0.94 * Math.sin(ang);
          if (kIdx === 0) hctx.moveTo(vx, vy);
          else hctx.lineTo(vx, vy);
        }
        hctx.closePath();
        hctx.fillStyle = (col + row) % 3 === 0 ? '#1e2c44' : '#162033';
        hctx.fill();
        hctx.stroke();
      }
    }
    hctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    hctx.lineWidth = 1.5;
    hctx.strokeRect(2, 2, 252, 252);
  }
  const hexDeckTex = new THREE.CanvasTexture(hexCanvas);
  hexDeckTex.colorSpace = THREE.SRGBColorSpace;
  hexDeckTex.wrapS = THREE.RepeatWrapping;
  hexDeckTex.wrapT = THREE.RepeatWrapping;
  hexDeckTex.repeat.set(22, 22);

  const titaniumDeckMat = new THREE.MeshStandardMaterial({
    map: hexDeckTex,
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.22,
  });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.24 });
  const hullPlateMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.22 });
  const neonBlueMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const plasmaVioletMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  const goldKaptonMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.25,
  });
  const solarPanelMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    emissive: 0x172554,
    emissiveIntensity: 0.5,
    roughness: 0.18,
    metalness: 0.25,
  });
  const domeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0369a1,
    emissiveIntensity: 0.34,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.52,
  });
  const bioCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });
  const thrusterPlumeMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.0,
    transparent: true,
    opacity: 0.72,
    roughness: 0.15,
  });

  // Main stepped orbital platform hull & underside gyro-core keel
  const orbitalHull = new THREE.Mesh(new THREE.BoxGeometry(sW, 2.6, sD), hullPlateMat);
  orbitalHull.position.set(s.cx, s.floorY - 1.35, s.cz);
  spaceColonyGroup.add(orbitalHull);

  const keelUpper = new THREE.Mesh(new THREE.CylinderGeometry(42, 24, 9, 8), trussMat);
  keelUpper.position.set(s.cx, s.floorY - 7.1, s.cz);
  spaceColonyGroup.add(keelUpper);

  const gyroCore = new THREE.Mesh(new THREE.OctahedronGeometry(9.5, 1), goldKaptonMat);
  gyroCore.position.set(s.cx, s.floorY - 14.5, s.cz);
  spaceColonyGroup.add(gyroCore);

  const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.7, 10, 28), neonBlueMat);
  gyroRing.rotation.x = Math.PI * 0.5;
  gyroRing.position.set(s.cx, s.floorY - 14.5, s.cz);
  spaceColonyGroup.add(gyroRing);

  // 4 corner Plasma Ion Thruster pods stabilizing orbital station
  const thrusterPlumes: THREE.Mesh[] = [];
  for (const [tx, tz] of [
    [s.minX + 6, s.minZ + 6],
    [s.maxX - 6, s.minZ + 6],
    [s.minX + 6, s.maxZ - 6],
    [s.maxX - 6, s.maxZ - 6],
  ]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.4, 5.2, 12), trussMat);
    pod.position.set(tx, s.floorY - 3.6, tz);
    spaceColonyGroup.add(pod);

    const nozzleRing = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.35, 8, 20), neonBlueMat);
    nozzleRing.rotation.x = Math.PI * 0.5;
    nozzleRing.position.set(tx, s.floorY - 6.1, tz);
    spaceColonyGroup.add(nozzleRing);

    const plume = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12.5, 14), thrusterPlumeMat);
    plume.rotation.x = Math.PI;
    plume.position.set(tx, s.floorY - 12.4, tz);
    spaceColonyGroup.add(plume);
    thrusterPlumes.push(plume);
  }

  // Walkable Hexagonal Titanium Deck
  const orbitalDeck = new THREE.Mesh(new THREE.BoxGeometry(sW - 1.0, 0.2, sD - 1.0), titaniumDeckMat);
  orbitalDeck.position.set(s.cx, s.floorY - 0.1, s.cz);
  orbitalDeck.receiveShadow = highQuality;
  spaceColonyGroup.add(orbitalDeck);

  // Concentric Orbital Plaza Rings & Maglev Energy Conduits (distinct >= 0.025 Y separation)
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(40.5, 42.2, 48), neonBlueMat);
  outerRing.rotation.x = -Math.PI * 0.5;
  outerRing.position.set(s.cx, s.floorY + 0.025, s.cz);
  spaceColonyGroup.add(outerRing);

  const midRing = new THREE.Mesh(new THREE.RingGeometry(23.5, 24.8, 40), plasmaVioletMat);
  midRing.rotation.x = -Math.PI * 0.5;
  midRing.position.set(s.cx, s.floorY + 0.03, s.cz);
  spaceColonyGroup.add(midRing);

  const maglevStripMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.78,
    roughness: 0.24,
  });
  const conduitX = new THREE.Mesh(new THREE.BoxGeometry(sW - 22, 0.04, 6.4), hullPlateMat);
  conduitX.position.set(s.cx, s.floorY + 0.02, s.cz);
  spaceColonyGroup.add(conduitX);
  const conduitXGlow = new THREE.Mesh(new THREE.BoxGeometry(sW - 24, 0.05, 1.1), maglevStripMat);
  conduitXGlow.position.set(s.cx, s.floorY + 0.045, s.cz);
  spaceColonyGroup.add(conduitXGlow);

  const conduitZ = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, sD - 22), hullPlateMat);
  conduitZ.position.set(s.cx, s.floorY + 0.02, s.cz);
  spaceColonyGroup.add(conduitZ);
  const conduitZGlow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, sD - 24), maglevStripMat);
  conduitZGlow.position.set(s.cx, s.floorY + 0.045, s.cz);
  spaceColonyGroup.add(conduitZGlow);

  // Plasma Energy Perimeter Barriers & Emitter Stanchions (no Earth-style flat glass walls)
  const plasmaWallMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.26,
    roughness: 0.1,
  });
  const addPlasmaBarrier = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, len), plasmaWallMat);
    wall.position.set((x1 + x2) * 0.5, s.floorY + 0.65, (z1 + z2) * 0.5);
    wall.rotation.y = angle;
    spaceColonyGroup.add(wall);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, len), neonBlueMat);
    topBeam.position.set((x1 + x2) * 0.5, s.floorY + 1.25, (z1 + z2) * 0.5);
    topBeam.rotation.y = angle;
    spaceColonyGroup.add(topBeam);

    const posts = Math.max(4, Math.floor(len / 18));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.55, 8), trussMat);
      stanchion.position.set(px, s.floorY + 0.77, pz);
      spaceColonyGroup.add(stanchion);
      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), neonBlueMat);
      emitter.position.set(px, s.floorY + 1.58, pz);
      spaceColonyGroup.add(emitter);
    }
  };
  addPlasmaBarrier(s.minX + 0.6, s.minZ + 0.6, s.maxX - 0.6, s.minZ + 0.6);
  addPlasmaBarrier(s.minX + 0.6, s.maxZ - 0.6, s.maxX - 0.6, s.maxZ - 0.6);
  addPlasmaBarrier(s.minX + 0.6, s.minZ + 0.6, s.minX + 0.6, s.maxZ - 0.6);
  addPlasmaBarrier(s.maxX - 0.6, s.minZ + 0.6, s.maxX - 0.6, s.maxZ - 0.6);

  // 4 Quadrant Zero-G Bioluminescence Crystal Planters (positioned cleanly away from rovers, patrols, & doors)
  for (const [qx, qz] of [
    [s.cx - 32, s.cz - 32],
    [s.cx + 32, s.cz - 32],
    [s.cx - 32, s.cz + 32],
    [s.cx + 32, s.cz + 32],
  ]) {
    const planter = new THREE.Group();
    const baseHex = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.5, 0.55, 6), trussMat);
    baseHex.position.y = 0.275;
    planter.add(baseHex);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.14, 6, 6), plasmaVioletMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.58;
    planter.add(rim);

    const crystalMain = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), bioCrystalMat);
    crystalMain.scale.set(0.7, 2.2, 0.7);
    crystalMain.position.y = 2.1;
    planter.add(crystalMain);

    for (let c = 0; c < 4; c++) {
      const ang = (c * Math.PI) * 0.5 + 0.4;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.85, 5), c % 2 === 0 ? neonBlueMat : plasmaVioletMat);
      shard.position.set(Math.cos(ang) * 1.4, 1.15, Math.sin(ang) * 1.4);
      shard.rotation.z = Math.cos(ang) * -0.28;
      shard.rotation.x = Math.sin(ang) * 0.28;
      planter.add(shard);
    }
    planter.position.set(qx, s.floorY, qz);
    spaceColonyGroup.add(planter);
  }

  // Twin Articulated Gold-Trimmed Solar Radiator Wings (East & West flanks)
  for (const side of [-1, 1]) {
    const wingGroup = new THREE.Group();
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 48, 10), trussMat);
    boom.rotation.z = Math.PI * 0.5;
    wingGroup.add(boom);

    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.2, 10), goldKaptonMat);
    hinge.rotation.x = Math.PI * 0.5;
    hinge.position.set(-side * 20, 0, 0);
    wingGroup.add(hinge);

    for (const pz of [-12, 12]) {
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(38, 0.4, 15), trussMat);
      panelFrame.position.set(0, 0, pz);
      wingGroup.add(panelFrame);

      const panel = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.46, 13.4), solarPanelMat);
      panel.position.set(0, 0, pz);
      wingGroup.add(panel);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(36.6, 0.5, 0.7), goldKaptonMat);
      strip.position.set(0, 0, pz);
      wingGroup.add(strip);
    }
    wingGroup.position.set(s.cx + side * (sW * 0.5 + 24), s.floorY - 1.2, s.cz);
    spaceColonyGroup.add(wingGroup);
    animatedObjects.push(wingGroup);
  }

  // Overhead Tilted Rotating Stanford-Torus Orbital Centrifuge Ring (signature non-Earth orbital silhouette)
  const centrifugeTiltGroup = new THREE.Group();
  centrifugeTiltGroup.position.set(s.cx, s.floorY + 54, s.cz);
  centrifugeTiltGroup.rotation.set(0.42, -0.18, 0.1);
  const centrifugeSpinGroup = new THREE.Group();
  centrifugeTiltGroup.add(centrifugeSpinGroup);

  const torusMain = new THREE.Mesh(new THREE.TorusGeometry(74, 2.8, 12, 48), trussMat);
  torusMain.rotation.x = Math.PI * 0.5;
  centrifugeSpinGroup.add(torusMain);

  const torusGlow = new THREE.Mesh(new THREE.TorusGeometry(74, 0.75, 8, 48), neonBlueMat);
  torusGlow.rotation.x = Math.PI * 0.5;
  torusGlow.position.y = -2.4;
  centrifugeSpinGroup.add(torusGlow);

  const torusHub = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 8.5, 16), goldKaptonMat);
  centrifugeSpinGroup.add(torusHub);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 74, 8), trussMat);
    spoke.rotation.z = Math.PI * 0.5;
    spoke.rotation.y = ang;
    spoke.position.set(Math.cos(ang) * 37, 0, -Math.sin(ang) * 37);
    centrifugeSpinGroup.add(spoke);

    const podX = Math.cos(ang) * 74;
    const podZ = Math.sin(ang) * 74;
    const habPod = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 9.5), goldKaptonMat);
    habPod.position.set(podX, 0, podZ);
    habPod.rotation.y = -ang;
    centrifugeSpinGroup.add(habPod);
  }
  spaceColonyGroup.add(centrifugeTiltGroup);

  // Central Shuttle Orbit Return Pad
  const returnPad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.6, 0.32, 24), trussMat);
  returnPad.position.set(s.returnPadX, s.floorY + 0.08, s.returnPadZ);
  spaceColonyGroup.add(returnPad);

  const returnRing = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.24, 8, 32), neonBlueMat);
  returnRing.rotation.x = Math.PI * 0.5;
  returnRing.position.set(s.returnPadX, s.floorY + 0.24, s.returnPadZ);
  spaceColonyGroup.add(returnRing);

  const shuttleGroup = buildShuttleMesh();
  shuttleGroup.position.set(s.returnPadX, s.floorY + 0.15, 515.5);
  spaceColonyGroup.add(shuttleGroup);

  const sGantryPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), trussMat);
  sGantryPost.position.set(s.returnPadX + 6.4, s.floorY + 2.7, 514.2);
  spaceColonyGroup.add(sGantryPost);

  const sSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 1.8),
    new THREE.MeshBasicMaterial({
      map: buildPadSignCanvas('KOLONI ORBIT NUSANTARA', 'TEKAN E → SHUTTLE KEMBALI KE BUMI', '#38bdf8'),
    }),
  );
  sSign.position.set(s.returnPadX + 6.4, s.floorY + 5.8, 514.55);
  spaceColonyGroup.add(sSign);

  // Composite Geodesic Space Modules with role-specific crowns & interiors
  let commandDishPivot: THREE.Group | null = null;
  let observatoryBarrelPivot: THREE.Group | null = null;
  let fusionTokamakRing: THREE.Mesh | null = null;

  for (const item of SPACE_CITY_BUILDINGS) {
    const b = item.spec;
    const domeGroup = new THREE.Group();
    const minDim = Math.min(b.width, b.depth);
    const maxDim = Math.max(b.width, b.depth);

    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(maxDim * 0.49, maxDim * 0.54, 4.4, 12),
      hullPlateMat,
    );
    basePlinth.position.y = 2.2;
    domeGroup.add(basePlinth);

    const hullCladding = new THREE.Mesh(
      new THREE.CylinderGeometry(maxDim * 0.46, maxDim * 0.49, 2.8, 12),
      new THREE.MeshStandardMaterial({ color: b.primaryColor, roughness: 0.34, metalness: 0.24 }),
    );
    hullCladding.position.y = 2.4;
    domeGroup.add(hullCladding);

    // 6 External Structural Rib Buttresses around module base
    for (let rib = 0; rib < 6; rib++) {
      const ang = (rib / 6) * Math.PI * 2 + Math.PI / 6;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.8, 1.2), trussMat);
      strut.position.set(Math.cos(ang) * (minDim * 0.47), 2.4, Math.sin(ang) * (minDim * 0.47));
      strut.rotation.y = -ang + Math.PI * 0.5;
      domeGroup.add(strut);
    }

    const cupolaRad = minDim * 0.44;
    const glassCupola = new THREE.Mesh(
      new THREE.SphereGeometry(cupolaRad, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      domeGlassMat,
    );
    glassCupola.position.y = 4.2;
    domeGroup.add(glassCupola);

    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(minDim * 0.47, 0.26, 8, 24),
      new THREE.MeshStandardMaterial({
        color: b.accentColor,
        emissive: b.accentColor,
        emissiveIntensity: 0.85,
      }),
    );
    glowRing.rotation.x = Math.PI * 0.5;
    glowRing.position.y = 4.35;
    domeGroup.add(glowRing);

    // Role-specific crowning silhouette per Space Module
    if (b.id === 'space_command_center') {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 3.8, 8), trussMat);
      mast.position.y = 4.2 + cupolaRad + 1.4;
      domeGroup.add(mast);
      const pivot = new THREE.Group();
      pivot.position.y = 4.2 + cupolaRad + 3.2;
      const dish = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.2, 16), goldKaptonMat);
      dish.rotation.x = Math.PI * 0.68;
      pivot.add(dish);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), neonBlueMat);
      beacon.position.y = 1.1;
      pivot.add(beacon);
      domeGroup.add(pivot);
      commandDishPivot = pivot;
    } else if (b.id === 'space_biosphere_dome') {
      // Emerald bioluminescent Zero-G flora clusters glowing inside translucent cupola
      for (let f = 0; f < 5; f++) {
        const ang = (f / 5) * Math.PI * 2;
        const rad = f === 0 ? 0 : cupolaRad * 0.48;
        const bioStem = new THREE.Mesh(new THREE.ConeGeometry(0.85, f === 0 ? 4.4 : 3.0, 6), bioCrystalMat);
        bioStem.position.set(Math.cos(ang) * rad, 5.4, Math.sin(ang) * rad);
        domeGroup.add(bioStem);
      }
    } else if (b.id === 'space_observatory_lab') {
      const turretPivot = new THREE.Group();
      turretPivot.position.y = 4.2 + cupolaRad * 0.72;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 5.8, 12), tankMat);
      barrel.rotation.x = Math.PI * 0.34;
      barrel.position.set(0, 1.4, 1.6);
      turretPivot.add(barrel);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.25, 12), plasmaVioletMat);
      lens.rotation.x = Math.PI * 0.34;
      lens.position.set(0, 2.75, 4.1);
      turretPivot.add(lens);
      domeGroup.add(turretPivot);
      observatoryBarrelPivot = turretPivot;
    } else if (b.id === 'space_fusion_dock') {
      const tokamak = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.68, 10, 24), goldKaptonMat);
      tokamak.rotation.x = Math.PI * 0.5;
      tokamak.position.y = 4.2 + cupolaRad + 1.1;
      domeGroup.add(tokamak);
      fusionTokamakRing = tokamak;
      const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), neonBlueMat);
      coreSphere.position.y = 4.2 + cupolaRad + 1.1;
      domeGroup.add(coreSphere);
    }

    const doorMarker = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3.2, 0.48),
      new THREE.MeshStandardMaterial({ color: b.accentColor, emissive: b.accentColor, emissiveIntensity: 0.75 }),
    );
    doorMarker.position.set(item.entrance.doorX - b.x, 1.6, item.entrance.doorZ - b.z);
    doorMarker.rotation.y = item.entrance.yaw;
    domeGroup.add(doorMarker);

    domeGroup.position.set(b.x, s.floorY, b.z);
    spaceColonyGroup.add(domeGroup);
  }

  const astronautRigs: AstronautRig[] = [];
  for (const aSpec of SPACE_CITY_ASTRONAUT_PATROLS) {
    const rig = buildAstronautRig(aSpec);
    spaceColonyGroup.add(rig.root);
    astronautRigs.push(rig);
  }

  const spaceHemi = new THREE.HemisphereLight(0xe0f2fe, 0x0b1120, 1.7);
  spaceColonyGroup.add(spaceHemi);
  const spaceKeyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
  spaceKeyLight.position.set(340, 650, 380);
  spaceColonyGroup.add(spaceKeyLight);

  // 3. DEEP-SPACE COSMIC BACKDROP (Starfield + Asteroid Belt + Relay Satellites + Earth w/ Atmosphere + Cratered Moon + Ringed Gas Giant)
  const starCount = highQuality ? 1800 : 900;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let seed = 424242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const rad = 520 + rand() * 340;
    starPos[i * 3] = s.cx + rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = s.floorY + rad * Math.cos(phi);
    starPos[i * 3 + 2] = s.cz + rad * Math.sin(phi) * Math.sin(theta);
    const tint = rand();
    starCol[i * 3] = tint > 0.7 ? 1.0 : tint > 0.35 ? 0.82 : 0.72;
    starCol[i * 3 + 1] = tint > 0.7 ? 0.92 : 0.92;
    starCol[i * 3 + 2] = 1.0;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 3.1, vertexColors: true, sizeAttenuation: true }),
  );
  cosmicBackdropGroup.add(stars);

  // Instanced 84-Asteroid Orbital Belt
  const asteroidCount = 84;
  const asteroidGeo = new THREE.IcosahedronGeometry(2.6, 0);
  const asteroidMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.12 });
  const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
  const asteroidPivot = new THREE.Group();
  asteroidPivot.position.set(s.cx, s.floorY + 14, s.cz);
  const tmpDummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < asteroidCount; i++) {
    const ang = (i / asteroidCount) * Math.PI * 2 + rand() * 0.14;
    const dist = 128 + rand() * 68;
    const yOff = (rand() - 0.5) * 46;
    const sc = 0.55 + rand() * 1.45;
    tmpDummy.position.set(Math.cos(ang) * dist, yOff, Math.sin(ang) * dist);
    tmpDummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    tmpDummy.scale.set(sc * (0.8 + rand() * 0.4), sc * (0.7 + rand() * 0.4), sc);
    tmpDummy.updateMatrix();
    asteroidBelt.setMatrixAt(i, tmpDummy.matrix);
    const shade = 0.65 + rand() * 0.45;
    tmpColor.setRGB(shade * 0.78, shade * 0.82, shade * 0.92);
    asteroidBelt.setColorAt(i, tmpColor);
  }
  asteroidBelt.instanceMatrix.needsUpdate = true;
  if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
  asteroidBelt.computeBoundingSphere();
  asteroidPivot.add(asteroidBelt);
  cosmicBackdropGroup.add(asteroidPivot);

  // 2 Orbiting Golden-Foil Relay Satellites
  const satOrbitPivot = new THREE.Group();
  satOrbitPivot.position.set(s.cx, s.floorY + 26, s.cz);
  for (let si = 0; si < 2; si++) {
    const sat = new THREE.Group();
    const bus = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 2.2), goldKaptonMat);
    sat.add(bus);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.14, 2.1), solarPanelMat);
    sat.add(wings);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.7, 12), tankMat);
    dish.rotation.x = Math.PI * 0.5;
    dish.position.z = 1.45;
    sat.add(dish);
    const ang = si * Math.PI;
    sat.position.set(Math.cos(ang) * 96, si === 0 ? 4 : -6, Math.sin(ang) * 96);
    sat.lookAt(0, 0, 0);
    satOrbitPivot.add(sat);
  }
  cosmicBackdropGroup.add(satOrbitPivot);

  // Earth Below with Atmospheric Rim Shell
  const earthCanvas = document.createElement('canvas');
  earthCanvas.width = 512;
  earthCanvas.height = 256;
  const ectx = earthCanvas.getContext('2d');
  if (ectx) {
    const grad = ectx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#0c4a6e');
    grad.addColorStop(0.5, '#0284c7');
    grad.addColorStop(1, '#0369a1');
    ectx.fillStyle = grad;
    ectx.fillRect(0, 0, 512, 256);
    ectx.fillStyle = '#15803d';
    for (const [cx, cy, rx, ry] of [
      [130, 120, 48, 22],
      [250, 95, 62, 34],
      [380, 138, 44, 24],
      [210, 165, 34, 18],
    ]) {
      ectx.beginPath();
      ectx.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2);
      ectx.fill();
    }
    ectx.fillStyle = 'rgba(255,255,255,0.48)';
    for (let i = 0; i < 18; i++) {
      ectx.beginPath();
      ectx.ellipse((i * 53) % 512, 36 + ((i * 31) % 184), 38, 8, 0.1, 0, Math.PI * 2);
      ectx.fill();
    }
  }
  const earthTex = new THREE.CanvasTexture(earthCanvas);
  earthTex.colorSpace = THREE.SRGBColorSpace;
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(185, 32, 24),
    new THREE.MeshStandardMaterial({ map: earthTex, color: 0xffffff, roughness: 0.7, metalness: 0.05 }),
  );
  earthMesh.position.set(s.cx - 80, s.floorY - 220, s.cz - 190);
  cosmicBackdropGroup.add(earthMesh);

  const earthAtmo = new THREE.Mesh(
    new THREE.SphereGeometry(193, 28, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, side: THREE.BackSide }),
  );
  earthAtmo.position.copy(earthMesh.position);
  cosmicBackdropGroup.add(earthAtmo);

  // Cratered Moon
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = 256;
  moonCanvas.height = 128;
  const mctx = moonCanvas.getContext('2d');
  if (mctx) {
    mctx.fillStyle = '#cbd5e1';
    mctx.fillRect(0, 0, 256, 128);
    for (let c = 0; c < 28; c++) {
      const mx = (c * 43 + 17) % 256;
      const my = (c * 29 + 11) % 128;
      const mr = 4 + (c % 7) * 2;
      mctx.fillStyle = '#94a3b8';
      mctx.beginPath();
      mctx.arc(mx, my, mr, 0, Math.PI * 2);
      mctx.fill();
      mctx.strokeStyle = '#e2e8f0';
      mctx.lineWidth = 1.2;
      mctx.stroke();
    }
  }
  const moonTex = new THREE.CanvasTexture(moonCanvas);
  moonTex.colorSpace = THREE.SRGBColorSpace;
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(34, 24, 18),
    new THREE.MeshStandardMaterial({ map: moonTex, color: 0xffffff, roughness: 0.9, metalness: 0.04 }),
  );
  moonMesh.position.set(s.cx + 195, s.floorY + 42, s.cz - 280);
  cosmicBackdropGroup.add(moonMesh);

  // Ringed Violet/Gold Gas Giant in deep orbital horizon
  const gasGiantGroup = new THREE.Group();
  gasGiantGroup.position.set(s.cx - 215, s.floorY + 36, s.cz - 340);
  const gasSphere = new THREE.Mesh(
    new THREE.SphereGeometry(54, 28, 20),
    new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.32,
      roughness: 0.55,
    }),
  );
  gasGiantGroup.add(gasSphere);
  const gasRingOuter = new THREE.Mesh(
    new THREE.RingGeometry(68, 96, 48),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.58,
    }),
  );
  gasRingOuter.rotation.set(Math.PI * 0.38, 0.25, 0.18);
  gasGiantGroup.add(gasRingOuter);
  cosmicBackdropGroup.add(gasGiantGroup);

  return {
    kosmodromGroup,
    spaceColonyGroup,
    cosmicBackdropGroup,
    rocketVehicle,
    shuttleVehicle,
    setRocketVisibleOnPad: (visible: boolean) => {
      padRocket.visible = visible;
    },
    setShuttleVisibleOnPad: (visible: boolean) => {
      shuttleGroup.visible = visible;
    },
    update: (elapsed: number, inSpaceOrFlight: boolean) => {
      if (!inSpaceOrFlight) return;
      if (rocketVehicle.visible) {
        const flamePulse = 0.88 + Math.sin(elapsed * 36) * 0.24;
        const flareWidth = 0.94 + Math.cos(elapsed * 28) * 0.1;
        flightExhaustCone.scale.set(flareWidth, flamePulse, flareWidth);
        flightExhaustCore.scale.set(flareWidth, 0.9 + Math.cos(elapsed * 42) * 0.18, flareWidth);
        const ringPulse = 1 + Math.sin(elapsed * 22) * 0.18;
        blastShockRing.scale.set(ringPulse, ringPulse, 1);
      }
      if (shuttleVehicle.visible) {
        const sPulse = 0.88 + Math.sin(elapsed * 34) * 0.2;
        for (let sp = 0; sp < shuttlePlumes.length; sp++) {
          shuttlePlumes[sp].scale.set(1, sPulse, 1);
        }
      }
      earthMesh.rotation.y = elapsed * 0.015;
      moonMesh.rotation.y = elapsed * 0.01;
      stars.rotation.y = elapsed * 0.002;
      asteroidPivot.rotation.y = elapsed * 0.032;
      satOrbitPivot.rotation.y = -elapsed * 0.16;
      centrifugeSpinGroup.rotation.y = elapsed * 0.18;
      gyroCore.rotation.y = elapsed * 0.55;
      gyroCore.rotation.x = Math.sin(elapsed * 0.4) * 0.15;
      if (commandDishPivot) commandDishPivot.rotation.y = elapsed * 0.65;
      if (observatoryBarrelPivot) observatoryBarrelPivot.rotation.y = Math.sin(elapsed * 0.35) * 0.55;
      if (fusionTokamakRing) fusionTokamakRing.rotation.z = elapsed * 0.8;
      const thrusterScale = 0.92 + Math.sin(elapsed * 9.0) * 0.14;
      for (let tIdx = 0; tIdx < thrusterPlumes.length; tIdx++) {
        thrusterPlumes[tIdx].scale.set(1, thrusterScale, 1);
      }
      for (let i = 0; i < animatedObjects.length; i++) {
        animatedObjects[i].rotation.x = Math.sin(elapsed * 0.25) * 0.14;
      }
      neonBlueMat.emissiveIntensity = 0.78 + Math.sin(elapsed * 2.2) * 0.14;
      stepAstronauts(astronautRigs, elapsed);
    },
    dispose: () => {
      for (const root of [kosmodromGroup, spaceColonyGroup, cosmicBackdropGroup, rocketVehicle, shuttleVehicle]) {
        root.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if ('map' in mat && mat.map && mat.map !== textures.sidewalkMap && mat.map !== textures.tileFloorMap) {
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
