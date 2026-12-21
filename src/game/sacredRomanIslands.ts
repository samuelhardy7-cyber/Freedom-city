import type { IslandColliderSpec } from './polarDesertIslands';

export type SacredRomanZone =
  | 'ocean'
  | 'pier'
  | 'beach'
  | 'olive_hills'
  | 'jordan_pool'
  | 'jordan_water'
  | 'betlehem'
  | 'zaitun'
  | 'perjamuan'
  | 'golgota'
  | 'makam_kosong'
  | 'roman_tersorium'
  | 'armor_of_god'
  | 'roman_amphitheater';

export interface SacredRomanTerrainHit {
  onIsland: boolean;
  onPier: boolean;
  isDry: boolean;
  inJordanWater: boolean;
  y: number;
  waterSurfaceY: number;
  zone: SacredRomanZone;
  coastRadius: number;
  radialT: number;
}

export type HistoricalStationId =
  | 'betlehem'
  | 'galilea'
  | 'zaitun'
  | 'perjamuan'
  | 'golgota'
  | 'makam_kosong'
  | 'roman_tersorium'
  | 'armor_of_god'
  | 'roman_amphitheater';

export interface HistoricalStationSpec {
  id: HistoricalStationId;
  order: number;
  title: string;
  subtitle: string;
  eraLabel: string;
  category: 'perjalanan_yesus' | 'sejarah_romawi';
  plaqueX: number;
  plaqueZ: number;
  plaqueYaw: number;
  reference: string;
  summary: string;
  highlights: string[];
  accentHex: string;
  diagramKind:
    | 'star'
    | 'wave'
    | 'olive'
    | 'chalice'
    | 'cross'
    | 'tomb'
    | 'tersorium'
    | 'armor'
    | 'amphitheater';
}

/**
 * Pulau Ziarah & Sejarah Romawi (Perjalanan Yesus & Tersorium).
 * Placed in verified northwest open ocean:
 *  - >= 268m from Aero Highland
 *  - >= 330m from Kota Jayakarta
 *  - >= 215m from Pulau Samudra Barat
 *  - >= 225m from airport_highland
 *  - >= 521m from Pulau Kutub Utara
 */
export const SACRED_ROMAN_ISLAND = {
  id: 'island_sacred_roman',
  name: 'Pulau Ziarah & Sejarah Romawi',
  cx: -355,
  cz: -425,
  radius: 66,
  maxScanRadius: 74,
  pier: {
    minX: -299,
    maxX: -279,
    minZ: -428.5,
    maxZ: -421.5,
    y: 0.28,
  },
  betlehemPos: { x: -317, z: -425 },
  jordanPoolPos: { x: -341, z: -456, radius: 10.6, waterY: 1.65 },
  zaitunPos: { x: -375, z: -453 },
  perjamuanPos: { x: -354, z: -425 },
  golgotaPos: { x: -393, z: -418, height: 12.6 },
  makamPos: { x: -383, z: -391 },
  tersoriumPos: { x: -332, z: -395 },
  armorOfGodPos: { x: -356, z: -384 },
  amphitheaterPos: { x: -319, z: -449 },
} as const;

export const HISTORICAL_STATIONS: HistoricalStationSpec[] = [
  {
    id: 'betlehem',
    order: 1,
    title: 'Kelahiran di Betlehem',
    subtitle: 'Palungan Sederhana & Bintang Timur',
    eraLabel: 'sekitar 4–6 SM · Yudea',
    category: 'perjalanan_yesus',
    plaqueX: -312.0,
    plaqueZ: -421.8,
    plaqueYaw: Math.PI * 0.5,
    reference: 'Lukas 2:1–20 · Matius 2:1–11',
    summary:
      'Awal perjalanan Yesus dimulai secara sederhana di sebuah palungan di Betlehem, kota kecil di selatan Yerusalem. Kisah ini dikenal sebagai lambang kerendahan hati dan pengharapan bagi banyak orang.',
    highlights: [
      'Betlehem berada di dataran tinggi berbatu kapur khas Yudea.',
      'Pada masa Kaisar Agustus dilakukan sensus penduduk di wilayah Kekaisaran Romawi.',
      'Para gembala menjadi orang-orang pertama yang menerima kabar kelahiran tersebut.',
    ],
    accentHex: '#f59e0b',
    diagramKind: 'star',
  },
  {
    id: 'galilea',
    order: 2,
    title: 'Pembaptisan & Danau Galilea',
    subtitle: 'Sungai Yordan dan Pelayanan di Pesisir',
    eraLabel: 'sekitar 27–30 M · Galilea',
    category: 'perjalanan_yesus',
    plaqueX: -334.0,
    plaqueZ: -446.5,
    plaqueYaw: Math.PI * 0.25,
    reference: 'Matius 3:13–17 · Markus 1:16–20',
    summary:
      'Di Sungai Yordan Yesus dibaptis oleh Yohanes Pembaptis, lalu memulai pelayanan-Nya di sekitar Danau Galilea. Di pesisir danau inilah para nelayan dipanggil menjadi murid pertama.',
    highlights: [
      'Perahu nelayan kayu Galilea abad ke-1 ditemukan arkeolog pada 1986 dengan konstruksi papan lengkung.',
      'Danau Galilea menjadi pusat pengajaran tentang kasih, belas kasihan, dan perdamaian.',
      'Sungai Yordan berfungsi sebagai jalur penting dan lambang pembaruan hidup.',
    ],
    accentHex: '#14b8a6',
    diagramKind: 'wave',
  },
  {
    id: 'zaitun',
    order: 3,
    title: 'Khotbah di Bukit & Taman Zaitun',
    subtitle: 'Pengajaran Kasih & Doa di Getsemani',
    eraLabel: 'sekitar 28–30 M · Yerusalem',
    category: 'perjalanan_yesus',
    plaqueX: -367.5,
    plaqueZ: -446.0,
    plaqueYaw: -Math.PI * 0.7,
    reference: 'Matius 5–7 · Lukas 22:39–46',
    summary:
      'Di lereng perbukitan yang teduh oleh pohon-pohon zaitun, Yesus menyampaikan Khotbah di Bukit tentang kebahagiaan sejati dan pengampunan. Menjelang akhir perjalanan-Nya, Ia juga berdoa dengan tekun di Taman Getsemani.',
    highlights: [
      'Pohon zaitun Mediterania dapat hidup ratusan tahun dengan batang berpilin yang khas.',
      'Ajaran inti menekankan kerendahan hati, kemurahan hati, dan membawa damai.',
      'Getsemani berarti “tempat pemerasan minyak zaitun” di kaki Bukit Zaitun.',
    ],
    accentHex: '#84cc16',
    diagramKind: 'olive',
  },
  {
    id: 'perjamuan',
    order: 4,
    title: 'Perjamuan Terakhir (Ruang Atas)',
    subtitle: 'Meja Persaudaraan & Pesan Pengabdian',
    eraLabel: 'sekitar 30 M · Yerusalem',
    category: 'perjalanan_yesus',
    plaqueX: -346.5,
    plaqueZ: -421.8,
    plaqueYaw: Math.PI * 0.5,
    reference: 'Yohanes 13:1–35 · Lukas 22:7–20',
    summary:
      'Di sebuah ruang atas berpilar batu kapur, Yesus berkumpul bersama dua belas murid-Nya untuk perjamuan Paskah terakhir. Ia membasuh kaki mereka sebagai teladan kepemimpinan yang melayani dan saling mengasihi.',
    highlights: [
      'Meja makan abad ke-1 biasanya berbentuk rendah dengan bantal atau bangku batu.',
      'Roti tak beragi dan cawan melambangkan persaudaraan serta pengingat perjanjian baru.',
      'Pesan utama yang ditinggalkan: “Saling mengasihilah seperti Aku telah mengasihi kamu.”',
    ],
    accentHex: '#eab308',
    diagramKind: 'chalice',
  },
  {
    id: 'golgota',
    order: 5,
    title: 'Bukit Golgota & Jalan Salib',
    subtitle: 'Puncak Batu Kapur di Luar Tembok Kota',
    eraLabel: 'sekitar 30–33 M · Yudea Romawi',
    category: 'perjalanan_yesus',
    plaqueX: -383.5,
    plaqueZ: -418.0,
    plaqueYaw: Math.PI * 0.5,
    reference: 'Lukas 23:26–46 · Yohanes 19:17–30',
    summary:
      'Perjalanan penderitaan melintasi jalan berbatu menuju Bukit Golgota di luar gerbang Yerusalem pada masa pemerintahan prefek Romawi Pontius Pilatus. Dalam tradisi Kristen, peristiwa ini menjadi pusat makna pengorbanan dan pengampunan.',
    highlights: [
      'Golgota berasal dari bahasa Aram yang berarti “tempat tengkorak”.',
      'Catatan abad ke-1 juga menyebut pemberian cairan asam (posca/cuka anggur) dengan spons pada tangkai.',
      'Wilayah Yudea saat itu berada di bawah administrasi Kekaisaran Romawi.',
    ],
    accentHex: '#d97706',
    diagramKind: 'cross',
  },
  {
    id: 'makam_kosong',
    order: 6,
    title: 'Makam Kosong & Taman Kebangkitan',
    subtitle: 'Batu Penutup Terguling & Harapan Baru',
    eraLabel: 'sekitar 30–33 M · Yerusalem',
    category: 'perjalanan_yesus',
    plaqueX: -376.5,
    plaqueZ: -391.0,
    plaqueYaw: Math.PI * 0.5,
    reference: 'Matius 28:1–10 · Yohanes 20:1–18',
    summary:
      'Di sebuah taman tenang dekat bukit, terdapat makam yang dipahat ke dalam dinding batu kapur dengan penutup batu bundar (golal). Pada pagi hari ketiga, batu itu ditemukan terguling dan makam kosong menjadi simbol kebangkitan serta harapan.',
    highlights: [
      'Arsitektur makam batu abad ke-1 di Yudea memakai roda batu pipih yang digulingkan di rel sempit.',
      'Pergola taman dan tanaman lili putih melambangkan kedamaian dan awal baru.',
      'Banyak peziarah menjadikan kisah ini penutup yang penuh pengharapan dari perjalanan Yesus.',
    ],
    accentHex: '#38bdf8',
    diagramKind: 'tomb',
  },
  {
    id: 'roman_tersorium',
    order: 7,
    title: 'Paviliun Romawi: Tersorium (Xylospongium)',
    subtitle: 'Sejarah Sanitasi & Kehidupan Harian Era Romawi Abad ke-1',
    eraLabel: 'Abad ke-1 – ke-2 M · Kekaisaran Romawi',
    category: 'sejarah_romawi',
    plaqueX: -324.8,
    plaqueZ: -392.2,
    plaqueYaw: Math.PI * 0.5,
    reference: 'Seneca (Epistulae 70.20) · Arkeologi Forica Romawi',
    summary:
      'Tersorium (juga disebut xylospongium, dari bahasa Yunani xylon = kayu dan spongos = spons) adalah alat kebersihan Romawi kuno berupa spons laut alami yang diikatkan pada ujung tongkat kayu. Paviliun ini menjelaskan infrastruktur sanitasi masyarakat Romawi pada abad yang sama dengan perjalanan Yesus.',
    highlights: [
      'Digunakan bersama saluran air mengalir (euripus) di toilet umum Romawi (forica) yang terhubung dengan akuaduk.',
      'Setelah dipakai, tongkat spons dibilas pada saluran air mengalir lalu direndam di wadah berisi air garam atau cuka (acetum).',
      'Kajian arkeologi modern (mis. Gemma Jansen) mendiskusikan apakah tersorium dipakai langsung untuk kebersihan pribadi atau juga sebagai sikat pembersih bangku batu marmer.',
      'Menariknya, bahan yang mirip (spons laut dan cuka/posca) juga muncul dalam keseharian prajurit Romawi abad ke-1 — menunjukkan keterkaitan budaya zaman itu.',
    ],
    accentHex: '#e11d48',
    diagramKind: 'tersorium',
  },
  {
    id: 'armor_of_god',
    order: 8,
    title: 'Perlengkapan Senjata Allah',
    subtitle: 'Baju Zirah Kebenaran, Perisai Iman & Pedang Roh',
    eraLabel: 'sekitar 60–62 M · Surat Rasul Paulus',
    category: 'perjalanan_yesus',
    plaqueX: -356.0,
    plaqueZ: -391.2,
    plaqueYaw: Math.PI,
    reference: 'Efesus 6:10–17',
    summary:
      'Monumen ksatria Romawi di tebing fajar yang menggambarkan enam perlengkapan rohani dari Efesus 6:10–17. Setiap bagian baju zirah prajurit Romawi abad ke-1 digunakan sebagai teladan keteguhan iman, kebenaran, kedamaian, dan Firman Allah.',
    highlights: [
      'Ketopong Keselamatan: Melindungi pikiran kita dengan keyakinan bahwa kita diselamatkan oleh Yesus Kristus.',
      'Baju Zirah Kebenaran: Menjaga hati dan pikiran kita tetap hidup dalam kebenaran.',
      'Ikat Pinggang Kebenaran: Menjaga hidup kita tertib, jujur, dan menaati Firman Tuhan.',
      'Perisai Iman: Memadamkan semua panah api dari si jahat, seperti keraguan, takut, dan godaan.',
      'Pedang Roh: Yaitu Firman Allah. Senjata untuk melawan segala pencobaan.',
      'Kasut Siap Memberitakan Injil: Membuat kita selalu siap berjalan dan memberitakan kabar baik tentang Yesus Kristus.',
    ],
    accentHex: '#dc2626',
    diagramKind: 'armor',
  },
  {
    id: 'roman_amphitheater',
    order: 9,
    title: 'Pembangunan Amfiteater & Kota Romawi Kuno',
    subtitle: 'Arsitektur Lengkung Batu, Derek Roda & Akuaduk',
    eraLabel: 'Abad ke-1 M · Rekayasa Kekaisaran Romawi',
    category: 'sejarah_romawi',
    plaqueX: -321.2,
    plaqueZ: -440.8,
    plaqueYaw: Math.PI * 0.05,
    reference: 'Vitruvius (De Architectura) · Rekonstruksi Polyspaston',
    summary:
      'Area rekonstruksi pembangunan amfiteater batu kapur bertingkat khas Romawi lengkap dengan perancah kayu, rangka kayu lengkung (armatura), derek roda pengangkat batu raksasa (polyspaston), kereta batu, dan jalur akuaduk di kejauhan.',
    highlights: [
      'Struktur lengkung bertingkat (fornices) mendistribusikan beban batu berat agar bangunan tahan gempa dan kokoh ratusan tahun.',
      'Derek roda kayu raksasa (polyspaston) digerakkan tenaga pekerja untuk mengangkat balok batu travertine ke lantai atas.',
      'Rangka kayu setengah lingkaran (armatura) menopang batu-batu lengkungan hingga batu kunci (keystone) terpasang.',
      'Akuaduk berbaris lengkung menyalurkan air bersih melintasi lembah ke kota, pemandian, dan fasilitas umum (forica).',
    ],
    accentHex: '#f59e0b',
    diagramKind: 'amphitheater',
  },
];

function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function getSacredRomanCoastRadiusAtAngle(angle: number): number {
  const eastCove = -2.2 * Math.exp(-Math.pow(Math.sin(angle * 0.5), 2) * 5.0);
  const westHeadland = 4.2 * Math.exp(-Math.pow(Math.sin((angle - Math.PI) * 0.5), 2) * 3.0);
  const northBay = -1.6 * Math.exp(-Math.pow(Math.sin((angle + Math.PI * 0.5) * 0.5), 2) * 4.0);
  const organic =
    2.4 * Math.cos(angle * 2 - 0.35) +
    1.8 * Math.sin(angle * 3 + 0.5) +
    1.0 * Math.cos(angle * 5 - 0.6);
  return 62.5 + eastCove + westHeadland + northBay + organic;
}

export function getSacredRomanHeightAndZoneAt(
  x: number,
  z: number,
  referenceY?: number,
  includePier = true,
  includePlatforms = true,
): SacredRomanTerrainHit {
  const isl = SACRED_ROMAN_ISLAND;
  const dx = x - isl.cx;
  const dz = z - isl.cz;
  const dist = Math.hypot(dx, dz);

  if (dist > isl.maxScanRadius + 10) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      inJordanWater: false,
      y: 0,
      waterSurfaceY: isl.jordanPoolPos.waterY,
      zone: 'ocean',
      coastRadius: isl.radius,
      radialT: 2,
    };
  }

  if (
    includePier &&
    x >= isl.pier.minX &&
    x <= isl.pier.maxX &&
    z >= isl.pier.minZ &&
    z <= isl.pier.maxZ &&
    (referenceY === undefined || referenceY >= -0.22)
  ) {
    return {
      onIsland: true,
      onPier: true,
      isDry: true,
      inJordanWater: false,
      y: isl.pier.y,
      waterSurfaceY: isl.jordanPoolPos.waterY,
      zone: 'pier',
      coastRadius: isl.radius,
      radialT: 0.9,
    };
  }

  const angle = Math.atan2(dz, dx);
  const coastR = getSacredRomanCoastRadiusAtAngle(angle);
  const shoreOuterR = coastR + 4.4;

  if (dist > shoreOuterR) {
    return {
      onIsland: false,
      onPier: false,
      isDry: false,
      inJordanWater: false,
      y: 0,
      waterSurfaceY: isl.jordanPoolPos.waterY,
      zone: 'ocean',
      coastRadius: coastR,
      radialT: dist / coastR,
    };
  }

  const radialT = dist / coastR;
  let y = 0;
  if (radialT >= 0.91) {
    const st = smoothstep01(0.91, 1.07, radialT);
    y = 0.16 - st * 0.68;
  } else if (radialT >= 0.72) {
    const bt = smoothstep01(0.91, 0.72, radialT);
    y = 0.16 + bt * 1.64;
  } else {
    y = 1.8;
  }

  const uplandMask = 1 - smoothstep01(0.68, 0.91, radialT);

  // Rolling Judean olive hills + elevated Golgotha ridge on the west side
  const dGolgota = Math.hypot((x - isl.golgotaPos.x) * 0.95, (z - isl.golgotaPos.z) * 0.9);
  const golgotaBoost = 10.6 * Math.exp(-(dGolgota * dGolgota) / 210.0);

  const dZaitun = Math.hypot((x - (-382)) * 0.9, (z - (-458)) * 0.95);
  const zaitunBoost = 4.6 * Math.exp(-(dZaitun * dZaitun) / 260.0);

  const gentleUndulation =
    0.58 * Math.sin(dx * 0.08 + 0.4) * Math.cos(dz * 0.075 - 0.3) +
    0.32 * Math.cos(dz * 0.12 + dx * 0.05);

  y += uplandMask * Math.max(0, golgotaBoost + zaitunBoost + gentleUndulation);

  // Keep east pier landing corridor smooth & walkable
  if (dx > 28 && Math.abs(dz) < 8.5) {
    const corrT = (1 - smoothstep01(3.5, 8.5, Math.abs(dz))) * smoothstep01(28, 38, dx);
    const targetY = radialT >= 0.91 ? y : 0.95 + (1 - smoothstep01(0.72, 0.91, radialT)) * 0.85;
    y = y * (1 - corrT * 0.85) + targetY * (corrT * 0.85);
  }

  // Flat terraces for each major historical landmark so floors, columns, and NPCs sit flush
  const flattenTerrace = (tx: number, tz: number, innerR: number, outerR: number, targetY: number) => {
    const d = Math.hypot(x - tx, z - tz);
    if (d < outerR) {
      const t = 1 - smoothstep01(innerR, outerR, d);
      y = y * (1 - t) + targetY * t;
    }
    return d;
  };

  const dBetlehem = flattenTerrace(isl.betlehemPos.x, isl.betlehemPos.z, 6.2, 10.5, 1.9);
  const dPerjamuan = flattenTerrace(isl.perjamuanPos.x, isl.perjamuanPos.z, 7.6, 12.0, 2.05);
  const dZaitunTerrace = flattenTerrace(isl.zaitunPos.x, isl.zaitunPos.z, 6.8, 11.5, 2.85);
  const dMakam = flattenTerrace(isl.makamPos.x, isl.makamPos.z, 6.6, 11.0, 2.35);
  const dTersorium = flattenTerrace(isl.tersoriumPos.x, isl.tersoriumPos.z, 8.6, 13.0, 2.0);
  const dArmorOfGod = flattenTerrace(isl.armorOfGodPos.x, isl.armorOfGodPos.z, 7.6, 11.8, 2.25);
  const dAmphitheater = flattenTerrace(isl.amphitheaterPos.x, isl.amphitheaterPos.z, 10.6, 15.2, 2.05);
  // Golgotha crest plateau
  if (dGolgota < 6.8) {
    const flatTop = 1 - smoothstep01(3.8, 6.8, dGolgota);
    y = y * (1 - flatTop) + 8.6 * flatTop;
  }

  // Jordan River / Sea of Galilee turquoise basin on the north terrace
  const jDx = (x - isl.jordanPoolPos.x) * 0.95;
  const jDz = (z - isl.jordanPoolPos.z) * 1.1;
  const dJordan = Math.hypot(jDx, jDz);
  const jordanOuterR = isl.jordanPoolPos.radius + 4.4;
  let inJordanWater = false;
  if (dJordan < jordanOuterR) {
    const bankT = 1 - smoothstep01(isl.jordanPoolPos.radius - 1.2, jordanOuterR, dJordan);
    y = y * (1 - bankT) + 1.9 * bankT;
    if (dJordan < isl.jordanPoolPos.radius - 1.8) {
      const bowlT = 1 - smoothstep01(2.2, isl.jordanPoolPos.radius - 1.8, dJordan);
      const bedY = 1.65 - 0.72 * (0.25 + 0.75 * bowlT);
      y = Math.min(y, bedY);
      inJordanWater = y < isl.jordanPoolPos.waterY - 0.14;
    }
  }

  // Raised architectural podium surfaces so player & NPC shoes always stand ON TOP of stone floors
  if (includePlatforms) {
    if (dPerjamuan < 8.1) {
      const stepT = 1 - smoothstep01(7.15, 8.0, dPerjamuan);
      y += stepT * 0.30;
    }
    if (dTersorium < 9.0) {
      const stepT = 1 - smoothstep01(8.05, 8.9, dTersorium);
      y += stepT * 0.35;
    }
    if (dZaitunTerrace < 1.35) {
      const daisT = 1 - smoothstep01(0.95, 1.35, dZaitunTerrace);
      y += daisT * 0.42;
    }
  }

  let zone: SacredRomanZone = 'olive_hills';
  if (y < -0.05) {
    zone = 'ocean';
  } else if (inJordanWater) {
    zone = 'jordan_water';
  } else if (dJordan < jordanOuterR) {
    zone = 'jordan_pool';
  } else if (dTersorium < 10.5) {
    zone = 'roman_tersorium';
  } else if (dArmorOfGod < 9.5) {
    zone = 'armor_of_god';
  } else if (dAmphitheater < 12.2) {
    zone = 'roman_amphitheater';
  } else if (dMakam < 8.5) {
    zone = 'makam_kosong';
  } else if (dGolgota < 11.5) {
    zone = 'golgota';
  } else if (dPerjamuan < 9.5) {
    zone = 'perjamuan';
  } else if (dZaitunTerrace < 9.5) {
    zone = 'zaitun';
  } else if (dBetlehem < 8.2) {
    zone = 'betlehem';
  } else if (radialT >= 0.74 && y < 2.15) {
    zone = 'beach';
  }

  return {
    onIsland: true,
    onPier: false,
    isDry: y >= -0.05 && !inJordanWater,
    inJordanWater,
    y,
    waterSurfaceY: isl.jordanPoolPos.waterY,
    zone,
    coastRadius: coastR,
    radialT,
  };
}

export function isOnSacredRomanIsland(
  x: number,
  z: number,
  referenceY?: number,
): boolean {
  const hit = getSacredRomanHeightAndZoneAt(x, z, referenceY);
  return hit.onIsland && hit.isDry;
}

export function getSacredRomanIslandColliders(): IslandColliderSpec[] {
  const isl = SACRED_ROMAN_ISLAND;
  return [
    // Bethlehem grotto rear wall & wooden manger
    {
      id: 'sacred_betlehem_grotto_back',
      minX: isl.betlehemPos.x - 4.4,
      maxX: isl.betlehemPos.x - 2.6,
      minZ: isl.betlehemPos.z - 4.1,
      maxZ: isl.betlehemPos.z + 4.1,
      minY: 1.4,
      maxY: 6.4,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'sacred_betlehem_manger',
      minX: isl.betlehemPos.x - 0.75,
      maxX: isl.betlehemPos.x + 0.75,
      minZ: isl.betlehemPos.z - 1.15,
      maxZ: isl.betlehemPos.z + 1.15,
      minY: 1.8,
      maxY: 3.1,
      kind: 'prop',
      blocksCamera: false,
    },
    // Cenacle / Last Supper central long table (walkable around all 4 sides)
    {
      id: 'sacred_perjamuan_table',
      minX: isl.perjamuanPos.x - 3.6,
      maxX: isl.perjamuanPos.x + 3.6,
      minZ: isl.perjamuanPos.z - 1.0,
      maxZ: isl.perjamuanPos.z + 1.0,
      minY: 2.1,
      maxY: 3.5,
      kind: 'prop',
      blocksCamera: false,
    },
    // Empty tomb walkable cave walls (hollow U-shape: rear west, north, south; front east doorway wide open!)
    {
      id: 'sacred_makam_wall_back',
      minX: isl.makamPos.x - 7.8,
      maxX: isl.makamPos.x - 6.6,
      minZ: isl.makamPos.z - 4.4,
      maxZ: isl.makamPos.z + 4.4,
      minY: 1.8,
      maxY: 7.4,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'sacred_makam_wall_north',
      minX: isl.makamPos.x - 7.2,
      maxX: isl.makamPos.x - 1.3,
      minZ: isl.makamPos.z - 4.4,
      maxZ: isl.makamPos.z - 3.3,
      minY: 1.8,
      maxY: 7.0,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'sacred_makam_wall_south',
      minX: isl.makamPos.x - 7.2,
      maxX: isl.makamPos.x - 1.3,
      minZ: isl.makamPos.z + 3.3,
      maxZ: isl.makamPos.z + 4.4,
      minY: 1.8,
      maxY: 7.0,
      kind: 'building',
      blocksCamera: true,
    },
    // Rock-cut 1st-century burial bench (arcosolium) inside north side of cave
    {
      id: 'sacred_makam_burial_bench',
      minX: isl.makamPos.x - 6.1,
      maxX: isl.makamPos.x - 2.6,
      minZ: isl.makamPos.z - 3.3,
      maxZ: isl.makamPos.z - 1.85,
      minY: 2.0,
      maxY: 3.4,
      kind: 'prop',
      blocksCamera: false,
    },
    // Rolled circular sealing stone (golal) parked clear on south groove rail
    {
      id: 'sacred_makam_golal',
      minX: isl.makamPos.x - 1.25,
      maxX: isl.makamPos.x - 0.15,
      minZ: isl.makamPos.z + 1.55,
      maxZ: isl.makamPos.z + 4.3,
      minY: 1.8,
      maxY: 5.4,
      kind: 'prop',
      blocksCamera: false,
    },
    // Golgotha central cross pedestal
    {
      id: 'sacred_golgota_cross_base',
      minX: isl.golgotaPos.x - 1.0,
      maxX: isl.golgotaPos.x + 1.0,
      minZ: isl.golgotaPos.z - 3.5,
      maxZ: isl.golgotaPos.z + 3.5,
      minY: 7.8,
      maxY: 14.5,
      kind: 'prop',
      blocksCamera: false,
    },
    // Roman Tersorium curved latrine rear wall & stone bench
    {
      id: 'sacred_tersorium_wall_w',
      minX: isl.tersoriumPos.x - 5.9,
      maxX: isl.tersoriumPos.x - 3.25,
      minZ: isl.tersoriumPos.z - 5.2,
      maxZ: isl.tersoriumPos.z + 5.2,
      minY: 1.5,
      maxY: 7.2,
      kind: 'building',
      blocksCamera: true,
    },
    // Marble display pedestal for the Xylospongium / Tersorium
    {
      id: 'sacred_tersorium_pedestal',
      minX: isl.tersoriumPos.x - 0.9,
      maxX: isl.tersoriumPos.x + 0.9,
      minZ: isl.tersoriumPos.z - 0.9,
      maxZ: isl.tersoriumPos.z + 0.9,
      minY: 2.0,
      maxY: 3.9,
      kind: 'prop',
      blocksCamera: false,
    },
    // Roman Tersorium outer red marble fluted columns
    ...[
      [-4.2, -4.6],
      [-4.2, 4.6],
      [4.2, -4.6],
      [4.2, 4.6],
      [0.0, -5.8],
      [0.0, 5.8],
    ].map(([dx, dz], idx): IslandColliderSpec => ({
      id: `sacred_tersorium_col_${idx}`,
      minX: isl.tersoriumPos.x + dx - 0.45,
      maxX: isl.tersoriumPos.x + dx + 0.45,
      minZ: isl.tersoriumPos.z + dz - 0.45,
      maxZ: isl.tersoriumPos.z + dz + 0.45,
      minY: 2.0,
      maxY: 7.4,
      kind: 'prop',
      blocksCamera: false,
    })),
    // Perjamuan Terakhir 8 fluted columns
    ...Array.from({ length: 8 }, (_, i): IslandColliderSpec => {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const cx = isl.perjamuanPos.x + Math.cos(ang) * 5.8;
      const cz = isl.perjamuanPos.z + Math.sin(ang) * 5.8;
      return {
        id: `sacred_cenacle_col_${i}`,
        minX: cx - 0.45,
        maxX: cx + 0.45,
        minZ: cz - 0.45,
        maxZ: cz + 0.45,
        minY: 2.0,
        maxY: 7.4,
        kind: 'prop',
        blocksCamera: false,
      };
    }),
    // Armor of God cliff monument base & display easel stand
    {
      id: 'sacred_armor_cliff',
      minX: isl.armorOfGodPos.x - 2.6,
      maxX: isl.armorOfGodPos.x + 2.6,
      minZ: isl.armorOfGodPos.z - 2.4,
      maxZ: isl.armorOfGodPos.z + 2.4,
      minY: 1.8,
      maxY: 10.2,
      kind: 'prop',
      blocksCamera: false,
    },
    {
      id: 'sacred_armor_board',
      minX: isl.armorOfGodPos.x + 3.4,
      maxX: isl.armorOfGodPos.x + 9.2,
      minZ: isl.armorOfGodPos.z - 2.6,
      maxZ: isl.armorOfGodPos.z + 0.6,
      minY: 1.8,
      maxY: 6.8,
      kind: 'building',
      blocksCamera: true,
    },
    // Roman Amphitheater construction site main facade arc & treadwheel crane base
    {
      id: 'sacred_amphi_facade_main',
      minX: isl.amphitheaterPos.x - 6.6,
      maxX: isl.amphitheaterPos.x + 7.2,
      minZ: isl.amphitheaterPos.z - 6.5,
      maxZ: isl.amphitheaterPos.z - 1.5,
      minY: 1.8,
      maxY: 12.2,
      kind: 'building',
      blocksCamera: true,
    },
    {
      id: 'sacred_amphi_crane',
      minX: isl.amphitheaterPos.x - 10.2,
      maxX: isl.amphitheaterPos.x - 6.2,
      minZ: isl.amphitheaterPos.z - 4.4,
      maxZ: isl.amphitheaterPos.z + 0.4,
      minY: 1.8,
      maxY: 11.8,
      kind: 'prop',
      blocksCamera: false,
    },
  ];
}

export function findNearestHistoricalStation(
  x: number,
  y: number,
  z: number,
  maxDist = 5.4,
): { station: HistoricalStationSpec; distance: number } | null {
  if (y < -4 || y > 22) return null;
  let best: { station: HistoricalStationSpec; distance: number } | null = null;
  for (const st of HISTORICAL_STATIONS) {
    const d = Math.hypot(x - st.plaqueX, z - st.plaqueZ);
    if (d <= maxDist && (!best || d < best.distance)) {
      best = { station: st, distance: d };
    }
  }
  return best;
}
