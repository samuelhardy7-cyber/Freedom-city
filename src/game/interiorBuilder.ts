import * as THREE from 'three';
import { buildCurvedTubePart, buildOrganicLatheDome } from './animalAnatomy';
import type { ElevatorRuntimeState } from './elevatorSystem';
import { OCEANARIUM_SEABED_FLOORS } from './interiorData';
import {
  animateMarineRig,
  createMarineRigFactory,
  type MarineSpecies,
  type SculptedMarineRig,
} from './marineLifeSystem';
import type { CityTextures } from './textures';
import type {
  BuildingEntranceSpec,
  InteriorBlueprint,
  InteriorDoorState,
  InteriorFloorSlab,
  InteriorFurnitureProp,
  InteriorLightSpec,
} from './types';

export interface ExteriorDoorRig {
  entranceId: string;
  group: THREE.Group;
  hingePivot: THREE.Group;
  openProgress: number;
  targetOpen: boolean;
  setOpenProgress: (progress: number) => void;
  dispose: () => void;
}

interface BuiltElevatorDoors {
  floorNumber: number;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  doorClosedOffset: number;
  callPadMat: THREE.MeshStandardMaterial;
  ledMat: THREE.MeshStandardMaterial;
}

interface BuiltElevatorVisual {
  elevatorId: string;
  cabinGroup: THREE.Group;
  cabinLeftDoor: THREE.Mesh;
  cabinRightDoor: THREE.Mesh;
  cabinDoorOffset: number;
  hoistwayDoors: BuiltElevatorDoors[];
}

export interface BuiltInterior {
  group: THREE.Group;
  doorPivots: Map<string, THREE.Group>;
  floorGroups: Map<number, THREE.Group>;
  syncVisibleFloorWindow: (currentFloor: number) => void;
  syncDoors: (doors: InteriorDoorState[]) => void;
  syncElevator: (elevState: ElevatorRuntimeState | null) => void;
  update?: (elapsedTime: number) => void;
  dispose: () => void;
}

export function buildExteriorEntranceDoor(
  entrance: BuildingEntranceSpec,
  enableShadows: boolean,
): ExteriorDoorRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const group = new THREE.Group();
  group.position.set(entrance.doorX, entrance.doorY, entrance.doorZ);
  group.rotation.y = entrance.yaw;

  const w = entrance.width;
  const h = entrance.height;

  const frameMat = tMat(
    new THREE.MeshStandardMaterial({
      color: entrance.doorStyle === 'wood' ? 0xf2ede4 : 0x262e38,
      roughness: 0.45,
      metalness: entrance.doorStyle === 'wood' ? 0.05 : 0.65,
    }),
  );
  const accentMat = tMat(
    new THREE.MeshStandardMaterial({
      color: entrance.accentColor,
      roughness: 0.42,
      metalness: 0.25,
    }),
  );
  const recessMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1018,
      emissive: 0xffe4b0,
      emissiveIntensity: 0.14,
      roughness: 0.9,
    }),
  );

  const recess = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w - 0.08, h - 0.06, 0.06)), recessMat);
  recess.position.set(0, h * 0.5, 0.03);
  group.add(recess);

  const matMesh = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(w + 0.35, 0.04, 0.72)),
    tMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })),
  );
  matMesh.position.set(0, 0.02, 0.42);
  matMesh.receiveShadow = enableShadows;
  group.add(matMesh);

  const jambGeo = tGeo(new THREE.BoxGeometry(0.11, h + 0.06, 0.22));
  const leftJamb = new THREE.Mesh(jambGeo, frameMat);
  leftJamb.position.set(-w * 0.5 - 0.05, (h + 0.06) * 0.5, 0.06);
  const rightJamb = new THREE.Mesh(jambGeo, frameMat);
  rightJamb.position.set(w * 0.5 + 0.05, (h + 0.06) * 0.5, 0.06);
  const header = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w + 0.24, 0.14, 0.24)), frameMat);
  header.position.set(0, h + 0.05, 0.06);
  group.add(leftJamb, rightJamb, header);

  const signBar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w + 0.45, 0.26, 0.16)), accentMat);
  signBar.position.set(0, h + 0.25, 0.1);
  group.add(signBar);

  const porchLight = new THREE.Mesh(
    tGeo(new THREE.BoxGeometry(0.32, 0.08, 0.14)),
    tMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: 0xffd27d,
        emissiveIntensity: 0.95,
      }),
    ),
  );
  porchLight.position.set(0, h + 0.12, 0.2);
  group.add(porchLight);

  const hingePivot = new THREE.Group();
  hingePivot.position.set(-w * 0.5, 0, 0.09);

  if (entrance.doorStyle === 'glass_double' || entrance.doorStyle === 'storefront') {
    const leafMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b6582,
        emissive: 0xffdfa8,
        emissiveIntensity: 0.16,
        roughness: 0.15,
        metalness: 0.55,
      }),
    );
    const leaf = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w - 0.06, h - 0.08, 0.07)), leafMat);
    leaf.position.set(w * 0.5, (h - 0.04) * 0.5, 0);
    leaf.castShadow = enableShadows;
    hingePivot.add(leaf);

    const rail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w - 0.06, 0.1, 0.1)), frameMat);
    rail.position.set(w * 0.5, 1.05, 0);
    hingePivot.add(rail);

    const handle = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.06, 0.42, 0.08)),
      tMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })),
    );
    handle.position.set(w - 0.22, 1.08, 0.06);
    hingePivot.add(handle);
  } else if (entrance.doorStyle === 'industrial') {
    const steelMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.52, metalness: 0.55 }),
    );
    const leaf = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w - 0.04, h - 0.06, 0.09)), steelMat);
    leaf.position.set(w * 0.5, (h - 0.03) * 0.5, 0);
    leaf.castShadow = enableShadows;
    hingePivot.add(leaf);

    const stripe = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w - 0.16, 0.16, 0.11)), accentMat);
    stripe.position.set(w * 0.5, 1.15, 0);
    hingePivot.add(stripe);

    const handle = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.16, 0.08, 0.08)),
      tMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })),
    );
    handle.position.set(w - 0.22, 1.05, 0.07);
    hingePivot.add(handle);
  } else {
    const woodMat = tMat(
      new THREE.MeshStandardMaterial({ color: entrance.accentColor, roughness: 0.68 }),
    );
    const leaf = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w - 0.04, h - 0.06, 0.08)), woodMat);
    leaf.position.set(w * 0.5, (h - 0.03) * 0.5, 0);
    leaf.castShadow = enableShadows;
    hingePivot.add(leaf);

    const glassInset = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(w * 0.48, 0.55, 0.1)),
      tMat(new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0xffdfa8, emissiveIntensity: 0.22, roughness: 0.15 })),
    );
    glassInset.position.set(w * 0.5, h * 0.68, 0);
    hingePivot.add(glassInset);

    const knob = new THREE.Mesh(
      tGeo(new THREE.SphereGeometry(0.05, 8, 8)),
      tMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })),
    );
    knob.position.set(w - 0.16, 1.02, 0.06);
    hingePivot.add(knob);
  }

  group.add(hingePivot);

  const rig: ExteriorDoorRig = {
    entranceId: entrance.id,
    group,
    hingePivot,
    openProgress: 0,
    targetOpen: false,
    setOpenProgress: (progress: number) => {
      rig.openProgress = progress;
      rig.hingePivot.rotation.y = -progress * Math.PI * 0.52;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return rig;
}

export function buildInteriorScene(
  blueprint: InteriorBlueprint,
  textures: CityTextures | null,
  enableShadows: boolean,
): BuiltInterior {
  const group = new THREE.Group();
  const alwaysVisibleGroup = new THREE.Group();
  group.add(alwaysVisibleGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];
  const doorPivots = new Map<string, THREE.Group>();
  const floorGroups = new Map<number, THREE.Group>();
  const floorBaseY: Array<{ floorNumber: number; y: number }> = [];

  const sortedFloorNums = [...new Set(blueprint.floorSlabs.map((s) => s.floorNumber))].sort((a, b) => a - b);
  for (const f of sortedFloorNums) {
    const fg = new THREE.Group();
    floorGroups.set(f, fg);
    group.add(fg);

    const slab = blueprint.floorSlabs.find((s) => s.floorNumber === f);
    if (slab) {
      floorBaseY.push({ floorNumber: f, y: slab.y });
    }
  }
  floorBaseY.sort((a, b) => a.y - b.y);

  const getFloorGroupForY = (y: number): THREE.Group => {
    let matchedFloor = floorBaseY[0]?.floorNumber ?? 1;
    for (let i = 0; i < floorBaseY.length; i++) {
      if (floorBaseY[i].y <= y + 0.55) {
        matchedFloor = floorBaseY[i].floorNumber;
      }
    }
    return floorGroups.get(matchedFloor) ?? alwaysVisibleGroup;
  };

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Floor materials cached by surface type so 22-story tower shares materials cleanly
  const floorMatCache = new Map<InteriorFloorSlab['surface'], THREE.MeshStandardMaterial>();
  const makeFloorMat = (surface: InteriorFloorSlab['surface']) => {
    const cached = floorMatCache.get(surface);
    if (cached) return cached;
    let mat: THREE.MeshStandardMaterial;
    switch (surface) {
      case 'wood':
        mat = new THREE.MeshStandardMaterial({
          color: textures?.woodFloorMap ? 0xffffff : 0x9c6e44,
          map: textures?.woodFloorMap ?? null,
          roughness: 0.68,
          metalness: 0.04,
        });
        break;
      case 'tile':
        mat = new THREE.MeshStandardMaterial({
          color: 0xd9e1e8,
          map: textures?.tileFloorMap ?? null,
          roughness: 0.44,
          metalness: 0.08,
        });
        break;
      case 'marble':
        mat = new THREE.MeshStandardMaterial({
          color: 0xe6dfd4,
          map: textures?.tileFloorMap ?? null,
          roughness: 0.25,
          metalness: 0.14,
        });
        break;
      case 'carpet':
        mat = new THREE.MeshStandardMaterial({ color: 0x4b5c6b, roughness: 0.94 });
        break;
      case 'concrete':
        mat = new THREE.MeshStandardMaterial({ color: 0x717882, roughness: 0.86, metalness: 0.08 });
        break;
    }
    tMat(mat);
    floorMatCache.set(surface, mat);
    return mat;
  };

  const wallMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const getWallMat = (color: number) => {
    let mat = wallMatCache.get(color);
    if (!mat) {
      mat = tMat(new THREE.MeshStandardMaterial({ color, roughness: 0.82 }));
      wallMatCache.set(color, mat);
    }
    return mat;
  };

  const ceilMat = tMat(
    new THREE.MeshStandardMaterial({ color: blueprint.ceilingColor, roughness: 0.88 }),
  );
  const ceilPanelMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3db,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    }),
  );

  // 1. Floor slabs + ceilings (skip ceiling when slab.hasOpenSky is true)
  for (const s of blueprint.floorSlabs) {
    const fg = floorGroups.get(s.floorNumber) ?? alwaysVisibleGroup;
    const w = s.maxX - s.minX;
    const d = s.maxZ - s.minZ;
    const cx = (s.minX + s.maxX) * 0.5;
    const cz = (s.minZ + s.maxZ) * 0.5;

    const floorMesh = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(w, 0.18, d)),
      makeFloorMat(s.surface),
    );
    floorMesh.position.set(cx, s.y - 0.09, cz);
    floorMesh.receiveShadow = enableShadows;
    fg.add(floorMesh);

    if (s.floorNumber === blueprint.floorsCount && !s.hasOpenSky) {
      const ceilMesh = new THREE.Mesh(tGeo(new THREE.BoxGeometry(w, 0.18, d)), ceilMat);
      ceilMesh.position.set(cx, s.ceilingY + 0.09, cz);
      fg.add(ceilMesh);
    }
  }

  // Rooftop Helipad circle marking when highest floor hasOpenSky
  const rooftopSlabs = blueprint.floorSlabs.filter((s) => s.hasOpenSky);
  if (rooftopSlabs.length > 0) {
    const roofY = rooftopSlabs[0].y;
    const roofGroup = floorGroups.get(rooftopSlabs[0].floorNumber) ?? alwaysVisibleGroup;
    const padRing = new THREE.Mesh(
      tGeo(new THREE.RingGeometry(2.1, 2.45, 32)),
      tMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })),
    );
    padRing.rotation.x = -Math.PI * 0.5;
    padRing.position.set(-1.5, roofY + 0.02, 0.8);
    const padInner = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(1.4, 0.02, 0.32)),
      tMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 })),
    );
    padInner.position.set(-1.5, roofY + 0.02, 0.8);
    roofGroup.add(padRing, padInner);
  }

  // Ceiling fixture bars per floor + fixed pool of 4 reusable PointLights for performance
  const fixtureGeo = tGeo(new THREE.BoxGeometry(1.4, 0.06, 0.36));
  const lightsByFloor = new Map<number, InteriorLightSpec[]>();
  for (const l of blueprint.lights) {
    let matchedFloor = floorBaseY[0]?.floorNumber ?? 1;
    for (let i = 0; i < floorBaseY.length; i++) {
      if (floorBaseY[i].y <= l.y + 0.2) {
        matchedFloor = floorBaseY[i].floorNumber;
      }
    }
    const fg = floorGroups.get(matchedFloor) ?? alwaysVisibleGroup;
    const fix = new THREE.Mesh(fixtureGeo, ceilPanelMat);
    fix.position.set(l.x, l.y + 0.14, l.z);
    fg.add(fix);

    const arr = lightsByFloor.get(matchedFloor) ?? [];
    arr.push(l);
    lightsByFloor.set(matchedFloor, arr);
  }

  const MAX_POOLED_LIGHTS = 4;
  const lightPool: THREE.PointLight[] = [];
  for (let i = 0; i < MAX_POOLED_LIGHTS; i++) {
    const pt = new THREE.PointLight(0xffffff, 0, 14, 1.5);
    alwaysVisibleGroup.add(pt);
    lightPool.push(pt);
  }

  // 2. Walls, Window Walls, Glass Partitions & Railings
  const windowGlassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x8cc7e8,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.65,
    }),
  );
  const partGlassMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.42,
    }),
  );
  const mullionMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 }),
  );

  for (const w of blueprint.walls) {
    const fg = getFloorGroupForY(w.minY);
    const sx = w.maxX - w.minX;
    const sy = w.maxY - w.minY;
    const sz = w.maxZ - w.minZ;
    const cx = (w.minX + w.maxX) * 0.5;
    const cy = (w.minY + w.maxY) * 0.5;
    const cz = (w.minZ + w.maxZ) * 0.5;

    if (w.kind === 'window_wall' && sy > 2.2) {
      const wallMat = getWallMat(w.color);
      const wainscotH = 0.95;
      const headerH = 0.65;
      const winH = Math.max(0.4, sy - wainscotH - headerH);

      const lower = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sx, wainscotH, sz)), wallMat);
      lower.position.set(cx, w.minY + wainscotH * 0.5, cz);
      lower.castShadow = enableShadows;
      lower.receiveShadow = enableShadows;

      const upper = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sx, headerH, sz)), wallMat);
      upper.position.set(cx, w.maxY - headerH * 0.5, cz);

      const isAlongX = sx > sz;
      const span = isAlongX ? sx : sz;
      const pillarW = Math.min(1.2, span * 0.14);
      const glassSpan = Math.max(0.5, span - pillarW * 2);

      const p1 = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(isAlongX ? pillarW : sx, winH, isAlongX ? sz : pillarW)),
        wallMat,
      );
      p1.position.set(
        isAlongX ? w.minX + pillarW * 0.5 : cx,
        w.minY + wainscotH + winH * 0.5,
        isAlongX ? cz : w.minZ + pillarW * 0.5,
      );
      const p2 = p1.clone();
      p2.position.set(
        isAlongX ? w.maxX - pillarW * 0.5 : cx,
        w.minY + wainscotH + winH * 0.5,
        isAlongX ? cz : w.maxZ - pillarW * 0.5,
      );

      const glass = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(isAlongX ? glassSpan : 0.08, winH, isAlongX ? 0.08 : glassSpan)),
        windowGlassMat,
      );
      glass.position.set(cx, w.minY + wainscotH + winH * 0.5, cz);

      const centerMullion = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(isAlongX ? 0.1 : sx * 0.7, winH, isAlongX ? sz * 0.7 : 0.1)),
        mullionMat,
      );
      centerMullion.position.set(cx, w.minY + wainscotH + winH * 0.5, cz);

      fg.add(lower, upper, p1, p2, glass, centerMullion);
      const baseboard = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(sx + 0.03, 0.14, sz + 0.03)),
        mullionMat,
      );
      baseboard.position.set(cx, w.minY + 0.07, cz);
      fg.add(baseboard);
    } else if (w.kind === 'glass') {
      const glass = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(Math.max(0.06, sx * 0.5), sy - 0.25, Math.max(0.06, sz * 0.5))),
        partGlassMat,
      );
      glass.position.set(cx, cy, cz);
      const topRail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sx, 0.12, sz)), mullionMat);
      topRail.position.set(cx, w.maxY - 0.06, cz);
      const botRail = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sx, 0.12, sz)), mullionMat);
      botRail.position.set(cx, w.minY + 0.06, cz);
      fg.add(glass, topRail, botRail);
    } else if (w.kind === 'railing') {
      const railMat = getWallMat(w.color);
      const topBar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sx, 0.08, sz)), railMat);
      topBar.position.set(cx, w.maxY - 0.04, cz);
      fg.add(topBar);
      const midGlass = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(Math.max(0.04, sx * 0.6), Math.max(0.2, sy - 0.18), Math.max(0.04, sz * 0.6))),
        partGlassMat,
      );
      midGlass.position.set(cx, cy - 0.02, cz);
      fg.add(midGlass);
    } else {
      const wallMat = getWallMat(w.color);
      const mesh = new THREE.Mesh(tGeo(new THREE.BoxGeometry(sx, sy, sz)), wallMat);
      mesh.position.set(cx, cy, cz);
      mesh.castShadow = enableShadows;
      mesh.receiveShadow = enableShadows;
      fg.add(mesh);
      if (sy > 1.8) {
        const baseboard = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(sx + 0.03, 0.14, sz + 0.03)),
          mullionMat,
        );
        baseboard.position.set(cx, w.minY + 0.07, cz);
        fg.add(baseboard);
      }
    }
  }

  // 3. Walkable 3D Staircases + Switchback Mid-Landings
  const stepWoodMat = tMat(new THREE.MeshStandardMaterial({ color: 0x6f4c32, roughness: 0.72 }));
  const stepMetalMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.55 }),
  );
  const stairMat = blueprint.category === 'industrial' ? stepMetalMat : stepWoodMat;
  const landingMat = tMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 }));

  for (const st of blueprint.staircases) {
    const fg = floorGroups.get(st.fromFloor) ?? alwaysVisibleGroup;
    const steps = st.isSwitchback ? 9 : 14;
    const totalRise = st.yEnd - st.yStart;
    const stepH = totalRise / steps;
    const wX = st.maxX - st.minX;
    const wZ = st.maxZ - st.minZ;
    const span = st.axis === 'z' ? wZ : wX;
    const treadRun = span / steps;

    for (let i = 0; i < steps; i++) {
      const frac = (i + 0.5) / steps;
      const treadY = st.yStart + (i + 1) * stepH - stepH * 0.5;
      let tx = (st.minX + st.maxX) * 0.5;
      let tz = (st.minZ + st.maxZ) * 0.5;
      if (st.axis === 'z') {
        tz = st.direction === 1 ? st.minZ + frac * wZ : st.maxZ - frac * wZ;
      } else {
        tx = st.direction === 1 ? st.minX + frac * wX : st.maxX - frac * wX;
      }
      const tread = new THREE.Mesh(
        tGeo(
          new THREE.BoxGeometry(
            st.axis === 'z' ? wX : treadRun + 0.04,
            stepH + 0.04,
            st.axis === 'z' ? treadRun + 0.04 : wZ,
          ),
        ),
        stairMat,
      );
      tread.position.set(tx, treadY, tz);
      tread.castShadow = enableShadows;
      tread.receiveShadow = enableShadows;
      fg.add(tread);
    }

    if (st.midLanding) {
      const ml = st.midLanding;
      const mlMesh = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(ml.maxX - ml.minX, 0.16, ml.maxZ - ml.minZ)),
        landingMat,
      );
      mlMesh.position.set(
        (ml.minX + ml.maxX) * 0.5,
        ml.y - 0.08,
        (ml.minZ + ml.maxZ) * 0.5,
      );
      mlMesh.receiveShadow = enableShadows;
      fg.add(mlMesh);
    }
  }

  // 3B. Underground Basement Switchback Vehicle Ramps (B1 <-> B2 <-> B3) & Drive-Out Exit Gate
  if ((blueprint.vehicleRamps && blueprint.vehicleRamps.length > 0) || blueprint.garageGate) {
    const bFg = floorGroups.get(-1) ?? alwaysVisibleGroup;
    const rampDeckMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.78, metalness: 0.08 }),
    );
    const rampCurbMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.25,
        roughness: 0.55,
      }),
    );

    if (blueprint.vehicleRamps) {
      for (const vr of blueprint.vehicleRamps) {
        const wX = vr.maxX - vr.minX;
        const wZ = vr.maxZ - vr.minZ;
        const span = vr.axis === 'z' ? wZ : wX;
        const dy = vr.yEnd - vr.yStart;
        const deckLen = Math.hypot(span, dy) + 0.16;
        const pitch = Math.atan2(dy, span);
        const midX = (vr.minX + vr.maxX) * 0.5;
        const midZ = (vr.minZ + vr.maxZ) * 0.5;
        const midY = (vr.yStart + vr.yEnd) * 0.5;

        const rGroup = new THREE.Group();
        rGroup.position.set(midX, midY - 0.07, midZ);
        if (vr.axis === 'z') {
          rGroup.rotation.x = vr.direction === 1 ? -pitch : pitch;
        } else {
          rGroup.rotation.z = vr.direction === 1 ? pitch : -pitch;
        }

        const deck = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(vr.axis === 'z' ? wX - 0.18 : deckLen, 0.18, vr.axis === 'z' ? deckLen : wZ - 0.18)),
          rampDeckMat,
        );
        deck.receiveShadow = enableShadows;
        rGroup.add(deck);

        for (const side of [-1, 1]) {
          const curb = new THREE.Mesh(
            tGeo(
              new THREE.BoxGeometry(
                vr.axis === 'z' ? 0.14 : deckLen,
                0.24,
                vr.axis === 'z' ? deckLen : 0.14,
              ),
            ),
            rampCurbMat,
          );
          if (vr.axis === 'z') curb.position.set(side * (wX * 0.5 - 0.12), 0.12, 0);
          else curb.position.set(0, 0.12, side * (wZ * 0.5 - 0.12));
          rGroup.add(curb);
        }
        bFg.add(rGroup);
      }
    }

    if (blueprint.garageGate) {
      const g = blueprint.garageGate;
      const gGroup = new THREE.Group();
      gGroup.position.set(g.x, g.y, g.z - 0.06);
      const gateSteelMat = tMat(
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 }),
      );
      const pillarH = 3.2;
      const halfW = g.width * 0.5;
      const pilGeo = tGeo(new THREE.BoxGeometry(0.26, pillarH, 0.28));
      const pilL = new THREE.Mesh(pilGeo, gateSteelMat);
      pilL.position.set(-halfW, pillarH * 0.5, 0);
      const pilR = new THREE.Mesh(pilGeo, gateSteelMat);
      pilR.position.set(halfW, pillarH * 0.5, 0);
      const lintel = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(g.width + 0.5, 0.54, 0.34)),
        gateSteelMat,
      );
      lintel.position.set(0, pillarH + 0.18, 0);

      // Boom arm raised slightly for clear drive-out visual cue
      const boomPivot = new THREE.Group();
      boomPivot.position.set(-halfW + 0.22, 1.05, -0.22);
      boomPivot.rotation.z = 0.28;
      const boomBar = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(g.width - 0.65, 0.11, 0.11)),
        rampCurbMat,
      );
      boomBar.position.set((g.width - 0.65) * 0.5, 0, 0);
      boomPivot.add(boomBar);

      let gTex: THREE.CanvasTexture | null = null;
      if (typeof document !== 'undefined') {
        const signCanvas = document.createElement('canvas');
        signCanvas.width = 512;
        signCanvas.height = 112;
        const sCtx = signCanvas.getContext('2d');
        if (sCtx) {
          sCtx.fillStyle = '#064e3b';
          sCtx.fillRect(0, 0, 512, 112);
          sCtx.strokeStyle = '#34d399';
          sCtx.lineWidth = 6;
          sCtx.strokeRect(5, 5, 502, 102);
          sCtx.fillStyle = '#ecfdf5';
          sCtx.font = 'bold 34px Inter, system-ui, sans-serif';
          sCtx.textAlign = 'center';
          sCtx.textBaseline = 'middle';
          sCtx.fillText('KELUAR ↑  ·  EXIT', 256, 40);
          sCtx.fillStyle = '#a7f3d0';
          sCtx.font = 'bold 20px Inter, system-ui, sans-serif';
          sCtx.fillText('JALUR KENDARAAN KE JALAN RAYA [E]', 256, 82);
        }
        gTex = new THREE.CanvasTexture(signCanvas);
        gTex.colorSpace = THREE.SRGBColorSpace;
        texturesToDispose.push(gTex);
      }
      const signMat = tMat(
        gTex
          ? new THREE.MeshStandardMaterial({
              map: gTex,
              emissive: 0xd1fae5,
              emissiveMap: gTex,
              emissiveIntensity: 0.72,
              roughness: 0.35,
            })
          : new THREE.MeshStandardMaterial({
              color: 0x064e3b,
              emissive: 0x34d399,
              emissiveIntensity: 0.45,
              roughness: 0.35,
            }),
      );
      const signMesh = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(g.width * 0.88, 0.72)),
        signMat,
      );
      signMesh.position.set(0, pillarH + 0.18, -0.19);
      signMesh.rotation.y = Math.PI;
      gGroup.add(pilL, pilR, lintel, boomPivot, signMesh);
      bFg.add(gGroup);
    }
  }

  // 4. Real Animated 3D Elevator Cabins & Sliding Hoistway Doors
  const elevFrameMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.7 }),
  );
  const elevDoorMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.82 }),
  );
  const cabinWallMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 }),
  );
  const cabinFloorMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x3b596e, roughness: 0.78 }),
  );
  const cabinPanelMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );

  const builtElevators: BuiltElevatorVisual[] = [];

  for (const el of blueprint.elevators) {
    // 4A. Moving 3D Elevator Cabin inside alwaysVisibleGroup
    const cabinGroup = new THREE.Group();
    const initCabinFloor = el.floors.find((fl) => fl.floorNumber === 1) ?? el.floors[0];
    cabinGroup.position.set(el.x, initCabinFloor?.y ?? 0, el.z);

    const cabW = el.width - 0.24;
    const cabD = el.depth - 0.24;
    const cabH = 2.65;

    const cabFloor = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(cabW, 0.12, cabD)),
      cabinFloorMat,
    );
    cabFloor.position.y = 0.04;
    const cabCeiling = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(cabW, 0.1, cabD)),
      cabinWallMat,
    );
    cabCeiling.position.y = cabH;
    const cabCeilingLight = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(cabW * 0.65, 0.04, cabD * 0.55)),
      ceilPanelMat,
    );
    cabCeilingLight.position.y = cabH - 0.06;

    const backWall = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(cabW, cabH, 0.08)),
      cabinWallMat,
    );
    backWall.position.set(0, cabH * 0.5, -cabD * 0.5 + 0.04);
    const leftWall = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.08, cabH, cabD)),
      cabinWallMat,
    );
    leftWall.position.set(-cabW * 0.5 + 0.04, cabH * 0.5, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = cabW * 0.5 - 0.04;

    // Glowing floor selector console inside cabin
    const insidePanel = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.06, 0.55, 0.28)),
      cabinPanelMat,
    );
    insidePanel.position.set(cabW * 0.5 - 0.09, 1.25, cabD * 0.22);

    // Dual sliding cabin doors on South edge
    const leafW = (cabW - 0.16) * 0.5;
    const cabClosedOffset = leafW * 0.5;
    const cabinLeftDoor = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(leafW, 2.32, 0.05)),
      elevDoorMat,
    );
    cabinLeftDoor.position.set(-cabClosedOffset, 1.18, cabD * 0.5 - 0.04);
    const cabinRightDoor = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(leafW, 2.32, 0.05)),
      elevDoorMat,
    );
    cabinRightDoor.position.set(cabClosedOffset, 1.18, cabD * 0.5 - 0.04);

    cabinGroup.add(
      cabFloor,
      cabCeiling,
      cabCeilingLight,
      backWall,
      leftWall,
      rightWall,
      insidePanel,
      cabinLeftDoor,
      cabinRightDoor,
    );
    alwaysVisibleGroup.add(cabinGroup);

    // 4B. Per-floor Hoistway Framing, Sliding Landing Doors, and Call Buttons
    const hoistwayDoors: BuiltElevatorDoors[] = [];
    const landingLeafW = (el.width - 0.28) * 0.5;
    const doorClosedOffset = landingLeafW * 0.5;

    for (const fl of el.floors) {
      const fg = floorGroups.get(fl.floorNumber) ?? alwaysVisibleGroup;
      const eg = new THREE.Group();
      eg.position.set(el.x, fl.y, el.z);

      const postGeo = tGeo(new THREE.BoxGeometry(0.18, 2.65, 0.22));
      const postL = new THREE.Mesh(postGeo, elevFrameMat);
      postL.position.set(-el.width * 0.5 + 0.09, 1.32, el.depth * 0.5);
      const postR = new THREE.Mesh(postGeo, elevFrameMat);
      postR.position.set(el.width * 0.5 - 0.09, 1.32, el.depth * 0.5);
      const lintel = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(el.width + 0.16, 0.34, 0.24)),
        elevFrameMat,
      );
      lintel.position.set(0, 2.52, el.depth * 0.5);

      const leftDoor = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(landingLeafW, 2.35, 0.06)),
        elevDoorMat,
      );
      leftDoor.position.set(-doorClosedOffset, 1.18, el.depth * 0.5);
      const rightDoor = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(landingLeafW, 2.35, 0.06)),
        elevDoorMat,
      );
      rightDoor.position.set(doorClosedOffset, 1.18, el.depth * 0.5);

      const ledMat = tMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.9,
        }),
      );
      const indicator = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.55, 0.16, 0.08)), ledMat);
      indicator.position.set(0, 2.54, el.depth * 0.5 + 0.1);

      const callPadMat = tMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.85,
        }),
      );
      const callPad = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.14, 0.28, 0.06)), callPadMat);
      callPad.position.set(el.width * 0.5 + 0.08, 1.25, el.depth * 0.5 + 0.08);

      eg.add(postL, postR, lintel, leftDoor, rightDoor, indicator, callPad);
      fg.add(eg);

      hoistwayDoors.push({
        floorNumber: fl.floorNumber,
        leftDoor,
        rightDoor,
        doorClosedOffset,
        callPadMat,
        ledMat,
      });
    }

    builtElevators.push({
      elevatorId: el.id,
      cabinGroup,
      cabinLeftDoor,
      cabinRightDoor,
      cabinDoorOffset: cabClosedOffset,
      hoistwayDoors,
    });
  }

  // 5. Interior & Exit Doors (Hinged rotating leaves)
  const brassMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 }),
  );
  for (const d of blueprint.doors) {
    const fg = d.isExitDoor ? alwaysVisibleGroup : getFloorGroupForY(d.y);
    const pivot = new THREE.Group();
    pivot.position.set(d.hingeX, d.y, d.hingeZ);
    pivot.rotation.y = d.closedYaw;

    const leafMat =
      d.style === 'glass'
        ? tMat(
            new THREE.MeshStandardMaterial({
              color: d.color,
              roughness: 0.15,
              metalness: 0.35,
              transparent: true,
              opacity: 0.72,
            }),
          )
        : tMat(
            new THREE.MeshStandardMaterial({
              color: d.color,
              roughness: d.style === 'metal' ? 0.45 : 0.65,
              metalness: d.style === 'metal' ? 0.55 : 0.05,
            }),
          );

    const leaf = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(d.width, d.height, d.thickness)),
      leafMat,
    );
    leaf.position.set(d.width * 0.5, d.height * 0.5, 0);
    leaf.castShadow = enableShadows;
    pivot.add(leaf);

    const handle = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.14, 0.06, d.thickness + 0.06)),
      brassMat,
    );
    handle.position.set(d.width - 0.18, 1.04, 0);
    pivot.add(handle);

    if (d.isExitDoor) {
      const exitSign = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(0.55, 0.16, 0.08)),
        tMat(
          new THREE.MeshStandardMaterial({
            color: 0x22c55e,
            emissive: 0x22c55e,
            emissiveIntensity: 1.15,
          }),
        ),
      );
      exitSign.position.set(
        d.hingeX + Math.cos(d.closedYaw) * d.width * 0.5,
        d.y + d.height + 0.22,
        d.hingeZ - Math.sin(d.closedYaw) * d.width * 0.5 - 0.08,
      );
      fg.add(exitSign);
    } else if (d.rooftopTarget || d.undergroundTarget) {
      const roofSign = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(0.82, 0.2, 0.08)),
        tMat(
          new THREE.MeshStandardMaterial({
            color: d.undergroundTarget ? 0x10b981 : 0x38bdf8,
            emissive: d.undergroundTarget ? 0x059669 : 0x0ea5e9,
            emissiveIntensity: 1.3,
          }),
        ),
      );
      roofSign.position.set(
        d.hingeX + Math.cos(d.closedYaw) * d.width * 0.5,
        d.y + d.height + 0.22,
        d.hingeZ - Math.sin(d.closedYaw) * d.width * 0.5 + 0.08,
      );
      fg.add(roofSign);
    }

    fg.add(pivot);
    doorPivots.set(d.id, pivot);
  }

  // 6. Composite 3D Furniture & Props (grouped per floor)
  const furMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getFurMat = (color: number, roughness = 0.72, metalness = 0.05) => {
    const key = `${color}_${roughness}_${metalness}`;
    let m = furMatCache.get(key);
    if (!m) {
      m = tMat(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
      furMatCache.set(key, m);
    }
    return m;
  };
  const darkMat = getFurMat(0x1e293b, 0.45, 0.4);
  const screenMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.35 }),
  );

  const buildFurniture = (p: InteriorFurnitureProp) => {
    const fgHost = getFloorGroupForY(p.y);
    const fg = new THREE.Group();
    fg.position.set(p.x, p.y, p.z);
    fg.rotation.y = p.rotY;

    const priMat = getFurMat(p.primaryColor, 0.72, 0.05);
    const accMat = getFurMat(p.accentColor ?? 0xd6d3d1, 0.55, 0.05);

    switch (p.kind) {
      case 'sofa': {
        const base = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.38, p.depth)), priMat);
        base.position.y = 0.22;
        const back = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.52, 0.22)), priMat);
        back.position.set(0, 0.62, -p.depth * 0.38);
        const armL = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, 0.48, p.depth)), priMat);
        armL.position.set(-p.width * 0.5 + 0.09, 0.42, 0);
        const armR = armL.clone();
        armR.position.x = p.width * 0.5 - 0.09;
        fg.add(base, back, armL, armR);
        break;
      }
      case 'bed': {
        const frame = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.3, p.depth)), darkMat);
        frame.position.y = 0.2;
        const mattress = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width - 0.14, 0.24, p.depth - 0.14)),
          accMat,
        );
        mattress.position.y = 0.46;
        const blanket = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width - 0.1, 0.26, p.depth * 0.62)),
          priMat,
        );
        blanket.position.set(0, 0.47, p.depth * 0.16);
        const head = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.95, 0.14)), darkMat);
        head.position.set(0, 0.55, -p.depth * 0.46);
        fg.add(frame, mattress, blanket, head);
        break;
      }
      case 'coffee_table':
      case 'dining_table':
      case 'conference_table': {
        const top = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.08, p.depth)), priMat);
        top.position.y = p.height - 0.04;
        top.castShadow = enableShadows;
        fg.add(top);
        const legGeo = tGeo(new THREE.BoxGeometry(0.08, p.height - 0.08, 0.08));
        for (const lx of [-p.width * 0.42, p.width * 0.42]) {
          for (const lz of [-p.depth * 0.4, p.depth * 0.4]) {
            const leg = new THREE.Mesh(legGeo, darkMat);
            leg.position.set(lx, (p.height - 0.08) * 0.5, lz);
            fg.add(leg);
          }
        }
        if (p.kind !== 'coffee_table') {
          const chairGeo = tGeo(new THREE.BoxGeometry(0.42, 0.45, 0.42));
          for (const cz of [-p.depth * 0.55, p.depth * 0.55]) {
            for (const cx of [-p.width * 0.25, p.width * 0.25]) {
              const ch = new THREE.Mesh(chairGeo, accMat);
              ch.position.set(cx, 0.23, cz);
              fg.add(ch);
            }
          }
        }
        break;
      }
      case 'desk':
      case 'reception_desk':
      case 'checkout_counter':
      case 'espresso_bar': {
        const body = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width, p.height - 0.08, p.depth)),
          priMat,
        );
        body.position.y = (p.height - 0.08) * 0.5;
        body.castShadow = enableShadows;
        const top = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width + 0.08, 0.08, p.depth + 0.08)),
          accMat,
        );
        top.position.y = p.height - 0.04;
        fg.add(body, top);
        if (blueprint.subtype === 'geo_lab') {
          const pot = new THREE.Mesh(
            tGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.22, 10)),
            getFurMat(0x0f766e, 0.32, 0.12),
          );
          pot.position.set(-0.22, p.height + 0.11, 0.05);
          const scroll = new THREE.Mesh(
            tGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.56, 8)),
            getFurMat(0xfef3c7, 0.72),
          );
          scroll.rotation.z = Math.PI * 0.5;
          scroll.position.set(0.28, p.height + 0.05, 0.08);
          fg.add(pot, scroll);
        } else {
          const mon = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.55, 0.36, 0.06)), screenMat);
          mon.position.set(0, p.height + 0.22, -p.depth * 0.1);
          fg.add(mon);
        }
        break;
      }
      case 'kitchen_counter': {
        const cab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, p.height - 0.08, p.depth)), priMat);
        cab.position.y = (p.height - 0.08) * 0.5;
        const top = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.08, p.depth + 0.04)), accMat);
        top.position.y = p.height - 0.04;
        const hood = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width * 0.4, 0.45, p.depth * 0.8)), darkMat);
        hood.position.set(-p.width * 0.22, p.height + 1.05, 0);
        fg.add(cab, top, hood);
        break;
      }
      case 'shelf_rack': {
        const uprightGeo = tGeo(new THREE.BoxGeometry(0.08, p.height, 0.08));
        for (const lx of [-p.width * 0.45, p.width * 0.45]) {
          for (const lz of [-p.depth * 0.46, p.depth * 0.46]) {
            const up = new THREE.Mesh(uprightGeo, priMat);
            up.position.set(lx, p.height * 0.5, lz);
            fg.add(up);
          }
        }
        for (let lv = 1; lv <= 3; lv++) {
          const sy = lv * (p.height * 0.28);
          const plank = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.06, p.depth)), priMat);
          plank.position.y = sy;
          const items = new THREE.Mesh(
            tGeo(new THREE.BoxGeometry(p.width * 0.72, 0.22, p.depth * 0.85)),
            lv % 2 === 0 ? accMat : getFurMat(0xf59e0b, 0.6),
          );
          items.position.y = sy + 0.14;
          fg.add(plank, items);
        }
        break;
      }
      case 'cooler': {
        const box = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, p.height, p.depth)), priMat);
        box.position.y = p.height * 0.5;
        const front = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width - 0.22, p.height - 0.35, 0.08)),
          tMat(new THREE.MeshStandardMaterial({ color: p.accentColor ?? 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.15 })),
        );
        front.position.set(0, p.height * 0.52, p.depth * 0.5);
        fg.add(box, front);
        break;
      }
      case 'tv_stand': {
        const cab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.48, p.depth)), priMat);
        cab.position.y = 0.24;
        const tv = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width * 0.85, 0.78, 0.08)), screenMat);
        tv.position.set(0, 0.94, 0);
        fg.add(cab, tv);
        break;
      }
      case 'plant': {
        const pot = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10)), accMat);
        pot.position.y = 0.21;
        const foliage = new THREE.Mesh(tGeo(new THREE.DodecahedronGeometry(0.42, 1)), priMat);
        foliage.position.y = 0.85;
        fg.add(pot, foliage);
        break;
      }
      case 'mailbox_bank': {
        const bank = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, p.height, p.depth)), priMat);
        bank.position.y = p.height * 0.5;
        fg.add(bank);
        break;
      }
      case 'kiosk': {
        const counter = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 1.05, p.depth)), priMat);
        counter.position.y = 0.525;
        const canopy = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width + 0.3, 0.18, p.depth + 0.3)), accMat);
        canopy.position.y = p.height;
        const postGeo = tGeo(new THREE.CylinderGeometry(0.06, 0.06, p.height, 8));
        for (const px of [-p.width * 0.44, p.width * 0.44]) {
          for (const pz of [-p.depth * 0.44, p.depth * 0.44]) {
            const post = new THREE.Mesh(postGeo, darkMat);
            post.position.set(px, p.height * 0.5, pz);
            fg.add(post);
          }
        }
        fg.add(counter, canopy);
        break;
      }
      case 'car_lift': {
        const postGeo = tGeo(new THREE.BoxGeometry(0.24, p.height, 0.24));
        for (const px of [-p.width * 0.45, p.width * 0.45]) {
          const post = new THREE.Mesh(postGeo, priMat);
          post.position.set(px, p.height * 0.5, 0);
          fg.add(post);
        }
        const beam = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.2, 0.28)), priMat);
        beam.position.y = p.height;
        const ramp = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width * 0.72, 0.14, p.depth)), accMat);
        ramp.position.y = 0.24;
        fg.add(beam, ramp);
        break;
      }
      case 'machinery':
      case 'workbench': {
        const base = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, p.height * 0.68, p.depth)), priMat);
        base.position.y = p.height * 0.34;
        const top = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width * 0.85, p.height * 0.32, p.depth * 0.85)), accMat);
        top.position.y = p.height * 0.84;
        fg.add(base, top);
        break;
      }
      case 'clothing_rack': {
        const railY = p.height - 0.14;
        const base = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.12, p.depth)), darkMat);
        base.position.y = 0.06;
        const postGeo = tGeo(new THREE.CylinderGeometry(0.035, 0.035, p.height, 8));
        for (const px of [-p.width * 0.44, p.width * 0.44]) {
          const post = new THREE.Mesh(postGeo, accMat);
          post.position.set(px, p.height * 0.5, 0);
          fg.add(post);
        }
        const bar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.03, 0.03, p.width * 0.92, 8)), accMat);
        bar.rotation.z = Math.PI * 0.5;
        bar.position.y = railY;
        fg.add(base, bar);
        const garmentColors = [p.primaryColor, 0x38bdf8, 0xf59e0b, 0x10b981, 0xf43f5e];
        for (let g = 0; g < 5; g++) {
          const gx = -p.width * 0.32 + g * (p.width * 0.16);
          const gar = new THREE.Mesh(
            tGeo(new THREE.BoxGeometry(0.14, 0.72, 0.42)),
            getFurMat(garmentColors[g % garmentColors.length], 0.68),
          );
          gar.position.set(gx, railY - 0.42, 0);
          fg.add(gar);
        }
        break;
      }
      case 'display_case': {
        const ped = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, p.height * 0.48, p.depth)), priMat);
        ped.position.y = p.height * 0.24;
        const glassVitrine = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width * 0.92, p.height * 0.46, p.depth * 0.86)),
          tMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0.25 })),
        );
        glassVitrine.position.y = p.height * 0.71;
        const relic = new THREE.Mesh(
          tGeo(new THREE.OctahedronGeometry(0.24, 0)),
          tMat(new THREE.MeshStandardMaterial({ color: p.accentColor ?? 0xfbbf24, emissive: p.accentColor ?? 0xfbbf24, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.6 })),
        );
        relic.position.set(-p.width * 0.22, p.height * 0.68, 0);
        const relic2 = new THREE.Mesh(
          tGeo(new THREE.TorusGeometry(0.18, 0.055, 8, 16)),
          accMat,
        );
        relic2.position.set(p.width * 0.22, p.height * 0.68, 0);
        fg.add(ped, glassVitrine, relic, relic2);
        break;
      }
      case 'mannequin_stand': {
        const podium = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(p.width * 0.46, p.width * 0.52, 0.34, 16)), darkMat);
        podium.position.y = 0.17;
        const rim = new THREE.Mesh(tGeo(new THREE.TorusGeometry(p.width * 0.46, 0.035, 8, 20)), accMat);
        rim.rotation.x = Math.PI * 0.5;
        rim.position.y = 0.34;
        const torso = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.46, 0.62, 0.24)), priMat);
        torso.position.y = 1.24;
        const legs = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.36, 0.62, 0.2)), darkMat);
        legs.position.y = 0.65;
        const head = new THREE.Mesh(tGeo(new THREE.SphereGeometry(0.18, 10, 8)), accMat);
        head.position.y = 1.72;
        fg.add(podium, rim, torso, legs, head);
        break;
      }
      case 'reward_kiosk':
      case 'boarding_desk': {
        const desk = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width, 0.96, p.depth)), priMat);
        desk.position.y = 0.48;
        const trim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width + 0.08, 0.1, p.depth + 0.08)), accMat);
        trim.position.y = 0.96;
        const screenColor = p.kind === 'boarding_desk' ? 0x0284c7 : 0x0ea5e9;
        const screenEmissive = p.kind === 'boarding_desk' ? 0x38bdf8 : 0x38bdf8;
        const screen = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width * 0.72, 1.05, 0.14)),
          tMat(new THREE.MeshStandardMaterial({ color: screenColor, emissive: screenEmissive, emissiveIntensity: 0.78, roughness: 0.18 })),
        );
        screen.position.set(0, 1.68, -p.depth * 0.18);
        const halo = new THREE.Mesh(tGeo(new THREE.BoxGeometry(p.width * 0.76, 0.14, 0.24)), accMat);
        halo.position.set(0, 2.26, -p.depth * 0.18);
        fg.add(desk, trim, screen, halo);
        break;
      }
      case 'parked_car': {
        // Parking bay white/amber stall border lines painted on garage concrete
        const stripeMat = getFurMat(p.accentColor ?? 0xfacc15, 0.55, 0.05);
        const stallW = p.width + 0.55;
        const stallD = p.depth + 0.55;
        const sideLineGeo = tGeo(new THREE.BoxGeometry(0.08, 0.018, stallD));
        const lineL = new THREE.Mesh(sideLineGeo, stripeMat);
        lineL.position.set(-stallW * 0.5, 0.01, 0);
        const lineR = new THREE.Mesh(sideLineGeo, stripeMat);
        lineR.position.set(stallW * 0.5, 0.01, 0);
        const endLine = new THREE.Mesh(tGeo(new THREE.BoxGeometry(stallW, 0.018, 0.08)), stripeMat);
        endLine.position.set(0, 0.01, -stallD * 0.5);

        // Lower car body + sculpted cabin greenhouse
        const bodyColorMat = getFurMat(p.primaryColor, 0.28, 0.58);
        const glassRoofMat = tMat(
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.45 }),
        );
        const tireMat = getFurMat(0x111827, 0.88, 0.05);
        const rimMat = getFurMat(0xcbd5e1, 0.28, 0.78);
        const headLightMat = tMat(
          new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 0.9 }),
        );
        const tailLightMat = tMat(
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.85 }),
        );

        const chassis = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width * 0.92, p.height * 0.44, p.depth * 0.94)),
          bodyColorMat,
        );
        chassis.position.y = p.height * 0.34;
        chassis.castShadow = enableShadows;

        const cabin = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width * 0.8, p.height * 0.36, p.depth * 0.52)),
          glassRoofMat,
        );
        cabin.position.set(0, p.height * 0.72, -p.depth * 0.04);

        const roofCap = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(p.width * 0.76, 0.06, p.depth * 0.46)),
          bodyColorMat,
        );
        roofCap.position.set(0, p.height * 0.9, -p.depth * 0.04);

        const wheelGeo = tGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12));
        wheelGeo.rotateZ(Math.PI * 0.5);
        const hubGeo = tGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 10));
        hubGeo.rotateZ(Math.PI * 0.5);
        for (const wx of [-p.width * 0.44, p.width * 0.44]) {
          for (const wz of [-p.depth * 0.3, p.depth * 0.3]) {
            const wh = new THREE.Mesh(wheelGeo, tireMat);
            wh.position.set(wx, 0.28, wz);
            const hub = new THREE.Mesh(hubGeo, rimMat);
            hub.position.set(wx, 0.28, wz);
            fg.add(wh, hub);
          }
        }

        const lampGeo = tGeo(new THREE.BoxGeometry(0.28, 0.12, 0.06));
        for (const lx of [-p.width * 0.32, p.width * 0.32]) {
          const hl = new THREE.Mesh(lampGeo, headLightMat);
          hl.position.set(lx, p.height * 0.38, p.depth * 0.47);
          const tl = new THREE.Mesh(lampGeo, tailLightMat);
          tl.position.set(lx, p.height * 0.38, -p.depth * 0.47);
          fg.add(hl, tl);
        }

        fg.add(lineL, lineR, endLine, chassis, cabin, roofCap);
        break;
      }
    }

    fgHost.add(fg);
  };

  blueprint.furniture.forEach(buildFurniture);

  const orderedFloorsForCull = floorBaseY.map((fb) => fb.floorNumber);
  const syncVisibleFloorWindow = (currentFloor: number) => {
    const showAll = orderedFloorsForCull.length <= 4;
    const curIdx = orderedFloorsForCull.indexOf(currentFloor);
    for (const [f, fg] of floorGroups.entries()) {
      if (showAll) {
        fg.visible = true;
      } else if (currentFloor < 0 && blueprint.subtype !== 'zoo_oceanarium') {
        // Keep all 3 basement parking floors + vehicle ramps + Floor 1 lobby visible while underground
        fg.visible = f < 0 || f === 1;
      } else if (curIdx >= 0) {
        const fi = orderedFloorsForCull.indexOf(f);
        fg.visible = fi >= 0 && Math.abs(fi - curIdx) <= 1;
      } else {
        fg.visible = Math.abs(f - currentFloor) <= 1;
      }
    }

    // Reassign pooled PointLights around currentFloor (always <= 4 active shader lights)
    const nearbySpecs: InteriorLightSpec[] = [];
    const candidateFloors =
      curIdx >= 0
        ? [
            orderedFloorsForCull[curIdx],
            orderedFloorsForCull[curIdx - 1],
            orderedFloorsForCull[curIdx + 1],
          ].filter((v): v is number => v !== undefined)
        : [currentFloor, currentFloor - 1, currentFloor + 1];
    for (const cf of candidateFloors) {
      const list = lightsByFloor.get(cf);
      if (list) {
        for (const spec of list) {
          nearbySpecs.push(spec);
          if (nearbySpecs.length >= MAX_POOLED_LIGHTS) break;
        }
      }
      if (nearbySpecs.length >= MAX_POOLED_LIGHTS) break;
    }

    for (let i = 0; i < MAX_POOLED_LIGHTS; i++) {
      const pt = lightPool[i];
      const spec = nearbySpecs[i];
      if (spec) {
        pt.position.set(spec.x, spec.y, spec.z);
        pt.color.setHex(spec.color);
        pt.intensity = spec.intensity;
        pt.distance = spec.distance;
      } else {
        pt.intensity = 0;
      }
    }
  };

  const syncElevator = (elevState: ElevatorRuntimeState | null) => {
    if (!elevState) return;
    for (const vis of builtElevators) {
      if (vis.elevatorId !== elevState.elevatorId) continue;
      vis.cabinGroup.position.y = elevState.currentY;
      const slide = elevState.doorProgress * (vis.cabinDoorOffset * 1.9);
      vis.cabinLeftDoor.position.x = -vis.cabinDoorOffset - slide;
      vis.cabinRightDoor.position.x = vis.cabinDoorOffset + slide;

      for (const hd of vis.hoistwayDoors) {
        const isAtThisFloor =
          hd.floorNumber === elevState.currentFloor && !elevState.moving;
        const hSlide = isAtThisFloor
          ? elevState.doorProgress * (hd.doorClosedOffset * 1.9)
          : 0;
        hd.leftDoor.position.x = -hd.doorClosedOffset - hSlide;
        hd.rightDoor.position.x = hd.doorClosedOffset + hSlide;

        const isTarget =
          hd.floorNumber === elevState.targetFloor && elevState.moving;
        if (isAtThisFloor && elevState.doorProgress > 0.3) {
          hd.callPadMat.color.setHex(0x10b981);
          hd.callPadMat.emissive.setHex(0x10b981);
          hd.ledMat.emissive.setHex(0x10b981);
        } else if (isTarget) {
          hd.callPadMat.color.setHex(0xf59e0b);
          hd.callPadMat.emissive.setHex(0xf59e0b);
          hd.ledMat.emissive.setHex(0xf59e0b);
        } else {
          hd.callPadMat.color.setHex(0x38bdf8);
          hd.callPadMat.emissive.setHex(0x38bdf8);
          hd.ledMat.emissive.setHex(0x38bdf8);
        }
      }
    }
  };

  // 6. Zoo Oceanarium 360° Underwater Aquarium Collection & Animated Marine Habitats
  let updateInteriorHook: ((elapsedTime: number) => void) | undefined;
  if (blueprint.subtype === 'zoo_oceanarium') {
    const ocnHost = floorGroups.get(1) ?? alwaysVisibleGroup;
    const tTex = <T extends THREE.Texture>(tx: T): T => {
      texturesToDispose.push(tx);
      return tx;
    };

    const makeCausticSandTex = (): THREE.CanvasTexture | null => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#155e75';
        ctx.fillRect(0, 0, 256, 256);
        const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 130);
        grad.addColorStop(0, '#a5f3fc');
        grad.addColorStop(0.55, '#0e7490');
        grad.addColorStop(1, '#083344');
        ctx.globalAlpha = 0.52;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        ctx.globalAlpha = 0.38;
        ctx.strokeStyle = '#cffafe';
        ctx.lineWidth = 2.5;
        for (let r = 18; r < 256; r += 36) {
          ctx.beginPath();
          for (let x = 0; x <= 256; x += 16) {
            const y = r + Math.sin(x * 0.08 + r) * 9;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.wrapS = THREE.RepeatWrapping;
      tx.wrapT = THREE.RepeatWrapping;
      tx.repeat.set(3, 4);
      return tTex(tx);
    };

    const makeAquariumHeaderTex = (): THREE.CanvasTexture | null => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 768;
      c.height = 144;
      const ctx = c.getContext('2d');
      if (ctx) {
        const bg = ctx.createLinearGradient(0, 0, 768, 0);
        bg.addColorStop(0, '#042f2e');
        bg.addColorStop(0.5, '#0c4a6e');
        bg.addColorStop(1, '#042f2e');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 768, 144);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.strokeRect(6, 6, 756, 132);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 34px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('OSEANARIUM BAWAH LAUT NUSANTARA', 384, 52);
        ctx.fillStyle = '#5eead4';
        ctx.font = 'bold 21px Inter, system-ui, sans-serif';
        ctx.fillText('TEROWONGAN KACA 360°  ·  TERUMBU KARANG & BIOTA LAUT', 384, 102);
      }
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      return tTex(tx);
    };

    const causticTex = makeCausticSandTex();
    const seabedMat = tMat(
      causticTex
        ? new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: causticTex,
            emissive: 0x0891b2,
            emissiveIntensity: 0.25,
            roughness: 0.72,
          })
        : new THREE.MeshStandardMaterial({ color: 0x155e75, roughness: 0.78 }),
    );
    const deepBackdropMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x062d47,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      }),
    );
    const waterVolumeMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    const tunnelAcrylicMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.2,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const archSteelMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.75,
        roughness: 0.28,
      }),
    );
    const neonAquaMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    );

    // 6A. Vaulted 360° Acrylic Tunnel Dome above Floor 1 walkway (x: -3.12..3.12, z: -7.35..4.35, apex y=4.02 < 4.2)
    const domeGeo = tGeo(
      new THREE.CylinderGeometry(3.12, 3.12, 11.7, 16, 1, true, -Math.PI * 0.5, Math.PI),
    );
    const tunnelDome = new THREE.Mesh(domeGeo, tunnelAcrylicMat);
    tunnelDome.rotation.x = Math.PI * 0.5;
    tunnelDome.scale.set(1, 1, 0.405);
    tunnelDome.position.set(0, 2.75, -1.5);
    ocnHost.add(tunnelDome);

    const archRibGeo = tGeo(new THREE.TorusGeometry(3.12, 0.075, 6, 18, Math.PI));
    for (const rz of [-7.2, -4.9, -2.6, -0.3, 2.0, 4.2]) {
      const rib = new THREE.Mesh(archRibGeo, archSteelMat);
      rib.position.set(0, 2.75, rz);
      rib.scale.set(1, 0.405, 1);
      ocnHost.add(rib);
    }

    const railEdgeGeo = tGeo(new THREE.BoxGeometry(0.14, 0.1, 11.75));
    for (const ex of [-3.12, 3.12]) {
      const strip = new THREE.Mesh(railEdgeGeo, neonAquaMat);
      strip.position.set(ex, 2.76, -1.5);
      ocnHost.add(strip);
    }

    // Overhead pelagic water surface tint above tunnel dome (single plane avoids 6-face BoxGeometry overdraw)
    const overTunnelWater = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(6.35, 11.6)),
      waterVolumeMat,
    );
    overTunnelWater.rotation.x = Math.PI * 0.5;
    overTunnelWater.position.set(0, 4.02, -1.5);
    ocnHost.add(overTunnelWater);

    // Illuminated Header Mural on Floor 1 North Gallery Wall
    const headerTex = makeAquariumHeaderTex();
    const headerSign = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(5.8, 1.08)),
      tMat(
        headerTex
          ? new THREE.MeshStandardMaterial({
              map: headerTex,
              emissive: 0xbae6fd,
              emissiveMap: headerTex,
              emissiveIntensity: 0.72,
              roughness: 0.25,
            })
          : new THREE.MeshStandardMaterial({
              color: 0x0c4a6e,
              emissive: 0x38bdf8,
              emissiveIntensity: 0.45,
            }),
      ),
    );
    headerSign.position.set(0, 3.22, -10.22);
    ocnHost.add(headerSign);

    // 6B. West & East Deep Aquarium Tank Volumes, Illuminated Reef Backdrops & Seabeds
    const sandMoundGeo = buildOrganicLatheDome(1.25, 0.34, 1.0, 12, 0.14, tGeo);
    const basaltRockGeo = buildOrganicLatheDome(0.72, 1.15, 0.68, 9, 0.22, tGeo);
    const basaltMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 }));
    const coralMats = [0xf97316, 0xe879f9, 0x2dd4bf, 0xfacc15].map((col) =>
      tMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.22,
          roughness: 0.48,
        }),
      ),
    );
    const coralBranchGeos = [
      buildCurvedTubePart(
        [[0, 0, 0], [0.08, 0.34, 0.04], [0.24, 0.68, -0.05]],
        (t) => 0.09 * (1 - t * 0.62),
        8,
        7,
        tGeo,
      ),
      buildCurvedTubePart(
        [[0, 0, 0], [-0.1, 0.3, 0.08], [-0.22, 0.62, 0.14]],
        (t) => 0.085 * (1 - t * 0.64),
        8,
        7,
        tGeo,
      ),
    ];
    const kelpMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x047857,
        emissiveIntensity: 0.22,
        roughness: 0.55,
      }),
    );
    const kelpGeo = buildCurvedTubePart(
      [
        [0, 0, 0],
        [0.09, 0.72, 0.04],
        [-0.07, 1.48, -0.04],
        [0.05, 2.2, 0.03],
      ],
      (t) => 0.075 * (1 - t * 0.8),
      10,
      6,
      tGeo,
    );

    const kelpBlades: Array<{ mesh: THREE.Object3D; phase: number; floorNum?: number }> = [];
    const buildTankHabitat = (sideSign: -1 | 1, centerX: number, tankW: number) => {
      const seabed = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(tankW, 11.4)), seabedMat);
      seabed.rotation.x = -Math.PI * 0.5;
      seabed.position.set(centerX, 0.05, -1.5);
      ocnHost.add(seabed);

      // Single inner water tint plane facing the walkway (avoids 6-sided transparent BoxGeometry overdraw)
      const waterTintPlane = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(11.3, 4.15)),
        waterVolumeMat,
      );
      waterTintPlane.rotation.y = sideSign === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
      waterTintPlane.position.set(sideSign === -1 ? -3.45 : 3.45, 2.1, -1.5);
      ocnHost.add(waterTintPlane);

      // Glowing Cyan Water Surface Plane around y=5.55 (visible looking from Floor 2 y=4.2 balustrade!)
      const surfaceShimmer = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(tankW - 0.14, 11.25)),
        tMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        ),
      );
      surfaceShimmer.rotation.x = -Math.PI * 0.5;
      surfaceShimmer.position.set(centerX, 5.55, -1.5);
      ocnHost.add(surfaceShimmer);

      // Deep Reef Backdrop Wall Liner along the outer wall
      const backWall = new THREE.Mesh(
        tGeo(new THREE.PlaneGeometry(11.35, 5.8)),
        deepBackdropMat,
      );
      backWall.rotation.y = sideSign === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
      backWall.position.set(sideSign === -1 ? -11.78 : 11.78, 2.95, -1.5);
      ocnHost.add(backWall);

      // Organic sand dunes, basalt outcrops, staghorn corals, and swaying kelp
      for (let i = 0; i < 6; i++) {
        const rx = centerX + Math.sin(i * 2.1 + sideSign) * (tankW * 0.32);
        const rz = -5.8 + i * 1.78;
        const mound = new THREE.Mesh(sandMoundGeo, seabedMat);
        mound.position.set(rx, 0.04, rz);
        mound.scale.set(1 + (i % 2) * 0.35, 0.8 + (i % 3) * 0.2, 1.1);
        ocnHost.add(mound);

        const rock = new THREE.Mesh(basaltRockGeo, basaltMat);
        rock.position.set(rx + sideSign * 0.65, 0.02, rz + 0.35);
        rock.scale.set(0.8 + (i % 3) * 0.25, 0.75 + (i % 2) * 0.45, 0.85);
        rock.rotation.y = i * 1.1;
        ocnHost.add(rock);

        const coral = new THREE.Mesh(coralBranchGeos[i % 2], coralMats[(i + (sideSign > 0 ? 1 : 0)) % coralMats.length]);
        coral.position.set(rx + sideSign * 0.35, 0.22, rz + 0.2);
        coral.rotation.y = i * 0.95;
        coral.scale.setScalar(0.85 + (i % 3) * 0.22);
        ocnHost.add(coral);

        const kelp = new THREE.Mesh(kelpGeo, kelpMat);
        kelp.position.set(centerX + sideSign * 2.3, 0.04, rz - 0.25);
        kelp.rotation.y = i * 0.8;
        kelp.scale.set(1, 0.85 + (i % 3) * 0.28, 1);
        ocnHost.add(kelp);
        kelpBlades.push({ mesh: kelp, phase: i * 0.9 + (sideSign > 0 ? 1.5 : 0), floorNum: 1 });
      }
    };

    buildTankHabitat(-1, -7.5, 8.35);
    buildTankHabitat(1, 7.5, 8.35);

    // Rising Bubble Columns inside both tanks (lightweight unlit material for fast transparent batching)
    const bubbleMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.68,
      }),
    );
    const bubbleGeo = buildOrganicLatheDome(0.065, 1.0, 0.065, 7, 0.05, tGeo);
    const bubbles: Array<{ mesh: THREE.Object3D; baseX: number; baseY: number; baseZ: number; speed: number; phase: number; maxH: number; floorNum?: number }> = [];
    for (let b = 0; b < 24; b++) {
      const side = b % 2 === 0 ? -1 : 1;
      const bx = side * (5.2 + ((b * 1.37) % 4.6));
      const bz = -6.0 + ((b * 1.93) % 8.8);
      const bm = new THREE.Mesh(bubbleGeo, bubbleMat);
      bm.scale.setScalar(0.65 + (b % 4) * 0.24);
      ocnHost.add(bm);
      bubbles.push({
        mesh: bm,
        baseX: bx,
        baseY: 0.25,
        baseZ: bz,
        speed: 0.72 + (b % 5) * 0.14,
        phase: b * 0.63,
        maxH: 4.9,
        floorNum: 1,
      });
    }

    // 6C. Spawn Sculpted Animated Marine Creatures via createMarineRigFactory
    const ocnMarineFactory = createMarineRigFactory(tGeo, tMat, tTex, false);
    interface IndoorSwimmer extends SculptedMarineRig {
      cx: number;
      cz: number;
      rx: number;
      rz: number;
      baseY: number;
      speed: number;
      phase: number;
      bobAmp: number;
      floorNum?: number;
    }
    const swimmers: IndoorSwimmer[] = [];
    const spawnIndoor = (
      species: MarineSpecies,
      cx: number,
      cz: number,
      rx: number,
      rz: number,
      baseY: number,
      speed: number,
      phase: number,
      bobAmp: number,
      scale = 0.76,
      variant = 0,
      hostGroup: THREE.Group = ocnHost,
      floorNum?: number,
    ) => {
      const rig = ocnMarineFactory.createRig(species, variant);
      rig.root.scale.setScalar(scale);
      hostGroup.add(rig.root);
      swimmers.push({
        ...rig,
        cx,
        cz,
        rx,
        rz,
        baseY,
        speed,
        phase,
        bobAmp,
        floorNum,
      });
    };

    // West Aquarium Tank (-11.3..-3.6, z: -6.8..3.8)
    spawnIndoor('dolphin', -7.5, -1.5, 2.5, 4.1, 2.6, 0.55, 0.0, 0.25, 0.72, 0, ocnHost, 1);
    spawnIndoor('dolphin', -7.5, -1.5, 2.3, 3.8, 4.15, 0.52, 2.2, 0.28, 0.72, 0, ocnHost, 1);
    spawnIndoor('manta_ray', -7.6, -1.6, 2.4, 3.6, 3.35, -0.42, 1.1, 0.18, 0.74, 0, ocnHost, 1);
    spawnIndoor('turtle', -7.3, -1.4, 2.1, 3.2, 1.65, 0.36, 0.4, 0.12, 0.72, 0, ocnHost, 1);
    spawnIndoor('turtle', -7.7, -1.7, 1.9, 2.9, 2.3, -0.32, 3.4, 0.12, 0.68, 0, ocnHost, 1);
    spawnIndoor('jellyfish', -9.4, -3.5, 0.45, 0.45, 2.2, 0.28, 0.2, 0.22, 0.72, 0, ocnHost, 1);
    spawnIndoor('jellyfish', -5.4, 1.4, 0.45, 0.45, 3.5, 0.24, 1.7, 0.22, 0.7, 1, ocnHost, 1);
    spawnIndoor('jellyfish', -8.8, 2.2, 0.45, 0.45, 4.3, 0.26, 2.8, 0.2, 0.68, 2, ocnHost, 1);
    spawnIndoor('reef_fish', -6.8, -1.2, 2.1, 3.4, 1.35, 0.92, 0.1, 0.14, 1.05, 0, ocnHost, 1);
    spawnIndoor('reef_fish', -6.8, -1.2, 2.1, 3.4, 1.65, 0.92, 0.55, 0.14, 0.95, 1, ocnHost, 1);
    spawnIndoor('reef_fish', -7.8, -1.8, 1.9, 2.8, 3.05, -0.86, 1.9, 0.16, 1.0, 2, ocnHost, 1);

    // East Aquarium Tank (3.6..11.3, z: -6.8..3.8)
    spawnIndoor('shark', 7.5, -1.5, 2.4, 4.0, 2.45, -0.5, 0.3, 0.16, 0.72, 0, ocnHost, 1);
    spawnIndoor('shark', 7.5, -1.5, 2.2, 3.5, 4.1, -0.46, 3.1, 0.16, 0.68, 0, ocnHost, 1);
    spawnIndoor('manta_ray', 7.6, -1.5, 2.3, 3.4, 3.3, 0.4, 1.5, 0.18, 0.74, 0, ocnHost, 1);
    spawnIndoor('dolphin', 7.4, -1.4, 2.1, 3.3, 4.35, 0.54, 0.9, 0.24, 0.7, 0, ocnHost, 1);
    spawnIndoor('turtle', 7.3, -1.6, 1.8, 2.7, 1.55, 0.34, 2.1, 0.12, 0.72, 0, ocnHost, 1);
    spawnIndoor('jellyfish', 9.2, -3.2, 0.45, 0.45, 2.4, 0.26, 0.6, 0.22, 0.7, 2, ocnHost, 1);
    spawnIndoor('jellyfish', 5.4, 1.6, 0.45, 0.45, 3.8, 0.25, 2.3, 0.22, 0.7, 0, ocnHost, 1);
    spawnIndoor('reef_fish', 7.1, -1.5, 2.0, 3.1, 1.35, -0.88, 0.4, 0.14, 1.05, 3, ocnHost, 1);
    spawnIndoor('reef_fish', 7.1, -1.5, 2.0, 3.1, 1.75, -0.88, 0.9, 0.14, 0.95, 1, ocnHost, 1);

    // Overhead 360° Tunnel Swimmers gliding right above the curved acrylic ceiling (y=3.55..3.9)
    spawnIndoor('turtle', 0, -1.5, 1.45, 3.6, 3.72, 0.32, 1.2, 0.06, 0.44, 0, ocnHost, 1);
    spawnIndoor('reef_fish', 0, -1.5, 1.6, 3.8, 3.62, 0.78, 0.0, 0.07, 0.85, 0, ocnHost, 1);
    spawnIndoor('reef_fish', 0, -1.5, 1.6, 3.8, 3.68, 0.78, 0.45, 0.07, 0.82, 2, ocnHost, 1);
    spawnIndoor('reef_fish', 0, -1.5, 1.35, 3.2, 3.76, -0.74, 2.1, 0.07, 0.82, 1, ocnHost, 1);

    // 6D. Build 10 Subterranean Seabed Exhibition Floors (B1..B10) with Global Marine Biomes
    const makeZoneBannerTex = (title: string, subtitle: string, depthLabel: string, accentHex: string): THREE.CanvasTexture | null => {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 96;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#071426';
        ctx.fillRect(0, 0, 512, 96);
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 4, 504, 88);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 20px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${title}  (${depthLabel})`, 256, 34);
        ctx.fillStyle = accentHex;
        ctx.font = 'bold 14px Inter, system-ui, sans-serif';
        ctx.fillText(subtitle, 256, 68);
      }
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      return tTex(tx);
    };

    const deepWaterTintGeo = tGeo(new THREE.PlaneGeometry(14.0, 3.55));
    const deepFloorPlaneGeo = tGeo(new THREE.PlaneGeometry(7.25, 14.1));
    const deepBackWallGeo = tGeo(new THREE.PlaneGeometry(14.1, 3.6));
    const bannerGeo = tGeo(new THREE.PlaneGeometry(6.8, 1.15));
    const iceShelfMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.22 }));
    const hydrothermalGlowMat = tMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf97316, emissiveIntensity: 0.62, roughness: 0.68 }));
    const bioCoralMat = tMat(new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x22d3ee, emissiveIntensity: 0.55, roughness: 0.35 }));

    for (const spec of OCEANARIUM_SEABED_FLOORS) {
      const fHost = floorGroups.get(spec.floorNumber) ?? alwaysVisibleGroup;
      const d = Math.abs(spec.floorNumber);
      const fy = Number((spec.floorNumber * 3.8).toFixed(2));

      const zoneBannerTex = makeZoneBannerTex(spec.title, spec.subtitle, spec.depthLabel, spec.accentHex);
      const bannerMesh = new THREE.Mesh(
        bannerGeo,
        tMat(
          zoneBannerTex
            ? new THREE.MeshStandardMaterial({
                map: zoneBannerTex,
                emissive: 0xbae6fd,
                emissiveMap: zoneBannerTex,
                emissiveIntensity: 0.7,
                roughness: 0.28,
              })
            : new THREE.MeshStandardMaterial({
                color: spec.backdropColor,
                emissive: spec.emissiveColor,
                emissiveIntensity: 0.45,
              }),
        ),
      );
      bannerMesh.position.set(0, fy + 2.86, -10.22);
      fHost.add(bannerMesh);

      const zoneWaterMat = tMat(
        new THREE.MeshBasicMaterial({
          color: spec.waterColor,
          transparent: true,
          opacity: d >= 8 ? 0.22 : 0.16,
          depthWrite: false,
        }),
      );
      const zoneBackMat = tMat(
        new THREE.MeshStandardMaterial({
          color: spec.backdropColor,
          emissive: spec.emissiveColor,
          emissiveIntensity: 0.52,
          roughness: 0.4,
        }),
      );

      for (const sideSign of [-1, 1] as const) {
        const tankCenterX = sideSign * 8.2;
        const tankCenterZ = -3.05;

        const floorPlane = new THREE.Mesh(deepFloorPlaneGeo, d <= 3 ? seabedMat : zoneBackMat);
        floorPlane.rotation.x = -Math.PI * 0.5;
        floorPlane.position.set(tankCenterX, fy + 0.05, tankCenterZ);
        fHost.add(floorPlane);

        const wTint = new THREE.Mesh(deepWaterTintGeo, zoneWaterMat);
        wTint.rotation.y = sideSign === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
        wTint.position.set(sideSign === -1 ? -4.58 : 4.58, fy + 1.84, tankCenterZ);
        fHost.add(wTint);

        const bWall = new THREE.Mesh(deepBackWallGeo, zoneBackMat);
        bWall.rotation.y = sideSign === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
        bWall.position.set(sideSign === -1 ? -11.78 : 11.78, fy + 1.86, tankCenterZ);
        fHost.add(bWall);

        // Biome seabed structures
        for (let k = 0; k < 4; k++) {
          const rx = tankCenterX + Math.sin(k * 2.1 + sideSign + d) * 1.9;
          const rz = -8.2 + k * 3.3;

          if (spec.biome === 'arctic') {
            const ice = new THREE.Mesh(basaltRockGeo, iceShelfMat);
            ice.position.set(rx, fy + 0.05, rz);
            ice.scale.set(1.15, 0.8 + (k % 2) * 0.55, 1.0);
            ice.rotation.y = k * 1.2;
            fHost.add(ice);
          } else {
            const rockMat =
              spec.biome === 'hadal'
                ? hydrothermalGlowMat
                : d >= 7
                  ? bioCoralMat
                  : basaltMat;
            const rock = new THREE.Mesh(basaltRockGeo, rockMat);
            rock.position.set(rx, fy + 0.04, rz);
            rock.scale.set(0.82, 0.72 + (k % 3) * 0.32, 0.82);
            rock.rotation.y = k * 1.05;
            fHost.add(rock);
          }

          if (spec.biome === 'coral' || spec.biome === 'lagoon' || spec.biome === 'twilight') {
            const coral = new THREE.Mesh(
              coralBranchGeos[k % 2],
              spec.biome === 'twilight' ? bioCoralMat : coralMats[(k + d) % coralMats.length],
            );
            coral.position.set(rx + sideSign * 0.35, fy + 0.24, rz + 0.35);
            coral.rotation.y = k * 0.9;
            fHost.add(coral);
          }

          if (spec.biome === 'kelp' || spec.biome === 'pelagic') {
            const kelp = new THREE.Mesh(kelpGeo, kelpMat);
            kelp.position.set(tankCenterX + sideSign * 2.1, fy + 0.04, rz - 0.3);
            kelp.scale.set(1, 0.9 + (k % 2) * 0.25, 1);
            fHost.add(kelp);
            kelpBlades.push({ mesh: kelp, phase: k * 0.85 + d, floorNum: spec.floorNumber });
          }
        }

        // 3 rising bubbles per tank side per floor
        for (let b = 0; b < 3; b++) {
          const bx = tankCenterX + (b - 1) * 1.6;
          const bz = -6.8 + b * 3.6 + (sideSign > 0 ? 0.6 : 0);
          const bm = new THREE.Mesh(bubbleGeo, bubbleMat);
          bm.scale.setScalar(0.65 + b * 0.2);
          fHost.add(bm);
          bubbles.push({
            mesh: bm,
            baseX: bx,
            baseY: fy + 0.24,
            baseZ: bz,
            speed: 0.65 + ((b + d) % 4) * 0.14,
            phase: d * 0.7 + b * 0.9,
            maxH: 3.15,
            floorNum: spec.floorNumber,
          });
        }

        // Spawn sculpted animated species assigned to West/East tanks for this depth
        const speciesList = sideSign === -1 ? spec.westSpecies : spec.eastSpecies;
        speciesList.forEach((entry, idx) => {
          const laneY = fy + 0.95 + ((idx % 3) * 0.68);
          const dir = (idx + d) % 2 === 0 ? 1 : -1;
          const spd =
            entry.species === 'jellyfish'
              ? 0.24
              : entry.species === 'whale' || entry.species === 'sunfish'
                ? 0.3
                : entry.species === 'reef_fish' || entry.species === 'seahorse'
                  ? 0.65
                  : 0.44;
          spawnIndoor(
            entry.species,
            tankCenterX,
            tankCenterZ,
            entry.species === 'jellyfish' || entry.species === 'seahorse' ? 1.2 : 2.1,
            entry.species === 'jellyfish' || entry.species === 'seahorse' ? 2.4 : 4.85,
            laneY,
            spd * dir,
            idx * 1.45 + d * 0.6,
            entry.species === 'jellyfish' ? 0.2 : 0.14,
            entry.scale ?? 0.74,
            entry.variant ?? 0,
            fHost,
            spec.floorNumber,
          );
        });
      }
    }

    const stepOceanarium = (t: number) => {
      if (causticTex) {
        causticTex.offset.x = (t * 0.025) % 1;
        causticTex.offset.y = (t * 0.018) % 1;
      }
      for (let i = 0; i < kelpBlades.length; i++) {
        const kb = kelpBlades[i];
        if (kb.floorNum !== undefined) {
          const host = floorGroups.get(kb.floorNum);
          if (host && !host.visible) continue;
        }
        kb.mesh.rotation.z = Math.sin(t * 1.6 + kb.phase) * 0.16;
      }
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        if (b.floorNum !== undefined) {
          const host = floorGroups.get(b.floorNum);
          if (host && !host.visible) continue;
        }
        const rise = (t * b.speed + b.phase) % b.maxH;
        b.mesh.position.set(
          b.baseX + Math.sin(t * 2.4 + b.phase) * 0.12,
          b.baseY + rise,
          b.baseZ + Math.cos(t * 2.1 + b.phase) * 0.1,
        );
      }
      for (let i = 0; i < swimmers.length; i++) {
        const s = swimmers[i];
        if (s.floorNum !== undefined) {
          const host = floorGroups.get(s.floorNum);
          if (host && !host.visible) continue;
        }
        animateMarineRig(s, t, s.cx, s.cz, s.rx, s.rz, s.baseY, s.speed, s.phase, s.bobAmp);
      }
    };
    stepOceanarium(0);
    updateInteriorHook = stepOceanarium;
  }

  syncVisibleFloorWindow(1);

  return {
    group,
    doorPivots,
    floorGroups,
    syncVisibleFloorWindow,
    syncDoors: (doors: InteriorDoorState[]) => {
      for (let i = 0; i < doors.length; i++) {
        const d = doors[i];
        const pivot = doorPivots.get(d.id);
        if (pivot) {
          pivot.rotation.y = d.closedYaw + d.openAngle * d.openProgress;
        }
      }
    },
    syncElevator,
    update: updateInteriorHook,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      texturesToDispose.forEach((tx) => tx.dispose());
    },
  };
}
