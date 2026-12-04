import type { AirportSpec, BuildingSpec, ColliderBox } from './types';

export type AircraftKind =
  | 'widebody_airliner'
  | 'private_business_jet'
  | 'turboprop_regional'
  | 'light_cessna';

export interface AircraftDimensions {
  kind: AircraftKind;
  label: string;
  length: number;
  wingspan: number;
  tailHeight: number;
  clearanceRadius: number;
}

export const AIRCRAFT_DIMENSIONS: Record<AircraftKind, AircraftDimensions> = {
  widebody_airliner: {
    kind: 'widebody_airliner',
    label: 'Boeing 777 / A350 Widebody',
    length: 17.6,
    wingspan: 15.6,
    tailHeight: 5.8,
    clearanceRadius: 9.0,
  },
  private_business_jet: {
    kind: 'private_business_jet',
    label: 'Gulfstream G650 Business Jet',
    length: 12.6,
    wingspan: 11.2,
    tailHeight: 3.9,
    clearanceRadius: 6.4,
  },
  turboprop_regional: {
    kind: 'turboprop_regional',
    label: 'ATR-72 Regional Turboprop',
    length: 13.2,
    wingspan: 12.2,
    tailHeight: 4.5,
    clearanceRadius: 6.7,
  },
  light_cessna: {
    kind: 'light_cessna',
    label: 'Cessna 172 Skyhawk',
    length: 7.4,
    wingspan: 8.6,
    tailHeight: 2.55,
    clearanceRadius: 4.5,
  },
};

export interface RectBounds2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface AirportAircraftStand {
  id: string;
  airportId: string;
  airportCode: string;
  kind: AircraftKind;
  liveryIndex: number;
  x: number;
  z: number;
  /** Three.js Y rotation in radians (local aircraft nose points along -Z) */
  rotY: number;
  scale: number;
  length: number;
  wingspan: number;
  clearanceRadius: number;
  isMainGate: boolean;
}

function rectsOverlap(
  aMinX: number,
  aMaxX: number,
  aMinZ: number,
  aMaxZ: number,
  bMinX: number,
  bMaxX: number,
  bMinZ: number,
  bMaxZ: number,
): boolean {
  return aMinX < bMaxX && aMaxX > bMinX && aMinZ < bMaxZ && aMaxZ > bMinZ;
}

/**
 * Computes conservative axis-aligned half-extents of a rotated aircraft
 * centered at origin, where local forward is -Z (length along Z) and wingspan along X.
 */
export function getRotatedAircraftHalfExtents(
  kind: AircraftKind,
  rotY: number,
  scale = 1,
): { hx: number; hz: number } {
  const dims = AIRCRAFT_DIMENSIONS[kind];
  const halfW = dims.wingspan * 0.5 * scale;
  const halfL = dims.length * 0.5 * scale;
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  return {
    hx: halfW * c + halfL * s,
    hz: halfW * s + halfL * c,
  };
}

/**
 * Builds the non-aircraft obstacle rectangles inside an airport apron
 * (terminal + accordion jetway, ATC tower, hangar, runway strip, connector roads).
 */
export function getAirportObstacleRects(
  ap: AirportSpec,
  terminal: BuildingSpec | undefined,
  colliders: ColliderBox[],
): RectBounds2D[] {
  const obstacles: RectBounds2D[] = [];

  if (terminal) {
    obstacles.push({
      id: `${ap.id}_terminal`,
      minX: terminal.x - terminal.width * 0.5,
      maxX: terminal.x + terminal.width * 0.5,
      minZ: terminal.z - terminal.depth * 0.5,
      maxZ: terminal.z + terminal.depth * 0.5,
    });
    const jx = terminal.x + terminal.width * 0.26;
    obstacles.push({
      id: `${ap.id}_jetway`,
      minX: jx - 1.6,
      maxX: jx + 1.6,
      minZ: terminal.z + terminal.depth * 0.5,
      maxZ: terminal.z + terminal.depth * 0.5 + 9.2,
    });
  }

  // Include ATC, hangar, and any building collider overlapping the apron footprint
  for (const col of colliders) {
    if (col.id === ap.terminalBuildingId) continue;
    if (
      rectsOverlap(
        col.minX,
        col.maxX,
        col.minZ,
        col.maxZ,
        ap.apronMinX - 2,
        ap.apronMaxX + 2,
        ap.apronMinZ - 2,
        ap.apronMaxZ + 2,
      )
    ) {
      obstacles.push({
        id: col.id,
        minX: col.minX,
        maxX: col.maxX,
        minZ: col.minZ,
        maxZ: col.maxZ,
      });
    }
  }

  // Runway safety corridor (centerline dashes + threshold stripes span runwayZ ± 4.8)
  obstacles.push({
    id: `${ap.id}_runway`,
    minX: ap.runwayStartX - 2,
    maxX: ap.runwayEndX + 2,
    minZ: ap.runwayZ - 5.1,
    maxZ: ap.runwayZ + 5.1,
  });

  // Apron connector roads feeding into host city streets
  ap.connectorRects.forEach((cr, idx) => {
    obstacles.push({
      id: `${ap.id}_connector_${idx}`,
      minX: cr.minX - 0.6,
      maxX: cr.maxX + 0.6,
      minZ: cr.minZ - 0.6,
      maxZ: cr.maxZ + 0.6,
    });
  });

  return obstacles;
}

function isCandidateStandClear(
  ap: AirportSpec,
  kind: AircraftKind,
  x: number,
  z: number,
  rotY: number,
  scale: number,
  obstacles: RectBounds2D[],
  placedStands: AirportAircraftStand[],
): boolean {
  const { hx, hz } = getRotatedAircraftHalfExtents(kind, rotY, scale);
  const edgePad = 1.2;
  const minX = x - hx;
  const maxX = x + hx;
  const minZ = z - hz;
  const maxZ = z + hz;

  // Must remain strictly within concrete apron slab
  if (
    minX < ap.apronMinX + edgePad ||
    maxX > ap.apronMaxX - edgePad ||
    minZ < ap.apronMinZ + edgePad ||
    maxZ > ap.apronMaxZ - edgePad
  ) {
    return false;
  }

  // Keep player arrival spawn clear so teleported players never intersect a parked secondary plane
  const spawnDist = Math.hypot(x - ap.arrivalSpawnX, z - ap.arrivalSpawnZ);
  if (spawnDist < Math.max(hx, hz) + 2.2) {
    return false;
  }

  // Check obstacles (terminal, jetway, ATC, hangar, runway, connector roads) with 0.8m buffer
  const obsPad = 0.8;
  for (const ob of obstacles) {
    if (
      rectsOverlap(
        minX - obsPad,
        maxX + obsPad,
        minZ - obsPad,
        maxZ + obsPad,
        ob.minX,
        ob.maxX,
        ob.minZ,
        ob.maxZ,
      )
    ) {
      return false;
    }
  }

  // Check against already-placed aircraft (both AABB wing/nose box and separation radius)
  const standPad = 1.6;
  for (const s of placedStands) {
    const sExt = getRotatedAircraftHalfExtents(s.kind, s.rotY, s.scale);
    if (
      rectsOverlap(
        minX - standPad,
        maxX + standPad,
        minZ - standPad,
        maxZ + standPad,
        s.x - sExt.hx,
        s.x + sExt.hx,
        s.z - sExt.hz,
        s.z + sExt.hz,
      )
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Computes realistic, clearance-validated aircraft stands for a single airport.
 * Places a widebody jetliner at the main terminal gate plus 3 distinct regional/general
 * aviation aircraft types (business jet, turboprop regional, light Cessna) on open bays.
 */
export function computeAirportAircraftStands(
  ap: AirportSpec,
  buildings: BuildingSpec[],
  colliders: ColliderBox[],
  airportIndex = 0,
): AirportAircraftStand[] {
  const terminal = buildings.find((b) => b.id === ap.terminalBuildingId);
  const obstacles = getAirportObstacleRects(ap, terminal, colliders);
  const stands: AirportAircraftStand[] = [];

  // 1. Flagship Widebody Airliner at Main Terminal Jetway Gate
  // Automatically size & angle the flagship widebody so it clears both the terminal facade and runway
  const runwayEdgeDist = Math.max(4, Math.abs(ap.gateJetZ - ap.runwayZ) - 5.2);
  const terminalMaxZ = terminal ? terminal.z + terminal.depth * 0.5 : ap.apronMinZ;
  const terminalEdgeDist =
    ap.gateJetZ > terminalMaxZ ? ap.gateJetZ - terminalMaxZ : Math.abs(ap.gateJetZ - ap.apronMinZ);
  const gateMaxHalfZ = Math.max(4.5, Math.min(runwayEdgeDist, terminalEdgeDist) - 0.15);
  const gateDims = AIRCRAFT_DIMENSIONS.widebody_airliner;
  const gateYawOffset = gateMaxHalfZ < 7.5 ? Math.min(ap.gateJetYaw, 0.06) : ap.gateJetYaw;
  // Convert legacy +X-forward ap.gateJetYaw to -Z-forward aircraft rig yaw
  const gateRotY = gateYawOffset - Math.PI * 0.5;
  const unitExt = getRotatedAircraftHalfExtents('widebody_airliner', gateRotY, 1);
  const gateScale = Math.min(1.0, Number((gateMaxHalfZ / unitExt.hz).toFixed(3)));
  stands.push({
    id: `${ap.id}_gate_widebody`,
    airportId: ap.id,
    airportCode: ap.code,
    kind: 'widebody_airliner',
    liveryIndex: airportIndex % 4,
    x: ap.gateJetX,
    z: ap.gateJetZ,
    rotY: gateRotY,
    scale: gateScale,
    length: gateDims.length * gateScale,
    wingspan: gateDims.wingspan * gateScale,
    clearanceRadius: gateDims.clearanceRadius * gateScale,
    isMainGate: true,
  });

  // Determine north/south apron orientation (terminal & hangar sit on north side of apron)
  const termZ = terminal ? terminal.z : ap.centerZ - 16;
  const hangarCol = colliders.find((c) => c.id.includes('hangar') && c.minX >= ap.apronMinX - 5 && c.maxX <= ap.apronMaxX + 5);
  const atcCol = colliders.find((c) => c.id.includes('atc') && c.minX >= ap.apronMinX - 5 && c.maxX <= ap.apronMaxX + 5);
  const hangarMaxZ = hangarCol ? hangarCol.maxZ : termZ + 11;
  const atcMinX = atcCol ? atcCol.minX : ap.centerX - 31;
  const hangarMaxX = hangarCol ? hangarCol.maxX : ap.centerX + 45;

  const apronNorthMidZ = (termZ - 4 + Math.min(ap.runwayZ - 6, hangarMaxZ + 12)) * 0.5;
  const apronRampZ = Math.min(ap.runwayZ - 14, (hangarMaxZ + ap.runwayZ) * 0.5);

  const secondaryRequests: Array<{
    kind: AircraftKind;
    scale: number;
    liveryOffset: number;
    anchors: Array<{ x: number; z: number; rotY: number }>;
  }> = [
    {
      kind: 'private_business_jet',
      scale: 0.94,
      liveryOffset: 1,
      anchors: [
        // West Executive Apron (west of ATC tower)
        { x: (ap.apronMinX + atcMinX) * 0.5, z: apronNorthMidZ, rotY: -Math.PI * 0.72 },
        { x: ap.apronMinX + 16, z: apronRampZ, rotY: -Math.PI * 0.68 },
        { x: ap.apronMinX + 20, z: termZ + 2, rotY: -Math.PI * 0.78 },
        // East Ramp alternative if west is tight
        { x: ap.apronMaxX - 18, z: apronRampZ, rotY: Math.PI * 0.72 },
      ],
    },
    {
      kind: 'turboprop_regional',
      scale: 0.9,
      liveryOffset: 2,
      anchors: [
        // East Regional Apron (south of hangar or east of gate)
        { x: ap.apronMaxX - 18, z: apronRampZ, rotY: Math.PI * 0.74 },
        { x: ap.gateJetX + 26, z: ap.gateJetZ + 1, rotY: Math.PI * 0.76 },
        // South-of-runway general aviation apron (used on LBY west of connector road)
        { x: ap.apronMinX + 20, z: (ap.runwayZ + 5.5 + ap.apronMaxZ) * 0.5, rotY: -Math.PI * 0.52 },
        // West ramp fallback
        { x: ap.apronMinX + 24, z: apronRampZ, rotY: -Math.PI * 0.64 },
      ],
    },
    {
      kind: 'light_cessna',
      scale: 0.96,
      liveryOffset: 3,
      anchors: [
        // East-of-hangar GA tie-down bay (fits cleanly on LBY East & roomy aprons)
        { x: (hangarMaxX + ap.apronMaxX) * 0.5, z: termZ + 2, rotY: Math.PI * 0.85 },
        // South-East or East ramp GA bay
        { x: ap.apronMaxX - 14, z: ap.gateJetZ + 2, rotY: Math.PI * 0.68 },
        { x: ap.apronMaxX - 16, z: hangarMaxZ + 9, rotY: Math.PI * 0.75 },
        // South of runway West GA tie-down
        { x: ap.apronMinX + 34, z: (ap.runwayZ + 5.5 + ap.apronMaxZ) * 0.5, rotY: Math.PI * 0.55 },
        // West apron forward bay
        { x: ap.apronMinX + 12, z: ap.apronMinZ + 12, rotY: -Math.PI * 0.8 },
      ],
    },
  ];

  secondaryRequests.forEach((req, reqIdx) => {
    const dims = AIRCRAFT_DIMENSIONS[req.kind];
    let placed = false;

    // First try anchor points + fine local search offsets around each anchor
    const searchOffsets: Array<[number, number]> = [
      [0, 0],
      [0, -3],
      [0, 3],
      [-3, 0],
      [3, 0],
      [-4, -4],
      [4, 4],
      [-4, 4],
      [4, -4],
      [-7, 0],
      [7, 0],
      [0, -6],
      [0, 6],
    ];

    for (const anchor of req.anchors) {
      if (placed) break;
      for (const [ox, oz] of searchOffsets) {
        const cx = Number((anchor.x + ox).toFixed(2));
        const cz = Number((anchor.z + oz).toFixed(2));
        if (isCandidateStandClear(ap, req.kind, cx, cz, anchor.rotY, req.scale, obstacles, stands)) {
          stands.push({
            id: `${ap.id}_${req.kind}_${reqIdx}`,
            airportId: ap.id,
            airportCode: ap.code,
            kind: req.kind,
            liveryIndex: (airportIndex + req.liveryOffset) % 4,
            x: cx,
            z: cz,
            rotY: anchor.rotY,
            scale: req.scale,
            length: dims.length * req.scale,
            wingspan: dims.wingspan * req.scale,
            clearanceRadius: dims.clearanceRadius * req.scale,
            isMainGate: false,
          });
          placed = true;
          break;
        }
      }
    }

    // Systematic apron grid fallback in case an airport has unusual connector geometry
    if (!placed) {
      const yaws = [Math.PI * 0.75, -Math.PI * 0.75, Math.PI * 0.5, -Math.PI * 0.5, 0];
      for (let gz = ap.apronMinZ + 7; gz <= ap.apronMaxZ - 7 && !placed; gz += 4) {
        for (let gx = ap.apronMinX + 7; gx <= ap.apronMaxX - 7 && !placed; gx += 5) {
          for (const yaw of yaws) {
            if (isCandidateStandClear(ap, req.kind, gx, gz, yaw, req.scale, obstacles, stands)) {
              stands.push({
                id: `${ap.id}_${req.kind}_${reqIdx}`,
                airportId: ap.id,
                airportCode: ap.code,
                kind: req.kind,
                liveryIndex: (airportIndex + req.liveryOffset) % 4,
                x: gx,
                z: gz,
                rotY: yaw,
                scale: req.scale,
                length: dims.length * req.scale,
                wingspan: dims.wingspan * req.scale,
                clearanceRadius: dims.clearanceRadius * req.scale,
                isMainGate: false,
              });
              placed = true;
              break;
            }
          }
        }
      }
    }
  });

  return stands;
}

export function computeAllAirportAircraftStands(
  airports: AirportSpec[],
  buildings: BuildingSpec[],
  colliders: ColliderBox[],
): AirportAircraftStand[] {
  const result: AirportAircraftStand[] = [];
  airports.forEach((ap, index) => {
    result.push(...computeAirportAircraftStands(ap, buildings, colliders, index));
  });
  return result;
}
