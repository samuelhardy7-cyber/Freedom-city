import * as THREE from 'three';
import {
  CITY_CONSTRUCTION_SITES,
  type CityConstructionSiteSpec,
  type CityConstructionSiteState,
  type CityConstructionState,
} from './cityConstructionSystem';
import {
  AUTO_EXPANSION_TERRACES,
  UNINHABITED_ISLANDS,
  type UninhabitedIslandSpec,
} from './islandExpansion';
import {
  buildBaliParadiseIslandRig,
  buildEmptyIslandTerrainMesh,
} from './baliIslandMesh';
import {
  buildArcticPolarIslandRig,
  buildSaharaDesertIslandRig,
} from './polarDesertMesh';
import { buildSacredRomanIslandRig } from './sacredRomanMesh';

export interface ConstructionSiteRig {
  spec: CityConstructionSiteSpec;
  group: THREE.Group;
  frameGroup: THREE.Group;
  facadeGroup: THREE.Group;
  crownGroup: THREE.Group;
  expansionWingGroup: THREE.Group;
  expansionTowerGroup: THREE.Group;
  craneBoomPivot: THREE.Group;
  update: (siteState: CityConstructionSiteState, elapsed: number) => void;
  dispose: () => void;
}

export interface CityConstructionWorldRig {
  group: THREE.Group;
  sites: ConstructionSiteRig[];
  update: (
    state: CityConstructionState,
    elapsed: number,
    playerX?: number,
    playerZ?: number,
    activeOnSurface?: boolean,
  ) => void;
  dispose: () => void;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function buildIslandMesh(
  isl: UninhabitedIslandSpec,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): THREE.Group {
  const islandGroup = new THREE.Group();

  const sandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: isl.sandColor, roughness: 0.92, metalness: 0.02 }),
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: isl.grassColor, roughness: 0.88, metalness: 0.02 }),
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.84, metalness: 0.08 }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.78 }),
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 }),
  );
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.68 }),
  );
  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
  );

  // Sloped sandy shoreline base
  const beachDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(isl.plateauRadius + 1.8, isl.radius + 1.2, 0.72, 28)),
    sandMat,
  );
  beachDisc.position.set(isl.cx, -0.14, isl.cz);
  beachDisc.receiveShadow = true;
  islandGroup.add(beachDisc);

  // Lush elevated plateau for island colony expansion
  const plateauDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(isl.plateauRadius, isl.plateauRadius + 0.5, 0.28, 28)),
    grassMat,
  );
  plateauDisc.position.set(isl.cx, isl.plateauY - 0.14, isl.cz);
  plateauDisc.receiveShadow = true;
  islandGroup.add(plateauDisc);

  // Coastal stone seawall curb segments
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(isl.plateauRadius - 0.2, 0.26, 6, 28)),
    stoneMat,
  );
  rim.rotation.x = Math.PI * 0.5;
  rim.position.set(isl.cx, isl.plateauY - 0.04, isl.cz);
  islandGroup.add(rim);

  // Timber Boat Dock Pier with pylons & solar dock beacons
  const pierLen = isl.pier.maxX - isl.pier.minX;
  const pierW = isl.pier.maxZ - isl.pier.minZ;
  const pierCx = (isl.pier.minX + isl.pier.maxX) * 0.5;
  const pierCz = (isl.pier.minZ + isl.pier.maxZ) * 0.5;
  const deck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(pierLen, 0.26, pierW)),
    woodMat,
  );
  deck.position.set(pierCx, isl.pier.y - 0.13, pierCz);
  deck.receiveShadow = true;
  islandGroup.add(deck);

  const pylonGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 2.2, 8));
  const beaconGeo = trackGeo(new THREE.SphereGeometry(0.14, 8, 8));
  for (const px of [isl.pier.minX + 0.8, (isl.pier.minX + isl.pier.maxX) * 0.5, isl.pier.maxX - 0.8]) {
    for (const pz of [isl.pier.minZ + 0.25, isl.pier.maxZ - 0.25]) {
      const pylon = new THREE.Mesh(pylonGeo, woodMat);
      pylon.position.set(px, isl.pier.y - 0.35, pz);
      islandGroup.add(pylon);
    }
  }
  const lanternL = new THREE.Mesh(beaconGeo, lanternMat);
  lanternL.position.set(isl.pier.minX + 0.6, isl.pier.y + 0.82, isl.pier.minZ + 0.25);
  const lanternR = new THREE.Mesh(beaconGeo, lanternMat);
  lanternR.position.set(isl.pier.minX + 0.6, isl.pier.y + 0.82, isl.pier.maxZ - 0.25);
  islandGroup.add(lanternL, lanternR);

  // Paved stone plaza paths on expanded Landmark Island linking pier & 3 monuments
  if (isl.plateauRadius > 24) {
    const plazaMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.84, metalness: 0.04 }),
    );
    const mainProm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 0.06, 6.2)), plazaMat);
    mainProm.position.set(isl.cx + 1, isl.plateauY + 0.03, isl.cz);
    mainProm.receiveShadow = true;
    const branchT = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.06, 16.5)), plazaMat);
    branchT.position.set(153, isl.plateauY + 0.03, 134);
    const branchP = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.06, 16.5)), plazaMat);
    branchP.position.set(185, isl.plateauY + 0.03, 134);
    const branchB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.06, 15.0)), plazaMat);
    branchB.position.set(168, isl.plateauY + 0.03, 147);
    islandGroup.add(mainProm, branchT, branchP, branchB);
  }

  // Tropical Island Palm Tree Clusters (placed clear of center site pad & landmarks)
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.2, 3.6, 8));
  const frondGeo = trackGeo(new THREE.CapsuleGeometry(0.14, 1.5, 4, 8));
  const palmOffsets: Array<[number, number, number]> =
    isl.plateauRadius > 24
      ? [
          [-27.5, -18.5, 0.12],
          [0.0, -29.5, -0.1],
          [29.5, -16.5, -0.14],
          [-26.5, 19.5, 0.15],
          [25.5, 19.5, -0.12],
          [-16.0, 27.5, 0.09],
          [16.0, 27.5, -0.09],
          [31.0, 2.0, -0.11],
        ]
      : [
          [-11.5, -10.5, 0.12],
          [11.5, -10.2, -0.14],
          [-10.8, 11.2, 0.16],
          [11.2, 10.6, -0.11],
          [0.5, -13.2, 0.08],
          [13.4, 0.8, -0.12],
        ];
  for (let i = 0; i < palmOffsets.length; i++) {
    const [dx, dz, lean] = palmOffsets[i];
    const palm = new THREE.Group();
    palm.position.set(isl.cx + dx, isl.plateauY, isl.cz + dz);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.75;
    trunk.rotation.z = lean;
    palm.add(trunk);
    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2 + i * 0.4;
      const frond = new THREE.Mesh(frondGeo, leafMat);
      frond.position.set(Math.cos(ang) * 0.72, 3.45, Math.sin(ang) * 0.72);
      frond.rotation.z = Math.PI * 0.36;
      frond.rotation.y = ang;
      palm.add(frond);
    }
    islandGroup.add(palm);
  }

  return islandGroup;
}

function createSiteRig(spec: CityConstructionSiteSpec): ConstructionSiteRig {
  const group = new THREE.Group();
  group.position.set(spec.x, spec.y, spec.z);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const padMat = tm(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }));
  const stripeMat = tm(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 }));
  const steelMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.36, metalness: 0.62 }),
  );
  const facadeMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.14 }),
  );
  const trimMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.55 }),
  );
  const glassMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.3,
      roughness: 0.14,
      metalness: 0.45,
    }),
  );
  const accentMat = tm(
    new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.38, metalness: 0.28 }),
  );
  const foliageMat = tm(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.74 }));

  // Foundation slab
  const pad = new THREE.Mesh(tg(new THREE.BoxGeometry(spec.width, 0.14, spec.depth)), padMat);
  pad.position.y = 0.07;
  group.add(pad);

  // Corner safety bollards
  const bollardGeo = tg(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 8));
  const hw = spec.width * 0.5 - 0.18;
  const hd = spec.depth * 0.5 - 0.18;
  for (const [bx, bz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ]) {
    const b = new THREE.Mesh(bollardGeo, stripeMat);
    b.position.set(bx, 0.38, bz);
    group.add(b);
  }

  const coreW = spec.isIslandSite || spec.isAutoExpansion ? 4.4 : 2.95;

  // Framing stage: sleek steel columns + crossbeams
  const frameGroup = new THREE.Group();
  const colGeo = tg(new THREE.BoxGeometry(0.18, 3.6, 0.18));
  const cOff = coreW * 0.48;
  for (const [cx, cz] of [
    [-cOff, -cOff],
    [cOff, -cOff],
    [-cOff, cOff],
    [cOff, cOff],
  ]) {
    const col = new THREE.Mesh(colGeo, steelMat);
    col.position.set(cx, 1.9, cz);
    frameGroup.add(col);
  }
  const beamXGeo = tg(new THREE.BoxGeometry(coreW + 0.15, 0.16, 0.18));
  for (const bz of [-cOff, cOff]) {
    const beam = new THREE.Mesh(beamXGeo, steelMat);
    beam.position.set(0, 3.65, bz);
    frameGroup.add(beam);
  }
  group.add(frameGroup);

  // Facade stage: sleek modern glass curtain wall + aluminum architectural mullions + cantilevered canopy
  const facadeGroup = new THREE.Group();
  if (spec.isMegatall) {
    // Burj-inspired Y-wing bundled-tube setback tiers during construction
    const tierHeights = [2.6, 2.4, 2.1];
    const tierRadii = [1.55, 1.15, 0.78];
    let curY = 0.14;
    for (let t = 0; t < tierHeights.length; t++) {
      const h = tierHeights[t];
      const r = tierRadii[t];
      const core = new THREE.Mesh(tg(new THREE.CylinderGeometry(r * 0.58, r * 0.64, h, 6)), glassMat);
      core.position.y = curY + h * 0.5;
      facadeGroup.add(core);
      for (let w = 0; w < 3; w++) {
        const ang = (w * Math.PI * 2) / 3 + Math.PI * 0.5;
        const wing = new THREE.Mesh(tg(new THREE.BoxGeometry(r * 0.56, h * 0.96, r * 1.1)), facadeMat);
        wing.position.set(Math.cos(ang) * r * 0.48, curY + h * 0.48, Math.sin(ang) * r * 0.48);
        wing.rotation.y = -ang + Math.PI * 0.5;
        facadeGroup.add(wing);
      }
      const band = new THREE.Mesh(tg(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.14, 6)), trimMat);
      band.position.y = curY + h;
      facadeGroup.add(band);
      curY += h;
    }
  } else {
    const wallBox = new THREE.Mesh(tg(new THREE.BoxGeometry(coreW, 3.25, coreW)), facadeMat);
    wallBox.position.y = 1.76;
    const glassCurtain = new THREE.Mesh(
      tg(new THREE.BoxGeometry(coreW + 0.08, 2.25, coreW + 0.08)),
      glassMat,
    );
    glassCurtain.position.y = 1.9;
    const finGeo = tg(new THREE.BoxGeometry(0.1, 3.25, 0.14));
    for (let f = -1; f <= 1; f++) {
      const fx = f * (coreW * 0.28);
      const finFront = new THREE.Mesh(finGeo, trimMat);
      finFront.position.set(fx, 1.76, coreW * 0.5 + 0.08);
      const finBack = new THREE.Mesh(finGeo, trimMat);
      finBack.position.set(fx, 1.76, -coreW * 0.5 - 0.08);
      facadeGroup.add(finFront, finBack);
    }
    const canopy = new THREE.Mesh(
      tg(new THREE.BoxGeometry(coreW * 0.65, 0.16, 0.95)),
      accentMat,
    );
    canopy.position.set(0, 1.38, coreW * 0.5 + 0.45);
    const roofCap = new THREE.Mesh(
      tg(new THREE.BoxGeometry(coreW + 0.35, 0.24, coreW + 0.35)),
      trimMat,
    );
    roofCap.position.y = 3.5;
    facadeGroup.add(wallBox, glassCurtain, canopy, roofCap);
  }
  group.add(facadeGroup);

  // Completed stage: modern upper floor penthouse & glowing skyline crown (or Burj spire crown)
  const crownGroup = new THREE.Group();
  if (spec.isMegatall) {
    const upperCore = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.32, 0.52, 2.1, 6)), glassMat);
    upperCore.position.y = 8.2;
    const skyHalo = new THREE.Mesh(tg(new THREE.TorusGeometry(0.62, 0.07, 8, 18)), accentMat);
    skyHalo.rotation.x = Math.PI * 0.5;
    skyHalo.position.y = 9.25;
    const spire = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.05, 0.18, 2.6, 8)), accentMat);
    spire.position.y = 10.55;
    crownGroup.add(upperCore, skyHalo, spire);
  } else {
    const upperW = coreW * 0.72;
    const upperRoom = new THREE.Mesh(tg(new THREE.BoxGeometry(upperW, 1.7, upperW)), facadeMat);
    upperRoom.position.y = 4.45;
    const upperBand = new THREE.Mesh(
      tg(new THREE.BoxGeometry(upperW + 0.08, 0.85, upperW + 0.08)),
      glassMat,
    );
    upperBand.position.y = 4.55;
    const skyCrown = new THREE.Mesh(
      tg(new THREE.BoxGeometry(upperW + 0.22, 0.2, upperW + 0.22)),
      accentMat,
    );
    skyCrown.position.y = 5.38;
    const spire = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.08, 0.16, 0.9, 8)), accentMat);
    spire.position.y = 5.9;
    crownGroup.add(upperRoom, upperBand, skyCrown, spire);
  }
  group.add(crownGroup);

  // Auto-Expansion Tier 2 Wing: Modern Annex Wing + Urban Greenery Planters (unlocked automatically at tier >= 2)
  const expansionWingGroup = new THREE.Group();
  const wingOffset = coreW * 0.5 + 2.35;
  const wingBody = new THREE.Mesh(tg(new THREE.BoxGeometry(2.8, 3.1, 3.1)), facadeMat);
  wingBody.position.set(wingOffset, 1.65, 0);
  const wingGlass = new THREE.Mesh(tg(new THREE.BoxGeometry(2.88, 1.85, 2.75)), glassMat);
  wingGlass.position.set(wingOffset, 1.75, 0);
  const wingRoof = new THREE.Mesh(tg(new THREE.BoxGeometry(3.1, 0.22, 3.3)), accentMat);
  wingRoof.position.set(wingOffset, 3.25, 0);
  const planterGeo = tg(new THREE.SphereGeometry(0.42, 8, 8));
  const shrubL = new THREE.Mesh(planterGeo, foliageMat);
  shrubL.position.set(wingOffset - 0.9, 0.52, 1.85);
  const shrubR = new THREE.Mesh(planterGeo, foliageMat);
  shrubR.position.set(wingOffset + 0.9, 0.52, 1.85);
  expansionWingGroup.add(wingBody, wingGlass, wingRoof, shrubL, shrubR);
  expansionWingGroup.visible = false;
  group.add(expansionWingGroup);

  // Auto-Expansion Tier 3+ High-Rise Extension (unlocked automatically as NPCs finish multiple cycles)
  const expansionTowerGroup = new THREE.Group();
  const highBox = new THREE.Mesh(tg(new THREE.BoxGeometry(2.8, 3.4, 2.8)), facadeMat);
  highBox.position.set(-wingOffset, 1.8, 0);
  const highGlass = new THREE.Mesh(tg(new THREE.BoxGeometry(2.88, 2.4, 2.55)), glassMat);
  highGlass.position.set(-wingOffset, 1.9, 0);
  const highCrown = new THREE.Mesh(tg(new THREE.BoxGeometry(3.05, 0.28, 3.05)), trimMat);
  highCrown.position.set(-wingOffset, 3.6, 0);
  const highUpper = new THREE.Mesh(tg(new THREE.BoxGeometry(2.1, 1.9, 2.1)), glassMat);
  highUpper.position.set(-wingOffset, 4.65, 0);
  expansionTowerGroup.add(highBox, highGlass, highCrown, highUpper);
  expansionTowerGroup.visible = false;
  group.add(expansionTowerGroup);

  // Compact tower crane beside corner (animated rotating boom)
  const craneX = -spec.width * 0.5 + 0.25;
  const craneZ = -spec.depth * 0.5 + 0.25;
  const craneH = spec.isMegatall ? 9.4 : 5.8;
  const craneMast = new THREE.Mesh(tg(new THREE.BoxGeometry(0.22, craneH, 0.22)), stripeMat);
  craneMast.position.set(craneX, craneH * 0.5 + 0.05, craneZ);
  group.add(craneMast);

  const craneBoomPivot = new THREE.Group();
  craneBoomPivot.position.set(craneX, craneH + 0.05, craneZ);
  const boomArm = new THREE.Mesh(tg(new THREE.BoxGeometry(3.8, 0.16, 0.18)), stripeMat);
  boomArm.position.set(1.25, 0, 0);
  const cable = new THREE.Mesh(tg(new THREE.BoxGeometry(0.05, 1.45, 0.05)), steelMat);
  cable.position.set(2.6, -0.72, 0);
  craneBoomPivot.add(boomArm, cable);
  group.add(craneBoomPivot);

  // Overhead status board sprite
  let statusSprite: THREE.Sprite | null = null;
  let updateBadge: ((pct: number, tier: number, taskLabel: string) => void) | null = null;
  let disposeBadge: (() => void) | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 460;
    canvas.height = 108;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      const sMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      statusSprite = new THREE.Sprite(sMat);
      statusSprite.scale.set(3.6, 0.85, 1);
      statusSprite.position.set(0, spec.isMegatall ? 11.4 : 6.75, 0);
      group.add(statusSprite);

      let lastKey = '';
      updateBadge = (pct: number, tier: number, taskLabel: string) => {
        const rounded = Math.round(pct);
        const key = `${rounded}|${tier}|${taskLabel}`;
        if (key === lastKey) return;
        lastKey = key;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = spec.isIslandSite
          ? 'rgba(16, 185, 129, 0.9)'
          : 'rgba(245, 158, 11, 0.88)';
        ctx.lineWidth = 3;
        drawRoundedRectPath(ctx, 6, 6, 448, 96, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = spec.isIslandSite ? '#34d399' : '#fbbf24';
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        const tag = spec.isIslandSite ? 'Ekspansi Pulau NPC' : 'Ekspansi Kota NPC';
        ctx.fillText(`${tag}: ${spec.name}`, 20, 34);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 16px Inter, system-ui, sans-serif';
        ctx.fillText(`${taskLabel} · ${rounded}%`, 20, 62);

        ctx.fillStyle = 'rgba(51, 65, 85, 0.92)';
        ctx.fillRect(20, 76, 420, 10);
        ctx.fillStyle = spec.isIslandSite ? '#38bdf8' : '#10b981';
        ctx.fillRect(20, 76, Math.max(8, Math.round((420 * rounded) / 100)), 10);

        tex.needsUpdate = true;
      };
      disposeBadge = () => {
        tex.dispose();
        sMat.dispose();
      };
    }
  }

  return {
    spec,
    group,
    frameGroup,
    facadeGroup,
    crownGroup,
    expansionWingGroup,
    expansionTowerGroup,
    craneBoomPivot,
    update: (siteState, elapsed) => {
      const pct = siteState.progressPct;
      const showFrame = pct >= 18 || siteState.tier > 1;
      const showFacade = pct >= 55 || siteState.tier > 1;
      const showCrown = pct >= 90 || siteState.tier > 1;

      frameGroup.visible = showFrame;
      frameGroup.scale.y = siteState.tier > 1 ? 1 : Math.min(1, Math.max(0.35, (pct - 15) / 40));

      facadeGroup.visible = showFacade;
      facadeGroup.scale.y = siteState.tier > 1 ? 1 : Math.min(1, Math.max(0.25, (pct - 50) / 40));

      crownGroup.visible = showCrown;
      expansionWingGroup.visible =
        (spec.isIslandSite || spec.isAutoExpansion) ? (siteState.tier >= 2 || pct >= 85) : siteState.tier >= 2;
      expansionTowerGroup.visible = Boolean(
        siteState.tier >= 3 || (spec.isIslandSite && siteState.tier >= 2 && pct >= 50),
      );

      craneBoomPivot.rotation.y = Math.sin(elapsed * 0.38 + spec.x * 0.08) * 0.85;
      updateBadge?.(pct, siteState.tier, siteState.currentTaskLabel);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      disposeBadge?.();
    },
  };
}

export function createCityConstructionWorldRig(): CityConstructionWorldRig {
  const group = new THREE.Group();
  const staticGeos: THREE.BufferGeometry[] = [];
  const staticMats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    staticGeos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    staticMats.push(m);
    return m;
  };

  // Build 4 Uninhabited Tropical Islands (Landmark Island stays flat; empty islands get hills, beaches & mountains)
  for (const isl of UNINHABITED_ISLANDS) {
    if (isl.id === 'island_karang_timur') {
      group.add(buildIslandMesh(isl, tg, tm));
    } else {
      group.add(buildEmptyIslandTerrainMesh(isl, tg, tm));
    }
  }

  // Build dedicated Pulau Bali Baru Paradise Island (Gunung Agung, Pantai, Terasering, Candi Bentar, Pura Meru)
  const baliIslandRig = buildBaliParadiseIslandRig(tg, tm);
  group.add(baliIslandRig.group);

  // Build dedicated Pulau Gurun Sahara & Oasis + Pulau Kutub Utara (Salju & Aurora) + Pulau Ziarah & Sejarah Romawi
  const saharaIslandRig = buildSaharaDesertIslandRig(tg, tm);
  const arcticIslandRig = buildArcticPolarIslandRig(tg, tm);
  const sacredRomanIslandRig = buildSacredRomanIslandRig(tg, tm);
  group.add(saharaIslandRig.group, arcticIslandRig.group, sacredRomanIslandRig.group);

  // Build 2 Reclaimed Coastal Auto-Expansion Terraces
  const terraceDeckMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, metalness: 0.08 }),
  );
  const terraceWallMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
  );
  for (const ter of AUTO_EXPANSION_TERRACES) {
    const w = ter.maxX - ter.minX;
    const d = ter.maxZ - ter.minZ;
    const cx = (ter.minX + ter.maxX) * 0.5;
    const cz = (ter.minZ + ter.maxZ) * 0.5;
    const plinth = new THREE.Mesh(tg(new THREE.BoxGeometry(w, 0.9, d)), terraceWallMat);
    plinth.position.set(cx, ter.surfaceY - 0.52, cz);
    const deck = new THREE.Mesh(tg(new THREE.BoxGeometry(w - 0.3, 0.14, d - 0.3)), terraceDeckMat);
    deck.position.set(cx, ter.surfaceY - 0.07, cz);
    deck.receiveShadow = true;
    group.add(plinth, deck);
  }

  const sites = CITY_CONSTRUCTION_SITES.map((spec) => {
    const rig = createSiteRig(spec);
    group.add(rig.group);
    return rig;
  });

  return {
    group,
    sites,
    update: (state, elapsed, playerX, playerZ, activeOnSurface = true) => {
      baliIslandRig.update(elapsed, activeOnSurface);
      saharaIslandRig.update(elapsed, activeOnSurface);
      arcticIslandRig.update(elapsed, activeOnSurface);
      sacredRomanIslandRig.update(elapsed, activeOnSurface);
      const hasPlayer = playerX !== undefined && playerZ !== undefined;
      for (const rig of sites) {
        if (hasPlayer && elapsed > 0.05) {
          const dx = rig.spec.x - (playerX as number);
          const dz = rig.spec.z - (playerZ as number);
          if (dx * dx + dz * dz > 260 * 260) {
            rig.group.visible = false;
            continue;
          }
        }
        rig.group.visible = true;
        const siteState = state.sites[rig.spec.id];
        if (siteState) {
          rig.update(siteState, elapsed);
        }
      }
    },
    dispose: () => {
      baliIslandRig.dispose();
      saharaIslandRig.dispose();
      arcticIslandRig.dispose();
      sacredRomanIslandRig.dispose();
      staticGeos.forEach((g) => g.dispose());
      staticMats.forEach((m) => m.dispose());
      sites.forEach((s) => s.dispose());
    },
  };
}
