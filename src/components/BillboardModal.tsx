import React, { useEffect, useState } from 'react';
import { ImagePlus, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import {
  BILLBOARD_PRESETS,
  type BillboardCustomEntry,
  type CityBillboardSpec,
} from '../game/billboardSystem';

interface BillboardModalProps {
  spec: CityBillboardSpec;
  entry: BillboardCustomEntry;
  onApply: (billboardId: string, patch: Partial<BillboardCustomEntry>) => void;
  onClose: () => void;
}

function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxW = 768;
        const maxH = 416;
        const canvas = document.createElement('canvas');
        canvas.width = maxW;
        canvas.height = maxH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, maxW, maxH);
        const scale = Math.max(maxW / Math.max(1, img.width), maxH / Math.max(1, img.height));
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (maxW - dw) * 0.5, (maxH - dh) * 0.5, dw, dh);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const BillboardModal: React.FC<BillboardModalProps> = ({
  spec,
  entry,
  onApply,
  onClose,
}) => {
  const [title, setTitle] = useState(entry.title);
  const [imageUrlInput, setImageUrlInput] = useState(
    entry.imageDataUrl && !entry.imageDataUrl.startsWith('data:') ? entry.imageDataUrl : '',
  );
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(entry.imageDataUrl);
  const [presetId, setPresetId] = useState(entry.presetId);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setTitle(entry.title);
    setPreviewDataUrl(entry.imageDataUrl);
    setPresetId(entry.presetId);
  }, [entry]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const resized = await resizeImageFileToDataUrl(file);
      setPreviewDataUrl(resized);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat gambar.');
    }
  };

  const handleApplyUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('data:image/')) {
      setErrorMsg('Gunakan URL http(s) yang valid atau unggah file gambar.');
      return;
    }
    setErrorMsg('');
    setPreviewDataUrl(trimmed);
  };

  const handleSave = () => {
    onApply(spec.id, {
      title: title.trim() || 'URBAN LIFE BILLBOARD',
      imageDataUrl: previewDataUrl,
      presetId,
      updatedAt: Date.now(),
    });
    onClose();
  };

  const handleReset = () => {
    const def = BILLBOARD_PRESETS.find((p) => p.id === spec.defaultPresetId) ?? BILLBOARD_PRESETS[0];
    setTitle(def.title);
    setPreviewDataUrl(null);
    setImageUrlInput('');
    setPresetId(def.id);
    onApply(spec.id, {
      title: def.title,
      imageDataUrl: null,
      presetId: def.id,
      updatedAt: Date.now(),
    });
  };

  return (
    <div
      data-testid="billboard-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-5 text-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-bold text-sky-400">
              {spec.districtName}
            </div>
            <h2 className="text-lg font-extrabold tracking-tight flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-amber-400" />
              {spec.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel billboard"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview */}
        <div className="rounded-xl border border-slate-700 bg-slate-950 overflow-hidden aspect-[768/416] flex items-center justify-center relative">
          {previewDataUrl ? (
            <img
              src={previewDataUrl}
              alt="Preview gambar billboard"
              className="w-full h-full object-cover"
            />
          ) : (
            (() => {
              const p =
                BILLBOARD_PRESETS.find((item) => item.id === presetId) ?? BILLBOARD_PRESETS[0];
              return (
                <div
                  className="w-full h-full p-5 flex flex-col justify-between"
                  style={{
                    background: `linear-gradient(135deg, ${p.bgStart}, ${p.bgEnd})`,
                  }}
                >
                  <span
                    className="self-start px-2.5 py-1 text-[11px] font-bold rounded text-slate-950"
                    style={{ backgroundColor: p.accent }}
                  >
                    {p.badge}
                  </span>
                  <div>
                    <div className="text-xl font-black text-white">{title || p.title}</div>
                    <div className="text-xs text-slate-200 mt-1">{p.subtitle}</div>
                  </div>
                </div>
              );
            })()
          )}
        </div>

        {/* Upload File */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 block">
            Unggah Gambar / Foto dari Perangkat
          </label>
          <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-sky-500/60 bg-sky-500/10 hover:bg-sky-500/20 cursor-pointer text-xs font-bold text-sky-300 transition-colors">
            <Upload className="w-4 h-4" />
            <span>Pilih Gambar (JPG / PNG / WebP)</span>
            <input
              type="file"
              accept="image/*"
              data-testid="billboard-file-input"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {/* Or URL */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 block">
            Atau Tempel URL Gambar
          </label>
          <div className="flex gap-2">
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="https://contoh.com/poster.jpg"
              className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold text-white"
            >
              Muat
            </button>
          </div>
        </div>

        {/* Custom Caption */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 block">
            Judul / Teks Billboard
          </label>
          <input
            type="text"
            value={title}
            maxLength={40}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Built-in Poster Presets */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Poster Kota Siap Pakai
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {BILLBOARD_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`billboard-preset-${p.id}`}
                onClick={() => {
                  setPresetId(p.id);
                  setPreviewDataUrl(null);
                  setTitle(p.title);
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-semibold transition-colors ${
                  !previewDataUrl && presetId === p.id
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500'
                }`}
              >
                {p.badge}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && <div className="text-xs text-rose-400 font-semibold">{errorMsg}</div>}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
            >
              Batal
            </button>
            <button
              type="button"
              data-testid="billboard-save-btn"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950"
            >
              Pasang di Billboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
