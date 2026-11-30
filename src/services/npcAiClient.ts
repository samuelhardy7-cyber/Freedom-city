import type { NpcChatMessage, NpcChatOpenPayload, NpcGoal, NpcMood } from '../game/types';

export interface NpcChatApiResponse {
  internalThought: string;
  reply: string;
  mood: NpcMood;
  nextGoal: NpcGoal;
  followUpPrompts: string[];
}

export interface NpcThinkApiResponse {
  internalThought: string;
  spontaneousRemark: string;
  mood: NpcMood;
  nextGoal: NpcGoal;
}

export interface NpcAiStatusResponse {
  connected: boolean;
  model: string;
  reason?: string;
}

export async function fetchNpcAiStatus(): Promise<NpcAiStatusResponse> {
  try {
    const res = await fetch('/api/npc/status');
    const payload = (await res.json().catch(() => ({}))) as Partial<NpcAiStatusResponse>;
    if (!res.ok) {
      return {
        connected: false,
        model: 'gemini-4-hydrogen',
        reason: `Server AI tidak merespons (HTTP ${res.status}).`,
      };
    }
    return {
      connected: Boolean(payload.connected),
      model: String(payload.model || 'gemini-4-hydrogen'),
      reason: payload.reason,
    };
  } catch {
    return {
      connected: false,
      model: 'gemini-4-hydrogen',
      reason: 'Gagal menjangkau endpoint server AI.',
    };
  }
}

export async function sendNpcChatMessage(params: {
  npc: NpcChatOpenPayload;
  history: NpcChatMessage[];
  playerMessage: string;
}): Promise<NpcChatApiResponse> {
  const res = await fetch('/api/npc/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      npc: {
        id: params.npc.npcId,
        name: params.npc.name,
        role: params.npc.role,
        personality: params.npc.personality,
        mood: params.npc.mood,
        currentThought: params.npc.currentThought,
        currentGoal: params.npc.currentGoal,
      },
      worldContext: params.npc.worldContext,
      history: params.history.slice(-10).map((m) => ({
        role: m.role,
        text: m.text,
      })),
      playerMessage: params.playerMessage,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as Partial<NpcChatApiResponse> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(payload.error || `Gagal menghubungi NPC (HTTP ${res.status}).`);
  }
  return {
    internalThought: String(payload.internalThought || '').trim(),
    reply: String(payload.reply || '').trim(),
    mood: (payload.mood as NpcMood) || 'friendly',
    nextGoal: (payload.nextGoal as NpcGoal) || 'patrol_observe',
    followUpPrompts: Array.isArray(payload.followUpPrompts) ? payload.followUpPrompts : [],
  };
}

export async function requestNpcAutonomousThought(params: {
  npc: NpcChatOpenPayload;
  languageHint?: 'id' | 'en';
}): Promise<NpcThinkApiResponse> {
  const res = await fetch('/api/npc/think', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      npc: {
        name: params.npc.name,
        role: params.npc.role,
        personality: params.npc.personality,
        mood: params.npc.mood,
        currentThought: params.npc.currentThought,
        currentGoal: params.npc.currentGoal,
      },
      worldContext: params.npc.worldContext,
      languageHint: params.languageHint ?? 'id',
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as Partial<NpcThinkApiResponse> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(payload.error || `Gagal memicu pikiran mandiri NPC (HTTP ${res.status}).`);
  }
  return {
    internalThought: String(payload.internalThought || '').trim(),
    spontaneousRemark: String(payload.spontaneousRemark || '').trim(),
    mood: (payload.mood as NpcMood) || 'curious',
    nextGoal: (payload.nextGoal as NpcGoal) || 'patrol_observe',
  };
}
