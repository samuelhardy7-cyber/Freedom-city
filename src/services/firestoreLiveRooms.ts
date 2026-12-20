import { type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
  OperationType,
} from '../firebase';
import type { CharacterAnimState, EmoteKind } from '../game/characterAnimator';
import {
  buildFirestoreSessionSnapshot,
  clampFiniteNumber,
  docToChatMessage,
  docToElevatorSync,
  docToRemotePlayerState,
  docToSocialGroup,
  generateNumericPinCode,
  normalizeAvatarMap,
  normalizeMovementState,
  sanitizeRoomCode,
  toLiveRoomIdentity,
  wrapYawRadians,
} from '../game/liveRoomHelpers';
import type {
  AuthUserProfile,
  ChatMessageRecord,
  MultiplayerSessionSnapshot,
  PlayerConnectionStatus,
  PlayerMovementState,
  RemotePlayerState,
  SessionStatus,
  SocialGroupSnapshot,
} from '../game/multiplayerTypes';
import { createSeedQuestionDatabase, toPublicQuestionDatabase } from '../game/questionBank';
import type { PublicQuestionDatabase, QuestionRecord, SubjectDefinition, QuestionSet, TeacherConfig } from '../game/questionTypes';
import {
  CHAT_MAX_LENGTH,
  MAX_GROUP_MEMBERS,
  validateAndFilterChatMessage,
} from '../game/socialSystem';
import type { CharacterCustomization, VehicleKind } from '../game/types';

export interface LiveRoomTransportCallbacks {
  onJoined: (selfPlayerId: string, snapshot: MultiplayerSessionSnapshot) => void;
  onSessionState: (snapshot: MultiplayerSessionSnapshot) => void;
  onPlayerDelta: (msg: { type: 'player:delta'; player: RemotePlayerState }) => void;
  onPlayerLeft: (msg: { type: 'player:left'; playerId: string; connectionStatus: PlayerConnectionStatus }) => void;
  onElevatorState?: (msg: { type: 'elevator:state'; elevator: NonNullable<MultiplayerSessionSnapshot['elevators']>[number] }) => void;
  onChatMessage?: (message: ChatMessageRecord) => void;
  onEmoteEvent?: (evt: {
    type: 'social:emote_event';
    fromPlayerId: string;
    fromName: string;
    targetPlayerId: string;
    emote: EmoteKind;
  }) => void;
  onGroupsState?: (groups: SocialGroupSnapshot[]) => void;
  onChallengeState?: (challengeState: NonNullable<MultiplayerSessionSnapshot['challengeState']>) => void;
  onConnectionChange: (state: 'connected' | 'reconnecting' | 'disconnected') => void;
  onError: (code: string, message: string) => void;
}

export interface LiveRoomTransportClient {
  connect(joinCode: string, avatar: CharacterCustomization): Promise<void>;
  sendPlayerUpdate(payload: {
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
  }): void;
  sendElevatorAction(payload: {
    buildingId: string;
    elevatorId: string;
    action: 'call' | 'select';
    floor: number;
  }): void;
  sendChatMessage(text: string): void;
  sendGroupAction(action: 'create' | 'join' | 'leave', groupId?: string, name?: string): void;
  sendSocialEmote(targetPlayerId: string, emote: EmoteKind): void;
  sendSocialReport(targetPlayerId: string, reason: string, messageExcerpt?: string): void;
  syncQuizScore?(questionsCompleted: number, pointsEarned: number): void;
  disconnect(): void;
}

function makeRoomPayload(params: {
  joinCode: string;
  name: string;
  subject: string;
  questionSetId: string;
  maxPlayers: number;
  durationMinutes: number;
  objectives: string;
  status: 'waiting' | 'active';
  hostName: string;
}) {
  return {
    joinCode: params.joinCode,
    name: params.name.slice(0, 120) || `Room Multi-Device #${params.joinCode}`,
    subject: params.subject.slice(0, 80) || 'Eksplorasi Nusantara',
    questionSetId: params.questionSetId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'set_city_core',
    maxPlayers: clampFiniteNumber(params.maxPlayers, 2, 50, 30),
    durationMinutes: clampFiniteNumber(params.durationMinutes, 1, 240, 90),
    objectives: params.objectives.slice(0, 360),
    status: params.status,
    hostName: params.hostName.slice(0, 60) || 'Host',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function createFirestorePinRoom(params?: {
  customPin?: string;
  name?: string;
  hostName?: string;
}): Promise<{ snapshot: MultiplayerSessionSnapshot }> {
  const hostName = (params?.hostName || auth.currentUser?.displayName || 'Host').trim().slice(0, 60) || 'Host';
  const cleanedCustom = params?.customPin ? sanitizeRoomCode(params.customPin) : '';

  if (params?.customPin && (cleanedCustom.length < 4 || cleanedCustom.length > 12)) {
    throw new Error('PIN room harus terdiri dari 4–12 huruf atau angka.');
  }

  let chosenCode = cleanedCustom;
  if (chosenCode) {
    const existingRef = doc(db, 'liveRooms', chosenCode);
    let existingSnap;
    try {
      existingSnap = await getDoc(existingRef);
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
      }
      handleFirestoreError(err, OperationType.GET, `liveRooms/${chosenCode}`);
    }
    if (existingSnap.exists()) {
      throw new Error(`PIN "${chosenCode}" sudah digunakan. Silakan pilih PIN lain.`);
    }
  } else {
    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate = generateNumericPinCode();
      const candidateRef = doc(db, 'liveRooms', candidate);
      let snap;
      try {
        snap = await getDoc(candidateRef);
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
        }
        handleFirestoreError(err, OperationType.GET, `liveRooms/${candidate}`);
      }
      if (!snap.exists()) {
        chosenCode = candidate;
        break;
      }
    }
    if (!chosenCode) {
      chosenCode = generateNumericPinCode();
    }
  }

  const roomName = (params?.name || `Room Multi-Device #${chosenCode}`).trim().slice(0, 120);
  const roomRef = doc(db, 'liveRooms', chosenCode);
  const payload = makeRoomPayload({
    joinCode: chosenCode,
    name: roomName,
    subject: 'Eksplorasi Nusantara',
    questionSetId: 'set_city_core',
    maxPlayers: 30,
    durationMinutes: 120,
    objectives: `Bagikan PIN ${chosenCode} ke perangkat lain untuk eksplorasi kota Nusantara secara real-time.`,
    status: 'active',
    hostName,
  });

  try {
    await setDoc(roomRef, payload);
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
    }
    handleFirestoreError(err, OperationType.CREATE, `liveRooms/${chosenCode}`);
  }

  const nowMs = Date.now();
  return {
    snapshot: buildFirestoreSessionSnapshot({
      roomData: {
        ...payload,
        createdAt: nowMs,
        updatedAt: nowMs,
      },
      playerDocs: [],
      groupDocs: [],
      messageDocs: [],
      elevatorDocs: [],
      nowMs,
    }),
  };
}

export async function ensureFirestoreOpenWorldRoom(): Promise<Record<string, unknown>> {
  const roomRef = doc(db, 'liveRooms', 'OPEN_WORLD');
  let snap;
  try {
    snap = await getDoc(roomRef);
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
    }
    handleFirestoreError(err, OperationType.GET, 'liveRooms/OPEN_WORLD');
  }
  if (snap.exists() && snap.data()?.status !== 'ended') {
    return snap.data() as Record<string, unknown>;
  }

  const payload = makeRoomPayload({
    joinCode: 'OPEN_WORLD',
    name: 'Open World Nusantara',
    subject: 'Semua Mata Pelajaran',
    questionSetId: 'set_city_core',
    maxPlayers: 50,
    durationMinutes: 240,
    objectives: 'Jelajahi 4 kota Nusantara secara bebas bersama pemain lain secara real-time.',
    status: 'active',
    hostName: 'UrbanSystem',
  });

  try {
    await setDoc(roomRef, payload);
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
    }
    handleFirestoreError(err, OperationType.CREATE, 'liveRooms/OPEN_WORLD');
  }

  return {
    ...payload,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export async function joinFirestorePinRoomCheck(
  joinCode: string,
): Promise<{ found: true; snapshot: MultiplayerSessionSnapshot } | { found: false }> {
  const code = sanitizeRoomCode(joinCode) || 'OPEN_WORLD';
  let roomData: Record<string, unknown> | null = null;

  if (code === 'OPEN_WORLD') {
    roomData = await ensureFirestoreOpenWorldRoom();
  } else {
    const roomRef = doc(db, 'liveRooms', code);
    let snap;
    try {
      snap = await getDoc(roomRef);
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
      }
      handleFirestoreError(err, OperationType.GET, `liveRooms/${code}`);
    }
    if (!snap.exists()) {
      return { found: false };
    }
    roomData = snap.data() as Record<string, unknown>;
  }

  if (roomData.status === 'ended') {
    throw new Error(`Room dengan PIN "${code}" sudah berakhir.`);
  }

  let playerDocs: Record<string, unknown>[] = [];
  try {
    const playersSnap = await getDocs(
      query(collection(db, 'liveRooms', code, 'players'), where('roomCode', '==', code), limit(50)),
    );
    playerDocs = playersSnap.docs.map((d) => d.data() as Record<string, unknown>);
  } catch (err) {
    if (isFirestoreOfflineError(err)) {
      throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
    }
    handleFirestoreError(err, OperationType.LIST, `liveRooms/${code}/players`);
  }

  const snapshot = buildFirestoreSessionSnapshot({
    roomData,
    playerDocs,
    nowMs: Date.now(),
  });
  if (snapshot.onlineCount >= snapshot.session.maxPlayers) {
    throw new Error(`Room PIN "${code}" sudah penuh (${snapshot.session.maxPlayers} pemain).`);
  }
  return { found: true, snapshot };
}

export async function mirrorTeacherSessionToFirestore(
  snapshot: MultiplayerSessionSnapshot,
  teacherName?: string,
): Promise<void> {
  const code = sanitizeRoomCode(snapshot.session.joinCode);
  if (!code || code.length < 4) return;

  const roomRef = doc(db, 'liveRooms', code);
  let snap;
  try {
    snap = await getDoc(roomRef);
  } catch (err) {
    if (isFirestoreOfflineError(err)) return;
    handleFirestoreError(err, OperationType.GET, `liveRooms/${code}`);
  }

  const safeStatus =
    snapshot.session.status === 'waiting' ||
    snapshot.session.status === 'active' ||
    snapshot.session.status === 'paused' ||
    snapshot.session.status === 'ended'
      ? snapshot.session.status
      : 'active';

  if (!snap.exists()) {
    if (safeStatus === 'ended') return;
    await setDoc(
      roomRef,
      makeRoomPayload({
        joinCode: code,
        name: snapshot.session.name,
        subject: snapshot.session.subject,
        questionSetId: snapshot.session.questionSetId,
        maxPlayers: snapshot.session.maxPlayers,
        durationMinutes: snapshot.session.durationMinutes,
        objectives: snapshot.session.objectives,
        status: safeStatus === 'waiting' ? 'waiting' : 'active',
        hostName: teacherName || 'Guru',
      }),
    ).catch(() => {});
    return;
  }

  await updateDoc(roomRef, {
    status: safeStatus,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function updateFirestoreRoomStatusByCode(
  joinCode: string,
  status: SessionStatus,
): Promise<void> {
  const code = sanitizeRoomCode(joinCode);
  if (!code) return;
  const roomRef = doc(db, 'liveRooms', code);
  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) return;
    await updateDoc(roomRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal mirror helper
  }
}

export async function fetchAuthProfileFromFirestoreFallback(user: User): Promise<AuthUserProfile> {
  const emailLower = (user.email || '').trim().toLowerCase();
  let isTeacher = Boolean(user.emailVerified && emailLower === 'samuelhardy7@gmail.com');
  if (!isTeacher && user.emailVerified) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      isTeacher = adminSnap.exists();
    } catch {
      // Non-teacher users may not have access or doc does not exist
      isTeacher = false;
    }
  }
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Player',
    email: user.email || '',
    emailVerified: user.emailVerified,
    photoURL: user.photoURL || '',
    role: isTeacher ? 'teacher' : 'student',
    isBootstrappedTeacher: emailLower === 'samuelhardy7@gmail.com',
  };
}

export async function fetchPublicQuizFromFirestoreOrSeed(
  user: User | null,
): Promise<PublicQuestionDatabase> {
  const seed = createSeedQuestionDatabase();
  const seedPublic = toPublicQuestionDatabase(seed);

  if (!user || !user.emailVerified) {
    return seedPublic;
  }

  try {
    const [qSnap, subjSnap, setSnap, cfgSnap] = await Promise.all([
      getDocs(collection(db, 'publicQuestions')),
      getDocs(collection(db, 'subjects')),
      getDocs(collection(db, 'questionSets')),
      getDoc(doc(db, 'teacherConfig', 'global')),
    ]);

    if (qSnap.empty) {
      return seedPublic;
    }

    const questions = qSnap.docs
      .map((d) => d.data() as Omit<QuestionRecord, 'correctAnswer' | 'explanation'>)
      .filter((q) => q && q.status !== 'inactive');

    const subjects: SubjectDefinition[] = subjSnap.empty
      ? seedPublic.subjects
      : subjSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            name: String(data.name || 'Subject'),
            color: String(data.color || '#38bdf8'),
            topics: Array.isArray(data.topics) ? data.topics.map(String) : ['Umum'],
          };
        });

    const questionSets: QuestionSet[] = setSnap.empty
      ? seedPublic.questionSets
      : setSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            name: String(data.name || 'Question Set'),
            description: String(data.description || ''),
            isActive: Boolean(data.isActive),
            createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
          };
        });

    const cfgData = cfgSnap.exists() ? cfgSnap.data() : null;
    const teacherConfig: TeacherConfig = cfgData
      ? {
          ...seedPublic.teacherConfig,
          allowRetryOnWrong: Boolean(cfgData.allowRetryOnWrong),
          awardCityCashBonus: Boolean(cfgData.awardCityCashBonus),
          cashPerPoint: Number(cfgData.cashPerPoint ?? seedPublic.teacherConfig.cashPerPoint),
          showExplanationOnWrong: Boolean(cfgData.showExplanationOnWrong),
        }
      : seedPublic.teacherConfig;

    return {
      version: seedPublic.version,
      subjects,
      questionSets,
      questions,
      teacherConfig,
    };
  } catch {
    return seedPublic;
  }
}

export class FirestoreLiveRoomClient implements LiveRoomTransportClient {
  private callbacks: LiveRoomTransportCallbacks;
  private getDisplayName: () => string;
  private getTabGuestId: () => string;
  private roomCode = '';
  private avatar: CharacterCustomization;
  private playerId = '';
  private playerDocId = '';
  private ownerUid = '';
  private displayName = 'Pemain';
  private closedManually = false;
  private joinedEmitted = false;
  private unsubscribes: Unsubscribe[] = [];
  private heartbeatTimer: number | null = null;

  private roomData: Record<string, unknown> | null = null;
  private playerDocsById = new Map<string, Record<string, unknown>>();
  private groupDocsById = new Map<string, Record<string, unknown>>();
  private messageDocsById = new Map<string, Record<string, unknown>>();
  private elevatorDocsById = new Map<string, Record<string, unknown>>();
  private seenMessageIds = new Set<string>();
  private seenPlayerIds = new Set<string>();

  private lastPlayerWriteAt = 0;
  private lastDiscreteSig = '';
  private pendingUpdateTimer: number | null = null;
  private latestUpdatePayload: Parameters<LiveRoomTransportClient['sendPlayerUpdate']>[0] | null = null;
  private questionsCompleted = 0;
  private pointsEarned = 0;
  private lastChatSentAt = 0;
  private lastEmoteSeq = 0;

  constructor(
    initialAvatar: CharacterCustomization,
    callbacks: LiveRoomTransportCallbacks,
    getDisplayName: () => string,
    getTabGuestId: () => string,
  ) {
    this.avatar = initialAvatar;
    this.callbacks = callbacks;
    this.getDisplayName = getDisplayName;
    this.getTabGuestId = getTabGuestId;
  }

  public async connect(joinCode: string, avatar: CharacterCustomization): Promise<void> {
    this.disconnectQuiet();
    this.closedManually = false;
    this.joinedEmitted = false;
    this.seenMessageIds.clear();
    this.seenPlayerIds.clear();
    this.playerDocsById.clear();
    this.groupDocsById.clear();
    this.messageDocsById.clear();
    this.elevatorDocsById.clear();

    const code = sanitizeRoomCode(joinCode) || 'OPEN_WORLD';
    this.roomCode = code;
    this.avatar = avatar;

    const user = auth.currentUser;
    const identity = toLiveRoomIdentity(user?.uid || null, this.getTabGuestId());
    this.playerId = identity.playerId;
    this.playerDocId = identity.playerDocId;
    this.ownerUid = identity.ownerUid;

    const customName = this.getDisplayName().trim();
    this.displayName =
      (user
        ? user.displayName || user.email?.split('@')[0] || customName || 'Player'
        : customName || `Tamu ${identity.playerDocId.slice(-4).toUpperCase()}`
      )
        .replace(/[\r\n<>]/g, '')
        .trim()
        .slice(0, 60) || 'Pemain';

    const roomCheck = await joinFirestorePinRoomCheck(code);
    if (!roomCheck.found) {
      throw new Error(`Room dengan PIN "${code}" tidak ditemukan. Periksa PIN atau buat room baru.`);
    }

    const roomRef = doc(db, 'liveRooms', code);
    let roomSnap;
    try {
      roomSnap = await getDoc(roomRef);
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
      }
      handleFirestoreError(err, OperationType.GET, `liveRooms/${code}`);
    }
    if (!roomSnap.exists()) {
      throw new Error(`Room dengan PIN "${code}" tidak ditemukan.`);
    }
    this.roomData = roomSnap.data() as Record<string, unknown>;

    const playerPath = `liveRooms/${code}/players/${this.playerDocId}`;
    const playerRef = doc(db, 'liveRooms', code, 'players', this.playerDocId);
    let existingPlayerSnap;
    try {
      existingPlayerSnap = await getDoc(playerRef);
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
      }
      handleFirestoreError(err, OperationType.GET, playerPath);
    }

    const baseUpdatable = {
      displayName: this.displayName,
      x: 0,
      y: 0,
      z: 6,
      yaw: 0,
      movementState: 'idle' as const,
      animState: 'idle',
      emoteKind: null,
      emoteSeq: 0,
      speed: 0,
      grounded: true,
      onStairs: false,
      onSeat: false,
      vehicleKind: null,
      currentBuilding: null,
      currentFloor: 1,
      currentActivity: 'Exploring Nusantara',
      groupId: null,
      groupName: null,
      connectionStatus: 'online' as const,
      questionsCompleted: this.questionsCompleted,
      pointsEarned: this.pointsEarned,
      avatar: normalizeAvatarMap(this.avatar),
    };

    try {
      if (!existingPlayerSnap.exists()) {
        await setDoc(playerRef, {
          playerId: this.playerId,
          roomCode: code,
          ownerUid: this.ownerUid,
          ...baseUpdatable,
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const existingData = existingPlayerSnap.data();
        if (existingData.ownerUid === this.ownerUid && existingData.playerId === this.playerId) {
          this.questionsCompleted = clampFiniteNumber(existingData.questionsCompleted, 0, 1000, 0);
          this.pointsEarned = clampFiniteNumber(existingData.pointsEarned, 0, 1_000_000, 0);
          await updateDoc(playerRef, {
            ...baseUpdatable,
            questionsCompleted: this.questionsCompleted,
            pointsEarned: this.pointsEarned,
            updatedAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(playerRef).catch(() => {});
          await setDoc(playerRef, {
            playerId: this.playerId,
            roomCode: code,
            ownerUid: this.ownerUid,
            ...baseUpdatable,
            joinedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (err) {
      if (isFirestoreOfflineError(err)) {
        throw new Error('Koneksi ke server cloud sedang offline. Periksa jaringan internet Anda.');
      }
      handleFirestoreError(err, OperationType.WRITE, playerPath);
    }

    this.lastPlayerWriteAt = Date.now();
    this.callbacks.onConnectionChange('connected');

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finishJoin = (snap: MultiplayerSessionSnapshot) => {
        if (!settled) {
          settled = true;
          this.callbacks.onJoined(this.playerId, snap);
          resolve();
        }
      };

      const joinTimeout = window.setTimeout(() => {
        if (!settled && this.roomData) {
          this.joinedEmitted = true;
          finishJoin(this.buildSnapshot());
        }
      }, 3000);

      // 1. Room status listener
      const unsubRoom = onSnapshot(
        roomRef,
        (snap) => {
          if (!snap.exists() || snap.data()?.status === 'ended') {
            this.callbacks.onError('SESSION_ENDED', 'Room multi-device telah ditutup.');
            this.disconnect();
            return;
          }
          this.roomData = snap.data() as Record<string, unknown>;
          if (this.joinedEmitted) {
            this.callbacks.onSessionState(this.buildSnapshot());
          }
        },
        (err) => {
          if (isFirestoreOfflineError(err)) {
            this.callbacks.onConnectionChange('reconnecting');
            return;
          }
          window.clearTimeout(joinTimeout);
          if (!settled) {
            settled = true;
            reject(err);
          }
          handleFirestoreError(err, OperationType.GET, `liveRooms/${code}`);
        },
      );

      // 2. Players collection listener
      const playersQuery = query(
        collection(db, 'liveRooms', code, 'players'),
        where('roomCode', '==', code),
        limit(50),
      );
      const unsubPlayers = onSnapshot(
        playersQuery,
        (querySnap) => {
          const groups = this.getCurrentGroups();
          const nowMs = Date.now();
          const activeIds = new Set<string>();

          querySnap.docs.forEach((d) => {
            const raw = d.data() as Record<string, unknown>;
            this.playerDocsById.set(d.id, raw);
            const remote = docToRemotePlayerState(raw, groups, nowMs);
            if (remote.playerId && remote.connectionStatus !== 'offline') {
              activeIds.add(remote.playerId);
            }
          });

          // Track removed or went-offline docs
          for (const prevDocId of [...this.playerDocsById.keys()]) {
            if (!querySnap.docs.some((d) => d.id === prevDocId)) {
              this.playerDocsById.delete(prevDocId);
            }
          }

          if (!this.joinedEmitted) {
            this.joinedEmitted = true;
            window.clearTimeout(joinTimeout);
            this.seenPlayerIds = activeIds;
            const initialSnap = this.buildSnapshot();
            finishJoin(initialSnap);
            return;
          }

          // Emit granular deltas & leaves
          querySnap.docChanges().forEach((change) => {
            const raw = change.doc.data() as Record<string, unknown>;
            const remote = docToRemotePlayerState(raw, groups, nowMs);
            if (!remote.playerId || remote.playerId === this.playerId) return;
            if (change.type === 'removed' || remote.connectionStatus === 'offline') {
              if (this.seenPlayerIds.has(remote.playerId)) {
                this.seenPlayerIds.delete(remote.playerId);
                this.callbacks.onPlayerLeft({
                  type: 'player:left',
                  playerId: remote.playerId,
                  connectionStatus: 'offline',
                });
              }
            } else {
              this.seenPlayerIds.add(remote.playerId);
              this.callbacks.onPlayerDelta({
                type: 'player:delta',
                player: remote,
              });
            }
          });

          const nextSnap = this.buildSnapshot();
          this.callbacks.onSessionState(nextSnap);
          if (nextSnap.challengeState) {
            this.callbacks.onChallengeState?.(nextSnap.challengeState);
          }
        },
        (err) => {
          if (isFirestoreOfflineError(err)) {
            this.callbacks.onConnectionChange('reconnecting');
            return;
          }
          window.clearTimeout(joinTimeout);
          if (!settled) {
            settled = true;
            reject(err);
          }
          handleFirestoreError(err, OperationType.LIST, `liveRooms/${code}/players`);
        },
      );

      // 3. Messages listener (sorted client-side so zero composite index required)
      const messagesQuery = query(
        collection(db, 'liveRooms', code, 'messages'),
        where('roomCode', '==', code),
        limit(80),
      );
      const unsubMessages = onSnapshot(
        messagesQuery,
        (querySnap) => {
          const nowMs = Date.now();
          this.messageDocsById.clear();
          const parsed: ChatMessageRecord[] = [];
          querySnap.docs.forEach((d) => {
            const raw = d.data() as Record<string, unknown>;
            this.messageDocsById.set(d.id, raw);
            parsed.push(docToChatMessage(raw, nowMs));
          });
          parsed.sort((a, b) => a.createdAt - b.createdAt);

          if (this.joinedEmitted) {
            for (const msg of parsed) {
              if (!this.seenMessageIds.has(msg.id)) {
                this.seenMessageIds.add(msg.id);
                this.callbacks.onChatMessage?.(msg);
              }
            }
          } else {
            for (const msg of parsed) {
              this.seenMessageIds.add(msg.id);
            }
          }
        },
        (err) => {
          if (isFirestoreOfflineError(err)) {
            this.callbacks.onConnectionChange('reconnecting');
            return;
          }
          handleFirestoreError(err, OperationType.LIST, `liveRooms/${code}/messages`);
        },
      );

      // 4. Groups listener
      const groupsQuery = query(
        collection(db, 'liveRooms', code, 'groups'),
        where('roomCode', '==', code),
        limit(20),
      );
      const unsubGroups = onSnapshot(
        groupsQuery,
        (querySnap) => {
          this.groupDocsById.clear();
          querySnap.docs.forEach((d) => {
            this.groupDocsById.set(d.id, d.data() as Record<string, unknown>);
          });
          if (this.joinedEmitted) {
            this.callbacks.onGroupsState?.(this.getCurrentGroups());
          }
        },
        (err) => {
          if (isFirestoreOfflineError(err)) {
            this.callbacks.onConnectionChange('reconnecting');
            return;
          }
          handleFirestoreError(err, OperationType.LIST, `liveRooms/${code}/groups`);
        },
      );

      // 5. Elevators listener
      const elevatorsQuery = query(
        collection(db, 'liveRooms', code, 'elevators'),
        where('roomCode', '==', code),
        limit(25),
      );
      const unsubElevators = onSnapshot(
        elevatorsQuery,
        (querySnap) => {
          const nowMs = Date.now();
          this.elevatorDocsById.clear();
          querySnap.docs.forEach((d) => {
            this.elevatorDocsById.set(d.id, d.data() as Record<string, unknown>);
          });
          if (this.joinedEmitted) {
            querySnap.docChanges().forEach((change) => {
              if (change.type === 'removed') return;
              const elev = docToElevatorSync(
                change.doc.data() as Record<string, unknown>,
                nowMs,
              );
              if (elev) {
                this.callbacks.onElevatorState?.({
                  type: 'elevator:state',
                  elevator: elev,
                });
              }
            });
          }
        },
        (err) => {
          if (isFirestoreOfflineError(err)) {
            this.callbacks.onConnectionChange('reconnecting');
            return;
          }
          handleFirestoreError(err, OperationType.LIST, `liveRooms/${code}/elevators`);
        },
      );

      this.unsubscribes.push(
        unsubRoom,
        unsubPlayers,
        unsubMessages,
        unsubGroups,
        unsubElevators,
      );
    });

    // Heartbeat keep-alive every 20s so idle players stay marked online
    this.heartbeatTimer = window.setInterval(() => {
      if (this.closedManually || !this.roomCode || !this.playerDocId) return;
      const now = Date.now();
      if (now - this.lastPlayerWriteAt < 18_000) return;
      this.lastPlayerWriteAt = now;
      const playerRef = doc(db, 'liveRooms', this.roomCode, 'players', this.playerDocId);
      void updateDoc(playerRef, {
        connectionStatus: 'online',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }, 20_000);
  }

  private getCurrentGroups(): SocialGroupSnapshot[] {
    const nowMs = Date.now();
    return [...this.groupDocsById.values()]
      .map((g) => docToSocialGroup(g, nowMs))
      .filter((g) => g.id && g.memberPlayerIds.length > 0);
  }

  private buildSnapshot(): MultiplayerSessionSnapshot {
    return buildFirestoreSessionSnapshot({
      roomData: this.roomData || { joinCode: this.roomCode, status: 'active' },
      playerDocs: [...this.playerDocsById.values()],
      groupDocs: [...this.groupDocsById.values()],
      messageDocs: [...this.messageDocsById.values()],
      elevatorDocs: [...this.elevatorDocsById.values()],
      selfPlayerId: this.playerId,
      nowMs: Date.now(),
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
    if (this.closedManually || !this.roomCode || !this.playerDocId) return;
    this.avatar = payload.avatar;
    this.latestUpdatePayload = payload;

    const discreteSig = [
      payload.vehicleKind || '',
      payload.currentBuilding || '',
      payload.currentFloor,
      payload.emoteSeq || 0,
      payload.movementState,
      payload.avatar.outfitId,
      payload.avatar.jacketColor,
      payload.avatar.accessoryId,
    ].join('|');

    const now = Date.now();
    const elapsed = now - this.lastPlayerWriteAt;
    const isDiscreteChange = discreteSig !== this.lastDiscreteSig;

    if (isDiscreteChange || elapsed >= 150) {
      if (this.pendingUpdateTimer !== null) {
        window.clearTimeout(this.pendingUpdateTimer);
        this.pendingUpdateTimer = null;
      }
      this.lastDiscreteSig = discreteSig;
      void this.flushPlayerUpdate();
      return;
    }

    if (this.pendingUpdateTimer === null) {
      this.pendingUpdateTimer = window.setTimeout(() => {
        this.pendingUpdateTimer = null;
        void this.flushPlayerUpdate();
      }, Math.max(25, 150 - elapsed));
    }
  }

  private async flushPlayerUpdate(): Promise<void> {
    if (this.closedManually || !this.latestUpdatePayload || !this.roomCode || !this.playerDocId) {
      return;
    }
    const payload = this.latestUpdatePayload;
    this.lastPlayerWriteAt = Date.now();
    const groups = this.getCurrentGroups();
    const myGroup = groups.find((g) => g.memberPlayerIds.includes(this.playerId)) || null;
    const playerRef = doc(db, 'liveRooms', this.roomCode, 'players', this.playerDocId);

    const safeEmoteSeq = clampFiniteNumber(
      Math.max(this.lastEmoteSeq, payload.emoteSeq ?? 0),
      0,
      1_000_000,
      0,
    );

    const updateFields = {
      displayName: this.displayName,
      x: clampFiniteNumber(payload.position.x, -2000, 2000, 0),
      y: clampFiniteNumber(payload.position.y, -200, 500, 0),
      z: clampFiniteNumber(payload.position.z, -2000, 2000, 6),
      yaw: wrapYawRadians(payload.rotation.yaw),
      movementState: normalizeMovementState(payload.movementState),
      animState: String(payload.animState || 'idle').slice(0, 32),
      emoteKind: payload.emoteKind ? String(payload.emoteKind).slice(0, 24) : null,
      emoteSeq: safeEmoteSeq,
      speed: clampFiniteNumber(payload.speed, -200, 2000, 0),
      grounded: payload.grounded !== false,
      onStairs: payload.onStairs === true,
      onSeat: payload.onSeat === true,
      vehicleKind: payload.vehicleKind ? String(payload.vehicleKind).slice(0, 24) : null,
      currentBuilding: payload.currentBuilding ? String(payload.currentBuilding).slice(0, 64) : null,
      currentFloor: clampFiniteNumber(payload.currentFloor, 0, 30, 1),
      currentActivity: String(payload.currentActivity || 'Exploring Nusantara').slice(0, 80),
      groupId: myGroup?.id ?? null,
      groupName: myGroup?.name ?? null,
      connectionStatus: 'online' as const,
      questionsCompleted: clampFiniteNumber(this.questionsCompleted, 0, 1000, 0),
      pointsEarned: clampFiniteNumber(this.pointsEarned, 0, 1_000_000, 0),
      avatar: normalizeAvatarMap(payload.avatar),
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(playerRef, updateFields);
    } catch {
      // Transient retry handled by next flush
    }
  }

  public syncQuizScore(questionsCompleted: number, pointsEarned: number): void {
    this.questionsCompleted = clampFiniteNumber(questionsCompleted, 0, 1000, this.questionsCompleted);
    this.pointsEarned = clampFiniteNumber(pointsEarned, 0, 1_000_000, this.pointsEarned);
    if (this.closedManually || !this.roomCode || !this.playerDocId) return;
    const playerRef = doc(db, 'liveRooms', this.roomCode, 'players', this.playerDocId);
    void updateDoc(playerRef, {
      questionsCompleted: this.questionsCompleted,
      pointsEarned: this.pointsEarned,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  public sendElevatorAction(payload: {
    buildingId: string;
    elevatorId: string;
    action: 'call' | 'select';
    floor: number;
  }): void {
    if (this.closedManually || !this.roomCode) return;
    const cleanBuilding = payload.buildingId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    const cleanElev = payload.elevatorId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
    if (!cleanBuilding || !cleanElev) return;
    const elevKey = `${cleanBuilding}__${cleanElev}`.slice(0, 128);
    const targetFloor = clampFiniteNumber(payload.floor, 1, 30, 1);
    const targetY = (targetFloor - 1) * 3.6;
    const elevRef = doc(db, 'liveRooms', this.roomCode, 'elevators', elevKey);

    void setDoc(elevRef, {
      buildingId: cleanBuilding,
      elevatorId: cleanElev,
      roomCode: this.roomCode,
      currentY: clampFiniteNumber(targetY, -50, 500, 0),
      currentFloor: targetFloor,
      targetFloor,
      direction: 0,
      doorState: 'open',
      doorProgress: 1,
      moving: false,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      if (isFirestoreOfflineError(err)) {
        this.callbacks.onConnectionChange('reconnecting');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `liveRooms/${this.roomCode}/elevators/${elevKey}`);
    });
  }

  public sendChatMessage(text: string): void {
    if (this.closedManually || !this.roomCode) return;
    const now = Date.now();
    const res = validateAndFilterChatMessage(text, this.lastChatSentAt, now);
    if (!res.allowed) {
      if (res.error) {
        this.callbacks.onError('CHAT_REJECTED', res.error);
      }
      return;
    }
    this.lastChatSentAt = now;
    const msgId = `msg_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const msgRef = doc(db, 'liveRooms', this.roomCode, 'messages', msgId);
    const safeText = res.text.slice(0, CHAT_MAX_LENGTH);

    void setDoc(msgRef, {
      id: msgId,
      roomCode: this.roomCode,
      senderPlayerId: this.playerId,
      senderName: this.displayName,
      text: safeText,
      redacted: res.redacted,
      createdAt: serverTimestamp(),
    }).catch((err) => {
      if (isFirestoreOfflineError(err)) {
        this.callbacks.onConnectionChange('reconnecting');
        this.callbacks.onError('OFFLINE', 'Pesan gagal dikirim karena koneksi sedang offline.');
        return;
      }
      handleFirestoreError(err, OperationType.CREATE, `liveRooms/${this.roomCode}/messages/${msgId}`);
    });
  }

  public sendGroupAction(
    action: 'create' | 'join' | 'leave',
    groupId?: string,
    name?: string,
  ): void {
    if (this.closedManually || !this.roomCode) return;
    const now = Date.now();
    const groups = this.getCurrentGroups();

    const leaveCurrentGroups = async () => {
      for (const g of groups) {
        if (!g.memberPlayerIds.includes(this.playerId)) continue;
        const remaining = g.memberPlayerIds.filter((id) => id !== this.playerId);
        const gRef = doc(db, 'liveRooms', this.roomCode, 'groups', g.id);
        if (remaining.length === 0) {
          await deleteDoc(gRef).catch(() => {});
        } else {
          await updateDoc(gRef, {
            leaderPlayerId: g.leaderPlayerId === this.playerId ? remaining[0] : g.leaderPlayerId,
            memberPlayerIds: remaining,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
    };

    void (async () => {
      if (action === 'leave') {
        await leaveCurrentGroups();
        return;
      }

      if (action === 'create') {
        await leaveCurrentGroups();
        const cleanName = (name || 'Tim Eksplorasi').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Tim Eksplorasi';
        const newId = `grp_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await setDoc(doc(db, 'liveRooms', this.roomCode, 'groups', newId), {
          id: newId,
          roomCode: this.roomCode,
          name: cleanName,
          leaderPlayerId: this.playerId,
          memberPlayerIds: [this.playerId],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }

      if (action === 'join' && groupId) {
        const target = groups.find((g) => g.id === groupId);
        if (!target) return;
        if (target.memberPlayerIds.includes(this.playerId)) return;
        if (target.memberPlayerIds.length >= MAX_GROUP_MEMBERS) {
          this.callbacks.onError('GROUP_FULL', 'Tim eksplorasi sudah penuh (maks 5 pemain).');
          return;
        }
        await leaveCurrentGroups();
        await updateDoc(doc(db, 'liveRooms', this.roomCode, 'groups', target.id), {
          memberPlayerIds: [...target.memberPlayerIds, this.playerId],
          leaderPlayerId: target.leaderPlayerId,
          updatedAt: serverTimestamp(),
        });
      }
    })().catch((err) => {
      if (isFirestoreOfflineError(err)) {
        this.callbacks.onConnectionChange('reconnecting');
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `liveRooms/${this.roomCode}/groups`);
    });
  }

  public sendSocialEmote(_targetPlayerId: string, emote: EmoteKind): void {
    if (this.closedManually || !this.roomCode || !this.playerDocId) return;
    this.lastEmoteSeq += 1;
    const playerRef = doc(db, 'liveRooms', this.roomCode, 'players', this.playerDocId);
    void updateDoc(playerRef, {
      emoteKind: emote,
      emoteSeq: this.lastEmoteSeq,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  public sendSocialReport(_targetPlayerId: string, _reason: string, _messageExcerpt?: string): void {
    // Cloud rooms keep chat moderation client-filtered & safe without PII persistence
  }

  private disconnectQuiet(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.pendingUpdateTimer !== null) {
      window.clearTimeout(this.pendingUpdateTimer);
      this.pendingUpdateTimer = null;
    }
    for (const unsub of this.unsubscribes) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    this.unsubscribes = [];
  }

  public disconnect(): void {
    this.closedManually = true;
    const prevRoom = this.roomCode;
    const prevDocId = this.playerDocId;
    this.disconnectQuiet();
    if (prevRoom && prevDocId) {
      const playerRef = doc(db, 'liveRooms', prevRoom, 'players', prevDocId);
      void updateDoc(playerRef, {
        connectionStatus: 'offline',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    this.roomCode = '';
    this.callbacks.onConnectionChange('disconnected');
  }
}
