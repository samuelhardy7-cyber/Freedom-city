import { SACRED_ROMAN_ISLAND } from './sacredRomanIslands';

export type BibleStoryId =
  | 'penciptaan'
  | 'nuh'
  | 'keluaran'
  | 'daud'
  | 'salomo'
  | 'makam_kosong_story';

export interface BibleStorySpec {
  id: BibleStoryId;
  order: number;
  title: string;
  subtitle: string;
  eraLabel: string;
  reference: string;
  summary: string;
  highlights: string[];
  accentHex: string;
  /** Position on gallery wall inside Solomon's Temple */
  wallX: number;
  wallZ: number;
  /** Rotation around Y so mural faces inward toward the central nave */
  wallYaw: number;
  /** Floor marker & interactive plaque center */
  spotX: number;
  spotZ: number;
}

/**
 * Subterranean Bait Allah Zaman Salomo (First Temple Bible Story Sanctuary)
 * Positioned directly beneath Pulau Ziarah & Sejarah Romawi (-355, -425) at Y = -340m,
 * >800m horizontally away from Bali Earth Core (340, 495) for complete isolation & zero surface lag.
 */
export const SOLOMON_TEMPLE_BOUNDS = {
  id: 'solomon_temple_sanctuary',
  name: 'Bait Allah Zaman Salomo · Ruang Kisah Alkitab',
  cx: SACRED_ROMAN_ISLAND.cx,
  cz: SACRED_ROMAN_ISLAND.cz,
  minX: -391.5,
  maxX: -318.5,
  minZ: -445.5,
  maxZ: -404.5,
  floorY: -340.0,
  daisY: -339.1,
  ceilingY: -321.5,
  /** Cave stairwell portal inside the surface Makam Kosong cave */
  surfaceStairX: SACRED_ROMAN_ISLAND.makamPos.x - 4.4, // -387.4
  surfaceStairY: 2.35,
  surfaceStairZ: SACRED_ROMAN_ISLAND.makamPos.z + 2.35, // -388.65
  /** Safe return point inside the Makam Kosong cave beside the burial ledge */
  surfaceReturnX: SACRED_ROMAN_ISLAND.makamPos.x - 2.3, // -385.3
  surfaceReturnY: 2.35,
  surfaceReturnZ: SACRED_ROMAN_ISLAND.makamPos.z + 0.5, // -390.5
  surfaceReturnYaw: -Math.PI * 0.5,
  /** Top landing of the grand east staircase inside Solomon's Temple */
  templePortalX: -321.2,
  templePortalY: -340.0,
  templePortalZ: -425.0,
  /** Arrival spawn facing WEST down the gilded nave toward the Holy of Holies */
  templeSpawnX: -329.2,
  templeSpawnY: -340.0,
  templeSpawnZ: -425.0,
  templeSpawnYaw: Math.PI * 0.5,
  /** Center of the elevated Holy of Holies (Kodesh Hakodashim) dais */
  holyOfHoliesX: -378.0,
  bronzeSeaX: -335.5,
  bronzeSeaZ: -425.0,
  bronzeSeaRadius: 2.85,
} as const;

export const SOLOMON_BIBLE_STORIES: BibleStorySpec[] = [
  {
    id: 'penciptaan',
    order: 1,
    title: 'Penciptaan & Taman Eden',
    subtitle: 'Awal Kehidupan, Alam Semesta & Harmoni',
    eraLabel: 'Kitab Kejadian',
    reference: 'Kejadian 1:1–2:25',
    summary:
      'Kisah pembuka Alkitab menuturkan penciptaan langit, bumi, terang, lautan, tumbuh-tumbuhan, dan manusia dalam tatanan yang harmonis. Taman Eden digambarkan sebagai tempat subur dialiri sungai jernih sebagai lambang damai sejahtera awal.',
    highlights: [
      'Menekankan nilai keindahan alam, keteraturan, dan tanggung jawab manusia merawat bumi.',
      'Sungai yang membelah taman menjadi simbol sumber kehidupan yang tidak pernah kering.',
      'Menjadi fondasi pemahaman sejarah keselamatan dalam seluruh rangkaian kisah Alkitab.',
    ],
    accentHex: '#22c55e',
    wallX: -335.0,
    wallZ: -444.2,
    wallYaw: 0,
    spotX: -335.0,
    spotZ: -439.8,
  },
  {
    id: 'nuh',
    order: 2,
    title: 'Bahtera Nuh & Pelangi Perjanjian',
    subtitle: 'Keselamatan di Tengah Badai Besar',
    eraLabel: 'Zaman Nuh · Kejadian',
    reference: 'Kejadian 6:9–9:17',
    summary:
      'Ketika air bah besar melanda bumi, Nuh membangun bahtera kayu raksasa yang melindungi keluarganya serta berbagai satwa. Ketika air surut dan merpati membawa daun zaitun, pelangi di langit menjadi tanda perjanjian dan harapan baru.',
    highlights: [
      'Bahtera digambarkan dibangun dari kayu keras (gofer) yang dilapisi damar tahan air.',
      'Burung merpati dengan ranting zaitun menjadi lambang perdamaian yang masih dikenal hingga kini.',
      'Pelangi di awan melambangkan janji pemeliharaan dan awal kehidupan yang dipulihkan.',
    ],
    accentHex: '#38bdf8',
    wallX: -351.0,
    wallZ: -444.2,
    wallYaw: 0,
    spotX: -351.0,
    spotZ: -439.8,
  },
  {
    id: 'keluaran',
    order: 3,
    title: 'Musa, Gunung Sinai & Sepuluh Perintah',
    subtitle: 'Pembebasan & Hukum Moral Bangsa Israel',
    eraLabel: 'Kitab Keluaran',
    reference: 'Keluaran 14 · 19–20',
    summary:
      'Setelah dibebaskan dari perbudakan di Mesir, bangsa Israel berkumpul di kaki Gunung Sinai. Di puncak gunung yang diselimuti awan dan cahaya, Musa menerima dua loh batu berisi Sepuluh Perintah sebagai pedoman hidup beriman dan bermasyarakat.',
    highlights: [
      'Sepuluh Perintah mengatur penghormatan kepada Tuhan serta keadilan, kejujuran, dan kasih antarsesama.',
      'Loh batu tersebut kelak disimpan di dalam Tabut Perjanjian pada Ruang Mahakudus Bait Allah.',
      'Kemah Suci (Tabernakel) di padang gurun menjadi cikal bakal rancangan Bait Allah Salomo.',
    ],
    accentHex: '#f59e0b',
    wallX: -367.0,
    wallZ: -444.2,
    wallYaw: 0,
    spotX: -367.0,
    spotZ: -439.8,
  },
  {
    id: 'daud',
    order: 4,
    title: 'Daud & Kerajaan Israel',
    subtitle: 'Gembala Pemberani Menuju Yerusalem',
    eraLabel: 'sekitar 1000 SM · Yudea',
    reference: '1 Samuel 17 · 2 Samuel 5–7',
    summary:
      'Daud dikenal dari seorang gembala muda di Lembah Ela yang berani menghadapi tantangan besar dengan iman, hingga menjadi raja yang mempersatukan Israel dan menetapkan Yerusalem sebagai pusat pemerintahan serta ibadah.',
    highlights: [
      'Raja Daud menggubah banyak syair pujian yang kini terhimpun dalam Kitab Mazmur.',
      'Ia memindahkan Tabut Perjanjian ke Yerusalem dan mempersiapkan bahan pembangunan Bait Allah.',
      'Candi batu megah itu kemudian diselesaikan oleh putranya, Raja Salomo.',
    ],
    accentHex: '#eab308',
    wallX: -335.0,
    wallZ: -405.8,
    wallYaw: Math.PI,
    spotX: -335.0,
    spotZ: -410.2,
  },
  {
    id: 'salomo',
    order: 5,
    title: 'Bait Allah Pertama Raja Salomo',
    subtitle: 'Mahakarya Batu Kapur, Kayu Aras & Emas',
    eraLabel: 'sekitar 957 SM · Yerusalem',
    reference: '1 Raja-Raja 6–8 · 2 Tawarikh 3–5',
    summary:
      'Dibangun selama tujuh tahun dengan batu pahat pilihan, kayu aras dari Lebanon, perunggu tempaan, dan lapisan emas murni. Di serambinya berdiri dua pilar perunggu raksasa Yakhin dan Boaz, Laut Tuangan dari perunggu, kaki dian emas, serta Ruang Mahakudus tempat Tabut Perjanjian.',
    highlights: [
      'Dinding batu kapur dilapisi ukiran kayu aras bermotif kerub, pohon kurma, dan bunga mekar.',
      'Bagian dalam memiliki dua ruang utama: Ruang Kudus (Heikhal) dan Ruang Mahakudus (Kodesh Hakodashim).',
      'Ruang bawah tanah pulau ini merekonstruksi kemegahan arsitektur klasik Bait Allah Salomo.',
    ],
    accentHex: '#fbbf24',
    wallX: -351.0,
    wallZ: -405.8,
    wallYaw: Math.PI,
    spotX: -351.0,
    spotZ: -410.2,
  },
  {
    id: 'makam_kosong_story',
    order: 6,
    title: 'Gua Makam Kosong & Kebangkitan',
    subtitle: 'Dari Goa Batu Kapur Menuju Harapan Baru',
    eraLabel: 'sekitar 30–33 M · Yerusalem',
    reference: 'Lukas 24:1–12 · Yohanes 20:1–18',
    summary:
      'Sebagaimana terhubung langsung melalui tangga batu dari gua di atas pulau, kisah Alkitab berujung pada pagi ketika batu bundar (golal) terguling dan bangku batu tempat pembaringan jenazah ditemukan kosong dengan kain kafan terlipat rapi.',
    highlights: [
      'Makam keluarga abad ke-1 M di Yudea berupa gua batu kapur dengan rak pembaringan (arcosolium).',
      'Cahaya pagi yang menerangi ruang makam melambangkan pengharapan dan pembaruan kehidupan.',
      'Menghubungkan nubuat Perjanjian Lama di Bait Allah Salomo dengan kisah Perjanjian Baru.',
    ],
    accentHex: '#fda4af',
    wallX: -367.0,
    wallZ: -405.8,
    wallYaw: Math.PI,
    spotX: -367.0,
    spotZ: -410.2,
  },
];

function smoothstep01(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

export function isInsideSolomonTemple(x: number, y: number, z: number): boolean {
  const b = SOLOMON_TEMPLE_BOUNDS;
  return (
    y <= -290 &&
    y > -370 &&
    x >= b.minX - 18 &&
    x <= b.maxX + 18 &&
    z >= b.minZ - 18 &&
    z <= b.maxZ + 18
  );
}

export function getSolomonTempleFloorHeightAt(x: number, z: number): number {
  const b = SOLOMON_TEMPLE_BOUNDS;
  // Smooth grand stone steps rising to the elevated West Holy of Holies dais (x <= -373)
  if (x < -369.2) {
    const t = 1 - smoothstep01(-373.4, -369.2, x);
    return b.floorY + t * (b.daisY - b.floorY);
  }
  return b.floorY;
}

export function getSolomonTempleDistrictLabelAt(x: number): string {
  if (x <= -371.5) return 'Ruang Mahakudus · Tabut Perjanjian';
  if (x >= -327.0) return 'Serambi Yakhin & Boaz · Tangga Gua';
  return 'Bait Allah Salomo · Galeri Kisah Alkitab';
}

export interface SolomonPortalHit {
  mode: 'descend' | 'ascend';
  distance: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  label: string;
}

export function findNearestSolomonPortal(
  x: number,
  y: number,
  z: number,
  maxDist = 4.6,
): SolomonPortalHit | null {
  const b = SOLOMON_TEMPLE_BOUNDS;
  // Surface portal inside Makam Kosong cave stairwell
  if (y > -10 && y < 12) {
    const d = Math.hypot(x - b.surfaceStairX, z - b.surfaceStairZ);
    if (d <= maxDist) {
      return {
        mode: 'descend',
        distance: d,
        targetX: b.templeSpawnX,
        targetY: b.templeSpawnY,
        targetZ: b.templeSpawnZ,
        targetYaw: b.templeSpawnYaw,
        label: 'Turun Tangga → Bait Allah Zaman Salomo',
      };
    }
  }
  // Subterranean portal at top landing of East Grand Staircase
  if (isInsideSolomonTemple(x, y, z)) {
    const d = Math.hypot(x - b.templePortalX, z - b.templePortalZ);
    if (d <= maxDist + 0.8) {
      return {
        mode: 'ascend',
        distance: d,
        targetX: b.surfaceReturnX,
        targetY: b.surfaceReturnY,
        targetZ: b.surfaceReturnZ,
        targetYaw: b.surfaceReturnYaw,
        label: 'Naik Tangga → Gua Makam Kosong',
      };
    }
  }
  return null;
}

export function findNearestBibleStory(
  x: number,
  y: number,
  z: number,
  maxDist = 5.4,
): { story: BibleStorySpec; distance: number } | null {
  if (!isInsideSolomonTemple(x, y, z)) return null;
  let best: { story: BibleStorySpec; distance: number } | null = null;
  for (const st of SOLOMON_BIBLE_STORIES) {
    const d = Math.hypot(x - st.spotX, z - st.spotZ);
    if (d <= maxDist && (!best || d < best.distance)) {
      best = { story: st, distance: d };
    }
  }
  return best;
}

export function resolveSolomonTempleCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (!isInsideSolomonTemple(x, y, z)) {
    return { x, z, collided: false };
  }
  const b = SOLOMON_TEMPLE_BOUNDS;
  let nx = x;
  let nz = z;
  let collided = false;

  // Perimeter ashlar stone walls
  const minX = b.minX + 1.45 + radius;
  const maxX = b.maxX - 1.15 - radius;
  const minZ = b.minZ + 1.7 + radius;
  const maxZ = b.maxZ - 1.7 - radius;
  if (nx < minX) { nx = minX; collided = true; }
  if (nx > maxX) { nx = maxX; collided = true; }
  if (nz < minZ) { nz = minZ; collided = true; }
  if (nz > maxZ) { nz = maxZ; collided = true; }

  const pushOutCircle = (cx: number, cz: number, obstacleR: number) => {
    const dx = nx - cx;
    const dz = nz - cz;
    const dist = Math.hypot(dx, dz);
    const minDist = obstacleR + radius;
    if (dist < minDist) {
      if (dist > 1e-4) {
        nx = cx + (dx / dist) * minDist;
        nz = cz + (dz / dist) * minDist;
      } else {
        nx = cx + minDist;
      }
      collided = true;
    }
  };

  // Bronze Sea (Laut Tuangan)
  pushOutCircle(b.bronzeSeaX, b.bronzeSeaZ, b.bronzeSeaRadius);

  // Twin monumental porch pillars Yakhin & Boaz
  pushOutCircle(-325.2, -429.6, 1.05);
  pushOutCircle(-325.2, -420.4, 1.05);

  // 8 Colossal side gilded columns
  for (const colX of [-337.0, -347.5, -358.0, -368.5]) {
    pushOutCircle(colX, -434.2, 0.85);
    pushOutCircle(colX, -415.8, 0.85);
  }

  // Monumental NE Spiral Pillar Staircase leading down to Balai Kisah & Artefak Alkitab
  pushOutCircle(-327.0, -437.8, 2.15);

  // Ark of the Covenant altar pedestal in Holy of Holies
  const pushOutBox = (bx0: number, bx1: number, bz0: number, bz1: number) => {
    const cx = Math.max(bx0, Math.min(nx, bx1));
    const cz = Math.max(bz0, Math.min(nz, bz1));
    const dx = nx - cx;
    const dz = nz - cz;
    const d = Math.hypot(dx, dz);
    if (d < radius) {
      if (d > 1e-4) {
        nx = cx + (dx / d) * radius;
        nz = cz + (dz / d) * radius;
      } else {
        nx = bx1 + radius;
      }
      collided = true;
    }
  };

  // Table of Showbread & Incense Altar flanking center aisle
  pushOutBox(-352.4, -349.6, -429.8, -427.8);
  pushOutBox(-352.4, -349.6, -422.2, -420.2);
  pushOutBox(-363.2, -361.4, -426.0, -424.0);
  // Ark of the Covenant pedestal
  pushOutBox(-381.4, -377.4, -427.3, -422.7);

  return { x: nx, z: nz, collided };
}

export function clampSolomonTempleCamera(
  _ox: number,
  _oy: number,
  _oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  const b = SOLOMON_TEMPLE_BOUNDS;
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;

  const minX = b.minX + 0.85;
  const maxX = b.maxX - 0.85;
  const minZ = b.minZ + 0.85;
  const maxZ = b.maxZ - 0.85;
  if (x < minX) { x = minX; clamped = true; }
  if (x > maxX) { x = maxX; clamped = true; }
  if (z < minZ) { z = minZ; clamped = true; }
  if (z > maxZ) { z = maxZ; clamped = true; }

  const minY = getSolomonTempleFloorHeightAt(x, z) + 0.65;
  const maxY = b.ceilingY - 1.45;
  if (y < minY) { y = minY; clamped = true; }
  if (y > maxY) { y = maxY; clamped = true; }

  return { x, y, z, clamped };
}

