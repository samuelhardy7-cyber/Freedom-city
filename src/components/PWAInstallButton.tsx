import type { FC } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'button' | 'compact' | 'block';
  className?: string;
}

export const PWAInstallButton: FC<PWAInstallButtonProps> = ({
  variant = 'button',
  className = '',
}) => {
  const {
    canPromptNative,
    isIOS,
    isInstalled,
    showGuideModal,
    promptInstall,
    dismissGuideModal,
  } = usePWAInstall();

  if (isInstalled) return null;

  const buttonNode =
    variant === 'compact' ? (
      <button
        type="button"
        tabIndex={-1}
        data-testid="pwa-install-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          void promptInstall();
        }}
        aria-label="Install Urban Life app on Android or iOS"
        title={canPromptNative ? 'Install App' : 'Install on Android / iOS'}
        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg border border-sky-400/35 flex items-center justify-center text-sky-300 hover:bg-slate-800 hover:border-sky-400 transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${className}`}
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
      >
        <Download className="w-4 h-4" />
      </button>
    ) : variant === 'block' ? (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          void promptInstall();
        }}
        className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 font-semibold text-xs sm:text-sm hover:bg-emerald-500/20 transition-colors ${className}`}
      >
        <Smartphone className="w-4 h-4" />
        <span>{canPromptNative ? 'Install App (Android / Desktop)' : 'Install App (Android / iOS)'}</span>
      </button>
    ) : (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          void promptInstall();
        }}
        className={`pointer-events-auto inline-flex items-center gap-2 px-4 py-3.5 rounded-lg bg-slate-900/90 text-emerald-300 border border-emerald-400/40 font-semibold text-sm sm:text-base tracking-wide shadow-lg transition-colors hover:bg-slate-800 hover:border-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-300 whitespace-nowrap ${className}`}
      >
        <Download className="w-4 h-4" />
        <span>{canPromptNative ? 'Install App' : 'Install Android / iOS'}</span>
      </button>
    );

  return (
    <>
      {buttonNode}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-auto"
          style={{ backgroundColor: 'rgba(9, 14, 24, 0.78)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          data-testid="pwa-install-modal"
          onClick={dismissGuideModal}
        >
          <div
            className="w-full max-w-md rounded-xl border border-white/15 p-5 sm:p-6 shadow-2xl text-slate-100"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.98)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Android &amp; iOS App Install
                </div>
                <h3
                  id="pwa-install-guide-title"
                  className="font-display text-xl font-bold text-white mt-0.5"
                >
                  Install Urban Life
                </h3>
              </div>
              <button
                type="button"
                onClick={dismissGuideModal}
                aria-label="Close install guide"
                className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Mainkan layar penuh tanpa bar browser dan dengan dukungan cache offline langsung dari Home Screen perangkat Anda.
            </p>

            <div className="mt-4 space-y-3 text-xs sm:text-sm">
              <div
                className={`rounded-lg border p-3 ${
                  isIOS ? 'border-sky-400/50 bg-sky-500/10' : 'border-white/10 bg-slate-900/70'
                }`}
              >
                <div className="font-semibold text-white flex items-center gap-2">
                  <Share className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>iPhone / iPad (Safari)</span>
                </div>
                <ol className="mt-1.5 space-y-1 text-slate-300 list-decimal list-inside">
                  <li>
                    Ketuk ikon <strong className="text-white">Share</strong> di toolbar Safari.
                  </li>
                  <li>
                    Pilih <strong className="text-white inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5 text-sky-300 inline" /> Add to Home Screen</strong>.
                  </li>
                  <li>Ketuk <strong className="text-white">Add</strong> untuk memasang aplikasi.</li>
                </ol>
              </div>

              <div
                className={`rounded-lg border p-3 ${
                  !isIOS ? 'border-emerald-400/50 bg-emerald-500/10' : 'border-white/10 bg-slate-900/70'
                }`}
              >
                <div className="font-semibold text-white flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Android / Chrome / Edge</span>
                </div>
                <ol className="mt-1.5 space-y-1 text-slate-300 list-decimal list-inside">
                  <li>
                    Buka menu browser (<strong className="text-white">⋮</strong> di pojok kanan atas).
                  </li>
                  <li>
                    Pilih <strong className="text-white">Install app</strong> atau <strong className="text-white">Add to Home screen</strong>.
                  </li>
                  <li>Konfirmasi <strong className="text-white">Install</strong> untuk ikon layar penuh.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={dismissGuideModal}
              className="mt-4 w-full py-2.5 px-4 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
