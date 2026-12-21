import * as THREE from 'three';
import { ProceduralAudio } from './audio';
import {
  createCharacterAnimRuntime,
  stepCharacterAnimRuntime,
  triggerCharacterAction,
  type CharacterAnimRuntime,
  type CharacterAnimState,
  type EmoteKind,
} from './characterAnimator';
import {
  applyArticulatedPoseToRig,
  applyCharacterCustomization,
  createCharacterRig,
  createNpcRig,
  createPlayerNameplateRig,
  animateCharacterRig,
  animateNpcRig,
  type CharacterRig,
  type NpcRig,
  type PlayerNameplateRig,
} from './characterMesh';
import { buildCityScene, type BuiltCity } from './cityBuilder';
import { normalizeCharacterCustomization } from './rewardShopCatalog';
import {
  applyOfflineCityWork,
  CITY_CONSTRUCTION_SITES,
  createInitialCityConstructionState,
  getSiteSummaryList,
  normalizeCityConstructionState,
  stepCityConstruction,
  summarizeConstructionForAi,
  type CityConstructionState,
} from './cityConstructionSystem';
import {
  createCityConstructionWorldRig,
  type CityConstructionWorldRig,
} from './constructionMesh';
import {
  buildBillboardNetwork,
  findNearestBillboard,
  loadBillboardStore,
  saveBillboardStore,
  setBillboardEntry,
  type BillboardCustomEntry,
  type BillboardStoreMap,
  type BuiltBillboardNetwork,
  type CityBillboardSpec,
} from './billboardSystem';
import { buildMarineLifeSystem, type BuiltMarineLife } from './marineLifeSystem';
import { buildZooPark, type BuiltZooPark } from './zooSystem';
import {
  claimDailyMissionReward,
  createDailyMissionsState,
  mergeDailyMissionsState,
  normalizeDailyMissionsState,
  recordDailyMissionProgress,
  summarizeDailyMissionsForAi,
  syncDailyMissionsCycle,
  type DailyMissionKind,
  type DailyMissionsState,
} from './dailyMissions';
import {
  addWantedHeat,
  createInitialMissionRuntime,
  findNearestMissionStart,
  getMissionDefinition,
  MISSION_DEFINITIONS,
  setWantedLevel,
  startMission,
  stepMissionAndWanted,
  type MissionRuntimeState,
} from './missionSystem';
import {
  applyElevatorDoorSensor,
  callElevatorToFloor,
  canExitElevatorCabin,
  createElevatorRuntimeState,
  formatFloorCode,
  formatFloorLabel,
  isPointInElevatorCabin,
  selectElevatorFloor,
  stepElevatorRuntime,
  type ElevatorRuntimeState,
  type ElevatorSensorEntity,
} from './elevatorSystem';
import {
  createInitialExplorationTracker,
  evaluateExplorationObjectives,
  recordVisitedBuilding,
  type ExplorationTrackerState,
} from './explorationObjectives';
import {
  createInterpolatedAvatar,
  shouldRenderRemoteAvatar,
  stepInterpolatedAvatar,
  type InterpolatedRemoteAvatar,
} from './multiplayerInterpolation';
import type {
  ElevatorSyncPayload,
  PlayerMovementState,
  RemotePlayerState,
} from './multiplayerTypes';
import { assignNpcPersona, findNearestTalkableNpc } from './npcMind';
import {
  createInitialNpcs,
  createInteriorNpcs,
  NPC_RADIUS,
  resolveVehiclesVsNpcsCollision,
  stepInteriorNpcs,
  stepNpcs,
} from './npcSystem';
import {
  createEmptyInput,
  createInitialPlayerState,
  dampValue,
  PLAYER_RADIUS,
  resolvePlayerVsNpcs,
  shortestAngleDelta,
  stepPlayerPhysics,
} from './playerPhysics';
import {
  cloneProgression,
  createDefaultSettings,
  createInitialProgressionState,
  evaluateChallenges,
  getChallengeStatuses,
  getUpgradedVehicleSpec,
  purchaseOrEquipAccessory,
  purchaseOrEquipOutfit,
  purchaseVehicle,
  purchaseVehicleUpgrade,
  recordVisitedDistrict,
  selectGarageVehicle,
  STARTING_CASH,
} from './progressionSystem';
import {
  clearSavedGame,
  loadGameFromStorage,
  saveGameToStorage,
} from './saveSystem';
import {
  findNearestHistoricalStation,
  type HistoricalStationSpec,
} from './sacredRomanIslands';
import {
  computeStableCameraFov,
  shouldApplyRendererResize,
  type CameraFovMode,
} from './viewportUtils';
import {
  buildInteriorScene,
  type BuiltInterior,
} from './interiorBuilder';
import { createInteriorBlueprintForEntrance } from './interiorData';
import {
  areInteriorFloorsAdjacentOrSame,
  createInteriorDoorStates,
  findInteriorRooftopEntrySpawn,
  findNearestExteriorEntrance,
  findNearestInteriorInteractable,
  findNearestSittableProp,
  findSafeOutdoorExitPos,
  getInteriorFloorAndCeilingAt,
  raycastInteriorCamera,
  stepInteriorDoors,
  stepInteriorPlayerPhysics,
  type FloorCeilingInfo,
  type SittableSpot,
} from './interiorSystem';
import {
  findNearestExteriorLadder,
  findNearestRooftopInteriorDoor,
  findRooftopAt,
  stepLadderClimb,
} from './rooftopSystem';
import { createAircraftAssetLibrary } from './aircraftMesh';
import {
  buildSkyLifeVisuals,
  createSkyLifeState,
  stepSkyLifeState,
  type SkyLifeState,
  type SkyLifeSystemRig,
} from './skyLifeSystem';
import {
  toPlayerQuestion,
  toPublicQuestionDatabase,
} from './questionBank';
import {
  createInteriorKioskPlacements,
  createOutdoorKioskPlacements,
  findNearestQuizKiosk,
  getActiveQuestions,
} from './questionPlacement';
import { createLocalQuestionRepository } from './questionRepository';
import type {
  PlayerQuestionChallenge,
  PlayerQuizProgress,
  PlayerSubmissionOutcome,
  PublicQuestionDatabase,
  QuestionDatabase,
  QuizKioskPlacement,
} from './questionTypes';
import { createQuizKioskRig, type QuizKioskRig } from './quizKioskMesh';
import { createCityTextures, type CityTextures } from './textures';
import {
  computeEffectiveAtmosphere,
  formatTimeWeatherLabel,
  nextTimeOfDay,
  nextWeather,
  stepWeatherCycle,
  WEATHER_PRESETS,
} from './timeOfDay';
import { stepTrafficAndPolice } from './trafficSystem';
import {
  createInitialTrains,
  evaluateRailLinePose,
  findNearestBoardableTrain,
  findNearestStationEntrance,
  getRoadTunnelGroundAt,
  getStationStopDistance,
  getTransitZoneAt,
  isInsideDrySubterraneanSpace,
  MRT_TRACK_Y,
  RAIL_LINES,
  RAIL_STATIONS,
  stepTrains,
  type RailTrainState,
} from './transitNetwork';
import { buildTransitWorld, type TransitWorldRig } from './transitMesh';
import {
  findNearestMallTransitPortal,
  getMallFloorY,
  getMallZoneForFloor,
  UNDERGROUND_MALL_BOUNDS,
  UNDERGROUND_MALL_ELEVATOR_LOBBY,
  UNDERGROUND_MALL_FLOORS,
  UNDERGROUND_MALL_FLOOR_COUNT,
} from './undergroundMall';
import {
  findNearestUndergroundPortal,
  GEO_SURFACE_PORTAL_PLAZA,
  UNDERGROUND_CITY_BOUNDS,
} from './undergroundCity';
import {
  buildUndergroundCityMeshes,
  type UndergroundCityRig,
} from './undergroundCityMesh';
import {
  findNearestRocketOrShuttle,
  KOSMODROM_PAD_BOUNDS,
  SPACE_CITY_BOUNDS,
} from './spaceCity';
import {
  buildSpaceCityMeshes,
  type SpaceCityRig,
} from './spaceCityMesh';
import {
  AQUA_SUB_DOCK_PORTAL,
  AQUA_SURFACE_PORTAL_PLAZA,
  findNearestUnderwaterPortal,
  UNDERWATER_CITY_BOUNDS,
} from './underwaterCity';
import {
  buildUnderwaterCityMeshes,
  type UnderwaterCityRig,
} from './underwaterCityMesh';
import {
  EARTH_CORE_HARMONY_TOWER,
  EARTH_CORE_NUSANTARA_BOUNDS,
  findNearestBaliCavePortal,
} from './baliEarthCore';
import {
  buildBaliEarthCoreMeshes,
  type BaliEarthCoreRig,
} from './baliEarthCoreMesh';
import {
  findNearestBibleStory,
  findNearestSolomonPortal,
  isInsideSolomonTemple,
  SOLOMON_TEMPLE_BOUNDS,
  type BibleStorySpec,
} from './solomonTemple';
import {
  buildSolomonTempleRig,
  type SolomonTempleRig,
} from './solomonTempleMesh';
import {
  BIBLE_ARCHIVE_BOUNDS,
  findNearestBibleArchiveExhibit,
  findNearestBibleArchivePortal,
  findNearestBiblicalNpc,
  isInsideBibleArchive,
  type BibleArchiveExhibitSpec,
} from './bibleArchive';
import {
  buildBibleArchiveRig,
  type BibleArchiveRig,
} from './bibleArchiveMesh';
import type {
  AccessoryId,
  AirportSpec,
  BuildingEntranceSpec,
  CharacterCustomization,
  CityId,
  DrivingInputState,
  ExteriorLadderSpec,
  GamePhase,
  GameSettings,
  GaragePortalSpec,
  GraphicsQuality,
  HudSnapshot,
  InputState,
  InteriorBlueprint,
  InteriorDoorState,
  InteriorElevatorFloor,
  NpcChatOpenPayload,
  NpcGoal,
  NpcMood,
  NpcState,
  OutfitId,
  PhotoModeState,
  PlayerControlMode,
  PlayerState,
  ProgressionState,
  RooftopSpec,
  SaveGameData,
  TimeOfDayPhase,
  VehicleKind,
  VehicleState,
  VehicleUpgradeLevels,
  WeatherPhase,
} from './types';
import { createInitialVehicles, VEHICLE_SPECS } from './vehicleData';
import {
  animateVehicleRig,
  createVehicleRig,
  setVehiclePaintColor,
  type VehicleRig,
} from './vehicleMesh';
import {
  computeVehicleSeatWorldPos,
  createEmptyDrivingInput,
  findNearestGaragePortal,
  findNearestInteractableVehicle,
  findSafeInteriorVehicleExitPos,
  findSafeVehicleExitPos,
  getHelicopterSurfaceHeightAt,
  resolveVehiclesPairwise,
  stepInteriorVehiclePhysics,
  stepPlayerVehiclePhysics,
  VEHICLE_INTERACT_RANGE,
} from './vehiclePhysics';
import {
  CITY_LAYOUT,
  findNearestOffRoadParkingPos,
  getCityAt,
  getDistrictAt,
  getGroundHeightAt,
  getWaterInfoAt,
  raycastCameraCollision,
  resolveCircleAABBCollision,
  WATER_SURFACE_Y,
} from './worldData';

import {
  createResilientWebGLRenderer,
  detectSoftwareGlFromRenderer,
} from './webglSupport';

export interface EngineCallbacks {
  onSnapshot: (snap: HudSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onMuteChange: (muted: boolean) => void;
  onContextError?: (message: string) => void;
  onOpenQuiz?: (challenge: PlayerQuestionChallenge) => void;
  onOpenElevator?: (params: {
    buildingName: string;
    elevatorId: string;
    currentFloor: number;
    targetFloor: number | null;
    moving: boolean;
    floors: InteriorElevatorFloor[];
  }) => void;
  onElevatorAction?: (action: {
    buildingId: string;
    elevatorId: string;
    action: 'call' | 'select';
    floor: number;
  }) => void;
  onOpenRewardShop?: () => void;
  onOpenFlightModal?: (params: {
    originAirportId: string;
    originAirportName: string;
    originAirportCode: string;
    originCityId: CityId;
    originCityName: string;
  }) => void;
  onTriggerSocialEmote?: (targetPlayerId: string, emote: EmoteKind) => void;
  onPhotoModeChange?: (state: PhotoModeState) => void;
  onOpenNpcChat?: (payload: NpcChatOpenPayload) => void;
  onOpenBillboard?: (payload: { spec: CityBillboardSpec; entry: BillboardCustomEntry }) => void;
  onOpenHistoricalExhibit?: (station: HistoricalStationSpec) => void;
  onOpenBibleStory?: (story: BibleStorySpec) => void;
  onOpenBibleArchive?: (exhibit: BibleArchiveExhibitSpec) => void;
}

const _tmpColor = new THREE.Color();

function createOutdoorEnvScene(): { scene: THREE.Scene; dispose: () => void } {
  const envScene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x9cd3ff, side: THREE.BackSide });
  geos.push(skyGeo);
  mats.push(skyMat);
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const horizonGeo = new THREE.CylinderGeometry(18, 18, 6, 24, 1, true);
  const horizonMat = new THREE.MeshBasicMaterial({ color: 0xe6f2ff, side: THREE.BackSide });
  geos.push(horizonGeo);
  mats.push(horizonMat);
  const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
  horizonMesh.position.y = 0.5;
  envScene.add(horizonMesh);

  const groundGeo = new THREE.CircleGeometry(18, 24);
  const groundMat = new THREE.MeshBasicMaterial({ color: 0x5c5b57 });
  geos.push(groundGeo);
  mats.push(groundMat);
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -3.0;
  envScene.add(groundMesh);

  const sunDiscGeo = new THREE.SphereGeometry(3.4, 16, 12);
  const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
  geos.push(sunDiscGeo);
  mats.push(sunDiscMat);
  const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
  sunDisc.position.set(8, 13, 6);
  envScene.add(sunDisc);

  const bounceGeo = new THREE.SphereGeometry(4.5, 12, 10);
  const bounceMat = new THREE.MeshBasicMaterial({ color: 0x7cb8eb });
  geos.push(bounceGeo);
  mats.push(bounceMat);
  const bounce = new THREE.Mesh(bounceGeo, bounceMat);
  bounce.position.set(-10, 8, -8);
  envScene.add(bounce);

  return {
    scene: envScene,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

interface MissionBeaconMesh {
  missionId: string;
  group: THREE.Group;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
}

interface PooledParticle {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export class UrbanWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private builtCity: BuiltCity;
  private isSoftwareGl: boolean;
  private audio = new ProceduralAudio();
  private textures!: CityTextures;
  private contactShadowTex!: THREE.Texture;

  // Stage 5: Building Interiors & Door Transitions
  private activeEntrance: BuildingEntranceSpec | null = null;
  private activeBlueprint: InteriorBlueprint | null = null;
  private activeBuiltInterior: BuiltInterior | null = null;
  private activeInteriorDoors: InteriorDoorState[] = [];
  private activeElevatorState: ElevatorRuntimeState | null = null;
  private lastLocalElevatorCommandAt = 0;
  private currentInteriorFloor = 1;
  private prevInteriorFloor = 1;
  private activeGaragePortal: GaragePortalSpec | null = null;
  private outdoorReturnState: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    cameraYaw: number;
    cameraPitch: number;
  } | null = null;
  private buildingTransition: {
    kind: 'enter' | 'exit';
    timer: number;
    swapped: boolean;
    entrance?: BuildingEntranceSpec;
    targetFloor?: number;
    rooftopTarget?: { x: number; y: number; z: number; yaw: number };
    undergroundTarget?: { x: number; y: number; z: number; yaw: number };
    garagePortal?: GaragePortalSpec;
    garageDrivenVehicle?: VehicleState;
  } | null = null;
  private transitionFade = 0;

  private activeLadder: ExteriorLadderSpec | null = null;
  private lastLadderClimbSpeed = 0;
  private activeRooftop: RooftopSpec | null = null;
  private skyLifeState!: SkyLifeState;
  private skyLifeRig!: SkyLifeSystemRig;

  private playerState: PlayerState;
  private playerRig: ReturnType<typeof createCharacterRig>;
  private playerAnimRuntime: CharacterAnimRuntime = createCharacterAnimRuntime();
  private activeSitSpot: SittableSpot | null = null;
  private prevPlayerYaw = 0;
  private prevPlayerY = 0;
  private prevTurnDeltaYaw = 0;
  private prevOnStairs = false;
  private explorationTracker: ExplorationTrackerState = createInitialExplorationTracker();
  private npcs: NpcState[];
  private npcRigs: NpcRig[] = [];
  private interiorNpcs: NpcState[] = [];
  private interiorNpcRigs: NpcRig[] = [];

  private vehicles: VehicleState[] = [];
  private vehicleRigs: VehicleRig[] = [];
  private activeVehicleId: string | null = null;
  private transitRig!: TransitWorldRig;
  private trains: RailTrainState[] = [];
  private activeTransitTrainId: string | null = null;
  private playerMode: PlayerControlMode = 'on_foot';
  private transitionTimer = 0;
  private transitionDuration = 0.24;
  private transitionStartPos = { x: 0, y: 0, z: 0, yaw: 0 };
  private transitionEndPos = { x: 0, y: 0, z: 0, yaw: 0 };

  // Intercity Airplane Travel Sequence
  private flightJetGroup!: THREE.Group;
  private flightJetProps: THREE.Object3D[] = [];
  private flightSequence: {
    originCityName: string;
    destCityId: CityId;
    destCityName: string;
    destAirportName: string;
    destAirportCode: string;
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    arrivalSpawnX: number;
    arrivalSpawnZ: number;
    arrivalSpawnYaw: number;
    timer: number;
    duration: number;
  } | null = null;

  private missionRuntime: MissionRuntimeState = createInitialMissionRuntime();
  private missionBeacons: MissionBeaconMesh[] = [];
  private activeObjectiveBeacon: { group: THREE.Group; ring: THREE.Mesh; beam: THREE.Mesh };

  // Stage 4: Progression, Economy, Settings, Pooled Particles & Preview Camera
  private progression: ProgressionState = createInitialProgressionState();
  private knowledgePoints = 0;
  private settings: GameSettings = createDefaultSettings();
  private previewMode:
    | 'none'
    | 'customize'
    | 'garage'
    | 'teacher'
    | 'quiz'
    | 'session'
    | 'pin'
    | 'elevator'
    | 'shop'
    | 'flight'
    | 'emotes'
    | 'social'
    | 'photo'
    | 'npc_chat'
    | 'billboard'
    | 'world_map'
    | 'historical_exhibit'
    | 'bible_story'
    | 'bible_archive' = 'none';
  private activeTalkingNpcId: string | null = null;
  private photoState: PhotoModeState = {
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
  private activityToast: string | null = null;
  private activityToastTimer = 0;
  private lastSavedAt: number | null = null;
  private lastMilestoneDistance = 0;
  private prevWantedLevel = 0;
  private timeSinceDamage = 10;
  private particlePool: PooledParticle[] = [];

  // Daily Missions & Autonomous NPC City Construction
  private constructionWorldRig!: CityConstructionWorldRig;
  private billboardRig!: BuiltBillboardNetwork;
  private billboardStore: BillboardStoreMap = loadBillboardStore();
  private zooParkRig!: BuiltZooPark;
  private marineLifeRig!: BuiltMarineLife;
  private undergroundCityRig!: UndergroundCityRig;
  private underwaterCityRig!: UnderwaterCityRig;
  private baliEarthCoreRig!: BaliEarthCoreRig;
  private solomonTempleRig!: SolomonTempleRig;
  private bibleArchiveRig!: BibleArchiveRig;
  private spaceCityRig!: SpaceCityRig;
  private currentRealm: 'surface' | 'underground' | 'underwater' | 'space' | 'earth_core' | 'solomon_temple' | 'bible_archive' = 'surface';
  private normalCameraFar = 1650;
  private rocketSequence: {
    mode: 'launch_to_space' | 'return_to_earth';
    startY: number;
    endY: number;
    timer: number;
    duration: number;
  } | null = null;
  private cityConstructionState: CityConstructionState = createInitialCityConstructionState();
  private cityConstructionTimer = 0;
  private dailyMissionsState: DailyMissionsState = createDailyMissionsState();
  private offlineConstructionSummary: string | null = null;
  private dailyCycleCheckTimer = 0;
  private visitedDailyBuildingIds = new Set<string>();
  private visitedDailyConstructionSites = new Set<string>();
  private lastDailyTravelDistance = 0;

  // Educational Question Bank & 3D Quiz Kiosks (sanitized, never holds answer keys)
  private questionRepo = createLocalQuestionRepository();
  private questionDb: PublicQuestionDatabase;
  private quizProgress: PlayerQuizProgress;
  private outdoorKiosks: QuizKioskPlacement[] = [];
  private outdoorKioskRigs: QuizKioskRig[] = [];
  private interiorKiosks: QuizKioskPlacement[] = [];
  private interiorKioskRigs: QuizKioskRig[] = [];

  // Real-Time Multiplayer 3D Remote Avatars
  private selfMultiplayerId: string | null = null;
  private remoteAvatars = new Map<
    string,
    {
      state: InterpolatedRemoteAvatar;
      rig: CharacterRig;
      animRuntime: CharacterAnimRuntime;
      nameplate: PlayerNameplateRig;
      lastAvatarSig: string;
    }
  >();

  private input: InputState = createEmptyInput();
  private drivingInput: DrivingInputState = createEmptyDrivingInput();
  private phase: GamePhase = 'title';
  private timeOfDay: TimeOfDayPhase = 'siang';
  private weather: WeatherPhase = 'sunny';
  private weatherCycleTimer = 0;
  private weatherRainStrength = 0;
  private weatherMistStrength = 0;
  private weatherEffectsGroup!: THREE.Group;
  private rainLineSegments!: THREE.LineSegments;
  private rainPositions!: Float32Array;
  private rainMat!: THREE.LineBasicMaterial;
  private rainSplashes: Array<{
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    localX: number;
    localY: number;
    localZ: number;
  }> = [];
  private rainSplashMat!: THREE.MeshBasicMaterial;
  private mistPlanes: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    baseOffsetX: number;
    baseOffsetZ: number;
    baseY: number;
    speed: number;
    phase: number;
  }> = [];
  private sunOffset = new THREE.Vector3(52, 86, 42);

  // Camera follow smoothing vectors (zero-GC pre-allocated)
  private camPos = new THREE.Vector3(0, 4, 22);
  private camTarget = new THREE.Vector3(0, 1.5, 16);
  private camInitialized = false;
  private drivingCamOrbitYaw = 0;
  private manualOrbitCooldown = 0;
  private cameraTrauma = 0;

  private titleElapsed = 0;
  private worldElapsed = 0;
  private lastTickTime = 0;
  private lastHudPushTime = 0;
  private lastDistrictId = '';
  private frameId = 0;
  private isDisposed = false;

  // Pointer & touch camera state
  private isMouseDragging = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private pointerLocked = false;
  private skipNextLockedMove = false;
  private cameraTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;

  private disposeCallbacks: Array<() => void> = [];
  private resizeObserver: ResizeObserver | null = null;
  private lastViewportWidth = 0;
  private lastViewportHeight = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks, autostart: boolean) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(container.clientWidth || window.innerWidth || 320, 240);
    const height = Math.max(container.clientHeight || window.innerHeight || 240, 240);
    this.lastViewportWidth = width;
    this.lastViewportHeight = height;

    const rendererResult = createResilientWebGLRenderer(
      (opts) => new THREE.WebGLRenderer(opts),
    );
    this.renderer = rendererResult.renderer;
    this.isSoftwareGl = detectSoftwareGlFromRenderer(this.renderer);

    const maxDpr = rendererResult.usedFallback ? 1.25 : 2.0;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 0.55 : Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute('aria-label', 'Urban Life 3D City Viewport');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd7e9f6);
    this.scene.fog = new THREE.FogExp2(0xd7e9f6, 0.0021);

    this.camera = new THREE.PerspectiveCamera(
      computeStableCameraFov(width, height, 'exterior'),
      width / height,
      0.15,
      this.isSoftwareGl ? 240 : 1650,
    );

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const outdoorEnv = createOutdoorEnvScene();
    const envTex = pmremGenerator.fromScene(outdoorEnv.scene, 0.04).texture;
    this.scene.environment = envTex;
    outdoorEnv.dispose();
    pmremGenerator.dispose();
    this.disposeCallbacks.push(() => envTex.dispose());

    this.hemiLight = new THREE.HemisphereLight(0x9bc8eb, 0x5e564a, 0.8);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3dc, 2.05);
    this.sunLight.position.set(52, 86, 42);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 210;
    const shadowBound = 46;
    this.sunLight.shadow.camera.left = -shadowBound;
    this.sunLight.shadow.camera.right = shadowBound;
    this.sunLight.shadow.camera.top = shadowBound;
    this.sunLight.shadow.camera.bottom = -shadowBound;
    this.sunLight.shadow.bias = -0.0003;
    this.sunLight.shadow.normalBias = 0.015;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Cool sky opposite fill / rim light for sculpted depth on faces, clothes, and facades
    this.fillLight = new THREE.DirectionalLight(0x9ecbff, 0.36);
    this.fillLight.position.set(-48, 38, -42);
    this.fillLight.castShadow = false;
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);

    const maxAniso = this.isSoftwareGl ? 1 : this.renderer.capabilities.getMaxAnisotropy();
    const textures = createCityTextures(maxAniso);
    this.textures = textures;
    this.contactShadowTex = textures.contactShadowMap;
    this.builtCity = buildCityScene(CITY_LAYOUT, textures, !this.isSoftwareGl);
    this.scene.add(this.builtCity.group);

    this.createWeatherEffects();

    this.skyLifeState = createSkyLifeState();
    this.skyLifeRig = buildSkyLifeVisuals(this.skyLifeState, maxAniso);
    this.scene.add(this.skyLifeRig.group);

    this.constructionWorldRig = createCityConstructionWorldRig();
    this.scene.add(this.constructionWorldRig.group);
    this.billboardRig = buildBillboardNetwork(this.billboardStore, !this.isSoftwareGl);
    this.scene.add(this.billboardRig.group);
    this.zooParkRig = buildZooPark(!this.isSoftwareGl);
    this.scene.add(this.zooParkRig.group);
    this.marineLifeRig = buildMarineLifeSystem();
    this.scene.add(this.marineLifeRig.group);
    this.undergroundCityRig = buildUndergroundCityMeshes(textures, !this.isSoftwareGl);
    this.scene.add(this.undergroundCityRig.surfaceGroup);
    this.scene.add(this.undergroundCityRig.cavernGroup);
    this.underwaterCityRig = buildUnderwaterCityMeshes(textures, !this.isSoftwareGl);
    this.scene.add(this.underwaterCityRig.surfaceGroup);
    this.scene.add(this.underwaterCityRig.domeCityGroup);
    const earthCoreGeos: THREE.BufferGeometry[] = [];
    const earthCoreMats: THREE.Material[] = [];
    this.baliEarthCoreRig = buildBaliEarthCoreMeshes(
      (g) => {
        earthCoreGeos.push(g);
        return g;
      },
      (m) => {
        earthCoreMats.push(m);
        return m;
      },
    );
    this.scene.add(this.baliEarthCoreRig.surfaceGroup);
    this.scene.add(this.baliEarthCoreRig.cavernGroup);
    this.solomonTempleRig = buildSolomonTempleRig(
      (g) => {
        earthCoreGeos.push(g);
        return g;
      },
      (m) => {
        earthCoreMats.push(m);
        return m;
      },
    );
    this.scene.add(this.solomonTempleRig.group);
    this.bibleArchiveRig = buildBibleArchiveRig(
      (g) => {
        earthCoreGeos.push(g);
        return g;
      },
      (m) => {
        earthCoreMats.push(m);
        return m;
      },
    );
    this.scene.add(this.bibleArchiveRig.group);
    this.spaceCityRig = buildSpaceCityMeshes(textures, !this.isSoftwareGl);
    this.scene.add(this.spaceCityRig.kosmodromGroup);
    this.scene.add(this.spaceCityRig.spaceColonyGroup);
    this.scene.add(this.spaceCityRig.cosmicBackdropGroup);
    this.scene.add(this.spaceCityRig.rocketVehicle);
    this.spaceCityRig.rocketVehicle.visible = false;
    this.scene.add(this.spaceCityRig.shuttleVehicle);
    this.spaceCityRig.shuttleVehicle.visible = false;
    const bootSaved = loadGameFromStorage();
    if (bootSaved?.dailyMissions) {
      this.dailyMissionsState = normalizeDailyMissionsState(bootSaved.dailyMissions, Date.now());
    }
    if (bootSaved?.cityConstruction) {
      const normalizedCons = normalizeCityConstructionState(bootSaved.cityConstruction, Date.now());
      const offlineRes = applyOfflineCityWork(normalizedCons, Date.now());
      this.cityConstructionState = offlineRes.state;
      this.offlineConstructionSummary = null;
    }
    this.constructionWorldRig.update(this.cityConstructionState, 0, undefined, undefined, true);

    // Intercity Player Flight Jetliner (visible during active city-to-city flight)
    const flightJetLib = createAircraftAssetLibrary(maxAniso);
    const flightJetRig = flightJetLib.buildAircraft({
      kind: 'widebody_airliner',
      liveryIndex: 0,
      includeLandingGear: true,
      includeContactShadow: false,
      castShadow: !this.isSoftwareGl,
      scale: 0.96,
    });
    this.flightJetGroup = flightJetRig.root;
    this.flightJetProps = flightJetRig.propellers;
    this.flightJetGroup.visible = false;
    this.scene.add(this.flightJetGroup);
    this.disposeCallbacks.push(() => {
      flightJetLib.dispose();
    });

    this.playerRig = createCharacterRig(textures.contactShadowMap, !this.isSoftwareGl, {
      fabricBumpMap: textures.fabricBumpMap,
      leatherBumpMap: textures.leatherBumpMap,
    });
    applyCharacterCustomization(this.playerRig, this.progression.customization);
    this.scene.add(this.playerRig.root);

    // Spawn autonomous sidewalk NPCs across all 4 districts
    this.npcs = createInitialNpcs(CITY_LAYOUT);
    for (const npc of this.npcs) {
      const npcRig = createNpcRig(npc.variant, textures.contactShadowMap, !this.isSoftwareGl);
      animateNpcRig(npcRig, npc, 0);
      this.scene.add(npcRig.root);
      this.npcRigs.push(npcRig);
    }

    // Spawn driveable vehicles, civilian traffic & police cruisers
    this.vehicles = createInitialVehicles(CITY_LAYOUT);
    for (const v of this.vehicles) {
      const vRig = createVehicleRig(v, textures.contactShadowMap, !this.isSoftwareGl);
      animateVehicleRig(vRig, v, 0, false);
      this.scene.add(vRig.root);
      this.vehicleRigs.push(vRig);
    }

    // Build underground road tunnels, MRT subway tubes/stations, LRT viaducts, Kereta Api tracks/tunnels & live trains
    this.transitRig = buildTransitWorld(CITY_LAYOUT, !this.isSoftwareGl);
    this.scene.add(this.transitRig.group);
    this.trains = createInitialTrains();
    this.transitRig.updateTrains(this.trains, 0);

    // Pre-allocate pooled impact/dust particles (zero runtime allocation)
    const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let i = 0; i < 24; i++) {
      const pm = new THREE.Mesh(particleGeo, particleMat);
      pm.visible = false;
      this.scene.add(pm);
      this.particlePool.push({
        mesh: pm,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
      });
    }
    this.disposeCallbacks.push(() => {
      particleGeo.dispose();
      particleMat.dispose();
    });

    // Create 3D Mission Start Beacons + Active Objective Beacon
    const beaconMats: THREE.Material[] = [];
    const beaconGeos: THREE.BufferGeometry[] = [];
    const ringGeo = new THREE.RingGeometry(1.4, 2.05, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const beamGeo = new THREE.CylinderGeometry(0.55, 0.9, 14, 16, 1, true);
    beaconGeos.push(ringGeo, beamGeo);

    for (const def of MISSION_DEFINITIONS) {
      const g = new THREE.Group();
      const gy = getGroundHeightAt(def.startX, def.startZ, CITY_LAYOUT);
      g.position.set(def.startX, gy + 0.04, def.startZ);

      const ringMat = new THREE.MeshBasicMaterial({
        color: def.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const beamMat = new THREE.MeshBasicMaterial({
        color: def.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      beaconMats.push(ringMat, beamMat);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 7.0;
      g.add(ring, beam);
      this.scene.add(g);
      this.missionBeacons.push({ missionId: def.id, group: g, ring, beam });
    }

    const activeGroup = new THREE.Group();
    const activeRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const activeBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    beaconMats.push(activeRingMat, activeBeamMat);

    const activeRingGeo = new THREE.RingGeometry(2.3, 3.2, 32);
    activeRingGeo.rotateX(-Math.PI / 2);
    const activeBeamGeo = new THREE.CylinderGeometry(0.95, 1.4, 26, 18, 1, true);
    beaconGeos.push(activeRingGeo, activeBeamGeo);

    const activeRing = new THREE.Mesh(activeRingGeo, activeRingMat);
    const activeBeam = new THREE.Mesh(activeBeamGeo, activeBeamMat);
    activeBeam.position.y = 13.0;
    activeGroup.add(activeRing, activeBeam);
    activeGroup.visible = false;
    this.scene.add(activeGroup);
    this.activeObjectiveBeacon = { group: activeGroup, ring: activeRing, beam: activeBeam };

    this.questionDb = toPublicQuestionDatabase(this.questionRepo.loadDatabase());
    this.quizProgress = this.questionRepo.loadPlayerProgress();
    this.rebuildOutdoorQuizKiosks();

    this.disposeCallbacks.push(() => {
      this.cleanupInterior();
      this.clearRemotePlayers();
      this.disposeKioskRigs(this.outdoorKioskRigs);
      textures.dispose();
      this.builtCity.dispose();
      this.transitRig.dispose();
      this.skyLifeRig.dispose();
      this.constructionWorldRig.dispose();
      this.billboardRig.dispose();
      this.zooParkRig.dispose();
      this.marineLifeRig.dispose();
      this.undergroundCityRig.dispose();
      this.underwaterCityRig.dispose();
      this.baliEarthCoreRig.dispose();
      this.solomonTempleRig.dispose();
      this.bibleArchiveRig.dispose();
      earthCoreGeos.forEach((g) => g.dispose());
      earthCoreMats.forEach((m) => m.dispose());
      this.spaceCityRig.dispose();
      this.playerRig.dispose();
      this.npcRigs.forEach((nr) => nr.dispose());
      this.vehicleRigs.forEach((vr) => vr.dispose());
      beaconGeos.forEach((g) => g.dispose());
      beaconMats.forEach((m) => m.dispose());
    });

    this.playerState = createInitialPlayerState(CITY_LAYOUT);
    this.missionRuntime.money = STARTING_CASH;
    animateCharacterRig(this.playerRig, this.playerState, 0, 0);
    this.applyTimeOfDayImmediate(this.timeOfDay);
    this.applyGraphicsQualitySettings(this.settings.graphicsQuality);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.setupListeners();
    this.setPhase(autostart ? 'playing' : 'title', true);
    if (autostart) {
      const params =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const enterId = params?.get('enter');
      const floorParam = Number(params?.get('floor'));
      const initialFloor =
        Number.isFinite(floorParam) && floorParam >= -30 && floorParam <= 45 && floorParam !== 0
          ? Math.floor(floorParam)
          : undefined;
      const spawnPreset = params?.get('spawn');
      const cityParam = params?.get('city');
      const enterTarget = enterId
        ? CITY_LAYOUT.entrances.find((e) => e.buildingId === enterId)
        : undefined;
      const citySpawns: Record<string, { x: number; z: number; yaw: number; pitch?: number }> = {
        liberty_metro: { x: 17.5, z: 29.8, yaw: -Math.PI * 0.5, pitch: 0.08 },
        emerald_bay: { x: 237.0, z: 34.0, yaw: Math.PI * 0.5, pitch: 0.08 },
        aero_highland: { x: -13.0, z: -260.0, yaw: 0, pitch: 0.06 },
        golden_horizon: { x: -56.2, z: 260.0, yaw: Math.PI, pitch: 0.06 },
        jayakarta: { x: -305.0, z: 3.5, yaw: 0, pitch: -0.08 },
        mataram_heritage: { x: 305.0, z: -258.5, yaw: 0, pitch: -0.02 },
        dewata_bali: { x: 305.0, z: 303.5, yaw: 0, pitch: 0.0 },
        minang_raya: { x: -21.0, z: 562.0, yaw: 0, pitch: 0.0 },
      };
      const targetCitySpawn = cityParam ? citySpawns[cityParam] : undefined;
      if (enterTarget) {
        this.swapToInterior(enterTarget, initialFloor);
      } else if (targetCitySpawn) {
        this.playerState.x = targetCitySpawn.x;
        this.playerState.z = targetCitySpawn.z;
        this.playerState.y = getGroundHeightAt(targetCitySpawn.x, targetCitySpawn.z, CITY_LAYOUT);
        this.playerState.yaw = targetCitySpawn.yaw;
        this.playerState.cameraYaw = targetCitySpawn.yaw;
        this.playerState.cameraPitch = targetCitySpawn.pitch ?? 0.18;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'coast') {
        this.playerState.x = 112.0;
        this.playerState.z = 42.0;
        this.playerState.y = getGroundHeightAt(112.0, 42.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = 0.24;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'tunnel') {
        this.playerState.x = 46.5;
        this.playerState.z = -42.0;
        this.playerState.y = getGroundHeightAt(46.5, -42.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'tunnel_deep') {
        this.playerState.x = 128.0;
        this.playerState.z = -42.0;
        this.playerState.y = getRoadTunnelGroundAt(128.0, -42.0, -6.0).y;
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = 0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'mrt') {
        this.playerState.x = -11.0;
        this.playerState.z = -11.5;
        this.playerState.y = getGroundHeightAt(-11.0, -11.5, CITY_LAYOUT);
        this.playerState.yaw = Math.PI;
        this.playerState.cameraYaw = Math.PI;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'mrt_platform') {
        this.playerState.x = -15.8;
        this.playerState.z = -15.2;
        this.playerState.y = MRT_TRACK_Y + 0.35;
        this.playerState.yaw = -Math.PI * 0.68;
        this.playerState.cameraYaw = -Math.PI * 0.68;
        this.playerState.cameraPitch = 0.06;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'underground_mall') {
        const mallFloorParam = Number(params?.get('mallFloor'));
        const startMallFloor =
          Number.isFinite(mallFloorParam) &&
          mallFloorParam >= 1 &&
          mallFloorParam <= UNDERGROUND_MALL_FLOOR_COUNT
            ? Math.floor(mallFloorParam)
            : 1;
        this.playerState.x = startMallFloor === 1 ? 4.6 : 7.8;
        this.playerState.z = -2.2;
        this.playerState.y = getMallFloorY(startMallFloor);
        this.playerState.yaw = Math.PI * 0.5;
        this.playerState.cameraYaw = Math.PI * 0.5;
        this.playerState.cameraPitch = startMallFloor === 1 ? 0.08 : 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'lrt') {
        this.playerState.x = 7.5;
        this.playerState.z = 39.5;
        this.playerState.y = getGroundHeightAt(7.5, 39.5, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.68;
        this.playerState.cameraYaw = -Math.PI * 0.68;
        this.playerState.cameraPitch = 0.05;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'kereta') {
        this.playerState.x = -78.5;
        this.playerState.z = 54.0;
        this.playerState.y = getGroundHeightAt(-78.5, 54.0, CITY_LAYOUT);
        this.playerState.yaw = Math.PI * 0.44;
        this.playerState.cameraYaw = Math.PI * 0.44;
        this.playerState.cameraPitch = 0.05;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'harbor') {
        this.playerState.x = 87.5;
        this.playerState.z = -21.0;
        this.playerState.y = getGroundHeightAt(87.5, -21.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'airport') {
        this.playerState.x = -187.5;
        this.playerState.z = -136.4;
        this.playerState.y = getGroundHeightAt(-187.5, -136.4, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.42;
        this.playerState.cameraYaw = -Math.PI * 0.42;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'airport_lby_west') {
        this.playerState.x = -182.0;
        this.playerState.z = -133.0;
        this.playerState.y = getGroundHeightAt(-182.0, -133.0, CITY_LAYOUT);
        this.playerState.yaw = 0.72;
        this.playerState.cameraYaw = 0.72;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'airport_emb') {
        this.playerState.x = 432.0;
        this.playerState.z = -4.0;
        this.playerState.y = getGroundHeightAt(432.0, -4.0, CITY_LAYOUT);
        this.playerState.yaw = -0.92;
        this.playerState.cameraYaw = -0.92;
        this.playerState.cameraPitch = 0.15;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'zoo') {
        this.playerState.x = -121.0;
        this.playerState.z = 139.0;
        this.playerState.y = getGroundHeightAt(-121.0, 139.0, CITY_LAYOUT);
        this.playerState.yaw = Math.PI * 0.56;
        this.playerState.cameraYaw = Math.PI * 0.56;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'zoo_west') {
        this.playerState.x = -268.0;
        this.playerState.z = 139.0;
        this.playerState.y = getGroundHeightAt(-268.0, 139.0, CITY_LAYOUT);
        this.playerState.yaw = Math.PI * 0.5;
        this.playerState.cameraYaw = Math.PI * 0.5;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'zoo_animals') {
        this.playerState.x = -146.0;
        this.playerState.z = 134.8;
        this.playerState.y = getGroundHeightAt(-146.0, 134.8, CITY_LAYOUT);
        this.playerState.yaw = 0;
        this.playerState.cameraYaw = 0;
        this.playerState.cameraPitch = 0.06;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'zoo_oceanarium') {
        this.playerState.x = -189.0;
        this.playerState.z = 169.5;
        this.playerState.y = getGroundHeightAt(-189.0, 169.5, CITY_LAYOUT);
        this.playerState.yaw = Math.PI;
        this.playerState.cameraYaw = Math.PI;
        this.playerState.cameraPitch = 0.06;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'island') {
        this.playerState.x = 151.0;
        this.playerState.z = 135.0;
        this.playerState.y = getGroundHeightAt(151.0, 135.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.58;
        this.playerState.cameraYaw = -Math.PI * 0.58;
        this.playerState.cameraPitch = 0.16;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'island_landmarks') {
        this.playerState.x = 138.0;
        this.playerState.z = 140.0;
        this.playerState.y = getGroundHeightAt(138.0, 140.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.52;
        this.playerState.cameraYaw = -Math.PI * 0.52;
        this.playerState.cameraPitch = -0.16;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'bali_island') {
        const baliZone = params?.get('zone');
        let sx = 278.5;
        let sz = 495.0;
        let syaw = -Math.PI * 0.48;
        let spitch = 0.08;
        if (baliZone === 'tirta') {
          sx = 332.0;
          sz = 446.0;
          syaw = -Math.PI * 0.45;
          spitch = 0.16;
        } else if (baliZone === 'ubud') {
          sx = 391.5;
          sz = 492.0;
          syaw = -Math.PI * 0.5;
          spitch = 0.16;
        } else if (baliZone === 'kecak') {
          sx = 386.0;
          sz = 530.0;
          syaw = -Math.PI * 0.5;
          spitch = 0.16;
        } else if (baliZone === 'uluwatu') {
          sx = 382.0;
          sz = 552.0;
          syaw = Math.PI;
          spitch = 0.14;
        } else if (baliZone === 'pura') {
          sx = 315.5;
          sz = 498.5;
          syaw = -Math.PI * 0.5;
          spitch = 0.14;
        } else if (baliZone === 'waterfall') {
          sx = 364.0;
          sz = 446.0;
          syaw = -Math.PI * 0.75;
          spitch = 0.14;
        }
        this.playerState.x = sx;
        this.playerState.z = sz;
        this.playerState.y = getGroundHeightAt(sx, sz, CITY_LAYOUT);
        this.playerState.yaw = syaw;
        this.playerState.cameraYaw = syaw;
        this.playerState.cameraPitch = spitch;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'sahara_island') {
        const sZone = params?.get('zone');
        let sx = -317.0;
        let sz = 410.0;
        let syaw = Math.PI * 0.5;
        let spitch = 0.08;
        if (sZone === 'oasis') {
          sx = -362.5;
          sz = 407.0;
          syaw = Math.PI * 0.5;
          spitch = 0.14;
        } else if (sZone === 'camp') {
          sx = -357.5;
          sz = 408.0;
          syaw = -Math.PI * 0.5;
          spitch = 0.12;
        } else if (sZone === 'ruins') {
          sx = -386.0;
          sz = 385.5;
          syaw = 0;
          spitch = 0.14;
        }
        this.playerState.x = sx;
        this.playerState.z = sz;
        this.playerState.y = getGroundHeightAt(sx, sz, CITY_LAYOUT);
        this.playerState.yaw = syaw;
        this.playerState.cameraYaw = syaw;
        this.playerState.cameraPitch = spitch;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'arctic_island') {
        const aZone = params?.get('zone');
        let sx = 165.0;
        let sz = -412.5;
        let syaw = -0.16;
        let spitch = 0.18;
        if (aZone === 'igloo') {
          sx = 127.5;
          sz = -456.0;
          syaw = -Math.PI * 0.48;
          spitch = 0.16;
        } else if (aZone === 'pond') {
          sx = 176.0;
          sz = -456.0;
          syaw = -Math.PI * 0.5;
          spitch = 0.14;
        } else if (aZone === 'aurora') {
          sx = 165.0;
          sz = -426.0;
          syaw = 0;
          spitch = 0.24;
        }
        this.playerState.x = sx;
        this.playerState.z = sz;
        this.playerState.y = getGroundHeightAt(sx, sz, CITY_LAYOUT);
        this.playerState.yaw = syaw;
        this.playerState.cameraYaw = syaw;
        this.playerState.cameraPitch = spitch;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'sacred_island') {
        const srZone = params?.get('zone');
        let sx = -283.0;
        let sz = -425.0;
        let syaw = Math.PI * 0.5;
        let spitch = 0.14;
        if (srZone === 'tersorium') {
          sx = -322.8;
          sz = -392.6;
          syaw = Math.PI * 0.42;
          spitch = 0.12;
        } else if (srZone === 'golgota') {
          sx = -380.0;
          sz = -418.0;
          syaw = Math.PI * 0.5;
          spitch = 0.18;
        } else if (srZone === 'perjamuan') {
          sx = -344.0;
          sz = -424.0;
          syaw = Math.PI * 0.5;
          spitch = 0.12;
        } else if (srZone === 'betlehem') {
          sx = -309.0;
          sz = -424.0;
          syaw = Math.PI * 0.5;
          spitch = 0.12;
        } else if (srZone === 'galilea') {
          sx = -331.0;
          sz = -444.0;
          syaw = Math.PI * 0.25;
          spitch = 0.16;
        } else if (srZone === 'zaitun') {
          sx = -364.0;
          sz = -443.0;
          syaw = Math.PI * 0.25;
          spitch = 0.14;
        } else if (srZone === 'makam') {
          sx = -373.5;
          sz = -391.0;
          syaw = Math.PI * 0.5;
          spitch = 0.12;
        } else if (srZone === 'makam_inside') {
          sx = -385.5;
          sz = -390.6;
          syaw = Math.PI * 0.48;
          spitch = 0.08;
        } else if (srZone === 'armor') {
          sx = -354.5;
          sz = -394.6;
          syaw = Math.PI;
          spitch = 0.06;
        } else if (srZone === 'amphitheater') {
          sx = -319.5;
          sz = -434.2;
          syaw = 0.0;
          spitch = 0.1;
        }
        this.playerState.x = sx;
        this.playerState.z = sz;
        this.playerState.y = getGroundHeightAt(sx, sz, CITY_LAYOUT);
        this.playerState.yaw = syaw;
        this.playerState.cameraYaw = syaw;
        this.playerState.cameraPitch = spitch;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'solomon_temple') {
        const storyId = params?.get('story');
        const zoneId = params?.get('zone');
        if (zoneId === 'pillar') {
          this.playerState.x = -335.4;
          this.playerState.z = -431.4;
          this.playerState.yaw = Math.atan2(-8.4, 6.4);
        } else if (storyId === 'holy_of_holies') {
          this.playerState.x = -367.5;
          this.playerState.z = -425.0;
          this.playerState.yaw = Math.PI * 0.5;
        } else {
          this.playerState.x = SOLOMON_TEMPLE_BOUNDS.templeSpawnX;
          this.playerState.z = SOLOMON_TEMPLE_BOUNDS.templeSpawnZ;
          this.playerState.yaw = SOLOMON_TEMPLE_BOUNDS.templeSpawnYaw;
        }
        this.playerState.y = getGroundHeightAt(this.playerState.x, this.playerState.z, CITY_LAYOUT, -340.0);
        this.playerState.cameraYaw = this.playerState.yaw;
        this.playerState.cameraPitch = 0.06;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.syncRealmVisibility(true);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'bible_archive') {
        const view = params?.get('view');
        if (view === 'artifacts') {
          this.playerState.x = -346.5;
          this.playerState.z = -414.5;
          this.playerState.yaw = Math.PI * 0.92;
        } else {
          this.playerState.x = BIBLE_ARCHIVE_BOUNDS.archiveSpawnX;
          this.playerState.z = BIBLE_ARCHIVE_BOUNDS.archiveSpawnZ;
          this.playerState.yaw = BIBLE_ARCHIVE_BOUNDS.archiveSpawnYaw;
        }
        this.playerState.y = getGroundHeightAt(this.playerState.x, this.playerState.z, CITY_LAYOUT, BIBLE_ARCHIVE_BOUNDS.floorY);
        this.playerState.cameraYaw = this.playerState.yaw;
        this.playerState.cameraPitch = 0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.syncRealmVisibility(true);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'bali_cave') {
        this.playerState.x = EARTH_CORE_NUSANTARA_BOUNDS.surfaceSpawnX;
        this.playerState.z = EARTH_CORE_NUSANTARA_BOUNDS.surfaceSpawnZ;
        this.playerState.y = getGroundHeightAt(
          EARTH_CORE_NUSANTARA_BOUNDS.surfaceSpawnX,
          EARTH_CORE_NUSANTARA_BOUNDS.surfaceSpawnZ,
          CITY_LAYOUT,
        );
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = -0.04;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'earth_core') {
        this.playerState.x = EARTH_CORE_NUSANTARA_BOUNDS.spawnX;
        this.playerState.y = EARTH_CORE_NUSANTARA_BOUNDS.spawnY;
        this.playerState.z = EARTH_CORE_NUSANTARA_BOUNDS.spawnZ;
        this.playerState.yaw = EARTH_CORE_NUSANTARA_BOUNDS.spawnYaw;
        this.playerState.cameraYaw = EARTH_CORE_NUSANTARA_BOUNDS.spawnYaw;
        this.playerState.cameraPitch = 0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'earth_core_tower') {
        const floorParam = Number.parseInt(params?.get('floor') ?? '', 10);
        const harmonyEnt = CITY_LAYOUT.entrances.find((e) => e.buildingId === 'earth_core_menara_bhinneka');
        this.playerState.x = EARTH_CORE_HARMONY_TOWER.doorX;
        this.playerState.y = EARTH_CORE_HARMONY_TOWER.baseY;
        this.playerState.z = EARTH_CORE_HARMONY_TOWER.doorZ - 2.6;
        this.playerState.yaw = Math.PI;
        this.playerState.cameraYaw = Math.PI;
        this.playerState.cameraPitch = 0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
        if (harmonyEnt && Number.isInteger(floorParam) && floorParam >= 1 && floorParam <= 10) {
          this.outdoorReturnState = {
            x: EARTH_CORE_HARMONY_TOWER.doorX,
            y: EARTH_CORE_HARMONY_TOWER.baseY,
            z: EARTH_CORE_HARMONY_TOWER.doorZ - 2.6,
            yaw: Math.PI,
            cameraYaw: Math.PI,
            cameraPitch: 0.08,
          };
          this.swapToInterior(harmonyEnt, floorParam);
          const slab = this.activeBlueprint?.floorSlabs.find((s) => s.floorNumber === floorParam);
          if (slab) {
            const atElevLobby = params?.get('spot') === 'elev';
            this.playerState.x = atElevLobby ? -9.6 : 0;
            this.playerState.y = slab.y;
            this.playerState.z = atElevLobby ? -2.2 : 3.8;
            this.playerState.yaw = 0;
            this.playerState.cameraYaw = 0;
            this.playerState.cameraPitch = 0.08;
            this.camInitialized = false;
            this.snapInteriorCamera();
          }
        }
      } else if (spawnPreset === 'empty_island') {
        this.playerState.x = 143.0;
        this.playerState.z = -142.0;
        this.playerState.y = getGroundHeightAt(143.0, -142.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = -0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'billboard') {
        this.playerState.x = 9.4;
        this.playerState.z = -10.2;
        this.playerState.y = getGroundHeightAt(9.4, -10.2, CITY_LAYOUT);
        this.playerState.yaw = 2.26;
        this.playerState.cameraYaw = 2.26;
        this.playerState.cameraPitch = 0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'burj') {
        this.playerState.x = 21.0;
        this.playerState.z = -36.0;
        this.playerState.y = getGroundHeightAt(21.0, -36.0, CITY_LAYOUT);
        this.playerState.yaw = 0;
        this.playerState.cameraYaw = 0;
        this.playerState.cameraPitch = -0.20;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'ocean') {
        this.playerState.x = 123.5;
        this.playerState.z = 42.0;
        this.playerState.y = getGroundHeightAt(123.5, 42.0, CITY_LAYOUT);
        this.playerState.yaw = -Math.PI * 0.5;
        this.playerState.cameraYaw = -Math.PI * 0.5;
        this.playerState.cameraPitch = 0.16;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'garage') {
        this.playerState.x = 37.8;
        this.playerState.z = -25.0;
        this.playerState.y = getGroundHeightAt(37.8, -25.0, CITY_LAYOUT);
        this.playerState.yaw = Math.PI * 0.5;
        this.playerState.cameraYaw = Math.PI * 0.5;
        this.playerState.cameraPitch = 0.14;
        this.syncGarageVehicleInWorld(true);
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'military') {
        this.playerState.x = -357.5;
        this.playerState.z = 197.0;
        this.playerState.y = getGroundHeightAt(-357.5, 197.0, CITY_LAYOUT);
        this.playerState.yaw = -0.42;
        this.playerState.cameraYaw = -0.42;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'military_motorpool') {
        this.playerState.x = -362.0;
        this.playerState.z = 185.0;
        this.playerState.y = getGroundHeightAt(-362.0, 185.0, CITY_LAYOUT);
        this.playerState.yaw = Math.PI * 0.5;
        this.playerState.cameraYaw = Math.PI * 0.5;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'school') {
        this.playerState.x = -298.0;
        this.playerState.z = 172.0;
        this.playerState.y = getGroundHeightAt(-298.0, 172.0, CITY_LAYOUT);
        this.playerState.yaw = 0;
        this.playerState.cameraYaw = 0;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'university') {
        this.playerState.x = -298.0;
        this.playerState.z = 207.0;
        this.playerState.y = getGroundHeightAt(-298.0, 207.0, CITY_LAYOUT);
        this.playerState.yaw = 0;
        this.playerState.cameraYaw = 0;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'geo_portal') {
        this.playerState.x = GEO_SURFACE_PORTAL_PLAZA.spawnX;
        this.playerState.z = GEO_SURFACE_PORTAL_PLAZA.spawnZ;
        this.playerState.y = getGroundHeightAt(GEO_SURFACE_PORTAL_PLAZA.spawnX, GEO_SURFACE_PORTAL_PLAZA.spawnZ, CITY_LAYOUT);
        this.playerState.yaw = GEO_SURFACE_PORTAL_PLAZA.spawnYaw;
        this.playerState.cameraYaw = GEO_SURFACE_PORTAL_PLAZA.spawnYaw;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'underground_city') {
        this.playerState.x = UNDERGROUND_CITY_BOUNDS.spawnX;
        this.playerState.y = UNDERGROUND_CITY_BOUNDS.spawnY;
        this.playerState.z = UNDERGROUND_CITY_BOUNDS.spawnZ;
        this.playerState.yaw = UNDERGROUND_CITY_BOUNDS.spawnYaw;
        this.playerState.cameraYaw = UNDERGROUND_CITY_BOUNDS.spawnYaw;
        this.playerState.cameraPitch = 0.12;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'ug_lost_city') {
        this.playerState.x = 152;
        this.playerState.y = UNDERGROUND_CITY_BOUNDS.floorY;
        this.playerState.z = -12.5;
        this.playerState.yaw = Math.PI;
        this.playerState.cameraYaw = Math.PI;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'ug_tunnel') {
        this.playerState.x = 68;
        this.playerState.y = UNDERGROUND_CITY_BOUNDS.floorY;
        this.playerState.z = -110;
        this.playerState.yaw = Math.PI * 0.5;
        this.playerState.cameraYaw = Math.PI * 0.5;
        this.playerState.cameraPitch = 0.12;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'aqua_portal') {
        this.playerState.x = AQUA_SURFACE_PORTAL_PLAZA.spawnX;
        this.playerState.z = AQUA_SURFACE_PORTAL_PLAZA.spawnZ;
        this.playerState.y = getGroundHeightAt(AQUA_SURFACE_PORTAL_PLAZA.spawnX, AQUA_SURFACE_PORTAL_PLAZA.spawnZ, CITY_LAYOUT);
        this.playerState.yaw = AQUA_SURFACE_PORTAL_PLAZA.spawnYaw;
        this.playerState.cameraYaw = AQUA_SURFACE_PORTAL_PLAZA.spawnYaw;
        this.playerState.cameraPitch = 0.14;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'underwater_city') {
        this.playerState.x = UNDERWATER_CITY_BOUNDS.spawnX;
        this.playerState.y = UNDERWATER_CITY_BOUNDS.spawnY;
        this.playerState.z = UNDERWATER_CITY_BOUNDS.spawnZ;
        this.playerState.yaw = UNDERWATER_CITY_BOUNDS.spawnYaw;
        this.playerState.cameraYaw = UNDERWATER_CITY_BOUNDS.spawnYaw;
        this.playerState.cameraPitch = 0.08;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'rocket_pad') {
        this.playerState.x = KOSMODROM_PAD_BOUNDS.spawnX;
        this.playerState.z = KOSMODROM_PAD_BOUNDS.spawnZ;
        this.playerState.y = getGroundHeightAt(KOSMODROM_PAD_BOUNDS.spawnX, KOSMODROM_PAD_BOUNDS.spawnZ, CITY_LAYOUT);
        this.playerState.yaw = KOSMODROM_PAD_BOUNDS.spawnYaw;
        this.playerState.cameraYaw = KOSMODROM_PAD_BOUNDS.spawnYaw;
        this.playerState.cameraPitch = -0.32;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else if (spawnPreset === 'space_city') {
        this.playerState.x = SPACE_CITY_BOUNDS.spawnX;
        this.playerState.y = SPACE_CITY_BOUNDS.spawnY;
        this.playerState.z = SPACE_CITY_BOUNDS.spawnZ;
        this.playerState.yaw = SPACE_CITY_BOUNDS.spawnYaw;
        this.playerState.cameraYaw = SPACE_CITY_BOUNDS.spawnYaw;
        this.playerState.cameraPitch = 0.04;
        animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, 0);
        this.snapCameraBehindPlayer();
      } else {
        this.snapCameraBehindPlayer();
      }
    } else {
      this.updateTitleCamera(0);
    }

    this.syncRealmVisibility(true);
    if (!this.activeBlueprint && this.currentRealm !== 'surface') {
      this.applyTimeOfDayImmediate(this.timeOfDay);
    }

    if (autostart) {
      this.pushHudSnapshot(true);
    }

    this.transitRig.updateTrains(this.trains, 0, this.playerState.y);
    this.renderer.render(this.scene, this.camera);
    this.lastTickTime = performance.now();
    this.startLoop();
  }

  private createWeatherEffects(): void {
    const group = new THREE.Group();
    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Pre-allocated 3D Rain Streaks (900 streaks around camera/player)
    const dropCount = 900;
    const positions = new Float32Array(dropCount * 6);
    for (let i = 0; i < dropCount; i++) {
      const rx = (Math.random() - 0.5) * 52;
      const ry = Math.random() * 28;
      const rz = (Math.random() - 0.5) * 52;
      const len = 1.15 + Math.random() * 0.65;
      const idx = i * 6;
      positions[idx] = rx;
      positions[idx + 1] = ry;
      positions[idx + 2] = rz;
      positions[idx + 3] = rx - 0.1;
      positions[idx + 4] = ry + len;
      positions[idx + 5] = rz - 0.05;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe4ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.frustumCulled = false;
    group.add(rainLines);
    disposables.push(rainGeo, rainMat);

    // 2. Pooled ground/water rain splash rings
    const splashGeo = new THREE.RingGeometry(0.08, 0.24, 12);
    splashGeo.rotateX(-Math.PI / 2);
    const splashMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(splashGeo, splashMat);
    for (let i = 0; i < 36; i++) {
      const sm = new THREE.Mesh(splashGeo, splashMat);
      sm.visible = false;
      group.add(sm);
      this.rainSplashes.push({
        mesh: sm,
        life: Math.random() * 0.45,
        maxLife: 0.35 + Math.random() * 0.25,
        localX: (Math.random() - 0.5) * 30,
        localY: 0.06,
        localZ: (Math.random() - 0.5) * 30,
      });
    }

    // 3. Soft procedural radial mist texture & drifting atmospheric fog planes
    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = 128;
    mistCanvas.height = 128;
    const mCtx = mistCanvas.getContext('2d');
    if (mCtx) {
      const grad = mCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
      grad.addColorStop(0, 'rgba(226, 236, 248, 0.72)');
      grad.addColorStop(0.55, 'rgba(210, 224, 240, 0.28)');
      grad.addColorStop(1, 'rgba(210, 224, 240, 0.0)');
      mCtx.fillStyle = grad;
      mCtx.fillRect(0, 0, 128, 128);
    }
    const mistTex = new THREE.CanvasTexture(mistCanvas);
    mistTex.colorSpace = THREE.SRGBColorSpace;
    const mistGeo = new THREE.PlaneGeometry(38, 14);
    disposables.push(mistTex, mistGeo);

    for (let i = 0; i < 12; i++) {
      const mistMat = new THREE.MeshBasicMaterial({
        map: mistTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      disposables.push(mistMat);
      const mesh = new THREE.Mesh(mistGeo, mistMat);
      const angle = (i / 12) * Math.PI * 2;
      const dist = 24 + (i % 3) * 14;
      const bx = Math.cos(angle) * dist;
      const bz = Math.sin(angle) * dist;
      const by = 4.2 + (i % 4) * 2.2;
      mesh.position.set(bx, by, bz);
      mesh.rotation.y = angle + Math.PI * 0.5;
      group.add(mesh);
      this.mistPlanes.push({
        mesh,
        mat: mistMat,
        baseOffsetX: bx,
        baseOffsetZ: bz,
        baseY: by,
        speed: 0.22 + (i % 3) * 0.09,
        phase: i * 1.15,
      });
    }

    group.visible = false;
    this.scene.add(group);
    this.weatherEffectsGroup = group;
    this.rainLineSegments = rainLines;
    this.rainPositions = positions;
    this.rainMat = rainMat;
    this.rainSplashMat = splashMat;
    this.disposeCallbacks.push(() => {
      disposables.forEach((d) => d.dispose());
    });
  }

  private updateWeatherEffects(dt: number, cameraSubmerged: boolean): void {
    if (!this.weatherEffectsGroup) return;
    if (
      this.activeBlueprint ||
      cameraSubmerged ||
      this.playerState.y <= -120 ||
      this.playerState.y >= 120 ||
      Boolean(this.rocketSequence)
    ) {
      this.weatherEffectsGroup.visible = false;
      return;
    }

    const active = this.weatherRainStrength > 0.02 || this.weatherMistStrength > 0.02;
    this.weatherEffectsGroup.visible = active;
    if (!active) return;

    const anchorX = this.camera.position.x;
    const anchorZ = this.camera.position.z;
    const baseY = Math.max(WATER_SURFACE_Y, this.playerState.y) - 2;
    this.weatherEffectsGroup.position.set(anchorX, 0, anchorZ);

    // Rain streaks + ground splashes
    const showRain = this.weatherRainStrength > 0.02;
    this.rainLineSegments.visible = showRain;
    this.rainMat.opacity = this.weatherRainStrength * 0.72;
    this.rainSplashMat.opacity = this.weatherRainStrength * 0.54;

    if (showRain) {
      const posAttr = this.rainLineSegments.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = this.rainPositions;
      const dropVy = 36 * dt;
      const dropVx = -2.8 * dt;
      const dropVz = -1.3 * dt;
      const maxH = baseY + 26;
      const minH = baseY - 1.2;

      for (let i = 0; i < arr.length; i += 6) {
        arr[i] += dropVx;
        arr[i + 1] -= dropVy;
        arr[i + 2] += dropVz;
        arr[i + 3] += dropVx;
        arr[i + 4] -= dropVy;
        arr[i + 5] += dropVz;

        if (arr[i + 1] < minH) {
          const rx = (Math.random() - 0.5) * 52;
          const ry = maxH - Math.random() * 4;
          const rz = (Math.random() - 0.5) * 52;
          const len = 1.15 + Math.random() * 0.65;
          arr[i] = rx;
          arr[i + 1] = ry;
          arr[i + 2] = rz;
          arr[i + 3] = rx - 0.1;
          arr[i + 4] = ry + len;
          arr[i + 5] = rz - 0.05;
        }
      }
      posAttr.needsUpdate = true;

      for (let i = 0; i < this.rainSplashes.length; i++) {
        const sp = this.rainSplashes[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sp.life = 0;
          sp.localX = (Math.random() - 0.5) * 32;
          sp.localZ = (Math.random() - 0.5) * 32;
          const gy = getGroundHeightAt(anchorX + sp.localX, anchorZ + sp.localZ, CITY_LAYOUT);
          const water = getWaterInfoAt(anchorX + sp.localX, anchorZ + sp.localZ, gy, CITY_LAYOUT);
          sp.localY = (water.inWater ? Math.max(gy, WATER_SURFACE_Y) : gy) + 0.05;
        }
        const t = sp.life / sp.maxLife;
        const sc = 0.4 + t * 1.45;
        sp.mesh.visible = true;
        sp.mesh.position.set(sp.localX, sp.localY, sp.localZ);
        sp.mesh.scale.set(sc, 1, sc);
      }
    } else {
      for (let i = 0; i < this.rainSplashes.length; i++) {
        this.rainSplashes[i].mesh.visible = false;
      }
    }

    // Drifting atmospheric mist wisps (high impact in foggy weather, subtle in rain)
    const mistActive = this.weatherMistStrength > 0.02;
    const isNight = this.timeOfDay === 'malam';
    const mistBaseOpacity = this.weatherMistStrength * (isNight ? 0.09 : 0.24);
    for (let i = 0; i < this.mistPlanes.length; i++) {
      const mp = this.mistPlanes[i];
      mp.mesh.visible = mistActive;
      if (!mistActive) continue;
      mp.mat.opacity = mistBaseOpacity * (0.75 + 0.25 * Math.sin(this.worldElapsed * 0.6 + mp.phase));
      mp.mesh.position.set(
        mp.baseOffsetX + Math.sin(this.worldElapsed * mp.speed + mp.phase) * 6.5,
        Math.max(WATER_SURFACE_Y + 2.2, baseY + mp.baseY),
        mp.baseOffsetZ + Math.cos(this.worldElapsed * mp.speed * 0.8 + mp.phase) * 5.2,
      );
      mp.mesh.lookAt(anchorX, mp.mesh.position.y, anchorZ);
    }
  }

  private applyTimeOfDayImmediate(phase: TimeOfDayPhase): void {
    const p = computeEffectiveAtmosphere(phase, this.weather);
    this.builtCity.skyUniforms.topColor.value.setHex(p.skyTop);
    this.builtCity.skyUniforms.horizonColor.value.setHex(p.skyHorizon);
    this.builtCity.skyUniforms.sunColor.value.setHex(p.sunGlow);
    this.builtCity.skyUniforms.sunDir.value.set(...p.sunPosition).normalize();

    (this.scene.background as THREE.Color).setHex(p.fogColor);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(p.fogColor);
    fog.density = p.fogDensity;

    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunOffset.set(...p.sunPosition);

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.fillLight.color.setHex(p.hemiSky);
    this.fillLight.intensity = Math.max(0.18, p.hemiIntensity * 0.44);
    this.scene.environmentIntensity = p.envIntensity;

    this.builtCity.roadMat.roughness = p.roadRoughness;
    this.builtCity.roadMat.metalness = p.roadMetalness;
    this.weatherRainStrength = p.rainOpacity;
    this.weatherMistStrength = p.mistOpacity;

    this.builtCity.lampBulbMat.emissiveIntensity = p.lampEmissiveIntensity;
    this.builtCity.windowGlowMat.emissiveIntensity = p.windowEmissiveIntensity;
    for (const m of this.builtCity.buildingWindowMats) {
      m.emissiveIntensity = p.windowEmissiveIntensity * 0.72;
    }
    this.renderer.toneMappingExposure = p.exposure;

    if (!this.activeBlueprint && this.playerState.y <= -290) {
      (this.scene.background as THREE.Color).setHex(0x1a100a);
      fog.color.setHex(0x1a100a);
      fog.density = 0.0022;
      this.sunLight.color.setHex(0xffd089);
      this.sunLight.intensity = 0.78;
      this.hemiLight.color.setHex(0xf6c478);
      this.hemiLight.groundColor.setHex(0x3b2214);
      this.hemiLight.intensity = 1.35;
      this.fillLight.color.setHex(0xf59e0b);
      this.fillLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.52;
      this.renderer.toneMappingExposure = 1.12;
    } else if (!this.activeBlueprint && this.playerState.y <= -185) {
      (this.scene.background as THREE.Color).setHex(0x051829);
      fog.color.setHex(0x051829);
      fog.density = 0.0024;
      this.sunLight.color.setHex(0x67e8f9);
      this.sunLight.intensity = 0.72;
      this.hemiLight.color.setHex(0x38bdf8);
      this.hemiLight.groundColor.setHex(0x082f49);
      this.hemiLight.intensity = 1.35;
      this.fillLight.color.setHex(0x2dd4bf);
      this.fillLight.intensity = 0.55;
      this.scene.environmentIntensity = 0.58;
      this.renderer.toneMappingExposure = 1.12;
    } else if (!this.activeBlueprint && this.playerState.y <= -120) {
      (this.scene.background as THREE.Color).setHex(0x1f140d);
      fog.color.setHex(0x1f140d);
      fog.density = 0.0024;
      this.sunLight.color.setHex(0xffd28a);
      this.sunLight.intensity = 0.72;
      this.hemiLight.color.setHex(0xf6c478);
      this.hemiLight.groundColor.setHex(0x3b2416);
      this.hemiLight.intensity = 1.25;
      this.fillLight.color.setHex(0xf59e0b);
      this.fillLight.intensity = 0.5;
      this.scene.environmentIntensity = 0.45;
      this.renderer.toneMappingExposure = 1.1;
    } else if (!this.activeBlueprint && (this.playerState.y >= 120 || (Boolean(this.rocketSequence) && this.playerState.y >= 90))) {
      (this.scene.background as THREE.Color).setHex(0x02040c);
      this.builtCity.skyUniforms.topColor.value.setHex(0x02040c);
      this.builtCity.skyUniforms.horizonColor.value.setHex(0x050918);
      this.builtCity.skyUniforms.sunColor.value.setHex(0x0f172a);
      fog.color.setHex(0x02040c);
      fog.density = 0;
      this.sunLight.color.setHex(0xf8fafc);
      this.sunLight.intensity = 1.65;
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x0f172a);
      this.hemiLight.intensity = 0.95;
      this.fillLight.color.setHex(0x7dd3fc);
      this.fillLight.intensity = 0.48;
      this.scene.environmentIntensity = 0.55;
      this.renderer.toneMappingExposure = 1.12;
    }
  }

  private updateTimeOfDayLighting(dt: number): void {
    const p = computeEffectiveAtmosphere(this.timeOfDay, this.weather);
    const lambda = 4.2;
    const alpha = 1 - Math.exp(-lambda * dt);

    const camWater = getWaterInfoAt(
      this.camera.position.x,
      this.camera.position.z,
      this.camera.position.y,
      CITY_LAYOUT,
    );
    const cameraSubmerged =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      camWater.inWater &&
      this.camera.position.y < WATER_SURFACE_Y - 0.08;
    const cameraInTunnel =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      !cameraSubmerged &&
      isInsideDrySubterraneanSpace(
        this.camera.position.x,
        this.camera.position.y,
        this.camera.position.z,
      );

    _tmpColor.setHex(p.skyTop);
    this.builtCity.skyUniforms.topColor.value.lerp(_tmpColor, alpha);
    _tmpColor.setHex(p.skyHorizon);
    this.builtCity.skyUniforms.horizonColor.value.lerp(_tmpColor, alpha);
    _tmpColor.setHex(p.sunGlow);
    this.builtCity.skyUniforms.sunColor.value.lerp(_tmpColor, alpha);

    this.builtCity.skyUniforms.sunDir.value.x = dampValue(
      this.builtCity.skyUniforms.sunDir.value.x,
      p.sunPosition[0],
      lambda,
      dt,
    );
    this.builtCity.skyUniforms.sunDir.value.y = dampValue(
      this.builtCity.skyUniforms.sunDir.value.y,
      p.sunPosition[1],
      lambda,
      dt,
    );
    this.builtCity.skyUniforms.sunDir.value.z = dampValue(
      this.builtCity.skyUniforms.sunDir.value.z,
      p.sunPosition[2],
      lambda,
      dt,
    );
    this.builtCity.skyUniforms.sunDir.value.normalize();

    const inBibleArchive =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      isInsideBibleArchive(this.playerState.x, this.playerState.y, this.playerState.z);
    const inSolomonTemple =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      !inBibleArchive &&
      isInsideSolomonTemple(this.playerState.x, this.playerState.y, this.playerState.z);
    const inEarthCore =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      !inBibleArchive &&
      !inSolomonTemple &&
      this.playerState.y <= -290;
    const inUnderwaterDome =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      !inBibleArchive &&
      !inSolomonTemple &&
      !inEarthCore &&
      this.playerState.y <= -185;
    const inGeoCavern =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      !inBibleArchive &&
      !inSolomonTemple &&
      !inEarthCore &&
      !inUnderwaterDome &&
      this.playerState.y <= -120;
    const inSpaceOrbit =
      !this.activeBlueprint &&
      this.phase === 'playing' &&
      (this.playerState.y >= 120 || (Boolean(this.rocketSequence) && this.playerState.y >= 90));

    const fog = this.scene.fog as THREE.FogExp2;
    if (inBibleArchive) {
      const baAlpha = 1 - Math.exp(-8.5 * dt);
      _tmpColor.setHex(0x21180f);
      (this.scene.background as THREE.Color).lerp(_tmpColor, baAlpha);
      fog.color.lerp(_tmpColor, baAlpha);
      fog.density = dampValue(fog.density, 0.0024, 8.5, dt);

      _tmpColor.setHex(0xffd794);
      this.sunLight.color.lerp(_tmpColor, baAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 1.15, 8.5, dt);

      _tmpColor.setHex(0xf6cf88);
      this.hemiLight.color.lerp(_tmpColor, baAlpha);
      _tmpColor.setHex(0xd97706);
      this.fillLight.color.lerp(_tmpColor, baAlpha);
      _tmpColor.setHex(0x3a2513);
      this.hemiLight.groundColor.lerp(_tmpColor, baAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 1.72, 8.5, dt);
      this.fillLight.intensity = dampValue(this.fillLight.intensity, 0.92, 8.5, dt);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.72, 8.5, dt);
    } else if (inSolomonTemple) {
      const stAlpha = 1 - Math.exp(-8.5 * dt);
      _tmpColor.setHex(0x2a1c0e);
      (this.scene.background as THREE.Color).lerp(_tmpColor, stAlpha);
      fog.color.lerp(_tmpColor, stAlpha);
      fog.density = dampValue(fog.density, 0.0028, 8.5, dt);

      _tmpColor.setHex(0xffdf9a);
      this.sunLight.color.lerp(_tmpColor, stAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 1.05, 8.5, dt);

      _tmpColor.setHex(0xfde68a);
      this.hemiLight.color.lerp(_tmpColor, stAlpha);
      _tmpColor.setHex(0xf59e0b);
      this.fillLight.color.lerp(_tmpColor, stAlpha);
      _tmpColor.setHex(0x4a2f15);
      this.hemiLight.groundColor.lerp(_tmpColor, stAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 1.65, 8.5, dt);
      this.fillLight.intensity = dampValue(this.fillLight.intensity, 0.85, 8.5, dt);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.72, 8.5, dt);
    } else if (inEarthCore) {
      const ecAlpha = 1 - Math.exp(-8.5 * dt);
      _tmpColor.setHex(0x1a100a);
      (this.scene.background as THREE.Color).lerp(_tmpColor, ecAlpha);
      fog.color.lerp(_tmpColor, ecAlpha);
      fog.density = dampValue(fog.density, 0.0022, 8.5, dt);

      _tmpColor.setHex(0xffd089);
      this.sunLight.color.lerp(_tmpColor, ecAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 0.78, 8.5, dt);

      _tmpColor.setHex(0xf6c478);
      this.hemiLight.color.lerp(_tmpColor, ecAlpha);
      _tmpColor.setHex(0xf59e0b);
      this.fillLight.color.lerp(_tmpColor, ecAlpha);
      _tmpColor.setHex(0x3b2214);
      this.hemiLight.groundColor.lerp(_tmpColor, ecAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 1.35, 8.5, dt);
      this.fillLight.intensity = dampValue(this.fillLight.intensity, 0.55, 8.5, dt);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.52, 8.5, dt);
    } else if (inUnderwaterDome) {
      const aqAlpha = 1 - Math.exp(-8.5 * dt);
      _tmpColor.setHex(0x051829);
      (this.scene.background as THREE.Color).lerp(_tmpColor, aqAlpha);
      fog.color.lerp(_tmpColor, aqAlpha);
      fog.density = dampValue(fog.density, 0.0024, 8.5, dt);

      _tmpColor.setHex(0x67e8f9);
      this.sunLight.color.lerp(_tmpColor, aqAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 0.72, 8.5, dt);

      _tmpColor.setHex(0x38bdf8);
      this.hemiLight.color.lerp(_tmpColor, aqAlpha);
      _tmpColor.setHex(0x2dd4bf);
      this.fillLight.color.lerp(_tmpColor, aqAlpha);
      _tmpColor.setHex(0x082f49);
      this.hemiLight.groundColor.lerp(_tmpColor, aqAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 1.35, 8.5, dt);
      this.fillLight.intensity = dampValue(this.fillLight.intensity, 0.55, 8.5, dt);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.58, 8.5, dt);
    } else if (inGeoCavern) {
      const cavAlpha = 1 - Math.exp(-8.5 * dt);
      _tmpColor.setHex(0x1f140d);
      (this.scene.background as THREE.Color).lerp(_tmpColor, cavAlpha);
      fog.color.lerp(_tmpColor, cavAlpha);
      fog.density = dampValue(fog.density, 0.0024, 8.5, dt);

      _tmpColor.setHex(0xffd28a);
      this.sunLight.color.lerp(_tmpColor, cavAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 0.72, 8.5, dt);

      _tmpColor.setHex(0xf6c478);
      this.hemiLight.color.lerp(_tmpColor, cavAlpha);
      _tmpColor.setHex(0xf59e0b);
      this.fillLight.color.lerp(_tmpColor, cavAlpha);
      _tmpColor.setHex(0x3b2416);
      this.hemiLight.groundColor.lerp(_tmpColor, cavAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 1.25, 8.5, dt);
      this.fillLight.intensity = dampValue(this.fillLight.intensity, 0.5, 8.5, dt);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.45, 8.5, dt);
    } else if (inSpaceOrbit) {
      const spAlpha = 1 - Math.exp(-9.0 * dt);
      _tmpColor.setHex(0x02040c);
      (this.scene.background as THREE.Color).lerp(_tmpColor, spAlpha);
      this.builtCity.skyUniforms.topColor.value.lerp(_tmpColor, spAlpha);
      _tmpColor.setHex(0x050918);
      this.builtCity.skyUniforms.horizonColor.value.lerp(_tmpColor, spAlpha);
      _tmpColor.setHex(0x0f172a);
      this.builtCity.skyUniforms.sunColor.value.lerp(_tmpColor, spAlpha);
      _tmpColor.setHex(0x02040c);
      fog.color.lerp(_tmpColor, spAlpha);
      fog.density = dampValue(fog.density, 0, 9.0, dt);

      _tmpColor.setHex(0xf8fafc);
      this.sunLight.color.lerp(_tmpColor, spAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 1.65, 9.0, dt);

      _tmpColor.setHex(0xbae6fd);
      this.hemiLight.color.lerp(_tmpColor, spAlpha);
      _tmpColor.setHex(0x7dd3fc);
      this.fillLight.color.lerp(_tmpColor, spAlpha);
      _tmpColor.setHex(0x0f172a);
      this.hemiLight.groundColor.lerp(_tmpColor, spAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 0.95, 9.0, dt);
      this.fillLight.intensity = dampValue(this.fillLight.intensity, 0.48, 9.0, dt);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.55, 9.0, dt);
    } else if (cameraSubmerged) {
      const subAlpha = 1 - Math.exp(-9.5 * dt);
      _tmpColor.setHex(0x0b4f6c);
      (this.scene.background as THREE.Color).lerp(_tmpColor, subAlpha);
      fog.color.lerp(_tmpColor, subAlpha);
      fog.density = dampValue(fog.density, 0.025, 9.5, dt);

      _tmpColor.setHex(p.sunColor);
      this.sunLight.color.lerp(_tmpColor, alpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, Math.max(0.55, p.sunIntensity * 0.58), 8, dt);

      _tmpColor.setHex(0x38bdf8);
      this.hemiLight.color.lerp(_tmpColor, subAlpha);
      this.fillLight.color.lerp(_tmpColor, subAlpha);
      _tmpColor.setHex(0x083344);
      this.hemiLight.groundColor.lerp(_tmpColor, subAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, Math.max(0.75, p.hemiIntensity * 1.1), 8, dt);
      this.fillLight.intensity = Math.max(0.24, this.hemiLight.intensity * 0.5);
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, p.envIntensity * 0.65, 8, dt);
    } else if (cameraInTunnel) {
      const tunAlpha = 1 - Math.exp(-9.0 * dt);
      _tmpColor.setHex(0x0f172a);
      (this.scene.background as THREE.Color).lerp(_tmpColor, tunAlpha);
      fog.color.lerp(_tmpColor, tunAlpha);
      fog.density = dampValue(fog.density, 0.0052, 9.0, dt);

      _tmpColor.setHex(0xf8fafc);
      this.sunLight.color.lerp(_tmpColor, tunAlpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, 0.24, 9.0, dt);

      _tmpColor.setHex(0xe2e8f0);
      this.hemiLight.color.lerp(_tmpColor, tunAlpha);
      this.fillLight.color.lerp(_tmpColor, tunAlpha);
      _tmpColor.setHex(0x334155);
      this.hemiLight.groundColor.lerp(_tmpColor, tunAlpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, 1.12, 9.0, dt);
      this.fillLight.intensity = 0.45;
      this.scene.environmentIntensity = dampValue(this.scene.environmentIntensity, 0.65, 9.0, dt);
    } else {
      _tmpColor.setHex(p.fogColor);
      (this.scene.background as THREE.Color).lerp(_tmpColor, alpha);
      fog.color.lerp(_tmpColor, alpha);
      fog.density = dampValue(fog.density, p.fogDensity, lambda, dt);

      _tmpColor.setHex(p.sunColor);
      this.sunLight.color.lerp(_tmpColor, alpha);
      this.sunLight.intensity = dampValue(this.sunLight.intensity, p.sunIntensity, lambda, dt);

      _tmpColor.setHex(p.hemiSky);
      this.hemiLight.color.lerp(_tmpColor, alpha);
      this.fillLight.color.lerp(_tmpColor, alpha);
      _tmpColor.setHex(p.hemiGround);
      this.hemiLight.groundColor.lerp(_tmpColor, alpha);
      this.hemiLight.intensity = dampValue(this.hemiLight.intensity, p.hemiIntensity, lambda, dt);
      this.fillLight.intensity = Math.max(0.18, this.hemiLight.intensity * 0.44);
      this.scene.environmentIntensity = dampValue(
        this.scene.environmentIntensity,
        p.envIntensity,
        lambda,
        dt,
      );
    }

    this.builtCity.roadMat.roughness = dampValue(
      this.builtCity.roadMat.roughness,
      p.roadRoughness,
      lambda,
      dt,
    );
    this.builtCity.roadMat.metalness = dampValue(
      this.builtCity.roadMat.metalness,
      p.roadMetalness,
      lambda,
      dt,
    );
    const rainLambda = p.rainOpacity < this.weatherRainStrength ? 8.5 : lambda;
    this.weatherRainStrength = dampValue(this.weatherRainStrength, p.rainOpacity, rainLambda, dt);
    this.weatherMistStrength = dampValue(this.weatherMistStrength, p.mistOpacity, lambda, dt);
    this.updateWeatherEffects(dt, cameraSubmerged || cameraInTunnel || inGeoCavern || inSpaceOrbit);

    this.sunOffset.x = dampValue(this.sunOffset.x, p.sunPosition[0], lambda, dt);
    this.sunOffset.y = dampValue(this.sunOffset.y, p.sunPosition[1], lambda, dt);
    this.sunOffset.z = dampValue(this.sunOffset.z, p.sunPosition[2], lambda, dt);

    this.builtCity.lampBulbMat.emissiveIntensity = dampValue(
      this.builtCity.lampBulbMat.emissiveIntensity,
      p.lampEmissiveIntensity,
      lambda,
      dt,
    );
    this.builtCity.windowGlowMat.emissiveIntensity = dampValue(
      this.builtCity.windowGlowMat.emissiveIntensity,
      p.windowEmissiveIntensity,
      lambda,
      dt,
    );
    const winTarget = p.windowEmissiveIntensity * 0.72;
    for (let i = 0; i < this.builtCity.buildingWindowMats.length; i++) {
      this.builtCity.buildingWindowMats[i].emissiveIntensity = dampValue(
        this.builtCity.buildingWindowMats[i].emissiveIntensity,
        winTarget,
        lambda,
        dt,
      );
    }
    this.renderer.toneMappingExposure = dampValue(
      this.renderer.toneMappingExposure,
      p.exposure,
      lambda,
      dt,
    );
  }

  public setTimeOfDay(next: TimeOfDayPhase): void {
    this.timeOfDay = next;
    this.settings.timeOfDay = next;
    this.audio.playUiClick();
    this.pushHudSnapshot(true);
  }

  public cycleTimeOfDay(): TimeOfDayPhase {
    this.timeOfDay = nextTimeOfDay(this.timeOfDay);
    this.settings.timeOfDay = this.timeOfDay;
    this.audio.playUiClick();
    this.pushHudSnapshot(true);
    return this.timeOfDay;
  }

  public setWeather(next: WeatherPhase): void {
    this.weather = next;
    this.weatherCycleTimer = 0;
    this.settings.weather = next;
    this.audio.playUiClick();
    this.showActivityToast(`Cuaca: ${WEATHER_PRESETS[next].label}`, 2.6);
    this.pushHudSnapshot(true);
  }

  public cycleWeather(): WeatherPhase {
    const next = nextWeather(this.weather);
    this.setWeather(next);
    return next;
  }

  private setPhase(nextPhase: GamePhase, immediate = false): void {
    this.phase = nextPhase;
    document.body.dataset.state = nextPhase;
    document.body.dataset.mode = this.playerMode;
    this.audio.setPlayingState(nextPhase === 'playing');
    this.callbacks.onPhaseChange(nextPhase);
    if (nextPhase !== 'playing') {
      this.clearHeldInputs();
      this.audio.updateEngineSound(false, 0, 1);
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    }
    if (immediate) {
      this.pushHudSnapshot(true);
    }
  }

  private showActivityToast(msg: string, duration = 3.6): void {
    this.activityToast = msg;
    this.activityToastTimer = duration;
    this.pushHudSnapshot(true);
  }

  private getCullingMultiplier(): number {
    if (this.isSoftwareGl) return 0.55;
    switch (this.settings.graphicsQuality) {
      case 'low':
        return 0.6;
      case 'medium':
        return 0.82;
      case 'uhd':
        return 1.35;
      default:
        return 1.0;
    }
  }

  private applyGraphicsQualitySettings(quality: GraphicsQuality): void {
    this.settings.graphicsQuality = quality;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(0.55);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.normalCameraFar = 240;
      this.camera.far = this.playerState.y >= 160 ? 1650 : 240;
      this.camera.updateProjectionMatrix();
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const prevShadowSize = this.sunLight.shadow.mapSize.width;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.normalCameraFar = 480;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.15));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.normalCameraFar = 820;
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.normalCameraFar = 1150;
    } else {
      // UHD quality tier: crisp DPR up to 1.75, soft 1536 shadows, full view range
      this.renderer.setPixelRatio(Math.min(dpr, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1536, 1536);
      this.normalCameraFar = 1550;
      this.scene.environmentIntensity = 1.05;
    }
    this.camera.far = this.playerState.y >= 160 ? 1650 : this.normalCameraFar;
    this.camera.updateProjectionMatrix();
    if (this.sunLight.shadow.map && prevShadowSize !== this.sunLight.shadow.mapSize.width) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.audio.playUiClick();
    this.applyGraphicsQualitySettings(quality);
    this.pushHudSnapshot(true);
  }

  public updateBillboardEntry(billboardId: string, patch: Partial<BillboardCustomEntry>): void {
    this.billboardStore = setBillboardEntry(this.billboardStore, billboardId, patch);
    saveBillboardStore(this.billboardStore);
    this.billboardRig.applyBillboardEntry(billboardId, this.billboardStore[billboardId]);
    this.audio.playUiClick();
    this.showActivityToast('Gambar billboard berhasil diperbarui!', 3.2);
    this.pushHudSnapshot(true);
  }

  public setMusicEnabled(enabled: boolean): void {
    this.settings.musicEnabled = enabled;
    this.audio.setMusicEnabled(enabled);
    this.audio.playUiClick();
    this.pushHudSnapshot(true);
  }

  private disposeKioskRigs(rigs: QuizKioskRig[]): void {
    for (let i = 0; i < rigs.length; i++) {
      this.scene.remove(rigs[i].group);
      rigs[i].dispose();
    }
    rigs.length = 0;
  }

  private rebuildOutdoorQuizKiosks(): void {
    this.disposeKioskRigs(this.outdoorKioskRigs);
    this.outdoorKiosks = createOutdoorKioskPlacements(
      this.questionDb,
      this.quizProgress,
      CITY_LAYOUT,
    );
    for (let i = 0; i < this.outdoorKiosks.length; i++) {
      const rig = createQuizKioskRig(
        this.outdoorKiosks[i],
        this.contactShadowTex,
        !this.isSoftwareGl,
      );
      rig.group.visible = !this.activeBlueprint;
      this.scene.add(rig.group);
      this.outdoorKioskRigs.push(rig);
    }
  }

  private rebuildInteriorQuizKiosks(): void {
    this.disposeKioskRigs(this.interiorKioskRigs);
    if (!this.activeBlueprint || !this.activeEntrance) {
      this.interiorKiosks = [];
      return;
    }
    this.interiorKiosks = createInteriorKioskPlacements(
      this.activeBlueprint,
      this.activeEntrance,
      this.questionDb,
      this.quizProgress,
    );
    for (let i = 0; i < this.interiorKiosks.length; i++) {
      const rig = createQuizKioskRig(
        this.interiorKiosks[i],
        this.contactShadowTex,
        !this.isSoftwareGl,
      );
      this.scene.add(rig.group);
      this.interiorKioskRigs.push(rig);
    }
  }

  public getPublicQuestionDatabase(): PublicQuestionDatabase {
    return this.questionDb;
  }

  public getPlayerQuizProgress(): PlayerQuizProgress {
    return this.quizProgress;
  }

  public applyPublicQuestionDatabase(
    nextDb: PublicQuestionDatabase,
    progress?: PlayerQuizProgress,
  ): void {
    if (!nextDb || !Array.isArray(nextDb.questionSets) || !Array.isArray(nextDb.questions)) {
      return;
    }
    this.questionDb = nextDb;
    if (progress && Array.isArray(progress.completedQuestionIds)) {
      this.quizProgress = progress;
    }
    this.rebuildOutdoorQuizKiosks();
    if (this.activeBlueprint) {
      this.rebuildInteriorQuizKiosks();
    }
    this.pushHudSnapshot(true);
  }

  public updateQuestionDatabase(nextDb: QuestionDatabase): void {
    this.questionDb = toPublicQuestionDatabase(nextDb);
    this.rebuildOutdoorQuizKiosks();
    if (this.activeBlueprint) {
      this.rebuildInteriorQuizKiosks();
    }
    this.pushHudSnapshot(true);
  }

  public setKnowledgePoints(kp: number): void {
    const safeKp = Math.max(0, Math.round(kp));
    if (safeKp !== this.knowledgePoints) {
      this.knowledgePoints = safeKp;
      this.pushHudSnapshot(true);
    }
  }

  public getDailyMissionsState(): DailyMissionsState {
    const synced = syncDailyMissionsCycle(this.dailyMissionsState, Date.now());
    this.dailyMissionsState = synced.state;
    return this.dailyMissionsState;
  }

  public getCityConstructionState(): CityConstructionState {
    return this.cityConstructionState;
  }

  public recordDailyProgress(kind: DailyMissionKind, amount = 1): void {
    const res = recordDailyMissionProgress(this.dailyMissionsState, kind, amount, Date.now());
    this.dailyMissionsState = res.state;
    if (!res.changed) return;
    if (res.newlyCompleted.length > 0) {
      const m = res.newlyCompleted[0];
      this.audio.playCheckpoint();
      this.showActivityToast(`Misi Harian Selesai: ${m.title} (+${m.rewardKp} KP siap diklaim!)`, 4.2);
    }
    if (this.phase === 'playing') {
      this.saveGame(true);
    }
    this.pushHudSnapshot(true);
  }

  public applyServerDailyMissions(remote: DailyMissionsState): void {
    this.dailyMissionsState = mergeDailyMissionsState(this.dailyMissionsState, remote, Date.now());
    this.pushHudSnapshot(true);
  }

  public applyServerCityConstruction(
    remoteState: CityConstructionState,
    _offlineSummary?: string | null,
  ): void {
    const normalizedRemote = normalizeCityConstructionState(remoteState, Date.now());
    if (
      normalizedRemote.totalBuildingsCompleted > this.cityConstructionState.totalBuildingsCompleted ||
      normalizedRemote.totalWorkActions > this.cityConstructionState.totalWorkActions
    ) {
      this.cityConstructionState = normalizedRemote;
      this.constructionWorldRig.update(this.cityConstructionState, this.worldElapsed);
    }
    this.pushHudSnapshot(true);
  }

  public claimDailyMissionLocal(missionId: string): {
    claimed: boolean;
    kpEarned: number;
    cashEarned: number;
    state: DailyMissionsState;
    title?: string;
  } {
    const res = claimDailyMissionReward(this.dailyMissionsState, missionId, Date.now());
    this.dailyMissionsState = res.state;
    if (res.ok) {
      this.missionRuntime.money += res.cashEarned;
      this.knowledgePoints = Math.max(0, this.knowledgePoints + res.kpEarned);
      this.quizProgress = {
        ...this.quizProgress,
        earnedPoints: Math.max(0, this.quizProgress.earnedPoints + res.kpEarned),
      };
      this.questionRepo.savePlayerProgress(this.quizProgress);
      this.audio.playCash();
      this.playRewardAnimation('kp');
      const itemTitle = res.state.items.find((i) => i.id === missionId)?.title || 'Misi Harian';
      this.showActivityToast(`Klaim Harian: +${res.kpEarned} KP & +$${res.cashEarned} (${itemTitle})!`, 4.0);
      this.saveGame(true);
      this.pushHudSnapshot(true);
      return {
        claimed: true,
        kpEarned: res.kpEarned,
        cashEarned: res.cashEarned,
        state: this.dailyMissionsState,
        title: itemTitle,
      };
    }
    return {
      claimed: false,
      kpEarned: 0,
      cashEarned: 0,
      state: this.dailyMissionsState,
    };
  }

  public creditDailyRewardFromServer(
    updatedState: DailyMissionsState,
    kpEarned: number,
    cashEarned: number,
    title: string,
    authoritativeTotalKp?: number,
  ): void {
    this.dailyMissionsState = normalizeDailyMissionsState(updatedState, Date.now());
    this.missionRuntime.money += cashEarned;
    if (typeof authoritativeTotalKp === 'number' && Number.isFinite(authoritativeTotalKp)) {
      this.knowledgePoints = Math.max(0, Math.round(authoritativeTotalKp));
      this.quizProgress = {
        ...this.quizProgress,
        earnedPoints: Math.max(0, Math.round(authoritativeTotalKp)),
      };
    } else {
      this.knowledgePoints = Math.max(0, this.knowledgePoints + kpEarned);
      this.quizProgress = {
        ...this.quizProgress,
        earnedPoints: Math.max(0, this.quizProgress.earnedPoints + kpEarned),
      };
    }
    this.questionRepo.savePlayerProgress(this.quizProgress);
    this.audio.playCash();
    this.playRewardAnimation('kp');
    this.showActivityToast(`Klaim Harian: +${kpEarned} KP & +$${cashEarned} (${title})!`, 4.0);
    this.saveGame(true);
    this.pushHudSnapshot(true);
  }

  public applySyncedCustomization(next: CharacterCustomization): void {
    this.progression.customization = {
      ...this.progression.customization,
      ...next,
    };
    applyCharacterCustomization(this.playerRig, this.progression.customization);
    this.saveGame(true);
    this.renderer.render(this.scene, this.camera);
    this.pushHudSnapshot(true);
  }

  public playRewardAnimation(kind: 'kp' | 'accessory' | 'rare_outfit'): void {
    if (this.playerMode !== 'on_foot') return;
    if (this.activeSitSpot) this.activeSitSpot = null;
    if (kind === 'kp') {
      triggerCharacterAction(this.playerAnimRuntime, 'kp_excited', 2.2, false, 'celebrate');
    } else if (kind === 'accessory') {
      triggerCharacterAction(this.playerAnimRuntime, 'show_accessory', 2.4, false, 'show_accessory');
    } else {
      triggerCharacterAction(this.playerAnimRuntime, 'rare_outfit_celebrate', 2.6, false, 'celebrate');
    }
    this.pushHudSnapshot(true);
  }

  public applyServerQuizOutcome(
    nextProgress: PlayerQuizProgress,
    outcome: PlayerSubmissionOutcome,
  ): void {
    this.quizProgress = nextProgress;

    if (outcome.isCorrect) {
      this.audio.playCheckpoint();
      triggerCharacterAction(
        this.playerAnimRuntime,
        outcome.pointsAwarded >= 30 ? 'kp_excited' : 'celebrate',
        2.1,
        false,
        'celebrate',
      );
      if (outcome.cashBonusAwarded > 0) {
        this.missionRuntime.money += outcome.cashBonusAwarded;
        this.audio.playCash();
      }
      if (outcome.pointsAwarded > 0) {
        this.showActivityToast(
          outcome.cashBonusAwarded > 0
            ? `Correct! +${outcome.pointsAwarded} KP & +$${outcome.cashBonusAwarded}`
            : `Correct! +${outcome.pointsAwarded} KP`,
        );
      }
      this.saveGame(true);
    } else {
      this.audio.playError();
      triggerCharacterAction(this.playerAnimRuntime, 'disappoint', 1.4, false);
    }

    this.rebuildOutdoorQuizKiosks();
    if (this.activeBlueprint) {
      this.rebuildInteriorQuizKiosks();
    }
    this.pushHudSnapshot(true);
  }

  public triggerEmote(emote: EmoteKind): void {
    if (this.phase !== 'playing' || this.playerMode !== 'on_foot') return;
    this.audio.unlock();
    if (emote === 'sit') {
      this.toggleSit();
      return;
    }
    if (this.activeSitSpot) {
      this.activeSitSpot = null;
    }
    const stateMap: Record<Exclude<EmoteKind, 'sit'>, CharacterAnimState> = {
      wave: 'wave',
      greet: 'greet',
      clap: 'clap',
      dance: 'dance',
      point: 'point',
      celebrate: 'celebrate',
      victory: 'victory',
      laugh: 'laugh',
      handshake: 'handshake',
      high_five: 'high_five',
      show_accessory: 'show_accessory',
    };
    const duration = emote === 'dance' ? 4.2 : 2.4;
    triggerCharacterAction(this.playerAnimRuntime, stateMap[emote], duration, false, emote);
    if (emote === 'handshake' || emote === 'high_five' || emote === 'greet' || emote === 'wave') {
      const localBuilding = this.activeBlueprint ? this.activeBlueprint.buildingId : null;
      let nearestId: string | null = null;
      let nearestDist = 4.8;
      for (const entry of this.remoteAvatars.values()) {
        if ((entry.state.target.currentBuilding || null) !== localBuilding) continue;
        const d = Math.hypot(entry.state.x - this.playerState.x, entry.state.z - this.playerState.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearestId = entry.state.playerId;
        }
      }
      if (nearestId) {
        this.callbacks.onTriggerSocialEmote?.(nearestId, emote);
      }
    }
    this.audio.playUiClick();
    this.pushHudSnapshot(true);
  }

  public toggleSit(): void {
    if (this.phase !== 'playing' || this.playerMode !== 'on_foot') return;
    this.audio.unlock();
    if (this.activeSitSpot) {
      this.activeSitSpot = null;
      triggerCharacterAction(this.playerAnimRuntime, 'stand', 0.65, false);
      this.audio.playUiClick();
      this.pushHudSnapshot(true);
      return;
    }

    if (this.activeBlueprint) {
      const seat = findNearestSittableProp(
        this.playerState.x,
        this.playerState.y,
        this.playerState.z,
        this.activeBlueprint,
        2.5,
      );
      if (seat) {
        this.activeSitSpot = seat;
        this.playerState.x = seat.x;
        this.playerState.y = seat.y;
        this.playerState.z = seat.z;
        this.playerState.yaw = seat.yaw;
        this.playerState.vx = 0;
        this.playerState.vz = 0;
        this.audio.playUiClick();
        this.pushHudSnapshot(true);
        return;
      }
    } else {
      let bestBench: { x: number; y: number; z: number; rotY: number; dist: number } | null = null;
      for (const b of CITY_LAYOUT.benches) {
        const d = Math.hypot(this.playerState.x - b.x, this.playerState.z - b.z);
        if (d <= 2.5 && (!bestBench || d < bestBench.dist)) {
          bestBench = { ...b, dist: d };
        }
      }
      if (bestBench) {
        this.activeSitSpot = {
          id: 'city_bench',
          label: 'City Bench',
          x: bestBench.x,
          y: bestBench.y + 0.08,
          z: bestBench.z,
          yaw: bestBench.rotY,
          distance: bestBench.dist,
        };
        this.playerState.x = this.activeSitSpot.x;
        this.playerState.y = this.activeSitSpot.y;
        this.playerState.z = this.activeSitSpot.z;
        this.playerState.yaw = this.activeSitSpot.yaw;
        this.playerState.vx = 0;
        this.playerState.vz = 0;
        this.audio.playUiClick();
        this.pushHudSnapshot(true);
        return;
      }
    }

    // Fallback ground sit / relax pose anywhere
    this.activeSitSpot = {
      id: 'ground_sit',
      label: 'Relax',
      x: this.playerState.x,
      y: this.playerState.y,
      z: this.playerState.z,
      yaw: this.playerState.yaw,
      distance: 0,
    };
    this.playerState.vx = 0;
    this.playerState.vz = 0;
    this.audio.playUiClick();
    this.pushHudSnapshot(true);
  }

  public selectElevatorFloorFromUi(floorNumber: number): void {
    if (!this.activeBlueprint || !this.activeElevatorState) return;
    const el = this.activeBlueprint.elevators.find(
      (e) => e.id === this.activeElevatorState?.elevatorId,
    );
    if (!el) return;
    this.audio.unlock();
    this.lastLocalElevatorCommandAt = Date.now();
    selectElevatorFloor(this.activeElevatorState, floorNumber, el.floors);
    triggerCharacterAction(this.playerAnimRuntime, 'press_button', 0.8, false);
    this.audio.playUiClick();
    this.activeBuiltInterior?.syncElevator(this.activeElevatorState);
    this.callbacks.onElevatorAction?.({
      buildingId: this.activeBlueprint.buildingId,
      elevatorId: el.id,
      action: 'select',
      floor: floorNumber,
    });
    if (this.previewMode === 'elevator') {
      this.setPreviewMode('none');
    }
    this.pushHudSnapshot(true);
  }

  public selectMallElevatorFloor(mallFloorNumber: number): void {
    const clamped = Math.max(
      1,
      Math.min(UNDERGROUND_MALL_FLOOR_COUNT, Math.round(mallFloorNumber)),
    );
    const targetY = getMallFloorY(clamped);
    const zone = getMallZoneForFloor(clamped);
    this.audio.unlock();
    this.activeSitSpot = null;
    this.playerState.x = UNDERGROUND_MALL_ELEVATOR_LOBBY.x;
    this.playerState.y = targetY;
    this.playerState.z = UNDERGROUND_MALL_ELEVATOR_LOBBY.z;
    this.playerState.vx = 0;
    this.playerState.vy = 0;
    this.playerState.vz = 0;
    this.playerState.yaw = Math.PI * 0.5;
    this.playerState.cameraYaw = Math.PI * 0.5;
    this.playerState.cameraPitch = 0.12;
    this.playerState.grounded = true;
    this.playerState.inWater = false;
    this.playerState.isUnderwater = false;
    this.transitRig.updateTrains(this.trains, this.worldElapsed, this.playerState.y, 0.016);
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.audio.playDoorLatch(true);
    this.audio.playCheckpoint();
    this.showActivityToast(`Tiba di Lantai B${clamped} · ${zone.name}`);
    if (this.previewMode === 'elevator') {
      this.setPreviewMode('none');
    } else {
      this.pushHudSnapshot(true);
    }
  }

  public openElevatorPanel(): void {
    if (this.phase !== 'playing' || !this.activeBlueprint || !this.activeElevatorState) return;
    const el = this.activeBlueprint.elevators.find(
      (e) => e.id === this.activeElevatorState?.elevatorId,
    );
    if (!el || !this.callbacks.onOpenElevator) return;
    triggerCharacterAction(this.playerAnimRuntime, 'press_button', 0.8, false);
    this.audio.playUiClick();
    this.setPreviewMode('elevator');
    this.callbacks.onOpenElevator({
      buildingName: this.activeBlueprint.name,
      elevatorId: el.id,
      currentFloor: this.activeElevatorState.currentFloor,
      targetFloor: this.activeElevatorState.targetFloor,
      moving: this.activeElevatorState.moving,
      floors: el.floors,
    });
  }

  private stepActiveElevatorWithSensor(elevDt: number) {
    if (!this.activeBlueprint || !this.activeElevatorState || !this.activeBuiltInterior) {
      return { arrivedFloor: null, doorsOpened: false, doorsClosed: false, deltaY: 0 };
    }
    const elevBlueprint = this.activeBlueprint.elevators[0];
    if (!elevBlueprint) {
      return { arrivedFloor: null, doorsOpened: false, doorsClosed: false, deltaY: 0 };
    }
    const entities: ElevatorSensorEntity[] = [
      { x: this.playerState.x, y: this.playerState.y, z: this.playerState.z },
    ];
    for (let i = 0; i < this.interiorNpcs.length; i++) {
      const npc = this.interiorNpcs[i];
      entities.push({ x: npc.x, y: npc.y, z: npc.z });
    }
    const activeBuildingId = this.activeBlueprint.buildingId;
    for (const remote of this.remoteAvatars.values()) {
      if (remote.state.target.currentBuilding === activeBuildingId) {
        entities.push({
          x: remote.state.target.position.x,
          y: remote.state.target.position.y,
          z: remote.state.target.position.z,
        });
      }
    }
    applyElevatorDoorSensor(this.activeElevatorState, elevBlueprint, entities);
    const events = stepElevatorRuntime(
      this.activeElevatorState,
      elevDt,
      elevBlueprint.floors,
    );
    this.activeBuiltInterior.syncElevator(this.activeElevatorState);
    return events;
  }

  public applyRemoteElevatorState(payload: ElevatorSyncPayload): void {
    if (
      !this.activeBlueprint ||
      this.activeBlueprint.buildingId !== payload.buildingId ||
      !this.activeElevatorState ||
      this.activeElevatorState.elevatorId !== payload.elevatorId
    ) {
      return;
    }
    const el = this.activeBlueprint.elevators.find((e) => e.id === payload.elevatorId);
    if (!el) return;
    const validCurrent = el.floors.some((f) => f.floorNumber === payload.currentFloor);
    const validTarget =
      payload.targetFloor === null || el.floors.some((f) => f.floorNumber === payload.targetFloor);
    if (!validCurrent || !validTarget) return;

    // Protect freshly issued local commands against out-of-order 1s session:state broadcasts
    const msSinceLocalCmd = Date.now() - this.lastLocalElevatorCommandAt;
    if (
      msSinceLocalCmd < 2500 &&
      this.activeElevatorState.moving &&
      payload.targetFloor !== this.activeElevatorState.targetFloor
    ) {
      return;
    }

    const wasInCabin = isPointInElevatorCabin(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      el,
      this.activeElevatorState.currentY,
      0.22,
    );
    if (Math.abs(this.activeElevatorState.currentY - payload.currentY) > 0.45) {
      this.activeElevatorState.currentY = payload.currentY;
    }
    this.activeElevatorState.currentFloor = payload.currentFloor;
    this.activeElevatorState.targetFloor = payload.targetFloor;
    this.activeElevatorState.direction = payload.direction;
    this.activeElevatorState.doorState = payload.doorState;
    if (Math.abs(this.activeElevatorState.doorProgress - payload.doorProgress) > 0.25) {
      this.activeElevatorState.doorProgress = payload.doorProgress;
    }
    this.activeElevatorState.moving = payload.moving;
    if (wasInCabin) {
      this.playerState.y = this.activeElevatorState.currentY;
      this.currentInteriorFloor = this.activeElevatorState.currentFloor;
    }
    this.activeBuiltInterior?.syncElevator(this.activeElevatorState);
  }

  private formatActivityTag(remote: RemotePlayerState): string | null {
    if (remote.emoteKind) {
      return remote.emoteKind.toUpperCase();
    }
    if (remote.animState === 'climb_stairs' || remote.animState === 'descend_stairs') {
      return 'Stairs';
    }
    if (remote.currentActivity === 'Answering Quiz') {
      return 'Quiz';
    }
    if (remote.currentBuilding) {
      return formatFloorCode(remote.currentFloor);
    }
    return null;
  }

  public setMultiplayerPlayers(selfPlayerId: string | null, players: RemotePlayerState[]): void {
    this.selfMultiplayerId = selfPlayerId;
    const activeIds = new Set<string>();
    let overlapAtDefaultSpawn = false;
    const nearDefaultSpawn =
      !this.activeBlueprint &&
      this.playerMode === 'on_foot' &&
      Math.hypot(this.playerState.x, this.playerState.z - 16) < 0.75;

    for (const p of players) {
      if (selfPlayerId && p.playerId === selfPlayerId) continue;
      if (p.connectionStatus === 'offline') continue;
      if (
        nearDefaultSpawn &&
        !p.currentBuilding &&
        Math.hypot(p.position.x - this.playerState.x, p.position.z - this.playerState.z) < 1.25
      ) {
        overlapAtDefaultSpawn = true;
      }
      activeIds.add(p.playerId);
      this.upsertRemotePlayer(p);
    }

    if (overlapAtDefaultSpawn && selfPlayerId) {
      let hash = 0;
      for (let i = 0; i < selfPlayerId.length; i++) {
        hash = (hash * 31 + selfPlayerId.charCodeAt(i)) | 0;
      }
      const laneOffsets = [-2.4, -1.45, 1.45, 2.4, -3.2, 3.2];
      const slotX = laneOffsets[Math.abs(hash) % laneOffsets.length];
      const slotZ = 16 + (((Math.abs(hash) >> 3) % 3) - 1) * 0.9;
      this.playerState.x = slotX;
      this.playerState.z = slotZ;
    }

    for (const existingId of [...this.remoteAvatars.keys()]) {
      if (!activeIds.has(existingId)) {
        this.removeRemotePlayer(existingId);
      }
    }
    this.pushHudSnapshot(true);
  }

  private getAvatarSignature(a: CharacterCustomization): string {
    return [
      a.outfitId,
      a.jacketColor,
      a.pantsColor,
      a.shoeColor,
      a.accessoryId,
      a.characterPresetId || '',
      a.bodyType || '',
      a.skinTone ?? '',
      a.hairStyle || '',
      a.hairColor ?? '',
      a.faceStyle || '',
      a.topStyle || '',
      a.pantsStyle || '',
      a.shoeStyle || '',
      a.hatId || '',
      a.glassesId || '',
      a.watchId || '',
      a.backpackId || '',
      a.neckId || '',
    ].join('_');
  }

  public upsertRemotePlayer(remote: RemotePlayerState): void {
    if (this.selfMultiplayerId && remote.playerId === this.selfMultiplayerId) return;
    if (remote.connectionStatus === 'offline') {
      this.removeRemotePlayer(remote.playerId);
      return;
    }

    const avatarSig = this.getAvatarSignature(remote.avatar);
    const existing = this.remoteAvatars.get(remote.playerId);
    if (existing) {
      existing.state.target = remote;
      existing.state.lastServerAt = remote.updatedAt;
      if (remote.emoteSeq && remote.emoteSeq !== existing.state.lastEmoteSeq && remote.emoteKind) {
        existing.state.lastEmoteSeq = remote.emoteSeq;
        existing.state.activeEmote = remote.emoteKind;
        if (remote.emoteKind !== 'sit') {
          triggerCharacterAction(
            existing.animRuntime,
            remote.emoteKind,
            remote.emoteKind === 'dance' ? 4.0 : 2.3,
            false,
            remote.emoteKind,
          );
        }
      }
      if (existing.lastAvatarSig !== avatarSig) {
        applyCharacterCustomization(existing.rig, remote.avatar);
        existing.lastAvatarSig = avatarSig;
      }
      existing.nameplate.update(
        remote.displayName,
        remote.connectionStatus === 'online',
        this.formatActivityTag(remote),
      );
      return;
    }

    const rig = createCharacterRig(this.contactShadowTex, false, {
      fabricBumpMap: this.textures.fabricBumpMap,
      leatherBumpMap: this.textures.leatherBumpMap,
    });
    applyCharacterCustomization(rig, remote.avatar);
    const nameplate = createPlayerNameplateRig(
      remote.displayName,
      remote.connectionStatus === 'online',
      this.formatActivityTag(remote),
    );
    rig.root.add(nameplate.sprite);
    rig.root.position.set(remote.position.x, remote.position.y, remote.position.z);
    rig.root.rotation.y = remote.rotation.yaw;
    this.scene.add(rig.root);

    this.remoteAvatars.set(remote.playerId, {
      state: createInterpolatedAvatar(remote),
      rig,
      animRuntime: createCharacterAnimRuntime(),
      nameplate,
      lastAvatarSig: avatarSig,
    });
  }

  public removeRemotePlayer(playerId: string): void {
    const entry = this.remoteAvatars.get(playerId);
    if (!entry) return;
    this.scene.remove(entry.rig.root);
    entry.nameplate.dispose();
    entry.rig.dispose();
    this.remoteAvatars.delete(playerId);
  }

  public clearRemotePlayers(): void {
    for (const id of [...this.remoteAvatars.keys()]) {
      this.removeRemotePlayer(id);
    }
    this.selfMultiplayerId = null;
  }

  public getLocalMultiplayerState() {
    const activeVehicle = this.getActiveVehicle();
    let movementState: PlayerMovementState = 'idle';
    if (this.activeTransitTrainId) {
      movementState = 'riding_transit';
    } else if (this.playerMode === 'flying') {
      movementState = 'flying';
    } else if (this.playerMode === 'driving') {
      movementState = 'driving';
    } else if (this.playerState.inWater) {
      movementState = this.playerState.isUnderwater ? 'diving' : 'swimming';
    } else if (!this.playerState.grounded) {
      movementState = 'jumping';
    } else if (this.playerState.isMoving) {
      movementState = this.playerState.isSprinting ? 'running' : 'walking';
    }

    const activeTrain = this.activeTransitTrainId
      ? this.trains.find((t) => t.id === this.activeTransitTrainId)
      : null;

    const currentActivity = activeTrain
      ? `Naik ${activeTrain.label}`
      : this.playerMode === 'flying'
      ? `Flying to ${this.flightSequence?.destCityName ?? 'City'}`
      : this.previewMode === 'quiz'
        ? 'Answering Quiz'
        : this.activeSitSpot
          ? 'Seated'
          : this.activeBlueprint
            ? `Inside ${this.activeBlueprint.name}`
            : this.playerMode === 'driving' && activeVehicle
              ? activeVehicle.kind === 'submarine'
                ? 'Diving Submarine'
                : `Driving ${activeVehicle.label}`
              : this.playerState.isUnderwater
                ? 'Diving Ocean Reef'
                : this.playerState.inWater
                  ? 'Swimming in Bay'
                  : this.missionRuntime.activeMission
                    ? `Mission: ${this.missionRuntime.activeMission.title}`
                    : 'Exploring City';

    return {
      position: {
        x: Math.round(this.playerState.x * 100) / 100,
        y: Math.round(this.playerState.y * 100) / 100,
        z: Math.round(this.playerState.z * 100) / 100,
      },
      rotation: { yaw: Math.round(this.playerState.yaw * 1000) / 1000 },
      movementState,
      animState: this.playerAnimRuntime.currentState,
      emoteKind: this.playerAnimRuntime.emoteKind,
      emoteSeq: this.playerAnimRuntime.emoteSeq,
      speed: Math.round(this.playerState.speed * 100) / 100,
      grounded: this.playerState.grounded,
      onStairs: this.prevOnStairs,
      onSeat: Boolean(this.activeSitSpot),
      climbingLadder: Boolean(this.activeLadder),
      turnDeltaYaw: Math.round(this.prevTurnDeltaYaw * 100) / 100,
      photoPose: this.previewMode === 'photo' ? this.photoState.pose : null,
      vehicleKind: activeVehicle ? activeVehicle.kind : null,
      currentBuilding: this.activeBlueprint ? this.activeBlueprint.buildingId : null,
      currentFloor: this.activeBlueprint ? this.currentInteriorFloor : 1,
      currentActivity,
      avatar: this.progression.customization,
    };
  }

  private stepRemoteAvatars(dt: number, elapsed: number): void {
    const localBuilding = this.activeBlueprint ? this.activeBlueprint.buildingId : null;
    const localFloor = this.activeBlueprint ? this.currentInteriorFloor : 1;
    const localElevator = this.activeBlueprint?.elevators[0];
    const localInElevator =
      localElevator && this.activeElevatorState
        ? isPointInElevatorCabin(
            this.playerState.x,
            this.playerState.y,
            this.playerState.z,
            localElevator,
            this.activeElevatorState.currentY,
            0.22,
          )
        : false;

    for (const entry of this.remoteAvatars.values()) {
      stepInterpolatedAvatar(entry.state, dt);
      const t = entry.state.target;
      const remoteInSharedElev =
        localInElevator &&
        Boolean(localElevator && this.activeElevatorState) &&
        isPointInElevatorCabin(
          t.position.x,
          t.position.y,
          t.position.z,
          localElevator!,
          this.activeElevatorState!.currentY,
          0.35,
        );
      const visible = shouldRenderRemoteAvatar(t, localBuilding, localFloor, {
        inSharedElevator: remoteInSharedElev,
      });
      entry.rig.root.visible = visible;
      if (!visible) continue;

      stepCharacterAnimRuntime(
        entry.animRuntime,
        {
          speed: entry.state.speed,
          vy: 0,
          grounded: entry.state.grounded,
          isSprinting: t.movementState === 'running',
          isMoving:
            entry.state.speed > 0.28 ||
            t.movementState === 'walking' ||
            t.movementState === 'running' ||
            t.movementState === 'swimming' ||
            t.movementState === 'diving',
          isDriving: t.movementState === 'driving',
          isMotorcycle:
            t.vehicleKind === 'motor' ||
            t.vehicleKind === 'vespa' ||
            t.vehicleKind === 'jetski' ||
            t.vehicleKind === 'speedboat' ||
            t.vehicleKind === 'classic' ||
            t.vehicleKind === 'yacht',
          onStairs: entry.state.onStairs,
          stairDirection: t.animState === 'descend_stairs' ? 'down' : t.animState === 'climb_stairs' ? 'up' : 'none',
          climbingLadder: entry.state.climbingLadder || t.animState === 'climb_ladder',
          climbSpeed: entry.state.speed,
          turnDeltaYaw: entry.state.turnDeltaYaw,
          photoPose: (entry.state.photoPose as PhotoModeState['pose'] | null) ?? null,
          backward: t.animState === 'walk_backward',
          sitting: entry.state.onSeat || t.animState === 'sit' || entry.state.photoPose === 'sit',
          swimming: t.movementState === 'swimming' || t.movementState === 'diving',
          underwater: t.movementState === 'diving',
          elapsedTime: elapsed,
        },
        dt,
      );
      applyArticulatedPoseToRig(
        entry.rig,
        entry.animRuntime.pose,
        entry.state.x,
        entry.state.y,
        entry.state.z,
        entry.state.yaw,
        entry.state.y,
        1,
      );
    }
  }

  private openNpcChat(npc: NpcState): void {
    assignNpcPersona(npc);
    this.clearTalkingNpcFlag();
    this.activeTalkingNpcId = npc.id;
    npc.isTalkingToPlayer = true;
    npc.isPaused = true;
    if (npc.activity !== 'sitting') {
      npc.activity = 'chatting';
    }
    npc.lastInteractionAt = Date.now();
    triggerCharacterAction(this.playerAnimRuntime, 'wave', 0.9, false);
    this.audio.playUiClick();

    const coordX = this.activeEntrance ? this.activeEntrance.doorX : this.playerState.x;
    const coordZ = this.activeEntrance ? this.activeEntrance.doorZ : this.playerState.z;
    const city = getCityAt(coordX, coordZ, CITY_LAYOUT);
    const district = getDistrictAt(coordX, coordZ, CITY_LAYOUT);

    if (npc.id.startsWith('npc_builder_') && !this.visitedDailyConstructionSites.has(npc.id)) {
      this.visitedDailyConstructionSites.add(npc.id);
      this.recordDailyProgress('city_builder', 1);
    }

    this.setPreviewMode('npc_chat');
    this.callbacks.onOpenNpcChat?.({
      npcId: npc.id,
      name: npc.name || 'Warga Kota',
      role: npc.role || 'Penduduk Lokal',
      personality: npc.personality || 'Ramah dan senang mengamati kehidupan kota.',
      mood: npc.mood || 'friendly',
      currentThought: npc.currentThought || 'Sedang menikmati suasana kota.',
      currentGoal: npc.currentGoal || 'patrol_observe',
      activity: npc.activity || 'chatting',
      worldContext: {
        cityName: city.name,
        districtName: district.name,
        buildingName: this.activeBlueprint ? this.activeBlueprint.name : null,
        floorNumber: this.activeBlueprint ? this.currentInteriorFloor : null,
        weather: this.weather,
        timeOfDay: this.timeOfDay,
        dailyMissionsSummary: summarizeDailyMissionsForAi(this.dailyMissionsState),
        cityConstructionSummary: summarizeConstructionForAi(this.cityConstructionState),
      },
    });
  }

  private clearTalkingNpcFlag(): void {
    if (!this.activeTalkingNpcId) return;
    for (const n of this.npcs) {
      if (n.id === this.activeTalkingNpcId || n.isTalkingToPlayer) {
        n.isTalkingToPlayer = false;
      }
    }
    for (const n of this.interiorNpcs) {
      if (n.id === this.activeTalkingNpcId || n.isTalkingToPlayer) {
        n.isTalkingToPlayer = false;
      }
    }
    this.activeTalkingNpcId = null;
  }

  public applyNpcMindOutcome(
    npcId: string,
    outcome: { internalThought?: string; mood?: NpcMood; nextGoal?: NpcGoal },
  ): void {
    const npc =
      this.npcs.find((n) => n.id === npcId) ||
      this.interiorNpcs.find((n) => n.id === npcId);
    if (!npc) return;
    if (outcome.internalThought) {
      npc.currentThought = outcome.internalThought;
    }
    if (outcome.mood) {
      npc.mood = outcome.mood;
    }
    if (outcome.nextGoal) {
      npc.currentGoal = outcome.nextGoal;
    }
    npc.chatCount = (npc.chatCount ?? 0) + 1;
    npc.thoughtTimer = 10;
  }

  private openQuizForKiosk(kiosk: QuizKioskPlacement): void {
    const activeQs = getActiveQuestions(this.questionDb);
    const targetQ =
      activeQs.find((q) => q.id === kiosk.nextQuestionId) ||
      activeQs.find((q) => kiosk.questionIds.includes(q.id));
    if (!targetQ) {
      this.showActivityToast('No active questions at this terminal yet.');
      return;
    }
    const style = kiosk.visualStyle ?? 'terminal';
    if (style === 'book' || style === 'card' || style === 'scroll') {
      triggerCharacterAction(this.playerAnimRuntime, 'examine_book', 1.5, false);
    } else if (style === 'tablet') {
      triggerCharacterAction(this.playerAnimRuntime, 'use_tablet', 1.5, false);
    } else if (style === 'crystal' || style === 'artifact') {
      triggerCharacterAction(this.playerAnimRuntime, 'pickup', 1.2, false);
    } else {
      triggerCharacterAction(this.playerAnimRuntime, 'press_button', 1.0, false);
    }
    const challenge = toPlayerQuestion(targetQ, this.questionDb, this.quizProgress);
    this.audio.playUiClick();
    this.setPreviewMode('quiz');
    this.callbacks.onOpenQuiz?.(challenge);
  }

  public getPhotoModeState(): PhotoModeState {
    return { ...this.photoState };
  }

  public enterPhotoMode(): boolean {
    if (this.phase !== 'playing' || this.playerMode !== 'on_foot' || this.activeLadder || this.buildingTransition) {
      return false;
    }
    this.photoState = {
      ...this.photoState,
      active: true,
      orbitYaw: this.playerState.yaw + Math.PI - 0.42,
      orbitPitch: 0.14,
    };
    this.callbacks.onPhotoModeChange?.({ ...this.photoState });
    this.setPreviewMode('photo');
    this.audio.playUiClick();
    return true;
  }

  public exitPhotoMode(): void {
    if (!this.photoState.active && this.previewMode !== 'photo') return;
    this.photoState = { ...this.photoState, active: false };
    this.applyStableCameraFov(this.activeBlueprint ? 'interior' : 'exterior');
    this.callbacks.onPhotoModeChange?.({ ...this.photoState });
    this.setPreviewMode('none');
    this.audio.playUiClick();
  }

  public updatePhotoModeState(patch: Partial<PhotoModeState>): void {
    this.photoState = { ...this.photoState, ...patch };
    if (patch.fov !== undefined && this.previewMode === 'photo') {
      this.camera.fov = this.photoState.fov;
      this.camera.updateProjectionMatrix();
    }
    this.callbacks.onPhotoModeChange?.({ ...this.photoState });
  }

  public capturePhotoSnapshot(): string | null {
    this.audio.playCheckpoint();
    this.updatePhotoModeCamera(0.05);
    this.renderer.render(this.scene, this.camera);
    const glCanvas = this.renderer.domElement;
    if (this.photoState.filter === 'natural') {
      return glCanvas.toDataURL('image/png');
    }
    const offscreen = document.createElement('canvas');
    offscreen.width = glCanvas.width;
    offscreen.height = glCanvas.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return glCanvas.toDataURL('image/png');
    const filterCss =
      this.photoState.filter === 'golden'
        ? 'sepia(0.28) saturate(1.24) contrast(1.06) brightness(1.04)'
        : this.photoState.filter === 'cinema'
          ? 'contrast(1.18) saturate(0.84) brightness(0.95)'
          : 'saturate(1.38) contrast(1.08) brightness(1.03)';
    ctx.filter = filterCss;
    ctx.drawImage(glCanvas, 0, 0);
    return offscreen.toDataURL('image/png');
  }

  public setPreviewMode(
    mode:
      | 'none'
      | 'customize'
      | 'garage'
      | 'teacher'
      | 'quiz'
      | 'session'
      | 'pin'
      | 'elevator'
      | 'shop'
      | 'flight'
      | 'emotes'
      | 'social'
      | 'photo'
      | 'npc_chat'
      | 'billboard'
      | 'world_map'
      | 'historical_exhibit'
      | 'bible_story'
      | 'bible_archive',
  ): void {
    this.previewMode = mode;
    if (mode !== 'npc_chat') {
      this.clearTalkingNpcFlag();
    }
    if (mode !== 'photo' && this.photoState.active) {
      this.photoState = { ...this.photoState, active: false };
      this.callbacks.onPhotoModeChange?.({ ...this.photoState });
    }
    if (mode !== 'none') {
      this.clearHeldInputs();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      if (mode === 'customize') {
        this.playerRig.root.visible = true;
        this.snapCustomizePreviewCamera();
        this.renderer.render(this.scene, this.camera);
      } else if (mode === 'photo') {
        this.playerRig.root.visible = true;
        this.camera.fov = this.photoState.fov;
        this.camera.updateProjectionMatrix();
        this.updatePhotoModeCamera(0.2);
        this.renderer.render(this.scene, this.camera);
      }
    } else if (this.playerMode === 'driving') {
      const activeV = this.getActiveVehicle();
      if (activeV && !VEHICLE_SPECS[activeV.kind].openRider && !VEHICLE_SPECS[activeV.kind].isMotorcycle) {
        this.playerRig.root.visible = false;
      }
    } else {
      this.applyStableCameraFov(this.activeBlueprint ? 'interior' : 'exterior');
      this.camInitialized = false;
      if (this.activeBlueprint) {
        this.snapInteriorCamera();
      } else {
        this.snapCameraBehindPlayer();
      }
      this.renderer.render(this.scene, this.camera);
    }
    this.pushHudSnapshot(true);
  }

  private cleanupInterior(): void {
    this.disposeKioskRigs(this.interiorKioskRigs);
    this.interiorKiosks = [];
    if (this.activeBuiltInterior) {
      this.scene.remove(this.activeBuiltInterior.group);
      this.activeBuiltInterior.dispose();
      this.activeBuiltInterior = null;
    }
    this.activeBlueprint = null;
    this.activeEntrance = null;
    this.activeInteriorDoors = [];
    this.activeElevatorState = null;
    this.activeSitSpot = null;
    this.activeLadder = null;
    this.activeRooftop = null;
    this.currentInteriorFloor = 1;
    this.prevInteriorFloor = 1;
    this.outdoorReturnState = null;
    this.buildingTransition = null;
    this.transitionFade = 0;
    this.builtCity.group.visible = true;
    this.skyLifeRig.group.visible = true;
    this.outdoorKioskRigs.forEach((kr) => {
      kr.group.visible = true;
    });
    this.builtCity.exteriorDoors.forEach((rig) => {
      rig.targetOpen = false;
      rig.setOpenProgress(0);
    });
    delete document.body.dataset.interior;
  }

  private resetWorldState(resetProgression = true): void {
    this.cleanupInterior();
    this.applyTimeOfDayImmediate(this.timeOfDay);
    this.playerState = createInitialPlayerState(CITY_LAYOUT);
    this.playerAnimRuntime = createCharacterAnimRuntime();
    this.activeSitSpot = null;
    this.prevOnStairs = false;
    this.npcs = createInitialNpcs(CITY_LAYOUT);
    this.vehicles = createInitialVehicles(CITY_LAYOUT);
    this.missionRuntime = createInitialMissionRuntime();
    this.missionRuntime.money = STARTING_CASH;
    if (resetProgression) {
      this.progression = createInitialProgressionState();
      this.explorationTracker = createInitialExplorationTracker();
      this.quizProgress = this.questionRepo.resetPlayerProgress();
      this.dailyMissionsState = createDailyMissionsState();
      this.cityConstructionState = createInitialCityConstructionState();
      this.offlineConstructionSummary = null;
      this.visitedDailyBuildingIds.clear();
      this.visitedDailyConstructionSites.clear();
      this.lastDailyTravelDistance = 0;
      this.rebuildOutdoorQuizKiosks();
      this.lastMilestoneDistance = 0;
      this.prevWantedLevel = 0;
      this.lastSavedAt = null;
    }
    applyCharacterCustomization(this.playerRig, this.progression.customization);
    this.syncGarageVehicleInWorld(false);
    this.activeVehicleId = null;
    this.activeTransitTrainId = null;
    this.flightSequence = null;
    this.flightJetGroup.visible = false;
    this.playerMode = 'on_foot';
    this.playerRig.root.visible = true;
    this.drivingCamOrbitYaw = 0;
    this.cameraTrauma = 0;
    this.activityToast = null;
    this.activityToastTimer = 0;
    document.body.dataset.mode = this.playerMode;
  }

  private syncGarageVehicleInWorld(repositionNearPlayer: boolean): void {
    const kind = this.progression.activeGarageVehicle;
    const paint = this.progression.vehicleColors[kind];
    let idx = this.vehicles.findIndex((v) => v.id === 'veh_player_garage');
    const spec = VEHICLE_SPECS[kind];

    const isMarine = spec.domain === 'water' || spec.domain === 'submersible';
    const isAir = spec.domain === 'air';
    const spawnDraft = spec.draftDepth ?? 0.35;

    if (idx === -1) {
      const initLandPos =
        !isMarine && !isAir
          ? findNearestOffRoadParkingPos(11.5, 22.0, CITY_LAYOUT, spec.width * 0.5 + 0.35, 1.45)
          : null;
      const sx = isMarine ? 120 : isAir ? 9.5 : (initLandPos?.x ?? 11.5);
      const sz = isMarine ? 48 : isAir ? 24.5 : (initLandPos?.z ?? 22.0);
      const personal: VehicleState = {
        id: 'veh_player_garage',
        kind,
        label: `My ${spec.label}`,
        x: sx,
        y: isMarine
          ? WATER_SURFACE_Y - spawnDraft
          : isAir
            ? getHelicopterSurfaceHeightAt(sx, sz, 0, CITY_LAYOUT)
            : getGroundHeightAt(sx, sz, CITY_LAYOUT),
        z: sz,
        yaw: 0,
        speed: 0,
        pitch: 0,
        verticalSpeed: 0,
        steerAngle: 0,
        wheelSpin: 0,
        leanAngle: 0,
        rotorSpin: 0,
        color: paint,
        isPolice: false,
        occupant: 'none',
        sirenPhase: 0,
        isBraking: false,
        aiLoopIndex: 0,
        aiWaypointIndex: 0,
        aiCruiseSpeed: 0,
        aiStopTimer: 0,
        aiAvoidSide: 1,
        aiAvoidTimer: 0,
        aiStuckTimer: 0,
      };
      this.vehicles.push(personal);
      const rig = createVehicleRig(personal, this.contactShadowTex, !this.isSoftwareGl);
      animateVehicleRig(rig, personal, 0, false);
      this.scene.add(rig.root);
      this.vehicleRigs.push(rig);
      idx = this.vehicles.length - 1;
    }

    const veh = this.vehicles[idx];
    const kindChanged = veh.kind !== kind;
    veh.kind = kind;
    veh.label = `My ${spec.label}`;
    veh.color = paint;

    if (kindChanged) {
      const oldRig = this.vehicleRigs[idx];
      this.scene.remove(oldRig.root);
      oldRig.dispose();
      const newRig = createVehicleRig(veh, this.contactShadowTex, !this.isSoftwareGl);
      this.scene.add(newRig.root);
      this.vehicleRigs[idx] = newRig;
    } else {
      setVehiclePaintColor(this.vehicleRigs[idx], paint);
    }

    if (repositionNearPlayer) {
      veh.parkedInteriorBuildingId = undefined;
      const fwdX = -Math.sin(this.playerState.yaw);
      const fwdZ = -Math.cos(this.playerState.yaw);
      const rightX = Math.cos(this.playerState.yaw);
      const rightZ = -Math.sin(this.playerState.yaw);
      if (isMarine) {
        const tx = this.playerState.x + fwdX * 5.2 + rightX * 1.5;
        const tz = this.playerState.z + fwdZ * 5.2 + rightZ * 1.5;
        const nearWater = getWaterInfoAt(tx, tz, this.playerState.y, CITY_LAYOUT);
        if (nearWater.inWater && nearWater.depth >= spawnDraft + 0.5) {
          veh.x = tx;
          veh.z = tz;
          veh.y = nearWater.waterSurfaceY - spawnDraft;
          veh.yaw = this.playerState.yaw;
        } else {
          // Deliver to nearest harbor dock when player calls from inland
          const libertyPier = { x: 124, z: 48, yaw: -Math.PI * 0.5 };
          const emeraldMarina = { x: 214, z: 22, yaw: Math.PI * 0.5 };
          const distLib = Math.hypot(this.playerState.x - libertyPier.x, this.playerState.z - libertyPier.z);
          const distEm = Math.hypot(this.playerState.x - emeraldMarina.x, this.playerState.z - emeraldMarina.z);
          const dock = distEm < distLib ? emeraldMarina : libertyPier;
          veh.x = dock.x;
          veh.z = dock.z;
          veh.y = WATER_SURFACE_Y - spawnDraft;
          veh.yaw = dock.yaw;
        }
        veh.pitch = 0;
        veh.verticalSpeed = 0;
      } else if (isAir) {
        const tx = this.playerState.x + rightX * 4.0 + fwdX * 2.5;
        const tz = this.playerState.z + rightZ * 4.0 + fwdZ * 2.5;
        const resolved = resolveCircleAABBCollision(tx, tz, 2.2, this.playerState.y, 2.5, CITY_LAYOUT);
        veh.x = resolved.x;
        veh.z = resolved.z;
        veh.y = getHelicopterSurfaceHeightAt(veh.x, veh.z, this.playerState.y + 1.5, CITY_LAYOUT);
        veh.yaw = this.playerState.yaw;
        veh.pitch = 0;
        veh.leanAngle = 0;
        veh.verticalSpeed = 0;
      } else {
        const tx = this.playerState.x + rightX * 3.4 + fwdX * 1.5;
        const tz = this.playerState.z + rightZ * 3.4 + fwdZ * 1.5;
        const safePark = findNearestOffRoadParkingPos(tx, tz, CITY_LAYOUT, spec.width * 0.5 + 0.35, 1.45);
        veh.x = safePark.x;
        veh.z = safePark.z;
        veh.y = getGroundHeightAt(veh.x, veh.z, CITY_LAYOUT);
        veh.yaw = this.playerState.yaw;
        veh.pitch = 0;
        veh.verticalSpeed = 0;
      }
      veh.speed = 0;
      veh.occupant = 'none';
    }
    animateVehicleRig(this.vehicleRigs[idx], veh, 0, false);
  }

  public buyOrSelectVehicle(kind: VehicleKind): { success: boolean; message: string } {
    const res = purchaseVehicle(this.missionRuntime.money, this.progression, kind);
    this.missionRuntime.money = res.money;
    if (res.success) {
      this.audio.playCash();
      this.syncGarageVehicleInWorld(false);
      this.saveGame(true);
      this.showActivityToast(res.message);
    } else {
      this.audio.playError();
    }
    this.pushHudSnapshot(true);
    return { success: res.success, message: res.message };
  }

  public selectOwnedVehicle(kind: VehicleKind): boolean {
    const ok = selectGarageVehicle(this.progression, kind);
    if (ok) {
      this.audio.playUiClick();
      this.syncGarageVehicleInWorld(false);
      this.saveGame(true);
      this.pushHudSnapshot(true);
    }
    return ok;
  }

  public deliverGarageVehicle(): void {
    if (this.activeBlueprint) {
      this.audio.playError();
      this.showActivityToast('Exit the building to summon your Garage vehicle.');
      return;
    }
    if (this.playerMode === 'driving') {
      this.audio.playError();
      this.showActivityToast('Exit your current vehicle to call Garage delivery.');
      return;
    }
    this.audio.playCash();
    this.syncGarageVehicleInWorld(true);
    const kind = this.progression.activeGarageVehicle;
    const spec = VEHICLE_SPECS[kind];
    const veh = this.vehicles.find((v) => v.id === 'veh_player_garage');
    const dist = veh ? Math.hypot(veh.x - this.playerState.x, veh.z - this.playerState.z) : 0;
    if ((spec.domain === 'water' || spec.domain === 'submersible') && dist > 18) {
      this.showActivityToast(`Delivered ${spec.label} to Harbor Marina!`);
    } else {
      this.showActivityToast(`Delivered ${spec.label} nearby!`);
    }
    this.pushHudSnapshot(true);
  }

  public setVehiclePaint(kind: VehicleKind, color: number): void {
    this.progression.vehicleColors[kind] = color;
    this.audio.playUiClick();
    if (this.progression.activeGarageVehicle === kind) {
      this.syncGarageVehicleInWorld(false);
    }
    this.saveGame(true);
    this.renderer.render(this.scene, this.camera);
    this.pushHudSnapshot(true);
  }

  public buyVehicleUpgrade(
    kind: VehicleKind,
    slot: keyof VehicleUpgradeLevels,
  ): { success: boolean; message: string } {
    const res = purchaseVehicleUpgrade(this.missionRuntime.money, this.progression, kind, slot);
    this.missionRuntime.money = res.money;
    if (res.success) {
      this.audio.playCash();
      this.saveGame(true);
      this.showActivityToast(res.message);
    } else {
      this.audio.playError();
    }
    this.pushHudSnapshot(true);
    return { success: res.success, message: res.message };
  }

  public buyOrEquipOutfit(outfitId: OutfitId): { success: boolean; message: string } {
    const res = purchaseOrEquipOutfit(this.missionRuntime.money, this.progression, outfitId);
    this.missionRuntime.money = res.money;
    if (res.success) {
      this.audio.playCash();
      applyCharacterCustomization(this.playerRig, this.progression.customization);
      this.saveGame(true);
      this.showActivityToast(res.message);
      this.renderer.render(this.scene, this.camera);
    } else {
      this.audio.playError();
    }
    this.pushHudSnapshot(true);
    return { success: res.success, message: res.message };
  }

  public buyOrEquipAccessory(accessoryId: AccessoryId): { success: boolean; message: string } {
    const res = purchaseOrEquipAccessory(this.missionRuntime.money, this.progression, accessoryId);
    this.missionRuntime.money = res.money;
    if (res.success) {
      this.audio.playCash();
      applyCharacterCustomization(this.playerRig, this.progression.customization);
      this.saveGame(true);
      this.showActivityToast(res.message);
      this.renderer.render(this.scene, this.camera);
    } else {
      this.audio.playError();
    }
    this.pushHudSnapshot(true);
    return { success: res.success, message: res.message };
  }

  public setCustomizationColors(
    colors: Partial<
      Pick<
        CharacterCustomization,
        'skinTone' | 'hairColor' | 'jacketColor' | 'pantsColor' | 'shoeColor'
      >
    >,
  ): void {
    Object.assign(this.progression.customization, colors);
    this.audio.playUiClick();
    applyCharacterCustomization(this.playerRig, this.progression.customization);
    this.saveGame(true);
    this.renderer.render(this.scene, this.camera);
    this.pushHudSnapshot(true);
  }

  public setCharacterAppearance(patch: Partial<CharacterCustomization>): void {
    const merged = normalizeCharacterCustomization({
      ...this.progression.customization,
      ...patch,
    });
    this.progression.customization = merged;
    this.audio.playUiClick();
    applyCharacterCustomization(this.playerRig, this.progression.customization);
    this.saveGame(true);
    this.renderer.render(this.scene, this.camera);
    this.pushHudSnapshot(true);
  }

  public saveGame(silent = false): boolean {
    const payload: SaveGameData = {
      version: 1,
      savedAt: Date.now(),
      money: this.missionRuntime.money,
      health: Math.round(this.playerState.health),
      completedMissionIds: [...this.missionRuntime.completedIds],
      progression: cloneProgression(this.progression),
      settings: {
        ...this.settings,
        muted: this.audio.isMuted(),
        musicEnabled: this.audio.isMusicEnabled(),
        timeOfDay: this.timeOfDay,
        weather: this.weather,
      },
      playerPos: this.outdoorReturnState
        ? {
            x: this.outdoorReturnState.x,
            y: this.outdoorReturnState.y,
            z: this.outdoorReturnState.z,
            yaw: this.outdoorReturnState.yaw,
          }
        : {
            x: this.playerState.x,
            y: this.playerState.y,
            z: this.playerState.z,
            yaw: this.playerState.yaw,
          },
      quizProgress: this.quizProgress,
      dailyMissions: this.dailyMissionsState,
      cityConstruction: {
        ...this.cityConstructionState,
        lastUpdatedAt: Date.now(),
      },
    };
    const ok = saveGameToStorage(payload);
    if (ok) {
      this.lastSavedAt = payload.savedAt;
      if (!silent) {
        this.audio.playCheckpoint();
        this.showActivityToast('Progress saved to local storage!');
      }
      this.pushHudSnapshot(true);
    }
    return ok;
  }

  public loadGame(): boolean {
    const saved = loadGameFromStorage();
    if (!saved) {
      this.audio.playError();
      return false;
    }

    this.audio.unlock();
    this.audio.playCheckpoint();
    this.resetWorldState(false);

    this.missionRuntime.money = saved.money;
    this.missionRuntime.completedIds = [...saved.completedMissionIds];
    this.progression = cloneProgression(saved.progression);
    if (saved.quizProgress) {
      this.quizProgress = {
        completedQuestionIds: [...saved.quizProgress.completedQuestionIds],
        lockedQuestionIds: [...saved.quizProgress.lockedQuestionIds],
        earnedPoints: saved.quizProgress.earnedPoints,
        history: [],
      };
      this.questionRepo.savePlayerProgress(this.quizProgress);
      this.knowledgePoints = Math.max(this.knowledgePoints, saved.quizProgress.earnedPoints);
    }
    const nowMs = Date.now();
    this.dailyMissionsState = normalizeDailyMissionsState(saved.dailyMissions, nowMs);
    const normalizedCons = normalizeCityConstructionState(saved.cityConstruction, nowMs);
    const offlineWork = applyOfflineCityWork(normalizedCons, nowMs);
    this.cityConstructionState = offlineWork.state;
    this.offlineConstructionSummary = null;
    this.constructionWorldRig.update(this.cityConstructionState, this.worldElapsed);
    this.lastDailyTravelDistance = this.progression.totalDistance;

    this.settings = { ...saved.settings };
    this.lastSavedAt = saved.savedAt;

    this.timeOfDay = this.settings.timeOfDay;
    this.weather = this.settings.weather || 'sunny';
    this.weatherCycleTimer = 0;
    this.applyTimeOfDayImmediate(this.timeOfDay);
    this.applyGraphicsQualitySettings(this.settings.graphicsQuality);
    this.audio.setMuted(this.settings.muted);
    this.audio.setMusicEnabled(this.settings.musicEnabled);
    this.callbacks.onMuteChange(this.settings.muted);

    if (saved.playerPos) {
      this.playerState.x = saved.playerPos.x;
      const savedWater = getWaterInfoAt(saved.playerPos.x, saved.playerPos.z, saved.playerPos.y, CITY_LAYOUT);
      if (savedWater.inWater && savedWater.depth > 1.2 && saved.playerPos.y < savedWater.waterSurfaceY - 0.15) {
        this.playerState.y = Math.max(savedWater.seabedY + 0.1, Math.min(savedWater.waterSurfaceY - 0.85, saved.playerPos.y));
        this.playerState.inWater = true;
        this.playerState.grounded = false;
        this.playerState.isUnderwater = this.playerState.y < savedWater.waterSurfaceY - 1.48;
      } else {
        this.playerState.y = getGroundHeightAt(saved.playerPos.x, saved.playerPos.z, CITY_LAYOUT);
        this.playerState.inWater = false;
        this.playerState.isUnderwater = false;
      }
      this.playerState.z = saved.playerPos.z;
      this.playerState.yaw = saved.playerPos.yaw;
      this.playerState.cameraYaw = saved.playerPos.yaw;
    }
    this.playerState.health = saved.health;
    this.lastMilestoneDistance = Math.floor(this.progression.totalDistance / 250) * 250;

    applyCharacterCustomization(this.playerRig, this.progression.customization);
    this.syncGarageVehicleInWorld(false);
    this.rebuildOutdoorQuizKiosks();
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.lastTickTime = performance.now();
    this.setPhase('playing', true);
    this.showActivityToast(
      offlineWork.report ? offlineWork.report.summaryText : 'Saved game loaded!',
      offlineWork.report ? 5.0 : 3.2,
    );
    this.renderer.domElement.focus();
    return true;
  }

  public newGame(): void {
    clearSavedGame();
    this.startGame();
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.resetWorldState(true);
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.setPhase('playing', true);
    this.renderer.domElement.focus();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.audio.playUiClick();
    this.setPhase('paused', true);
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.audio.playUiClick();
    this.lastTickTime = performance.now();
    this.setPhase('playing', true);
    this.renderer.domElement.focus();
  }

  public restartGame(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.resetWorldState(true);
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.lastTickTime = performance.now();
    this.setPhase('playing', true);
    this.renderer.domElement.focus();
  }

  public returnToMenu(): void {
    this.audio.playUiClick();
    this.previewMode = 'none';
    this.resetWorldState(true);
    this.camInitialized = false;
    this.setPhase('title', true);
  }

  public toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.settings.muted = next;
    if (!next) {
      this.audio.unlock();
      this.audio.playUiClick();
    }
    this.callbacks.onMuteChange(next);
    this.pushHudSnapshot(true);
    return next;
  }

  public setMobileMove(x: number, y: number): void {
    this.input.moveX = Math.max(-1, Math.min(1, x));
    this.input.moveY = Math.max(-1, Math.min(1, y));
  }

  public setMobileSprint(active: boolean): void {
    this.input.sprint = active;
  }

  public triggerMobileJump(held: boolean): void {
    if (held && !this.input.jumpHeld) {
      this.input.jumpJustPressed = true;
    }
    this.input.jumpHeld = held;
    this.drivingInput.ascend = held;
  }

  public triggerMobileDive(held: boolean): void {
    this.input.diveHeld = held;
    this.drivingInput.dive = held;
  }

  public setMobileDrivingInput(field: keyof DrivingInputState, held: boolean): void {
    this.audio.unlock();
    this.drivingInput[field] = held;
  }

  private getActiveVehicle(): VehicleState | null {
    if (!this.activeVehicleId) return null;
    return this.vehicles.find((v) => v.id === this.activeVehicleId) || null;
  }

  public jumpTrainToStation(stationId: string): void {
    if (!this.activeTransitTrainId) return;
    const tr = this.trains.find((t) => t.id === this.activeTransitTrainId);
    const st = RAIL_STATIONS.find((s) => s.id === stationId);
    if (!tr || !st || st.lineId !== tr.lineId) return;
    const line = RAIL_LINES.find((l) => l.id === tr.lineId);
    if (!line) return;

    const targetDist = getStationStopDistance(tr.lineId, st.id);
    tr.distanceAlong = targetDist;
    tr.speed = 0;
    tr.dwellTimer = 3.5;
    tr.currentStationId = st.id;
    const pose = evaluateRailLinePose(line, tr.distanceAlong, tr.direction);
    tr.x = pose.x;
    tr.y = pose.y;
    tr.z = pose.z;
    tr.yaw = pose.yaw;
    tr.pitch = pose.pitch;
    tr.inTunnel = pose.inTunnel;

    this.playerState.x = tr.x;
    this.playerState.y = tr.y + 0.45;
    this.playerState.z = tr.z;
    this.playerState.yaw = tr.yaw;
    this.transitRig.updateTrains(this.trains, this.worldElapsed, this.playerState.y);
    this.camInitialized = false;
    this.audio.playCheckpoint();
    this.showActivityToast(`Tiba di ${st.name}!`);
    this.pushHudSnapshot(true);
  }

  public disembarkActiveTrain(): void {
    if (!this.activeTransitTrainId) return;
    const tr = this.trains.find((t) => t.id === this.activeTransitTrainId);
    this.activeTransitTrainId = null;
    this.playerRig.root.visible = true;
    this.drivingCamOrbitYaw = 0;

    if (tr) {
      // Drop cleanly onto current station platform, or nearest station on line if mid-tunnel
      let targetSt = tr.currentStationId
        ? RAIL_STATIONS.find((s) => s.id === tr.currentStationId)
        : undefined;
      if (!targetSt) {
        let bestD = Infinity;
        for (const s of RAIL_STATIONS) {
          if (s.lineId !== tr.lineId) continue;
          const d = Math.hypot(s.platformX - tr.x, s.platformZ - tr.z);
          if (d < bestD) {
            bestD = d;
            targetSt = s;
          }
        }
      }
      if (targetSt) {
        this.playerState.x = targetSt.platformX;
        this.playerState.y = targetSt.platformY;
        this.playerState.z = targetSt.platformZ;
        this.playerState.yaw = targetSt.platformYaw;
        this.playerState.cameraYaw = targetSt.platformYaw;
        this.showActivityToast(`Turun di ${targetSt.name}`);
      } else {
        this.playerState.y = getGroundHeightAt(tr.x, tr.z, CITY_LAYOUT, tr.y);
      }
    }

    this.playerState.vx = 0;
    this.playerState.vy = 0;
    this.playerState.vz = 0;
    this.playerState.speed = 0;
    this.playerState.grounded = true;
    this.playerState.inWater = false;
    this.playerState.isUnderwater = false;
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.audio.playDoorLatch(false);
    this.pushHudSnapshot(true);
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing' || this.buildingTransition || this.previewMode !== 'none') return;
    this.audio.unlock();
    if (this.activeTransitTrainId) {
      this.disembarkActiveTrain();
      return;
    }

    // Indoor interactions: exit door, underground garage gate, parked cars, partition doors, elevator call/panel, seats, or collectibles
    if (this.activeBlueprint) {
      if (this.playerMode === 'driving') {
        const activeV = this.getActiveVehicle();
        if (!activeV) return;
        const gate = this.activeBlueprint.garageGate;
        const portal =
          this.activeGaragePortal ??
          CITY_LAYOUT.garagePortals.find((gp) => gp.buildingId === this.activeBlueprint!.buildingId);
        if (
          gate &&
          portal &&
          Math.abs(activeV.y - gate.y) < 2.2 &&
          Math.hypot(activeV.x - gate.x, activeV.z - (gate.z - 1.2)) <= 3.8
        ) {
          this.exitBasementWithVehicle(portal, activeV);
          return;
        }
        const spec = VEHICLE_SPECS[activeV.kind];
        activeV.occupant = 'none';
        activeV.isBraking = true;
        const openRider = Boolean(spec.openRider || spec.isMotorcycle);
        const seat = computeVehicleSeatWorldPos(activeV);
        const exit = findSafeInteriorVehicleExitPos(
          activeV,
          this.activeBlueprint,
          this.activeInteriorDoors,
          this.activeElevatorState,
        );
        this.transitionStartPos = {
          x: seat.x,
          y: activeV.y + (openRider ? 0.14 : 0.04),
          z: seat.z,
          yaw: activeV.yaw,
        };
        this.transitionEndPos = { x: exit.x, y: exit.y, z: exit.z, yaw: activeV.yaw };
        this.transitionTimer = 0;
        this.transitionDuration = 0.22;
        this.playerMode = 'exiting';
        this.playerRig.root.visible = true;
        this.playerState.cameraYaw = activeV.yaw + this.drivingCamOrbitYaw;
        this.drivingCamOrbitYaw = 0;
        document.body.dataset.mode = this.playerMode;
        this.audio.playDoorClunk(false);
        this.audio.updateEngineSound(false, 0, 1);
        this.pushHudSnapshot(true);
        return;
      }

      if (this.playerMode !== 'on_foot') return;

      const nearInt = findNearestInteriorInteractable(
        this.playerState.x,
        this.playerState.y,
        this.playerState.z,
        this.activeBlueprint,
        this.activeInteriorDoors,
        this.currentInteriorFloor,
        this.activeElevatorState,
      );
      const nearIntVehicle = findNearestInteractableVehicle(
        this.playerState.x,
        this.playerState.z,
        this.vehicles,
        VEHICLE_INTERACT_RANGE,
        this.playerState.y,
        this.activeBlueprint.buildingId,
      );
      const nearQuiz = findNearestQuizKiosk(
        this.playerState.x,
        this.playerState.y,
        this.playerState.z,
        this.interiorKiosks,
      );
      const nearNpc = findNearestTalkableNpc(
        this.playerState.x,
        this.playerState.y,
        this.playerState.z,
        this.interiorNpcs,
        2.75,
      );

      if (nearQuiz && (!nearInt || Math.hypot(nearQuiz.x - this.playerState.x, nearQuiz.z - this.playerState.z) < 2.2)) {
        this.openQuizForKiosk(nearQuiz);
        return;
      }

      if (nearNpc && (!nearInt || nearNpc.distance < 1.9)) {
        this.openNpcChat(nearNpc.npc);
        return;
      }

      if (
        nearIntVehicle &&
        (!nearInt ||
          Math.hypot(nearIntVehicle.x - this.playerState.x, nearIntVehicle.z - this.playerState.z) <
            nearInt.distance)
      ) {
        this.enterVehicle(nearIntVehicle);
        return;
      }

      if (!nearInt) {
        if (nearIntVehicle) this.enterVehicle(nearIntVehicle);
        else if (nearQuiz) this.openQuizForKiosk(nearQuiz);
        else if (nearNpc) this.openNpcChat(nearNpc.npc);
        return;
      }

      if (nearInt.kind === 'building_exit') {
        this.activeSitSpot = null;
        const door = this.activeInteriorDoors.find((d) => d.id === nearInt.id);
        if (door) door.isOpen = true;
        const isGarageGate = nearInt.id === this.activeBlueprint.garageGate?.id;
        const exitPortal = isGarageGate
          ? (this.activeGaragePortal ??
            CITY_LAYOUT.garagePortals.find((gp) => gp.buildingId === this.activeBlueprint!.buildingId))
          : undefined;
        triggerCharacterAction(this.playerAnimRuntime, 'open_door', 0.85, false);
        this.clearHeldInputs();
        this.audio.playDoorLatch(false);
        this.buildingTransition = {
          kind: 'exit',
          timer: 0,
          swapped: false,
          garagePortal: exitPortal,
        };
        this.pushHudSnapshot(true);
        return;
      }

      if (nearInt.kind === 'rooftop_exit' || nearInt.kind === 'underground_exit') {
        this.activeSitSpot = null;
        const door = this.activeInteriorDoors.find((d) => d.id === nearInt.id);
        if (door) door.isOpen = true;
        triggerCharacterAction(this.playerAnimRuntime, 'open_door', 0.85, false);
        this.clearHeldInputs();
        this.audio.playDoorLatch(true);
        this.buildingTransition = {
          kind: 'exit',
          timer: 0,
          swapped: false,
          rooftopTarget: door?.rooftopTarget,
          undergroundTarget: door?.undergroundTarget,
        };
        this.pushHudSnapshot(true);
        return;
      }

      if (nearInt.kind === 'interior_door') {
        const door = this.activeInteriorDoors.find((d) => d.id === nearInt.id);
        if (door) {
          door.isOpen = !door.isOpen;
          triggerCharacterAction(
            this.playerAnimRuntime,
            door.isOpen ? 'open_door' : 'close_door',
            0.75,
            false,
          );
          this.audio.playDoorLatch(door.isOpen);
          this.pushHudSnapshot(true);
        }
        return;
      }

      if (nearInt.kind === 'elevator') {
        const el = this.activeBlueprint.elevators.find((e) => e.id === nearInt.id);
        if (el && this.activeElevatorState) {
          this.lastLocalElevatorCommandAt = Date.now();
          callElevatorToFloor(this.activeElevatorState, this.currentInteriorFloor, el.floors);
          triggerCharacterAction(this.playerAnimRuntime, 'press_button', 0.8, false);
          this.audio.playUiClick();
          this.activeBuiltInterior?.syncElevator(this.activeElevatorState);
          this.callbacks.onElevatorAction?.({
            buildingId: this.activeBlueprint.buildingId,
            elevatorId: el.id,
            action: 'call',
            floor: this.currentInteriorFloor,
          });
          if (
            this.activeElevatorState.currentFloor === this.currentInteriorFloor &&
            canExitElevatorCabin(this.activeElevatorState)
          ) {
            this.showActivityToast('Elevator doors open — walk into cabin to pick a floor!');
          } else {
            this.showActivityToast(`Elevator called to ${formatFloorLabel(this.currentInteriorFloor)}...`);
          }
          this.pushHudSnapshot(true);
        }
        return;
      }

      if (nearInt.kind === 'elevator_panel') {
        const el = this.activeBlueprint.elevators.find((e) => e.id === nearInt.id);
        if (el && this.activeElevatorState) {
          triggerCharacterAction(this.playerAnimRuntime, 'press_button', 0.8, false);
          this.audio.playUiClick();
          if (this.callbacks.onOpenElevator) {
            this.setPreviewMode('elevator');
            this.callbacks.onOpenElevator({
              buildingName: this.activeBlueprint.name,
              elevatorId: el.id,
              currentFloor: this.activeElevatorState.currentFloor,
              targetFloor: this.activeElevatorState.targetFloor,
              moving: this.activeElevatorState.moving,
              floors: el.floors,
            });
          } else {
            const orderedNums = [...el.floors]
              .map((f) => f.floorNumber)
              .sort((a, b) => a - b);
            const curIdx = orderedNums.indexOf(this.currentInteriorFloor);
            const nextFloor =
              orderedNums.length > 0
                ? orderedNums[(curIdx + 1) % orderedNums.length]
                : 1;
            this.selectElevatorFloorFromUi(nextFloor);
          }
        }
        return;
      }

      if (nearInt.kind === 'reward_shop') {
        triggerCharacterAction(this.playerAnimRuntime, 'use_tablet', 1.2, false);
        this.audio.playUiClick();
        this.setPreviewMode('shop');
        this.callbacks.onOpenRewardShop?.();
        return;
      }

      if (nearInt.kind === 'board_flight') {
        this.openFlightModalForCurrentAirport();
        return;
      }

      if (nearInt.kind === 'sit_seat') {
        this.toggleSit();
        return;
      }
      return;
    }

    // Enter underground garage while driving or exit active vehicle
    if (this.playerMode === 'driving') {
      const vehicle = this.getActiveVehicle();
      if (!vehicle) return;
      const spec = VEHICLE_SPECS[vehicle.kind];
      if (spec.domain === 'land') {
        const nearCave = findNearestBaliCavePortal(vehicle.x, vehicle.y, vehicle.z, 8.2);
        if (nearCave) {
          this.teleportDrivenVehicleAcrossPortal(
            vehicle,
            nearCave.targetX,
            nearCave.targetY,
            nearCave.targetZ,
            nearCave.targetYaw,
            nearCave.mode === 'descend'
              ? 'Masuk Goa Agung Bali → Dasar Bumi Kebudayaan Nusantara (-340m)!'
              : 'Kembali melalui Goa Agung ke Pulau Bali Baru!',
          );
          return;
        }
        const nearGeo = findNearestUndergroundPortal(vehicle.x, vehicle.y, vehicle.z, 7.8);
        if (nearGeo) {
          this.teleportDrivenVehicleAcrossPortal(
            vehicle,
            nearGeo.targetX,
            nearGeo.targetY,
            nearGeo.targetZ,
            nearGeo.targetYaw,
            nearGeo.mode === 'descend'
              ? `Masuk bersama kereta/kendaraan ke Desa Kuno Higayon · ${nearGeo.cityName} (-168m)!`
              : `Naik tangga batu kuno bersama kendaraan ke ${nearGeo.cityName}!`,
          );
          return;
        }
        const nearAquaLift = findNearestUnderwaterPortal(vehicle.x, vehicle.y, vehicle.z, 7.8, false);
        if (nearAquaLift) {
          if (nearAquaLift.mode === 'descend') {
            this.teleportDrivenVehicleAcrossPortal(
              vehicle,
              UNDERWATER_CITY_BOUNDS.portalX,
              UNDERWATER_CITY_BOUNDS.floorY,
              UNDERWATER_CITY_BOUNDS.portalZ,
              Math.PI,
              'Turun Lift Batisfer bersama kendaraan ke Kota Bawah Laut (-232m)!',
            );
          } else {
            this.teleportDrivenVehicleAcrossPortal(
              vehicle,
              AQUA_SURFACE_PORTAL_PLAZA.portalX,
              AQUA_SURFACE_PORTAL_PLAZA.groundY,
              AQUA_SURFACE_PORTAL_PLAZA.portalZ,
              0,
              'Naik Lift Batisfer bersama kendaraan ke Terminal Samudra!',
            );
          }
          return;
        }
        const nearPortal = findNearestGaragePortal(vehicle.x, vehicle.y, vehicle.z, CITY_LAYOUT, 6.2);
        if (nearPortal) {
          this.enterGaragePortal(nearPortal, vehicle);
          return;
        }
      }
      if (spec.domain === 'submersible' || spec.domain === 'water') {
        const nearAquaDock = findNearestUnderwaterPortal(vehicle.x, vehicle.y, vehicle.z, 10.5, true);
        if (nearAquaDock) {
          if (nearAquaDock.mode === 'descend') {
            this.teleportDrivenVehicleAcrossPortal(
              vehicle,
              UNDERWATER_CITY_BOUNDS.subCanalSpawnX,
              spec.domain === 'submersible'
                ? UNDERWATER_CITY_BOUNDS.subCanalSpawnY
                : UNDERWATER_CITY_BOUNDS.canalWaterY - 0.24,
              UNDERWATER_CITY_BOUNDS.subCanalSpawnZ,
              UNDERWATER_CITY_BOUNDS.subCanalSpawnYaw,
              'Menyelam melalui Gerbang Samudra → Kanal Kota Bawah Laut (-232m)!',
            );
          } else {
            this.teleportDrivenVehicleAcrossPortal(
              vehicle,
              AQUA_SUB_DOCK_PORTAL.returnSpawnX,
              spec.domain === 'submersible' ? AQUA_SUB_DOCK_PORTAL.returnSpawnY : WATER_SURFACE_Y - 0.24,
              AQUA_SUB_DOCK_PORTAL.returnSpawnZ,
              AQUA_SUB_DOCK_PORTAL.returnSpawnYaw,
              'Naik melalui Gerbang Selam → Teluk Liberty Permukaan!',
            );
          }
          return;
        }
      }
      if (spec.domain === 'air') {
        const surfY = getHelicopterSurfaceHeightAt(vehicle.x, vehicle.z, vehicle.y, CITY_LAYOUT);
        if (vehicle.y - surfY > 3.5) {
          this.showActivityToast('Turunkan helikopter ke atap gedung atau jalan sebelum keluar! (Tahan Shift / Q)');
          return;
        }
        vehicle.y = surfY;
        vehicle.verticalSpeed = 0;
      }
      vehicle.occupant = 'none';
      vehicle.isBraking = true;
      const openRider = Boolean(spec.openRider || spec.isMotorcycle);
      const seat = computeVehicleSeatWorldPos(vehicle);
      const exit = findSafeVehicleExitPos(vehicle, CITY_LAYOUT);

      this.transitionStartPos = {
        x: seat.x,
        y: vehicle.y + (openRider ? 0.14 : 0.04),
        z: seat.z,
        yaw: vehicle.yaw,
      };
      this.transitionEndPos = { x: exit.x, y: exit.y, z: exit.z, yaw: vehicle.yaw };
      this.transitionTimer = 0;
      this.transitionDuration = 0.22;
      this.playerMode = 'exiting';
      this.playerRig.root.visible = true;
      this.playerState.cameraYaw = vehicle.yaw + this.drivingCamOrbitYaw;
      this.drivingCamOrbitYaw = 0;
      document.body.dataset.mode = this.playerMode;

      this.audio.playDoorClunk(false);
      this.audio.updateEngineSound(false, 0, 1);
      this.pushHudSnapshot(true);
      return;
    }

    if (this.playerMode !== 'on_foot') return;

    // Dismount exterior ladder if currently climbing
    if (this.activeLadder) {
      const l = this.activeLadder;
      this.activeLadder = null;
      this.playerState.activeLadderId = null;
      this.playerState.vx = 0;
      this.playerState.vz = 0;
      if (this.playerState.y >= l.topY - 1.4) {
        this.playerState.x = l.topStepX;
        this.playerState.y = l.topY;
        this.playerState.z = l.topStepZ;
        this.playerState.vy = 0;
        this.playerState.grounded = true;
      } else {
        this.playerState.x = l.x + l.normalX * 1.1;
        this.playerState.z = l.z + l.normalZ * 1.1;
        this.playerState.grounded = false;
      }
      this.audio.playDoorLatch(false);
      this.pushHudSnapshot(true);
      return;
    }

    const nearRooftopDoor = findNearestRooftopInteriorDoor(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      CITY_LAYOUT,
    );
    const nearLadder = findNearestExteriorLadder(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      CITY_LAYOUT,
    );
    const nearEntrance = findNearestExteriorEntrance(
      this.playerState.x,
      this.playerState.z,
      CITY_LAYOUT.entrances,
      3.1,
      this.playerState.y,
    );
    const nearVehicle = findNearestInteractableVehicle(
      this.playerState.x,
      this.playerState.z,
      this.vehicles,
      VEHICLE_INTERACT_RANGE,
      this.playerState.y,
    );
    const nearMission = findNearestMissionStart(
      this.playerState.x,
      this.playerState.z,
      this.missionRuntime,
    );
    const nearKiosk = findNearestQuizKiosk(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      this.outdoorKiosks,
    );
    const nearGateJet = this.findNearestOutdoorGateJet();
    const nearTrain = findNearestBoardableTrain(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      this.trains,
      9.5,
    );
    const nearStation = findNearestStationEntrance(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      3.6,
    );
    const nearNpc = findNearestTalkableNpc(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      this.npcs,
      2.75,
    );

    const nearBillboard = findNearestBillboard(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      5.2,
    );
    const nearGaragePortal = findNearestGaragePortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      CITY_LAYOUT,
      5.6,
    );

    const nearMallPortal = findNearestMallTransitPortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      1.95,
    );
    const nearGeoPortal = findNearestUndergroundPortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      4.8,
    );
    const nearAquaPortal = findNearestUnderwaterPortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      4.8,
      false,
    );
    const nearCavePortal = findNearestBaliCavePortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      5.4,
    );
    const nearRocket = findNearestRocketOrShuttle(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      8.8,
    );
    const nearExhibit = findNearestHistoricalStation(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      5.4,
    );
    const nearSolomonPortal = findNearestSolomonPortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      4.6,
    );
    const nearBibleStory = findNearestBibleStory(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      5.4,
    );
    const nearArchivePortal = findNearestBibleArchivePortal(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      4.9,
    );
    const nearArchiveExhibit = findNearestBibleArchiveExhibit(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      5.4,
    );
    const nearBiblicalNpc = findNearestBiblicalNpc(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      4.2,
    );

    const candidates: Array<{
      kind: 'rooftop_enter' | 'climb_ladder' | 'entrance' | 'garage_enter' | 'vehicle' | 'mission' | 'quiz' | 'board_flight' | 'npc_talk' | 'transit_board' | 'transit_station' | 'mall_portal' | 'geo_portal' | 'aqua_portal' | 'earth_core_portal' | 'solomon_portal' | 'bible_archive_portal' | 'rocket_flight' | 'billboard' | 'historical_exhibit' | 'bible_story' | 'bible_archive_exhibit' | 'biblical_npc';
      dist: number;
    }> = [];
    if (nearRocket) {
      candidates.push({
        kind: 'rocket_flight',
        dist: nearRocket.distance * 0.45,
      });
    }
    if (nearCavePortal) {
      candidates.push({
        kind: 'earth_core_portal',
        dist: nearCavePortal.distance * 0.5,
      });
    }
    if (nearAquaPortal) {
      candidates.push({
        kind: 'aqua_portal',
        dist: nearAquaPortal.distance * 0.52,
      });
    }
    if (nearGeoPortal) {
      candidates.push({
        kind: 'geo_portal',
        dist: nearGeoPortal.distance * 0.55,
      });
    }
    if (nearTrain) {
      candidates.push({
        kind: 'transit_board',
        dist: Math.hypot(nearTrain.x - this.playerState.x, nearTrain.z - this.playerState.z) * 0.45,
      });
    }
    if (nearMallPortal) {
      candidates.push({
        kind: 'mall_portal',
        dist: nearMallPortal.distance * 0.85,
      });
    }
    if (nearStation) {
      candidates.push({
        kind: 'transit_station',
        dist: nearStation.distance,
      });
    }
    if (nearGateJet) {
      candidates.push({
        kind: 'board_flight',
        dist: Math.hypot(nearGateJet.gateJetX - this.playerState.x, nearGateJet.gateJetZ - this.playerState.z) * 0.4,
      });
    }
    if (nearRooftopDoor) {
      candidates.push({ kind: 'rooftop_enter', dist: nearRooftopDoor.distance });
    }
    if (nearLadder) {
      candidates.push({ kind: 'climb_ladder', dist: nearLadder.distance });
    }
    if (nearGaragePortal) {
      candidates.push({
        kind: 'garage_enter',
        dist: Math.hypot(nearGaragePortal.apronX - this.playerState.x, nearGaragePortal.apronZ - this.playerState.z) * 0.9,
      });
    }
    if (nearEntrance && Math.abs(this.playerState.y - nearEntrance.doorY) < 2.4) {
      candidates.push({
        kind: 'entrance',
        dist: Math.hypot(nearEntrance.doorX - this.playerState.x, nearEntrance.doorZ - this.playerState.z),
      });
    }
    if (nearVehicle && Math.abs(this.playerState.y - nearVehicle.y) < 3.6) {
      candidates.push({
        kind: 'vehicle',
        dist: Math.hypot(nearVehicle.x - this.playerState.x, nearVehicle.z - this.playerState.z),
      });
    }
    if (nearMission && Math.abs(this.playerState.y - CITY_LAYOUT.sidewalkHeight) < 2.2) {
      candidates.push({
        kind: 'mission',
        dist: Math.hypot(nearMission.startX - this.playerState.x, nearMission.startZ - this.playerState.z),
      });
    }
    if (nearKiosk) {
      candidates.push({
        kind: 'quiz',
        dist: Math.hypot(nearKiosk.x - this.playerState.x, nearKiosk.z - this.playerState.z),
      });
    }
    if (nearNpc) {
      candidates.push({
        kind: 'npc_talk',
        dist: nearNpc.distance,
      });
    }
    if (nearBillboard) {
      candidates.push({
        kind: 'billboard',
        dist: nearBillboard.distance,
      });
    }
    if (nearSolomonPortal) {
      candidates.push({
        kind: 'solomon_portal',
        dist: nearSolomonPortal.distance * 0.48,
      });
    }
    if (nearBibleStory) {
      candidates.push({
        kind: 'bible_story',
        dist: nearBibleStory.distance * 0.72,
      });
    }
    if (nearArchivePortal) {
      candidates.push({
        kind: 'bible_archive_portal',
        dist: nearArchivePortal.distance * 0.45,
      });
    }
    if (nearArchiveExhibit) {
      candidates.push({
        kind: 'bible_archive_exhibit',
        dist: nearArchiveExhibit.distance * 0.7,
      });
    }
    if (nearBiblicalNpc) {
      candidates.push({
        kind: 'biblical_npc',
        dist: nearBiblicalNpc.distance * 0.9,
      });
    }
    if (nearExhibit) {
      candidates.push({
        kind: 'historical_exhibit',
        dist: nearExhibit.distance * 0.85,
      });
    }
    candidates.sort((a, b) => a.dist - b.dist);

    const chosen = candidates[0]?.kind;
    if (chosen === 'rocket_flight' && nearRocket) {
      this.startRocketSequence(nearRocket.mode);
    } else if (chosen === 'earth_core_portal' && nearCavePortal) {
      this.teleportPlayerAcrossPortal(
        nearCavePortal.targetX,
        nearCavePortal.targetY,
        nearCavePortal.targetZ,
        nearCavePortal.targetYaw,
        nearCavePortal.mode === 'descend'
          ? 'Tiba di Dasar Bumi · Taman Kebudayaan Seluruh Indonesia (-340m)!'
          : 'Kembali melalui Goa Suci ke Pulau Bali Baru!',
      );
    } else if (chosen === 'aqua_portal' && nearAquaPortal) {
      if (nearAquaPortal.mode === 'descend') {
        this.teleportPlayerAcrossPortal(
          UNDERWATER_CITY_BOUNDS.spawnX,
          UNDERWATER_CITY_BOUNDS.spawnY,
          UNDERWATER_CITY_BOUNDS.spawnZ,
          UNDERWATER_CITY_BOUNDS.spawnYaw,
          'Tiba di Kota Bawah Laut Samudra Nusantara (-232m)!',
        );
      } else {
        this.teleportPlayerAcrossPortal(
          AQUA_SURFACE_PORTAL_PLAZA.spawnX,
          AQUA_SURFACE_PORTAL_PLAZA.spawnY,
          AQUA_SURFACE_PORTAL_PLAZA.spawnZ,
          AQUA_SURFACE_PORTAL_PLAZA.spawnYaw,
          'Kembali ke Terminal Samudra & Jembatan Liberty Selatan!',
        );
      }
    } else if (chosen === 'geo_portal' && nearGeoPortal) {
      this.teleportPlayerAcrossPortal(
        nearGeoPortal.targetX,
        nearGeoPortal.targetY,
        nearGeoPortal.targetZ,
        nearGeoPortal.targetYaw,
        nearGeoPortal.mode === 'descend'
          ? `Tiba di Desa Bawah Tanah Tradisional · ${nearGeoPortal.cityName} (-168m)!`
          : `Kembali ke Permukaan ${nearGeoPortal.cityName}!`,
      );
    } else if (chosen === 'transit_board' && nearTrain) {
      this.activeSitSpot = null;
      this.activeTransitTrainId = nearTrain.id;
      this.playerRig.root.visible = false;
      this.drivingCamOrbitYaw = 0;
      this.audio.playDoorLatch(true);
      this.showActivityToast(`Naik ${nearTrain.label} → ${nearTrain.nextStationName}`);
      this.recordDailyProgress('city_travel', 50);
      this.pushHudSnapshot(true);
    } else if (chosen === 'mall_portal' && nearMallPortal) {
      this.activeSitSpot = null;
      if (nearMallPortal.kind === 'mall_elevator') {
        if (this.callbacks.onOpenElevator) {
          this.audio.playUiClick();
          this.setPreviewMode('elevator');
          this.callbacks.onOpenElevator({
            buildingName: 'Grand Mall Chengdu 30 Lantai',
            elevatorId: 'ug_mall_express_30',
            currentFloor: -nearMallPortal.floorNumber,
            targetFloor: null,
            moving: false,
            floors: UNDERGROUND_MALL_FLOORS.map((fl) => ({
              floorNumber: -fl.floorNumber,
              label: fl.highlightStore,
              y: fl.floorY,
              exitX: UNDERGROUND_MALL_ELEVATOR_LOBBY.x + 0.35,
              exitZ: UNDERGROUND_MALL_ELEVATOR_LOBBY.z,
              exitYaw: Math.PI * 0.5,
            })),
          });
        }
        return;
      }
      if (nearMallPortal.kind === 'mall_to_freedom_up') {
        const freedomMall = CITY_LAYOUT.entrances.find((e) => e.buildingId === nearMallPortal.escalator.buildingId);
        if (freedomMall) {
          this.beginEnterBuilding(freedomMall, 1);
        }
        return;
      }
      if (nearMallPortal.kind === 'mall_to_station') {
        const g = nearMallPortal.gate;
        this.playerState.x = g.platformSpawnX;
        this.playerState.y = g.platformKioskY;
        this.playerState.z = g.platformSpawnZ;
        this.playerState.yaw = g.platformSpawnYaw;
        this.playerState.cameraYaw = g.platformSpawnYaw;
        this.showActivityToast(`Tiba di Peron ${g.stationName} (${g.stationCode})`);
      } else {
        const g = nearMallPortal.gate;
        this.playerState.x = g.mallSpawnX;
        this.playerState.y = UNDERGROUND_MALL_BOUNDS.floorY;
        this.playerState.z = g.mallSpawnZ;
        this.playerState.yaw = g.mallSpawnYaw;
        this.playerState.cameraYaw = g.mallSpawnYaw;
        this.showActivityToast('Masuk Grand Mall Bawah Tanah Chengdu 30 Lantai!');
      }
      this.playerState.vx = 0;
      this.playerState.vy = 0;
      this.playerState.vz = 0;
      this.playerState.grounded = true;
      this.playerState.inWater = false;
      this.playerState.isUnderwater = false;
      this.camInitialized = false;
      this.snapCameraBehindPlayer();
      this.audio.playDoorLatch(true);
      this.pushHudSnapshot(true);
    } else if (chosen === 'transit_station' && nearStation) {
      const st = nearStation.station;
      this.activeSitSpot = null;
      if (nearStation.atPlatform) {
        this.playerState.x = st.entranceX;
        this.playerState.y = st.entranceY;
        this.playerState.z = st.entranceZ;
        this.playerState.yaw = st.entranceYaw;
        this.playerState.cameraYaw = st.entranceYaw;
        this.showActivityToast(`Keluar ke Jalan Raya (${st.name})`);
      } else {
        this.playerState.x = st.platformX;
        this.playerState.y = st.platformY;
        this.playerState.z = st.platformZ;
        this.playerState.yaw = st.platformYaw;
        this.playerState.cameraYaw = st.platformYaw;
        this.showActivityToast(`Masuk Peron ${st.name}`);
      }
      this.playerState.vx = 0;
      this.playerState.vy = 0;
      this.playerState.vz = 0;
      this.playerState.grounded = true;
      this.playerState.inWater = false;
      this.playerState.isUnderwater = false;
      this.camInitialized = false;
      this.snapCameraBehindPlayer();
      this.audio.playDoorLatch(true);
      this.pushHudSnapshot(true);
    } else if (chosen === 'board_flight') {
      this.openFlightModalForCurrentAirport();
    } else if (chosen === 'rooftop_enter' && nearRooftopDoor) {
      const targetEntrance = CITY_LAYOUT.entrances.find(
        (e) => e.buildingId === nearRooftopDoor.rooftop.buildingId,
      );
      if (targetEntrance) {
        this.beginEnterBuilding(targetEntrance, nearRooftopDoor.targetFloor);
      }
    } else if (chosen === 'climb_ladder' && nearLadder) {
      this.activeSitSpot = null;
      this.activeLadder = nearLadder.ladder;
      this.playerState.activeLadderId = nearLadder.ladder.id;
      this.playerState.x = nearLadder.ladder.x + nearLadder.ladder.normalX * 0.56;
      this.playerState.z = nearLadder.ladder.z + nearLadder.ladder.normalZ * 0.56;
      this.playerState.y =
        nearLadder.entryEnd === 'top'
          ? nearLadder.ladder.topY - 0.35
          : nearLadder.ladder.bottomY + 0.15;
      this.playerState.yaw = nearLadder.ladder.climbYaw;
      this.playerState.vx = 0;
      this.playerState.vy = 0;
      this.playerState.vz = 0;
      this.playerState.grounded = false;
      this.audio.playUiClick();
      this.showActivityToast('Climbing ladder (W/S to climb · Space/E to let go)');
      this.pushHudSnapshot(true);
    } else if (chosen === 'garage_enter' && nearGaragePortal) {
      this.enterGaragePortal(nearGaragePortal);
    } else if (chosen === 'entrance' && nearEntrance) {
      this.beginEnterBuilding(nearEntrance);
    } else if (chosen === 'vehicle' && nearVehicle) {
      this.enterVehicle(nearVehicle);
    } else if (chosen === 'mission' && nearMission) {
      this.activateMission(nearMission.id);
    } else if (chosen === 'quiz' && nearKiosk) {
      this.openQuizForKiosk(nearKiosk);
    } else if (chosen === 'npc_talk' && nearNpc) {
      this.openNpcChat(nearNpc.npc);
    } else if (chosen === 'billboard' && nearBillboard) {
      this.clearHeldInputs();
      this.audio.playUiClick();
      this.setPreviewMode('billboard');
      this.callbacks.onOpenBillboard?.({
        spec: nearBillboard.spec,
        entry: this.billboardStore[nearBillboard.spec.id],
      });
    } else if (chosen === 'solomon_portal' && nearSolomonPortal) {
      this.teleportPlayerAcrossPortal(
        nearSolomonPortal.targetX,
        nearSolomonPortal.targetY,
        nearSolomonPortal.targetZ,
        nearSolomonPortal.targetYaw,
        nearSolomonPortal.mode === 'descend'
          ? 'Menuruni tangga ke Bait Allah Zaman Salomo (Kisah Alkitab)...'
          : 'Kembali ke dalam Gua Makam Kosong!',
      );
    } else if (chosen === 'bible_story' && nearBibleStory) {
      this.clearHeldInputs();
      this.audio.playUiClick();
      this.setPreviewMode('bible_story');
      this.callbacks.onOpenBibleStory?.(nearBibleStory.story);
    } else if (chosen === 'bible_archive_portal' && nearArchivePortal) {
      this.teleportPlayerAcrossPortal(
        nearArchivePortal.targetX,
        nearArchivePortal.targetY,
        nearArchivePortal.targetZ,
        nearArchivePortal.targetYaw,
        nearArchivePortal.mode === 'descend'
          ? 'Menuruni tangga pilar menuju Balai Kisah & Artefak Alkitab...'
          : 'Kembali ke ruang utama Bait Allah Zaman Salomo!',
      );
    } else if (chosen === 'bible_archive_exhibit' && nearArchiveExhibit) {
      this.clearHeldInputs();
      this.audio.playUiClick();
      this.setPreviewMode('bible_archive');
      this.callbacks.onOpenBibleArchive?.(nearArchiveExhibit.exhibit);
    } else if (chosen === 'biblical_npc' && nearBiblicalNpc) {
      this.audio.playUiClick();
      this.showActivityToast(`${nearBiblicalNpc.npc.name} (${nearBiblicalNpc.npc.title}): "${nearBiblicalNpc.npc.dialogue}"`, 6.5);
    } else if (chosen === 'historical_exhibit' && nearExhibit) {
      this.clearHeldInputs();
      this.audio.playUiClick();
      this.setPreviewMode('historical_exhibit');
      this.callbacks.onOpenHistoricalExhibit?.(nearExhibit.station);
    }
  }

  private findNearestOutdoorGateJet(): AirportSpec | null {
    if (this.activeBlueprint || this.playerState.y > 3.5) return null;
    let best: AirportSpec | null = null;
    let bestDist = 11.2;
    for (const ap of CITY_LAYOUT.airports) {
      const d = Math.hypot(ap.gateJetX - this.playerState.x, ap.gateJetZ - this.playerState.z);
      if (d <= bestDist) {
        bestDist = d;
        best = ap;
      }
    }
    return best;
  }

  private resolveCurrentAirport(): AirportSpec {
    if (this.activeEntrance) {
      const byTerm = CITY_LAYOUT.airports.find(
        (ap) => ap.terminalBuildingId === this.activeEntrance!.buildingId,
      );
      if (byTerm) return byTerm;
    }
    const px = this.activeEntrance ? this.activeEntrance.doorX : this.playerState.x;
    const pz = this.activeEntrance ? this.activeEntrance.doorZ : this.playerState.z;
    let best = CITY_LAYOUT.airports[0];
    let bestD = Number.POSITIVE_INFINITY;
    for (const ap of CITY_LAYOUT.airports) {
      const d = Math.hypot(ap.centerX - px, ap.centerZ - pz);
      if (d < bestD) {
        bestD = d;
        best = ap;
      }
    }
    return best;
  }

  private openFlightModalForCurrentAirport(): void {
    const originAp = this.resolveCurrentAirport();
    const originCity = CITY_LAYOUT.cities.find((c) => c.id === originAp.cityId) ?? CITY_LAYOUT.cities[0];
    triggerCharacterAction(this.playerAnimRuntime, 'press_button', 0.9, false);
    this.audio.playUiClick();
    this.setPreviewMode('flight');
    this.callbacks.onOpenFlightModal?.({
      originAirportId: originAp.id,
      originAirportName: originAp.name,
      originAirportCode: originAp.code,
      originCityId: originCity.id,
      originCityName: originCity.name,
    });
  }

  public flyToCity(destCityId: CityId): void {
    if (this.phase !== 'playing') return;
    const originAp = this.resolveCurrentAirport();
    const originCity = CITY_LAYOUT.cities.find((c) => c.id === originAp.cityId) ?? CITY_LAYOUT.cities[0];
    const destAp = CITY_LAYOUT.airports.find((ap) => ap.cityId === destCityId);
    const destCity = CITY_LAYOUT.cities.find((c) => c.id === destCityId);
    if (!destAp || !destCity) return;

    this.setPreviewMode('none');
    if (this.activeBlueprint) {
      this.exitInteriorToCity();
    }
    this.clearHeldInputs();
    this.activeTransitTrainId = null;
    this.activeLadder = null;
    this.activeSitSpot = null;
    this.buildingTransition = null;
    this.transitionFade = 0;

    this.playerMode = 'flying';
    document.body.dataset.mode = this.playerMode;
    this.playerRig.root.visible = false;

    const startX = originAp.gateJetX;
    const startZ = originAp.runwayZ;
    const endX = destAp.gateJetX;
    const endZ = destAp.runwayZ;
    const yaw = Math.atan2(-(endX - startX), -(endZ - startZ));

    this.flightSequence = {
      originCityName: originCity.name,
      destCityId: destCity.id,
      destCityName: destCity.name,
      destAirportName: destAp.name,
      destAirportCode: destAp.code,
      startX,
      startZ,
      endX,
      endZ,
      arrivalSpawnX: destAp.arrivalSpawnX,
      arrivalSpawnZ: destAp.arrivalSpawnZ,
      arrivalSpawnYaw: destAp.arrivalSpawnYaw,
      timer: 0,
      duration: 4.8,
    };

    this.flightJetGroup.visible = true;
    this.flightJetGroup.position.set(startX, 0.02, startZ);
    this.flightJetGroup.rotation.set(0, yaw, 0, 'YXZ');
    this.playerState.x = startX;
    this.playerState.y = 0.02;
    this.playerState.z = startZ;
    this.playerState.yaw = yaw;
    this.camPos.set(startX + Math.sin(yaw) * 24, 10, startZ + Math.cos(yaw) * 24);
    this.camTarget.set(startX, 2.5, startZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.camInitialized = true;

    this.audio.playCheckpoint();
    this.showActivityToast(`Flight departing ${originAp.code} -> ${destAp.code} (${destCity.name})`);
    this.pushHudSnapshot(true);
  }

  private teleportPlayerAcrossPortal(
    x: number,
    y: number,
    z: number,
    yaw: number,
    toast: string,
  ): void {
    this.activeSitSpot = null;
    this.activeLadder = null;
    this.playerState.x = x;
    this.playerState.y = y;
    this.playerState.z = z;
    this.playerState.yaw = yaw;
    this.playerState.cameraYaw = yaw;
    this.playerState.vx = 0;
    this.playerState.vy = 0;
    this.playerState.vz = 0;
    this.playerState.grounded = true;
    this.playerState.inWater = false;
    this.playerState.isUnderwater = false;
    animateCharacterRig(this.playerRig, this.playerState, this.playerState.y, this.playerState.elapsedTime);
    this.syncRealmVisibility(true);
    this.applyTimeOfDayImmediate(this.timeOfDay);
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.audio.playDoorLatch(true);
    this.audio.playCheckpoint();
    this.showActivityToast(toast);
    this.pushHudSnapshot(true);
  }

  private teleportDrivenVehicleAcrossPortal(
    vehicle: VehicleState,
    x: number,
    y: number,
    z: number,
    yaw: number,
    toast: string,
  ): void {
    vehicle.x = x;
    vehicle.y = y;
    vehicle.z = z;
    vehicle.yaw = yaw;
    vehicle.speed = 0;
    vehicle.steerAngle = 0;
    vehicle.pitch = 0;
    vehicle.verticalSpeed = 0;
    vehicle.occupant = 'player';
    vehicle.isBraking = false;

    this.playerState.x = x;
    this.playerState.y = y;
    this.playerState.z = z;
    this.playerState.yaw = yaw;
    this.playerState.cameraYaw = yaw;
    this.playerState.speed = 0;
    this.drivingCamOrbitYaw = 0;

    const vIdx = this.vehicles.indexOf(vehicle);
    if (vIdx >= 0) {
      const isNight = this.timeOfDay === 'malam' || this.timeOfDay === 'sore';
      animateVehicleRig(this.vehicleRigs[vIdx], vehicle, this.missionRuntime.wantedLevel, isNight);
      this.vehicleRigs[vIdx].root.visible = true;
    }

    this.syncRealmVisibility(true);
    this.applyTimeOfDayImmediate(this.timeOfDay);
    this.camInitialized = false;
    const camHoriz = 7.6 * Math.cos(0.24);
    this.camPos.set(
      vehicle.x + Math.sin(vehicle.yaw) * camHoriz,
      vehicle.y + 2.1 + 7.6 * Math.sin(0.24),
      vehicle.z + Math.cos(vehicle.yaw) * camHoriz,
    );
    this.camTarget.set(vehicle.x, vehicle.y + 1.55, vehicle.z);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.camInitialized = true;
    this.audio.playDoorLatch(true);
    this.audio.playCheckpoint();
    this.showActivityToast(toast);
    this.pushHudSnapshot(true);
  }

  private syncRealmVisibility(force = false): void {
    const inInteriorEnclosed = Boolean(this.activeBlueprint);
    const inBibleArchive =
      !inInteriorEnclosed &&
      isInsideBibleArchive(this.playerState.x, this.playerState.y, this.playerState.z);
    const inSolomonTemple =
      !inInteriorEnclosed &&
      !inBibleArchive &&
      isInsideSolomonTemple(this.playerState.x, this.playerState.y, this.playerState.z);
    const inEarthCore = !inInteriorEnclosed && !inBibleArchive && !inSolomonTemple && this.playerState.y <= -290;
    const inUnderwater = !inInteriorEnclosed && !inBibleArchive && !inSolomonTemple && !inEarthCore && this.playerState.y <= -185;
    const inCavern = !inInteriorEnclosed && !inBibleArchive && !inSolomonTemple && !inEarthCore && !inUnderwater && this.playerState.y <= -120;
    const inSpaceHigh = !inInteriorEnclosed && (this.playerState.y >= 160 || (Boolean(this.rocketSequence) && this.playerState.y >= 120));
    const showSurface = !inInteriorEnclosed && !inBibleArchive && !inSolomonTemple && !inEarthCore && !inCavern && !inUnderwater && !inSpaceHigh;
    const nextRealm: 'surface' | 'underground' | 'underwater' | 'space' | 'earth_core' | 'solomon_temple' | 'bible_archive' = inBibleArchive
      ? 'bible_archive'
      : inSolomonTemple
        ? 'solomon_temple'
        : inEarthCore
          ? 'earth_core'
          : inUnderwater
            ? 'underwater'
            : inCavern
              ? 'underground'
              : inSpaceHigh
                ? 'space'
                : 'surface';

    const targetFar = inSpaceHigh || (Boolean(this.rocketSequence) && this.playerState.y >= 120)
      ? 1650
      : this.normalCameraFar;
    if (Math.abs(this.camera.far - targetFar) > 1) {
      this.camera.far = targetFar;
      this.camera.updateProjectionMatrix();
    }

    if (!force && nextRealm === this.currentRealm && !inInteriorEnclosed) {
      return;
    }
    this.currentRealm = nextRealm;

    if (!inInteriorEnclosed) {
      this.builtCity.group.visible = showSurface;
      this.skyLifeRig.group.visible = showSurface;
      this.zooParkRig.group.visible = showSurface;
      this.marineLifeRig.group.visible = showSurface;
      this.constructionWorldRig.group.visible = showSurface;
      this.billboardRig.group.visible = showSurface;
      this.transitRig.group.visible = showSurface;
      this.outdoorKioskRigs.forEach((kr) => {
        kr.group.visible = showSurface;
      });
    }

    this.undergroundCityRig.surfaceGroup.visible = showSurface;
    this.undergroundCityRig.cavernGroup.visible = inCavern;
    this.underwaterCityRig.surfaceGroup.visible = showSurface;
    this.underwaterCityRig.domeCityGroup.visible = inUnderwater;
    this.baliEarthCoreRig.surfaceGroup.visible = showSurface;
    this.baliEarthCoreRig.cavernGroup.visible = inEarthCore;
    this.solomonTempleRig.group.visible = inSolomonTemple;
    this.bibleArchiveRig.group.visible = inBibleArchive;
    this.spaceCityRig.kosmodromGroup.visible = showSurface;
    this.spaceCityRig.spaceColonyGroup.visible = inSpaceHigh;
    this.spaceCityRig.cosmicBackdropGroup.visible = inSpaceHigh;
  }

  private startRocketSequence(mode: 'launch_to_space' | 'return_to_earth'): void {
    if (this.phase !== 'playing' || this.rocketSequence) return;
    this.setPreviewMode('none');
    if (this.activeBlueprint) {
      this.exitInteriorToCity();
    }
    this.clearHeldInputs();
    this.activeTransitTrainId = null;
    this.activeLadder = null;
    this.activeSitSpot = null;
    this.buildingTransition = null;
    this.transitionFade = 0;

    this.playerMode = 'flying';
    document.body.dataset.mode = this.playerMode;
    this.playerRig.root.visible = false;
    const isLaunch = mode === 'launch_to_space';
    this.spaceCityRig.setRocketVisibleOnPad(!isLaunch);
    this.spaceCityRig.setShuttleVisibleOnPad(isLaunch);
    this.spaceCityRig.rocketVehicle.visible = isLaunch;
    this.spaceCityRig.shuttleVehicle.visible = !isLaunch;
    this.spaceCityRig.rocketVehicle.rotation.set(0, 0, 0);
    this.spaceCityRig.shuttleVehicle.rotation.set(0, 0, 0);

    const startY = isLaunch
      ? KOSMODROM_PAD_BOUNDS.launchPadY
      : SPACE_CITY_BOUNDS.returnPadY;
    const endY = isLaunch
      ? SPACE_CITY_BOUNDS.returnPadY
      : KOSMODROM_PAD_BOUNDS.launchPadY;

    this.rocketSequence = {
      mode,
      startY,
      endY,
      timer: 0,
      duration: 4.4,
    };

    const padX = isLaunch ? KOSMODROM_PAD_BOUNDS.launchPadX : SPACE_CITY_BOUNDS.returnPadX;
    const padZ = isLaunch ? KOSMODROM_PAD_BOUNDS.launchPadZ : SPACE_CITY_BOUNDS.returnPadZ;
    this.playerState.x = padX;
    this.playerState.y = startY;
    this.playerState.z = padZ;
    this.playerState.yaw = 0;

    if (isLaunch) {
      this.spaceCityRig.rocketVehicle.position.set(padX, startY, padZ);
      this.camPos.set(padX + 32, startY + 12, padZ + 42);
      this.camTarget.set(padX, startY + 11, padZ);
    } else {
      this.spaceCityRig.shuttleVehicle.position.set(padX, startY, padZ);
      this.camPos.set(padX + 16, startY + 8.5, padZ + 20);
      this.camTarget.set(padX, startY + 3.5, padZ);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.camInitialized = true;

    this.syncRealmVisibility(true);
    this.audio.playCheckpoint();
    this.showActivityToast(
      mode === 'launch_to_space'
        ? 'Roket Nusantara-1 meluncur ke Koloni Orbit Antariksa!'
        : 'Shuttle Orbit meluncur kembali ke Kosmodrom Bumi!',
    );
    this.pushHudSnapshot(true);
  }

  private beginEnterBuilding(entrance: BuildingEntranceSpec, targetFloor?: number): void {
    this.clearHeldInputs();
    this.activeLadder = null;
    this.playerState.activeLadderId = null;
    this.outdoorReturnState = {
      x: this.playerState.x,
      y: this.playerState.y,
      z: this.playerState.z,
      yaw: this.playerState.yaw,
      cameraYaw: this.playerState.cameraYaw,
      cameraPitch: this.playerState.cameraPitch,
    };
    const doorRig = this.builtCity.exteriorDoors.get(entrance.id);
    if (doorRig) {
      doorRig.targetOpen = true;
    }
    this.audio.playDoorLatch(true);
    this.buildingTransition = {
      kind: 'enter',
      timer: 0,
      swapped: false,
      entrance,
      targetFloor,
    };
    this.pushHudSnapshot(true);
  }

  private enterGaragePortal(portal: GaragePortalSpec, drivenVehicle?: VehicleState): void {
    if (drivenVehicle && VEHICLE_SPECS[drivenVehicle.kind].domain !== 'land') {
      this.showActivityToast('Kendaraan laut/udara tidak bisa masuk ke parkiran bawah tanah!');
      return;
    }
    const entrance = CITY_LAYOUT.entrances.find((e) => e.buildingId === portal.buildingId);
    if (!entrance) return;
    this.clearHeldInputs();
    this.activeLadder = null;
    this.playerState.activeLadderId = null;
    this.activeSitSpot = null;
    this.outdoorReturnState = {
      x: this.playerState.x,
      y: this.playerState.y,
      z: this.playerState.z,
      yaw: this.playerState.yaw,
      cameraYaw: this.playerState.cameraYaw,
      cameraPitch: this.playerState.cameraPitch,
    };
    if (drivenVehicle) {
      drivenVehicle.speed = 0;
      drivenVehicle.pitch = 0;
    }
    this.audio.playDoorLatch(true);
    this.buildingTransition = {
      kind: 'enter',
      timer: 0,
      swapped: false,
      entrance,
      targetFloor: -1,
      garagePortal: portal,
      garageDrivenVehicle: drivenVehicle,
    };
    this.pushHudSnapshot(true);
  }

  private exitBasementWithVehicle(portal: GaragePortalSpec, vehicle: VehicleState): void {
    this.disposeInteriorNpcs();
    this.disposeKioskRigs(this.interiorKioskRigs);
    this.interiorKiosks = [];
    if (this.activeBuiltInterior) {
      this.scene.remove(this.activeBuiltInterior.group);
      this.activeBuiltInterior.dispose();
      this.activeBuiltInterior = null;
    }
    this.activeBlueprint = null;
    this.activeEntrance = null;
    this.activeGaragePortal = null;
    this.activeInteriorDoors = [];
    this.activeElevatorState = null;
    this.activeSitSpot = null;
    this.prevOnStairs = false;
    this.currentInteriorFloor = 1;
    this.prevInteriorFloor = 1;
    this.outdoorReturnState = null;

    this.builtCity.group.visible = true;
    this.skyLifeRig.group.visible = true;
    this.constructionWorldRig.group.visible = true;
    this.constructionWorldRig.update(this.cityConstructionState, this.worldElapsed);
    this.outdoorKioskRigs.forEach((kr) => {
      kr.group.visible = true;
    });
    this.builtCity.exteriorDoors.forEach((rig) => {
      rig.targetOpen = false;
      rig.setOpenProgress(0);
    });
    this.applyTimeOfDayImmediate(this.timeOfDay);

    const exitYaw = portal.yaw + Math.PI;
    vehicle.parkedInteriorBuildingId = undefined;
    vehicle.x = portal.apronX;
    vehicle.y = portal.apronY;
    vehicle.z = portal.apronZ;
    vehicle.yaw = exitYaw;
    vehicle.speed = 0;
    vehicle.pitch = 0;
    vehicle.occupant = 'player';
    vehicle.isBraking = false;

    this.activeVehicleId = vehicle.id;
    this.playerMode = 'driving';
    document.body.dataset.mode = 'driving';
    delete document.body.dataset.interior;

    this.playerState.x = vehicle.x;
    this.playerState.y = vehicle.y;
    this.playerState.z = vehicle.z;
    this.playerState.yaw = vehicle.yaw;
    this.playerState.cameraYaw = vehicle.yaw;
    this.playerState.cameraPitch = 0.24;
    this.playerState.speed = 0;
    this.drivingCamOrbitYaw = 0;

    const spec = VEHICLE_SPECS[vehicle.kind];
    this.playerRig.root.visible = Boolean(spec.openRider || spec.isMotorcycle);

    const isNightOrDusk = this.timeOfDay === 'malam' || this.timeOfDay === 'sore';
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const rig = this.vehicleRigs[i];
      if (v.parkedInteriorBuildingId) {
        rig.root.visible = false;
        continue;
      }
      const dx = v.x - this.playerState.x;
      const dz = v.z - this.playerState.z;
      const isImportant =
        v.occupant === 'player' ||
        v.id === 'veh_player_garage' ||
        v.kind === 'helicopter' ||
        v.kind === 'prop_plane' ||
        v.kind === 'fighter_jet' ||
        (v.isPolice && this.missionRuntime.wantedLevel > 0);
      const visible = isImportant || dx * dx + dz * dz <= 185 * 185;
      rig.root.visible = visible;
      if (visible) {
        animateVehicleRig(rig, v, this.missionRuntime.wantedLevel, isNightOrDusk);
      }
    }
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const rig = this.npcRigs[i];
      const distSq = (npc.x - this.playerState.x) ** 2 + (npc.z - this.playerState.z) ** 2;
      const visible = distSq <= 135 * 135;
      rig.root.visible = visible;
      if (visible) {
        animateNpcRig(rig, npc, this.worldElapsed, distSq <= 100);
      }
    }

    this.audio.playDoorLatch(false);
    this.applyStableCameraFov('driving');
    this.camInitialized = false;
    const camHoriz = 7.4 * Math.cos(0.24);
    this.camPos.set(
      vehicle.x + Math.sin(vehicle.yaw) * camHoriz,
      vehicle.y + 2.0 + 7.4 * Math.sin(0.24),
      vehicle.z + Math.cos(vehicle.yaw) * camHoriz,
    );
    this.camTarget.set(vehicle.x, vehicle.y + 1.55, vehicle.z);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.camInitialized = true;
    this.showActivityToast(`Keluar dari ${portal.name} ke Jalan Raya!`);
    this.renderer.render(this.scene, this.camera);
    this.pushHudSnapshot(true);
  }

  private swapToInterior(
    entrance: BuildingEntranceSpec,
    targetFloor?: number,
    garageOpts?: { portal?: GaragePortalSpec; drivenVehicle?: VehicleState },
  ): void {
    if (this.activeBuiltInterior) {
      this.scene.remove(this.activeBuiltInterior.group);
      this.activeBuiltInterior.dispose();
    }
    const blueprint = createInteriorBlueprintForEntrance(entrance);
    const doors = createInteriorDoorStates(blueprint);
    const built = buildInteriorScene(blueprint, this.textures, !this.isSoftwareGl);
    const startFloor = garageOpts?.portal || garageOpts?.drivenVehicle ? -1 : (targetFloor ?? 1);
    const elevState =
      blueprint.elevators.length > 0 ? createElevatorRuntimeState(blueprint.elevators[0], startFloor) : null;

    this.activeEntrance = entrance;
    this.activeBlueprint = blueprint;
    this.activeGaragePortal =
      garageOpts?.portal ??
      CITY_LAYOUT.garagePortals.find((gp) => gp.buildingId === entrance.buildingId) ??
      null;
    this.activeInteriorDoors = doors;
    this.activeElevatorState = elevState;
    this.activeBuiltInterior = built;
    this.activeSitSpot = null;
    this.activeRooftop = null;
    this.currentInteriorFloor = startFloor;
    this.prevInteriorFloor = startFloor;
    built.syncVisibleFloorWindow(startFloor);
    built.syncElevator(elevState);
    if (recordVisitedBuilding(this.explorationTracker, entrance.buildingId, startFloor)) {
      this.showActivityToast(`Discovered ${entrance.name}!`);
    }
    const visitKey = `bld_${entrance.buildingId}`;
    if (!this.visitedDailyBuildingIds.has(visitKey)) {
      this.visitedDailyBuildingIds.add(visitKey);
      this.recordDailyProgress('building_explore', 1);
    }

    // Hide exterior city & world entities
    this.builtCity.group.visible = false;
    this.transitRig.group.visible = false;
    if (this.weatherEffectsGroup) {
      this.weatherEffectsGroup.visible = false;
    }
    this.skyLifeRig.group.visible = false;
    this.zooParkRig.group.visible = false;
    this.marineLifeRig.group.visible = false;
    this.billboardRig.group.visible = false;
    this.constructionWorldRig.group.visible = false;
    this.undergroundCityRig.surfaceGroup.visible = false;
    this.undergroundCityRig.cavernGroup.visible = false;
    this.underwaterCityRig.surfaceGroup.visible = false;
    this.underwaterCityRig.domeCityGroup.visible = false;
    this.baliEarthCoreRig.surfaceGroup.visible = false;
    this.baliEarthCoreRig.cavernGroup.visible = false;
    this.spaceCityRig.kosmodromGroup.visible = false;
    this.spaceCityRig.spaceColonyGroup.visible = false;
    this.spaceCityRig.cosmicBackdropGroup.visible = false;
    this.outdoorKioskRigs.forEach((kr) => {
      kr.group.visible = false;
    });
    this.npcRigs.forEach((nr) => {
      nr.root.visible = false;
    });

    const isNightOrDuskInt = this.timeOfDay === 'malam' || this.timeOfDay === 'sore';
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const rig = this.vehicleRigs[i];
      const inHere = v.parkedInteriorBuildingId === blueprint.buildingId;
      rig.root.visible = inHere;
      if (inHere) {
        animateVehicleRig(rig, v, this.missionRuntime.wantedLevel, isNightOrDuskInt);
      }
    }

    this.missionBeacons.forEach((mb) => {
      mb.group.visible = false;
    });
    this.activeObjectiveBeacon.group.visible = false;

    this.scene.add(built.group);
    this.rebuildInteriorQuizKiosks();
    this.spawnInteriorNpcs();

    // Interior atmosphere & lighting
    (this.scene.background as THREE.Color).setHex(0x131822);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(0x131822);
    fog.density = 0;
    this.sunLight.intensity = 0.22;
    this.hemiLight.color.setHex(blueprint.ambientColor);
    this.hemiLight.groundColor.setHex(0x475569);
    this.hemiLight.intensity = 0.92;
    this.scene.environmentIntensity = 0.55;
    this.renderer.toneMappingExposure = 1.12;

    const drivenVehicle = garageOpts?.drivenVehicle;
    const garageGate = blueprint.garageGate;
    if (drivenVehicle && garageGate) {
      drivenVehicle.parkedInteriorBuildingId = blueprint.buildingId;
      drivenVehicle.x = garageGate.spawnX;
      drivenVehicle.y = garageGate.spawnY;
      drivenVehicle.z = garageGate.spawnZ;
      drivenVehicle.yaw = garageGate.spawnYaw;
      drivenVehicle.speed = 0;
      drivenVehicle.pitch = 0;
      drivenVehicle.occupant = 'player';
      drivenVehicle.isBraking = false;
      const vIdx = this.vehicles.indexOf(drivenVehicle);
      if (vIdx >= 0) {
        this.vehicleRigs[vIdx].root.visible = true;
        animateVehicleRig(
          this.vehicleRigs[vIdx],
          drivenVehicle,
          this.missionRuntime.wantedLevel,
          isNightOrDuskInt,
        );
      }
      this.activeVehicleId = drivenVehicle.id;
      this.playerMode = 'driving';
      document.body.dataset.mode = 'driving';
      this.playerState.x = drivenVehicle.x;
      this.playerState.y = drivenVehicle.y;
      this.playerState.z = drivenVehicle.z;
      this.playerState.yaw = drivenVehicle.yaw;
      this.playerState.cameraYaw = drivenVehicle.yaw;
      this.playerState.cameraPitch = 0.18;
      this.playerState.speed = 0;
      this.drivingCamOrbitYaw = 0;
      const spec = VEHICLE_SPECS[drivenVehicle.kind];
      this.playerRig.root.visible = Boolean(spec.openRider || spec.isMotorcycle);
      this.camInitialized = false;
      const dist = spec.isMotorcycle ? 3.8 : 4.9;
      this.camPos.set(
        drivenVehicle.x + Math.sin(drivenVehicle.yaw) * dist,
        drivenVehicle.y + 1.8,
        drivenVehicle.z + Math.cos(drivenVehicle.yaw) * dist,
      );
      this.camTarget.set(drivenVehicle.x, drivenVehicle.y + 1.25, drivenVehicle.z);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camTarget);
      this.applyStableCameraFov('driving');
      this.camInitialized = true;
      this.showActivityToast(`Masuk Parkiran B1–B3 ${entrance.name} (Ramp B2–B3 di sisi kiri)`);
      document.body.dataset.interior = entrance.buildingId;
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const spawnPos =
      garageOpts?.portal && garageGate
        ? { x: garageGate.spawnX, y: garageGate.spawnY, z: garageGate.spawnZ, yaw: garageGate.spawnYaw }
        : targetFloor !== undefined && targetFloor !== 1
          ? findInteriorRooftopEntrySpawn(blueprint, targetFloor)
          : blueprint.spawn;

    this.playerState.x = spawnPos.x;
    this.playerState.y = spawnPos.y;
    this.playerState.z = spawnPos.z;
    this.playerState.vx = 0;
    this.playerState.vy = 0;
    this.playerState.vz = 0;
    this.playerState.yaw = spawnPos.yaw;
    this.playerState.cameraYaw = spawnPos.yaw;
    this.playerState.cameraPitch = 0.22;
    this.playerState.grounded = true;
    this.playerState.speed = 0;
    this.playerState.isMoving = false;
    this.playerRig.root.visible = true;

    applyArticulatedPoseToRig(
      this.playerRig,
      this.playerAnimRuntime.pose,
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      this.playerState.yaw,
      spawnPos.y,
      this.playerState.squashY,
    );
    this.camInitialized = false;
    this.snapInteriorCamera();
    document.body.dataset.interior = entrance.buildingId;
    this.renderer.render(this.scene, this.camera);
  }

  private exitInteriorToCity(
    rooftopTarget?: { x: number; y: number; z: number; yaw: number },
    exitPortal?: GaragePortalSpec,
    undergroundTarget?: { x: number; y: number; z: number; yaw: number },
  ): void {
    const entrance = this.activeEntrance;
    const savedReturn = this.outdoorReturnState;

    this.disposeInteriorNpcs();
    this.disposeKioskRigs(this.interiorKioskRigs);
    this.interiorKiosks = [];
    if (this.activeBuiltInterior) {
      this.scene.remove(this.activeBuiltInterior.group);
      this.activeBuiltInterior.dispose();
      this.activeBuiltInterior = null;
    }
    this.activeBlueprint = null;
    this.activeEntrance = null;
    this.activeGaragePortal = null;
    this.activeInteriorDoors = [];
    this.activeElevatorState = null;
    this.activeSitSpot = null;
    this.prevOnStairs = false;
    this.currentInteriorFloor = 1;
    this.prevInteriorFloor = 1;
    this.outdoorReturnState = null;

    this.builtCity.group.visible = true;
    this.transitRig.group.visible = true;
    this.skyLifeRig.group.visible = true;
    this.constructionWorldRig.group.visible = true;
    this.constructionWorldRig.update(this.cityConstructionState, this.worldElapsed);
    this.outdoorKioskRigs.forEach((kr) => {
      kr.group.visible = true;
    });
    this.builtCity.exteriorDoors.forEach((rig) => {
      rig.targetOpen = false;
      rig.setOpenProgress(0);
    });
    this.applyTimeOfDayImmediate(this.timeOfDay);

    if (undergroundTarget) {
      this.playerState.x = undergroundTarget.x;
      this.playerState.y = undergroundTarget.y;
      this.playerState.z = undergroundTarget.z;
      this.playerState.yaw = undergroundTarget.yaw;
      this.playerState.cameraYaw = undergroundTarget.yaw;
      this.playerState.cameraPitch = 0.08;
      this.playerState.inWater = false;
      this.playerState.isUnderwater = false;
      this.showActivityToast('Tiba di Grand Mall Bawah Tanah Nusantara!');
    } else if (rooftopTarget) {
      this.playerState.x = rooftopTarget.x;
      this.playerState.y = rooftopTarget.y;
      this.playerState.z = rooftopTarget.z;
      this.playerState.yaw = rooftopTarget.yaw;
      this.playerState.cameraYaw = rooftopTarget.yaw;
      this.playerState.cameraPitch = 0.24;
      this.activeRooftop = findRooftopAt(
        rooftopTarget.x,
        rooftopTarget.y,
        rooftopTarget.z,
        CITY_LAYOUT,
      );
      if (this.activeRooftop) {
        this.showActivityToast(`Stepped out onto ${this.activeRooftop.name}!`);
        const roofKey = `roof_${this.activeRooftop.id}`;
        if (!this.visitedDailyBuildingIds.has(roofKey)) {
          this.visitedDailyBuildingIds.add(roofKey);
          this.recordDailyProgress('building_explore', 1);
        }
      }
    } else if (exitPortal) {
      const outYaw = exitPortal.yaw + Math.PI;
      this.playerState.x = exitPortal.apronX;
      this.playerState.y = exitPortal.apronY;
      this.playerState.z = exitPortal.apronZ;
      this.playerState.yaw = outYaw;
      this.playerState.cameraYaw = outYaw;
      this.playerState.cameraPitch = 0.24;
    } else if (entrance) {
      const safeOut = findSafeOutdoorExitPos(entrance, CITY_LAYOUT);
      this.playerState.x = safeOut.x;
      this.playerState.y = safeOut.y;
      this.playerState.z = safeOut.z;
      this.playerState.yaw = safeOut.yaw;
      this.playerState.cameraYaw = safeOut.yaw;
      this.playerState.cameraPitch = savedReturn ? savedReturn.cameraPitch : 0.28;
    } else if (savedReturn) {
      this.playerState.x = savedReturn.x;
      this.playerState.y = savedReturn.y;
      this.playerState.z = savedReturn.z;
      this.playerState.yaw = savedReturn.yaw;
      this.playerState.cameraYaw = savedReturn.cameraYaw;
      this.playerState.cameraPitch = savedReturn.cameraPitch;
    }

    this.playerState.vx = 0;
    this.playerState.vy = 0;
    this.playerState.vz = 0;
    this.playerState.grounded = true;
    this.playerState.speed = 0;
    this.playerState.isMoving = false;
    this.playerRig.root.visible = true;
    this.syncRealmVisibility(true);
    this.applyTimeOfDayImmediate(this.timeOfDay);

    const isNightOrDusk = this.timeOfDay === 'malam' || this.timeOfDay === 'sore';
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const rig = this.vehicleRigs[i];
      if (v.parkedInteriorBuildingId) {
        rig.root.visible = false;
        continue;
      }
      const sameRealm = Math.abs(v.y - this.playerState.y) < 35;
      if (!sameRealm && v.occupant !== 'player') {
        rig.root.visible = false;
        continue;
      }
      const dx = v.x - this.playerState.x;
      const dz = v.z - this.playerState.z;
      const isImportant =
        v.occupant === 'player' ||
        (sameRealm &&
          (v.id === 'veh_player_garage' ||
            v.kind === 'helicopter' ||
            v.kind === 'prop_plane' ||
            v.kind === 'fighter_jet' ||
            (v.isPolice && this.missionRuntime.wantedLevel > 0)));
      const visible = isImportant || (sameRealm && dx * dx + dz * dz <= 185 * 185);
      rig.root.visible = visible;
      if (visible) {
        animateVehicleRig(rig, v, this.missionRuntime.wantedLevel, isNightOrDusk);
      }
    }
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const rig = this.npcRigs[i];
      const distSq = (npc.x - this.playerState.x) ** 2 + (npc.z - this.playerState.z) ** 2;
      const visible = this.currentRealm === 'surface' && distSq <= 135 * 135;
      rig.root.visible = visible;
      if (visible) {
        animateNpcRig(rig, npc, this.worldElapsed, distSq <= 100);
      }
    }

    delete document.body.dataset.interior;
    const gy = getGroundHeightAt(this.playerState.x, this.playerState.z, CITY_LAYOUT, this.playerState.y);
    animateCharacterRig(this.playerRig, this.playerState, gy, this.playerState.elapsedTime);
    this.applyStableCameraFov('exterior');
    this.camInitialized = false;
    this.snapCameraBehindPlayer();
    this.renderer.render(this.scene, this.camera);
  }

  private disposeInteriorNpcs(): void {
    for (let i = 0; i < this.interiorNpcRigs.length; i++) {
      const rig = this.interiorNpcRigs[i];
      this.scene.remove(rig.root);
      rig.dispose();
    }
    this.interiorNpcRigs = [];
    this.interiorNpcs = [];
  }

  private spawnInteriorNpcs(): void {
    this.disposeInteriorNpcs();
    if (!this.activeBlueprint) return;
    this.interiorNpcs = createInteriorNpcs(
      this.activeBlueprint,
      this.activeInteriorDoors,
      this.interiorKiosks,
    );
    for (let i = 0; i < this.interiorNpcs.length; i++) {
      const npc = this.interiorNpcs[i];
      const rig = createNpcRig(npc.variant, this.textures.contactShadowMap, !this.isSoftwareGl);
      animateNpcRig(rig, npc, this.worldElapsed);
      this.scene.add(rig.root);
      this.interiorNpcRigs.push(rig);
    }
  }

  public triggerMissionAction(): void {
    if (this.phase !== 'playing') return;
    const nearMission = findNearestMissionStart(
      this.playerState.x,
      this.playerState.z,
      this.missionRuntime,
      5.2,
    );
    if (nearMission) {
      this.activateMission(nearMission.id);
    }
  }

  private activateMission(missionId: string): void {
    const started = startMission(this.missionRuntime, missionId);
    if (started) {
      this.audio.playCheckpoint();
      this.pushHudSnapshot(true);
    }
  }

  private enterVehicle(vehicle: VehicleState): void {
    // Entering a civilian traffic car or police car triggers Wanted level!
    if (vehicle.isPolice) {
      setWantedLevel(this.missionRuntime, Math.max(this.missionRuntime.wantedLevel, 2));
    } else if (vehicle.occupant === 'traffic') {
      addWantedHeat(this.missionRuntime, 1.0);
    }

    vehicle.occupant = 'player';
    vehicle.speed = 0;
    vehicle.isBraking = false;
    this.activeVehicleId = vehicle.id;

    const spec = VEHICLE_SPECS[vehicle.kind];
    const seat = computeVehicleSeatWorldPos(vehicle);
    this.transitionStartPos = {
      x: this.playerState.x,
      y: this.playerState.y,
      z: this.playerState.z,
      yaw: this.playerState.yaw,
    };
    const openRider = Boolean(spec.openRider || spec.isMotorcycle);
    this.transitionEndPos = {
      x: seat.x,
      y: vehicle.y + (openRider ? 0.16 : 0.04),
      z: seat.z,
      yaw: vehicle.yaw,
    };
    this.transitionTimer = 0;
    this.transitionDuration = 0.24;
    this.playerMode = 'entering';
    this.drivingCamOrbitYaw = shortestAngleDelta(vehicle.yaw, this.playerState.cameraYaw);
    document.body.dataset.mode = this.playerMode;

    this.audio.playDoorClunk(true);
    this.pushHudSnapshot(true);
  }

  private getActiveCameraFovMode(): CameraFovMode {
    if (this.previewMode === 'customize') return 'customize';
    if (this.activeBlueprint) return 'interior';
    if (this.playerMode === 'driving' || this.playerMode === 'entering') {
      const v = this.getActiveVehicle();
      if (v && VEHICLE_SPECS[v.kind].domain === 'air') return 'air';
      return 'driving';
    }
    return 'exterior';
  }

  private applyStableCameraFov(mode?: CameraFovMode): void {
    if (this.previewMode === 'photo' || this.photoState.active) return;
    const resolvedMode = mode ?? this.getActiveCameraFovMode();
    const w = this.lastViewportWidth || this.container.clientWidth || window.innerWidth || 1280;
    const h = this.lastViewportHeight || this.container.clientHeight || window.innerHeight || 720;
    const targetFov = computeStableCameraFov(w, h, resolvedMode);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
  }

  public rotateCameraBy(deltaYaw: number, deltaPitch: number): void {
    if (this.playerMode === 'driving' || this.playerMode === 'entering') {
      this.drivingCamOrbitYaw -= deltaYaw;
      this.manualOrbitCooldown = 1.6;
    } else {
      this.playerState.cameraYaw -= deltaYaw;
    }
    this.playerState.cameraPitch = Math.max(
      -0.65,
      Math.min(1.05, this.playerState.cameraPitch + deltaPitch),
    );
  }

  private clearHeldInputs(): void {
    this.input.forward = false;
    this.input.backward = false;
    this.input.left = false;
    this.input.right = false;
    this.input.sprint = false;
    this.input.jumpHeld = false;
    this.input.jumpJustPressed = false;
    this.input.diveHeld = false;
    this.input.moveX = 0;
    this.input.moveY = 0;
    this.drivingInput.accelerate = false;
    this.drivingInput.brakeReverse = false;
    this.drivingInput.steerLeft = false;
    this.drivingInput.steerRight = false;
    this.drivingInput.handbrake = false;
    this.drivingInput.ascend = false;
    this.drivingInput.dive = false;
    this.isMouseDragging = false;
  }

  private snapCameraBehindPlayer(): void {
    const dist = 5.4;
    const pitch = this.playerState.cameraPitch;
    const yaw = this.playerState.cameraYaw;
    const horizDist = dist * Math.cos(pitch);
    const heightOffset = 1.65 + dist * Math.sin(pitch);

    const originX = this.playerState.x;
    const originY = this.playerState.y + 1.48;
    const originZ = this.playerState.z;

    const desiredX = originX + Math.sin(yaw) * horizDist;
    const unclampedDesiredY = this.playerState.y + heightOffset;
    const desiredZ = originZ + Math.cos(yaw) * horizDist;

    const camWaterPre = getWaterInfoAt(desiredX, desiredZ, this.playerState.y + 0.4, CITY_LAYOUT);
    const camGroundPre = camWaterPre.inWater
      ? camWaterPre.seabedY
      : getGroundHeightAt(desiredX, desiredZ, CITY_LAYOUT, this.playerState.y + 0.8);
    const minCamPreY = camGroundPre + 0.42;
    const desiredY = Math.max(unclampedDesiredY, minCamPreY);
    const targetY = originY + Math.max(0, minCamPreY - unclampedDesiredY) * 1.85;

    const safe = raycastCameraCollision(
      originX,
      originY,
      originZ,
      desiredX,
      desiredY,
      desiredZ,
      CITY_LAYOUT.colliders,
    );
    const camWater = getWaterInfoAt(safe.x, safe.z, safe.y, CITY_LAYOUT);
    const camGround = camWater.inWater
      ? camWater.seabedY
      : getGroundHeightAt(safe.x, safe.z, CITY_LAYOUT, this.playerState.y + 0.8);
    const safeY = Math.max(camGround + 0.38, safe.y);

    this.camPos.set(safe.x, safeY, safe.z);
    this.camTarget.set(originX, targetY, originZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.camInitialized = true;
  }

  private updateTitleCamera(elapsed: number): void {
    const angle = elapsed * 0.14;
    const radius = 42;
    const cx = 4 + Math.sin(angle) * radius;
    const cz = -4 + Math.cos(angle) * radius;
    const cy = 20 + Math.sin(elapsed * 0.25) * 3.5;

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(-6, 6, -12);
  }

  private updateFollowCamera(dt: number): void {
    if (!this.camInitialized) {
      this.snapCameraBehindPlayer();
      return;
    }

    const dist = 5.4;
    const pitch = this.playerState.cameraPitch;
    const yaw = this.playerState.cameraYaw;
    const horizDist = dist * Math.cos(pitch);
    const heightOffset = 1.65 + dist * Math.sin(pitch);

    const originX = this.playerState.x;
    const originY = this.playerState.y + 1.48;
    const originZ = this.playerState.z;

    const desiredX = originX + Math.sin(yaw) * horizDist;
    const unclampedDesiredY = this.playerState.y + heightOffset;
    const desiredZ = originZ + Math.cos(yaw) * horizDist;

    const camWaterPre = getWaterInfoAt(desiredX, desiredZ, this.playerState.y + 0.4, CITY_LAYOUT);
    const camGroundPre = camWaterPre.inWater
      ? camWaterPre.seabedY
      : getGroundHeightAt(desiredX, desiredZ, CITY_LAYOUT, this.playerState.y + 0.8);
    const minCamPreY = camGroundPre + 0.42;
    const desiredY = Math.max(unclampedDesiredY, minCamPreY);
    const targetY = originY + Math.max(0, minCamPreY - unclampedDesiredY) * 1.85;

    const safe = raycastCameraCollision(
      originX,
      originY,
      originZ,
      desiredX,
      desiredY,
      desiredZ,
      CITY_LAYOUT.colliders,
    );
    const camWater = getWaterInfoAt(safe.x, safe.z, safe.y, CITY_LAYOUT);
    const camGround = camWater.inWater
      ? camWater.seabedY
      : getGroundHeightAt(safe.x, safe.z, CITY_LAYOUT, this.playerState.y + 0.8);
    const safeY = Math.max(camGround + 0.38, safe.y);

    const posLambda = safe.clipped ? 24 : 14;
    this.camPos.x = dampValue(this.camPos.x, safe.x, posLambda, dt);
    this.camPos.y = dampValue(this.camPos.y, safeY, posLambda, dt);
    this.camPos.z = dampValue(this.camPos.z, safe.z, posLambda, dt);

    this.camTarget.x = dampValue(this.camTarget.x, originX, 18, dt);
    this.camTarget.y = dampValue(this.camTarget.y, targetY, 18, dt);
    this.camTarget.z = dampValue(this.camTarget.z, originZ, 18, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.applyStableCameraFov('exterior');
  }

  private getInteriorCameraFraming(floorInfo: FloorCeilingInfo) {
    const dist = 2.75;
    const pitch = Math.max(-0.08, Math.min(0.45, this.playerState.cameraPitch));
    const yaw = this.playerState.cameraYaw;
    const horizDist = dist * Math.cos(pitch);
    const heightOffset = 1.48 + dist * Math.sin(pitch);

    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const shoulderOffset = 0.28;

    const originX = this.playerState.x + rightX * shoulderOffset;
    const originY = this.playerState.y + 1.42;
    const originZ = this.playerState.z + rightZ * shoulderOffset;

    const desiredX = originX + Math.sin(yaw) * horizDist;
    const desiredY = this.playerState.y + heightOffset;
    const desiredZ = originZ + Math.cos(yaw) * horizDist;

    const safe = raycastInteriorCamera(
      originX,
      originY,
      originZ,
      desiredX,
      desiredY,
      desiredZ,
      this.activeBlueprint!,
      floorInfo,
    );
    return { originX, originY, originZ, safe };
  }

  private snapInteriorCamera(): void {
    if (!this.activeBlueprint) return;
    const floorInfo = getInteriorFloorAndCeilingAt(
      this.playerState.x,
      this.playerState.y,
      this.playerState.z,
      this.activeBlueprint,
      this.activeElevatorState,
    );
    const { originX, originY, originZ, safe } = this.getInteriorCameraFraming(floorInfo);
    this.camPos.set(safe.x, safe.y, safe.z);
    this.camTarget.set(originX, originY, originZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.applyStableCameraFov('interior');
    this.camInitialized = true;
  }

  private updateInteriorCamera(dt: number, floorInfo: FloorCeilingInfo): void {
    if (!this.activeBlueprint) return;
    if (!this.camInitialized) {
      this.snapInteriorCamera();
      return;
    }
    const { originX, originY, originZ, safe } = this.getInteriorCameraFraming(floorInfo);
    const posLambda = safe.clipped ? 28 : 16;
    this.camPos.x = dampValue(this.camPos.x, safe.x, posLambda, dt);
    this.camPos.y = dampValue(this.camPos.y, safe.y, posLambda, dt);
    this.camPos.z = dampValue(this.camPos.z, safe.z, posLambda, dt);

    this.camTarget.x = dampValue(this.camTarget.x, originX, 20, dt);
    this.camTarget.y = dampValue(this.camTarget.y, originY, 20, dt);
    this.camTarget.z = dampValue(this.camTarget.z, originZ, 20, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  private updateDrivingCamera(vehicle: VehicleState, dt: number): void {
    const spec = VEHICLE_SPECS[vehicle.kind];
    if (this.manualOrbitCooldown > 0) {
      this.manualOrbitCooldown = Math.max(0, this.manualOrbitCooldown - dt);
    } else if (!this.isMouseDragging && this.cameraTouchId === null && Math.abs(vehicle.speed) > 1.2) {
      // Auto-align camera behind vehicle when driving
      this.drivingCamOrbitYaw = dampValue(this.drivingCamOrbitYaw, 0, 2.8, dt);
    }

    const isMarine = spec.domain === 'water' || spec.domain === 'submersible';
    const isAir = spec.domain === 'air';
    const isSmallRider = spec.isMotorcycle || vehicle.kind === 'jetski';
    const isLargeVessel = vehicle.kind === 'bus' || vehicle.kind === 'yacht' || vehicle.kind === 'submarine';
    const camYaw = vehicle.yaw + this.drivingCamOrbitYaw;
    const inBasement = Boolean(
      this.activeBlueprint && vehicle.parkedInteriorBuildingId === this.activeBlueprint.buildingId,
    );
    const pitch = inBasement
      ? Math.max(0.06, Math.min(0.36, this.playerState.cameraPitch))
      : isMarine || isAir
        ? Math.max(-0.38, Math.min(0.90, this.playerState.cameraPitch))
        : Math.max(0.14, Math.min(0.68, this.playerState.cameraPitch));
    const dist = inBasement
      ? isSmallRider
        ? 3.8
        : 4.9
      : isAir
        ? vehicle.kind === 'fighter_jet'
          ? 12.2
          : vehicle.kind === 'prop_plane'
            ? 11.2
            : 10.8
        : isSmallRider
          ? 5.6
          : isLargeVessel
            ? 9.2
            : 7.4;
    const horizDist = dist * Math.cos(pitch);
    const heightOffset = inBasement
      ? (isSmallRider ? 1.08 : 1.25) + dist * Math.sin(pitch)
      : (isAir ? 2.85 : isSmallRider ? 1.55 : isLargeVessel ? 2.45 : 2.0) + dist * Math.sin(pitch);

    const originX = vehicle.x;
    const originY = vehicle.y + (inBasement ? 1.15 : isAir ? 1.65 : isSmallRider ? 1.3 : isLargeVessel ? 1.95 : 1.55);
    const originZ = vehicle.z;

    const desiredX = originX + Math.sin(camYaw) * horizDist;
    let desiredY = vehicle.y + heightOffset;
    const desiredZ = originZ + Math.cos(camYaw) * horizDist;

    let safe: { x: number; y: number; z: number; clipped: boolean };
    let safeY: number;
    if (inBasement && this.activeBlueprint) {
      const floorInfo = getInteriorFloorAndCeilingAt(
        vehicle.x,
        vehicle.y,
        vehicle.z,
        this.activeBlueprint,
        this.activeElevatorState,
      );
      desiredY = Math.min(floorInfo.ceilingY - 0.35, desiredY);
      safe = raycastInteriorCamera(
        originX,
        originY,
        originZ,
        desiredX,
        desiredY,
        desiredZ,
        this.activeBlueprint,
        floorInfo,
      );
      safeY = safe.y;
    } else {
      safe = raycastCameraCollision(
        originX,
        originY,
        originZ,
        desiredX,
        desiredY,
        desiredZ,
        CITY_LAYOUT.colliders,
      );
      const camWater = getWaterInfoAt(safe.x, safe.z, safe.y, CITY_LAYOUT);
      safeY = camWater.inWater ? Math.max(camWater.seabedY + 0.45, safe.y) : safe.y;
    }

    const posLambda = safe.clipped ? 26 : 11;
    this.camPos.x = dampValue(this.camPos.x, safe.x, posLambda, dt);
    this.camPos.y = dampValue(this.camPos.y, safeY, posLambda, dt);
    this.camPos.z = dampValue(this.camPos.z, safe.z, posLambda, dt);

    const shake = this.cameraTrauma * this.cameraTrauma * 0.32;
    const shakeX = shake > 0.002 ? (Math.random() - 0.5) * shake : 0;
    const shakeY = shake > 0.002 ? (Math.random() - 0.5) * shake : 0;

    this.camTarget.x = dampValue(this.camTarget.x, originX, 16, dt);
    this.camTarget.y = dampValue(this.camTarget.y, originY, 16, dt);
    this.camTarget.z = dampValue(this.camTarget.z, originZ, 16, dt);

    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camTarget);
    this.playerState.cameraYaw = camYaw;
    this.applyStableCameraFov(isAir ? 'air' : 'driving');
  }

  private getCustomizeCameraFraming() {
    const yaw = this.playerState.yaw;
    // Frame front-right quarter of player shifted slightly left on screen so right drawer has clear visibility
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    return {
      desiredX: this.playerState.x + fwdX * 2.45 + rightX * 0.95,
      desiredY: this.playerState.y + 1.42,
      desiredZ: this.playerState.z + fwdZ * 2.45 + rightZ * 0.95,
      targetX: this.playerState.x + rightX * 0.42,
      targetY: this.playerState.y + 1.05,
      targetZ: this.playerState.z + rightZ * 0.42,
    };
  }

  private snapCustomizePreviewCamera(): void {
    const f = this.getCustomizeCameraFraming();
    this.camPos.set(f.desiredX, f.desiredY, f.desiredZ);
    this.camTarget.set(f.targetX, f.targetY, f.targetZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.applyStableCameraFov('customize');
    this.camInitialized = true;
  }

  private updateCustomizePreviewCamera(dt: number): void {
    const f = this.getCustomizeCameraFraming();
    this.camPos.x = dampValue(this.camPos.x, f.desiredX, 14, dt);
    this.camPos.y = dampValue(this.camPos.y, f.desiredY, 14, dt);
    this.camPos.z = dampValue(this.camPos.z, f.desiredZ, 14, dt);

    this.camTarget.x = dampValue(this.camTarget.x, f.targetX, 16, dt);
    this.camTarget.y = dampValue(this.camTarget.y, f.targetY, 16, dt);
    this.camTarget.z = dampValue(this.camTarget.z, f.targetZ, 16, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  private updatePhotoModeCamera(dt: number): void {
    const dist = this.photoState.distance;
    const pitch = this.photoState.orbitPitch;
    const yaw = this.photoState.orbitYaw;
    const horizDist = dist * Math.cos(pitch);
    const originX = this.playerState.x;
    const originY = this.playerState.y + 1.18 + this.photoState.panY;
    const originZ = this.playerState.z;

    const desiredX = originX + Math.sin(yaw) * horizDist;
    const desiredY = originY + dist * Math.sin(pitch);
    const desiredZ = originZ + Math.cos(yaw) * horizDist;

    let safeX = desiredX;
    let safeY = desiredY;
    let safeZ = desiredZ;
    if (this.activeBlueprint) {
      const floorInfo = getInteriorFloorAndCeilingAt(
        this.playerState.x,
        this.playerState.y,
        this.playerState.z,
        this.activeBlueprint,
        this.activeElevatorState,
      );
      const hit = raycastInteriorCamera(
        originX,
        originY,
        originZ,
        desiredX,
        desiredY,
        desiredZ,
        this.activeBlueprint,
        floorInfo,
      );
      safeX = hit.x;
      safeY = hit.y;
      safeZ = hit.z;
    } else {
      const hit = raycastCameraCollision(
        originX,
        originY,
        originZ,
        desiredX,
        desiredY,
        desiredZ,
        CITY_LAYOUT.colliders,
      );
      safeX = hit.x;
      safeY = Math.max(getGroundHeightAt(hit.x, hit.z, CITY_LAYOUT, this.playerState.y) + 0.25, hit.y);
      safeZ = hit.z;
    }

    const lambda = Math.max(12, 22);
    this.camPos.x = dampValue(this.camPos.x, safeX, lambda, dt);
    this.camPos.y = dampValue(this.camPos.y, safeY, lambda, dt);
    this.camPos.z = dampValue(this.camPos.z, safeZ, lambda, dt);
    this.camTarget.set(originX, originY, originZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    if (Math.abs(this.camera.fov - this.photoState.fov) > 0.05) {
      this.camera.fov = dampValue(this.camera.fov, this.photoState.fov, 14, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private spawnImpactParticles(x: number, y: number, z: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.28 + Math.random() * 0.22;
        const angle = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 4.5;
        p.vx = Math.cos(angle) * spd;
        p.vy = 2.5 + Math.random() * 3.8;
        p.vz = Math.sin(angle) * spd;
        p.mesh.position.set(x, y + 0.45, z);
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true;
        spawned++;
      }
    }
  }

  private stepParticlePool(dt: number): void {
    for (let i = 0; i < this.particlePool.length; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const scale = Math.max(0.05, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
    }
  }

  private applyHealthDamage(rawDamage: number): void {
    if (rawDamage <= 0) return;
    this.timeSinceDamage = 0;
    this.playerState.health = Math.max(0, this.playerState.health - rawDamage);
    if (this.playerState.health <= 0) {
      // Safe clinic respawn (never soft-locks)
      if (this.playerMode === 'driving' || this.playerMode === 'entering') {
        const activeV = this.getActiveVehicle();
        if (activeV) {
          activeV.occupant = 'none';
          activeV.speed = 0;
        }
        this.activeVehicleId = null;
        this.playerMode = 'on_foot';
        this.playerRig.root.visible = true;
        document.body.dataset.mode = this.playerMode;
      }
      this.playerState.x = CITY_LAYOUT.spawn.x;
      this.playerState.z = CITY_LAYOUT.spawn.z;
      this.playerState.y = getGroundHeightAt(this.playerState.x, this.playerState.z, CITY_LAYOUT);
      this.playerState.vx = 0;
      this.playerState.vy = 0;
      this.playerState.vz = 0;
      this.playerState.health = this.playerState.maxHealth;
      setWantedLevel(this.missionRuntime, 0);
      const clinicFee = Math.min(this.missionRuntime.money, 50);
      this.missionRuntime.money -= clinicFee;
      this.camInitialized = false;
      this.snapCameraBehindPlayer();
      this.audio.playMissionResult(false);
      this.showActivityToast(
        clinicFee > 0 ? `Recovered at City Clinic (-$${clinicFee})` : 'Recovered at City Clinic',
      );
    }
  }

  private resolvePedestrianVsVehicles(): void {
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const spec = VEHICLE_SPECS[v.kind];
      const rad = Math.max(spec.width * 0.55, spec.length * 0.38);
      const minDist = PLAYER_RADIUS + rad;
      const dx = this.playerState.x - v.x;
      const dz = this.playerState.z - v.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist && Math.abs(this.playerState.y - v.y) < 1.8) {
        const d = dSq > 1e-6 ? Math.sqrt(dSq) : 1;
        const nx = dSq > 1e-6 ? dx / d : 1;
        const nz = dSq > 1e-6 ? dz / d : 0;
        const push = Math.max(0.05, minDist - (dSq > 1e-6 ? d : 0));
        this.playerState.x += nx * push;
        this.playerState.z += nz * push;

        if (v.occupant !== 'player' && Math.abs(v.speed) > 2.8) {
          const impactSpeed = Math.abs(v.speed);
          const knockScale = Math.min(11, 3.8 + impactSpeed * 0.42);
          this.playerState.vx += nx * knockScale;
          this.playerState.vz += nz * knockScale;
          this.playerState.vy = Math.max(this.playerState.vy, 2.4 + Math.min(2.2, impactSpeed * 0.14));
          this.playerState.grounded = false;
          if (this.timeSinceDamage > 0.85) {
            this.cameraTrauma = Math.min(1, this.cameraTrauma + Math.min(0.65, impactSpeed / 20));
            this.audio.playCollision(Math.min(1, impactSpeed / 18));
            this.spawnImpactParticles(this.playerState.x, this.playerState.y + 0.65, this.playerState.z, 5);
            this.applyHealthDamage(Math.min(20, 4 + impactSpeed * 0.85));
            v.speed *= 0.72;
          }
        }
      }
    }
  }

  private pushHudSnapshot(force = false): void {
    const now = performance.now();
    const coordX = this.activeEntrance ? this.activeEntrance.doorX : this.playerState.x;
    const coordY = this.activeEntrance ? this.activeEntrance.doorY : this.playerState.y;
    const coordZ = this.activeEntrance ? this.activeEntrance.doorZ : this.playerState.z;
    const district = getDistrictAt(coordX, coordZ, CITY_LAYOUT, coordY);
    if (!force && now - this.lastHudPushTime < 100 && district.id === this.lastDistrictId) {
      return;
    }
    this.lastHudPushTime = now;
    this.lastDistrictId = district.id;

    const activeVehicle = this.getActiveVehicle();
    let interactPrompt: HudSnapshot['interactPrompt'] = null;

    if (this.activeBlueprint) {
      if (!this.buildingTransition) {
        if (this.playerMode === 'driving') {
          const gate = this.activeBlueprint.garageGate;
          if (
            gate &&
            activeVehicle &&
            Math.abs(activeVehicle.y - gate.y) < 2.2 &&
            Math.hypot(activeVehicle.x - gate.x, activeVehicle.z - (gate.z - 1.2)) <= 3.8
          ) {
            interactPrompt = { kind: 'garage_exit', label: 'Keluar Parkiran ke Jalan [E]' };
          }
        } else if (this.playerMode === 'on_foot') {
          const nearInt = findNearestInteriorInteractable(
            this.playerState.x,
            this.playerState.y,
            this.playerState.z,
            this.activeBlueprint,
            this.activeInteriorDoors,
            this.currentInteriorFloor,
            this.activeElevatorState,
          );
          const nearIntVehicle = findNearestInteractableVehicle(
            this.playerState.x,
            this.playerState.z,
            this.vehicles,
            VEHICLE_INTERACT_RANGE,
            this.playerState.y,
            this.activeBlueprint.buildingId,
          );
          const nearQuiz = findNearestQuizKiosk(
            this.playerState.x,
            this.playerState.y,
            this.playerState.z,
            this.interiorKiosks,
          );
          const nearNpc = findNearestTalkableNpc(
            this.playerState.x,
            this.playerState.y,
            this.playerState.z,
            this.interiorNpcs,
            2.75,
          );
          if (
            nearQuiz &&
            (!nearInt ||
              Math.hypot(nearQuiz.x - this.playerState.x, nearQuiz.z - this.playerState.z) < 2.2)
          ) {
            interactPrompt = {
              kind: 'quiz_kiosk',
              label: nearQuiz.allCompleted
                ? `Review ${nearQuiz.label}`
                : `${nearQuiz.label} (${nearQuiz.nextSubjectName})`,
            };
          } else if (nearNpc && (!nearInt || nearNpc.distance < 1.9)) {
            interactPrompt = {
              kind: 'npc_talk',
              label: `Ngobrol dengan ${nearNpc.npc.name || 'Warga'} (${nearNpc.npc.role || 'Warga'})`,
            };
          } else if (
            nearIntVehicle &&
            (!nearInt ||
              Math.hypot(nearIntVehicle.x - this.playerState.x, nearIntVehicle.z - this.playerState.z) <
                nearInt.distance)
          ) {
            interactPrompt = {
              kind: 'vehicle',
              label: `Drive ${nearIntVehicle.label}`,
            };
          } else if (nearInt) {
            const isGarageGate = nearInt.id === this.activeBlueprint.garageGate?.id;
            interactPrompt = {
              kind: isGarageGate
                ? 'garage_exit'
                : nearInt.kind === 'underground_exit'
                  ? 'mall_portal'
                  : nearInt.kind,
              label: isGarageGate ? 'Keluar Parkiran B1–B3 ke Jalan' : nearInt.label,
            };
          } else if (nearIntVehicle) {
            interactPrompt = {
              kind: 'vehicle',
              label: `Drive ${nearIntVehicle.label}`,
            };
          } else if (nearNpc) {
            interactPrompt = {
              kind: 'npc_talk',
              label: `Ngobrol dengan ${nearNpc.npc.name || 'Warga'} (${nearNpc.npc.role || 'Warga'})`,
            };
          }
        }
      }
    } else if (this.activeTransitTrainId) {
      interactPrompt = {
        kind: 'transit_board',
        label: 'Turun di Stasiun Terdekat [E]',
      };
    } else if (this.playerMode === 'on_foot' && !this.buildingTransition) {
      if (this.activeLadder) {
        interactPrompt = {
          kind: 'climb_ladder',
          label: 'Let Go of Ladder (E / Space)',
        };
      } else {
        const nearRoofDoor = findNearestRooftopInteriorDoor(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          CITY_LAYOUT,
        );
        const nearLadder = findNearestExteriorLadder(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          CITY_LAYOUT,
        );
        const nearEntrance = findNearestExteriorEntrance(
          this.playerState.x,
          this.playerState.z,
          CITY_LAYOUT.entrances,
          3.1,
          this.playerState.y,
        );
        const nearMission = findNearestMissionStart(
          this.playerState.x,
          this.playerState.z,
          this.missionRuntime,
        );
        const nearVehicle = findNearestInteractableVehicle(
          this.playerState.x,
          this.playerState.z,
          this.vehicles,
          VEHICLE_INTERACT_RANGE,
          this.playerState.y,
        );
        const nearKiosk = findNearestQuizKiosk(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          this.outdoorKiosks,
        );
        const nearGateJet = this.findNearestOutdoorGateJet();
        const nearTrain = findNearestBoardableTrain(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          this.trains,
          9.5,
        );
        const nearStation = findNearestStationEntrance(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          3.6,
        );
        const nearMallPortal = findNearestMallTransitPortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          1.95,
        );
        const nearGeoPortal = findNearestUndergroundPortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          4.2,
        );
        const nearRocket = findNearestRocketOrShuttle(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          8.8,
        );
        const nearNpc = findNearestTalkableNpc(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          this.npcs,
          2.75,
        );

        const prompts: Array<{
          kind: NonNullable<HudSnapshot['interactPrompt']>['kind'];
          label: string;
          dist: number;
        }> = [];
        const nearCavePortal = findNearestBaliCavePortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          5.4,
        );
        const nearAquaPortal = findNearestUnderwaterPortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          4.8,
          false,
        );
        if (nearRocket) {
          prompts.push({
            kind: nearRocket.mode === 'launch_to_space' ? 'rocket_launch' : 'space_return',
            label: nearRocket.label,
            dist: nearRocket.distance * 0.45,
          });
        }
        if (nearCavePortal) {
          prompts.push({
            kind: 'earth_core_portal',
            label: nearCavePortal.label,
            dist: nearCavePortal.distance * 0.5,
          });
        }
        if (nearAquaPortal) {
          prompts.push({
            kind: 'underwater_portal',
            label: nearAquaPortal.label,
            dist: nearAquaPortal.distance * 0.52,
          });
        }
        if (nearGeoPortal) {
          prompts.push({
            kind: 'underground_portal',
            label: nearGeoPortal.label,
            dist: nearGeoPortal.distance * 0.55,
          });
        }
        if (nearTrain) {
          prompts.push({
            kind: 'transit_board',
            label: `Naik ${nearTrain.label} (${nearTrain.nextStationName})`,
            dist: Math.hypot(nearTrain.x - this.playerState.x, nearTrain.z - this.playerState.z) * 0.45,
          });
        }
        if (nearMallPortal) {
          prompts.push({
            kind: 'mall_portal',
            label:
              nearMallPortal.kind === 'mall_elevator'
                ? `Lift Ekspres 30 Lantai (B${nearMallPortal.floorNumber} · Pilih B1–B30)`
                : nearMallPortal.kind === 'mall_to_freedom_up'
                  ? nearMallPortal.escalator.label
                  : nearMallPortal.kind === 'mall_to_station'
                    ? `Ke Peron ${nearMallPortal.gate.stationName} (${nearMallPortal.gate.stationCode})`
                    : 'Masuk Grand Mall Chengdu 30 Lantai (Hub 7 MRT)',
            dist: nearMallPortal.distance * 0.85,
          });
        }
        if (nearStation) {
          prompts.push({
            kind: 'transit_station',
            label: nearStation.atPlatform
              ? `Keluar Stasiun (${nearStation.station.shortCode})`
              : `Masuk ${nearStation.station.name}`,
            dist: nearStation.distance,
          });
        }
        if (nearGateJet) {
          prompts.push({
            kind: 'board_flight',
            label: `Board Flight at ${nearGateJet.name} (${nearGateJet.code})`,
            dist: Math.hypot(nearGateJet.gateJetX - this.playerState.x, nearGateJet.gateJetZ - this.playerState.z) * 0.4,
          });
        }
        if (nearRoofDoor) {
          prompts.push({
            kind: 'rooftop_enter',
            label: `Enter ${nearRoofDoor.rooftop.name} (Floor ${nearRoofDoor.targetFloor})`,
            dist: nearRoofDoor.distance,
          });
        }
        if (nearLadder) {
          prompts.push({
            kind: 'climb_ladder',
            label:
              nearLadder.entryEnd === 'top'
                ? `Climb Down ${nearLadder.ladder.label}`
                : `Climb ${nearLadder.ladder.label}`,
            dist: nearLadder.distance,
          });
        }
        if (nearEntrance && Math.abs(this.playerState.y - nearEntrance.doorY) < 2.4) {
          prompts.push({
            kind: 'building_enter',
            label: `Enter ${nearEntrance.name}`,
            dist: Math.hypot(nearEntrance.doorX - this.playerState.x, nearEntrance.doorZ - this.playerState.z),
          });
        }
        if (nearMission && Math.abs(this.playerState.y - CITY_LAYOUT.sidewalkHeight) < 2.2) {
          prompts.push({
            kind: 'mission',
            label: `Start ${nearMission.title}`,
            dist: Math.hypot(nearMission.startX - this.playerState.x, nearMission.startZ - this.playerState.z),
          });
        }
        if (nearVehicle && Math.abs(this.playerState.y - nearVehicle.y) < 3.6) {
          prompts.push({
            kind: 'vehicle',
            label:
              nearVehicle.kind === 'helicopter' ||
              nearVehicle.kind === 'prop_plane' ||
              nearVehicle.kind === 'fighter_jet'
                ? `Terbang ${nearVehicle.label}`
                : `Drive ${nearVehicle.label}`,
            dist: Math.hypot(nearVehicle.x - this.playerState.x, nearVehicle.z - this.playerState.z),
          });
        }
        if (nearKiosk) {
          prompts.push({
            kind: 'quiz_kiosk',
            label: nearKiosk.allCompleted
              ? `Review ${nearKiosk.nextSubjectName} Quiz`
              : `Answer ${nearKiosk.nextSubjectName} Quiz (${nearKiosk.remainingCount} left)`,
            dist: Math.hypot(nearKiosk.x - this.playerState.x, nearKiosk.z - this.playerState.z),
          });
        }
        if (nearNpc) {
          prompts.push({
            kind: 'npc_talk',
            label: `Ngobrol dengan ${nearNpc.npc.name || 'Warga'} (${nearNpc.npc.role || 'Warga'})`,
            dist: nearNpc.distance,
          });
        }
        const nearGaragePortal = findNearestGaragePortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          CITY_LAYOUT,
          5.6,
        );
        if (nearGaragePortal) {
          prompts.push({
            kind: 'garage_enter',
            label: 'Masuk Parkiran B1–B3',
            dist: Math.hypot(nearGaragePortal.apronX - this.playerState.x, nearGaragePortal.apronZ - this.playerState.z) * 0.9,
          });
        }
        const nearBillboard = findNearestBillboard(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          5.2,
        );
        if (nearBillboard) {
          prompts.push({
            kind: 'billboard',
            label: `Pasang Gambar di ${nearBillboard.spec.label}`,
            dist: nearBillboard.distance,
          });
        }
        const nearSolomonPortalPrompt = findNearestSolomonPortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          4.6,
        );
        if (nearSolomonPortalPrompt) {
          prompts.push({
            kind: 'earth_core_portal',
            label: nearSolomonPortalPrompt.label,
            dist: nearSolomonPortalPrompt.distance * 0.48,
          });
        }
        const nearBibleStoryPrompt = findNearestBibleStory(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          5.4,
        );
        if (nearBibleStoryPrompt) {
          prompts.push({
            kind: 'historical_exhibit',
            label: `Kisah Alkitab: ${nearBibleStoryPrompt.story.title}`,
            dist: nearBibleStoryPrompt.distance * 0.72,
          });
        }
        const nearArchivePortalPrompt = findNearestBibleArchivePortal(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          4.9,
        );
        if (nearArchivePortalPrompt) {
          prompts.push({
            kind: 'earth_core_portal',
            label: nearArchivePortalPrompt.label,
            dist: nearArchivePortalPrompt.distance * 0.45,
          });
        }
        const nearArchiveExhibitPrompt = findNearestBibleArchiveExhibit(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          5.4,
        );
        if (nearArchiveExhibitPrompt) {
          prompts.push({
            kind: 'historical_exhibit',
            label: `${nearArchiveExhibitPrompt.exhibit.category === 'artefak' ? 'Artefak' : 'Kisah'}: ${nearArchiveExhibitPrompt.exhibit.title}`,
            dist: nearArchiveExhibitPrompt.distance * 0.7,
          });
        }
        const nearBiblicalNpcPrompt = findNearestBiblicalNpc(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          4.2,
        );
        if (nearBiblicalNpcPrompt) {
          prompts.push({
            kind: 'npc_talk',
            label: `Bicara: ${nearBiblicalNpcPrompt.npc.name}`,
            dist: nearBiblicalNpcPrompt.distance * 0.9,
          });
        }
        const nearExhibit = findNearestHistoricalStation(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          5.4,
        );
        if (nearExhibit) {
          prompts.push({
            kind: 'historical_exhibit',
            label: `Baca: ${nearExhibit.station.title}`,
            dist: nearExhibit.distance * 0.85,
          });
        }
        prompts.sort((a, b) => a.dist - b.dist);
        if (prompts.length > 0) {
          interactPrompt = { kind: prompts[0].kind, label: prompts[0].label };
        }
      }
    } else if (this.playerMode === 'driving') {
      const drvSpec = activeVehicle ? VEHICLE_SPECS[activeVehicle.kind] : null;
      const nearCaveDrv =
        activeVehicle && drvSpec?.domain === 'land'
          ? findNearestBaliCavePortal(activeVehicle.x, activeVehicle.y, activeVehicle.z, 8.2)
          : null;
      const nearGeoDrv =
        activeVehicle && drvSpec?.domain === 'land'
          ? findNearestUndergroundPortal(activeVehicle.x, activeVehicle.y, activeVehicle.z, 7.8)
          : null;
      const nearAquaDrv =
        activeVehicle && drvSpec?.domain === 'land'
          ? findNearestUnderwaterPortal(activeVehicle.x, activeVehicle.y, activeVehicle.z, 7.8, false)
          : activeVehicle && (drvSpec?.domain === 'submersible' || drvSpec?.domain === 'water')
            ? findNearestUnderwaterPortal(activeVehicle.x, activeVehicle.y, activeVehicle.z, 10.5, true)
            : null;
      const nearPortal =
        activeVehicle && drvSpec?.domain === 'land'
          ? findNearestGaragePortal(activeVehicle.x, activeVehicle.y, activeVehicle.z, CITY_LAYOUT, 6.2)
          : null;
      if (nearCaveDrv) {
        interactPrompt = {
          kind: 'earth_core_portal',
          label:
            nearCaveDrv.mode === 'descend'
              ? 'Masuk Goa Agung Bali → Dasar Bumi Nusantara (-340m)'
              : 'Kembali melalui Goa ke Pulau Bali Baru',
        };
      } else if (nearGeoDrv) {
        interactPrompt = {
          kind: 'underground_portal',
          label:
            nearGeoDrv.mode === 'descend'
              ? `Masuk Desa Kuno Higayon ${nearGeoDrv.cityName} (-168m · Bawa Kereta)`
              : `Naik Tangga Batu Kuno ke ${nearGeoDrv.cityName} (Bawa Kereta)`,
        };
      } else if (nearAquaDrv) {
        interactPrompt = {
          kind: 'underwater_portal',
          label:
            nearAquaDrv.channel === 'sub_lock'
              ? nearAquaDrv.mode === 'descend'
                ? 'Selam Gerbang Samudra → Kanal Kota Bawah Laut (-232m)'
                : 'Naik Gerbang Selam → Teluk Permukaan'
              : nearAquaDrv.mode === 'descend'
                ? 'Turun Lift Batisfer → Kota Bawah Laut (-232m · Bawa Kendaraan)'
                : 'Naik Lift Batisfer → Permukaan (Bawa Kendaraan)',
        };
      } else if (nearPortal) {
        interactPrompt = {
          kind: 'garage_enter',
          label: 'Masuk Parkiran B1–B3 (Bawa Mobil)',
        };
      } else {
        const nearMission = findNearestMissionStart(
          this.playerState.x,
          this.playerState.z,
          this.missionRuntime,
          5.0,
        );
        if (nearMission) {
          interactPrompt = { kind: 'mission', label: `Start ${nearMission.title}` };
        }
      }
    }

    let activeMissionSnap: HudSnapshot['activeMission'] = null;
    if (this.missionRuntime.activeMission) {
      const am = this.missionRuntime.activeMission;
      const def = getMissionDefinition(am.missionId);
      const cp = def?.checkpoints[am.checkpointIndex];
      if (def && cp) {
        activeMissionSnap = {
          id: am.missionId,
          type: am.type,
          title: am.title,
          targetLabel: cp.label,
          targetX: cp.x,
          targetZ: cp.z,
          distanceToTarget: Math.round(Math.hypot(cp.x - coordX, cp.z - coordZ)),
          checkpointIndex: am.checkpointIndex,
          totalCheckpoints: am.totalCheckpoints,
          timeRemaining: Math.max(0, Math.ceil(am.timeRemaining)),
          reward: am.reward,
        };
      }
    }

    const availableMissions = this.missionRuntime.activeMission
      ? []
      : MISSION_DEFINITIONS.map((m) => ({
          id: m.id,
          type: m.type,
          title: m.title,
          x: m.startX,
          z: m.startZ,
          color: m.badgeColor,
        }));

    const trafficMarkers = this.vehicles
      .filter((v) => v.occupant === 'police' || v.occupant === 'traffic')
      .map((v) => ({ x: v.x, z: v.z, isPolice: v.isPolice }));

    const activeQuestionsCount = getActiveQuestions(this.questionDb).length;
    const activeElev = this.activeBlueprint?.elevators[0];
    const inElevCabin = Boolean(
      activeElev &&
        this.activeElevatorState &&
        isPointInElevatorCabin(
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          activeElev,
          this.activeElevatorState.currentY,
          0.18,
        ),
    );
    const explorationObjectives = evaluateExplorationObjectives(
      this.questionDb,
      this.quizProgress,
      this.explorationTracker,
    );

    const activeCity = getCityAt(coordX, coordZ, CITY_LAYOUT);
    const activeCityName =
      this.currentRealm === 'bible_archive'
        ? 'Arsip Alkitab Kuno'
        : this.currentRealm === 'solomon_temple'
          ? 'Bait Allah Salomo'
          : coordX <= -275 && coordX >= -435 && coordZ <= -350 && coordZ >= -500 && coordY > -40
            ? 'Pulau Ziarah & Romawi'
            : activeCity.name;

    this.callbacks.onSnapshot({
      phase: this.phase,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      timeLabel: formatTimeWeatherLabel(this.timeOfDay, this.weather),
      cityId: activeCity.id,
      cityName: activeCityName,
      district: district.id,
      districtName: this.activeBlueprint ? this.activeBlueprint.name : district.name,
      activeFlight: this.flightSequence
        ? (() => {
            const prog = Math.min(1, this.flightSequence.timer / this.flightSequence.duration);
            const phaseLabel =
              prog < 0.22
                ? 'Takeoff'
                : prog > 0.78
                  ? `Landing · ${this.flightSequence.destAirportCode}`
                  : `Cruising → ${this.flightSequence.destAirportCode}`;
            return {
              fromCityName: this.flightSequence.originCityName,
              toCityName: this.flightSequence.destCityName,
              progress: prog,
              phaseLabel,
            };
          })()
        : null,
      speed: activeVehicle ? Math.abs(activeVehicle.speed) : this.playerState.speed,
      stamina: this.playerState.stamina,
      health: Math.round(this.playerState.health),
      maxHealth: this.playerState.maxHealth,
      isSprinting: this.playerState.isSprinting,
      grounded: this.playerState.grounded,
      inWater: Boolean(this.playerState.inWater),
      isUnderwater: Boolean(this.playerState.isUnderwater),
      waterDepth:
        activeVehicle && activeVehicle.kind === 'submarine'
          ? Math.max(0, Math.round((WATER_SURFACE_Y - activeVehicle.y) * 10) / 10)
          : Math.round((this.playerState.waterDepth ?? 0) * 10) / 10,
      distanceWalked: this.playerState.distanceWalked,
      elapsedTime: this.playerState.elapsedTime,
      playerX: coordX,
      playerY: Math.round((activeVehicle ? activeVehicle.y : this.playerState.y) * 10) / 10,
      playerZ: coordZ,
      playerYaw: this.playerState.yaw,
      cameraYaw: this.playerState.cameraYaw,
      pointerLocked: this.pointerLocked,
      money: this.missionRuntime.money,
      wantedLevel: this.missionRuntime.wantedLevel,
      playerMode: this.playerMode,
      currentVehicleKind: activeVehicle ? activeVehicle.kind : null,
      currentVehicleLabel: activeVehicle ? activeVehicle.label : null,
      worldRealm: this.currentRealm,
      activeRocketFlight: this.rocketSequence
        ? (() => {
            const prog = Math.min(1, this.rocketSequence.timer / this.rocketSequence.duration);
            const isLaunch = this.rocketSequence.mode === 'launch_to_space';
            return {
              direction: isLaunch ? ('launch' as const) : ('return' as const),
              altitudeM: Math.round(this.playerState.y),
              progress: prog,
              phaseLabel: isLaunch
                ? prog < 0.25
                  ? 'Peluncuran Tahap 1'
                  : prog < 0.78
                    ? 'Menuju Orbit Antariksa'
                    : 'Merapat di Koloni Orbit'
                : prog < 0.25
                  ? 'De-orbit Shuttle'
                  : prog < 0.78
                    ? 'Masuk Atmosfer Bumi'
                    : 'Mendarat di Kosmodrom',
            };
          })()
        : null,
      interactPrompt,
      activeTransitRide: (() => {
        if (!this.activeTransitTrainId) return null;
        const tr = this.trains.find((t) => t.id === this.activeTransitTrainId);
        if (!tr) return null;
        const line = RAIL_LINES.find((l) => l.id === tr.lineId);
        const curSt = tr.currentStationId
          ? RAIL_STATIONS.find((s) => s.id === tr.currentStationId)
          : null;
        return {
          trainId: tr.id,
          lineName: line?.name ?? tr.label,
          mode: tr.mode,
          currentStationName: curSt?.name ?? null,
          nextStationName: tr.nextStationName,
          speedKmh: Math.round(tr.speed * 3.6),
          inTunnel: tr.inTunnel,
          stops: (line?.stationIds ?? []).map((sid) => {
            const st = RAIL_STATIONS.find((s) => s.id === sid);
            return {
              id: sid,
              name: st?.name ?? sid,
              shortCode: st?.shortCode ?? sid,
            };
          }),
        };
      })(),
      transitZoneLabel:
        !this.activeBlueprint
          ? getTransitZoneAt(
              coordX,
              activeVehicle ? activeVehicle.y : this.playerState.y,
              coordZ,
            )?.label ?? null
          : null,
      activeRooftopName: this.activeRooftop ? this.activeRooftop.name : null,
      isClimbingLadder: Boolean(this.activeLadder),
      photoModeActive: this.previewMode === 'photo',
      activeMission: activeMissionSnap,
      missionBanner: this.missionRuntime.missionBanner
        ? {
            status: this.missionRuntime.missionBanner.status,
            title: this.missionRuntime.missionBanner.title,
            reward: this.missionRuntime.missionBanner.reward,
            message: this.missionRuntime.missionBanner.message,
          }
        : null,
      availableMissions,
      trafficMarkers,
      progression: cloneProgression(this.progression),
      challenges: getChallengeStatuses(this.progression),
      completedMissionIds: [...this.missionRuntime.completedIds],
      settings: { ...this.settings },
      activityToast: this.activityToast,
      lastSavedAt: this.lastSavedAt,
      interior: this.activeBlueprint
        ? {
            active: true,
            buildingId: this.activeBlueprint.buildingId,
            buildingName: this.activeBlueprint.name,
            category: this.activeBlueprint.category,
            subtype: this.activeBlueprint.subtype,
            currentFloor: this.currentInteriorFloor,
            totalFloors: this.activeBlueprint.floorsCount,
            hasElevator: this.activeBlueprint.elevators.length > 0,
            elevatorFloor: this.activeElevatorState?.currentFloor,
            elevatorMoving: this.activeElevatorState?.moving,
            elevatorDoorState: this.activeElevatorState?.doorState,
            elevatorHoldSeconds:
              this.activeElevatorState && this.activeElevatorState.doorState === 'open'
                ? Math.ceil(this.activeElevatorState.holdTimer)
                : 0,
            elevatorSensorActive: this.activeElevatorState?.sensorActive ?? false,
            inElevatorCabin: inElevCabin,
          }
        : null,
      transitionFade: this.transitionFade,
      quizPoints: this.quizProgress.earnedPoints,
      knowledgePoints: this.knowledgePoints,
      completedQuestionsCount: this.quizProgress.completedQuestionIds.length,
      activeQuestionsCount,
      explorationObjectives,
      animState: this.playerAnimRuntime.currentState,
      isSitting: Boolean(this.activeSitSpot),
      remotePlayerMarkers: [...this.remoteAvatars.values()]
        .filter((e) => e.state.target.currentBuilding === (this.activeBlueprint?.buildingId || null))
        .map((e) => ({
          playerId: e.state.playerId,
          displayName: e.state.displayName,
          x: e.state.x,
          z: e.state.z,
          groupId: e.state.target.groupId ?? null,
        })),
      nearbyPlayers: [...this.remoteAvatars.values()]
        .filter((e) => {
          const sameB = (e.state.target.currentBuilding || null) === (this.activeBlueprint?.buildingId || null);
          const sameF = !this.activeBlueprint || e.state.target.currentFloor === this.currentInteriorFloor;
          if (!sameB || !sameF) return false;
          return Math.hypot(e.state.x - this.playerState.x, e.state.z - this.playerState.z) <= 6.5;
        })
        .map((e) => ({
          playerId: e.state.playerId,
          displayName: e.state.displayName,
          distance: Math.round(Math.hypot(e.state.x - this.playerState.x, e.state.z - this.playerState.z) * 10) / 10,
          animState: e.state.target.animState || e.state.target.movementState,
          currentActivity: e.state.target.currentActivity,
        }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 6),
      dailyMissions: this.dailyMissionsState,
      cityConstruction: {
        totalBuildingsCompleted: this.cityConstructionState.totalBuildingsCompleted,
        totalWorkActions: this.cityConstructionState.totalWorkActions,
        sites: getSiteSummaryList(this.cityConstructionState),
      },
      offlineConstructionSummary: null,
    });
  }

  private setupListeners(): void {
    const canvas = this.renderer.domElement;

    const isTextInputFocused = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTextInputFocused(e.target)) {
        return;
      }
      if (this.previewMode !== 'none') {
        return;
      }

      if (e.code === 'KeyM') {
        this.toggleMute();
        return;
      }

      if (e.code === 'KeyT' && this.phase === 'playing') {
        this.cycleTimeOfDay();
        return;
      }

      if (e.code === 'KeyY' && this.phase === 'playing') {
        this.cycleWeather();
        return;
      }

      if (this.phase === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (this.phase === 'playing') {
          this.pauseGame();
        } else if (this.phase === 'paused') {
          this.resumeGame();
        }
        return;
      }

      if (this.phase !== 'playing') return;

      if (e.code === 'KeyE' && !e.repeat) {
        e.preventDefault();
        this.triggerInteract();
        return;
      }

      if (e.code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        this.triggerMissionAction();
        return;
      }

      this.audio.unlock();

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.input.forward = true;
          this.drivingInput.accelerate = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.input.backward = true;
          this.drivingInput.brakeReverse = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.input.left = true;
          this.drivingInput.steerLeft = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.input.right = true;
          this.drivingInput.steerRight = true;
          break;
        case 'KeyQ':
        case 'ControlLeft':
        case 'ControlRight':
          if (!e.shiftKey && !e.altKey && !e.metaKey) {
            this.input.diveHeld = true;
            this.drivingInput.dive = true;
          }
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.input.sprint = true;
          this.drivingInput.dive = true;
          break;
        case 'Space':
          e.preventDefault();
          if (!this.input.jumpHeld) {
            this.input.jumpJustPressed = true;
          }
          this.input.jumpHeld = true;
          this.drivingInput.handbrake = true;
          this.drivingInput.ascend = true;
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.input.forward = false;
          this.drivingInput.accelerate = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.input.backward = false;
          this.drivingInput.brakeReverse = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.input.left = false;
          this.drivingInput.steerLeft = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.input.right = false;
          this.drivingInput.steerRight = false;
          break;
        case 'KeyQ':
        case 'ControlLeft':
        case 'ControlRight':
          this.input.diveHeld = false;
          this.drivingInput.dive = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.input.sprint = false;
          this.drivingInput.dive = false;
          break;
        case 'Space':
          this.input.jumpHeld = false;
          this.drivingInput.handbrake = false;
          this.drivingInput.ascend = false;
          break;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (this.phase !== 'playing') return;
      this.audio.unlock();
      this.isMouseDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (e.button === 0 && !this.pointerLocked && canvas.requestPointerLock) {
        try {
          const maybePromise = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Mouse-drag fallback works even when pointer lock is unavailable
        }
      }
    };

    const onMouseUp = () => {
      this.isMouseDragging = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.phase !== 'playing') return;
      if (this.pointerLocked) {
        if (this.skipNextLockedMove) {
          this.skipNextLockedMove = false;
          return;
        }
        const mx = Math.max(-45, Math.min(45, e.movementX));
        const my = Math.max(-45, Math.min(45, e.movementY));
        this.rotateCameraBy(mx * 0.0028, my * 0.0022);
      } else if (this.isMouseDragging) {
        const dx = Math.max(-60, Math.min(60, e.clientX - this.lastMouseX));
        const dy = Math.max(-60, Math.min(60, e.clientY - this.lastMouseY));
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.rotateCameraBy(dx * 0.0045, dy * 0.0035);
      }
    };

    const onPointerLockChange = () => {
      const nowLocked = document.pointerLockElement === canvas;
      if (nowLocked && !this.pointerLocked) {
        this.skipNextLockedMove = true;
      }
      this.pointerLocked = nowLocked;
      this.pushHudSnapshot(true);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (this.phase !== 'playing') return;
      this.audio.unlock();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (this.cameraTouchId === null) {
          this.cameraTouchId = t.identifier;
          this.lastTouchX = t.clientX;
          this.lastTouchY = t.clientY;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (this.phase !== 'playing' || this.cameraTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === this.cameraTouchId) {
          const dx = t.clientX - this.lastTouchX;
          const dy = t.clientY - this.lastTouchY;
          this.lastTouchX = t.clientX;
          this.lastTouchY = t.clientY;
          this.rotateCameraBy(dx * 0.0055, dy * 0.0042);
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.cameraTouchId) {
          this.cameraTouchId = null;
        }
      }
    };

    const onBlur = () => {
      this.clearHeldInputs();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        this.clearHeldInputs();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextError?.('WebGL context lost. Attempting recovery...');
    };

    const onContextRestored = () => {
      this.callbacks.onContextError?.('');
    };

    const handleResize = () => {
      if (this.isDisposed) return;
      const w = Math.max(this.container.clientWidth || window.innerWidth || 320, 240);
      const h = Math.max(this.container.clientHeight || window.innerHeight || 240, 240);
      if (!shouldApplyRendererResize(this.lastViewportWidth, this.lastViewportHeight, w, h)) {
        return;
      }
      this.lastViewportWidth = w;
      this.lastViewportHeight = h;
      this.camera.aspect = w / h;
      if (this.previewMode !== 'photo' && !this.photoState.active) {
        this.camera.fov = computeStableCameraFov(w, h, this.getActiveCameraFovMode());
      }
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.renderer.render(this.scene, this.camera);
    };

    const onWheelPreventZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('wheel', onWheelPreventZoom, { passive: false });
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: true });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(handleResize);
      this.resizeObserver.observe(this.container);
    }

    this.disposeCallbacks.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('wheel', onWheelPreventZoom);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      this.resizeObserver?.disconnect();
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
    if (gl && typeof gl.fenceSync === 'function' && typeof gl.flush === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const poll = () => {
          if (this.isDisposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
    }
    this.frameId = window.setTimeout(cb, 120);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.isDisposed) return;

      const now = performance.now();
      const rawDt = Math.max(0.001, (now - this.lastTickTime) / 1000);
      this.lastTickTime = now;
      const dt = Math.min(rawDt, 0.05);
      const elevDt = Math.min(rawDt, 0.1);
      const transitionDt = Math.min(rawDt, 0.25);
      const isNightOrDusk = this.timeOfDay === 'malam' || this.timeOfDay === 'sore';

      if (this.phase === 'playing' && !this.activeBlueprint && this.previewMode === 'none') {
        const cyc = stepWeatherCycle(this.weather, this.weatherCycleTimer, dt);
        this.weatherCycleTimer = cyc.timerSeconds;
        if (cyc.changed) {
          this.weather = cyc.weather;
          this.settings.weather = cyc.weather;
          this.showActivityToast(`Cuaca: ${WEATHER_PRESETS[cyc.weather].label}`, 3.0);
          this.pushHudSnapshot(true);
        }
      }

      if (!this.activeBlueprint) {
        this.updateTimeOfDayLighting(dt);
      }

      // Autonomous NPC City Construction advances silently without HUD console/toast spam
      this.cityConstructionTimer += dt;
      if (this.cityConstructionTimer >= 0.5) {
        const consStep = stepCityConstruction(
          this.cityConstructionState,
          this.cityConstructionTimer,
          Date.now(),
        );
        this.cityConstructionState = consStep.state;
        this.cityConstructionTimer = 0;
      }
      const showSurfaceDetails = !this.activeBlueprint && this.currentRealm === 'surface';
      this.constructionWorldRig.group.visible = showSurfaceDetails;
      this.billboardRig.group.visible = showSurfaceDetails;
      this.zooParkRig.group.visible = showSurfaceDetails;
      this.marineLifeRig.group.visible = showSurfaceDetails;
      if (showSurfaceDetails) {
        this.constructionWorldRig.update(
          this.cityConstructionState,
          this.worldElapsed,
          this.playerState.x,
          this.playerState.z,
          true,
        );
        this.billboardRig.update(this.worldElapsed);
        const cullMul = this.getCullingMultiplier();
        this.zooParkRig.update(this.worldElapsed, this.playerState.x, this.playerState.z, cullMul);
        this.marineLifeRig.update(this.worldElapsed, this.playerState.x, this.playerState.z, cullMul);
      }

      // Periodically verify 24h UTC Daily Missions reset while active
      this.dailyCycleCheckTimer += dt;
      if (this.dailyCycleCheckTimer >= 5) {
        this.dailyCycleCheckTimer = 0;
        const cycleSync = syncDailyMissionsCycle(this.dailyMissionsState, Date.now());
        if (cycleSync.didReset) {
          this.dailyMissionsState = cycleSync.state;
          this.visitedDailyBuildingIds.clear();
          this.visitedDailyConstructionSites.clear();
          if (this.phase === 'playing') {
            this.showActivityToast('Misi Harian 24 jam telah direset!', 3.8);
            this.pushHudSnapshot(true);
          }
        }
      }

      if (this.phase === 'title') {
        this.titleElapsed += dt;
        this.worldElapsed += dt;
        this.updateTitleCamera(this.titleElapsed);
        stepSkyLifeState(this.skyLifeState, dt);
        this.skyLifeRig.update(this.skyLifeState);
        this.builtCity.updateEnvironment(
          this.worldElapsed,
          this.camera.position.x,
          this.camera.position.z,
        );
        stepNpcs(this.npcs, dt, 999, 999, CITY_LAYOUT);
        stepTrafficAndPolice(this.vehicles, dt, this.worldElapsed, 0, 999, 999, false, CITY_LAYOUT);
        resolveVehiclesPairwise(this.vehicles);
        for (let i = 0; i < this.npcs.length; i++) {
          this.npcRigs[i].root.visible = true;
          animateNpcRig(this.npcRigs[i], this.npcs[i], this.titleElapsed);
        }
        for (let i = 0; i < this.vehicles.length; i++) {
          animateVehicleRig(this.vehicleRigs[i], this.vehicles[i], 0, isNightOrDusk);
        }
        animateCharacterRig(this.playerRig, this.playerState, 0, this.titleElapsed);
      } else if (this.phase === 'playing' && this.previewMode === 'photo') {
        // Photo Mode: Freeze local character in chosen pose while keeping the 3D city, sky life, boats, traffic & NPCs alive!
        this.worldElapsed += dt;
        stepSkyLifeState(this.skyLifeState, dt);
        this.skyLifeRig.update(this.skyLifeState);
        this.builtCity.updateEnvironment(
          this.worldElapsed,
          this.playerState.x,
          this.playerState.z,
        );
        this.audio.updateEngineSound(false, 0, 1);

        if (!this.activeBlueprint) {
          stepNpcs(this.npcs, dt, this.playerState.x, this.playerState.z, CITY_LAYOUT);
          stepTrafficAndPolice(
            this.vehicles,
            dt,
            this.worldElapsed,
            0,
            this.playerState.x,
            this.playerState.z,
            false,
            CITY_LAYOUT,
          );
          resolveVehiclesPairwise(this.vehicles);
          for (let i = 0; i < this.npcs.length; i++) {
            const npc = this.npcs[i];
            const rig = this.npcRigs[i];
            const visible =
              Math.hypot(npc.x - this.playerState.x, npc.z - this.playerState.z) <= 135;
            rig.root.visible = visible;
            if (visible) animateNpcRig(rig, npc, this.worldElapsed);
          }
          for (let i = 0; i < this.vehicles.length; i++) {
            const v = this.vehicles[i];
            const rig = this.vehicleRigs[i];
            const visible =
              Math.hypot(v.x - this.playerState.x, v.z - this.playerState.z) <= 185;
            rig.root.visible = visible;
            if (visible) animateVehicleRig(rig, v, 0, isNightOrDusk);
          }
        }

        stepCharacterAnimRuntime(
          this.playerAnimRuntime,
          {
            speed: 0,
            vy: 0,
            grounded: true,
            isSprinting: false,
            isMoving: false,
            isDriving: false,
            onStairs: false,
            photoPose: this.photoState.pose,
            sitting: this.photoState.pose === 'sit',
            elapsedTime: this.worldElapsed,
          },
          dt,
        );
        const pGroundY = this.activeBlueprint
          ? this.playerState.y
          : getGroundHeightAt(this.playerState.x, this.playerState.z, CITY_LAYOUT, this.playerState.y);
        applyArticulatedPoseToRig(
          this.playerRig,
          this.playerAnimRuntime.pose,
          this.playerState.x,
          this.playerState.y,
          this.playerState.z,
          this.playerState.yaw,
          pGroundY,
          1,
        );
        this.updatePhotoModeCamera(dt);
        this.pushHudSnapshot(false);
      } else if (
        this.phase === 'playing' &&
        (this.previewMode === 'teacher' ||
          this.previewMode === 'quiz' ||
          this.previewMode === 'pin' ||
          this.previewMode === 'session' ||
          this.previewMode === 'elevator' ||
          this.previewMode === 'flight' ||
          this.previewMode === 'shop' ||
          this.previewMode === 'billboard')
      ) {
        // Freeze gameplay physics & timers while modal dialogs are open
        this.audio.updateEngineSound(false, 0, 1);
      } else if (this.phase === 'playing') {
        this.worldElapsed += dt;
        this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.8);
        this.timeSinceDamage += dt;
        if (this.activityToastTimer > 0) {
          this.activityToastTimer -= dt;
          if (this.activityToastTimer <= 0) {
            this.activityToast = null;
          }
        }
        this.stepParticlePool(dt);

        // Stand up automatically if player attempts to walk or jump while seated
        if (
          this.activeSitSpot &&
          (this.input.forward ||
            this.input.backward ||
            this.input.left ||
            this.input.right ||
            Math.abs(this.input.moveX) > 0.15 ||
            Math.abs(this.input.moveY) > 0.15 ||
            this.input.jumpJustPressed)
        ) {
          this.activeSitSpot = null;
        }

        // Building enter/exit door transition animation sequence
        if (this.buildingTransition) {
          const bt = this.buildingTransition;
          bt.timer += dt;

          // Animate exterior door opening during enter transition
          this.builtCity.exteriorDoors.forEach((rig) => {
            const target = rig.targetOpen ? 1 : 0;
            const next = rig.openProgress + (target - rig.openProgress) * Math.min(1, dt * 8);
            rig.setOpenProgress(next);
          });

          if (this.activeBuiltInterior) {
            stepInteriorDoors(this.activeInteriorDoors, dt);
            this.activeBuiltInterior.syncDoors(this.activeInteriorDoors);
          }

          if (bt.kind === 'enter') {
            if (!bt.swapped) {
              this.transitionFade = Math.max(0, Math.min(1, (bt.timer - 0.16) / 0.22));
              if (bt.timer >= 0.38 && bt.entrance) {
                bt.swapped = true;
                this.transitionFade = 1;
                this.swapToInterior(bt.entrance, bt.targetFloor, {
                  portal: bt.garagePortal,
                  drivenVehicle: bt.garageDrivenVehicle,
                });
              }
            } else {
              this.transitionFade = Math.max(0, 1 - (bt.timer - 0.38) / 0.22);
              if (bt.timer >= 0.6) {
                this.transitionFade = 0;
                this.buildingTransition = null;
                this.pushHudSnapshot(true);
              }
            }
          } else if (bt.kind === 'exit') {
            if (!bt.swapped) {
              this.transitionFade = Math.max(0, Math.min(1, (bt.timer - 0.12) / 0.2));
              if (bt.timer >= 0.34) {
                bt.swapped = true;
                this.transitionFade = 1;
                this.exitInteriorToCity(bt.rooftopTarget, bt.garagePortal, bt.undergroundTarget);
              }
            } else {
              this.transitionFade = Math.max(0, 1 - (bt.timer - 0.34) / 0.22);
              if (bt.timer >= 0.56) {
                this.transitionFade = 0;
                this.buildingTransition = null;
                this.pushHudSnapshot(true);
              }
            }
          }

          this.pushHudSnapshot(true);
        } else if (this.activeBlueprint && this.activeBuiltInterior) {
          // Active Indoor 3D Building Interior Gameplay
          stepInteriorDoors(this.activeInteriorDoors, dt);
          this.activeBuiltInterior.syncDoors(this.activeInteriorDoors);
          this.activeBuiltInterior.update?.(this.worldElapsed);

          const elevBlueprint = this.activeBlueprint.elevators[0];
          const isNightOrDuskInt = this.timeOfDay === 'malam' || this.timeOfDay === 'sore';

          if (this.playerMode === 'driving') {
            this.stepActiveElevatorWithSensor(elevDt);
            this.playerState.elapsedTime += dt;
            const activeV = this.getActiveVehicle();
            if (activeV && activeV.parkedInteriorBuildingId === this.activeBlueprint.buildingId) {
              const upgrades = this.progression.vehicleUpgrades[activeV.kind];
              const spec = getUpgradedVehicleSpec(activeV.kind, upgrades);
              const prevX = activeV.x;
              const prevZ = activeV.z;
              const col = stepInteriorVehiclePhysics(
                activeV,
                this.drivingInput,
                dt,
                this.activeBlueprint,
                this.activeInteriorDoors,
                this.activeElevatorState,
                upgrades,
              );
              resolveVehiclesPairwise(this.vehicles);
              if (col.collided && col.impactSpeed > 4.5) {
                this.cameraTrauma = Math.min(1, this.cameraTrauma + Math.min(0.45, col.impactSpeed / 22));
                this.audio.playCollision(col.impactSpeed / 22);
                this.spawnImpactParticles(activeV.x, activeV.y + 0.3, activeV.z, 4);
              }
              this.playerState.x = activeV.x;
              this.playerState.y = activeV.y;
              this.playerState.z = activeV.z;
              this.playerState.yaw = activeV.yaw;
              this.playerState.speed = Math.abs(activeV.speed);
              const stepDist = Math.hypot(activeV.x - prevX, activeV.z - prevZ);
              this.playerState.distanceWalked += stepDist;
              this.progression.totalDistance += stepDist;
              this.currentInteriorFloor = col.floorInfo.currentFloor;
              if (this.currentInteriorFloor !== this.prevInteriorFloor) {
                this.prevInteriorFloor = this.currentInteriorFloor;
                this.activeBuiltInterior.syncVisibleFloorWindow(this.currentInteriorFloor);
                recordVisitedBuilding(
                  this.explorationTracker,
                  this.activeBlueprint.buildingId,
                  this.currentInteriorFloor,
                );
                this.showActivityToast(
                  this.activeBlueprint.subtype === 'zoo_oceanarium'
                    ? `${formatFloorLabel(this.currentInteriorFloor)} · Oseanarium Dasar Laut`
                    : `${formatFloorLabel(this.currentInteriorFloor)} · Parkiran Bawah Tanah`,
                );
              }

              const openRider = Boolean(spec.openRider || spec.isMotorcycle);
              if (openRider) {
                const seat = computeVehicleSeatWorldPos(activeV);
                stepCharacterAnimRuntime(
                  this.playerAnimRuntime,
                  {
                    speed: Math.abs(activeV.speed),
                    vy: 0,
                    grounded: true,
                    isSprinting: false,
                    isMoving: Math.abs(activeV.speed) > 0.4,
                    isDriving: true,
                    isMotorcycle: Boolean(spec.isMotorcycle),
                    onStairs: false,
                    elapsedTime: this.playerState.elapsedTime,
                  },
                  dt,
                );
                applyArticulatedPoseToRig(
                  this.playerRig,
                  this.playerAnimRuntime.pose,
                  seat.x,
                  seat.y - 0.55,
                  seat.z,
                  activeV.yaw,
                  seat.y - 0.55,
                  1,
                );
                this.playerRig.root.visible = true;
                this.playerRig.root.rotation.z = activeV.leanAngle;
              } else {
                this.playerRig.root.visible = false;
              }

              this.audio.updateEngineSound(true, Math.abs(activeV.speed), spec.maxSpeed);
              this.updateDrivingCamera(activeV, dt);
            } else {
              this.playerMode = 'on_foot';
              this.activeVehicleId = null;
              this.playerRig.root.visible = true;
              document.body.dataset.mode = 'on_foot';
            }
          } else if (this.playerMode === 'entering') {
            this.stepActiveElevatorWithSensor(elevDt);
            this.playerState.elapsedTime += dt;
            this.transitionTimer += transitionDt;
            const t = Math.min(1, this.transitionTimer / this.transitionDuration);
            const ease = 1 - Math.pow(1 - t, 3);
            const hop = Math.sin(t * Math.PI) * 0.22;
            this.playerState.x =
              this.transitionStartPos.x + (this.transitionEndPos.x - this.transitionStartPos.x) * ease;
            this.playerState.z =
              this.transitionStartPos.z + (this.transitionEndPos.z - this.transitionStartPos.z) * ease;
            this.playerState.y =
              this.transitionStartPos.y +
              (this.transitionEndPos.y - this.transitionStartPos.y) * ease +
              hop;
            this.playerState.yaw =
              this.transitionStartPos.yaw +
              shortestAngleDelta(this.transitionStartPos.yaw, this.transitionEndPos.yaw) * ease;

            this.playerRig.root.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
            this.playerRig.root.rotation.y = this.playerState.yaw;

            const activeV = this.getActiveVehicle();
            if (activeV) {
              const vSpec = VEHICLE_SPECS[activeV.kind];
              const openRider = Boolean(vSpec.openRider || vSpec.isMotorcycle);
              if (t >= 0.72 && !openRider) {
                this.playerRig.root.visible = false;
              }
              this.updateDrivingCamera(activeV, dt);
            }
            if (t >= 1) {
              this.playerMode = 'driving';
              document.body.dataset.mode = 'driving';
              this.pushHudSnapshot(true);
            }
          } else if (this.playerMode === 'exiting') {
            this.stepActiveElevatorWithSensor(elevDt);
            this.playerState.elapsedTime += dt;
            this.transitionTimer += transitionDt;
            const t = Math.min(1, this.transitionTimer / this.transitionDuration);
            const ease = 1 - Math.pow(1 - t, 3);
            const hop = Math.sin(t * Math.PI) * 0.28;
            this.playerState.x =
              this.transitionStartPos.x + (this.transitionEndPos.x - this.transitionStartPos.x) * ease;
            this.playerState.z =
              this.transitionStartPos.z + (this.transitionEndPos.z - this.transitionStartPos.z) * ease;
            this.playerState.y =
              this.transitionStartPos.y +
              (this.transitionEndPos.y - this.transitionStartPos.y) * ease +
              hop;
            this.playerState.yaw = this.transitionEndPos.yaw;
            this.playerRig.root.visible = true;
            this.playerRig.root.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
            this.playerRig.root.rotation.set(0, this.playerState.yaw, 0);
            const floorInfo = getInteriorFloorAndCeilingAt(
              this.playerState.x,
              this.playerState.y,
              this.playerState.z,
              this.activeBlueprint,
              this.activeElevatorState,
            );
            this.updateInteriorCamera(dt, floorInfo);
            if (t >= 1) {
              this.playerMode = 'on_foot';
              this.activeVehicleId = null;
              this.playerState.speed = 0;
              this.playerState.vx = 0;
              this.playerState.vz = 0;
              this.playerState.y = floorInfo.floorY;
              this.playerState.grounded = true;
              this.currentInteriorFloor = floorInfo.currentFloor;
              document.body.dataset.mode = 'on_foot';
              this.pushHudSnapshot(true);
            }
          } else {
            // Step physically animated 3D Elevator + carry cabin passengers smoothly
            let ridingInElevator = false;
            if (this.activeElevatorState && elevBlueprint) {
              const wasInCabin = isPointInElevatorCabin(
                this.playerState.x,
                this.playerState.y,
                this.playerState.z,
                elevBlueprint,
                this.activeElevatorState.currentY,
                0.2,
              );
              const elevEvents = this.stepActiveElevatorWithSensor(elevDt);
              if (elevEvents.arrivedFloor !== null) {
                this.audio.playElevatorChime();
                if (wasInCabin) {
                  const arrived = elevEvents.arrivedFloor;
                  const arrivedSlab = this.activeBlueprint.floorSlabs.find(
                    (s) => s.floorNumber === arrived,
                  );
                  if (arrived < 0) {
                    if (this.activeBlueprint.subtype === 'zoo_oceanarium') {
                      const ocnFl = elevBlueprint.floors.find((f) => f.floorNumber === arrived);
                      this.showActivityToast(`Arrived: ${ocnFl?.label ?? formatFloorLabel(arrived)}`);
                    } else {
                      this.showActivityToast(`Arrived: ${formatFloorLabel(arrived)} · Parking`);
                    }
                  } else if (arrived === this.activeBlueprint.floorsCount && arrivedSlab?.hasOpenSky) {
                    this.showActivityToast(`Arrived: Floor ${arrived} · Open-Air Skydeck`);
                  } else {
                    this.showActivityToast(`Arrived: ${formatFloorLabel(arrived)}`);
                  }
                }
              }
              if (wasInCabin) {
                ridingInElevator = true;
                this.playerState.y = this.activeElevatorState.currentY;
                this.playerState.vy = 0;
                this.playerState.grounded = true;
              }
            }

            const prevX = this.playerState.x;
            const prevZ = this.playerState.z;
            const prevY = this.playerState.y;
            const prevYaw = this.playerState.yaw;

            let res: ReturnType<typeof stepInteriorPlayerPhysics>;
            if (this.activeSitSpot) {
              this.input.jumpJustPressed = false;
              this.playerState.elapsedTime += dt;
              this.playerState.speed = 0;
              this.playerState.isMoving = false;
              res = {
                jumped: false,
                landed: false,
                floorInfo: getInteriorFloorAndCeilingAt(
                  this.playerState.x,
                  this.playerState.y,
                  this.playerState.z,
                  this.activeBlueprint,
                  this.activeElevatorState,
                ),
              };
            } else {
              res = stepInteriorPlayerPhysics(
                this.playerState,
                this.input,
                dt,
                this.activeBlueprint,
                this.activeInteriorDoors,
                this.activeElevatorState,
              );
            }

            if (ridingInElevator && this.activeElevatorState) {
              this.playerState.y = this.activeElevatorState.currentY;
              this.playerState.grounded = true;
              res.floorInfo.currentFloor = this.activeElevatorState.currentFloor;
              res.floorInfo.floorY = this.activeElevatorState.currentY;
              res.floorInfo.ceilingY = this.activeElevatorState.currentY + 3.4;
            }

            this.input.jumpJustPressed = false;
            this.currentInteriorFloor = res.floorInfo.currentFloor;
            this.prevOnStairs = res.floorInfo.onStairs;

            const intCity = this.activeEntrance
              ? getCityAt(this.activeEntrance.doorX, this.activeEntrance.doorZ, CITY_LAYOUT)
              : getCityAt(this.playerState.x, this.playerState.z, CITY_LAYOUT);
            stepInteriorNpcs(
              this.interiorNpcs,
              dt,
              this.playerState.x,
              this.playerState.y,
              this.playerState.z,
              this.activeBlueprint,
              this.activeInteriorDoors,
              this.interiorKiosks,
              {
                cityName: intCity.name,
                districtName: this.activeBlueprint.name,
                buildingName: this.activeBlueprint.name,
                weather: this.weather,
                timeOfDay: this.timeOfDay,
              },
            );
            if (!this.activeSitSpot && !ridingInElevator) {
              resolvePlayerVsNpcs(this.playerState, this.interiorNpcs, NPC_RADIUS, {
                playerYieldWeight: 0.15,
              });
            }
            const distinctFloorCount = new Set(
              this.activeBlueprint.floorSlabs.map((s) => s.floorNumber),
            ).size;
            const cullIntNpcByFloor = distinctFloorCount > 4;
            for (let i = 0; i < this.interiorNpcs.length; i++) {
              const npc = this.interiorNpcs[i];
              const rig = this.interiorNpcRigs[i];
              const fl = npc.floorNumber ?? 1;
              const visible =
                !cullIntNpcByFloor ||
                areInteriorFloorsAdjacentOrSame(this.activeBlueprint, fl, this.currentInteriorFloor);
              rig.root.visible = visible;
              if (visible) {
                const distSq = (npc.x - this.playerState.x) ** 2 + (npc.z - this.playerState.z) ** 2;
                animateNpcRig(
                  rig,
                  npc,
                  this.worldElapsed,
                  Boolean(npc.isTalkingToPlayer || (Math.abs(npc.y - this.playerState.y) < 1.6 && distSq < 81)),
                );
              }
            }
            this.progression.totalDistance += Math.hypot(
              this.playerState.x - prevX,
              this.playerState.z - prevZ,
            );

            if (this.currentInteriorFloor !== this.prevInteriorFloor) {
              this.prevInteriorFloor = this.currentInteriorFloor;
              this.activeBuiltInterior.syncVisibleFloorWindow(this.currentInteriorFloor);
              recordVisitedBuilding(
                this.explorationTracker,
                this.activeBlueprint.buildingId,
                this.currentInteriorFloor,
              );
              if (res.floorInfo.hasOpenSky) {
                this.showActivityToast(`Floor ${this.currentInteriorFloor} · Open-Air Skydeck!`);
              }
            }

            // Open-Air Rooftop Skyline visibility: reveal city skyline, sky life & time-of-day sky on highest Skydeck
            if (res.floorInfo.hasOpenSky) {
              if (!this.builtCity.group.visible) {
                this.builtCity.group.visible = true;
              }
              this.skyLifeRig.group.visible = true;
              stepSkyLifeState(this.skyLifeState, dt);
              this.skyLifeRig.update(this.skyLifeState);
              this.builtCity.updateEnvironment(
                this.worldElapsed,
                this.playerState.x,
                this.playerState.z,
              );
              this.updateTimeOfDayLighting(dt);
            } else {
              this.skyLifeRig.group.visible = false;
              if (this.builtCity.group.visible) {
                this.builtCity.group.visible = false;
                (this.scene.background as THREE.Color).setHex(0x131822);
                const fog = this.scene.fog as THREE.FogExp2;
                fog.color.setHex(0x131822);
                fog.density = 0;
                this.sunLight.intensity = 0.22;
                this.hemiLight.color.setHex(this.activeBlueprint.ambientColor);
                this.hemiLight.groundColor.setHex(0x475569);
                this.hemiLight.intensity = 0.92;
                this.scene.environmentIntensity = 0.55;
                this.renderer.toneMappingExposure = 1.12;
              }
            }

            if (res.jumped) this.audio.playJump();
            if (res.landed) this.audio.playLand();
            this.audio.updateFootsteps(
              this.playerState.gaitPhase,
              this.playerState.grounded,
              this.playerState.isMoving,
              this.playerState.isSprinting,
            );
            this.audio.updateEngineSound(false, 0, 1);

            const dy = this.playerState.y - prevY;
            const stairDir: 'up' | 'down' | 'none' =
              !res.floorInfo.onStairs ? 'none' : dy > 0.008 ? 'up' : dy < -0.008 ? 'down' : 'none';
            const turnDeltaYaw = shortestAngleDelta(prevYaw, this.playerState.yaw) / Math.max(0.001, dt);
            stepCharacterAnimRuntime(
              this.playerAnimRuntime,
              {
                speed: this.playerState.speed,
                vy: this.playerState.vy,
                grounded: this.playerState.grounded,
                isSprinting: this.playerState.isSprinting,
                isMoving: this.playerState.isMoving,
                isDriving: false,
                onStairs: res.floorInfo.onStairs,
                stairDirection: stairDir,
                turnDeltaYaw,
                inElevator: ridingInElevator,
                sitting: Boolean(this.activeSitSpot),
                elapsedTime: this.playerState.elapsedTime,
              },
              dt,
            );
            applyArticulatedPoseToRig(
              this.playerRig,
              this.playerAnimRuntime.pose,
              this.playerState.x,
              this.playerState.y,
              this.playerState.z,
              this.playerState.yaw,
              res.floorInfo.floorY,
              this.playerState.squashY,
            );
            this.prevPlayerY = this.playerState.y;
            this.prevPlayerYaw = this.playerState.yaw;

            if (this.previewMode === 'customize') {
              this.updateCustomizePreviewCamera(dt);
            } else {
              this.updateInteriorCamera(dt, res.floorInfo);
            }
          }

          for (let i = 0; i < this.vehicles.length; i++) {
            const v = this.vehicles[i];
            const rig = this.vehicleRigs[i];
            const inHere = v.parkedInteriorBuildingId === this.activeBlueprint.buildingId;
            rig.root.visible = inHere;
            if (inHere) {
              animateVehicleRig(rig, v, this.missionRuntime.wantedLevel, isNightOrDuskInt);
            }
          }

          this.pushHudSnapshot(false);
        } else {
          // Outdoor City Gameplay
          this.builtCity.exteriorDoors.forEach((rig) => {
            if (rig.openProgress > 0.005) {
              const next = Math.max(0, rig.openProgress - dt * 3.5);
              rig.setOpenProgress(next);
            }
          });

          // Step Sky Wildlife, Aircraft, Boats, Realms & Intercity Rail Trains (MRT/LRT/KA)
          this.syncRealmVisibility(false);
          if (this.currentRealm === 'surface') {
            this.skyLifeRig.group.visible = true;
            stepSkyLifeState(this.skyLifeState, dt);
            this.skyLifeRig.update(this.skyLifeState);
            this.builtCity.updateEnvironment(
              this.worldElapsed,
              this.playerState.x,
              this.playerState.z,
            );
            stepTrains(this.trains, dt);
            this.transitRig.updateTrains(
              this.trains,
              this.worldElapsed,
              this.playerState.y,
              dt,
              this.playerState.x,
              this.playerState.z,
            );
          }
          this.undergroundCityRig.update(this.worldElapsed, this.currentRealm === 'underground');
          this.underwaterCityRig.update(this.worldElapsed, this.currentRealm === 'underwater');
          this.baliEarthCoreRig.update(
            this.worldElapsed,
            this.currentRealm === 'earth_core',
            this.currentRealm === 'surface',
          );
          this.solomonTempleRig.update(
            this.worldElapsed,
            this.currentRealm === 'solomon_temple',
          );
          this.bibleArchiveRig.update(
            this.worldElapsed,
            this.currentRealm === 'bible_archive',
          );
          this.spaceCityRig.update(
            this.worldElapsed,
            this.currentRealm === 'space' || Boolean(this.rocketSequence),
          );

          if (this.activeTransitTrainId) {
            const ridingTrain = this.trains.find((t) => t.id === this.activeTransitTrainId);
            if (ridingTrain) {
              this.playerState.elapsedTime += dt;
              this.playerState.x = ridingTrain.x;
              this.playerState.y = ridingTrain.y + 0.45;
              this.playerState.z = ridingTrain.z;
              this.playerState.yaw = ridingTrain.yaw;
              this.playerState.speed = ridingTrain.speed;
              this.playerState.grounded = true;
              this.playerState.inWater = false;
              this.playerState.isUnderwater = false;
              this.progression.totalDistance += ridingTrain.speed * dt;
              this.playerRig.root.visible = false;
              this.audio.updateFootsteps(0, false, false, false);
              this.audio.updateEngineSound(false, 0, 1);

              const camYaw = ridingTrain.yaw + this.drivingCamOrbitYaw;
              const dist = ridingTrain.inTunnel ? 13.5 : 19.5;
              const pitch = ridingTrain.inTunnel ? 0.14 : 0.24;
              const horizDist = dist * Math.cos(pitch);
              const originX = ridingTrain.x;
              const originY = ridingTrain.y + 1.85;
              const originZ = ridingTrain.z;
              const desiredX = originX + Math.sin(camYaw) * horizDist;
              const desiredY = originY + dist * Math.sin(pitch) + 1.4;
              const desiredZ = originZ + Math.cos(camYaw) * horizDist;
              const safe = raycastCameraCollision(
                originX,
                originY,
                originZ,
                desiredX,
                desiredY,
                desiredZ,
                CITY_LAYOUT.colliders,
              );
              this.camPos.x = dampValue(this.camPos.x, safe.x, 12, dt);
              this.camPos.y = dampValue(this.camPos.y, safe.y, 12, dt);
              this.camPos.z = dampValue(this.camPos.z, safe.z, 12, dt);
              this.camTarget.x = dampValue(this.camTarget.x, originX, 16, dt);
              this.camTarget.y = dampValue(this.camTarget.y, originY, 16, dt);
              this.camTarget.z = dampValue(this.camTarget.z, originZ, 16, dt);
              this.camera.position.copy(this.camPos);
              this.camera.lookAt(this.camTarget);
              this.playerState.cameraYaw = camYaw;
            } else {
              this.activeTransitTrainId = null;
              this.playerRig.root.visible = true;
            }
          } else if (this.playerMode === 'on_foot') {
            const prevX = this.playerState.x;
            const prevZ = this.playerState.z;
            const prevYaw = this.playerState.yaw;
            let events = { jumped: false, landed: false, vaulted: false };
            this.lastLadderClimbSpeed = 0;

            if (this.activeLadder) {
              if (this.input.jumpJustPressed) {
                const l = this.activeLadder;
                this.activeLadder = null;
                this.playerState.activeLadderId = null;
                this.playerState.x = l.x + l.normalX * 1.1;
                this.playerState.z = l.z + l.normalZ * 1.1;
                this.playerState.vy = 2.0;
                this.audio.playJump();
              } else {
                const climbInput = Math.max(
                  -1,
                  Math.min(1, this.input.moveY + (this.input.forward ? 1 : 0) - (this.input.backward ? 1 : 0)),
                );
                const ladderRes = stepLadderClimb(this.playerState, this.activeLadder, climbInput, dt);
                this.lastLadderClimbSpeed = ladderRes.climbSpeed;
                if (ladderRes.finished) {
                  this.activeLadder = null;
                  if (ladderRes.exitReason === 'reached_top') {
                    const reachedRoof = findRooftopAt(
                      this.playerState.x,
                      this.playerState.y,
                      this.playerState.z,
                      CITY_LAYOUT,
                    );
                    if (reachedRoof) {
                      this.showActivityToast(`Reached ${reachedRoof.name}!`);
                    }
                  }
                  this.pushHudSnapshot(true);
                }
              }
            } else if (this.activeSitSpot) {
              this.input.jumpJustPressed = false;
              this.playerState.elapsedTime += dt;
              this.playerState.speed = 0;
              this.playerState.isMoving = false;
            } else {
              events = stepPlayerPhysics(this.playerState, this.input, dt, CITY_LAYOUT);
            }
            this.input.jumpJustPressed = false;
            this.prevOnStairs = false;
            this.progression.totalDistance += Math.hypot(this.playerState.x - prevX, this.playerState.z - prevZ);
            this.activeRooftop = findRooftopAt(
              this.playerState.x,
              this.playerState.y,
              this.playerState.z,
              CITY_LAYOUT,
            );

            if (this.currentRealm === 'surface') {
              stepNpcs(this.npcs, dt, this.playerState.x, this.playerState.z, CITY_LAYOUT, {
                weather: this.weather,
                timeOfDay: this.timeOfDay,
              });
              resolvePlayerVsNpcs(this.playerState, this.npcs, NPC_RADIUS, {
                playerYieldWeight: 0.2,
              });
            }
            this.resolvePedestrianVsVehicles();

            if (events.jumped) this.audio.playJump();
            if (events.vaulted) {
              this.spawnImpactParticles(this.playerState.x, this.playerState.y, this.playerState.z, 3);
            }
            if (events.landed) {
              this.audio.playLand();
              this.spawnImpactParticles(this.playerState.x, this.playerState.y, this.playerState.z, 3);
            }
            this.audio.updateFootsteps(
              this.playerState.gaitPhase,
              this.playerState.grounded && !this.activeLadder && !this.playerState.inWater,
              this.playerState.isMoving && !this.activeLadder && !this.playerState.inWater,
              this.playerState.isSprinting,
            );
            this.audio.updateEngineSound(false, 0, 1);

            const groundY = getGroundHeightAt(
              this.playerState.x,
              this.playerState.z,
              CITY_LAYOUT,
              this.playerState.y,
            );
            const turnDeltaYaw = shortestAngleDelta(prevYaw, this.playerState.yaw) / Math.max(0.001, dt);
            this.prevTurnDeltaYaw = turnDeltaYaw;
            stepCharacterAnimRuntime(
              this.playerAnimRuntime,
              {
                speed: this.playerState.speed,
                vy: this.playerState.vy,
                grounded: this.playerState.grounded,
                isSprinting: this.playerState.isSprinting,
                isMoving: this.playerState.isMoving,
                isDriving: false,
                onStairs: false,
                climbingLadder: Boolean(this.activeLadder),
                climbSpeed: this.lastLadderClimbSpeed,
                parkourActive: (this.playerState.parkourTimer ?? 0) > 0,
                turnDeltaYaw,
                sitting: Boolean(this.activeSitSpot),
                swimming: Boolean(this.playerState.inWater),
                underwater: Boolean(this.playerState.isUnderwater),
                diveVy: this.playerState.vy,
                elapsedTime: this.playerState.elapsedTime,
              },
              dt,
            );
            applyArticulatedPoseToRig(
              this.playerRig,
              this.playerAnimRuntime.pose,
              this.playerState.x,
              this.playerState.y,
              this.playerState.z,
              this.playerState.yaw,
              this.playerState.inWater ? this.playerState.y : groundY,
              this.playerState.squashY,
            );
            if (this.previewMode === 'customize') {
              this.updateCustomizePreviewCamera(dt);
            } else {
              this.updateFollowCamera(dt);
            }
          } else if (this.playerMode === 'entering') {
            this.playerState.elapsedTime += dt;
            this.transitionTimer += transitionDt;
            const t = Math.min(1, this.transitionTimer / this.transitionDuration);
            const ease = 1 - Math.pow(1 - t, 3);
            const hop = Math.sin(t * Math.PI) * 0.22;
            this.playerState.x =
              this.transitionStartPos.x + (this.transitionEndPos.x - this.transitionStartPos.x) * ease;
            this.playerState.z =
              this.transitionStartPos.z + (this.transitionEndPos.z - this.transitionStartPos.z) * ease;
            this.playerState.y =
              this.transitionStartPos.y +
              (this.transitionEndPos.y - this.transitionStartPos.y) * ease +
              hop;
            this.playerState.yaw =
              this.transitionStartPos.yaw +
              shortestAngleDelta(this.transitionStartPos.yaw, this.transitionEndPos.yaw) * ease;

            this.playerRig.root.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
            this.playerRig.root.rotation.y = this.playerState.yaw;

            const activeV = this.getActiveVehicle();
            if (activeV) {
              const vSpec = VEHICLE_SPECS[activeV.kind];
              const openRider = Boolean(vSpec.openRider || vSpec.isMotorcycle);
              if (t >= 0.72 && !openRider) {
                this.playerRig.root.visible = false;
              }
              this.updateDrivingCamera(activeV, dt);
            }

            if (t >= 1) {
              this.playerMode = 'driving';
              document.body.dataset.mode = this.playerMode;
              if (activeV) {
                const vSpec = VEHICLE_SPECS[activeV.kind];
                const openRider = Boolean(vSpec.openRider || vSpec.isMotorcycle);
                if (openRider) {
                  const seat = computeVehicleSeatWorldPos(activeV);
                  stepCharacterAnimRuntime(
                    this.playerAnimRuntime,
                    {
                      speed: Math.abs(activeV.speed),
                      vy: 0,
                      grounded: true,
                      isSprinting: false,
                      isMoving: Math.abs(activeV.speed) > 0.4,
                      isDriving: true,
                      isMotorcycle: Boolean(vSpec.isMotorcycle) || activeV.kind === 'jetski',
                      onStairs: false,
                      elapsedTime: this.playerState.elapsedTime,
                    },
                    transitionDt,
                  );
                  applyArticulatedPoseToRig(
                    this.playerRig,
                    this.playerAnimRuntime.pose,
                    seat.x,
                    seat.y - 0.55,
                    seat.z,
                    activeV.yaw,
                    seat.y - 0.55,
                    1,
                  );
                  this.playerRig.root.visible = true;
                  this.playerRig.root.rotation.z = activeV.leanAngle;
                } else {
                  this.playerRig.root.visible = false;
                }
              }
              this.pushHudSnapshot(true);
            }
          } else if (this.playerMode === 'driving') {
            this.playerState.elapsedTime += dt;
            const activeV = this.getActiveVehicle();
            if (activeV) {
              const upgrades = this.progression.vehicleUpgrades[activeV.kind];
              const spec = getUpgradedVehicleSpec(activeV.kind, upgrades);
              const prevX = activeV.x;
              const prevZ = activeV.z;
              const col = stepPlayerVehiclePhysics(
                activeV,
                this.drivingInput,
                dt,
                CITY_LAYOUT,
                upgrades,
              );
              if (col.collided && col.impactSpeed > 5.5) {
                this.cameraTrauma = Math.min(1, this.cameraTrauma + Math.min(0.65, col.impactSpeed / 26));
                this.audio.playCollision(col.impactSpeed / 25);
                this.spawnImpactParticles(activeV.x, activeV.y + 0.3, activeV.z, 6);
                if (col.impactSpeed > 9.0) {
                  this.applyHealthDamage((col.impactSpeed - 8.5) * 2.1 * spec.damageScale);
                }
              }

              this.playerState.x = activeV.x;
              this.playerState.y = activeV.y;
              this.playerState.z = activeV.z;
              this.playerState.yaw = activeV.yaw;
              this.playerState.speed = Math.abs(activeV.speed);
              const stepDist = Math.hypot(activeV.x - prevX, activeV.z - prevZ);
              this.playerState.distanceWalked += stepDist;
              this.progression.totalDistance += stepDist;
              const kmh = Math.round(this.playerState.speed * 3.6);
              if (kmh > this.progression.topSpeedKmh) {
                this.progression.topSpeedKmh = kmh;
              }

              const openRider = Boolean(spec.openRider || spec.isMotorcycle);
              if (openRider) {
                const seat = computeVehicleSeatWorldPos(activeV);
                stepCharacterAnimRuntime(
                  this.playerAnimRuntime,
                  {
                    speed: Math.abs(activeV.speed),
                    vy: 0,
                    grounded: true,
                    isSprinting: false,
                    isMoving: Math.abs(activeV.speed) > 0.4,
                    isDriving: true,
                    isMotorcycle: Boolean(spec.isMotorcycle) || activeV.kind === 'jetski',
                    onStairs: false,
                    elapsedTime: this.playerState.elapsedTime,
                  },
                  dt,
                );
                applyArticulatedPoseToRig(
                  this.playerRig,
                  this.playerAnimRuntime.pose,
                  seat.x,
                  seat.y - 0.55,
                  seat.z,
                  activeV.yaw,
                  seat.y - 0.55,
                  1,
                );
                this.playerRig.root.visible = true;
                this.playerRig.root.rotation.z = activeV.leanAngle;
              } else {
                this.playerRig.root.visible = false;
              }

              const isTraditionalNonEngine =
                activeV.kind === 'carriage' ||
                activeV.kind === 'rickshaw' ||
                activeV.kind === 'oxcart';
              if (isTraditionalNonEngine) {
                this.audio.updateEngineSound(false, 0, 1);
              } else {
                this.audio.updateEngineSound(true, Math.abs(activeV.speed), spec.maxSpeed);
              }
              this.updateDrivingCamera(activeV, dt);
            } else {
              this.playerMode = 'on_foot';
              this.playerRig.root.visible = true;
              document.body.dataset.mode = this.playerMode;
            }
          } else if (this.playerMode === 'exiting') {
            this.playerState.elapsedTime += dt;
            this.transitionTimer += transitionDt;
            const t = Math.min(1, this.transitionTimer / this.transitionDuration);
            const ease = 1 - Math.pow(1 - t, 3);
            const hop = Math.sin(t * Math.PI) * 0.35;
            this.playerState.x =
              this.transitionStartPos.x + (this.transitionEndPos.x - this.transitionStartPos.x) * ease;
            this.playerState.z =
              this.transitionStartPos.z + (this.transitionEndPos.z - this.transitionStartPos.z) * ease;
            this.playerState.y =
              this.transitionStartPos.y +
              (this.transitionEndPos.y - this.transitionStartPos.y) * ease +
              hop;
            this.playerState.yaw = this.transitionEndPos.yaw;

            this.playerRig.root.visible = true;
            this.playerRig.root.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
            this.playerRig.root.rotation.set(0, this.playerState.yaw, 0);
            this.updateFollowCamera(dt);

            if (t >= 1) {
              this.playerMode = 'on_foot';
              this.activeVehicleId = null;
              this.playerState.speed = 0;
              this.playerState.vx = 0;
              this.playerState.vz = 0;
              const exitWater = getWaterInfoAt(
                this.playerState.x,
                this.playerState.z,
                this.transitionEndPos.y,
                CITY_LAYOUT,
              );
              if (exitWater.inWater && exitWater.depth > 1.2) {
                this.playerState.y = Math.max(
                  exitWater.seabedY + 0.1,
                  Math.min(exitWater.waterSurfaceY - 0.85, this.transitionEndPos.y),
                );
                this.playerState.inWater = true;
                this.playerState.grounded = false;
                this.playerState.waterDepth = Math.max(0, exitWater.waterSurfaceY - this.playerState.y);
                this.playerState.isUnderwater = this.playerState.y < exitWater.waterSurfaceY - 1.48;
              } else {
                this.playerState.y = getGroundHeightAt(
                  this.playerState.x,
                  this.playerState.z,
                  CITY_LAYOUT,
                  this.transitionEndPos.y,
                );
                this.playerState.inWater = false;
                this.playerState.isUnderwater = false;
                this.playerState.waterDepth = 0;
              }
              document.body.dataset.mode = this.playerMode;
              this.pushHudSnapshot(true);
            }
          } else if (this.playerMode === 'flying' && this.flightSequence) {
            const fl = this.flightSequence;
            fl.timer += dt;
            const rawT = Math.min(1, fl.timer / fl.duration);
            const easeT = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

            // Smooth lateral cruise arc + realistic takeoff climb & landing flare
            const dx = fl.endX - fl.startX;
            const dz = fl.endZ - fl.startZ;
            const arcBump = Math.sin(rawT * Math.PI) * 28;
            const distLen = Math.max(1, Math.hypot(dx, dz));
            const perpX = -dz / distLen;
            const perpZ = dx / distLen;

            const px = fl.startX + dx * easeT + perpX * arcBump;
            const pz = fl.startZ + dz * easeT + perpZ * arcBump;

            let py = 0.02;
            let pitch = 0;
            if (rawT < 0.14) {
              py = 0.02;
              pitch = 0.04;
            } else {
              const airT = (rawT - 0.14) / 0.86;
              py = 0.02 + Math.pow(Math.sin(airT * Math.PI), 0.72) * 76;
              pitch = Math.cos(airT * Math.PI) * 0.24;
            }

            const moveDx = px - this.playerState.x;
            const moveDz = pz - this.playerState.z;
            const flyYaw =
              moveDx * moveDx + moveDz * moveDz > 0.01
                ? Math.atan2(-moveDx, -moveDz)
                : Math.atan2(-dx, -dz);
            const bank = Math.sin(rawT * Math.PI * 2) * 0.22;

            this.playerState.x = px;
            this.playerState.y = py;
            this.playerState.z = pz;
            this.playerState.yaw = flyYaw;
            this.playerState.speed = 65;

            this.flightJetGroup.visible = true;
            this.flightJetGroup.position.set(px, py, pz);
            this.flightJetGroup.rotation.set(pitch, flyYaw, bank, 'YXZ');
            for (let fi = 0; fi < this.flightJetProps.length; fi++) {
              this.flightJetProps[fi].rotation.z += dt * 32;
            }

            const camDist = 24;
            const targetCamX = px + Math.sin(flyYaw) * camDist + perpX * 4;
            const targetCamY = py + 7.2;
            const targetCamZ = pz + Math.cos(flyYaw) * camDist + perpZ * 4;
            this.camPos.x = dampValue(this.camPos.x, targetCamX, 8, dt);
            this.camPos.y = dampValue(this.camPos.y, targetCamY, 8, dt);
            this.camPos.z = dampValue(this.camPos.z, targetCamZ, 8, dt);
            this.camTarget.x = dampValue(this.camTarget.x, px, 12, dt);
            this.camTarget.y = dampValue(this.camTarget.y, py + 1.2, 12, dt);
            this.camTarget.z = dampValue(this.camTarget.z, pz, 12, dt);
            this.camera.position.copy(this.camPos);
            this.camera.lookAt(this.camTarget);
            this.audio.updateEngineSound(true, 26 + Math.sin(rawT * Math.PI) * 8, 36);

            if (rawT >= 1) {
              this.flightJetGroup.visible = false;
              this.flightSequence = null;
              this.playerMode = 'on_foot';
              document.body.dataset.mode = this.playerMode;
              this.playerState.x = fl.arrivalSpawnX;
              this.playerState.z = fl.arrivalSpawnZ;
              this.playerState.y = getGroundHeightAt(fl.arrivalSpawnX, fl.arrivalSpawnZ, CITY_LAYOUT);
              this.playerState.yaw = fl.arrivalSpawnYaw;
              this.playerState.cameraYaw = fl.arrivalSpawnYaw;
              this.playerState.cameraPitch = 0.26;
              this.playerState.speed = 0;
              this.playerState.vx = 0;
              this.playerState.vz = 0;
              this.playerState.grounded = true;
              this.playerRig.root.visible = true;
              this.camInitialized = false;
              this.snapCameraBehindPlayer();
              this.audio.updateEngineSound(false, 0, 1);
              this.audio.playCheckpoint();
              this.showActivityToast(`Landed at ${fl.destAirportName} (${fl.destAirportCode})!`);
              this.pushHudSnapshot(true);
            }
          } else if (this.playerMode === 'flying' && this.rocketSequence) {
            const rs = this.rocketSequence;
            rs.timer += dt;
            const rawT = Math.min(1, rs.timer / rs.duration);
            const easeT = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
            const y = rs.startY + (rs.endY - rs.startY) * easeT;
            const thrustJitter = rawT < 0.3 || rawT > 0.7 ? Math.sin(rs.timer * 48) * 0.14 : 0;
            const isLaunch = rs.mode === 'launch_to_space';

            this.playerState.x = KOSMODROM_PAD_BOUNDS.launchPadX;
            this.playerState.y = y;
            this.playerState.z = KOSMODROM_PAD_BOUNDS.launchPadZ;
            this.playerState.yaw = 0;
            this.playerState.speed = Math.max(8, 120 * Math.sin(rawT * Math.PI));

            this.syncRealmVisibility(false);
            this.spaceCityRig.rocketVehicle.visible = isLaunch;
            this.spaceCityRig.shuttleVehicle.visible = !isLaunch;

            if (isLaunch) {
              const dockZ = KOSMODROM_PAD_BOUNDS.launchPadZ + 4.8 * easeT;
              this.spaceCityRig.rocketVehicle.position.set(
                KOSMODROM_PAD_BOUNDS.launchPadX + thrustJitter,
                y,
                dockZ,
              );
              const targetCamX = KOSMODROM_PAD_BOUNDS.launchPadX + 32;
              const targetCamY = y + 12;
              const targetCamZ = dockZ + 42;
              this.camPos.x = dampValue(this.camPos.x, targetCamX, 8, dt);
              this.camPos.y = dampValue(this.camPos.y, targetCamY, 8, dt);
              this.camPos.z = dampValue(this.camPos.z, targetCamZ, 8, dt);
              this.camTarget.x = dampValue(this.camTarget.x, KOSMODROM_PAD_BOUNDS.launchPadX, 12, dt);
              this.camTarget.y = dampValue(this.camTarget.y, y + 11, 12, dt);
              this.camTarget.z = dampValue(this.camTarget.z, dockZ, 12, dt);
            } else {
              const entryPitch = Math.sin(rawT * Math.PI) * 0.22;
              this.spaceCityRig.shuttleVehicle.position.set(
                SPACE_CITY_BOUNDS.returnPadX + thrustJitter * 0.75,
                y,
                SPACE_CITY_BOUNDS.returnPadZ,
              );
              this.spaceCityRig.shuttleVehicle.rotation.set(entryPitch, 0, 0);
              const targetCamX = SPACE_CITY_BOUNDS.returnPadX + 16;
              const targetCamY = y + 8.5;
              const targetCamZ = SPACE_CITY_BOUNDS.returnPadZ + 20;
              this.camPos.x = dampValue(this.camPos.x, targetCamX, 8, dt);
              this.camPos.y = dampValue(this.camPos.y, targetCamY, 8, dt);
              this.camPos.z = dampValue(this.camPos.z, targetCamZ, 8, dt);
              this.camTarget.x = dampValue(this.camTarget.x, SPACE_CITY_BOUNDS.returnPadX, 12, dt);
              this.camTarget.y = dampValue(this.camTarget.y, y + 3.5, 12, dt);
              this.camTarget.z = dampValue(this.camTarget.z, SPACE_CITY_BOUNDS.returnPadZ, 12, dt);
            }
            this.camera.position.copy(this.camPos);
            this.camera.lookAt(this.camTarget);
            this.audio.updateEngineSound(true, 32, 36);

            if (rawT >= 1) {
              this.spaceCityRig.rocketVehicle.visible = false;
              this.spaceCityRig.shuttleVehicle.visible = false;
              this.spaceCityRig.setRocketVisibleOnPad(true);
              this.spaceCityRig.setShuttleVisibleOnPad(true);
              this.rocketSequence = null;
              this.playerMode = 'on_foot';
              document.body.dataset.mode = this.playerMode;
              if (isLaunch) {
                this.playerState.x = SPACE_CITY_BOUNDS.spawnX;
                this.playerState.y = SPACE_CITY_BOUNDS.spawnY;
                this.playerState.z = SPACE_CITY_BOUNDS.spawnZ;
                this.playerState.yaw = SPACE_CITY_BOUNDS.spawnYaw;
                this.playerState.cameraYaw = SPACE_CITY_BOUNDS.spawnYaw;
                this.playerState.cameraPitch = 0.04;
                this.showActivityToast('Tiba di Koloni Orbit Antariksa Nusantara (Gravitasi 0.58x)!');
              } else {
                this.playerState.x = KOSMODROM_PAD_BOUNDS.spawnX;
                this.playerState.y = KOSMODROM_PAD_BOUNDS.spawnY;
                this.playerState.z = KOSMODROM_PAD_BOUNDS.spawnZ;
                this.playerState.yaw = KOSMODROM_PAD_BOUNDS.spawnYaw;
                this.playerState.cameraYaw = KOSMODROM_PAD_BOUNDS.spawnYaw;
                this.playerState.cameraPitch = -0.32;
                this.showActivityToast('Mendarat di Kosmodrom Nusantara!');
              }
              this.playerState.speed = 0;
              this.playerState.vx = 0;
              this.playerState.vy = 0;
              this.playerState.vz = 0;
              this.playerState.grounded = true;
              this.playerState.inWater = false;
              this.playerState.isUnderwater = false;
              this.playerRig.root.visible = true;
              this.syncRealmVisibility(true);
              this.applyTimeOfDayImmediate(this.timeOfDay);
              this.camInitialized = false;
              this.snapCameraBehindPlayer();
              this.audio.updateEngineSound(false, 0, 1);
              this.audio.playCheckpoint();
              this.pushHudSnapshot(true);
            }
          }

          // Step ambient NPCs when not on foot (surface realm only)
          if (this.currentRealm === 'surface' && this.playerMode !== 'on_foot') {
            stepNpcs(this.npcs, dt, this.playerState.x, this.playerState.z, CITY_LAYOUT, {
              weather: this.weather,
              timeOfDay: this.timeOfDay,
            });
          }

          // Step NPC Traffic & Police Pursuit (surface realm only — eliminates lag in Space/Underground)
          if (this.currentRealm === 'surface') {
            stepTrafficAndPolice(
              this.vehicles,
              dt,
              this.worldElapsed,
              this.missionRuntime.wantedLevel,
              this.playerState.x,
              this.playerState.z,
              this.playerMode === 'driving',
              CITY_LAYOUT,
            );
          }

          const vehicleImpacts =
            this.currentRealm === 'surface'
              ? resolveVehiclesPairwise(this.vehicles)
              : resolveVehiclesPairwise(
                  this.vehicles.filter((v) => Math.abs(v.y - this.playerState.y) < 35),
                );
          for (let i = 0; i < vehicleImpacts.length; i++) {
            const imp = vehicleImpacts[i];
            const involvesPlayer = imp.a.occupant === 'player' || imp.b.occupant === 'player';
            if (involvesPlayer && imp.impactSpeed > 4.2) {
              const other = imp.a.occupant === 'player' ? imp.b : imp.a;
              const playerVeh = imp.a.occupant === 'player' ? imp.a : imp.b;
              const damageScale = getUpgradedVehicleSpec(
                playerVeh.kind,
                this.progression.vehicleUpgrades[playerVeh.kind],
              ).damageScale;
              this.cameraTrauma = Math.min(1, this.cameraTrauma + Math.min(0.6, imp.impactSpeed / 22));
              this.audio.playCollision(imp.impactSpeed / 20);
              this.spawnImpactParticles(
                (imp.a.x + imp.b.x) * 0.5,
                playerVeh.y + 0.4,
                (imp.a.z + imp.b.z) * 0.5,
                5,
              );
              if (imp.impactSpeed > 6.8) {
                this.applyHealthDamage((imp.impactSpeed - 6.2) * 2.4 * damageScale);
              }
              if (other.isPolice) {
                addWantedHeat(this.missionRuntime, 1.5);
              } else if (other.occupant === 'traffic') {
                addWantedHeat(this.missionRuntime, 1.0);
              }
            }
          }

          // Realistic vehicle vs pedestrian NPC collisions (surface realm only)
          if (this.currentRealm === 'surface') {
            const npcImpacts = resolveVehiclesVsNpcsCollision(this.vehicles, this.npcs, CITY_LAYOUT);
            for (let i = 0; i < npcImpacts.length; i++) {
              const imp = npcImpacts[i];
              this.audio.playCollision(Math.min(1, imp.impactSpeed / 18));
              this.spawnImpactParticles(imp.npc.x, imp.npc.y + 0.55, imp.npc.z, 5);
              if (imp.vehicle.occupant === 'player') {
                this.cameraTrauma = Math.min(1, this.cameraTrauma + Math.min(0.45, imp.impactSpeed / 26));
                addWantedHeat(this.missionRuntime, 0.75);
              }
            }
          }

          // Gradual health recovery when calm
          if (this.timeSinceDamage > 5 && this.playerState.health < this.playerState.maxHealth) {
            this.playerState.health = Math.min(
              this.playerState.maxHealth,
              this.playerState.health + 3.2 * dt,
            );
          }

          // Step Mission & Wanted Progression
          const missionEvents = stepMissionAndWanted(
            this.missionRuntime,
            this.playerState.x,
            this.playerState.z,
            this.vehicles,
            dt,
          );
          if (this.prevWantedLevel > 0 && this.missionRuntime.wantedLevel === 0) {
            this.progression.wantedEscapesCount++;
          }
          this.prevWantedLevel = this.missionRuntime.wantedLevel;

          if (missionEvents.checkpointReached) {
            this.audio.playCheckpoint();
            this.pushHudSnapshot(true);
          }
          if (missionEvents.missionCompleted) {
            this.progression.missionsCompletedCount++;
            this.audio.playMissionResult(true);
            this.recordDailyProgress('mission_complete', 1);
            this.saveGame(true);
            this.pushHudSnapshot(true);
          }
          if (missionEvents.missionFailed) {
            this.audio.playMissionResult(false);
            this.pushHudSnapshot(true);
          }

          // Daily mission tracking: city travel distance & visiting autonomous NPC construction sites
          if (this.progression.totalDistance - this.lastDailyTravelDistance >= 25) {
            const steps = Math.floor((this.progression.totalDistance - this.lastDailyTravelDistance) / 25);
            this.lastDailyTravelDistance += steps * 25;
            this.recordDailyProgress('city_travel', steps * 25);
          }
          for (let s = 0; s < CITY_CONSTRUCTION_SITES.length; s++) {
            const site = CITY_CONSTRUCTION_SITES[s];
            if (!this.visitedDailyConstructionSites.has(site.id)) {
              const distToSite = Math.hypot(this.playerState.x - site.x, this.playerState.z - site.z);
              if (distToSite <= 8.5) {
                this.visitedDailyConstructionSites.add(site.id);
                this.recordDailyProgress('city_builder', 1);
              }
            }
          }

          // District discovery, street activity payday & automatic challenge rewards
          const curDistrict = getDistrictAt(
            this.playerState.x,
            this.playerState.z,
            CITY_LAYOUT,
            this.playerState.y,
          );
          if (recordVisitedDistrict(this.progression, curDistrict.id)) {
            this.missionRuntime.money += 50;
            this.audio.playCash();
            this.showActivityToast(`Discovered ${curDistrict.name}! +$50`);
          }

          if (this.progression.totalDistance - this.lastMilestoneDistance >= 250) {
            this.lastMilestoneDistance += 250;
            this.missionRuntime.money += 40;
            this.audio.playCash();
            this.showActivityToast('City Cruiser Bonus: +$40');
          }

          const chEval = evaluateChallenges(this.progression);
          if (chEval.rewardEarned > 0) {
            this.missionRuntime.money += chEval.rewardEarned;
            this.audio.playCash();
            this.showActivityToast(
              `Challenge Complete: ${chEval.newlyCompleted[0].title} (+$${chEval.rewardEarned})`,
            );
            this.saveGame(true);
          }

          // Distance culling & LOD budget by GraphicsQuality (budget applies to nearby visible NPCs, not global array index)
          const q = this.settings.graphicsQuality;
          const maxActiveNpcs = this.isSoftwareGl
            ? 24
            : q === 'low'
              ? 16
              : q === 'medium'
                ? 28
                : this.npcs.length;
          const npcCullDistSq = this.isSoftwareGl
            ? 72 * 72
            : q === 'low'
              ? 68 * 68
              : q === 'medium'
                ? 95 * 95
                : q === 'uhd'
                  ? 165 * 165
                  : 135 * 135;
          const vehCullDistSq = this.isSoftwareGl
            ? 105 * 105
            : q === 'low'
              ? 95 * 95
              : q === 'medium'
                ? 135 * 135
                : q === 'uhd'
                  ? 220 * 220
                  : 185 * 185;

          let shownNpcCount = 0;
          for (let i = 0; i < this.npcs.length; i++) {
            const npc = this.npcs[i];
            const rig = this.npcRigs[i];
            const dx = npc.x - this.playerState.x;
            const dz = npc.z - this.playerState.z;
            const distSq = dx * dx + dz * dz;
            const inRange = this.currentRealm === 'surface' && distSq <= npcCullDistSq;
            const visible = inRange && (npc.isTalkingToPlayer || shownNpcCount < maxActiveNpcs);
            rig.root.visible = visible;
            if (visible) {
              shownNpcCount++;
              animateNpcRig(
                rig,
                npc,
                this.playerState.elapsedTime,
                Boolean(npc.isTalkingToPlayer || (this.playerMode === 'on_foot' && distSq <= 100)),
              );
            }
          }

          for (let i = 0; i < this.vehicles.length; i++) {
            const v = this.vehicles[i];
            const rig = this.vehicleRigs[i];
            if (v.parkedInteriorBuildingId) {
              rig.root.visible = false;
              continue;
            }
            const sameRealm = Math.abs(v.y - this.playerState.y) < 35;
            if (!sameRealm && v.occupant !== 'player') {
              rig.root.visible = false;
              continue;
            }
            const dx = v.x - this.playerState.x;
            const dz = v.z - this.playerState.z;
            const isImportant =
              v.occupant === 'player' ||
              (sameRealm &&
                (v.id === 'veh_player_garage' ||
                  v.kind === 'helicopter' ||
                  v.kind === 'prop_plane' ||
                  v.kind === 'fighter_jet' ||
                  (v.isPolice && this.missionRuntime.wantedLevel > 0)));
            const visible = isImportant || (sameRealm && dx * dx + dz * dz <= vehCullDistSq);
            rig.root.visible = visible;
            if (visible) {
              animateVehicleRig(rig, v, this.missionRuntime.wantedLevel, isNightOrDusk);
            }
          }

          if (!this.isSoftwareGl && this.settings.graphicsQuality !== 'low') {
            const shadowTexel = (46 * 2) / Math.max(512, this.sunLight.shadow.mapSize.width);
            const snapX = Math.round(this.playerState.x / shadowTexel) * shadowTexel;
            const snapZ = Math.round(this.playerState.z / shadowTexel) * shadowTexel;
            this.sunLight.position.set(
              snapX + this.sunOffset.x,
              this.playerState.y + this.sunOffset.y,
              snapZ + this.sunOffset.z,
            );
            this.sunLight.target.position.set(snapX, this.playerState.y, snapZ);
          }
          this.fillLight.position.set(
            this.playerState.x - this.sunOffset.x * 0.8,
            this.playerState.y + Math.max(24, this.sunOffset.y * 0.55),
            this.playerState.z - this.sunOffset.z * 0.8,
          );
          this.fillLight.target.position.set(this.playerState.x, this.playerState.y + 1.2, this.playerState.z);

          this.pushHudSnapshot(false);
        }
      }

      // Animate 3D Mission Start Beacons & Active Objective Beacon (only outdoors on surface)
      const showOutdoorBeacons = !this.activeBlueprint && this.currentRealm === 'surface';
      const showStarts = showOutdoorBeacons && !this.missionRuntime.activeMission;
      const pulseScale = 1 + Math.sin(now * 0.005) * 0.08;
      for (let i = 0; i < this.missionBeacons.length; i++) {
        const mb = this.missionBeacons[i];
        mb.group.visible = showStarts;
        if (showStarts) {
          mb.ring.scale.set(pulseScale, 1, pulseScale);
        }
      }

      if (showOutdoorBeacons && this.missionRuntime.activeMission) {
        const def = getMissionDefinition(this.missionRuntime.activeMission.missionId);
        const cp = def?.checkpoints[this.missionRuntime.activeMission.checkpointIndex];
        if (cp) {
          const gy = getGroundHeightAt(cp.x, cp.z, CITY_LAYOUT);
          this.activeObjectiveBeacon.group.visible = true;
          this.activeObjectiveBeacon.group.position.set(cp.x, gy + 0.06, cp.z);
          this.activeObjectiveBeacon.ring.scale.set(pulseScale, 1, pulseScale);
        } else {
          this.activeObjectiveBeacon.group.visible = false;
        }
      } else {
        this.activeObjectiveBeacon.group.visible = false;
      }

      if (showOutdoorBeacons) {
        const waterPulse = Math.sin(now * 0.0025) * 0.014;
        for (let i = 0; i < this.builtCity.animatedWaterMeshes.length; i++) {
          this.builtCity.animatedWaterMeshes[i].position.y = 0.75 + waterPulse;
        }
      }

      // Animate 3D Educational Quiz Kiosks & Hidden Collectibles (respecting floor visibility culling)
      const activeKiosks = this.activeBlueprint ? this.interiorKioskRigs : this.outdoorKioskRigs;
      const cullByFloor = Boolean(
        this.activeBlueprint &&
          new Set(this.activeBlueprint.floorSlabs.map((s) => s.floorNumber)).size > 4,
      );
      for (let i = 0; i < activeKiosks.length; i++) {
        const kr = activeKiosks[i];
        const floorNum = kr.placement.floorNumber ?? 1;
        const visible =
          !cullByFloor ||
          (this.activeBlueprint
            ? areInteriorFloorsAdjacentOrSame(this.activeBlueprint, floorNum, this.currentInteriorFloor)
            : true);
        kr.group.visible = visible;
        if (!visible) continue;
        if (kr.crystal.userData.baseY === undefined) {
          kr.crystal.userData.baseY = kr.crystal.position.y;
        }
        const baseY = Number(kr.crystal.userData.baseY);
        kr.crystal.rotation.y = now * 0.0018 + i * 0.9;
        kr.crystal.position.y = baseY + Math.sin(now * 0.003 + i) * 0.055;
        kr.ring.scale.set(pulseScale, 1, pulseScale);
      }

      // Keep sky dome centered around the active player anywhere across all 3 cities
      this.builtCity.skyDome.position.set(this.playerState.x, 0, this.playerState.z);

      // Step & render real-time multiplayer remote classmates
      if (this.phase === 'playing') {
        this.stepRemoteAvatars(dt, this.worldElapsed);
      }

      const skipModalRender =
        this.previewMode === 'shop' ||
        (this.isSoftwareGl &&
          (this.previewMode === 'teacher' ||
            this.previewMode === 'pin' ||
            this.previewMode === 'session' ||
            this.previewMode === 'quiz' ||
            this.previewMode === 'billboard' ||
            this.previewMode === 'flight'));
      if (!skipModalRender) {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.disposeInteriorNpcs();
    this.audio.dispose();
    this.disposeCallbacks.forEach((fn) => fn());
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
