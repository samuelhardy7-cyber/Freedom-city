import * as THREE from 'three';
import {
  CITY_CONSTRUCTION_SITES,
  type CityConstructionSiteSpec,
  type CityConstructionSiteState,
  type CityConstructionState,
} from './cityConstructionSystem';

export interface ConstructionSiteRig {
  spec: CityConstructionSiteSpec;
  group: THREE.Group;
  frameGroup: THREE.Group;
  facadeGroup: THREE.Group;
  crownGroup: THREE.Group;
  craneBoomPivot: THREE.Group;
  update: (siteState: CityConstructionSiteState, elapsed: number) => void;
  dispose: () => void;
}

export interface CityConstructionWorldRig {
  group: THREE.Group;
  sites: ConstructionSiteRig[];
  update: (state: CityConstructionState, elapsed: number) => void;
  dispose: () => void;
}

function createSiteRig(spec: CityConstructionSiteSpec): ConstructionSiteRig {
  const group = new THREE.Group();
  group.position.set(spec.x, spec.y, spec.z);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const padMat = tm(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 }));
  const stripeMat = tm(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }));
  const steelMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.42, metalness: 0.55 }),
  );
  const facadeMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.52, metalness: 0.08 }),
  );
  const glassMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.35,
    }),
  );
  const accentMat = tm(
    new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.45, metalness: 0.2 }),
  );

  // Foundation slab
  const pad = new THREE.Mesh(tg(new THREE.BoxGeometry(spec.width, 0.14, spec.depth)), padMat);
  pad.position.y = 0.07;
  group.add(pad);

  // Corner safety cones/bollards
  const bollardGeo = tg(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 8));
  const hw = spec.width * 0.5 - 0.18;
  const hd = spec.depth * 0.5 - 0.18;
  for (const [bx, bz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ]) {
    const b = new THREE.Mesh(bollardGeo, stripeMat);
    b.position.set(bx, 0.38, bz);
    group.add(b);
  }

  // Framing stage: steel columns + crossbeams + scaffolding
  const frameGroup = new THREE.Group();
  const colGeo = tg(new THREE.BoxGeometry(0.18, 3.2, 0.18));
  for (const [cx, cz] of [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ]) {
    const col = new THREE.Mesh(colGeo, steelMat);
    col.position.set(cx, 1.7, cz);
    frameGroup.add(col);
  }
  const beamXGeo = tg(new THREE.BoxGeometry(3.0, 0.16, 0.18));
  for (const bz of [-1.4, 1.4]) {
    const beam = new THREE.Mesh(beamXGeo, steelMat);
    beam.position.set(0, 3.25, bz);
    frameGroup.add(beam);
  }
  group.add(frameGroup);

  // Facade stage: modular walls & glazed windows
  const facadeGroup = new THREE.Group();
  const wallBox = new THREE.Mesh(tg(new THREE.BoxGeometry(2.9, 2.75, 2.9)), facadeMat);
  wallBox.position.y = 1.52;
  const glassBand = new THREE.Mesh(tg(new THREE.BoxGeometry(2.98, 1.05, 2.98)), glassMat);
  glassBand.position.y = 1.85;
  const roofCap = new THREE.Mesh(tg(new THREE.BoxGeometry(3.2, 0.24, 3.2)), accentMat);
  roofCap.position.y = 3.05;
  facadeGroup.add(wallBox, glassBand, roofCap);
  group.add(facadeGroup);

  // Completed / higher-tier upper extension spire
  const crownGroup = new THREE.Group();
  const upperRoom = new THREE.Mesh(tg(new THREE.BoxGeometry(2.0, 1.5, 2.0)), facadeMat);
  upperRoom.position.y = 3.92;
  const upperBand = new THREE.Mesh(tg(new THREE.BoxGeometry(2.08, 0.55, 2.08)), glassMat);
  upperBand.position.y = 4.05;
  const beacon = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.14, 0.22, 0.7, 8)), accentMat);
  beacon.position.y = 5.02;
  crownGroup.add(upperRoom, upperBand, beacon);
  group.add(crownGroup);

  // Compact tower crane beside corner (animated boom)
  const craneMast = new THREE.Mesh(tg(new THREE.BoxGeometry(0.22, 5.4, 0.22)), stripeMat);
  craneMast.position.set(-1.95, 2.75, -1.95);
  group.add(craneMast);

  const craneBoomPivot = new THREE.Group();
  craneBoomPivot.position.set(-1.95, 5.42, -1.95);
  const boomArm = new THREE.Mesh(tg(new THREE.BoxGeometry(3.4, 0.16, 0.18)), stripeMat);
  boomArm.position.set(1.1, 0, 0);
  const cable = new THREE.Mesh(tg(new THREE.BoxGeometry(0.05, 1.35, 0.05)), steelMat);
  cable.position.set(2.35, -0.68, 0);
  craneBoomPivot.add(boomArm, cable);
  group.add(craneBoomPivot);

  // Overhead status board sprite
  let statusSprite: THREE.Sprite | null = null;
  let updateBadge: ((pct: number, tier: number, taskLabel: string) => void) | null = null;
  let disposeBadge: (() => void) | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 104;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      const sMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      statusSprite = new THREE.Sprite(sMat);
      statusSprite.scale.set(3.4, 0.8, 1);
      statusSprite.position.set(0, 6.25, 0);
      group.add(statusSprite);

      let lastKey = '';
      updateBadge = (pct: number, tier: number, taskLabel: string) => {
        const rounded = Math.round(pct);
        const key = `${rounded}|${tier}|${taskLabel}`;
        if (key === lastKey) return;
        lastKey = key;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(6, 6, 428, 92, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 21px Inter, system-ui, sans-serif';
        ctx.fillText(`Proyek NPC: ${spec.name}`, 22, 34);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 17px Inter, system-ui, sans-serif';
        ctx.fillText(`${taskLabel} · ${rounded}%`, 22, 62);

        // Progress bar
        ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
        ctx.fillRect(22, 74, 396, 10);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(22, 74, Math.max(8, Math.round((396 * rounded) / 100)), 10);

        tex.needsUpdate = true;
      };
      disposeBadge = () => {
        tex.dispose();
        sMat.dispose();
      };
    }
  }

  return {
    spec,
    group,
    frameGroup,
    facadeGroup,
    crownGroup,
    craneBoomPivot,
    update: (siteState, elapsed) => {
      const pct = siteState.progressPct;
      const showFrame = pct >= 18 || siteState.tier > 1;
      const showFacade = pct >= 55 || siteState.tier > 1;
      const showCrown = pct >= 90 || siteState.tier > 1;

      frameGroup.visible = showFrame;
      frameGroup.scale.y = siteState.tier > 1 ? 1 : Math.min(1, Math.max(0.35, (pct - 15) / 40));

      facadeGroup.visible = showFacade;
      facadeGroup.scale.y = siteState.tier > 1 ? 1 : Math.min(1, Math.max(0.25, (pct - 50) / 40));

      crownGroup.visible = showCrown;
      craneBoomPivot.rotation.y = Math.sin(elapsed * 0.35 + spec.x * 0.1) * 0.85;
      updateBadge?.(pct, siteState.tier, siteState.currentTaskLabel);
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      disposeBadge?.();
    },
  };
}

export function createCityConstructionWorldRig(): CityConstructionWorldRig {
  const group = new THREE.Group();
  const sites = CITY_CONSTRUCTION_SITES.map((spec) => {
    const rig = createSiteRig(spec);
    group.add(rig.group);
    return rig;
  });

  return {
    group,
    sites,
    update: (state, elapsed) => {
      for (const rig of sites) {
        const siteState = state.sites[rig.spec.id];
        if (siteState) {
          rig.update(siteState, elapsed);
        }
      }
    },
    dispose: () => {
      sites.forEach((s) => s.dispose());
    },
  };
}
