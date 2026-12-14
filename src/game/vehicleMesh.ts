import * as THREE from 'three';
import type { VehicleState } from './types';
import { VEHICLE_SPECS } from './vehicleData';

import { createAircraftAssetLibrary } from './aircraftMesh';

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
  activeWing?: THREE.Object3D;
  driverGroup?: THREE.Group;
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
  heliStrobeMat?: THREE.MeshStandardMaterial;
  propellers?: THREE.Object3D[];
  turretGroup?: THREE.Object3D;
  afterburnerMat?: THREE.MeshStandardMaterial;
  gearGroup?: THREE.Group;
  horseLegs?: THREE.Object3D[];
  dispose: () => void;
}

export interface MilitaryHeliBuildMaterials {
  paintMat: THREE.Material;
  armorMat: THREE.Material;
  alloyMat: THREE.Material;
  trimMat: THREE.Material;
  carbonMat: THREE.Material;
  canopyGlassMat: THREE.Material;
  headLightMat: THREE.Material;
  tailLightMat: THREE.Material;
  amberMat: THREE.Material;
  strobeMat: THREE.Material;
  enableShadows: boolean;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

/**
 * Builds an unmistakable UHD tactical military combat helicopter (AH-64 / Black Hawk hybrid).
 * Forward nose points toward -Z, tail boom extends toward +Z, landing skids rest flush at y = 0.
 * Shared by driveable/parked helicopters and ambient patrolling helicopters.
 */
export function buildMilitaryHelicopterVisuals(
  chassisGroup: THREE.Group,
  mats: MilitaryHeliBuildMaterials,
): { mainRotor: THREE.Group; tailRotor: THREE.Group } {
  const {
    paintMat,
    armorMat,
    alloyMat,
    trimMat,
    carbonMat,
    canopyGlassMat,
    headLightMat,
    tailLightMat,
    amberMat,
    strobeMat,
    enableShadows,
    trackGeo,
    trackMat,
    trackTex,
  } = mats;

  // 1. Heavy Tactical Skid Landing Gear + Shock Struts (bottom flush at y=0)
  const skidGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 3.65, 10));
  skidGeo.rotateX(Math.PI * 0.5);
  const tipGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.48, 8));
  const collarGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 8));
  for (const sx of [-0.94, 0.94]) {
    const skid = new THREE.Mesh(skidGeo, armorMat);
    skid.position.set(sx, 0.055, 0.0);
    skid.castShadow = enableShadows;

    const frontTip = new THREE.Mesh(tipGeo, armorMat);
    frontTip.position.set(sx, 0.17, -1.94);
    frontTip.rotation.x = 0.95;

    const rearCap = new THREE.Mesh(collarGeo, trimMat);
    rearCap.rotation.x = Math.PI * 0.5;
    rearCap.position.set(sx, 0.055, 1.82);

    chassisGroup.add(skid, frontTip, rearCap);

    for (const sz of [-0.92, 0.72]) {
      const strut = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.56, 8)),
        armorMat,
      );
      strut.position.set(sx * 0.76, 0.3, sz);
      strut.rotation.z = sx < 0 ? -0.52 : 0.52;
      const collar = new THREE.Mesh(collarGeo, trimMat);
      collar.position.set(sx * 0.88, 0.14, sz);
      chassisGroup.add(strut, collar);
    }
  }

  // 2. Angular Faceted Combat Fuselage (+shapeX -> -Z nose, -shapeX -> +Z tail)
  const heliHullProfile: ReadonlyArray<readonly [number, number]> = [
    [-2.05, 0.98],
    [-1.45, 0.44],
    [1.45, 0.4],
    [2.78, 0.68],
    [2.85, 0.86],
    [1.95, 1.18],
    [1.22, 1.48],
    [0.42, 1.66],
    [-0.95, 1.64],
    [-1.65, 1.45],
    [-2.12, 1.15],
  ];
  const heliHull = new THREE.Mesh(
    trackGeo(createSideProfileGeo(heliHullProfile, 1.14, 0.04, 6)),
    paintMat,
  );
  heliHull.castShadow = enableShadows;
  heliHull.receiveShadow = enableShadows;
  chassisGroup.add(heliHull);

  // Side Avionics Cheeks / EFAB Armor Sponsons + Military Roundel / TNI Stencil Decal
  let milDecalMat: THREE.Material = armorMat;
  if (typeof document !== 'undefined') {
    const dc = document.createElement('canvas');
    dc.width = 256;
    dc.height = 96;
    const ctx = dc.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2d3728';
      ctx.fillRect(0, 0, 256, 96);
      // Tactical warning stripe
      ctx.fillStyle = '#4a553f';
      ctx.fillRect(0, 0, 256, 16);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 24px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNI · GARUDA', 16, 54);
      // Red-white pentagon roundel
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(212, 52, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(212, 52, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    const dTex = trackTex(new THREE.CanvasTexture(dc));
    dTex.colorSpace = THREE.SRGBColorSpace;
    dTex.anisotropy = 4;
    milDecalMat = trackMat(new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.62, metalness: 0.2 }));
  }

  for (const sx of [-0.62, 0.62]) {
    const cheek = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.44, 2.55)),
      paintMat,
    );
    cheek.position.set(sx, 0.72, -0.35);
    cheek.castShadow = enableShadows;
    const decal = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.02, 0.3, 1.05)),
      milDecalMat,
    );
    decal.position.set(sx + (sx < 0 ? -0.125 : 0.125), 0.74, -0.15);
    chassisGroup.add(cheek, decal);
  }

  // 3. Stepped Tandem Armored Cockpit Canopy (AT FRONT -Z: shapeX +0.25 .. +2.35)
  const canopyGeo = trackGeo(
    createSideProfileGeo(
      [
        [0.25, 1.15],
        [2.32, 0.86],
        [1.92, 1.24],
        [1.24, 1.56],
        [0.32, 1.66],
      ],
      0.94,
      0.02,
      6,
    ),
  );
  const canopyMesh = new THREE.Mesh(canopyGeo, canopyGlassMat);
  chassisGroup.add(canopyMesh);

  // Structural Matte-Black Canopy Frame Struts & Tandem Cockpit Bulkhead
  const frontRib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.98, 0.055, 0.56)), carbonMat);
  frontRib.position.set(0, 1.12, -2.02);
  frontRib.rotation.x = 0.58;
  const midBulkhead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.42, 0.08)), armorMat);
  midBulkhead.position.set(0, 1.38, -1.24);
  const topSpineBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.06, 1.82)), carbonMat);
  topSpineBar.position.set(0, 1.48, -1.22);
  topSpineBar.rotation.x = 0.24;
  const hudGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.16, 0.02)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.4, transparent: true, opacity: 0.75 })),
  );
  hudGlass.position.set(0, 1.14, -1.85);
  hudGlass.rotation.x = -0.35;
  chassisGroup.add(frontRib, midBulkhead, topSpineBar, hudGlass);

  // Tandem Gunner + Pilot Armored Seats
  for (const [sz, sy] of [[-1.65, 0.78], [-0.82, 0.94]] as const) {
    const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.12)), trimMat);
    seatBack.position.set(0, sy + 0.24, sz + 0.16);
    seatBack.rotation.x = 0.12;
    chassisGroup.add(seatBack);
  }

  // 4. Nose TADS/FLIR Optical Sensor Turret + Chin 30mm M230 Chain Gun + Wire-Strike Cutters
  const flirHousing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.34, 12)),
    armorMat,
  );
  flirHousing.rotation.x = Math.PI * 0.5;
  flirHousing.position.set(0, 0.72, -2.96);
  const flirLensL = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10)),
    canopyGlassMat,
  );
  flirLensL.rotation.x = Math.PI * 0.5;
  flirLensL.position.set(-0.1, 0.74, -3.12);
  const flirLensR = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 10)),
    headLightMat,
  );
  flirLensR.rotation.x = Math.PI * 0.5;
  flirLensR.position.set(0.1, 0.74, -3.12);
  chassisGroup.add(flirHousing, flirLensL, flirLensR);

  // Chin 30mm Autocannon Turret
  const gunCradle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.48)), armorMat);
  gunCradle.position.set(0, 0.32, -2.02);
  const gunBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 1.25, 8)), carbonMat);
  gunBarrel.rotation.x = Math.PI * 0.5;
  gunBarrel.position.set(0, 0.28, -2.68);
  const muzzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.048, 0.14, 8)), alloyMat);
  muzzle.rotation.x = Math.PI * 0.5;
  muzzle.position.set(0, 0.28, -3.32);
  // Roof & Chin Wire-Strike Cutters
  const cutterTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.24, 0.28)), armorMat);
  cutterTop.position.set(0, 1.56, -1.35);
  cutterTop.rotation.x = -0.35;
  chassisGroup.add(gunCradle, gunBarrel, muzzle, cutterTop);

  // 5. Stubby Side Weapon Pylons + 19-Tube Rocket Pods + Laser-Guided AGM Missiles
  const navRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 }));
  const navGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 }));
  for (const sx of [-1, 1]) {
    const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.09, 0.68)), paintMat);
    pylon.position.set(sx * 1.18, 0.9, -0.08);
    pylon.rotation.z = sx * -0.07;
    pylon.castShadow = enableShadows;
    chassisGroup.add(pylon);

    // Inner 19-tube Rocket Pod
    const pod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 1.24, 12)), armorMat);
    pod.rotation.x = Math.PI * 0.5;
    pod.position.set(sx * 1.12, 0.68, -0.14);
    const podNose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.17, 0.24, 12)), carbonMat);
    podNose.rotation.x = -Math.PI * 0.5;
    podNose.position.set(sx * 1.12, 0.68, -0.84);
    chassisGroup.add(pod, podNose);

    // Outer Twin AGM Missiles
    for (const mxOff of [-0.08, 0.08]) {
      const mBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 1.38, 8)), carbonMat);
      mBody.rotation.x = Math.PI * 0.5;
      mBody.position.set(sx * 1.66 + mxOff, 0.72, -0.16);
      const mTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.052, 0.16, 8)), alloyMat);
      mTip.rotation.x = -Math.PI * 0.5;
      mTip.position.set(sx * 1.66 + mxOff, 0.72, -0.92);
      chassisGroup.add(mBody, mTip);
    }

    const wingTipNav = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.065, 8, 8)),
      sx < 0 ? navRedMat : navGreenMat,
    );
    wingTipNav.position.set(sx * 1.88, 0.86, -0.08);
    chassisGroup.add(wingTipNav);
  }

  // 6. Twin Overhead Turboshaft Engine Nacelles + IR-Suppressed Exhaust Shrouds
  for (const sx of [-0.56, 0.56]) {
    const engPod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 1.92, 10)), paintMat);
    engPod.rotation.x = Math.PI * 0.5;
    engPod.position.set(sx, 1.66, 0.34);
    engPod.castShadow = enableShadows;

    const intakeRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 10)), carbonMat);
    intakeRing.rotation.x = Math.PI * 0.5;
    intakeRing.position.set(sx, 1.66, -0.64);

    const irExhaust = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.48)), armorMat);
    irExhaust.position.set(sx * 1.12, 1.68, 1.42);
    irExhaust.rotation.y = sx * 0.28;
    chassisGroup.add(engPod, intakeRing, irExhaust);
  }

  // 7. Long Tapered Tail Boom, Swept Vertical Fin & Stabilator
  const tailBoom = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.34, 3.35, 6)),
    paintMat,
  );
  tailBoom.rotation.x = Math.PI * 0.5;
  tailBoom.position.set(0, 1.28, 3.05);
  tailBoom.castShadow = enableShadows;
  chassisGroup.add(tailBoom);

  const horizStab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.065, 0.44)), paintMat);
  horizStab.position.set(0, 1.18, 4.44);
  const tailFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.24, 0.68)), paintMat);
  tailFin.position.set(0, 1.72, 4.48);
  tailFin.rotation.x = 0.34;
  tailFin.castShadow = enableShadows;

  const tailFlash = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.125, 0.24, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })),
  );
  tailFlash.position.set(0, 1.98, 4.58);
  tailFlash.rotation.x = 0.34;
  chassisGroup.add(horizStab, tailFin, tailFlash);

  const topStrobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), strobeMat);
  topStrobe.position.set(0, 2.38, 4.74);
  const rearNav = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.08, 0.08)), tailLightMat);
  rearNav.position.set(0, 1.28, 4.76);
  chassisGroup.add(topStrobe, rearNav);

  // 8. 4-Blade Articulated Main Rotor Mast Assembly (7.2m span)
  const mainRotorGroup = new THREE.Group();
  mainRotorGroup.position.set(0, 2.12, -0.05);
  const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.34, 12)), alloyMat);
  mast.position.y = -0.14;
  const hubCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.16, 12)), armorMat);
  mainRotorGroup.add(mast, hubCap);

  const bladeGeo = trackGeo(new THREE.BoxGeometry(3.45, 0.032, 0.22));
  const bladeTipGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.036, 0.23));
  for (let b = 0; b < 4; b++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.y = b * Math.PI * 0.5;
    const blade = new THREE.Mesh(bladeGeo, carbonMat);
    blade.position.x = 1.78;
    blade.castShadow = enableShadows;
    const tip = new THREE.Mesh(bladeTipGeo, amberMat);
    tip.position.x = 3.38;
    bladePivot.add(blade, tip);
    mainRotorGroup.add(bladePivot);
  }
  chassisGroup.add(mainRotorGroup);

  // 9. 4-Blade Apache X-Tail Anti-Torque Rotor
  const tailRotorGroup = new THREE.Group();
  tailRotorGroup.position.set(-0.22, 1.98, 4.72);
  const tailHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 10)), alloyMat);
  tailHub.rotation.z = Math.PI * 0.5;
  tailRotorGroup.add(tailHub);
  const tBladeGeo = trackGeo(new THREE.BoxGeometry(0.032, 1.12, 0.1));
  const tBlade1 = new THREE.Mesh(tBladeGeo, carbonMat);
  tBlade1.rotation.x = 0.52;
  const tBlade2 = new THREE.Mesh(tBladeGeo, amberMat);
  tBlade2.rotation.x = -0.52;
  tailRotorGroup.add(tBlade1, tBlade2);
  chassisGroup.add(tailRotorGroup);

  return { mainRotor: mainRotorGroup, tailRotor: tailRotorGroup };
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
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const frontSteerPivots: THREE.Group[] = [];
  const wheels: THREE.Object3D[] = [];

  const isMilitaryMatte =
    vehicle.kind === 'helicopter' ||
    vehicle.kind === 'military_tank' ||
    vehicle.kind === 'military_humvee' ||
    vehicle.kind === 'military_truck';
  const isJetSatin = vehicle.kind === 'fighter_jet' || vehicle.kind === 'prop_plane';

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: vehicle.isPolice ? 0x162238 : vehicle.color,
      roughness: isMilitaryMatte ? 0.58 : isJetSatin ? 0.34 : 0.2,
      metalness: isMilitaryMatte ? 0.24 : isJetSatin ? 0.45 : 0.56,
      clearcoat: isMilitaryMatte ? 0.06 : isJetSatin ? 0.36 : 0.96,
      clearcoatRoughness: isMilitaryMatte ? 0.5 : 0.09,
      envMapIntensity: isMilitaryMatte ? 0.92 : 1.35,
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
      color:
        vehicle.kind === 'sports' || vehicle.kind === 'hypercar' || spec.isMotorcycle
          ? 0xdc2626
          : vehicle.kind === 'offroad'
            ? 0xf59e0b
            : 0x475569,
      roughness: 0.3,
      metalness: 0.5,
    }),
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b4c28, roughness: 0.72, metalness: 0.08 }),
  );
  const whitewallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.65, metalness: 0.05 }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x284b68,
      roughness: 0.08,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      envMapIntensity: 0.95,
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
    whitewall = false,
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
      whitewall ? whitewallMat : tireMat,
    );
    sidewallOuter.rotation.y = Math.PI * 0.5;
    sidewallOuter.position.x = sideSign * (width * 0.26);
    wg.add(sidewallOuter);

    // Alloy barrel + center hub + slotted disc rotor
    const rimRadius = radius * 0.62;
    const rimBarrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.88, 16)),
      whitewall ? chromeMat : alloyMat,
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

    // Multi-spoke Star Alloy Pattern
    const spokeCount = vehicle.kind === 'hypercar' ? 7 : 5;
    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.035, rimRadius * 1.76, 0.045));
    for (let s = 0; s < spokeCount; s++) {
      const spoke = new THREE.Mesh(spokeGeo, vehicle.kind === 'hypercar' ? bronzeMat : chromeMat);
      spoke.position.x = sideSign * (width * 0.42);
      spoke.rotation.x = (s * Math.PI) / spokeCount;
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
  let activeWing: THREE.Object3D | undefined;
  let driverGroup: THREE.Group | undefined;
  let mainRotor: THREE.Group | undefined;
  let tailRotor: THREE.Group | undefined;
  let heliStrobeMat: THREE.MeshStandardMaterial | undefined;
  let propellers: THREE.Object3D[] | undefined;
  let turretGroup: THREE.Object3D | undefined;
  let afterburnerMat: THREE.MeshStandardMaterial | undefined;
  let gearGroup: THREE.Group | undefined;
  let horseLegs: THREE.Object3D[] | undefined;

  if (vehicle.kind === 'vespa') {
    // Classic Vespa Primavera Step-Through Scooter facing -Z
    const rearShellGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.78, 0.3],
          [-0.08, 0.24],
          [0.06, 0.36],
          [-0.06, 0.72],
          [-0.68, 0.72],
          [-0.86, 0.52],
        ],
        0.48,
        0.045,
      ),
    );
    const rearShell = new THREE.Mesh(rearShellGeo, paintMat);
    rearShell.castShadow = enableShadows;
    chassisGroup.add(rearShell);

    const floorboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.54)), paintMat);
    floorboard.position.set(0, 0.24, -0.22);
    const rubberMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.03, 0.48)), trimMat);
    rubberMat.position.set(0, 0.285, -0.22);
    chassisGroup.add(floorboard, rubberMat);

    // Flared Retro Legshield
    const legshieldGeo = trackGeo(
      createSideProfileGeo(
        [
          [0.32, 0.22],
          [0.5, 0.28],
          [0.48, 0.94],
          [0.34, 0.98],
          [0.24, 0.58],
        ],
        0.48,
        0.035,
      ),
    );
    const legshield = new THREE.Mesh(legshieldGeo, paintMat);
    legshield.castShadow = enableShadows;
    chassisGroup.add(legshield);

    const hornCrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.38, 0.06)), chromeMat);
    hornCrest.position.set(0, 0.7, -0.5);
    hornCrest.rotation.x = 0.08;
    chassisGroup.add(hornCrest);

    // Quilted Leather Saddle + Chrome Rear Luggage Rack
    const saddleGeo = trackGeo(
      createSideProfileGeo(
        [
          [-0.58, 0.72],
          [-0.04, 0.72],
          [-0.06, 0.83],
          [-0.54, 0.85],
        ],
        0.3,
        0.035,
      ),
    );
    chassisGroup.add(new THREE.Mesh(saddleGeo, leatherMat));

    const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.04, 0.24)), chromeMat);
    rack.position.set(0, 0.78, 0.78);
    const tailLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.09, 0.06)), tailLightMat);
    tailLamp.position.set(0, 0.66, 0.86);
    const muffler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.044, 0.46, 10)), chromeMat);
    muffler.rotation.x = Math.PI * 0.48;
    muffler.position.set(0.18, 0.28, 0.54);
    chassisGroup.add(rack, tailLamp, muffler);

    const rearWheel = buildDetailedWheel(spec.wheelRadius, 0.14, 1, true);
    rearWheel.position.set(0, spec.wheelRadius, 0.64);
    chassisGroup.add(rearWheel);
    wheels.push(rearWheel);

    // Steerable Front Fork & Nacelle Headlamp
    const forkPivot = new THREE.Group();
    forkPivot.position.set(0, spec.wheelRadius, -0.66);
    chassisGroup.add(forkPivot);
    frontSteerPivots.push(forkPivot);

    const steerCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 10)), paintMat);
    steerCol.position.set(0, 0.39, 0.08);
    steerCol.rotation.x = 0.18;
    const mudguard = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(spec.wheelRadius + 0.045, spec.wheelRadius + 0.045, 0.16, 12, 1, true, -0.9, 1.8)),
      paintMat,
    );
    mudguard.rotation.z = Math.PI * 0.5;
    const nacelle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.18)), paintMat);
    nacelle.position.set(0, 0.76, 0.14);
    const chromeBezel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 14)), chromeMat);
    chromeBezel.rotation.x = Math.PI * 0.5;
    chromeBezel.position.set(0, 0.77, 0.03);
    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.08, 14)), headLightMat);
    lens.rotation.x = Math.PI * 0.5;
    lens.position.set(0, 0.77, 0.02);
    const handlebar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.64, 8)), chromeMat);
    handlebar.rotation.z = Math.PI * 0.5;
    handlebar.position.set(0, 0.76, 0.18);
    forkPivot.add(steerCol, mudguard, nacelle, chromeBezel, lens, handlebar);

    for (const gx of [-0.28, 0.28]) {
      const mirrorStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6)), chromeMat);
      mirrorStem.position.set(gx, 0.85, 0.17);
      const mirrorHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 10)), chromeMat);
      mirrorHead.rotation.x = Math.PI * 0.5;
      mirrorHead.position.set(gx, 0.94, 0.17);
      forkPivot.add(mirrorStem, mirrorHead);
    }

    const frontWheel = buildDetailedWheel(spec.wheelRadius, 0.13, 1, true);
    forkPivot.add(frontWheel);
    wheels.push(frontWheel);
  } else if (spec.isMotorcycle) {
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
  } else if (vehicle.kind === 'yacht') {
    // 7.2m Archipelago Luxury Flybridge Yacht facing -Z
    shadowPlane.visible = false;

    const teakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa46b3e, roughness: 0.72, metalness: 0.05 }));
    const greenNavMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 }),
    );
    const redNavMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 }),
    );

    const lowerHullGeo = trackGeo(
      createSideProfileGeo(
        [
          [-3.25, 0.18],
          [2.05, 0.12],
          [3.6, 0.68],
          [3.42, 0.96],
          [-3.32, 0.88],
        ],
        2.36,
        0.05,
      ),
    );
    const lowerHull = new THREE.Mesh(lowerHullGeo, policeWhiteMat);
    lowerHull.castShadow = enableShadows;
    chassisGroup.add(lowerHull);

    const sheerBandGeo = trackGeo(
      createSideProfileGeo(
        [
          [-3.3, 0.52],
          [2.95, 0.54],
          [3.56, 0.92],
          [3.38, 1.08],
          [-3.34, 0.98],
        ],
        2.56,
        0.04,
      ),
    );
    chassisGroup.add(new THREE.Mesh(sheerBandGeo, paintMat));

    const foredeckTeak = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.08, 2.55)), teakMat);
    foredeckTeak.position.set(0, 1.06, -1.85);
    const swimPlatform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.36, 0.12, 0.85)), teakMat);
    swimPlatform.position.set(0, 0.54, 3.35);
    chassisGroup.add(foredeckTeak, swimPlatform);

    // Panoramic Lower Saloon Cabin + Smoked Windows
    const cabinShellGeo = trackGeo(
      createSideProfileGeo(
        [
          [-2.35, 1.0],
          [1.28, 1.0],
          [0.62, 1.68],
          [-2.2, 1.68],
        ],
        2.12,
        0.04,
      ),
    );
    const cabinShell = new THREE.Mesh(cabinShellGeo, policeWhiteMat);
    cabinShell.castShadow = enableShadows;
    const cabinGlassGeo = trackGeo(
      createSideProfileGeo(
        [
          [-2.12, 1.12],
          [1.16, 1.12],
          [0.64, 1.62],
          [-2.08, 1.62],
        ],
        2.18,
        0.02,
      ),
    );
    chassisGroup.add(cabinShell, new THREE.Mesh(cabinGlassGeo, glassMat));

    // Upper Flybridge Helm Deck + Visor + Captain Bench + Helm Wheel
    const flyDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.12, 2.45)), policeWhiteMat);
    flyDeck.position.set(0, 1.7, 0.82);
    const flyVisor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.3, 0.42)), glassMat);
    flyVisor.position.set(0, 1.88, -0.35);
    flyVisor.rotation.x = -0.45;
    const flyHelmConsole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.36, 0.42)), trimMat);
    flyHelmConsole.position.set(0, 1.84, -0.18);
    const captainBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.32, 0.55)), leatherMat);
    captainBench.position.set(0, 1.84, 0.55);
    chassisGroup.add(flyDeck, flyVisor, flyHelmConsole, captainBench);

    const yachtWheel = new THREE.Group();
    yachtWheel.position.set(0, 2.02, 0.02);
    yachtWheel.rotation.x = -0.38;
    yachtWheel.add(
      new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 16)), chromeMat),
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.028, 0.02)), trimMat),
    );
    chassisGroup.add(yachtWheel);
    steeringWheel = yachtWheel;

    // Swept Radar Arch + Marine Radar Dome + Mast Lamp
    for (const ax of [-0.92, 0.92]) {
      const archPillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.88, 0.36)), policeWhiteMat);
      archPillar.position.set(ax, 2.1, 1.48);
      archPillar.rotation.x = -0.25;
      chassisGroup.add(archPillar);
    }
    const archCross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.98, 0.14, 0.42)), policeWhiteMat);
    archCross.position.set(0, 2.52, 1.38);
    const radarDome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.3, 0.22, 14)), alloyMat);
    radarDome.position.set(0, 2.7, 1.36);
    const navLightMast = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), headLightMat);
    navLightMast.position.set(0, 2.9, 1.36);
    chassisGroup.add(archCross, radarDome, navLightMast);

    // Stainless Bow Pulpit Rails + Nav Lights
    for (const rx of [-0.88, 0.88]) {
      const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 1.1, -0.75),
        new THREE.Vector3(rx * 0.78, 1.32, -2.25),
        new THREE.Vector3(rx * 0.18, 1.32, -3.32),
      ]);
      chassisGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(bowCurve, 12, 0.025, 6, false)), chromeMat));
    }
    const portL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), redNavMat);
    portL.position.set(-1.05, 1.1, -2.2);
    const stbdL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), greenNavMat);
    stbdL.position.set(1.05, 1.1, -2.2);
    const bowLamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.1, 0.1)), headLightMat);
    bowLamp.position.set(0, 1.02, -3.45);
    chassisGroup.add(portL, stbdL, bowLamp);

    // Twin Steerable Underwater Rudder + Bronze Propellers
    for (const px of [-0.56, 0.56]) {
      const rudderPivot = new THREE.Group();
      rudderPivot.position.set(px, 0.34, 3.18);
      chassisGroup.add(rudderPivot);
      frontSteerPivots.push(rudderPivot);

      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.48, 0.28)), bronzeMat);
      blade.position.set(0, -0.18, 0.14);
      rudderPivot.add(blade);

      const propGroup = new THREE.Group();
      propGroup.position.set(0, -0.18, 0.02);
      rudderPivot.add(propGroup);
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 10)), bronzeMat);
      hub.rotation.x = Math.PI * 0.5;
      propGroup.add(hub);
      const pBladeGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.07, 0.025));
      for (let b = 0; b < 3; b++) {
        const pb = new THREE.Mesh(pBladeGeo, bronzeMat);
        pb.rotation.z = (b * Math.PI) / 3;
        propGroup.add(pb);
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
  } else if (vehicle.kind === 'helicopter') {
    // Genuine Tactical Military Attack Helicopter (AH-64 / Black Hawk hybrid — zero car parts!)
    shadowPlane.scale.set(1.9, 1.2, 1);
    const armorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1f2622, roughness: 0.54, metalness: 0.48 }),
    );
    const canopyGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e3a4c,
        roughness: 0.1,
        metalness: 0.22,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.58,
      }),
    );
    heliStrobeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff3b30,
        emissiveIntensity: 1.6,
        roughness: 0.15,
      }),
    );
    const built = buildMilitaryHelicopterVisuals(chassisGroup, {
      paintMat,
      armorMat,
      alloyMat,
      trimMat,
      carbonMat,
      canopyGlassMat,
      headLightMat,
      tailLightMat,
      amberMat,
      strobeMat: heliStrobeMat,
      enableShadows,
      trackGeo,
      trackMat,
      trackTex,
    });
    mainRotor = built.mainRotor;
    tailRotor = built.tailRotor;
  } else if (vehicle.kind === 'military_tank') {
    // Leopard / Main Battle Tank facing -Z (sloped composite armor, treads, rotating turret & 120mm cannon)
    shadowPlane.scale.set(1.22, 1.1, 1);
    const armorDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1d241b, roughness: 0.64, metalness: 0.46 }),
    );
    const trackRubberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x141618, roughness: 0.88, metalness: 0.16 }),
    );
    const barrelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2f3a29, roughness: 0.45, metalness: 0.58 }),
    );

    // Sloped Composite Armor Hull (+shapeX -> -Z bow)
    const tankHullGeo = trackGeo(
      createSideProfileGeo(
        [
          [-2.95, 0.42],
          [2.55, 0.42],
          [3.02, 0.72],
          [2.15, 1.02],
          [-2.65, 1.04],
          [-3.0, 0.82],
        ],
        1.78,
        0.04,
        4,
      ),
    );
    const tankHull = new THREE.Mesh(tankHullGeo, paintMat);
    tankHull.castShadow = enableShadows;
    tankHull.receiveShadow = enableShadows;
    chassisGroup.add(tankHull);

    // Rear Engine Deck Grilles & Dual Exhaust Mufflers
    const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.08, 1.4)), armorDarkMat);
    grille.position.set(0, 1.05, 1.85);
    chassisGroup.add(grille);

    // Armored Track Sponsons, Rubber Tracks, 6 Road Wheels per Side & Bazooka Side Skirts
    for (const sx of [-1.08, 1.08]) {
      const trackBelt = new THREE.Mesh(
        trackGeo(
          createSideProfileGeo(
            [
              [-2.82, 0.02],
              [2.68, 0.02],
              [2.95, 0.52],
              [2.52, 0.76],
              [-2.58, 0.76],
              [-2.95, 0.48],
            ],
            0.54,
            0.03,
            4,
          ),
        ),
        trackRubberMat,
      );
      trackBelt.position.x = sx;
      trackBelt.castShadow = enableShadows;
      chassisGroup.add(trackBelt);

      // Armored Side Armor Skirts
      const skirt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.46, 5.45)), paintMat);
      skirt.position.set(sx + (sx < 0 ? -0.26 : 0.26), 0.62, 0.05);
      skirt.castShadow = enableShadows;
      chassisGroup.add(skirt);

      // 6 Heavy Bogie Road Wheels + Drive Sprocket
      for (let wi = 0; wi < 6; wi++) {
        const wz = -2.05 + wi * 0.82;
        const rw = new THREE.Group();
        rw.position.set(sx + (sx < 0 ? -0.14 : 0.14), 0.34, wz);
        const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 14)), paintMat);
        rim.rotation.z = Math.PI * 0.5;
        const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 10)), armorDarkMat);
        hub.rotation.z = Math.PI * 0.5;
        rw.add(rim, hub);
        chassisGroup.add(rw);
        wheels.push(rw);
      }
    }

    // Blackout Headlights & Convoy Taillights
    for (const lx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.08)), headLightMat);
      hl.position.set(lx, 0.86, -2.72);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.08)), tailLightMat);
      tl.position.set(lx, 0.84, 2.98);
      chassisGroup.add(hl, tl);
    }

    // Rotating Composite Armor Turret + 120mm Smoothbore Cannon + Cupola MG + Smoke Launchers
    const turret = new THREE.Group();
    turret.position.set(0, 1.04, -0.05);
    const turretArmor = new THREE.Mesh(
      trackGeo(
        createSideProfileGeo(
          [
            [-1.78, 0.0],
            [1.08, 0.0],
            [1.62, 0.28],
            [1.05, 0.68],
            [-1.72, 0.68],
          ],
          1.84,
          0.04,
          4,
        ),
      ),
      paintMat,
    );
    turretArmor.castShadow = enableShadows;
    turret.add(turretArmor);

    // 120mm Smoothbore Main Cannon + Bore Evacuator + Muzzle Brake
    const gunMantlet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.34, 0.44)), armorDarkMat);
    gunMantlet.position.set(0, 0.34, -1.35);
    const cannonTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 3.05, 12)), barrelMat);
    cannonTube.rotation.x = Math.PI * 0.5;
    cannonTube.position.set(0, 0.36, -2.85);
    cannonTube.castShadow = enableShadows;
    const evacuator = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.48, 12)), paintMat);
    evacuator.rotation.x = Math.PI * 0.5;
    evacuator.position.set(0, 0.36, -2.35);
    turret.add(gunMantlet, cannonTube, evacuator);

    // Commander Cupola + Pintle Machine Gun + Smoke Grenade Tubes
    const cupola = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.18, 12)), armorDarkMat);
    cupola.position.set(-0.38, 0.76, -0.15);
    const pintleMg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.86, 8)), carbonMat);
    pintleMg.rotation.x = Math.PI * 0.5;
    pintleMg.position.set(-0.38, 0.92, -0.52);
    const bustleRack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.28, 0.46)), armorDarkMat);
    bustleRack.position.set(0, 0.48, 1.88);
    turret.add(cupola, pintleMg, bustleRack);

    for (const sx of [-0.98, 0.98]) {
      const smokePod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.22, 0.36)), armorDarkMat);
      smokePod.position.set(sx, 0.38, -0.68);
      smokePod.rotation.y = sx < 0 ? 0.28 : -0.28;
      turret.add(smokePod);
    }

    chassisGroup.add(turret);
    turretGroup = turret;
  } else if (vehicle.kind === 'military_humvee') {
    // HMMWV Slant-Back Tactical Armored 4x4 with Roof Gunner Turret
    const wheelR = spec.wheelRadius;
    const halfLen = spec.length * 0.5;
    const halfW = spec.width * 0.5;
    const rearAxleX = -spec.wheelBase * 0.5;
    const frontAxleX = spec.wheelBase * 0.5;
    const archR = wheelR + 0.09;
    const sillY = wheelR * 0.9;
    const armorDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e251d, roughness: 0.62, metalness: 0.42 }));

    const humveeBody = new THREE.Mesh(
      trackGeo(
        createCarSilhouetteWithArches(
          -halfLen,
          halfLen,
          sillY,
          rearAxleX,
          frontAxleX,
          archR,
          wheelR,
          [
            [halfLen, sillY + 0.32],
            [halfLen - 0.1, sillY + 0.84],
            [0.62, sillY + 0.92],
            [0.42, sillY + 1.54],
            [-0.95, sillY + 1.54],
            [-halfLen + 0.16, sillY + 0.96],
            [-halfLen, sillY + 0.46],
          ],
          spec.width,
          0.035,
        ),
      ),
      paintMat,
    );
    humveeBody.castShadow = enableShadows;
    humveeBody.receiveShadow = enableShadows;
    chassisGroup.add(humveeBody);

    // Split Armored Windshield + Side Armor Window Ports
    const splitGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.42, 0.08)), glassMat);
    splitGlass.position.set(0, sillY + 1.24, -0.52);
    splitGlass.rotation.x = 0.26;
    const centerPillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.48, 0.1)), armorDarkMat);
    centerPillar.position.set(0, sillY + 1.24, -0.52);
    centerPillar.rotation.x = 0.26;
    const sideGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width + 0.02, 0.34, 1.28)), glassMat);
    sideGlass.position.set(0, sillY + 1.24, 0.24);
    chassisGroup.add(splitGlass, centerPillar, sideGlass);

    // Slotted Blackout Hood Louver + Heavy Steel Brush Guard Bullbar
    const bullbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.48, 0.18)), armorDarkMat);
    bullbar.position.set(0, sillY + 0.48, -halfLen - 0.08);
    const hoodLouver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.06, 0.65)), armorDarkMat);
    hoodLouver.position.set(0, sillY + 0.9, -1.48);
    // Roof Armored Gunner Turret Ring + .50cal Heavy Machine Gun
    const turretRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.52, 0.18, 12)), armorDarkMat);
    turretRing.position.set(0, sillY + 1.62, 0.15);
    const shield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.34, 0.08)), paintMat);
    shield.position.set(0, sillY + 1.84, -0.22);
    const mg50 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 1.15, 8)), carbonMat);
    mg50.rotation.x = Math.PI * 0.5;
    mg50.position.set(0, sillY + 1.88, -0.72);
    // Rear Spare Tire & Whip Radio Antenna
    const spare = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14)), tireMat);
    spare.rotation.x = Math.PI * 0.5;
    spare.position.set(0.35, sillY + 0.64, halfLen + 0.1);
    const antenna = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.02, 1.45, 6)), carbonMat);
    antenna.position.set(-0.88, sillY + 1.9, halfLen - 0.35);
    chassisGroup.add(bullbar, hoodLouver, turretRing, shield, mg50, spare, antenna);

    for (const hx of [-halfW * 0.64, halfW * 0.64]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10)), headLightMat);
      hl.rotation.x = Math.PI * 0.5;
      hl.position.set(hx, sillY + 0.68, -halfLen - 0.02);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.07)), tailLightMat);
      tl.position.set(hx, sillY + 0.56, halfLen + 0.02);
      chassisGroup.add(hl, tl);
    }

    const frontZ = -spec.wheelBase * 0.5;
    const rearZ = spec.wheelBase * 0.5;
    const trackHalf = spec.trackWidth * 0.5;
    for (const wx of [-trackHalf, trackHalf]) {
      const sideSign = wx < 0 ? -1 : 1;
      const pivot = new THREE.Group();
      pivot.position.set(wx, wheelR, frontZ);
      root.add(pivot);
      frontSteerPivots.push(pivot);
      const fw = buildDetailedWheel(wheelR, 0.32, sideSign, false);
      pivot.add(fw);
      wheels.push(fw);

      const rw = buildDetailedWheel(wheelR, 0.32, sideSign, false);
      rw.position.set(wx, wheelR, rearZ);
      root.add(rw);
      wheels.push(rw);
    }
  } else if (vehicle.kind === 'military_truck') {
    // 6x6 Heavy Tactical Military Troop & Cargo Truck
    const wheelR = spec.wheelRadius;
    const halfLen = spec.length * 0.5;
    const halfW = spec.width * 0.5;
    const sillY = wheelR * 0.85;
    const armorDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e251d, roughness: 0.64, metalness: 0.4 }));
    const canvasMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f5b41, roughness: 0.86, metalness: 0.04 }));

    // Forward Armored Cab
    const cabMesh = new THREE.Mesh(
      trackGeo(
        createSideProfileGeo(
          [
            [0.85, sillY],
            [halfLen, sillY],
            [halfLen, sillY + 0.84],
            [halfLen - 0.16, sillY + 1.56],
            [0.88, sillY + 1.6],
          ],
          spec.width - 0.08,
          0.035,
          4,
        ),
      ),
      paintMat,
    );
    cabMesh.castShadow = enableShadows;
    cabMesh.receiveShadow = enableShadows;
    chassisGroup.add(cabMesh);

    const cabGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width - 0.28, 0.44, 0.1)), glassMat);
    cabGlass.position.set(0, sillY + 1.24, -halfLen + 0.08);
    cabGlass.rotation.x = 0.16;
    const winchBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width + 0.06, 0.34, 0.24)), armorDarkMat);
    winchBumper.position.set(0, sillY + 0.18, -halfLen - 0.06);
    const frameRails = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.22, spec.length - 0.4)), armorDarkMat);
    frameRails.position.set(0, sillY + 0.08, 0.1);
    chassisGroup.add(cabGlass, winchBumper, frameRails);

    // Rear Steel Cargo Bed + Ribbed Olive Canvas Canopy Cover
    const bedWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width, 0.64, 3.85)), paintMat);
    bedWall.position.set(0, sillY + 0.56, 1.12);
    bedWall.castShadow = enableShadows;
    const canopyTop = new THREE.Mesh(
      trackGeo(
        createSideProfileGeo(
          [
            [-halfLen + 0.05, sillY + 0.86],
            [0.72, sillY + 0.86],
            [0.72, sillY + 1.66],
            [0.35, sillY + 1.88],
            [-halfLen + 0.35, sillY + 1.88],
            [-halfLen + 0.05, sillY + 1.64],
          ],
          spec.width - 0.04,
          0.04,
          6,
        ),
      ),
      canvasMat,
    );
    canopyTop.castShadow = enableShadows;
    chassisGroup.add(bedWall, canopyTop);

    // Canvas Rib Hoops & Headlights/Taillights
    for (const rz of [-0.55, 0.45, 1.45, 2.45]) {
      const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width, 0.04, 0.08)), armorDarkMat);
      rib.position.set(0, sillY + 1.89, rz);
      chassisGroup.add(rib);
    }
    for (const hx of [-halfW * 0.68, halfW * 0.68]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.12, 0.08)), headLightMat);
      hl.position.set(hx, sillY + 0.58, -halfLen - 0.01);
      const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.12, 0.08)), tailLightMat);
      tl.position.set(hx, sillY + 0.38, halfLen + 0.02);
      chassisGroup.add(hl, tl);
    }

    // 6x6 Wheel Configuration (Steer Front Axle + Twin Rear Tandem Axles)
    const frontZ = -spec.wheelBase * 0.54;
    const midRearZ = 0.85;
    const backRearZ = 2.05;
    const trackHalf = spec.trackWidth * 0.5;
    for (const wx of [-trackHalf, trackHalf]) {
      const sideSign = wx < 0 ? -1 : 1;
      const pivot = new THREE.Group();
      pivot.position.set(wx, wheelR, frontZ);
      root.add(pivot);
      frontSteerPivots.push(pivot);
      const fw = buildDetailedWheel(wheelR, 0.32, sideSign, false);
      pivot.add(fw);
      wheels.push(fw);

      for (const rz of [midRearZ, backRearZ]) {
        const rw = buildDetailedWheel(wheelR, 0.34, sideSign, false);
        rw.position.set(wx, wheelR, rz);
        root.add(rw);
        wheels.push(rw);
      }
    }
  } else if (vehicle.kind === 'prop_plane') {
    // Flyable Runway Cessna 172 Skyhawk (uses high-detail aerospace asset builder)
    shadowPlane.scale.set(1.6, 1.1, 1);
    const lib = createAircraftAssetLibrary(4);
    let liveryIdx = 0;
    for (let i = 0; i < vehicle.id.length; i++) liveryIdx = (liveryIdx + vehicle.id.charCodeAt(i)) % 4;
    const airRig = lib.buildAircraft({
      kind: 'light_cessna',
      liveryIndex: liveryIdx,
      includeLandingGear: true,
      includeContactShadow: false,
      castShadow: enableShadows,
      scale: 1.0,
    });
    chassisGroup.add(airRig.root);
    propellers = airRig.propellers;
    // Register disposal of temporary library resources when rig is disposed
    materials.push({ dispose: () => lib.dispose() } as unknown as THREE.Material);
  } else if (vehicle.kind === 'fighter_jet') {
    // Garuda F-16 Supersonic Fighter Jet facing -Z with delta wings, missiles, bubble canopy & afterburner
    shadowPlane.scale.set(1.75, 1.25, 1);
    const jetDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.65 }));
    const goldCanopyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd97706,
        roughness: 0.08,
        metalness: 0.38,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.68,
      }),
    );
    afterburnerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.82,
        roughness: 0.15,
      }),
    );

    const fuseY = 1.06;
    // Sleek Supersonic Lathe Fuselage (nose at -Z, exhaust nozzle at +Z)
    const fuseProfile = [
      new THREE.Vector2(0.01, -4.65),
      new THREE.Vector2(0.16, -4.15),
      new THREE.Vector2(0.46, -2.85),
      new THREE.Vector2(0.66, -1.1),
      new THREE.Vector2(0.68, 1.4),
      new THREE.Vector2(0.56, 3.25),
      new THREE.Vector2(0.44, 4.15),
      new THREE.Vector2(0.32, 4.2),
    ];
    const fuseGeo = trackGeo(new THREE.LatheGeometry(fuseProfile, 18));
    fuseGeo.rotateX(Math.PI * 0.5);
    const fuse = new THREE.Mesh(fuseGeo, paintMat);
    fuse.position.set(0, fuseY, 0);
    fuse.scale.set(1.08, 0.86, 1.0);
    fuse.castShadow = enableShadows;
    chassisGroup.add(fuse);

    // Pitot Nose Needle + Chin Supersonic Intake
    const pitot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.025, 0.55, 6)), alloyMat);
    pitot.rotation.x = Math.PI * 0.5;
    pitot.position.set(0, fuseY, -4.92);
    const intake = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.34, 1.65)), paintMat);
    intake.position.set(0, fuseY - 0.54, -1.45);
    const intakeHole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.24, 0.12)), carbonMat);
    intakeHole.position.set(0, fuseY - 0.54, -2.26);
    chassisGroup.add(pitot, intake, intakeHole);

    // Gold-Tinted Teardrop Bubble Canopy + Ejection Seat + HUD
    const canopy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 18, 14)), goldCanopyMat);
    canopy.scale.set(0.95, 0.88, 3.35);
    canopy.position.set(0, fuseY + 0.52, -1.65);
    const seatHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.42, 0.22)), jetDarkMat);
    seatHead.position.set(0, fuseY + 0.46, -1.45);
    chassisGroup.add(canopy, seatHead);

    // Swept Cropped-Delta Main Wings + Wingtip Sidewinder Missiles + Tailplanes
    const makeWingGeo = (side: -1 | 1, rootChord: number, tipChord: number, span: number, sweep: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(0, -rootChord * 0.5);
      sh.lineTo(side * span, -tipChord * 0.5 + sweep);
      sh.lineTo(side * span, tipChord * 0.5 + sweep);
      sh.lineTo(0, rootChord * 0.5);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 });
      g.rotateX(Math.PI * 0.5);
      g.computeVertexNormals();
      return trackGeo(g);
    };
    const navRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 }));
    const navGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 }));
    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(makeWingGeo(side, 2.85, 0.82, 3.25, 1.35), paintMat);
      wing.position.set(side * 0.42, fuseY + 0.04, 0.55);
      wing.castShadow = enableShadows;
      const tailPlane = new THREE.Mesh(makeWingGeo(side, 1.32, 0.46, 1.48, 0.58), paintMat);
      tailPlane.position.set(side * 0.36, fuseY + 0.04, 3.28);
      // Wingtip Sidewinder Missile
      const missile = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 8)), policeWhiteMat);
      missile.rotation.x = Math.PI * 0.5;
      missile.position.set(side * 3.68, fuseY + 0.02, 1.75);
      const navDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), side < 0 ? navRedMat : navGreenMat);
      navDot.position.set(side * 3.68, fuseY + 0.08, 1.32);
      chassisGroup.add(wing, tailPlane, missile, navDot);
    }

    // Swept Vertical Tail Fin + Indonesian Tactical Fin Flash
    const vTailShape = new THREE.Shape();
    vTailShape.moveTo(-1.35, 0);
    vTailShape.lineTo(0.45, 0);
    vTailShape.lineTo(1.25, 1.78);
    vTailShape.lineTo(0.45, 1.78);
    vTailShape.closePath();
    const vTailGeo = trackGeo(new THREE.ExtrudeGeometry(vTailShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 }));
    vTailGeo.translate(0, 0, -0.04);
    vTailGeo.rotateY(Math.PI * 0.5);
    vTailGeo.computeVertexNormals();
    const vTail = new THREE.Mesh(vTailGeo, jetDarkMat);
    vTail.position.set(0, fuseY + 0.42, 3.15);
    vTail.castShadow = enableShadows;
    const finFlash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.36, 0.52)), tailLightMat);
    finFlash.position.set(0, fuseY + 1.68, 3.88);
    chassisGroup.add(vTail, finFlash);

    // Exhaust Nozzle + Glowing Afterburner Flame Cone
    const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.44, 0.52, 14)), carbonMat);
    nozzle.rotation.x = Math.PI * 0.5;
    nozzle.position.set(0, fuseY, 4.35);
    const burner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.35, 12)), afterburnerMat);
    burner.rotation.x = Math.PI * 0.5;
    burner.position.set(0, fuseY, 5.15);
    chassisGroup.add(nozzle, burner);

    // Retractable Tricycle Landing Gear (grounded flush at y=0)
    const jetGear = new THREE.Group();
    const nosePivot = new THREE.Group();
    nosePivot.position.set(0, 0.24, -2.55);
    const nStrut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.56, 8)), alloyMat);
    nStrut.position.y = 0.22;
    const nw = buildDetailedWheel(0.24, 0.16, 1, false);
    nosePivot.add(nStrut, nw);
    jetGear.add(nosePivot);
    frontSteerPivots.push(nosePivot);
    wheels.push(nw);

    for (const gx of [-1.05, 1.05]) {
      const sideSign = gx < 0 ? -1 : 1;
      const mStrut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 8)), alloyMat);
      mStrut.position.set(gx * 0.85, 0.56, 0.55);
      mStrut.rotation.z = sideSign * 0.35;
      const mw = buildDetailedWheel(0.3, 0.2, sideSign, false);
      mw.position.set(gx, 0.3, 0.55);
      jetGear.add(mStrut, mw);
      wheels.push(mw);
    }
    chassisGroup.add(jetGear);
    gearGroup = jetGear;
  } else if (vehicle.kind === 'carriage' || vehicle.kind === 'rickshaw' || vehicle.kind === 'oxcart') {
    // Traditional Rural Chinese Village Vehicles: Horse Carriage / Bamboo Rickshaw / Cargo Oxcart
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c2d0c, roughness: 0.82 }));
    const bambooLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29b59, roughness: 0.78 }));
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.45 }));
    const clayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a4c28, roughness: 0.78 }));

    const buildWoodSpokeWheel = (rad: number, sideSign: number): THREE.Group => {
      const wg = new THREE.Group();
      const ironRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rad, 0.045, 8, 18)), trimMat);
      ironRim.rotation.y = Math.PI * 0.5;
      const woodRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rad - 0.055, 0.048, 8, 18)), woodMat);
      woodRim.rotation.y = Math.PI * 0.5;
      const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10)), brassMat);
      hub.rotation.z = Math.PI * 0.5;
      wg.add(ironRim, woodRim, hub);
      for (let s = 0; s < 6; s++) {
        const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, rad * 1.82, 0.055)), bambooLightMat);
        spoke.rotation.x = (s * Math.PI) / 6;
        wg.add(spoke);
      }
      wg.position.x = sideSign * 0.02;
      return wg;
    };

    if (vehicle.kind === 'carriage') {
      // Sculpted Chinese Horse-Drawn Silk-Canopy Carriage (马车) facing -Z
      const floorDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.14, 2.2)), woodMat);
      floorDeck.position.set(0, 0.58, 0.55);
      floorDeck.castShadow = enableShadows;
      chassisGroup.add(floorDeck);

      // Ornate lacquered carriage walls & side lattice windows
      for (const sx of [-0.7, 0.7]) {
        const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.65, 1.85)), paintMat);
        panel.position.set(sx, 0.94, 0.72);
        chassisGroup.add(panel);
        for (const pz of [0.05, 0.72, 1.38]) {
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.45, 8)), woodMat);
          post.position.set(sx, 1.28, pz);
          chassisGroup.add(post);
        }
      }
      const rearWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.46, 0.95, 0.09)), paintMat);
      rearWall.position.set(0, 1.08, 1.62);
      chassisGroup.add(rearWall);

      // Curved silk-and-timber carriage canopy with upturned corners
      const canopyRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.14, 2.15)), paintMat);
      canopyRoof.position.set(0, 2.0, 0.72);
      const roofRidge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.1, 0.2)), brassMat);
      roofRidge.position.set(0, 2.08, 0.72);
      chassisGroup.add(canopyRoof, roofRidge);

      // Front coachman bench + shaft poles extending to horse
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.16, 0.45)), bambooLightMat);
      bench.position.set(0, 0.85, -0.35);
      chassisGroup.add(bench);
      for (const sx of [-0.42, 0.42]) {
        const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 1.85, 6)), woodMat);
        shaft.rotation.x = Math.PI * 0.5;
        shaft.position.set(sx, 0.76, -1.25);
        chassisGroup.add(shaft);
      }

      // Hanging front warm oil lanterns + rear taillight lantern
      for (const lx of [-0.68, 0.68]) {
        const lBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), headLightMat);
        lBody.position.set(lx, 1.58, -0.32);
        const rLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), tailLightMat);
        rLamp.position.set(lx, 1.48, 1.68);
        chassisGroup.add(lBody, rLamp);
      }

      // Sculpted Chestnut Pulling Horse in front (z = -1.65) with 4 articulated legs
      const horseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c3f1c, roughness: 0.76 }));
      const maneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 }));
      const horseGroup = new THREE.Group();
      horseGroup.position.set(0, 0.98, -1.55);

      const hTorso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.52, 1.08)), horseMat);
      hTorso.castShadow = enableShadows;
      const hNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.54, 0.28)), horseMat);
      hNeck.position.set(0, 0.36, -0.48);
      hNeck.rotation.x = 0.45;
      const hHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.24, 0.44)), horseMat);
      hHead.position.set(0, 0.54, -0.74);
      hHead.rotation.x = 0.35;
      const hMane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.52, 0.14)), maneMat);
      hMane.position.set(0, 0.42, -0.36);
      hMane.rotation.x = 0.45;
      const hTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.48, 0.1)), maneMat);
      hTail.position.set(0, -0.04, 0.58);
      hTail.rotation.x = 0.25;
      horseGroup.add(hTorso, hNeck, hHead, hMane, hTail);

      horseLegs = [];
      for (const [lx, lz] of [
        [-0.17, -0.38],
        [0.17, -0.38],
        [-0.17, 0.38],
        [0.17, 0.38],
      ]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, -0.18, lz);
        const legMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.05, 0.78, 6)), horseMat);
        legMesh.position.y = -0.38;
        legPivot.add(legMesh);
        horseGroup.add(legPivot);
        horseLegs.push(legPivot);
      }
      chassisGroup.add(horseGroup);

      // Front steerable spoked wheels + Large rear spoked wheels
      for (const sx of [-0.82, 0.82]) {
        const fp = new THREE.Group();
        fp.position.set(sx, 0.42, -0.25);
        const fw = buildWoodSpokeWheel(0.42, sx < 0 ? -1 : 1);
        fp.add(fw);
        root.add(fp);
        frontSteerPivots.push(fp);
        wheels.push(fw);

        const rw = buildWoodSpokeWheel(0.56, sx < 0 ? -1 : 1);
        rw.position.set(sx, 0.56, 1.15);
        root.add(rw);
        wheels.push(rw);
      }
    } else if (vehicle.kind === 'rickshaw') {
      // Traditional Rural 3-Wheel Wooden & Bamboo Canopy Rickshaw (人力车/三轮车)
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.1, 1.38)), woodMat);
      deck.position.set(0, 0.44, 0.32);
      chassisGroup.add(deck);

      // Bamboo cabin sides & red cloth seat
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.24, 0.56)), paintMat);
      seat.position.set(0, 0.62, 0.62);
      const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.52, 0.14)), paintMat);
      seatBack.position.set(0, 0.94, 0.88);
      chassisGroup.add(seat, seatBack);

      for (const sx of [-0.52, 0.52]) {
        const sideRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.44, 0.92)), bambooLightMat);
        sideRail.position.set(sx, 0.72, 0.5);
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.18, 6)), bambooLightMat);
        post.position.set(sx, 1.24, 0.88);
        chassisGroup.add(sideRail, post);
      }
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.1, 1.18)), paintMat);
      canopy.position.set(0, 1.82, 0.42);
      canopy.rotation.x = 0.08;
      chassisGroup.add(canopy);

      // Front handlebar steerer + front lantern
      const frontPivot = new THREE.Group();
      frontPivot.position.set(0, 0.36, -0.82);
      const fork = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6)), woodMat);
      fork.position.y = 0.32;
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.05, 0.05)), bambooLightMat);
      bar.position.set(0, 0.68, 0.05);
      const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), headLightMat);
      lamp.position.set(0, 0.58, -0.14);
      const fWheel = buildWoodSpokeWheel(0.36, 0);
      frontPivot.add(fork, bar, lamp, fWheel);
      root.add(frontPivot);
      frontSteerPivots.push(frontPivot);
      wheels.push(fWheel);

      for (const sx of [-0.62, 0.62]) {
        const rw = buildWoodSpokeWheel(0.44, sx < 0 ? -1 : 1);
        rw.position.set(sx, 0.44, 0.72);
        root.add(rw);
        wheels.push(rw);
        const rLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 6, 6)), tailLightMat);
        rLamp.position.set(sx * 0.85, 0.62, 1.02);
        chassisGroup.add(rLamp);
      }
    } else {
      // Traditional Village Wooden Cargo Cart (Pedati Desa) with terracotta rice & wine jars
      const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.14, 2.7)), woodMat);
      bed.position.set(0, 0.64, 0.25);
      bed.castShadow = enableShadows;
      chassisGroup.add(bed);

      for (const sx of [-0.74, 0.74]) {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.46, 2.6)), paintMat);
        rail.position.set(sx, 0.92, 0.25);
        chassisGroup.add(rail);
      }
      const frontBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.44, 0.08)), paintMat);
      frontBoard.position.set(0, 0.92, -1.06);
      const frontSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.14, 0.42)), bambooLightMat);
      frontSeat.position.set(0, 0.85, -1.25);
      chassisGroup.add(frontBoard, frontSeat);

      // Cargo: glazed terracotta wine jars & woven bamboo grain baskets
      for (const [jx, jz, jr] of [
        [-0.36, 0.2, 0.3],
        [0.36, 0.15, 0.28],
        [-0.25, 0.95, 0.26],
        [0.32, 0.92, 0.31],
      ]) {
        const jar = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(jr, 10, 8)), clayMat);
        jar.scale.set(1, 1.28, 1);
        jar.position.set(jx, 0.72 + jr, jz);
        const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(jr * 0.5, jr * 0.55, 0.1, 8)), bambooLightMat);
        lid.position.set(jx, 0.72 + jr * 2.2, jz);
        chassisGroup.add(jar, lid);
      }

      // Oil lanterns front & rear
      const fLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.1, 8, 8)), headLightMat);
      fLantern.position.set(0.55, 1.15, -1.35);
      const rLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), tailLightMat);
      rLantern.position.set(-0.55, 0.92, 1.56);
      chassisGroup.add(fLantern, rLantern);

      for (const sx of [-0.86, 0.86]) {
        const fp = new THREE.Group();
        fp.position.set(sx, 0.46, -0.95);
        const fw = buildWoodSpokeWheel(0.46, sx < 0 ? -1 : 1);
        fp.add(fw);
        root.add(fp);
        frontSteerPivots.push(fp);
        wheels.push(fw);

        const rw = buildWoodSpokeWheel(0.62, sx < 0 ? -1 : 1);
        rw.position.set(sx, 0.62, 0.85);
        root.add(rw);
        wheels.push(rw);
      }
    }
  } else {
    // Sculpted 4-Wheel Vehicles (Hypercar / Sports GT / Classic Roadster / Metro Sedan & Police / Urban SUV / Garuda 4x4 Offroad / Ranger Pickup / TransNusantara Bus)
    const isHypercar = vehicle.kind === 'hypercar';
    const isMuscle = vehicle.kind === 'muscle';
    const isSports = vehicle.kind === 'sports' || isHypercar || isMuscle;
    const isClassic = vehicle.kind === 'classic';
    const isSuv = vehicle.kind === 'suv';
    const isOffroad = vehicle.kind === 'offroad';
    const isPickup = vehicle.kind === 'pickup';
    const isBus = vehicle.kind === 'bus';
    const isFiretruck = vehicle.kind === 'firetruck';
    const isAmbulance = vehicle.kind === 'ambulance';
    const isTaxi = vehicle.kind === 'taxi';
    const isBoxTruck = vehicle.kind === 'box_truck';

    const wheelR = spec.wheelRadius;
    const halfLen = spec.length * 0.5;
    const halfW = spec.width * 0.5;
    const rearAxleX = -spec.wheelBase * 0.5; // -Z rear maps to negative shapeX
    const frontAxleX = spec.wheelBase * 0.5; // -Z front maps to positive shapeX
    const archR = wheelR + 0.085;
    const sillY = isOffroad ? wheelR * 0.88 : isFiretruck || isBoxTruck ? wheelR * 0.82 : wheelR * 0.68;

    if (isFiretruck) {
      // Mobil Pemadam Kebakaran (Fire Engine Pumper with Hose Reels, Pump Panel & Aerial Turntable Ladder)
      const cabLen = halfLen - 0.15;
      const fireCabGeo = trackGeo(
        createCarSilhouetteWithArches(
          -halfLen,
          halfLen,
          sillY,
          rearAxleX,
          frontAxleX,
          archR,
          wheelR,
          [
            [halfLen, sillY + 0.3],
            [halfLen - 0.05, sillY + 0.82],
            [halfLen - 0.16, sillY + 1.48],
            [0.72, sillY + 1.52],
            [0.64, sillY + 0.86],
            [-halfLen + 0.08, sillY + 0.86],
            [-halfLen, sillY + 0.3],
          ],
          spec.width,
          0.04,
        ),
      );
      const fireCab = new THREE.Mesh(fireCabGeo, paintMat);
      fireCab.castShadow = enableShadows;
      fireCab.receiveShadow = enableShadows;
      chassisGroup.add(fireCab);

      // Rear Fire Apparatus Equipment Module + Brushed Aluminum Roll-Up Lockers
      const bodyModule = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.98, 1.02, halfLen + 0.35)),
        paintMat,
      );
      bodyModule.position.set(0, sillY + 1.32, 0.92);
      bodyModule.castShadow = enableShadows;
      chassisGroup.add(bodyModule);

      // Panoramic Cab Windshield + Side Cab Windows
      const cabGlass = new THREE.Mesh(
        trackGeo(
          createSideProfileGeo(
            [
              [0.78, sillY + 0.92],
              [cabLen - 0.06, sillY + 0.86],
              [cabLen - 0.16, sillY + 1.44],
              [0.8, sillY + 1.44],
            ],
            spec.width * 0.92,
            0.02,
          ),
        ),
        glassMat,
      );
      chassisGroup.add(cabGlass);

      // White Reflective Safety Stripe + Aluminum Roll-Up Compartment Doors + Hose Reels
      for (const sx of [-1, 1]) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.04, 0.16, spec.length * 0.94)),
          policeWhiteMat,
        );
        stripe.position.set(sx * (halfW + 0.015), sillY + 0.62, 0);
        chassisGroup.add(stripe);

        for (const lz of [0.22, 1.35, 2.25]) {
          const locker = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.04, 0.86, 0.86)),
            alloyMat,
          );
          locker.position.set(sx * (halfW + 0.01), sillY + 1.3, lz);
          chassisGroup.add(locker);
        }

        // Side Pump Valve Gauges & Red Hose Reel
        const gaugeBoard = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.05, 0.56, 0.54)),
          carbonMat,
        );
        gaugeBoard.position.set(sx * (halfW + 0.012), sillY + 1.24, -0.32);
        chassisGroup.add(gaugeBoard);

        const hoseCoil = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.18, 0.06, 8, 16)),
          amberMat,
        );
        hoseCoil.rotation.y = Math.PI * 0.5;
        hoseCoil.position.set(sx * (halfW + 0.03), sillY + 1.25, 0.22);
        chassisGroup.add(hoseCoil);
      }

      // Chrome Front Bumper & Pump Intake
      const fBumper = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 1.05, 0.26, 0.22)),
        chromeMat,
      );
      fBumper.position.set(0, sillY + 0.22, -halfLen - 0.08);
      const rStep = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 1.02, 0.16, 0.22)),
        alloyMat,
      );
      rStep.position.set(0, sillY + 0.18, halfLen + 0.08);
      chassisGroup.add(fBumper, rStep);

      // Turntable + Chrome Hydraulic Aerial Extension Ladder + Roof Water Monitor Cannon
      const turntable = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.56, 0.64, 0.16, 16)),
        trimMat,
      );
      turntable.position.set(0, sillY + 1.9, 1.75);
      chassisGroup.add(turntable);

      const ladderGroup = new THREE.Group();
      ladderGroup.position.set(0, sillY + 2.04, 1.75);
      ladderGroup.rotation.x = 0.07; // slight upward stow angle, max height ~2.55m (fits 3.6m basement!)
      const ladderLen = 4.35;
      for (const rx of [-0.34, 0.34]) {
        const rail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.07, 0.16, ladderLen)),
          alloyMat,
        );
        rail.position.set(rx, 0.08, -ladderLen * 0.42);
        ladderGroup.add(rail);
      }
      const rungGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8));
      for (let ri = 0; ri < 11; ri++) {
        const rung = new THREE.Mesh(rungGeo, chromeMat);
        rung.rotation.z = Math.PI * 0.5;
        rung.position.set(0, 0.08, 0.15 - ri * 0.39);
        ladderGroup.add(rung);
      }
      chassisGroup.add(ladderGroup);

      // Deck Gun Water Monitor Cannon on Front Roof
      const cannonBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.24, 10)),
        chromeMat,
      );
      cannonBase.position.set(0, sillY + 1.94, 0.15);
      const cannonBarrel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.46, 10)),
        caliperMat,
      );
      cannonBarrel.rotation.x = Math.PI * 0.42;
      cannonBarrel.position.set(0, sillY + 2.08, -0.02);
      chassisGroup.add(cannonBase, cannonBarrel);

      // Emergency Fire Engine Roof Lightbar (Red / White / Red)
      policeRedMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xff1e1e,
          emissiveIntensity: 0.75,
          roughness: 0.14,
        }),
      );
      policeBlueMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          emissive: 0xffffff,
          emissiveIntensity: 0.65,
          roughness: 0.14,
        }),
      );
      const barTray = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.56, 0.06, 0.24)),
        trimMat,
      );
      barTray.position.set(0, sillY + 1.56, -1.78);
      const lPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.14, 0.22)), policeRedMat);
      lPod.position.set(-0.48, sillY + 1.63, -1.78);
      const rPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.14, 0.22)), policeRedMat);
      rPod.position.set(0.48, sillY + 1.63, -1.78);
      const cPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.14, 0.22)), policeBlueMat);
      cPod.position.set(0, sillY + 1.63, -1.78);
      chassisGroup.add(barTray, lPod, rPod, cPod);

      const steerGroup = new THREE.Group();
      steerGroup.position.set(spec.seatOffsetX, sillY + 0.96, -1.76);
      steerGroup.rotation.x = -0.35;
      steerGroup.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.024, 8, 16)), trimMat));
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;
    } else if (isAmbulance) {
      // Unit Ambulans EMS (Streamlined Front Cab + Tall Medical Patient Box + Red Cross Emblems + Lightbar)
      const ambLowerGeo = trackGeo(
        createCarSilhouetteWithArches(
          -halfLen,
          halfLen,
          sillY,
          rearAxleX,
          frontAxleX,
          archR,
          wheelR,
          [
            [halfLen, sillY + 0.24],
            [halfLen - 0.08, sillY + 0.7],
            [frontAxleX - 0.18, sillY + 0.84],
            [0.62, sillY + 0.92],
            [0.54, sillY + 1.72],
            [-halfLen + 0.06, sillY + 1.72],
            [-halfLen, sillY + 0.28],
          ],
          spec.width,
          0.04,
        ),
      );
      const ambBody = new THREE.Mesh(ambLowerGeo, paintMat);
      ambBody.castShadow = enableShadows;
      ambBody.receiveShadow = enableShadows;
      chassisGroup.add(ambBody);

      const cabGlass = new THREE.Mesh(
        trackGeo(
          createSideProfileGeo(
            [
              [0.64, sillY + 0.84],
              [frontAxleX - 0.18, sillY + 0.8],
              [frontAxleX - 0.56, sillY + 1.5],
              [0.62, sillY + 1.5],
            ],
            spec.width * 0.88,
            0.02,
          ),
        ),
        glassMat,
      );
      const cabRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.88, 0.1, 1.0)),
        paintMat,
      );
      cabRoof.position.set(0, sillY + 1.54, -1.16);
      chassisGroup.add(cabGlass, cabRoof);

      // Crimson EMS Stripe + 3D Medical Crosses on Sides & Rear
      const emsRedMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.2 }),
      );
      for (const sx of [-1, 1]) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.03, 0.16, spec.length * 0.92)),
          emsRedMat,
        );
        stripe.position.set(sx * (halfW + 0.01), sillY + 0.56, 0.02);
        const crossV = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.035, 0.44, 0.14)),
          emsRedMat,
        );
        crossV.position.set(sx * (halfW + 0.012), sillY + 1.22, 0.82);
        const crossH = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.035, 0.14, 0.44)),
          emsRedMat,
        );
        crossH.position.set(sx * (halfW + 0.012), sillY + 1.22, 0.82);
        chassisGroup.add(stripe, crossV, crossH);
      }

      // Rear Double Doors Seam + Rear Medical Cross + Roof Strobe Bar
      const doorSeam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.03, 1.22, 0.03)),
        trimMat,
      );
      doorSeam.position.set(0, sillY + 1.05, halfLen + 0.008);
      chassisGroup.add(doorSeam);

      policeRedMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xff2424,
          emissiveIntensity: 0.7,
          roughness: 0.14,
        }),
      );
      policeBlueMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x3b82f6,
          emissive: 0x3b82f6,
          emissiveIntensity: 0.7,
          roughness: 0.14,
        }),
      );
      const fRed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.2)), policeRedMat);
      fRed.position.set(-0.38, sillY + 1.78, -0.52);
      const fBlue = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.2)), policeBlueMat);
      fBlue.position.set(0.38, sillY + 1.78, -0.52);
      const rBeacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.1, 0.16)), policeRedMat);
      rBeacon.position.set(0, sillY + 1.78, halfLen - 0.16);
      chassisGroup.add(fRed, fBlue, rBeacon);

      const steerGroup = new THREE.Group();
      steerGroup.position.set(spec.seatOffsetX, sillY + 0.84, -1.06);
      steerGroup.rotation.x = -0.4;
      steerGroup.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.02, 8, 16)), trimMat));
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;
    } else if (isBoxTruck) {
      // Cabover Cargo Box Truck (Cab + Aerodynamic Roof Fairing + Ribbed White/Alloy Freight Box + Fuel Tanks)
      const truckCabGeo = trackGeo(
        createCarSilhouetteWithArches(
          -halfLen,
          halfLen,
          sillY,
          rearAxleX,
          frontAxleX,
          archR,
          wheelR,
          [
            [halfLen, sillY + 0.28],
            [halfLen - 0.04, sillY + 0.84],
            [halfLen - 0.18, sillY + 1.48],
            [0.85, sillY + 1.52],
            [0.8, sillY + 0.56],
            [-halfLen + 0.04, sillY + 0.56],
            [-halfLen, sillY + 0.24],
          ],
          spec.width * 0.96,
          0.04,
        ),
      );
      const cabMesh = new THREE.Mesh(truckCabGeo, paintMat);
      cabMesh.castShadow = enableShadows;
      cabMesh.receiveShadow = enableShadows;
      chassisGroup.add(cabMesh);

      const cabGlass = new THREE.Mesh(
        trackGeo(
          createSideProfileGeo(
            [
              [0.92, sillY + 0.86],
              [halfLen - 0.05, sillY + 0.84],
              [halfLen - 0.16, sillY + 1.42],
              [0.92, sillY + 1.42],
            ],
            spec.width * 0.9,
            0.02,
          ),
        ),
        glassMat,
      );
      const aeroFairing = new THREE.Mesh(
        trackGeo(
          createSideProfileGeo(
            [
              [0.82, sillY + 1.5],
              [1.7, sillY + 1.5],
              [0.82, sillY + 2.08],
            ],
            spec.width * 0.84,
            0.03,
          ),
        ),
        paintMat,
      );
      chassisGroup.add(cabGlass, aeroFairing);

      // Insulated Aluminum Cargo Box (height stays <= 2.75m total for B1-B3 ramps!)
      const cargoBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 1.02, 1.56, spec.length * 0.65)),
        policeWhiteMat,
      );
      cargoBox.position.set(0, sillY + 1.32, 0.96);
      cargoBox.castShadow = enableShadows;
      cargoBox.receiveShadow = enableShadows;
      chassisGroup.add(cargoBox);

      // Aluminum Vertical Framing Ribs + Side Underrun Fuel Tanks
      for (const rz of [-0.65, 0.35, 1.35, 2.35]) {
        for (const rx of [-halfW - 0.015, halfW + 0.015]) {
          const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 1.54, 0.07)), alloyMat);
          rib.position.set(rx, sillY + 1.32, rz);
          chassisGroup.add(rib);
        }
      }
      for (const tx of [-halfW * 0.78, halfW * 0.78]) {
        const tank = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.92, 12)),
          alloyMat,
        );
        tank.rotation.x = Math.PI * 0.5;
        tank.position.set(tx, sillY + 0.24, 0.05);
        chassisGroup.add(tank);
      }

      const steerGroup = new THREE.Group();
      steerGroup.position.set(spec.seatOffsetX, sillY + 0.94, -1.68);
      steerGroup.rotation.x = -0.32;
      steerGroup.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.024, 8, 16)), trimMat));
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;
    } else if (isBus) {
      // TransNusantara Panoramic Intercity Coach facing -Z
      const upperProfile: ReadonlyArray<readonly [number, number]> = [
        [halfLen, sillY + 0.24],
        [halfLen - 0.04, sillY + 1.15],
        [-halfLen + 0.08, sillY + 1.15],
        [-halfLen, sillY + 0.28],
      ];
      const busLowerGeo = trackGeo(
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
          0.05,
        ),
      );
      const busLower = new THREE.Mesh(busLowerGeo, paintMat);
      busLower.castShadow = enableShadows;
      busLower.receiveShadow = enableShadows;
      chassisGroup.add(busLower);

      const busGlassGeo = trackGeo(
        createSideProfileGeo(
          [
            [-halfLen + 0.14, sillY + 1.12],
            [halfLen - 0.06, sillY + 1.12],
            [halfLen - 0.28, sillY + 2.38],
            [-halfLen + 0.12, sillY + 2.38],
          ],
          spec.width * 0.95,
          0.03,
        ),
      );
      chassisGroup.add(new THREE.Mesh(busGlassGeo, glassMat));

      // Painted Roof Cap, Side Window Pillars & Twin Roof HVAC Pods
      const roofCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spec.width * 0.96, 0.18, spec.length - 0.24)),
        paintMat,
      );
      roofCap.position.set(0, sillY + 2.44, 0.06);
      roofCap.castShadow = enableShadows;
      chassisGroup.add(roofCap);

      for (const pz of [-2.4, -0.9, 0.6, 2.1]) {
        for (const px of [-halfW + 0.03, halfW - 0.03]) {
          const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.24, 0.16)), trimMat);
          pillar.position.set(px, sillY + 1.74, pz);
          chassisGroup.add(pillar);
        }
      }

      for (const az of [-1.4, 1.3]) {
        const acPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.28, 1.56)), policeWhiteMat);
        acPod.position.set(0, sillY + 2.64, az);
        chassisGroup.add(acPod);
      }

      // LED Route Signboard ("TRANS NUSANTARA")
      let busSignMat: THREE.MeshStandardMaterial = amberMat;
      if (typeof document !== 'undefined') {
        const bCanvas = document.createElement('canvas');
        bCanvas.width = 256;
        bCanvas.height = 64;
        const bCtx = bCanvas.getContext('2d');
        if (bCtx) {
          bCtx.fillStyle = '#090d16';
          bCtx.fillRect(0, 0, 256, 64);
          bCtx.fillStyle = '#fbbf24';
          bCtx.font = 'bold 24px Inter, system-ui, sans-serif';
          bCtx.textAlign = 'center';
          bCtx.textBaseline = 'middle';
          bCtx.fillText('TRANS NUSANTARA', 128, 33);
        }
        const bTex = trackTex(new THREE.CanvasTexture(bCanvas));
        busSignMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: bTex,
            emissive: 0xfde68a,
            emissiveMap: bTex,
            emissiveIntensity: 0.92,
            roughness: 0.28,
          }),
        );
      }
      const routeSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.54, 0.28, 0.06)), busSignMat);
      routeSign.position.set(0, sillY + 2.26, -halfLen + 0.14);
      chassisGroup.add(routeSign);

      // Coach Driver Steering Wheel + Clearance Lights
      const busSteer = new THREE.Group();
      busSteer.position.set(spec.seatOffsetX, sillY + 1.32, -halfLen + 0.62);
      busSteer.rotation.x = -0.36;
      busSteer.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.025, 8, 16)), trimMat));
      chassisGroup.add(busSteer);
      steeringWheel = busSteer;

      for (const cx of [-0.55, 0, 0.55]) {
        const mk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.05, 0.06)), amberMat);
        mk.position.set(cx, sillY + 2.48, -halfLen + 0.1);
        chassisGroup.add(mk);
      }
    } else if (isClassic) {
      // 1967 Heritage Open-Top Convertible Roadster facing -Z
      const upperProfile: ReadonlyArray<readonly [number, number]> = [
        [halfLen, sillY + 0.22],
        [halfLen - 0.1, sillY + 0.56],
        [frontAxleX - 0.22, sillY + 0.62],
        [frontAxleX - 0.54, sillY + 0.42], // Open cockpit beltline dip
        [-rearAxleX * -0.5 + 0.2, sillY + 0.42],
        [-halfLen + 0.24, sillY + 0.62],
        [-halfLen + 0.05, sillY + 0.6],
        [-halfLen, sillY + 0.3],
      ];
      const roadsterGeo = trackGeo(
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
          0.05,
        ),
      );
      const roadsterBody = new THREE.Mesh(roadsterGeo, paintMat);
      roadsterBody.castShadow = enableShadows;
      roadsterBody.receiveShadow = enableShadows;
      chassisGroup.add(roadsterBody);

      // Open Cockpit Interior Tub & Quilted Tan Leather Bucket Seats
      const tubFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.12, 1.35)), interiorMat);
      tubFloor.position.set(0, sillY + 0.26, 0.15);
      chassisGroup.add(tubFloor);
      for (const sx of [-0.38, 0.38]) {
        const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.18, 0.52)), leatherMat);
        cushion.position.set(sx, sillY + 0.38, 0.2);
        const backrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.46, 0.14)), leatherMat);
        backrest.position.set(sx, sillY + 0.62, 0.44);
        backrest.rotation.x = 0.16;
        chassisGroup.add(cushion, backrest);
      }

      // Chrome-Framed Raked Windshield
      const windGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.42, 0.05)), glassMat);
      windGlass.position.set(0, sillY + 0.78, -0.58);
      windGlass.rotation.x = -0.45;
      const chromeTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.58, 0.05, 0.07)), chromeMat);
      chromeTop.position.set(0, sillY + 0.96, -0.48);
      chassisGroup.add(windGlass, chromeTop);

      // Vintage Wood/Chrome Steering Wheel
      const steerGroup = new THREE.Group();
      steerGroup.position.set(spec.seatOffsetX, sillY + 0.68, -0.32);
      steerGroup.rotation.x = -0.38;
      steerGroup.add(
        new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.022, 8, 16)), bronzeMat),
        new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.025, 0.02)), chromeMat),
      );
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;

      // Chrome Bumpers Front & Rear + Center Racing Stripes
      const fBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width * 1.04, 0.13, 0.18)), chromeMat);
      fBumper.position.set(0, sillY + 0.18, -halfLen - 0.03);
      const rBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width * 1.04, 0.13, 0.18)), chromeMat);
      rBumper.position.set(0, sillY + 0.18, halfLen + 0.03);
      chassisGroup.add(fBumper, rBumper);
    } else if (isPickup || isOffroad) {
      // Sculpted Crew-Cab Pickup OR Garuda 4x4 Lifted Off-Road Rig
      const upperProfile: ReadonlyArray<readonly [number, number]> = isOffroad
        ? [
            [halfLen, sillY + 0.28],
            [halfLen - 0.08, sillY + 0.68],
            [frontAxleX - 0.18, sillY + 0.78],
            [-0.78, sillY + 0.8],
            [-1.12, sillY + 0.64],
            [-halfLen + 0.06, sillY + 0.64],
            [-halfLen, sillY + 0.28],
          ]
        : [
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

      if (isOffroad) {
        // Lifted Suspension Coilovers inside wheel wells + Winch Bullbar + Roof Expedition Rack + LED Bar + Rear Spare Tire
        for (const wz of [frontAxleX * -1, rearAxleX * -1]) {
          for (const wx of [-halfW * 0.72, halfW * 0.72]) {
            const spring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 8)), bronzeMat);
            spring.position.set(wx, wheelR + 0.18, wz);
            chassisGroup.add(spring);
          }
        }
        const winchBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width * 0.92, 0.24, 0.24)), carbonMat);
        winchBar.position.set(0, sillY + 0.26, -halfLen - 0.08);
        const skidPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width * 0.64, 0.2, 0.28)), alloyMat);
        skidPlate.position.set(0, sillY + 0.08, -halfLen - 0.02);
        skidPlate.rotation.x = 0.3;
        chassisGroup.add(winchBar, skidPlate);

        const cabGlassGeo = trackGeo(
          createSideProfileGeo(
            [
              [-0.86, sillY + 0.76],
              [frontAxleX - 0.22, sillY + 0.74],
              [frontAxleX - 0.58, sillY + 1.38],
              [-0.78, sillY + 1.38],
            ],
            spec.width * 0.87,
            0.025,
          ),
        );
        chassisGroup.add(new THREE.Mesh(cabGlassGeo, glassMat));

        const roofCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width * 0.84, 0.09, 1.54)), paintMat);
        roofCap.position.set(0, sillY + 1.4, -0.04);
        const roofRack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spec.width * 0.8, 0.08, 1.65)), carbonMat);
        roofRack.position.set(0, sillY + 1.48, -0.04);
        const ledBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.11, 0.12)), headLightMat);
        ledBar.position.set(0, sillY + 1.54, -0.78);
        chassisGroup.add(roofCap, roofRack, ledBar);

        // Air Snorkel on Passenger A-Pillar
        const snorkel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 0.78, 8)), carbonMat);
        snorkel.position.set(halfW - 0.02, sillY + 1.08, -0.74);
        chassisGroup.add(snorkel);

        // Full-Size Rear Gate Spare Tire
        const spare = buildDetailedWheel(wheelR * 0.92, 0.24, 1);
        spare.rotation.y = Math.PI * 0.5;
        spare.position.set(0, sillY + 0.58, halfLen + 0.14);
        chassisGroup.add(spare);
      } else {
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
      }

      const steerGroup = new THREE.Group();
      steerGroup.position.set(-0.4, sillY + 0.88, -0.68);
      steerGroup.rotation.x = -0.45;
      steerGroup.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.02, 8, 16)), trimMat));
      chassisGroup.add(steerGroup);
      steeringWheel = steerGroup;
    } else {
      // Sculpted Sedan / Police / SUV / Sports GT / Valkyrie Hypercar Lower Beltline Silhouette
      const upperProfile: ReadonlyArray<readonly [number, number]> = isHypercar
        ? [
            [halfLen, sillY + 0.1],
            [halfLen - 0.18, sillY + 0.33], // Razor wedge nose
            [frontAxleX - 0.18, sillY + 0.46],
            [-0.36, sillY + 0.5],
            [-halfLen + 0.06, sillY + 0.56], // High rear haunch
            [-halfLen, sillY + 0.26],
          ]
        : isSports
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

      // Sports & Hypercar Aero Package: Splitter, Racing Stripes, Engine Louvers, Side Intake Blades, Active GT Wing, Diffuser
      if (isSports) {
        const frontSplitter = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width * 1.04, 0.06, 0.36)),
          carbonMat,
        );
        frontSplitter.position.set(0, sillY - 0.01, -halfLen + 0.04);
        chassisGroup.add(frontSplitter);

        if (isHypercar) {
          // Aero Dive-Plane Canards + Shark Fin Spine + Exposed Gold-Shielded V12 Engine Bay
          for (const cx of [-halfW - 0.02, halfW + 0.02]) {
            const canard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.32)), carbonMat);
            canard.position.set(cx, sillY + 0.18, -halfLen + 0.24);
            canard.rotation.z = cx < 0 ? -0.25 : 0.25;
            chassisGroup.add(canard);
          }
          const roofFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.24, 0.92)), carbonMat);
          roofFin.position.set(0, sillY + 1.05, 0.56);
          const v12Manifold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.14, 0.88)), bronzeMat);
          v12Manifold.position.set(0, sillY + 0.54, 1.08);
          const engineWindow = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.92, 0.04, 1.05)),
            trackMat(
              new THREE.MeshPhysicalMaterial({
                color: 0xa5f3fc,
                transparent: true,
                opacity: 0.38,
                roughness: 0.08,
                clearcoat: 0.95,
              }),
            ),
          );
          engineWindow.position.set(0, sillY + 0.66, 1.08);
          engineWindow.rotation.x = 0.14;
          chassisGroup.add(roofFin, v12Manifold, engineWindow);
        }

        // Carbon side-intake scoops ahead of rear fenders
        for (const ix of [-halfW + 0.02, halfW - 0.02]) {
          const intake = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.42)),
            carbonMat,
          );
          intake.position.set(ix, sillY + 0.32, 0.56);
          chassisGroup.add(intake);
        }

        if (!isHypercar) {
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
        }

        for (const sx of [-0.14, 0.14]) {
          const hoodStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.96)),
            isHypercar ? carbonMat : policeWhiteMat,
          );
          hoodStripe.position.set(sx, sillY + 0.46, -1.62);
          hoodStripe.rotation.x = 0.15;

          const roofStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.62)),
            isHypercar ? carbonMat : policeWhiteMat,
          );
          roofStripe.position.set(sx, sillY + 1.025, -0.14);

          const deckStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.48)),
            isHypercar ? carbonMat : policeWhiteMat,
          );
          deckStripe.position.set(sx, sillY + 0.605, 1.94);

          const rearFasciaStripe = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.14, 0.26, 0.035)),
            isHypercar ? carbonMat : policeWhiteMat,
          );
          rearFasciaStripe.position.set(sx, sillY + 0.43, halfLen + 0.045);

          chassisGroup.add(hoodStripe, roofStripe, deckStripe, rearFasciaStripe);
        }

        const wingPivot = new THREE.Group();
        wingPivot.position.set(0, sillY + 0.84, halfLen - 0.18);
        chassisGroup.add(wingPivot);
        if (isHypercar) activeWing = wingPivot;

        const spoilerBlade = new THREE.Mesh(
          trackGeo(
            createSideProfileGeo(
              [
                [-0.22, 0.0],
                [0.16, -0.02],
                [0.18, 0.04],
                [-0.2, 0.07],
              ],
              spec.width * (isHypercar ? 1.04 : 0.98),
              0.015,
            ),
          ),
          carbonMat,
        );
        wingPivot.add(spoilerBlade);

        for (const sx of [-0.52, 0.52]) {
          const strut = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.05, 0.3, 0.16)),
            carbonMat,
          );
          strut.position.set(sx, sillY + 0.68, halfLen - 0.2);
          const endPlate = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.03, 0.18, 0.44)),
            paintMat,
          );
          endPlate.position.set(sx * (isHypercar ? 1.94 : 1.84), 0.02, 0);
          chassisGroup.add(strut);
          wingPivot.add(endPlate);
        }

        const diffuser = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spec.width * 0.86, 0.18, 0.28)),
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

      // Metro Yellow Taxi Signboard & Checkered Door Livery
      if (isTaxi) {
        const taxiBase = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.56, 0.05, 0.22)),
          carbonMat,
        );
        taxiBase.position.set(0, sillY + 1.13, -0.08);
        const taxiSign = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.5, 0.16, 0.18)),
          amberMat,
        );
        taxiSign.position.set(0, sillY + 1.22, -0.08);
        chassisGroup.add(taxiBase, taxiSign);

        for (const sx of [-halfW - 0.01, halfW + 0.01]) {
          for (let ci = 0; ci < 8; ci++) {
            const tile = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(0.025, 0.085, 0.14)),
              ci % 2 === 0 ? carbonMat : policeWhiteMat,
            );
            tile.position.set(sx, sillY + 0.36 + (ci % 2) * 0.085, -0.58 + ci * 0.17);
            chassisGroup.add(tile);
          }
        }
      }

      // Mustang V8 Muscle Chrome Supercharger Blower & Hood Scoop
      if (isMuscle) {
        const blowerBlock = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.42, 0.18, 0.54)),
          chromeMat,
        );
        blowerBlock.position.set(0, sillY + 0.58, -1.26);
        const scoop = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.36, 0.11, 0.22)),
          caliperMat,
        );
        scoop.position.set(0, sillY + 0.7, -1.32);
        chassisGroup.add(blowerBlock, scoop);
      }
    }

    // Shared 4-Wheel Exterior Details: Side Skirts, Fender Flare Lips, Wing Mirrors, Grille, LEDs, Exhausts
    const beltY = isSports
      ? sillY + 0.4
      : isClassic
        ? sillY + 0.44
        : isBus
          ? sillY + 0.72
          : isFiretruck || isAmbulance || isBoxTruck
            ? sillY + 0.68
            : isSuv || isOffroad
              ? sillY + 0.66
              : isPickup
                ? sillY + 0.62
                : sillY + 0.52;
    for (const sx of [-1, 1]) {
      if (!isBus && !isFiretruck && !isBoxTruck) {
        // Side Skirt Trim
        const skirt = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.08, 0.1, spec.wheelBase - archR * 2.05)),
          isClassic ? chromeMat : carbonMat,
        );
        skirt.position.set(sx * (halfW - 0.02), sillY + 0.04, 0);
        chassisGroup.add(skirt);
      }

      // Wing Mirror Pod
      const isCabOver = isBus || isFiretruck || isBoxTruck;
      const mirror = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.16, isCabOver ? 0.3 : 0.09, isCabOver ? 0.14 : 0.12)),
        isClassic ? chromeMat : isCabOver ? trimMat : paintMat,
      );
      mirror.position.set(
        sx * (halfW + 0.07),
        isCabOver ? sillY + 1.38 : beltY + 0.06,
        isCabOver ? -halfLen + 0.24 : -0.68,
      );
      chassisGroup.add(mirror);

      // Wheel Arch Flare Trim
      const archGeo = trackGeo(
        new THREE.TorusGeometry(archR + 0.015, 0.038, 6, 14, Math.PI),
      );
      for (const wz of [-spec.wheelBase * 0.5, spec.wheelBase * 0.5]) {
        const arch = new THREE.Mesh(archGeo, isSuv || isPickup || isOffroad || isCabOver || isAmbulance ? trimMat : paintMat);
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
      trackGeo(new THREE.BoxGeometry(spec.width * 0.48, isSuv || isPickup || isOffroad ? 0.28 : 0.18, 0.06)),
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
        trackGeo(new THREE.BoxGeometry(spec.width * 0.84, 0.04, 0.05)),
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
    const wheelW = isSports ? 0.28 : isOffroad || isBus ? 0.31 : 0.25;

    for (const wx of [-trackHalf, trackHalf]) {
      const sideSign = wx < 0 ? -1 : 1;
      const pivot = new THREE.Group();
      pivot.position.set(wx, wheelR, frontZ);
      root.add(pivot);
      frontSteerPivots.push(pivot);

      const fw = buildDetailedWheel(wheelR, wheelW, sideSign, isClassic);
      pivot.add(fw);
      pivot.add(buildCaliper(wheelR, wheelW, sideSign));
      wheels.push(fw);

      const rw = buildDetailedWheel(wheelR, wheelW + 0.02, sideSign, isClassic);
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

  // (Military helicopter rig is built inside the main helicopter branch above)

  // Visible Seated NPC / Police Driver (or Pilot inside Helicopter cockpit)
  if (spec.domain !== 'water' && spec.domain !== 'submersible') {
    const npcDriver = new THREE.Group();
    const isMoto = Boolean(spec.isMotorcycle);
    npcDriver.position.set(
      spec.seatOffsetX,
      spec.seatOffsetY + (isMoto ? 0.04 : 0.08),
      spec.seatOffsetZ,
    );

    // Deterministic civilian outfit palette or uniformed police officer
    let hash = 0;
    for (let i = 0; i < vehicle.id.length; i++) {
      hash = (hash * 31 + vehicle.id.charCodeAt(i)) >>> 0;
    }
    const skinTones = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524];
    const shirtColors = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xe2e8f0];
    const hairColors = [0x1c1917, 0x451a03, 0x78350f, 0x334155];

    const skinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: skinTones[hash % skinTones.length],
        roughness: 0.6,
      }),
    );
    const shirtMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: vehicle.isPolice ? 0x1e3a8a : shirtColors[hash % shirtColors.length],
        roughness: 0.65,
      }),
    );
    const hairMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: vehicle.isPolice ? 0x0f172a : hairColors[hash % hairColors.length],
        roughness: 0.72,
      }),
    );

    const torsoMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.44, 0.22)),
      shirtMat,
    );
    torsoMesh.position.set(0, 0.24, 0);
    torsoMesh.rotation.x = isMoto ? 0.22 : -0.06;
    npcDriver.add(torsoMesh);

    const headMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.145, 12, 10)),
      skinMat,
    );
    headMesh.position.set(0, 0.58, isMoto ? -0.06 : 0.01);
    npcDriver.add(headMesh);

    if (vehicle.isPolice) {
      const capCrown = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.155, 0.145, 0.09, 12)),
        hairMat,
      );
      capCrown.position.set(0, 0.69, 0.01);
      const capBrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.24, 0.025, 0.12)),
        carbonMat,
      );
      capBrim.position.set(0, 0.65, -0.12);
      const badge = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.02)),
        amberMat,
      );
      badge.position.set(0, 0.69, -0.15);
      npcDriver.add(capCrown, capBrim, badge);
    } else if (isMoto) {
      // Protective rider helmet on motorcycles/vespas
      const helmet = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.175, 12, 10)),
        paintMat,
      );
      helmet.position.set(0, 0.6, -0.05);
      const visor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.12)),
        carbonMat,
      );
      visor.position.set(0, 0.59, -0.16);
      npcDriver.add(helmet, visor);
    } else {
      const hairCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.152, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)),
        hairMat,
      );
      hairCap.position.set(0, 0.6, 0.02);
      npcDriver.add(hairCap);
    }

    // Two sculpted arms reaching forward onto steering wheel / handlebars
    const armGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.38, 8));
    for (const ax of [-0.21, 0.21]) {
      const arm = new THREE.Mesh(armGeo, shirtMat);
      arm.position.set(ax, 0.32, -0.16);
      arm.rotation.x = Math.PI * 0.42;
      arm.rotation.z = ax < 0 ? -0.16 : 0.16;
      npcDriver.add(arm);
    }

    // Legs / thighs seated inside footwell or straddling seat
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.052, 0.34, 8));
    for (const lx of isMoto ? [-0.14, 0.14] : [-0.11, 0.11]) {
      const thigh = new THREE.Mesh(legGeo, trimMat);
      thigh.position.set(lx, 0.02, -0.14);
      thigh.rotation.x = Math.PI * 0.44;
      npcDriver.add(thigh);
    }

    npcDriver.visible =
      vehicle.occupant === 'traffic' ||
      vehicle.occupant === 'police' ||
      (vehicle.kind === 'helicopter' && vehicle.occupant === 'player');
    chassisGroup.add(npcDriver);
    driverGroup = npcDriver;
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
    activeWing,
    driverGroup,
    mainRotor,
    tailRotor,
    heliStrobeMat,
    propellers,
    turretGroup,
    afterburnerMat,
    gearGroup,
    horseLegs,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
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

  // Pitch (land squat/brake dive, submarine climb/dive, helicopter/plane pitch) + body roll
  rig.chassisGroup.rotation.order = 'YXZ';
  rig.chassisGroup.rotation.x = vehicle.pitch ?? 0;
  rig.chassisGroup.rotation.z = vehicle.leanAngle;

  // Visible NPC driver for traffic & police vehicles; hidden when empty (or show pilot in aircraft)
  if (rig.driverGroup) {
    const isAirVehicle =
      vehicle.kind === 'helicopter' ||
      vehicle.kind === 'prop_plane' ||
      vehicle.kind === 'fighter_jet';
    rig.driverGroup.visible =
      vehicle.kind !== 'military_tank' &&
      (vehicle.occupant === 'traffic' ||
        vehicle.occupant === 'police' ||
        (isAirVehicle && vehicle.occupant === 'player'));
    if (rig.driverGroup.visible) {
      rig.driverGroup.rotation.z = vehicle.steerAngle * 0.12;
    }
  }

  // Helicopter main & tail rotors + anti-collision beacon strobe
  if (rig.mainRotor) {
    rig.mainRotor.rotation.y = vehicle.rotorSpin ?? 0;
  }
  if (rig.tailRotor) {
    rig.tailRotor.rotation.x = (vehicle.rotorSpin ?? 0) * 2.4;
  }
  if (rig.propellers) {
    for (let i = 0; i < rig.propellers.length; i++) {
      rig.propellers[i].rotation.z = vehicle.rotorSpin ?? 0;
    }
  }
  if (rig.turretGroup) {
    rig.turretGroup.rotation.y = vehicle.steerAngle * 0.65;
  }
  if (rig.afterburnerMat) {
    const thrust = Math.max(0, Math.min(1, vehicle.speed / 45));
    rig.afterburnerMat.emissiveIntensity =
      vehicle.occupant === 'player' ? 0.9 + thrust * 3.8 : 0.25;
  }
  if (rig.gearGroup) {
    rig.gearGroup.visible = !vehicle.airborne;
  }
  if (rig.heliStrobeMat) {
    const strobeOn = Math.sin((vehicle.rotorSpin ?? 0) * 0.45 + performance.now() * 0.008) > 0.35;
    rig.heliStrobeMat.emissiveIntensity = strobeOn ? 3.2 : 0.35;
  }

  // Subtle chassis suspension micro-vibration when moving at speed
  const absSpeed = Math.abs(vehicle.speed);
  if (
    absSpeed > 1.5 &&
    vehicle.kind !== 'submarine' &&
    vehicle.kind !== 'helicopter' &&
    vehicle.kind !== 'prop_plane' &&
    vehicle.kind !== 'fighter_jet'
  ) {
    rig.chassisGroup.position.y = Math.sin(vehicle.wheelSpin * 0.65) * 0.008;
  } else {
    rig.chassisGroup.position.y = 0;
  }

  // Front steering pivots (or motorcycle fork / rudder / outboard / jet nosegear steering)
  for (let i = 0; i < rig.frontSteerPivots.length; i++) {
    rig.frontSteerPivots[i].rotation.y = vehicle.steerAngle;
  }

  // Interior steering wheel / boat helm rotation
  if (rig.steeringWheel) {
    rig.steeringWheel.rotation.z = vehicle.steerAngle * 2.15;
  }

  // Active Hypercar Aero Wing: dips low at high speed and flares up under braking
  if (rig.activeWing) {
    rig.activeWing.rotation.x = vehicle.isBraking ? -0.34 : absSpeed > 18 ? 0.1 : -0.04;
  }

  // Submarine periscope slow sweep when active
  if (rig.periscopeGroup) {
    rig.periscopeGroup.rotation.y = Math.sin(vehicle.wheelSpin * 0.045) * 0.65;
  }

  // Wheel / propeller / impeller rolling rotation
  const isProp =
    vehicle.kind === 'jetski' ||
    vehicle.kind === 'speedboat' ||
    vehicle.kind === 'submarine' ||
    vehicle.kind === 'yacht';
  for (let i = 0; i < rig.wheels.length; i++) {
    if (isProp) {
      rig.wheels[i].rotation.z = vehicle.wheelSpin;
    } else {
      rig.wheels[i].rotation.x = vehicle.wheelSpin;
    }
  }

  // Animated horse legs trotting in cadence with carriage travel
  if (rig.horseLegs && rig.horseLegs.length === 4) {
    const strideAmp = Math.min(0.55, absSpeed * 0.045);
    const gait = vehicle.wheelSpin * 1.35;
    rig.horseLegs[0].rotation.x = Math.sin(gait) * strideAmp;
    rig.horseLegs[1].rotation.x = -Math.sin(gait) * strideAmp;
    rig.horseLegs[2].rotation.x = -Math.sin(gait) * strideAmp;
    rig.horseLegs[3].rotation.x = Math.sin(gait) * strideAmp;
  }

  // Headlights, Brake Taillights & Reverse Lamps
  rig.headLightMat.emissiveIntensity = isNightOrDusk ? 2.1 : 0.48;
  rig.tailLightMat.emissiveIntensity = vehicle.isBraking ? 2.45 : isNightOrDusk ? 1.05 : 0.34;
  if (rig.reverseLightMat) {
    rig.reverseLightMat.emissiveIntensity = vehicle.speed < -0.25 ? 2.0 : 0.14;
  }

  // Police & Emergency (Fire Truck / Ambulance) strobe lightbar
  if (rig.policeRedMat && rig.policeBlueMat) {
    const isEmergency = vehicle.kind === 'firetruck' || vehicle.kind === 'ambulance';
    if ((vehicle.isPolice && wantedLevel > 0) || (isEmergency && vehicle.occupant !== 'none')) {
      const phase = Math.sin(vehicle.sirenPhase || performance.now() * 0.012);
      rig.policeRedMat.emissiveIntensity = phase > 0 ? 3.4 : 0.35;
      rig.policeBlueMat.emissiveIntensity = phase <= 0 ? 3.4 : 0.35;
    } else {
      rig.policeRedMat.emissiveIntensity = isEmergency ? 0.65 : 0.25;
      rig.policeBlueMat.emissiveIntensity = isEmergency ? 0.55 : 0.25;
    }
  }
}
