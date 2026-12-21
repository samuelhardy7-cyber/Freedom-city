import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { BillboardModal } from './components/BillboardModal';
import { CustomizeModal } from './components/CustomizeModal';
import { ElevatorModal } from './components/ElevatorModal';
import { EmoteWheelModal } from './components/EmoteWheelModal';
import { FlightDepartureModal } from './components/FlightDepartureModal';
import { GameHud } from './components/GameHud';
import { GarageModal } from './components/GarageModal';
import { HistoricalExhibitModal } from './components/HistoricalExhibitModal';
import { BibleStoryModal } from './components/BibleStoryModal';
import type { BibleStorySpec } from './game/solomonTemple';
import { BibleArchiveModal } from './components/BibleArchiveModal';
import type { BibleArchiveExhibitSpec } from './game/bibleArchive';
import { NpcChatModal } from './components/NpcChatModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseModal } from './components/PauseModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { PlayerQuizModal } from './components/PlayerQuizModal';
import { RewardShop3DModal } from './components/RewardShop3DModal';
import { SocialChallengeDrawer } from './components/SocialChallengeDrawer';
import { StudentSessionModal } from './components/StudentSessionModal';
import { TeacherDashboardModal } from './components/TeacherDashboardModal';
import { TeacherPinGateModal } from './components/TeacherPinGateModal';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldAtlasModal } from './components/WorldAtlasModal';
import {
  registerWithEmailPassword,
  resendVerificationEmail,
  sendFirebasePasswordReset,
  signInWithEmailPassword,
  signOutFirebase,
  subscribeToAuth,
  syncTeacherDatabaseToFirestore,
  syncUserProfileToFirestore,
} from './firebase';
import { UrbanWorldEngine } from './game/UrbanWorldEngine';
import type { BillboardCustomEntry, CityBillboardSpec } from './game/billboardSystem';
import type { HistoricalStationSpec } from './game/sacredRomanIslands';
import { MISSION_DEFINITIONS } from './game/missionSystem';
import type {
  AuthUserProfile,
  ChallengeSessionState,
  ChatMessageRecord,
  MultiplayerSessionSnapshot,
  PlayerAccountProfile,
  SocialGroupSnapshot,
} from './game/multiplayerTypes';
import {
  STARTING_CASH,
  createInitialProgressionState,
  getChallengeStatuses,
} from './game/progressionSystem';
import { createDefaultTeacherConfig, createSeedQuestionDatabase } from './game/questionBank';
import type {
  AnswerKey,
  PlayerQuestionChallenge,
  PlayerSubmissionOutcome,
  QuestionDatabase,
  TeacherConfig,
} from './game/questionTypes';
import {
  REWARD_SHOP_CATALOG,
  STARTER_OWNED_ITEM_IDS,
  applyShopItemToCustomization,
  getEffectiveShopCatalog,
  type RewardShopItem,
} from './game/rewardShopCatalog';
import { DEFAULT_SOCIAL_CONFIG } from './game/socialSystem';
import { hasSavedGame } from './game/saveSystem';
import type { EmoteKind } from './game/characterAnimator';
import type {
  AccessoryId,
  CharacterCustomization,
  CityId,
  DrivingInputState,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  InteriorElevatorFloor,
  NpcChatMessage,
  NpcChatOpenPayload,
  OutfitId,
  PhotoFilterId,
  PhotoModeState,
  VehicleKind,
  VehicleUpgradeLevels,
} from './game/types';
import { DISTRICT_LABELS } from './game/worldData';
import {
  fetchNpcAiStatus,
  requestNpcAutonomousThought,
  sendNpcChatMessage,
  type NpcAiStatusResponse,
} from './services/npcAiClient';
import {
  FirestoreLiveRoomClient,
  type LiveRoomTransportCallbacks,
  type LiveRoomTransportClient,
} from './services/firestoreLiveRooms';
import {
  MultiplayerWsClient,
  checkJoinSession,
  claimDailyMissionOnServer,
  createQuickPinRoom,
  fetchAuthProfile,
  fetchCityConstructionFromServer,
  fetchDailyMissionsFromServer,
  fetchPlayerProfile,
  fetchPublicQuizState,
  fetchShopCatalog,
  fetchTeacherDatabase,
  getSavedGuestDisplayName,
  getTabMultiplayerGuestId,
  purchaseShopItemOnServer,
  resetTeacherDatabase,
  saveGuestDisplayName,
  saveTeacherDatabase,
  submitQuizAnswerToServer,
  syncDailyMissionsToServer,
  syncPlayerProgressOnServer,
  updatePlayerCustomizationOnServer,
} from './services/multiplayerClient';

const INITIAL_PROGRESSION = createInitialProgressionState();

const INITIAL_SNAPSHOT: HudSnapshot = {
  phase: 'title',
  timeOfDay: 'siang',
  weather: 'sunny',
  timeLabel: 'Siang · Cerah',
  district: 'avenue',
  districtName: DISTRICT_LABELS.avenue,
  cityId: 'liberty_metro',
  cityName: 'Liberty Metro',
  activeFlight: null,
  speed: 0,
  stamina: 100,
  health: 100,
  maxHealth: 100,
  isSprinting: false,
  grounded: true,
  inWater: false,
  isUnderwater: false,
  waterDepth: 0,
  distanceWalked: 0,
  elapsedTime: 0,
  playerX: 0,
  playerZ: 16,
  playerYaw: 0,
  cameraYaw: 0,
  pointerLocked: false,
  money: STARTING_CASH,
  wantedLevel: 0,
  playerMode: 'on_foot',
  currentVehicleKind: null,
  currentVehicleLabel: null,
  interactPrompt: null,
  activeMission: null,
  missionBanner: null,
  availableMissions: MISSION_DEFINITIONS.map((m) => ({
    id: m.id,
    type: m.type,
    title: m.title,
    x: m.startX,
    z: m.startZ,
    color: m.badgeColor,
  })),
  trafficMarkers: [],
  remotePlayerMarkers: [],
  progression: INITIAL_PROGRESSION,
  challenges: getChallengeStatuses(INITIAL_PROGRESSION),
  completedMissionIds: [],
  settings: {
    muted: false,
    musicEnabled: true,
    timeOfDay: 'siang',
    weather: 'sunny',
    graphicsQuality: 'high',
  },
  activityToast: null,
  lastSavedAt: null,
  interior: null,
  transitionFade: 0,
  quizPoints: 0,
  completedQuestionsCount: 0,
  activeQuestionsCount: 10,
};

type ActiveModalKind =
  | 'none'
  | 'garage'
  | 'customize'
  | 'quiz'
  | 'elevator'
  | 'session'
  | 'pin'
  | 'teacher'
  | 'shop'
  | 'emotes'
  | 'social'
  | 'photo'
  | 'flight'
  | 'npc_chat'
  | 'billboard'
  | 'world_map'
  | 'historical_exhibit'
  | 'bible_story'
  | 'bible_archive';

const INITIAL_PHOTO_STATE: PhotoModeState = {
  active: false,
  pose: 'photo_cool',
  orbitYaw: 2.72,
  orbitPitch: 0.14,
  distance: 3.6,
  fov: 54,
  filter: 'natural',
  hideUi: false,
  panY: 0.12,
};

function getPhotoFilterCss(filter: PhotoFilterId): string | undefined {
  switch (filter) {
    case 'golden':
      return 'sepia(0.28) saturate(1.24) contrast(1.06) brightness(1.04)';
    case 'cinema':
      return 'contrast(1.18) saturate(0.84) brightness(0.95)';
    case 'vivid':
      return 'saturate(1.38) contrast(1.08) brightness(1.03)';
    default:
      return undefined;
  }
}

interface ElevatorPanelState {
  buildingName: string;
  elevatorId: string;
  currentFloor: number;
  targetFloor: number | null;
  moving: boolean;
  floors: InteriorElevatorFloor[];
}

interface FlightOriginState {
  originAirportId: string;
  originAirportName: string;
  originAirportCode: string;
  originCityId: CityId;
  originCityName: string;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<UrbanWorldEngine | null>(null);
  const wsClientRef = useRef<LiveRoomTransportClient | null>(null);
  const selfPlayerIdRef = useRef<string | null>(null);

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [phase, setPhase] = useState<GamePhase>(autostart ? 'playing' : 'title');
  const [muted, setMuted] = useState(false);
  const [snapshot, setSnapshot] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [contextError, setContextError] = useState('');
  const [engineRetryKey, setEngineRetryKey] = useState(0);
  const [activeModal, setActiveModal] = useState<ActiveModalKind>('none');
  const [activeQuizChallenge, setActiveQuizChallenge] = useState<PlayerQuestionChallenge | null>(
    null,
  );
  const [elevatorPanelState, setElevatorPanelState] = useState<ElevatorPanelState | null>(null);
  const [savedExists, setSavedExists] = useState<boolean>(() => hasSavedGame());

  // Firebase Auth & Role state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authIdToken, setAuthIdToken] = useState<string | null>(null);
  const [authProfile, setAuthProfile] = useState<AuthUserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const authUserRef = useRef<User | null>(null);
  const prevAuthUidRef = useRef<string | null>(null);
  const customizationRef = useRef<CharacterCustomization>(createInitialProgressionState().customization);
  const [guestDisplayName, setGuestDisplayName] = useState<string>(() => getSavedGuestDisplayName());

  // Memory-only Teacher Mode elevation token & Teacher full question bank
  const [teacherToken, setTeacherToken] = useState<string | null>(null);
  const [teacherTokenExpiresAt, setTeacherTokenExpiresAt] = useState<number>(0);
  const [teacherDatabase, setTeacherDatabase] = useState<QuestionDatabase | null>(null);

  // Live Multiplayer Classroom / Open World Session state
  const [selfPlayerId, setSelfPlayerId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<MultiplayerSessionSnapshot | null>(null);
  const [connectionState, setConnectionState] = useState<
    'connected' | 'reconnecting' | 'disconnected'
  >('disconnected');
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Stage 10: Authoritative KP Account Profile, Reward Shop Catalog & Social/Challenge state
  const [playerProfile, setPlayerProfile] = useState<PlayerAccountProfile | null>(null);
  const [shopCatalog, setShopCatalog] = useState<RewardShopItem[]>(REWARD_SHOP_CATALOG);
  const [publicTeacherConfig, setPublicTeacherConfig] = useState<TeacherConfig>(() =>
    createDefaultTeacherConfig(),
  );
  const [chatMessages, setChatMessages] = useState<ChatMessageRecord[]>([]);
  const [groups, setGroups] = useState<SocialGroupSnapshot[]>([]);
  const [challengeState, setChallengeState] = useState<ChallengeSessionState | null>(null);
  const [mutedPlayerIds, setMutedPlayerIds] = useState<string[]>([]);
  const [photoState, setPhotoState] = useState<PhotoModeState>(INITIAL_PHOTO_STATE);
  const [photoCapturedUrl, setPhotoCapturedUrl] = useState<string | null>(null);
  const [flightOrigin, setFlightOrigin] = useState<FlightOriginState | null>(null);
  const [activeNpcChat, setActiveNpcChat] = useState<NpcChatOpenPayload | null>(null);
  const [activeBillboard, setActiveBillboard] = useState<{
    spec: CityBillboardSpec;
    entry: BillboardCustomEntry;
  } | null>(null);
  const [activeHistoricalStation, setActiveHistoricalStation] =
    useState<HistoricalStationSpec | null>(null);
  const [activeBibleStory, setActiveBibleStory] =
    useState<BibleStorySpec | null>(null);
  const [activeBibleArchive, setActiveBibleArchive] =
    useState<BibleArchiveExhibitSpec | null>(null);
  const [visitedHistoricalIds, setVisitedHistoricalIds] = useState<string[]>([]);
  const [npcHistories, setNpcHistories] = useState<Record<string, NpcChatMessage[]>>({});
  const [npcPromptsByNpc, setNpcPromptsByNpc] = useState<Record<string, string[]>>({});
  const [npcChatSending, setNpcChatSending] = useState(false);
  const [npcChatThinking, setNpcChatThinking] = useState(false);
  const [npcChatError, setNpcChatError] = useState<string | null>(null);
  const [npcAiStatus, setNpcAiStatus] = useState<NpcAiStatusResponse | null>(null);
  const [claimingDailyMissionId, setClaimingDailyMissionId] = useState<string | null>(null);
  const mutedPlayerIdSet = useMemo(() => new Set(mutedPlayerIds), [mutedPlayerIds]);
  const lastSyncedBuildingRef = useRef<string | null>(null);
  const lastSyncedFloorRef = useRef<number>(1);

  const setModal = useCallback((next: ActiveModalKind) => {
    if (next !== 'quiz') {
      setActiveQuizChallenge(null);
    }
    if (next !== 'elevator') {
      setElevatorPanelState(null);
    }
    if (next !== 'photo') {
      setPhotoCapturedUrl(null);
    }
    if (next !== 'flight') {
      setFlightOrigin(null);
    }
    if (next !== 'npc_chat') {
      setActiveNpcChat(null);
      setNpcChatError(null);
    }
    if (next !== 'historical_exhibit') {
      setActiveHistoricalStation(null);
    }
    if (next !== 'bible_story') {
      setActiveBibleStory(null);
    }
    if (next !== 'bible_archive') {
      setActiveBibleArchive(null);
    }
    setActiveModal(next);
    if (next === 'photo') {
      const ok = engineRef.current?.enterPhotoMode();
      if (!ok) {
        setActiveModal('none');
      }
    } else {
      engineRef.current?.setPreviewMode(next);
    }
  }, []);

  // Initialize 3D Engine
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: UrbanWorldEngine;
    try {
      engine = new UrbanWorldEngine(
        mount,
        {
          onSnapshot: (snap) => setSnapshot(snap),
          onPhaseChange: (nextPhase) => {
            setPhase(nextPhase);
            if (nextPhase !== 'playing') {
              setActiveModal((prev) =>
                prev === 'teacher' || prev === 'pin' || prev === 'session' ? prev : 'none',
              );
              setActiveQuizChallenge(null);
              setElevatorPanelState(null);
              setFlightOrigin(null);
              setActiveNpcChat(null);
              setNpcChatError(null);
            }
            setSavedExists(hasSavedGame());
          },
          onMuteChange: (nextMuted) => setMuted(nextMuted),
          onContextError: (msg) => setContextError(msg),
          onOpenQuiz: (challenge) => {
            setActiveQuizChallenge(challenge);
            setActiveModal('quiz');
          },
          onOpenElevator: (params) => {
            setElevatorPanelState(params);
            setActiveModal('elevator');
          },
          onOpenRewardShop: () => {
            setActiveModal('shop');
          },
          onOpenFlightModal: (params) => {
            setFlightOrigin(params);
            setActiveModal('flight');
          },
          onOpenNpcChat: (payload) => {
            setActiveNpcChat(payload);
            setNpcChatError(null);
            setActiveModal('npc_chat');
            void fetchNpcAiStatus().then(setNpcAiStatus).catch(() => {});
          },
          onOpenBillboard: (payload) => {
            setActiveBillboard(payload);
            setActiveModal('billboard');
          },
          onOpenHistoricalExhibit: (station) => {
            setActiveHistoricalStation(station);
            setVisitedHistoricalIds((prev) =>
              prev.includes(station.id) ? prev : [...prev, station.id],
            );
            setActiveModal('historical_exhibit');
          },
          onOpenBibleStory: (story) => {
            setActiveBibleStory(story);
            setActiveModal('bible_story');
          },
          onOpenBibleArchive: (exhibit) => {
            setActiveBibleArchive(exhibit);
            setActiveModal('bible_archive');
          },
          onElevatorAction: (action) => {
            wsClientRef.current?.sendElevatorAction(action);
          },
          onTriggerSocialEmote: (targetPlayerId, emote) => {
            wsClientRef.current?.sendSocialEmote(targetPlayerId, emote);
          },
          onPhotoModeChange: (nextPhotoState) => {
            setPhotoState(nextPhotoState);
          },
        },
        autostart,
      );
      setContextError('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Konteks grafis 3D (WebGL) tidak dapat dibuat di browser ini.';
      setContextError(msg);
      return;
    }

    engineRef.current = engine;

    // Fetch authoritative public quiz database (answer keys stripped on server)
    void fetchPublicQuizState(null)
      .then(({ database, progress }) => {
        engine.applyPublicQuestionDatabase(database, progress);
        setPublicTeacherConfig(database.teacherConfig);
        setShopCatalog(getEffectiveShopCatalog(database.teacherConfig.shopItemOverrides));
      })
      .catch(() => {
        // Fallback already initialized from public seed inside engine
      });

    void fetchNpcAiStatus().then(setNpcAiStatus).catch(() => {});

    void fetchDailyMissionsFromServer(null)
      .then(({ dailyMissions }) => {
        engine.applyServerDailyMissions(dailyMissions);
      })
      .catch(() => {});

    void fetchCityConstructionFromServer()
      .then(({ state, offlineReport }) => {
        engine.applyServerCityConstruction(state, offlineReport?.summaryText ?? null);
      })
      .catch(() => {});

    void fetchShopCatalog()
      .then(({ items, teacherConfig }) => {
        setShopCatalog(items);
        setPublicTeacherConfig(teacherConfig);
      })
      .catch(() => {
        // Keep local default catalog fallback
      });

    void fetchPlayerProfile(null)
      .then(({ profile }) => {
        if (!authUserRef.current) {
          setPlayerProfile(profile);
          engine.setKnowledgePoints(profile.knowledgePoints);
          engine.applySyncedCustomization(profile.customization);
        }
      })
      .catch(() => {});

    return () => {
      wsClientRef.current?.disconnect();
      wsClientRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, [autostart, engineRetryKey]);

  // Subscribe to Firebase Authentication state
  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      const prevUid = prevAuthUidRef.current;
      prevAuthUidRef.current = user?.uid || null;
      setAuthUser(user);
      if (!user) {
        setAuthIdToken(null);
        setAuthProfile(null);
        if (prevUid !== null) {
          setPlayerProfile(null);
          wsClientRef.current?.disconnect();
          wsClientRef.current = null;
          selfPlayerIdRef.current = null;
          setSelfPlayerId(null);
          setActiveSession(null);
          setGroups([]);
          setChatMessages([]);
          setChallengeState(null);
          setConnectionState('disconnected');
          engineRef.current?.clearRemotePlayers();
          engineRef.current?.setKnowledgePoints(0);
          void fetchPublicQuizState(null)
            .then(({ database, progress }) => {
              engineRef.current?.applyPublicQuestionDatabase(database, progress);
              setPublicTeacherConfig(database.teacherConfig);
              setShopCatalog(getEffectiveShopCatalog(database.teacherConfig.shopItemOverrides));
            })
            .catch(() => {});
          void fetchPlayerProfile(null)
            .then(({ profile }) => {
              setPlayerProfile(profile);
              engineRef.current?.setKnowledgePoints(profile.knowledgePoints);
              engineRef.current?.applySyncedCustomization(profile.customization);
            })
            .catch(() => {});
        }
        return;
      }

      void user
        .getIdToken()
        .then(async (token) => {
          setAuthIdToken(token);
          const profile = await fetchAuthProfile(token).catch(
            (): AuthUserProfile => ({
              uid: user.uid,
              email: user.email || '',
              emailVerified: user.emailVerified,
              displayName: user.displayName || user.email?.split('@')[0] || 'Player',
              photoURL: user.photoURL || '',
              role: 'student',
            }),
          );
          setAuthProfile(profile);
          if (user.emailVerified) {
            void syncUserProfileToFirestore(user, profile.role).catch(() => {});
          }
          const [publicState, accountRes, dailyRes] = await Promise.all([
            fetchPublicQuizState(token).catch(() => null),
            fetchPlayerProfile(token).catch(() => null),
            fetchDailyMissionsFromServer(token).catch(() => null),
          ]);
          if (publicState) {
            engineRef.current?.applyPublicQuestionDatabase(
              publicState.database,
              publicState.progress,
            );
            setPublicTeacherConfig(publicState.database.teacherConfig);
            setShopCatalog(
              getEffectiveShopCatalog(publicState.database.teacherConfig.shopItemOverrides),
            );
          }
          if (accountRes?.profile) {
            setPlayerProfile(accountRes.profile);
            engineRef.current?.setKnowledgePoints(accountRes.profile.knowledgePoints);
            engineRef.current?.applySyncedCustomization(accountRes.profile.customization);
          }
          if (dailyRes?.dailyMissions) {
            engineRef.current?.applyServerDailyMissions(dailyRes.dailyMissions);
          }
        })
        .catch(() => {
          // Ignore transient token fetch error
        });
    });
    return () => unsubscribe();
  }, []);

  // Code-Only Teacher Mode Entry Handler (Ctrl+Shift+T, Title Button, or Pause Menu)
  const openSecretTeacherAccess = useCallback(async () => {
    const hasMemoryElevation = Boolean(teacherToken) && teacherTokenExpiresAt > Date.now();

    if (hasMemoryElevation && teacherToken) {
      try {
        const res = await fetchTeacherDatabase(null, teacherToken);
        setTeacherDatabase(res.database);
        setModal('teacher');
        return;
      } catch {
        setTeacherToken(null);
        setTeacherTokenExpiresAt(0);
        setTeacherDatabase(null);
      }
    }

    setModal('pin');
  }, [teacherToken, teacherTokenExpiresAt, setModal]);

  const handlePinVerified = useCallback(
    async (newTeacherToken: string, expiresAt: number) => {
      try {
        setTeacherToken(newTeacherToken);
        setTeacherTokenExpiresAt(expiresAt);
        const res = await fetchTeacherDatabase(null, newTeacherToken);
        setTeacherDatabase(res.database);
        setModal('teacher');
      } catch {
        setTeacherToken(null);
        setTeacherTokenExpiresAt(0);
        setModal('pin');
      }
    },
    [setModal],
  );

  const handleLockTeacherMode = useCallback(() => {
    setTeacherToken(null);
    setTeacherTokenExpiresAt(0);
    setTeacherDatabase(null);
    setModal('none');
  }, [setModal]);

  // Global Keyboard Shortcuts (Ctrl+Shift+T secret teacher gate + Escape + G/C)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isEditingText =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.ctrlKey && e.shiftKey && e.code === 'KeyT' && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        if (activeModal === 'teacher' || activeModal === 'pin') {
          setModal('none');
        } else {
          void openSecretTeacherAccess();
        }
        return;
      }

      if (e.code === 'Escape' && activeModal !== 'none') {
        e.preventDefault();
        e.stopPropagation();
        setModal('none');
        return;
      }

      if (phase !== 'playing' || isEditingText) return;

      if (e.code === 'KeyG' && !e.repeat && (activeModal === 'none' || activeModal === 'garage')) {
        e.preventDefault();
        setModal(activeModal === 'garage' ? 'none' : 'garage');
      } else if (
        e.code === 'KeyC' &&
        !e.repeat &&
        (activeModal === 'none' || activeModal === 'customize')
      ) {
        e.preventDefault();
        setModal(activeModal === 'customize' ? 'none' : 'customize');
      } else if (
        e.code === 'KeyK' &&
        !e.repeat &&
        (activeModal === 'none' || activeModal === 'shop')
      ) {
        e.preventDefault();
        setModal(activeModal === 'shop' ? 'none' : 'shop');
      } else if (
        e.code === 'KeyB' &&
        !e.repeat &&
        (activeModal === 'none' || activeModal === 'emotes')
      ) {
        e.preventDefault();
        setModal(activeModal === 'emotes' ? 'none' : 'emotes');
      } else if (
        e.code === 'KeyV' &&
        !e.repeat &&
        (activeModal === 'none' || activeModal === 'photo')
      ) {
        e.preventDefault();
        if (activeModal === 'photo') {
          engineRef.current?.exitPhotoMode();
          setModal('none');
        } else {
          setModal('photo');
        }
      } else if (
        e.code === 'KeyN' &&
        !e.repeat &&
        (activeModal === 'none' || activeModal === 'world_map')
      ) {
        e.preventDefault();
        setModal(activeModal === 'world_map' ? 'none' : 'world_map');
      } else if (e.code === 'KeyH' && !e.repeat && activeModal === 'photo') {
        e.preventDefault();
        engineRef.current?.updatePhotoModeState({ hideUi: !photoState.hideUi });
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [phase, activeModal, photoState.hideUi, setModal, openSecretTeacherAccess]);

  // Prevent accidental browser pinch-zoom, iOS gesture zoom, or Ctrl+Wheel zoom across consoles
  useEffect(() => {
    const preventZoomGesture = (e: Event) => {
      e.preventDefault();
    };
    const preventCtrlWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };
    const preventZoomKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')) {
        e.preventDefault();
      }
    };
    document.addEventListener('gesturestart', preventZoomGesture, { passive: false });
    document.addEventListener('gesturechange', preventZoomGesture, { passive: false });
    document.addEventListener('gestureend', preventZoomGesture, { passive: false });
    window.addEventListener('wheel', preventCtrlWheelZoom, { passive: false });
    window.addEventListener('keydown', preventZoomKey);
    return () => {
      document.removeEventListener('gesturestart', preventZoomGesture);
      document.removeEventListener('gesturechange', preventZoomGesture);
      document.removeEventListener('gestureend', preventZoomGesture);
      window.removeEventListener('wheel', preventCtrlWheelZoom);
      window.removeEventListener('keydown', preventZoomKey);
    };
  }, []);

  // Sync interior visits & CITY TOWER climb progress to authoritative player profile for badges/leaderboard
  useEffect(() => {
    if (!snapshot.interior) return;
    const buildingId = snapshot.interior.buildingId;
    const floor = snapshot.interior.currentFloor || 1;
    const isNewBuilding = buildingId !== lastSyncedBuildingRef.current;
    const isHigherTowerFloor = buildingId === 'freedom_tower' && floor > lastSyncedFloorRef.current;
    if (!isNewBuilding && !isHigherTowerFloor) return;

    lastSyncedBuildingRef.current = buildingId;
    if (buildingId === 'freedom_tower') {
      lastSyncedFloorRef.current = Math.max(lastSyncedFloorRef.current, floor);
    }

    const getToken = authUser ? authUser.getIdToken().catch(() => null) : Promise.resolve(null);
    void getToken
      .then((token) =>
        syncPlayerProgressOnServer(token, {
          visitedBuildingId: buildingId,
          towerFloor: buildingId === 'freedom_tower' ? floor : undefined,
        }),
      )
      .then(({ profile }) => {
        setPlayerProfile(profile);
        engineRef.current?.setKnowledgePoints(profile.knowledgePoints);
      })
      .catch(() => {});
  }, [authUser, snapshot.interior]);

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    customizationRef.current = snapshot.progression.customization;
  }, [snapshot.progression.customization]);

  const connectMultiplayerRoom = useCallback(async (joinCode: string, explicitDisplayName?: string) => {
    const code = joinCode.trim().toUpperCase() || 'OPEN_WORLD';
    const user = authUserRef.current;
    const token = user ? await user.getIdToken() : null;
    if (token) {
      setAuthIdToken(token);
    }

    let preferredTransport: 'firestore' | 'ws' = code === 'OPEN_WORLD' ? 'ws' : 'firestore';
    if (code !== 'OPEN_WORLD') {
      const resolvedName =
        explicitDisplayName !== undefined ? explicitDisplayName : getSavedGuestDisplayName();
      const checkRes = await checkJoinSession(token, code, resolvedName);
      preferredTransport = checkRes.transport;
    }

    setSessionError(null);
    wsClientRef.current?.disconnect();
    wsClientRef.current = null;

    const callbacks: LiveRoomTransportCallbacks = {
      onJoined: (joinedPlayerId, snap) => {
        selfPlayerIdRef.current = joinedPlayerId;
        setSelfPlayerId(joinedPlayerId);
        setActiveSession(snap);
        setGroups(snap.groups || []);
        setChatMessages(snap.recentChat || []);
        setChallengeState(snap.challengeState || null);
        setSessionError(null);
        engineRef.current?.setMultiplayerPlayers(joinedPlayerId, snap.players);
        snap.elevators?.forEach((el) => engineRef.current?.applyRemoteElevatorState(el));
      },
      onSessionState: (snap) => {
        setActiveSession(snap);
        if (snap.groups) setGroups(snap.groups);
        if (snap.challengeState) setChallengeState(snap.challengeState);
        engineRef.current?.setMultiplayerPlayers(selfPlayerIdRef.current, snap.players);
        snap.elevators?.forEach((el) => engineRef.current?.applyRemoteElevatorState(el));
      },
      onPlayerDelta: (msg) => {
        if (msg.player.playerId !== selfPlayerIdRef.current) {
          engineRef.current?.upsertRemotePlayer(msg.player);
        }
      },
      onPlayerLeft: (msg) => {
        engineRef.current?.removeRemotePlayer(msg.playerId);
      },
      onElevatorState: (msg) => {
        engineRef.current?.applyRemoteElevatorState(msg.elevator);
      },
      onChatMessage: (message) => {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message].slice(-80);
        });
      },
      onEmoteEvent: (evt) => {
        if (
          evt.targetPlayerId === selfPlayerIdRef.current &&
          evt.fromPlayerId !== selfPlayerIdRef.current
        ) {
          engineRef.current?.triggerEmote(evt.emote);
        }
      },
      onGroupsState: (nextGroups) => {
        setGroups(nextGroups);
      },
      onChallengeState: (nextState) => {
        setChallengeState(nextState);
      },
      onConnectionChange: (state) => {
        setConnectionState(state);
      },
      onError: (codeErr, message) => {
        setSessionError(message);
        if (codeErr === 'SESSION_ENDED' || codeErr === 'DUPLICATE_LOGIN' || codeErr === 'SESSION_FULL') {
          setActiveSession(null);
          setGroups([]);
          setChallengeState(null);
          engineRef.current?.clearRemotePlayers();
        }
      },
    };

    if (preferredTransport === 'firestore') {
      const cloudClient = new FirestoreLiveRoomClient(
        customizationRef.current,
        callbacks,
        () => (explicitDisplayName !== undefined ? explicitDisplayName : getSavedGuestDisplayName()),
        () => getTabMultiplayerGuestId(),
      );
      wsClientRef.current = cloudClient;
      await cloudClient.connect(code, customizationRef.current);
      return;
    }

    const wsClient = new MultiplayerWsClient(
      async () => (authUserRef.current ? authUserRef.current.getIdToken() : null),
      customizationRef.current,
      callbacks,
      () => (explicitDisplayName !== undefined ? explicitDisplayName : getSavedGuestDisplayName()),
    );
    wsClientRef.current = wsClient;
    try {
      await wsClient.connect(code, customizationRef.current);
    } catch (wsErr) {
      if (code === 'OPEN_WORLD') {
        wsClient.disconnect();
        const cloudFallback = new FirestoreLiveRoomClient(
          customizationRef.current,
          callbacks,
          () => (explicitDisplayName !== undefined ? explicitDisplayName : getSavedGuestDisplayName()),
          () => getTabMultiplayerGuestId(),
        );
        wsClientRef.current = cloudFallback;
        await cloudFallback.connect('OPEN_WORLD', customizationRef.current);
        return;
      }
      throw wsErr;
    }
  }, []);

  // Automatically connect players to live shared Open-World City multiplayer on play
  // and cleanly upgrade/reset socket identity if Google auth state changes
  useEffect(() => {
    if (phase !== 'playing') return;

    if (!wsClientRef.current) {
      void connectMultiplayerRoom('OPEN_WORLD').catch(() => {
        // Auto-connect retries cleanly when server is reachable
      });
      return;
    }

    if (activeSession) {
      const signedInUid = authUser?.uid || null;
      const matchesIdentity = signedInUid
        ? selfPlayerId === signedInUid
        : Boolean(selfPlayerId && selfPlayerId.startsWith('guest:'));
      if (!matchesIdentity) {
        void connectMultiplayerRoom(activeSession.session.joinCode).catch(() => {});
      }
    }
  }, [authUser, phase, activeSession, selfPlayerId, connectMultiplayerRoom]);

  // Real-time player transform/activity sync loop (~14 Hz) while connected to Open World or Classroom Session
  useEffect(() => {
    if (!activeSession || connectionState !== 'connected' || phase !== 'playing') {
      return;
    }
    const timer = window.setInterval(() => {
      const engine = engineRef.current;
      const ws = wsClientRef.current;
      if (!engine || !ws) return;
      ws.sendPlayerUpdate(engine.getLocalMultiplayerState());
    }, 70);
    return () => window.clearInterval(timer);
  }, [activeSession, connectionState, phase]);

  const hydrateSignedInSession = useCallback(async (user: User) => {
    const token = await user.getIdToken();
    setAuthUser(user);
    setAuthIdToken(token);
    const profile = await fetchAuthProfile(token).catch(
      (): AuthUserProfile => ({
        uid: user.uid,
        email: user.email || '',
        emailVerified: user.emailVerified,
        displayName: user.displayName || user.email?.split('@')[0] || 'Player',
        photoURL: user.photoURL || '',
        role: 'student',
      }),
    );
    setAuthProfile(profile);
    if (user.emailVerified) {
      void syncUserProfileToFirestore(user, profile.role).catch(() => {});
    }
    const [publicState, accountRes] = await Promise.all([
      fetchPublicQuizState(token).catch(() => null),
      fetchPlayerProfile(token).catch(() => null),
    ]);
    if (publicState) {
      engineRef.current?.applyPublicQuestionDatabase(
        publicState.database,
        publicState.progress,
      );
      setPublicTeacherConfig(publicState.database.teacherConfig);
      setShopCatalog(
        getEffectiveShopCatalog(publicState.database.teacherConfig.shopItemOverrides),
      );
    }
    if (accountRes?.profile) {
      setPlayerProfile(accountRes.profile);
      engineRef.current?.setKnowledgePoints(accountRes.profile.knowledgePoints);
      engineRef.current?.applySyncedCustomization(accountRes.profile.customization);
    }
  }, []);

  // Email Sign-In / Sign-Out Handlers
  const handleSignInEmail = useCallback(
    async (email: string, password: string) => {
      setAuthLoading(true);
      try {
        const user = await signInWithEmailPassword(email, password);
        await hydrateSignedInSession(user);
      } finally {
        setAuthLoading(false);
      }
    },
    [hydrateSignedInSession],
  );

  const handleRegisterEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setAuthLoading(true);
      try {
        const user = await registerWithEmailPassword(email, password, displayName);
        await hydrateSignedInSession(user);
      } finally {
        setAuthLoading(false);
      }
    },
    [hydrateSignedInSession],
  );

  const handleResetPassword = useCallback(async (email: string) => {
    setAuthLoading(true);
    try {
      await sendFirebasePasswordReset(email);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleResendVerification = useCallback(async () => {
    await resendVerificationEmail();
  }, []);

  const handleSignOut = useCallback(async () => {
    wsClientRef.current?.disconnect();
    wsClientRef.current = null;
    selfPlayerIdRef.current = null;
    setSelfPlayerId(null);
    setPlayerProfile(null);
    setActiveSession(null);
    setGroups([]);
    setChatMessages([]);
    setChallengeState(null);
    setConnectionState('disconnected');
    engineRef.current?.clearRemotePlayers();
    engineRef.current?.setKnowledgePoints(0);
    await signOutFirebase();
  }, []);

  // Join / Create / Leave Multiplayer PIN Session
  const handleJoinSession = useCallback(
    async (joinCode: string, explicitName?: string) => {
      let resolvedName: string | undefined;
      if (explicitName !== undefined) {
        resolvedName = saveGuestDisplayName(explicitName);
        setGuestDisplayName(resolvedName);
      }
      await connectMultiplayerRoom(joinCode, resolvedName);
    },
    [connectMultiplayerRoom],
  );

  const handleCreatePinRoom = useCallback(
    async (customPin?: string, explicitName?: string): Promise<string> => {
      let resolvedName = guestDisplayName;
      if (explicitName !== undefined) {
        resolvedName = saveGuestDisplayName(explicitName);
        setGuestDisplayName(resolvedName);
      }
      const user = authUserRef.current;
      const token = user ? await user.getIdToken() : null;
      const { snapshot: created } = await createQuickPinRoom({
        idToken: token,
        customPin,
        hostName: user?.displayName || resolvedName || undefined,
      });
      await connectMultiplayerRoom(created.session.joinCode, resolvedName);
      return created.session.joinCode;
    },
    [connectMultiplayerRoom, guestDisplayName],
  );

  const handleUpdateGuestName = useCallback(
    async (nextName: string) => {
      const saved = saveGuestDisplayName(nextName);
      setGuestDisplayName(saved);
      if (!authUserRef.current && (wsClientRef.current || phase === 'playing')) {
        const targetCode = activeSession?.session.joinCode || 'OPEN_WORLD';
        await connectMultiplayerRoom(targetCode, saved);
      }
    },
    [activeSession, connectMultiplayerRoom, phase],
  );

  const handleLeaveSession = useCallback(() => {
    wsClientRef.current?.disconnect();
    wsClientRef.current = null;
    selfPlayerIdRef.current = null;
    setSelfPlayerId(null);
    setActiveSession(null);
    setGroups([]);
    setChatMessages([]);
    setChallengeState(null);
    setSessionError(null);
    setConnectionState('disconnected');
    engineRef.current?.clearRemotePlayers();
    if (phase === 'playing') {
      void connectMultiplayerRoom('OPEN_WORLD').catch(() => {});
    }
  }, [connectMultiplayerRoom, phase]);

  // Gameplay & Modal Callbacks
  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleNewGame = useCallback(() => {
    engineRef.current?.newGame();
    setSavedExists(hasSavedGame());
  }, []);

  const handleContinueSaved = useCallback(() => {
    engineRef.current?.loadGame();
    setSavedExists(hasSavedGame());
  }, []);

  const handleSaveGame = useCallback(() => {
    const ok = engineRef.current?.saveGame(false);
    if (ok) {
      setSavedExists(true);
    }
  }, []);

  const handlePause = useCallback(() => {
    setModal('none');
    engineRef.current?.pauseGame();
  }, [setModal]);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleMainMenu = useCallback(() => {
    setModal('none');
    engineRef.current?.returnToMenu();
    setSavedExists(hasSavedGame());
  }, [setModal]);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleToggleMusic = useCallback(() => {
    engineRef.current?.setMusicEnabled(!snapshot.settings.musicEnabled);
  }, [snapshot.settings.musicEnabled]);

  const handleSetGraphicsQuality = useCallback((quality: GraphicsQuality) => {
    engineRef.current?.setGraphicsQuality(quality);
  }, []);

  const handleCycleTimeOfDay = useCallback(() => {
    engineRef.current?.cycleTimeOfDay();
  }, []);

  const handleCycleWeather = useCallback(() => {
    engineRef.current?.cycleWeather();
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const handleMissionAction = useCallback(() => {
    engineRef.current?.triggerMissionAction();
  }, []);

  const handleTriggerEmote = useCallback((emote: EmoteKind) => {
    engineRef.current?.triggerEmote(emote);
  }, []);

  const handleToggleSit = useCallback(() => {
    engineRef.current?.toggleSit();
  }, []);

  const handleOpenElevatorPanel = useCallback(() => {
    engineRef.current?.openElevatorPanel();
  }, []);

  const handleSelectElevatorFloor = useCallback(
    (floorNumber: number) => {
      if (elevatorPanelState?.elevatorId === 'ug_mall_express_30') {
        engineRef.current?.selectMallElevatorFloor(-floorNumber);
        setModal('none');
        return;
      }
      engineRef.current?.selectElevatorFloorFromUi(floorNumber);
      setModal('none');
    },
    [elevatorPanelState?.elevatorId, setModal],
  );

  const handleOpenPhotoMode = useCallback(() => {
    setModal('photo');
  }, [setModal]);

  const handlePatchPhotoState = useCallback((patch: Partial<PhotoModeState>) => {
    engineRef.current?.updatePhotoModeState(patch);
  }, []);

  const handleCapturePhoto = useCallback(() => {
    const url = engineRef.current?.capturePhotoSnapshot() ?? null;
    if (url) {
      setPhotoCapturedUrl(url);
    }
  }, []);

  const handleClosePhotoMode = useCallback(() => {
    setPhotoCapturedUrl(null);
    engineRef.current?.exitPhotoMode();
    setModal('none');
  }, [setModal]);

  const handleSelectFlightDestination = useCallback(
    (destCityId: CityId) => {
      setFlightOrigin(null);
      setActiveModal('none');
      engineRef.current?.flyToCity(destCityId);
    },
    [],
  );

  const handleSendNpcMessage = useCallback(
    async (text: string) => {
      if (!activeNpcChat || npcChatSending) return;
      const npcSnapshot = activeNpcChat;
      const npcId = npcSnapshot.npcId;
      const prevHistory = npcHistories[npcId] || [];
      const playerMsg: NpcChatMessage = {
        role: 'player',
        text,
        timestamp: Date.now(),
      };
      const nextHistory = [...prevHistory, playerMsg];
      setNpcHistories((prev) => ({
        ...prev,
        [npcId]: nextHistory,
      }));
      setNpcChatSending(true);
      setNpcChatError(null);

      try {
        const res = await sendNpcChatMessage({
          npc: npcSnapshot,
          history: prevHistory,
          playerMessage: text,
        });
        const npcMsg: NpcChatMessage = {
          role: 'npc',
          text: res.reply,
          thought: res.internalThought,
          timestamp: Date.now(),
        };
        setNpcHistories((prev) => ({
          ...prev,
          [npcId]: [...(prev[npcId] || nextHistory), npcMsg].slice(-24),
        }));
        if (res.followUpPrompts.length > 0) {
          setNpcPromptsByNpc((prev) => ({
            ...prev,
            [npcId]: res.followUpPrompts.slice(0, 3),
          }));
        }
        setActiveNpcChat((prev) =>
          prev && prev.npcId === npcId
            ? {
                ...prev,
                currentThought: res.internalThought || prev.currentThought,
                mood: res.mood || prev.mood,
                currentGoal: res.nextGoal || prev.currentGoal,
              }
            : prev,
        );
        engineRef.current?.applyNpcMindOutcome(npcId, {
          internalThought: res.internalThought,
          mood: res.mood,
          nextGoal: res.nextGoal,
        });
        engineRef.current?.recordDailyProgress('npc_qa', 1);
        const token = authUser ? await authUser.getIdToken().catch(() => null) : null;
        void syncDailyMissionsToServer(token, {
          clientState: engineRef.current?.getDailyMissionsState(),
        }).catch(() => {});
      } catch (err) {
        setNpcChatError(err instanceof Error ? err.message : 'Gagal berkomunikasi dengan NPC.');
      } finally {
        setNpcChatSending(false);
      }
    },
    [activeNpcChat, authUser, npcChatSending, npcHistories],
  );

  const handleTriggerNpcAutonomousThink = useCallback(async () => {
    if (!activeNpcChat || npcChatThinking || npcChatSending) return;
    const npcSnapshot = activeNpcChat;
    const npcId = npcSnapshot.npcId;
    setNpcChatThinking(true);
    setNpcChatError(null);
    try {
      const res = await requestNpcAutonomousThought({
        npc: npcSnapshot,
        languageHint: 'id',
      });
      setActiveNpcChat((prev) =>
        prev && prev.npcId === npcId
          ? {
              ...prev,
              currentThought: res.internalThought || prev.currentThought,
              mood: res.mood || prev.mood,
              currentGoal: res.nextGoal || prev.currentGoal,
            }
          : prev,
      );
      if (res.spontaneousRemark) {
        setNpcHistories((prev) => ({
          ...prev,
          [npcId]: [
            ...(prev[npcId] || []),
            {
              role: 'npc' as const,
              text: res.spontaneousRemark,
              thought: res.internalThought,
              timestamp: Date.now(),
            },
          ].slice(-24),
        }));
      }
      engineRef.current?.applyNpcMindOutcome(npcId, {
        internalThought: res.internalThought,
        mood: res.mood,
        nextGoal: res.nextGoal,
      });
    } catch (err) {
      setNpcChatError(err instanceof Error ? err.message : 'Gagal memicu pikiran mandiri NPC.');
    } finally {
      setNpcChatThinking(false);
    }
  }, [activeNpcChat, npcChatThinking, npcChatSending]);

  const handleMobileMove = useCallback((x: number, y: number) => {
    engineRef.current?.setMobileMove(x, y);
  }, []);

  const handleMobileSprint = useCallback((active: boolean) => {
    engineRef.current?.setMobileSprint(active);
  }, []);

  const handleMobileJump = useCallback((held: boolean) => {
    engineRef.current?.triggerMobileJump(held);
  }, []);

  const handleMobileDive = useCallback((held: boolean) => {
    engineRef.current?.triggerMobileDive(held);
  }, []);

  const handleMobileDrivingInput = useCallback(
    (field: keyof DrivingInputState, held: boolean) => {
      engineRef.current?.setMobileDrivingInput(field, held);
    },
    [],
  );

  const handleBuyOrSelectVehicle = useCallback(
    (kind: VehicleKind) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (snapshot.progression.ownedVehicles.includes(kind)) {
        engine.selectOwnedVehicle(kind);
      } else {
        engine.buyOrSelectVehicle(kind);
      }
      setSavedExists(hasSavedGame());
    },
    [snapshot.progression.ownedVehicles],
  );

  const handleSelectPaint = useCallback((kind: VehicleKind, color: number) => {
    engineRef.current?.setVehiclePaint(kind, color);
    setSavedExists(hasSavedGame());
  }, []);

  const handleBuyUpgrade = useCallback(
    (kind: VehicleKind, slot: keyof VehicleUpgradeLevels) => {
      engineRef.current?.buyVehicleUpgrade(kind, slot);
      setSavedExists(hasSavedGame());
    },
    [],
  );

  const handleDeliverVehicle = useCallback(() => {
    engineRef.current?.deliverGarageVehicle();
    setModal('none');
  }, [setModal]);

  const handleSelectOutfit = useCallback((id: OutfitId) => {
    engineRef.current?.buyOrEquipOutfit(id);
    setSavedExists(hasSavedGame());
  }, []);

  const handleSelectAccessory = useCallback((id: AccessoryId) => {
    engineRef.current?.buyOrEquipAccessory(id);
    setSavedExists(hasSavedGame());
  }, []);

  const handleChangeColors = useCallback(
    async (
      colors: Partial<
        Pick<
          CharacterCustomization,
          'skinTone' | 'hairColor' | 'jacketColor' | 'pantsColor' | 'shoeColor'
        >
      >,
    ) => {
      engineRef.current?.setCustomizationColors(colors);
      setSavedExists(hasSavedGame());
      try {
        const token = authUser ? await authUser.getIdToken().catch(() => null) : null;
        const { profile } = await updatePlayerCustomizationOnServer(token, { patch: colors });
        setPlayerProfile(profile);
        engineRef.current?.applySyncedCustomization(profile.customization);
      } catch {
        // Local preview remains active even if offline
      }
    },
    [authUser],
  );

  const handleChangeAppearance = useCallback(
    async (patch: Partial<CharacterCustomization>) => {
      engineRef.current?.setCharacterAppearance(patch);
      setSavedExists(hasSavedGame());
      try {
        const token = authUser ? await authUser.getIdToken().catch(() => null) : null;
        const { profile } = await updatePlayerCustomizationOnServer(token, { patch });
        setPlayerProfile(profile);
        engineRef.current?.applySyncedCustomization(profile.customization);
      } catch {
        // Local preview remains active even if offline
      }
    },
    [authUser],
  );

  const handlePurchaseShopItem = useCallback(
    async (itemId: string) => {
      const token = authUser ? await authUser.getIdToken().catch(() => null) : null;
      const txId = `tx_shop_${itemId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const res = await purchaseShopItemOnServer(token, {
        itemId,
        txId,
        equipImmediately: true,
      });
      setPlayerProfile(res.profile);
      engineRef.current?.setKnowledgePoints(res.profile.knowledgePoints);
      engineRef.current?.applySyncedCustomization(res.profile.customization);
      engineRef.current?.playRewardAnimation(
        res.item.rarity === 'special' || res.item.rarity === 'rare'
          ? 'rare_outfit'
          : res.item.category === 'accessories'
            ? 'accessory'
            : 'kp',
      );
      setSavedExists(hasSavedGame());
    },
    [authUser],
  );

  const handleEquipShopItem = useCallback(
    async (itemId: string) => {
      const item = shopCatalog.find((entry) => entry.id === itemId);
      if (!item) return;

      try {
        const token = authUser ? await authUser.getIdToken().catch(() => null) : null;
        const { profile } = await updatePlayerCustomizationOnServer(token, { itemId });
        setPlayerProfile(profile);
        engineRef.current?.applySyncedCustomization(profile.customization);
      } catch {
        const next = applyShopItemToCustomization(snapshot.progression.customization, item);
        engineRef.current?.applySyncedCustomization(next);
      }
      engineRef.current?.playRewardAnimation(
        item.category === 'accessories' ? 'accessory' : 'kp',
      );
      setSavedExists(hasSavedGame());
    },
    [authUser, shopCatalog, snapshot.progression.customization],
  );

  const handleSendChat = useCallback((text: string) => {
    wsClientRef.current?.sendChatMessage(text);
  }, []);

  const handleGroupAction = useCallback(
    (action: 'create' | 'join' | 'leave', groupId?: string, name?: string) => {
      wsClientRef.current?.sendGroupAction(action, groupId, name);
    },
    [],
  );

  const handleToggleMutePlayer = useCallback((targetPlayerId: string) => {
    setMutedPlayerIds((prev) =>
      prev.includes(targetPlayerId)
        ? prev.filter((id) => id !== targetPlayerId)
        : [...prev, targetPlayerId],
    );
  }, []);

  const handleReportPlayer = useCallback(
    (targetPlayerId: string, reason: string, excerpt?: string) => {
      wsClientRef.current?.sendSocialReport(targetPlayerId, reason, excerpt);
    },
    [],
  );

  const handleGreetPlayer = useCallback((targetPlayerId: string, emote: EmoteKind) => {
    engineRef.current?.triggerEmote(emote);
    wsClientRef.current?.sendSocialEmote(targetPlayerId, emote);
  }, []);

  const handleUpdateQuestionDatabase = useCallback(
    async (nextDb: QuestionDatabase) => {
      setTeacherDatabase(nextDb);
      setPublicTeacherConfig(nextDb.teacherConfig);
      setShopCatalog(getEffectiveShopCatalog(nextDb.teacherConfig.shopItemOverrides));
      engineRef.current?.updateQuestionDatabase(nextDb);
      if (!teacherToken) return;
      const res = await saveTeacherDatabase(null, teacherToken, nextDb);
      setTeacherDatabase(res.database);
      setPublicTeacherConfig(res.database.teacherConfig);
      setShopCatalog(getEffectiveShopCatalog(res.database.teacherConfig.shopItemOverrides));
      engineRef.current?.updateQuestionDatabase(res.database);
      void syncTeacherDatabaseToFirestore(res.database).catch(() => {});
    },
    [teacherToken],
  );

  const handleResetQuestionBank = useCallback(async (): Promise<QuestionDatabase> => {
    if (!teacherToken) {
      const seed = createSeedQuestionDatabase();
      setTeacherDatabase(seed);
      setPublicTeacherConfig(seed.teacherConfig);
      setShopCatalog(getEffectiveShopCatalog(seed.teacherConfig.shopItemOverrides));
      engineRef.current?.updateQuestionDatabase(seed);
      return seed;
    }
    const res = await resetTeacherDatabase(null, teacherToken);
    setTeacherDatabase(res.database);
    setPublicTeacherConfig(res.database.teacherConfig);
    setShopCatalog(getEffectiveShopCatalog(res.database.teacherConfig.shopItemOverrides));
    engineRef.current?.updateQuestionDatabase(res.database);
    void syncTeacherDatabaseToFirestore(res.database).catch(() => {});
    return res.database;
  }, [teacherToken]);

  const handleSubmitQuizAnswer = useCallback(
    async (questionId: string, selectedAnswer: AnswerKey): Promise<PlayerSubmissionOutcome> => {
      const freshIdToken = authUser ? await authUser.getIdToken() : null;
      const txId = `tx_quiz_${questionId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const { outcome, progress, profile } = await submitQuizAnswerToServer({
        idToken: freshIdToken,
        questionId,
        selectedAnswer,
        sessionId: activeSession?.session.id || null,
        txId,
      });
      if (profile) {
        setPlayerProfile(profile);
        engineRef.current?.setKnowledgePoints(profile.knowledgePoints);
      } else if (outcome.isCorrect) {
        engineRef.current?.setKnowledgePoints(progress.earnedPoints);
      }
      engineRef.current?.applyServerQuizOutcome(progress, outcome);
      engineRef.current?.recordDailyProgress('quiz_answer', 1);
      void syncDailyMissionsToServer(freshIdToken, {
        clientState: engineRef.current?.getDailyMissionsState(),
      }).catch(() => {});
      wsClientRef.current?.syncQuizScore?.(
        progress.completedQuestionIds.length,
        progress.earnedPoints,
      );
      setSavedExists(hasSavedGame());
      return outcome;
    },
    [authUser, activeSession],
  );

  const handleClaimDailyMission = useCallback(
    async (missionId: string) => {
      if (claimingDailyMissionId) return;
      setClaimingDailyMissionId(missionId);
      const clientDailyState = engineRef.current?.getDailyMissionsState();
      const targetItem = clientDailyState?.items.find((i) => i.id === missionId);
      const title = targetItem?.title || 'Misi Harian';
      try {
        const freshIdToken = authUser ? await authUser.getIdToken() : null;
        const res = await claimDailyMissionOnServer(freshIdToken, {
          missionId,
          clientState: clientDailyState,
          displayName: guestDisplayName,
        });
        if (res.profile) {
          setPlayerProfile(res.profile);
        }
        engineRef.current?.creditDailyRewardFromServer(
          res.dailyMissions,
          res.kpEarned,
          res.cashEarned,
          title,
          res.profile ? res.profile.knowledgePoints : res.progress.earnedPoints,
        );
        setSavedExists(hasSavedGame());
      } catch {
        engineRef.current?.claimDailyMissionLocal(missionId);
        setSavedExists(hasSavedGame());
      } finally {
        setClaimingDailyMissionId(null);
      }
    },
    [authUser, claimingDailyMissionId, guestDisplayName],
  );

  const isOverlayOpen =
    activeModal === 'teacher' || activeModal === 'pin' || activeModal === 'session';

  const selfGroupId = useMemo(
    () =>
      selfPlayerId
        ? groups.find((g) => g.memberPlayerIds.includes(selfPlayerId))?.id || null
        : null,
    [groups, selfPlayerId],
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-slate-950">
      <OfflineIndicator />
      {/* Isolated WebGL mount container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="w-full h-full"
        style={
          activeModal === 'photo' && photoState.filter !== 'natural'
            ? { filter: getPhotoFilterCss(photoState.filter) }
            : undefined
        }
      />

      {contextError && (
        <div
          role="alert"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92vw] px-4 py-3 rounded-xl bg-slate-900/95 border border-amber-400/45 text-xs text-white shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-slate-200 leading-relaxed">{contextError}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEngineRetryKey((v) => v + 1)}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 transition-colors"
            >
              Coba Lagi
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 rounded-lg border border-white/20 bg-slate-800 text-white font-semibold hover:bg-slate-700 transition-colors"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      )}

      {phase === 'title' && !isOverlayOpen && (
        <TitleOverlay
          muted={muted}
          musicEnabled={snapshot.settings.musicEnabled}
          hasSavedGame={savedExists}
          authUser={authUser}
          activeSession={activeSession}
          onStart={savedExists ? handleNewGame : handleStart}
          onContinueSaved={handleContinueSaved}
          onOpenSessionModal={() => setModal('session')}
          onSecretTeacherTrigger={() => void openSecretTeacherAccess()}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
        />
      )}

      {phase === 'playing' && activeModal === 'none' && (
        <GameHud
          snapshot={snapshot}
          muted={muted}
          musicEnabled={snapshot.settings.musicEnabled}
          activeSession={activeSession}
          connectionState={connectionState}
          selfGroupId={selfGroupId}
          showGroupMarkers={publicTeacherConfig.socialConfig?.groupMinimapMarkers ?? true}
          claimingDailyMissionId={claimingDailyMissionId}
          onClaimDailyMission={(missionId) => void handleClaimDailyMission(missionId)}
          onPause={handlePause}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onCycleTimeOfDay={handleCycleTimeOfDay}
          onCycleWeather={handleCycleWeather}
          onOpenPhotoMode={handleOpenPhotoMode}
          onOpenGarage={() => setModal('garage')}
          onOpenCustomize={() => setModal('customize')}
          onOpenShop={() => setModal('shop')}
          onOpenEmotes={() => setModal('emotes')}
          onOpenSocial={() => setModal('social')}
          onOpenSessionModal={() => setModal('session')}
          onOpenWorldMap={() => setModal('world_map')}
          onInteract={handleInteract}
          onMissionAction={handleMissionAction}
          onTriggerEmote={handleTriggerEmote}
          onToggleSit={handleToggleSit}
          onOpenElevatorPanel={handleOpenElevatorPanel}
          onJumpTrainStation={(stationId) => engineRef.current?.jumpTrainToStation(stationId)}
          onDisembarkTrain={() => engineRef.current?.disembarkActiveTrain()}
          onMobileMove={handleMobileMove}
          onMobileSprint={handleMobileSprint}
          onMobileJump={handleMobileJump}
          onMobileDive={handleMobileDive}
          onMobileDrivingInput={handleMobileDrivingInput}
        />
      )}

      {phase === 'playing' && activeModal === 'photo' && (
        <PhotoModeOverlay
          photoState={photoState}
          capturedDataUrl={photoCapturedUrl}
          onPatch={handlePatchPhotoState}
          onCapture={handleCapturePhoto}
          onClearCapture={() => setPhotoCapturedUrl(null)}
          onClose={handleClosePhotoMode}
        />
      )}

      {phase === 'playing' && activeModal === 'garage' && (
        <GarageModal
          money={snapshot.money}
          progression={snapshot.progression}
          challenges={snapshot.challenges}
          onClose={() => setModal('none')}
          onBuyOrSelectVehicle={handleBuyOrSelectVehicle}
          onSelectPaint={handleSelectPaint}
          onBuyUpgrade={handleBuyUpgrade}
          onDeliverVehicle={handleDeliverVehicle}
        />
      )}

      {phase === 'playing' && activeModal === 'customize' && (
        <CustomizeModal
          money={snapshot.money}
          knowledgePoints={
            playerProfile ? playerProfile.knowledgePoints : (snapshot.knowledgePoints ?? snapshot.quizPoints)
          }
          customization={snapshot.progression.customization}
          onClose={() => setModal('none')}
          onOpenRewardShop={() => setModal('shop')}
          onSelectOutfit={handleSelectOutfit}
          onSelectAccessory={handleSelectAccessory}
          onChangeColors={(colors) => void handleChangeColors(colors)}
          onChangeAppearance={(patch) => void handleChangeAppearance(patch)}
        />
      )}

      {phase === 'playing' && activeModal === 'shop' && (
        <RewardShop3DModal
          knowledgePoints={
            playerProfile ? playerProfile.knowledgePoints : (snapshot.knowledgePoints ?? snapshot.quizPoints)
          }
          lifetimeKpEarned={
            playerProfile ? playerProfile.lifetimeKpEarned : (snapshot.knowledgePoints ?? snapshot.quizPoints)
          }
          ownedItemIds={
            playerProfile
              ? playerProfile.ownedItemIds
              : snapshot.progression.customization.ownedItemIds || STARTER_OWNED_ITEM_IDS
          }
          unlockedBadges={playerProfile ? playerProfile.unlockedBadges : []}
          customization={snapshot.progression.customization}
          catalogItems={shopCatalog}
          authSignedIn={Boolean(authUser)}
          transactions={playerProfile ? playerProfile.recentTransactions : []}
          onClose={() => setModal('none')}
          onOpenAuth={() => setModal('session')}
          onPurchaseItem={handlePurchaseShopItem}
          onEquipItem={handleEquipShopItem}
          onChangeColors={handleChangeColors}
        />
      )}

      {phase === 'playing' && activeModal === 'emotes' && (
        <EmoteWheelModal
          animState={snapshot.animState}
          isSitting={snapshot.isSitting}
          nearbyPlayers={snapshot.nearbyPlayers || []}
          emoteWheelEnabled={publicTeacherConfig.socialConfig?.emoteWheelEnabled ?? true}
          onTriggerEmote={handleTriggerEmote}
          onToggleSit={handleToggleSit}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'social' && (
        <SocialChallengeDrawer
          activeSession={activeSession}
          selfPlayerId={selfPlayerId}
          nearbyPlayers={snapshot.nearbyPlayers || []}
          socialConfig={publicTeacherConfig.socialConfig || DEFAULT_SOCIAL_CONFIG}
          chatMessages={chatMessages}
          groups={groups}
          challengeState={challengeState}
          mutedPlayerIds={mutedPlayerIdSet}
          onSendChat={handleSendChat}
          onGroupAction={handleGroupAction}
          onToggleMute={handleToggleMutePlayer}
          onReportPlayer={handleReportPlayer}
          onGreetPlayer={handleGreetPlayer}
          onOpenSessionModal={() => setModal('session')}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'quiz' && activeQuizChallenge && (
        <PlayerQuizModal
          challenge={activeQuizChallenge}
          onSubmitAnswer={handleSubmitQuizAnswer}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'elevator' && elevatorPanelState && (
        <ElevatorModal
          buildingName={elevatorPanelState.buildingName}
          currentFloor={
            snapshot.interior?.elevatorFloor ?? elevatorPanelState.currentFloor
          }
          targetFloor={elevatorPanelState.targetFloor}
          moving={snapshot.interior?.elevatorMoving ?? elevatorPanelState.moving}
          doorState={snapshot.interior?.elevatorDoorState}
          holdSeconds={snapshot.interior?.elevatorHoldSeconds}
          sensorActive={snapshot.interior?.elevatorSensorActive}
          floors={elevatorPanelState.floors}
          onSelectFloor={handleSelectElevatorFloor}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'flight' && flightOrigin && (
        <FlightDepartureModal
          originAirportId={flightOrigin.originAirportId}
          originAirportName={flightOrigin.originAirportName}
          originAirportCode={flightOrigin.originAirportCode}
          originCityId={flightOrigin.originCityId}
          originCityName={flightOrigin.originCityName}
          onSelectDestination={handleSelectFlightDestination}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'npc_chat' && activeNpcChat && (
        <NpcChatModal
          npc={activeNpcChat}
          messages={npcHistories[activeNpcChat.npcId] || []}
          suggestedPrompts={npcPromptsByNpc[activeNpcChat.npcId] || []}
          aiStatus={npcAiStatus}
          isSending={npcChatSending}
          isThinking={npcChatThinking}
          errorMessage={npcChatError}
          onSendMessage={(text) => void handleSendNpcMessage(text)}
          onTriggerAutonomousThink={() => void handleTriggerNpcAutonomousThink()}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'billboard' && activeBillboard && (
        <BillboardModal
          spec={activeBillboard.spec}
          entry={activeBillboard.entry}
          onApply={(billboardId, patch) => {
            engineRef.current?.updateBillboardEntry(billboardId, patch);
          }}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'world_map' && (
        <WorldAtlasModal
          snapshot={snapshot}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'historical_exhibit' && activeHistoricalStation && (
        <HistoricalExhibitModal
          station={activeHistoricalStation}
          visitedIds={visitedHistoricalIds}
          onSelectStation={(nextStation) => {
            setActiveHistoricalStation(nextStation);
            setVisitedHistoricalIds((prev) =>
              prev.includes(nextStation.id) ? prev : [...prev, nextStation.id],
            );
          }}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'bible_story' && activeBibleStory && (
        <BibleStoryModal
          story={activeBibleStory}
          onSelectStory={(nextStory) => setActiveBibleStory(nextStory)}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'playing' && activeModal === 'bible_archive' && activeBibleArchive && (
        <BibleArchiveModal
          exhibit={activeBibleArchive}
          onSelectExhibit={(nextExhibit) => setActiveBibleArchive(nextExhibit)}
          onClose={() => setModal('none')}
        />
      )}

      {activeModal === 'session' && (
        <StudentSessionModal
          authUser={authUser}
          authProfile={authProfile}
          authLoading={authLoading}
          activeSession={activeSession}
          connectionState={connectionState}
          sessionError={sessionError}
          guestDisplayName={guestDisplayName}
          explorationObjectives={snapshot.explorationObjectives}
          onSignInEmail={handleSignInEmail}
          onRegisterEmail={handleRegisterEmail}
          onResetPassword={handleResetPassword}
          onResendVerification={handleResendVerification}
          onSignOut={handleSignOut}
          onUpdateGuestName={handleUpdateGuestName}
          onJoinSession={handleJoinSession}
          onCreatePinRoom={handleCreatePinRoom}
          onLeaveSession={handleLeaveSession}
          onOpenTeacherMode={() => void openSecretTeacherAccess()}
          onClose={() => setModal('none')}
        />
      )}

      {activeModal === 'pin' && (
        <TeacherPinGateModal
          onVerified={(tok, exp) => void handlePinVerified(tok, exp)}
          onClose={() => setModal('none')}
        />
      )}

      {activeModal === 'teacher' && teacherToken && teacherDatabase && (
        <TeacherDashboardModal
          idToken={authIdToken}
          teacherToken={teacherToken}
          teacherEmail={authProfile?.email || authUser?.email || 'Akses Kode Guru'}
          database={teacherDatabase}
          onUpdateDatabase={handleUpdateQuestionDatabase}
          onResetToDefaults={handleResetQuestionBank}
          onLockTeacherMode={handleLockTeacherMode}
          onClose={() => setModal('none')}
        />
      )}

      {phase === 'paused' && !isOverlayOpen && (
        <PauseModal
          snapshot={snapshot}
          muted={muted}
          musicEnabled={snapshot.settings.musicEnabled}
          hasSaved={savedExists}
          activeSession={activeSession}
          onResume={handleResume}
          onSaveGame={handleSaveGame}
          onLoadGame={handleContinueSaved}
          onNewGame={handleNewGame}
          onMainMenu={handleMainMenu}
          onOpenSessionModal={() => setModal('session')}
          onSecretTeacherTrigger={() => void openSecretTeacherAccess()}
          onToggleMute={handleToggleMute}
          onToggleMusic={handleToggleMusic}
          onSetGraphicsQuality={handleSetGraphicsQuality}
        />
      )}

      {snapshot.transitionFade > 0.01 && (
        <div
          data-testid="transition-fade"
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-slate-950 pointer-events-none"
          style={{ opacity: snapshot.transitionFade }}
        />
      )}
    </main>
  );
}
