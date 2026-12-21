import { useEffect, useState, type FC } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X, ZoomIn } from 'lucide-react';
import stationBetlehemImg from '../assets/images/station_betlehem_1797779146187.jpg';
import stationGalileaImg from '../assets/images/station_galilea_1797779146740.jpg';
import stationZaitunImg from '../assets/images/station_zaitun_1797779146250.jpg';
import stationPerjamuanImg from '../assets/images/station_perjamuan_1797779146970.jpg';
import stationGolgotaImg from '../assets/images/station_golgota_1797779147846.jpg';
import stationMakamImg from '../assets/images/station_makam_1797779147983.jpg';
import romanTersoriumGuideImg from '../assets/images/roman_tersorium_guide_1797765575860.jpg';
import seaSpongeCloseupImg from '../assets/images/sea_sponge_closeup_1797765576434.jpg';
import romanForicaMuseumImg from '../assets/images/roman_forica_museum_1797765576281.jpg';
import {
  HISTORICAL_STATIONS,
  type HistoricalStationId,
  type HistoricalStationSpec,
} from '../game/sacredRomanIslands';

interface HistoricalExhibitModalProps {
  station: HistoricalStationSpec;
  visitedIds: string[];
  onSelectStation: (station: HistoricalStationSpec) => void;
  onClose: () => void;
}

const STATION_HERO_IMAGES: Record<
  Exclude<HistoricalStationId, 'roman_tersorium' | 'armor_of_god' | 'roman_amphitheater'>,
  { src: string; alt: string; caption: string }
> = {
  betlehem: {
    src: stationBetlehemImg,
    alt: 'Ilustrasi gua batu dan palungan kayu di Betlehem abad ke-1 M',
    caption:
      'Ilustrasi rekonstruksi gua batu kapur dan palungan kayu sederhana di Betlehem, diterangi lampu minyak tanah liat dan Bintang Timur.',
  },
  galilea: {
    src: stationGalileaImg,
    alt: 'Ilustrasi Danau Galilea dan perahu kayu nelayan abad ke-1 M',
    caption:
      'Pesisir Danau Galilea dan Sungai Yordan abad ke-1 M lengkap dengan perahu kayu nelayan, rumpun papirus, dan perbukitan Yudea.',
  },
  zaitun: {
    src: stationZaitunImg,
    alt: 'Ilustrasi Taman Zaitun dan Bukit Getsemani di Yudea',
    caption:
      'Deretan pohon zaitun tua berbatang berpilin di lereng Bukit Zaitun / Taman Getsemani menghadap tembok kota Yerusalem kuno.',
  },
  perjamuan: {
    src: stationPerjamuanImg,
    alt: 'Ilustrasi Ruang Atas Perjamuan Terakhir di Yerusalem',
    caption:
      'Ruang Atas (Cenacle) abad ke-1 M dengan lengkungan batu kapur, meja kayu panjang berlapis kain linen, cawan perunggu, roti tak beragi, dan lampu minyak gantung.',
  },
  golgota: {
    src: stationGolgotaImg,
    alt: 'Ilustrasi Bukit Golgota dengan tiga salib kayu di luar tembok Yerusalem',
    caption:
      'Pemandangan bukit berbatu Golgota di luar tembok Yerusalem pada masa Kekaisaran Romawi abad ke-1 M saat senja.',
  },
  makam_kosong: {
    src: stationMakamImg,
    alt: 'Ilustrasi Makam Kosong dengan batu penutup bundar terguling',
    caption:
      'Makam batu kapur di taman tenang dengan batu penutup bundar (golal) terguling di dalam rel batu, pergola kayu, dan bunga lili putih.',
  },
};

const ARMOR_OF_GOD_IMG = {
  src: '/assets/aistudio/Perlengkapan_Senjata_Allah_di_Fajar_Dramatis_e943dbfb.png',
  alt: 'Infografis Perlengkapan Senjata Allah berdasarkan Efesus 6:10–17',
  caption:
    'Perlengkapan Senjata Allah (Efesus 6:10–17): Ketopong Keselamatan, Baju Zirah Kebenaran, Ikat Pinggang Kebenaran, Perisai Iman, Pedang Roh, dan Kasut Siap Memberitakan Injil.',
} as const;

const ARMOR_PARTS = [
  { name: 'Ketopong Keselamatan', desc: 'Melindungi pikiran kita dengan keyakinan bahwa kita diselamatkan oleh Yesus Kristus.' },
  { name: 'Baju Zirah Kebenaran', desc: 'Menjaga hati dan pikiran kita tetap hidup dalam kebenaran.' },
  { name: 'Ikat Pinggang Kebenaran', desc: 'Menjaga hidup kita tertib, jujur, dan menaati Firman Tuhan.' },
  { name: 'Perisai Iman', desc: 'Memadamkan semua panah api dari si jahat, seperti keraguan, takut, dan godaan.' },
  { name: 'Pedang Roh', desc: 'Yaitu Firman Allah. Senjata untuk melawan segala pencobaan.' },
  { name: 'Kasut Siap Memberitakan Injil', desc: 'Membuat kita selalu siap berjalan dan memberitakan kabar baik tentang Yesus Kristus.' },
] as const;

const AMPHITHEATER_GALLERY = [
  {
    src: '/assets/aistudio/Pembangunan_Amfiteater_Romawi_Kuno_9cf59eba.png',
    label: 'Konstruksi Amfiteater',
    alt: 'Pembangunan amfiteater Romawi kuno dengan derek roda kayu dan perancah',
    caption:
      'Arsitek Romawi mengawasi pembangunan amfiteater batu kapur bertingkat dengan perancah kayu, gerobak lembu pengangkut batu, pemahat batu, dan derek roda kayu raksasa (polyspaston).',
  },
  {
    src: '/assets/aistudio/Kota_Romawi_Kuno_Sedang_Dibangun_7c6328a2.png',
    label: 'Panorama Kota Romawi',
    alt: 'Panorama kota Romawi kuno yang sedang dibangun lengkap dengan akuaduk dan jembatan batu',
    caption:
      'Pemandangan luas kota Romawi kuno di tepi sungai dengan jembatan batu lengkung, deretan akuaduk, kuil bukit, dan amfiteater megah yang sedang dibangun.',
  },
  {
    src: '/assets/aistudio/Pembangunan_Amfiteater_Romawi_Kuno__1__1f7ceb2b.png',
    label: 'Derek Roda & Pekerja',
    alt: 'Pekerja menarik balok batu dan derek roda kayu di proyek amfiteater Romawi',
    caption:
      'Pekerja mengangkut balok batu travertine memakai kereta luncur kayu (traha), sementara derek roda kayu mengangkat batu ke atas rangka lengkung kayu (armatura).',
  },
] as const;

const ANIMATION_STEPS = [
  {
    title: '1. Bunga Karang (Spons Laut Alami)',
    caption:
      'Masyarakat Romawi memanfaatkan bunga karang asli dari Laut Mediterania (Spongia officinalis) yang lembut, berserat halus, dan penuh pori untuk menyerap air.',
  },
  {
    title: '2. Diikat ke Tongkat Kayu (Xylospongium)',
    caption:
      'Spons laut diikat kuat memakai tali rami pada ujung tongkat kayu halus sepanjang ~40–50 cm. Gabungan kata Yunani xylon (kayu) + spongos (spons).',
  },
  {
    title: '3. Dibilas di Saluran Air Mengalir (Euripus)',
    caption:
      'Air segar dari akuaduk mengalir terus-menerus di saluran batu lantai (euripus) di depan bangku marmer untuk membilas spons setelah dipakai.',
  },
  {
    title: '4. Direndam Air Cuka / Garam (Acetum)',
    caption:
      'Setelah dibilas, alat direndam dalam wadah keramik (amfora) berisi campuran air cuka atau garam (acetum) sebagai disinfektan sederhana era Romawi.',
  },
] as const;

const TersoriumAnimatedExplainer: FC = () => {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStep((s) => (s + 1) % ANIMATION_STEPS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [playing]);

  const active = ANIMATION_STEPS[step];

  return (
    <div className="rounded-xl border border-amber-500/35 bg-[#121824] p-3">
      <div className="relative overflow-hidden rounded-lg border border-slate-700/80 bg-[#171e2d]">
        <svg
          viewBox="0 0 480 172"
          className="h-44 w-full"
          role="img"
          aria-label="Simulasi animasi cara kerja Roman Tersorium (xylospongium)"
        >
          <rect x="0" y="128" width="480" height="44" fill="#2c2620" />
          <rect x="0" y="0" width="58" height="128" fill="#3b332a" />
          <rect x="18" y="42" width="42" height="14" rx="2" fill="#a0927c" />

          <path
            d="M60 49 C86 49, 86 98, 96 138"
            stroke="#38bdf8"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={step === 2 ? '10 6' : undefined}
            opacity={step >= 2 ? 1 : 0.35}
          >
            {step === 2 && (
              <animate
                attributeName="stroke-dashoffset"
                from="32"
                to="0"
                dur="0.7s"
                repeatCount="indefinite"
              />
            )}
          </path>
          <text x="8" y="28" fill="#cbd5e1" fontSize="10" fontWeight="700">AKUADUK</text>

          <rect x="74" y="132" width="232" height="24" rx="4" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
          <rect x="82" y="138" width="216" height="12" rx="2" fill="#0ea5e9" fillOpacity={step >= 2 ? 0.9 : 0.45} />
          <path
            d="M96 144 L132 144 M156 144 L192 144 M216 144 L252 144"
            stroke="#e0f2fe"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <animateTransform
              attributeName="transform"
              type="translate"
              from="-14 0"
              to="20 0"
              dur="1.4s"
              repeatCount="indefinite"
            />
          </path>
          <text x="190" y="167" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">
            SALURAN AIR MENGALIR (EURIPUS)
          </text>

          <g opacity={step === 3 ? 1 : 0.65}>
            <path
              d="M356 130 L345 96 C341 78, 349 66, 359 60 L359 46 L379 46 L379 60 C389 66, 397 78, 393 96 L382 130 Z"
              fill="#b95c3c"
              stroke={step === 3 ? '#fda4af' : '#7c2d12'}
              strokeWidth={step === 3 ? 2.5 : 1.5}
            />
            <ellipse cx="369" cy="46" rx="10" ry="3.2" fill="#38bdf8" fillOpacity="0.85" />
            <text x="369" y="148" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontWeight="700">
              AMFORA CUKA / GARAM
            </text>
            <text x="369" y="160" textAnchor="middle" fill="#fecdd3" fontSize="9" fontWeight="700">
              (ACETUM)
            </text>
          </g>

          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values={
                step === 0
                  ? '196,76;196,70;196,76'
                  : step === 1
                    ? '196,76;196,72;196,76'
                    : step === 2
                      ? '188,104;196,120;204,104;188,104'
                      : '348,66;366,76;348,66'
              }
              dur="2.2s"
              repeatCount="indefinite"
            />
            <rect
              x="-6"
              y="-18"
              width="12"
              height="74"
              rx="6"
              fill="#7c4f2b"
              stroke="#4a2c14"
              strokeWidth="1.5"
              opacity={step === 0 ? 0.25 : 1}
              transform="rotate(-24)"
            />
            <rect
              x="-10"
              y="-22"
              width="20"
              height="10"
              rx="3"
              fill="#c9ad76"
              opacity={step >= 1 ? 1 : 0.15}
              transform="rotate(-24)"
            />
            <g transform="rotate(-24) translate(0, -34)">
              <circle cx="0" cy="0" r={step === 0 ? 28 : 22} fill="#d4aa55" stroke="#8a5d1c" strokeWidth="2" />
              <circle cx="-13" cy="6" r="11" fill="#c79a44" />
              <circle cx="13" cy="4" r="10" fill="#dfc072" />
              <circle cx="-7" cy="-8" r="4" fill="#6e4914" fillOpacity="0.65" />
              <circle cx="8" cy="-4" r="3.4" fill="#6e4914" fillOpacity="0.65" />
              <circle cx="1" cy="6" r="3.2" fill="#6e4914" fillOpacity="0.65" />
              <circle cx="-11" cy="8" r="2.6" fill="#6e4914" fillOpacity="0.6" />
              <circle cx="11" cy="9" r="2.8" fill="#6e4914" fillOpacity="0.6" />
            </g>
          </g>

          <rect x="296" y="10" width="174" height="22" rx="11" fill="#0f172a" stroke="#f59e0b" strokeOpacity="0.5" />
          <text x="383" y="25" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="700">
            SIMULASI {step + 1}/4 · {playing ? 'MEMUTAR' : 'JEDA'}
          </text>
        </svg>
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-amber-300">{active.title}</div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-slate-200">{active.caption}</p>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/50 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-slate-700 cursor-pointer"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{playing ? 'Jeda' : 'Putar'}</span>
        </button>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {ANIMATION_STEPS.map((st, idx) => (
          <button
            key={st.title}
            type="button"
            onClick={() => {
              setStep(idx);
              setPlaying(false);
            }}
            className={`rounded-md border px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
              idx === step
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            Langkah {idx + 1}
          </button>
        ))}
      </div>
    </div>
  );
};

export const HistoricalExhibitModal: FC<HistoricalExhibitModalProps> = ({
  station,
  visitedIds,
  onSelectStation,
  onClose,
}) => {
  const [tab, setTab] = useState<'gallery' | 'animation' | 'info'>('gallery');
  const [amphiIdx, setAmphiIdx] = useState(0);
  const [zoomedImg, setZoomedImg] = useState<{ src: string; alt: string; caption: string } | null>(null);

  useEffect(() => {
    setTab('gallery');
    setAmphiIdx(0);
    setZoomedImg(null);
  }, [station.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (zoomedImg) {
          setZoomedImg(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, zoomedImg]);

  const idx = HISTORICAL_STATIONS.findIndex((s) => s.id === station.id);
  const prevStation = HISTORICAL_STATIONS[(idx - 1 + HISTORICAL_STATIONS.length) % HISTORICAL_STATIONS.length];
  const nextStation = HISTORICAL_STATIONS[(idx + 1) % HISTORICAL_STATIONS.length];
  const visitedCount = new Set([...visitedIds, station.id]).size;
  const isTersorium = station.diagramKind === 'tersorium';
  const isArmor = station.diagramKind === 'armor';
  const isAmphitheater = station.diagramKind === 'amphitheater';
  const stationHero =
    !isTersorium && !isArmor && !isAmphitheater
      ? STATION_HERO_IMAGES[station.id as Exclude<HistoricalStationId, 'roman_tersorium' | 'armor_of_god' | 'roman_amphitheater'>]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={station.title}
    >
      <div className="flex w-full max-w-2xl max-h-[92vh] flex-col rounded-2xl border border-amber-500/40 bg-[#0f172a] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-700/80 px-5 py-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <span>{station.category === 'sejarah_romawi' ? 'Pameran Sejarah Romawi' : 'Perjalanan Yesus'}</span>
              <span className="text-slate-500">·</span>
              <span className="tabular-nums">Stasiun {station.order}/{HISTORICAL_STATIONS.length}</span>
              <span className="text-slate-500">·</span>
              <span className="text-emerald-300 tabular-nums">Dikunjungi {visitedCount}/{HISTORICAL_STATIONS.length}</span>
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-white">{station.title}</h2>
            <p className="text-xs text-slate-300">
              {station.subtitle} · <span className="text-amber-200">{station.eraLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel sejarah"
            className="rounded-lg border border-slate-600 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs specifically for Roman Tersorium */}
        {isTersorium && (
          <div className="flex shrink-0 gap-1.5 border-b border-slate-800 bg-slate-950/60 px-5 py-2">
            {(
              [
                ['gallery', 'Foto & Bunga Karang'],
                ['animation', 'Animasi Cara Kerja'],
                ['info', 'Penjelasan & Rujukan'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  tab === key
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700/80 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-3">
          {isTersorium && tab === 'gallery' && (
            <>
              <button
                type="button"
                onClick={() =>
                  setZoomedImg({
                    src: romanTersoriumGuideImg,
                    alt: 'Rekonstruksi museum Roman Tersorium (xylospongium)',
                    caption:
                      'Roman Tersorium (xylospongium): bunga karang laut alami yang diikat dengan tali rami pada ujung tongkat kayu, di samping wadah cuka/garam (acetum) dan saluran air mengalir (euripus).',
                  })
                }
                className="group relative block w-full overflow-hidden rounded-xl border border-amber-500/35 bg-slate-900 text-left cursor-pointer"
              >
                <img
                  src={romanTersoriumGuideImg}
                  alt="Rekonstruksi museum Roman Tersorium (xylospongium)"
                  referrerPolicy="no-referrer"
                  className="h-44 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-200">
                  <span>
                    <strong className="text-amber-300">Tersorium (Xylospongium)</strong>: bunga karang laut diikat tali rami pada tongkat kayu
                  </span>
                  <ZoomIn className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                </div>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setZoomedImg({
                      src: seaSpongeCloseupImg,
                      alt: 'Foto makro bunga karang laut alami (Spongia officinalis)',
                      caption:
                        'Bunga karang laut alami (Spongia officinalis) memiliki tekstur berserat lembut dan pori-pori besar yang menyerap air dengan sangat baik.',
                    })
                  }
                  className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 text-left hover:border-amber-400/60 cursor-pointer"
                >
                  <img
                    src={seaSpongeCloseupImg}
                    alt="Bunga karang laut alami (Spongia officinalis)"
                    referrerPolicy="no-referrer"
                    className="h-28 w-full object-cover"
                  />
                  <div className="p-2">
                    <div className="text-[11px] font-bold text-amber-300">Contoh Bunga Karang Asli</div>
                    <p className="text-[10.5px] leading-snug text-slate-300">
                      Spons laut berpori lembut (<em>Spongia officinalis</em>), bukan spons plastik modern.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setZoomedImg({
                      src: romanForicaMuseumImg,
                      alt: 'Rekonstruksi interior ruang sanitasi umum Romawi (forica)',
                      caption:
                        'Rekonstruksi forica Romawi abad ke-1 M: saluran air mengalir (euripus) di depan bangku marmer yang terhubung langsung dengan sistem akuaduk.',
                    })
                  }
                  className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 text-left hover:border-amber-400/60 cursor-pointer"
                >
                  <img
                    src={romanForicaMuseumImg}
                    alt="Rekonstruksi forica Romawi"
                    referrerPolicy="no-referrer"
                    className="h-28 w-full object-cover"
                  />
                  <div className="p-2">
                    <div className="text-[11px] font-bold text-sky-300">Ruang Forica & Euripus</div>
                    <p className="text-[10.5px] leading-snug text-slate-300">
                      Saluran air mengalir terus di depan bangku marmer untuk membilas spons.
                    </p>
                  </div>
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Klik gambar mana saja untuk memperbesar, atau pilih tab <strong className="text-amber-300">Animasi Cara Kerja</strong> untuk melihat simulasi bergerak.
              </p>
            </>
          )}

          {isTersorium && tab === 'animation' && <TersoriumAnimatedExplainer />}

          {isArmor && (
            <>
              <button
                type="button"
                onClick={() => setZoomedImg(ARMOR_OF_GOD_IMG)}
                className="group relative block w-full overflow-hidden rounded-xl border border-amber-500/40 bg-slate-950 text-left hover:border-amber-400 cursor-pointer"
              >
                <img
                  src={ARMOR_OF_GOD_IMG.src}
                  alt={ARMOR_OF_GOD_IMG.alt}
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full object-contain bg-slate-950"
                />
                <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3 py-1.5 text-[11px] text-amber-200">
                  <span>Klik untuk memperbesar gambar penuh · Efesus 6:10–17</span>
                  <ZoomIn className="h-3.5 w-3.5 shrink-0" />
                </div>
              </button>
              <div className="grid grid-cols-2 gap-2">
                {ARMOR_PARTS.map((part) => (
                  <div key={part.name} className="rounded-lg border border-slate-700/80 bg-slate-900/90 p-2.5">
                    <div className="text-[11px] font-bold text-amber-300">{part.name}</div>
                    <p className="mt-0.5 text-[10.5px] leading-snug text-slate-300">{part.desc}</p>
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-400">
                Rujukan: <span className="font-medium text-slate-200">{station.reference}</span>
              </div>
            </>
          )}

          {isAmphitheater && (
            <>
              <button
                type="button"
                onClick={() => setZoomedImg(AMPHITHEATER_GALLERY[amphiIdx])}
                className="group relative block w-full overflow-hidden rounded-xl border border-amber-500/40 bg-slate-950 text-left hover:border-amber-400 cursor-pointer"
              >
                <img
                  src={AMPHITHEATER_GALLERY[amphiIdx].src}
                  alt={AMPHITHEATER_GALLERY[amphiIdx].alt}
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-200">
                  <span className="truncate">{AMPHITHEATER_GALLERY[amphiIdx].caption}</span>
                  <ZoomIn className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                </div>
              </button>
              <div className="grid grid-cols-3 gap-2">
                {AMPHITHEATER_GALLERY.map((item, gIdx) => (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() => setAmphiIdx(gIdx)}
                    className={`overflow-hidden rounded-lg border text-left transition cursor-pointer ${
                      gIdx === amphiIdx
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-slate-700/80 bg-slate-900 hover:border-slate-500'
                    }`}
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      className="aspect-video w-full object-cover"
                    />
                    <div className="px-2 py-1 text-[10.5px] font-semibold text-slate-200 truncate">{item.label}</div>
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-3">
                <p className="text-[12px] leading-relaxed text-slate-200">{station.summary}</p>
                <ul className="mt-2 space-y-1 text-[11px] leading-snug text-slate-300 list-disc pl-4">
                  {station.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {(!isTersorium && !isArmor && !isAmphitheater || (isTersorium && tab === 'info')) && (
            <>
              {stationHero && (
                <button
                  type="button"
                  onClick={() => setZoomedImg(stationHero)}
                  className="block w-full overflow-hidden rounded-xl border border-amber-500/35 bg-slate-900 text-left hover:border-amber-400/70 cursor-pointer"
                >
                  <img
                    src={stationHero.src}
                    alt={stationHero.alt}
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3 py-1 text-[10.5px] text-slate-300">
                    <span className="truncate">{stationHero.caption}</span>
                    <ZoomIn className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  </div>
                </button>
              )}

              <p className="text-[12.5px] leading-relaxed text-slate-200">{station.summary}</p>

              <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-3">
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Fakta & Konteks Historis
                </div>
                <ul className="space-y-1 text-[11.5px] leading-snug text-slate-200 list-disc pl-4">
                  {station.highlights.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
                <div className="mt-2 border-t border-slate-800 pt-1.5 text-[11px] text-slate-400">
                  Rujukan: <span className="text-slate-300 font-medium">{station.reference}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer navigation */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-700/80 bg-slate-950/80 px-5 py-2.5">
          <button
            type="button"
            onClick={() => onSelectStation(prevStation)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{prevStation.order}. {prevStation.title.split(':')[0]}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectStation(nextStation)}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer"
          >
            <span>{nextStation.order}. {nextStation.title.split(':')[0]}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* In-modal image zoom lightbox */}
      {zoomedImg && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setZoomedImg(null)}
        >
          <div
            className="max-w-3xl overflow-hidden rounded-2xl border border-amber-500/50 bg-[#0f172a] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <img
                src={zoomedImg.src}
                alt={zoomedImg.alt}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-full object-contain bg-black"
              />
              <button
                type="button"
                onClick={() => setZoomedImg(null)}
                aria-label="Tutup perbesaran gambar"
                className="absolute right-3 top-3 rounded-lg bg-slate-900/90 p-2 text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="px-4 py-2.5 text-xs leading-relaxed text-slate-200">{zoomedImg.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
};
