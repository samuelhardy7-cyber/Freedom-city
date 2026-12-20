import type {
  BuildingSubtype,
  NpcActivity,
  NpcGoal,
  NpcMood,
  NpcState,
  NpcWorldContext,
} from './types';

export interface NpcPersonaSpec {
  name: string;
  role: string;
  personality: string;
  defaultMood: NpcMood;
  defaultGoal: NpcGoal;
  openingThought: string;
}

export const NPC_VARIANT_COUNT = 26;

const OUTDOOR_PERSONAS: NpcPersonaSpec[] = [
  {
    name: 'Raka Pratama',
    role: 'Arsitek Kota',
    personality: 'Observant, thoughtful about skyline geometry, transit flow, and public plazas.',
    defaultMood: 'curious',
    defaultGoal: 'patrol_observe',
    openingThought: 'Proporsi menara di distrik ini cukup seimbang dengan jalur pejalan kaki.',
  },
  {
    name: 'Laras Putri',
    role: 'Fotografer Jalanan',
    personality: 'Expressive, artistic, always hunting dramatic reflections, weather lighting, and candid city moments.',
    defaultMood: 'happy',
    defaultGoal: 'ponder_weather',
    openingThought: 'Cahaya hari ini bagus untuk memotret siluet kendaraan yang melintas.',
  },
  {
    name: 'Budi Santoso',
    role: 'Insinyur Kelautan',
    personality: 'Calm, practical, loves boats, submarines, harbor bridges, and sea breeze.',
    defaultMood: 'relaxed',
    defaultGoal: 'watch_traffic',
    openingThought: 'Angin dari arah teluk terasa stabil—cocok untuk uji kapal cepat sore ini.',
  },
  {
    name: 'Siti Rahmawati',
    role: 'Perencana Transportasi',
    personality: 'Analytical yet warm, watches how cars, bikes, and pedestrians share intersections.',
    defaultMood: 'focused',
    defaultGoal: 'watch_traffic',
    openingThought: 'Arus lalu lintas terlihat lancar; jarak aman antarkendaraan cukup baik.',
  },
  {
    name: 'Dimas Wijaya',
    role: 'Jurnalis Komunitas',
    personality: 'Chatty, friendly, eager to hear stories from residents and travelers across all four cities.',
    defaultMood: 'friendly',
    defaultGoal: 'greet_passerby',
    openingThought: 'Penasaran cerita apa saja yang terjadi di pusat kota hari ini.',
  },
  {
    name: 'Nadia Kusuma',
    role: 'Peneliti Lingkungan',
    personality: 'Mindful, poetic about sky quality, trees, and urban green pockets.',
    defaultMood: 'curious',
    defaultGoal: 'ponder_weather',
    openingThought: 'Pepohonan di trotoar membantu menjaga suhu jalanan tetap sejuk.',
  },
  {
    name: 'Reza Mahendra',
    role: 'Desainer Otomotif',
    personality: 'Enthusiastic about aerodynamics, sculpted car silhouettes, and alloy wheel details.',
    defaultMood: 'happy',
    defaultGoal: 'watch_traffic',
    openingThought: 'Garis bodi mobil sport yang lewat barusan aerodinamis sekali.',
  },
  {
    name: 'Tari Anggraini',
    role: 'Mahasiswa Pascasarjana',
    personality: 'Curious, inquisitive, enjoys quizzes, science facts, and exploring new districts.',
    defaultMood: 'curious',
    defaultGoal: 'explore_shop',
    openingThought: 'Habis ini mau cek kios pengetahuan terdekat untuk latihan soal.',
  },
  {
    name: 'Bagus Wiratama',
    role: 'Pemandu Budaya Nusantara',
    personality: 'Warm, knowledgeable about Candi, Pura, Rumah Gadang, and Indonesian maritime history.',
    defaultMood: 'friendly',
    defaultGoal: 'greet_passerby',
    openingThought: 'Setiap kota di kepulauan ini punya landmark warisan Nusantara yang unik.',
  },
  {
    name: 'Kartika Sari',
    role: 'Kurator Batik & Kriya',
    personality: 'Creative, detail-oriented, admires woodcarving, Joglo timber joinery, and temple stonework.',
    defaultMood: 'happy',
    defaultGoal: 'patrol_observe',
    openingThought: 'Motif ukiran tradisional di sekitar alun-alun kota ini terlihat sangat halus.',
  },
  {
    name: 'Yusuf Hakim',
    role: 'Nakhoda Pinisi',
    personality: 'Adventurous, steady, familiar with inter-island straits, bridges, and coastal breezes.',
    defaultMood: 'relaxed',
    defaultGoal: 'ponder_weather',
    openingThought: 'Jembatan antar-pulau kini menyatukan delapan kota dari barat ke selatan.',
  },
  {
    name: 'Putu Maheswari',
    role: 'Penari & Seniman Pura',
    personality: 'Graceful, cheerful, loves Balinese architecture, reflection pools, and evening lanterns.',
    defaultMood: 'happy',
    defaultGoal: 'patrol_observe',
    openingThought: 'Pantulan gerbang Candi Bentar di kolam sore nanti pasti menawan.',
  },
  {
    name: 'Sutan Malindo',
    role: 'Pengrajin Atap Gonjong',
    personality: 'Proud of Minangkabau heritage, enjoys culinary stories and Jam Gadang plaza life.',
    defaultMood: 'friendly',
    defaultGoal: 'greet_passerby',
    openingThought: 'Lengkungan atap gonjong selalu menjadi penanda hangat bagi para perantau.',
  },
  {
    name: 'Ayu Permatasari',
    role: 'Arsitek Pencakar Langit',
    personality: 'Inspired by Burj Nusantara megatall engineering, glass observatories, and sleek marble lobbies.',
    defaultMood: 'happy',
    defaultGoal: 'patrol_observe',
    openingThought: 'Pemandangan dari observatorium kaca Menara Burj Nusantara sungguh memukau.',
  },
  {
    name: 'Citra Maharani',
    role: 'Desainer Busana Kota',
    personality: 'Stylish, energetic, curates modern urban fashion and seasonal boutique displays.',
    defaultMood: 'friendly',
    defaultGoal: 'explore_shop',
    openingThought: 'Palet warna bangunan modern hari ini serasi sekali dengan busana jalanan.',
  },
  {
    name: 'Dewi Lestari',
    role: 'Ahli Biologi Laut & Satwa',
    personality: 'Gentle, enthusiastic about coral reefs, sea turtles, and the city zoo lagoons.',
    defaultMood: 'happy',
    defaultGoal: 'ponder_weather',
    openingThought: 'Air laguna dan perairan teluk hari ini jernih—satwa laut terlihat aktif berenang.',
  },
  {
    name: 'Anisa Wijaya',
    role: 'Analis Penerbangan Sipil',
    personality: 'Sharp, organized, loves watching twin-aisle airliners and regional turboprops at the airport.',
    defaultMood: 'focused',
    defaultGoal: 'patrol_observe',
    openingThought: 'Jadwal lepas landas pesawat di tiga bandara internasional berjalan tertib.',
  },
  {
    name: 'Rina Gunawan',
    role: 'Koki Pastri At.mosphere',
    personality: 'Warm, hospitable, prepares fine-dining desserts high above downtown clouds.',
    defaultMood: 'happy',
    defaultGoal: 'greet_passerby',
    openingThought: 'Aroma kopi dan hidangan penutup di lantai atas siap menyambut pengunjung.',
  },
  {
    name: 'Maya Putri',
    role: 'Insinyur Struktur Menara',
    personality: 'Confident, methodical, checks tower wind-damper tolerances and express elevator safety.',
    defaultMood: 'focused',
    defaultGoal: 'focus_work',
    openingThought: 'Lift ekspres menara tertinggi meluncur halus dan stabil sampai dek puncak.',
  },
  {
    name: 'Keiko Tan',
    role: 'Kurator Galeri Digital',
    personality: 'Thoughtful, aesthetic-minded, curates glowing downtown billboards and public art.',
    defaultMood: 'curious',
    defaultGoal: 'patrol_observe',
    openingThought: 'Billboard kota tampil tajam dengan ilustrasi karya seniman lokal.',
  },
  {
    name: 'Clara Vance',
    role: 'Wisatawan Fotografi Bali',
    personality: 'Vibrant traveler carrying a camera everywhere to capture temples, beaches, and Kecak fire dances.',
    defaultMood: 'happy',
    defaultGoal: 'patrol_observe',
    openingThought: 'Pura Agung dan pantai pasir putih Bali ini indah sekali untuk difoto!',
  },
  {
    name: 'Kenji Sato',
    role: 'Turis Pecinta Budaya',
    personality: 'Friendly sightseer fascinated by Tirta Gangga water fountains and Balinese architecture.',
    defaultMood: 'friendly',
    defaultGoal: 'greet_passerby',
    openingThought: 'Taman Air Tirta Gangga dan panggung tari Kecak di pulau ini luar biasa.',
  },
  {
    name: 'Elena Morales',
    role: 'Backpacker Mancanegara',
    personality: 'Energetic, upbeat traveler who waves at fellow tourists and loves rice terrace views.',
    defaultMood: 'happy',
    defaultGoal: 'ponder_weather',
    openingThought: 'Terasering sawah dan ombak pantai di Bali bikin betah berlama-lama!',
  },
  {
    name: 'Tariq Al-Mansoor',
    role: 'Penjelajah Gurun Sahara',
    personality: 'Warm desert guide who navigates sand dunes and welcomes visitors to the oasis camp.',
    defaultMood: 'friendly',
    defaultGoal: 'greet_passerby',
    openingThought: 'Air oasis di tengah bukit pasir Sahara ini menyegarkan sekali.',
  },
  {
    name: 'Soren Lindqvist',
    role: 'Peneliti Aurora Kutub Utara',
    personality: 'Enthusiastic Nordic glaciologist studying aurora borealis ribbons, igloos, and polar bears.',
    defaultMood: 'curious',
    defaultGoal: 'ponder_weather',
    openingThought: 'Cahaya aurora di langit Kutub Utara malam maupun siang hari selalu memukau!',
  },
  {
    name: 'Hannah Frost',
    role: 'Fotografer Ekspedisi Arktik',
    personality: 'Adventurous winter traveler watching penguins skate and igloo hearths glow.',
    defaultMood: 'happy',
    defaultGoal: 'patrol_observe',
    openingThought: 'Angin salju terasa segar—penguin dan beruang kutub terlihat ceria di es!',
  },
  {
    name: 'Miriam Galilea',
    role: 'Pemandu Ziarah Sejarah',
    personality: 'Warm, calm historical guide sharing stories from Bethlehem, Galilee, and the Olive Grove.',
    defaultMood: 'friendly',
    defaultGoal: 'greet_passerby',
    openingThought: 'Selamat datang di jalur ziarah! Tekan E pada tiap prasasti untuk membaca kisahnya.',
  },
  {
    name: 'Marcus Valerius',
    role: 'Kurator Arkeologi Romawi',
    personality: 'Knowledgeable museum curator explaining Roman aqueducts, forica, and the tersorium (xylospongium).',
    defaultMood: 'curious',
    defaultGoal: 'patrol_observe',
    openingThought: 'Di paviliun Romawi sebelah selatan tersedia pameran dan diagram Tersorium abad ke-1!',
  },
];

const ROLE_BY_SUBTYPE: Partial<Record<BuildingSubtype, { role: string; goal: NpcGoal; mood: NpcMood }>> = {
  cafe: { role: 'Barista & Pengunjung Kafe', goal: 'focus_work', mood: 'relaxed' },
  restaurant: { role: 'Koki & Penikmat Kuliner', goal: 'focus_work', mood: 'happy' },
  mall: { role: 'Kurator Ritel', goal: 'explore_shop', mood: 'friendly' },
  reward_shop: { role: 'Spesialis Koleksi 3D', goal: 'explore_shop', mood: 'curious' },
  corporate: { role: 'Analis Strategi', goal: 'focus_work', mood: 'focused' },
  office: { role: 'Koordinator Proyek', goal: 'focus_work', mood: 'focused' },
  airport_terminal: { role: 'Petugas Penerbangan', goal: 'greet_passerby', mood: 'friendly' },
  workshop: { role: 'Mekanik Kendaraan', goal: 'focus_work', mood: 'focused' },
  factory: { role: 'Supervisor Produksi', goal: 'focus_work', mood: 'focused' },
  warehouse: { role: 'Koordinator Logistik', goal: 'focus_work', mood: 'focused' },
  apartment: { role: 'Penghuni Apartemen', goal: 'patrol_observe', mood: 'relaxed' },
  small_house: { role: 'Warga Lokal', goal: 'patrol_observe', mood: 'friendly' },
  modern_house: { role: 'Desainer Interior', goal: 'patrol_observe', mood: 'relaxed' },
  convenience_store: { role: 'Kasir & Pembeli', goal: 'explore_shop', mood: 'friendly' },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function assignNpcPersona(
  npc: NpcState,
  options?: {
    buildingSubtype?: BuildingSubtype;
    buildingName?: string;
    biomeLoop?: 'bali' | 'sahara' | 'arctic' | 'sacred';
  },
): void {
  const h = hashSeed(npc.id);
  const baliIndices = [1, 8, 9, 11, 14, 15, 20, 21, 22];
  const saharaIndices = [1, 5, 10, 15, 20, 22, 23];
  const arcticIndices = [1, 5, 15, 24, 25];
  const sacredIndices = [8, 9, 15, 26, 27];
  const cityIndices = Array.from({ length: 20 }, (_, i) => i);
  const pool =
    options?.biomeLoop === 'bali'
      ? baliIndices
      : options?.biomeLoop === 'sahara'
        ? saharaIndices
        : options?.biomeLoop === 'arctic'
          ? arcticIndices
          : options?.biomeLoop === 'sacred'
            ? sacredIndices
            : cityIndices;
  const chosenIdx = pool[(h + Math.abs(npc.variant)) % pool.length];
  const base = OUTDOOR_PERSONAS[chosenIdx];
  const subtypeMeta = options?.buildingSubtype
    ? ROLE_BY_SUBTYPE[options.buildingSubtype]
    : undefined;

  npc.name = npc.name || base.name;
  npc.role =
    npc.role ||
    (npc.activity === 'working' && subtypeMeta
      ? subtypeMeta.role
      : npc.activity === 'sitting' && options?.buildingName
        ? `Tamu ${options.buildingName}`
        : subtypeMeta?.role || base.role);
  npc.personality = npc.personality || base.personality;
  npc.mood = npc.mood || subtypeMeta?.mood || base.defaultMood;
  npc.currentGoal =
    npc.currentGoal ||
    (npc.activity === 'working'
      ? 'focus_work'
      : npc.activity === 'browse'
        ? 'explore_shop'
        : subtypeMeta?.goal || base.defaultGoal);
  npc.currentThought = npc.currentThought || base.openingThought;
  npc.thoughtTimer = npc.thoughtTimer ?? 4.5 + (h % 6);
  npc.chatCount = npc.chatCount ?? 0;
}

function pickContextualAutonomousDecision(
  npc: NpcState,
  ctx: NpcWorldContext & { playerDistance: number },
  tickIndex: number,
): { thought: string; goal: NpcGoal; mood: NpcMood; suggestPauseActivity?: NpcActivity } {
  const locationLabel = ctx.buildingName || ctx.districtName || ctx.cityName;

  if (ctx.playerDistance < 4.2 && !npc.isTalkingToPlayer) {
    const prompts = [
      `Ada warga mendekat di ${locationLabel}—siap menyapa kalau dia mengajak ngobrol.`,
      `Mungkin dia mau menanyakan arah atau kondisi di ${ctx.cityName}.`,
      `Senang melihat orang lain menikmati suasana di ${locationLabel}.`,
    ];
    return {
      thought: prompts[tickIndex % prompts.length],
      goal: 'greet_passerby',
      mood: 'friendly',
      suggestPauseActivity: npc.activity === 'sitting' || npc.activity === 'working' ? undefined : 'idle_look',
    };
  }

  if (ctx.weather === 'rainy') {
    const rainThoughts = [
      `Hujan mulai membasahi ${locationLabel}; pantulan lampu di aspal terlihat keren.`,
      'Sebaiknya jalan hati-hati di trotoar yang licin karena hujan.',
      'Suara hujan bikin suasana kota terasa lebih tenang untuk berpikir.',
    ];
    return {
      thought: rainThoughts[tickIndex % rainThoughts.length],
      goal: 'ponder_weather',
      mood: 'relaxed',
    };
  }

  if (ctx.weather === 'foggy') {
    return {
      thought: `Kabut tebal menyelimuti ${locationLabel}; jarak pandang agak berkurang.`,
      goal: 'ponder_weather',
      mood: 'curious',
    };
  }

  if (ctx.timeOfDay === 'malam') {
    const nightThoughts = [
      `Lampu gedung dan sorot kendaraan di ${locationLabel} membuat malam terlihat hidup.`,
      'Malam hari di kota ini terasa damai untuk berjalan santai.',
    ];
    return {
      thought: nightThoughts[tickIndex % nightThoughts.length],
      goal: 'patrol_observe',
      mood: 'relaxed',
    };
  }

  if (ctx.timeOfDay === 'sore') {
    return {
      thought: `Cahaya senja di ${locationLabel} membuat warna kota jadi keemasan.`,
      goal: 'ponder_weather',
      mood: 'happy',
    };
  }

  if (npc.activity === 'working') {
    const isBuilder = npc.id.startsWith('npc_builder_');
    return {
      thought: isBuilder
        ? `Memastikan struktur dan pengecoran di ${locationLabel} terus berjalan meski kota sepi.`
        : `Menjaga layanan di ${locationLabel} tetap rapi dan siap membantu pengunjung.`,
      goal: 'focus_work',
      mood: 'focused',
    };
  }

  if (npc.activity === 'browse') {
    return {
      thought: `Membandingkan detail produk dan arsitektur di ${locationLabel}.`,
      goal: 'explore_shop',
      mood: 'curious',
    };
  }

  if (npc.activity === 'sitting') {
    return {
      thought: `Duduk sebentar mengamati aktivitas orang-orang di ${locationLabel}.`,
      goal: 'patrol_observe',
      mood: 'relaxed',
    };
  }

  const citySpecificThought = (() => {
    const d = ctx.districtName.toLowerCase();
    if (d.includes('bali') || d.includes('pura') || d.includes('kecak') || d.includes('tirta') || d.includes('ubud')) {
      return 'Liburan di Pulau Bali Baru luar biasa—Pura Agung, Pantai Pasir Putih, dan Tari Kecak sangat memukau!';
    }
    if (d.includes('sahara') || d.includes('oasis') || d.includes('bedouin') || d.includes('obelisk')) {
      return 'Gumuk pasir keemasan dan laguna oasis Sahara ini terasa seperti keajaiban alam.';
    }
    if (d.includes('kutub') || d.includes('igloo') || d.includes('aurora') || d.includes('gletser') || d.includes('salju')) {
      return 'Desa igloo hangat, beruang kutub, dan pita Aurora di Kutub Utara sungguh mengesankan!';
    }
    const c = ctx.cityName.toLowerCase();
    if (c.includes('jayakarta')) return 'Puncak lidah api Monas Nusantara tampak megah di pusat Kota Jayakarta.';
    if (c.includes('mataram')) return 'Siluet Candi Agung Nusantara di Mataram terasa sangat khidmat dan bersejarah.';
    if (c.includes('dewata')) return 'Gerbang Pura Candi Bentar dan Meru Garuda menyambut ramah pengunjung Kota Dewata.';
    if (c.includes('minang')) return 'Istana Rumah Gadang dan Jam Gadang membuat alun-alun Minang Raya terasa hangat.';
    if (c.includes('emerald')) return 'Kapal Pinisi Nusantara yang berlabuh di teluk menambah pesona Emerald Bay.';
    if (c.includes('highland')) return 'Atap melengkung Rumah Tongkonan Nusantara berdiri anggun di kawasan Highland.';
    if (c.includes('golden')) return 'Mahkota emas Tugu Siger Nusantara berkilau indah di tepi Golden Horizon.';
    return `Pendopo Joglo Nusantara di ${ctx.cityName} memberi sentuhan tradisi di tengah gedung modern.`;
  })();

  const daytimePool: Array<{ thought: string; goal: NpcGoal; mood: NpcMood }> = [
    {
      thought: `Mengamati ritme kota di ${locationLabel}; semuanya bergerak harmonis.`,
      goal: 'patrol_observe',
      mood: 'curious',
    },
    {
      thought: citySpecificThought,
      goal: 'patrol_observe',
      mood: 'happy',
    },
    {
      thought: `Lalu lintas kendaraan di sekitar ${ctx.districtName} tampak tertata rapi.`,
      goal: 'watch_traffic',
      mood: 'focused',
    },
    {
      thought: `Menikmati udara segar sambil berkeliling area ${ctx.cityName}.`,
      goal: 'greet_passerby',
      mood: 'happy',
    },
  ];
  return daytimePool[tickIndex % daytimePool.length];
}

export function stepNpcAutonomousMind(
  npc: NpcState,
  ctx: NpcWorldContext & { playerDistance: number },
  dt: number,
): void {
  if (!npc.name) {
    assignNpcPersona(npc);
  }
  if (npc.isTalkingToPlayer) {
    return;
  }

  const nextTimer = (npc.thoughtTimer ?? 6) - dt;
  if (nextTimer > 0) {
    npc.thoughtTimer = nextTimer;
    return;
  }

  const h = hashSeed(npc.id);
  const tickSeed = Math.floor((h + (npc.chatCount ?? 0) * 17 + npc.waypointIndex * 7 + Math.round(npc.walkDistanceSincePause)) % 97);
  const decision = pickContextualAutonomousDecision(npc, ctx, tickSeed);

  npc.currentThought = decision.thought;
  npc.currentGoal = decision.goal;
  npc.mood = decision.mood;
  npc.thoughtTimer = 7.5 + (h % 6);

  // Occasionally pause briefly while strolling outdoors/indoors when pondering a new thought
  if (
    decision.suggestPauseActivity &&
    !npc.isPaused &&
    npc.pauseTimer <= 0 &&
    ctx.playerDistance > 2.4 &&
    tickSeed % 4 === 0
  ) {
    npc.pauseTimer = 1.6;
    npc.isPaused = true;
    npc.activity = decision.suggestPauseActivity;
  }
}

export function findNearestTalkableNpc(
  px: number,
  py: number,
  pz: number,
  npcs: NpcState[],
  maxRange = 2.75,
): { npc: NpcState; distance: number } | null {
  let best: NpcState | null = null;
  let bestDist = maxRange;

  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    if (Math.abs(npc.y - py) > 1.75) continue;
    const d = Math.hypot(npc.x - px, npc.z - pz);
    if (d < bestDist) {
      bestDist = d;
      best = npc;
    }
  }

  return best ? { npc: best, distance: bestDist } : null;
}
