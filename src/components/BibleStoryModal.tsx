import { useEffect, useState, type FC } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import solomonTempleHeroImg from '../assets/images/solomon_temple_hero_1797802914043.jpg';
import bibleCreationEdenImg from '../assets/images/bible_creation_eden_1797802914075.jpg';
import bibleNoahArkImg from '../assets/images/bible_noah_ark_1797802914587.jpg';
import bibleExodusSinaiImg from '../assets/images/bible_exodus_sinai_1797802916065.jpg';
import bibleDavidGoliathImg from '../assets/images/bible_david_goliath_1797802916969.jpg';
import bibleEmptyTombImg from '../assets/images/bible_empty_tomb_interior_1797802916875.jpg';
import {
  SOLOMON_BIBLE_STORIES,
  type BibleStoryId,
  type BibleStorySpec,
} from '../game/solomonTemple';

interface BibleStoryModalProps {
  story: BibleStorySpec;
  onSelectStory: (story: BibleStorySpec) => void;
  onClose: () => void;
}

const STORY_IMAGES: Record<BibleStoryId, { src: string; alt: string; caption: string }> = {
  penciptaan: {
    src: bibleCreationEdenImg,
    alt: 'Lukisan Taman Eden dan Penciptaan',
    caption: 'Taman Eden di fajar pagi: sungai jernih, pepohonan hijau, dan keharmonisan awal penciptaan.',
  },
  nuh: {
    src: bibleNoahArkImg,
    alt: 'Lukisan Bahtera Nuh dan Pelangi Perjanjian',
    caption: 'Bahtera Nuh di bawah pelangi perjanjian dengan merpati pembawa ranting zaitun.',
  },
  keluaran: {
    src: bibleExodusSinaiImg,
    alt: 'Lukisan Gunung Sinai dan Sepuluh Perintah',
    caption: 'Dua loh batu Sepuluh Perintah di kaki Gunung Sinai sebagai pedoman hidup bangsa Israel.',
  },
  daud: {
    src: bibleDavidGoliathImg,
    alt: 'Lukisan Daud di Lembah Ela menuju Yerusalem',
    caption: 'Gembala muda Daud dengan umban dan batu sungai di hadapan bukit Yerusalem.',
  },
  salomo: {
    src: solomonTempleHeroImg,
    alt: 'Lukisan interior Bait Allah Pertama Raja Salomo',
    caption: 'Rekonstruksi interior Bait Allah Salomo: pilar emas, Laut Tuangan perunggu, kaki dian, dan Ruang Mahakudus.',
  },
  makam_kosong_story: {
    src: bibleEmptyTombImg,
    alt: 'Lukisan bagian dalam gua Makam Kosong dengan tangga batu bawah tanah',
    caption: 'Interior gua batu kapur abad ke-1 M lengkap dengan rak pembaringan jenazah (arcosolium) dan tangga menuju ruang bawah tanah.',
  },
};

export const BibleStoryModal: FC<BibleStoryModalProps> = ({
  story,
  onSelectStory,
  onClose,
}) => {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [story.id]);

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

  const idx = SOLOMON_BIBLE_STORIES.findIndex((s) => s.id === story.id);
  const prev = SOLOMON_BIBLE_STORIES[(idx - 1 + SOLOMON_BIBLE_STORIES.length) % SOLOMON_BIBLE_STORIES.length];
  const next = SOLOMON_BIBLE_STORIES[(idx + 1) % SOLOMON_BIBLE_STORIES.length];
  const img = STORY_IMAGES[story.id];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
      role="dialog"
      aria-modal="true"
      aria-label={story.title}
    >
      <div className="flex w-full max-w-2xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-amber-500/45 bg-[#121622] text-slate-100 shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-700/80 px-5 py-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <span>Galeri Kisah Alkitab · Bait Allah Salomo</span>
              <span className="text-slate-500">·</span>
              <span className="tabular-nums">{story.order}/{SOLOMON_BIBLE_STORIES.length}</span>
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-white">{story.title}</h2>
            <p className="text-xs text-slate-300">
              {story.subtitle} · <span className="text-amber-200">{story.eraLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kisah Alkitab"
            className="rounded-lg border border-slate-600 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-3">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="block w-full overflow-hidden rounded-xl border border-amber-500/40 bg-slate-900 text-left hover:border-amber-400 cursor-pointer"
          >
            <img
              src={img.src}
              alt={img.alt}
              referrerPolicy="no-referrer"
              className="h-52 w-full object-cover"
            />
            <div className="flex items-center justify-between gap-2 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-200">
              <span className="truncate">{img.caption}</span>
              <ZoomIn className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            </div>
          </button>

          <p className="text-[12.5px] leading-relaxed text-slate-200">{story.summary}</p>

          <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-3">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Ringkasan Sejarah & Makna
            </div>
            <ul className="list-disc space-y-1 pl-4 text-[11.5px] leading-snug text-slate-200">
              {story.highlights.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
            <div className="mt-2 border-t border-slate-800 pt-1.5 text-[11px] text-slate-400">
              Rujukan: <span className="font-medium text-slate-300">{story.reference}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-700/80 bg-slate-950/80 px-5 py-2.5">
          <button
            type="button"
            onClick={() => onSelectStory(prev)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{prev.order}. {prev.title.split('&')[0].trim()}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectStory(next)}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer"
          >
            <span>{next.order}. {next.title.split('&')[0].trim()}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setZoomed(false)}
        >
          <div
            className="max-w-3xl overflow-hidden rounded-2xl border border-amber-500/50 bg-[#121622] shadow-2xl"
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
                className="absolute right-3 top-3 rounded-lg bg-slate-900/90 p-2 text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="px-4 py-2.5 text-xs leading-relaxed text-slate-200">{img.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
};
