import { toPublicQuestion } from './questionBank';
import type {
  QuestionDatabase,
  QuestionRecord,
  QuestionSet,
  SubjectDefinition,
  TeacherConfig,
} from './questionTypes';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function clampText(value: string | null | undefined, minLen: number, maxLen: number, fallback: string): string {
  const trimmed = (value ?? '').trim();
  const base = trimmed.length >= minLen ? trimmed : fallback;
  return base.slice(0, maxLen);
}

function clampOptionalId(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().slice(0, 64);
  if (!trimmed || !SAFE_ID_REGEX.test(trimmed)) return null;
  return trimmed;
}

function clampRequiredId(value: string, fallback: string): string {
  const trimmed = (value || '').trim().slice(0, 64);
  if (trimmed && SAFE_ID_REGEX.test(trimmed)) return trimmed;
  return fallback;
}

export interface UserProfileCreatePayload {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'student' | 'teacher';
}

export interface UserProfileUpdatePayload {
  displayName: string;
  photoURL: string;
}

export function buildUserProfileCreatePayload(input: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  role: 'student' | 'teacher';
}): UserProfileCreatePayload | null {
  const uid = (input.uid || '').trim();
  const email = (input.email || '').trim().slice(0, 160);
  if (!uid || uid.length > 128 || !SAFE_ID_REGEX.test(uid)) return null;
  if (!email || email.length < 3) return null;

  const fallbackName = email.split('@')[0] || 'Explorer';
  return {
    uid,
    displayName: clampText(input.displayName, 1, 80, fallbackName),
    email,
    photoURL: (input.photoURL || '').trim().slice(0, 512),
    role: input.role === 'teacher' ? 'teacher' : 'student',
  };
}

export function buildUserProfileUpdatePayload(input: {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}): UserProfileUpdatePayload {
  const fallbackName = (input.email || '').trim().split('@')[0] || 'Explorer';
  return {
    displayName: clampText(input.displayName, 1, 80, fallbackName),
    photoURL: (input.photoURL || '').trim().slice(0, 512),
  };
}

export function buildSubjectPayload(subj: SubjectDefinition) {
  const id = clampRequiredId(subj.id, 'subj_general');
  const topics = Array.isArray(subj.topics)
    ? subj.topics
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .slice(0, 50)
        .map((t) => t.trim().slice(0, 80))
    : [];
  return {
    id,
    name: clampText(subj.name, 1, 80, 'General'),
    color: clampText(subj.color, 4, 16, '#38bdf8'),
    topics,
    visibility: 'public' as const,
  };
}

export function buildQuestionSetPayload(qSet: QuestionSet) {
  return {
    id: clampRequiredId(qSet.id, 'set_default'),
    name: clampText(qSet.name, 1, 120, 'Default Set'),
    description: (qSet.description || '').trim().slice(0, 400),
    isActive: Boolean(qSet.isActive),
  };
}

export function buildTeacherConfigPayload(cfg: TeacherConfig) {
  const rawRate = Number.isFinite(cfg.cashPerPoint) ? cfg.cashPerPoint : 2;
  return {
    allowRetryOnWrong: Boolean(cfg.allowRetryOnWrong),
    awardCityCashBonus: Boolean(cfg.awardCityCashBonus),
    cashPerPoint: Math.max(0, Math.min(20, rawRate)),
    showExplanationOnWrong: Boolean(cfg.showExplanationOnWrong),
    visibility: 'public' as const,
  };
}

export function buildTeacherQuestionPayload(q: QuestionRecord, authorUid: string) {
  const id = clampRequiredId(q.id, 'q_unknown');
  const subjectId = clampRequiredId(q.subjectId, 'subj_general');
  const questionSetId = clampRequiredId(q.questionSetId, 'set_default');
  const floorPlacement =
    typeof q.floorPlacement === 'number' && Number.isInteger(q.floorPlacement) && q.floorPlacement >= 1 && q.floorPlacement <= 22
      ? q.floorPlacement
      : null;
  const placementScope =
    q.placementScope === 'indoor' || q.placementScope === 'outdoor' ? q.placementScope : 'both';
  const points = Number.isFinite(q.points) ? Math.max(1, Math.min(10000, Math.round(q.points))) : 10;

  return {
    id,
    authorUid,
    subjectId,
    subjectName: clampText(q.subjectName, 1, 80, 'General'),
    topic: clampText(q.topic, 1, 80, 'General'),
    type: q.type === 'true_false' ? ('true_false' as const) : ('multiple_choice' as const),
    questionText: clampText(q.questionText, 1, 1000, 'Question'),
    optionA: clampText(q.optionA, 1, 300, 'Option A'),
    optionB: clampText(q.optionB, 1, 300, 'Option B'),
    optionC: (q.optionC || '').trim().slice(0, 300),
    optionD: (q.optionD || '').trim().slice(0, 300),
    correctAnswer: q.correctAnswer,
    explanation: (q.explanation || '').trim().slice(0, 1000),
    difficulty: q.difficulty,
    points,
    buildingCategory: q.buildingCategory,
    floorPlacement,
    placementScope,
    targetBuildingId: clampOptionalId(q.targetBuildingId),
    questionSetId,
    status: q.status === 'inactive' ? ('inactive' as const) : ('active' as const),
  };
}

export function buildPublicQuestionPayload(q: QuestionRecord) {
  const pub = toPublicQuestion(q);
  const id = clampRequiredId(pub.id, 'q_unknown');
  const subjectId = clampRequiredId(pub.subjectId, 'subj_general');
  const questionSetId = clampRequiredId(pub.questionSetId, 'set_default');
  const floorPlacement =
    typeof pub.floorPlacement === 'number' && Number.isInteger(pub.floorPlacement) && pub.floorPlacement >= 1 && pub.floorPlacement <= 22
      ? pub.floorPlacement
      : null;
  const placementScope =
    pub.placementScope === 'indoor' || pub.placementScope === 'outdoor' ? pub.placementScope : 'both';
  const points = Number.isFinite(pub.points) ? Math.max(1, Math.min(10000, Math.round(pub.points))) : 10;

  return {
    id,
    subjectId,
    subjectName: clampText(pub.subjectName, 1, 80, 'General'),
    topic: clampText(pub.topic, 1, 80, 'General'),
    type: pub.type === 'true_false' ? ('true_false' as const) : ('multiple_choice' as const),
    questionText: clampText(pub.questionText, 1, 1000, 'Question'),
    optionA: clampText(pub.optionA, 1, 300, 'Option A'),
    optionB: clampText(pub.optionB, 1, 300, 'Option B'),
    optionC: (pub.optionC || '').trim().slice(0, 300),
    optionD: (pub.optionD || '').trim().slice(0, 300),
    difficulty: pub.difficulty,
    points,
    buildingCategory: pub.buildingCategory,
    floorPlacement,
    placementScope,
    targetBuildingId: clampOptionalId(pub.targetBuildingId),
    questionSetId,
    status: pub.status === 'inactive' ? ('inactive' as const) : ('active' as const),
  };
}

export function splitIntoBatchChunks<T>(items: T[], maxOpsPerBatch = 450): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += maxOpsPerBatch) {
    chunks.push(items.slice(i, i + maxOpsPerBatch));
  }
  return chunks;
}

export function hasValidTeacherDatabaseShape(database: QuestionDatabase): boolean {
  return (
    Array.isArray(database.subjects) &&
    Array.isArray(database.questionSets) &&
    Array.isArray(database.questions) &&
    Boolean(database.teacherConfig)
  );
}
