import { auth } from '../firebase';
import type { CharacterAnimState, EmoteKind } from '../game/characterAnimator';
import { sanitizeRoomCode } from '../game/liveRoomHelpers';
import type {
  AuthUserProfile,
  ChallengeSessionState,
  ChatMessageRecord,
  ClientWsMessage,
  KpTransactionRecord,
  ModerationReportRecord,
  MultiplayerSessionSnapshot,
  PlayerAccountProfile,
  PlayerMovementState,
  ServerWsMessage,
  SessionStatus,
  SocialGroupSnapshot,
  StudentProgressRecord,
  TeacherPinStatus,
} from '../game/multiplayerTypes';
import {
  createSeedQuestionDatabase,
  evaluatePlayerSubmission,
  toPublicQuestionDatabase,
} from '../game/questionBank';
import type {
  AnswerKey,
  PlayerQuizProgress,
  PlayerSubmissionOutcome,
  PublicQuestionDatabase,
  QuestionDatabase,
  TeacherConfig,
} from '../game/questionTypes';
import type { CityConstructionState, OfflineCityWorkReport } from '../game/cityConstructionSystem';
import type { DailyMissionKind, DailyMissionsState } from '../game/dailyMissions';
import { REWARD_SHOP_CATALOG, type RewardShopItem } from '../game/rewardShopCatalog';
import type { CharacterCustomization, VehicleKind } from '../game/types';
import {
  createFirestorePinRoom,
  fetchAuthProfileFromFirestoreFallback,
  fetchPublicQuizFromFirestoreOrSeed,
  joinFirestorePinRoomCheck,
  mirrorTeacherSessionToFirestore,
  updateFirestoreRoomStatusByCode,
  type LiveRoomTransportClient,
} from './firestoreLiveRooms';

export type { LiveRoomTransportClient };

function getGuestId(): string {
  try {
    const key = 'urban_life_guest_player_id';
    let existing = window.localStorage.getItem(key);
    if (!existing) {
      existing = `guest_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'guest_local';
  }
}

export function getTabMultiplayerGuestId(): string {
  try {
    const key = 'urban_life_tab_guest_id';
    let existing = window.sessionStorage.getItem(key);
    if (!existing) {
      existing = `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      window.sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return getGuestId();
  }
}

export function getSavedGuestDisplayName(): string {
  try {
    return (window.localStorage.getItem('urban_life_guest_name') || '').trim().slice(0, 22);
  } catch {
    return '';
  }
}

export function saveGuestDisplayName(name: string): string {
  const cleaned = name.replace(/[\r\n<>]/g, '').trim().slice(0, 22);
  try {
    if (cleaned) {
      window.localStorage.setItem('urban_life_guest_name', cleaned);
    } else {
      window.localStorage.removeItem('urban_life_guest_name');
    }
  } catch {
    // ignore
  }
  return cleaned;
}

const LOCAL_QUIZ_PROGRESS_KEY = 'urban_life_local_quiz_progress_v1';

function loadLocalQuizProgress(): PlayerQuizProgress {
  try {
    const raw = window.localStorage.getItem(LOCAL_QUIZ_PROGRESS_KEY);
    if (!raw) {
      return { completedQuestionIds: [], lockedQuestionIds: [], earnedPoints: 0, history: [] };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerQuizProgress>;
    return {
      completedQuestionIds: Array.isArray(parsed.completedQuestionIds) ? parsed.completedQuestionIds : [],
      lockedQuestionIds: Array.isArray(parsed.lockedQuestionIds) ? parsed.lockedQuestionIds : [],
      earnedPoints: typeof parsed.earnedPoints === 'number' ? parsed.earnedPoints : 0,
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return { completedQuestionIds: [], lockedQuestionIds: [], earnedPoints: 0, history: [] };
  }
}

function saveLocalQuizProgress(progress: PlayerQuizProgress): void {
  try {
    window.localStorage.setItem(LOCAL_QUIZ_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota
  }
}

export function isStaticFallbackError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: number; isStaticMode?: boolean };
  return Boolean(e.isStaticMode || e.status === 404 || e.status === 405);
}

async function apiJson<T>(
  url: string,
  options?: RequestInit & { idToken?: string | null; teacherToken?: string | null },
): Promise<T> {
  const guestName = getSavedGuestDisplayName();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Guest-Player-Id': getGuestId(),
    'X-Tab-Guest-Id': getTabMultiplayerGuestId(),
    ...(guestName ? { 'X-Guest-Name': guestName } : {}),
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (options?.idToken) {
    headers.Authorization = `Bearer ${options.idToken}`;
  }
  if (options?.teacherToken) {
    headers['X-Teacher-Token'] = options.teacherToken;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    const netErr = new Error('Koneksi server lokal tidak aktif; beralih ke sinkronisasi cloud.') as Error & {
      status?: number;
      isStaticMode?: boolean;
    };
    netErr.status = 404;
    netErr.isStaticMode = true;
    throw netErr;
  }

  const rawText = await res.text().catch(() => '');
  const trimmedRaw = rawText.trimStart();
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const isHtmlFallback = contentType.includes('text/html') || trimmedRaw.startsWith('<');

  let data = {} as T & {
    error?: string;
    code?: string;
    retryAfterSeconds?: number;
    remainingAttempts?: number;
    locked?: boolean;
  };
  let parsedValidJson = !rawText;
  if (rawText && !isHtmlFallback) {
    try {
      data = JSON.parse(rawText) as typeof data;
      parsedValidJson = typeof data === 'object' && data !== null;
    } catch {
      parsedValidJson = false;
      data = {} as typeof data;
    }
  }
  if (!res.ok || isHtmlFallback || !parsedValidJson) {
    const isStaticStatus = res.status === 404 || res.status === 405 || isHtmlFallback;
    const fallbackErr = isStaticStatus
      ? 'Sinkronisasi cloud aktif.'
      : `Request failed (${res.status})`;
    const err = new Error(data.error || fallbackErr) as Error & {
      status?: number;
      code?: string;
      isStaticMode?: boolean;
      retryAfterSeconds?: number;
      remainingAttempts?: number;
      locked?: boolean;
    };
    err.status = isHtmlFallback ? 404 : res.status;
    err.code = data.code;
    err.isStaticMode = isStaticStatus && !data.error;
    err.retryAfterSeconds = data.retryAfterSeconds;
    err.remainingAttempts = data.remainingAttempts;
    err.locked = data.locked;
    throw err;
  }
  return data;
}

export async function fetchAuthProfile(idToken: string): Promise<AuthUserProfile> {
  try {
    const profile = await apiJson<AuthUserProfile>('/api/auth/me', { idToken });
    if (profile && typeof profile.uid === 'string') {
      return profile;
    }
    if (auth.currentUser) {
      return fetchAuthProfileFromFirestoreFallback(auth.currentUser);
    }
    throw new Error('Profil pengguna tidak valid.');
  } catch (err) {
    if (isStaticFallbackError(err) && auth.currentUser) {
      return fetchAuthProfileFromFirestoreFallback(auth.currentUser);
    }
    throw err;
  }
}

export async function fetchPublicQuizState(
  idToken?: string | null,
): Promise<{ database: PublicQuestionDatabase; progress: PlayerQuizProgress }> {
  try {
    const res = await apiJson<{ database: PublicQuestionDatabase; progress: PlayerQuizProgress }>(
      '/api/quiz/public',
      { idToken },
    );
    if (res?.database && Array.isArray(res.database.questionSets) && Array.isArray(res.database.questions)) {
      return res;
    }
    const database = await fetchPublicQuizFromFirestoreOrSeed(auth.currentUser);
    return { database, progress: loadLocalQuizProgress() };
  } catch (err) {
    if (isStaticFallbackError(err)) {
      const database = await fetchPublicQuizFromFirestoreOrSeed(auth.currentUser);
      return { database, progress: loadLocalQuizProgress() };
    }
    throw err;
  }
}

export async function submitQuizAnswerToServer(params: {
  idToken?: string | null;
  questionId: string;
  selectedAnswer: AnswerKey;
  sessionId?: string | null;
  txId?: string | null;
  displayName?: string | null;
}): Promise<{
  outcome: PlayerSubmissionOutcome;
  progress: PlayerQuizProgress;
  profile?: PlayerAccountProfile;
}> {
  try {
    return await apiJson<{
      outcome: PlayerSubmissionOutcome;
      progress: PlayerQuizProgress;
      profile?: PlayerAccountProfile;
    }>('/api/quiz/submit', {
      method: 'POST',
      idToken: params.idToken,
      body: JSON.stringify({
        questionId: params.questionId,
        selectedAnswer: params.selectedAnswer,
        sessionId: params.sessionId || null,
        txId: params.txId || null,
        displayName: params.idToken ? undefined : (params.displayName || getSavedGuestDisplayName() || undefined),
      }),
    });
  } catch (err) {
    if (isStaticFallbackError(err)) {
      const seedDb = createSeedQuestionDatabase();
      const prevProgress = loadLocalQuizProgress();
      const { nextProgress, outcome } = evaluatePlayerSubmission(
        seedDb,
        prevProgress,
        params.questionId,
        params.selectedAnswer,
      );
      saveLocalQuizProgress(nextProgress);
      return { outcome, progress: nextProgress };
    }
    throw err;
  }
}

export async function fetchShopCatalog(): Promise<{
  items: RewardShopItem[];
  teacherConfig: TeacherConfig;
}> {
  try {
    const res = await apiJson<{
      items: RewardShopItem[];
      teacherConfig: TeacherConfig;
    }>('/api/shop/catalog');
    if (res && Array.isArray(res.items) && res.teacherConfig) {
      return res;
    }
    const seed = toPublicQuestionDatabase(createSeedQuestionDatabase());
    return { items: REWARD_SHOP_CATALOG, teacherConfig: seed.teacherConfig };
  } catch (err) {
    if (isStaticFallbackError(err)) {
      const seed = toPublicQuestionDatabase(createSeedQuestionDatabase());
      return { items: REWARD_SHOP_CATALOG, teacherConfig: seed.teacherConfig };
    }
    throw err;
  }
}

export async function fetchPlayerProfile(
  idToken?: string | null,
): Promise<{ profile: PlayerAccountProfile }> {
  return apiJson('/api/player/profile', { idToken });
}

export async function purchaseShopItemOnServer(
  idToken: string | null | undefined,
  params: { itemId: string; txId: string; equipImmediately?: boolean },
): Promise<{
  profile: PlayerAccountProfile;
  item: RewardShopItem;
  transaction: KpTransactionRecord;
  alreadyProcessed: boolean;
}> {
  return apiJson('/api/shop/purchase', {
    method: 'POST',
    idToken,
    body: JSON.stringify(params),
  });
}

export async function updatePlayerCustomizationOnServer(
  idToken: string | null | undefined,
  params: { itemId?: string; patch?: Partial<CharacterCustomization> },
): Promise<{ profile: PlayerAccountProfile }> {
  return apiJson('/api/player/customization', {
    method: 'PUT',
    idToken,
    body: JSON.stringify(params),
  });
}

export async function syncPlayerProgressOnServer(
  idToken: string | null | undefined,
  params: { visitedBuildingId?: string; towerFloor?: number },
): Promise<{ profile: PlayerAccountProfile }> {
  return apiJson('/api/player/progress-sync', {
    method: 'POST',
    idToken,
    body: JSON.stringify(params),
  });
}

export async function fetchDailyMissionsFromServer(
  idToken?: string | null,
): Promise<{ dailyMissions: DailyMissionsState }> {
  return apiJson('/api/missions/daily', { idToken });
}

export async function syncDailyMissionsToServer(
  idToken: string | null | undefined,
  payload: {
    clientState?: DailyMissionsState;
    increment?: { kind: DailyMissionKind; amount: number };
  },
): Promise<{ dailyMissions: DailyMissionsState }> {
  return apiJson('/api/missions/daily/sync', {
    method: 'POST',
    idToken,
    body: JSON.stringify(payload),
  });
}

export async function claimDailyMissionOnServer(
  idToken: string | null | undefined,
  params: {
    missionId: string;
    clientState?: DailyMissionsState;
    displayName?: string | null;
  },
): Promise<{
  dailyMissions: DailyMissionsState;
  kpEarned: number;
  cashEarned: number;
  progress: PlayerQuizProgress;
  profile?: PlayerAccountProfile;
}> {
  return apiJson('/api/missions/daily/claim', {
    method: 'POST',
    idToken,
    body: JSON.stringify({
      missionId: params.missionId,
      clientState: params.clientState,
      displayName: idToken ? undefined : params.displayName || getSavedGuestDisplayName() || undefined,
    }),
  });
}

export async function fetchCityConstructionFromServer(): Promise<{
  state: CityConstructionState;
  offlineReport: OfflineCityWorkReport | null;
}> {
  return apiJson('/api/city/construction');
}

export async function fetchTeacherReports(
  idToken: string | null | undefined,
  teacherToken: string,
): Promise<{ reports: ModerationReportRecord[] }> {
  return apiJson('/api/teacher/reports', { idToken, teacherToken });
}

export async function fetchTeacherPinStatus(idToken?: string | null): Promise<TeacherPinStatus> {
  return apiJson<TeacherPinStatus>('/api/teacher/pin/status', { idToken });
}

export async function setupTeacherPin(
  idToken: string | null | undefined,
  pin: string,
): Promise<{ verified: boolean; teacherToken: string; expiresAt: number }> {
  return apiJson('/api/teacher/pin/setup', {
    method: 'POST',
    idToken,
    body: JSON.stringify({ pin }),
  });
}

export async function verifyTeacherPin(
  idToken: string | null | undefined,
  pin: string,
): Promise<{ verified: boolean; teacherToken: string; expiresAt: number }> {
  return apiJson('/api/teacher/pin/verify', {
    method: 'POST',
    idToken,
    body: JSON.stringify({ pin }),
  });
}

export async function changeTeacherPin(
  idToken: string | null | undefined,
  teacherToken: string,
  currentPin: string,
  newPin: string,
): Promise<{ updated: boolean }> {
  return apiJson('/api/teacher/pin/change', {
    method: 'POST',
    idToken,
    teacherToken,
    body: JSON.stringify({ currentPin, newPin }),
  });
}

export async function fetchTeacherDatabase(
  idToken: string | null | undefined,
  teacherToken: string,
): Promise<{ database: QuestionDatabase; teacherEmails: string[] }> {
  return apiJson('/api/teacher/database', { idToken, teacherToken });
}

export async function saveTeacherDatabase(
  idToken: string | null | undefined,
  teacherToken: string,
  database: QuestionDatabase,
): Promise<{ database: QuestionDatabase }> {
  return apiJson('/api/teacher/database', {
    method: 'PUT',
    idToken,
    teacherToken,
    body: JSON.stringify({ database }),
  });
}

export async function resetTeacherDatabase(
  idToken: string | null | undefined,
  teacherToken: string,
): Promise<{ database: QuestionDatabase }> {
  return apiJson('/api/teacher/database/reset', {
    method: 'POST',
    idToken,
    teacherToken,
  });
}

export async function fetchTeacherSessions(
  idToken: string | null | undefined,
  teacherToken: string,
): Promise<{
  sessions: MultiplayerSessionSnapshot[];
  studentProgress: StudentProgressRecord[];
}> {
  return apiJson('/api/teacher/sessions', { idToken, teacherToken });
}

export async function createTeacherSession(
  idToken: string | null | undefined,
  teacherToken: string,
  input: {
    name: string;
    subject: string;
    questionSetId: string;
    maxPlayers: number;
    durationMinutes: number;
    objectives: string;
    joinCode?: string;
  },
): Promise<{ snapshot: MultiplayerSessionSnapshot }> {
  const res = await apiJson<{ snapshot: MultiplayerSessionSnapshot }>('/api/teacher/sessions', {
    method: 'POST',
    idToken,
    teacherToken,
    body: JSON.stringify(input),
  });
  void mirrorTeacherSessionToFirestore(
    res.snapshot,
    auth.currentUser?.displayName || 'Guru',
  ).catch(() => {});
  return res;
}

export async function updateTeacherSessionStatus(
  idToken: string | null | undefined,
  teacherToken: string,
  sessionId: string,
  status: SessionStatus,
): Promise<{ snapshot: MultiplayerSessionSnapshot }> {
  const res = await apiJson<{ snapshot: MultiplayerSessionSnapshot }>(
    `/api/teacher/sessions/${encodeURIComponent(sessionId)}/status`,
    {
      method: 'PATCH',
      idToken,
      teacherToken,
      body: JSON.stringify({ status }),
    },
  );
  void updateFirestoreRoomStatusByCode(res.snapshot.session.joinCode, status);
  return res;
}

export async function deleteTeacherSession(
  idToken: string | null | undefined,
  teacherToken: string,
  sessionId: string,
): Promise<{ deleted: boolean }> {
  return apiJson(`/api/teacher/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    idToken,
    teacherToken,
  });
}

export async function createQuickPinRoom(params?: {
  idToken?: string | null;
  customPin?: string;
  name?: string;
  hostName?: string;
}): Promise<{ snapshot: MultiplayerSessionSnapshot }> {
  const resolvedHost = params?.hostName || getSavedGuestDisplayName() || undefined;
  return createFirestorePinRoom({
    customPin: params?.customPin,
    name: params?.name,
    hostName: resolvedHost,
  });
}

export async function checkJoinSession(
  idToken: string | null,
  joinCode: string,
  displayName?: string,
): Promise<{ snapshot: MultiplayerSessionSnapshot; transport: 'firestore' | 'ws' }> {
  const cleanCode = sanitizeRoomCode(joinCode);
  if (!cleanCode || cleanCode.length < 4) {
    throw new Error('Masukkan PIN room minimal 4 karakter/angka.');
  }

  // 1. Check Firestore liveRooms first so ALL devices (dev, shared static preview, phones) share the same room!
  try {
    const cloudCheck = await joinFirestorePinRoomCheck(cleanCode);
    if (cloudCheck.found) {
      return { snapshot: cloudCheck.snapshot, transport: 'firestore' };
    }
  } catch {
    // Fall back to same-origin Express backend check when cloud is offline/unreachable
  }

  // 2. Fallback to same-origin Express backend (e.g., legacy teacher room only in server memory)
  try {
    const res = await apiJson<{ snapshot: MultiplayerSessionSnapshot }>('/api/sessions/join-check', {
      method: 'POST',
      idToken,
      body: JSON.stringify({
        joinCode: cleanCode,
        guestId: idToken ? undefined : getTabMultiplayerGuestId(),
        displayName: idToken ? undefined : (displayName ?? getSavedGuestDisplayName()),
      }),
    });
    return { snapshot: res.snapshot, transport: 'ws' };
  } catch (err) {
    if (isStaticFallbackError(err)) {
      throw new Error(
        `Room dengan PIN "${cleanCode}" tidak ditemukan. Periksa kembali PIN atau buat Room PIN Baru.`,
      );
    }
    throw err;
  }
}

export interface MultiplayerClientCallbacks {
  onJoined: (selfPlayerId: string, snapshot: MultiplayerSessionSnapshot) => void;
  onSessionState: (snapshot: MultiplayerSessionSnapshot) => void;
  onPlayerDelta: (msg: Extract<ServerWsMessage, { type: 'player:delta' }>) => void;
  onPlayerLeft: (msg: Extract<ServerWsMessage, { type: 'player:left' }>) => void;
  onElevatorState?: (msg: Extract<ServerWsMessage, { type: 'elevator:state' }>) => void;
  onChatMessage?: (message: ChatMessageRecord) => void;
  onEmoteEvent?: (evt: Extract<ServerWsMessage, { type: 'social:emote_event' }>) => void;
  onGroupsState?: (groups: SocialGroupSnapshot[]) => void;
  onChallengeState?: (challengeState: ChallengeSessionState) => void;
  onConnectionChange: (state: 'connected' | 'reconnecting' | 'disconnected') => void;
  onError: (code: string, message: string) => void;
}

export class MultiplayerWsClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerClientCallbacks;
  private getToken: () => Promise<string | null>;
  private getDisplayName: () => string;
  private joinCode = '';
  private avatar: CharacterCustomization;
  private closedManually = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;

  constructor(
    getToken: () => Promise<string | null>,
    initialAvatar: CharacterCustomization,
    callbacks: MultiplayerClientCallbacks,
    getDisplayName?: () => string,
  ) {
    this.getToken = getToken;
    this.avatar = initialAvatar;
    this.callbacks = callbacks;
    this.getDisplayName = getDisplayName || (() => getSavedGuestDisplayName());
  }

  public async connect(joinCode: string, avatar: CharacterCustomization): Promise<void> {
    this.closedManually = false;
    this.joinCode = joinCode.trim().toUpperCase();
    this.avatar = avatar;
    this.reconnectAttempts = 0;
    await this.openSocket(true);
  }

  private async openSocket(awaitHandshake = false): Promise<void> {
    this.clearTimers();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    const token = await this.getToken();

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/multiplayer`;
    const ws = new WebSocket(url);
    this.ws = ws;

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const settleResolve = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      const settleReject = (err: Error) => {
        if (!settled) {
          settled = true;
          if (awaitHandshake) {
            reject(err);
          } else {
            resolve();
          }
        }
      };

      const handshakeTimeout = window.setTimeout(() => {
        settleResolve();
      }, 6000);

      ws.onopen = () => {
        this.reconnectAttempts = 0;
        const msg: ClientWsMessage = {
          type: 'auth:join',
          token: token || undefined,
          guestId: token ? undefined : getTabMultiplayerGuestId(),
          displayName: token ? undefined : this.getDisplayName(),
          joinCode: this.joinCode,
          avatar: this.avatar,
        };
        ws.send(JSON.stringify(msg));
        this.pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', ts: Date.now() } satisfies ClientWsMessage));
          }
        }, 8000);
      };

      ws.onmessage = (evt) => {
        let data: ServerWsMessage;
        try {
          data = JSON.parse(String(evt.data)) as ServerWsMessage;
        } catch {
          return;
        }
        if (data.type === 'session:joined') {
          window.clearTimeout(handshakeTimeout);
          this.callbacks.onConnectionChange('connected');
          this.callbacks.onJoined(data.selfPlayerId, data.snapshot);
          settleResolve();
        } else if (data.type === 'session:state') {
          this.callbacks.onSessionState(data.snapshot);
        } else if (data.type === 'player:delta') {
          this.callbacks.onPlayerDelta(data);
        } else if (data.type === 'player:left') {
          this.callbacks.onPlayerLeft(data);
        } else if (data.type === 'elevator:state') {
          this.callbacks.onElevatorState?.(data);
        } else if (data.type === 'social:chat_msg') {
          this.callbacks.onChatMessage?.(data.message);
        } else if (data.type === 'social:emote_event') {
          this.callbacks.onEmoteEvent?.(data);
        } else if (data.type === 'social:groups_state') {
          this.callbacks.onGroupsState?.(data.groups);
        } else if (data.type === 'challenge:state') {
          this.callbacks.onChallengeState?.(data.challengeState);
        } else if (data.type === 'session:error') {
          window.clearTimeout(handshakeTimeout);
          this.callbacks.onError(data.code, data.message);
          if (
            data.code === 'DUPLICATE_LOGIN' ||
            data.code === 'SESSION_ENDED' ||
            data.code === 'SESSION_FULL' ||
            data.code === 'SESSION_NOT_FOUND' ||
            data.code === 'UNAUTHORIZED'
          ) {
            this.closedManually = true;
          }
          settleReject(new Error(data.message));
        }
      };

      ws.onclose = () => {
        window.clearTimeout(handshakeTimeout);
        this.clearTimers();
        if (!settled) {
          settleReject(new Error('Koneksi room multiplayer terputus.'));
        }
        if (this.closedManually) {
          this.callbacks.onConnectionChange('disconnected');
          return;
        }
        if (this.reconnectAttempts < 6) {
          this.reconnectAttempts++;
          this.callbacks.onConnectionChange('reconnecting');
          const delay = Math.min(8000, 900 * Math.pow(1.6, this.reconnectAttempts - 1));
          this.reconnectTimer = window.setTimeout(() => {
            void this.openSocket(false);
          }, delay);
        } else {
          this.callbacks.onConnectionChange('disconnected');
        }
      };

      ws.onerror = () => {
        // handled cleanly in onclose
      };
    });
  }

  public sendPlayerUpdate(payload: {
    position: { x: number; y: number; z: number };
    rotation: { yaw: number };
    movementState: PlayerMovementState;
    animState?: CharacterAnimState;
    emoteKind?: EmoteKind | null;
    emoteSeq?: number;
    speed?: number;
    grounded?: boolean;
    onStairs?: boolean;
    onSeat?: boolean;
    vehicleKind: VehicleKind | null;
    currentBuilding: string | null;
    currentFloor: number;
    currentActivity: string;
    avatar: CharacterCustomization;
  }): void {
    this.avatar = payload.avatar;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const msg: ClientWsMessage = {
      type: 'player:update',
      ...payload,
    };
    this.ws.send(JSON.stringify(msg));
  }

  public sendElevatorAction(payload: {
    buildingId: string;
    elevatorId: string;
    action: 'call' | 'select';
    floor: number;
  }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const msg: ClientWsMessage = {
      type: 'elevator:action',
      ...payload,
    };
    this.ws.send(JSON.stringify(msg));
  }

  public sendChatMessage(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'social:chat', text } satisfies ClientWsMessage));
  }

  public sendGroupAction(
    action: 'create' | 'join' | 'leave',
    groupId?: string,
    name?: string,
  ): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({ type: 'group:action', action, groupId, name } satisfies ClientWsMessage),
    );
  }

  public sendSocialEmote(targetPlayerId: string, emote: EmoteKind): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: 'social:emote_greet',
        targetPlayerId,
        emote,
      } satisfies ClientWsMessage),
    );
  }

  public sendSocialReport(targetPlayerId: string, reason: string, messageExcerpt?: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: 'social:report',
        targetPlayerId,
        reason,
        messageExcerpt,
      } satisfies ClientWsMessage),
    );
  }

  public disconnect(): void {
    this.closedManually = true;
    this.clearTimers();
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'session:leave' } satisfies ClientWsMessage));
      } catch {
        // ignore
      }
    }
    this.ws?.close();
    this.ws = null;
    this.callbacks.onConnectionChange('disconnected');
  }

  private clearTimers(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }
}
