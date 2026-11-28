import { buildChallengeSessionState, DEFAULT_CHALLENGE_SETTINGS } from './challengeSystem.ts';
import type { CharacterAnimState, EmoteKind } from './characterAnimator.ts';
import type {
  ChatMessageRecord,
  ElevatorSyncPayload,
  MultiplayerSessionSnapshot,
  PlayerMovementState,
  RemotePlayerState,
  SessionStatus,
  SocialGroupSnapshot,
} from './multiplayerTypes.ts';
import type { CharacterCustomization, VehicleKind } from './types.ts';

const VALID_MOVEMENT_STATES = new Set<PlayerMovementState>([
  'idle',
  'walking',
  'running',
  'jumping',
  'driving',
  'flying',
  'swimming',
  'diving',
]);

const VALID_ELEVATOR_DOOR_STATES = new Set(['closed', 'opening', 'open', 'closing'] as const);

export const LIVE_ROOM_STALE_PLAYER_MS = 90_000;

export function sanitizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '')
    .slice(0, 16);
}

export function generateNumericPinCode(): string {
  const num = 100000 + Math.floor(Math.random() * 900000);
  return String(num);
}

export function toLiveRoomIdentity(
  authUid: string | null | undefined,
  tabGuestId: string,
): { playerId: string; playerDocId: string; ownerUid: string } {
  const cleanUid = (authUid || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (cleanUid) {
    return {
      playerId: cleanUid,
      playerDocId: cleanUid,
      ownerUid: cleanUid,
    };
  }
  const cleanGuest =
    (tabGuestId || 'local').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'local';
  const normalizedGuest = cleanGuest.startsWith('guest_') ? cleanGuest : `guest_${cleanGuest}`;
  return {
    playerId: `guest:${cleanGuest}`,
    playerDocId: normalizedGuest,
    ownerUid: '',
  };
}

export function clampFiniteNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, n));
}

export function wrapYawRadians(yaw: unknown): number {
  const raw = typeof yaw === 'number' && Number.isFinite(yaw) ? yaw : 0;
  return Math.atan2(Math.sin(raw), Math.cos(raw));
}

export function normalizeMovementState(state: unknown): PlayerMovementState {
  if (typeof state === 'string' && VALID_MOVEMENT_STATES.has(state as PlayerMovementState)) {
    return state as PlayerMovementState;
  }
  return 'idle';
}

export function normalizeAvatarMap(
  avatar: CharacterCustomization | undefined | null,
): Record<string, string | number> {
  const src = avatar || ({} as Partial<CharacterCustomization>);
  const out: Record<string, string | number> = {
    outfitId: typeof src.outfitId === 'string' && src.outfitId ? src.outfitId.slice(0, 32) : 'street_runner',
    jacketColor: typeof src.jacketColor === 'number' && Number.isFinite(src.jacketColor) ? src.jacketColor : 0x3b82f6,
    pantsColor: typeof src.pantsColor === 'number' && Number.isFinite(src.pantsColor) ? src.pantsColor : 0x1e293b,
    shoeColor: typeof src.shoeColor === 'number' && Number.isFinite(src.shoeColor) ? src.shoeColor : 0xf8fafc,
    accessoryId:
      typeof src.accessoryId === 'string' && src.accessoryId ? src.accessoryId.slice(0, 32) : 'none',
  };

  if (typeof src.characterPresetId === 'string' && src.characterPresetId) {
    out.characterPresetId = src.characterPresetId.slice(0, 32);
  }
  if (typeof src.bodyType === 'string' && src.bodyType) {
    out.bodyType = src.bodyType.slice(0, 24);
  }
  if (typeof src.skinTone === 'number' && Number.isFinite(src.skinTone)) {
    out.skinTone = src.skinTone;
  }
  if (typeof src.hairStyle === 'string' && src.hairStyle) {
    out.hairStyle = src.hairStyle.slice(0, 24);
  }
  if (typeof src.hairColor === 'number' && Number.isFinite(src.hairColor)) {
    out.hairColor = src.hairColor;
  }
  if (typeof src.faceStyle === 'string' && src.faceStyle) {
    out.faceStyle = src.faceStyle.slice(0, 24);
  }
  if (typeof src.topStyle === 'string' && src.topStyle) {
    out.topStyle = src.topStyle.slice(0, 24);
  }
  if (typeof src.pantsStyle === 'string' && src.pantsStyle) {
    out.pantsStyle = src.pantsStyle.slice(0, 24);
  }
  if (typeof src.shoeStyle === 'string' && src.shoeStyle) {
    out.shoeStyle = src.shoeStyle.slice(0, 24);
  }
  if (typeof src.hatId === 'string' && src.hatId) {
    out.hatId = src.hatId.slice(0, 32);
  }
  if (typeof src.glassesId === 'string' && src.glassesId) {
    out.glassesId = src.glassesId.slice(0, 32);
  }
  if (typeof src.watchId === 'string' && src.watchId) {
    out.watchId = src.watchId.slice(0, 32);
  }
  if (typeof src.backpackId === 'string' && src.backpackId) {
    out.backpackId = src.backpackId.slice(0, 32);
  }
  if (typeof src.neckId === 'string' && src.neckId) {
    out.neckId = src.neckId.slice(0, 32);
  }

  return out;
}

export function hydrateRemoteAvatar(raw: unknown): CharacterCustomization {
  const m = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    outfitId: (typeof m.outfitId === 'string' ? m.outfitId : 'street_runner') as CharacterCustomization['outfitId'],
    jacketColor: typeof m.jacketColor === 'number' ? m.jacketColor : 0x3b82f6,
    pantsColor: typeof m.pantsColor === 'number' ? m.pantsColor : 0x1e293b,
    shoeColor: typeof m.shoeColor === 'number' ? m.shoeColor : 0xf8fafc,
    accessoryId: (typeof m.accessoryId === 'string' ? m.accessoryId : 'none') as CharacterCustomization['accessoryId'],
    unlockedOutfits: ['street_runner'],
    unlockedAccessories: ['none'],
    characterPresetId: typeof m.characterPresetId === 'string' ? m.characterPresetId : undefined,
    bodyType: typeof m.bodyType === 'string' ? (m.bodyType as CharacterCustomization['bodyType']) : undefined,
    skinTone: typeof m.skinTone === 'number' ? m.skinTone : undefined,
    hairStyle: typeof m.hairStyle === 'string' ? (m.hairStyle as CharacterCustomization['hairStyle']) : undefined,
    hairColor: typeof m.hairColor === 'number' ? m.hairColor : undefined,
    faceStyle: typeof m.faceStyle === 'string' ? (m.faceStyle as CharacterCustomization['faceStyle']) : undefined,
    topStyle: typeof m.topStyle === 'string' ? (m.topStyle as CharacterCustomization['topStyle']) : undefined,
    pantsStyle: typeof m.pantsStyle === 'string' ? (m.pantsStyle as CharacterCustomization['pantsStyle']) : undefined,
    shoeStyle: typeof m.shoeStyle === 'string' ? (m.shoeStyle as CharacterCustomization['shoeStyle']) : undefined,
    hatId: typeof m.hatId === 'string' ? (m.hatId as CharacterCustomization['hatId']) : undefined,
    glassesId: typeof m.glassesId === 'string' ? (m.glassesId as CharacterCustomization['glassesId']) : undefined,
    watchId: typeof m.watchId === 'string' ? (m.watchId as CharacterCustomization['watchId']) : undefined,
    backpackId: typeof m.backpackId === 'string' ? (m.backpackId as CharacterCustomization['backpackId']) : undefined,
    neckId: typeof m.neckId === 'string' ? (m.neckId as CharacterCustomization['neckId']) : undefined,
  };
}

export function timestampToMillis(value: unknown, fallbackMs: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (value && typeof value === 'object') {
    const obj = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof obj.toMillis === 'function') {
      return obj.toMillis();
    }
    if (typeof obj.seconds === 'number') {
      const ns = typeof obj.nanoseconds === 'number' ? obj.nanoseconds : 0;
      return obj.seconds * 1000 + Math.floor(ns / 1_000_000);
    }
  }
  return fallbackMs;
}

export function docToRemotePlayerState(
  raw: Record<string, unknown>,
  groups: SocialGroupSnapshot[],
  nowMs: number,
): RemotePlayerState {
  const playerId = String(raw.playerId || '');
  const group = groups.find((g) => g.memberPlayerIds.includes(playerId)) || null;
  const connRaw =
    raw.connectionStatus === 'online' ||
    raw.connectionStatus === 'reconnecting' ||
    raw.connectionStatus === 'offline'
      ? raw.connectionStatus
      : 'online';

  return {
    playerId,
    displayName: String(raw.displayName || 'Pemain').slice(0, 60),
    avatar: hydrateRemoteAvatar(raw.avatar),
    position: {
      x: clampFiniteNumber(raw.x, -2000, 2000, 0),
      y: clampFiniteNumber(raw.y, -200, 500, 0),
      z: clampFiniteNumber(raw.z, -2000, 2000, 6),
    },
    rotation: {
      yaw: wrapYawRadians(raw.yaw),
    },
    movementState: normalizeMovementState(raw.movementState),
    animState: (typeof raw.animState === 'string' ? raw.animState : 'idle') as CharacterAnimState,
    emoteKind: typeof raw.emoteKind === 'string' ? (raw.emoteKind as EmoteKind) : null,
    emoteSeq: clampFiniteNumber(raw.emoteSeq, 0, 1_000_000, 0),
    speed: clampFiniteNumber(raw.speed, -200, 2000, 0),
    grounded: raw.grounded !== false,
    onStairs: raw.onStairs === true,
    onSeat: raw.onSeat === true,
    vehicleKind: typeof raw.vehicleKind === 'string' ? (raw.vehicleKind as VehicleKind) : null,
    currentBuilding: typeof raw.currentBuilding === 'string' ? raw.currentBuilding : null,
    currentFloor: clampFiniteNumber(raw.currentFloor, 0, 30, 1),
    currentActivity: String(raw.currentActivity || 'Exploring Nusantara').slice(0, 80),
    connectionStatus: connRaw,
    questionsCompleted: clampFiniteNumber(raw.questionsCompleted, 0, 1000, 0),
    pointsEarned: clampFiniteNumber(raw.pointsEarned, 0, 1_000_000, 0),
    groupId: group?.id ?? (typeof raw.groupId === 'string' ? raw.groupId : null),
    groupName: group?.name ?? (typeof raw.groupName === 'string' ? raw.groupName : null),
    updatedAt: timestampToMillis(raw.updatedAt, nowMs),
  };
}

export function docToChatMessage(raw: Record<string, unknown>, nowMs: number): ChatMessageRecord {
  const roomCode = String(raw.roomCode || 'OPEN_WORLD');
  return {
    id: String(raw.id || `msg_${nowMs}`),
    sessionId: `live_${roomCode}`,
    senderPlayerId: String(raw.senderPlayerId || ''),
    senderName: String(raw.senderName || 'Pemain').slice(0, 60),
    text: String(raw.text || '').slice(0, 200),
    redacted: raw.redacted === true,
    createdAt: timestampToMillis(raw.createdAt, nowMs),
  };
}

export function docToSocialGroup(raw: Record<string, unknown>, nowMs: number): SocialGroupSnapshot {
  const members = Array.isArray(raw.memberPlayerIds)
    ? raw.memberPlayerIds.filter((m): m is string => typeof m === 'string' && m.length > 0).slice(0, 5)
    : [];
  return {
    id: String(raw.id || ''),
    name: String(raw.name || 'Tim Eksplorasi').slice(0, 60),
    leaderPlayerId: String(raw.leaderPlayerId || members[0] || ''),
    memberPlayerIds: members,
    createdAt: timestampToMillis(raw.createdAt, nowMs),
  };
}

export function docToElevatorSync(
  raw: Record<string, unknown>,
  nowMs: number,
): ElevatorSyncPayload | null {
  const buildingId = typeof raw.buildingId === 'string' ? raw.buildingId : '';
  const elevatorId = typeof raw.elevatorId === 'string' ? raw.elevatorId : '';
  if (!buildingId || !elevatorId) return null;
  const dir = raw.direction === -1 || raw.direction === 1 ? raw.direction : 0;
  const doorState =
    typeof raw.doorState === 'string' && VALID_ELEVATOR_DOOR_STATES.has(raw.doorState as 'closed')
      ? (raw.doorState as ElevatorSyncPayload['doorState'])
      : 'closed';
  return {
    buildingId,
    elevatorId,
    currentY: clampFiniteNumber(raw.currentY, -50, 500, 0),
    currentFloor: clampFiniteNumber(raw.currentFloor, 0, 30, 1),
    targetFloor:
      typeof raw.targetFloor === 'number' && Number.isFinite(raw.targetFloor)
        ? clampFiniteNumber(raw.targetFloor, 0, 30, 1)
        : null,
    direction: dir,
    doorState,
    doorProgress: clampFiniteNumber(raw.doorProgress, 0, 1, 0),
    moving: raw.moving === true,
    updatedAt: timestampToMillis(raw.updatedAt, nowMs),
  };
}

export function buildFirestoreSessionSnapshot(params: {
  roomData: Record<string, unknown>;
  playerDocs: Record<string, unknown>[];
  groupDocs?: Record<string, unknown>[];
  messageDocs?: Record<string, unknown>[];
  elevatorDocs?: Record<string, unknown>[];
  selfPlayerId?: string | null;
  nowMs?: number;
}): MultiplayerSessionSnapshot {
  const nowMs = params.nowMs ?? Date.now();
  const joinCode = sanitizeRoomCode(String(params.roomData.joinCode || 'OPEN_WORLD')) || 'OPEN_WORLD';
  const createdAt = timestampToMillis(params.roomData.createdAt, nowMs);
  const updatedAt = timestampToMillis(params.roomData.updatedAt, nowMs);
  const durationMinutes = clampFiniteNumber(params.roomData.durationMinutes, 1, 240, 60);
  const statusRaw = params.roomData.status;
  const status: SessionStatus =
    statusRaw === 'waiting' || statusRaw === 'active' || statusRaw === 'paused' || statusRaw === 'ended'
      ? statusRaw
      : 'active';

  const groups = (params.groupDocs || [])
    .map((g) => docToSocialGroup(g, nowMs))
    .filter((g) => g.id && g.memberPlayerIds.length > 0);

  const players: RemotePlayerState[] = [];
  for (const rawPlayer of params.playerDocs) {
    const p = docToRemotePlayerState(rawPlayer, groups, nowMs);
    if (!p.playerId) continue;
    if (p.connectionStatus === 'offline') continue;
    const isSelf = Boolean(params.selfPlayerId && p.playerId === params.selfPlayerId);
    if (!isSelf && nowMs - p.updatedAt > LIVE_ROOM_STALE_PLAYER_MS) {
      continue;
    }
    players.push(p);
  }

  const recentChat = (params.messageDocs || [])
    .map((m) => docToChatMessage(m, nowMs))
    .filter((m) => m.text.length > 0)
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(-50);

  const elevators = (params.elevatorDocs || [])
    .map((e) => docToElevatorSync(e, nowMs))
    .filter((e): e is ElevatorSyncPayload => Boolean(e));

  const remainingSeconds =
    joinCode === 'OPEN_WORLD'
      ? 9999
      : Math.max(0, Math.round(durationMinutes * 60 - Math.max(0, nowMs - createdAt) / 1000));

  const challengeState = buildChallengeSessionState(
    {
      ...DEFAULT_CHALLENGE_SETTINGS,
      mode: joinCode === 'OPEN_WORLD' ? 'knowledge_race' : 'knowledge_race',
      title: String(params.roomData.name || `Room ${joinCode}`),
      durationMinutes,
      subjectFilter: String(params.roomData.subject || 'All Subjects'),
    },
    players,
    groups,
    {},
    remainingSeconds,
  );

  return {
    session: {
      id: `live_${joinCode}`,
      name: String(params.roomData.name || `Room Multi-Device #${joinCode}`),
      subject: String(params.roomData.subject || 'Eksplorasi Nusantara'),
      questionSetId: String(params.roomData.questionSetId || 'set_city_core'),
      joinCode,
      maxPlayers: clampFiniteNumber(params.roomData.maxPlayers, 2, 50, 30),
      durationMinutes,
      objectives: String(
        params.roomData.objectives ||
          'Jelajahi kota Nusantara bersama teman lintas perangkat menggunakan PIN.',
      ),
      status,
      teacherUid: String(params.roomData.hostName || 'host'),
      createdAt,
      updatedAt,
      startedAt: createdAt,
      pausedAt: null,
      accumulatedPauseMs: 0,
      remainingSeconds,
    },
    players,
    onlineCount: players.length,
    groups,
    recentChat,
    elevators,
    challengeState,
  };
}
