import { useEffect, useRef, useState, type FC, type FormEvent } from 'react';
import { Brain, Compass, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import type { NpcChatMessage, NpcChatOpenPayload, NpcGoal, NpcMood } from '../game/types';

interface NpcChatModalProps {
  npc: NpcChatOpenPayload;
  messages: NpcChatMessage[];
  suggestedPrompts: string[];
  aiStatus?: { connected: boolean; model: string; reason?: string } | null;
  isSending: boolean;
  isThinking: boolean;
  errorMessage: string | null;
  onSendMessage: (text: string) => void;
  onTriggerAutonomousThink: () => void;
  onClose: () => void;
}

const GOAL_LABELS: Record<NpcGoal, string> = {
  patrol_observe: 'Mengamati Kota',
  ponder_weather: 'Merenungkan Cuaca & Suasana',
  watch_traffic: 'Memantau Lalu Lintas',
  greet_passerby: 'Menyapa Warga',
  focus_work: 'Fokus Bekerja',
  explore_shop: 'Menjelajah Sekitar',
};

const MOOD_LABELS: Record<NpcMood, string> = {
  curious: 'Penasaran',
  happy: 'Ceria',
  focused: 'Fokus',
  relaxed: 'Santai',
  friendly: 'Ramah',
};

export const NpcChatModal: FC<NpcChatModalProps> = ({
  npc,
  messages,
  suggestedPrompts,
  aiStatus = null,
  isSending,
  isThinking,
  errorMessage,
  onSendMessage,
  onTriggerAutonomousThink,
  onClose,
}) => {
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [npc.npcId]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;
    setDraft('');
    onSendMessage(text);
  };

  const promptsToShow =
    suggestedPrompts.length > 0
      ? suggestedPrompts
      : [
          'Tanya jawab: Mengapa langit berwarna biru di siang hari?',
          'Bagaimana progres pembangunan kota oleh pekerja NPC saat ini?',
          'Apa tips menyelesaikan Misi Harian hari ini?',
        ];

  return (
    <div
      data-testid="npc-chat-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75"
    >
      <section
        aria-label={`Percakapan dengan ${npc.name}`}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-slate-700/80 shadow-2xl overflow-hidden text-slate-100"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.97)' }}
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                {npc.name}
              </h2>
              <span className="text-xs font-medium text-amber-300">{npc.role}</span>
              <span
                data-testid="npc-ai-status-badge"
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${
                  aiStatus?.connected
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : aiStatus
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                      : 'border-slate-600/60 bg-slate-800 text-slate-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    aiStatus?.connected
                      ? 'bg-emerald-400'
                      : aiStatus
                        ? 'bg-amber-400'
                        : 'bg-slate-400'
                  }`}
                />
                <span>
                  {aiStatus?.connected
                    ? 'AI Server Terhubung · Gemini'
                    : aiStatus
                      ? 'AI Server Perlu API Key'
                      : 'Memeriksa AI Server...'}
                </span>
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>
                  {npc.worldContext.buildingName
                    ? `${npc.worldContext.buildingName} (Lt. ${npc.worldContext.floorNumber ?? 1})`
                    : `${npc.worldContext.districtName}, ${npc.worldContext.cityName}`}
                </span>
              </span>
              <span>Mood: {MOOD_LABELS[npc.mood] || npc.mood}</span>
              <span>Tujuan: {GOAL_LABELS[npc.currentGoal] || npc.currentGoal}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup obrolan NPC"
            className="shrink-0 w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Autonomous Mind Box */}
        <div
          data-testid="npc-autonomous-mind"
          className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              <Brain className="w-3.5 h-3.5 shrink-0" />
              <span>Pikiran Mandiri Saat Ini</span>
            </div>
            <p
              data-testid="npc-current-thought"
              className="mt-1 text-xs sm:text-sm text-slate-200 italic leading-relaxed"
            >
              “{npc.currentThought}”
            </p>
          </div>
          <button
            type="button"
            data-testid="npc-think-btn"
            onClick={onTriggerAutonomousThink}
            disabled={isThinking || isSending}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-50 text-xs font-semibold text-sky-200 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>{isThinking ? 'Sedang Berpikir...' : 'Pikir Mandiri'}</span>
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            data-testid="npc-chat-error"
            className="mx-4 mt-3 px-3 py-2 rounded-lg border border-rose-500/50 bg-rose-950/70 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {/* Chat Thread */}
        <div
          data-testid="npc-chat-messages"
          className="flex-1 min-h-[200px] max-h-[42vh] overflow-y-auto px-4 py-3 space-y-3"
        >
          {messages.length === 0 ? (
            <div className="py-6 text-center text-xs sm:text-sm text-slate-400 space-y-1.5">
              <MessageSquare className="w-6 h-6 mx-auto text-slate-500" />
              <p>
                Mulai ngobrol dengan <span className="text-slate-200 font-semibold">{npc.name}</span>.
              </p>
              <p className="text-xs text-slate-500">
                Dia akan memproses obrolanmu, berpikir secara mandiri, dan memutuskan mood serta langkah berikutnya.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={`${msg.timestamp}_${idx}`}
                className={`flex flex-col ${msg.role === 'player' ? 'items-end' : 'items-start'}`}
              >
                {msg.role === 'npc' && msg.thought && (
                  <div className="max-w-[85%] mb-1 px-2.5 py-1 rounded-md border border-sky-500/30 bg-slate-900 text-[11px] text-sky-300 italic">
                    Pikiran {npc.name}: “{msg.thought}”
                  </div>
                )}
                <div
                  className={`max-w-[85%] px-3.5 py-2 rounded-xl text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'player'
                      ? 'bg-amber-500 text-slate-950 font-medium'
                      : 'bg-slate-800 border border-slate-700 text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}
          {isSending && (
            <div className="flex items-start">
              <div className="px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300 italic">
                {npc.name} sedang berpikir &amp; menyusun jawaban...
              </div>
            </div>
          )}
          <div ref={listEndRef} />
        </div>

        {/* Quick Prompts + Input */}
        <footer className="border-t border-slate-800 px-4 py-3 space-y-2.5 bg-slate-900/60">
          <div className="flex flex-wrap gap-1.5">
            {promptsToShow.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage(q)}
                className="text-left text-[11px] px-2.5 py-1 rounded-md border border-slate-700 bg-slate-800/80 hover:border-amber-400/60 hover:bg-slate-800 text-slate-200 transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor="npc-chat-input" className="sr-only">
              Ketik pesan untuk {npc.name}
            </label>
            <input
              ref={inputRef}
              id="npc-chat-input"
              data-testid="npc-chat-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Tanya atau ajak ngobrol ${npc.name}...`}
              maxLength={500}
              disabled={isSending}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              data-testid="npc-chat-send"
              disabled={!draft.trim() || isSending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs sm:text-sm font-bold transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </form>
        </footer>
      </section>
    </div>
  );
};
