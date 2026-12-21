import { useEffect, useState, type FC } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import bibleCreationEdenImg from '../assets/images/bible_creation_eden_1797802914075.jpg';
import bibleNoahArkImg from '../assets/images/bible_noah_ark_1797802914587.jpg';
import bibleExodusSinaiImg from '../assets/images/bible_exodus_sinai_1797802916065.jpg';
import bibleDavidGoliathImg from '../assets/images/bible_david_goliath_1797802916969.jpg';
import bibleArtifactTabletsImg from '../assets/images/bible_artifact_tablets_1797805253574.jpg';
import bibleArtifactStaffMannaImg from '../assets/images/bible_artifact_staff_manna_1797805253805.jpg';
import bibleStoryAbrahamImg from '../assets/images/bible_story_abraham_stars_1797805255797.jpg';
import bibleStoryJosephImg from '../assets/images/bible_story_joseph_egypt_1797805256455.jpg';
import bibleStoryDanielImg from '../assets/images/bible_story_daniel_lions_1797805257112.jpg';
import bibleStoryEstherImg from '../assets/images/bible_story_esther_scroll_1797805256967.jpg';
import {
  BIBLE_ARCHIVE_EXHIBITS,
  type BibleArchiveCategory,
  type BibleArchiveExhibitId,
  type BibleArchiveExhibitSpec,
} from '../game/bibleArchive';

interface BibleArchiveModalProps {
  exhibit: BibleArchiveExhibitSpec;
  onSelectExhibit: (exhibit: BibleArchiveExhibitSpec) => void;
  onClose: () => void;
}

const ARCHIVE_IMAGES: Record<BibleArchiveExhibitId, { src: string; alt: string; caption: string }> = {
  eden_kisah: {
    src: bibleCreationEdenImg,
    alt: 'Lukisan Taman Eden dan Penciptaan',
    caption: 'Taman Eden yang dialiri sungai jernih di fajar awal penciptaan.',
  },
  nuh_bahtera: {
    src: bibleNoahArkImg,
    alt: 'Lukisan Bahtera Nuh dan Pelangi Perjanjian',
    caption: 'Bahtera Nuh di bawah pelangi perjanjian dengan merpati pembawa ranting zaitun.',
  },
  abraham_bintang: {
    src: bibleStoryAbrahamImg,
    alt: 'Lukisan Abraham di bawah langit berbintang',
    caption: 'Abraham di samping mezbah batu memandang hamparan bintang perjanjian di Mesopotamia.',
  },
  yusuf_mesir: {
    src: bibleStoryJosephImg,
    alt: 'Lukisan Yusuf di lumbung Mesir Kuno',
    caption: 'Yusuf mengenakan jubah tenun berwarna dan cincin meterai emas di hadapan lumbung gandum.',
  },
  keluaran_sinai: {
    src: bibleExodusSinaiImg,
    alt: 'Lukisan Musa dan Gunung Sinai',
    caption: 'Gunung Sinai di mana hukum perjanjian Sepuluh Perintah diberikan kepada Musa.',
  },
  daniel_singa: {
    src: bibleStoryDanielImg,
    alt: 'Lukisan Nabi Daniel berdoa di gua singa Babilonia',
    caption: 'Daniel berdoa dengan tenang di ruang batu Babilonia disinari cahaya fajar.',
  },
  loh_batu: {
    src: bibleArtifactTabletsImg,
    alt: 'Lukisan artefak dua Loh Batu Sepuluh Perintah',
    caption: 'Dua loh batu berpuncak lengkung di atas bantal merah tua berbingkai kayu akasia dan perunggu.',
  },
  tongkat_harun: {
    src: bibleArtifactStaffMannaImg,
    alt: 'Lukisan artefak Tongkat Harun berbunga dan buli-buli manna emas',
    caption: 'Tongkat kayu badam Harun yang bertunas bunga berdampingan dengan buli-buli emas berisi manna.',
  },
  kecapi_daud: {
    src: bibleDavidGoliathImg,
    alt: 'Lukisan kisah Daud dan tradisi Mazmur Israel',
    caption: 'Kisah keberanian gembala muda Daud yang menggubah mazmur syukur dengan kecapi kinnor.',
  },
  gulungan_ester: {
    src: bibleStoryEstherImg,
    alt: 'Lukisan artefak gulungan perkamen, kendi tanah liat, dan mahkota perak Ester',
    caption: 'Gulungan perkamen di atas poros kayu zaitun bersama kendi naskah kuno dan mahkota perak Persia.',
  },
};

export const BibleArchiveModal: FC<BibleArchiveModalProps> = ({
  exhibit,
  onSelectExhibit,
  onClose,
}) => {
  const [filter, setFilter] = useState<'semua' | BibleArchiveCategory>('semua');
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [exhibit.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (zoomed) setZoomed(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, zoomed]);

  const list =
    filter === 'semua'
      ? BIBLE_ARCHIVE_EXHIBITS
      : BIBLE_ARCHIVE_EXHIBITS.filter((item) => item.category === filter);
  const currentIdx = Math.max(0, list.findIndex((item) => item.id === exhibit.id));
  const prev = list[(currentIdx - 1 + list.length) % list.length];
  const next = list[(currentIdx + 1) % list.length];
  const img = ARCHIVE_IMAGES[exhibit.id];

  const handleFilter = (nextFilter: 'semua' | BibleArchiveCategory) => {
    setFilter(nextFilter);
    const nextList =
      nextFilter === 'semua'
        ? BIBLE_ARCHIVE_EXHIBITS
        : BIBLE_ARCHIVE_EXHIBITS.filter((item) => item.category === nextFilter);
    if (!nextList.some((i) => i.id === exhibit.id) && nextList.length > 0) {
      onSelectExhibit(nextList[0]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={exhibit.title}
    >
      <div className="flex w-full max-w-2xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-amber-500/35 bg-[#171310] text-stone-100 shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-stone-700/70 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90">
              <span>Balai Kisah &amp; Artefak Alkitab</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span>{exhibit.category === 'artefak' ? 'Artefak' : 'Kisah'}</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="tabular-nums">{exhibit.order}/{BIBLE_ARCHIVE_EXHIBITS.length}</span>
            </div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {exhibit.title}
            </h2>
            <p className="mt-0.5 text-xs text-stone-300">
              {exhibit.subtitle} · {exhibit.eraLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup arsip Alkitab"
            className="shrink-0 rounded-lg border border-stone-600 bg-stone-800 p-2 text-stone-200 transition-colors hover:bg-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-stone-800 px-6 py-2.5">
          <div className="flex items-center gap-1 rounded-lg bg-stone-900 p-1" role="tablist" aria-label="Filter koleksi">
            {(
              [
                ['semua', 'Semua (10)'],
                ['kisah', 'Kisah (6)'],
                ['artefak', 'Artefak (4)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => handleFilter(key)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-amber-600 text-white'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="truncate text-xs text-stone-400">{exhibit.reference}</span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="block w-full overflow-hidden rounded-xl border border-amber-500/35 bg-stone-950 text-left transition-colors hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer"
          >
            <img
              src={img.src}
              alt={img.alt}
              referrerPolicy="no-referrer"
              className="h-56 w-full object-cover"
            />
            <div className="flex items-center justify-between gap-3 bg-stone-950 px-4 py-2 text-xs text-stone-300">
              <span className="truncate">{img.caption}</span>
              <ZoomIn className="h-4 w-4 shrink-0 text-amber-300" />
            </div>
          </button>

          <p className="text-sm leading-relaxed text-stone-200">{exhibit.summary}</p>

          <div className="border-t border-stone-800 pt-3">
            <h3 className="text-xs font-semibold text-amber-300">Catatan Sejarah &amp; Makna</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-stone-300">
              {exhibit.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-stone-800 bg-stone-950/85 px-6 py-3">
          <button
            type="button"
            onClick={() => onSelectExhibit(prev)}
            className="flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-700 bg-stone-900 px-3.5 py-2 text-xs font-medium text-stone-100 transition-colors hover:bg-stone-800 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 shrink-0" />
            <span className="truncate max-w-[170px]">{prev.order}. {prev.title.split('&')[0].trim()}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectExhibit(next)}
            className="flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-amber-500 cursor-pointer"
          >
            <span className="truncate max-w-[170px]">{next.order}. {next.title.split('&')[0].trim()}</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/88 p-4"
          onClick={() => setZoomed(false)}
        >
          <div
            className="max-w-3xl overflow-hidden rounded-2xl border border-amber-500/45 bg-[#171310] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <img
                src={img.src}
                alt={img.alt}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-full bg-black object-contain"
              />
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Tutup perbesaran gambar"
                className="absolute right-3 top-3 rounded-lg bg-stone-900/90 p-2 text-white hover:bg-stone-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="px-4 py-3 text-xs leading-relaxed text-stone-200">{img.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
};
