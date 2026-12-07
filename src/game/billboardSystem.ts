import * as THREE from 'three';

export interface CityBillboardSpec {
  id: string;
  label: string;
  districtName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  screenWidth: number;
  screenHeight: number;
  defaultPresetId: string;
}

export interface BillboardCustomEntry {
  title: string;
  imageDataUrl: string | null;
  presetId: string;
  updatedAt: number;
}

export type BillboardStoreMap = Record<string, BillboardCustomEntry>;

export interface BillboardPreset {
  id: string;
  title: string;
  subtitle: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  badge: string;
}

export const BILLBOARD_STORAGE_KEY = 'urban_life_billboards_v1';

export const BILLBOARD_PRESETS: BillboardPreset[] = [
  {
    id: 'smart_metro',
    title: 'LIBERTY METRO 2030',
    subtitle: 'Kota Cerdas · MRT, LRT & Kereta Antar-Kota',
    bgStart: '#0f172a',
    bgEnd: '#0369a1',
    accent: '#38bdf8',
    badge: 'UHD SMART CITY',
  },
  {
    id: 'zoo_promo',
    title: 'TAMAN MARGASATWA',
    subtitle: 'Gajah · Jerapah · Singa · Panda · Zebra',
    bgStart: '#064e3b',
    bgEnd: '#15803d',
    accent: '#fde047',
    badge: 'KEBUN BINATANG KOTA',
  },
  {
    id: 'island_colony',
    title: 'EKSPANSI KEPULAUAN',
    subtitle: 'Pembangunan Pulau Baru & Resor Modern',
    bgStart: '#1e1b4b',
    bgEnd: '#0f766e',
    accent: '#2dd4bf',
    badge: 'ISLAND EXPANSION',
  },
  {
    id: 'skyline_air',
    title: 'SKYLINE INTL AIRLINES',
    subtitle: '8 Bandara Internasional · Penerbangan Langsung',
    bgStart: '#090d16',
    bgEnd: '#1d4ed8',
    accent: '#f59e0b',
    badge: 'SKYLINE EXPRESS',
  },
  {
    id: 'marine_park',
    title: 'PESONA TELUK NUSANTARA',
    subtitle: 'Lumba-Lumba · Penyu Laut · Paus · Terumbu Karang',
    bgStart: '#0c4a6e',
    bgEnd: '#0891b2',
    accent: '#67e8f9',
    badge: 'MARINE SANCTUARY',
  },
  {
    id: 'kampus_nusantara',
    title: 'KAMPUS NUSANTARA',
    subtitle: 'Sekolah SD–SMA & Universitas Cendekia Nusantara',
    bgStart: '#1e3a8a',
    bgEnd: '#0f766e',
    accent: '#fde047',
    badge: 'ZONA PENDIDIKAN',
  },
  {
    id: 'pangkalan_militer',
    title: 'GARUDA DEFENSE HQ',
    subtitle: 'Markas Pertahanan · Hanggar Helipad & Radar Wilayah Barat',
    bgStart: '#1c2419',
    bgEnd: '#3f4d2e',
    accent: '#fbbf24',
    badge: 'ZONA MILITER',
  },
];

export const CITY_BILLBOARDS: CityBillboardSpec[] = [
  {
    id: 'bb_avenue_plaza',
    label: 'Billboard Boulevard Utama',
    districtName: 'Liberty Avenue',
    x: 15.5,
    y: 0.14,
    z: -7.8,
    yaw: -Math.PI * 0.25,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'smart_metro',
  },
  {
    id: 'bb_coastal_spawn',
    label: 'Billboard Alun-Alun Kota',
    districtName: 'Coastal Boulevard',
    x: 15.5,
    y: 0.14,
    z: 7.8,
    yaw: -Math.PI * 0.75,
    screenWidth: 5.0,
    screenHeight: 2.7,
    defaultPresetId: 'zoo_promo',
  },
  {
    id: 'bb_downtown_tower',
    label: 'Billboard Menara Pusat',
    districtName: 'Downtown',
    x: -34.0,
    y: 0.14,
    z: -7.8,
    yaw: Math.PI * 0.25,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'skyline_air',
  },
  {
    id: 'bb_zoo_gate',
    label: 'Billboard Kebun Binatang',
    districtName: 'Taman Margasatwa',
    x: -118.8,
    y: 0.2,
    z: 130.6,
    yaw: Math.PI * 0.5,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'zoo_promo',
  },
  {
    id: 'bb_emerald_plaza',
    label: 'Billboard Teluk Emerald',
    districtName: 'Emerald Bay',
    x: 254.0,
    y: 0.14,
    z: 7.6,
    yaw: -Math.PI * 0.5,
    screenWidth: 5.0,
    screenHeight: 2.7,
    defaultPresetId: 'island_colony',
  },
  {
    id: 'bb_burj_plaza',
    label: 'Billboard Plaza Burj Nusantara',
    districtName: 'Liberty Downtown',
    x: 8.6,
    y: 0.14,
    z: -49.5,
    yaw: -Math.PI * 0.18,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'smart_metro',
  },
  {
    id: 'bb_jayakarta_bridge',
    label: 'Billboard Gerbang Jembatan Cendekia',
    districtName: 'Kota Jayakarta',
    x: -317.5,
    y: 0.14,
    z: 74.8,
    yaw: -Math.PI * 0.2,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'island_colony',
  },
  {
    id: 'bb_new_island_military',
    label: 'Billboard Pangkalan Militer Garuda',
    districtName: 'Pangkalan Militer Garuda',
    x: -334.2,
    y: 0.2,
    z: 164.0,
    yaw: Math.PI * 0.28,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'pangkalan_militer',
  },
  {
    id: 'bb_new_island_campus',
    label: 'Billboard Kampus & Universitas Cendekia',
    districtName: 'Kawasan Sekolah & Universitas',
    x: -296.5,
    y: 0.2,
    z: 197.5,
    yaw: -Math.PI * 0.25,
    screenWidth: 5.2,
    screenHeight: 2.8,
    defaultPresetId: 'kampus_nusantara',
  },
];

export function createDefaultBillboardEntry(spec: CityBillboardSpec): BillboardCustomEntry {
  const preset =
    BILLBOARD_PRESETS.find((p) => p.id === spec.defaultPresetId) ?? BILLBOARD_PRESETS[0];
  return {
    title: preset.title,
    imageDataUrl: null,
    presetId: preset.id,
    updatedAt: 0,
  };
}

export function loadBillboardStore(storage?: Pick<Storage, 'getItem'> | null): BillboardStoreMap {
  const store: BillboardStoreMap = {};
  for (const spec of CITY_BILLBOARDS) {
    store[spec.id] = createDefaultBillboardEntry(spec);
  }
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return store;
  try {
    const raw = targetStorage.getItem(BILLBOARD_STORAGE_KEY);
    if (!raw) return store;
    const parsed = JSON.parse(raw) as Record<string, Partial<BillboardCustomEntry>>;
    if (!parsed || typeof parsed !== 'object') return store;
    for (const spec of CITY_BILLBOARDS) {
      const item = parsed[spec.id];
      if (!item || typeof item !== 'object') continue;
      store[spec.id] = {
        title: typeof item.title === 'string' && item.title.trim() ? item.title.slice(0, 64) : store[spec.id].title,
        imageDataUrl:
          typeof item.imageDataUrl === 'string' && item.imageDataUrl.length > 0
            ? item.imageDataUrl
            : null,
        presetId:
          typeof item.presetId === 'string' && BILLBOARD_PRESETS.some((p) => p.id === item.presetId)
            ? item.presetId
            : store[spec.id].presetId,
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : 0,
      };
    }
  } catch {
    // ignore malformed storage
  }
  return store;
}

export function saveBillboardStore(
  store: BillboardStoreMap,
  storage?: Pick<Storage, 'setItem'> | null,
): boolean {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  if (!targetStorage) return false;
  try {
    targetStorage.setItem(BILLBOARD_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function setBillboardEntry(
  store: BillboardStoreMap,
  billboardId: string,
  patch: Partial<BillboardCustomEntry>,
): BillboardStoreMap {
  const spec = CITY_BILLBOARDS.find((b) => b.id === billboardId);
  if (!spec) return store;
  const prev = store[billboardId] ?? createDefaultBillboardEntry(spec);
  return {
    ...store,
    [billboardId]: {
      ...prev,
      ...patch,
      updatedAt: patch.updatedAt ?? Date.now(),
    },
  };
}

export function findNearestBillboard(
  x: number,
  y: number,
  z: number,
  maxDist = 5.4,
): { spec: CityBillboardSpec; distance: number } | null {
  let best: { spec: CityBillboardSpec; distance: number } | null = null;
  for (const spec of CITY_BILLBOARDS) {
    if (Math.abs(y - spec.y) > 3.2) continue;
    const dist = Math.hypot(x - spec.x, z - spec.z);
    if (dist <= maxDist && (!best || dist < best.distance)) {
      best = { spec, distance: dist };
    }
  }
  return best;
}

function drawPresetCanvas(preset: BillboardPreset, customTitle?: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 416;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const grad = ctx.createLinearGradient(0, 0, 768, 416);
  grad.addColorStop(0, preset.bgStart);
  grad.addColorStop(1, preset.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 416);

  // Decorative sleek architectural stripes
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = preset.accent;
  ctx.beginPath();
  ctx.moveTo(520, 0);
  ctx.lineTo(768, 0);
  ctx.lineTo(768, 416);
  ctx.lineTo(390, 416);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // LED outer rim
  ctx.strokeStyle = preset.accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 744, 392);

  // Badge
  ctx.fillStyle = preset.accent;
  ctx.fillRect(46, 48, 290, 42);
  ctx.fillStyle = '#090d16';
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(preset.badge, 191, 69, 270);

  // Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 48px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText((customTitle || preset.title).slice(0, 32), 46, 172, 676);

  // Subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 25px Inter, system-ui, sans-serif';
  ctx.fillText(preset.subtitle, 46, 236, 676);

  // Interactive prompt footer
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fillRect(46, 308, 676, 58);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 308, 676, 58);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 21px Inter, system-ui, sans-serif';
  ctx.fillText('Tekan [E] di dekat papan untuk pasang gambar / foto Anda', 66, 338, 636);

  return canvas;
}

export interface BuiltBillboardNetwork {
  group: THREE.Group;
  applyBillboardEntry: (billboardId: string, entry: BillboardCustomEntry) => void;
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

export function buildBillboardNetwork(
  initialStore: BillboardStoreMap,
  enableShadows: boolean,
): BuiltBillboardNetwork {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const ownedTextures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const baseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 }),
  );
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.78 }),
  );
  const ledStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    }),
  );

  const screenRecords = new Map<
    string,
    {
      spec: CityBillboardSpec;
      screenMat: THREE.MeshBasicMaterial;
      currentTex: THREE.Texture | null;
      requestSeq: number;
    }
  >();

  const applyTextureToRecord = (
    rec: {
      screenMat: THREE.MeshBasicMaterial;
      currentTex: THREE.Texture | null;
    },
    nextTex: THREE.Texture,
  ) => {
    nextTex.colorSpace = THREE.SRGBColorSpace;
    nextTex.needsUpdate = true;
    if (rec.currentTex) {
      rec.currentTex.dispose();
    }
    rec.currentTex = nextTex;
    rec.screenMat.map = nextTex;
    rec.screenMat.needsUpdate = true;
  };

  const applyBillboardEntry = (billboardId: string, entry: BillboardCustomEntry) => {
    const rec = screenRecords.get(billboardId);
    if (!rec) return;
    const seq = ++rec.requestSeq;
    const preset =
      BILLBOARD_PRESETS.find((p) => p.id === entry.presetId) ?? BILLBOARD_PRESETS[0];

    if (entry.imageDataUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (rec.requestSeq !== seq) return;
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 416;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, 768, 416);
          const scale = Math.max(768 / Math.max(1, img.width), 416 / Math.max(1, img.height));
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, (768 - dw) * 0.5, (416 - dh) * 0.5, dw, dh);
          if (entry.title.trim()) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.fillRect(0, 356, 768, 60);
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 26px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(entry.title.slice(0, 40), 384, 386);
          }
        }
        const tex = new THREE.CanvasTexture(canvas);
        ownedTextures.push(tex);
        applyTextureToRecord(rec, tex);
      };
      img.onerror = () => {
        if (rec.requestSeq !== seq) return;
        const fallback = new THREE.CanvasTexture(drawPresetCanvas(preset, entry.title));
        ownedTextures.push(fallback);
        applyTextureToRecord(rec, fallback);
      };
      img.src = entry.imageDataUrl;
      return;
    }

    const canvasTex = new THREE.CanvasTexture(drawPresetCanvas(preset, entry.title));
    ownedTextures.push(canvasTex);
    applyTextureToRecord(rec, canvasTex);
  };

  for (const spec of CITY_BILLBOARDS) {
    const bGroup = new THREE.Group();
    bGroup.position.set(spec.x, spec.y, spec.z);
    bGroup.rotation.y = spec.yaw;

    // Sleek architectural concrete/metal plinth + twin fluted steel columns
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.36, 1.1)), baseMat);
    plinth.position.y = 0.18;
    plinth.receiveShadow = enableShadows;
    bGroup.add(plinth);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 3.6, 10));
    for (const px of [-spec.screenWidth * 0.28, spec.screenWidth * 0.28]) {
      const post = new THREE.Mesh(postGeo, baseMat);
      post.position.set(px, 1.9, 0);
      post.castShadow = enableShadows;
      bGroup.add(post);
    }

    const screenCenterY = 3.2 + spec.screenHeight * 0.5;
    const housing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.screenWidth + 0.44, spec.screenHeight + 0.44, 0.32)),
      baseMat,
    );
    housing.position.y = screenCenterY;
    housing.castShadow = enableShadows;
    bGroup.add(housing);

    const topFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.screenWidth + 0.56, 0.14, 0.42)),
      frameMat,
    );
    topFrame.position.y = screenCenterY + spec.screenHeight * 0.5 + 0.24;
    const botFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.screenWidth + 0.56, 0.14, 0.42)),
      frameMat,
    );
    botFrame.position.y = screenCenterY - spec.screenHeight * 0.5 - 0.24;
    const ledBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.screenWidth + 0.48, 0.08, 0.44)),
      ledStripMat,
    );
    ledBar.position.y = screenCenterY - spec.screenHeight * 0.5 - 0.15;
    bGroup.add(topFrame, botFrame, ledBar);

    const screenMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const planeGeo = trackGeo(new THREE.PlaneGeometry(spec.screenWidth, spec.screenHeight));
    const frontScreen = new THREE.Mesh(planeGeo, screenMat);
    frontScreen.position.set(0, screenCenterY, 0.175);
    const backScreen = new THREE.Mesh(planeGeo, screenMat);
    backScreen.position.set(0, screenCenterY, -0.175);
    backScreen.rotation.y = Math.PI;
    bGroup.add(frontScreen, backScreen);

    group.add(bGroup);

    const record = {
      spec,
      screenMat,
      currentTex: null as THREE.Texture | null,
      requestSeq: 0,
    };
    screenRecords.set(spec.id, record);
    applyBillboardEntry(spec.id, initialStore[spec.id] ?? createDefaultBillboardEntry(spec));
  }

  return {
    group,
    applyBillboardEntry,
    update: (elapsedTime: number) => {
      ledStripMat.emissiveIntensity = 0.85 + Math.sin(elapsedTime * 2.4) * 0.25;
    },
    dispose: () => {
      for (const rec of screenRecords.values()) {
        rec.currentTex?.dispose();
        rec.currentTex = null;
      }
      for (const t of ownedTextures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
