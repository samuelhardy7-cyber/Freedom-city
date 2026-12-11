import { useEffect, useState, type FC, type FormEvent } from 'react';
import {
  AlertTriangle,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { TeacherPinStatus } from '../game/multiplayerTypes';
import {
  fetchTeacherPinStatus,
  setupTeacherPin,
  verifyTeacherPin,
} from '../services/multiplayerClient';

interface TeacherPinGateModalProps {
  onVerified: (teacherToken: string, expiresAt: number) => void;
  onClose: () => void;
}

export const TeacherPinGateModal: FC<TeacherPinGateModalProps> = ({
  onVerified,
  onClose,
}) => {
  const [pinStatus, setPinStatus] = useState<TeacherPinStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockCountdown, setLockCountdown] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatusLoading(true);
    setErrorMsg(null);

    void fetchTeacherPinStatus(null)
      .then((status) => {
        if (cancelled) return;
        setPinStatus(status);
        setLockCountdown(status.locked ? status.retryAfterSeconds : 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Gagal memeriksa status Kode Akses Guru.',
        );
      })
      .finally(() => {
        if (!cancelled) setStatusLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (lockCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setLockCountdown((prev) => {
        if (prev <= 1) {
          setPinStatus((cur) => (cur ? { ...cur, locked: false, retryAfterSeconds: 0 } : cur));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockCountdown]);

  const handleCreatePin = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!/^\d{6,12}$/.test(pinInput)) {
      setErrorMsg('Kode Akses Guru harus terdiri dari 6 sampai 12 digit angka.');
      return;
    }
    if (pinInput !== confirmPinInput) {
      setErrorMsg('Konfirmasi Kode Akses tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await setupTeacherPin(null, pinInput);
      setPinInput('');
      setConfirmPinInput('');
      onVerified(res.teacherToken, res.expiresAt);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat Kode Akses Guru.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPin = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!/^\d{6,12}$/.test(pinInput)) {
      setErrorMsg('Masukkan Kode Akses Guru 6 sampai 12 digit angka.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyTeacherPin(null, pinInput);
      setPinInput('');
      onVerified(res.teacherToken, res.expiresAt);
    } catch (err) {
      const apiErr = err as Error & {
        retryAfterSeconds?: number;
        remainingAttempts?: number;
        locked?: boolean;
      };
      if (apiErr.locked || (apiErr.retryAfterSeconds && apiErr.retryAfterSeconds > 0)) {
        const secs = apiErr.retryAfterSeconds || 60;
        setLockCountdown(secs);
        setPinStatus((cur) =>
          cur
            ? {
                ...cur,
                locked: true,
                retryAfterSeconds: secs,
                remainingAttempts: 0,
              }
            : cur,
        );
      } else if (typeof apiErr.remainingAttempts === 'number') {
        setPinStatus((cur) =>
          cur ? { ...cur, remainingAttempts: apiErr.remainingAttempts ?? cur.remainingAttempts } : cur,
        );
      }
      setErrorMsg(apiErr.message || 'Kode Akses Guru salah.');
      setPinInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(9, 14, 24, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-pin-gate-title"
      data-testid="teacher-pin-gate-modal"
    >
      <div
        className="w-full max-w-md rounded-xl border border-amber-400/35 p-5 sm:p-6 shadow-2xl space-y-4"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.97)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                Akses Kode Guru
              </div>
              <h2
                id="teacher-pin-gate-title"
                className="font-display text-lg font-bold text-white"
              >
                Verifikasi Teacher Mode
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="pin-gate-close-btn"
            onClick={onClose}
            aria-label="Tutup verifikasi guru"
            className="w-8 h-8 rounded-lg border border-white/15 bg-slate-800 flex items-center justify-center text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div
            data-testid="pin-gate-error"
            className="rounded-lg border border-rose-400/45 bg-rose-950/60 px-3 py-2.5 text-xs text-rose-200 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-950/35 px-3 py-2 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Edit bank soal, lokasi kuis, dan sesi kelas langsung menggunakan Kode Akses Guru.
            </span>
          </div>

          {statusLoading || !pinStatus ? (
            <div className="py-6 text-center text-xs text-slate-400">
              Memeriksa status Kode Akses Guru...
            </div>
          ) : !pinStatus.pinConfigured ? (
            <form onSubmit={handleCreatePin} className="space-y-3">
              <div className="text-xs text-slate-300 leading-relaxed">
                Pengaturan pertama: buat <strong className="text-amber-300">Kode Akses Guru (6–12 digit)</strong>. Kode disimpan terenkripsi di server untuk membuka menu edit soal Teacher Mode.
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Kode Akses Guru Baru (6–12 digit)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  autoFocus
                  maxLength={12}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  data-testid="pin-setup-input"
                  placeholder="••••••"
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-white/15 font-mono-hud text-base tracking-[0.35em] text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Konfirmasi Kode Akses
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={12}
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value.replace(/\D/g, ''))}
                  data-testid="pin-setup-confirm-input"
                  placeholder="••••••"
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-white/15 font-mono-hud text-base tracking-[0.35em] text-white focus:outline-none focus:border-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                data-testid="pin-setup-submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors disabled:opacity-60"
              >
                <KeyRound className="w-4 h-4" />
                <span>{submitting ? 'Menyimpan Kode...' : 'Buat Kode & Buka Teacher Mode'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPin} className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-300">
                    Masukkan Kode Akses Guru (6–12 digit)
                  </label>
                  {lockCountdown > 0 ? (
                    <span className="text-[11px] font-mono-hud text-rose-400 font-semibold">
                      Terkunci ({lockCountdown}s)
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono-hud text-slate-400">
                      {pinStatus.remainingAttempts} percobaan tersisa
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  maxLength={12}
                  disabled={lockCountdown > 0 || submitting}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  data-testid="pin-verify-input"
                  placeholder="••••••"
                  className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-white/15 font-mono-hud text-base tracking-[0.35em] text-white focus:outline-none focus:border-amber-400 disabled:opacity-50"
                />
              </div>
              <button
                type="submit"
                disabled={lockCountdown > 0 || submitting}
                data-testid="pin-verify-submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" />
                <span>{submitting ? 'Memverifikasi...' : 'Buka Panel Edit Soal Guru'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
