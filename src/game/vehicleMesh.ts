import * as THREE from 'three';
import type { VehicleState } from './types';
import { VEHICLE_SPECS } from './vehicleData';

export interface VehicleRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  frontSteerPivots: THREE.Group[];
  wheels: THREE.Object3D[];
  paintMat: THREE.MeshStandardMaterial;
  tailLightMat: THREE.MeshStandardMaterial;
  headLightMat: THREE.MeshStandardMaterial;
  reverseLightMat?: THREE.MeshStandardMaterial;
  policeRedMat?: THREE.MeshStandardMaterial;
  policeBlueMat?: THREE.MeshStandardMaterial;
  steeringWheel?: THREE.Object3D;
  periscopeGroup?: THREE.Object3D;
  dispose: () => void;
}

/**
 * Extrudes a 2D side-profile [shapeX (forward -Z), shapeY (up +Y)] across X width centered at 0.
 */
function createSideProfileGeo(
  points: ReadonlyArray<readonly [number, number]>,
  width: number,
  bevel = 0.04,
  curveSegments = 8,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerW = Math.max(0.06, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: bevel > 0.002,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Extrudes a car/SUV/pickup side silhouette with semicircular wheel-arch cutouts along the bottom edge.
 * Points must trace: bottom-rear -> rear-overhang -> (rear & front wheel arches inserted) -> front-splitter -> nose -> hood -> windshield -> roof -> rear-deck.
 */
function createCarSilhouetteWithArches(
  rearX: number,
  frontX: number,
  sillY: number,
  rearAxleX: number,
  frontAxleX: number,
  archRadius: number,
  archCenterY: number,
  upperProfile: ReadonlyArray<readonly [number, number]>,
  width: number,
  bevel = 0.045,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(rearX, sillY);
  shape.lineTo(rearAxleX - archRadius, sillY);
  shape.absarc(rearAxleX, archCenterY, archRadius, Math.PI, 0, true);
  shape.lineTo(frontAxleX - archRadius, sillY);
  shape.absarc(frontAxleX, archCenterY, archRadius, Math.PI, 0, true);
  shape.lineTo(frontX, sillY + 0.02);

  for (let i = 0; i < upperProfile.length; i++) {
    shape.lineTo(upperProfile[i][0], upperProfile[i][1]);
  }
  shape.closePath();

  const innerW = Math.max(0.2, width - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerW,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerW * 0.5);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export function createVehicleRig(
  vehicle: VehicleState,
  contactShadowMap: THREE.Texture,
  enableShadows: boolean,
): VehicleRig {
  const spec = VEHICLE_SPECS[vehicle.kind];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const frontSteerPivots: THREE.Group[] = [];
  const wheels: THREE.Object3D[] = [];

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: vehicle.isPolice ? 0x162238 : vehicle.color,
      roughness: 0.2,
      metalness: 0.56,
      clearcoat: 0.96,
      clearcoatRoughness: 0.09,
      envMapIntensity: 1.35,
    }),
  );
  const policeWhiteMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.24,
      metalness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.62, metalness: 0.35 }),
  );
  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x151920, roughness: 0.38, metalness: 0.52 }),
  );
  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.78, metalness: 0.12 }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.14, metalness: 0.92 }),
  );
  const alloyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbac3cf, roughness: 0.22, metalness: 0.86 }),
  );
  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.26, metalness: 0.84 }),
  );
  const caliperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: vehicle.kind === 'sports' || spec.isMotorcycle ? 0xdc2626 : 0x475569,
      roughness: 0.3,
      metalness: 0.5,
    }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1622,
      roughness: 0.08,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.85,
    }),
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.86, metalness: 0.06 }),
  );
  const headLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffefb8,
      emissiveIntensity: 0.5,
      roughness: 0.12,
    }),
  );
  const tailLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd92626,
      emissive: 0xff2929,
      emissiveIntensity: 0.38,
      roughness: 0.16,
    }),
  );
  const reverseLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xf8fafc,
      emissiveIntensity: 0.15,
      roughness: 0.18,
    }),
  );
  const amberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    }),
  );

  // Soft Ground Contact Shadow
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(spec.width * 1.38, spec.length * 1.14)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: contactShadowMap,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    ),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  const buildDetailedWheel = (
    radius: number,
    width: number,
    sideSign: number,
  ): THREE.Group => {
    const wg = new THREE.Group();

    // Pneumatic tire tread + rounded shoulders
    const tire = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius, radius, width * 0.84, 20)),
      tireMat,
    );
    tire.rotation.z = Math.PI * 0.5;
    tire.castShadow = enableShadows;
    wg.add(tire);

    const sidewallOuter = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(radius * 0.78, radius * 0.21, 8, 20)),
      tireMat,
    );
    sidewallOuter.rotation.y = Math.PI * 0.5;
    sidewallOuter.position.x = sideSign * (width * 0.26);
    wg.add(sidewallOuter);

    // Alloy barrel + center hub
    const rimRadius = radius * 0.62;
    const rimBarrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.88, 16)),
      alloyMat,
    );
    rimBarrel.rotation.z = Math.PI * 0.5;
    wg.add(rimBarrel);

    const rotor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rimRadius * 0.78, rimRadius * 0.78, 0.04, 14)),
      chromeMat,
    );
    rotor.rotation.z = Math.PI * 0.5;
    rotor.position.x = -sideSign * (width * 0.14);
    wg.add(rotor);

    // 5-Spoke Star Alloy Pattern
    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.035, rimRadius * 1.76, 0.045));
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.position.x = sideSign * (width * 0.42);
      spoke.rotation.x = (s * Math.PI) / 5;
      wg.add(spoke);
    }

    const lugCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.16, radius * 0.18, 0.05, 10)),
      trimMat,
    );
    lugCap.rotation.z = Math.PI * 0.5;
    lugCap.position.x = sideSign * (width * 0.44);
    wg.add(lugCap);

    return wg;
  };

  const buildCaliper = (radius: number, width: number, sideSign: number): THREE.Mesh => {
    const caliper = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, radius * 0.36, radius * 0.24)),
      caliperMat,
    );
    caliper.position.set(sideSign * (width * 0.12), radius * 0.28, -radius * 0.34);
    return caliper;
  };

  let policeRedMat: THREE.MeshStandardMaterial | undefined;
  let policeBlueMat: THREE.MeshStandardMaterial | undefined;
  let steeringWheel: THREE.Object3D | undefined;
  let periscopeGroup: THREE.Object3D | undefined;

  if (spec.isMotorcycle) {
    // Sculpted Sport-Naked Motorcycle facing -Z
    // Trellis frame & sculpted belly pan
    const trellisGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.68, 0.44],
          [-0.18, 0.34],
          [0.36, 0.36],
          [0.54, 0.62],
          [0.44, 0.84],
          [-0.12, 0.72],
          [-0.78, 0.78],
          [-0.86, 0.68],
        ],
        0.26,
        0.03,
      ),
    );
    const frame = new THREE.Mesh(trellisGeo, trimMat);
    frame.castShadow = enableShadows;
    chassisGroup.add(frame);

    // Sculpted knee-indented fuel tank
    const tankGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.08, 0.74],
          [0.32, 0.74],
          [0.48, 0.92],
          [0.34, 1.03],
          [0.05, 0.96],
          [-0.1, 0.82],
        ],
        0.38,
        0.045,
      ),
    );
    const tank = new THREE.Mesh(tankGeo, paintMat);
    tank.castShadow = enableShadows;
    chassisGroup.add(tank);

    // Tail cowl fairing
    const tailCowlGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.96, 0.84],
          [-0.5, 0.74],
          [-0.45, 0.88],
          [-0.92, 0.95],
        ],
        0.28,
        0.03,
      ),
    );
    const tailCowl = new THREE.Mesh(tailCowlGeo, paintMat);
    tailCowl.castShadow = enableShadows;
    chassisGroup.add(tailCowl);

    // Contoured 2-tier saddle
    const saddleGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.62, 0.78],
          [-0.06, 0.72],
          [-0.08, 0.82],
          [-0.36, 0.82],
          [-0.64, 0.9],
        ],
        0.3,
        0.03,
      ),
    );
    const saddle = new THREE.Mesh(saddleGeo, interiorMat);
    chassisGroup.add(saddle);

    // Exposed V-Twin Engine Fins & Golden Exhaust Headers -> Upswept Dual Mufflers
    const engineCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 12)),
      alloyMat,
    );
    engineCore.rotation.z = Math.PI * 0.5;
    engineCore.position.set(0, 0.5, 0.04);
    chassisGroup.add(engineCore);

    for (const exSide of [-1, 1]) {
      const headerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(exSide * 0.12, 0.52, -0.22),
        new THREE.Vector3(exSide * 0.18, 0.3, 0.02),
        new THREE.Vector3(exSide * 0.19, 0.34, 0.42),
        new THREE.Vector3(exSide * 0.21, 0.56, 0.86),
      ]);
      const headerMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(headerCurve, 12, 0.028, 7, false)),
        bronzeMat,
      );
      chassisGroup.add(headerMesh);

      const can = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.044, 0.44, 10)),
        carbonMat,
      );
      can.rotation.x = Math.PI * 0.42;
      can.position.set(exSide * 0.21, 0.54, 0.82);
      chassisGroup.add(can);
    }

    // Rear Swingarm + Rear Wheel + Stationary Caliper
    const swingarm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.56)),
      alloyMat,
    );
    swingarm.position.set(0, 0.34, 0.48);
    chassisGroup.add(swingarm);

    const rearWheel = buildDetailedWheel(spec.wheelRadius, 0.2, 1);
    rearWheel.position.set(0, spec.wheelRadius, 0.72);
    chassisGroup.add(rearWheel);
    wheels.push(rearWheel);

    // LED tailbar
    const taillight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.06, 0.06)),
      tailLightMat,
    );
    taillight.position.set(0, 0.88, 0.94);
    chassisGroup.add(taillight);

    // Steerable Front Fork Pivot: USD Inverted Forks + Fairing + Halo Headlight + Handlebar + Front Wheel
    const forkPivot = new THREE.Group();
    forkPivot.position.set(0, spec.wheelRadius, -0.72);
    chassisGroup.add(forkPivot);
    frontSteerPivots.push(forkPivot);

    for (const fx of [-0.11, 0.11]) {
      const lowerTube = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.45, 8)),
        chromeMat,
      );
      lowerTube.position.set(fx, 0.18, 0.06);
      lowerTube.rotation.x = 0.26;
      const upperStanchion = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.034, 0.42, 8)),
        bronzeMat,
      );
      upperStanchion.position.set(fx, 0.52, 0.15);
      upperStanchion.rotation.x = 0.26;
      forkPivot.add(lowerTube, upperStanchion);
    }

    // Front Fender Arch
    const frontFender = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spec.wheelRadius + 0.04, spec.wheelRadius + 0.04, 0.17, 12, 1, true, -0.8, 1.6)),
      paintMat,
    );
    frontFender.rotation.z = Math.PI * 0.5;
    forkPivot.add(frontFender);

    // Tapered Streetfighter Cowl + Tinted Flyscreen + Halo Projector Lamp
    const noseCowl = new THREE.Mesh(
      trackGeo(
        createSideProfileGeo(
          [
            [-0.02, 0.42],
            [0.14, 0.46],
            [0.08, 0.66],
            [-0.08, 0.62],
          ],
          0.26,
          0.025,
        ),
      ),
      paintMat,
    );
    forkPivot.add(noseCowl);

    const flyscreen = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.18, 0.03)),
      glassMat,
    );
    flyscreen.position.set(0, 0.72, -0.02);
    flyscreen.rotation.x = -0.52;
    forkPivot.add(flyscreen);

    const headlight = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.075, 0.085, 0.06, 12)),
      headLightMat,
    );
    headlight.rotation.x = Math.PI * 0.5;
    headlight.position.set(0, 0.52, -0.14);
    forkPivot.add(headlight);

    const handlebar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.74, 8)),
      chromeMat,
    );
    handlebar.rotation.z = Math.PI * 0.5;
    handlebar.position.set(0, 0.72, 0.16);
    forkPivot.add(handlebar);

    for (const gx of [-0.34, 0.34]) {
      const grip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 8)),
        trimMat,
      );
      grip.rotation.z = Math.PI * 0.5;
      grip.position.set(gx, 0.72, 0.16);
      forkPivot.add(grip);
    }

    const frontWheel = buildDetailedWheel(spec.wheelRadius, 0.17, 1);
    forkPivot.add(frontWheel);
    wheels.push(frontWheel);
  } else if (vehicle.kind === 'jetski') {
    // Sleek Planing Deep-V WaveRunner facing -Z
    shadowPlane.visible = false;

    const hullGeo = trackGeo(
      createSideProfileGeo(
        [
          [-1.25, 0.12],
          [0.95, 0.1],
          [1.48, 0.36],
          [1.36, 0.52],
          [0.4, 0.5],
          [-1.18, 0.44],
        ],
        1.02,
        0.04,
      ),
    );
    const lowerHull = new THREE.Mesh(hullGeo, paintMat);
    lowerHull.castShadow = enableShadows;
    chassisGroup.add(lowerHull);

    // Flared Gunwale Bumper Rub-Rail
    const rubRailGeo = trackGeo(
      createSideProfileGeo(
        [
          [-1.22, 0.42],
          [1.38, 0.48],
          [1.44, 0.55],
          [-1.22, 0.48],
        ],
        1.1,
        0.02,
      ),
    );
    chassisGroup.add(new THREE.Mesh(rubRailGeo, trimMat));

    // White Upper Deck & Sport Bow Hood
    const upperDeckGeo = trackGeo(
      createSideProfileGeo(
        [
          [-1.15, 0.48],
          [0.18, 0.5],
          [0.62, 0.76],
          [1.22, 0.54],
          [1.32, 0.49],
          [-1.18, 0.48],
        ],
        0.78,
        0.035,
      ),
    );
    const upperDeck = new THREE.Mesh(upperDeckGeo, policeWhiteMat);
    upperDeck.castShadow = enableShadows;
    chassisGroup.add(upperDeck);

    // Aerodynamic Front Hood Accent + Sport Windscreen
    const cowlHood = new THREE.Mesh(
      trackGeo(
        createSideProfileGeo(
          [
            [0.25, 0.64],
            [0.98, 0.55],
            [0.62, 0.79],
            [0.32, 0.76],
          ],
          0.56,
          0.03,
        ),
      ),
      paintMat,
    );
    chassisGroup.add(cowlHood);

    const windDeflector = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.16, 0.24)),
      glassMat,
    );
    windDeflector.position.set(0, 0.78, -0.52);
    windDeflector.rotation.x = -0.58;
    chassisGroup.add(windDeflector);

    // Ergonomic Bolstered Saddle
    const seatGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.82, 0.5],
          [0.14, 0.5],
          [0.18, 0.7],
          [-0.18, 0.66],
          [-0.55, 0.73],
          [-0.84, 0.62],
        ],
        0.4,
        0.04,
      ),
    );
    chassisGroup.add(new THREE.Mesh(seatGeo, trimMat));

    // Steerable Handlebar Column
    const barPivot = new THREE.Group();
    barPivot.position.set(0, 0.72, -0.34);
    chassisGroup.add(barPivot);
    frontSteerPivots.push(barPivot);

    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 10)),
      chromeMat,
    );
    stem.position.set(0, 0.09, 0);
    const bar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.74, 8)),
      trimMat,
    );
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, 0.2, 0.04);
    barPivot.add(stem, bar);

    // Articulated Rear Jet-Pump Nozzle + Multi-Blade Impeller
    const nozzlePivot = new THREE.Group();
    nozzlePivot.position.set(0, 0.24, 1.24);
    chassisGroup.add(nozzlePivot);
    frontSteerPivots.push(nozzlePivot);

    const nozzleCone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 0.28, 12)),
      trimMat,
    );
    nozzleCone.rotation.x = Math.PI * 0.5;
    nozzlePivot.add(nozzleCone);

    const impellerGroup = new THREE.Group();
    impellerGroup.position.set(0, 0, 0.14);
    nozzlePivot.add(impellerGroup);
    const impBladeGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.02));
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(impBladeGeo, bronzeMat);
      blade.rotation.z = (b * Math.PI) / 3;
      impellerGroup.add(blade);
    }
    wheels.push(impellerGroup);
  } else if (vehicle.kind === 'speedboat') {
    // Luxury Offshore Deep-V Coastal Speedboat facing -Z
    shadowPlane.visible = false;

    const teakMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xa46b3e, roughness: 0.72, metalness: 0.05 }),
    );
    const greenNavMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 }),
    );
    const redNavMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 }),
    );

    // Deep-V White Lower Hull + Flared Painted Topsides
    const lowerVGeo = trackGeo(
      createSideProfileGeo(
        [
          [-2.3, 0.14],
          [1.35, 0.08],
          [2.75, 0.42],
          [2.58, 0.62],
          [-2.3, 0.56],
        ],
        1.78,
        0.04,
      ),
    );
    const lowerV = new THREE.Mesh(lowerVGeo, policeWhiteMat);
    lowerV.castShadow = enableShadows;
    chassisGroup.add(lowerV);

    const topsideGeo = trackGeo(
      createSideProfileGeo(
        [
          [-2.3, 0.34],
          [2.2, 0.36],
          [2.74, 0.62],
          [2.5, 0.78],
          [0.15, 0.76],
          [-2.32, 0.7],
        ],
        2.06,
        0.045,
      ),
    );
    const topside = new THREE.Mesh(topsideGeo, paintMat);
    topside.castShadow = enableShadows;
    chassisGroup.add(topside);

    // Teak Foredeck Sunpad & Cockpit Floor
    const foredeck = new THREE.Mesh(
      trackGeo(
        createSideProfileGeo(
          [
            [0.35, 0.77],
            [2.38, 0.76],
            [2.2, 0.82],
            [0.35, 0.82],
          ],
          1.45,
          0.02,
        ),
      ),
      teakMat,
    );
    chassisGroup.add(foredeck);

    const cockpitFloor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.68, 0.08, 2.3)),
      teakMat,
    );
    cockpitFloor.position.set(0, 0.58, 0.78);
    chassisGroup.add(cockpitFloor);

    // Stainless Bow Pulpit Rails + Port/Starboard Nav Lights
    for (const rx of [-0.62, 0.62]) {
      const bowRailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 0.8, -0.45),
        new THREE.Vector3(rx * 0.82, 0.94, -1.65),
        new THREE.Vector3(rx * 0.25, 0.95, -2.42),
      ]);
      chassisGroup.add(
        new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(bowRailCurve, 12, 0.022, 6, false)),
          chromeMat,
        ),
      );
    }
    const navPort = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), redNavMat);
    navPort.position.set(-0.78, 0.82, -1.85);
    const navStbd = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), greenNavMat);
    navStbd.position.set(0.78, 0.82, -1.85);
    const bowLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.09, 0.1)), headLightMat);
    bowLight.position.set(0, 0.76, -2.54);
    chassisGroup.add(navPort, navStbd, bowLight);

    // Wraparound Raked Windshield + Chrome Frame
    const windshield = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.76, 0.38, 0.6)),
      glassMat,
    );
    windshield.position.set(0, 0.94, -0.28);
    windshield.rotation.x = -0.52;
    chassisGroup.add(windshield);

    const frameBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.82, 0.04, 0.05)),
      chromeMat,
    );
    frameBar.position.set(0, 1.12, -0.1);
    chassisGroup.add(frameBar);

    // Helm Console & Turning Sport Steering Wheel
    const helm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.4, 0.44)), trimMat);
    helm.position.set(0.32, 0.72, -0.12);
    chassisGroup.add(helm);

    const helmWheel = new THREE.Group();
    helmWheel.position.set(0.32, 0.92, 0.1);
    helmWheel.rotation.x = -0.35;
    helmWheel.add(
      new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.022, 8, 16)), chromeMat),
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.03, 0.02)), trimMat),
    );
    chassisGroup.add(helmWheel);
    steeringWheel = helmWheel;

    // Twin Captain Bolsters + Rear Lounge Bench
    for (const sx of [-0.42, 0.42]) {
      const seatBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.54, 0.24, 0.5)),
        policeWhiteMat,
      );
      seatBase.position.set(sx, 0.7, 0.42);
      const seatBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.5, 0.42, 0.14)),
        policeWhiteMat,
      );
      seatBack.position.set(sx, 0.94, 0.64);
      seatBack.rotation.x = 0.16;
      chassisGroup.add(seatBase, seatBack);
    }
    const rearBench = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.66, 0.4, 0.62)),
      policeWhiteMat,
    );
    rearBench.position.set(0, 0.74, 1.56);
    chassisGroup.add(rearBench);

    // Twin Sculpted V6 Outboards + Swept 3-Blade Bronze Propellers
    for (const mx of [-0.46, 0.46]) {
      const outboardPivot = new THREE.Group();
      outboardPivot.position.set(mx, 0.46, 2.45);
      chassisGroup.add(outboardPivot);
      frontSteerPivots.push(outboardPivot);

      const cowlGeo = trackGeo(
        createSideProfileGeo(
          [
            [-0.24, 0.08],
            [0.18, 0.06],
            [0.22, 0.46],
            [-0.12, 0.5],
            [-0.26, 0.34],
          ],
          0.32,
          0.03,
        ),
      );
      const cowling = new THREE.Mesh(cowlGeo, trimMat);
      cowling.position.set(0, 0, 0.06);
      const stripeCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.06, 0.34)), paintMat);
      stripeCap.position.set(0, 0.42, 0.08);
      const lowerLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.56, 0.22)), trimMat);
      lowerLeg.position.set(0, -0.2, 0.06);
      outboardPivot.add(cowling, stripeCap, lowerLeg);

      const propGroup = new THREE.Group();
      propGroup.position.set(0, -0.38, 0.22);
      outboardPivot.add(propGroup);
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 10)), bronzeMat);
      hub.rotation.x = Math.PI * 0.5;
      propGroup.add(hub);
      const propBladeGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.065, 0.025));
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(propBladeGeo, bronzeMat);
        blade.rotation.z = (b * Math.PI) / 3;
        propGroup.add(blade);
      }
      wheels.push(propGroup);
    }
  } else if (vehicle.kind === 'submarine') {
    // Deep-Sea Explorer Research Submarine facing -Z (Streamlined Lathe Teardrop Hull)
    shadowPlane.visible = false;

    const subGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.42,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
      }),
    );
    const floodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 2.0,
        roughness: 0.1,
      }),
    );
    const sonarMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
    );

    // Organic Teardrop Pressure Hull via LatheGeometry (lathe axis Y -> rotateX(PI/2) maps +Y to +Z stern, -Y to -Z bow)
    const hullProfile = [
      new THREE.Vector2(0.01, -1.48),
      new THREE.Vector2(0.84, -1.42),
      new THREE.Vector2(0.89, -0.65),
      new THREE.Vector2(0.86, 0.6),
      new THREE.Vector2(0.72, 1.55),
      new THREE.Vector2(0.45, 2.35),
      new THREE.Vector2(0.18, 2.88),
      new THREE.Vector2(0.01, 2.94),
    ];
    const pressureHullGeo = trackGeo(new THREE.LatheGeometry(hullProfile, 24));
    pressureHullGeo.rotateX(Math.PI * 0.5);
    const pressureHull = new THREE.Mesh(pressureHullGeo, paintMat);
    pressureHull.position.set(0, 0.58, 0);
    pressureHull.castShadow = enableShadows;
    chassisGroup.add(pressureHull);

    // Clear Acrylic Bow Observatory Dome + Internal Pilot Seat & Glowing Sonar Console
    const bowDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.84, 24, 18)),
      subGlassMat,
    );
    bowDome.position.set(0, 0.58, -1.45);
    chassisGroup.add(bowDome);

    const noseCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.84, 0.075, 10, 24)),
      trimMat,
    );
    noseCollar.position.set(0, 0.58, -1.42);
    chassisGroup.add(noseCollar);

    const pilotSeat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.48, 0.36)),
      interiorMat,
    );
    pilotSeat.position.set(0, 0.45, -1.35);
    const sonarScreen = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.44, 0.22, 0.12)),
      sonarMat,
    );
    sonarScreen.position.set(0, 0.52, -1.78);
    sonarScreen.rotation.x = -0.35;
    chassisGroup.add(pilotSeat, sonarScreen);

    // Side Ballast Fairings + Floodlights + Forward Hydroplanes
    for (const bx of [-0.96, 0.96]) {
      const ballastGeo = trackGeo(
        createSideProfileGeo(
          [
            [-1.3, 0.22],
            [1.25, 0.24],
            [1.42, 0.38],
            [1.18, 0.52],
            [-1.18, 0.48],
          ],
          0.32,
          0.04,
        ),
      );
      const pod = new THREE.Mesh(ballastGeo, trimMat);
      pod.position.set(bx, 0, 0);
      chassisGroup.add(pod);

      const lamp = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12)),
        floodMat,
      );
      lamp.rotation.x = Math.PI * 0.5;
      lamp.position.set(bx, 0.38, -1.4);
      chassisGroup.add(lamp);

      const divePlane = new THREE.Mesh(
        trackGeo(
          createSideProfileGeo(
            [
              [-0.25, 0.0],
              [0.24, 0.02],
              [0.18, 0.08],
              [-0.22, 0.07],
            ],
            0.62,
            0.015,
          ),
        ),
        paintMat,
      );
      divePlane.position.set(bx * 1.16, 0.58, -0.58);
      chassisGroup.add(divePlane);
    }

    // Streamlined Hydrofoil Conning Tower Sail
    const sailGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.65, 1.32],
          [0.62, 1.32],
          [0.45, 2.04],
          [-0.42, 2.04],
        ],
        0.54,
        0.045,
      ),
    );
    const sail = new THREE.Mesh(sailGeo, paintMat);
    sail.castShadow = enableShadows;
    chassisGroup.add(sail);

    // Optical Periscope & Sensor Mast (animates in animateVehicleRig!)
    const periGroup = new THREE.Group();
    periGroup.position.set(0, 2.04, 0.12);
    chassisGroup.add(periGroup);
    periscopeGroup = periGroup;

    const mastShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.058, 0.56, 10)),
      chromeMat,
    );
    mastShaft.position.set(0, 0.26, 0);
    const opticHead = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.1, 0.22)),
      trimMat,
    );
    opticHead.position.set(0, 0.52, -0.05);
    const opticLens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10)),
      sonarMat,
    );
    opticLens.rotation.x = Math.PI * 0.5;
    opticLens.position.set(0, 0.52, -0.17);
    periGroup.add(mastShaft, opticHead, opticLens);

    // Cruciform Tail Stabilizers + Rudder + Kort Shroud + 5-Blade Skewed Brass Propeller
    const topFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.6, 0.54)), paintMat);
    topFin.position.set(0, 1.12, 2.48);
    const botFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.54, 0.54)), paintMat);
    botFin.position.set(0, 0.04, 2.48);
    const horizFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.07, 0.46)), trimMat);
    horizFin.position.set(0, 0.58, 2.48);
    chassisGroup.add(topFin, botFin, horizFin);

    const rudderPivot = new THREE.Group();
    rudderPivot.position.set(0, 0.58, 2.86);
    chassisGroup.add(rudderPivot);
    frontSteerPivots.push(rudderPivot);

    const rudder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.96, 0.42)), trimMat);
    rudderPivot.add(rudder);

    const shroud = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.4, 0.065, 10, 22)),
      trimMat,
    );
    shroud.position.set(0, 0.58, 3.04);
    chassisGroup.add(shroud);

    const propGroup = new THREE.Group();
    propGroup.position.set(0, 0.58, 3.05);
    chassisGroup.add(propGroup);
    const propHub = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.2, 12)), bronzeMat);
    propHub.rotation.x = Math.PI * 0.5;
    propGroup.add(propHub);
    const subBladeGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.025));
    for (let b = 0; b < 5; b++) {
      const blade = new THREE.Mesh(subBladeGeo, bronzeMat);
      const ang = (b * Math.PI * 2) / 5;
      blade.position.set(Math.cos(ang) * 0.16, Math.sin(ang) * 0.16, 0);
      blade.rotation.z = ang + 0.25;
      propGroup.add(blade);
    }
    wheels.push(propGroup);
  } else {
    // Sculpted 4-Wheel Vehicles (Sports GT / Metro Sedan & Police / Urban SUV / Ranger Pickup)
    const isSports = vehicle.kind === 'sports';
    const isSuv = vehicle.kind === 'suv';
    const isPickup = vehicle.kind === 'pickup';

    const wheelR = spec.wheelRadius;
    const halfLen = spec.length * 0.5;
    const halfW = spec.width * 0.5;
    const rearAxleX = -spec.wheelBase * 0.5; // -Z rear maps to negative shapeX
    const frontAxleX = spec.wheelBase * 0.5; // -Z front maps to positive shapeX
    const archR = wheelR + 0.085;
    const sillY = wheelR * 0.68;

    if (isPickup) {
      // Sculpted Crew-Cab Pickup: Lower beltline body + open lined cargo bed + glass greenhouse + roof cap
      const upperProfile: ReadonlyArray<readonly [number, number]> = [
        [halfLen, sillY + 0.32],
        [halfLen - 0.06, sillY + 0.68],
        [frontAxleX - 0.24, sillY + 0.74],
        [-halfLen + 0.06, sillY + 0.74],
        [-halfLen, sillY + 0.68],
        [-halfLen, sillY + 0.24],
      ];
      const pickupGeo = trackGeo(
        createCarSilhouetteWithArches(
          -halfLen,
          halfLen,
          sillY,
          rearAxleX,
          frontAxleX,
          archR,
          wheelR,
          upperProfile,
          spec.width,
          0.045,
        ),
      );
      const pickupBody = new THREE.Mesh(pickupGeo, paintMat);
      pickupBody.castShadow = enableShadows;
      pickupBody.receiveShadow = enableShadows;
      chassisGroup.add(pickupBody);

      // Dark Cargo Bed Liner Inlay
      const bedLiner = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.78, 0.22, 1.82)),
        carbonMat,
      );
      bedLiner.position.set(0, sillY + 0.66, 1.36);
      chassisGroup.add(bedLiner);

      // Cabin Greenhouse Glass + Painted Roof Cap & Rear Cab Wall
      const cabGlassGeo = trackGeo(
        createSideProfileGeo(
          [
            [-0.24, sillY + 0.72],
            [frontAxleX - 0.28, sillY + 0.72],
            [frontAxleX - 0.68, sillY + 1.29],
            [-0.28, sillY + 1.29],
          ],
          spec.width * 0.87,
          0.025,
        ),
      );
      chassisGroup.add(new THREE.Mesh(cabGlassGeo, glassMat));

      const cabRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.84, 0.08, 1.04)),
        paintMat,
      );
      cabRoof.position.set(0, sillY + 1.31, -0.2);
      cabRoof.castShadow = enableShadows;
      chassisGroup.add(cabRoof);

      const cabBackPillar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.86, 0.56, 0.14)),
        paintMat,
      );
      cabBackPillar.position.set(0, sillY + 1.02, 0.25);
      chassisGroup.add(cabBackPillar);

      const steerGroup = new THREE.Group();
      steerGroup.position.set(-0.4, sillY + 0.88, -0.68);
      steerGroup.rotation.x = -0.45;
      steerGroup.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.02, 8, 16)), trimMat));
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;

      // Tubular Sport Roll-Bar + Twin Roof Off-Road Spotlights
      for (const rx of [-halfW * 0.74, halfW * 0.74]) {
        const hoop = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8)),
          chromeMat,
        );
        hoop.position.set(rx, sillY + 0.98, 0.46);
        chassisGroup.add(hoop);
      }
      const crossRoll = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.045, spec.width * 0.78, 8)),
        chromeMat,
      );
      crossRoll.rotation.z = Math.PI * 0.5;
      crossRoll.position.set(0, sillY + 1.24, 0.46);
      chassisGroup.add(crossRoll);

      for (const lx of [-0.36, 0.36]) {
        const pod = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10)),
          headLightMat,
        );
        pod.rotation.x = Math.PI * 0.5;
        pod.position.set(lx, sillY + 1.32, 0.42);
        chassisGroup.add(pod);
      }
    } else {
      // Sculpted Sedan / Police / SUV / Sports GT Lower Beltline Silhouette (windows stay exposed above beltline!)
      const upperProfile: ReadonlyArray<readonly [number, number]> = isSports
        ? [
            [halfLen, sillY + 0.14],
            [halfLen - 0.14, sillY + 0.37], // Low wedge splitter nose
            [frontAxleX - 0.16, sillY + 0.49], // Hood cowl
            [-0.45, sillY + 0.52], // Door beltline
            [-halfLen + 0.06, sillY + 0.55], // Sleek low rear haunch & decklip
            [-halfLen, sillY + 0.3],
          ]
        : isSuv
          ? [
              [halfLen, sillY + 0.24],
              [halfLen - 0.06, sillY + 0.68],
              [frontAxleX - 0.18, sillY + 0.76],
              [-1.46, sillY + 0.79],
              [-halfLen + 0.06, sillY + 0.82],
              [-halfLen, sillY + 0.44],
            ]
          : [
              // Executive Fastback Sedan beltline
              [halfLen, sillY + 0.2],
              [halfLen - 0.08, sillY + 0.52],
              [frontAxleX - 0.2, sillY + 0.6],
              [-0.62, sillY + 0.63],
              [-halfLen + 0.06, sillY + 0.65],
              [-halfLen, sillY + 0.34],
            ];

      const bodyGeo = trackGeo(
        createCarSilhouetteWithArches(
          -halfLen,
          halfLen,
          sillY,
          rearAxleX,
          frontAxleX,
          archR,
          wheelR,
          upperProfile,
          spec.width,
          0.048,
        ),
      );
      const hullMesh = new THREE.Mesh(bodyGeo, paintMat);
      hullMesh.castShadow = enableShadows;
      hullMesh.receiveShadow = enableShadows;
      chassisGroup.add(hullMesh);

      // Wraparound Smoked Glass Greenhouse + Painted Roof Cap & A/C Pillars
      const glassProfile: ReadonlyArray<readonly [number, number]> = isSports
        ? [
            [-1.68, sillY + 0.56],
            [frontAxleX - 0.2, sillY + 0.48],
            [frontAxleX - 0.84, sillY + 0.95],
            [-0.22, sillY + 0.96],
          ]
        : isSuv
          ? [
              [-1.88, sillY + 0.77],
              [frontAxleX - 0.22, sillY + 0.74],
              [frontAxleX - 0.68, sillY + 1.32],
              [-1.48, sillY + 1.32],
            ]
          : [
              [-1.56, sillY + 0.61],
              [frontAxleX - 0.22, sillY + 0.58],
              [frontAxleX - 0.76, sillY + 1.07],
              [-0.62, sillY + 1.08],
            ];
      const glassGeo = trackGeo(
        createSideProfileGeo(glassProfile, spec.width * (isSports ? 0.86 : 0.87), 0.025),
      );
      const glassMesh = new THREE.Mesh(glassGeo, glassMat);
      glassMesh.castShadow = enableShadows;
      chassisGroup.add(glassMesh);

      const roofProfile: ReadonlyArray<readonly [number, number]> = isSports
        ? [
            [-0.36, sillY + 0.93],
            [-0.2, sillY + 0.95],
            [frontAxleX - 0.84, sillY + 0.94],
            [frontAxleX - 0.9, sillY + 1.0],
            [-0.18, sillY + 1.0],
            [-0.4, sillY + 0.97],
          ]
        : isSuv
          ? [
              [-1.54, sillY + 1.29],
              [frontAxleX - 0.72, sillY + 1.29],
              [frontAxleX - 0.76, sillY + 1.36],
              [-1.52, sillY + 1.36],
            ]
          : [
              [-0.9, sillY + 1.03],
              [-0.62, sillY + 1.06],
              [frontAxleX - 0.78, sillY + 1.05],
              [frontAxleX - 0.84, sillY + 1.11],
              [-0.6, sillY + 1.12],
              [-0.98, sillY + 1.07],
            ];
      const roofCap = new THREE.Mesh(
        trackGeo(createSideProfileGeo(roofProfile, spec.width * 0.78, 0.02)),
        vehicle.isPolice ? policeWhiteMat : paintMat,
      );
      roofCap.castShadow = enableShadows;
      chassisGroup.add(roofCap);

      // Slim Front A-Pillars & Rear C-Pillars / Buttresses framing front & rear glass
      for (const px of [-halfW * 0.76, halfW * 0.76]) {
        const aPillar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.06, isSports ? 0.72 : isSuv ? 0.68 : 0.66, 0.06)),
          paintMat,
        );
        aPillar.position.set(
          px,
          isSports ? sillY + 0.72 : isSuv ? sillY + 1.03 : sillY + 0.84,
          isSports ? -0.82 : isSuv ? -0.92 : -0.88,
        );
        aPillar.rotation.x = isSports ? -0.88 : -0.68;
        chassisGroup.add(aPillar);

        const cPillar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.075, isSports ? 1.15 : isSuv ? 0.64 : 0.74, 0.09)),
          paintMat,
        );
        cPillar.position.set(
          px,
          isSports ? sillY + 0.78 : isSuv ? sillY + 1.05 : sillY + 0.85,
          isSports ? 0.96 : isSuv ? 1.68 : 1.15,
        );
        cPillar.rotation.x = isSports ? 1.18 : isSuv ? 0.56 : 0.96;
        chassisGroup.add(cPillar);
      }

      // Interior Dash & Turning Steering Wheel visible through front windshield
      const steerGroup = new THREE.Group();
      steerGroup.position.set(
        spec.seatOffsetX,
        isSports ? sillY + 0.58 : isSuv ? sillY + 0.88 : sillY + 0.72,
        isSports ? -0.45 : -0.58,
      );
      steerGroup.rotation.x = -0.42;
      steerGroup.add(
        new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.13, 0.02, 8, 16)), trimMat),
        new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.025, 0.02)), alloyMat),
      );
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;

      // Police Cruiser Livery, Bull-Bar & Aero Strobe Lightbar
      if (vehicle.isPolice) {
        const whiteDoors = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width + 0.02, 0.42, spec.length * 0.4)),
          policeWhiteMat,
        );
        whiteDoors.position.set(0, sillY + 0.34, 0.05);
        chassisGroup.add(whiteDoors);

        const whiteRoof = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width * 0.82, 0.06, 1.15)),
          policeWhiteMat,
        );
        whiteRoof.position.set(0, sillY + 1.09, 0.14);
        chassisGroup.add(whiteRoof);

        // Front Sculpted Push Bull-Bar
        const bullBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.86, 0.36, 0.12)),
          carbonMat,
        );
        bullBar.position.set(0, sillY + 0.3, -halfLen - 0.08);
        chassisGroup.add(bullBar);

        const barBase = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.16, 0.06, 0.26)),
          trimMat,
        );
        barBase.position.set(0, sillY + 1.14, -0.1);
        chassisGroup.add(barBase);

        policeRedMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            emissive: 0xff2020,
            emissiveIntensity: 0.4,
            roughness: 0.14,
          }),
        );
        policeBlueMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x2563eb,
            emissive: 0x3b82f6,
            emissiveIntensity: 0.4,
            roughness: 0.14,
          }),
        );
        const redPod = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.22)),
          policeRedMat,
        );
        redPod.position.set(-0.34, sillY + 1.2, -0.1);
        const bluePod = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.22)),
          policeBlueMat,
        );
        bluePod.position.set(0.34, sillY + 1.2, -0.1);
        const centerTakeDown = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.2, 0.11, 0.22)),
          headLightMat,
        );
        centerTakeDown.position.set(0, sillY + 1.2, -0.1);
        chassisGroup.add(redPod, bluePod, centerTakeDown);
      }

      // Sports Car Aero Package: Splitter, Racing Stripes, Engine Louvers, Side Intake Blades, Swan-Neck GT Wing, Diffuser
      if (isSports) {
        const frontSplitter = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width * 1.03, 0.06, 0.34)),
          carbonMat,
        );
        frontSplitter.position.set(0, sillY - 0.01, -halfLen + 0.04);
        chassisGroup.add(frontSplitter);

        // Carbon side-intake scoops ahead of rear fenders
        for (const ix of [-halfW + 0.02, halfW - 0.02]) {
          const intake = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.42)),
            carbonMat,
          );
          intake.position.set(ix, sillY + 0.32, 0.56);
          chassisGroup.add(intake);
        }

        // Matte-carbon mid-engine rear louvers over the fastback glass
        for (let l = 0; l < 4; l++) {
          const louver = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.92, 0.028, 0.14)),
            carbonMat,
          );
          louver.position.set(0, sillY + 0.92 - l * 0.078, 0.52 + l * 0.26);
          louver.rotation.x = 0.2;
          chassisGroup.add(louver);
        }

        for (const sx of [-0.14, 0.14]) {
          const hoodStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.96)),
            policeWhiteMat,
          );
          hoodStripe.position.set(sx, sillY + 0.48, -1.62);
          hoodStripe.rotation.x = 0.15;

          const roofStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.62)),
            policeWhiteMat,
          );
          roofStripe.position.set(sx, sillY + 1.025, -0.14);

          const deckStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.48)),
            policeWhiteMat,
          );
          deckStripe.position.set(sx, sillY + 0.605, 1.94);

          const rearFasciaStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.26, 0.035)),
            policeWhiteMat,
          );
          rearFasciaStripe.position.set(sx, sillY + 0.43, halfLen + 0.045);

          chassisGroup.add(hoodStripe, roofStripe, deckStripe, rearFasciaStripe);
        }

        const spoilerBlade = new THREE.Mesh(
          trackGeo(
            createSideProfileGeo(
              [
                [-0.22, 0.0],
                [0.16, -0.02],
                [0.18, 0.04],
                [-0.2, 0.07],
              ],
              spec.width * 0.98,
              0.015,
            ),
          ),
          carbonMat,
        );
        spoilerBlade.position.set(0, sillY + 0.8, halfLen - 0.18);
        chassisGroup.add(spoilerBlade);

        for (const sx of [-0.52, 0.52]) {
          const strut = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.05, 0.28, 0.16)),
            carbonMat,
          );
          strut.position.set(sx, sillY + 0.68, halfLen - 0.2);
          const endPlate = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.03, 0.16, 0.42)),
            paintMat,
          );
          endPlate.position.set(sx * 1.84, sillY + 0.82, halfLen - 0.18);
          chassisGroup.add(strut, endPlate);
        }

        const diffuser = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width * 0.84, 0.16, 0.26)),
          carbonMat,
        );
        diffuser.position.set(0, sillY + 0.06, halfLen - 0.01);
        chassisGroup.add(diffuser);
      }

      // SUV Off-Road Armor: Front Skid Plate, Matte Fender Flares & Anodized Roof Rails
      if (isSuv) {
        const skid = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width * 0.62, 0.18, 0.22)),
          alloyMat,
        );
        skid.position.set(0, sillY + 0.08, -halfLen + 0.02);
        skid.rotation.x = 0.25;
        chassisGroup.add(skid);

        for (const rx of [-0.58, 0.58]) {
          const rail = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.85, 8)),
            alloyMat,
          );
          rail.rotation.x = Math.PI * 0.5;
          rail.position.set(rx, sillY + 1.38, 0.18);
          chassisGroup.add(rail);
        }
      }
    }

    // Shared 4-Wheel Exterior Details: Side Skirts, Fender Flare Lips, Wing Mirrors, Grille, LEDs, Exhausts
    const beltY = isSports ? sillY + 0.4 : isSuv ? sillY + 0.66 : isPickup ? sillY + 0.62 : sillY + 0.52;
    for (const sx of [-1, 1]) {
      // Side Skirt Trim
      const skirt = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.1, spec.wheelBase - archR * 2.05)),
        carbonMat,
      );
      skirt.position.set(sx * (halfW - 0.02), sillY + 0.04, 0);
      chassisGroup.add(skirt);

      // Wing Mirror Pod
      const mirror = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.12)),
        paintMat,
      );
      mirror.position.set(sx * (halfW + 0.07), beltY + 0.06, -0.68);
      chassisGroup.add(mirror);

      // Wheel Arch Flare Trim
      const archGeo = trackGeo(
        new THREE.TorusGeometry(archR + 0.015, 0.038, 6, 14, Math.PI),
      );
      for (const wz of [-spec.wheelBase * 0.5, spec.wheelBase * 0.5]) {
        const arch = new THREE.Mesh(archGeo, isSuv || isPickup ? trimMat : paintMat);
        arch.rotation.y = Math.PI * 0.5;
        arch.position.set(sx * (halfW - 0.015), wheelR, wz);
        chassisGroup.add(arch);
      }

      // Dual Chrome Exhaust Tips
      const tip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.18, 10)),
        chromeMat,
      );
      tip.rotation.x = Math.PI * 0.5;
      tip.position.set(sx * (halfW * 0.58), sillY + 0.07, halfLen + 0.02);
      chassisGroup.add(tip);
    }

    // Sculpted Front Grille + LED Projectors + Taillight Bar + Reverse Lamps
    const grille = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width * 0.48, isSuv || isPickup ? 0.28 : 0.18, 0.06)),
      isSports ? carbonMat : chromeMat,
    );
    grille.position.set(0, beltY - 0.14, -halfLen - 0.005);
    chassisGroup.add(grille);

    const hlGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.11, 0.07));
    const tlGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.1, 0.07));
    const revGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.06, 0.07));
    for (const hx of [-halfW * 0.68, halfW * 0.68]) {
      const hl = new THREE.Mesh(hlGeo, headLightMat);
      hl.position.set(hx, beltY - 0.04, -halfLen - 0.005);
      const tl = new THREE.Mesh(tlGeo, tailLightMat);
      tl.position.set(hx, beltY - 0.01, halfLen + 0.005);
      const rev = new THREE.Mesh(revGeo, reverseLightMat);
      rev.position.set(hx * 0.68, beltY - 0.09, halfLen + 0.006);
      chassisGroup.add(hl, tl, rev);
    }

    if (isSports) {
      const drlBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.82, 0.035, 0.05)),
        tailLightMat,
      );
      drlBar.position.set(0, beltY + 0.01, halfLen + 0.01);
      chassisGroup.add(drlBar);
    }

    if (isPickup) {
      // Amber cab roof clearance markers
      for (const cx of [-0.3, 0, 0.3]) {
        const marker = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, 0.04, 0.06)),
          amberMat,
        );
        marker.position.set(cx, sillY + 1.36, -0.58);
        chassisGroup.add(marker);
      }
    }

    // 4 Articulated Multi-Spoke Wheels + Stationary Brake Calipers
    const frontZ = -spec.wheelBase * 0.5;
    const rearZ = spec.wheelBase * 0.5;
    const trackHalf = spec.trackWidth * 0.5;
    const wheelW = isSports ? 0.27 : 0.25;

    for (const wx of [-trackHalf, trackHalf]) {
      const sideSign = wx < 0 ? -1 : 1;
      const pivot = new THREE.Group();
      pivot.position.set(wx, wheelR, frontZ);
      root.add(pivot);
      frontSteerPivots.push(pivot);

      const fw = buildDetailedWheel(wheelR, wheelW, sideSign);
      pivot.add(fw);
      pivot.add(buildCaliper(wheelR, wheelW, sideSign));
      wheels.push(fw);

      const rw = buildDetailedWheel(wheelR, wheelW + 0.02, sideSign);
      rw.position.set(wx, wheelR, rearZ);
      root.add(rw);
      wheels.push(rw);

      const rearCaliper = buildCaliper(wheelR, wheelW + 0.02, sideSign);
      rearCaliper.position.x += wx;
      rearCaliper.position.y += wheelR;
      rearCaliper.position.z += rearZ;
      root.add(rearCaliper);
    }
  }

  return {
    root,
    chassisGroup,
    frontSteerPivots,
    wheels,
    paintMat,
    tailLightMat,
    headLightMat,
    reverseLightMat,
    policeRedMat,
    policeBlueMat,
    steeringWheel,
    periscopeGroup,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function setVehiclePaintColor(rig: VehicleRig, hexColor: number): void {
  rig.paintMat.color.setHex(hexColor);
}

export function animateVehicleRig(
  rig: VehicleRig,
  vehicle: VehicleState,
  wantedLevel: number,
  isNightOrDusk: boolean,
): void {
  rig.root.position.set(vehicle.x, vehicle.y, vehicle.z);
  rig.root.rotation.y = vehicle.yaw;

  // Pitch (land squat/brake dive, submarine climb/dive, boat planing) + Suspension body roll / bank
  rig.chassisGroup.rotation.order = 'YXZ';
  rig.chassisGroup.rotation.x = vehicle.pitch ?? 0;
  rig.chassisGroup.rotation.z = vehicle.leanAngle;

  // Subtle chassis suspension micro-vibration when moving at speed
  const absSpeed = Math.abs(vehicle.speed);
  if (absSpeed > 1.5 && vehicle.kind !== 'submarine') {
    rig.chassisGroup.position.y = Math.sin(vehicle.wheelSpin * 0.65) * 0.008;
  } else {
    rig.chassisGroup.position.y = 0;
  }

  // Front steering pivots (or motorcycle fork / rudder / outboard / jet-nozzle steering)
  for (let i = 0; i < rig.frontSteerPivots.length; i++) {
    rig.frontSteerPivots[i].rotation.y = vehicle.steerAngle;
  }

  // Interior steering wheel / boat helm rotation
  if (rig.steeringWheel) {
    rig.steeringWheel.rotation.z = vehicle.steerAngle * 2.15;
  }

  // Submarine periscope slow sweep when active
  if (rig.periscopeGroup) {
    rig.periscopeGroup.rotation.y = Math.sin(vehicle.wheelSpin * 0.045) * 0.65;
  }

  // Wheel / propeller / impeller rolling rotation
  const isProp =
    vehicle.kind === 'jetski' || vehicle.kind === 'speedboat' || vehicle.kind === 'submarine';
  for (let i = 0; i < rig.wheels.length; i++) {
    if (isProp) {
      rig.wheels[i].rotation.z = vehicle.wheelSpin;
    } else {
      rig.wheels[i].rotation.x = vehicle.wheelSpin;
    }
  }

  // Headlights, Brake Taillights & Reverse Lamps
  rig.headLightMat.emissiveIntensity = isNightOrDusk ? 2.1 : 0.48;
  rig.tailLightMat.emissiveIntensity = vehicle.isBraking ? 2.45 : isNightOrDusk ? 1.05 : 0.34;
  if (rig.reverseLightMat) {
    rig.reverseLightMat.emissiveIntensity = vehicle.speed < -0.25 ? 2.0 : 0.14;
  }

  // Police siren strobe
  if (rig.policeRedMat && rig.policeBlueMat) {
    if (vehicle.isPolice && wantedLevel > 0) {
      const phase = Math.sin(vehicle.sirenPhase);
      rig.policeRedMat.emissiveIntensity = phase > 0 ? 3.4 : 0.25;
      rig.policeBlueMat.emissiveIntensity = phase <= 0 ? 3.4 : 0.25;
    } else {
      rig.policeRedMat.emissiveIntensity = 0.25;
      rig.policeBlueMat.emissiveIntensity = 0.25;
    }
  }
}
