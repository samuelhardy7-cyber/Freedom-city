import * as THREE from 'three';
import {
  UNDERGROUND_MALL_ARCHWAYS,
  UNDERGROUND_MALL_BOUNDS,
  UNDERGROUND_MALL_ESCALATOR_UP,
  UNDERGROUND_MALL_GATES,
  UNDERGROUND_MALL_NPCS,
  UNDERGROUND_MALL_STORES,
  type MallNpcSpec,
  type MallStoreSpec,
} from './undergroundMall';

export interface UndergroundMallRig {
  group: THREE.Group;
  update: (elapsedTime: number, playerY: number) => void;
  dispose: () => void;
}

export function buildUndergroundMallMeshes(maxAnisotropy = 4, enableLights = true): UndergroundMallRig {
  const root = new THREE.Group();
  root.name = 'UndergroundMallNusantara';

  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'UndergroundMallInterior';
  const platformKiosksGroup = new THREE.Group();
  platformKiosksGroup.name = 'UndergroundMallPlatformKiosks';
  root.add(interiorGroup, platformKiosksGroup);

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
  // 1. PROCEDURAL UHD CANVAS TEXTURES (SRGBColorSpace)
  // =========================================================================
  const createMarbleFloorTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle terrazzo speckles & warm marble veining
    for (let i = 0; i < 420; i++) {
      const rx = ((i * 73) % 500) + 6;
      const ry = ((i * 137) % 500) + 6;
      const r = 1 + (i % 3);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(203,189,166,0.45)' : i % 2 === 0 ? 'rgba(148,163,184,0.28)' : 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(180,162,135,0.32)';
    ctx.lineWidth = 2;
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      ctx.moveTo(0, 60 + v * 95);
      ctx.bezierCurveTo(160, 30 + v * 95, 340, 105 + v * 95, 512, 55 + v * 95);
      ctx.stroke();
    }

    // Precision architectural tile seams + subtle brass inlay grid
    ctx.strokeStyle = 'rgba(168,150,118,0.45)';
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
    tex.repeat.set(9, 7);
    return trackTex(tex, true);
  };

  const createStoreSignTexture = (title: string, subtitle: string, accentHex: string): THREE.CanvasTexture => {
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
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 46);

    ctx.fillStyle = accentHex;
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, 256, 84);
    return trackTex(new THREE.CanvasTexture(canvas), true);
  };

  const createDirectoryTotemTexture = (): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0b1324';
    ctx.fillRect(0, 0, 512, 640);

    // Header band
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 512, 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAND MALL BAWAH TANAH', 256, 44);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('TERINTEGRASI 7 STASIUN MRT NUSANTARA', 256, 78);

    // Schematic EW (Red) & NS (Blue) MRT cross map
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(64, 220);
    ctx.lineTo(448, 220);
    ctx.stroke();

    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(256, 145);
    ctx.lineTo(256, 365);
    ctx.stroke();

    const drawNode = (nx: number, ny: number, code: string, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(nx, ny, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(nx, ny, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(code, nx, ny - 20);
    };
    drawNode(86, 220, 'MRT-JK', '#ef4444');
    drawNode(256, 220, 'HUB MALL (LB/BM)', '#10b981');
    drawNode(426, 220, 'MRT-EB', '#ef4444');
    drawNode(256, 152, 'MRT-AH', '#3b82f6');
    drawNode(256, 292, 'MRT-GH', '#3b82f6');
    drawNode(256, 355, 'MRT-MR', '#3b82f6');

    // Directory list
    ctx.textAlign = 'left';
    const items = [
      ['01', 'Kafe Nusantara & Kopi', '#f59e0b'],
      ['02', 'Butik Mode Urban', '#f472b6'],
      ['03', 'Lounge VIP & Arcade MRT', '#a78bfa'],
      ['04', 'Galeri Teknologi UHD', '#22d3ee'],
      ['05', 'Food Court Kuliner', '#fb923c'],
      ['06', 'Minimarket Transit 24J', '#34d399'],
      ['UP', 'Eskalator -> Freedom Mall', '#38bdf8'],
    ];
    items.forEach(([num, label, col], idx) => {
      const y = 415 + idx * 30;
      ctx.fillStyle = col;
      ctx.fillRect(36, y - 16, 42, 22);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(num, 57, y - 1);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 17px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, 92, y - 1);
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

  const createMenuOrScreenTexture = (headline: string, bg: string, fg: string, lines: string[]): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, 256, 38);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(headline, 128, 25);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 15px system-ui, sans-serif';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 128, 68 + idx * 28);
    });
    return trackTex(new THREE.CanvasTexture(canvas), true);
  };

  // =========================================================================
  // 2. SHARED PBR MATERIALS (Zero black-metal reflection, calibrated contrast)
  // =========================================================================
  const floorTex = createMarbleFloorTexture();
  const marbleFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.04,
    }),
  );
  const wallPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xede7dc, roughness: 0.78, metalness: 0.04 }),
  );
  const darkSlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.18 }),
  );
  const ceilingPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, metalness: 0.02 }),
  );
  const bronzeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb48a4e, roughness: 0.34, metalness: 0.24 }),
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
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.36,
      roughness: 0.14,
      metalness: 0.12,
    }),
  );
  const skylightLedMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfff8eb }),
  );
  const cyanNeonMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
  );
  const emeraldNeonMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x10b981 }),
  );
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, metalness: 0.02 }),
  );
  const planterMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6, metalness: 0.05 }),
  );

  const B = UNDERGROUND_MALL_BOUNDS;
  const mallW = B.maxX - B.minX;
  const mallD = B.maxZ - B.minZ;
  const centerX = (B.minX + B.maxX) * 0.5;
  const centerZ = (B.minZ + B.maxZ) * 0.5;
  const wallH = B.ceilingY - B.floorY;

  // =========================================================================
  // 3. ARCHITECTURAL SHELL (Floor, Coffered Skylight Ceiling, Walls & 2 Open Archways)
  // =========================================================================
  const floorMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(mallW, 0.32, mallD)),
    marbleFloorMat,
  );
  floorMesh.position.set(centerX, B.floorY - 0.16, centerZ);
  interiorGroup.add(floorMesh);

  // Brass inlay promenade strip leading from North Arch (MRT-LB) across Atrium to SE Arch (MRT-BM)
  const guideStrip1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.02, 11.4)),
    emeraldNeonMat,
  );
  guideStrip1.position.set(-1.0, B.floorY + 0.008, -3.7);
  const guideStrip2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.8, 0.02, 0.18)),
    cyanNeonMat,
  );
  guideStrip2.position.set(4.5, B.floorY + 0.008, 2.0);
  const guideStrip3 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.02, 3.8)),
    cyanNeonMat,
  );
  guideStrip3.position.set(11.5, B.floorY + 0.008, 4.0);
  interiorGroup.add(guideStrip1, guideStrip2, guideStrip3);

  // Ceiling Deck + Backlit Coffer Panels (InstancedMesh for ultra-low draw calls)
  const ceilingSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(mallW + 0.6, 0.4, mallD + 0.6)),
    ceilingPlasterMat,
  );
  ceilingSlab.position.set(centerX, B.ceilingY + 0.2, centerZ);
  interiorGroup.add(ceilingSlab);

  const cofferCount = 12;
  const cofferInst = new THREE.InstancedMesh(
    trackGeo(new THREE.BoxGeometry(3.4, 0.08, 2.4)),
    skylightLedMat,
    cofferCount,
  );
  const dummy = new THREE.Object3D();
  let cIdx = 0;
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 3; gz++) {
      dummy.position.set(B.minX + 3.0 + gx * 5.2, B.ceilingY - 0.03, B.minZ + 2.8 + gz * 5.0);
      dummy.updateMatrix();
      cofferInst.setMatrixAt(cIdx++, dummy.matrix);
    }
  }
  cofferInst.instanceMatrix.needsUpdate = true;
  interiorGroup.add(cofferInst);

  // Outer Perimeter Walls (West, East, North segments around MRT-LB archway, South segment around MRT-BM archway)
  const westWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, wallH, mallD + 0.2)),
    wallPlasterMat,
  );
  westWall.position.set(B.minX - 0.14, B.floorY + wallH * 0.5, centerZ);
  const eastWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, wallH, mallD + 0.2)),
    wallPlasterMat,
  );
  eastWall.position.set(B.maxX + 0.14, B.floorY + wallH * 0.5, centerZ);
  interiorGroup.add(westWall, eastWall);

  // Helper to build wall segments with an open framed MRT archway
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
    const segs: Array<[number, number]> = [
      [wallStartX, gapMinX],
      [gapMaxX, wallEndX],
    ];
    for (const [sa, sb] of segs) {
      const len = sb - sa;
      if (len <= 0.2) continue;
      const wallSeg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(len, wallH, 0.28)),
        wallPlasterMat,
      );
      wallSeg.position.set((sa + sb) * 0.5, B.floorY + wallH * 0.5, zPos);
      interiorGroup.add(wallSeg);
    }
    const gapW = gapMaxX - gapMinX;
    const gapCenter = (gapMinX + gapMaxX) * 0.5;
    // Architectural Bronze Portal Frame & Header Signboard
    const headerBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gapW + 0.5, 0.85, 0.42)),
      darkSlateMat,
    );
    headerBox.position.set(gapCenter, B.ceilingY - 0.42, zPos);
    for (const px of [gapMinX, gapMaxX]) {
      const pilaster = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.3, wallH, 0.45)),
        bronzeTrimMat,
      );
      pilaster.position.set(px, B.floorY + wallH * 0.5, zPos);
      interiorGroup.add(pilaster);
    }
    const archSignMat = trackMat(
      new THREE.MeshBasicMaterial({ map: createGateSignTexture('MRT', title, accentHex, sub) }),
    );
    const signFront = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(Math.min(gapW - 0.2, 4.6), 0.72)),
      archSignMat,
    );
    signFront.position.set(gapCenter, B.ceilingY - 0.42, zPos + signFaceDir * 0.22);
    if (signFaceDir < 0) signFront.rotation.y = Math.PI;
    const signBack = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(Math.min(gapW - 0.2, 4.6), 0.72)),
      archSignMat,
    );
    signBack.position.set(gapCenter, B.ceilingY - 0.42, zPos - signFaceDir * 0.22);
    if (signFaceDir > 0) signBack.rotation.y = Math.PI;
    interiorGroup.add(headerBox, signFront, signBack);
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

  // Structural Atrium Bronze Columns & Chandeliers
  const colPositions: Array<[number, number]> = [
    [-4.3, -5.8],
    [-4.3, 1.5],
    [6.4, -5.8],
    [6.4, 1.5],
  ];
  for (const [cx, cz] of colPositions) {
    const colBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.45, 10)), bronzeTrimMat);
    colBase.position.set(cx, B.floorY + 0.225, cz);
    const colShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, wallH - 0.45, 10)), marbleFloorMat);
    colShaft.position.set(cx, B.floorY + 0.45 + (wallH - 0.45) * 0.5, cz);
    const colRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.04, 6, 12)), bronzeTrimMat);
    colRing.rotation.x = Math.PI * 0.5;
    colRing.position.set(cx, B.ceilingY - 0.2, cz);
    interiorGroup.add(colBase, colShaft, colRing);
  }

  // Sculpted Halo Ring Chandeliers over the Atrium Plaza
  const chandelierRings: THREE.Mesh[] = [];
  for (const [hx, hz, r] of [
    [1.6, -2.2, 1.65],
    [-1.4, -2.2, 0.95],
  ] as Array<[number, number, number]>) {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.07, 8, 24)), skylightLedMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(hx, B.ceilingY - 0.55, hz);
    const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r + 0.08, 0.03, 6, 24)), bronzeTrimMat);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.set(hx, B.ceilingY - 0.55, hz);
    interiorGroup.add(ring, trim);
    chandelierRings.push(ring);
  }

  // =========================================================================
  // 4. CENTRAL ATRIUM FOUNTAIN PLAZA & HOLOGRAPHIC 7-MRT DIRECTORY TOTEM
  // =========================================================================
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
  interiorGroup.add(fountainGroup);

  // Indoor Planter Pots around Atrium
  for (const [px, pz] of [
    [-3.6, -5.0],
    [-3.6, 0.8],
    [5.6, -5.0],
    [5.6, 0.8],
  ] as Array<[number, number]>) {
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.25, 0.48, 8)), planterMat);
    pot.position.set(px, B.floorY + 0.24, pz);
    const bush1 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.38, 0)), foliageMat);
    bush1.position.set(px, B.floorY + 0.72, pz);
    const bush2 = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.26, 0)), foliageMat);
    bush2.position.set(px + 0.14, B.floorY + 0.96, pz - 0.08);
    interiorGroup.add(pot, bush1, bush2);
  }

  // Holographic Directory & 7-Station Transit Hub Totem
  const totemGroup = new THREE.Group();
  totemGroup.position.set(-1.5, B.floorY, -2.2);
  const totemBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.28, 0.56)), darkSlateMat);
  totemBase.position.y = 0.14;
  const totemBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 2.25, 0.24)), darkSlateMat);
  totemBody.position.y = 1.38;
  const dirTex = createDirectoryTotemTexture();
  const dirMat = trackMat(new THREE.MeshBasicMaterial({ map: dirTex }));
  const dirFaceF = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.75)), dirMat);
  dirFaceF.position.set(0, 1.44, 0.13);
  const dirFaceB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.86, 1.75)), dirMat);
  dirFaceB.position.set(0, 1.44, -0.13);
  dirFaceB.rotation.y = Math.PI;
  totemGroup.add(totemBase, totemBody, dirFaceF, dirFaceB);
  interiorGroup.add(totemGroup);

  // =========================================================================
  // 5. SIX COMPLETE BOUTIQUE & SERVICE STOREFRONTS WITH DETAILED INTERIORS
  // =========================================================================
  const buildStore = (st: MallStoreSpec) => {
    const sg = new THREE.Group();
    const sw = st.maxX - st.minX;
    const sd = st.maxZ - st.minZ;
    const scx = (st.minX + st.maxX) * 0.5;
    const scz = (st.minZ + st.maxZ) * 0.5;
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: st.accentColor, roughness: 0.35, metalness: 0.18 }),
    );
    const signTex = createStoreSignTexture(st.name, st.subtitle, st.accentHex);
    const signMat = trackMat(new THREE.MeshBasicMaterial({ map: signTex }));

    // Raised boutique tile floor inlay (offset +0.02 to avoid Z-fighting)
    const shopFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(sw, 0.03, sd)),
      darkSlateMat,
    );
    shopFloor.position.set(scx, B.floorY + 0.015, scz);
    sg.add(shopFloor);

    // Overhead Illuminated Fascia Beam & Storefront Pillars
    if (st.facing === 'east') {
      const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.72, sd)), darkSlateMat);
      fascia.position.set(st.maxX, B.ceilingY - 0.42, scz);
      const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sd - 0.3, 0.62)), signMat);
      signFace.position.set(st.maxX + 0.17, B.ceilingY - 0.42, scz);
      signFace.rotation.y = Math.PI * 0.5;
      const trimBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.08, sd)), accentMat);
      trimBar.position.set(st.maxX, B.ceilingY - 0.8, scz);
      sg.add(fascia, signFace, trimBar);
      for (const pz of [st.minZ + 0.12, st.maxZ - 0.12]) {
        const pil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, wallH - 0.8, 0.24)), accentMat);
        pil.position.set(st.maxX, B.floorY + (wallH - 0.8) * 0.5, pz);
        sg.add(pil);
      }
    } else {
      const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, 0.72, 0.32)), darkSlateMat);
      fascia.position.set(scx, B.ceilingY - 0.42, st.minZ + 0.25);
      const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sw - 0.3, 0.62)), signMat);
      signFace.position.set(scx, B.ceilingY - 0.42, st.minZ + 0.08);
      signFace.rotation.y = Math.PI;
      const trimBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, 0.08, 0.36)), accentMat);
      trimBar.position.set(scx, B.ceilingY - 0.8, st.minZ + 0.25);
      sg.add(fascia, signFace, trimBar);
      for (const px of [st.minX + 0.14, st.maxX - 0.14]) {
        const pil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, wallH - 0.8, 0.18)), accentMat);
        pil.position.set(px, B.floorY + (wallH - 0.8) * 0.5, st.maxZ - 0.22);
        sg.add(pil);
      }
    }

    // Store-Specific Furnishing & Details
    if (st.category === 'cafe') {
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.02, 3.1)), walnutMat);
      counter.position.set(st.minX + 0.95, B.floorY + 0.51, scz);
      const vitrine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.45, 0.9)), glassMat);
      vitrine.position.set(st.minX + 1.15, B.floorY + 1.24, scz + 0.7);
      const espresso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.42, 0.65)), steelTrimMat);
      espresso.position.set(st.minX + 0.9, B.floorY + 1.23, scz - 0.7);
      const menuBoard = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.2, 1.05)),
        trackMat(
          new THREE.MeshBasicMaterial({
            map: createMenuOrScreenTexture('MENU KOPI', '#1c1917', '#f59e0b', ['Kopi Gula Aren · 25K', 'Matcha Latte · 32K', 'Croissant Mentega · 22K']),
          }),
        ),
      );
      menuBoard.position.set(st.minX + 0.18, B.floorY + 2.25, scz);
      menuBoard.rotation.y = Math.PI * 0.5;
      sg.add(counter, vitrine, espresso, menuBoard);
      for (const tz of [scz - 1.1, scz + 1.1]) {
        const tblTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12)), warmWoodMat);
        tblTop.position.set(st.maxX - 0.75, B.floorY + 0.76, tz);
        const tblLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.22, 0.74, 8)), bronzeTrimMat);
        tblLeg.position.set(st.maxX - 0.75, B.floorY + 0.37, tz);
        sg.add(tblTop, tblLeg);
      }
    } else if (st.category === 'boutique') {
      const rackBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 1.85, 3.2)), walnutMat);
      rackBack.position.set(st.minX + 0.65, B.floorY + 0.93, scz);
      sg.add(rackBack);
      const garmentColors = [0xf43f5e, 0xfbbf24, 0x38bdf8, 0xa855f7, 0x10b981];
      garmentColors.forEach((col, gi) => {
        const gMat = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 }));
        const garment = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.85, 0.28)), gMat);
        garment.position.set(st.minX + 1.05, B.floorY + 1.12, scz - 1.1 + gi * 0.55);
        sg.add(garment);
      });
      for (const mz of [scz - 1.15, scz + 1.15]) {
        const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.42, 0.32, 10)), marbleFloorMat);
        plinth.position.set(st.maxX - 0.8, B.floorY + 0.16, mz);
        const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.75, 8)), accentMat);
        torso.position.set(st.maxX - 0.8, B.floorY + 0.85, mz);
        sg.add(plinth, torso);
      }
    } else if (st.category === 'arcade') {
      // Lounge VIP Sofa + Arcade Cabinets
      const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.45, 2.2)), trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.75 })));
      sofaBase.position.set(st.maxX - 0.95, B.floorY + 0.23, st.minZ + 1.25);
      const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.75, 2.2)), trackMat(new THREE.MeshStandardMaterial({ color: 0x4338ca, roughness: 0.72 })));
      sofaBack.position.set(st.maxX - 0.62, B.floorY + 0.55, st.minZ + 1.25);
      sg.add(sofaBase, sofaBack);
      const scrMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: createMenuOrScreenTexture('ARCADE MRT', '#090d16', '#a78bfa', ['CYBER DRIFT', 'HIGH SCORE: 99K', 'INSERT COIN']),
        }),
      );
      for (let ac = 0; ac < 2; ac++) {
        const cabZ = scz - 0.75 + ac * 1.45;
        const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.85, 0.78)), darkSlateMat);
        cab.position.set(st.minX + 0.55, B.floorY + 0.93, cabZ);
        const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.58, 0.46)), scrMat);
        screen.position.set(st.minX + 0.94, B.floorY + 1.28, cabZ);
        screen.rotation.y = Math.PI * 0.5;
        sg.add(cab, screen);
      }
    } else if (st.category === 'tech') {
      const oledMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: createMenuOrScreenTexture('GALERI UHD 8K', '#082f49', '#22d3ee', ['LAPTOP PRO X1', 'SMARTPHONE ULTRA', 'AUDIO HI-FI']),
        }),
      );
      const oledWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.55, 0.14)), darkSlateMat);
      oledWall.position.set(scx, B.floorY + 1.75, st.maxZ - 0.28);
      const oledScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.95, 1.32)), oledMat);
      oledScreen.position.set(scx, B.floorY + 1.75, st.maxZ - 0.36);
      oledScreen.rotation.y = Math.PI;
      const demoTbl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.88, 0.72)), steelTrimMat);
      demoTbl.position.set(scx, B.floorY + 0.44, st.minZ + 0.65);
      for (const lx of [scx - 0.5, scx, scx + 0.5]) {
        const dev = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.22)), cyanNeonMat);
        dev.position.set(lx, B.floorY + 0.91, st.minZ + 0.65);
        sg.add(dev);
      }
      sg.add(oledWall, oledScreen, demoTbl);
    } else if (st.category === 'foodcourt') {
      const fcCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.05, 0.95)), warmWoodMat);
      fcCounter.position.set(scx, B.floorY + 0.53, st.maxZ - 0.82);
      const fcMenu = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(3.2, 1.0)),
        trackMat(
          new THREE.MeshBasicMaterial({
            map: createMenuOrScreenTexture('KULINER NUSANTARA', '#431407', '#fb923c', ['Ramen Kari · 45K', 'Gelato Matcha · 28K', 'Sate Maranggi · 40K']),
          }),
        ),
      );
      fcMenu.position.set(scx, B.floorY + 2.25, st.maxZ - 0.22);
      fcMenu.rotation.y = Math.PI;
      sg.add(fcCounter, fcMenu);
      for (const tx of [scx - 1.15, scx + 1.15]) {
        const table = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.78, 0.75)), marbleFloorMat);
        table.position.set(tx, B.floorY + 0.39, st.minZ + 0.65);
        sg.add(table);
      }
    } else if (st.category === 'minimarket') {
      const chillerTex = createMenuOrScreenTexture('MINUMAN 24J', '#064e3b', '#34d399', ['ES KOPI BOTOL', 'TEH MELATI', 'AIR MINERAL']);
      const chillerMat = trackMat(new THREE.MeshBasicMaterial({ map: chillerTex }));
      for (const cx of [scx - 0.68, scx + 0.68]) {
        const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 2.1, 0.75)), steelTrimMat);
        cabinet.position.set(cx, B.floorY + 1.05, st.maxZ - 0.62);
        const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.98, 1.65)), chillerMat);
        face.position.set(cx, B.floorY + 1.1, st.maxZ - 1.01);
        face.rotation.y = Math.PI;
        sg.add(cabinet, face);
      }
      const checkout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.96, 0.65)), accentMat);
      checkout.position.set(scx, B.floorY + 0.48, st.minZ + 0.65);
      sg.add(checkout);
    }

    interiorGroup.add(sg);
  };

  for (const st of UNDERGROUND_MALL_STORES) {
    buildStore(st);
  }

  // =========================================================================
  // 6. ESCALATOR UP TO FREEDOM GRAND MALL + 7-STATION MRT EXPRESS CONCOURSE
  // =========================================================================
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
  const escGlassL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.78, 2.75)), glassMat);
  escGlassL.position.set(-0.72, 1.24, 0.22);
  escGlassL.rotation.x = 0.54;
  const escGlassR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.78, 2.75)), glassMat);
  escGlassR.position.set(0.72, 1.24, 0.22);
  escGlassR.rotation.x = 0.54;
  escUpGroup.add(escArch, escHeaderSign, escMatPad, escSlope, escGlassL, escGlassR);
  interiorGroup.add(escUpGroup);

  // Shared Mall Access Kiosk Signboard material reused across all 7 MRT stations
  const platKioskSignMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: createGateSignTexture('MALL', 'MALL BAWAH TANAH', '#10b981', '[E] Masuk Hub 6 Toko & 7 MRT'),
    }),
  );

  // Build ALL 7 MRT Express Transfer Portals inside the Grand Mall + Platform Mall Kiosks on ALL 7 MRT Stations!
  for (const gate of UNDERGROUND_MALL_GATES) {
    const portalNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: gate.lineColor }));
    const mallPortalSignMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: createGateSignTexture(gate.stationCode, gate.stationName, gate.lineHex, '[E] Menuju Peron MRT'),
      }),
    );

    // A) Mall-side 7-Station Express Gate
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
    const neonStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.08, 0.4)), portalNeonMat);
    neonStrip.position.set(0, 2.38, 0.02);
    const signPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.82, 0.55)), mallPortalSignMat);
    signPlane.position.set(0, 2.68, 0.19);
    const thresholdPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.03, 0.55)), portalNeonMat);
    thresholdPad.position.set(0, 0.015, 0.25);
    mg.add(frameTop, frameL, frameR, glassPortal, neonStrip, signPlane, thresholdPad);
    interiorGroup.add(mg);

    // B) Platform-side Mall Access Kiosk (placed cleanly on every one of the 7 MRT stations!)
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

  // =========================================================================
  // 7. ARTICULATED AMBIENT SHOPPERS & STAFF NPCs INSIDE MALL
  // =========================================================================
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.65 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
  const npcRigs: Array<{ root: THREE.Group; phase: number; baseY: number }> = [];

  const createCompactMallNpc = (spec: MallNpcSpec) => {
    const g = new THREE.Group();
    g.position.set(spec.x, spec.y, spec.z);
    g.rotation.y = spec.yaw;

    const shirtM = trackMat(new THREE.MeshStandardMaterial({ color: spec.shirtColor, roughness: 0.68 }));
    const pantsM = trackMat(new THREE.MeshStandardMaterial({ color: spec.skirtOrPantsColor, roughness: 0.74 }));
    const hairM = trackMat(new THREE.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.6 }));

    // Shoes & Legs (distinct, grounded, never floating)
    for (const side of [-0.09, 0.09]) {
      const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.2)), shoeMat);
      shoe.position.set(side, 0.04, 0.02);
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.05, 0.64, 8)), pantsM);
      leg.position.set(side, 0.4, 0);
      g.add(shoe, leg);
    }

    // Torso / Tunic / Skirt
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

    // Arms
    for (const side of [-0.23, 0.23]) {
      const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.04, 0.44, 8)), shirtM);
      arm.position.set(side, 1.04, 0);
      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 6)), skinMat);
      hand.position.set(side, 0.8, 0);
      g.add(arm, hand);
    }

    // Neck, Head, Hair Crown & Ponytail/Bun for female NPCs
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.055, 0.09, 8)), skinMat);
    neck.position.set(0, 1.33, 0);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), skinMat);
    head.position.set(0, 1.46, 0);
    const hair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)), hairM);
    hair.position.set(0, 1.47, -0.01);
    g.add(neck, head, hair);

    if (spec.isFemale) {
      const ponytail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.24, 8)), hairM);
      ponytail.position.set(0, 1.38, -0.14);
      ponytail.rotation.x = 0.28;
      g.add(ponytail);
    }

    interiorGroup.add(g);
    npcRigs.push({ root: g, phase: spec.phaseOffset, baseY: spec.y });
  };

  for (const npc of UNDERGROUND_MALL_NPCS) {
    createCompactMallNpc(npc);
  }

  // =========================================================================
  // 8. SUBTERRANEAN LIGHTING (Strictly capped at 2 PointLights on GPU, culled on surface!)
  // =========================================================================
  const mallLight1 = enableLights ? new THREE.PointLight(0xfff5e4, 2.2, 22, 1.35) : null;
  if (mallLight1) {
    mallLight1.position.set(1.6, B.ceilingY - 0.8, -3.5);
    interiorGroup.add(mallLight1);
  }
  const mallLight2 = enableLights ? new THREE.PointLight(0xe0f2fe, 1.9, 20, 1.35) : null;
  if (mallLight2) {
    mallLight2.position.set(6.5, B.ceilingY - 0.8, 1.2);
    interiorGroup.add(mallLight2);
  }

  return {
    group: root,
    update: (elapsedTime: number, playerY: number) => {
      const isSubterranean = playerY < -3.0;
      if (root.visible !== isSubterranean) {
        root.visible = isSubterranean;
        if (mallLight1) mallLight1.visible = isSubterranean;
        if (mallLight2) mallLight2.visible = isSubterranean;
      }
      if (!isSubterranean) return;

      // Gentle zero-allocation idle motion for mall NPCs & water orb shimmer
      const orbPulse = 1 + Math.sin(elapsedTime * 2.4) * 0.08;
      waterOrb.scale.set(orbPulse, orbPulse, orbPulse);
      waterOrb.position.y = 1.42 + Math.sin(elapsedTime * 1.9) * 0.04;

      for (let i = 0; i < npcRigs.length; i++) {
        const n = npcRigs[i];
        n.root.position.y = n.baseY + Math.abs(Math.sin(elapsedTime * 2.1 + n.phase)) * 0.02;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
