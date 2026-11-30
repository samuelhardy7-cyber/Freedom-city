export type DailyMissionKind =
  | 'quiz_answer'
  | 'npc_qa'
  | 'building_explore'
  | 'city_travel'
  | 'city_builder'
  | 'mission_complete';

export interface DailyMissionTemplate {
  id: string;
  kind: DailyMissionKind;
  title: string;
  description: string;
  target: number;
  unit: string;
  rewardKp: number;
  rewardCash: number;
}

export interface DailyMissionItem extends DailyMissionTemplate {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface DailyMissionsState {
  dayKey: string;
  resetAtMs: number;
  items: DailyMissionItem[];
  totalClaimedCount: number;
  lastUpdatedAt: number;
}

export interface DailyCycleInfo {
  dayKey: string;
  cycleStartMs: number;
  resetAtMs: number;
  remainingMs: number;
}

const MS_PER_DAY = 86_400_000;

export const DAILY_MISSION_POOL: DailyMissionTemplate[] = [
  {
    id: 'daily_quiz_scholar',
    kind: 'quiz_answer',
    title: 'Pelajar Kuis Harian',
    description: 'Jawab 2 soal kuis pengetahuan di kios atau dalam gedung.',
    target: 2,
    unit: 'soal',
    rewardKp: 30,
    rewardCash: 140,
  },
  {
    id: 'daily_npc_qa',
    kind: 'npc_qa',
    title: 'Tanya Jawab Warga AI',
    description: 'Berdialog tanya jawab dengan 2 warga kota atau pekerja proyek.',
    target: 2,
    unit: 'dialog',
    rewardKp: 25,
    rewardCash: 100,
  },
  {
    id: 'daily_building_explore',
    kind: 'building_explore',
    title: 'Penjelajah Gedung & Rooftop',
    description: 'Kunjungi 2 gedung berbeda atau akses area rooftop.',
    target: 2,
    unit: 'lokasi',
    rewardKp: 25,
    rewardCash: 120,
  },
  {
    id: 'daily_city_builder',
    kind: 'city_builder',
    title: 'Tinjau Pembangunan NPC',
    description: 'Dekati atau sapa kru pekerja di lokasi pembangunan kota.',
    target: 1,
    unit: 'proyek',
    rewardKp: 25,
    rewardCash: 110,
  },
  {
    id: 'daily_city_travel',
    kind: 'city_travel',
    title: 'Rute Jelajah Kota',
    description: 'Tempuh jarak 250 meter berjalan kaki atau berkendara.',
    target: 250,
    unit: 'm',
    rewardKp: 20,
    rewardCash: 120,
  },
  {
    id: 'daily_street_mission',
    kind: 'mission_complete',
    title: 'Kurir & Pembalap Harian',
    description: 'Selesaikan 1 misi jalanan di kota mana saja.',
    target: 1,
    unit: 'misi',
    rewardKp: 35,
    rewardCash: 180,
  },
];

function hashDayKey(dayKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i++) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyCycleInfo(nowMs = Date.now()): DailyCycleInfo {
  const safeNow = Number.isFinite(nowMs) && nowMs > 0 ? Math.floor(nowMs) : Date.now();
  const d = new Date(safeNow);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const cycleStartMs = Date.UTC(year, d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  const resetAtMs = cycleStartMs + MS_PER_DAY;
  return {
    dayKey: `${year}-${month}-${day}`,
    cycleStartMs,
    resetAtMs,
    remainingMs: Math.max(0, resetAtMs - safeNow),
  };
}

export function formatDailyCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildDailyMissionsForDay(dayKey: string): DailyMissionItem[] {
  const seed = hashDayKey(dayKey);
  // Always keep core Quiz + NPC AI Q&A + City Builder accessible, plus rotate 1 extra exploration/travel/street goal
  const guaranteedIds = ['daily_quiz_scholar', 'daily_npc_qa', 'daily_city_builder'];
  const rotatingPool = DAILY_MISSION_POOL.filter((m) => !guaranteedIds.includes(m.id));
  const rotatingPick = rotatingPool[seed % rotatingPool.length];
  const ordered = [
    DAILY_MISSION_POOL.find((m) => m.id === 'daily_quiz_scholar')!,
    DAILY_MISSION_POOL.find((m) => m.id === 'daily_npc_qa')!,
    DAILY_MISSION_POOL.find((m) => m.id === 'daily_city_builder')!,
    rotatingPick,
  ];

  return ordered.map((tpl) => ({
    ...tpl,
    progress: 0,
    completed: false,
    claimed: false,
  }));
}

export function createDailyMissionsState(nowMs = Date.now()): DailyMissionsState {
  const cycle = getDailyCycleInfo(nowMs);
  return {
    dayKey: cycle.dayKey,
    resetAtMs: cycle.resetAtMs,
    items: buildDailyMissionsForDay(cycle.dayKey),
    totalClaimedCount: 0,
    lastUpdatedAt: nowMs,
  };
}

export function normalizeDailyMissionsState(
  raw: unknown,
  nowMs = Date.now(),
): DailyMissionsState {
  const cycle = getDailyCycleInfo(nowMs);
  if (!raw || typeof raw !== 'object') {
    return createDailyMissionsState(nowMs);
  }
  const obj = raw as Partial<DailyMissionsState>;
  const totalClaimedCount =
    typeof obj.totalClaimedCount === 'number' && Number.isFinite(obj.totalClaimedCount)
      ? Math.max(0, Math.floor(obj.totalClaimedCount))
      : 0;

  if (obj.dayKey !== cycle.dayKey || !Array.isArray(obj.items)) {
    return {
      dayKey: cycle.dayKey,
      resetAtMs: cycle.resetAtMs,
      items: buildDailyMissionsForDay(cycle.dayKey),
      totalClaimedCount,
      lastUpdatedAt: nowMs,
    };
  }

  const templateItems = buildDailyMissionsForDay(cycle.dayKey);
  const byId = new Map<string, Partial<DailyMissionItem>>();
  for (const item of obj.items) {
    if (item && typeof item.id === 'string') {
      byId.set(item.id, item);
    }
  }

  const items: DailyMissionItem[] = templateItems.map((tpl) => {
    const saved = byId.get(tpl.id);
    const rawProg =
      saved && typeof saved.progress === 'number' && Number.isFinite(saved.progress)
        ? Math.max(0, Math.min(tpl.target, saved.progress))
        : 0;
    const completed = Boolean(saved?.completed) || rawProg >= tpl.target;
    const claimed = completed && Boolean(saved?.claimed);
    return {
      ...tpl,
      progress: completed ? tpl.target : rawProg,
      completed,
      claimed,
    };
  });

  return {
    dayKey: cycle.dayKey,
    resetAtMs: cycle.resetAtMs,
    items,
    totalClaimedCount,
    lastUpdatedAt:
      typeof obj.lastUpdatedAt === 'number' && Number.isFinite(obj.lastUpdatedAt)
        ? obj.lastUpdatedAt
        : nowMs,
  };
}

export function syncDailyMissionsCycle(
  state: DailyMissionsState,
  nowMs = Date.now(),
): { state: DailyMissionsState; didReset: boolean } {
  const cycle = getDailyCycleInfo(nowMs);
  if (state.dayKey === cycle.dayKey) {
    return { state, didReset: false };
  }
  return {
    state: {
      dayKey: cycle.dayKey,
      resetAtMs: cycle.resetAtMs,
      items: buildDailyMissionsForDay(cycle.dayKey),
      totalClaimedCount: state.totalClaimedCount,
      lastUpdatedAt: nowMs,
    },
    didReset: true,
  };
}

export function recordDailyMissionProgress(
  state: DailyMissionsState,
  kind: DailyMissionKind,
  amount = 1,
  nowMs = Date.now(),
): { state: DailyMissionsState; newlyCompleted: DailyMissionItem[]; changed: boolean } {
  const synced = syncDailyMissionsCycle(state, nowMs);
  const cur = synced.state;
  if (!Number.isFinite(amount) || amount <= 0) {
    return { state: cur, newlyCompleted: [], changed: synced.didReset };
  }

  let changed = synced.didReset;
  const newlyCompleted: DailyMissionItem[] = [];
  const nextItems = cur.items.map((item) => {
    if (item.kind !== kind || item.completed) {
      return item;
    }
    const nextProgress = Math.min(item.target, item.progress + amount);
    const nowCompleted = nextProgress >= item.target;
    if (nextProgress !== item.progress || nowCompleted !== item.completed) {
      changed = true;
    }
    const updated: DailyMissionItem = {
      ...item,
      progress: nowCompleted ? item.target : nextProgress,
      completed: nowCompleted,
    };
    if (nowCompleted && !item.completed) {
      newlyCompleted.push(updated);
    }
    return updated;
  });

  if (!changed) {
    return { state: cur, newlyCompleted: [], changed: false };
  }

  return {
    state: {
      ...cur,
      items: nextItems,
      lastUpdatedAt: nowMs,
    },
    newlyCompleted,
    changed: true,
  };
}

export function claimDailyMissionReward(
  state: DailyMissionsState,
  missionId: string,
  nowMs = Date.now(),
): {
  ok: boolean;
  reason?: 'not_found' | 'not_completed' | 'already_claimed' | 'cycle_reset';
  state: DailyMissionsState;
  kpEarned: number;
  cashEarned: number;
  mission?: DailyMissionItem;
} {
  const synced = syncDailyMissionsCycle(state, nowMs);
  if (synced.didReset) {
    return {
      ok: false,
      reason: 'cycle_reset',
      state: synced.state,
      kpEarned: 0,
      cashEarned: 0,
    };
  }
  const idx = synced.state.items.findIndex((i) => i.id === missionId);
  if (idx < 0) {
    return {
      ok: false,
      reason: 'not_found',
      state: synced.state,
      kpEarned: 0,
      cashEarned: 0,
    };
  }
  const target = synced.state.items[idx];
  if (!target.completed) {
    return {
      ok: false,
      reason: 'not_completed',
      state: synced.state,
      kpEarned: 0,
      cashEarned: 0,
      mission: target,
    };
  }
  if (target.claimed) {
    return {
      ok: false,
      reason: 'already_claimed',
      state: synced.state,
      kpEarned: 0,
      cashEarned: 0,
      mission: target,
    };
  }

  const claimedItem: DailyMissionItem = { ...target, claimed: true };
  const nextItems = synced.state.items.map((item, i) => (i === idx ? claimedItem : item));
  return {
    ok: true,
    state: {
      ...synced.state,
      items: nextItems,
      totalClaimedCount: synced.state.totalClaimedCount + 1,
      lastUpdatedAt: nowMs,
    },
    kpEarned: claimedItem.rewardKp,
    cashEarned: claimedItem.rewardCash,
    mission: claimedItem,
  };
}

export function mergeDailyMissionsState(
  localState: DailyMissionsState,
  remoteState: DailyMissionsState,
  nowMs = Date.now(),
): DailyMissionsState {
  const a = syncDailyMissionsCycle(localState, nowMs).state;
  const b = syncDailyMissionsCycle(remoteState, nowMs).state;
  const bMap = new Map(b.items.map((i) => [i.id, i]));
  const items = a.items.map((itemA) => {
    const itemB = bMap.get(itemA.id);
    if (!itemB) return itemA;
    const mergedProgress = Math.min(itemA.target, Math.max(itemA.progress, itemB.progress));
    const completed = itemA.completed || itemB.completed || mergedProgress >= itemA.target;
    const claimed = completed && (itemA.claimed || itemB.claimed);
    return {
      ...itemA,
      progress: completed ? itemA.target : mergedProgress,
      completed,
      claimed,
    };
  });
  return {
    dayKey: a.dayKey,
    resetAtMs: a.resetAtMs,
    items,
    totalClaimedCount: Math.max(a.totalClaimedCount, b.totalClaimedCount),
    lastUpdatedAt: Math.max(a.lastUpdatedAt, b.lastUpdatedAt),
  };
}

export function summarizeDailyMissionsForAi(state: DailyMissionsState, nowMs = Date.now()): string {
  const synced = syncDailyMissionsCycle(state, nowMs).state;
  const remaining = formatDailyCountdown(Math.max(0, synced.resetAtMs - nowMs));
  const lines = synced.items.map((m) => {
    const status = m.claimed
      ? 'Sudah diklaim'
      : m.completed
        ? `Selesai (siap klaim +${m.rewardKp} KP)`
        : `${Math.floor(m.progress)}/${m.target} ${m.unit} (+${m.rewardKp} KP)`;
    return `- ${m.title}: ${status}`;
  });
  return `Siklus ${synced.dayKey} (reset dalam ${remaining}):\n${lines.join('\n')}`;
}
