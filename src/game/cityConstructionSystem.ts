import type { NpcState } from './types';

export type ConstructionStage = 'foundation' | 'framing' | 'facade' | 'completed';

export interface CityConstructionSiteSpec {
  id: string;
  name: string;
  districtName: string;
  cityName: string;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  accentColor: number;
  ratePerSecond: number;
  crewNames: [string, string];
  crewRoles: [string, string];
}

export interface CityConstructionSiteState {
  id: string;
  progressPct: number; // 0 .. 100
  stage: ConstructionStage;
  tier: number; // 1+ (each completed 100% upgrades civic tier & begins next expansion)
  completedProjectsCount: number;
  activeWorkersCount: number;
  currentTaskLabel: string;
}

export interface CityConstructionState {
  sites: Record<string, CityConstructionSiteState>;
  totalWorkActions: number;
  totalBuildingsCompleted: number;
  lastUpdatedAt: number;
}

export interface OfflineCityWorkReport {
  elapsedSeconds: number;
  progressedPctTotal: number;
  completedNewBuildings: number;
  summaryText: string;
}

export const SIDEWALK_BASE_Y = 0.14;

export const CITY_CONSTRUCTION_SITES: CityConstructionSiteSpec[] = [
  {
    id: 'site_coral_plaza',
    name: 'Paviliun Inovasi Warga',
    districtName: 'Coastal',
    cityName: 'Liberty Metro',
    x: 34,
    y: SIDEWALK_BASE_Y,
    z: 28,
    width: 4.6,
    depth: 4.6,
    accentColor: 0xf59e0b,
    ratePerSecond: 0.42,
    crewNames: ['Mandor Hendra', 'Teknisi Sari'],
    crewRoles: ['Mandor Konstruksi Kota', 'Insinyur Struktur Sipil'],
  },
  {
    id: 'site_park_library',
    name: 'Balai Baca Taman',
    districtName: 'Residential Park',
    cityName: 'Liberty Metro',
    x: -28,
    y: SIDEWALK_BASE_Y,
    z: 26,
    width: 4.6,
    depth: 4.6,
    accentColor: 0x10b981,
    ratePerSecond: 0.36,
    crewNames: ['Arsitek Wahyu', 'Tukang Eko'],
    crewRoles: ['Arsitek Ruang Publik', 'Pekerja Konstruksi'],
  },
  {
    id: 'site_downtown_hub',
    name: 'Menara Transit Metro',
    districtName: 'Downtown',
    cityName: 'Liberty Metro',
    x: -24,
    y: SIDEWALK_BASE_Y,
    z: -14,
    width: 4.6,
    depth: 4.6,
    accentColor: 0x38bdf8,
    ratePerSecond: 0.33,
    crewNames: ['Insinyur Tegar', 'Operator Nia'],
    crewRoles: ['Kepala Proyek Gedung', 'Operator Derek & Baja'],
  },
  {
    id: 'site_coastal_observatory',
    name: 'Menara Pantau Teluk',
    districtName: 'Coastal Boulevard',
    cityName: 'Liberty Metro',
    x: 26,
    y: SIDEWALK_BASE_Y,
    z: 50,
    width: 4.6,
    depth: 4.6,
    accentColor: 0xa855f7,
    ratePerSecond: 0.3,
    crewNames: ['Teknisi Galih', 'Arsitek Dina'],
    crewRoles: ['Spesialis Konstruksi Pesisir', 'Desainer Fasad Kota'],
  },
];

export function resolveConstructionStage(progressPct: number): ConstructionStage {
  if (progressPct >= 98) return 'completed';
  if (progressPct >= 60) return 'facade';
  if (progressPct >= 25) return 'framing';
  return 'foundation';
}

export function getConstructionTaskLabel(stage: ConstructionStage, tier: number): string {
  switch (stage) {
    case 'foundation':
      return `Tahap ${tier} · Pengecoran Pondasi`;
    case 'framing':
      return `Tahap ${tier} · Rangka Baja & Perancah`;
    case 'facade':
      return `Tahap ${tier} · Dinding Kaca & Atap`;
    case 'completed':
      return `Tahap ${tier} · Bangunan Siap Pakai`;
  }
}

export function createInitialCityConstructionState(
  nowMs = Date.now(),
): CityConstructionState {
  const initialSeeds: Record<string, number> = {
    site_coral_plaza: 34,
    site_park_library: 58,
    site_downtown_hub: 22,
    site_coastal_observatory: 45,
  };
  const sites: Record<string, CityConstructionSiteState> = {};
  for (const spec of CITY_CONSTRUCTION_SITES) {
    const pct = initialSeeds[spec.id] ?? 25;
    const stage = resolveConstructionStage(pct);
    sites[spec.id] = {
      id: spec.id,
      progressPct: pct,
      stage,
      tier: 1,
      completedProjectsCount: 0,
      activeWorkersCount: 2,
      currentTaskLabel: getConstructionTaskLabel(stage, 1),
    };
  }
  return {
    sites,
    totalWorkActions: 0,
    totalBuildingsCompleted: 0,
    lastUpdatedAt: nowMs,
  };
}

export function normalizeCityConstructionState(
  raw: unknown,
  nowMs = Date.now(),
): CityConstructionState {
  const base = createInitialCityConstructionState(nowMs);
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<CityConstructionState>;
  const rawSites = obj.sites && typeof obj.sites === 'object' ? obj.sites : {};
  const sites: Record<string, CityConstructionSiteState> = {};
  for (const spec of CITY_CONSTRUCTION_SITES) {
    const s = (rawSites as Record<string, Partial<CityConstructionSiteState>>)[spec.id];
    const progressPct =
      s && typeof s.progressPct === 'number' && Number.isFinite(s.progressPct)
        ? Math.max(0, Math.min(100, s.progressPct))
        : base.sites[spec.id].progressPct;
    const tier =
      s && typeof s.tier === 'number' && Number.isFinite(s.tier)
        ? Math.max(1, Math.floor(s.tier))
        : 1;
    const completedProjectsCount =
      s && typeof s.completedProjectsCount === 'number' && Number.isFinite(s.completedProjectsCount)
        ? Math.max(0, Math.floor(s.completedProjectsCount))
        : 0;
    const stage = resolveConstructionStage(progressPct);
    sites[spec.id] = {
      id: spec.id,
      progressPct,
      stage,
      tier,
      completedProjectsCount,
      activeWorkersCount: 2,
      currentTaskLabel: getConstructionTaskLabel(stage, tier),
    };
  }
  return {
    sites,
    totalWorkActions:
      typeof obj.totalWorkActions === 'number' && Number.isFinite(obj.totalWorkActions)
        ? Math.max(0, Math.floor(obj.totalWorkActions))
        : 0,
    totalBuildingsCompleted:
      typeof obj.totalBuildingsCompleted === 'number' && Number.isFinite(obj.totalBuildingsCompleted)
        ? Math.max(0, Math.floor(obj.totalBuildingsCompleted))
        : 0,
    lastUpdatedAt:
      typeof obj.lastUpdatedAt === 'number' && Number.isFinite(obj.lastUpdatedAt)
        ? obj.lastUpdatedAt
        : nowMs,
  };
}

export function stepCityConstruction(
  state: CityConstructionState,
  dtSeconds: number,
  nowMs = Date.now(),
): { state: CityConstructionState; newlyCompletedSiteNames: string[]; totalDeltaPct: number } {
  const safeDt = Math.max(0, dtSeconds);
  if (safeDt <= 0) {
    return { state, newlyCompletedSiteNames: [], totalDeltaPct: 0 };
  }

  let totalDeltaPct = 0;
  let newBuildings = 0;
  const newlyCompletedSiteNames: string[] = [];
  const nextSites: Record<string, CityConstructionSiteState> = {};

  for (const spec of CITY_CONSTRUCTION_SITES) {
    const prev = state.sites[spec.id] ?? {
      id: spec.id,
      progressPct: 20,
      stage: 'foundation' as ConstructionStage,
      tier: 1,
      completedProjectsCount: 0,
      activeWorkersCount: 2,
      currentTaskLabel: getConstructionTaskLabel('foundation', 1),
    };

    const gain = spec.ratePerSecond * safeDt;
    totalDeltaPct += gain;
    let totalPct = prev.progressPct + gain;
    let tier = prev.tier;
    let completedCount = prev.completedProjectsCount;

    while (totalPct >= 100) {
      totalPct -= 100;
      completedCount += 1;
      tier += 1;
      newBuildings += 1;
      newlyCompletedSiteNames.push(spec.name);
    }

    const stage = resolveConstructionStage(totalPct);
    nextSites[spec.id] = {
      id: spec.id,
      progressPct: Number(totalPct.toFixed(2)),
      stage,
      tier,
      completedProjectsCount: completedCount,
      activeWorkersCount: 2,
      currentTaskLabel: getConstructionTaskLabel(stage, tier),
    };
  }

  const workActionIncrement = Math.max(1, Math.round(safeDt * 0.5));
  return {
    state: {
      sites: nextSites,
      totalWorkActions: state.totalWorkActions + workActionIncrement,
      totalBuildingsCompleted: state.totalBuildingsCompleted + newBuildings,
      lastUpdatedAt: nowMs,
    },
    newlyCompletedSiteNames,
    totalDeltaPct,
  };
}

/**
 * Simulates NPC builder work while the player was away/offline between sessions.
 * Caps simulated away window cleanly at maxOfflineHours so values remain steady and realistic.
 */
export function applyOfflineCityWork(
  state: CityConstructionState,
  nowMs = Date.now(),
  maxOfflineHours = 72,
): { state: CityConstructionState; report: OfflineCityWorkReport | null } {
  const rawElapsedSec = Math.max(0, (nowMs - state.lastUpdatedAt) / 1000);
  if (rawElapsedSec < 5) {
    return { state: { ...state, lastUpdatedAt: nowMs }, report: null };
  }
  // Use scaled autonomous away speed (0.12x real time, capped at 72h) so 1 minute away yields visible % gain
  const cappedSec = Math.min(rawElapsedSec, maxOfflineHours * 3600);
  const simulatedWorkSec = Math.min(260, cappedSec * 0.14);
  const stepped = stepCityConstruction(state, simulatedWorkSec, nowMs);
  const avgGain = Math.round(stepped.totalDeltaPct / Math.max(1, CITY_CONSTRUCTION_SITES.length));
  const completedCount = stepped.newlyCompletedSiteNames.length;
  const elapsedMin = Math.max(1, Math.round(rawElapsedSec / 60));

  const summaryText =
    completedCount > 0
      ? `Saat kamu pergi (${elapsedMin} mnt), pekerja NPC merampungkan ${completedCount} tahap gedung (${stepped.newlyCompletedSiteNames[0]})!`
      : `Saat kamu pergi, pekerja NPC terus membangun kota (+${Math.max(1, avgGain)}% progres rata-rata)!`;

  return {
    state: stepped.state,
    report: {
      elapsedSeconds: rawElapsedSec,
      progressedPctTotal: Number(stepped.totalDeltaPct.toFixed(1)),
      completedNewBuildings: completedCount,
      summaryText,
    },
  };
}

export function createConstructionWorkerNpcs(): NpcState[] {
  const workers: NpcState[] = [];
  CITY_CONSTRUCTION_SITES.forEach((site, idx) => {
    const offsets: Array<{ dx: number; dz: number; yaw: number }> = [
      { dx: -site.width * 0.5 - 0.6, dz: 0.7, yaw: -Math.PI * 0.5 },
      { dx: site.width * 0.5 + 0.6, dz: -0.7, yaw: Math.PI * 0.5 },
    ];
    offsets.forEach((off, wIdx) => {
      const wx = site.x + off.dx;
      const wz = site.z + off.dz;
      workers.push({
        id: `npc_builder_${site.id}_${wIdx}`,
        variant: 2, // Hardhat construction worker palette
        x: wx,
        y: site.y,
        z: wz,
        yaw: off.yaw,
        speed: 0,
        gaitPhase: idx * 1.4 + wIdx * 0.9,
        loopIndex: 90 + idx * 2 + wIdx,
        waypointIndex: 0,
        pauseTimer: 999,
        walkDistanceSincePause: 0,
        nextPauseDistance: 99,
        isPaused: true,
        activity: 'working',
        homeX: wx,
        homeZ: wz,
        homeYaw: off.yaw,
        name: site.crewNames[wIdx],
        role: site.crewRoles[wIdx],
        personality: `Dedicated builder working on ${site.name} in ${site.districtName}. Always happy to explain progress or answer questions.`,
        mood: 'focused',
        currentGoal: 'focus_work',
        currentThought: `Mengerjakan ${site.name} bersama tim kota.`,
        thoughtTimer: 4.5 + wIdx * 2,
        chatCount: 0,
      });
    });
  });
  return workers;
}

export function getSiteSummaryList(state: CityConstructionState): Array<{
  id: string;
  name: string;
  districtName: string;
  progressPct: number;
  tier: number;
  stage: ConstructionStage;
  taskLabel: string;
  x: number;
  z: number;
}> {
  return CITY_CONSTRUCTION_SITES.map((spec) => {
    const s = state.sites[spec.id];
    const progressPct = s ? Math.round(s.progressPct) : 0;
    const tier = s ? s.tier : 1;
    const stage = s ? s.stage : 'foundation';
    return {
      id: spec.id,
      name: spec.name,
      districtName: spec.districtName,
      progressPct,
      tier,
      stage,
      taskLabel: s?.currentTaskLabel ?? getConstructionTaskLabel(stage, tier),
      x: spec.x,
      z: spec.z,
    };
  });
}

export function summarizeConstructionForAi(state: CityConstructionState): string {
  const list = getSiteSummaryList(state);
  const lines = list.map(
    (item) => `- ${item.name} (${item.districtName}): ${item.progressPct}% (${item.taskLabel})`,
  );
  return `Total gedung/tahap diselesaikan NPC: ${state.totalBuildingsCompleted}\n${lines.join('\n')}`;
}
