import type {
  BuildingEntranceSpec,
  BuildingSubtype,
  InteriorBlueprint,
  InteriorDoorSpec,
  InteriorElevatorFloor,
  InteriorFloorSlab,
  InteriorFurnitureProp,
  InteriorLightSpec,
  InteriorStaircase,
  InteriorWallBox,
} from './types';

const WALL_THICK = 0.28;

/**
 * Helper to build a perimeter wall along X or Z, optionally leaving a doorway gap.
 */
function addWallWithDoorGap(
  walls: InteriorWallBox[],
  idPrefix: string,
  axis: 'x' | 'z',
  fixedCoord: number,
  startCoord: number,
  endCoord: number,
  minY: number,
  maxY: number,
  color: number,
  kind: InteriorWallBox['kind'],
  gapCenter?: number,
  gapWidth = 0,
  gapTopY?: number,
): void {
  const halfT = WALL_THICK * 0.5;
  const blocksCam = kind !== 'glass';

  const pushSeg = (segId: string, a: number, b: number, y0: number, y1: number) => {
    if (b - a < 0.08 || y1 - y0 < 0.08) return;
    if (axis === 'z') {
      walls.push({
        id: segId,
        minX: a,
        maxX: b,
        minY: y0,
        maxY: y1,
        minZ: fixedCoord - halfT,
        maxZ: fixedCoord + halfT,
        color,
        kind,
        blocksCamera: blocksCam,
      });
    } else {
      walls.push({
        id: segId,
        minX: fixedCoord - halfT,
        maxX: fixedCoord + halfT,
        minY: y0,
        maxY: y1,
        minZ: a,
        maxZ: b,
        color,
        kind,
        blocksCamera: blocksCam,
      });
    }
  };

  if (gapCenter === undefined || gapWidth <= 0) {
    pushSeg(`${idPrefix}_full`, startCoord, endCoord, minY, maxY);
    return;
  }

  const g0 = gapCenter - gapWidth * 0.5;
  const g1 = gapCenter + gapWidth * 0.5;
  pushSeg(`${idPrefix}_a`, startCoord, g0, minY, maxY);
  pushSeg(`${idPrefix}_b`, g1, endCoord, minY, maxY);
  if (gapTopY !== undefined && gapTopY < maxY) {
    pushSeg(`${idPrefix}_lintel`, g0, g1, gapTopY, maxY);
  }
}

function addPerimeterBox(
  walls: InteriorWallBox[],
  prefix: string,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  minY: number,
  maxY: number,
  wallColor: number,
  southDoorWidth = 0,
  southDoorHeight = 2.4,
  windowOnNorth = true,
  windowOnSides = true,
): void {
  // South wall (z = maxZ) with optional entrance/exit doorway at x = 0
  addWallWithDoorGap(
    walls,
    `${prefix}_south`,
    'z',
    maxZ,
    minX,
    maxX,
    minY,
    maxY,
    wallColor,
    'wall',
    southDoorWidth > 0 ? 0 : undefined,
    southDoorWidth,
    minY + southDoorHeight,
  );
  // North wall (z = minZ)
  addWallWithDoorGap(
    walls,
    `${prefix}_north`,
    'z',
    minZ,
    minX,
    maxX,
    minY,
    maxY,
    wallColor,
    windowOnNorth ? 'window_wall' : 'wall',
  );
  // West wall (x = minX)
  addWallWithDoorGap(
    walls,
    `${prefix}_west`,
    'x',
    minX,
    minZ,
    maxZ,
    minY,
    maxY,
    wallColor,
    windowOnSides ? 'window_wall' : 'wall',
  );
  // East wall (x = maxX)
  addWallWithDoorGap(
    walls,
    `${prefix}_east`,
    'x',
    maxX,
    minZ,
    maxZ,
    minY,
    maxY,
    wallColor,
    windowOnSides ? 'window_wall' : 'wall',
  );
}

function makeExitDoor(
  id: string,
  width: number,
  height: number,
  maxZ: number,
  style: InteriorDoorSpec['style'],
  color: number,
): InteriorDoorSpec {
  return {
    id,
    label: 'Exit to City',
    hingeX: -width * 0.5,
    y: 0,
    hingeZ: maxZ,
    closedYaw: 0,
    openAngle: Math.PI * 0.48,
    width,
    height,
    thickness: 0.1,
    isExitDoor: true,
    color,
    style,
  };
}

function buildSmallHouse(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -5.5;
  const maxX = 5.5;
  const minZ = -5.0;
  const maxZ = 5.0;
  const h = 3.4;
  const walls: InteriorWallBox[] = [];
  addPerimeterBox(walls, 'sh', minX, maxX, minZ, maxZ, 0, h, 0xe8e0d5, 1.35, 2.35, true, true);

  // Bedroom partition on East side (x = 1.4, z = -5..0.8) with doorway at z = -1.6
  addWallWithDoorGap(walls, 'sh_bed_part', 'x', 1.4, minZ, 0.8, 0, h, 0xded5c8, 'partition', -1.6, 1.15, 2.3);
  addWallWithDoorGap(walls, 'sh_bed_south', 'z', 0.8, 1.4, maxX, 0, h, 0xded5c8, 'partition');

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 1.35, 2.35, maxZ, 'wood', accentColor),
    {
      id: 'door_bedroom',
      label: 'Bedroom Door',
      hingeX: 1.4,
      y: 0,
      hingeZ: -2.17,
      closedYaw: Math.PI * 0.5,
      openAngle: -Math.PI * 0.48,
      width: 1.14,
      height: 2.25,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x7c5338,
      style: 'wood',
    },
  ];

  const floorSlabs: InteriorFloorSlab[] = [
    { id: 'fl_1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'wood' },
  ];

  const furniture: InteriorFurnitureProp[] = [
    { id: 'f_sofa', kind: 'sofa', x: -3.4, y: 0, z: 1.6, rotY: Math.PI * 0.5, width: 2.3, height: 0.9, depth: 0.95, primaryColor: 0x3f657d },
    { id: 'f_ctable', kind: 'coffee_table', x: -1.8, y: 0, z: 1.6, rotY: 0, width: 1.1, height: 0.45, depth: 0.7, primaryColor: 0x6e4a32 },
    { id: 'f_tv', kind: 'tv_stand', x: -0.2, y: 0, z: 1.6, rotY: -Math.PI * 0.5, width: 1.6, height: 1.25, depth: 0.45, primaryColor: 0x2c333b, blocksCamera: false },
    { id: 'f_kitchen', kind: 'kitchen_counter', x: -3.4, y: 0, z: -4.2, rotY: 0, width: 3.4, height: 0.95, depth: 0.85, primaryColor: 0xd6cfc4, accentColor: 0x3b444f },
    { id: 'f_dining', kind: 'dining_table', x: -2.6, y: 0, z: -1.8, rotY: 0, width: 1.7, height: 0.82, depth: 1.15, primaryColor: 0x7d5336 },
    { id: 'f_bed', kind: 'bed', x: 3.55, y: 0, z: -2.4, rotY: 0, width: 2.0, height: 0.75, depth: 2.35, primaryColor: 0x355e7a, accentColor: 0xf4f1ea },
    { id: 'f_desk', kind: 'desk', x: 3.8, y: 0, z: 3.2, rotY: -Math.PI * 0.5, width: 1.5, height: 0.8, depth: 0.75, primaryColor: 0x6f4b32 },
    { id: 'f_plant', kind: 'plant', x: 2.1, y: 0, z: 4.1, rotY: 0, width: 0.6, height: 1.35, depth: 0.6, primaryColor: 0x3c7d48, blocksCamera: false },
  ];

  const lights: InteriorLightSpec[] = [
    { x: -2.2, y: 3.05, z: 1.4, color: 0xffe8c2, intensity: 2.2, distance: 11 },
    { x: -2.4, y: 3.05, z: -2.6, color: 0xfff0d4, intensity: 1.9, distance: 10 },
    { x: 3.5, y: 3.05, z: -2.0, color: 0xffe4b8, intensity: 1.8, distance: 9 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'residential',
    subtype: 'small_house',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xfff3e0,
    wallColor: 0xe8e0d5,
    ceilingColor: 0xf6f3ee,
    accentColor,
  };
}

function buildModernHouse(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -6.5;
  const maxX = 6.5;
  const minZ = -5.5;
  const maxZ = 5.5;
  const f2Y = 3.5;
  const roofY = 7.0;
  const walls: InteriorWallBox[] = [];

  // Floor 1 & Floor 2 perimeter
  addPerimeterBox(walls, 'mh_f1', minX, maxX, minZ, maxZ, 0, f2Y, 0xede8df, 1.45, 2.4, true, true);
  addPerimeterBox(walls, 'mh_f2', minX, maxX, minZ, maxZ, f2Y, roofY, 0xeae5dc, 0, 2.4, true, true);

  // Kitchen / Dining divider on Floor 1 (z = -0.8, x = -6.5..-1.0)
  addWallWithDoorGap(walls, 'mh_f1_div', 'z', -0.8, minX, -1.0, 0, f2Y, 0xded8ce, 'partition', -3.6, 1.35, 2.35);

  // Stairwell (x: 3.6..6.1, z: -3.2..2.8) rises from z=2.8 (y=0) to z=-3.2 (y=3.5)
  // Floor 2 slabs leave opening (x: 3.4..6.5, z: -3.4..3.2)
  const floorSlabs: InteriorFloorSlab[] = [
    { id: 'mh_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: f2Y, surface: 'wood' },
    { id: 'mh_fl2_main', floorNumber: 2, minX, maxX: 3.4, minZ, maxZ, y: f2Y, ceilingY: roofY, surface: 'wood' },
    { id: 'mh_fl2_north', floorNumber: 2, minX: 3.4, maxX, minZ, maxZ: -3.2, y: f2Y, ceilingY: roofY, surface: 'wood' },
    { id: 'mh_fl2_south', floorNumber: 2, minX: 3.4, maxX, minZ: 3.0, maxZ, y: f2Y, ceilingY: roofY, surface: 'wood' },
  ];

  // Guardrail along Floor 2 stairwell edge (x = 3.4, z = -3.2..3.0) and south edge (z = 3.0, x = 3.4..6.5)
  walls.push(
    { id: 'mh_rail_w', minX: 3.28, maxX: 3.46, minY: f2Y, maxY: f2Y + 1.05, minZ: -3.2, maxZ: 3.0, color: 0x3b424c, kind: 'railing', blocksCamera: false },
    { id: 'mh_rail_s', minX: 3.4, maxX: maxX, minY: f2Y, maxY: f2Y + 1.05, minZ: 2.9, maxZ: 3.08, color: 0x3b424c, kind: 'railing', blocksCamera: false },
  );

  // Floor 2 Master Bedroom partition (x = -1.2, z = -5.5..1.0) with door at z = -2.0
  addWallWithDoorGap(walls, 'mh_f2_bed', 'x', -1.2, minZ, 1.0, f2Y, roofY, 0xe2dcd2, 'partition', -2.0, 1.2, f2Y + 2.35);
  addWallWithDoorGap(walls, 'mh_f2_beds', 'z', 1.0, minX, -1.2, f2Y, roofY, 0xe2dcd2, 'partition');

  const staircases: InteriorStaircase[] = [
    {
      id: 'mh_stairs',
      fromFloor: 1,
      toFloor: 2,
      minX: 3.6,
      maxX: 6.2,
      minZ: -3.2,
      maxZ: 2.8,
      yStart: 0,
      yEnd: f2Y,
      axis: 'z',
      direction: -1,
    },
  ];

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 1.45, 2.4, maxZ, 'wood', accentColor),
    {
      id: 'mh_door_kitchen',
      label: 'Kitchen Arch Door',
      hingeX: -4.27,
      y: 0,
      hingeZ: -0.8,
      closedYaw: 0,
      openAngle: Math.PI * 0.48,
      width: 1.34,
      height: 2.3,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x6f4c34,
      style: 'wood',
    },
    {
      id: 'mh_door_master',
      label: 'Master Bedroom Door',
      hingeX: -1.2,
      y: f2Y,
      hingeZ: -2.6,
      closedYaw: Math.PI * 0.5,
      openAngle: Math.PI * 0.48,
      width: 1.2,
      height: 2.3,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x6f4c34,
      style: 'wood',
    },
  ];

  const furniture: InteriorFurnitureProp[] = [
    // Floor 1
    { id: 'mh_sofa', kind: 'sofa', x: -4.8, y: 0, z: 1.4, rotY: Math.PI * 0.5, width: 2.5, height: 0.9, depth: 0.95, primaryColor: 0x3b4d5e },
    { id: 'mh_ct', kind: 'coffee_table', x: -3.0, y: 0, z: 1.4, rotY: 0, width: 1.2, height: 0.45, depth: 0.75, primaryColor: 0x5c3e2a },
    { id: 'mh_tv', kind: 'tv_stand', x: -1.3, y: 0, z: 1.4, rotY: -Math.PI * 0.5, width: 1.8, height: 1.35, depth: 0.45, primaryColor: 0x22272e, blocksCamera: false },
    { id: 'mh_kit', kind: 'kitchen_counter', x: -3.5, y: 0, z: -4.7, rotY: 0, width: 4.5, height: 0.95, depth: 0.85, primaryColor: 0xf0ece4, accentColor: 0x323b45 },
    { id: 'mh_din', kind: 'dining_table', x: -0.2, y: 0, z: -3.1, rotY: 0, width: 2.0, height: 0.82, depth: 1.25, primaryColor: 0x734e34 },
    { id: 'mh_pl1', kind: 'plant', x: 2.2, y: 0, z: 4.6, rotY: 0, width: 0.6, height: 1.4, depth: 0.6, primaryColor: 0x3c7d48, blocksCamera: false },
    // Floor 2
    { id: 'mh_bed', kind: 'bed', x: -4.2, y: f2Y, z: -2.4, rotY: 0, width: 2.2, height: 0.8, depth: 2.4, primaryColor: 0x2f5b78, accentColor: 0xf4f1ea },
    { id: 'mh_desk', kind: 'desk', x: 0.1, y: f2Y, z: -4.4, rotY: 0, width: 1.7, height: 0.82, depth: 0.8, primaryColor: 0x6b472f },
    { id: 'mh_sofa2', kind: 'sofa', x: -4.0, y: f2Y, z: 3.4, rotY: Math.PI, width: 2.4, height: 0.88, depth: 0.95, primaryColor: 0x735243 },
  ];

  const lights: InteriorLightSpec[] = [
    { x: -3.0, y: 3.15, z: 2.2, color: 0xffe8c2, intensity: 2.3, distance: 12 },
    { x: -1.5, y: 3.15, z: -3.2, color: 0xfff0d4, intensity: 2.1, distance: 11 },
    { x: -3.8, y: f2Y + 3.1, z: -2.2, color: 0xffe4b8, intensity: 2.1, distance: 11 },
    { x: 0.8, y: f2Y + 3.1, z: 1.6, color: 0xfff2dc, intensity: 2.1, distance: 11 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'residential',
    subtype: 'modern_house',
    floorsCount: 2,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xfff4e2,
    wallColor: 0xede8df,
    ceilingColor: 0xf8f6f2,
    accentColor,
  };
}

function buildApartment(
  buildingId: string,
  name: string,
  accentColor: number,
  floorsCount = 3,
): InteriorBlueprint {
  const minX = -7.5;
  const maxX = 7.5;
  const minZ = -6.5;
  const maxZ = 6.5;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const elevFloors: InteriorElevatorFloor[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 1.85, 2.5, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    // Floor 1 Lobby
    { id: 'ap_mail', kind: 'mailbox_bank', x: -5.8, y: 0, z: -2.0, rotY: Math.PI * 0.5, width: 2.6, height: 1.9, depth: 0.5, primaryColor: 0x6d7782 },
    { id: 'ap_rec', kind: 'reception_desk', x: -3.6, y: 0, z: -4.2, rotY: 0, width: 2.8, height: 1.05, depth: 0.9, primaryColor: 0x5a4434, accentColor: 0xe6dfd4 },
    { id: 'ap_lounge', kind: 'sofa', x: -4.2, y: 0, z: 2.2, rotY: Math.PI * 0.5, width: 2.4, height: 0.9, depth: 0.95, primaryColor: 0x3b596e },
    { id: 'ap_pl1', kind: 'plant', x: -2.4, y: 0, z: 5.5, rotY: 0, width: 0.65, height: 1.5, depth: 0.65, primaryColor: 0x3d824b, blocksCamera: false },
  ];
  const lights: InteriorLightSpec[] = [
    { x: -2.0, y: 3.2, z: 1.0, color: 0xffe8c2, intensity: 2.2, distance: 13 },
    { x: 2.0, y: 3.2, z: -2.2, color: 0xfff1d8, intensity: 2.0, distance: 12 },
  ];

  for (let f = 1; f <= floorsCount; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    const wallCol = f === 1 ? 0xe3ddd3 : f % 2 === 0 ? 0xe5dfd5 : 0xe8e2d8;
    addPerimeterBox(walls, `ap_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, wallCol, f === 1 ? 1.85 : 0, 2.5, true, true);

    elevFloors.push({
      floorNumber: f,
      y: fy,
      label: f === 1 ? 'Floor 1 · Lobby' : f === floorsCount ? `Floor ${f} · Penthouse` : `Floor ${f} · Suites`,
      exitX: 1.5,
      exitZ: -3.5,
      exitYaw: Math.PI,
    });

    if (f === 1) {
      floorSlabs.push({ id: 'ap_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: ceilY, surface: 'tile' });
    } else {
      const surf: InteriorFloorSlab['surface'] = f === floorsCount ? 'carpet' : 'wood';
      floorSlabs.push(
        { id: `ap_fl${f}_m`, floorNumber: f, minX, maxX: 4.3, minZ, maxZ, y: fy, ceilingY: ceilY, surface: surf },
        { id: `ap_fl${f}_n`, floorNumber: f, minX: 4.3, maxX, minZ, maxZ: -3.2, y: fy, ceilingY: ceilY, surface: surf },
        { id: `ap_fl${f}_s`, floorNumber: f, minX: 4.3, maxX, minZ: 3.0, maxZ, y: fy, ceilingY: ceilY, surface: surf },
      );
      walls.push(
        { id: `ap_rail_f${f}_w`, minX: 4.18, maxX: 4.34, minY: fy, maxY: fy + 1.05, minZ: -3.2, maxZ: 3.0, color: 0x3b4552, kind: 'railing', blocksCamera: false },
        { id: `ap_rail_f${f}_s`, minX: 4.3, maxX, minY: fy, maxY: fy + 1.05, minZ: 2.92, maxZ: 3.08, color: 0x3b4552, kind: 'railing', blocksCamera: false },
      );
      addWallWithDoorGap(walls, `ap_f${f}_suite`, 'x', -1.6, minZ, maxZ, fy, ceilY, 0xd8d1c6, 'partition', 1.8, 1.25, fy + 2.35);
      doors.push({
        id: `ap_door_s${f}`,
        label: f === floorsCount ? `Penthouse ${f}01 Door` : `Suite ${f}01 Door`,
        hingeX: -1.6,
        y: fy,
        hingeZ: 1.18,
        closedYaw: Math.PI * 0.5,
        openAngle: Math.PI * 0.48,
        width: 1.22,
        height: 2.3,
        thickness: 0.08,
        isExitDoor: false,
        color: f === floorsCount ? 0x523b2c : 0x694932,
        style: 'wood',
      });

      if (f === floorsCount) {
        furniture.push(
          { id: `ap_f${f}_sofa`, kind: 'sofa', x: -5.6, y: fy, z: 2.4, rotY: Math.PI * 0.5, width: 2.4, height: 0.9, depth: 0.95, primaryColor: 0x734b3c },
          { id: `ap_f${f}_din`, kind: 'dining_table', x: -3.8, y: fy, z: -0.6, rotY: 0, width: 1.9, height: 0.82, depth: 1.2, primaryColor: 0x66452e },
          { id: `ap_f${f}_bed`, kind: 'bed', x: -5.2, y: fy, z: -4.0, rotY: 0, width: 2.2, height: 0.8, depth: 2.4, primaryColor: 0x2c4b66, accentColor: 0xfaf7f2 },
        );
      } else {
        furniture.push(
          { id: `ap_f${f}_sofa`, kind: 'sofa', x: -5.6, y: fy, z: 2.6, rotY: Math.PI * 0.5, width: 2.2, height: 0.88, depth: 0.9, primaryColor: f % 2 === 0 ? 0x586b7a : 0x3b6c85 },
          { id: `ap_f${f}_bed`, kind: 'bed', x: -5.2, y: fy, z: -3.6, rotY: 0, width: 2.1, height: 0.78, depth: 2.35, primaryColor: f % 2 === 0 ? 0x3b6c85 : 0x475569, accentColor: 0xf4f1ea },
          { id: `ap_f${f}_kit`, kind: 'kitchen_counter', x: -3.0, y: fy, z: -5.6, rotY: 0, width: 2.8, height: 0.95, depth: 0.8, primaryColor: 0xe5dfd6 },
        );
      }

      lights.push(
        { x: -4.2, y: fy + 3.2, z: 0, color: 0xffe8c2, intensity: 2.2, distance: 13 },
        { x: 1.5, y: fy + 3.2, z: -1.5, color: 0xfff1d8, intensity: 2.0, distance: 12 },
      );
    }

    if (f < floorsCount) {
      staircases.push({
        id: `ap_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.5,
        maxX: 7.2,
        minZ: -3.2,
        maxZ: 2.9,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'residential',
    subtype: 'apartment',
    floorsCount,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'ap_elev',
        x: 1.5,
        z: -5.2,
        width: 2.1,
        depth: 2.0,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xfff3df,
    wallColor: 0xe3ddd3,
    ceilingColor: 0xf4f1eb,
    accentColor,
  };
}

function buildConvenienceStore(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -6.0;
  const maxX = 6.0;
  const minZ = -6.5;
  const maxZ = 6.5;
  const h = 3.6;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'cs', minX, maxX, minZ, maxZ, 0, h, 0xf2efe9, 1.85, 2.5, false, true);
  // Back stockroom wall at z = -3.4 with doorway at x = 3.2
  addWallWithDoorGap(walls, 'cs_stock', 'z', -3.4, minX, maxX, 0, h, 0xe2dfd8, 'partition', 3.2, 1.35, 2.4);

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 1.85, 2.5, maxZ, 'glass', accentColor),
    {
      id: 'cs_stock_door',
      label: 'Stockroom Door',
      hingeX: 2.52,
      y: 0,
      hingeZ: -3.4,
      closedYaw: 0,
      openAngle: -Math.PI * 0.48,
      width: 1.34,
      height: 2.35,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x6b7280,
      style: 'metal',
    },
  ];

  const furniture: InteriorFurnitureProp[] = [
    // Checkout counter on front-left
    { id: 'cs_checkout', kind: 'checkout_counter', x: -3.5, y: 0, z: 3.3, rotY: 0, width: 2.8, height: 1.05, depth: 0.9, primaryColor: accentColor, accentColor: 0xf8fafc },
    // Grocery Shelf Aisles (2 rows with generous 1.9m aisles)
    { id: 'cs_shelf_1', kind: 'shelf_rack', x: -2.2, y: 0, z: -0.6, rotY: 0, width: 1.1, height: 1.85, depth: 3.4, primaryColor: 0x3b4450, accentColor: 0xef4444 },
    { id: 'cs_shelf_2', kind: 'shelf_rack', x: 1.4, y: 0, z: -0.6, rotY: 0, width: 1.1, height: 1.85, depth: 3.4, primaryColor: 0x3b4450, accentColor: 0x38bdf8 },
    // Refrigerated drink coolers along East wall
    { id: 'cs_cool_1', kind: 'cooler', x: 5.1, y: 0, z: -1.4, rotY: -Math.PI * 0.5, width: 2.6, height: 2.25, depth: 0.95, primaryColor: 0x1e293b, accentColor: 0xbae6fd },
    { id: 'cs_cool_2', kind: 'cooler', x: 5.1, y: 0, z: 1.4, rotY: -Math.PI * 0.5, width: 2.4, height: 2.25, depth: 0.95, primaryColor: 0x1e293b, accentColor: 0xbae6fd },
    // Stockroom shelving
    { id: 'cs_back_1', kind: 'shelf_rack', x: -3.2, y: 0, z: -5.3, rotY: Math.PI * 0.5, width: 1.0, height: 2.0, depth: 3.6, primaryColor: 0x475569, accentColor: 0xd97706 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'commercial',
    subtype: 'convenience_store',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs: [{ id: 'cs_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'tile' }],
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: -2.2, y: 3.25, z: 2.2, color: 0xffffff, intensity: 2.4, distance: 13 },
      { x: 2.2, y: 3.25, z: 0.2, color: 0xf0f9ff, intensity: 2.4, distance: 13 },
      { x: 0, y: 3.25, z: -4.8, color: 0xfff7ed, intensity: 1.9, distance: 10 },
    ],
    ambientColor: 0xfafcff,
    wallColor: 0xf2efe9,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildRestaurant(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -7.0;
  const maxX = 7.0;
  const minZ = -6.0;
  const maxZ = 6.0;
  const h = 3.7;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'rs', minX, maxX, minZ, maxZ, 0, h, 0xeadfce, 1.9, 2.5, true, true);
  // Commercial Kitchen wall at z = -2.2 with service swing door at x = 3.0
  addWallWithDoorGap(walls, 'rs_kit_w', 'z', -2.2, minX, maxX, 0, h, 0xdad2c4, 'partition', 3.0, 1.4, 2.4);

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 1.9, 2.5, maxZ, 'glass', accentColor),
    {
      id: 'rs_kit_door',
      label: 'Kitchen Door',
      hingeX: 2.3,
      y: 0,
      hingeZ: -2.2,
      closedYaw: 0,
      openAngle: -Math.PI * 0.48,
      width: 1.38,
      height: 2.35,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x94a3b8,
      style: 'metal',
    },
  ];

  const furniture: InteriorFurnitureProp[] = [
    { id: 'rs_bar', kind: 'espresso_bar', x: -3.2, y: 0, z: -1.1, rotY: 0, width: 4.0, height: 1.15, depth: 0.95, primaryColor: 0x4f3524, accentColor },
    { id: 'rs_t1', kind: 'dining_table', x: -4.5, y: 0, z: 2.8, rotY: 0, width: 1.6, height: 0.82, depth: 1.2, primaryColor: 0x6f4a32 },
    { id: 'rs_t2', kind: 'dining_table', x: 4.2, y: 0, z: 2.8, rotY: 0, width: 1.6, height: 0.82, depth: 1.2, primaryColor: 0x6f4a32 },
    { id: 'rs_t3', kind: 'dining_table', x: 4.2, y: 0, z: -0.2, rotY: 0, width: 1.6, height: 0.82, depth: 1.2, primaryColor: 0x6f4a32 },
    { id: 'rs_pl1', kind: 'plant', x: -5.9, y: 0, z: 5.0, rotY: 0, width: 0.65, height: 1.5, depth: 0.65, primaryColor: 0x3b804a, blocksCamera: false },
    { id: 'rs_pl2', kind: 'plant', x: 5.9, y: 0, z: 5.0, rotY: 0, width: 0.65, height: 1.5, depth: 0.65, primaryColor: 0x3b804a, blocksCamera: false },
    // Back Kitchen
    { id: 'rs_k1', kind: 'kitchen_counter', x: -3.2, y: 0, z: -5.1, rotY: 0, width: 5.4, height: 0.98, depth: 0.9, primaryColor: 0xcbd5e1, accentColor: 0x475569 },
    { id: 'rs_k2', kind: 'cooler', x: 5.7, y: 0, z: -4.8, rotY: -Math.PI * 0.5, width: 1.6, height: 2.2, depth: 0.9, primaryColor: 0x64748b, accentColor: 0x94a3b8 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'commercial',
    subtype: 'restaurant',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs: [{ id: 'rs_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'wood' }],
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: -3.2, y: 3.3, z: 2.0, color: 0xffdeb0, intensity: 2.3, distance: 12 },
      { x: 3.2, y: 3.3, z: 1.8, color: 0xffdeb0, intensity: 2.3, distance: 12 },
      { x: -1.0, y: 3.3, z: -4.0, color: 0xf8fafc, intensity: 2.2, distance: 11 },
    ],
    ambientColor: 0xffeeda,
    wallColor: 0xeadfce,
    ceilingColor: 0xf5efe6,
    accentColor,
  };
}

function buildCafe(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -5.5;
  const maxX = 5.5;
  const minZ = -5.0;
  const maxZ = 5.0;
  const h = 3.5;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'cf', minX, maxX, minZ, maxZ, 0, h, 0xefe3d5, 1.7, 2.45, true, true);

  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 1.7, 2.45, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    { id: 'cf_bar', kind: 'espresso_bar', x: -1.6, y: 0, z: -3.4, rotY: 0, width: 4.2, height: 1.15, depth: 1.0, primaryColor: 0x5c3c28, accentColor: 0xd97706 },
    { id: 'cf_sofa', kind: 'sofa', x: 3.9, y: 0, z: -1.5, rotY: -Math.PI * 0.5, width: 2.3, height: 0.9, depth: 0.9, primaryColor: 0x9a4d32 },
    { id: 'cf_t1', kind: 'dining_table', x: -3.5, y: 0, z: 1.2, rotY: 0, width: 1.4, height: 0.8, depth: 1.1, primaryColor: 0x7c5338 },
    { id: 'cf_t2', kind: 'dining_table', x: 3.2, y: 0, z: 1.8, rotY: 0, width: 1.4, height: 0.8, depth: 1.1, primaryColor: 0x7c5338 },
    { id: 'cf_pl', kind: 'plant', x: -4.7, y: 0, z: -4.1, rotY: 0, width: 0.6, height: 1.45, depth: 0.6, primaryColor: 0x3b804a, blocksCamera: false },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'commercial',
    subtype: 'cafe',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs: [{ id: 'cf_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'wood' }],
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: -1.5, y: 3.15, z: -2.6, color: 0xffdfa8, intensity: 2.3, distance: 11 },
      { x: 1.5, y: 3.15, z: 1.8, color: 0xffe6bd, intensity: 2.2, distance: 11 },
    ],
    ambientColor: 0xfff0dc,
    wallColor: 0xefe3d5,
    ceilingColor: 0xf7efe5,
    accentColor,
  };
}

function buildMall(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -10.5;
  const maxX = 10.5;
  const minZ = -7.5;
  const maxZ = 7.5;
  const f2Y = 3.8;
  const roofY = 7.6;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'ml_f1', minX, maxX, minZ, maxZ, 0, f2Y, 0xe8e2d9, 2.5, 2.6, true, true);
  addPerimeterBox(walls, 'ml_f2', minX, maxX, minZ, maxZ, f2Y, roofY, 0xebe6de, 0, 2.6, true, true);

  // Mezzanine Floor 2 gallery surrounds a wide central atrium opening (x: -4.8..4.8, z: -3.2..3.6)
  // Plus Staircase on East side (x: 5.5..8.5, z: -3.5..3.0) rising from z=3.0 (y=0) to z=-3.5 (y=f2Y)
  const floorSlabs: InteriorFloorSlab[] = [
    { id: 'ml_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: f2Y, surface: 'marble' },
    { id: 'ml_fl2_n', floorNumber: 2, minX, maxX, minZ, maxZ: -3.2, y: f2Y, ceilingY: roofY, surface: 'tile' },
    { id: 'ml_fl2_s', floorNumber: 2, minX, maxX, minZ: 3.4, maxZ, y: f2Y, ceilingY: roofY, surface: 'tile' },
    { id: 'ml_fl2_w', floorNumber: 2, minX, maxX: -4.8, minZ: -3.2, maxZ: 3.4, y: f2Y, ceilingY: roofY, surface: 'tile' },
    { id: 'ml_fl2_e', floorNumber: 2, minX: 8.6, maxX, minZ: -3.2, maxZ: 3.4, y: f2Y, ceilingY: roofY, surface: 'tile' },
    { id: 'ml_fl2_mid_e', floorNumber: 2, minX: 4.8, maxX: 5.4, minZ: -3.2, maxZ: 3.4, y: f2Y, ceilingY: roofY, surface: 'tile' },
  ];

  // Atrium & stairwell glass railings on Floor 2
  walls.push(
    { id: 'ml_rail_n', minX: -4.8, maxX: 5.5, minY: f2Y, maxY: f2Y + 1.05, minZ: -3.3, maxZ: -3.14, color: 0x3b4d63, kind: 'railing', blocksCamera: false },
    { id: 'ml_rail_s', minX: -4.8, maxX: 5.5, minY: f2Y, maxY: f2Y + 1.05, minZ: 3.32, maxZ: 3.48, color: 0x3b4d63, kind: 'railing', blocksCamera: false },
    { id: 'ml_rail_w', minX: -4.88, maxX: -4.72, minY: f2Y, maxY: f2Y + 1.05, minZ: -3.2, maxZ: 3.4, color: 0x3b4d63, kind: 'railing', blocksCamera: false },
    { id: 'ml_rail_e', minX: 5.36, maxX: 5.52, minY: f2Y, maxY: f2Y + 1.05, minZ: -3.2, maxZ: 3.4, color: 0x3b4d63, kind: 'railing', blocksCamera: false },
  );

  // Boutique partitions on West & North with open shop doorways
  addWallWithDoorGap(walls, 'ml_shop_w', 'x', -6.0, minZ, 1.5, 0, f2Y, 0xddd6cc, 'partition', -2.2, 1.8, 2.5);

  const staircases: InteriorStaircase[] = [
    {
      id: 'ml_stairs',
      fromFloor: 1,
      toFloor: 2,
      minX: 5.5,
      maxX: 8.5,
      minZ: -3.2,
      maxZ: 3.4,
      yStart: 0,
      yEnd: f2Y,
      axis: 'z',
      direction: -1,
    },
  ];

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.5, 2.6, maxZ, 'glass', accentColor),
    {
      id: 'ml_shop_door',
      label: 'Boutique Door',
      hingeX: -6.0,
      y: 0,
      hingeZ: -3.1,
      closedYaw: Math.PI * 0.5,
      openAngle: Math.PI * 0.48,
      width: 1.78,
      height: 2.45,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x38bdf8,
      style: 'glass',
    },
    ...(buildingId === 'freedom_mall'
      ? [
          {
            id: 'ml_underground_mrt_door',
            label: 'Eskalator Mall Bawah Tanah & 7 MRT',
            hingeX: 1.8,
            y: 0,
            hingeZ: minZ + 0.08,
            closedYaw: 0,
            openAngle: Math.PI * 0.48,
            width: 1.75,
            height: 2.45,
            thickness: 0.08,
            isExitDoor: false,
            color: 0x10b981,
            style: 'glass' as const,
            undergroundTarget: {
              x: 3.9,
              y: -11.05,
              z: -6.9,
              yaw: 0,
            },
          },
          {
            id: 'ml_rooftop_door',
            label: 'Rooftop Sky Garden Door',
            hingeX: 6.3,
            y: f2Y,
            hingeZ: minZ + 0.08,
            closedYaw: 0,
            openAngle: Math.PI * 0.48,
            width: 1.4,
            height: 2.38,
            thickness: 0.08,
            isExitDoor: false,
            color: 0x0ea5e9,
            style: 'metal' as const,
            rooftopTarget: {
              rooftopId: 'roof_freedom_mall',
              x: 14.2,
              y: 11.72,
              z: -27.6,
              yaw: -Math.PI * 0.72,
            },
          },
        ]
      : []),
  ];

  const furniture: InteriorFurnitureProp[] = [
    // Floor 1 Concourse
    { id: 'ml_kiosk', kind: 'kiosk', x: 0, y: 0, z: -0.6, rotY: 0, width: 2.8, height: 2.2, depth: 2.2, primaryColor: accentColor, accentColor: 0xfef3c7 },
    { id: 'ml_sh1', kind: 'shelf_rack', x: -8.6, y: 0, z: -3.8, rotY: 0, width: 1.0, height: 1.8, depth: 3.2, primaryColor: 0x475569, accentColor: 0xf43f5e },
    { id: 'ml_sh2', kind: 'shelf_rack', x: -8.6, y: 0, z: 0.2, rotY: 0, width: 1.0, height: 1.8, depth: 2.8, primaryColor: 0x475569, accentColor: 0x38bdf8 },
    { id: 'ml_pl1', kind: 'plant', x: -4.2, y: 0, z: 4.5, rotY: 0, width: 0.75, height: 1.7, depth: 0.75, primaryColor: 0x3d824b, blocksCamera: false },
    { id: 'ml_pl2', kind: 'plant', x: 4.2, y: 0, z: 4.5, rotY: 0, width: 0.75, height: 1.7, depth: 0.75, primaryColor: 0x3d824b, blocksCamera: false },
    // Floor 2 Food Court & Gallery
    { id: 'ml_fc_bar', kind: 'espresso_bar', x: -1.5, y: f2Y, z: -6.3, rotY: 0, width: 4.5, height: 1.15, depth: 0.95, primaryColor: 0x7c2d12, accentColor: 0xf59e0b },
    { id: 'ml_fc_t1', kind: 'dining_table', x: -6.2, y: f2Y, z: -5.2, rotY: 0, width: 1.5, height: 0.82, depth: 1.2, primaryColor: 0x7c5338 },
    { id: 'ml_fc_t2', kind: 'dining_table', x: 3.2, y: f2Y, z: -5.2, rotY: 0, width: 1.5, height: 0.82, depth: 1.2, primaryColor: 0x7c5338 },
    { id: 'ml_f2_sofa', kind: 'sofa', x: -8.4, y: f2Y, z: 0.0, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x2f5a78 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'commercial',
    subtype: 'mall',
    floorsCount: 2,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: 0, y: 3.4, z: 2.0, color: 0xfff8ed, intensity: 2.6, distance: 16 },
      { x: -5.5, y: 3.4, z: -2.0, color: 0xfff8ed, intensity: 2.2, distance: 14 },
      { x: 0, y: f2Y + 3.4, z: -5.0, color: 0xfff5e4, intensity: 2.5, distance: 16 },
      { x: -7.0, y: f2Y + 3.4, z: 0, color: 0xfff5e4, intensity: 2.2, distance: 14 },
    ],
    ambientColor: 0xfef9f0,
    wallColor: 0xe8e2d9,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildOffice(
  buildingId: string,
  name: string,
  accentColor: number,
  floorsCount = 2,
): InteriorBlueprint {
  const minX = -7.0;
  const maxX = 7.0;
  const minZ = -6.0;
  const maxZ = 6.0;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const elevFloors: InteriorElevatorFloor[] = [];
  const furniture: InteriorFurnitureProp[] = [
    // Floor 1 Reception (shifted slightly West so East-North elevator corridor stays clear)
    { id: 'of_rec', kind: 'reception_desk', x: -2.2, y: 0, z: -3.0, rotY: 0, width: 3.2, height: 1.08, depth: 0.95, primaryColor: 0x2c4863, accentColor: 0xf1f5f9 },
    { id: 'of_sofa', kind: 'sofa', x: -5.2, y: 0, z: 1.5, rotY: Math.PI * 0.5, width: 2.5, height: 0.9, depth: 0.95, primaryColor: 0x334155 },
    { id: 'of_desk1', kind: 'desk', x: -4.8, y: 0, z: -4.6, rotY: 0, width: 1.7, height: 0.82, depth: 0.85, primaryColor: 0x7c583c },
    { id: 'of_pl1', kind: 'plant', x: -5.8, y: 0, z: 5.0, rotY: 0, width: 0.65, height: 1.5, depth: 0.65, primaryColor: 0x3d824b, blocksCamera: false },
  ];
  const lights: InteriorLightSpec[] = [
    { x: 0, y: 3.25, z: 0.5, color: 0xf8fafc, intensity: 2.4, distance: 14 },
  ];
  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.0, 2.5, maxZ, 'glass', accentColor),
  ];

  for (let f = 1; f <= floorsCount; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    elevFloors.push({
      floorNumber: f,
      y: fy,
      label:
        f === 1
          ? 'Floor 1 · Lobby Reception'
          : f === floorsCount
            ? `Floor ${f} · Executive Suite`
            : `Floor ${f} · Office Floor`,
      exitX: 2.2,
      exitZ: -2.4,
      exitYaw: Math.PI,
    });

    addPerimeterBox(walls, `of_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0xdce2e8, f === 1 ? 2.0 : 0, 2.5, true, true);

    // Office Elevator Shaft Enclosure (x = 1.05..3.35, z = -5.65..-3.55)
    walls.push(
      { id: `of_elev_w_${f}`, minX: 1.05, maxX: 1.22, minY: fy, maxY: ceilY, minZ: -5.65, maxZ: -3.55, color: 0x334155, kind: 'wall', blocksCamera: true },
      { id: `of_elev_e_${f}`, minX: 3.18, maxX: 3.35, minY: fy, maxY: ceilY, minZ: -5.65, maxZ: -3.55, color: 0x334155, kind: 'wall', blocksCamera: true },
      { id: `of_elev_b_${f}`, minX: 1.05, maxX: 3.35, minY: fy, maxY: ceilY, minZ: -5.65, maxZ: -5.42, color: 0x1e293b, kind: 'wall', blocksCamera: true },
    );

    if (f === 1) {
      floorSlabs.push({ id: 'of_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: ceilY, surface: 'tile' });
    } else {
      floorSlabs.push(
        { id: `of_fl${f}_w`, floorNumber: f, minX, maxX: 1.05, minZ, maxZ, y: fy, ceilingY: ceilY, surface: 'carpet' },
        { id: `of_fl${f}_ms`, floorNumber: f, minX: 1.05, maxX: 4.1, minZ: -3.55, maxZ, y: fy, ceilingY: ceilY, surface: 'carpet' },
        { id: `of_fl${f}_mne`, floorNumber: f, minX: 3.35, maxX: 4.1, minZ, maxZ: -3.55, y: fy, ceilingY: ceilY, surface: 'carpet' },
        { id: `of_fl${f}_n`, floorNumber: f, minX: 4.1, maxX, minZ, maxZ: -3.0, y: fy, ceilingY: ceilY, surface: 'carpet' },
        { id: `of_fl${f}_s`, floorNumber: f, minX: 4.1, maxX, minZ: 3.0, maxZ, y: fy, ceilingY: ceilY, surface: 'carpet' },
      );
      walls.push(
        { id: `of_rail_w_${f}`, minX: 3.98, maxX: 4.14, minY: fy, maxY: fy + 1.05, minZ: -3.0, maxZ: 3.0, color: 0x334155, kind: 'railing', blocksCamera: false },
        { id: `of_rail_s_${f}`, minX: 4.1, maxX, minY: fy, maxY: fy + 1.05, minZ: 2.92, maxZ: 3.08, color: 0x334155, kind: 'railing', blocksCamera: false },
      );
      if (f === 2) {
        addWallWithDoorGap(walls, 'of_conf_e', 'x', -1.0, minZ, -0.5, fy, ceilY, 0x94a3b8, 'glass', -3.0, 1.35, fy + 2.4);
        addWallWithDoorGap(walls, 'of_conf_s', 'z', -0.5, minX, -1.0, fy, ceilY, 0x94a3b8, 'glass');
        doors.push({
          id: 'of_conf_door',
          label: 'Conference Room Door',
          hingeX: -1.0,
          y: fy,
          hingeZ: -3.67,
          closedYaw: Math.PI * 0.5,
          openAngle: Math.PI * 0.48,
          width: 1.34,
          height: 2.38,
          thickness: 0.08,
          isExitDoor: false,
          color: 0x38bdf8,
          style: 'glass',
        });
        furniture.push(
          { id: 'of_conf', kind: 'conference_table', x: -4.1, y: fy, z: -3.3, rotY: 0, width: 3.4, height: 0.82, depth: 1.55, primaryColor: 0x5c3e2a },
          { id: 'of_ws1', kind: 'desk', x: -4.4, y: fy, z: 2.8, rotY: Math.PI, width: 1.8, height: 0.82, depth: 0.85, primaryColor: 0xe2e8f0 },
          { id: 'of_ws2', kind: 'desk', x: 0.6, y: fy, z: 2.8, rotY: Math.PI, width: 1.8, height: 0.82, depth: 0.85, primaryColor: 0xe2e8f0 },
        );
      } else {
        furniture.push(
          { id: `of_f${f}_d1`, kind: 'desk', x: -4.4, y: fy, z: -3.3, rotY: 0, width: 2.1, height: 0.82, depth: 0.9, primaryColor: 0x475569 },
          { id: `of_f${f}_d2`, kind: 'desk', x: -4.4, y: fy, z: 2.8, rotY: Math.PI, width: 2.0, height: 0.82, depth: 0.85, primaryColor: 0xe2e8f0 },
          { id: `of_f${f}_sf`, kind: 'sofa', x: 0.4, y: fy, z: 2.6, rotY: Math.PI, width: 2.4, height: 0.88, depth: 0.9, primaryColor: 0x334155 },
        );
      }
      lights.push(
        { x: -3.5, y: fy + 3.25, z: -3.0, color: 0xf8fafc, intensity: 2.3, distance: 13 },
        { x: 1.0, y: fy + 3.25, z: 2.0, color: 0xf8fafc, intensity: 2.3, distance: 13 },
      );
    }

    if (f < floorsCount) {
      staircases.push({
        id: f === 1 ? 'of_st' : `of_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.2,
        maxX: 6.7,
        minZ: -3.0,
        maxZ: 3.0,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  if (buildingId === 'civic_office_east') {
    doors.push({
      id: 'of_rooftop_door',
      label: 'Rooftop Garden Terrace Door',
      hingeX: 4.75,
      y: FLOOR_H,
      hingeZ: minZ + 0.08,
      closedYaw: 0,
      openAngle: Math.PI * 0.48,
      width: 1.35,
      height: 2.35,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x0ea5e9,
      style: 'metal',
      rooftopTarget: {
        rooftopId: 'roof_civic_office',
        x: -15.0,
        y: 24.22,
        z: -27.8,
        yaw: Math.PI,
      },
    });
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'office',
    floorsCount,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'office_elev',
        x: 2.2,
        z: -4.6,
        width: 2.1,
        depth: 2.0,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf4f8fc,
    wallColor: 0xdce2e8,
    ceilingColor: 0xf1f5f9,
    accentColor,
  };
}

const TOWER_ROOFTOP_TARGETS: Record<string, NonNullable<InteriorDoorSpec['rooftopTarget']>> = {
  freedom_tower: { rooftopId: 'roof_freedom_tower', x: -20.8, y: 76.22, z: -27.4, yaw: Math.PI * 0.75 },
  c2_emerald_tower: { rooftopId: 'roof_emerald_tower', x: 304.8, y: 44.22, z: -27.4, yaw: Math.PI * 0.75 },
  c3_aero_observatory: { rooftopId: 'roof_aero_observatory', x: -21.0, y: 48.22, z: -289.4, yaw: Math.PI * 0.75 },
  c4_golden_spire: { rooftopId: 'roof_golden_spire', x: -21.0, y: 46.22, z: 276.6, yaw: Math.PI * 0.75 },
  c5_menara_garuda: { rooftopId: 'roof_menara_garuda', x: -305.2, y: 36.22, z: 15.1, yaw: Math.PI * 0.75 },
  c5_menara_merdeka: { rooftopId: 'roof_menara_merdeka', x: -305.2, y: 38.22, z: -68.9, yaw: Math.PI * 0.75 },
  c6_menara_mataram: { rooftopId: 'roof_menara_mataram', x: 304.8, y: 30.22, z: -246.9, yaw: Math.PI * 0.75 },
  c7_sanur_tower: { rooftopId: 'roof_sanur_tower', x: 304.8, y: 28.22, z: 235.1, yaw: Math.PI * 0.75 },
  c8_menara_bundo: { rooftopId: 'roof_menara_bundo', x: -21.2, y: 30.22, z: 495.1, yaw: Math.PI * 0.75 },
};

function buildMultiStoryTower(
  buildingId: string,
  name: string,
  accentColor: number,
  floorsCount = 22,
): InteriorBlueprint {
  const minX = -9.5;
  const maxX = 9.5;
  const minZ = -8.0;
  const maxZ = 8.0;
  const FLOOR_H = 3.6;
  const FLOORS = floorsCount;

  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.2, 2.6, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [];

  const elevFloors = [];
  const floorSubtitle = (f: number): string => {
    if (f === 1) return 'Floor 1 · Grand Lobby';
    if (f === 2) return 'Floor 2 · Welcome Lounge';
    if (f === FLOORS) return `Floor ${f} · Rooftop`;
    if (f === FLOORS - 1) return `Floor ${f} · Executive Penthouse`;
    if (FLOORS >= 20) {
      if (f === 9) return 'Floor 9 · Engineering Bay';
      if (f >= 14 && f <= 16) return `Floor ${f} · Sky Lounge`;
      if (f === 17) return 'Floor 17 · Tech Systems';
      if (f >= 18 && f <= 20) return `Floor ${f} · Observation Deck`;
    } else if (FLOORS >= 8) {
      if (f === Math.floor(FLOORS * 0.5)) return `Floor ${f} · Sky Lounge`;
      if (f === FLOORS - 2) return `Floor ${f} · Observation Gallery`;
    }
    return `Floor ${f} · Tower Suites`;
  };

  for (let f = 1; f <= FLOORS; f++) {
    const y0 = Number(((f - 1) * FLOOR_H).toFixed(2));
    const y1 = Number((y0 + FLOOR_H).toFixed(2));
    const isRooftop = f === FLOORS;
    elevFloors.push({
      floorNumber: f,
      y: y0,
      label: floorSubtitle(f),
      exitX: -1.8,
      exitZ: -3.7,
      exitYaw: Math.PI,
    });

    const surface: InteriorFloorSlab['surface'] =
      f === 1 ? 'marble' : f === 9 || f === 17 || isRooftop ? 'concrete' : f >= FLOORS - 3 ? 'wood' : 'carpet';

    if (f === 1) {
      floorSlabs.push({
        id: `ct_fl_${f}`,
        floorNumber: f,
        minX,
        maxX,
        minZ,
        maxZ,
        y: y0,
        ceilingY: y1,
        surface,
      });
    } else {
      const ceil = isRooftop ? y0 + 10.5 : y1;
      floorSlabs.push(
        { id: `ct_fl_${f}_w`, floorNumber: f, minX, maxX: -3.25, minZ, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `ct_fl_${f}_ms`, floorNumber: f, minX: -3.25, maxX: 4.5, minZ: -4.75, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `ct_fl_${f}_mne`, floorNumber: f, minX: -0.35, maxX: 4.5, minZ, maxZ: -4.75, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `ct_fl_${f}_sn`, floorNumber: f, minX: 4.5, maxX: maxX, minZ, maxZ: -4.2, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `ct_fl_${f}_ss`, floorNumber: f, minX: 4.5, maxX: maxX, minZ: 4.2, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
      );
    }

    if (isRooftop) {
      const railColor = 0x38bdf8;
      walls.push(
        { id: 'ct_roof_n', minX, maxX, minY: y0, maxY: y0 + 1.25, minZ: minZ - 0.12, maxZ: minZ + 0.14, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'ct_roof_s', minX, maxX, minY: y0, maxY: y0 + 1.25, minZ: maxZ - 0.14, maxZ: maxZ + 0.12, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'ct_roof_w', minX: minX - 0.12, maxX: minX + 0.14, minY: y0, maxY: y0 + 1.25, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'ct_roof_e', minX: maxX - 0.14, maxX: maxX + 0.12, minY: y0, maxY: y0 + 1.25, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
      );
      const rooftopTarget = TOWER_ROOFTOP_TARGETS[buildingId];
      if (rooftopTarget) {
        doors.push({
          id: 'ct_rooftop_door',
          label: `${name} Skydeck Door`,
          hingeX: -7.1,
          y: y0,
          hingeZ: minZ + 0.1,
          closedYaw: 0,
          openAngle: Math.PI * 0.48,
          width: 1.4,
          height: 2.38,
          thickness: 0.08,
          isExitDoor: false,
          color: 0x0ea5e9,
          style: 'metal',
          rooftopTarget,
        });
      }
    } else {
      const wallCol = f % 2 === 0 ? 0xdbe3eb : 0xe2e8f0;
      addPerimeterBox(walls, `ct_f${f}`, minX, maxX, minZ, maxZ, y0, y1, wallCol, f === 1 ? 2.2 : 0, 2.6, true, true);
    }

    const shaftWallH = isRooftop ? 2.9 : FLOOR_H;
    walls.push(
      { id: `ct_elev_w_${f}`, minX: -3.28, maxX: -3.1, minY: y0, maxY: y0 + shaftWallH, minZ: -7.5, maxZ: -4.8, color: 0x334155, kind: 'wall', blocksCamera: true },
      { id: `ct_elev_e_${f}`, minX: -0.5, maxX: -0.32, minY: y0, maxY: y0 + shaftWallH, minZ: -7.5, maxZ: -4.8, color: 0x334155, kind: 'wall', blocksCamera: true },
      { id: `ct_elev_b_${f}`, minX: -3.28, maxX: -0.32, minY: y0, maxY: y0 + shaftWallH, minZ: -7.5, maxZ: -7.25, color: 0x1e293b, kind: 'wall', blocksCamera: true },
    );

    if (f >= 2) {
      walls.push(
        { id: `ct_st_rail_w_${f}`, minX: 4.42, maxX: 4.58, minY: y0, maxY: y0 + 1.08, minZ: -4.2, maxZ: 4.2, color: 0x334155, kind: 'railing', blocksCamera: false },
        { id: `ct_st_rail_n_${f}`, minX: 4.5, maxX: 9.45, minY: y0, maxY: y0 + 1.08, minZ: -4.28, maxZ: -4.12, color: 0x334155, kind: 'railing', blocksCamera: false },
      );
    }

    if (f < FLOORS) {
      const midY = y0 + FLOOR_H * 0.5;
      staircases.push(
        {
          id: `ct_st_${f}_a`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 4.65,
          maxX: 6.75,
          minZ: -1.8,
          maxZ: 4.0,
          yStart: y0,
          yEnd: midY,
          axis: 'z',
          direction: -1,
          isSwitchback: true,
          midLanding: {
            minX: 4.55,
            maxX: 9.35,
            minZ: -4.12,
            maxZ: -1.8,
            y: midY,
          },
        },
        {
          id: `ct_st_${f}_b`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 7.05,
          maxX: 9.25,
          minZ: -1.8,
          maxZ: 4.0,
          yStart: midY,
          yEnd: y1,
          axis: 'z',
          direction: 1,
          isSwitchback: true,
        },
      );
      walls.push({
        id: `ct_st_mid_rail_${f}`,
        minX: 6.84,
        maxX: 6.96,
        minY: y0,
        maxY: y1,
        minZ: -1.8,
        maxZ: 3.9,
        color: 0x475569,
        kind: 'railing',
        blocksCamera: false,
      });
    }

    if (f === 1) {
      furniture.push(
        { id: 'ct_rec_desk', kind: 'reception_desk', x: -6.2, y: y0, z: -2.4, rotY: 0, width: 3.8, height: 1.12, depth: 1.0, primaryColor: 0x1e293b, accentColor: 0xf59e0b },
        { id: 'ct_lobby_sofa', kind: 'sofa', x: -6.8, y: y0, z: 2.6, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x315f80 },
        { id: 'ct_lobby_pl1', kind: 'plant', x: -7.6, y: y0, z: 6.2, rotY: 0, width: 0.75, height: 1.75, depth: 0.75, primaryColor: 0x3b804a, blocksCamera: false },
        { id: 'ct_lobby_pl2', kind: 'plant', x: 3.2, y: y0, z: 6.2, rotY: 0, width: 0.75, height: 1.75, depth: 0.75, primaryColor: 0x3b804a, blocksCamera: false },
      );
    } else if (isRooftop) {
      furniture.push(
        { id: 'ct_roof_bar', kind: 'espresso_bar', x: -6.4, y: y0, z: -3.2, rotY: Math.PI * 0.5, width: 3.6, height: 1.12, depth: 0.95, primaryColor: 0x1e293b, accentColor: 0x38bdf8 },
        { id: 'ct_roof_sofa1', kind: 'sofa', x: -5.8, y: y0, z: 3.6, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x0f766e },
        { id: 'ct_roof_sofa2', kind: 'sofa', x: 1.2, y: y0, z: 4.8, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x315f80 },
        { id: 'ct_roof_table', kind: 'coffee_table', x: 1.2, y: y0, z: 3.1, rotY: 0, width: 1.4, height: 0.45, depth: 0.8, primaryColor: 0x475569 },
        { id: 'ct_roof_pl1', kind: 'plant', x: -8.1, y: y0, z: -6.4, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x3b804a, blocksCamera: false },
        { id: 'ct_roof_pl2', kind: 'plant', x: 8.1, y: y0, z: 6.4, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x3b804a, blocksCamera: false },
      );
    } else if (f === 9 || f === 17) {
      furniture.push(
        { id: `ct_mach_${f}`, kind: 'machinery', x: -6.8, y: y0, z: -2.0, rotY: 0, width: 2.4, height: 2.2, depth: 3.6, primaryColor: 0x334155, accentColor: 0xf59e0b },
        { id: `ct_wb_${f}`, kind: 'workbench', x: -6.4, y: y0, z: 3.8, rotY: 0, width: 2.6, height: 0.95, depth: 0.9, primaryColor: 0x475569 },
        { id: `ct_ed_${f}`, kind: 'desk', x: 1.2, y: y0, z: 4.5, rotY: Math.PI, width: 1.8, height: 0.82, depth: 0.85, primaryColor: 0x64748b },
      );
    } else if ((FLOORS >= 20 && f >= 14 && f <= 16) || (FLOORS < 20 && f === Math.floor(FLOORS * 0.5))) {
      furniture.push(
        { id: `ct_lounge_s_${f}`, kind: 'sofa', x: -6.8, y: y0, z: 1.8, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x7c2d12 },
        { id: `ct_lounge_t_${f}`, kind: 'coffee_table', x: -5.0, y: y0, z: 1.8, rotY: 0, width: 1.2, height: 0.45, depth: 0.75, primaryColor: 0x5c3e2a },
        { id: `ct_lounge_d_${f}`, kind: 'dining_table', x: 1.2, y: y0, z: 4.2, rotY: 0, width: 1.8, height: 0.82, depth: 1.2, primaryColor: 0x6f4a32 },
        { id: `ct_lounge_p_${f}`, kind: 'plant', x: -7.8, y: y0, z: -6.0, rotY: 0, width: 0.7, height: 1.6, depth: 0.7, primaryColor: 0x3b804a, blocksCamera: false },
      );
    } else if (f === FLOORS - 1) {
      furniture.push(
        { id: `ct_ceo_${f}`, kind: 'desk', x: -6.4, y: y0, z: -3.2, rotY: 0, width: 2.4, height: 0.86, depth: 1.0, primaryColor: 0x4f3524 },
        { id: `ct_board_${f}`, kind: 'conference_table', x: 0.6, y: y0, z: 2.2, rotY: 0, width: 3.6, height: 0.84, depth: 1.5, primaryColor: 0x5c3c28 },
        { id: `ct_exec_s_${f}`, kind: 'sofa', x: -6.4, y: y0, z: 3.8, rotY: Math.PI * 0.5, width: 2.5, height: 0.9, depth: 0.95, primaryColor: 0x1e3a5f },
      );
    } else {
      furniture.push(
        { id: `ct_d1_${f}`, kind: 'desk', x: -6.4, y: y0, z: -3.6, rotY: 0, width: 2.0, height: 0.82, depth: 0.9, primaryColor: f % 2 === 0 ? 0x475569 : 0x6f4b32 },
        { id: `ct_d2_${f}`, kind: 'desk', x: -6.4, y: y0, z: 2.4, rotY: Math.PI, width: 2.0, height: 0.82, depth: 0.9, primaryColor: f % 2 === 0 ? 0x475569 : 0x6f4b32 },
        { id: `ct_sf_${f}`, kind: 'sofa', x: 0.6, y: y0, z: 4.8, rotY: Math.PI, width: 2.4, height: 0.88, depth: 0.92, primaryColor: 0x334155 },
      );
    }

    if (!isRooftop) {
      lights.push(
        { x: -3.8, y: y0 + 3.25, z: -0.5, color: f >= FLOORS - 4 ? 0xffe8c2 : 0xf8fafc, intensity: 2.5, distance: 16 },
        { x: 2.4, y: y0 + 3.25, z: 2.2, color: 0xf8fafc, intensity: 2.3, distance: 15 },
      );
    } else {
      lights.push({ x: -1.8, y: y0 + 2.6, z: -3.5, color: 0x38bdf8, intensity: 2.4, distance: 18 });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name: name || 'CITY TOWER',
    category: 'business',
    subtype: 'corporate',
    floorsCount: FLOORS,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.2, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'city_tower_elev',
        x: -1.8,
        z: -6.0,
        width: 2.5,
        depth: 2.2,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf7f9fc,
    wallColor: 0xd8e0e8,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

const BURJ_MEGALL_BUILDINGS = new Set(['burj_nusantara']);
const TAIPEI_101_BUILDINGS = new Set(['taipei_101']);
const PETRONAS_BUILDINGS = new Set(['petronas_twin_towers']);
const BOROBUDUR_BUILDINGS = new Set(['candi_borobudur']);

function buildBurjMegatallInterior(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -11.5;
  const maxX = 11.5;
  const minZ = -9.5;
  const maxZ = 9.5;
  const FLOOR_H = 4.0;
  const FLOORS = 38;

  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.8, 3.0, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [];
  const elevFloors: InteriorElevatorFloor[] = [];

  const floorSubtitle = (f: number): string => {
    if (f === 1) return 'Floor 1 · Armani Grand Lobby';
    if (f === 2) return 'Floor 2 · Royal Concierge Mezzanine';
    if (f === 10) return 'Floor 10 · Armani Sky Lounge';
    if (f === 20) return 'Floor 20 · At.mosphere Fine Dining';
    if (f === 21) return 'Floor 21 · Tuned Mass Damper Bay';
    if (f >= 22 && f <= 34) return `Floor ${f} · Royal Sky Residences`;
    if (f === 35 || f === 36) return `Floor ${f} · At The Top 360° Observatory`;
    if (f === 37) return 'Floor 37 · Royal Sky Penthouse';
    if (f === FLOORS) return `Floor ${f} · Summit Skydeck (152m)`;
    return `Floor ${f} · Corporate & Hotel Suites`;
  };

  for (let f = 1; f <= FLOORS; f++) {
    const y0 = Number(((f - 1) * FLOOR_H).toFixed(2));
    const y1 = Number((y0 + FLOOR_H).toFixed(2));
    const isRooftop = f === FLOORS;
    const isObservatory = f === 35 || f === 36;

    elevFloors.push({
      floorNumber: f,
      y: y0,
      label: floorSubtitle(f),
      exitX: -2.0,
      exitZ: -4.6,
      exitYaw: Math.PI,
    });

    const surface: InteriorFloorSlab['surface'] =
      f === 1 || f === 20 || isObservatory
        ? 'marble'
        : f === 21 || isRooftop
          ? 'concrete'
          : f >= 22
            ? 'wood'
            : 'carpet';

    if (f === 1) {
      floorSlabs.push({
        id: `bn_fl_${f}`,
        floorNumber: f,
        minX,
        maxX,
        minZ,
        maxZ,
        y: y0,
        ceilingY: y1,
        surface,
      });
    } else {
      const ceil = isRooftop ? y0 + 11.5 : y1;
      floorSlabs.push(
        { id: `bn_fl_${f}_w`, floorNumber: f, minX, maxX: -3.55, minZ, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `bn_fl_${f}_cs`, floorNumber: f, minX: -3.55, maxX: 5.5, minZ: -5.95, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `bn_fl_${f}_cne`, floorNumber: f, minX: -0.45, maxX: 5.5, minZ, maxZ: -5.95, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `bn_fl_${f}_sn`, floorNumber: f, minX: 5.5, maxX, minZ, maxZ: -4.8, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `bn_fl_${f}_ss`, floorNumber: f, minX: 5.5, maxX, minZ: 4.8, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
      );
    }

    if (isRooftop) {
      const railColor = 0x38bdf8;
      walls.push(
        { id: 'bn_roof_n', minX, maxX, minY: y0, maxY: y0 + 1.32, minZ: minZ - 0.12, maxZ: minZ + 0.14, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'bn_roof_s', minX, maxX, minY: y0, maxY: y0 + 1.32, minZ: maxZ - 0.14, maxZ: maxZ + 0.12, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'bn_roof_w', minX: minX - 0.12, maxX: minX + 0.14, minY: y0, maxY: y0 + 1.32, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'bn_roof_e', minX: maxX - 0.14, maxX: maxX + 0.12, minY: y0, maxY: y0 + 1.32, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
      );
      doors.push({
        id: 'ct_rooftop_door',
        label: 'Burj Nusantara Outdoor Summit Skydeck (152m)',
        hingeX: -8.6,
        y: y0,
        hingeZ: minZ + 0.1,
        closedYaw: 0,
        openAngle: Math.PI * 0.48,
        width: 1.5,
        height: 2.5,
        thickness: 0.08,
        isExitDoor: false,
        color: 0x38bdf8,
        style: 'metal',
        rooftopTarget: {
          rooftopId: 'roof_burj_nusantara',
          x: 25.2,
          y: 152.22,
          z: -66.8,
          yaw: Math.PI,
        },
      });
    } else if (isObservatory) {
      addWallWithDoorGap(walls, `bn_f${f}_obs_s`, 'z', maxZ, minX, maxX, y0, y1, 0x93c5fd, 'glass');
      addWallWithDoorGap(walls, `bn_f${f}_obs_n`, 'z', minZ, minX, maxX, y0, y1, 0x93c5fd, 'glass');
      addWallWithDoorGap(walls, `bn_f${f}_obs_w`, 'x', minX, minZ, maxZ, y0, y1, 0x93c5fd, 'glass');
      addWallWithDoorGap(walls, `bn_f${f}_obs_e`, 'x', maxX, minZ, maxZ, y0, y1, 0x93c5fd, 'glass');
    } else {
      const wallCol = f === 1 || f === 20 ? 0xe7dfd3 : f % 2 === 0 ? 0xdbe5ef : 0xe4ebf2;
      addPerimeterBox(walls, `bn_f${f}`, minX, maxX, minZ, maxZ, y0, y1, wallCol, f === 1 ? 2.8 : 0, 3.0, true, true);
    }

    const shaftWallH = isRooftop ? 3.2 : FLOOR_H;
    walls.push(
      { id: `bn_elev_w_${f}`, minX: -3.58, maxX: -3.4, minY: y0, maxY: y0 + shaftWallH, minZ: -8.65, maxZ: -5.95, color: 0x1e293b, kind: 'wall', blocksCamera: true },
      { id: `bn_elev_e_${f}`, minX: -0.6, maxX: -0.42, minY: y0, maxY: y0 + shaftWallH, minZ: -8.65, maxZ: -5.95, color: 0x1e293b, kind: 'wall', blocksCamera: true },
      { id: `bn_elev_b_${f}`, minX: -3.58, maxX: -0.42, minY: y0, maxY: y0 + shaftWallH, minZ: -8.65, maxZ: -8.38, color: 0x0f172a, kind: 'wall', blocksCamera: true },
    );

    if (f >= 2) {
      walls.push(
        { id: `bn_st_rail_w_${f}`, minX: 5.42, maxX: 5.58, minY: y0, maxY: y0 + 1.12, minZ: -4.8, maxZ: 4.8, color: 0x334155, kind: 'railing', blocksCamera: false },
        { id: `bn_st_rail_n_${f}`, minX: 5.5, maxX: 11.45, minY: y0, maxY: y0 + 1.12, minZ: -4.88, maxZ: -4.72, color: 0x334155, kind: 'railing', blocksCamera: false },
      );
    }

    if (f < FLOORS) {
      const midY = y0 + FLOOR_H * 0.5;
      staircases.push(
        {
          id: `bn_st_${f}_a`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 5.7,
          maxX: 8.15,
          minZ: -2.2,
          maxZ: 4.5,
          yStart: y0,
          yEnd: midY,
          axis: 'z',
          direction: -1,
          isSwitchback: true,
          midLanding: {
            minX: 5.55,
            maxX: 11.3,
            minZ: -4.72,
            maxZ: -2.2,
            y: midY,
          },
        },
        {
          id: `bn_st_${f}_b`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 8.5,
          maxX: 11.2,
          minZ: -2.2,
          maxZ: 4.5,
          yStart: midY,
          yEnd: y1,
          axis: 'z',
          direction: 1,
          isSwitchback: true,
        },
      );
      walls.push({
        id: `bn_st_mid_rail_${f}`,
        minX: 8.27,
        maxX: 8.39,
        minY: y0,
        maxY: y1,
        minZ: -2.2,
        maxZ: 4.4,
        color: 0x475569,
        kind: 'railing',
        blocksCamera: false,
      });
    }

    if (f === 1) {
      furniture.push(
        { id: 'bn_rec_desk', kind: 'reception_desk', x: -7.4, y: y0, z: -2.6, rotY: 0, width: 4.4, height: 1.15, depth: 1.08, primaryColor: 0x0f172a, accentColor: 0xf59e0b },
        { id: 'bn_lobby_sofa1', kind: 'sofa', x: -8.0, y: y0, z: 3.4, rotY: Math.PI * 0.5, width: 3.0, height: 0.92, depth: 0.98, primaryColor: 0x1e3a5f },
        { id: 'bn_lobby_sofa2', kind: 'sofa', x: 1.8, y: y0, z: 3.4, rotY: -Math.PI * 0.5, width: 3.0, height: 0.92, depth: 0.98, primaryColor: 0x1e3a5f },
        { id: 'bn_lobby_tbl', kind: 'coffee_table', x: -3.0, y: y0, z: 3.4, rotY: 0, width: 1.8, height: 0.46, depth: 1.0, primaryColor: 0x7c583c },
        { id: 'bn_lobby_disp', kind: 'display_case', x: 2.2, y: y0, z: -4.2, rotY: 0, width: 2.4, height: 1.8, depth: 0.9, primaryColor: 0x1e293b, accentColor: 0x38bdf8 },
        { id: 'bn_lobby_pl1', kind: 'plant', x: -9.8, y: y0, z: 7.4, rotY: 0, width: 0.85, height: 1.95, depth: 0.85, primaryColor: 0x2f7a44, blocksCamera: false },
        { id: 'bn_lobby_pl2', kind: 'plant', x: 4.0, y: y0, z: 7.4, rotY: 0, width: 0.85, height: 1.95, depth: 0.85, primaryColor: 0x2f7a44, blocksCamera: false },
      );
    } else if (isRooftop) {
      furniture.push(
        { id: 'bn_roof_bar', kind: 'espresso_bar', x: -7.8, y: y0, z: -3.2, rotY: Math.PI * 0.5, width: 4.0, height: 1.12, depth: 1.0, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: 'bn_roof_sofa1', kind: 'sofa', x: -7.2, y: y0, z: 4.5, rotY: Math.PI * 0.5, width: 2.8, height: 0.9, depth: 0.96, primaryColor: 0x0f766e },
        { id: 'bn_roof_sofa2', kind: 'sofa', x: 1.5, y: y0, z: 5.8, rotY: Math.PI, width: 2.8, height: 0.9, depth: 0.96, primaryColor: 0x1e3a5f },
        { id: 'bn_roof_tbl', kind: 'coffee_table', x: 1.5, y: y0, z: 3.8, rotY: 0, width: 1.6, height: 0.45, depth: 0.9, primaryColor: 0x475569 },
        { id: 'bn_roof_pl1', kind: 'plant', x: -9.8, y: y0, z: -7.6, rotY: 0, width: 0.8, height: 1.8, depth: 0.8, primaryColor: 0x2f7a44, blocksCamera: false },
        { id: 'bn_roof_pl2', kind: 'plant', x: 9.8, y: y0, z: 7.6, rotY: 0, width: 0.8, height: 1.8, depth: 0.8, primaryColor: 0x2f7a44, blocksCamera: false },
      );
    } else if (isObservatory) {
      furniture.push(
        { id: `bn_obs_disp_${f}`, kind: 'display_case', x: -8.2, y: y0, z: -4.8, rotY: 0, width: 2.4, height: 1.65, depth: 0.85, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: `bn_obs_bar_${f}`, kind: 'espresso_bar', x: 2.0, y: y0, z: -6.8, rotY: 0, width: 3.0, height: 1.08, depth: 0.9, primaryColor: 0x1e293b, accentColor: 0xf59e0b },
        { id: `bn_obs_sf1_${f}`, kind: 'sofa', x: -7.8, y: y0, z: 4.5, rotY: Math.PI * 0.5, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x1e3a5f },
        { id: `bn_obs_sf2_${f}`, kind: 'sofa', x: 1.4, y: y0, z: 5.8, rotY: Math.PI, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x0f766e },
        { id: `bn_obs_pl_${f}`, kind: 'plant', x: -9.8, y: y0, z: 7.6, rotY: 0, width: 0.78, height: 1.75, depth: 0.78, primaryColor: 0x3b804a, blocksCamera: false },
      );
    } else if (f === 20) {
      furniture.push(
        { id: 'bn_dine_bar', kind: 'espresso_bar', x: -8.2, y: y0, z: -3.5, rotY: Math.PI * 0.5, width: 3.8, height: 1.1, depth: 0.98, primaryColor: 0x3b2416, accentColor: 0xf59e0b },
        { id: 'bn_dine_t1', kind: 'dining_table', x: -6.5, y: y0, z: 4.2, rotY: 0, width: 2.0, height: 0.82, depth: 1.25, primaryColor: 0x5c3e2a },
        { id: 'bn_dine_t2', kind: 'dining_table', x: 1.4, y: y0, z: 2.5, rotY: 0, width: 2.0, height: 0.82, depth: 1.25, primaryColor: 0x5c3e2a },
        { id: 'bn_dine_t3', kind: 'dining_table', x: 1.4, y: y0, z: 6.2, rotY: 0, width: 2.0, height: 0.82, depth: 1.25, primaryColor: 0x5c3e2a },
        { id: 'bn_dine_pl', kind: 'plant', x: -9.8, y: y0, z: 7.6, rotY: 0, width: 0.78, height: 1.75, depth: 0.78, primaryColor: 0x3b804a, blocksCamera: false },
      );
    } else if (f === 21) {
      furniture.push(
        { id: 'bn_tmd_mach', kind: 'machinery', x: -7.8, y: y0, z: -2.0, rotY: 0, width: 2.8, height: 2.4, depth: 4.0, primaryColor: 0x334155, accentColor: 0xf59e0b },
        { id: 'bn_tmd_wb', kind: 'workbench', x: -7.5, y: y0, z: 4.5, rotY: 0, width: 2.8, height: 0.96, depth: 0.95, primaryColor: 0x475569 },
        { id: 'bn_tmd_desk', kind: 'desk', x: 1.6, y: y0, z: 4.8, rotY: Math.PI, width: 2.0, height: 0.84, depth: 0.9, primaryColor: 0x64748b },
      );
    } else if (f === 10 || f === 34 || f === 37) {
      furniture.push(
        { id: `bn_vip_conf_${f}`, kind: 'conference_table', x: 1.2, y: y0, z: 2.6, rotY: 0, width: 3.8, height: 0.84, depth: 1.55, primaryColor: 0x4f3524 },
        { id: `bn_vip_desk_${f}`, kind: 'desk', x: -7.6, y: y0, z: -3.2, rotY: 0, width: 2.4, height: 0.86, depth: 1.0, primaryColor: 0x3b2416 },
        { id: `bn_vip_sf_${f}`, kind: 'sofa', x: -7.4, y: y0, z: 4.6, rotY: Math.PI * 0.5, width: 2.8, height: 0.9, depth: 0.96, primaryColor: 0x7c2d12 },
      );
    } else {
      furniture.push(
        { id: `bn_d1_${f}`, kind: 'desk', x: -7.6, y: y0, z: -3.8, rotY: 0, width: 2.2, height: 0.84, depth: 0.95, primaryColor: f % 2 === 0 ? 0x334155 : 0x6f4b32 },
        { id: `bn_d2_${f}`, kind: 'desk', x: -7.6, y: y0, z: 3.2, rotY: Math.PI, width: 2.2, height: 0.84, depth: 0.95, primaryColor: f % 2 === 0 ? 0x334155 : 0x6f4b32 },
        { id: `bn_sf_${f}`, kind: 'sofa', x: 1.4, y: y0, z: 5.4, rotY: Math.PI, width: 2.6, height: 0.88, depth: 0.94, primaryColor: 0x1e3a5f },
      );
    }

    if (!isRooftop) {
      const warmTone = f === 1 || f === 20 || f >= 34 ? 0xffe8c2 : 0xf8fafc;
      lights.push(
        { x: -4.8, y: y0 + 3.55, z: -0.5, color: warmTone, intensity: 2.6, distance: 18 },
        { x: 3.0, y: y0 + 3.55, z: 2.6, color: warmTone, intensity: 2.4, distance: 17 },
      );
    } else {
      lights.push({ x: -2.0, y: y0 + 2.8, z: -4.0, color: 0x38bdf8, intensity: 2.5, distance: 20 });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name: name || 'MENARA BURJ NUSANTARA',
    category: 'business',
    subtype: 'corporate',
    floorsCount: FLOORS,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.2, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'city_tower_elev',
        x: -2.0,
        z: -7.2,
        width: 2.8,
        depth: 2.4,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf8fafc,
    wallColor: 0xe2e8f0,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildTaipei101Interior(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -10.5;
  const maxX = 10.5;
  const minZ = -9.0;
  const maxZ = 9.0;
  const FLOOR_H = 4.0;
  const FLOORS = 34;

  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.6, 2.9, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [];
  const elevFloors: InteriorElevatorFloor[] = [];

  const floorSubtitle = (f: number): string => {
    if (f === 1) return 'Floor 1 · Taipei Mall Grand Atrium';
    if (f === 2) return 'Floor 2 · Ruyi Concierge & Boutique';
    if (f === 12) return 'Floor 12 · Bamboo Sky Lounge';
    if (f === 24) return 'Floor 24 · Taipei 101 Sky Dining';
    if (f === 30 || f === 31) return `Floor ${f} · Golden Wind Damper Gallery`;
    if (f === 32 || f === 33) return `Floor ${f} · 360° Indoor Observatory`;
    if (f === FLOORS) return `Floor ${f} · 101 Outdoor Skydeck (136m)`;
    return `Floor ${f} · Bamboo Corporate Suites`;
  };

  for (let f = 1; f <= FLOORS; f++) {
    const y0 = Number(((f - 1) * FLOOR_H).toFixed(2));
    const y1 = Number((y0 + FLOOR_H).toFixed(2));
    const isRooftop = f === FLOORS;
    const isDamper = f === 30 || f === 31;
    const isObservatory = f === 32 || f === 33;

    elevFloors.push({
      floorNumber: f,
      y: y0,
      label: floorSubtitle(f),
      exitX: -2.0,
      exitZ: -4.2,
      exitYaw: Math.PI,
    });

    const surface: InteriorFloorSlab['surface'] =
      f === 1 || f === 24 || isObservatory
        ? 'marble'
        : isDamper || isRooftop
          ? 'concrete'
          : f >= 25
            ? 'wood'
            : 'carpet';

    if (f === 1) {
      floorSlabs.push({
        id: `t101_fl_${f}`,
        floorNumber: f,
        minX,
        maxX,
        minZ,
        maxZ,
        y: y0,
        ceilingY: y1,
        surface,
      });
    } else {
      const ceil = isRooftop ? y0 + 11.5 : y1;
      floorSlabs.push(
        { id: `t101_fl_${f}_w`, floorNumber: f, minX, maxX: -3.5, minZ, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `t101_fl_${f}_cs`, floorNumber: f, minX: -3.5, maxX: 5.0, minZ: -5.5, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `t101_fl_${f}_cne`, floorNumber: f, minX: -0.5, maxX: 5.0, minZ, maxZ: -5.5, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `t101_fl_${f}_sn`, floorNumber: f, minX: 5.0, maxX, minZ, maxZ: -4.6, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `t101_fl_${f}_ss`, floorNumber: f, minX: 5.0, maxX, minZ: 4.6, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
      );
    }

    if (isRooftop) {
      const railColor = 0x14b8a6;
      walls.push(
        { id: 't101_roof_n', minX, maxX, minY: y0, maxY: y0 + 1.32, minZ: minZ - 0.12, maxZ: minZ + 0.14, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 't101_roof_s', minX, maxX, minY: y0, maxY: y0 + 1.32, minZ: maxZ - 0.14, maxZ: maxZ + 0.12, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 't101_roof_w', minX: minX - 0.12, maxX: minX + 0.14, minY: y0, maxY: y0 + 1.32, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 't101_roof_e', minX: maxX - 0.14, maxX: maxX + 0.12, minY: y0, maxY: y0 + 1.32, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
      );
      doors.push({
        id: 'ct_rooftop_door',
        label: 'Taipei 101 Outdoor Skydeck Door (136m)',
        hingeX: -7.8,
        y: y0,
        hingeZ: minZ + 0.1,
        closedYaw: 0,
        openAngle: Math.PI * 0.48,
        width: 1.5,
        height: 2.5,
        thickness: 0.08,
        isExitDoor: false,
        color: 0x14b8a6,
        style: 'metal',
        rooftopTarget: {
          rooftopId: 'roof_taipei_101',
          x: 157.0,
          y: 136.36,
          z: 119.8,
          yaw: Math.PI,
        },
      });
    } else if (isObservatory) {
      addWallWithDoorGap(walls, `t101_f${f}_obs_s`, 'z', maxZ, minX, maxX, y0, y1, 0x5eead4, 'glass');
      addWallWithDoorGap(walls, `t101_f${f}_obs_n`, 'z', minZ, minX, maxX, y0, y1, 0x5eead4, 'glass');
      addWallWithDoorGap(walls, `t101_f${f}_obs_w`, 'x', minX, minZ, maxZ, y0, y1, 0x5eead4, 'glass');
      addWallWithDoorGap(walls, `t101_f${f}_obs_e`, 'x', maxX, minZ, maxZ, y0, y1, 0x5eead4, 'glass');
    } else {
      const wallCol = f === 1 || f === 24 ? 0xe5efe9 : f % 2 === 0 ? 0xd9ebe4 : 0xe3efec;
      addPerimeterBox(walls, `t101_f${f}`, minX, maxX, minZ, maxZ, y0, y1, wallCol, f === 1 ? 2.6 : 0, 2.9, true, true);
    }

    const shaftWallH = isRooftop ? 3.2 : FLOOR_H;
    walls.push(
      { id: `t101_elev_w_${f}`, minX: -3.52, maxX: -3.35, minY: y0, maxY: y0 + shaftWallH, minZ: -8.1, maxZ: -5.5, color: 0x134e4a, kind: 'wall', blocksCamera: true },
      { id: `t101_elev_e_${f}`, minX: -0.65, maxX: -0.48, minY: y0, maxY: y0 + shaftWallH, minZ: -8.1, maxZ: -5.5, color: 0x134e4a, kind: 'wall', blocksCamera: true },
      { id: `t101_elev_b_${f}`, minX: -3.52, maxX: -0.48, minY: y0, maxY: y0 + shaftWallH, minZ: -8.1, maxZ: -7.85, color: 0x0f172a, kind: 'wall', blocksCamera: true },
    );

    if (f >= 2) {
      walls.push(
        { id: `t101_st_rail_w_${f}`, minX: 4.92, maxX: 5.08, minY: y0, maxY: y0 + 1.12, minZ: -4.6, maxZ: 4.6, color: 0x134e4a, kind: 'railing', blocksCamera: false },
        { id: `t101_st_rail_n_${f}`, minX: 5.0, maxX: 10.45, minY: y0, maxY: y0 + 1.12, minZ: -4.68, maxZ: -4.52, color: 0x134e4a, kind: 'railing', blocksCamera: false },
      );
    }

    if (f < FLOORS) {
      const midY = y0 + FLOOR_H * 0.5;
      staircases.push(
        {
          id: `t101_st_${f}_a`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 5.2,
          maxX: 7.55,
          minZ: -2.0,
          maxZ: 4.2,
          yStart: y0,
          yEnd: midY,
          axis: 'z',
          direction: -1,
          isSwitchback: true,
          midLanding: {
            minX: 5.05,
            maxX: 10.3,
            minZ: -4.52,
            maxZ: -2.0,
            y: midY,
          },
        },
        {
          id: `t101_st_${f}_b`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 7.9,
          maxX: 10.2,
          minZ: -2.0,
          maxZ: 4.2,
          yStart: midY,
          yEnd: y1,
          axis: 'z',
          direction: 1,
          isSwitchback: true,
        },
      );
      walls.push({
        id: `t101_st_mid_rail_${f}`,
        minX: 7.66,
        maxX: 7.78,
        minY: y0,
        maxY: y1,
        minZ: -2.0,
        maxZ: 4.1,
        color: 0x334155,
        kind: 'railing',
        blocksCamera: false,
      });
    }

    if (f === 1) {
      furniture.push(
        { id: 't101_rec_desk', kind: 'reception_desk', x: -6.8, y: y0, z: -2.4, rotY: 0, width: 4.0, height: 1.15, depth: 1.05, primaryColor: 0x0f766e, accentColor: 0xfbbf24 },
        { id: 't101_lobby_sofa1', kind: 'sofa', x: -7.2, y: y0, z: 3.2, rotY: Math.PI * 0.5, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x134e4a },
        { id: 't101_lobby_disp', kind: 'display_case', x: 1.8, y: y0, z: -3.8, rotY: 0, width: 2.4, height: 1.75, depth: 0.9, primaryColor: 0x0f172a, accentColor: 0xfbbf24 },
        { id: 't101_lobby_pl1', kind: 'plant', x: -8.8, y: y0, z: 7.0, rotY: 0, width: 0.8, height: 1.9, depth: 0.8, primaryColor: 0x10b981, blocksCamera: false },
      );
    } else if (isDamper) {
      furniture.push(
        { id: `t101_tmd_${f}`, kind: 'machinery', x: -6.8, y: y0, z: -0.8, rotY: 0, width: 3.2, height: 2.7, depth: 3.2, primaryColor: 0xd97706, accentColor: 0xfbbf24 },
        { id: `t101_tmd_disp_${f}`, kind: 'display_case', x: 1.4, y: y0, z: -3.2, rotY: 0, width: 2.4, height: 1.65, depth: 0.85, primaryColor: 0x0f172a, accentColor: 0xfbbf24 },
        { id: `t101_tmd_sf_${f}`, kind: 'sofa', x: 1.4, y: y0, z: 4.8, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x134e4a },
      );
    } else if (isObservatory) {
      furniture.push(
        { id: `t101_obs_bar_${f}`, kind: 'espresso_bar', x: 1.8, y: y0, z: -6.2, rotY: 0, width: 2.8, height: 1.08, depth: 0.9, primaryColor: 0x0f172a, accentColor: 0x14b8a6 },
        { id: `t101_obs_disp_${f}`, kind: 'display_case', x: -7.2, y: y0, z: -4.2, rotY: 0, width: 2.4, height: 1.65, depth: 0.85, primaryColor: 0x0f172a, accentColor: 0xfbbf24 },
        { id: `t101_obs_sf_${f}`, kind: 'sofa', x: -6.8, y: y0, z: 4.4, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x0f766e },
      );
    } else if (isRooftop) {
      furniture.push(
        { id: 't101_roof_bar', kind: 'espresso_bar', x: -7.0, y: y0, z: -2.8, rotY: Math.PI * 0.5, width: 3.6, height: 1.12, depth: 0.95, primaryColor: 0x0f172a, accentColor: 0x14b8a6 },
        { id: 't101_roof_sf1', kind: 'sofa', x: -6.4, y: y0, z: 4.4, rotY: Math.PI * 0.5, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x134e4a },
        { id: 't101_roof_sf2', kind: 'sofa', x: 1.4, y: y0, z: 5.4, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x0f766e },
        { id: 't101_roof_pl1', kind: 'plant', x: -9.0, y: y0, z: -7.2, rotY: 0, width: 0.8, height: 1.75, depth: 0.8, primaryColor: 0x10b981, blocksCamera: false },
      );
    } else if (f === 24 || f === 12) {
      furniture.push(
        { id: `t101_dine_bar_${f}`, kind: 'espresso_bar', x: -7.2, y: y0, z: -3.2, rotY: Math.PI * 0.5, width: 3.4, height: 1.1, depth: 0.95, primaryColor: 0x3b2416, accentColor: 0xfbbf24 },
        { id: `t101_dine_t1_${f}`, kind: 'dining_table', x: -6.2, y: y0, z: 4.0, rotY: 0, width: 2.0, height: 0.82, depth: 1.2, primaryColor: 0x5c3e2a },
        { id: `t101_dine_t2_${f}`, kind: 'dining_table', x: 1.4, y: y0, z: 3.2, rotY: 0, width: 2.0, height: 0.82, depth: 1.2, primaryColor: 0x5c3e2a },
      );
    } else {
      furniture.push(
        { id: `t101_d1_${f}`, kind: 'desk', x: -6.8, y: y0, z: -3.4, rotY: 0, width: 2.1, height: 0.84, depth: 0.9, primaryColor: 0x0f766e },
        { id: `t101_d2_${f}`, kind: 'desk', x: -6.8, y: y0, z: 3.0, rotY: Math.PI, width: 2.1, height: 0.84, depth: 0.9, primaryColor: 0x475569 },
        { id: `t101_sf_${f}`, kind: 'sofa', x: 1.4, y: y0, z: 4.8, rotY: Math.PI, width: 2.4, height: 0.88, depth: 0.92, primaryColor: 0x134e4a },
      );
    }

    if (!isRooftop) {
      lights.push(
        { x: -4.5, y: y0 + 3.55, z: -0.5, color: isDamper ? 0xfef08a : 0xf0fdfa, intensity: 2.6, distance: 18 },
        { x: 2.8, y: y0 + 3.55, z: 2.4, color: 0xf8fafc, intensity: 2.3, distance: 16 },
      );
    } else {
      lights.push({ x: -2.0, y: y0 + 2.8, z: -4.0, color: 0x5eead4, intensity: 2.5, distance: 20 });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name: name || 'GEDUNG TAIPEI 101',
    category: 'business',
    subtype: 'corporate',
    floorsCount: FLOORS,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.2, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'city_tower_elev',
        x: -2.0,
        z: -6.8,
        width: 2.6,
        depth: 2.3,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf4fbf9,
    wallColor: 0xdbece7,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildPetronasTwinInterior(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -15.5;
  const maxX = 15.5;
  const minZ = -8.5;
  const maxZ = 8.5;
  const coreMinX = -10.0;
  const coreMaxX = 10.0;
  const FLOOR_H = 4.0;
  const FLOORS = 32;

  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.6, 2.9, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [];
  const elevFloors: InteriorElevatorFloor[] = [];

  const floorSubtitle = (f: number): string => {
    if (f === 1) return 'Floor 1 · Suria KLCC Grand Concourse';
    if (f === 2) return 'Floor 2 · Twin Lobby Mezzanine';
    if (f === 14) return 'Floor 14 · Lower Skybridge Deck (52m)';
    if (f === 15) return 'Floor 15 · Upper Skybridge Deck (56m)';
    if (f === 22) return 'Floor 22 · Petronas Executive Lounge';
    if (f === 30 || f === 31) return `Floor ${f} · Sky Observatory Gallery`;
    if (f === FLOORS) return `Floor ${f} · Pinnacle Skybridge Crown (128m)`;
    return `Floor ${f} · Twin Tower Suites`;
  };

  for (let f = 1; f <= FLOORS; f++) {
    const y0 = Number(((f - 1) * FLOOR_H).toFixed(2));
    const y1 = Number((y0 + FLOOR_H).toFixed(2));
    const isRooftop = f === FLOORS;
    const isSkybridge = f === 14 || f === 15;
    const isObservatory = f === 30 || f === 31;

    elevFloors.push({
      floorNumber: f,
      y: y0,
      label: floorSubtitle(f),
      exitX: -2.0,
      exitZ: -4.0,
      exitYaw: Math.PI,
    });

    const surface: InteriorFloorSlab['surface'] =
      f === 1 || isSkybridge || isObservatory
        ? 'marble'
        : isRooftop
          ? 'concrete'
          : f >= 22
            ? 'wood'
            : 'carpet';

    if (f === 1) {
      floorSlabs.push({
        id: `pt_fl_${f}`,
        floorNumber: f,
        minX: coreMinX,
        maxX: coreMaxX,
        minZ,
        maxZ,
        y: y0,
        ceilingY: y1,
        surface,
      });
    } else if (isSkybridge) {
      // Wide Panoramic Skybridge Gallery bridging West Wing (-15.5..-10.0) & East Wing (10.0..15.5)
      floorSlabs.push(
        { id: `pt_fl_${f}_sb_w`, floorNumber: f, minX, maxX: coreMinX, minZ: -4.2, maxZ: 4.2, y: y0, ceilingY: y1, surface },
        { id: `pt_fl_${f}_w`, floorNumber: f, minX: coreMinX, maxX: -3.5, minZ, maxZ, y: y0, ceilingY: y1, surface },
        { id: `pt_fl_${f}_cs`, floorNumber: f, minX: -3.5, maxX: 4.8, minZ: -5.2, maxZ, y: y0, ceilingY: y1, surface },
        { id: `pt_fl_${f}_cne`, floorNumber: f, minX: -0.5, maxX: 4.8, minZ, maxZ: -5.2, y: y0, ceilingY: y1, surface },
        { id: `pt_fl_${f}_sn`, floorNumber: f, minX: 4.8, maxX: coreMaxX, minZ, maxZ: -4.4, y: y0, ceilingY: y1, surface },
        { id: `pt_fl_${f}_ss`, floorNumber: f, minX: 4.8, maxX: coreMaxX, minZ: 4.4, maxZ, y: y0, ceilingY: y1, surface },
        { id: `pt_fl_${f}_sb_e`, floorNumber: f, minX: coreMaxX, maxX, minZ: -4.2, maxZ: 4.2, y: y0, ceilingY: y1, surface },
      );
      // Skybridge Glass Curtain Enclosures
      addWallWithDoorGap(walls, `pt_f${f}_sb_wn`, 'z', -4.2, minX, coreMinX, y0, y1, 0x7dd3fc, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_sb_ws`, 'z', 4.2, minX, coreMinX, y0, y1, 0x7dd3fc, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_sb_ww`, 'x', minX, -4.2, 4.2, y0, y1, 0x7dd3fc, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_sb_en`, 'z', -4.2, coreMaxX, maxX, y0, y1, 0x7dd3fc, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_sb_es`, 'z', 4.2, coreMaxX, maxX, y0, y1, 0x7dd3fc, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_sb_ee`, 'x', maxX, -4.2, 4.2, y0, y1, 0x7dd3fc, 'glass');
      // Core walls with wide openings to West & East Skybridge Wings
      addWallWithDoorGap(walls, `pt_f${f}_cw`, 'x', coreMinX, minZ, maxZ, y0, y1, 0x94a3b8, 'glass', 0, 5.8, y1 - 0.3);
      addWallWithDoorGap(walls, `pt_f${f}_ce`, 'x', coreMaxX, minZ, maxZ, y0, y1, 0x94a3b8, 'glass', 0, 5.8, y1 - 0.3);
      addWallWithDoorGap(walls, `pt_f${f}_cn`, 'z', minZ, coreMinX, coreMaxX, y0, y1, 0x7dd3fc, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_cs`, 'z', maxZ, coreMinX, coreMaxX, y0, y1, 0x7dd3fc, 'glass');
    } else {
      const ceil = isRooftop ? y0 + 11.5 : y1;
      floorSlabs.push(
        { id: `pt_fl_${f}_w`, floorNumber: f, minX: coreMinX, maxX: -3.5, minZ, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `pt_fl_${f}_cs`, floorNumber: f, minX: -3.5, maxX: 4.8, minZ: -5.2, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `pt_fl_${f}_cne`, floorNumber: f, minX: -0.5, maxX: 4.8, minZ, maxZ: -5.2, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `pt_fl_${f}_sn`, floorNumber: f, minX: 4.8, maxX: coreMaxX, minZ, maxZ: -4.4, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
        { id: `pt_fl_${f}_ss`, floorNumber: f, minX: 4.8, maxX: coreMaxX, minZ: 4.4, maxZ, y: y0, ceilingY: ceil, surface, hasOpenSky: isRooftop },
      );
    }

    if (isRooftop) {
      const railColor = 0x38bdf8;
      walls.push(
        { id: 'pt_roof_n', minX: coreMinX, maxX: coreMaxX, minY: y0, maxY: y0 + 1.32, minZ: minZ - 0.12, maxZ: minZ + 0.14, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'pt_roof_s', minX: coreMinX, maxX: coreMaxX, minY: y0, maxY: y0 + 1.32, minZ: maxZ - 0.14, maxZ: maxZ + 0.12, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'pt_roof_w', minX: coreMinX - 0.12, maxX: coreMinX + 0.14, minY: y0, maxY: y0 + 1.32, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
        { id: 'pt_roof_e', minX: coreMaxX - 0.14, maxX: coreMaxX + 0.12, minY: y0, maxY: y0 + 1.32, minZ, maxZ, color: railColor, kind: 'railing', blocksCamera: false },
      );
      doors.push({
        id: 'ct_rooftop_door',
        label: 'Menara Petronas Crown Skydeck Door (128m)',
        hingeX: -7.5,
        y: y0,
        hingeZ: minZ + 0.1,
        closedYaw: 0,
        openAngle: Math.PI * 0.48,
        width: 1.5,
        height: 2.5,
        thickness: 0.08,
        isExitDoor: false,
        color: 0x38bdf8,
        style: 'metal',
        rooftopTarget: {
          rooftopId: 'roof_petronas_twin_towers',
          x: 178.8,
          y: 128.36,
          z: 121.0,
          yaw: Math.PI,
        },
      });
    } else if (isObservatory) {
      addWallWithDoorGap(walls, `pt_f${f}_obs_s`, 'z', maxZ, coreMinX, coreMaxX, y0, y1, 0x93c5fd, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_obs_n`, 'z', minZ, coreMinX, coreMaxX, y0, y1, 0x93c5fd, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_obs_w`, 'x', coreMinX, minZ, maxZ, y0, y1, 0x93c5fd, 'glass');
      addWallWithDoorGap(walls, `pt_f${f}_obs_e`, 'x', coreMaxX, minZ, maxZ, y0, y1, 0x93c5fd, 'glass');
    } else if (!isSkybridge) {
      const wallCol = f === 1 || f === 22 ? 0xe6edf5 : f % 2 === 0 ? 0xdbe6f0 : 0xe4ebf2;
      addPerimeterBox(walls, `pt_f${f}`, coreMinX, coreMaxX, minZ, maxZ, y0, y1, wallCol, f === 1 ? 2.6 : 0, 2.9, true, true);
    }

    const shaftWallH = isRooftop ? 3.2 : FLOOR_H;
    walls.push(
      { id: `pt_elev_w_${f}`, minX: -3.52, maxX: -3.35, minY: y0, maxY: y0 + shaftWallH, minZ: -7.75, maxZ: -5.2, color: 0x1e293b, kind: 'wall', blocksCamera: true },
      { id: `pt_elev_e_${f}`, minX: -0.65, maxX: -0.48, minY: y0, maxY: y0 + shaftWallH, minZ: -7.75, maxZ: -5.2, color: 0x1e293b, kind: 'wall', blocksCamera: true },
      { id: `pt_elev_b_${f}`, minX: -3.52, maxX: -0.48, minY: y0, maxY: y0 + shaftWallH, minZ: -7.75, maxZ: -7.5, color: 0x0f172a, kind: 'wall', blocksCamera: true },
    );

    if (f >= 2) {
      walls.push(
        { id: `pt_st_rail_w_${f}`, minX: 4.72, maxX: 4.88, minY: y0, maxY: y0 + 1.12, minZ: -4.4, maxZ: 4.4, color: 0x334155, kind: 'railing', blocksCamera: false },
        { id: `pt_st_rail_n_${f}`, minX: 4.8, maxX: coreMaxX - 0.05, minY: y0, maxY: y0 + 1.12, minZ: -4.48, maxZ: -4.32, color: 0x334155, kind: 'railing', blocksCamera: false },
      );
    }

    if (f < FLOORS) {
      const midY = y0 + FLOOR_H * 0.5;
      staircases.push(
        {
          id: `pt_st_${f}_a`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 5.0,
          maxX: 7.25,
          minZ: -1.9,
          maxZ: 4.0,
          yStart: y0,
          yEnd: midY,
          axis: 'z',
          direction: -1,
          isSwitchback: true,
          midLanding: {
            minX: 4.85,
            maxX: coreMaxX - 0.15,
            minZ: -4.32,
            maxZ: -1.9,
            y: midY,
          },
        },
        {
          id: `pt_st_${f}_b`,
          fromFloor: f,
          toFloor: f + 1,
          minX: 7.55,
          maxX: coreMaxX - 0.25,
          minZ: -1.9,
          maxZ: 4.0,
          yStart: midY,
          yEnd: y1,
          axis: 'z',
          direction: 1,
          isSwitchback: true,
        },
      );
      walls.push({
        id: `pt_st_mid_rail_${f}`,
        minX: 7.34,
        maxX: 7.46,
        minY: y0,
        maxY: y1,
        minZ: -1.9,
        maxZ: 3.9,
        color: 0x475569,
        kind: 'railing',
        blocksCamera: false,
      });
    }

    if (f === 1) {
      furniture.push(
        { id: 'pt_rec_desk', kind: 'reception_desk', x: -6.5, y: y0, z: -2.2, rotY: 0, width: 3.8, height: 1.15, depth: 1.0, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: 'pt_lobby_sf1', kind: 'sofa', x: -6.8, y: y0, z: 3.0, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x1e3a5f },
        { id: 'pt_lobby_disp', kind: 'display_case', x: 1.8, y: y0, z: -3.5, rotY: 0, width: 2.4, height: 1.75, depth: 0.9, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: 'pt_lobby_pl1', kind: 'plant', x: -8.4, y: y0, z: 6.5, rotY: 0, width: 0.8, height: 1.85, depth: 0.8, primaryColor: 0x2f7a44, blocksCamera: false },
      );
    } else if (isSkybridge) {
      furniture.push(
        { id: `pt_sb_w_sf_${f}`, kind: 'sofa', x: -12.8, y: y0, z: 0, rotY: Math.PI * 0.5, width: 2.4, height: 0.9, depth: 0.95, primaryColor: 0x0284c7 },
        { id: `pt_sb_e_disp_${f}`, kind: 'display_case', x: 12.8, y: y0, z: 0, rotY: -Math.PI * 0.5, width: 2.2, height: 1.65, depth: 0.9, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: `pt_sb_c_bar_${f}`, kind: 'espresso_bar', x: 1.4, y: y0, z: 4.8, rotY: Math.PI, width: 3.0, height: 1.08, depth: 0.9, primaryColor: 0x1e293b, accentColor: 0x38bdf8 },
      );
    } else if (isObservatory) {
      furniture.push(
        { id: `pt_obs_disp_${f}`, kind: 'display_case', x: -6.8, y: y0, z: -3.6, rotY: 0, width: 2.2, height: 1.65, depth: 0.85, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: `pt_obs_sf_${f}`, kind: 'sofa', x: 1.4, y: y0, z: 4.8, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x1e3a5f },
      );
    } else if (isRooftop) {
      furniture.push(
        { id: 'pt_roof_bar', kind: 'espresso_bar', x: -6.8, y: y0, z: -2.6, rotY: Math.PI * 0.5, width: 3.4, height: 1.12, depth: 0.95, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: 'pt_roof_sf1', kind: 'sofa', x: -6.2, y: y0, z: 4.2, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x0f766e },
        { id: 'pt_roof_sf2', kind: 'sofa', x: 1.4, y: y0, z: 5.0, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x1e3a5f },
        { id: 'pt_roof_pl1', kind: 'plant', x: -8.6, y: y0, z: -6.6, rotY: 0, width: 0.8, height: 1.75, depth: 0.8, primaryColor: 0x2f7a44, blocksCamera: false },
      );
    } else if (f === 22) {
      furniture.push(
        { id: 'pt_exec_conf', kind: 'conference_table', x: 1.2, y: y0, z: 2.4, rotY: 0, width: 3.4, height: 0.84, depth: 1.5, primaryColor: 0x4f3524 },
        { id: 'pt_exec_desk', kind: 'desk', x: -6.8, y: y0, z: -2.8, rotY: 0, width: 2.2, height: 0.84, depth: 0.95, primaryColor: 0x3b2416 },
      );
    } else {
      furniture.push(
        { id: `pt_d1_${f}`, kind: 'desk', x: -6.6, y: y0, z: -3.2, rotY: 0, width: 2.0, height: 0.84, depth: 0.9, primaryColor: 0x334155 },
        { id: `pt_d2_${f}`, kind: 'desk', x: -6.6, y: y0, z: 2.8, rotY: Math.PI, width: 2.0, height: 0.84, depth: 0.9, primaryColor: 0x475569 },
        { id: `pt_sf_${f}`, kind: 'sofa', x: 1.4, y: y0, z: 4.5, rotY: Math.PI, width: 2.4, height: 0.88, depth: 0.92, primaryColor: 0x1e3a5f },
      );
    }

    if (!isRooftop) {
      lights.push(
        { x: -4.2, y: y0 + 3.55, z: -0.5, color: isSkybridge ? 0xe0f2fe : 0xf8fafc, intensity: 2.6, distance: 18 },
        { x: 2.6, y: y0 + 3.55, z: 2.2, color: 0xf8fafc, intensity: 2.3, distance: 16 },
      );
      if (isSkybridge) {
        lights.push(
          { x: -12.6, y: y0 + 3.4, z: 0, color: 0xe0f2fe, intensity: 2.4, distance: 14 },
          { x: 12.6, y: y0 + 3.4, z: 0, color: 0xe0f2fe, intensity: 2.4, distance: 14 },
        );
      }
    } else {
      lights.push({ x: -2.0, y: y0 + 2.8, z: -3.5, color: 0x38bdf8, intensity: 2.5, distance: 20 });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name: name || 'MENARA KEMBAR PETRONAS',
    category: 'business',
    subtype: 'corporate',
    floorsCount: FLOORS,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.2, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'city_tower_elev',
        x: -2.0,
        z: -6.5,
        width: 2.6,
        depth: 2.2,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf6f9fc,
    wallColor: 0xe2e8f0,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildBorobudurInterior(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -9.5;
  const maxX = 9.5;
  const minZ = -8.5;
  const maxZ = 8.5;
  const FLOOR_H = 2.8;
  const FLOORS = 5;

  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.6, 2.5, maxZ, 'wood', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [];
  const elevFloors: InteriorElevatorFloor[] = [];

  const floorSubtitle = (f: number): string => {
    if (f === 1) return 'Level 1 · Kamadhatu Relief Museum';
    if (f >= 2 && f <= 4) return `Level ${f} · Rupadhatu Sanctuary Gallery`;
    return `Level ${f} · Arupadhatu Summit Terrace`;
  };

  for (let f = 1; f <= FLOORS; f++) {
    const y0 = Number(((f - 1) * FLOOR_H).toFixed(2));
    const y1 = Number((y0 + FLOOR_H).toFixed(2));
    const isRooftop = f === FLOORS;

    elevFloors.push({
      floorNumber: f,
      y: y0,
      label: floorSubtitle(f),
      exitX: -2.0,
      exitZ: -3.7,
      exitYaw: Math.PI,
    });

    if (f === 1) {
      floorSlabs.push({
        id: `brb_fl_${f}`,
        floorNumber: f,
        minX,
        maxX,
        minZ,
        maxZ,
        y: y0,
        ceilingY: y1,
        surface: 'concrete',
      });
    } else {
      const ceil = isRooftop ? y0 + 10.5 : y1;
      floorSlabs.push(
        { id: `brb_fl_${f}_w`, floorNumber: f, minX, maxX: -3.4, minZ, maxZ, y: y0, ceilingY: ceil, surface: 'concrete', hasOpenSky: isRooftop },
        { id: `brb_fl_${f}_cs`, floorNumber: f, minX: -3.4, maxX: 5.0, minZ: -5.0, maxZ, y: y0, ceilingY: ceil, surface: 'concrete', hasOpenSky: isRooftop },
        { id: `brb_fl_${f}_cne`, floorNumber: f, minX: -0.6, maxX: 5.0, minZ, maxZ: -5.0, y: y0, ceilingY: ceil, surface: 'concrete', hasOpenSky: isRooftop },
        { id: `brb_fl_${f}_sn`, floorNumber: f, minX: 5.0, maxX, minZ, maxZ: -4.2, y: y0, ceilingY: ceil, surface: 'concrete', hasOpenSky: isRooftop },
        { id: `brb_fl_${f}_ss`, floorNumber: f, minX: 5.0, maxX, minZ: 4.2, maxZ, y: y0, ceilingY: ceil, surface: 'concrete', hasOpenSky: isRooftop },
      );
    }

    if (isRooftop) {
      const stoneRail = 0x78716c;
      walls.push(
        { id: 'brb_roof_n', minX, maxX, minY: y0, maxY: y0 + 1.15, minZ: minZ - 0.12, maxZ: minZ + 0.14, color: stoneRail, kind: 'railing', blocksCamera: false },
        { id: 'brb_roof_s', minX, maxX, minY: y0, maxY: y0 + 1.15, minZ: maxZ - 0.14, maxZ: maxZ + 0.12, color: stoneRail, kind: 'railing', blocksCamera: false },
        { id: 'brb_roof_w', minX: minX - 0.12, maxX: minX + 0.14, minY: y0, maxY: y0 + 1.15, minZ, maxZ, color: stoneRail, kind: 'railing', blocksCamera: false },
        { id: 'brb_roof_e', minX: maxX - 0.14, maxX: maxX + 0.12, minY: y0, maxY: y0 + 1.15, minZ, maxZ, color: stoneRail, kind: 'railing', blocksCamera: false },
      );
      doors.push({
        id: 'ct_rooftop_door',
        label: 'Arupadhatu Summit Stupa Terrace',
        hingeX: -7.0,
        y: y0,
        hingeZ: minZ + 0.1,
        closedYaw: 0,
        openAngle: Math.PI * 0.48,
        width: 1.5,
        height: 2.35,
        thickness: 0.08,
        isExitDoor: false,
        color: 0xf59e0b,
        style: 'wood',
        rooftopTarget: {
          rooftopId: 'roof_candi_borobudur',
          x: 171.2,
          y: 14.36,
          z: 157.4,
          yaw: Math.PI,
        },
      });
    } else {
      addPerimeterBox(walls, `brb_f${f}`, minX, maxX, minZ, maxZ, y0, y1, 0x9ca3af, f === 1 ? 2.6 : 0, 2.5, true, false);
    }

    // Heritage Glass & Andesite Stone Lift Shaft (reaches Level 1..5 Summit)
    const shaftWallH = isRooftop ? 2.8 : FLOOR_H;
    walls.push(
      { id: `brb_elev_w_${f}`, minX: -3.42, maxX: -3.24, minY: y0, maxY: y0 + shaftWallH, minZ: -7.45, maxZ: -5.0, color: 0x57534e, kind: 'wall', blocksCamera: true },
      { id: `brb_elev_e_${f}`, minX: -0.76, maxX: -0.58, minY: y0, maxY: y0 + shaftWallH, minZ: -7.45, maxZ: -5.0, color: 0x57534e, kind: 'wall', blocksCamera: true },
      { id: `brb_elev_b_${f}`, minX: -3.42, maxX: -0.58, minY: y0, maxY: y0 + shaftWallH, minZ: -7.45, maxZ: -7.2, color: 0x44403c, kind: 'wall', blocksCamera: true },
    );

    if (f >= 2) {
      walls.push(
        { id: `brb_st_rail_w_${f}`, minX: 4.92, maxX: 5.08, minY: y0, maxY: y0 + 1.05, minZ: -4.2, maxZ: 4.2, color: 0x78716c, kind: 'railing', blocksCamera: false },
        { id: `brb_st_rail_n_${f}`, minX: 5.0, maxX: maxX - 0.05, minY: y0, maxY: y0 + 1.05, minZ: -4.28, maxZ: -4.12, color: 0x78716c, kind: 'railing', blocksCamera: false },
      );
    }

    if (f < FLOORS) {
      staircases.push({
        id: `brb_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 5.2,
        maxX: 8.8,
        minZ: -4.0,
        maxZ: 4.0,
        yStart: y0,
        yEnd: y1,
        axis: 'z',
        direction: -1,
      });
    }

    if (f === 1) {
      furniture.push(
        { id: 'brb_kiosk', kind: 'kiosk', x: -6.5, y: y0, z: -2.2, rotY: 0, width: 2.2, height: 1.9, depth: 1.1, primaryColor: 0x57534e, accentColor: 0xf59e0b },
        { id: 'brb_disp_1', kind: 'display_case', x: -6.6, y: y0, z: 3.2, rotY: Math.PI * 0.5, width: 2.4, height: 1.65, depth: 0.9, primaryColor: 0x44403c, accentColor: 0xfbbf24 },
        { id: 'brb_disp_2', kind: 'display_case', x: 1.6, y: y0, z: -2.8, rotY: 0, width: 2.4, height: 1.65, depth: 0.9, primaryColor: 0x44403c, accentColor: 0xfbbf24 },
        { id: 'brb_pl1', kind: 'plant', x: -8.0, y: y0, z: 6.8, rotY: 0, width: 0.75, height: 1.6, depth: 0.75, primaryColor: 0x2f7a44, blocksCamera: false },
      );
    } else if (isRooftop) {
      furniture.push(
        { id: 'brb_roof_disp1', kind: 'display_case', x: -6.4, y: y0, z: -2.2, rotY: 0, width: 2.2, height: 1.6, depth: 0.9, primaryColor: 0x44403c, accentColor: 0xfbbf24 },
        { id: 'brb_roof_disp2', kind: 'display_case', x: 1.4, y: y0, z: 3.8, rotY: 0, width: 2.2, height: 1.6, depth: 0.9, primaryColor: 0x44403c, accentColor: 0xfbbf24 },
        { id: 'brb_roof_pl', kind: 'plant', x: -8.0, y: y0, z: 6.4, rotY: 0, width: 0.75, height: 1.5, depth: 0.75, primaryColor: 0x2f7a44, blocksCamera: false },
      );
    } else {
      furniture.push(
        { id: `brb_disp_${f}_w`, kind: 'display_case', x: -6.4, y: y0, z: -2.4, rotY: 0, width: 2.2, height: 1.6, depth: 0.9, primaryColor: 0x44403c, accentColor: 0xfbbf24 },
        { id: `brb_disp_${f}_s`, kind: 'display_case', x: 1.4, y: y0, z: 4.4, rotY: 0, width: 2.2, height: 1.6, depth: 0.9, primaryColor: 0x44403c, accentColor: 0xf59e0b },
      );
    }

    if (!isRooftop) {
      lights.push(
        { x: -4.2, y: y0 + 2.45, z: -0.5, color: 0xfde68a, intensity: 2.6, distance: 16 },
        { x: 2.2, y: y0 + 2.45, z: 2.0, color: 0xfef3c7, intensity: 2.3, distance: 15 },
      );
    } else {
      lights.push({ x: -2.0, y: y0 + 2.5, z: -3.2, color: 0xfbbf24, intensity: 2.5, distance: 18 });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name: name || 'CANDI BOROBUDUR NUSANTARA',
    category: 'commercial',
    subtype: 'corporate',
    floorsCount: FLOORS,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.1, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'heritage_elev',
        x: -2.0,
        z: -6.2,
        width: 2.3,
        depth: 2.1,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf7f1e3,
    wallColor: 0xa8a29e,
    ceilingColor: 0xd6d3d1,
    accentColor,
  };
}

const TOWER_22F_BUILDINGS = new Set([
  'freedom_tower',
  'c2_emerald_tower',
  'c3_aero_observatory',
  'c4_golden_spire',
]);

const TOWER_10F_BUILDINGS = new Set([
  'c5_menara_garuda',
  'c5_menara_merdeka',
]);

const TOWER_8F_BUILDINGS = new Set([
  'c1_liberty_grand_hotel',
  'c2_grand_marina_hotel',
  'c3_summit_grand_hotel',
  'c4_suncrest_grand_hotel',
  'c5_hotel_indonesia_nusa',
  'c6_menara_mataram',
  'c6_kraton_grand_tower',
  'c7_sanur_tower',
  'c7_nusa_dua_resort_tower',
  'c8_menara_bundo',
  'c8_grand_padang_tower',
]);

const APARTMENT_5F_BUILDINGS = new Set([
  'apt_a_1_3',
  'c2_lagoon_apt_a',
  'c2_harbor_suites',
  'c3_alpine_apt_a',
  'c4_sunset_apt_a',
  'c4_coastal_residences',
  'c5_apt_kemayoran',
  'c5_apartemen_sudirman',
  'c6_tamansari_apt',
  'c6_parahyangan_suites',
  'c7_seminyak_apt',
  'c7_canggu_residences',
  'c8_bukittinggi_apt',
  'c8_ngarai_residences',
]);

const OFFICE_4F_BUILDINGS = new Set([
  'c1_liberty_plaza_office',
  'c3_tech_hub_office',
  'c5_balai_kota_office',
  'c5_graha_nusantara_office',
]);

function buildCorporate(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  if (BURJ_MEGALL_BUILDINGS.has(buildingId)) {
    return buildBurjMegatallInterior(buildingId, name, accentColor);
  }
  if (TAIPEI_101_BUILDINGS.has(buildingId)) {
    return buildTaipei101Interior(buildingId, name, accentColor);
  }
  if (PETRONAS_BUILDINGS.has(buildingId)) {
    return buildPetronasTwinInterior(buildingId, name, accentColor);
  }
  if (BOROBUDUR_BUILDINGS.has(buildingId)) {
    return buildBorobudurInterior(buildingId, name, accentColor);
  }
  if (TOWER_22F_BUILDINGS.has(buildingId)) {
    return buildMultiStoryTower(buildingId, name, accentColor, 22);
  }
  if (TOWER_10F_BUILDINGS.has(buildingId)) {
    return buildMultiStoryTower(buildingId, name, accentColor, 10);
  }
  if (TOWER_8F_BUILDINGS.has(buildingId)) {
    return buildMultiStoryTower(buildingId, name, accentColor, 8);
  }
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -7.0;
  const maxZ = 7.0;
  const f2Y = 3.8;
  const f3Y = 7.6;
  const roofY = 11.4;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'cp_f1', minX, maxX, minZ, maxZ, 0, f2Y, 0xd8e0e8, 2.2, 2.6, true, true);
  addPerimeterBox(walls, 'cp_f2', minX, maxX, minZ, maxZ, f2Y, f3Y, 0xdce3eb, 0, 2.6, true, true);
  addPerimeterBox(walls, 'cp_f3', minX, maxX, minZ, maxZ, f3Y, roofY, 0xe3dfd6, 0, 2.6, true, true);

  // Executive glass partition on Floor 3
  addWallWithDoorGap(walls, 'cp_exec_w', 'x', -1.8, minZ, 1.5, f3Y, roofY, 0x94a3b8, 'glass', -1.5, 1.4, f3Y + 2.45);
  addWallWithDoorGap(walls, 'cp_exec_s', 'z', 1.5, minX, -1.8, f3Y, roofY, 0x94a3b8, 'glass');

  const floorSlabs: InteriorFloorSlab[] = [
    { id: 'cp_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: f2Y, surface: 'marble' },
    // F2
    { id: 'cp_fl2_m', floorNumber: 2, minX, maxX: 5.1, minZ, maxZ, y: f2Y, ceilingY: f3Y, surface: 'carpet' },
    { id: 'cp_fl2_n', floorNumber: 2, minX: 5.1, maxX, minZ, maxZ: -3.2, y: f2Y, ceilingY: f3Y, surface: 'carpet' },
    { id: 'cp_fl2_s', floorNumber: 2, minX: 5.1, maxX, minZ: 3.2, maxZ, y: f2Y, ceilingY: f3Y, surface: 'carpet' },
    // F3
    { id: 'cp_fl3_m', floorNumber: 3, minX, maxX: 5.1, minZ, maxZ, y: f3Y, ceilingY: roofY, surface: 'wood' },
    { id: 'cp_fl3_n', floorNumber: 3, minX: 5.1, maxX, minZ, maxZ: -3.2, y: f3Y, ceilingY: roofY, surface: 'wood' },
    { id: 'cp_fl3_s', floorNumber: 3, minX: 5.1, maxX, minZ: 3.2, maxZ, y: f3Y, ceilingY: roofY, surface: 'wood' },
  ];

  for (const [tag, fy] of [
    ['f2', f2Y],
    ['f3', f3Y],
  ] as const) {
    walls.push(
      { id: `cp_rail_${tag}_w`, minX: 4.96, maxX: 5.14, minY: fy, maxY: fy + 1.05, minZ: -3.2, maxZ: 3.2, color: 0x1e293b, kind: 'railing', blocksCamera: false },
      { id: `cp_rail_${tag}_s`, minX: 5.1, maxX, minY: fy, maxY: fy + 1.05, minZ: 3.12, maxZ: 3.28, color: 0x1e293b, kind: 'railing', blocksCamera: false },
    );
  }

  const staircases: InteriorStaircase[] = [
    { id: 'cp_st_1', fromFloor: 1, toFloor: 2, minX: 5.2, maxX: 8.1, minZ: -3.2, maxZ: 3.2, yStart: 0, yEnd: f2Y, axis: 'z', direction: -1 },
    { id: 'cp_st_2', fromFloor: 2, toFloor: 3, minX: 5.2, maxX: 8.1, minZ: -3.2, maxZ: 3.2, yStart: f2Y, yEnd: f3Y, axis: 'z', direction: -1 },
  ];

  const elevators = [
    {
      id: 'cp_elev',
      x: 1.8,
      z: -5.6,
      width: 2.3,
      depth: 2.1,
      floors: [
        { floorNumber: 1, y: 0, label: 'Floor 1 · Grand Lobby', exitX: 1.8, exitZ: -3.8, exitYaw: Math.PI },
        { floorNumber: 2, y: f2Y, label: 'Floor 2 · Operations', exitX: 1.8, exitZ: -3.8, exitYaw: Math.PI },
        { floorNumber: 3, y: f3Y, label: 'Floor 3 · Executive Boardroom', exitX: 1.8, exitZ: -3.8, exitYaw: Math.PI },
      ],
    },
  ];

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.2, 2.6, maxZ, 'glass', accentColor),
    {
      id: 'cp_exec_door',
      label: 'CEO Suite Door',
      hingeX: -1.8,
      y: f3Y,
      hingeZ: -2.2,
      closedYaw: Math.PI * 0.5,
      openAngle: Math.PI * 0.48,
      width: 1.4,
      height: 2.4,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x38bdf8,
      style: 'glass',
    },
  ];

  const furniture: InteriorFurnitureProp[] = [
    // Floor 1 Grand Reception
    { id: 'cp_rec', kind: 'reception_desk', x: -3.0, y: 0, z: -2.8, rotY: 0, width: 4.4, height: 1.12, depth: 1.0, primaryColor: 0x1e293b, accentColor: 0xf59e0b },
    { id: 'cp_sofa1', kind: 'sofa', x: -6.4, y: 0, z: 2.5, rotY: Math.PI * 0.5, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x315f80 },
    { id: 'cp_pl1', kind: 'plant', x: -6.8, y: 0, z: 5.6, rotY: 0, width: 0.75, height: 1.75, depth: 0.75, primaryColor: 0x3b804a, blocksCamera: false },
    { id: 'cp_pl2', kind: 'plant', x: 2.6, y: 0, z: 5.6, rotY: 0, width: 0.75, height: 1.75, depth: 0.75, primaryColor: 0x3b804a, blocksCamera: false },
    // Floor 2 Operations Workstations
    { id: 'cp_op1', kind: 'desk', x: -5.2, y: f2Y, z: -3.8, rotY: 0, width: 2.0, height: 0.82, depth: 0.9, primaryColor: 0x475569 },
    { id: 'cp_op2', kind: 'desk', x: -1.6, y: f2Y, z: -3.8, rotY: 0, width: 2.0, height: 0.82, depth: 0.9, primaryColor: 0x475569 },
    { id: 'cp_op3', kind: 'desk', x: -5.2, y: f2Y, z: 2.8, rotY: Math.PI, width: 2.0, height: 0.82, depth: 0.9, primaryColor: 0x475569 },
    { id: 'cp_op4', kind: 'desk', x: -1.6, y: f2Y, z: 2.8, rotY: Math.PI, width: 2.0, height: 0.82, depth: 0.9, primaryColor: 0x475569 },
    // Floor 3 Boardroom & CEO Desk
    { id: 'cp_ceo', kind: 'desk', x: -5.2, y: f3Y, z: -3.4, rotY: 0, width: 2.5, height: 0.85, depth: 1.1, primaryColor: 0x4f3524 },
    { id: 'cp_board', kind: 'conference_table', x: 1.2, y: f3Y, z: 1.8, rotY: 0, width: 4.2, height: 0.84, depth: 1.75, primaryColor: 0x5c3c28 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'corporate',
    floorsCount: 3,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators,
    walls,
    doors,
    furniture,
    lights: [
      { x: -1.5, y: 3.4, z: 1.0, color: 0xfff8eb, intensity: 2.5, distance: 16 },
      { x: -2.0, y: f2Y + 3.4, z: 0, color: 0xf8fafc, intensity: 2.4, distance: 15 },
      { x: -3.8, y: f3Y + 3.4, z: -2.5, color: 0xffe8c4, intensity: 2.4, distance: 15 },
      { x: 1.5, y: f3Y + 3.4, z: 1.5, color: 0xfff6e5, intensity: 2.3, distance: 14 },
    ],
    ambientColor: 0xf7f9fc,
    wallColor: 0xd8e0e8,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildWorkshop(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -7.0;
  const maxX = 7.0;
  const minZ = -6.5;
  const maxZ = 6.5;
  const h = 4.2;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'ws', minX, maxX, minZ, maxZ, 0, h, 0x9ca3af, 2.2, 2.8, false, true);
  // Parts office partition on North-East
  addWallWithDoorGap(walls, 'ws_off_w', 'x', 2.0, minZ, -1.5, 0, h, 0x6b7280, 'partition', -3.6, 1.25, 2.4);
  addWallWithDoorGap(walls, 'ws_off_s', 'z', -1.5, 2.0, maxX, 0, h, 0x6b7280, 'partition');

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.2, 2.8, maxZ, 'metal', accentColor),
    {
      id: 'ws_off_door',
      label: 'Parts Office Door',
      hingeX: 2.0,
      y: 0,
      hingeZ: -4.22,
      closedYaw: Math.PI * 0.5,
      openAngle: Math.PI * 0.48,
      width: 1.24,
      height: 2.35,
      thickness: 0.08,
      isExitDoor: false,
      color: 0xb45309,
      style: 'metal',
    },
  ];

  const furniture: InteriorFurnitureProp[] = [
    { id: 'ws_lift', kind: 'car_lift', x: -3.4, y: 0, z: -1.6, rotY: 0, width: 3.1, height: 2.8, depth: 4.2, primaryColor: accentColor, accentColor: 0x334155 },
    { id: 'ws_bench1', kind: 'workbench', x: -6.0, y: 0, z: 2.2, rotY: Math.PI * 0.5, width: 3.2, height: 1.05, depth: 0.9, primaryColor: 0xb91c1c, accentColor: 0x64748b },
    { id: 'ws_rack', kind: 'shelf_rack', x: 5.8, y: 0, z: 1.4, rotY: 0, width: 1.1, height: 2.2, depth: 3.0, primaryColor: 0x475569, accentColor: 0xf59e0b },
    { id: 'ws_desk', kind: 'desk', x: 4.5, y: 0, z: -4.5, rotY: 0, width: 1.8, height: 0.85, depth: 0.85, primaryColor: 0x475569 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'industrial',
    subtype: 'workshop',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs: [{ id: 'ws_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'concrete' }],
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: -3.2, y: 3.8, z: -1.0, color: 0xf8fafc, intensity: 2.6, distance: 15 },
      { x: 3.5, y: 3.8, z: 2.0, color: 0xfff7ed, intensity: 2.2, distance: 13 },
      { x: 4.4, y: 3.8, z: -4.2, color: 0xfffbeb, intensity: 2.0, distance: 10 },
    ],
    ambientColor: 0xeff3f7,
    wallColor: 0x9ca3af,
    ceilingColor: 0x64748b,
    accentColor,
  };
}

function buildWarehouse(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.0;
  const maxX = 8.0;
  const minZ = -7.0;
  const maxZ = 7.0;
  const f2Y = 3.6;
  const roofY = 7.2;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'wh_f1', minX, maxX, minZ, maxZ, 0, f2Y, 0x8a939e, 2.2, 2.8, false, true);
  addPerimeterBox(walls, 'wh_f2', minX, maxX, minZ, maxZ, f2Y, roofY, 0x8a939e, 0, 2.8, true, true);

  // Mezzanine Supervisor Deck along North (z: -7.0..-1.8) + Steel Stairs on East (x: 4.8..7.5, z: -1.8..3.8)
  const floorSlabs: InteriorFloorSlab[] = [
    { id: 'wh_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: f2Y, surface: 'concrete' },
    { id: 'wh_fl2_mez', floorNumber: 2, minX, maxX, minZ, maxZ: -1.8, y: f2Y, ceilingY: roofY, surface: 'concrete' },
  ];

  walls.push(
    { id: 'wh_rail_s', minX, maxX: 4.8, minY: f2Y, maxY: f2Y + 1.05, minZ: -1.9, maxZ: -1.72, color: 0xf59e0b, kind: 'railing', blocksCamera: false },
  );

  // Supervisor Office on mezzanine West
  addWallWithDoorGap(walls, 'wh_sup_e', 'x', -1.8, minZ, -1.8, f2Y, roofY, 0x64748b, 'partition', -4.4, 1.25, f2Y + 2.35);

  const staircases: InteriorStaircase[] = [
    { id: 'wh_st', fromFloor: 1, toFloor: 2, minX: 4.8, maxX: 7.5, minZ: -1.8, maxZ: 3.8, yStart: 0, yEnd: f2Y, axis: 'z', direction: -1 },
  ];

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.2, 2.8, maxZ, 'metal', accentColor),
    {
      id: 'wh_sup_door',
      label: 'Supervisor Office Door',
      hingeX: -1.8,
      y: f2Y,
      hingeZ: -5.02,
      closedYaw: Math.PI * 0.5,
      openAngle: Math.PI * 0.48,
      width: 1.24,
      height: 2.32,
      thickness: 0.08,
      isExitDoor: false,
      color: 0xd97706,
      style: 'metal',
    },
    ...(buildingId === 'ind_warehouse'
      ? [
          {
            id: 'wh_rooftop_door',
            label: 'Rooftop Helipad Door',
            hingeX: 5.45,
            y: f2Y,
            hingeZ: minZ + 0.08,
            closedYaw: 0,
            openAngle: Math.PI * 0.48,
            width: 1.35,
            height: 2.35,
            thickness: 0.08,
            isExitDoor: false,
            color: 0x0ea5e9,
            style: 'metal' as const,
            rooftopTarget: {
              rooftopId: 'roof_ind_warehouse',
              x: 72.5,
              y: 7.72,
              z: -20.6,
              yaw: 2.425,
            },
          },
        ]
      : []),
  ];

  const furniture: InteriorFurnitureProp[] = [
    { id: 'wh_r1', kind: 'shelf_rack', x: -5.6, y: 0, z: -2.0, rotY: 0, width: 1.4, height: 2.6, depth: 5.5, primaryColor: 0xc2410c, accentColor: 0xd97706 },
    { id: 'wh_r2', kind: 'shelf_rack', x: -1.6, y: 0, z: -2.0, rotY: 0, width: 1.4, height: 2.6, depth: 5.5, primaryColor: 0x2563eb, accentColor: 0xd97706 },
    { id: 'wh_wb', kind: 'workbench', x: 2.4, y: 0, z: 2.2, rotY: 0, width: 2.6, height: 1.0, depth: 0.9, primaryColor: 0x475569 },
    // Mezzanine
    { id: 'wh_desk', kind: 'desk', x: -4.8, y: f2Y, z: -4.8, rotY: 0, width: 2.0, height: 0.85, depth: 0.9, primaryColor: 0x334155 },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'industrial',
    subtype: 'warehouse',
    floorsCount: 2,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: -3.2, y: 3.4, z: 1.5, color: 0xf8fafc, intensity: 2.5, distance: 15 },
      { x: 2.5, y: 3.4, z: -1.5, color: 0xf8fafc, intensity: 2.3, distance: 14 },
      { x: -2.5, y: f2Y + 3.2, z: -4.5, color: 0xfff7ed, intensity: 2.3, distance: 13 },
    ],
    ambientColor: 0xecf1f6,
    wallColor: 0x8a939e,
    ceilingColor: 0x64748b,
    accentColor,
  };
}

function buildFactory(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -7.5;
  const maxZ = 7.5;
  const f2Y = 3.8;
  const roofY = 7.6;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'fc_f1', minX, maxX, minZ, maxZ, 0, f2Y, 0x8c877f, 2.2, 2.8, false, true);
  addPerimeterBox(walls, 'fc_f2', minX, maxX, minZ, maxZ, f2Y, roofY, 0x8c877f, 0, 2.8, true, true);

  // Control Catwalk Gallery on Floor 2 (North end z: -7.5..-2.0)
  const floorSlabs: InteriorFloorSlab[] = [
    { id: 'fc_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: f2Y, surface: 'concrete' },
    { id: 'fc_fl2', floorNumber: 2, minX, maxX, minZ, maxZ: -2.0, y: f2Y, ceilingY: roofY, surface: 'concrete' },
  ];
  walls.push(
    { id: 'fc_rail_s', minX, maxX: 5.0, minY: f2Y, maxY: f2Y + 1.05, minZ: -2.1, maxZ: -1.92, color: 0xf59e0b, kind: 'railing', blocksCamera: false },
  );

  // Glass Control Room on Floor 2 West
  addWallWithDoorGap(walls, 'fc_ctrl_e', 'x', -1.4, minZ, -2.0, f2Y, roofY, 0x475569, 'glass', -4.6, 1.3, f2Y + 2.4);

  const staircases: InteriorStaircase[] = [
    { id: 'fc_st', fromFloor: 1, toFloor: 2, minX: 5.1, maxX: 7.9, minZ: -2.0, maxZ: 3.8, yStart: 0, yEnd: f2Y, axis: 'z', direction: -1 },
  ];

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.2, 2.8, maxZ, 'metal', accentColor),
    {
      id: 'fc_ctrl_door',
      label: 'Control Booth Door',
      hingeX: -1.4,
      y: f2Y,
      hingeZ: -5.25,
      closedYaw: Math.PI * 0.5,
      openAngle: Math.PI * 0.48,
      width: 1.28,
      height: 2.38,
      thickness: 0.08,
      isExitDoor: false,
      color: 0x38bdf8,
      style: 'glass',
    },
  ];

  const furniture: InteriorFurnitureProp[] = [
    { id: 'fc_m1', kind: 'machinery', x: -4.8, y: 0, z: -2.0, rotY: 0, width: 2.6, height: 2.5, depth: 5.0, primaryColor: accentColor, accentColor: 0x334155 },
    { id: 'fc_m2', kind: 'machinery', x: 0.4, y: 0, z: -2.5, rotY: 0, width: 2.4, height: 2.4, depth: 4.2, primaryColor: 0x3b6991, accentColor: 0x334155 },
    { id: 'fc_wb', kind: 'workbench', x: 3.2, y: 0, z: 3.5, rotY: 0, width: 2.8, height: 1.0, depth: 0.9, primaryColor: 0x475569 },
    // Control Booth
    { id: 'fc_ctrl_desk', kind: 'desk', x: -5.0, y: f2Y, z: -5.2, rotY: 0, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x1e293b },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'industrial',
    subtype: 'factory',
    floorsCount: 2,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: -2.5, y: 3.5, z: 1.5, color: 0xfff4de, intensity: 2.5, distance: 16 },
      { x: 2.5, y: 3.5, z: -1.0, color: 0xf8fafc, intensity: 2.3, distance: 14 },
      { x: -3.5, y: f2Y + 3.4, z: -4.8, color: 0xf0f9ff, intensity: 2.4, distance: 14 },
    ],
    ambientColor: 0xf0eee9,
    wallColor: 0x8c877f,
    ceilingColor: 0x57534e,
    accentColor,
  };
}

function buildRewardCenter(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -7.5;
  const maxZ = 7.5;
  const h = 4.6;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'rc', minX, maxX, minZ, maxZ, 0, h, 0x1e293b, 2.1, 2.6, true, true);

  const doors: InteriorDoorSpec[] = [
    makeExitDoor('exit_door', 2.1, 2.6, maxZ, 'glass', accentColor),
  ];

  const furniture: InteriorFurnitureProp[] = [
    // Central interactive 3D Reward Studio & KP Redemption Kiosk
    {
      id: 'rc_main_kiosk',
      kind: 'reward_kiosk',
      x: 0,
      y: 0,
      z: -3.2,
      rotY: 0,
      width: 2.6,
      height: 2.35,
      depth: 1.4,
      primaryColor: 0x0f172a,
      accentColor,
      blocksCamera: false,
    },
    // Left Clothing Zone: Wardrobe Racks
    {
      id: 'rc_rack_1',
      kind: 'clothing_rack',
      x: -5.4,
      y: 0,
      z: -2.4,
      rotY: Math.PI * 0.5,
      width: 2.4,
      height: 1.85,
      depth: 0.75,
      primaryColor: 0x38bdf8,
      accentColor: 0xe2e8f0,
    },
    {
      id: 'rc_rack_2',
      kind: 'clothing_rack',
      x: -5.4,
      y: 0,
      z: 1.4,
      rotY: Math.PI * 0.5,
      width: 2.4,
      height: 1.85,
      depth: 0.75,
      primaryColor: 0xa855f7,
      accentColor: 0xe2e8f0,
    },
    // Right Accessory Zone: Illuminated Vitrine Display Cases
    {
      id: 'rc_case_1',
      kind: 'display_case',
      x: 5.4,
      y: 0,
      z: -2.4,
      rotY: -Math.PI * 0.5,
      width: 2.2,
      height: 1.65,
      depth: 0.9,
      primaryColor: 0x0f172a,
      accentColor: 0xfbbf24,
    },
    {
      id: 'rc_case_2',
      kind: 'display_case',
      x: 5.4,
      y: 0,
      z: 1.4,
      rotY: -Math.PI * 0.5,
      width: 2.2,
      height: 1.65,
      depth: 0.9,
      primaryColor: 0x0f172a,
      accentColor: 0x38bdf8,
    },
    // Front Showcase Character Podiums / Mannequin Stands (also trigger 3D Shop)
    {
      id: 'rc_mannequin_w',
      kind: 'mannequin_stand',
      x: -3.2,
      y: 0,
      z: -5.4,
      rotY: 0.32,
      width: 1.2,
      height: 2.05,
      depth: 1.2,
      primaryColor: 0x38bdf8,
      accentColor,
      blocksCamera: false,
    },
    {
      id: 'rc_mannequin_e',
      kind: 'mannequin_stand',
      x: 3.2,
      y: 0,
      z: -5.4,
      rotY: -0.32,
      width: 1.2,
      height: 2.05,
      depth: 1.2,
      primaryColor: 0xec4899,
      accentColor,
      blocksCamera: false,
    },
    // Lounge seating & ornamental greenery
    {
      id: 'rc_sofa',
      kind: 'sofa',
      x: -5.8,
      y: 0,
      z: 5.2,
      rotY: Math.PI * 0.75,
      width: 2.2,
      height: 0.9,
      depth: 0.9,
      primaryColor: 0x334155,
    },
    {
      id: 'rc_plant_1',
      kind: 'plant',
      x: 7.7,
      y: 0,
      z: 6.5,
      rotY: 0,
      width: 0.7,
      height: 1.5,
      depth: 0.7,
      primaryColor: 0x22c55e,
      blocksCamera: false,
    },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'commercial',
    subtype: 'reward_shop',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.0, yaw: 0 },
    floorSlabs: [
      { id: 'rc_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'marble' },
    ],
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: 0, y: 4.1, z: -2.8, color: 0xfef3c7, intensity: 2.8, distance: 16 },
      { x: -4.5, y: 4.1, z: 0.4, color: 0xe0f2fe, intensity: 2.3, distance: 13 },
      { x: 4.5, y: 4.1, z: 0.4, color: 0xfef3c7, intensity: 2.3, distance: 13 },
    ],
    ambientColor: 0xf8fafc,
    wallColor: 0x1e293b,
    ceilingColor: 0x0f172a,
    accentColor,
  };
}

function buildAirportTerminal(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -13.5;
  const maxX = 13.5;
  const minZ = -8.5;
  const maxZ = 8.5;
  const h = 5.6;
  const walls: InteriorWallBox[] = [];

  addPerimeterBox(walls, 'aptm', minX, maxX, minZ, maxZ, 0, h, 0xe2e8f0, 2.4, 2.7, true, true);
  // Glass security divider on West & East wings (keeps central Boarding Gate concourse wide open)
  addWallWithDoorGap(walls, 'aptm_sec_w', 'x', -5.6, minZ, 2.2, 0, h, 0x94a3b8, 'glass', -1.8, 2.0, 2.6);
  addWallWithDoorGap(walls, 'aptm_sec_e', 'x', 5.6, minZ, 2.2, 0, h, 0x94a3b8, 'glass', -1.8, 2.0, 2.6);

  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.4, 2.7, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    // Prominent Flight Boarding Desk in North Concourse (triggers FlightDepartureModal)
    {
      id: 'aptm_boarding_desk',
      kind: 'boarding_desk',
      x: 0,
      y: 0,
      z: -4.8,
      rotY: 0,
      width: 4.6,
      height: 1.15,
      depth: 1.2,
      primaryColor: 0x0f172a,
      accentColor,
    },
    // West Check-in & Luggage Counters
    {
      id: 'aptm_checkin_1',
      kind: 'reception_desk',
      x: -9.6,
      y: 0,
      z: -4.2,
      rotY: 0,
      width: 3.6,
      height: 1.08,
      depth: 0.95,
      primaryColor: 0x1e293b,
      accentColor: 0x38bdf8,
    },
    {
      id: 'aptm_checkin_sofa',
      kind: 'sofa',
      x: -9.8,
      y: 0,
      z: 3.8,
      rotY: Math.PI,
      width: 3.0,
      height: 0.88,
      depth: 0.95,
      primaryColor: 0x334155,
    },
    // Departure Lounge Seating & Cafe
    {
      id: 'aptm_lounge_sofa_w',
      kind: 'sofa',
      x: -3.2,
      y: 0,
      z: 1.5,
      rotY: Math.PI * 0.5,
      width: 2.8,
      height: 0.88,
      depth: 0.95,
      primaryColor: 0x1e3a5f,
    },
    {
      id: 'aptm_lounge_sofa_e',
      kind: 'sofa',
      x: 3.2,
      y: 0,
      z: 1.5,
      rotY: -Math.PI * 0.5,
      width: 2.8,
      height: 0.88,
      depth: 0.95,
      primaryColor: 0x1e3a5f,
    },
    {
      id: 'aptm_cafe_bar',
      kind: 'espresso_bar',
      x: 9.8,
      y: 0,
      z: -3.6,
      rotY: -Math.PI * 0.5,
      width: 3.6,
      height: 1.08,
      depth: 1.0,
      primaryColor: 0x5c3e2a,
      accentColor: 0xf59e0b,
    },
    {
      id: 'aptm_cafe_table',
      kind: 'coffee_table',
      x: 9.6,
      y: 0,
      z: 2.2,
      rotY: 0,
      width: 1.6,
      height: 0.72,
      depth: 1.1,
      primaryColor: 0x7c5438,
    },
    {
      id: 'aptm_pl_w',
      kind: 'plant',
      x: -12.0,
      y: 0,
      z: 6.8,
      rotY: 0,
      width: 0.75,
      height: 1.8,
      depth: 0.75,
      primaryColor: 0x2f7a44,
      blocksCamera: false,
    },
    {
      id: 'aptm_pl_e',
      kind: 'plant',
      x: 12.0,
      y: 0,
      z: 6.8,
      rotY: 0,
      width: 0.75,
      height: 1.8,
      depth: 0.75,
      primaryColor: 0x2f7a44,
      blocksCamera: false,
    },
  ];

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'airport_terminal',
    floorsCount: 1,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.2, yaw: 0 },
    floorSlabs: [
      { id: 'aptm_fl1', floorNumber: 1, minX, maxX, minZ, maxZ, y: 0, ceilingY: h, surface: 'marble' },
    ],
    staircases: [],
    elevators: [],
    walls,
    doors,
    furniture,
    lights: [
      { x: 0, y: 4.8, z: -2.0, color: 0xe0f2fe, intensity: 2.9, distance: 20 },
      { x: -8.5, y: 4.8, z: 0, color: 0xf8fafc, intensity: 2.4, distance: 16 },
      { x: 8.5, y: 4.8, z: 0, color: 0xfff0d4, intensity: 2.4, distance: 16 },
    ],
    ambientColor: 0xf8fafc,
    wallColor: 0xe2e8f0,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function carveFloorSlabsHole(
  floorSlabs: InteriorFloorSlab[],
  floorNum: number,
  hMinX: number,
  hMaxX: number,
  hMinZ: number,
  hMaxZ: number,
): void {
  for (let i = floorSlabs.length - 1; i >= 0; i--) {
    const s = floorSlabs[i];
    if (s.floorNumber !== floorNum) continue;
    const ox0 = Math.max(s.minX, hMinX);
    const ox1 = Math.min(s.maxX, hMaxX);
    const oz0 = Math.max(s.minZ, hMinZ);
    const oz1 = Math.min(s.maxZ, hMaxZ);
    if (ox1 - ox0 <= 0.05 || oz1 - oz0 <= 0.05) continue;

    const pieces: InteriorFloorSlab[] = [];
    if (ox0 - s.minX > 0.12) {
      pieces.push({ ...s, id: `${s.id}_w`, maxX: Number(ox0.toFixed(2)) });
    }
    if (s.maxX - ox1 > 0.12) {
      pieces.push({ ...s, id: `${s.id}_e`, minX: Number(ox1.toFixed(2)) });
    }
    if (oz0 - s.minZ > 0.12) {
      pieces.push({
        ...s,
        id: `${s.id}_n`,
        minX: Number(ox0.toFixed(2)),
        maxX: Number(ox1.toFixed(2)),
        maxZ: Number(oz0.toFixed(2)),
      });
    }
    if (s.maxZ - oz1 > 0.12) {
      pieces.push({
        ...s,
        id: `${s.id}_s`,
        minX: Number(ox0.toFixed(2)),
        maxX: Number(ox1.toFixed(2)),
        minZ: Number(oz1.toFixed(2)),
      });
    }
    floorSlabs.splice(i, 1, ...pieces);
  }
}

function buildMilitaryHq(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -6.5;
  const maxZ = 6.5;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.0, 2.5, maxZ, 'metal', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    { id: 'mil_rec', kind: 'reception_desk', x: -2.6, y: 0, z: -2.4, rotY: 0, width: 3.4, height: 1.08, depth: 0.95, primaryColor: 0x364533, accentColor: 0xfacc15 },
    { id: 'mil_rack1', kind: 'shelf_rack', x: -6.8, y: 0, z: -2.2, rotY: Math.PI * 0.5, width: 1.1, height: 2.1, depth: 3.6, primaryColor: 0x334155, accentColor: 0x22c55e },
    { id: 'mil_rack2', kind: 'shelf_rack', x: -6.8, y: 0, z: 2.0, rotY: Math.PI * 0.5, width: 1.1, height: 2.1, depth: 3.0, primaryColor: 0x334155, accentColor: 0x22c55e },
    { id: 'mil_wb1', kind: 'workbench', x: -1.8, y: 0, z: 2.6, rotY: 0, width: 2.6, height: 0.96, depth: 0.9, primaryColor: 0x1e293b, accentColor: 0x38bdf8 },
  ];
  const lights: InteriorLightSpec[] = [
    { x: -2.0, y: 3.25, z: 0.5, color: 0xf0fdf4, intensity: 2.4, distance: 15 },
  ];

  for (let f = 1; f <= 3; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    addPerimeterBox(walls, `mil_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0xcbd5c0, f === 1 ? 2.0 : 0, 2.5, true, true);
    floorSlabs.push({
      id: `mil_fl_${f}`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: f === 1 ? 'concrete' : 'tile',
    });
    if (f >= 2) {
      carveFloorSlabsHole(floorSlabs, f, 4.4, 7.6, -3.3, 3.3);
      walls.push(
        { id: `mil_rail_w_${f}`, minX: 4.32, maxX: 4.46, minY: fy, maxY: fy + 1.05, minZ: -3.3, maxZ: 3.3, color: 0x364533, kind: 'railing', blocksCamera: false },
        { id: `mil_rail_s_${f}`, minX: 4.4, maxX: 7.6, minY: fy, maxY: fy + 1.05, minZ: 3.24, maxZ: 3.38, color: 0x364533, kind: 'railing', blocksCamera: false },
      );
      lights.push({ x: -2.2, y: fy + 3.25, z: 0, color: 0xe0f2fe, intensity: 2.3, distance: 15 });
    }
    if (f === 2) {
      furniture.push(
        { id: 'mil_tac_tbl', kind: 'conference_table', x: -3.2, y: fy, z: -0.6, rotY: 0, width: 3.8, height: 0.85, depth: 1.8, primaryColor: 0x1e293b, accentColor: 0x22c55e },
        { id: 'mil_ops_1', kind: 'desk', x: -5.4, y: fy, z: -4.4, rotY: 0, width: 2.4, height: 0.85, depth: 0.9, primaryColor: 0x334155 },
        { id: 'mil_ops_2', kind: 'desk', x: -1.4, y: fy, z: -4.4, rotY: 0, width: 2.4, height: 0.85, depth: 0.9, primaryColor: 0x334155 },
      );
    } else if (f === 3) {
      furniture.push(
        { id: 'mil_gen_desk', kind: 'desk', x: -3.8, y: fy, z: -2.8, rotY: 0, width: 2.8, height: 0.86, depth: 1.05, primaryColor: 0x453021, accentColor: 0xfacc15 },
        { id: 'mil_gen_sofa', kind: 'sofa', x: -4.2, y: fy, z: 2.4, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x364533 },
        { id: 'mil_gen_case', kind: 'display_case', x: -6.8, y: fy, z: 0.0, rotY: Math.PI * 0.5, width: 1.0, height: 1.9, depth: 2.8, primaryColor: 0x1e293b, accentColor: 0xfbbf24 },
      );
    }
    if (f < 3) {
      staircases.push({
        id: `mil_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.5,
        maxX: 7.5,
        minZ: -3.2,
        maxZ: 3.2,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'military_hq',
    floorsCount: 3,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xedf2ea,
    wallColor: 0xcbd5c0,
    ceilingColor: 0xe2e8f0,
    accentColor,
  };
}

function buildSchoolCampus(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -6.5;
  const maxZ = 6.5;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.2, 2.55, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    { id: 'sch_rec', kind: 'reception_desk', x: -2.4, y: 0, z: -2.0, rotY: 0, width: 3.2, height: 1.04, depth: 0.9, primaryColor: 0x1d4ed8, accentColor: 0xfef3c7 },
    { id: 'sch_d1', kind: 'desk', x: -6.0, y: 0, z: 1.2, rotY: 0, width: 1.6, height: 0.78, depth: 0.8, primaryColor: 0xb45309 },
    { id: 'sch_d2', kind: 'desk', x: -3.2, y: 0, z: 1.2, rotY: 0, width: 1.6, height: 0.78, depth: 0.8, primaryColor: 0xb45309 },
    { id: 'sch_d3', kind: 'desk', x: -6.0, y: 0, z: 3.2, rotY: 0, width: 1.6, height: 0.78, depth: 0.8, primaryColor: 0xb45309 },
    { id: 'sch_d4', kind: 'desk', x: -3.2, y: 0, z: 3.2, rotY: 0, width: 1.6, height: 0.78, depth: 0.8, primaryColor: 0xb45309 },
  ];
  const lights: InteriorLightSpec[] = [
    { x: -2.0, y: 3.25, z: 0.5, color: 0xfffbeb, intensity: 2.4, distance: 15 },
  ];

  for (let f = 1; f <= 3; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    addPerimeterBox(walls, `sch_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0xfef9e7, f === 1 ? 2.2 : 0, 2.55, true, true);
    floorSlabs.push({
      id: `sch_fl_${f}`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: f === 3 ? 'wood' : 'tile',
    });
    if (f >= 2) {
      carveFloorSlabsHole(floorSlabs, f, 4.4, 7.6, -3.3, 3.3);
      walls.push(
        { id: `sch_rail_w_${f}`, minX: 4.32, maxX: 4.46, minY: fy, maxY: fy + 1.05, minZ: -3.3, maxZ: 3.3, color: 0x2563eb, kind: 'railing', blocksCamera: false },
        { id: `sch_rail_s_${f}`, minX: 4.4, maxX: 7.6, minY: fy, maxY: fy + 1.05, minZ: 3.24, maxZ: 3.38, color: 0x2563eb, kind: 'railing', blocksCamera: false },
      );
      lights.push({ x: -2.2, y: fy + 3.25, z: 0, color: 0xf8fafc, intensity: 2.3, distance: 15 });
    }
    if (f === 2) {
      // SMP Classroom & Science Workbenches
      furniture.push(
        { id: 'sch_smp_d1', kind: 'desk', x: -5.8, y: fy, z: -2.2, rotY: 0, width: 2.0, height: 0.8, depth: 0.85, primaryColor: 0x92400e },
        { id: 'sch_smp_d2', kind: 'desk', x: -2.4, y: fy, z: -2.2, rotY: 0, width: 2.0, height: 0.8, depth: 0.85, primaryColor: 0x92400e },
        { id: 'sch_smp_wb', kind: 'workbench', x: -4.2, y: fy, z: 1.8, rotY: 0, width: 3.4, height: 0.92, depth: 1.0, primaryColor: 0x334155, accentColor: 0x38bdf8 },
      );
    } else if (f === 3) {
      // SMA Library Wing & Principal Room
      furniture.push(
        { id: 'sch_sma_lib1', kind: 'shelf_rack', x: -6.8, y: fy, z: -1.6, rotY: Math.PI * 0.5, width: 0.95, height: 2.0, depth: 3.6, primaryColor: 0x78350f, accentColor: 0xf59e0b },
        { id: 'sch_sma_lib2', kind: 'shelf_rack', x: -6.8, y: fy, z: 2.4, rotY: Math.PI * 0.5, width: 0.95, height: 2.0, depth: 2.8, primaryColor: 0x78350f, accentColor: 0xf59e0b },
        { id: 'sch_sma_tbl', kind: 'conference_table', x: -2.4, y: fy, z: 0.2, rotY: 0, width: 3.2, height: 0.82, depth: 1.5, primaryColor: 0x7c583c },
      );
    }
    if (f < 3) {
      staircases.push({
        id: `sch_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.5,
        maxX: 7.5,
        minZ: -3.2,
        maxZ: 3.2,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'school_campus',
    floorsCount: 3,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xfffcf2,
    wallColor: 0xfef9e7,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildUniversity(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -6.5;
  const maxZ = 6.5;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.4, 2.6, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    { id: 'uni_rec', kind: 'reception_desk', x: -2.5, y: 0, z: -2.2, rotY: 0, width: 3.6, height: 1.08, depth: 0.95, primaryColor: 0x1e3a8a, accentColor: 0xf8fafc },
    { id: 'uni_lec1', kind: 'conference_table', x: -4.2, y: 0, z: 1.8, rotY: 0, width: 3.8, height: 0.82, depth: 1.4, primaryColor: 0x5c3e2a },
    { id: 'uni_pl1', kind: 'plant', x: -7.2, y: 0, z: 5.2, rotY: 0, width: 0.7, height: 1.6, depth: 0.7, primaryColor: 0x2f7d44, blocksCamera: false },
  ];
  const lights: InteriorLightSpec[] = [
    { x: -1.8, y: 3.25, z: 0.4, color: 0xf8fafc, intensity: 2.5, distance: 16 },
  ];

  for (let f = 1; f <= 3; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    addPerimeterBox(walls, `uni_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0xeef2f7, f === 1 ? 2.4 : 0, 2.6, true, true);
    floorSlabs.push({
      id: `uni_fl_${f}`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: f === 1 ? 'marble' : f === 3 ? 'wood' : 'carpet',
    });
    if (f >= 2) {
      carveFloorSlabsHole(floorSlabs, f, 4.4, 7.6, -3.3, 3.3);
      walls.push(
        { id: `uni_rail_w_${f}`, minX: 4.32, maxX: 4.46, minY: fy, maxY: fy + 1.05, minZ: -3.3, maxZ: 3.3, color: 0x1d4ed8, kind: 'railing', blocksCamera: false },
        { id: `uni_rail_s_${f}`, minX: 4.4, maxX: 7.6, minY: fy, maxY: fy + 1.05, minZ: 3.24, maxZ: 3.38, color: 0x1d4ed8, kind: 'railing', blocksCamera: false },
      );
      lights.push({ x: -2.0, y: fy + 3.25, z: 0, color: 0xf0f9ff, intensity: 2.4, distance: 15 });
    }
    if (f === 2) {
      // Science Research Lab & Study Library
      furniture.push(
        { id: 'uni_lab_wb', kind: 'workbench', x: -4.2, y: fy, z: -2.4, rotY: 0, width: 3.8, height: 0.96, depth: 1.05, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: 'uni_lib_rk1', kind: 'shelf_rack', x: -6.8, y: fy, z: 1.6, rotY: Math.PI * 0.5, width: 1.0, height: 2.1, depth: 3.4, primaryColor: 0x5c3e2a, accentColor: 0x0284c7 },
        { id: 'uni_stu_d1', kind: 'desk', x: -2.4, y: fy, z: 1.8, rotY: Math.PI, width: 2.2, height: 0.82, depth: 0.9, primaryColor: 0xe2e8f0 },
      );
    } else if (f === 3) {
      // Chancellor Senate Chamber & Honors Library
      furniture.push(
        { id: 'uni_senate', kind: 'conference_table', x: -3.6, y: fy, z: -0.6, rotY: 0, width: 4.0, height: 0.84, depth: 1.75, primaryColor: 0x452b19, accentColor: 0xfbbf24 },
        { id: 'uni_ch_desk', kind: 'desk', x: -5.4, y: fy, z: -4.4, rotY: 0, width: 2.4, height: 0.85, depth: 0.95, primaryColor: 0x3f2a1d },
        { id: 'uni_ch_sofa', kind: 'sofa', x: -2.2, y: fy, z: 2.6, rotY: Math.PI, width: 2.5, height: 0.9, depth: 0.95, primaryColor: 0x1e3a8a },
      );
    }
    if (f < 3) {
      staircases.push({
        id: `uni_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.5,
        maxX: 7.5,
        minZ: -3.2,
        maxZ: 3.2,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'university',
    floorsCount: 3,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xf4f8ff,
    wallColor: 0xeef2f7,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildGeoLab(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const isCaveHouse =
    buildingId === 'geo_rumah_gua_barat' || buildingId === 'geo_rumah_gua_timur';
  const isBazaar = buildingId === 'geo_crystal_bazaar';
  const isGranary = buildingId === 'geo_hydro_dome';
  const isTemple = buildingId === 'geo_reactor_hall';
  const isTavern = buildingId === 'geo_warung_makan_s';
  const isGuildhall = buildingId === 'geo_balai_tani_s';
  const isLostCityMuseum = buildingId === 'geo_museum_kota_hilang';

  const minX = isCaveHouse ? -7.0 : -8.5;
  const maxX = isCaveHouse ? 7.0 : 8.5;
  const minZ = isCaveHouse ? -5.0 : -6.5;
  const maxZ = isCaveHouse ? 5.0 : 6.5;
  const FLOOR_H = 3.6;
  const floorsCount = isCaveHouse || isTavern || isLostCityMuseum ? 2 : 3;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.4, 2.6, maxZ, 'wood', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [
    { x: -3.0, y: 3.15, z: -1.4, color: 0xfde68a, intensity: 2.9, distance: 18 },
    { x: 2.2, y: 3.15, z: 1.6, color: 0xfdba74, intensity: 2.4, distance: 16 },
  ];

  if (isCaveHouse) {
    // Cozy Cave Dwelling (Rumah Gua Yaodong-Jawa): wooden dipan bed, bale-bale sofa, low tea table, hearth & antique shelves (clear of east stair well)
    furniture.push(
      { id: `${buildingId}_bed1`, kind: 'bed', x: -4.6, y: 0, z: -2.8, rotY: Math.PI * 0.5, width: 2.0, height: 0.95, depth: 2.3, primaryColor: 0x991b1b, accentColor: 0xe7d3b0 },
      { id: `${buildingId}_sofa1`, kind: 'sofa', x: -0.9, y: 0, z: -3.7, rotY: 0, width: 2.5, height: 0.9, depth: 0.95, primaryColor: 0x78350f, accentColor: 0xd97706 },
      { id: `${buildingId}_tea1`, kind: 'coffee_table', x: -0.9, y: 0, z: -1.7, rotY: 0, width: 1.7, height: 0.5, depth: 0.95, primaryColor: 0x5c2d0c, accentColor: 0xb45309 },
      { id: `${buildingId}_hearth`, kind: 'kitchen_counter', x: -4.8, y: 0, z: 2.8, rotY: Math.PI * 0.5, width: 2.6, height: 0.9, depth: 0.9, primaryColor: 0x57534e, accentColor: 0x9a4c28 },
      { id: `${buildingId}_shelf`, kind: 'shelf_rack', x: 1.9, y: 0, z: -4.1, rotY: 0, width: 2.2, height: 1.9, depth: 0.72, primaryColor: 0x451a03, accentColor: 0xd97706 },
      { id: `${buildingId}_rack`, kind: 'clothing_rack', x: 4.9, y: 0, z: 4.0, rotY: 0, width: 2.0, height: 1.8, depth: 0.72, primaryColor: 0x991b1b, accentColor: 0xd97706 },
      { id: `${buildingId}_plant`, kind: 'plant', x: -2.6, y: 0, z: 3.8, rotY: 0, width: 0.75, height: 1.5, depth: 0.75, primaryColor: 0x3f6212, blocksCamera: false },
    );
  } else if (isLostCityMuseum) {
    // Balai Wisata Miniatur Kota Hilang Cina & Terakota: indoor twin Lost City + Terracotta Army diorama tables, relic racks & bamboo planters
    furniture.push(
      { id: 'mus_lostcity_diorama', kind: 'display_case', x: -4.2, y: 0, z: -1.4, rotY: 0, width: 3.4, height: 1.55, depth: 2.1, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'mus_warriors_diorama', kind: 'display_case', x: 0.8, y: 0, z: -1.4, rotY: 0, width: 3.4, height: 1.55, depth: 2.1, primaryColor: 0x5c2d0c, accentColor: 0x9a4c28 },
      { id: 'mus_rec', kind: 'reception_desk', x: -4.5, y: 0, z: 3.4, rotY: 0, width: 2.6, height: 1.0, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0xd97706 },
      { id: 'mus_shelf1', kind: 'shelf_rack', x: -1.8, y: 0, z: -5.2, rotY: 0, width: 3.6, height: 2.0, depth: 0.75, primaryColor: 0x451a03, accentColor: 0xd97706 },
      { id: 'mus_bench', kind: 'sofa', x: -1.6, y: 0, z: 1.8, rotY: Math.PI, width: 2.4, height: 0.85, depth: 0.9, primaryColor: 0x991b1b, accentColor: 0xf59e0b },
      { id: 'mus_pl1', kind: 'plant', x: -7.1, y: 0, z: -5.2, rotY: 0, width: 0.75, height: 1.75, depth: 0.75, primaryColor: 0x15803d, blocksCamera: false },
      { id: 'mus_pl2', kind: 'plant', x: 3.2, y: 0, z: 5.0, rotY: 0, width: 0.75, height: 1.75, depth: 0.75, primaryColor: 0x15803d, blocksCamera: false },
    );
  } else if (isBazaar) {
    // Traditional Chinese-Nusantara Indoor Market: wooden stalls, batik/silk cloth racks, spice & ceramic shelves
    furniture.push(
      { id: 'baz_stall_1', kind: 'kiosk', x: -4.8, y: 0, z: -2.4, rotY: 0, width: 3.4, height: 2.4, depth: 1.6, primaryColor: 0x7c2d12, accentColor: 0x991b1b },
      { id: 'baz_stall_2', kind: 'kiosk', x: 1.2, y: 0, z: -2.4, rotY: 0, width: 3.4, height: 2.4, depth: 1.6, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'baz_cloth_1', kind: 'clothing_rack', x: -5.4, y: 0, z: 2.2, rotY: Math.PI * 0.5, width: 2.6, height: 1.85, depth: 0.8, primaryColor: 0x991b1b, accentColor: 0xf59e0b },
      { id: 'baz_rack_1', kind: 'shelf_rack', x: 1.4, y: 0, z: 2.4, rotY: 0, width: 3.0, height: 1.8, depth: 0.85, primaryColor: 0x451a03, accentColor: 0x9a4c28 },
      { id: 'baz_plant_1', kind: 'plant', x: -7.1, y: 0, z: 5.0, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x3f6212, blocksCamera: false },
    );
  } else if (isGranary) {
    // Fujian Tulou & Lumbung Padi Granary: grain sorting benches, towering bamboo/wood grain racks
    furniture.push(
      { id: 'tul_wb1', kind: 'workbench', x: -4.2, y: 0, z: -2.0, rotY: 0, width: 3.2, height: 0.9, depth: 1.2, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'tul_rack1', kind: 'shelf_rack', x: -5.8, y: 0, z: 2.2, rotY: Math.PI * 0.5, width: 1.1, height: 2.1, depth: 3.4, primaryColor: 0x451a03, accentColor: 0xca8a04 },
      { id: 'tul_rack2', kind: 'shelf_rack', x: 1.2, y: 0, z: -4.0, rotY: 0, width: 3.4, height: 2.1, depth: 1.0, primaryColor: 0x451a03, accentColor: 0xd97706 },
      { id: 'tul_tbl1', kind: 'dining_table', x: 0.5, y: 0, z: 1.2, rotY: 0, width: 2.8, height: 0.82, depth: 1.1, primaryColor: 0x78350f, accentColor: 0xb45309 },
      { id: 'tul_pl1', kind: 'plant', x: -7.1, y: 0, z: 5.0, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x3f6212, blocksCamera: false },
    );
  } else if (isTemple) {
    // Kelenteng & Candi Ancestral Hall: ceremonial wooden altar table, lost-city relic display, incense shelves, bamboo planters
    furniture.push(
      { id: 'tmp_altar', kind: 'conference_table', x: -2.0, y: 0, z: -3.2, rotY: 0, width: 4.2, height: 0.98, depth: 1.4, primaryColor: 0x991b1b, accentColor: 0xf59e0b },
      { id: 'tmp_tea', kind: 'dining_table', x: -4.8, y: 0, z: 1.6, rotY: 0, width: 2.8, height: 0.78, depth: 1.1, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'tmp_relic', kind: 'display_case', x: 1.5, y: 0, z: 1.2, rotY: 0, width: 2.4, height: 1.5, depth: 1.4, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'tmp_shelf', kind: 'shelf_rack', x: 2.0, y: 0, z: -4.8, rotY: 0, width: 2.6, height: 1.8, depth: 0.75, primaryColor: 0x451a03, accentColor: 0xf59e0b },
      { id: 'tmp_pl1', kind: 'plant', x: -7.1, y: 0, z: -4.8, rotY: 0, width: 0.8, height: 1.8, depth: 0.8, primaryColor: 0x15803d, blocksCamera: false },
      { id: 'tmp_pl2', kind: 'plant', x: 3.4, y: 0, z: 4.8, rotY: 0, width: 0.8, height: 1.8, depth: 0.8, primaryColor: 0x15803d, blocksCamera: false },
    );
  } else if (isTavern) {
    // Kedai Mie, Tumpeng & Teh Hangat: open traditional hearth kitchen + timber dining tables
    furniture.push(
      { id: 'tav_hearth', kind: 'kitchen_counter', x: -4.6, y: 0, z: -4.0, rotY: 0, width: 3.6, height: 0.94, depth: 1.1, primaryColor: 0x57534e, accentColor: 0x9a4c28 },
      { id: 'tav_tbl1', kind: 'dining_table', x: -4.6, y: 0, z: 1.4, rotY: 0, width: 2.8, height: 0.82, depth: 1.1, primaryColor: 0x78350f, accentColor: 0xd97706 },
      { id: 'tav_tbl2', kind: 'dining_table', x: 0.6, y: 0, z: -1.4, rotY: 0, width: 2.8, height: 0.82, depth: 1.1, primaryColor: 0x5c2d0c, accentColor: 0xb45309 },
      { id: 'tav_shelf', kind: 'shelf_rack', x: 1.2, y: 0, z: -4.6, rotY: 0, width: 2.6, height: 1.75, depth: 0.75, primaryColor: 0x451a03, accentColor: 0xd97706 },
      { id: 'tav_pl', kind: 'plant', x: -7.1, y: 0, z: 5.0, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x3f6212, blocksCamera: false },
    );
  } else if (isGuildhall) {
    // Balai Subak & Lumbung Rempah: spice drying workbench, storage racks, farmer council table
    furniture.push(
      { id: 'subak_tbl', kind: 'conference_table', x: -2.2, y: 0, z: -2.0, rotY: 0, width: 3.6, height: 0.85, depth: 1.5, primaryColor: 0x5c2d0c, accentColor: 0x15803d },
      { id: 'subak_wb', kind: 'workbench', x: -5.2, y: 0, z: 2.2, rotY: 0, width: 3.0, height: 0.88, depth: 1.0, primaryColor: 0x78350f, accentColor: 0xd97706 },
      { id: 'subak_rack', kind: 'shelf_rack', x: 1.6, y: 0, z: -4.5, rotY: 0, width: 2.8, height: 1.9, depth: 0.8, primaryColor: 0x451a03, accentColor: 0x15803d },
      { id: 'subak_pl', kind: 'plant', x: -7.1, y: 0, z: 5.0, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x15803d, blocksCamera: false },
    );
  } else {
    // Balai Teh, Jamu & Tabib Kuno (geo_research_hq): apothecary wood counter, tea tables, herbal racks & relic table
    furniture.push(
      { id: 'geo_rec', kind: 'reception_desk', x: -2.4, y: 0, z: -2.0, rotY: 0, width: 3.4, height: 1.02, depth: 0.95, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'geo_wb1', kind: 'dining_table', x: -4.8, y: 0, z: 1.5, rotY: 0, width: 3.0, height: 0.85, depth: 1.1, primaryColor: 0x78350f, accentColor: 0xb45309 },
      { id: 'geo_relic', kind: 'display_case', x: 1.6, y: 0, z: 1.2, rotY: 0, width: 2.2, height: 1.5, depth: 1.3, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      { id: 'geo_disp1', kind: 'shelf_rack', x: 1.8, y: 0, z: -4.2, rotY: 0, width: 2.8, height: 1.55, depth: 0.75, primaryColor: 0x451a03, accentColor: 0xd97706 },
      { id: 'geo_pl1', kind: 'plant', x: -7.1, y: 0, z: 5.0, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x3f6212, blocksCamera: false },
    );
  }

  const stairMinX = isCaveHouse ? 3.5 : 4.5;
  const stairMaxX = isCaveHouse ? 6.2 : 7.5;
  const stairMinZ = isCaveHouse ? -2.6 : -3.2;
  const stairMaxZ = isCaveHouse ? 2.6 : 3.2;

  for (let f = 1; f <= floorsCount; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    addPerimeterBox(walls, `geo_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0xeadbc4, f === 1 ? 2.4 : 0, 2.6, true, true);
    floorSlabs.push({
      id: `geo_fl_${f}`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: 'wood',
    });
    if (f >= 2) {
      carveFloorSlabsHole(floorSlabs, f, stairMinX - 0.1, stairMaxX + 0.1, stairMinZ - 0.1, stairMaxZ + 0.1);
      walls.push(
        { id: `geo_rail_w_${f}`, minX: stairMinX - 0.18, maxX: stairMinX - 0.04, minY: fy, maxY: fy + 1.05, minZ: stairMinZ, maxZ: stairMaxZ, color: 0x991b1b, kind: 'railing', blocksCamera: false },
        { id: `geo_rail_s_${f}`, minX: stairMinX - 0.1, maxX: stairMaxX + 0.1, minY: fy, maxY: fy + 1.05, minZ: stairMaxZ + 0.04, maxZ: stairMaxZ + 0.18, color: 0x991b1b, kind: 'railing', blocksCamera: false },
      );
      lights.push(
        { x: -2.6, y: fy + 3.15, z: -0.8, color: 0xfef3c7, intensity: 2.7, distance: 17 },
        { x: 2.0, y: fy + 3.15, z: 1.5, color: 0xfdba74, intensity: 2.2, distance: 15 },
      );
    }
    if (f === 2) {
      if (isCaveHouse) {
        furniture.push(
          { id: `${buildingId}_f2_bed`, kind: 'bed', x: -4.2, y: fy, z: -2.2, rotY: 0, width: 2.0, height: 0.95, depth: 2.2, primaryColor: 0x7c2d12, accentColor: 0xfef3c7 },
          { id: `${buildingId}_f2_tea`, kind: 'coffee_table', x: -0.6, y: fy, z: 1.6, rotY: 0, width: 1.8, height: 0.52, depth: 1.0, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
          { id: `${buildingId}_f2_rack`, kind: 'shelf_rack', x: 0.8, y: fy, z: -3.6, rotY: 0, width: 2.2, height: 1.8, depth: 0.72, primaryColor: 0x451a03, accentColor: 0xd97706 },
        );
      } else if (isLostCityMuseum) {
        furniture.push(
          { id: 'mus_f2_diorama', kind: 'display_case', x: -3.6, y: fy, z: -1.6, rotY: 0, width: 3.4, height: 1.55, depth: 1.8, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
          { id: 'mus_f2_tea', kind: 'dining_table', x: -3.6, y: fy, z: 2.4, rotY: 0, width: 3.0, height: 0.84, depth: 1.1, primaryColor: 0x78350f, accentColor: 0xd97706 },
          { id: 'mus_f2_shelf', kind: 'shelf_rack', x: 0.4, y: fy, z: -4.8, rotY: 0, width: 3.0, height: 1.9, depth: 0.75, primaryColor: 0x451a03, accentColor: 0xd97706 },
          { id: 'mus_f2_pl', kind: 'plant', x: -7.1, y: fy, z: 4.8, rotY: 0, width: 0.75, height: 1.65, depth: 0.75, primaryColor: 0x15803d, blocksCamera: false },
        );
      } else {
        furniture.push(
          { id: `${buildingId}_f2_tea`, kind: 'dining_table', x: -4.2, y: fy, z: -2.2, rotY: 0, width: 3.4, height: 0.85, depth: 1.2, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
          { id: `${buildingId}_f2_rack`, kind: 'shelf_rack', x: -6.8, y: fy, z: 1.8, rotY: Math.PI * 0.5, width: 1.0, height: 2.0, depth: 3.0, primaryColor: 0x451a03, accentColor: 0xd97706 },
          { id: `${buildingId}_f2_bed`, kind: 'bed', x: 0.4, y: fy, z: 3.2, rotY: 0, width: 2.0, height: 0.95, depth: 2.1, primaryColor: 0x991b1b, accentColor: 0xfef3c7 },
        );
      }
    } else if (f === 3) {
      furniture.push(
        { id: `${buildingId}_f3_conf`, kind: 'conference_table', x: -3.4, y: fy, z: 0, rotY: 0, width: 3.6, height: 0.84, depth: 1.6, primaryColor: 0x451a03, accentColor: 0xd97706 },
        { id: `${buildingId}_f3_sofa`, kind: 'sofa', x: 0.5, y: fy, z: -4.2, rotY: 0, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x7c2d12, accentColor: 0xd97706 },
        { id: `${buildingId}_f3_relic`, kind: 'display_case', x: -4.6, y: fy, z: 3.8, rotY: 0, width: 2.2, height: 1.45, depth: 1.2, primaryColor: 0x5c2d0c, accentColor: 0xd97706 },
      );
    }
    if (f < floorsCount) {
      staircases.push({
        id: `geo_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: stairMinX,
        maxX: stairMaxX,
        minZ: stairMinZ,
        maxZ: stairMaxZ,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'geo_lab',
    floorsCount,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xfef3c7,
    wallColor: 0xeadbc4,
    ceilingColor: 0x452714,
    accentColor,
  };
}

function buildSpaceStation(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -8.5;
  const maxX = 8.5;
  const minZ = -6.5;
  const maxZ = 6.5;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.4, 2.6, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    { id: 'spc_cmd', kind: 'reception_desk', x: -2.4, y: 0, z: -2.2, rotY: 0, width: 3.8, height: 1.06, depth: 0.95, primaryColor: 0xe2e8f0, accentColor: 0x38bdf8 },
    { id: 'spc_wb1', kind: 'workbench', x: -4.8, y: 0, z: 1.8, rotY: 0, width: 3.2, height: 0.96, depth: 1.0, primaryColor: 0x0f172a, accentColor },
    { id: 'spc_disp', kind: 'display_case', x: 1.8, y: 0, z: -4.2, rotY: 0, width: 2.8, height: 1.35, depth: 0.85, primaryColor: 0x1e293b, accentColor: 0x38bdf8 },
  ];
  const lights: InteriorLightSpec[] = [
    { x: -1.8, y: 3.25, z: 0.4, color: 0xe0f2fe, intensity: 2.7, distance: 17 },
  ];

  for (let f = 1; f <= 3; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    addPerimeterBox(walls, `spc_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0xe2e8f0, f === 1 ? 2.4 : 0, 2.6, true, true);
    floorSlabs.push({
      id: `spc_fl_${f}`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: 'tile',
    });
    if (f >= 2) {
      carveFloorSlabsHole(floorSlabs, f, 4.4, 7.6, -3.3, 3.3);
      walls.push(
        { id: `spc_rail_w_${f}`, minX: 4.32, maxX: 4.46, minY: fy, maxY: fy + 1.05, minZ: -3.3, maxZ: 3.3, color: 0x38bdf8, kind: 'railing', blocksCamera: false },
        { id: `spc_rail_s_${f}`, minX: 4.4, maxX: 7.6, minY: fy, maxY: fy + 1.05, minZ: 3.24, maxZ: 3.38, color: 0x38bdf8, kind: 'railing', blocksCamera: false },
      );
      lights.push({ x: -2.0, y: fy + 3.25, z: 0, color: 0xbae6fd, intensity: 2.6, distance: 16 });
    }
    if (f === 2) {
      furniture.push(
        { id: 'spc_f2_wb', kind: 'workbench', x: -4.2, y: fy, z: -2.2, rotY: 0, width: 3.8, height: 0.96, depth: 1.05, primaryColor: 0x1e293b, accentColor: 0x22d3ee },
        { id: 'spc_f2_sofa', kind: 'sofa', x: -2.5, y: fy, z: 2.0, rotY: Math.PI, width: 2.6, height: 0.9, depth: 0.95, primaryColor: 0x0284c7 },
      );
    } else if (f === 3) {
      furniture.push(
        { id: 'spc_f3_conf', kind: 'conference_table', x: -3.4, y: fy, z: 0, rotY: 0, width: 3.8, height: 0.84, depth: 1.6, primaryColor: 0xf1f5f9, accentColor: 0x38bdf8 },
      );
    }
    if (f < 3) {
      staircases.push({
        id: `spc_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.5,
        maxX: 7.5,
        minZ: -3.2,
        maxZ: 3.2,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'space_station',
    floorsCount: 3,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xe0f2fe,
    wallColor: 0xf1f5f9,
    ceilingColor: 0xf8fafc,
    accentColor,
  };
}

function buildAquaPalace(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -9.0;
  const maxX = 9.0;
  const minZ = -7.0;
  const maxZ = 7.0;
  const FLOOR_H = 3.6;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.4, 2.7, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    { id: 'aq_rec', kind: 'reception_desk', x: -2.6, y: 0, z: -2.4, rotY: 0, width: 4.0, height: 1.06, depth: 0.95, primaryColor: 0x0c4a6e, accentColor },
    { id: 'aq_disp1', kind: 'display_case', x: -5.2, y: 0, z: 2.2, rotY: 0, width: 2.9, height: 1.38, depth: 0.9, primaryColor: 0x164e63, accentColor: 0x22d3ee },
    { id: 'aq_disp2', kind: 'display_case', x: 1.4, y: 0, z: -4.4, rotY: 0, width: 3.1, height: 1.38, depth: 0.9, primaryColor: 0x164e63, accentColor: 0x2dd4bf },
  ];
  const lights: InteriorLightSpec[] = [
    { x: -1.6, y: 3.25, z: 0.2, color: 0xa5f3fc, intensity: 2.9, distance: 18 },
  ];

  for (let f = 1; f <= 3; f++) {
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    addPerimeterBox(walls, `aq_f${f}`, minX, maxX, minZ, maxZ, fy, ceilY, 0x134e4a, f === 1 ? 2.4 : 0, 2.7, true, true);
    floorSlabs.push({
      id: `aq_fl_${f}`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: 'tile',
    });
    if (f >= 2) {
      carveFloorSlabsHole(floorSlabs, f, 4.6, 8.0, -3.5, 3.5);
      walls.push(
        { id: `aq_rail_w_${f}`, minX: 4.52, maxX: 4.66, minY: fy, maxY: fy + 1.05, minZ: -3.5, maxZ: 3.5, color: accentColor, kind: 'railing', blocksCamera: false },
        { id: `aq_rail_s_${f}`, minX: 4.6, maxX: 8.0, minY: fy, maxY: fy + 1.05, minZ: 3.44, maxZ: 3.58, color: accentColor, kind: 'railing', blocksCamera: false },
      );
      lights.push({ x: -2.0, y: fy + 3.25, z: 0, color: 0x67e8f9, intensity: 2.7, distance: 17 });
    }
    if (f === 2) {
      furniture.push(
        { id: 'aq_f2_wb', kind: 'workbench', x: -4.4, y: fy, z: -2.2, rotY: 0, width: 3.8, height: 0.96, depth: 1.05, primaryColor: 0x0f172a, accentColor: 0x38bdf8 },
        { id: 'aq_f2_sofa', kind: 'sofa', x: -2.4, y: fy, z: 2.2, rotY: Math.PI, width: 2.8, height: 0.9, depth: 0.95, primaryColor: 0x0284c7 },
      );
    } else if (f === 3) {
      furniture.push(
        { id: 'aq_f3_conf', kind: 'conference_table', x: -3.4, y: fy, z: 0, rotY: 0, width: 4.0, height: 0.84, depth: 1.65, primaryColor: 0xecfeff, accentColor },
      );
    }
    if (f < 3) {
      staircases.push({
        id: `aq_st_${f}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: 4.7,
        maxX: 7.9,
        minZ: -3.4,
        maxZ: 3.4,
        yStart: fy,
        yEnd: ceilY,
        axis: 'z',
        direction: -1,
      });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'aqua_palace',
    floorsCount: 3,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: maxZ - 2.05, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xcffafe,
    wallColor: 0x0e7490,
    ceilingColor: 0x083344,
    accentColor,
  };
}

export interface OceanariumSeabedFloorSpec {
  floorNumber: number;
  depthLabel: string;
  title: string;
  subtitle: string;
  label: string;
  waterColor: number;
  emissiveColor: number;
  backdropColor: number;
  accentHex: string;
  biome:
    | 'coral'
    | 'kelp'
    | 'lagoon'
    | 'pelagic'
    | 'giants'
    | 'arctic'
    | 'twilight'
    | 'mola'
    | 'midnight'
    | 'hadal';
  westSpecies: Array<{ species: 'dolphin' | 'turtle' | 'shark' | 'whale' | 'jellyfish' | 'manta_ray' | 'reef_fish' | 'orca' | 'hammerhead' | 'narwhal' | 'swordfish' | 'sunfish' | 'lionfish' | 'seahorse' | 'octopus' | 'giant_squid' | 'anglerfish'; variant?: number; scale?: number }>;
  eastSpecies: Array<{ species: 'dolphin' | 'turtle' | 'shark' | 'whale' | 'jellyfish' | 'manta_ray' | 'reef_fish' | 'orca' | 'hammerhead' | 'narwhal' | 'swordfish' | 'sunfish' | 'lionfish' | 'seahorse' | 'octopus' | 'giant_squid' | 'anglerfish'; variant?: number; scale?: number }>;
}

export const OCEANARIUM_SEABED_FLOORS: OceanariumSeabedFloorSpec[] = [
  {
    floorNumber: -1,
    depthLabel: '-4m',
    title: 'B1 · ZONA TERUMBU KARANG TROPIS',
    subtitle: 'Segitiga Karang Nusantara · Kuda Laut, Lionfish & Penyu Hijau',
    label: 'B1 · Terumbu Karang Tropis',
    waterColor: 0x06b6d4,
    emissiveColor: 0x0891b2,
    backdropColor: 0x083344,
    accentHex: '#22d3ee',
    biome: 'coral',
    westSpecies: [
      { species: 'reef_fish', variant: 0, scale: 1.0 },
      { species: 'reef_fish', variant: 1, scale: 0.95 },
      { species: 'seahorse', variant: 0, scale: 0.95 },
      { species: 'seahorse', variant: 1, scale: 0.9 },
      { species: 'turtle', variant: 0, scale: 0.7 },
    ],
    eastSpecies: [
      { species: 'lionfish', variant: 0, scale: 0.92 },
      { species: 'lionfish', variant: 1, scale: 0.88 },
      { species: 'reef_fish', variant: 2, scale: 1.0 },
      { species: 'reef_fish', variant: 3, scale: 0.94 },
      { species: 'seahorse', variant: 0, scale: 0.92 },
    ],
  },
  {
    floorNumber: -2,
    depthLabel: '-8m',
    title: 'B2 · HUTAN KELP SAMUDRA PASIFIK',
    subtitle: 'Hutan Ganggang Raksasa · Lumba-lumba, Penyu & Ikan Karang',
    label: 'B2 · Hutan Kelp Pasifik',
    waterColor: 0x0d9488,
    emissiveColor: 0x0f766e,
    backdropColor: 0x042f2e,
    accentHex: '#2dd4bf',
    biome: 'kelp',
    westSpecies: [
      { species: 'dolphin', variant: 0, scale: 0.7 },
      { species: 'turtle', variant: 0, scale: 0.72 },
      { species: 'reef_fish', variant: 1, scale: 1.0 },
      { species: 'reef_fish', variant: 0, scale: 0.95 },
    ],
    eastSpecies: [
      { species: 'lionfish', variant: 0, scale: 0.9 },
      { species: 'turtle', variant: 0, scale: 0.7 },
      { species: 'dolphin', variant: 0, scale: 0.68 },
      { species: 'reef_fish', variant: 2, scale: 0.98 },
    ],
  },
  {
    floorNumber: -3,
    depthLabel: '-12m',
    title: 'B3 · LAGUNA PARI MANTA & LUMBA-LUMBA',
    subtitle: 'Terowongan Arus Hangat · Pari Manta, Lumba-lumba & Penyu',
    label: 'B3 · Laguna Pari Manta',
    waterColor: 0x0284c7,
    emissiveColor: 0x0369a1,
    backdropColor: 0x082f49,
    accentHex: '#38bdf8',
    biome: 'lagoon',
    westSpecies: [
      { species: 'manta_ray', variant: 0, scale: 0.76 },
      { species: 'manta_ray', variant: 0, scale: 0.68 },
      { species: 'dolphin', variant: 0, scale: 0.72 },
      { species: 'turtle', variant: 0, scale: 0.68 },
    ],
    eastSpecies: [
      { species: 'dolphin', variant: 0, scale: 0.74 },
      { species: 'dolphin', variant: 0, scale: 0.66 },
      { species: 'manta_ray', variant: 0, scale: 0.74 },
      { species: 'reef_fish', variant: 3, scale: 0.96 },
    ],
  },
  {
    floorNumber: -4,
    depthLabel: '-16m',
    title: 'B4 · ZONA HIU SAMUDRA & IKAN PEDANG',
    subtitle: 'Arus Pelagis Terbuka · Hiu Karang, Hiu Martil & Swordfish',
    label: 'B4 · Zona Hiu & Pedang',
    waterColor: 0x0369a1,
    emissiveColor: 0x075985,
    backdropColor: 0x0c243e,
    accentHex: '#60a5fa',
    biome: 'pelagic',
    westSpecies: [
      { species: 'shark', variant: 0, scale: 0.72 },
      { species: 'hammerhead', variant: 0, scale: 0.72 },
      { species: 'swordfish', variant: 0, scale: 0.78 },
    ],
    eastSpecies: [
      { species: 'hammerhead', variant: 0, scale: 0.7 },
      { species: 'shark', variant: 0, scale: 0.7 },
      { species: 'swordfish', variant: 0, scale: 0.76 },
      { species: 'swordfish', variant: 0, scale: 0.68 },
    ],
  },
  {
    floorNumber: -5,
    depthLabel: '-20m',
    title: 'B5 · PERAIRAN TERBUKA PAUS & ORCA',
    subtitle: 'Raksasa Samudra Dunia · Paus Bungkuk, Orca, Pari & Mola-Mola',
    label: 'B5 · Paus Biru & Orca',
    waterColor: 0x1d4ed8,
    emissiveColor: 0x1e40af,
    backdropColor: 0x0a1e42,
    accentHex: '#60a5fa',
    biome: 'giants',
    westSpecies: [
      { species: 'whale', variant: 0, scale: 0.54 },
      { species: 'orca', variant: 0, scale: 0.66 },
      { species: 'manta_ray', variant: 0, scale: 0.7 },
    ],
    eastSpecies: [
      { species: 'orca', variant: 0, scale: 0.68 },
      { species: 'sunfish', variant: 0, scale: 0.76 },
      { species: 'whale', variant: 0, scale: 0.5 },
    ],
  },
  {
    floorNumber: -6,
    depthLabel: '-24m',
    title: 'B6 · SAMUDRA ARKTIK & PAUS NARWHAL',
    subtitle: 'Perairan Es Kutub Utara · Narwhal Bertanduk, Orca & Paus',
    label: 'B6 · Samudra Arktik',
    waterColor: 0x0e7490,
    emissiveColor: 0x155e75,
    backdropColor: 0x0a2538,
    accentHex: '#a5f3fc',
    biome: 'arctic',
    westSpecies: [
      { species: 'narwhal', variant: 0, scale: 0.72 },
      { species: 'narwhal', variant: 0, scale: 0.64 },
      { species: 'whale', variant: 0, scale: 0.5 },
    ],
    eastSpecies: [
      { species: 'orca', variant: 0, scale: 0.66 },
      { species: 'narwhal', variant: 0, scale: 0.7 },
      { species: 'jellyfish', variant: 2, scale: 0.74 },
      { species: 'jellyfish', variant: 0, scale: 0.68 },
    ],
  },
  {
    floorNumber: -7,
    depthLabel: '-28m',
    title: 'B7 · TAMAN UBUR-UBUR & GURITA CERDAS',
    subtitle: 'Bioluminesensi Laut Dalam · Ubur-Ubur Kristal, Gurita & Lionfish',
    label: 'B7 · Taman Ubur-Ubur & Gurita',
    waterColor: 0x3730a3,
    emissiveColor: 0x312e81,
    backdropColor: 0x0f1233,
    accentHex: '#c084fc',
    biome: 'twilight',
    westSpecies: [
      { species: 'jellyfish', variant: 0, scale: 0.78 },
      { species: 'jellyfish', variant: 1, scale: 0.74 },
      { species: 'octopus', variant: 0, scale: 0.82 },
      { species: 'lionfish', variant: 1, scale: 0.86 },
    ],
    eastSpecies: [
      { species: 'octopus', variant: 1, scale: 0.84 },
      { species: 'jellyfish', variant: 2, scale: 0.78 },
      { species: 'jellyfish', variant: 0, scale: 0.72 },
      { species: 'jellyfish', variant: 1, scale: 0.7 },
    ],
  },
  {
    floorNumber: -8,
    depthLabel: '-32m',
    title: 'B8 · ZONA SENJA MOLA-MOLA & MARTIL',
    subtitle: 'Lapisan Mesopelagis · Ikan Mola-Mola Raksasa, Hiu Martil & Cumi',
    label: 'B8 · Zona Senja Mola-Mola',
    waterColor: 0x1e3a8a,
    emissiveColor: 0x1e1b4b,
    backdropColor: 0x09132e,
    accentHex: '#818cf8',
    biome: 'mola',
    westSpecies: [
      { species: 'sunfish', variant: 0, scale: 0.82 },
      { species: 'sunfish', variant: 0, scale: 0.7 },
      { species: 'hammerhead', variant: 0, scale: 0.7 },
    ],
    eastSpecies: [
      { species: 'swordfish', variant: 0, scale: 0.76 },
      { species: 'giant_squid', variant: 0, scale: 0.68 },
      { species: 'hammerhead', variant: 0, scale: 0.68 },
    ],
  },
  {
    floorNumber: -9,
    depthLabel: '-36m',
    title: 'B9 · ZONA TENGAH MALAM CUMI RAKSASA',
    subtitle: 'Zona Batipelagis · Architeuthis Cumi Raksasa, Gurita & Hiu Dalam',
    label: 'B9 · Cumi Raksasa Batis',
    waterColor: 0x1e1b4b,
    emissiveColor: 0x17153b,
    backdropColor: 0x06091e,
    accentHex: '#a78bfa',
    biome: 'midnight',
    westSpecies: [
      { species: 'giant_squid', variant: 0, scale: 0.76 },
      { species: 'octopus', variant: 0, scale: 0.8 },
      { species: 'jellyfish', variant: 1, scale: 0.75 },
    ],
    eastSpecies: [
      { species: 'shark', variant: 0, scale: 0.72 },
      { species: 'giant_squid', variant: 1, scale: 0.72 },
      { species: 'jellyfish', variant: 2, scale: 0.74 },
      { species: 'octopus', variant: 1, scale: 0.78 },
    ],
  },
  {
    floorNumber: -10,
    depthLabel: '-40m',
    title: 'B10 · PALUNG DASAR LAUT & IKAN SUNGUT',
    subtitle: 'Palung Hadal Terdalam · Anglerfish Bioluminesen & Ventilasi Hidrotermal',
    label: 'B10 · Palung Dasar Laut',
    waterColor: 0x0f172a,
    emissiveColor: 0x1e1b4b,
    backdropColor: 0x030712,
    accentHex: '#22d3ee',
    biome: 'hadal',
    westSpecies: [
      { species: 'anglerfish', variant: 0, scale: 0.88 },
      { species: 'anglerfish', variant: 1, scale: 0.82 },
      { species: 'giant_squid', variant: 0, scale: 0.72 },
      { species: 'jellyfish', variant: 2, scale: 0.72 },
    ],
    eastSpecies: [
      { species: 'anglerfish', variant: 1, scale: 0.9 },
      { species: 'octopus', variant: 0, scale: 0.8 },
      { species: 'anglerfish', variant: 0, scale: 0.78 },
      { species: 'jellyfish', variant: 0, scale: 0.7 },
    ],
  },
];

function buildZooOceanarium(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -12.0;
  const maxX = 12.0;
  const minZ = -10.5;
  const maxZ = 10.5;
  const FLOOR_1_H = 4.2;
  const FLOOR_2_H = 3.8;
  const SEABED_FLOOR_H = 3.8;
  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.6, 2.7, maxZ, 'glass', accentColor)];
  const furniture: InteriorFurnitureProp[] = [
    // Floor 1 Concourse: Reception Desk tucked South-West clear of walk corridor (0..(-8.2), z=7.6)
    {
      id: 'ocn_rec',
      kind: 'reception_desk',
      x: -5.6,
      y: 0,
      z: 9.1,
      rotY: Math.PI,
      width: 3.2,
      height: 1.08,
      depth: 0.9,
      primaryColor: 0x0c4a6e,
      accentColor: 0x38bdf8,
    },
    {
      id: 'ocn_disp_w',
      kind: 'display_case',
      x: -5.2,
      y: 0,
      z: 5.5,
      rotY: 0,
      width: 2.0,
      height: 1.35,
      depth: 0.75,
      primaryColor: 0x0f172a,
      accentColor: 0x38bdf8,
    },
    {
      id: 'ocn_disp_e',
      kind: 'display_case',
      x: 4.8,
      y: 0,
      z: 5.0,
      rotY: 0,
      width: 2.2,
      height: 1.35,
      depth: 0.75,
      primaryColor: 0x0f172a,
      accentColor: 0x2dd4bf,
    },
    {
      id: 'ocn_bench_1',
      kind: 'sofa',
      x: 0,
      y: 0,
      z: -1.4,
      rotY: Math.PI * 0.5,
      width: 2.0,
      height: 0.78,
      depth: 0.72,
      primaryColor: 0x0284c7,
    },
    {
      id: 'ocn_plant_nw',
      kind: 'plant',
      x: -10.5,
      y: 0,
      z: -9.2,
      rotY: 0,
      width: 0.75,
      height: 1.7,
      depth: 0.75,
      primaryColor: 0x10b981,
      blocksCamera: false,
    },
    {
      id: 'ocn_plant_ne',
      kind: 'plant',
      x: 10.5,
      y: 0,
      z: -9.2,
      rotY: 0,
      width: 0.75,
      height: 1.7,
      depth: 0.75,
      primaryColor: 0x10b981,
      blocksCamera: false,
    },
    // Floor 2 Pelagic Skywalk Mezzanine Vitrines & Observation Benches
    {
      id: 'ocn_f2_disp1',
      kind: 'display_case',
      x: -4.8,
      y: FLOOR_1_H,
      z: -9.1,
      rotY: 0,
      width: 2.6,
      height: 1.35,
      depth: 0.8,
      primaryColor: 0x0f172a,
      accentColor: 0x38bdf8,
    },
    {
      id: 'ocn_f2_disp2',
      kind: 'display_case',
      x: 4.8,
      y: FLOOR_1_H,
      z: -9.1,
      rotY: 0,
      width: 2.6,
      height: 1.35,
      depth: 0.8,
      primaryColor: 0x0f172a,
      accentColor: 0x2dd4bf,
    },
    {
      id: 'ocn_f2_sofa',
      kind: 'sofa',
      x: 0,
      y: FLOOR_1_H,
      z: 6.4,
      rotY: Math.PI,
      width: 2.8,
      height: 0.9,
      depth: 0.95,
      primaryColor: 0x0284c7,
    },
  ];
  const lights: InteriorLightSpec[] = [
    { x: 0, y: 3.7, z: 7.4, color: 0xbae6fd, intensity: 2.7, distance: 18 },
    { x: 0, y: 3.7, z: -1.5, color: 0x38bdf8, intensity: 3.0, distance: 20 },
    { x: 0, y: 3.7, z: -8.6, color: 0x7dd3fc, intensity: 2.6, distance: 16 },
    { x: 0, y: FLOOR_1_H + 3.3, z: -1.0, color: 0xbae6fd, intensity: 2.8, distance: 22 },
  ];

  // Floor 1 & Floor 2 Exterior Enclosure Walls + Panoramic Aquarium Tank Glass Walls
  addPerimeterBox(walls, 'ocn_f1', minX, maxX, minZ, maxZ, 0, FLOOR_1_H, 0x0c243a, 2.6, 2.7, true, true);
  addPerimeterBox(walls, 'ocn_f2', minX, maxX, minZ, maxZ, FLOOR_1_H, FLOOR_1_H + FLOOR_2_H, 0x0c243a, 0, 2.7, true, true);

  floorSlabs.push(
    {
      id: 'ocn_fl_1',
      floorNumber: 1,
      minX,
      maxX,
      minZ,
      maxZ,
      y: 0,
      ceilingY: FLOOR_1_H,
      surface: 'tile',
    },
    {
      id: 'ocn_fl_2',
      floorNumber: 2,
      minX,
      maxX,
      minZ,
      maxZ,
      y: FLOOR_1_H,
      ceilingY: FLOOR_1_H + FLOOR_2_H,
      surface: 'tile',
    },
  );

  // Carve Stairwell Opening (1F <-> 2F) on Floor 2 East South Corner (7.3..10.9, 4.5..9.3)
  carveFloorSlabsHole(floorSlabs, 2, 7.3, 10.9, 4.5, 9.3);
  // Carve West & East Open Aquarium Tank Wells on Floor 2 so visitors on Floor 2 overlook swimming marine animals below!
  carveFloorSlabsHole(floorSlabs, 2, -11.6, -3.3, -7.4, 4.4);
  carveFloorSlabsHole(floorSlabs, 2, 3.3, 11.6, -7.4, 4.4);

  // Panoramic Transparent Aquarium Tank Walls (Floor 1 West & East flanks along dry center tunnel x=-3.2..3.2, z=-7.4..4.4)
  walls.push(
    { id: 'ocn_tank_w_glass', minX: -3.28, maxX: -3.1, minY: 0, maxY: FLOOR_1_H, minZ: -7.4, maxZ: 4.4, color: 0x38bdf8, kind: 'glass', blocksCamera: false },
    { id: 'ocn_tank_e_glass', minX: 3.1, maxX: 3.28, minY: 0, maxY: FLOOR_1_H, minZ: -7.4, maxZ: 4.4, color: 0x38bdf8, kind: 'glass', blocksCamera: false },
    { id: 'ocn_tank_wn_glass', minX: -12.0, maxX: -3.1, minY: 0, maxY: FLOOR_1_H, minZ: -7.48, maxZ: -7.3, color: 0x38bdf8, kind: 'glass', blocksCamera: false },
    { id: 'ocn_tank_ws_glass', minX: -12.0, maxX: -3.1, minY: 0, maxY: FLOOR_1_H, minZ: 4.28, maxZ: 4.44, color: 0x38bdf8, kind: 'glass', blocksCamera: false },
    { id: 'ocn_tank_en_glass', minX: 3.1, maxX: 12.0, minY: 0, maxY: FLOOR_1_H, minZ: -7.48, maxZ: -7.3, color: 0x38bdf8, kind: 'glass', blocksCamera: false },
    { id: 'ocn_tank_es_glass', minX: 3.1, maxX: 12.0, minY: 0, maxY: FLOOR_1_H, minZ: 4.28, maxZ: 4.44, color: 0x38bdf8, kind: 'glass', blocksCamera: false },
    // Floor 2 Safety Glass Balustrades around tank wells and staircase opening
    { id: 'ocn_f2_rail_w', minX: -3.3, maxX: -3.12, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.12, minZ: -7.4, maxZ: 4.4, color: 0x7dd3fc, kind: 'glass', blocksCamera: false },
    { id: 'ocn_f2_rail_e', minX: 3.12, maxX: 3.3, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.12, minZ: -7.4, maxZ: 4.4, color: 0x7dd3fc, kind: 'glass', blocksCamera: false },
    { id: 'ocn_f2_rail_wn', minX: -11.6, maxX: -3.2, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.12, minZ: -7.48, maxZ: -7.3, color: 0x7dd3fc, kind: 'glass', blocksCamera: false },
    { id: 'ocn_f2_rail_ws', minX: -11.6, maxX: -3.2, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.12, minZ: 4.3, maxZ: 4.48, color: 0x7dd3fc, kind: 'glass', blocksCamera: false },
    { id: 'ocn_f2_rail_en', minX: 3.2, maxX: 11.6, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.12, minZ: -7.48, maxZ: -7.3, color: 0x7dd3fc, kind: 'glass', blocksCamera: false },
    { id: 'ocn_f2_rail_es', minX: 3.2, maxX: 11.6, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.12, minZ: 4.3, maxZ: 4.48, color: 0x7dd3fc, kind: 'glass', blocksCamera: false },
    { id: 'ocn_f2_st_rail_w', minX: 7.22, maxX: 7.38, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.05, minZ: 4.5, maxZ: 9.3, color: 0x38bdf8, kind: 'railing', blocksCamera: false },
    { id: 'ocn_f2_st_rail_s', minX: 7.3, maxX: 10.9, minY: FLOOR_1_H, maxY: FLOOR_1_H + 1.05, minZ: 9.22, maxZ: 9.38, color: 0x38bdf8, kind: 'railing', blocksCamera: false },
  );

  staircases.push({
    id: 'ocn_st_1_2',
    fromFloor: 1,
    toFloor: 2,
    minX: 7.4,
    maxX: 10.8,
    minZ: 4.6,
    maxZ: 9.2,
    yStart: 0,
    yEnd: FLOOR_1_H,
    axis: 'z',
    direction: -1,
  });

  // Shared Deep-Sea Lift Shaft (12 Stops: B10..B1, 1F, 2F)
  const elX = -8.2;
  const elZ = 5.5;
  const elW = 2.1;
  const elD = 2.0;
  const exitZ = 7.6;
  const elevFloors: InteriorElevatorFloor[] = [];

  addShaftWallsForLevel(walls, 'ocn_shaft_f1', elX, elZ, elW, elD, 0, FLOOR_1_H);
  addShaftWallsForLevel(walls, 'ocn_shaft_f2', elX, elZ, elW, elD, FLOOR_1_H, FLOOR_1_H + FLOOR_2_H);
  carveFloorSlabsHole(
    floorSlabs,
    2,
    elX - elW * 0.5 - 0.08,
    elX + elW * 0.5 + 0.08,
    elZ - elD * 0.5 - 0.08,
    elZ + elD * 0.5 + 0.05,
  );
  // Carve Floor 1 elevator well hole above B1 so cabin slides smoothly underground
  carveFloorSlabsHole(
    floorSlabs,
    1,
    elX - elW * 0.5 - 0.08,
    elX + elW * 0.5 + 0.08,
    elZ - elD * 0.5 - 0.08,
    elZ + elD * 0.5 + 0.05,
  );

  // 10 Subterranean Seabed Exhibition Levels (B1..B10, 4m..40m depth, zero car parking)
  for (let i = OCEANARIUM_SEABED_FLOORS.length - 1; i >= 0; i--) {
    const spec = OCEANARIUM_SEABED_FLOORS[i];
    const fy = Number((spec.floorNumber * SEABED_FLOOR_H).toFixed(2));
    elevFloors.push({
      floorNumber: spec.floorNumber,
      y: fy,
      label: spec.label,
      exitX: elX,
      exitZ,
      exitYaw: Math.PI,
    });
  }
  elevFloors.push(
    { floorNumber: 1, y: 0, label: 'Floor 1 · Terowongan 360°', exitX: elX, exitZ, exitYaw: Math.PI },
    { floorNumber: 2, y: FLOOR_1_H, label: 'Floor 2 · Galeri Pelagis', exitX: elX, exitZ, exitYaw: Math.PI },
  );

  const stairLaneA = { minX: 2.4, maxX: 6.0, minZ: 8.0, maxZ: 9.5 };
  const stairLaneB = { minX: 2.4, maxX: 6.0, minZ: 6.4, maxZ: 7.85 };

  for (const spec of OCEANARIUM_SEABED_FLOORS) {
    const d = Math.abs(spec.floorNumber);
    const fy = Number((spec.floorNumber * SEABED_FLOOR_H).toFixed(2));
    const ceilY = Number((fy + SEABED_FLOOR_H).toFixed(2));
    const tag = `ocn_b${d}`;

    floorSlabs.push({
      id: `${tag}_slab`,
      floorNumber: spec.floorNumber,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: 'tile',
    });

    // Subterranean outer pressure walls & elevator shaft enclosure
    addPerimeterBox(walls, tag, minX, maxX, minZ, maxZ, fy, ceilY, 0x06192c, 0, 2.6, false, false);
    addShaftWallsForLevel(walls, `${tag}_shaft`, elX, elZ, elW, elD, fy, ceilY);
    if (d < 10) {
      carveFloorSlabsHole(
        floorSlabs,
        spec.floorNumber,
        elX - elW * 0.5 - 0.08,
        elX + elW * 0.5 + 0.08,
        elZ - elD * 0.5 - 0.08,
        elZ + elD * 0.5 + 0.05,
      );
    }

    // Dual Deep-Sea Acrylic Tank Viewing Walls (West x:-11.9..-4.5, East x:4.5..11.9, z:-10.2..4.1)
    walls.push(
      { id: `${tag}_tank_w_glass`, minX: -4.5, maxX: -4.32, minY: fy, maxY: ceilY, minZ: -10.2, maxZ: 4.1, color: spec.waterColor, kind: 'glass', blocksCamera: false },
      { id: `${tag}_tank_ws_glass`, minX: -11.9, maxX: -4.32, minY: fy, maxY: ceilY, minZ: 4.02, maxZ: 4.2, color: spec.waterColor, kind: 'glass', blocksCamera: false },
      { id: `${tag}_tank_e_glass`, minX: 4.32, maxX: 4.5, minY: fy, maxY: ceilY, minZ: -10.2, maxZ: 4.1, color: spec.waterColor, kind: 'glass', blocksCamera: false },
      { id: `${tag}_tank_es_glass`, minX: 4.32, maxX: 11.9, minY: fy, maxY: ceilY, minZ: 4.02, maxZ: 4.2, color: spec.waterColor, kind: 'glass', blocksCamera: false },
    );

    // Gallery Viewing Bench & Marine Specimen Info Case inside central promenade
    furniture.push(
      {
        id: `${tag}_bench`,
        kind: 'sofa',
        x: 0,
        y: fy,
        z: d % 2 === 1 ? -3.0 : -0.8,
        rotY: Math.PI * 0.5,
        width: 2.2,
        height: 0.78,
        depth: 0.74,
        primaryColor: d >= 7 ? 0x312e81 : 0x0369a1,
      },
      {
        id: `${tag}_vitrine`,
        kind: 'display_case',
        x: 0,
        y: fy,
        z: -7.2,
        rotY: 0,
        width: 2.2,
        height: 1.3,
        depth: 0.76,
        primaryColor: 0x0f172a,
        accentColor: spec.waterColor,
      },
    );

    lights.push(
      { x: 0, y: ceilY - 0.35, z: -2.4, color: d >= 7 ? 0xa5b4fc : 0xbae6fd, intensity: 2.8, distance: 19 },
      { x: -3.2, y: ceilY - 0.35, z: 6.2, color: 0xe0f2fe, intensity: 2.5, distance: 17 },
    );
  }

  // Continuous Alternating Switchback Stairs: 1F <-> B1 <-> B2 <-> ... <-> B10
  for (let stepIdx = 0; stepIdx < 10; stepIdx++) {
    const topFloor = stepIdx === 0 ? 1 : -stepIdx;
    const botFloor = -(stepIdx + 1);
    const useA = stepIdx % 2 === 0;
    const lane = useA ? stairLaneA : stairLaneB;
    const topY = topFloor === 1 ? 0 : Number((topFloor * SEABED_FLOOR_H).toFixed(2));
    const botY = Number((botFloor * SEABED_FLOOR_H).toFixed(2));

    carveFloorSlabsHole(floorSlabs, topFloor, lane.minX, lane.maxX, lane.minZ, lane.maxZ);
    staircases.push({
      id: `ocn_st_b_${topFloor}_${botFloor}`,
      fromFloor: botFloor,
      toFloor: topFloor,
      minX: lane.minX,
      maxX: lane.maxX,
      minZ: lane.minZ,
      maxZ: lane.maxZ,
      yStart: botY,
      yEnd: topY,
      axis: 'x',
      direction: useA ? 1 : -1,
    });

    const railCol = stepIdx >= 6 ? 0x818cf8 : 0x38bdf8;
    const rTag = `ocn_rail_${stepIdx}`;
    walls.push(
      { id: `${rTag}_n`, minX: lane.minX - 0.08, maxX: lane.maxX + 0.08, minY: topY, maxY: topY + 1.0, minZ: lane.minZ - 0.1, maxZ: lane.minZ + 0.04, color: railCol, kind: 'railing', blocksCamera: false },
      { id: `${rTag}_s`, minX: lane.minX - 0.08, maxX: lane.maxX + 0.08, minY: topY, maxY: topY + 1.0, minZ: lane.maxZ - 0.04, maxZ: lane.maxZ + 0.1, color: railCol, kind: 'railing', blocksCamera: false },
    );
    if (useA) {
      // Top entry is at maxX=6.0 -> protect minX=2.4 edge
      walls.push({ id: `${rTag}_w`, minX: lane.minX - 0.1, maxX: lane.minX + 0.04, minY: topY, maxY: topY + 1.0, minZ: lane.minZ, maxZ: lane.maxZ, color: railCol, kind: 'railing', blocksCamera: false });
    } else {
      // Top entry is at minX=2.4 -> protect maxX=6.0 edge
      walls.push({ id: `${rTag}_e`, minX: lane.maxX - 0.04, maxX: lane.maxX + 0.1, minY: topY, maxY: topY + 1.0, minZ: lane.minZ, maxZ: lane.maxZ, color: railCol, kind: 'railing', blocksCamera: false });
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'zoo_oceanarium',
    floorsCount: 2,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: 7.6, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'bldg_elev',
        x: elX,
        z: elZ,
        width: elW,
        depth: elD,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xbae6fd,
    wallColor: 0x0c243a,
    ceilingColor: 0x075985,
    accentColor,
  };
}

export interface NusantaraHarmonyFloorSpec {
  floorNumber: number;
  code: string;
  title: string;
  subtitle: string;
  accentHex: string;
  accentColor: number;
  floorSurface: InteriorFloorSlab['surface'];
}

export const NUSANTARA_HARMONY_FLOOR_SPECS: NusantaraHarmonyFloorSpec[] = [
  {
    floorNumber: 1,
    code: '1F',
    title: 'LOBI BHINNEKA TUNGGAL IKA',
    subtitle: 'Gerbang Persatuan · Lambang Negara Garuda Pancasila & Gamelan',
    accentHex: '#f59e0b',
    accentColor: 0xf59e0b,
    floorSurface: 'marble',
  },
  {
    floorNumber: 2,
    code: '2F',
    title: 'MASJID AGUNG NUSANTARA · AGAMA ISLAM',
    subtitle: 'Mihrab Lengkung · Kubah Muqarnas · Mimbar · Bedug & Saf Sajadah',
    accentHex: '#10b981',
    accentColor: 0x10b981,
    floorSurface: 'carpet',
  },
  {
    floorNumber: 3,
    code: '3F',
    title: 'GEREJA KRISTEN PROTESTAN',
    subtitle: 'Salib Cahaya · Altar Perjamuan · Mimbar Firman · Pipa Organ & Jemaat',
    accentHex: '#38bdf8',
    accentColor: 0x38bdf8,
    floorSurface: 'wood',
  },
  {
    floorNumber: 4,
    code: '4F',
    title: 'GEREJA KATEDRAL KATOLIK',
    subtitle: 'Altar Tabernakel · Salib Korpus · Relung Patung Kudus & Lilin Votif',
    accentHex: '#fb7185',
    accentColor: 0xf43f5e,
    floorSurface: 'marble',
  },
  {
    floorNumber: 5,
    code: '5F',
    title: 'PURA AGUNG DHARMA · AGAMA HINDU',
    subtitle: 'Padmasana Tiga Tingkat · Candi Bentar · Tedung Bali & Dupa Suci',
    accentHex: '#fb923c',
    accentColor: 0xf97316,
    floorSurface: 'tile',
  },
  {
    floorNumber: 6,
    code: '6F',
    title: 'VIHARA BODHI · AGAMA BUDDHA',
    subtitle: 'Takhta Teratai Emas · Stupa · Roda Dharma Berputar & Ruang Meditasi',
    accentHex: '#facc15',
    accentColor: 0xfacc15,
    floorSurface: 'wood',
  },
  {
    floorNumber: 7,
    code: '7F',
    title: 'KLENTENG AGUNG · AGAMA KONGHUCU',
    subtitle: 'Altar Tian Merah-Emas · Tungku Hio Berasap · Lampion & Persembahan',
    accentHex: '#ef4444',
    accentColor: 0xef4444,
    floorSurface: 'tile',
  },
  {
    floorNumber: 8,
    code: '8F',
    title: 'GALERI WAYANG, BATIK & PUSAKA',
    subtitle: 'Panggung Kelir Gunungan Berayun · Gamelan Gong · Koleksi Wastra Adat',
    accentHex: '#2dd4bf',
    accentColor: 0x14b8a6,
    floorSurface: 'wood',
  },
  {
    floorNumber: 9,
    code: '9F',
    title: 'BALAI RUMAH ADAT & MUSIK DAERAH',
    subtitle: 'Angklung Bambu Berayun · Sasando Rote · Tifa & Diorama Adat Nusantara',
    accentHex: '#c084fc',
    accentColor: 0xa855f7,
    floorSurface: 'wood',
  },
  {
    floorNumber: 10,
    code: '10F',
    title: 'KUBAH KERUKUNAN & TERATAI ABADI',
    subtitle: 'Kolam Teratai Bercahaya · Cincin Harmoni 6 Agama · Puncak Menara',
    accentHex: '#fde047',
    accentColor: 0xfde047,
    floorSurface: 'marble',
  },
];

function buildNusantaraHarmonyTower(
  buildingId: string,
  name: string,
  accentColor: number,
): InteriorBlueprint {
  const minX = -12.5;
  const maxX = 12.5;
  const minZ = -10.5;
  const maxZ = 10.5;
  const FLOOR_H = 3.8;
  const floorsCount = 10;

  const walls: InteriorWallBox[] = [];
  const floorSlabs: InteriorFloorSlab[] = [];
  const staircases: InteriorStaircase[] = [];
  const doors: InteriorDoorSpec[] = [makeExitDoor('exit_door', 2.6, 2.7, maxZ, 'wood', accentColor)];
  const furniture: InteriorFurnitureProp[] = [];
  const lights: InteriorLightSpec[] = [];

  const elX = -9.6;
  const elZ = -7.8;
  const elW = 2.1;
  const elD = 2.0;
  const exitZ = -5.4;

  const elevFloors: InteriorElevatorFloor[] = [];
  const stairLaneA = { minX: 5.8, maxX: 10.0, minZ: 6.4, maxZ: 7.9 };
  const stairLaneB = { minX: 5.8, maxX: 10.0, minZ: 4.7, maxZ: 6.2 };

  for (let f = 1; f <= floorsCount; f++) {
    const spec = NUSANTARA_HARMONY_FLOOR_SPECS[f - 1];
    const fy = Number(((f - 1) * FLOOR_H).toFixed(2));
    const ceilY = Number((fy + FLOOR_H).toFixed(2));
    const tag = `nh_f${f}`;

    floorSlabs.push({
      id: `${tag}_slab`,
      floorNumber: f,
      minX,
      maxX,
      minZ,
      maxZ,
      y: fy,
      ceilingY: ceilY,
      surface: spec.floorSurface,
    });

    const wallTint =
      f === 2 ? 0xd1fae5 : f === 3 ? 0xe0f2fe : f === 4 ? 0xffe4e6 : f === 5 ? 0xffedd5 : f === 6 ? 0xfef9c3 : f === 7 ? 0xfee2e2 : 0xf3e8d2;
    addPerimeterBox(walls, tag, minX, maxX, minZ, maxZ, fy, ceilY, wallTint, f === 1 ? 2.6 : 0, 2.7, true, true);
    addShaftWallsForLevel(walls, `${tag}_shaft`, elX, elZ, elW, elD, fy, ceilY);

    if (f >= 2) {
      carveFloorSlabsHole(
        floorSlabs,
        f,
        elX - elW * 0.5 - 0.08,
        elX + elW * 0.5 + 0.08,
        elZ - elD * 0.5 - 0.08,
        elZ + elD * 0.5 + 0.05,
      );
    }

    elevFloors.push({
      floorNumber: f,
      y: fy,
      label: `${spec.code} · ${spec.title}`,
      exitX: elX,
      exitZ,
      exitYaw: Math.PI,
    });

    lights.push(
      { x: 0, y: ceilY - 0.28, z: -5.4, color: 0xfff8e7, intensity: 8.8, distance: 26 },
      { x: 0, y: ceilY - 0.28, z: 0.4, color: 0xfef3c7, intensity: 6.4, distance: 24 },
      { x: -4.8, y: ceilY - 0.32, z: 2.2, color: spec.accentColor, intensity: 4.6, distance: 22 },
      { x: 4.8, y: ceilY - 0.32, z: 2.2, color: 0xfde68a, intensity: 4.8, distance: 22 },
    );

    // Rich Theme-Specific Sacred & Cultural Furnishings per Floor (1F .. 10F)
    if (f === 1) {
      furniture.push(
        { id: `${tag}_garuda`, kind: 'garuda_statue', x: 0, y: fy, z: -3.4, rotY: 0, width: 3.4, height: 3.2, depth: 2.2, primaryColor: 0xf59e0b, accentColor: 0x7c2d12 },
        { id: `${tag}_rec`, kind: 'reception_desk', x: -5.2, y: fy, z: 2.2, rotY: 0.35, width: 2.8, height: 1.0, depth: 1.0, primaryColor: 0x5c2d0c, accentColor: 0xfbbf24 },
        { id: `${tag}_sofa`, kind: 'sofa', x: 3.4, y: fy, z: 1.2, rotY: -Math.PI * 0.5, width: 2.4, height: 0.85, depth: 0.9, primaryColor: 0x991b1b, accentColor: 0xf59e0b },
        { id: `${tag}_pl1`, kind: 'plant', x: -11.2, y: fy, z: 8.8, rotY: 0, width: 0.75, height: 1.7, depth: 0.75, primaryColor: 0x15803d, blocksCamera: false },
        { id: `${tag}_pl2`, kind: 'plant', x: 4.2, y: fy, z: -8.6, rotY: 0, width: 0.75, height: 1.7, depth: 0.75, primaryColor: 0x15803d, blocksCamera: false },
      );
    } else if (f === 2) {
      // 2F Masjid Agung Nusantara · Agama Islam
      furniture.push(
        { id: `${tag}_mihrab`, kind: 'islamic_mihrab', x: 0, y: fy, z: -7.6, rotY: 0, width: 5.2, height: 3.45, depth: 2.2, primaryColor: 0x059669, accentColor: 0xfbbf24 },
        { id: `${tag}_rug1`, kind: 'prayer_rug_row', x: 0, y: fy, z: -3.5, rotY: 0, width: 7.4, height: 0.04, depth: 1.85, primaryColor: 0x047857, accentColor: 0xfde047 },
        { id: `${tag}_rug2`, kind: 'prayer_rug_row', x: 0, y: fy, z: -0.7, rotY: 0, width: 7.4, height: 0.04, depth: 1.85, primaryColor: 0x065f46, accentColor: 0xfde047 },
        { id: `${tag}_rug3`, kind: 'prayer_rug_row', x: 0, y: fy, z: 2.1, rotY: 0, width: 7.4, height: 0.04, depth: 1.85, primaryColor: 0x047857, accentColor: 0xfde047 },
        { id: `${tag}_quran`, kind: 'shelf_rack', x: 4.6, y: fy, z: -8.2, rotY: 0, width: 2.2, height: 1.85, depth: 0.75, primaryColor: 0x5c2d0c, accentColor: 0xfbbf24 },
      );
    } else if (f === 3) {
      // 3F Gereja Kristen Protestan
      furniture.push(
        { id: `${tag}_altar`, kind: 'protestant_altar', x: 0, y: fy, z: -7.5, rotY: 0, width: 5.4, height: 3.35, depth: 2.2, primaryColor: 0xf8fafc, accentColor: 0x0284c7 },
        { id: `${tag}_pew_l1`, kind: 'church_pew', x: -3.1, y: fy, z: -3.4, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0x38bdf8 },
        { id: `${tag}_pew_r1`, kind: 'church_pew', x: 3.1, y: fy, z: -3.4, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0x38bdf8 },
        { id: `${tag}_pew_l2`, kind: 'church_pew', x: -3.1, y: fy, z: -0.4, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0x38bdf8 },
        { id: `${tag}_pew_r2`, kind: 'church_pew', x: 3.1, y: fy, z: -0.4, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0x38bdf8 },
        { id: `${tag}_pew_l3`, kind: 'church_pew', x: -3.1, y: fy, z: 2.5, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0x38bdf8 },
        { id: `${tag}_pew_r3`, kind: 'church_pew', x: 3.1, y: fy, z: 2.5, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0x38bdf8 },
      );
    } else if (f === 4) {
      // 4F Gereja Katedral Katolik
      furniture.push(
        { id: `${tag}_sanctuary`, kind: 'catholic_sanctuary', x: 0, y: fy, z: -7.5, rotY: 0, width: 5.6, height: 3.45, depth: 2.3, primaryColor: 0xe11d48, accentColor: 0xfbbf24 },
        { id: `${tag}_pew_l1`, kind: 'church_pew', x: -3.1, y: fy, z: -3.2, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x5c2d0c, accentColor: 0xfde047 },
        { id: `${tag}_pew_r1`, kind: 'church_pew', x: 3.1, y: fy, z: -3.2, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x5c2d0c, accentColor: 0xfde047 },
        { id: `${tag}_pew_l2`, kind: 'church_pew', x: -3.1, y: fy, z: -0.2, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x5c2d0c, accentColor: 0xfde047 },
        { id: `${tag}_pew_r2`, kind: 'church_pew', x: 3.1, y: fy, z: -0.2, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x5c2d0c, accentColor: 0xfde047 },
        { id: `${tag}_pew_l3`, kind: 'church_pew', x: -3.1, y: fy, z: 2.6, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x5c2d0c, accentColor: 0xfde047 },
        { id: `${tag}_pew_r3`, kind: 'church_pew', x: 3.1, y: fy, z: 2.6, rotY: 0, width: 3.3, height: 0.92, depth: 0.9, primaryColor: 0x5c2d0c, accentColor: 0xfde047 },
      );
    } else if (f === 5) {
      // 5F Pura Agung Dharma · Agama Hindu
      furniture.push(
        { id: `${tag}_padma`, kind: 'hindu_padmasana', x: 0, y: fy, z: -6.8, rotY: 0, width: 5.0, height: 3.45, depth: 2.8, primaryColor: 0xd6c39e, accentColor: 0xf97316 },
        { id: `${tag}_mat_l`, kind: 'prayer_rug_row', x: -2.8, y: fy, z: -1.4, rotY: 0, width: 3.4, height: 0.04, depth: 2.4, primaryColor: 0xf97316, accentColor: 0xfef3c7 },
        { id: `${tag}_mat_r`, kind: 'prayer_rug_row', x: 2.8, y: fy, z: -1.4, rotY: 0, width: 3.4, height: 0.04, depth: 2.4, primaryColor: 0xea580c, accentColor: 0xfef3c7 },
        { id: `${tag}_pl1`, kind: 'plant', x: -6.2, y: fy, z: -8.2, rotY: 0, width: 0.8, height: 1.85, depth: 0.8, primaryColor: 0x15803d, blocksCamera: false },
        { id: `${tag}_pl2`, kind: 'plant', x: 4.8, y: fy, z: -8.2, rotY: 0, width: 0.8, height: 1.85, depth: 0.8, primaryColor: 0x15803d, blocksCamera: false },
      );
    } else if (f === 6) {
      // 6F Vihara Bodhi · Agama Buddha
      furniture.push(
        { id: `${tag}_buddha`, kind: 'buddha_lotus_altar', x: 0, y: fy, z: -7.1, rotY: 0, width: 5.2, height: 3.4, depth: 2.5, primaryColor: 0xfacc15, accentColor: 0x991b1b },
        { id: `${tag}_med1`, kind: 'prayer_rug_row', x: -2.6, y: fy, z: -1.8, rotY: 0, width: 3.2, height: 0.04, depth: 1.8, primaryColor: 0xd97706, accentColor: 0xfef08a },
        { id: `${tag}_med2`, kind: 'prayer_rug_row', x: 2.6, y: fy, z: -1.8, rotY: 0, width: 3.2, height: 0.04, depth: 1.8, primaryColor: 0xd97706, accentColor: 0xfef08a },
        { id: `${tag}_med3`, kind: 'prayer_rug_row', x: -2.6, y: fy, z: 1.4, rotY: 0, width: 3.2, height: 0.04, depth: 1.8, primaryColor: 0xb45309, accentColor: 0xfef08a },
        { id: `${tag}_med4`, kind: 'prayer_rug_row', x: 2.6, y: fy, z: 1.4, rotY: 0, width: 3.2, height: 0.04, depth: 1.8, primaryColor: 0xb45309, accentColor: 0xfef08a },
        { id: `${tag}_tripitaka`, kind: 'shelf_rack', x: 4.8, y: fy, z: -8.2, rotY: 0, width: 2.2, height: 1.85, depth: 0.72, primaryColor: 0x7c2d12, accentColor: 0xfacc15 },
      );
    } else if (f === 7) {
      // 7F Klenteng Agung · Agama Konghucu
      furniture.push(
        { id: `${tag}_klenteng`, kind: 'konghucu_altar', x: 0, y: fy, z: -7.1, rotY: 0, width: 5.4, height: 3.4, depth: 2.5, primaryColor: 0xdc2626, accentColor: 0xfbbf24 },
        { id: `${tag}_off1`, kind: 'coffee_table', x: -3.1, y: fy, z: -1.8, rotY: 0, width: 2.1, height: 0.65, depth: 1.1, primaryColor: 0x991b1b, accentColor: 0xfbbf24 },
        { id: `${tag}_off2`, kind: 'coffee_table', x: 3.1, y: fy, z: -1.8, rotY: 0, width: 2.1, height: 0.65, depth: 1.1, primaryColor: 0x991b1b, accentColor: 0xfbbf24 },
        { id: `${tag}_sofa`, kind: 'sofa', x: 0, y: fy, z: 2.2, rotY: Math.PI, width: 2.8, height: 0.85, depth: 0.9, primaryColor: 0x7f1d1d, accentColor: 0xfbbf24 },
      );
    } else if (f === 8) {
      // 8F Galeri Wayang, Batik & Pusaka Nusantara
      furniture.push(
        { id: `${tag}_wayang`, kind: 'wayang_stage', x: 0, y: fy, z: -6.4, rotY: 0, width: 5.6, height: 3.15, depth: 2.3, primaryColor: 0x5c2d0c, accentColor: 0xfbbf24 },
        { id: `${tag}_batik1`, kind: 'clothing_rack', x: -5.8, y: fy, z: -1.6, rotY: Math.PI * 0.5, width: 2.4, height: 1.85, depth: 0.8, primaryColor: 0x7c2d12, accentColor: 0x14b8a6 },
        { id: `${tag}_batik2`, kind: 'clothing_rack', x: -5.8, y: fy, z: 2.0, rotY: Math.PI * 0.5, width: 2.4, height: 1.85, depth: 0.8, primaryColor: 0x991b1b, accentColor: 0xf59e0b },
        { id: `${tag}_pusaka`, kind: 'display_case', x: 3.6, y: fy, z: -1.2, rotY: 0, width: 2.6, height: 1.5, depth: 1.3, primaryColor: 0x451a03, accentColor: 0xfbbf24 },
      );
    } else if (f === 9) {
      // 9F Balai Rumah Adat & Musik Daerah
      furniture.push(
        { id: `${tag}_musik`, kind: 'nusantara_music_set', x: 0, y: fy, z: -6.0, rotY: 0, width: 5.4, height: 2.95, depth: 2.2, primaryColor: 0x92400e, accentColor: 0xc084fc },
        { id: `${tag}_diorama1`, kind: 'display_case', x: -4.8, y: fy, z: -1.2, rotY: 0, width: 2.8, height: 1.5, depth: 1.4, primaryColor: 0x5c2d0c, accentColor: 0xf59e0b },
        { id: `${tag}_diorama2`, kind: 'display_case', x: 3.2, y: fy, z: -1.2, rotY: 0, width: 2.8, height: 1.5, depth: 1.4, primaryColor: 0x5c2d0c, accentColor: 0x38bdf8 },
        { id: `${tag}_table`, kind: 'dining_table', x: -1.2, y: fy, z: 2.6, rotY: 0, width: 3.0, height: 0.82, depth: 1.1, primaryColor: 0x78350f, accentColor: 0xfbbf24 },
      );
    } else {
      // 10F Kubah Kerukunan & Teratai Abadi
      furniture.push(
        { id: `${tag}_pool`, kind: 'harmony_lotus_pool', x: 0, y: fy, z: -2.2, rotY: 0, width: 5.0, height: 2.6, depth: 5.0, primaryColor: 0xfde047, accentColor: 0x38bdf8 },
        { id: `${tag}_sofa_w`, kind: 'sofa', x: -6.2, y: fy, z: -2.2, rotY: Math.PI * 0.5, width: 2.6, height: 0.85, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0xfde047 },
        { id: `${tag}_sofa_e`, kind: 'sofa', x: 5.2, y: fy, z: -2.2, rotY: -Math.PI * 0.5, width: 2.6, height: 0.85, depth: 0.9, primaryColor: 0x7c2d12, accentColor: 0xfde047 },
        { id: `${tag}_pl1`, kind: 'plant', x: -6.6, y: fy, z: -8.2, rotY: 0, width: 0.8, height: 1.85, depth: 0.8, primaryColor: 0x15803d, blocksCamera: false },
        { id: `${tag}_pl2`, kind: 'plant', x: 4.8, y: fy, z: -8.2, rotY: 0, width: 0.8, height: 1.85, depth: 0.8, primaryColor: 0x15803d, blocksCamera: false },
      );
    }

    // Continuous Alternating Switchback Stairs: 1F <-> 2F <-> ... <-> 10F
    if (f < floorsCount) {
      const useA = f % 2 === 1;
      const lane = useA ? stairLaneA : stairLaneB;
      const nextY = ceilY;
      carveFloorSlabsHole(floorSlabs, f + 1, lane.minX, lane.maxX, lane.minZ, lane.maxZ);
      staircases.push({
        id: `nh_st_${f}_${f + 1}`,
        fromFloor: f,
        toFloor: f + 1,
        minX: lane.minX,
        maxX: lane.maxX,
        minZ: lane.minZ,
        maxZ: lane.maxZ,
        yStart: fy,
        yEnd: nextY,
        axis: 'x',
        direction: useA ? 1 : -1,
      });

      const rTag = `nh_rail_${f}`;
      walls.push(
        { id: `${rTag}_n`, minX: lane.minX - 0.08, maxX: lane.maxX + 0.08, minY: nextY, maxY: nextY + 1.0, minZ: lane.minZ - 0.1, maxZ: lane.minZ + 0.04, color: 0x92400e, kind: 'railing', blocksCamera: false },
        { id: `${rTag}_s`, minX: lane.minX - 0.08, maxX: lane.maxX + 0.08, minY: nextY, maxY: nextY + 1.0, minZ: lane.maxZ - 0.04, maxZ: lane.maxZ + 0.1, color: 0x92400e, kind: 'railing', blocksCamera: false },
      );
      if (useA) {
        walls.push({ id: `${rTag}_w`, minX: lane.minX - 0.1, maxX: lane.minX + 0.04, minY: nextY, maxY: nextY + 1.0, minZ: lane.minZ, maxZ: lane.maxZ, color: 0x92400e, kind: 'railing', blocksCamera: false });
      } else {
        walls.push({ id: `${rTag}_e`, minX: lane.maxX - 0.04, maxX: lane.maxX + 0.1, minY: nextY, maxY: nextY + 1.0, minZ: lane.minZ, maxZ: lane.maxZ, color: 0x92400e, kind: 'railing', blocksCamera: false });
      }
    }
  }

  return {
    id: `int_${buildingId}`,
    buildingId,
    name,
    category: 'business',
    subtype: 'nusantara_harmony',
    floorsCount,
    bounds: { minX, maxX, minZ, maxZ },
    spawn: { x: 0, y: 0, z: 8.2, yaw: 0 },
    floorSlabs,
    staircases,
    elevators: [
      {
        id: 'bldg_elev',
        x: elX,
        z: elZ,
        width: elW,
        depth: elD,
        floors: elevFloors,
      },
    ],
    walls,
    doors,
    furniture,
    lights,
    ambientColor: 0xfff8e7,
    wallColor: 0xf6ebd8,
    ceilingColor: 0x7c4a26,
    accentColor,
  };
}

interface BasementAndElevLayout {
  baseMinX: number;
  baseMaxX: number;
  baseMinZ: number;
  baseMaxZ: number;
  elev?: { x: number; z: number; width: number; depth: number; exitZ: number; exitYaw: number };
  stairLaneA: { minX: number; maxX: number; minZ: number; maxZ: number };
  stairLaneB: { minX: number; maxX: number; minZ: number; maxZ: number };
}

function getBasementAndElevLayout(bp: InteriorBlueprint): BasementAndElevLayout {
  const { buildingId, subtype, bounds } = bp;
  if (PETRONAS_BUILDINGS.has(buildingId)) {
    return {
      baseMinX: -10.0,
      baseMaxX: 10.0,
      baseMinZ: bounds.minZ,
      baseMaxZ: bounds.maxZ,
      stairLaneA: { minX: 5.0, maxX: 9.0, minZ: 5.6, maxZ: 7.2 },
      stairLaneB: { minX: 5.0, maxX: 9.0, minZ: 4.0, maxZ: 5.5 },
    };
  }
  if (BURJ_MEGALL_BUILDINGS.has(buildingId)) {
    return {
      baseMinX: bounds.minX,
      baseMaxX: bounds.maxX,
      baseMinZ: bounds.minZ,
      baseMaxZ: bounds.maxZ,
      stairLaneA: { minX: 5.8, maxX: 10.2, minZ: 6.4, maxZ: 8.0 },
      stairLaneB: { minX: 5.8, maxX: 10.2, minZ: 4.8, maxZ: 6.3 },
    };
  }
  if (TAIPEI_101_BUILDINGS.has(buildingId)) {
    return {
      baseMinX: bounds.minX,
      baseMaxX: bounds.maxX,
      baseMinZ: bounds.minZ,
      baseMaxZ: bounds.maxZ,
      stairLaneA: { minX: 5.4, maxX: 9.4, minZ: 6.0, maxZ: 7.6 },
      stairLaneB: { minX: 5.4, maxX: 9.4, minZ: 4.4, maxZ: 5.9 },
    };
  }
  if (BOROBUDUR_BUILDINGS.has(buildingId)) {
    return {
      baseMinX: bounds.minX,
      baseMaxX: bounds.maxX,
      baseMinZ: bounds.minZ,
      baseMaxZ: bounds.maxZ,
      stairLaneA: { minX: 5.0, maxX: 8.8, minZ: 5.6, maxZ: 7.2 },
      stairLaneB: { minX: 5.0, maxX: 8.8, minZ: 4.0, maxZ: 5.5 },
    };
  }
  if (TOWER_22F_BUILDINGS.has(buildingId) || TOWER_10F_BUILDINGS.has(buildingId) || TOWER_8F_BUILDINGS.has(buildingId)) {
    return {
      baseMinX: bounds.minX,
      baseMaxX: bounds.maxX,
      baseMinZ: bounds.minZ,
      baseMaxZ: bounds.maxZ,
      stairLaneA: { minX: 4.8, maxX: 8.6, minZ: 5.6, maxZ: 7.1 },
      stairLaneB: { minX: 4.8, maxX: 8.6, minZ: 4.1, maxZ: 5.5 },
    };
  }

  switch (subtype) {
    case 'apartment':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        stairLaneA: { minX: 3.4, maxX: 6.9, minZ: 4.5, maxZ: 5.9 },
        stairLaneB: { minX: 3.4, maxX: 6.9, minZ: 3.0, maxZ: 4.4 },
      };
    case 'office':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        stairLaneA: { minX: 2.8, maxX: 6.3, minZ: 4.1, maxZ: 5.5 },
        stairLaneB: { minX: 2.8, maxX: 6.3, minZ: 2.6, maxZ: 4.0 },
      };
    case 'corporate':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        stairLaneA: { minX: 4.2, maxX: 7.7, minZ: 4.9, maxZ: 6.3 },
        stairLaneB: { minX: 4.2, maxX: 7.7, minZ: 3.4, maxZ: 4.8 },
      };
    case 'small_house':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: -0.2, z: -4.0, width: 1.9, depth: 1.8, exitZ: -2.35, exitYaw: Math.PI },
        stairLaneA: { minX: -5.0, maxX: -1.6, minZ: 3.35, maxZ: 4.7 },
        stairLaneB: { minX: -5.0, maxX: -1.6, minZ: 1.8, maxZ: 3.15 },
      };
    case 'modern_house':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 2.25, z: -4.45, width: 1.9, depth: 1.8, exitZ: -2.8, exitYaw: Math.PI },
        stairLaneA: { minX: -5.8, maxX: -2.4, minZ: 3.6, maxZ: 5.0 },
        stairLaneB: { minX: -5.8, maxX: -2.4, minZ: 2.0, maxZ: 3.4 },
      };
    case 'convenience_store':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 4.2, z: 3.7, width: 1.9, depth: 1.8, exitZ: 5.4, exitYaw: 0 },
        stairLaneA: { minX: 0.0, maxX: 3.6, minZ: -6.15, maxZ: -4.8 },
        stairLaneB: { minX: 0.0, maxX: 3.6, minZ: -4.65, maxZ: -3.5 },
      };
    case 'restaurant':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 0.4, z: -0.95, width: 1.9, depth: 1.8, exitZ: 0.7, exitYaw: Math.PI },
        stairLaneA: { minX: 0.4, maxX: 4.2, minZ: -5.6, maxZ: -4.2 },
        stairLaneB: { minX: 0.4, maxX: 4.2, minZ: -4.05, maxZ: -2.65 },
      };
    case 'cafe':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 2.1, z: -3.85, width: 1.9, depth: 1.8, exitZ: -2.2, exitYaw: Math.PI },
        stairLaneA: { minX: -5.1, maxX: -1.6, minZ: 3.3, maxZ: 4.7 },
        stairLaneB: { minX: -5.1, maxX: -1.6, minZ: 1.75, maxZ: 3.15 },
      };
    case 'mall':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 9.0, z: -6.1, width: 2.1, depth: 2.0, exitZ: -4.25, exitYaw: Math.PI },
        stairLaneA: { minX: -9.6, maxX: -5.8, minZ: 5.0, maxZ: 6.6 },
        stairLaneB: { minX: -9.6, maxX: -5.8, minZ: 3.4, maxZ: 4.85 },
      };
    case 'workshop':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 0.2, z: -5.3, width: 2.0, depth: 1.9, exitZ: -3.5, exitYaw: Math.PI },
        stairLaneA: { minX: 2.2, maxX: 6.0, minZ: 4.5, maxZ: 6.0 },
        stairLaneB: { minX: 2.2, maxX: 6.0, minZ: 2.9, maxZ: 4.35 },
      };
    case 'warehouse':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 2.6, z: -5.7, width: 2.0, depth: 1.9, exitZ: -3.9, exitYaw: Math.PI },
        stairLaneA: { minX: -7.2, maxX: -3.4, minZ: 4.6, maxZ: 6.1 },
        stairLaneB: { minX: -7.2, maxX: -3.4, minZ: 3.0, maxZ: 4.45 },
      };
    case 'factory':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 3.0, z: -6.1, width: 2.0, depth: 1.9, exitZ: -4.3, exitYaw: Math.PI },
        stairLaneA: { minX: -7.6, maxX: -3.8, minZ: 4.9, maxZ: 6.45 },
        stairLaneB: { minX: -7.6, maxX: -3.8, minZ: 3.3, maxZ: 4.75 },
      };
    case 'reward_shop':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 0.0, z: -6.25, width: 2.1, depth: 1.9, exitZ: -4.5, exitYaw: Math.PI },
        stairLaneA: { minX: 2.8, maxX: 6.6, minZ: 4.9, maxZ: 6.45 },
        stairLaneB: { minX: 2.8, maxX: 6.6, minZ: 3.3, maxZ: 4.75 },
      };
    case 'airport_terminal':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 3.8, z: -7.0, width: 2.1, depth: 2.0, exitZ: -5.1, exitYaw: Math.PI },
        stairLaneA: { minX: 6.4, maxX: 10.4, minZ: 5.4, maxZ: 7.1 },
        stairLaneB: { minX: 6.4, maxX: 10.4, minZ: 3.8, maxZ: 5.25 },
      };
    case 'military_hq':
    case 'school_campus':
    case 'university':
    case 'geo_lab':
    case 'space_station':
    case 'aqua_palace':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: 2.0, z: -4.8, width: 2.1, depth: 2.0, exitZ: -2.8, exitYaw: Math.PI },
        stairLaneA: { minX: 2.8, maxX: 6.5, minZ: 4.2, maxZ: 5.6 },
        stairLaneB: { minX: 2.8, maxX: 6.5, minZ: 2.6, maxZ: 4.0 },
      };
    case 'zoo_oceanarium':
    case 'nusantara_harmony':
      return {
        baseMinX: bounds.minX,
        baseMaxX: bounds.maxX,
        baseMinZ: bounds.minZ,
        baseMaxZ: bounds.maxZ,
        elev: { x: -8.2, z: 5.4, width: 2.1, depth: 2.0, exitZ: 7.6, exitYaw: Math.PI },
        stairLaneA: { minX: 3.4, maxX: 7.0, minZ: 8.0, maxZ: 9.5 },
        stairLaneB: { minX: 3.4, maxX: 7.0, minZ: 6.4, maxZ: 7.85 },
      };
  }
}

function addShaftWallsForLevel(
  walls: InteriorWallBox[],
  prefix: string,
  elX: number,
  elZ: number,
  elW: number,
  elD: number,
  minY: number,
  maxY: number,
): void {
  const hw = elW * 0.5;
  const hd = elD * 0.5;
  walls.push(
    { id: `${prefix}_w`, minX: elX - hw - 0.16, maxX: elX - hw + 0.02, minY, maxY, minZ: elZ - hd - 0.14, maxZ: elZ + hd, color: 0x334155, kind: 'wall', blocksCamera: true },
    { id: `${prefix}_e`, minX: elX + hw - 0.02, maxX: elX + hw + 0.16, minY, maxY, minZ: elZ - hd - 0.14, maxZ: elZ + hd, color: 0x334155, kind: 'wall', blocksCamera: true },
    { id: `${prefix}_b`, minX: elX - hw - 0.16, maxX: elX + hw + 0.16, minY, maxY, minZ: elZ - hd - 0.16, maxZ: elZ - hd + 0.08, color: 0x1e293b, kind: 'wall', blocksCamera: true },
  );
}

function attachBasementsAndUniversalElevator(bp: InteriorBlueprint): InteriorBlueprint {
  if (bp.subtype === 'zoo_oceanarium' || bp.subtype === 'geo_lab' || bp.subtype === 'nusantara_harmony') {
    // Oceanarium has 10-level seabed + 12-stop lift; Geo_Lab has ZERO elevators; Nusantara Harmony sits at -340m with 10 cultural/religious floors
    return bp;
  }
  const cfg = getBasementAndElevLayout(bp);
  const BASEMENT_FLOOR_H = 3.6;

  // 1. Ensure EVERY building has a working elevator serving Floor 1..Top AND B1-B3 basements
  if (bp.elevators.length === 0 && cfg.elev) {
    const eCfg = cfg.elev;
    const aboveFloors: InteriorElevatorFloor[] = [];
    for (let f = 1; f <= bp.floorsCount; f++) {
      const fSlab = bp.floorSlabs.find((s) => s.floorNumber === f);
      const fy = fSlab ? fSlab.y : 0;
      aboveFloors.push({
        floorNumber: f,
        y: fy,
        label: f === 1 ? 'Floor 1 · Lobby' : `Floor ${f}`,
        exitX: eCfg.x,
        exitZ: eCfg.exitZ,
        exitYaw: eCfg.exitYaw,
      });
      const ceilY = fSlab ? fSlab.ceilingY : fy + 3.6;
      addShaftWallsForLevel(bp.walls, `ue_${bp.buildingId}_f${f}`, eCfg.x, eCfg.z, eCfg.width, eCfg.depth, fy, ceilY);
      if (f >= 2) {
        carveFloorSlabsHole(
          bp.floorSlabs,
          f,
          eCfg.x - eCfg.width * 0.5 - 0.08,
          eCfg.x + eCfg.width * 0.5 + 0.08,
          eCfg.z - eCfg.depth * 0.5 - 0.08,
          eCfg.z + eCfg.depth * 0.5 + 0.05,
        );
      }
    }
    bp.elevators.push({
      id: 'bldg_elev',
      x: eCfg.x,
      z: eCfg.z,
      width: eCfg.width,
      depth: eCfg.depth,
      floors: aboveFloors,
    });
  } else if (bp.subtype === 'apartment' && bp.elevators.length > 0) {
    // Apartment lacked enclosure walls & upper slab cutouts for ap_elev
    const apEl = bp.elevators[0];
    for (let f = 1; f <= bp.floorsCount; f++) {
      const fSlab = bp.floorSlabs.find((s) => s.floorNumber === f);
      const fy = fSlab ? fSlab.y : Number(((f - 1) * 3.6).toFixed(2));
      const ceilY = fSlab ? fSlab.ceilingY : fy + 3.6;
      addShaftWallsForLevel(bp.walls, `ap_shaft_f${f}`, apEl.x, apEl.z, apEl.width, apEl.depth, fy, ceilY);
      if (f >= 2) {
        carveFloorSlabsHole(
          bp.floorSlabs,
          f,
          apEl.x - apEl.width * 0.5 - 0.08,
          apEl.x + apEl.width * 0.5 + 0.08,
          apEl.z - apEl.depth * 0.5 - 0.08,
          apEl.z + apEl.depth * 0.5 + 0.05,
        );
      }
    }
  }

  const elev = bp.elevators[0];
  const refExitX = elev.floors[0]?.exitX ?? elev.x;
  const refExitZ = elev.floors[0]?.exitZ ?? elev.z + elev.depth * 0.5 + 0.9;
  const refExitYaw = elev.floors[0]?.exitYaw ?? Math.PI;

  // Guarantee West Driveable Ramp Wing (x in [-20.2, -10.4]) & wide North/South turnaround aprons
  const baseMinX = Math.min(cfg.baseMinX, -20.2);
  const baseMaxX = Math.max(cfg.baseMaxX, 11.5);
  const baseMinZ = Math.min(cfg.baseMinZ, -10.8);
  const baseMaxZ = Math.max(cfg.baseMaxZ, 10.8);
  bp.basementBounds = {
    minX: baseMinX,
    maxX: baseMaxX,
    minZ: baseMinZ,
    maxZ: baseMaxZ,
  };

  // Continuous 3-level Underground Parking Vehicle Ramps (Street Gate <-> B1 <-> B2 <-> B3)
  const gateCenterX = -17.5;
  const gateWidth = 4.6;
  const rampMinZ = -4.4;
  const rampMaxZ = 4.9;
  const lane1MinX = -19.6;
  const lane1MaxX = -15.4;
  const lane2MinX = -15.0;
  const lane2MaxX = -10.8;

  bp.garageGate = {
    id: `garage_gate_${bp.buildingId}`,
    x: gateCenterX,
    y: -BASEMENT_FLOOR_H,
    z: baseMaxZ,
    yaw: Math.PI,
    width: gateWidth,
    spawnX: gateCenterX,
    spawnY: -BASEMENT_FLOOR_H,
    spawnZ: Number((baseMaxZ - 2.3).toFixed(2)),
    spawnYaw: 0,
  };

  bp.vehicleRamps = [
    {
      id: `vramp_${bp.buildingId}_b1_b2`,
      fromFloor: -2,
      toFloor: -1,
      minX: lane1MinX,
      maxX: lane1MaxX,
      minZ: rampMinZ,
      maxZ: rampMaxZ,
      yStart: -BASEMENT_FLOOR_H * 2,
      yEnd: -BASEMENT_FLOOR_H,
      axis: 'z',
      direction: 1,
    },
    {
      id: `vramp_${bp.buildingId}_b2_b3`,
      fromFloor: -3,
      toFloor: -2,
      minX: lane2MinX,
      maxX: lane2MaxX,
      minZ: rampMinZ,
      maxZ: rampMaxZ,
      yStart: -BASEMENT_FLOOR_H * 3,
      yEnd: -BASEMENT_FLOOR_H * 2,
      axis: 'z',
      direction: -1,
    },
  ];

  // 2. Build 3 Underground Basement Parking Levels (B1 = -1, B2 = -2, B3 = -3)
  const basementFloorsMeta: Array<{ num: -1 | -2 | -3; label: string; floorColor: number }> = [
    { num: -1, label: 'B1 · Parking Basement 1', floorColor: 0x64748b },
    { num: -2, label: 'B2 · Parking Basement 2', floorColor: 0x525d6d },
    { num: -3, label: 'B3 · Deep Vault Parking 3', floorColor: 0x475569 },
  ];

  const basementElevFloors: InteriorElevatorFloor[] = [];
  for (let i = basementFloorsMeta.length - 1; i >= 0; i--) {
    const bm = basementFloorsMeta[i];
    const by = Number((bm.num * BASEMENT_FLOOR_H).toFixed(2));
    basementElevFloors.push({
      floorNumber: bm.num,
      y: by,
      label: bm.label,
      exitX: refExitX,
      exitZ: refExitZ,
      exitYaw: refExitYaw,
    });
  }
  elev.floors = [...basementElevFloors, ...elev.floors].sort((a, b) => a.floorNumber - b.floorNumber);

  // Carve Floor 1 stairwell opening for 1F <-> B1 (Lane A) and add safety guardrails on Floor 1
  const laneA = cfg.stairLaneA;
  const laneB = cfg.stairLaneB;
  carveFloorSlabsHole(bp.floorSlabs, 1, laneA.minX, laneA.maxX, laneA.minZ, laneA.maxZ);
  // Railings around Floor 1 stairwell hole (leaving East side maxX open as stair entry)
  bp.walls.push(
    { id: 'f1_bst_rail_n', minX: laneA.minX - 0.1, maxX: laneA.maxX, minY: 0, maxY: 1.02, minZ: laneA.minZ - 0.12, maxZ: laneA.minZ + 0.04, color: 0xf59e0b, kind: 'railing', blocksCamera: false },
    { id: 'f1_bst_rail_s', minX: laneA.minX - 0.1, maxX: laneA.maxX, minY: 0, maxY: 1.02, minZ: laneA.maxZ - 0.04, maxZ: laneA.maxZ + 0.12, color: 0xf59e0b, kind: 'railing', blocksCamera: false },
    { id: 'f1_bst_rail_w', minX: laneA.minX - 0.12, maxX: laneA.minX + 0.04, minY: 0, maxY: 1.02, minZ: laneA.minZ, maxZ: laneA.maxZ, color: 0xf59e0b, kind: 'railing', blocksCamera: false },
  );

  // Underground Staircases connecting 1F <-> B1 <-> B2 <-> B3 cleanly without Y overlap
  bp.staircases.push(
    {
      id: `bst_${bp.buildingId}_1_b1`,
      fromFloor: -1,
      toFloor: 1,
      minX: laneA.minX,
      maxX: laneA.maxX,
      minZ: laneA.minZ,
      maxZ: laneA.maxZ,
      yStart: -BASEMENT_FLOOR_H,
      yEnd: 0,
      axis: 'x',
      direction: 1,
    },
    {
      id: `bst_${bp.buildingId}_b1_b2`,
      fromFloor: -2,
      toFloor: -1,
      minX: laneB.minX,
      maxX: laneB.maxX,
      minZ: laneB.minZ,
      maxZ: laneB.maxZ,
      yStart: -BASEMENT_FLOOR_H * 2,
      yEnd: -BASEMENT_FLOOR_H,
      axis: 'x',
      direction: -1,
    },
    {
      id: `bst_${bp.buildingId}_b2_b3`,
      fromFloor: -3,
      toFloor: -2,
      minX: laneA.minX,
      maxX: laneA.maxX,
      minZ: laneA.minZ,
      maxZ: laneA.maxZ,
      yStart: -BASEMENT_FLOOR_H * 3,
      yEnd: -BASEMENT_FLOOR_H * 2,
      axis: 'x',
      direction: 1,
    },
  );

  const carPalettes: number[][] = [
    [0x2563eb, 0xe2e8f0, 0x0f766e, 0x475569, 0xd97706, 0x1e293b],
    [0xdc2626, 0x0284c7, 0xf8fafc, 0x334155, 0x059669, 0x7c3aed],
    [0xf59e0b, 0x1e3a8a, 0x94a3b8, 0x111827, 0x0ea5e9, 0xb91c1c],
  ];

  const isSpotClearOnBasement = (cx: number, cz: number, hw: number, hd: number): boolean => {
    const wallMargin = 0.35;
    if (
      cx + hw + wallMargin > baseMaxX ||
      cx - hw - wallMargin < baseMinX ||
      cz + hd + wallMargin > baseMaxZ ||
      cz - hd - wallMargin < baseMinZ
    ) {
      return false;
    }
    // Keep entire West Ramp Wing (x <= -9.75) 100% open for driving & switchbacks
    if (cx - hw - 0.55 < -9.75) {
      return false;
    }
    const clearPad = 0.48;
    const overlaps = (ax0: number, ax1: number, az0: number, az1: number) =>
      cx - hw - clearPad < ax1 &&
      cx + hw + clearPad > ax0 &&
      cz - hd - clearPad < az1 &&
      cz + hd + clearPad > az0;

    // Keep elevator shaft + generous front call apron clear
    if (
      overlaps(
        elev.x - elev.width * 0.5 - 0.55,
        elev.x + elev.width * 0.5 + 0.55,
        elev.z - elev.depth * 0.5 - 0.4,
        elev.z + elev.depth * 0.5 + 2.1,
      )
    ) {
      return false;
    }
    // Keep both stairwell lanes + entry aprons clear
    if (overlaps(laneA.minX - 0.75, laneA.maxX + 0.75, laneA.minZ - 0.45, laneA.maxZ + 0.45)) {
      return false;
    }
    if (overlaps(laneB.minX - 0.75, laneB.maxX + 0.75, laneB.minZ - 0.45, laneB.maxZ + 0.45)) {
      return false;
    }
    return true;
  };

  for (let bIdx = 0; bIdx < basementFloorsMeta.length; bIdx++) {
    const bm = basementFloorsMeta[bIdx];
    const by = Number((bm.num * BASEMENT_FLOOR_H).toFixed(2));
    const ceilY = Number((by + BASEMENT_FLOOR_H).toFixed(2));
    const tag = `b${Math.abs(bm.num)}`;

    bp.floorSlabs.push({
      id: `${bp.buildingId}_${tag}_slab`,
      floorNumber: bm.num,
      minX: baseMinX,
      maxX: baseMaxX,
      minZ: baseMinZ,
      maxZ: baseMaxZ,
      y: by,
      ceilingY: ceilY,
      surface: 'concrete',
    });

    if (bm.num === -1 || bm.num === -2) {
      carveFloorSlabsHole(
        bp.floorSlabs,
        bm.num,
        elev.x - elev.width * 0.5 - 0.08,
        elev.x + elev.width * 0.5 + 0.08,
        elev.z - elev.depth * 0.5 - 0.08,
        elev.z + elev.depth * 0.5 + 0.05,
      );
    }
    if (bm.num === -1) {
      carveFloorSlabsHole(bp.floorSlabs, -1, laneB.minX, laneB.maxX, laneB.minZ, laneB.maxZ);
      // Carve B1 ramp pit for B1 <-> B2 driving ramp (Lane 1)
      carveFloorSlabsHole(bp.floorSlabs, -1, lane1MinX - 0.12, lane1MaxX + 0.12, rampMinZ - 0.08, rampMaxZ + 0.08);
    } else if (bm.num === -2) {
      carveFloorSlabsHole(bp.floorSlabs, -2, laneA.minX, laneA.maxX, laneA.minZ, laneA.maxZ);
      // Carve B2 ramp pit for B2 <-> B3 driving ramp (Lane 2)
      carveFloorSlabsHole(bp.floorSlabs, -2, lane2MinX - 0.12, lane2MaxX + 0.12, rampMinZ - 0.08, rampMaxZ + 0.08);
    }

    // Perimeter retaining walls; B1 leaves a 4.6m wide x 3.25m high driveway archway at gateCenterX
    if (bm.num === -1) {
      addWallWithDoorGap(
        bp.walls,
        `${bp.buildingId}_${tag}_perim_south`,
        'z',
        baseMaxZ,
        baseMinX,
        baseMaxX,
        by,
        ceilY,
        bm.floorColor,
        'wall',
        gateCenterX,
        gateWidth,
        by + 3.25,
      );
      addWallWithDoorGap(bp.walls, `${bp.buildingId}_${tag}_perim_north`, 'z', baseMinZ, baseMinX, baseMaxX, by, ceilY, bm.floorColor, 'wall');
      addWallWithDoorGap(bp.walls, `${bp.buildingId}_${tag}_perim_west`, 'x', baseMinX, baseMinZ, baseMaxZ, by, ceilY, bm.floorColor, 'wall');
      addWallWithDoorGap(bp.walls, `${bp.buildingId}_${tag}_perim_east`, 'x', baseMaxX, baseMinZ, baseMaxZ, by, ceilY, bm.floorColor, 'wall');
    } else {
      addPerimeterBox(
        bp.walls,
        `${bp.buildingId}_${tag}_perim`,
        baseMinX,
        baseMaxX,
        baseMinZ,
        baseMaxZ,
        by,
        ceilY,
        bm.floorColor,
        0,
        2.6,
        false,
        false,
      );
    }

    // Ramp divider & east pit safety railings on B1 & B2 (open at North z < rampMinZ and South z > rampMaxZ)
    if (bm.num === -1 || bm.num === -2) {
      bp.walls.push(
        {
          id: `${bp.buildingId}_${tag}_ramp_div`,
          minX: -15.32,
          maxX: -15.08,
          minY: by,
          maxY: by + 1.0,
          minZ: rampMinZ,
          maxZ: rampMaxZ,
          color: 0xf59e0b,
          kind: 'railing',
          blocksCamera: false,
        },
        {
          id: `${bp.buildingId}_${tag}_ramp_east_rail`,
          minX: -10.72,
          maxX: -10.48,
          minY: by,
          maxY: by + 1.0,
          minZ: rampMinZ,
          maxZ: rampMaxZ,
          color: 0xf59e0b,
          kind: 'railing',
          blocksCamera: false,
        },
      );
    }

    addShaftWallsForLevel(
      bp.walls,
      `${bp.buildingId}_${tag}_elev_shaft`,
      elev.x,
      elev.z,
      elev.width,
      elev.depth,
      by,
      ceilY,
    );

    // Concrete parking garage support columns outside drive aisles & ramp wing
    const spanX = baseMaxX - baseMinX;
    const spanZ = baseMaxZ - baseMinZ;
    const colCandidates: Array<[number, number]> = [
      [-6.5, 0],
      [0.0, 0.8],
    ];
    colCandidates.forEach(([px, pz], ci) => {
      if (isSpotClearOnBasement(px, pz, 0.35, 0.35)) {
        bp.walls.push({
          id: `${bp.buildingId}_${tag}_col_${ci}`,
          minX: px - 0.28,
          maxX: px + 0.28,
          minY: by,
          maxY: ceilY,
          minZ: pz - 0.28,
          maxZ: pz + 0.28,
          color: 0xf59e0b,
          kind: 'pillar',
          blocksCamera: false,
        });
      }
    });

    // Candidate parking stalls cleanly located East of the ramp wing (x >= -9.0)
    const candidateStalls: Array<{ x: number; z: number; rotY: number }> = [
      { x: baseMaxX - 1.45, z: baseMinZ + 2.25, rotY: 0 },
      { x: baseMaxX - 3.95, z: baseMinZ + 2.25, rotY: 0 },
      { x: baseMaxX - 6.45, z: baseMinZ + 2.25, rotY: 0 },
      { x: baseMaxX - 1.45, z: baseMaxZ - 2.25, rotY: Math.PI },
      { x: baseMaxX - 3.95, z: baseMaxZ - 2.25, rotY: Math.PI },
      { x: -7.2, z: baseMinZ + 2.25, rotY: 0 },
      { x: -4.4, z: baseMinZ + 2.25, rotY: 0 },
      { x: -7.2, z: baseMaxZ - 2.25, rotY: Math.PI },
      { x: baseMaxX - 2.25, z: 0.0, rotY: -Math.PI * 0.5 },
      { x: baseMaxX - 2.25, z: -2.4, rotY: -Math.PI * 0.5 },
    ];

    const placedCars: Array<{ x: number; z: number; hw: number; hd: number }> = [];
    const palette = carPalettes[bIdx % carPalettes.length];
    let carCount = 0;

    for (const stall of candidateStalls) {
      if (carCount >= (spanX >= 26 ? 6 : 5)) break;
      const rot90 = Math.abs(Math.sin(stall.rotY)) > 0.7;
      const carW = 1.82;
      const carD = 3.55;
      const hw = (rot90 ? carD : carW) * 0.5;
      const hd = (rot90 ? carW : carD) * 0.5;

      if (!isSpotClearOnBasement(stall.x, stall.z, hw, hd)) continue;
      const overlapsCar = placedCars.some(
        (pc) => Math.abs(pc.x - stall.x) < pc.hw + hw + 0.55 && Math.abs(pc.z - stall.z) < pc.hd + hd + 0.55,
      );
      if (overlapsCar) continue;

      placedCars.push({ x: stall.x, z: stall.z, hw, hd });
      bp.furniture.push({
        id: `${bp.buildingId}_${tag}_car_${carCount}`,
        kind: 'parked_car',
        x: stall.x,
        y: by,
        z: stall.z,
        rotY: stall.rotY,
        width: carW,
        height: 1.42,
        depth: carD,
        primaryColor: palette[(carCount + bIdx) % palette.length],
        accentColor: bm.num === -3 ? 0xfbbf24 : 0xe2e8f0,
      });
      carCount++;
    }

    // Add parking attendant / EV charging security desk in B1/B2/B3 if space permits
    const deskSpotX = baseMaxX - 2.2;
    const deskSpotZ = 0.0;
    const deskNearCar = placedCars.some((pc) => Math.abs(pc.x - deskSpotX) < 1.8 && Math.abs(pc.z - deskSpotZ) < 1.8);
    if (!deskNearCar && isSpotClearOnBasement(deskSpotX, deskSpotZ, 0.9, 0.6)) {
      bp.furniture.push({
        id: `${bp.buildingId}_${tag}_booth`,
        kind: 'workbench',
        x: deskSpotX,
        y: by,
        z: deskSpotZ,
        rotY: -Math.PI * 0.5,
        width: 1.6,
        height: 0.96,
        depth: 0.75,
        primaryColor: 0x1e293b,
        accentColor: 0x38bdf8,
      });
    }

    // Crisp underground LED ceiling light bars (including ramp wing illumination)
    bp.lights.push(
      { x: -15.2, y: by + BASEMENT_FLOOR_H - 0.35, z: 0, color: 0xe0f2fe, intensity: 2.5, distance: 18 },
      { x: -spanX * 0.1, y: by + BASEMENT_FLOOR_H - 0.35, z: -spanZ * 0.15, color: 0xe0f2fe, intensity: 2.3, distance: 16 },
      { x: spanX * 0.25, y: by + BASEMENT_FLOOR_H - 0.35, z: spanZ * 0.15, color: 0xfef3c7, intensity: 2.2, distance: 16 },
    );
  }

  return bp;
}

export function createInteriorBlueprintForEntrance(
  entrance: BuildingEntranceSpec,
): InteriorBlueprint {
  const { buildingId, subtype, name, accentColor } = entrance;
  let bp: InteriorBlueprint;
  switch (subtype) {
    case 'small_house':
      bp = buildSmallHouse(buildingId, name, accentColor);
      break;
    case 'modern_house':
      bp = buildModernHouse(buildingId, name, accentColor);
      break;
    case 'apartment':
      bp = buildApartment(buildingId, name, accentColor, APARTMENT_5F_BUILDINGS.has(buildingId) ? 5 : 3);
      break;
    case 'convenience_store':
      bp = buildConvenienceStore(buildingId, name, accentColor);
      break;
    case 'reward_shop':
      bp = buildRewardCenter(buildingId, name, accentColor);
      break;
    case 'restaurant':
      bp = buildRestaurant(buildingId, name, accentColor);
      break;
    case 'cafe':
      bp = buildCafe(buildingId, name, accentColor);
      break;
    case 'mall':
      bp = buildMall(buildingId, name, accentColor);
      break;
    case 'office':
      bp = buildOffice(buildingId, name, accentColor, OFFICE_4F_BUILDINGS.has(buildingId) ? 4 : 2);
      break;
    case 'corporate':
      bp = buildCorporate(buildingId, name, accentColor);
      break;
    case 'workshop':
      bp = buildWorkshop(buildingId, name, accentColor);
      break;
    case 'warehouse':
      bp = buildWarehouse(buildingId, name, accentColor);
      break;
    case 'factory':
      bp = buildFactory(buildingId, name, accentColor);
      break;
    case 'airport_terminal':
      bp = buildAirportTerminal(buildingId, name, accentColor);
      break;
    case 'military_hq':
      bp = buildMilitaryHq(buildingId, name, accentColor);
      break;
    case 'school_campus':
      bp = buildSchoolCampus(buildingId, name, accentColor);
      break;
    case 'university':
      bp = buildUniversity(buildingId, name, accentColor);
      break;
    case 'zoo_oceanarium':
      bp = buildZooOceanarium(buildingId, name, accentColor);
      break;
    case 'geo_lab':
      bp = buildGeoLab(buildingId, name, accentColor);
      break;
    case 'aqua_palace':
      bp = buildAquaPalace(buildingId, name, accentColor);
      break;
    case 'space_station':
      bp = buildSpaceStation(buildingId, name, accentColor);
      break;
    case 'nusantara_harmony':
      bp = buildNusantaraHarmonyTower(buildingId, name, accentColor);
      break;
  }
  return attachBasementsAndUniversalElevator(bp);
}

export const ALL_BUILDING_SUBTYPES: BuildingSubtype[] = [
  'small_house',
  'modern_house',
  'apartment',
  'convenience_store',
  'reward_shop',
  'restaurant',
  'cafe',
  'mall',
  'office',
  'corporate',
  'workshop',
  'warehouse',
  'factory',
  'airport_terminal',
  'military_hq',
  'school_campus',
  'university',
  'zoo_oceanarium',
  'geo_lab',
  'aqua_palace',
  'space_station',
  'nusantara_harmony',
];
