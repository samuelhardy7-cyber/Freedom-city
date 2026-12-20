export type SaharaIslandZone =
  | 'ocean'
  | 'pier'
  | 'beach'
  | 'dunes'
  | 'oasis'
  | 'oasis_water'
  | 'camp'
  | 'ruins'
  | 'mesa';

export interface SaharaIslandTerrainHit {
  onIsland: boolean;
  onPier: boolean;
  isDry: boolean;
  inOasisWater: boolean;
  y: number;
  waterSurfaceY: number;
  zone: SaharaIslandZone;
  coastRadius: number;
  radialT: number;
}

export type ArcticIslandZone =
  | 'ocean'
  | 'pier'
  | 'shore_ice'
  | 'snow_plains'
  | 'igloo_village'
  | 'outpost'
  | 'frozen_pond'
  | 'glacier_peak';

export interface ArcticIslandTerrainHit {
  onIsland: boolean;
  onPier: boolean;
  isDry: boolean;
  y: number;
  zone: ArcticIslandZone;
  coastRadius: number;
  radialT: number;
}

export interface IslandColliderSpec {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  kind: 'building' | 'prop';
  blocksCamera: boolean;
}

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pulau Gurun Sahara & Oasis — Placed in verified open ocean southwest of Golden Horizon
 * and south of Pulau Cendekia & Pertahanan.
 */
export const SAHARA_DESERT_ISLAND = {
  id: 'island_sahara_oasis',
  name: 'Pulau Gurun Sahara & Oasis',
  cx: -375,
  cz: 410,
  radius: 66,
  maxScanRadius: 74,
  pier: {
    minX: -319,
    maxX: -299,
    minZ: 406.5,
    maxZ: 413.5,
    y: 0.28,
  },
  oasisPos: { x: -378, z: 407, radius: 13.5, waterY: 1.55 },
  campPos: { x: -353, z: 407 },
  ruinsPos: { x: -386, z: 376 },
  archPos: { x: -408, z: 420 },
  northDunePeak: { x: -396, z: 392, height: 14.5 },
  southDunePeak: { x: -367, z: 444, height: 11.4 },
} as const;

export function getSaharaIslandCoastRadiusAtAngle(angle: number): number {
  const eastCove = -2.5 * Math.exp(-Math.pow(Math.sin(angle * 0.5), 2) * 5.0);
  const westHeadland = 4.5 * Math.exp(-Math.pow(Math.sin((angle - Math.PI) * 0.5), 2) * 3.2);
  const organic =
    2.6 * Math.cos(angle * 2 + 0.5) +
    1.9 * Math.sin(angle * 3 - 0.65) +
    1.1 * Math.cos(angle * 5 + 0.9);
  return 62.5 + eastCove + westHeadland + organic;
}

export function getSaharaIslandHeightAndZoneAt(
  x: number,
  z: number,
  referenceY?: number,
  includePier = true,
): SaharaIslandTerrainHit {
  const sahara = SAHARA_DESERT_ISLAND;
  const dx = x - sahara.cx;
  const dz = z - sahara.cz;
  const dist = Math.hypot(dx, dz);

  if (dist > sahara.maxScanRadius + 10) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      inOasisWater: false,
      y: 0,
      waterSurfaceY: sahara.oasisPos.waterY,
      zone: 'ocean',
      coastRadius: sahara.radius,
      radialT: 2,
    };
  }

  if (
    includePier &&
    x >= sahara.pier.minX &&
    x <= sahara.pier.maxX &&
    z >= sahara.pier.minZ &&
    z <= sahara.pier.maxZ &&
    (referenceY === undefined || referenceY >= -0.22)
  ) {
    return {
      onIsland: true,
      onPier: true,
      isDry: true,
      inOasisWater: false,
      y: sahara.pier.y,
      waterSurfaceY: sahara.oasisPos.waterY,
      zone: 'pier',
      coastRadius: sahara.radius,
      radialT: 0.9,
    };
  }

  const angle = Math.atan2(dz, dx);
  const coastR = getSaharaIslandCoastRadiusAtAngle(angle);
  const shoreOuterR = coastR + 4.4;

  if (dist > shoreOuterR) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      inOasisWater: false,
      y: 0,
      waterSurfaceY: sahara.oasisPos.waterY,
      zone: 'ocean',
      coastRadius: coastR,
      radialT: dist / coastR,
    };
  }

  const radialT = dist / coastR;
  let y = 0;
  if (radialT >= 0.91) {
    const st = smoothstep01(0.91, 1.07, radialT);
    y = 0.16 - st * 0.68;
  } else if (radialT >= 0.72) {
    const bt = smoothstep01(0.91, 0.72, radialT);
    y = 0.16 + bt * 1.69;
  } else {
    y = 1.85;
  }

  const uplandMask = 1 - smoothstep01(0.68, 0.91, radialT);

  // Sculpted sweeping crescent Barchan sand dunes + wind-rippled desert swells
  const dNorthDune = Math.hypot((x - sahara.northDunePeak.x) * 0.85, (z - sahara.northDunePeak.z) * 1.12);
  const northCrest = Math.exp(-Math.pow((x - sahara.northDunePeak.x) * 0.12 + (z - sahara.northDunePeak.z) * 0.08, 2));
  const northDuneBoost = (11.2 * Math.exp(-(dNorthDune * dNorthDune) / 260.0) + 2.2 * northCrest * Math.exp(-(dNorthDune * dNorthDune) / 400.0));

  const dSouthDune = Math.hypot((x - sahara.southDunePeak.x) * 0.95, (z - sahara.southDunePeak.z) * 0.92);
  const southDuneBoost = 9.4 * Math.exp(-(dSouthDune * dSouthDune) / 230.0);

  const dWestRidge = Math.hypot((x - (-414)) * 0.9, (z - 426) * 0.85);
  const westMesaBoost = 7.2 * Math.exp(-(dWestRidge * dWestRidge) / 210.0);

  const rippleWaves =
    1.15 * Math.sin(dx * 0.11 + Math.cos(dz * 0.08) * 1.4) +
    0.55 * Math.cos(dz * 0.14 - dx * 0.05);

  y += uplandMask * Math.max(0, northDuneBoost + southDuneBoost + westMesaBoost + rippleWaves);

  // Keep East pier landing corridor smooth & walkable
  if (dx > 28 && Math.abs(dz) < 8.5) {
    const corrT = (1 - smoothstep01(3.5, 8.5, Math.abs(dz))) * smoothstep01(28, 38, dx);
    const targetPierBeachY = radialT >= 0.91 ? y : 0.95 + (1 - smoothstep01(0.72, 0.91, radialT)) * 0.9;
    y = y * (1 - corrT * 0.85) + targetPierBeachY * (corrT * 0.85);
  }

  // Sculpt Bedouin Oasis Camp Terrace (-353, 407)
  const dCamp = Math.hypot(x - sahara.campPos.x, z - sahara.campPos.z);
  if (dCamp < 10.5) {
    const flatT = 1 - smoothstep01(6.0, 10.5, dCamp);
    y = y * (1 - flatT) + 1.95 * flatT;
  }

  // Sculpt Ancient Desert Obelisk & Ruins Plaza (-386, 376)
  const dRuins = Math.hypot(x - sahara.ruinsPos.x, z - sahara.ruinsPos.z);
  if (dRuins < 10.0) {
    const flatT = 1 - smoothstep01(5.8, 10.0, dRuins);
    y = y * (1 - flatT) + 2.45 * flatT;
  }

  // Sculpt Sandstone Arch Mesa Terrace (-408, 420)
  const dArch = Math.hypot(x - sahara.archPos.x, z - sahara.archPos.z);
  if (dArch < 9.5) {
    const flatT = 1 - smoothstep01(5.0, 9.5, dArch);
    y = y * (1 - flatT) + 3.45 * flatT;
  }

  // Sculpt Central Oasis Palm Bank & Crystal Turquoise Lagoon Basin (-378, 407)
  const oasisDx = (x - sahara.oasisPos.x) * 0.94;
  const oasisDz = (z - sahara.oasisPos.z) * 1.08;
  const dOasis = Math.hypot(oasisDx, oasisDz) + 0.65 * Math.sin(Math.atan2(oasisDz, oasisDx) * 3 + 0.6);
  const oasisOuterBankR = sahara.oasisPos.radius + 5.2;
  let inOasisWater = false;
  if (dOasis < oasisOuterBankR) {
    const bankT = 1 - smoothstep01(sahara.oasisPos.radius - 1.5, oasisOuterBankR, dOasis);
    y = y * (1 - bankT) + 1.85 * bankT;
    if (dOasis < sahara.oasisPos.radius - 2.2) {
      const bowlT = 1 - smoothstep01(2.0, sahara.oasisPos.radius - 2.2, dOasis);
      const bedY = 1.55 - 0.85 * (0.25 + 0.75 * bowlT);
      y = Math.min(y, bedY);
      inOasisWater = y < sahara.oasisPos.waterY - 0.14;
    }
  }

  let zone: SaharaIslandZone = 'dunes';
  if (y < -0.05) {
    zone = 'ocean';
  } else if (inOasisWater) {
    zone = 'oasis_water';
  } else if (dOasis < oasisOuterBankR) {
    zone = 'oasis';
  } else if (dCamp < 8.5) {
    zone = 'camp';
  } else if (dRuins < 8.0) {
    zone = 'ruins';
  } else if (dArch < 7.5 || westMesaBoost > 4.2) {
    zone = 'mesa';
  } else if (radialT >= 0.74 && y < 2.2) {
    zone = 'beach';
  }

  return {
    onIsland: true,
    onPier: false,
    isDry: y >= -0.05 && !inOasisWater,
    inOasisWater,
    y,
    waterSurfaceY: sahara.oasisPos.waterY,
    zone,
    coastRadius: coastR,
    radialT,
  };
}

export function isOnSaharaIsland(x: number, z: number, referenceY?: number): boolean {
  const hit = getSaharaIslandHeightAndZoneAt(x, z, referenceY);
  return hit.onIsland && hit.isDry;
}

export function getSaharaIslandColliders(): IslandColliderSpec[] {
  const s = SAHARA_DESERT_ISLAND;
  return [
    // Sandstone Arch twin pillars (open walkway straight beneath the arch!)
    {
      id: 'sahara_arch_north',
      minX: s.archPos.x - 1.8,
      maxX: s.archPos.x + 1.8,
      minZ: s.archPos.z - 5.2,
      maxZ: s.archPos.z - 2.4,
      minY: 2.5,
      maxY: 12.5,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'sahara_arch_south',
      minX: s.archPos.x - 1.8,
      maxX: s.archPos.x + 1.8,
      minZ: s.archPos.z + 2.4,
      maxZ: s.archPos.z + 5.2,
      minY: 2.5,
      maxY: 12.5,
      kind: 'building',
      blocksCamera: true,
    },
    // Bedouin Tent center pole & cushions (walkable entrance on West facing oasis)
    {
      id: 'sahara_bedouin_tent',
      minX: s.campPos.x + 0.5,
      maxX: s.campPos.x + 4.4,
      minZ: s.campPos.z - 2.6,
      maxZ: s.campPos.z + 2.6,
      minY: 1.5,
      maxY: 6.2,
      kind: 'building',
      blocksCamera: true,
    },
    // Ancient Carved Desert Obelisk
    {
      id: 'sahara_ancient_obelisk',
      minX: s.ruinsPos.x - 1.5,
      maxX: s.ruinsPos.x + 1.5,
      minZ: s.ruinsPos.z - 1.5,
      maxZ: s.ruinsPos.z + 1.5,
      minY: 2.0,
      maxY: 12.8,
      kind: 'building',
      blocksCamera: true,
    },
  ];
}

/**
 * Pulau Kutub Utara (Salju & Aurora) — Placed in verified far-north open ocean
 * between Aero Highland and Kota Mataram.
 */
export const ARCTIC_POLAR_ISLAND = {
  id: 'island_arctic_polar',
  name: 'Pulau Kutub Utara (Salju & Aurora)',
  cx: 165,
  cz: -470,
  radius: 66,
  maxScanRadius: 74,
  pier: {
    minX: 161.5,
    maxX: 168.5,
    minZ: -414,
    maxZ: -394,
    y: 0.28,
  },
  outpostPos: { x: 165, z: -432 },
  iglooVillagePos: { x: 139, z: -456 },
  icePondPos: { x: 189, z: -456, radius: 11.2, iceY: 1.65 },
  iceArchPos: { x: 199, z: -488 },
  glacialPeak: { x: 164, z: -502, height: 19.6 },
} as const;

export function getArcticIslandCoastRadiusAtAngle(angle: number): number {
  const southCove = -2.4 * Math.exp(-Math.pow(Math.sin((angle - Math.PI * 0.5) * 0.5), 2) * 5.0);
  const northFjord = 5.0 * Math.exp(-Math.pow(Math.sin((angle + Math.PI * 0.5) * 0.5), 2) * 2.8);
  const glacialTeeth =
    2.5 * Math.cos(angle * 2 - 0.3) +
    2.2 * Math.sin(angle * 4 + 0.4) +
    1.3 * Math.cos(angle * 7 - 0.8);
  return 62.5 + southCove + northFjord + glacialTeeth;
}

export function getArcticIslandHeightAndZoneAt(
  x: number,
  z: number,
  referenceY?: number,
  includePier = true,
): ArcticIslandTerrainHit {
  const arctic = ARCTIC_POLAR_ISLAND;
  const dx = x - arctic.cx;
  const dz = z - arctic.cz;
  const dist = Math.hypot(dx, dz);

  if (dist > arctic.maxScanRadius + 10) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      y: 0,
      zone: 'ocean',
      coastRadius: arctic.radius,
      radialT: 2,
    };
  }

  if (
    includePier &&
    x >= arctic.pier.minX &&
    x <= arctic.pier.maxX &&
    z >= arctic.pier.minZ &&
    z <= arctic.pier.maxZ &&
    (referenceY === undefined || referenceY >= -0.22)
  ) {
    return {
      onIsland: true,
      onPier: true,
      isDry: true,
      y: arctic.pier.y,
      zone: 'pier',
      coastRadius: arctic.radius,
      radialT: 0.9,
    };
  }

  const angle = Math.atan2(dz, dx);
  const coastR = getArcticIslandCoastRadiusAtAngle(angle);
  const shoreOuterR = coastR + 4.4;

  if (dist > shoreOuterR) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      y: 0,
      zone: 'ocean',
      coastRadius: coastR,
      radialT: dist / coastR,
    };
  }

  const radialT = dist / coastR;
  let y = 0;
  if (radialT >= 0.91) {
    const st = smoothstep01(0.91, 1.07, radialT);
    y = 0.16 - st * 0.68;
  } else if (radialT >= 0.73) {
    const bt = smoothstep01(0.91, 0.73, radialT);
    y = 0.16 + bt * 1.64;
  } else {
    y = 1.8;
  }

  const uplandMask = 1 - smoothstep01(0.68, 0.91, radialT);

  // Towering North Pole Glacial Mountain Peak (164, -502) with faceted snow ridges
  const dPeak = Math.hypot(x - arctic.glacialPeak.x, z - arctic.glacialPeak.z);
  const ridgeHarmonic = 1 + 0.11 * Math.cos(Math.atan2(z - arctic.glacialPeak.z, x - arctic.glacialPeak.x) * 4 + 0.35);
  const peakBoost = 17.8 * Math.exp(-(dPeak * dPeak) / (300.0 * ridgeHarmonic));

  // Flanking West & East snowdrifts
  const dWestHill = Math.hypot(x - 130, z - (-482));
  const westHillBoost = 7.4 * Math.exp(-(dWestHill * dWestHill) / 240.0);

  const dEastHill = Math.hypot(x - 202, z - (-488));
  const eastHillBoost = 6.8 * Math.exp(-(dEastHill * dEastHill) / 220.0);

  const snowDrift = 0.65 * Math.sin(dx * 0.09 + 0.3) * Math.cos(dz * 0.09 - 0.5);

  y += uplandMask * Math.max(0, peakBoost + westHillBoost + eastHillBoost + snowDrift);

  // Keep South pier approach gently flat
  if (dz > 28 && Math.abs(dx) < 8.5) {
    const corrT = (1 - smoothstep01(3.5, 8.5, Math.abs(dx))) * smoothstep01(28, 38, dz);
    const targetShoreY = radialT >= 0.91 ? y : 0.95 + (1 - smoothstep01(0.73, 0.91, radialT)) * 0.85;
    y = y * (1 - corrT * 0.85) + targetShoreY * (corrT * 0.85);
  }

  // Nordic Aurora Outpost Deck Terrace (165, -432)
  const dOutpost = Math.hypot(x - arctic.outpostPos.x, z - arctic.outpostPos.z);
  if (dOutpost < 11.5) {
    const flatT = 1 - smoothstep01(6.8, 11.5, dOutpost);
    y = y * (1 - flatT) + 1.85 * flatT;
  }

  // Igloo Village Snow Plaza (139, -456)
  const dIgloo = Math.hypot(x - arctic.iglooVillagePos.x, z - arctic.iglooVillagePos.z);
  if (dIgloo < 13.5) {
    const flatT = 1 - smoothstep01(8.2, 13.5, dIgloo);
    y = y * (1 - flatT) + 2.05 * flatT;
  }

  // Frozen Crystal Ice Pond (189, -456)
  const dPond = Math.hypot((x - arctic.icePondPos.x) * 0.92, (z - arctic.icePondPos.z) * 1.08);
  if (dPond < arctic.icePondPos.radius + 3.5) {
    const pondT = 1 - smoothstep01(arctic.icePondPos.radius - 1.5, arctic.icePondPos.radius + 3.5, dPond);
    y = y * (1 - pondT) + arctic.icePondPos.iceY * pondT;
  }

  let zone: ArcticIslandZone = 'snow_plains';
  if (y < -0.05) {
    zone = 'ocean';
  } else if (dPond < arctic.icePondPos.radius - 0.5) {
    zone = 'frozen_pond';
  } else if (dOutpost < 9.5) {
    zone = 'outpost';
  } else if (dIgloo < 11.5) {
    zone = 'igloo_village';
  } else if (dPeak < 22.0 && y >= 7.2) {
    zone = 'glacier_peak';
  } else if (radialT >= 0.74 && y < 2.05) {
    zone = 'shore_ice';
  }

  return {
    onIsland: true,
    onPier: false,
    isDry: y >= -0.05,
    y,
    zone,
    coastRadius: coastR,
    radialT,
  };
}

export function isOnArcticIsland(x: number, z: number, referenceY?: number): boolean {
  const hit = getArcticIslandHeightAndZoneAt(x, z, referenceY);
  return hit.onIsland && hit.isDry;
}

export function getArcticIslandColliders(): IslandColliderSpec[] {
  const a = ARCTIC_POLAR_ISLAND;
  const ig = a.iglooVillagePos;
  return [
    // 3 Sculpted Igloo Domes positioned around open central firepit plaza
    {
      id: 'arctic_igloo_west',
      minX: ig.x - 8.4,
      maxX: ig.x - 3.6,
      minZ: ig.z - 2.4,
      maxZ: ig.z + 2.4,
      minY: 1.5,
      maxY: 5.5,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'arctic_igloo_north',
      minX: ig.x - 2.4,
      maxX: ig.x + 2.4,
      minZ: ig.z - 8.6,
      maxZ: ig.z - 3.8,
      minY: 1.5,
      maxY: 5.5,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'arctic_igloo_south',
      minX: ig.x - 2.3,
      maxX: ig.x + 2.3,
      minZ: ig.z + 3.8,
      maxZ: ig.z + 8.4,
      minY: 1.5,
      maxY: 5.5,
      kind: 'building',
      blocksCamera: true,
    },
    // Central cozy Arctic campfire hearth
    {
      id: 'arctic_igloo_hearth',
      minX: ig.x - 0.95,
      maxX: ig.x + 0.95,
      minZ: ig.z - 0.95,
      maxZ: ig.z + 0.95,
      minY: 1.6,
      maxY: 3.4,
      kind: 'prop',
      blocksCamera: false,
    },
    // Nordic Aurora Research Lodge cabin body (North edge of outpost deck)
    {
      id: 'arctic_aurora_lodge',
      minX: a.outpostPos.x - 4.2,
      maxX: a.outpostPos.x + 4.2,
      minZ: a.outpostPos.z - 8.8,
      maxZ: a.outpostPos.z - 3.2,
      minY: 1.4,
      maxY: 8.6,
      kind: 'building',
      blocksCamera: true,
    },
    // Glacial Ice Arch Pillars (wide path open between pillars)
    {
      id: 'arctic_ice_arch_west',
      minX: a.iceArchPos.x - 5.0,
      maxX: a.iceArchPos.x - 2.4,
      minZ: a.iceArchPos.z - 1.8,
      maxZ: a.iceArchPos.z + 1.8,
      minY: 2.0,
      maxY: 11.5,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'arctic_ice_arch_east',
      minX: a.iceArchPos.x + 2.4,
      maxX: a.iceArchPos.x + 5.0,
      minZ: a.iceArchPos.z - 1.8,
      maxZ: a.iceArchPos.z + 1.8,
      minY: 2.0,
      maxY: 11.5,
      kind: 'building',
      blocksCamera: true,
    },
  ];
}
