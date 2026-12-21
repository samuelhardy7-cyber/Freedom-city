export type GamePhase = 'title' | 'playing' | 'paused';

export type TimeOfDayPhase = 'pagi' | 'siang' | 'sore' | 'malam';

export type WeatherPhase = 'sunny' | 'rainy' | 'foggy';

export type DistrictId =
  | 'downtown'
  | 'residential'
  | 'industrial'
  | 'coastal'
  | 'avenue'
  | 'bay_marina'
  | 'highland_tech'
  | 'suncrest_bay'
  | 'jayakarta_nusantara'
  | 'mataram_heritage'
  | 'dewata_bali'
  | 'minang_raya'
  | 'zoo_park'
  | 'island_expansion'
  | 'new_island_military'
  | 'new_island_campus'
  | 'underground_city'
  | 'underwater_city'
  | 'earth_core_nusantara'
  | 'spaceport'
  | 'space_city'
  | 'airport'
  | 'bridge';

export type VehicleKind =
  | 'sedan'
  | 'suv'
  | 'sports'
  | 'pickup'
  | 'motor'
  | 'jetski'
  | 'speedboat'
  | 'submarine'
  | 'hypercar'
  | 'classic'
  | 'offroad'
  | 'bus'
  | 'vespa'
  | 'yacht'
  | 'helicopter'
  | 'firetruck'
  | 'ambulance'
  | 'taxi'
  | 'box_truck'
  | 'muscle'
  | 'military_tank'
  | 'military_humvee'
  | 'military_truck'
  | 'prop_plane'
  | 'fighter_jet'
  | 'carriage'
  | 'rickshaw'
  | 'oxcart';

export type PlayerControlMode = 'on_foot' | 'entering' | 'driving' | 'exiting' | 'flying';

export type MissionType = 'delivery' | 'race' | 'escape';

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  kind: 'building' | 'house' | 'vehicle' | 'container' | 'prop' | 'barrier';
  blocksCamera: boolean;
  vaultable?: boolean;
}

export interface BlockZone {
  id: string;
  cx: number;
  cz: number;
  size: number;
  type:
    | 'downtown_tower'
    | 'downtown_mall'
    | 'downtown_parking'
    | 'residential_houses'
    | 'residential_apartments'
    | 'residential_park'
    | 'industrial_factory'
    | 'industrial_port'
    | 'coastal_resort'
    | 'coastal_restaurants'
    | 'bay_marina'
    | 'highland_campus'
    | 'golden_promenade';
  district: DistrictId;
  label: string;
  cityId?: CityId;
}

export type BuildingCategory = 'residential' | 'commercial' | 'business' | 'industrial';

export type BuildingSubtype =
  | 'small_house'
  | 'modern_house'
  | 'apartment'
  | 'convenience_store'
  | 'restaurant'
  | 'cafe'
  | 'mall'
  | 'reward_shop'
  | 'office'
  | 'corporate'
  | 'workshop'
  | 'warehouse'
  | 'factory'
  | 'airport_terminal'
  | 'military_hq'
  | 'school_campus'
  | 'university'
  | 'zoo_oceanarium'
  | 'geo_lab'
  | 'aqua_palace'
  | 'space_station'
  | 'nusantara_harmony';

export interface BuildingEntranceSpec {
  id: string;
  buildingId: string;
  name: string;
  category: BuildingCategory;
  subtype: BuildingSubtype;
  doorX: number;
  doorY: number;
  doorZ: number;
  /** Outward-facing Y rotation (local +Z points outward into the street/sidewalk) */
  yaw: number;
  width: number;
  height: number;
  doorStyle: 'wood' | 'glass_double' | 'industrial' | 'storefront';
  accentColor: number;
}

export interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  style:
    | 'skyscraper'
    | 'megatall_burj'
    | 'megatall_petronas'
    | 'megatall_taipei101'
    | 'temple_borobudur'
    | 'office'
    | 'mall'
    | 'reward_center'
    | 'apartment'
    | 'factory'
    | 'warehouse'
    | 'workshop'
    | 'store'
    | 'restaurant'
    | 'airport_terminal'
    | 'military_hq'
    | 'school_campus'
    | 'university'
    | 'zoo_oceanarium'
    | 'geo_lab'
    | 'aqua_palace'
    | 'space_station';
  primaryColor: number;
  accentColor: number;
  hasAwning?: boolean;
  hasSpire?: boolean;
  hasSetback?: boolean;
}

export interface HouseSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  facing: number;
  wallColor: number;
  roofColor: number;
  trimColor: number;
}

export interface ParkedVehicleSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  kind: 'sedan' | 'suv' | 'truck' | 'sports' | 'classic' | 'bus' | 'offroad';
  color: number;
}

export interface ContainerSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  color: number;
}

export interface TrafficSignSpec {
  x: number;
  y: number;
  z: number;
  rotY: number;
  kind: 'stop' | 'crosswalk' | 'speed' | 'school_zone' | 'military_zone' | 'highway_dir';
  speedLimit?: number;
  label?: string;
  sublabel?: string;
}

export interface TreeSpec {
  x: number;
  y: number;
  z: number;
  scale: number;
  tint: number;
  kind: 'deciduous' | 'palm';
}

export interface StreetLampSpec {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface BenchSpec {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface FountainSpec {
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface ExteriorLadderSpec {
  id: string;
  buildingId: string;
  label: string;
  /** World X/Z where ladder rails sit flush against wall */
  x: number;
  z: number;
  /** Outward normal direction from wall so player stands just outside ladder */
  normalX: number;
  normalZ: number;
  /** Facing yaw toward wall when climbing */
  climbYaw: number;
  bottomY: number;
  topY: number;
  /** Where player steps onto rooftop at top of ladder */
  topStepX: number;
  topStepZ: number;
}

export interface RooftopPropSpec {
  id: string;
  kind: 'planter' | 'tree' | 'bench' | 'telescope' | 'pergola' | 'hvac' | 'helipad_light' | 'stairhouse';
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotY?: number;
  color?: number;
  vaultable?: boolean;
}

export interface RooftopSpec {
  id: string;
  buildingId: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  theme: 'helipad_skydeck' | 'garden_terrace' | 'lounge_deck' | 'industrial_helipad' | 'coastal_terrace';
  hasHelipad?: boolean;
  hasGarden?: boolean;
  hasTelescopes?: boolean;
  /** Rooftop stairwell door that leads directly into top floor of interior */
  interiorAccessDoor?: {
    x: number;
    z: number;
    yaw: number;
    targetFloor: number;
  };
  props: RooftopPropSpec[];
}

export type PhotoPoseId =
  | 'photo_cool'
  | 'photo_hero'
  | 'photo_peace'
  | 'photo_victory'
  | 'photo_scholar'
  | 'photo_parkour'
  | 'wave'
  | 'sit';

export type PhotoFilterId = 'natural' | 'golden' | 'cinema' | 'vivid';

export interface PhotoModeState {
  active: boolean;
  pose: PhotoPoseId;
  orbitYaw: number;
  orbitPitch: number;
  distance: number;
  fov: number;
  filter: PhotoFilterId;
  hideUi: boolean;
  panY: number;
}

export interface LandmarkPin {
  id: string;
  label: string;
  shortCode: string;
  district: DistrictId;
  x: number;
  z: number;
  color: string;
}

export interface NpcWaypointLoop {
  id: string;
  points: Array<{ x: number; z: number }>;
}

export type NpcActivity =
  | 'walk'
  | 'stroll'
  | 'idle_look'
  | 'chatting'
  | 'browse'
  | 'working'
  | 'sitting'
  | 'taking_photo'
  | 'waving'
  | 'dancing'
  | 'knocked_down';

export type NpcMood = 'curious' | 'happy' | 'focused' | 'relaxed' | 'friendly';

export type NpcGoal =
  | 'patrol_observe'
  | 'ponder_weather'
  | 'watch_traffic'
  | 'greet_passerby'
  | 'focus_work'
  | 'explore_shop';

import type { DailyMissionsState } from './dailyMissions.ts';
import type { CityConstructionState, ConstructionStage } from './cityConstructionSystem.ts';

export interface NpcWorldContext {
  cityName: string;
  districtName: string;
  buildingName?: string | null;
  weather: WeatherPhase;
  timeOfDay: TimeOfDayPhase;
  dailyMissionsSummary?: string;
  cityConstructionSummary?: string;
}

export interface NpcChatMessage {
  role: 'player' | 'npc';
  text: string;
  thought?: string;
  timestamp: number;
}

export interface NpcChatOpenPayload {
  npcId: string;
  name: string;
  role: string;
  personality: string;
  mood: NpcMood;
  currentThought: string;
  currentGoal: NpcGoal;
  activity: NpcActivity;
  worldContext: NpcWorldContext & { floorNumber?: number | null };
}

export interface NpcState {
  id: string;
  variant: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  gaitPhase: number;
  loopIndex: number;
  waypointIndex: number;
  pauseTimer: number;
  walkDistanceSincePause: number;
  nextPauseDistance: number;
  isPaused: boolean;
  activity?: NpcActivity;
  buildingId?: string | null;
  floorNumber?: number;
  homeX?: number;
  homeZ?: number;
  homeYaw?: number;
  seatY?: number;
  patrolPoints?: Array<{ x: number; z: number }>;
  yieldTimer?: number;
  name?: string;
  role?: string;
  personality?: string;
  mood?: NpcMood;
  currentThought?: string;
  currentGoal?: NpcGoal;
  thoughtTimer?: number;
  isTalkingToPlayer?: boolean;
  lastInteractionAt?: number;
  chatCount?: number;
  knockdownTimer?: number;
  hitVx?: number;
  hitVy?: number;
  hitVz?: number;
  fallPitchSign?: number;
  hitCooldown?: number;
}

export interface VehicleSpec {
  kind: VehicleKind;
  label: string;
  domain?: 'land' | 'water' | 'submersible' | 'air';
  airSubtype?: 'helicopter' | 'airplane';
  draftDepth?: number;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brakeDecel: number;
  turnRate: number;
  length: number;
  width: number;
  wheelRadius: number;
  wheelBase: number;
  trackWidth: number;
  seatOffsetX: number;
  seatOffsetY: number;
  seatOffsetZ: number;
  exitOffsetX: number;
  isMotorcycle: boolean;
  openRider?: boolean;
}

export interface VehicleState {
  id: string;
  kind: VehicleKind;
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch?: number;
  verticalSpeed?: number;
  rotorSpin?: number;
  airborne?: boolean;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  leanAngle: number;
  color: number;
  isPolice: boolean;
  occupant: 'none' | 'player' | 'traffic' | 'police';
  parkedInteriorBuildingId?: string;
  sirenPhase: number;
  isBraking: boolean;
  // AI fields for traffic & police
  aiLoopIndex: number;
  aiWaypointIndex: number;
  aiCruiseSpeed: number;
  aiStopTimer: number;
  aiAvoidSide: number;
  aiAvoidTimer: number;
  aiStuckTimer: number;
}

export interface DrivingInputState {
  accelerate: boolean;
  brakeReverse: boolean;
  steerLeft: boolean;
  steerRight: boolean;
  handbrake: boolean;
  ascend?: boolean;
  dive?: boolean;
}

export interface MissionCheckpoint {
  x: number;
  z: number;
  label: string;
}

export interface MissionDefinition {
  id: string;
  type: MissionType;
  title: string;
  description: string;
  startX: number;
  startZ: number;
  startLabel: string;
  reward: number;
  timeLimit: number;
  checkpoints: MissionCheckpoint[];
  wantedOnStart: number;
  color: number;
  badgeColor: string;
}

export interface ActiveMissionState {
  missionId: string;
  type: MissionType;
  title: string;
  checkpointIndex: number;
  totalCheckpoints: number;
  timeRemaining: number;
  reward: number;
}

export interface MissionBannerState {
  status: 'completed' | 'failed';
  title: string;
  reward: number;
  message: string;
  timer: number;
}

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'uhd';

export type CharacterGender = 'male' | 'female';

export type OutfitId = 'street_runner' | 'urban_hoodie' | 'metro_blazer' | 'coast_polo';

export type AccessoryId = 'none' | 'backpack' | 'cap' | 'shades' | 'cap_backpack';

export type BodyProportionType = 'classic' | 'athletic' | 'slim' | 'tall';

export type HairStyleId = 'short_crop' | 'curly' | 'long_wave' | 'ponytail' | 'fade' | 'bob';

export type FaceStyleId = 'friendly' | 'determined' | 'cheerful' | 'cool';

export type TopStyleId =
  | 'tshirt'
  | 'hoodie'
  | 'jacket'
  | 'blazer'
  | 'sport'
  | 'explorer_vest'
  | 'cyber_jacket'
  | 'champion_coat';

export type PantsStyleId = 'jeans' | 'chinos' | 'joggers' | 'cargo';

export type SkirtStyleId = 'none' | 'pleated' | 'pencil';

export type ShoeStyleId = 'sneakers' | 'boots' | 'runners' | 'loafers';

export type HatSlotId = 'none' | 'cap' | 'beanie' | 'fedora' | 'grad_cap';

export type GlassesSlotId = 'none' | 'shades' | 'round_frames' | 'visor';

export type WatchSlotId = 'none' | 'sport_watch' | 'gold_watch' | 'smart_band';

export type BackpackSlotId = 'none' | 'backpack' | 'tech_pack' | 'mini_satchel';

export type NeckSlotId = 'none' | 'scarf' | 'medal_lanyard' | 'headphones';

export interface CharacterCustomization {
  outfitId: OutfitId;
  jacketColor: number;
  pantsColor: number;
  shoeColor: number;
  accessoryId: AccessoryId;
  unlockedOutfits: OutfitId[];
  unlockedAccessories: AccessoryId[];
  // Expanded KP Reward Shop & Full Character Customization fields
  gender?: CharacterGender;
  characterPresetId?: string;
  bodyType?: BodyProportionType;
  skinTone?: number;
  hairStyle?: HairStyleId;
  hairColor?: number;
  faceStyle?: FaceStyleId;
  topStyle?: TopStyleId;
  pantsStyle?: PantsStyleId;
  skirtStyle?: SkirtStyleId;
  shoeStyle?: ShoeStyleId;
  hatId?: HatSlotId;
  glassesId?: GlassesSlotId;
  watchId?: WatchSlotId;
  backpackId?: BackpackSlotId;
  neckId?: NeckSlotId;
  ownedItemIds?: string[];
}

export interface VehicleUpgradeLevels {
  engine: number; // 0..3
  handling: number; // 0..3
  chassis: number; // 0..3
}

export interface GarageCatalogItem {
  kind: VehicleKind;
  name: string;
  price: number;
  description: string;
  topSpeedRating: number;
  accelRating: number;
  handlingRating: number;
  defaultColor: number;
  category?: 'street' | 'adventure' | 'marine' | 'air';
}

export interface ChallengeDefinition {
  id: string;
  title: string;
  description: string;
  reward: number;
  target: number;
  unit: string;
}

export interface ChallengeStatus {
  id: string;
  title: string;
  description: string;
  reward: number;
  progress: number;
  target: number;
  unit: string;
  completed: boolean;
}

export interface GameSettings {
  muted: boolean;
  musicEnabled: boolean;
  timeOfDay: TimeOfDayPhase;
  weather?: WeatherPhase;
  graphicsQuality: GraphicsQuality;
}

export interface ProgressionState {
  ownedVehicles: VehicleKind[];
  activeGarageVehicle: VehicleKind;
  vehicleColors: Record<VehicleKind, number>;
  vehicleUpgrades: Record<VehicleKind, VehicleUpgradeLevels>;
  customization: CharacterCustomization;
  completedChallengeIds: string[];
  visitedDistricts: DistrictId[];
  topSpeedKmh: number;
  totalDistance: number;
  missionsCompletedCount: number;
  wantedEscapesCount: number;
}

export interface SaveGameData {
  version: 1;
  savedAt: number;
  money: number;
  health: number;
  completedMissionIds: string[];
  progression: ProgressionState;
  settings: GameSettings;
  playerPos?: { x: number; y: number; z: number; yaw: number };
  quizProgress?: {
    completedQuestionIds: string[];
    lockedQuestionIds: string[];
    earnedPoints: number;
  };
  dailyMissions?: DailyMissionsState;
  cityConstruction?: CityConstructionState;
}

export interface InteriorFloorSlab {
  id: string;
  floorNumber: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  ceilingY: number;
  surface: 'wood' | 'tile' | 'carpet' | 'concrete' | 'marble';
  hasOpenSky?: boolean;
}

export interface InteriorStaircase {
  id: string;
  fromFloor: number;
  toFloor: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z';
  /** 1 means y rises as axis increases; -1 means y rises as axis decreases */
  direction: 1 | -1;
  isSwitchback?: boolean;
  midLanding?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    y: number;
  };
}

export interface InteriorElevatorFloor {
  floorNumber: number;
  y: number;
  label: string;
  exitX: number;
  exitZ: number;
  exitYaw: number;
}

export interface InteriorElevator {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  floors: InteriorElevatorFloor[];
}

export interface InteriorWallBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  color: number;
  kind: 'wall' | 'partition' | 'pillar' | 'window_wall' | 'glass' | 'railing';
  blocksCamera: boolean;
  windowGlassColor?: number;
}

export interface InteriorDoorSpec {
  id: string;
  label: string;
  hingeX: number;
  y: number;
  hingeZ: number;
  closedYaw: number;
  openAngle: number;
  width: number;
  height: number;
  thickness: number;
  isExitDoor: boolean;
  rooftopTarget?: {
    rooftopId: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
  };
  undergroundTarget?: {
    x: number;
    y: number;
    z: number;
    yaw: number;
  };
  color: number;
  style: 'wood' | 'glass' | 'metal';
}

export interface InteriorDoorState extends InteriorDoorSpec {
  isOpen: boolean;
  openProgress: number; // 0 (closed) .. 1 (open)
}

export type InteriorFurnitureKind =
  | 'sofa'
  | 'coffee_table'
  | 'dining_table'
  | 'bed'
  | 'desk'
  | 'reception_desk'
  | 'kitchen_counter'
  | 'shelf_rack'
  | 'cooler'
  | 'checkout_counter'
  | 'espresso_bar'
  | 'machinery'
  | 'car_lift'
  | 'workbench'
  | 'plant'
  | 'mailbox_bank'
  | 'tv_stand'
  | 'kiosk'
  | 'conference_table'
  | 'clothing_rack'
  | 'display_case'
  | 'mannequin_stand'
  | 'reward_kiosk'
  | 'boarding_desk'
  | 'parked_car'
  | 'garuda_statue'
  | 'islamic_mihrab'
  | 'prayer_rug_row'
  | 'protestant_altar'
  | 'catholic_sanctuary'
  | 'church_pew'
  | 'hindu_padmasana'
  | 'buddha_lotus_altar'
  | 'konghucu_altar'
  | 'wayang_stage'
  | 'nusantara_music_set'
  | 'harmony_lotus_pool';

export interface InteriorFurnitureProp {
  id: string;
  kind: InteriorFurnitureKind;
  x: number;
  y: number;
  z: number;
  rotY: number;
  width: number;
  height: number;
  depth: number;
  primaryColor: number;
  accentColor?: number;
  blocksCamera?: boolean;
}

export interface InteriorLightSpec {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
}

export interface InteriorVehicleRamp {
  id: string;
  fromFloor: number;
  toFloor: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z';
  direction: 1 | -1;
}

export interface InteriorGarageGate {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  spawnYaw: number;
  label?: string;
}

export interface InteriorBlueprint {
  id: string;
  buildingId: string;
  name: string;
  category: BuildingCategory;
  subtype: BuildingSubtype;
  floorsCount: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  basementBounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: { x: number; y: number; z: number; yaw: number };
  floorSlabs: InteriorFloorSlab[];
  staircases: InteriorStaircase[];
  elevators: InteriorElevator[];
  vehicleRamps?: InteriorVehicleRamp[];
  garageGate?: InteriorGarageGate;
  walls: InteriorWallBox[];
  doors: InteriorDoorSpec[];
  furniture: InteriorFurnitureProp[];
  lights: InteriorLightSpec[];
  ambientColor: number;
  wallColor: number;
  ceilingColor: number;
  accentColor: number;
}

export type CityId =
  | 'liberty_metro'
  | 'emerald_bay'
  | 'aero_highland'
  | 'golden_horizon'
  | 'jayakarta'
  | 'mataram_heritage'
  | 'dewata_bali'
  | 'minang_raya';

export type NusantaraLandmarkKind =
  | 'monas_nusantara'
  | 'candi_agung'
  | 'pura_garuda'
  | 'rumah_gadang'
  | 'pendopo_joglo'
  | 'kapal_pinisi'
  | 'rumah_tongkonan'
  | 'tugu_siger';

export interface NusantaraMonumentSpec {
  id: string;
  cityId: CityId;
  kind: NusantaraLandmarkKind;
  name: string;
  x: number;
  y: number;
  z: number;
  rotY?: number;
  scale?: number;
}

export interface CityZoneSpec {
  id: CityId;
  name: string;
  shortName: string;
  tagline: string;
  centerX: number;
  centerZ: number;
  landMinX: number;
  landMaxX: number;
  landMinZ: number;
  landMaxZ: number;
  roadCentersX: number[];
  roadCentersZ: number[];
  accentColor: string;
}

export interface BridgeSpec {
  id: string;
  name: string;
  axis: 'x' | 'z';
  start: number;
  end: number;
  crossCenter: number;
  roadWidth: number;
  sidewalkWidth: number;
  rampLength: number;
  deckHeight: number;
  towerPositions: number[];
  cableColor: number;
}

export interface AirportSpec {
  id: string;
  cityId: CityId;
  name: string;
  code: string;
  terminalBuildingId: string;
  centerX: number;
  centerZ: number;
  apronMinX: number;
  apronMaxX: number;
  apronMinZ: number;
  apronMaxZ: number;
  runwayStartX: number;
  runwayEndX: number;
  runwayZ: number;
  gateJetX: number;
  gateJetZ: number;
  gateJetYaw: number;
  arrivalSpawnX: number;
  arrivalSpawnZ: number;
  arrivalSpawnYaw: number;
  connectorRects: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
}

export interface GaragePortalSpec {
  id: string;
  cityId: CityId;
  buildingId: string;
  name: string;
  gateX: number;
  gateY: number;
  gateZ: number;
  apronX: number;
  apronY: number;
  apronZ: number;
  yaw: number;
  accentColor: number;
}

export interface CityLayout {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: { x: number; y: number; z: number; yaw: number };
  roadCenters: number[];
  roadWidth: number;
  sidewalkWidth: number;
  sidewalkHeight: number;
  cities: CityZoneSpec[];
  bridges: BridgeSpec[];
  airports: AirportSpec[];
  blocks: BlockZone[];
  buildings: BuildingSpec[];
  houses: HouseSpec[];
  entrances: BuildingEntranceSpec[];
  garagePortals: GaragePortalSpec[];
  parkedVehicles: ParkedVehicleSpec[];
  containers: ContainerSpec[];
  trafficSigns: TrafficSignSpec[];
  trees: TreeSpec[];
  lamps: StreetLampSpec[];
  benches: BenchSpec[];
  fountains: FountainSpec[];
  landmarks: LandmarkPin[];
  monuments: NusantaraMonumentSpec[];
  npcLoops: NpcWaypointLoop[];
  ladders: ExteriorLadderSpec[];
  rooftops: RooftopSpec[];
  colliders: ColliderBox[];
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  turnRate?: number;
  cameraYaw: number;
  cameraPitch: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  stamina: number;
  health: number;
  maxHealth: number;
  isSprinting: boolean;
  isMoving: boolean;
  speed: number;
  gaitPhase: number;
  distanceWalked: number;
  elapsedTime: number;
  squashY: number;
  activeLadderId?: string | null;
  parkourTimer?: number;
  activeRooftopId?: string | null;
  inWater?: boolean;
  isUnderwater?: boolean;
  waterDepth?: number;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  diveHeld?: boolean;
  moveX: number;
  moveY: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  timeOfDay: TimeOfDayPhase;
  weather?: WeatherPhase;
  timeLabel: string;
  district: DistrictId;
  districtName: string;
  cityId?: CityId;
  cityName?: string;
  activeFlight?: {
    fromCityName: string;
    toCityName: string;
    progress: number;
    phaseLabel: string;
  } | null;
  speed: number;
  stamina: number;
  health: number;
  maxHealth: number;
  isSprinting: boolean;
  grounded: boolean;
  distanceWalked: number;
  elapsedTime: number;
  playerX: number;
  playerY?: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  pointerLocked: boolean;
  // Stage 3 fields
  money: number;
  wantedLevel: number;
  playerMode: PlayerControlMode;
  currentVehicleKind: VehicleKind | null;
  currentVehicleLabel: string | null;
  worldRealm?: 'surface' | 'underground' | 'underwater' | 'space' | 'earth_core' | 'solomon_temple' | 'bible_archive';
  activeRocketFlight?: {
    direction: 'launch' | 'return';
    altitudeM: number;
    progress: number;
    phaseLabel: string;
  } | null;
  interactPrompt: {
    kind:
      | 'vehicle'
      | 'mission'
      | 'garage'
      | 'style'
      | 'building_enter'
      | 'building_exit'
      | 'interior_door'
      | 'elevator'
      | 'elevator_panel'
      | 'sit_seat'
      | 'quiz_kiosk'
      | 'reward_shop'
      | 'player_social'
      | 'climb_ladder'
      | 'rooftop_enter'
      | 'rooftop_exit'
      | 'board_flight'
      | 'npc_talk'
      | 'transit_station'
      | 'transit_board'
      | 'mall_portal'
      | 'underground_portal'
      | 'underwater_portal'
      | 'earth_core_portal'
      | 'rocket_launch'
      | 'space_return'
      | 'billboard'
      | 'garage_enter'
      | 'garage_exit'
      | 'historical_exhibit';
    label: string;
  } | null;
  activeTransitRide?: {
    trainId: string;
    lineName: string;
    mode: 'mrt' | 'lrt' | 'train';
    currentStationName: string | null;
    nextStationName: string;
    speedKmh: number;
    inTunnel: boolean;
    stops: Array<{ id: string; name: string; shortCode: string }>;
  } | null;
  transitZoneLabel?: string | null;
  activeRooftopName?: string | null;
  isClimbingLadder?: boolean;
  inWater?: boolean;
  isUnderwater?: boolean;
  waterDepth?: number;
  photoModeActive?: boolean;
  activeMission: {
    id: string;
    type: MissionType;
    title: string;
    targetLabel: string;
    targetX: number;
    targetZ: number;
    distanceToTarget: number;
    checkpointIndex: number;
    totalCheckpoints: number;
    timeRemaining: number;
    reward: number;
  } | null;
  missionBanner: {
    status: 'completed' | 'failed';
    title: string;
    reward: number;
    message: string;
  } | null;
  availableMissions: Array<{
    id: string;
    type: MissionType;
    title: string;
    x: number;
    z: number;
    color: string;
  }>;
  trafficMarkers: Array<{
    x: number;
    z: number;
    isPolice: boolean;
  }>;
  // Stage 4 fields
  progression: ProgressionState;
  challenges: ChallengeStatus[];
  completedMissionIds: string[];
  settings: GameSettings;
  activityToast: string | null;
  lastSavedAt: number | null;
  // Stage 5 fields
  interior: {
    active: boolean;
    buildingId: string;
    buildingName: string;
    category: BuildingCategory;
    subtype: BuildingSubtype;
    currentFloor: number;
    totalFloors: number;
    hasElevator: boolean;
    elevatorFloor?: number;
    elevatorMoving?: boolean;
    elevatorDoorState?: 'closed' | 'opening' | 'open' | 'closing';
    elevatorHoldSeconds?: number;
    elevatorSensorActive?: boolean;
    inElevatorCabin?: boolean;
  } | null;
  transitionFade: number;
  // Educational Quiz & Knowledge Point Economy fields
  quizPoints: number;
  knowledgePoints?: number;
  completedQuestionsCount: number;
  activeQuestionsCount: number;
  explorationObjectives?: Array<{
    id: string;
    title: string;
    description: string;
    current: number;
    target: number;
    completed: boolean;
    rewardPoints: number;
  }>;
  animState?: string;
  isSitting?: boolean;
  remotePlayerMarkers?: Array<{
    playerId: string;
    displayName: string;
    x: number;
    z: number;
    groupId?: string | null;
  }>;
  nearbyPlayers?: Array<{
    playerId: string;
    displayName: string;
    distance: number;
    animState: string;
    currentActivity: string;
  }>;
  dailyMissions?: DailyMissionsState;
  cityConstruction?: {
    totalBuildingsCompleted: number;
    totalWorkActions: number;
    sites: Array<{
      id: string;
      name: string;
      districtName: string;
      progressPct: number;
      tier: number;
      stage: ConstructionStage;
      taskLabel: string;
      x: number;
      z: number;
    }>;
  };
  offlineConstructionSummary?: string | null;
}
