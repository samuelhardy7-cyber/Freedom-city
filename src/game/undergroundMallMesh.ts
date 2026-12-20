import * as THREE from 'three';
import {
  CHENGDU_MALL_ZONES,
  createInitialMallNpcRuntimes,
  getDeepFloorStores,
  getMallFloorBounds,
  getMallFloorCeilingY,
  getMallFloorIndexAtY,
  getMallFloorY,
  getMallZoneForFloor,
  stepUndergroundMallNpcs,
  UNDERGROUND_MALL_ARCHWAYS,
  UNDERGROUND_MALL_ATRIUM_VOID,
  UNDERGROUND_MALL_BOUNDS,
  UNDERGROUND_MALL_DEEP_BOUNDS,
  UNDERGROUND_MALL_ELEVATOR_LOBBY,
  UNDERGROUND_MALL_ESCALATOR_UP,
  UNDERGROUND_MALL_FLOOR_COUNT,
  UNDERGROUND_MALL_FLOOR_HEIGHT,
  UNDERGROUND_MALL_GATES,
  UNDERGROUND_MALL_INTERFLOOR_ESCALATORS,
  UNDERGROUND_MALL_STORES,
  type MallNpcRuntime,
  type MallStoreSpec,
} from './undergroundMall';

export interface UndergroundMallRig {
  group: THREE.Group;
  update: (
    elapsedTime: number,
    playerY: number,
    dt?: number,
    playerX?: number,
    playerZ?: number,
  ) => void;
  dispose: () => void;
}

interface MallNpcVisual {
  runtime: MallNpcRuntime;
  root: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
}

export function buildUndergroundMallMeshes(maxAnisotropy = 4, enableLights = true): UndergroundMallRig {
  const root = new THREE.Group();
  root.name = 'UndergroundMallNusantara';

  const atriumCoreGroup = new THREE.Group();
  atriumCoreGroup.name = 'UndergroundMallAtriumCore30F';
  const platformKiosksGroup = new THREE.Group();
  platformKiosksGroup.name = 'UndergroundMallPlatformKiosks';
  root.add(atriumCoreGroup, platformKiosksGroup);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T, isColor = true): T => {
    if (isColor) {
      t.colorSpace = THREE.SRGBColorSpace;
    }
    t.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    t.needsUpdate = true;
    textures.push(t);
    return t;
  };

  // =========================================================================
  // 1. PROCEDURAL UHD CANVAS TEXTURES (Shared & Cached across all 30 Floors)
  // =========================================================================
  const createMarbleFloorTexture = (repeatX = 9, repeatZ = 7): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 360; i++) {
      const rx = ((i * 73) % 500) + 6;
      const ry = ((i * 137) % 500) + 6;
      const r = 1 + (i % 3);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(203,189,166,0.42)'
          : i % 2 === 0
            ? 'rgba(148,163,184,0.24)'
            : 'rgba(255,255,255,0.62)';
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(180,162,135,0.34)';
    ctx.lineWidth = 2;
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      ctx.moveTo(0, 60 + v * 95);
      ctx.bezierCurveTo(160, 30 + v * 95, 340, 105 + v * 95, 512, 55 + v * 95);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(168,150,118,0.48)';
    ctx.lineWidth = 3;
    for (let g = 0; g <= 512; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatZ);
    return trackTex(tex, true);
  };

  const signMatCache = new Map<string, THREE.MeshBasicMaterial>();
  const getStoreSignMaterial = (title: string, subtitle: string, accentHex: string): THREE.MeshBasicMaterial => {
    const key = `${title}|${subtitle}|${accentHex}`;
    const existing = signMatCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 14, 128);
    ctx.fillRect(498, 0, 14, 128);
    ctx.fillRect(20, 108, 472, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 31px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 46);

    ctx.fillStyle = accentHex;
    ctx.font = '600 19px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, 256, 84);

    const mat = trackMat(new THREE.MeshBasicMaterial({ map: trackTex(new THREE.CanvasTexture(canvas), true) }));
    signMatCache.set(key, mat);
    return mat;
  };

  const createDirectoryTotemTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, 512, 640);

    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 512, 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAND MALL CHENGDU 30 LANTAI', 256, 42);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('ATRIUM B1–B30 · TERINTEGRASI 7 STASIUN MRT', 256, 76);

    // Schematic EW (Red) & NS (Blue) MRT cross map
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(64, 195);
    ctx.lineTo(448, 195);
    ctx.stroke();

    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(256, 134);
    ctx.lineTo(256, 290);
    ctx.stroke();

    const drawNode = (nx: number, ny: number, code: string, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(nx, ny, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(nx, ny, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(code, nx, ny - 18);
    };
    drawNode(86, 195, 'MRT-JK', '#ef4444');
    drawNode(256, 195, 'ATRIUM B1–B30', '#10b981');
    drawNode(426, 195, 'MRT-EB', '#ef4444');
    drawNode(256, 138, 'MRT-AH', '#3b82f6');
    drawNode(256, 252, 'MRT-GH / MR', '#3b82f6');

    ctx.textAlign = 'left';
    const items = [
      ['B1', 'Hub 7 MRT, Kafe, Butik & Freedom Mall', '#10b981'],
      ['B2–B6', 'Distrik Sutra Chengdu & Mode Global', '#fb7185'],
      ['B7–B12', 'Jalan Kuliner Sichuan & Lampion Emas', '#fb923c'],
      ['B13–B18', 'Distrik Cyber Tech 8K, IMAX & Esports', '#22d3ee'],
      ['B19–B24', 'Taman Bambu, Akuarium & Katedral Buku', '#2dd4bf'],
      ['B25–B30', 'Crystal Ice & Air Terjun Giok B30', '#a78bfa'],
      ['LIFT', 'Lift Ekspres Panoramik 30 Lantai [E]', '#facc15'],
    ];
    items.forEach(([num, label, col], idx) => {
      const y = 345 + idx * 40;
      ctx.fillStyle = col;
      ctx.fillRect(30, y - 16, 78, 24);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(num, 69, y);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, 120, y);
    });

    return trackTex(new THREE.CanvasTexture(canvas), true);
  };

  const createGateSignTexture = (code: string, name: string, lineHex: string, sub: string): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#09111f';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = lineHex;
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillRect(0, 146, 512, 14);

    ctx.fillStyle = lineHex;
    ctx.fillRect(24, 42, 134, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, 91, 66);

    ctx.textAlign = 'left';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(name.replace('Stasiun MRT ', 'MRT '), 176, 62);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(sub, 24, 118);
    return trackTex(new THREE.CanvasTexture(canvas), true);
  };

  const menuMatCache = new Map<string, THREE.MeshBasicMaterial>();
  const getMenuOrScreenMaterial = (
    headline: string,
    bg: string,
    fg: string,
    lines: string[],
  ): THREE.MeshBasicMaterial => {
    const key = `${headline}|${bg}|${fg}|${lines.join(',')}`;
    const existing = menuMatCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, 256, 38);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(headline, 128, 25);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 14px system-ui, sans-serif';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 128, 68 + idx * 28);
    });
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: trackTex(new THREE.CanvasTexture(canvas), true) }));
    menuMatCache.set(key, mat);
    return mat;
  };

  // =========================================================================
  // 2. SHARED PBR MATERIALS (Calibrated roughness/metalness, SwiftShader safe)
  // =========================================================================
  const marbleFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createMarbleFloorTexture(9, 7),
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );
  const deepMarbleFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createMarbleFloorTexture(12, 9),
      color: 0xf8f4ec,
      roughness: 0.25,
      metalness: 0.06,
    }),
  );
  const wallPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xede7dc, roughness: 0.78, metalness: 0.04 }),
  );
  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.18 }),
  );
  const deepSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.58, metalness: 0.2 }),
  );
  const ceilingPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, metalness: 0.02 }),
  );
  const bronzeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc2934b, roughness: 0.32, metalness: 0.25 }),
  );
  const steelTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.22 }),
  );
  const warmWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.65, metalness: 0.04 }),
  );
  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.58, metalness: 0.05 }),
  );
  const bambooMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f6f44, roughness: 0.56, metalness: 0.04 }),
  );
  const crimsonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.12 }),
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      roughness: 0.14,
      metalness: 0.12,
    }),
  );
  const skyGlassFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.26,
      roughness: 0.12,
      metalness: 0.14,
    }),
  );
  const skylightLedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff8eb }));
  const warmGoldLedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  const cyanNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  const emeraldNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }));
  const lanternRedLedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.38,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const aquariumWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.62,
      roughness: 0.1,
      metalness: 0.08,
    }),
  );
  const iceFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      roughness: 0.14,
      metalness: 0.12,
    }),
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, metalness: 0.02 }),
  );
  const planterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6, metalness: 0.05 }),
  );

  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
  const zoneAccentMats = new Map<string, THREE.MeshStandardMaterial>();
  const zoneLedMats = new Map<string, THREE.MeshBasicMaterial>();
  for (const z of CHENGDU_MALL_ZONES) {
    zoneAccentMats.set(
      z.id,
      trackMat(new THREE.MeshStandardMaterial({ color: z.accentColor, roughness: 0.35, metalness: 0.18 })),
    );
    zoneLedMats.set(z.id, trackMat(new THREE.MeshBasicMaterial({ color: z.lanternColor })));
  }

  // =========================================================================
  // 3. MONUMENTAL 30-FLOOR CHENGDU ATRIUM CORE (InstancedMesh, visible all floors!)
  // =========================================================================
  const V = UNDERGROUND_MALL_ATRIUM_VOID;
  const voidW = V.maxX - V.minX; // 10.0m
  const voidD = V.maxZ - V.minZ; // 6.15m
  const voidCx = (V.minX + V.maxX) * 0.5; // +0.4
  const voidCz = (V.minZ + V.maxZ) * 0.5; // -2.325
  const topY = getMallFloorY(1);
  const bottomY = getMallFloorY(UNDERGROUND_MALL_FLOOR_COUNT);
  const shaftHeight = topY - bottomY + 4.2;
  const shaftMidY = (topY + bottomY) * 0.5;

  // 4 Full-Height 115m Bronze/Bamboo Mega-Columns framing the Chengdu Atrium
  for (const [cx, cz] of [
    [V.minX, V.minZ],
    [V.maxX, V.minZ],
    [V.minX, V.maxZ],
    [V.maxX, V.maxZ],
  ] as Array<[number, number]>) {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.28, shaftHeight, 10)),
      bronzeTrimMat,
    );
    col.position.set(cx, shaftMidY, cz);
    atriumCoreGroup.add(col);
  }

  // 29 Instanced Tiered Chengdu Balcony Fascia Rings + Golden Under-Glow LEDs + Glass Balustrades
  const tierCount = UNDERGROUND_MALL_FLOOR_COUNT - 1; // B2..B30 (29 lower rings)
  const fasciaN = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(voidW + 0.5, 0.42, 0.28)), bronzeTrimMat, tierCount);
  const fasciaS = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(voidW + 0.5, 0.42, 0.28)), bronzeTrimMat, tierCount);
  const fasciaW = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(0.28, 0.42, voidD + 0.5)), bronzeTrimMat, tierCount);
  const fasciaE = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(0.28, 0.42, voidD + 0.5)), bronzeTrimMat, tierCount);
  const ledN = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(voidW, 0.09, 0.14)), warmGoldLedMat, tierCount);
  const ledS = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(voidW, 0.09, 0.14)), warmGoldLedMat, tierCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < tierCount; i++) {
    const floorNum = i + 2; // B2..B30
    const fy = getMallFloorY(floorNum);
    dummy.position.set(voidCx, fy - 0.16, V.minZ);
    dummy.updateMatrix();
    fasciaN.setMatrixAt(i, dummy.matrix);

    dummy.position.set(voidCx, fy - 0.16, V.maxZ);
    dummy.updateMatrix();
    fasciaS.setMatrixAt(i, dummy.matrix);

    dummy.position.set(V.minX, fy - 0.16, voidCz);
    dummy.updateMatrix();
    fasciaW.setMatrixAt(i, dummy.matrix);

    dummy.position.set(V.maxX, fy - 0.16, voidCz);
    dummy.updateMatrix();
    fasciaE.setMatrixAt(i, dummy.matrix);

    dummy.position.set(voidCx, fy - 0.39, V.minZ + 0.08);
    dummy.updateMatrix();
    ledN.setMatrixAt(i, dummy.matrix);

    dummy.position.set(voidCx, fy - 0.39, V.maxZ - 0.08);
    dummy.updateMatrix();
    ledS.setMatrixAt(i, dummy.matrix);
  }
  [fasciaN, fasciaS, fasciaW, fasciaE, ledN, ledS].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    atriumCoreGroup.add(inst);
  });

  // Central 110m Chengdu Jade Water & Light Cascade Spine + Floating Lantern Halo Rings
  const waterColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.32, shaftHeight - 4.0, 10)),
    fountainWaterMat,
  );
  waterColumn.position.set(voidCx, shaftMidY - 1.2, voidCz);
  const lightCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, shaftHeight - 4.0, 8)),
    cyanNeonMat,
  );
  lightCore.position.set(voidCx, shaftMidY - 1.2, voidCz);
  atriumCoreGroup.add(waterColumn, lightCore);

  // Floating Illuminated Chengdu Lantern Halo Rings every 3 floors (10 rings = 1 InstancedMesh)
  const haloRingCount = 10;
  const haloInst = new THREE.InstancedMesh(
    trackGeo(new THREE.TorusGeometry(1.55, 0.06, 6, 20)),
    warmGoldLedMat,
    haloRingCount,
  );
  const rotMat = new THREE.Matrix4().makeRotationX(Math.PI * 0.5);
  for (let i = 0; i < haloRingCount; i++) {
    const fl = 2 + i * 3;
    dummy.position.set(voidCx, getMallFloorY(fl) + 1.8, voidCz);
    dummy.rotation.set(Math.PI * 0.5, 0, 0);
    dummy.updateMatrix();
    haloInst.setMatrixAt(i, dummy.matrix);
  }
  void rotMat;
  haloInst.instanceMatrix.needsUpdate = true;
  atriumCoreGroup.add(haloInst);

  // =========================================================================
  // 4. TWIN 30-FLOOR PANORAMIC GLASS EXPRESS ELEVATOR SHAFT + ANIMATED CABS
  // =========================================================================
  const EL = UNDERGROUND_MALL_ELEVATOR_LOBBY;
  const elCx = (EL.shaftMinX + EL.shaftMaxX) * 0.5; // 6.1
  const elCz = (EL.shaftMinZ + EL.shaftMaxZ) * 0.5; // -2.2
  const elW = EL.shaftMaxX - EL.shaftMinX; // 1.5
  const elD = EL.shaftMaxZ - EL.shaftMinZ; // 2.9

  for (const sx of [EL.shaftMinX + 0.06, EL.shaftMaxX - 0.06]) {
    for (const sz of [EL.shaftMinZ + 0.06, EL.shaftMaxZ - 0.06]) {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, shaftHeight, 0.11)),
        steelTrimMat,
      );
      rail.position.set(sx, shaftMidY, sz);
      atriumCoreGroup.add(rail);
    }
  }
  const shaftGlassWest = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(elD - 0.15, shaftHeight - 1.0)),
    glassMat,
  );
  shaftGlassWest.position.set(EL.shaftMinX + 0.05, shaftMidY, elCz);
  shaftGlassWest.rotation.y = -Math.PI * 0.5;
  atriumCoreGroup.add(shaftGlassWest);

  interface AnimatedMallElevatorCab {
    cab: THREE.Group;
    phaseOffset: number;
    periodSec: number;
  }
  const mallElevatorCabs: AnimatedMallElevatorCab[] = [];
  for (const [cabIdx, czOffset] of [
    [0, -0.68],
    [1, 0.68],
  ] as Array<[number, number]>) {
    const cab = new THREE.Group();
    cab.position.set(elCx, bottomY, elCz + czOffset);
    const cabFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elW - 0.24, 0.14, 1.18)), bronzeTrimMat);
    cabFloor.position.y = 0.07;
    const cabGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elW - 0.28, 2.2, 1.12)), glassMat);
    cabGlass.position.y = 1.24;
    const cabCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(elW - 0.2, 0.16, 1.22)), warmGoldLedMat);
    cabCrown.position.y = 2.4;
    cab.add(cabFloor, cabGlass, cabCrown);
    atriumCoreGroup.add(cab);
    mallElevatorCabs.push({
      cab,
      phaseOffset: cabIdx * 13.0,
      periodSec: 26.0,
    });
  }

  // =========================================================================
  // 5. FLOOR-BY-FLOOR GROUPS (B1..B30) WITH WINDOWED VISIBILITY CULLING
  // =========================================================================
  const floorGroups: THREE.Group[] = [];
  const npcRuntimes = createInitialMallNpcRuntimes();
  const npcsByFloor = new Map<number, MallNpcVisual[]>();

  // Shared NPC Visual Builder with articulated arms & legs
  const buildMallNpcVisual = (runtime: MallNpcRuntime, parent: THREE.Group): MallNpcVisual => {
    const spec = runtime.spec;
    const g = new THREE.Group();
    g.position.set(runtime.x, runtime.y, runtime.z);
    g.rotation.y = runtime.yaw;

    const shirtM = trackMat(new THREE.MeshStandardMaterial({ color: spec.shirtColor, roughness: 0.68 }));
    const pantsM = trackMat(new THREE.MeshStandardMaterial({ color: spec.skirtOrPantsColor, roughness: 0.74 }));
    const hairM = trackMat(new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.6 }));

    const legL = new THREE.Group();
    legL.position.set(-0.09, 0.72, 0);
    const shoeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.2)), shoeMat);
    shoeL.position.set(0, -0.68, 0.02);
    const limbLegL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.05, 0.64, 8)), pantsM);
    limbLegL.position.set(0, -0.34, 0);
    legL.add(shoeL, limbLegL);

    const legR = new THREE.Group();
    legR.position.set(0.09, 0.72, 0);
    const shoeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.2)), shoeMat);
    shoeR.position.set(0, -0.68, 0.02);
    const limbLegR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.05, 0.64, 8)), pantsM);
    limbLegR.position.set(0, -0.34, 0);
    legR.add(shoeR, limbLegR);
    g.add(legL, legR);

    if (spec.isFemale) {
      const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.21, 0.34, 10)), pantsM);
      skirt.position.set(0, 0.74, 0);
      const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.13, 0.44, 10)), shirtM);
      torso.position.set(0, 1.09, 0);
      g.add(skirt, torso);
    } else {
      const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.5, 0.2)), shirtM);
      torso.position.set(0, 1.01, 0);
      g.add(torso);
    }

    const armL = new THREE.Group();
    armL.position.set(-0.23, 1.24, 0);
    const limbArmL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.04, 0.44, 8)), shirtM);
    limbArmL.position.set(0, -0.22, 0);
    const handL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 6)), skinMat);
    handL.position.set(0, -0.45, 0);
    armL.add(limbArmL, handL);

    const armR = new THREE.Group();
    armR.position.set(0.23, 1.24, 0);
    const limbArmR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.04, 0.44, 8)), shirtM);
    limbArmR.position.set(0, -0.22, 0);
    const handR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 6)), skinMat);
    handR.position.set(0, -0.45, 0);
    armR.add(limbArmR, handR);
    g.add(armL, armR);

    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.09, 8)), skinMat);
    neck.position.set(0, 1.33, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 10, 8)), skinMat);
    head.position.set(0, 1.46, 0);
    const hair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairM,
    );
    hair.position.set(0, 1.47, -0.01);
    g.add(neck, head, hair);

    if (spec.isFemale) {
      const ponytail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.24, 8)), hairM);
      ponytail.position.set(0, 1.38, -0.14);
      ponytail.rotation.x = 0.28;
      g.add(ponytail);
    }

    parent.add(g);
    return { runtime, root: g, legL, legR, armL, armR };
  };

  interface MallLobbyDoorVisual {
    floorNumber: number;
    leftDoor: THREE.Mesh;
    rightDoor: THREE.Mesh;
    closedOffset: number;
    sensorMat: THREE.MeshStandardMaterial;
    holdTimer: number;
    openProgress: number;
  }
  const mallLobbyDoors: MallLobbyDoorVisual[] = [];

  // Helper to construct Elevator Lobby Portal with automatic infrared door sensor on every floor (B1..B30)
  const buildElevatorLobbySign = (parent: THREE.Group, floorNumber: number, floorY: number, accentHex: string) => {
    const lg = new THREE.Group();
    lg.position.set(EL.shaftMaxX + 0.04, floorY, EL.z);
    const arch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.75, 2.75)), darkSlateMat);
    arch.position.set(0, 1.38, 0);
    const leafZ = 1.07;
    const closedOffset = leafZ * 0.5;
    const leftDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.2, leafZ)), glassMat);
    leftDoor.position.set(0.03, 1.1, -closedOffset);
    const rightDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.2, leafZ)), glassMat);
    rightDoor.position.set(0.03, 1.1, closedOffset);
    const sensorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
      }),
    );
    const sensorBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.06, 1.95)), sensorMat);
    sensorBar.position.set(0.1, 2.26, 0);
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.03, 1.9)), warmGoldLedMat);
    pad.position.set(0.75, 0.015, 0);
    const signMat = getStoreSignMaterial(
      `LIFT EKSPRES · B${floorNumber}`,
      'Sensor Otomatis · [E] Pilih Lantai',
      accentHex,
    );
    const signPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.35, 0.56)), signMat);
    signPlane.position.set(0.11, 2.55, 0);
    signPlane.rotation.y = Math.PI * 0.5;
    lg.add(arch, leftDoor, rightDoor, sensorBar, pad, signPlane);
    parent.add(lg);
    mallLobbyDoors.push({
      floorNumber,
      leftDoor,
      rightDoor,
      closedOffset,
      sensorMat,
      holdTimer: 0,
      openProgress: 0,
    });
  };

  // Helper to construct sloped Escalator Ramp connecting floor upper -> upper+1
  const buildInterFloorEscalator = (parent: THREE.Group, upperFloor: number) => {
    const spec = UNDERGROUND_MALL_INTERFLOOR_ESCALATORS[upperFloor - 1];
    if (!spec) return;
    const midX = (spec.topX + spec.bottomX) * 0.5;
    const midY = (spec.topY + spec.bottomY) * 0.5;
    const midZ = (spec.minZ + spec.maxZ) * 0.5;
    const dx = spec.bottomX - spec.topX; // +-5.2m
    const dy = spec.bottomY - spec.topY; // -3.8m
    const len = Math.hypot(dx, dy);
    const pitch = Math.atan2(dy, Math.abs(dx)); // negative downward angle
    const escDir = dx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    const eg = new THREE.Group();
    eg.position.set(midX, midY, midZ);
    eg.rotation.y = escDir;

    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.24, len)), darkSlateMat);
    beam.rotation.x = -pitch;
    const tread = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.05, len - 0.1)), bronzeTrimMat);
    tread.position.y = 0.14;
    tread.rotation.x = -pitch;
    const glassL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.72, len)), glassMat);
    glassL.position.set(-0.36, 0.45, 0);
    glassL.rotation.x = -pitch;
    const glassR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.72, len)), glassMat);
    glassR.position.set(0.36, 0.45, 0);
    glassR.rotation.x = -pitch;
    eg.add(beam, tread, glassL, glassR);

    // Top & bottom glowing entry strips on floor
    const signTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.03, 0.42)),
      emeraldNeonMat,
    );
    signTop.position.set(spec.topX, spec.topY + 0.02, midZ);
    const signBot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.03, 0.42)),
      cyanNeonMat,
    );
    signBot.position.set(spec.bottomX, spec.bottomY + 0.02, midZ);

    parent.add(eg, signTop, signBot);
  };

  // Shared Storefront Furnishing Builder (works for B1 AND all deep B2..B30 stores!)
  const buildStore = (parent: THREE.Group, st: MallStoreSpec, floorY: number, ceilingY: number) => {
    const sg = new THREE.Group();
    const sw = st.maxX - st.minX;
    const sd = st.maxZ - st.minZ;
    const scx = (st.minX + st.maxX) * 0.5;
    const scz = (st.minZ + st.maxZ) * 0.5;
    const wallH = ceilingY - floorY;
    const zoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: st.accentColor, roughness: 0.35, metalness: 0.18 }),
    );
    const signMat = getStoreSignMaterial(st.name, st.subtitle, st.accentHex);

    const shopFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, 0.03, sd)), darkSlateMat);
    shopFloor.position.set(scx, floorY + 0.015, scz);
    sg.add(shopFloor);

    // Fascia signboard facing the open mall promenade
    if (st.facing === 'east' || st.facing === 'west') {
      const fx = st.facing === 'east' ? st.maxX : st.minX;
      const signOffset = st.facing === 'east' ? 0.17 : -0.17;
      const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.68, sd)), darkSlateMat);
      fascia.position.set(fx, ceilingY - 0.38, scz);
      const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(Math.min(sd - 0.3, 5.2), 0.58)), signMat);
      signFace.position.set(fx + signOffset, ceilingY - 0.38, scz);
      signFace.rotation.y = st.facing === 'east' ? Math.PI * 0.5 : -Math.PI * 0.5;
      const trimBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.07, sd)), zoneMat);
      trimBar.position.set(fx, ceilingY - 0.74, scz);
      sg.add(fascia, signFace, trimBar);
    } else {
      const fz = st.facing === 'north' ? st.minZ + 0.22 : st.maxZ - 0.22;
      const signOffset = st.facing === 'north' ? -0.17 : 0.17;
      const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, 0.68, 0.3)), darkSlateMat);
      fascia.position.set(scx, ceilingY - 0.38, fz);
      const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(Math.min(sw - 0.3, 5.6), 0.58)), signMat);
      signFace.position.set(scx, ceilingY - 0.38, fz + signOffset);
      if (st.facing === 'north') signFace.rotation.y = Math.PI;
      const trimBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, 0.07, 0.34)), zoneMat);
      trimBar.position.set(scx, ceilingY - 0.74, fz);
      sg.add(fascia, signFace, trimBar);
    }

    // Category-specific interior props
    if (st.category === 'cafe' || st.category === 'teahouse') {
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.0, 2.8)), walnutMat);
      counter.position.set(scx, floorY + 0.5, scz);
      const menuBoard = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.1, 0.98)),
        getMenuOrScreenMaterial(
          st.category === 'teahouse' ? 'RUMAH TEH CHENGDU' : 'MENU KOPI',
          '#1c1917',
          st.accentHex,
          st.category === 'teahouse'
            ? ['Teh Oolong Giok · 35K', 'Matcha Pandan · 32K', 'Dimsum Hangat · 28K']
            : ['Kopi Gula Aren · 25K', 'Matcha Latte · 32K', 'Croissant Mentega · 22K'],
        ),
      );
      menuBoard.position.set(scx, floorY + 2.05, scz + (st.facing === 'south' ? -0.45 : 0));
      if (st.facing === 'east') menuBoard.rotation.y = Math.PI * 0.5;
      else if (st.facing === 'west') menuBoard.rotation.y = -Math.PI * 0.5;
      else if (st.facing === 'north') menuBoard.rotation.y = Math.PI;
      sg.add(counter, menuBoard);
    } else if (st.category === 'boutique') {
      const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 1.8, 3.0)), walnutMat);
      rack.position.set(scx, floorY + 0.9, scz);
      sg.add(rack);
      [0xf43f5e, 0xfbbf24, 0x38bdf8, 0xa855f7].forEach((col, gi) => {
        const garment = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.4, 0.82, 0.28)),
          trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })),
        );
        garment.position.set(scx + (st.facing === 'west' ? -0.45 : 0.45), floorY + 1.1, scz - 0.9 + gi * 0.6);
        sg.add(garment);
      });
    } else if (st.category === 'hotpot' || st.category === 'foodcourt') {
      const fcCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(sw - 0.8, 3.8), 1.0, 0.95)), warmWoodMat);
      fcCounter.position.set(scx, floorY + 0.5, scz);
      const menuBoard = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.6, 0.95)),
        getMenuOrScreenMaterial(
          st.category === 'hotpot' ? 'SICHUAN HOTPOT' : 'KULINER NUSANTARA',
          '#431407',
          '#fb923c',
          st.category === 'hotpot'
            ? ['Hotpot Mala · 85K', 'Mie Dan-Dan · 42K', 'Teh Krisan · 20K']
            : ['Ramen Kari · 45K', 'Gelato Matcha · 28K', 'Sate Maranggi · 40K'],
        ),
      );
      menuBoard.position.set(scx, floorY + 2.05, scz);
      if (st.facing === 'north') menuBoard.rotation.y = Math.PI;
      else if (st.facing === 'east') menuBoard.rotation.y = Math.PI * 0.5;
      else if (st.facing === 'west') menuBoard.rotation.y = -Math.PI * 0.5;
      sg.add(fcCounter, menuBoard);
      if (st.category === 'hotpot') {
        for (const lz of [-0.95, 0.95]) {
          const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), lanternRedLedMat);
          lantern.position.set(scx, floorY + wallH - 0.85, scz + lz);
          sg.add(lantern);
        }
      }
    } else if (st.category === 'arcade' || st.category === 'cinema' || st.category === 'tech') {
      const scrMat = getMenuOrScreenMaterial(
        st.category === 'cinema' ? 'IMAX 3D CHENGDU' : st.category === 'arcade' ? 'ARCADE MRT' : 'GALERI UHD 8K',
        '#082f49',
        '#22d3ee',
        st.category === 'cinema'
          ? ['LAYAR LASER 4K', 'DOLBY ATMOS', 'TIKET VIP B17']
          : ['CYBER DRIFT 8K', 'LAPTOP PRO X1', 'ESPORTS ARENA'],
      );
      const oledWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.45, 0.16)), darkSlateMat);
      oledWall.position.set(scx, floorY + 1.5, scz);
      const oledScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.55, 1.25)), scrMat);
      oledScreen.position.set(scx, floorY + 1.5, scz + (st.facing === 'north' ? -0.1 : 0.1));
      if (st.facing === 'north') oledScreen.rotation.y = Math.PI;
      else if (st.facing === 'east') oledScreen.rotation.y = Math.PI * 0.5;
      else if (st.facing === 'west') oledScreen.rotation.y = -Math.PI * 0.5;
      sg.add(oledWall, oledScreen);
    } else if (st.category === 'aquarium') {
      const tankFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(sw - 0.6, 3.6), 2.3, 1.2)), darkSlateMat);
      tankFrame.position.set(scx, floorY + 1.15, scz);
      const waterBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(sw - 0.85, 3.3), 1.9, 1.35)), aquariumWaterMat);
      waterBox.position.set(scx, floorY + 1.2, scz);
      const coral = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.4, 0)), warmGoldLedMat);
      coral.position.set(scx, floorY + 0.65, scz);
      sg.add(tankFrame, waterBox, coral);
    } else if (st.category === 'bookstore') {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(sw - 0.8, 4.8), 2.4, 0.7)), walnutMat);
      shelf.position.set(scx, floorY + 1.2, scz);
      const bookGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(sw - 1.0, 4.5), 0.08, 0.8)), warmGoldLedMat);
      bookGlow.position.set(scx, floorY + 2.45, scz);
      sg.add(shelf, bookGlow);
    } else if (st.category === 'icerink' || st.category === 'minimarket') {
      const counter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(Math.min(sw - 0.8, 3.4), 0.9, 1.2)),
        st.category === 'icerink' ? iceFloorMat : zoneMat,
      );
      counter.position.set(scx, floorY + 0.45, scz);
      sg.add(counter);
    }

    parent.add(sg);
  };

  // =========================================================================
  // 5A. BUILD FLOOR B1 (EXACT CONCOURSE + 2 MRT ARCHWAYS + 7 GATES + SKY OCULUS)
  // =========================================================================
  const buildFloorB1 = (): THREE.Group => {
    const fg = new THREE.Group();
    fg.name = 'UndergroundMallFloor_B1';
    const B = UNDERGROUND_MALL_BOUNDS;
    const mallW = B.maxX - B.minX;
    const mallD = B.maxZ - B.minZ;
    const centerX = (B.minX + B.maxX) * 0.5;
    const centerZ = (B.minZ + B.maxZ) * 0.5;
    const wallH = B.ceilingY - B.floorY;

    // Main Marble Deck
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mallW, 0.32, mallD)), marbleFloorMat);
    floorMesh.position.set(centerX, B.floorY - 0.16, centerZ);
    fg.add(floorMesh);

    // Tempered Sky-Glass Oculus Panels on B1 letting visitors peek down into B2..B30 atrium!
    const oculusRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.35, 0.07, 6, 24)), bronzeTrimMat);
    oculusRim.rotation.x = Math.PI * 0.5;
    oculusRim.position.set(1.6, B.floorY + 0.015, -2.2);
    const oculusGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.25, 2.25, 0.02, 24)), skyGlassFloorMat);
    oculusGlass.position.set(1.6, B.floorY + 0.012, -2.2);
    fg.add(oculusRim, oculusGlass);

    // Walkway Light Strips
    const guideStrip1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 11.4)), emeraldNeonMat);
    guideStrip1.position.set(-1.0, B.floorY + 0.008, -3.7);
    const guideStrip2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.02, 0.18)), cyanNeonMat);
    guideStrip2.position.set(4.5, B.floorY + 0.008, 2.0);
    const guideStrip3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 3.8)), cyanNeonMat);
    guideStrip3.position.set(11.5, B.floorY + 0.008, 4.0);
    fg.add(guideStrip1, guideStrip2, guideStrip3);

    // Ceiling Slab + Coffer Skylights (kept intact over B1)
    const ceilingSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mallW + 0.6, 0.4, mallD + 0.6)), ceilingPlasterMat);
    ceilingSlab.position.set(centerX, B.ceilingY + 0.2, centerZ);
    fg.add(ceilingSlab);

    const cofferInst = new THREE.InstancedMesh(trackGeo(new THREE.BoxGeometry(3.4, 0.08, 2.4)), skylightLedMat, 12);
    let cIdx = 0;
    for (let gx = 0; gx < 4; gx++) {
      for (let gz = 0; gz < 3; gz++) {
        dummy.position.set(B.minX + 3.0 + gx * 5.2, B.ceilingY - 0.03, B.minZ + 2.8 + gz * 5.0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        cofferInst.setMatrixAt(cIdx++, dummy.matrix);
      }
    }
    cofferInst.instanceMatrix.needsUpdate = true;
    fg.add(cofferInst);

    // Perimeter Walls + 2 Open MRT Archways
    const westWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, wallH, mallD + 0.2)), wallPlasterMat);
    westWall.position.set(B.minX - 0.14, B.floorY + wallH * 0.5, centerZ);
    const eastWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, wallH, mallD + 0.2)), wallPlasterMat);
    eastWall.position.set(B.maxX + 0.14, B.floorY + wallH * 0.5, centerZ);
    fg.add(westWall, eastWall);

    const buildWallWithArch = (
      zPos: number,
      wallStartX: number,
      wallEndX: number,
      gapMinX: number,
      gapMaxX: number,
      title: string,
      sub: string,
      accentHex: string,
      signFaceDir: 1 | -1,
    ) => {
      for (const [sa, sb] of [
        [wallStartX, gapMinX],
        [gapMaxX, wallEndX],
      ]) {
        const len = sb - sa;
        if (len <= 0.2) continue;
        const wallSeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, wallH, 0.28)), wallPlasterMat);
        wallSeg.position.set((sa + sb) * 0.5, B.floorY + wallH * 0.5, zPos);
        fg.add(wallSeg);
      }
      const gapW = gapMaxX - gapMinX;
      const gapCenter = (gapMinX + gapMaxX) * 0.5;
      const headerBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gapW + 0.5, 0.85, 0.42)), darkSlateMat);
      headerBox.position.set(gapCenter, B.ceilingY - 0.42, zPos);
      for (const px of [gapMinX, gapMaxX]) {
        const pilaster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, wallH, 0.45)), bronzeTrimMat);
        pilaster.position.set(px, B.floorY + wallH * 0.5, zPos);
        fg.add(pilaster);
      }
      const archSignMat = trackMat(
        new THREE.MeshBasicMaterial({ map: createGateSignTexture('MRT', title, accentHex, sub) }),
      );
      const signFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(Math.min(gapW - 0.2, 4.6), 0.72)), archSignMat);
      signFront.position.set(gapCenter, B.ceilingY - 0.42, zPos + signFaceDir * 0.22);
      if (signFaceDir < 0) signFront.rotation.y = Math.PI;
      const signBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(Math.min(gapW - 0.2, 4.6), 0.72)), archSignMat);
      signBack.position.set(gapCenter, B.ceilingY - 0.42, zPos - signFaceDir * 0.22);
      if (signFaceDir > 0) signBack.rotation.y = Math.PI;
      fg.add(headerBox, signFront, signBack);
    };

    const northArch = UNDERGROUND_MALL_ARCHWAYS[0];
    buildWallWithArch(
      B.minZ - 0.08,
      B.minX,
      B.maxX,
      northArch.minX,
      northArch.maxX,
      'PERON MRT-LB SENTRAL LIBERTY',
      'Akses Langsung Jalur Timur - Barat',
      '#ef4444',
      1,
    );
    const southArch = UNDERGROUND_MALL_ARCHWAYS[1];
    buildWallWithArch(
      B.maxZ + 0.08,
      B.minX,
      B.maxX,
      southArch.minX,
      southArch.maxX,
      'PERON MRT-BM BUNDARAN METRO',
      'Akses Langsung Jalur Utara - Selatan',
      '#3b82f6',
      -1,
    );

    // Fountain Plaza & Directory Totem
    const fountainGroup = new THREE.Group();
    fountainGroup.position.set(1.6, B.floorY, -2.2);
    const basinOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.32, 1.4, 0.42, 8)), marbleFloorMat);
    basinOuter.position.y = 0.21;
    const basinTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.32, 0.06, 6, 16)), bronzeTrimMat);
    basinTrim.rotation.x = Math.PI * 0.5;
    basinTrim.position.y = 0.42;
    const waterDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 16)), fountainWaterMat);
    waterDisc.position.y = 0.36;
    const centerPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.4, 1.15, 10)), bronzeTrimMat);
    centerPedestal.position.y = 0.65;
    const waterCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.16, 0.18, 12)), steelTrimMat);
    waterCrown.position.y = 1.15;
    const waterOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), cyanNeonMat);
    waterOrb.position.y = 1.42;
    fountainGroup.add(basinOuter, basinTrim, waterDisc, centerPedestal, waterCrown, waterOrb);
    fg.add(fountainGroup);

    const totemGroup = new THREE.Group();
    totemGroup.position.set(-1.5, B.floorY, -2.2);
    const totemBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.28, 0.56)), darkSlateMat);
    totemBase.position.y = 0.14;
    const totemBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 2.25, 0.24)), darkSlateMat);
    totemBody.position.y = 1.38;
    const dirMat = trackMat(new THREE.MeshBasicMaterial({ map: createDirectoryTotemTexture() }));
    const dirFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.75)), dirMat);
    dirFaceF.position.set(0, 1.44, 0.13);
    const dirFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.75)), dirMat);
    dirFaceB.position.set(0, 1.44, -0.13);
    dirFaceB.rotation.y = Math.PI;
    totemGroup.add(totemBase, totemBody, dirFaceF, dirFaceB);
    fg.add(totemGroup);

    for (const [px, pz] of [
      [-3.6, -5.0],
      [-3.6, 0.8],
      [5.6, -5.0],
      [5.6, 0.8],
    ] as Array<[number, number]>) {
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.25, 0.48, 8)), planterMat);
      pot.position.set(px, B.floorY + 0.24, pz);
      const bush = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.38, 0)), foliageMat);
      bush.position.set(px, B.floorY + 0.72, pz);
      fg.add(pot, bush);
    }

    // B1's 6 Stores
    for (const st of UNDERGROUND_MALL_STORES) {
      buildStore(fg, st, B.floorY, B.ceilingY);
    }

    // Freedom Mall Up Escalator
    const escUp = UNDERGROUND_MALL_ESCALATOR_UP;
    const escUpGroup = new THREE.Group();
    escUpGroup.position.set(escUp.x, escUp.y, escUp.z);
    const escArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 3.4, 0.42)), darkSlateMat);
    escArch.position.set(0, 1.7, -0.62);
    const escHeaderSign = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.95, 0.65)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: createGateSignTexture('UP', 'FREEDOM GRAND MALL', '#38bdf8', '[E] Naik ke Atas Tanah'),
        }),
      ),
    );
    escHeaderSign.position.set(0, 2.85, -0.39);
    const escMatPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.04, 1.1)), emeraldNeonMat);
    escMatPad.position.set(0, 0.02, 1.35);
    const escSlope = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.34, 2.85)), bronzeTrimMat);
    escSlope.position.set(0, 0.86, 0.22);
    escSlope.rotation.x = 0.54;
    escUpGroup.add(escArch, escHeaderSign, escMatPad, escSlope);
    fg.add(escUpGroup);

    // 7 Express MRT Transfer Gates (inside B1) + 7 MRT Platform Kiosks (always visible when underground!)
    const platKioskSignMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: createGateSignTexture('MALL', 'MALL CHENGDU 30L', '#10b981', '[E] Masuk 30 Lantai & 7 MRT'),
      }),
    );
    for (const gate of UNDERGROUND_MALL_GATES) {
      const portalNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: gate.lineColor }));
      const mallPortalSignMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: createGateSignTexture(gate.stationCode, gate.stationName, gate.lineHex, '[E] Menuju Peron MRT'),
        }),
      );
      const mg = new THREE.Group();
      mg.position.set(gate.mallGateX, gate.mallGateY, gate.mallGateZ);
      mg.rotation.y = gate.mallGateYaw;
      const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.62, 0.36)), darkSlateMat);
      frameTop.position.set(0, 2.68, 0);
      const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.9, 0.34)), steelTrimMat);
      frameL.position.set(-0.88, 1.45, 0);
      const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.9, 0.34)), steelTrimMat);
      frameR.position.set(0.88, 1.45, 0);
      const glassPortal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.56, 2.38)), glassMat);
      glassPortal.position.set(0, 1.2, 0);
      const signPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.82, 0.55)), mallPortalSignMat);
      signPlane.position.set(0, 2.68, 0.19);
      const thresholdPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.03, 0.55)), portalNeonMat);
      thresholdPad.position.set(0, 0.015, 0.25);
      mg.add(frameTop, frameL, frameR, glassPortal, signPlane, thresholdPad);
      fg.add(mg);

      const pk = new THREE.Group();
      pk.position.set(gate.platformKioskX, gate.platformKioskY, gate.platformKioskZ);
      pk.rotation.y = gate.platformKioskYaw;
      const kBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 2.55, 0.46)), darkSlateMat);
      kBody.position.set(0, 1.28, 0);
      const kArchRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.12, 0.52)), emeraldNeonMat);
      kArchRim.position.set(0, 2.58, 0.04);
      const kSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 0.62)), platKioskSignMat);
      kSign.position.set(0, 2.15, 0.24);
      const kGlassDoor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 1.72)), glassMat);
      kGlassDoor.position.set(0, 0.9, 0.24);
      const kMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.03, 0.55)), emeraldNeonMat);
      kMat.position.set(0, 0.015, 0.45);
      pk.add(kBody, kArchRim, kSign, kGlassDoor, kMat);
      platformKiosksGroup.add(pk);
    }

    buildElevatorLobbySign(fg, 1, B.floorY, '#10b981');
    buildInterFloorEscalator(fg, 1);
    return fg;
  };

  // =========================================================================
  // 5B. BUILD DEEP CHENGDU GALLERY FLOORS (B2..B30) WITH OPEN CENTRAL ATRIUM
  // =========================================================================
  const buildDeepFloor = (floorNumber: number): THREE.Group => {
    const fg = new THREE.Group();
    fg.name = `UndergroundMallFloor_B${floorNumber}`;
    const B = getMallFloorBounds(floorNumber);
    const fy = B.floorY;
    const cy = B.ceilingY;
    const wallH = Math.max(3.4, cy - fy);
    const zone = getMallZoneForFloor(floorNumber);
    const accentMat = zoneAccentMats.get(zone.id) ?? bronzeTrimMat;
    const ledMat = zoneLedMats.get(zone.id) ?? warmGoldLedMat;

    const fullW = B.maxX - B.minX; // 29m
    const fullD = B.maxZ - B.minZ; // 22m
    const cx = (B.minX + B.maxX) * 0.5; // +1.0
    const cz = (B.minZ + B.maxZ) * 0.5; // -1.5

    if (floorNumber === UNDERGROUND_MALL_FLOOR_COUNT) {
      // B30: Solid Grand Crystal Marble Courtyard + Jade Waterfall Pavilion!
      const floorSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullW, 0.36, fullD)), deepMarbleFloorMat);
      floorSlab.position.set(cx, fy - 0.18, cz);
      fg.add(floorSlab);

      // Jade Waterfall Basin Pavilion in center of B30
      const pond = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.4, 0.28, 16)), aquariumWaterMat);
      pond.position.set(voidCx, fy + 0.14, voidCz);
      const pondRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.25, 0.12, 6, 24)), bronzeTrimMat);
      pondRim.rotation.x = Math.PI * 0.5;
      pondRim.position.set(voidCx, fy + 0.28, voidCz);
      fg.add(pond, pondRim);
    } else {
      // B2..B29: Four crisp walkable promenades surrounding the Open Central Atrium Void!
      const westW = V.minX - B.minX; // 8.9m
      const eastW = B.maxX - V.maxX; // 10.1m
      const northD = V.minZ - B.minZ; // 7.1m
      const southD = B.maxZ - V.maxZ; // 8.75m

      const westDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(westW, 0.32, fullD)), deepMarbleFloorMat);
      westDeck.position.set(B.minX + westW * 0.5, fy - 0.16, cz);
      const eastDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(eastW, 0.32, fullD)), deepMarbleFloorMat);
      eastDeck.position.set(V.maxX + eastW * 0.5, fy - 0.16, cz);
      const northDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(voidW, 0.32, northD)), deepMarbleFloorMat);
      northDeck.position.set(voidCx, fy - 0.16, B.minZ + northD * 0.5);
      const southDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(voidW, 0.32, southD)), deepMarbleFloorMat);
      southDeck.position.set(voidCx, fy - 0.16, V.maxZ + southD * 0.5);
      fg.add(westDeck, eastDeck, northDeck, southDeck);

      // Tempered Glass & Bronze Atrium Balustrades lining all 4 edges of the open void
      const railN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(voidW, 1.05, 0.08)), glassMat);
      railN.position.set(voidCx, fy + 0.52, V.minZ - 0.05);
      const railS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(voidW, 1.05, 0.08)), glassMat);
      railS.position.set(voidCx, fy + 0.52, V.maxZ + 0.05);
      const railW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.05, voidD)), glassMat);
      railW.position.set(V.minX - 0.05, fy + 0.52, voidCz);
      const railE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.05, voidD)), glassMat);
      railE.position.set(V.maxX + 0.05, fy + 0.52, voidCz);
      const capN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(voidW + 0.16, 0.06, 0.12)), bronzeTrimMat);
      capN.position.set(voidCx, fy + 1.06, V.minZ - 0.05);
      const capS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(voidW + 0.16, 0.06, 0.12)), bronzeTrimMat);
      capS.position.set(voidCx, fy + 1.06, V.maxZ + 0.05);
      const capW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.06, voidD + 0.16)), bronzeTrimMat);
      capW.position.set(V.minX - 0.05, fy + 1.06, voidCz);
      const capE = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.06, voidD + 0.16)), bronzeTrimMat);
      capE.position.set(V.maxX + 0.05, fy + 1.06, voidCz);
      fg.add(railN, railS, railW, railE, capN, capS, capW, capE);
    }

    // Perimeter Enclosing Gallery Walls + Zone LED Trim Strip
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, wallH, fullD)), wallPlasterMat);
    wWall.position.set(B.minX - 0.15, fy + wallH * 0.5, cz);
    const eWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, wallH, fullD)), wallPlasterMat);
    eWall.position.set(B.maxX + 0.15, fy + wallH * 0.5, cz);
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullW, wallH, 0.3)), wallPlasterMat);
    nWall.position.set(cx, fy + wallH * 0.5, B.minZ - 0.15);
    const sWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullW, wallH, 0.3)), wallPlasterMat);
    sWall.position.set(cx, fy + wallH * 0.5, B.maxZ + 0.15);

    const nLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullW - 0.4, 0.1, 0.12)), ledMat);
    nLed.position.set(cx, cy - 0.1, B.minZ + 0.08);
    const sLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(fullW - 0.4, 0.1, 0.12)), ledMat);
    sLed.position.set(cx, cy - 0.1, B.maxZ - 0.08);
    fg.add(wWall, eWall, nWall, sWall, nLed, sLed);

    // Zone-Themed Chengdu Architectural Decor (Bamboo pillars, Sichuan Lanterns, Crystal Trees)
    for (const [bx, bz] of [
      [-7.2, -7.8],
      [9.4, -7.8],
      [-7.2, 4.6],
      [9.4, 4.6],
    ] as Array<[number, number]>) {
      if (zone.id === 'bamboo_oceanarium') {
        const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, wallH - 0.4, 8)), bambooMat);
        stalk.position.set(bx, fy + (wallH - 0.4) * 0.5, bz);
        const leaves = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.55, 0)), foliageMat);
        leaves.position.set(bx, cy - 0.65, bz);
        fg.add(stalk, leaves);
      } else if (zone.id === 'sichuan_culinary') {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, wallH - 0.3, 8)), crimsonMat);
        post.position.set(bx, fy + (wallH - 0.3) * 0.5, bz);
        const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 8)), lanternRedLedMat);
        lantern.position.set(bx, cy - 0.72, bz);
        fg.add(post, lantern);
      } else {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, wallH - 0.3, 8)), accentMat);
        col.position.set(bx, fy + (wallH - 0.3) * 0.5, bz);
        const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.25, 0.04, 6, 12)), ledMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(bx, cy - 0.45, bz);
        fg.add(col, ring);
      }
    }

    // Build 4 Zone-Themed Storefronts on this floor
    const stores = getDeepFloorStores(floorNumber);
    for (const st of stores) {
      buildStore(fg, st, fy, cy);
    }

    buildElevatorLobbySign(fg, floorNumber, fy, zone.accentHex);
    if (floorNumber < UNDERGROUND_MALL_FLOOR_COUNT) {
      buildInterFloorEscalator(fg, floorNumber);
    }
    return fg;
  };

  // Construct Floor 1 + Floors 2..30 and attach NPCs to each floor group
  for (let fl = 1; fl <= UNDERGROUND_MALL_FLOOR_COUNT; fl++) {
    const fg = fl === 1 ? buildFloorB1() : buildDeepFloor(fl);
    fg.visible = fl <= 3; // Default visible around B1 on start
    root.add(fg);
    floorGroups.push(fg);
    npcsByFloor.set(fl, []);
  }

  for (let i = 0; i < npcRuntimes.length; i++) {
    const rt = npcRuntimes[i];
    const fg = floorGroups[rt.spec.floorNumber - 1];
    if (!fg) continue;
    const vis = buildMallNpcVisual(rt, fg);
    npcsByFloor.get(rt.spec.floorNumber)?.push(vis);
  }

  // =========================================================================
  // 6. DYNAMIC TRACKING SUBTERRANEAN LIGHTS (Follows active player floor, 0 lag!)
  // =========================================================================
  const mallLight1 = enableLights ? new THREE.PointLight(0xfff5e4, 2.4, 28, 1.25) : null;
  if (mallLight1) {
    mallLight1.position.set(1.2, getMallFloorCeilingY(1) - 0.6, -2.5);
    root.add(mallLight1);
  }
  const mallLight2 = enableLights ? new THREE.PointLight(0xe0f2fe, 2.0, 26, 1.25) : null;
  if (mallLight2) {
    mallLight2.position.set(7.5, getMallFloorCeilingY(1) - 0.6, 1.2);
    root.add(mallLight2);
  }

  let lastActiveFloor = -1;
  let lastUpdateTime = 0;

  return {
    group: root,
    update: (
      elapsedTime: number,
      playerY: number,
      dtParam?: number,
      playerX = 0,
      playerZ = 0,
    ) => {
      const isSubterranean = playerY < -3.0;
      if (root.visible !== isSubterranean) {
        root.visible = isSubterranean;
        if (mallLight1) mallLight1.visible = isSubterranean;
        if (mallLight2) mallLight2.visible = isSubterranean;
      }
      if (!isSubterranean) return;

      const dt =
        typeof dtParam === 'number'
          ? dtParam
          : Math.min(0.08, Math.max(0, elapsedTime - lastUpdateTime));
      lastUpdateTime = elapsedTime;

      const activeFloor = getMallFloorIndexAtY(playerY);
      if (activeFloor !== lastActiveFloor) {
        lastActiveFloor = activeFloor;
        for (let i = 0; i < floorGroups.length; i++) {
          const fl = i + 1;
          floorGroups[i].visible = Math.abs(fl - activeFloor) <= 2;
        }
        const lightCeiling = getMallFloorCeilingY(activeFloor) - 0.6;
        if (mallLight1) mallLight1.position.set(0.4, lightCeiling, -2.2);
        if (mallLight2) mallLight2.position.set(8.2, lightCeiling, 1.5);
      }

      // Animate twin panoramic glass elevator cabins & sensor-triggered lobby doors (10s hold)
      for (let i = 0; i < mallElevatorCabs.length; i++) {
        const el = mallElevatorCabs[i];
        const phase = ((elapsedTime + el.phaseOffset) % el.periodSec) / el.periodSec;
        const tNorm =
          phase < 0.5
            ? 0.5 - 0.5 * Math.cos((phase / 0.5) * Math.PI)
            : 0.5 + 0.5 * Math.cos(((phase - 0.5) / 0.5) * Math.PI);
        el.cab.position.y = bottomY + (topY - bottomY) * tNorm;
      }

      const lobbyFrontX = EL.shaftMaxX + 0.04;
      for (let i = 0; i < mallLobbyDoors.length; i++) {
        const ld = mallLobbyDoors[i];
        if (Math.abs(ld.floorNumber - activeFloor) > 2) continue;
        const inSensorZone =
          ld.floorNumber === activeFloor &&
          playerX >= lobbyFrontX - 0.55 &&
          playerX <= lobbyFrontX + 3.2 &&
          Math.abs(playerZ - EL.z) <= 1.7;
        if (inSensorZone) {
          ld.holdTimer = 10.0;
        } else if (ld.holdTimer > 0) {
          ld.holdTimer = Math.max(0, ld.holdTimer - dt);
        }
        const targetOpen = ld.holdTimer > 0 ? 1 : 0;
        ld.openProgress =
          targetOpen > ld.openProgress
            ? Math.min(1, ld.openProgress + 2.2 * dt)
            : Math.max(0, ld.openProgress - 2.0 * dt);
        const slide = ld.openProgress * (ld.closedOffset * 1.85);
        ld.leftDoor.position.z = -ld.closedOffset - slide;
        ld.rightDoor.position.z = ld.closedOffset + slide;
        const colorHex = inSensorZone ? 0x22d3ee : ld.holdTimer > 0 ? 0x10b981 : 0x38bdf8;
        ld.sensorMat.color.setHex(colorHex);
        ld.sensorMat.emissive.setHex(colorHex);
      }

      // Step & animate moving NPCs ONLY on floors visible around the player (zero lag!)
      stepUndergroundMallNpcs(npcRuntimes, dt, activeFloor);
      for (let f = Math.max(1, activeFloor - 2); f <= Math.min(UNDERGROUND_MALL_FLOOR_COUNT, activeFloor + 2); f++) {
        const visuals = npcsByFloor.get(f);
        if (!visuals) continue;
        for (let j = 0; j < visuals.length; j++) {
          const v = visuals[j];
          const rt = v.runtime;
          v.root.position.set(rt.x, rt.y, rt.z);
          v.root.rotation.y = rt.yaw;
          if (rt.moving) {
            const swing = Math.sin(rt.walkPhase) * 0.48;
            v.legL.rotation.x = swing;
            v.legR.rotation.x = -swing;
            v.armL.rotation.x = -swing * 0.72;
            v.armR.rotation.x = swing * 0.72;
          } else {
            const bob = Math.sin(elapsedTime * 1.8 + rt.spec.phaseOffset) * 0.04;
            v.legL.rotation.x = 0;
            v.legR.rotation.x = 0;
            v.armL.rotation.x = bob;
            v.armR.rotation.x = -bob;
          }
        }
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
