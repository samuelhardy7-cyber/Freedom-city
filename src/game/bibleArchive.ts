export type BibleArchiveCategory = 'kisah' | 'artefak';

export type BibleArchiveExhibitId =
  | 'eden_kisah'
  | 'nuh_bahtera'
  | 'abraham_bintang'
  | 'yusuf_mesir'
  | 'keluaran_sinai'
  | 'daniel_singa'
  | 'loh_batu'
  | 'tongkat_harun'
  | 'kecapi_daud'
  | 'gulungan_ester';

export interface BibleArchiveExhibitSpec {
  id: BibleArchiveExhibitId;
  order: number;
  category: BibleArchiveCategory;
  title: string;
  subtitle: string;
  eraLabel: string;
  reference: string;
  summary: string;
  highlights: string[];
  accentHex: string;
  /** Wall painting coordinates inside Bible Archive Hall */
  wallX: number;
  wallZ: number;
  wallYaw: number;
  /** Sculpted 3D artifact pedestal coordinates (on floor beneath/beside wall) */
  pedestalX: number;
  pedestalZ: number;
  /** Player interaction spot facing the exhibit */
  spotX: number;
  spotZ: number;
}

export type BiblicalNpcRole =
  | 'high_priest'
  | 'priest'
  | 'levite_guard'
  | 'scribe'
  | 'psalmist';

export interface BiblicalNpcSpec {
  id: string;
  name: string;
  title: string;
  role: BiblicalNpcRole;
  x: number;
  y: number;
  z: number;
  yaw: number;
  dialogue: string;
  /** Optional back-and-forth gentle patrol offset */
  patrolAxis?: 'x' | 'z';
  patrolSpan?: number;
  patrolSpeed?: number;
}

/**
 * Subterranean Level 2: Balai Kisah & Artefak Alkitab
 * Located 55m directly beneath Bait Allah Zaman Salomo (-340m -> -395m).
 * Accessible exclusively through the sculpted Spiral Pillar Staircase inside Solomon's Temple.
 * Strictly contains Bible stories & artifacts EXCLUDING Jesus & Solomon's Temple.
 */
export const BIBLE_ARCHIVE_BOUNDS = {
  id: 'bible_archive_hall',
  name: 'Balai Kisah & Artefak Alkitab',
  cx: -355.0,
  cz: -425.0,
  minX: -389.0,
  maxX: -321.0,
  minZ: -448.0,
  maxZ: -402.0,
  floorY: -395.0,
  ceilingY: -378.0,
  /** Central sculpted spiral return pillar inside Balai Kisah & Artefak */
  pillarX: -355.0,
  pillarZ: -425.0,
  pillarRadius: 2.35,
  /** Spiral pillar descent turret positioned inside NE corner alcove of Solomon's Temple */
  solomonPillarX: -327.0,
  solomonPillarZ: -437.8,
  solomonPillarRadius: 2.15,
  solomonPortalX: -329.8,
  solomonPortalY: -340.0,
  solomonPortalZ: -435.5,
  /** Safe return point beside the Solomon's Temple spiral pillar facing toward the nave */
  solomonReturnX: -330.6,
  solomonReturnY: -340.0,
  solomonReturnZ: -434.2,
  solomonReturnYaw: -Math.PI * 0.28,
  /** Archive arrival spawn facing WEST down the vaulted artifact hall */
  archivePortalX: -350.6,
  archivePortalY: -395.0,
  archivePortalZ: -425.0,
  archiveSpawnX: -346.0,
  archiveSpawnY: -395.0,
  archiveSpawnZ: -425.0,
  archiveSpawnYaw: Math.PI * 0.5,
} as const;

export const BIBLE_ARCHIVE_EXHIBITS: BibleArchiveExhibitSpec[] = [
  // North Gallery Wall (4 Kisah Besar Perjanjian Lama)
  {
    id: 'eden_kisah',
    order: 1,
    category: 'kisah',
    title: 'Penciptaan & Taman Eden',
    subtitle: 'Awal Kehidupan, Alam & Sungai Firdaus',
    eraLabel: 'Kitab Kejadian',
    reference: 'Kejadian 1:1–2:25',
    summary:
      'Kisah penciptaan langit, bumi, terang, samudra, serta Taman Eden sebagai firdaus awal yang dialiri sungai jernih. Pohon Kehidupan di tengah taman melambangkan sumber damai dan keharmonisan ciptaan.',
    highlights: [
      'Menegaskan tanggung jawab manusia sebagai penjaga keindahan bumi.',
      'Sungai yang bercabang empat menjadi lambang berkat yang mengalir luas.',
      'Miniatur Pohon Kehidupan di alas batu merepresentasikan kesuburan Eden.',
    ],
    accentHex: '#4ade80',
    wallX: -334.0,
    wallZ: -446.9,
    wallYaw: 0,
    pedestalX: -334.0,
    pedestalZ: -443.4,
    spotX: -334.0,
    spotZ: -440.6,
  },
  {
    id: 'nuh_bahtera',
    order: 2,
    category: 'kisah',
    title: 'Bahtera Nuh & Pelangi Perjanjian',
    subtitle: 'Keselamatan & Awal yang Dipulihkan',
    eraLabel: 'Zaman Nuh · Kejadian',
    reference: 'Kejadian 6:9–9:17',
    summary:
      'Nuh membangun bahtera kayu gofer raksasa untuk melindungi keluarganya dan makhluk hidup saat air bah melanda. Burung merpati pembawa daun zaitun dan pelangi di langit menjadi tanda janji pemeliharaan.',
    highlights: [
      'Bentuk lambung bahtera dirakit memanjang agar stabil menghadapi gelombang besar.',
      'Ranting zaitun menjadi simbol perdamaian yang lestari lintas peradaban.',
      'Model kayu bahtera berukir menampilkan struktur atap lengkung pelindung.',
    ],
    accentHex: '#38bdf8',
    wallX: -348.0,
    wallZ: -446.9,
    wallYaw: 0,
    pedestalX: -348.0,
    pedestalZ: -443.4,
    spotX: -348.0,
    spotZ: -440.6,
  },
  {
    id: 'abraham_bintang',
    order: 3,
    category: 'kisah',
    title: 'Perjanjian Abraham & Bintang',
    subtitle: 'Bapak Iman di Bawah Langit Mesopotamia',
    eraLabel: 'sekitar 2000 SM · Ur & Kanaan',
    reference: 'Kejadian 12:1–9 · 15:1–6',
    summary:
      'Abraham dipanggil meninggalkan negerinya menuju tanah perjanjian. Di bawah hamparan bintang malam padang gurun, ia mendirikan mezbah batu dan menerima janji keturunan yang tak terhitung banyaknya.',
    highlights: [
      'Mezbah batu tumpuk melambangkan iman sederhana di alam terbuka.',
      'Lampu minyak tanah liat menjadi pengingat janji perjanjian di waktu malam.',
      'Menandai awal perjalanan sejarah leluhur Israel di Tanah Kanaan.',
    ],
    accentHex: '#fbbf24',
    wallX: -362.0,
    wallZ: -446.9,
    wallYaw: 0,
    pedestalX: -362.0,
    pedestalZ: -443.4,
    spotX: -362.0,
    spotZ: -440.6,
  },
  {
    id: 'yusuf_mesir',
    order: 4,
    category: 'kisah',
    title: 'Yusuf & Lumbung Mesir',
    subtitle: 'Dari Jubah Berwarna Menuju Pengampunan',
    eraLabel: 'sekitar 1800 SM · Mesir Kuno',
    reference: 'Kejadian 37 · 41–45',
    summary:
      'Meski sempat dijual saudara-saudaranya dan dipenjara, Yusuf tetap jujur hingga dipercaya mengelola lumbung gandum Mesir saat tujuh tahun kelaparan. Akhirnya ia mengampuni keluarganya dengan penuh kasih.',
    highlights: [
      'Jubah tenun berwarna melambangkan kasih ayah yang mengawali kisah panjangnya.',
      'Cincin meterai emas menjadi simbol wewenang penyelamatan pangan bangsa-bangsa.',
      'Kendi gandum alabaster di alas pamer menggambarkan lumbung masa paceklik.',
    ],
    accentHex: '#f59e0b',
    wallX: -376.0,
    wallZ: -446.9,
    wallYaw: 0,
    pedestalX: -376.0,
    pedestalZ: -443.4,
    spotX: -376.0,
    spotZ: -440.6,
  },
  // West Apse Wall (2 Kisah Pembebasan & Kesetiaan)
  {
    id: 'keluaran_sinai',
    order: 5,
    category: 'kisah',
    title: 'Musa, Laut Teberau & Gunung Sinai',
    subtitle: 'Pembebasan dari Perbudakan Menuju Hukum',
    eraLabel: 'Kitab Keluaran',
    reference: 'Keluaran 14 · 19–20',
    summary:
      'Bangsa Israel melintasi laut yang terbelah lalu berkumpul di kaki Gunung Sinai. Di tengah awan kemuliaan, Musa membawa pedoman moral Sepuluh Perintah untuk membangun kehidupan adil dan beradab.',
    highlights: [
      'Menjadi tonggak persatuan hukum dan etika bangsa Israel kuno.',
      'Sangkakala tanduk domba (shofar) dibunyikan ketika bangsa berhimpun di Sinai.',
      'Terhubung erat dengan Kemah Suci di padang gurun.',
    ],
    accentHex: '#fb923c',
    wallX: -387.9,
    wallZ: -433.5,
    wallYaw: Math.PI * 0.5,
    pedestalX: -384.2,
    pedestalZ: -433.5,
    spotX: -381.4,
    spotZ: -433.5,
  },
  {
    id: 'daniel_singa',
    order: 6,
    category: 'kisah',
    title: 'Daniel di Gua Singa Babilonia',
    subtitle: 'Keteguhan Doa di Tengah Pembuangan',
    eraLabel: 'sekitar 539 SM · Babilonia',
    reference: 'Daniel 6:1–28',
    summary:
      'Di negeri pembuangan Babilonia, nabi Daniel tetap setia berdoa tiga kali sehari menghadap Yerusalem. Saat dimasukkan ke dalam gua singa, ia dilindungi dalam ketenangan hingga fajar menyingsing.',
    highlights: [
      'Menunjukkan teladan integritas dan doa yang tidak tergoyahkan oleh tekanan kekuasaan.',
      'Pelita perunggu dan mezbah batu melambangkan doa yang naik seperti ukupan.',
      'Arsitektur batu lengkung mencerminkan ruang bawah tanah kuno Babilonia.',
    ],
    accentHex: '#eab308',
    wallX: -387.9,
    wallZ: -416.5,
    wallYaw: Math.PI * 0.5,
    pedestalX: -384.2,
    pedestalZ: -416.5,
    spotX: -381.4,
    spotZ: -416.5,
  },
  // South Gallery Wall (4 Artefak Suci & Bersejarah Alkitab)
  {
    id: 'loh_batu',
    order: 7,
    category: 'artefak',
    title: 'Loh Batu Sepuluh Perintah',
    subtitle: 'Artefak Hukum Perjanjian Gunung Sinai',
    eraLabel: 'Artefak Keluaran · Ulangan',
    reference: 'Keluaran 20:1–17 · 31:18',
    summary:
      'Rekonstruksi dua loh batu berpuncak lengkung yang memuat sepuluh prinsip dasar kasih, kejujuran, penghormatan kepada Tuhan, orang tua, dan sesama manusia dalam sejarah Alkitab.',
    highlights: [
      'Dipahat pada batu alam dengan garis lengkung klasik Timur Dekat kuno.',
      'Diletakkan di atas bantal tenun merah tua berbingkai kayu akasia dan perunggu.',
      'Menjadi pondasi hukum moral masyarakat Israel kuno sepanjang zaman.',
    ],
    accentHex: '#f87171',
    wallX: -334.0,
    wallZ: -403.1,
    wallYaw: Math.PI,
    pedestalX: -334.0,
    pedestalZ: -406.6,
    spotX: -334.0,
    spotZ: -409.4,
  },
  {
    id: 'tongkat_harun',
    order: 8,
    category: 'artefak',
    title: 'Tongkat Harun & Buli-Buli Manna',
    subtitle: 'Artefak Pengembaraan Padang Gurun',
    eraLabel: 'Artefak Keluaran & Bilangan',
    reference: 'Keluaran 16:32–34 · Bilangan 17:1–11',
    summary:
      'Tongkat kayu badam milik Harun yang bertunas, berbunga, dan berbuah sebagai tanda peneguhan imam, dipamerkan bersama buli-buli emas berisi manna—roti dari langit selama perjalanan di padang gurun.',
    highlights: [
      'Bunga badam putih kemerahan menandakan awal musim semi dan kehidupan baru.',
      'Buli-buli emas berukuran satu omer dibuat berlekuk halus oleh pandai emas kuno.',
      'Mengingatkan generasi penerus akan pemeliharaan di masa sulit.',
    ],
    accentHex: '#f472b6',
    wallX: -348.0,
    wallZ: -403.1,
    wallYaw: Math.PI,
    pedestalX: -348.0,
    pedestalZ: -406.6,
    spotX: -348.0,
    spotZ: -409.4,
  },
  {
    id: 'kecapi_daud',
    order: 9,
    category: 'artefak',
    title: 'Kecapi (Kinnor) & Syair Mazmur Daud',
    subtitle: 'Artefak Musik Ibadah Israel Kuno',
    eraLabel: 'Artefak sekitar 1000 SM · Yudea',
    reference: '1 Samuel 16:23 · Mazmur 23 · 150',
    summary:
      'Kinnor adalah alat musik petik kayu lengkung berdawai emas yang dimainkan Daud sejak muda di padang rumput hingga memimpin kidung syukur di Yerusalem. Melodinya mengiringi syair Kitab Mazmur.',
    highlights: [
      'Kerangka kayu aras melengkung memperkuat gema dawai lembut.',
      'Digunakan oleh para musisi suku Lewi dalam perayaan dan doa bersama.',
      'Menjadi lambang sukacita, penghiburan hati, dan seni pujian kuno.',
    ],
    accentHex: '#a78bfa',
    wallX: -362.0,
    wallZ: -403.1,
    wallYaw: Math.PI,
    pedestalX: -362.0,
    pedestalZ: -406.6,
    spotX: -362.0,
    spotZ: -409.4,
  },
  {
    id: 'gulungan_ester',
    order: 10,
    category: 'artefak',
    title: 'Gulungan Kitab Suci & Mahkota Ester',
    subtitle: 'Artefak Perkamen, Kendi & Keberanian Ratu',
    eraLabel: 'Artefak Persia & Qumran',
    reference: 'Ester 4:14 · Yesaya 40:8',
    summary:
      'Gulungan kulit bertulis tangan yang digulung pada poros kayu zaitun dan disimpan di dalam kendi tanah liat, berdampingan dengan mahkota perak kerajaan Persia dari kisah keberanian Ratu Ester.',
    highlights: [
      'Kendi terakota bertutup rapat menjaga naskah kuno awet selama ribuan tahun.',
      'Mahkota perak berukir melambangkan kebijaksanaan dan keberanian melindungi sesama.',
      'Menampilkan tradisi penyalinan naskah suci oleh para ahli taurat (soferim).',
    ],
    accentHex: '#e2e8f0',
    wallX: -376.0,
    wallZ: -403.1,
    wallYaw: Math.PI,
    pedestalX: -376.0,
    pedestalZ: -406.6,
    spotX: -376.0,
    spotZ: -409.4,
  },
];

/** Period-accurate Biblical servants stationed inside Bait Allah Zaman Salomo (y = -340.0m) */
export const SOLOMON_TEMPLE_NPCS: BiblicalNpcSpec[] = [
  {
    id: 'st_kohen_gadol',
    name: 'Imam Besar Zadok',
    title: 'Kohen Gadol · Pelayan Ruang Mahakudus',
    role: 'high_priest',
    x: -369.8,
    y: -340.0,
    z: -421.8,
    yaw: Math.PI * 0.42,
    dialogue:
      'Damai sejahtera atasmu. Aku bertugas menjaga api mezbah ukupan dan memasuki Ruang Mahakudus dengan jubah efod serta tutup dada dua belas permata.',
  },
  {
    id: 'st_priest_menorah',
    name: 'Imam Abia',
    title: 'Penjaga Kaki Dian Emas',
    role: 'priest',
    x: -347.5,
    y: -340.0,
    z: -429.4,
    yaw: 0.12,
    dialogue:
      'Setiap pagi dan senja kami menuangkan minyak zaitun murni ke dalam kaki dian emas tujuh cabang agar terang di Bait Allah tidak pernah padam.',
    patrolAxis: 'x',
    patrolSpan: 2.2,
    patrolSpeed: 0.35,
  },
  {
    id: 'st_priest_bread',
    name: 'Imam Eleazar',
    title: 'Pelayan Meja Roti Sajian',
    role: 'priest',
    x: -353.8,
    y: -340.0,
    z: -421.6,
    yaw: -0.4,
    dialogue:
      'Dua belas roti sajian disusun rapi di atas meja kayu akasia berlapis emas sebagai tanda syukur dua belas suku Israel.',
  },
  {
    id: 'st_levite_pillar',
    name: 'Penjaga Lewi Mikha',
    title: 'Penjaga Menara Pilar Tangga',
    role: 'levite_guard',
    x: -332.8,
    y: -340.0,
    z: -436.2,
    yaw: Math.PI * 0.25,
    dialogue:
      'Melalui pilar tangga batu di belakangku ini, kau dapat turun menuju Balai Kisah & Artefak Alkitab yang menyimpan naskah dan pusaka para leluhur.',
  },
  {
    id: 'st_levite_musician',
    name: 'Pemusik Lewi Asaf',
    title: 'Pemain Kecapi Bait Allah',
    role: 'psalmist',
    x: -335.8,
    y: -340.0,
    z: -417.6,
    yaw: -Math.PI * 0.35,
    dialogue:
      'Dengan kecapi kayu aras (kinnor), kaum Lewi menaikkan mazmur syukur sepanjang ibadah di serambi Bait Salomo.',
  },
];

/** Period-accurate Biblical servants stationed inside Balai Kisah & Artefak Alkitab (y = -395.0m) */
export const BIBLE_ARCHIVE_NPCS: BiblicalNpcSpec[] = [
  {
    id: 'ba_scribe_north',
    name: 'Ahli Taurat Ezra',
    title: 'Penyalin Gulungan Suci (Sofer)',
    role: 'scribe',
    x: -355.0,
    y: -395.0,
    z: -434.2,
    yaw: Math.PI * 0.96,
    dialogue:
      'Setiap huruf pada gulungan perkamen disalin dengan teliti menggunakan pena buluh dan tinta hitam agar kisah Penciptaan, Nuh, Abraham, dan Yusuf tetap terjaga.',
    patrolAxis: 'x',
    patrolSpan: 3.6,
    patrolSpeed: 0.28,
  },
  {
    id: 'ba_scribe_west',
    name: 'Ahli Taurat Barukh',
    title: 'Penjaga Catatan Para Nabi',
    role: 'scribe',
    x: -378.8,
    y: -395.0,
    z: -425.0,
    yaw: Math.PI * 0.5,
    dialogue:
      'Di relung barat ini tersimpan kisah pembebasan Musa di Gunung Sinai serta kesetiaan doa nabi Daniel di Babilonia.',
  },
  {
    id: 'ba_custodian_tablets',
    name: 'Imam Penjaga Simei',
    title: 'Kurator Artefak Perjanjian',
    role: 'priest',
    x: -341.0,
    y: -395.0,
    z: -415.8,
    yaw: -0.18,
    dialogue:
      'Batu-batu perjanjian, tongkat badam Harun, dan buli-buli manna ini dirawat tanpa sentuhan modern agar kau merasakan suasana asli masa Alkitab.',
    patrolAxis: 'x',
    patrolSpan: 3.2,
    patrolSpeed: 0.3,
  },
  {
    id: 'ba_guard_pillar',
    name: 'Penjaga Lewi Obed',
    title: 'Penjaga Pilar Tangga Tengah',
    role: 'levite_guard',
    x: -350.2,
    y: -395.0,
    z: -429.4,
    yaw: Math.PI * 0.25,
    dialogue:
      'Naiklah kembali melalui tangga pilar spiral di tengah balai apabila engkau hendak kembali ke ruang utama Bait Allah Zaman Salomo.',
  },
  {
    id: 'ba_psalmist_south',
    name: 'Pemazmur Heman',
    title: 'Pelantun Kidung & Kecapi',
    role: 'psalmist',
    x: -365.5,
    y: -395.0,
    z: -415.8,
    yaw: 0.22,
    dialogue:
      'Dengarkan gema kinnor kuno di dekat artefak Mazmur Daud serta gulungan perkamen kisah Ratu Ester.',
  },
];

export function isInsideBibleArchive(x: number, y: number, z: number): boolean {
  const b = BIBLE_ARCHIVE_BOUNDS;
  return (
    y <= -370 &&
    x >= b.minX - 16 &&
    x <= b.maxX + 16 &&
    z >= b.minZ - 16 &&
    z <= b.maxZ + 16
  );
}

export function getBibleArchiveFloorHeightAt(_x: number, _z: number): number {
  return BIBLE_ARCHIVE_BOUNDS.floorY;
}

export function getBibleArchiveDistrictLabelAt(x: number, z: number): string {
  if (x <= -373) return 'Relung Sinai & Para Nabi · Arsip Alkitab';
  if (z >= -414) return 'Sayap Artefak Suci · Balai Alkitab';
  if (z <= -436) return 'Galeri Leluhur & Penciptaan · Balai Alkitab';
  return 'Balai Kisah & Artefak Alkitab';
}

export interface BibleArchivePortalHit {
  mode: 'descend' | 'ascend';
  distance: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  label: string;
}

export function findNearestBibleArchivePortal(
  x: number,
  y: number,
  z: number,
  maxDist = 4.9,
): BibleArchivePortalHit | null {
  const b = BIBLE_ARCHIVE_BOUNDS;
  // Upper portal at the sculpted Pillar Staircase inside Solomon's Temple (-340m)
  if (y > -355 && y < -320) {
    const d = Math.hypot(x - b.solomonPillarX, z - b.solomonPillarZ);
    if (d <= maxDist + 1.0) {
      return {
        mode: 'descend',
        distance: d,
        targetX: b.archiveSpawnX,
        targetY: b.archiveSpawnY,
        targetZ: b.archiveSpawnZ,
        targetYaw: b.archiveSpawnYaw,
        label: 'Turun Tangga Pilar → Balai Kisah & Artefak Alkitab',
      };
    }
  }
  // Lower portal at the central spiral return pillar inside Bible Archive Hall (-395m)
  if (isInsideBibleArchive(x, y, z)) {
    const d = Math.hypot(x - b.pillarX, z - b.pillarZ);
    if (d <= maxDist + 1.2) {
      return {
        mode: 'ascend',
        distance: d,
        targetX: b.solomonReturnX,
        targetY: b.solomonReturnY,
        targetZ: b.solomonReturnZ,
        targetYaw: b.solomonReturnYaw,
        label: 'Naik Tangga Pilar → Bait Allah Zaman Salomo',
      };
    }
  }
  return null;
}

export function findNearestBibleArchiveExhibit(
  x: number,
  y: number,
  z: number,
  maxDist = 5.4,
): { exhibit: BibleArchiveExhibitSpec; distance: number } | null {
  if (!isInsideBibleArchive(x, y, z)) return null;
  let best: { exhibit: BibleArchiveExhibitSpec; distance: number } | null = null;
  for (const ex of BIBLE_ARCHIVE_EXHIBITS) {
    const d = Math.hypot(x - ex.spotX, z - ex.spotZ);
    if (d <= maxDist && (!best || d < best.distance)) {
      best = { exhibit: ex, distance: d };
    }
  }
  return best;
}

export function findNearestBiblicalNpc(
  x: number,
  y: number,
  z: number,
  maxDist = 4.2,
): { npc: BiblicalNpcSpec; distance: number } | null {
  const list = isInsideBibleArchive(x, y, z)
    ? BIBLE_ARCHIVE_NPCS
    : y <= -320 && y >= -355
      ? SOLOMON_TEMPLE_NPCS
      : null;
  if (!list) return null;
  let best: { npc: BiblicalNpcSpec; distance: number } | null = null;
  for (const npc of list) {
    const d = Math.hypot(x - npc.x, z - npc.z);
    if (d <= maxDist && (!best || d < best.distance)) {
      best = { npc, distance: d };
    }
  }
  return best;
}

export function resolveBibleArchiveCollision(
  x: number,
  y: number,
  z: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  if (!isInsideBibleArchive(x, y, z)) {
    return { x, z, collided: false };
  }
  const b = BIBLE_ARCHIVE_BOUNDS;
  let nx = x;
  let nz = z;
  let collided = false;

  // Perimeter carved limestone walls
  const minX = b.minX + 1.4 + radius;
  const maxX = b.maxX - 1.4 - radius;
  const minZ = b.minZ + 1.6 + radius;
  const maxZ = b.maxZ - 1.6 - radius;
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

  // Central spiral staircase pillar
  pushOutCircle(b.pillarX, b.pillarZ, b.pillarRadius);

  // Structural side arcade columns
  for (const colX of [-331.0, -341.0, -355.0, -369.0, -379.0]) {
    pushOutCircle(colX, -437.5, 0.85);
    pushOutCircle(colX, -412.5, 0.85);
  }

  // Sculpted artifact display pedestals
  for (const ex of BIBLE_ARCHIVE_EXHIBITS) {
    pushOutCircle(ex.pedestalX, ex.pedestalZ, 1.05);
  }

  return { x: nx, z: nz, collided };
}

export function clampBibleArchiveCamera(
  _ox: number,
  _oy: number,
  _oz: number,
  tx: number,
  ty: number,
  tz: number,
): { x: number; y: number; z: number; clamped: boolean } {
  const b = BIBLE_ARCHIVE_BOUNDS;
  let x = tx;
  let y = ty;
  let z = tz;
  let clamped = false;

  const minX = b.minX + 0.9;
  const maxX = b.maxX - 0.9;
  const minZ = b.minZ + 0.9;
  const maxZ = b.maxZ - 0.9;
  if (x < minX) { x = minX; clamped = true; }
  if (x > maxX) { x = maxX; clamped = true; }
  if (z < minZ) { z = minZ; clamped = true; }
  if (z > maxZ) { z = maxZ; clamped = true; }

  const minY = b.floorY + 0.65;
  const maxY = b.ceilingY - 1.35;
  if (y < minY) { y = minY; clamped = true; }
  if (y > maxY) { y = maxY; clamped = true; }

  return { x, y, z, clamped };
}
