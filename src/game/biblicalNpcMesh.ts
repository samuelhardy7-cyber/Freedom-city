import * as THREE from 'three';
import type { BiblicalNpcSpec } from './bibleArchive';

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

export interface AnimatedBiblicalNpcRig {
  spec: BiblicalNpcSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  propSwing?: THREE.Object3D;
  phase: number;
}

export interface BiblicalNpcMaterials {
  skin: THREE.Material;
  beardDark: THREE.Material;
  beardGrey: THREE.Material;
  linenWhite: THREE.Material;
  royalBlue: THREE.Material;
  indigo: THREE.Material;
  crimson: THREE.Material;
  saffron: THREE.Material;
  emerald: THREE.Material;
  gold: THREE.Material;
  bronze: THREE.Material;
  leather: THREE.Material;
  wood: THREE.Material;
  parchment: THREE.Material;
  shadowDisc: THREE.Material;
}

export function createBiblicalNpcMaterials(trackMat: TrackMatFn): BiblicalNpcMaterials {
  return {
    skin: trackMat(new THREE.MeshStandardMaterial({ color: 0xc9966b, roughness: 0.78 })),
    beardDark: trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.9 })),
    beardGrey: trackMat(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 })),
    linenWhite: trackMat(new THREE.MeshStandardMaterial({ color: 0xf4ecda, roughness: 0.85, side: THREE.DoubleSide })),
    royalBlue: trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78, side: THREE.DoubleSide })),
    indigo: trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.82, side: THREE.DoubleSide })),
    crimson: trackMat(new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.8, side: THREE.DoubleSide })),
    saffron: trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82, side: THREE.DoubleSide })),
    emerald: trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8, side: THREE.DoubleSide })),
    gold: trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0x713f12, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.65 })),
    bronze: trackMat(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.36, metalness: 0.58 })),
    leather: trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })),
    wood: trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.82 })),
    parchment: trackMat(new THREE.MeshStandardMaterial({ color: 0xede0c2, roughness: 0.9, side: THREE.DoubleSide })),
    shadowDisc: trackMat(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false })),
  };
}

function buildSculptedKinnorLyre(
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  trackGeo: TrackGeoFn,
): THREE.Group {
  const g = new THREE.Group();
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-0.18, 0);
  frameShape.quadraticCurveTo(-0.24, 0.24, -0.14, 0.44);
  frameShape.lineTo(-0.08, 0.44);
  frameShape.quadraticCurveTo(-0.14, 0.24, -0.1, 0.12);
  frameShape.lineTo(0.1, 0.12);
  frameShape.quadraticCurveTo(0.14, 0.24, 0.08, 0.44);
  frameShape.lineTo(0.14, 0.44);
  frameShape.quadraticCurveTo(0.24, 0.24, 0.18, 0);
  frameShape.closePath();
  const body = new THREE.Mesh(
    trackGeo(new THREE.ExtrudeGeometry(frameShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008 })),
    woodMat,
  );
  body.position.z = -0.025;
  const crossbar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8)), goldMat);
  crossbar.rotation.z = Math.PI * 0.5;
  crossbar.position.y = 0.43;
  g.add(body, crossbar);
  const strGeo = trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.32, 4));
  for (let i = -2; i <= 2; i++) {
    const str = new THREE.Mesh(strGeo, goldMat);
    str.position.set(i * 0.036, 0.27, 0.005);
    g.add(str);
  }
  return g;
}

/**
 * Builds an articulated, period-accurate ancient Biblical NPC grounded strictly at y = 0.00.
 * Zero modern clothing, zero phones/glasses — authentic woven robes, turbans, scrolls, censers & lyres.
 */
export function buildBiblicalNpcRig(
  spec: BiblicalNpcSpec,
  mats: BiblicalNpcMaterials,
  trackGeo: TrackGeoFn,
  index: number,
): AnimatedBiblicalNpcRig {
  const root = new THREE.Group();
  root.position.set(spec.x, spec.y, spec.z);
  root.rotation.y = spec.yaw;

  // Soft contact shadow disc grounded just above marble floor
  const shadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.42, 16)), mats.shadowDisc);
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.02;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const primaryRobe =
    spec.role === 'high_priest'
      ? mats.linenWhite
      : spec.role === 'priest'
        ? mats.linenWhite
        : spec.role === 'levite_guard'
          ? mats.indigo
          : spec.role === 'scribe'
            ? mats.saffron
            : mats.emerald;

  const mantleMat =
    spec.role === 'high_priest'
      ? mats.royalBlue
      : spec.role === 'priest'
        ? mats.crimson
        : spec.role === 'levite_guard'
          ? mats.linenWhite
          : spec.role === 'scribe'
            ? mats.crimson
            : mats.linenWhite;

  // Sandals grounded flush at local y = 0.00
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.52, 7));
  const sandalGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.06, 0.24));
  const buildLeg = (side: number): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.12, 0.56, 0);
    const calf = new THREE.Mesh(legGeo, mats.skin);
    calf.position.y = -0.26;
    const sandal = new THREE.Mesh(sandalGeo, mats.leather);
    sandal.position.set(0, -0.53, 0.04);
    hip.add(calf, sandal);
    return hip;
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  bodyPivot.add(legL, legR);

  // Flowing sculpted LatheGeometry pleated robe (NOT a boxy cylinder!)
  const robeProfile = [
    new THREE.Vector2(0.0, 0.12),
    new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.31, 0.55),
    new THREE.Vector2(0.24, 0.98),
    new THREE.Vector2(0.26, 1.44),
    new THREE.Vector2(0.21, 1.56),
    new THREE.Vector2(0.0, 1.58),
  ];
  const robe = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(robeProfile, 14)), primaryRobe);
  robe.receiveShadow = true;
  bodyPivot.add(robe);

  // Outer draped layer / Ephod / Sash matching Biblical role
  if (spec.role === 'high_priest') {
    const meilProfile = [
      new THREE.Vector2(0.25, 0.36),
      new THREE.Vector2(0.32, 0.36),
      new THREE.Vector2(0.27, 0.96),
      new THREE.Vector2(0.29, 1.45),
      new THREE.Vector2(0.22, 1.56),
    ];
    bodyPivot.add(new THREE.Mesh(trackGeo(new THREE.LatheGeometry(meilProfile, 14)), mats.royalBlue));

    // Golden bell & pomegranate hem ring
    const bellHem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.315, 0.025, 6, 16)), mats.gold);
    bellHem.rotation.x = Math.PI * 0.5;
    bellHem.position.y = 0.38;
    bodyPivot.add(bellHem);

    // Ornate Hoshen breastplate with 12 colored stone accents
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.24, 0.05)), mats.gold);
    plate.position.set(0, 1.28, 0.27);
    bodyPivot.add(plate);
    const gemMats = [mats.crimson, mats.royalBlue, mats.emerald, mats.saffron];
    const gemGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.048, 0.025));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const gem = new THREE.Mesh(gemGeo, gemMats[(r * 3 + c) % gemMats.length]);
        gem.position.set(-0.084 + c * 0.056, 1.22 + r * 0.06, 0.298);
        bodyPivot.add(gem);
      }
    }
  } else {
    // Draped woven sash (avnet) / sculpted curved shoulder mantle (zero boxy slabs)
    const sash = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.245, 0.042, 6, 14)), mantleMat);
    sash.rotation.x = Math.PI * 0.5;
    sash.position.y = 1.02;
    bodyPivot.add(sash);
    const mantleProfile = [
      new THREE.Vector2(0.39, 0.58),
      new THREE.Vector2(0.34, 0.95),
      new THREE.Vector2(0.29, 1.32),
      new THREE.Vector2(0.25, 1.54),
      new THREE.Vector2(0.19, 1.58),
    ];
    const mantle = new THREE.Mesh(
      trackGeo(new THREE.LatheGeometry(mantleProfile, 14, Math.PI * 0.58, Math.PI * 0.84)),
      mantleMat,
    );
    mantle.rotation.y = Math.PI * 0.0;
    bodyPivot.add(mantle);
    const mantleTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.388, 0.016, 5, 14, Math.PI * 0.84)),
      mats.gold,
    );
    mantleTrim.rotation.x = Math.PI * 0.5;
    mantleTrim.rotation.z = -Math.PI * 0.92;
    mantleTrim.position.y = 0.59;
    bodyPivot.add(mantleTrim);
    if (spec.role === 'scribe' || spec.role === 'psalmist') {
      const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.255, 0.016, 5, 14)), mats.gold);
      trim.rotation.x = Math.PI * 0.5;
      trim.position.y = 1.49;
      bodyPivot.add(trim);
    }
  }

  // Head + beard + woven linen turban (mitznefet) / tallit head covering
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.62, 0);
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 7)), mats.skin);
  neck.position.y = 0.03;
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.155, 10, 9)), mats.skin);
  head.position.y = 0.16;
  const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.055, 0.048)), mats.skin);
  nose.position.set(0, 0.16, 0.15);
  const beard = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.11, 0.2, 8)),
    spec.role === 'high_priest' || spec.role === 'scribe' ? mats.beardGrey : mats.beardDark,
  );
  beard.rotation.x = Math.PI;
  beard.position.set(0, 0.045, 0.095);
  headPivot.add(neck, head, nose, beard);

  if (spec.role === 'high_priest' || spec.role === 'priest') {
    const turban = new THREE.Mesh(
      trackGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.0, 0.0),
            new THREE.Vector2(0.175, 0.0),
            new THREE.Vector2(0.22, 0.11),
            new THREE.Vector2(0.18, 0.2),
            new THREE.Vector2(0.0, 0.24),
          ],
          12,
        ),
      ),
      mats.linenWhite,
    );
    turban.position.y = 0.22;
    headPivot.add(turban);
    if (spec.role === 'high_priest') {
      // Golden frontlet (Tzitz)
      const tzitz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.055, 0.025)), mats.gold);
      tzitz.position.set(0, 0.26, 0.182);
      headPivot.add(tzitz);
    }
  } else {
    // Draped woven headband / head cloth for Levites & Scribes
    const wrap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.175, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      spec.role === 'scribe' ? mats.linenWhite : mantleMat,
    );
    wrap.position.y = 0.19;
    const cord = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.018, 5, 12)), mats.gold);
    cord.rotation.x = Math.PI * 0.5;
    cord.position.y = 0.25;
    headPivot.add(wrap, cord);
  }
  bodyPivot.add(headPivot);

  // Articulated arms with flowing wide sleeves
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.115, 0.38, 8));
  const handGeo = trackGeo(new THREE.SphereGeometry(0.058, 7, 6));
  const buildArm = (side: number): THREE.Group => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.28, 1.46, 0);
    const sl = new THREE.Mesh(sleeveGeo, spec.role === 'high_priest' ? mats.royalBlue : primaryRobe);
    sl.position.y = -0.18;
    const hand = new THREE.Mesh(handGeo, mats.skin);
    hand.position.y = -0.4;
    sh.add(sl, hand);
    return sh;
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);
  bodyPivot.add(armL, armR);

  // Role-specific ancient Biblical handheld props
  let propSwing: THREE.Object3D | undefined;
  if (spec.role === 'high_priest') {
    const censerGrp = new THREE.Group();
    censerGrp.position.set(0, -0.4, 0.08);
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 5)), mats.gold);
    chain.position.y = -0.18;
    const bowl = new THREE.Mesh(
      trackGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0, -0.42),
            new THREE.Vector2(0.085, -0.41),
            new THREE.Vector2(0.11, -0.34),
            new THREE.Vector2(0.04, -0.28),
            new THREE.Vector2(0, -0.28),
          ],
          10,
        ),
      ),
      mats.gold,
    );
    censerGrp.add(chain, bowl);
    armR.add(censerGrp);
    armR.rotation.x = -0.58;
    propSwing = censerGrp;
  } else if (spec.role === 'priest') {
    const oilFlask = new THREE.Mesh(
      trackGeo(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.075, 0.02),
            new THREE.Vector2(0.09, 0.11),
            new THREE.Vector2(0.03, 0.19),
            new THREE.Vector2(0.045, 0.24),
          ],
          10,
        ),
      ),
      mats.bronze,
    );
    oilFlask.position.set(0, -0.44, 0.09);
    armR.add(oilFlask);
    armR.rotation.x = -0.45;
  } else if (spec.role === 'levite_guard') {
    // Ceremonial wooden staff topped with bronze lotus finial (no Roman armor!)
    const staff = new THREE.Group();
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 1.95, 7)), mats.wood);
    shaft.position.y = 0.28;
    const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), mats.gold);
    finial.position.y = 1.28;
    staff.add(shaft, finial);
    staff.position.set(0.06, -0.42, 0.14);
    armR.add(staff);
    armR.rotation.x = -0.22;
  } else if (spec.role === 'scribe') {
    // Unrolled parchment scroll held gently across both hands
    const scrollGrp = new THREE.Group();
    const sheet = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.32, 0.26)), mats.parchment);
    sheet.rotation.x = -0.65;
    for (const sx of [-0.17, 0.17]) {
      const roller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.32, 7)), mats.wood);
      roller.position.set(sx, 0, 0);
      roller.rotation.x = -0.65;
      scrollGrp.add(roller);
    }
    scrollGrp.add(sheet);
    scrollGrp.position.set(0, -0.36, 0.18);
    armL.add(scrollGrp);
    armL.rotation.x = -0.62;
    armL.rotation.z = -0.28;
    armR.rotation.x = -0.58;
    armR.rotation.z = 0.28;
    propSwing = scrollGrp;
  } else if (spec.role === 'psalmist') {
    const lyre = buildSculptedKinnorLyre(mats.wood, mats.gold, trackGeo);
    lyre.position.set(0.02, -0.42, 0.16);
    lyre.rotation.y = 0.25;
    armL.add(lyre);
    armL.rotation.x = -0.55;
    armR.rotation.x = -0.65;
    propSwing = lyre;
  }

  return {
    spec,
    root,
    bodyPivot,
    headPivot,
    armL,
    armR,
    legL,
    legR,
    propSwing,
    phase: index * 1.37,
  };
}

/** Zero-allocation frame updater for animated Biblical NPCs */
export function updateBiblicalNpcRigs(rigs: AnimatedBiblicalNpcRig[], elapsed: number): void {
  for (let i = 0; i < rigs.length; i++) {
    const r = rigs[i];
    const t = elapsed + r.phase;

    // Gentle optional patrol movement
    let moving = false;
    if (r.spec.patrolAxis && r.spec.patrolSpan && r.spec.patrolSpeed) {
      const wave = Math.sin(elapsed * r.spec.patrolSpeed + r.phase);
      const offset = wave * r.spec.patrolSpan;
      const vel = Math.cos(elapsed * r.spec.patrolSpeed + r.phase);
      moving = Math.abs(vel) > 0.14;
      if (r.spec.patrolAxis === 'x') {
        r.root.position.x = r.spec.x + offset;
        r.root.rotation.y = vel >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      } else {
        r.root.position.z = r.spec.z + offset;
        r.root.rotation.y = vel >= 0 ? 0 : Math.PI;
      }
    }

    if (moving) {
      const walk = Math.sin(t * 4.5);
      r.legL.rotation.x = walk * 0.36;
      r.legR.rotation.x = -walk * 0.36;
      r.bodyPivot.position.y = Math.abs(walk) * 0.032;
    } else {
      r.legL.rotation.x = 0;
      r.legR.rotation.x = 0;
      r.bodyPivot.position.y = Math.sin(t * 1.6) * 0.015;
    }

    r.headPivot.rotation.y = Math.sin(t * 0.85) * 0.18;
    r.headPivot.rotation.x = r.spec.role === 'scribe' ? 0.18 + Math.sin(t * 1.2) * 0.06 : Math.sin(t * 1.1) * 0.04;

    if (r.spec.role === 'psalmist') {
      r.armR.rotation.x = -0.68 + Math.sin(t * 3.8) * 0.16;
      r.armR.rotation.z = 0.25 + Math.cos(t * 2.6) * 0.08;
    } else if (r.spec.role === 'high_priest' && r.propSwing) {
      r.propSwing.rotation.x = Math.sin(t * 1.8) * 0.16;
      r.propSwing.rotation.z = Math.cos(t * 1.3) * 0.12;
    } else if (r.spec.role === 'levite_guard') {
      r.armL.rotation.x = Math.sin(t * 1.1) * 0.06;
    }
  }
}
