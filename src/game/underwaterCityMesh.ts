import * as THREE from 'three';
import { createMarineRigFactory, type MarineSpecies, type SculptedMarineRig } from './marineLifeSystem.ts';
import type { CityTextures } from './textures.ts';
import type { RealmNpcPatrol } from './undergroundCity.ts';
import {
  AQUA_SUB_DOCK_PORTAL,
  AQUA_SURFACE_PORTAL_PLAZA,
  UNDERWATER_CITY_BOUNDS,
  UNDERWATER_CITY_BUILDINGS,
  UNDERWATER_CITY_NPC_PATROLS,
  UNDERWATER_CORAL_REEFS,
  type CoralReefSpec,
} from './underwaterCity.ts';

export interface UnderwaterCityRig {
  surfaceGroup: THREE.Group;
  domeCityGroup: THREE.Group;
  update: (elapsed: number, activeInUnderwater: boolean) => void;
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

interface OrbitingMarineLife {
  rig: SculptedMarineRig;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
}

function buildAquaPatrolRig(p: RealmNpcPatrol): PatrolRig {
  const root = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: p.shirtColor, roughness: 0.38, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: p.pantsColor, roughness: 0.55 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.4 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: p.visorColor ?? 0x22d3ee,
    emissive: p.visorColor ?? 0x22d3ee,
    emissiveIntensity: 0.85,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.26), suitMat);
  torso.position.y = 1.05;
  root.add(torso);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.46, 10), tankMat);
  tank.position.set(0, 1.08, -0.18);
  root.add(tank);

  const domeHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15, metalness: 0.35 }),
  );
  domeHelmet.position.y = 1.5;
  root.add(domeHelmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), visorMat);
  visor.position.set(0, 1.5, 0.16);
  root.add(visor);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.16), darkMat);
  legL.position.set(-0.11, 0.36, 0);
  root.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.16), darkMat);
  legR.position.set(0.11, 0.36, 0);
  root.add(legR);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), suitMat);
  armL.position.set(-0.29, 1.02, 0);
  root.add(armL);

  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), suitMat);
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

function stepAquaPatrols(rigs: PatrolRig[], elapsed: number): void {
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
    r.root.position.set(a.x + (b.x - a.x) * t, a.y, a.z + (b.z - a.z) * t);
    r.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    const swing = Math.sin(elapsed * 5.2 + i) * 0.4;
    r.legL.rotation.x = swing;
    r.legR.rotation.x = -swing;
    r.armL.rotation.x = -swing * 0.65;
    r.armR.rotation.x = swing * 0.65;
  }
}

function makeAquaSignTexture(
  accentHex: string,
  badge: string,
  title: string,
  subtitle: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 768, 192);
    grad.addColorStop(0, '#041a2b');
    grad.addColorStop(1, '#082f49');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 192);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 752, 176);

    ctx.fillStyle = accentHex;
    ctx.fillRect(204, 18, 360, 28);
    ctx.fillStyle = '#041a2b';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badge, 384, 38);

    ctx.fillStyle = '#ecfeff';
    ctx.font = 'bold 33px system-ui, sans-serif';
    ctx.fillText(title, 384, 96);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(subtitle, 384, 144);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildCoralReefCluster(spec: CoralReefSpec): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  const coralMat = new THREE.MeshStandardMaterial({
    color: spec.color,
    emissive: spec.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.12,
  });

  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(spec.radius * 0.85, 0), baseMat);
  rock.scale.set(1.2, 0.45, 1.2);
  rock.position.y = spec.radius * 0.22;
  g.add(rock);

  if (spec.kind === 'vent_spire') {
    const chimney = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius * 0.28, spec.radius * 0.62, spec.height, 9),
      baseMat,
    );
    chimney.position.y = spec.height * 0.5;
    const magmaGlow = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius * 0.34, 0.22, 8, 16),
      coralMat,
    );
    magmaGlow.rotation.x = Math.PI * 0.5;
    magmaGlow.position.y = spec.height * 0.96;
    g.add(chimney, magmaGlow);
  } else if (spec.kind === 'brain_coral') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(spec.radius * (0.42 - i * 0.04), 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
        coralMat,
      );
      dome.position.set(Math.cos(a) * 1.1, spec.radius * 0.28, Math.sin(a) * 1.1);
      g.add(dome);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const branch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.36, spec.height * (0.55 + (i % 2) * 0.22), 7),
        coralMat,
      );
      branch.position.set(Math.cos(a) * spec.radius * 0.42, spec.height * 0.38, Math.sin(a) * spec.radius * 0.42);
      branch.rotation.set(Math.sin(a) * 0.26, a, -Math.cos(a) * 0.26);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), coralMat);
      tip.position.y = spec.height * 0.34;
      branch.add(tip);
      g.add(branch);
    }
  }
  return g;
}

/**
 * Flush Drive-In Bathysphere Vehicle Lift Turntable + Overhead Span Arch
 */
function buildBathysphereLiftPortal(
  accentColor: number,
  accentHex: string,
  badge: string,
  title: string,
  subtitle: string,
  archZ: number,
): THREE.Group {
  const g = new THREE.Group();
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.62 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.4,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0891b2,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.1, 20), titaniumMat);
  pad.position.y = 0.04;
  g.add(pad);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.14, 10, 32), trimMat);
  ringOuter.rotation.x = Math.PI * 0.5;
  ringOuter.position.y = 0.11;
  g.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.09, 8, 24), trimMat);
  ringInner.rotation.x = Math.PI * 0.5;
  ringInner.position.y = 0.11;
  g.add(ringInner);

  const fieldRing = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.1, 0.95, 24, 1, true), glassMat);
  fieldRing.position.y = 0.52;
  g.add(fieldRing);

  for (const sx of [-5.5, 5.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 6.5, 1.1), titaniumMat);
    col.position.set(sx, 3.25, archZ);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.6, 1.18), trimMat);
    led.position.set(sx, 3.2, archZ);
    g.add(col, led);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.5, 1.3), titaniumMat);
  archBeam.position.set(0, 6.65, archZ);
  g.add(archBeam);

  const tex = makeAquaSignTexture(accentHex, badge, title, subtitle);
  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  const signGeo = new THREE.PlaneGeometry(9.2, 2.05);
  const fSign = new THREE.Mesh(signGeo, signMat);
  fSign.position.set(0, 6.65, archZ + 0.68);
  const bSign = new THREE.Mesh(signGeo, signMat);
  bSign.position.set(0, 6.65, archZ - 0.68);
  bSign.rotation.y = Math.PI;
  g.add(fSign, bSign);

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 1), trimMat);
  orb.position.set(0, 8.6, archZ);
  orb.name = 'aqua_beacon';
  g.add(orb);

  return g;
}

/**
 * Multi-part sculpted Nusantara Underwater Dome Architecture (8–12 parts each)
 */
function buildSculptedAquaBuilding(item: (typeof UNDERWATER_CITY_BUILDINGS)[number]): THREE.Group {
  const s = item.spec;
  const g = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: s.primaryColor, roughness: 0.34, metalness: 0.45 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.68 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: s.accentColor,
    emissive: s.accentColor,
    emissiveIntensity: 0.68,
    roughness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: s.accentColor,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.3,
    transparent: true,
    opacity: 0.62,
  });

  // 1. Coral-titanium base plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(s.width + 1.0, 0.8, s.depth + 1.0), titaniumMat);
  plinth.position.y = 0.4;
  g.add(plinth);

  // 2. Sculpted core pavilion
  const lowerH = s.height * 0.58;
  const lower = new THREE.Mesh(new THREE.BoxGeometry(s.width, lowerH, s.depth), hullMat);
  lower.position.y = lowerH * 0.5;
  g.add(lower);

  const upperH = s.height * 0.42;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(s.width * 0.84, upperH, s.depth * 0.84), hullMat);
  upper.position.y = lowerH + upperH * 0.5;
  g.add(upper);

  // 3. Hydrodynamic corner fins + glowing vertical veins
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.7, s.height * 0.94, 0.7), titaniumMat);
      fin.position.set(sx * (s.width * 0.48), s.height * 0.47, sz * (s.depth * 0.48));
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.2, s.height * 0.86, 0.2), glowMat);
      strip.position.set(sx * (s.width * 0.52), s.height * 0.47, sz * (s.depth * 0.52));
      g.add(fin, strip);
    }
  }

  // 4. Illuminated viewport belts (lower & upper tier)
  const glassBelt = new THREE.Mesh(
    new THREE.BoxGeometry(s.width + 0.16, 1.55, s.depth + 0.16),
    glassMat,
  );
  glassBelt.position.y = lowerH * 0.56;
  const upperGlassBelt = new THREE.Mesh(
    new THREE.BoxGeometry(s.width * 0.86, 1.25, s.depth * 0.86),
    glassMat,
  );
  upperGlassBelt.position.y = lowerH + upperH * 0.56;
  const neonBand = new THREE.Mesh(new THREE.BoxGeometry(s.width + 0.34, 0.28, s.depth + 0.34), glowMat);
  neonBand.position.y = lowerH;
  g.add(glassBelt, upperGlassBelt, neonBand);

  // 5. Landmark-specific crowning sculptural superstructure
  if (s.id === 'aqua_istana_samudra') {
    // Nautilus LatheGeometry Pearl Shell Dome + Tri-Trident Spire
    const shellPts = [
      new THREE.Vector2(0.01, 5.6),
      new THREE.Vector2(1.9, 5.0),
      new THREE.Vector2(4.2, 3.5),
      new THREE.Vector2(5.8, 1.4),
      new THREE.Vector2(6.0, 0.0),
    ];
    const shellDome = new THREE.Mesh(new THREE.LatheGeometry(shellPts, 20), glassMat);
    shellDome.position.y = s.height;
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(6.05, 0.24, 10, 24), glowMat);
    crownRing.rotation.x = Math.PI * 0.5;
    crownRing.position.y = s.height + 0.15;
    const pearlCore = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12), glowMat);
    pearlCore.position.y = s.height + 2.4;
    const tridentShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 4.2, 10), titaniumMat);
    tridentShaft.position.y = s.height + 6.8;
    g.add(shellDome, crownRing, pearlCore, tridentShaft);
  } else if (s.id === 'aqua_coral_tower') {
    // Stacked Helical Oceanographic Rings + Observatory Sphere
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6 - r * 0.9, 0.28, 10, 24), glowMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = s.height + 1.1 + r * 1.4;
      g.add(ring);
    }
    const obsGlobe = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), glassMat);
    obsGlobe.position.y = s.height + 3.2;
    g.add(obsGlobe);
  } else if (s.id === 'aqua_sub_gallery') {
    // Arched Submarine Hangar Roof + Exterior Display Mini-Sub
    const vault = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.6, s.depth * 0.85, 16, 1, false, 0, Math.PI),
      glassMat,
    );
    vault.rotation.z = Math.PI * 0.5;
    vault.rotation.y = Math.PI * 0.5;
    vault.position.y = s.height;
    const subHull = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 3.2, 6, 14), glowMat);
    subHull.rotation.z = Math.PI * 0.5;
    subHull.position.set(0, s.height + 2.4, 0);
    g.add(vault, subHull);
  } else {
    // Pasar Mutiara: Glowing Pearl Lantern Cupolas
    for (const sx of [-4.4, 0, 4.4]) {
      const cup = new THREE.Mesh(new THREE.SphereGeometry(sx === 0 ? 2.4 : 1.55, 14, 10), glowMat);
      cup.position.set(sx, s.height + (sx === 0 ? 2.2 : 1.4), 0);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(sx === 0 ? 2.6 : 1.7, 0.16, 8, 20), titaniumMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(sx, s.height + 0.3, 0);
      g.add(cup, collar);
    }
  }

  // 6. Waterproof Airlock Doorway Porch
  const entGroup = new THREE.Group();
  entGroup.position.set(item.entrance.doorX - s.x, 0, item.entrance.doorZ - s.z);
  entGroup.rotation.y = item.entrance.yaw;

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.7, 0.5), glowMat);
  doorFrame.position.set(0, 1.85, 0.1);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.95, 0.56), glassMat);
  doorGlass.position.set(0, 1.5, 0.1);
  const porchCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.32, 1.9), titaniumMat);
  porchCanopy.position.set(0, 3.75, 0.85);
  entGroup.add(doorFrame, doorGlass, porchCanopy);
  g.add(entGroup);

  g.position.set(s.x, UNDERWATER_CITY_BOUNDS.floorY, s.z);
  return g;
}

export function buildUnderwaterCityMeshes(
  textures: CityTextures,
  highQuality: boolean,
): UnderwaterCityRig {
  const surfaceGroup = new THREE.Group();
  surfaceGroup.name = 'aqua_surface_terminal_and_dive_gate';
  const domeCityGroup = new THREE.Group();
  domeCityGroup.name = 'aqua_underwater_biodome_city';

  const p = AQUA_SURFACE_PORTAL_PLAZA;
  const subDock = AQUA_SUB_DOCK_PORTAL;
  const b = UNDERWATER_CITY_BOUNDS;
  const beacons: THREE.Object3D[] = [];

  // Track procedural geometries/materials/textures for marine life outside the glass dome
  const marineDisposables: Array<{ dispose: () => void }> = [];
  const marineFactory = createMarineRigFactory(
    <T extends THREE.BufferGeometry>(geo: T) => {
      marineDisposables.push(geo);
      return geo;
    },
    <T extends THREE.Material>(mat: T) => {
      marineDisposables.push(mat);
      return mat;
    },
    <T extends THREE.Texture>(tex: T) => {
      marineDisposables.push(tex);
      return tex;
    },
    false,
  );

  // =========================================================================
  // 1. SURFACE TERMINAL PLAZA + OCEAN SUBMARINE DIVE LOCK (x = 42..78, z = 150)
  // =========================================================================
  const deckW = p.maxX - p.minX;
  const deckD = p.maxZ - p.minZ;
  const seawallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.25 });
  const plazaDeckMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.1,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    color: 0xffffff,
    roughness: 0.88,
  });
  const cyanNeonMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.75,
    roughness: 0.22,
  });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(deckW, 14.0, deckD), seawallMat);
  foundation.position.set(p.cx, -6.9, p.cz);
  surfaceGroup.add(foundation);

  const deckTop = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.6, 0.28, deckD - 0.6), plazaDeckMat);
  deckTop.position.set(p.cx, 0.08, p.cz);
  deckTop.receiveShadow = highQuality;
  surfaceGroup.add(deckTop);

  // Smooth drive-in asphalt bay from North Bridge (z=128) right onto Lift Pad (42, 150)
  const surfLane = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 25), roadMat);
  surfLane.position.set(42, 0.21, 140.5);
  surfLane.receiveShadow = highQuality;
  surfaceGroup.add(surfLane);
  for (const lx of [37.5, 46.5]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 22), cyanNeonMat);
    strip.position.set(lx, 0.22, 140);
    surfaceGroup.add(strip);
  }

  const addSurfWall = (x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), seawallMat);
    wall.position.set(x, 0.65, z);
    surfaceGroup.add(wall);
  };
  addSurfWall((p.minX + 36.2) * 0.5, p.minZ + 0.3, 36.2 - p.minX, 0.6);
  addSurfWall((47.8 + p.maxX) * 0.5, p.minZ + 0.3, p.maxX - 47.8, 0.6);
  addSurfWall(p.cx, p.maxZ - 0.3, deckW, 0.6);
  addSurfWall(p.minX + 0.3, p.cz, 0.6, deckD);
  addSurfWall(p.maxX - 0.3, p.cz, 0.6, deckD);

  const surfLift = buildBathysphereLiftPortal(
    0x22d3ee,
    '#22d3ee',
    'TERMINAL SAMUDRA NUSANTARA',
    'LIFT BATISPHER KENDARAAN',
    'BAWA MOBIL / JALAN → TEKAN E (-232M)',
    6.4,
  );
  surfLift.position.set(p.portalX, p.portalY, p.portalZ);
  surfaceGroup.add(surfLift);
  const sOrb = surfLift.getObjectByName('aqua_beacon');
  if (sOrb) beacons.push(sOrb);

  // Floating Ocean Submarine Dive Gate Beacon at (78, -0.38, 150)
  const subGateGroup = new THREE.Group();
  subGateGroup.position.set(subDock.x, subDock.y, subDock.z);
  const surfaceRing = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.32, 12, 32), cyanNeonMat);
  surfaceRing.rotation.x = Math.PI * 0.5;
  surfaceRing.position.y = 0.08;
  subGateGroup.add(surfaceRing);

  for (let d = 1; d <= 3; d++) {
    const subRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.4 - d * 0.4, 0.22, 10, 28),
      cyanNeonMat,
    );
    subRing.rotation.x = Math.PI * 0.5;
    subRing.position.y = -d * 2.8;
    subGateGroup.add(subRing);
  }
  const pylonTex = makeAquaSignTexture('#06b6d4', 'GERBANG SELAM', 'KAPAL SELAM → KOTA BAWAH LAUT', 'MASUK KE KANAL KUBAH (-232M)');
  const pylonSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 1.9),
    new THREE.MeshBasicMaterial({ map: pylonTex, side: THREE.DoubleSide }),
  );
  pylonSign.position.set(0, 4.4, -7.2);
  subGateGroup.add(pylonSign);
  for (const sx of [-3.9, 3.9]) {
    const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 5.2, 10), seawallMat);
    buoy.position.set(sx, 2.1, -7.2);
    const bLight = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), cyanNeonMat);
    bLight.position.set(sx, 5.0, -7.2);
    subGateGroup.add(buoy, bLight);
  }
  surfaceGroup.add(subGateGroup);

  // =========================================================================
  // 2. DEEP OCEAN BIODOME CITY ("SAMUDRA NUSANTARA", Y = -232m)
  // =========================================================================
  const domeW = b.maxX - b.minX;
  const domeD = b.maxZ - b.minZ;
  const titaniumFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.72 });
  const seabedFloorMat = new THREE.MeshStandardMaterial({ color: 0x0c2738, roughness: 0.92, metalness: 0.08 });
  const boulevardStoneMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkMap,
    color: 0x1e3a4c,
    roughness: 0.65,
    metalness: 0.18,
  });
  const glassDomeMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.18,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const canalWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.42,
    roughness: 0.1,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  // Vast Deep Abyssal Seabed + Illuminated Ocean Backdrop Surround outside the glass dome
  const abyssalFloor = new THREE.Mesh(new THREE.BoxGeometry(270, 2.0, 270), seabedFloorMat);
  abyssalFloor.position.set(b.cx, b.floorY - 6.6, b.cz);
  domeCityGroup.add(abyssalFloor);

  const oceanCanopyMat = new THREE.MeshStandardMaterial({
    color: 0x073b5c,
    emissive: 0x084c6e,
    emissiveIntensity: 0.45,
    roughness: 0.9,
    side: THREE.BackSide,
  });
  const oceanSurroundDome = new THREE.Mesh(
    new THREE.SphereGeometry(128, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    oceanCanopyMat,
  );
  oceanSurroundDome.position.set(b.cx, b.floorY - 8.0, b.cz);
  domeCityGroup.add(oceanSurroundDome);

  // Dry Elevated Biodome Platform with Circular Hole Cutout for Interior Aqua-Canal (r=11.5..24.5)
  const floorShape = new THREE.Shape();
  const hw = domeW * 0.5 + 3;
  const hd = domeD * 0.5 + 3;
  floorShape.moveTo(-hw, -hd);
  floorShape.lineTo(hw, -hd);
  floorShape.lineTo(hw, hd);
  floorShape.lineTo(-hw, hd);
  floorShape.closePath();

  const canalHole = new THREE.Path();
  canalHole.absarc(0, 0, b.canalRadius, 0, Math.PI * 2, true);
  floorShape.holes.push(canalHole);

  const floorDeckGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 5.6, bevelEnabled: false, curveSegments: 32 });
  floorDeckGeo.rotateX(Math.PI * 0.5);
  const outerDeckMesh = new THREE.Mesh(floorDeckGeo, boulevardStoneMat);
  outerDeckMesh.position.set(b.cx, b.floorY, b.cz);
  outerDeckMesh.receiveShadow = highQuality;
  domeCityGroup.add(outerDeckMesh);

  // Central Hub Island Platform (r = 11.5m) inside Canal Ring
  const hubCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(b.hubIslandRadius, b.hubIslandRadius + 0.8, 5.8, 32),
    boulevardStoneMat,
  );
  hubCylinder.position.set(b.cx, b.floorY - 2.9, b.cz);
  hubCylinder.receiveShadow = highQuality;
  domeCityGroup.add(hubCylinder);

  const hubGlowRim = new THREE.Mesh(new THREE.TorusGeometry(b.hubIslandRadius - 0.1, 0.16, 8, 32), cyanNeonMat);
  hubGlowRim.rotation.x = Math.PI * 0.5;
  hubGlowRim.position.set(b.cx, b.floorY + 0.08, b.cz);
  domeCityGroup.add(hubGlowRim);

  // 4 Arched Causeway Drive-On Bridges connecting Hub Island <-> Outer Boulevard across the Aqua-Canal
  for (const [bx, bz, bw, bd] of [
    [b.cx, b.cz - 18.0, 9.2, 14.5],
    [b.cx, b.cz + 18.0, 9.2, 14.5],
    [b.cx - 18.0, b.cz, 14.5, 9.2],
    [b.cx + 18.0, b.cz, 14.5, 9.2],
  ]) {
    const span = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.45, bd), roadMat);
    span.position.set(bx, b.floorY - 0.16, bz);
    span.receiveShadow = highQuality;
    domeCityGroup.add(span);
  }

  // Glowing Canal Water Ring + Canal Bed Floor
  const canalWaterRing = new THREE.Mesh(
    new THREE.RingGeometry(b.hubIslandRadius, b.canalRadius, 40),
    canalWaterMat,
  );
  canalWaterRing.rotation.x = -Math.PI * 0.5;
  canalWaterRing.position.set(b.cx, b.canalWaterY, b.cz);
  domeCityGroup.add(canalWaterRing);

  // Interior Outer Boulevard Ring Road Loop (asphalt track encircling buildings)
  const addAquaRoad = (rx: number, rz: number, rw: number, rd: number) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.04, rd), roadMat);
    strip.position.set(rx, b.floorY + 0.03, rz);
    domeCityGroup.add(strip);
  };
  addAquaRoad(b.cx, b.cz - 30.5, 72, 8.6);
  addAquaRoad(b.cx, b.cz + 30.5, 72, 8.6);
  addAquaRoad(b.cx - 30.5, b.cz, 8.6, 72);
  addAquaRoad(b.cx + 30.5, b.cz, 8.6, 72);

  // Submarine Canal Airlock Portal Marker (x=60, z=150 — wait: bridges sit along axis! Place lock buoy offset or raised beacon ring!)
  const subReturnMarker = new THREE.Group();
  subReturnMarker.position.set(b.subCanalSpawnX, b.canalWaterY + 0.1, b.subCanalSpawnZ);
  const dockBuoyRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.18, 8, 24), cyanNeonMat);
  dockBuoyRing.rotation.x = Math.PI * 0.5;
  subReturnMarker.add(dockBuoyRing);
  domeCityGroup.add(subReturnMarker);

  // Giant Geodesic Pressure Glass Megadome + Titanium Structural Ribs
  const domeRadius = 86;
  const domeShell = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    glassDomeMat,
  );
  domeShell.scale.set(1.0, 0.56, 1.0);
  domeShell.position.set(b.cx, b.floorY - 1.0, b.cz);
  domeCityGroup.add(domeShell);

  for (let i = 0; i < 6; i++) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(domeRadius, 0.72, 8, 40, Math.PI),
      titaniumFrameMat,
    );
    arch.scale.set(1.0, 0.56, 1.0);
    arch.rotation.y = (i / 6) * Math.PI;
    arch.position.set(b.cx, b.floorY - 1.0, b.cz);
    domeCityGroup.add(arch);
  }

  const baseCollar = new THREE.Mesh(new THREE.TorusGeometry(domeRadius - 0.5, 1.4, 10, 48), titaniumFrameMat);
  baseCollar.rotation.x = Math.PI * 0.5;
  baseCollar.position.set(b.cx, b.floorY + 0.2, b.cz);
  domeCityGroup.add(baseCollar);

  const apexRing = new THREE.Mesh(new THREE.TorusGeometry(14, 0.85, 8, 24), cyanNeonMat);
  apexRing.rotation.x = Math.PI * 0.5;
  apexRing.position.set(b.cx, b.floorY + domeRadius * 0.56 - 2.0, b.cz);
  domeCityGroup.add(apexRing);

  // Sculpted Underwater Buildings (4 bespoke multi-part buildings)
  for (const item of UNDERWATER_CITY_BUILDINGS) {
    domeCityGroup.add(buildSculptedAquaBuilding(item));
  }

  // Coral Reefs & Hydrothermal Vents (inside plazas & outer biodome perimeter)
  for (const reef of UNDERWATER_CORAL_REEFS) {
    const mesh = buildCoralReefCluster(reef);
    mesh.position.set(reef.x, b.floorY, reef.z);
    domeCityGroup.add(mesh);
  }
  // Submerged glowing coral clusters visible along the Aqua-Canal seabed
  for (const [cx, cz, col, em] of [
    [b.cx - 14.5, b.cz - 13.5, 0xf472b6, 0xdb2777],
    [b.cx + 14.5, b.cz + 13.5, 0x22d3ee, 0x0891b2],
    [b.cx - 14.0, b.cz + 14.0, 0x2dd4bf, 0x0d9488],
  ] as const) {
    const subCoral = buildCoralReefCluster({
      id: `canal_${cx}`,
      x: cx,
      z: cz,
      radius: 2.2,
      height: 3.4,
      color: col,
      emissive: em,
      kind: 'staghorn',
    });
    subCoral.position.set(cx, b.canalBedY + 0.1, cz);
    domeCityGroup.add(subCoral);
  }

  // Bioluminescent Boulevard Lamp Posts
  const lampPostGeo = new THREE.CylinderGeometry(0.12, 0.16, 4.4, 8);
  const lampBulbGeo = new THREE.SphereGeometry(0.32, 10, 8);
  for (const [lx, lz] of [
    [b.cx - 26.5, b.cz - 26.5],
    [b.cx + 26.5, b.cz - 26.5],
    [b.cx - 26.5, b.cz + 26.5],
    [b.cx + 26.5, b.cz + 26.5],
  ]) {
    const post = new THREE.Mesh(lampPostGeo, titaniumFrameMat);
    post.position.set(lx, b.floorY + 2.2, lz);
    const bulb = new THREE.Mesh(lampBulbGeo, cyanNeonMat);
    bulb.position.set(lx, b.floorY + 4.5, lz);
    domeCityGroup.add(post, bulb);
  }

  // Center Hub Return Bathysphere Vehicle Lift
  const domeLift = buildBathysphereLiftPortal(
    0x38bdf8,
    '#38bdf8',
    'KOTA BAWAH LAUT SAMUDRA',
    'LIFT BATISPHER → PERMUKAAN',
    'BAWA MOBIL / JALAN → TEKAN E',
    6.4,
  );
  domeLift.position.set(b.portalX, b.portalY, b.portalZ);
  domeCityGroup.add(domeLift);
  const dOrb = domeLift.getObjectByName('aqua_beacon');
  if (dOrb) beacons.push(dOrb);

  // Animated Diver NPCs inside Dome Boulevard
  const patrols: PatrolRig[] = [];
  for (const np of UNDERWATER_CITY_NPC_PATROLS) {
    const rig = buildAquaPatrolRig(np);
    domeCityGroup.add(rig.root);
    patrols.push(rig);
  }

  // Live Whales, Orca, Manta Rays, Sharks & Jellyfish Swimming OUTSIDE the Glass Biodome!
  const marineSpecs: Array<{
    species: MarineSpecies;
    rx: number;
    rz: number;
    baseY: number;
    speed: number;
    phase: number;
    scale: number;
  }> = [
    { species: 'whale', rx: 94, rz: 92, baseY: b.floorY + 34, speed: 0.14, phase: 0.4, scale: 1.45 },
    { species: 'orca', rx: 88, rz: 98, baseY: b.floorY + 24, speed: -0.2, phase: 2.2, scale: 1.3 },
    { species: 'manta_ray', rx: 92, rz: 86, baseY: b.floorY + 18, speed: 0.28, phase: 3.8, scale: 1.5 },
    { species: 'manta_ray', rx: 78, rz: 92, baseY: b.floorY + 28, speed: -0.25, phase: 5.1, scale: 1.35 },
    { species: 'shark', rx: 96, rz: 82, baseY: b.floorY + 14, speed: 0.34, phase: 1.3, scale: 1.25 },
    { species: 'giant_squid', rx: 84, rz: 88, baseY: b.floorY + 22, speed: 0.19, phase: 4.5, scale: 1.35 },
    { species: 'jellyfish', rx: 74, rz: 74, baseY: b.floorY + 30, speed: 0.12, phase: 0.9, scale: 1.8 },
    { species: 'jellyfish', rx: 80, rz: 76, baseY: b.floorY + 26, speed: -0.1, phase: 2.9, scale: 1.7 },
  ];
  const seaCreatures: OrbitingMarineLife[] = [];
  for (let i = 0; i < marineSpecs.length; i++) {
    const ms = marineSpecs[i];
    const rig = marineFactory.createRig(ms.species, i);
    rig.root.scale.setScalar(ms.scale);
    domeCityGroup.add(rig.root);
    seaCreatures.push({
      rig,
      cx: b.cx,
      cz: b.cz,
      rx: ms.rx,
      rz: ms.rz,
      baseY: ms.baseY,
      speed: ms.speed,
      phase: ms.phase,
    });
  }

  // Deep-Ocean Bioluminescent Dome Lighting
  const aquaHemi = new THREE.HemisphereLight(0x38bdf8, 0x083344, 1.55);
  domeCityGroup.add(aquaHemi);
  const centerDomeLight = new THREE.PointLight(0x67e8f9, 4.2, 135, 1.05);
  centerDomeLight.position.set(b.cx, b.floorY + 22, b.cz);
  domeCityGroup.add(centerDomeLight);
  const tealWestLight = new THREE.PointLight(0x2dd4bf, 3.2, 110, 1.1);
  tealWestLight.position.set(b.cx - 34, b.floorY + 14, b.cz);
  domeCityGroup.add(tealWestLight);
  const pinkSouthLight = new THREE.PointLight(0xf472b6, 2.8, 100, 1.1);
  pinkSouthLight.position.set(b.cx, b.floorY + 14, b.cz + 34);
  domeCityGroup.add(pinkSouthLight);

  return {
    surfaceGroup,
    domeCityGroup,
    update: (elapsed: number, activeInUnderwater: boolean) => {
      surfaceRing.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.035);
      if (sOrb) {
        sOrb.rotation.y = elapsed * 1.1;
        sOrb.position.y = 8.6 + Math.sin(elapsed * 2.0) * 0.25;
      }
      if (!activeInUnderwater) return;
      if (dOrb) {
        dOrb.rotation.y = -elapsed * 1.1;
        dOrb.position.y = 8.6 + Math.sin(elapsed * 2.0) * 0.25;
      }
      stepAquaPatrols(patrols, elapsed);
      for (let i = 0; i < seaCreatures.length; i++) {
        const sc = seaCreatures[i];
        const angle = elapsed * sc.speed + sc.phase;
        const x = sc.cx + Math.cos(angle) * sc.rx;
        const z = sc.cz + Math.sin(angle) * sc.rz;
        const y = sc.baseY + Math.sin(elapsed * 1.4 + sc.phase) * 2.4;
        const dx = -Math.sin(angle) * sc.rx * Math.sign(sc.speed);
        const dz = Math.cos(angle) * sc.rz * Math.sign(sc.speed);
        sc.rig.root.position.set(x, y, z);
        sc.rig.root.rotation.y = Math.atan2(dx, dz);
        if (sc.rig.tail) {
          sc.rig.tail.rotation.y = Math.sin(elapsed * 5.2 + sc.phase) * 0.34;
        }
        if (sc.rig.pectoralWings) {
          const flap = Math.sin(elapsed * 3.6 + sc.phase) * 0.28;
          sc.rig.pectoralWings[0].rotation.z = flap;
          sc.rig.pectoralWings[1].rotation.z = -flap;
        }
        if (sc.rig.bell) {
          const pulse = 1 + Math.sin(elapsed * 3.2 + sc.phase) * 0.14;
          sc.rig.bell.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
        }
      }
    },
    dispose: () => {
      for (const root of [surfaceGroup, domeCityGroup]) {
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
      for (const d of marineDisposables) {
        d.dispose();
      }
    },
  };
}
